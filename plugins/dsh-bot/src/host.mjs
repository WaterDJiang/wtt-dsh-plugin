import { controller } from './controller.mjs'
import { randomUUID } from 'node:crypto'
import { mkdirSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'

export const name = 'wtt-bot'
export const inject = ['connection', 'workspaceRegistry', 'workspaceController', 'sessionController']
const identity =
  '你是 WTT Bot 的统一助手小瓦。用户可在右栏打开创作、股票、题库和记忆知识库。用户可说做课件、写文章、采用这版出10道题、查看任务或管理机器人。收到委托请引导用户在右栏「任务」核对项目、模型和资料后生成预览，并再次确认交付。导航不代表已读取、绑定或修改任何项目。没有工具回执时不要声称完成了插件操作。'

export async function identify({ agent, step, signal }, next, owns, report = () => '') {
  const result = await next()
  if (
    result.kind !== 'enter' ||
    signal?.aborted ||
    step > 1 ||
    agent.session.header.parentSession ||
    !owns(agent.id)
  )
    return result
  const text = [identity, report(agent.id)].filter(Boolean).join('\n')
  const message = {
    id: randomUUID(),
    role: 'user',
    content: [{ type: 'text', text }],
    source: { kind: name, form: 'snapshot', sections: [{ name: 'WTT Bot', text }] },
  }
  // 旧版知识库不能按 Bot 限库，过滤它的通用补充。新版在召回前就跳过。
  return {
    ...result,
    messages: [...result.messages.filter((m) => m.source?.kind !== 'wtt-knowledge'), message],
  }
}

export function registry(ctx, db) {
  db.exec('CREATE TABLE IF NOT EXISTS bot_session (id TEXT PRIMARY KEY, workspace TEXT NOT NULL)')
  const matches = db.prepare('SELECT workspace FROM bot_session WHERE id = ?')
  function workspace(id) {
    if (typeof id !== 'string' || !id || ctx.workspaceRegistry.archivedSessionIds.includes(id))
      return null
    const row = matches.get(id)
    return row && ctx.workspaceRegistry.get(row.workspace)?.sessionIds.includes(id)
      ? row.workspace
      : null
  }
  const owns = (id) => !!workspace(id)
  const history = db.prepare('SELECT id FROM bot_session WHERE workspace = ? ORDER BY rowid DESC')
  const save = db.prepare('INSERT INTO bot_session (id, workspace) VALUES (?, ?)')
  const creating = new Map()
  const workspaces = ctx.workspaceRegistry
  async function open(key, fresh, signal) {
    const workspace = workspaces.get(key)
    if (!workspace) throw Error('工作区不可用，请重新选择')
    const ids = history.all(key)
    if (!fresh && ids.length) {
      const { items } = await ctx.sessionController.list({}, signal)
      const live = new Set(
        items
          .filter(
            (item) =>
              !workspaces.archivedSessionIds.includes(item.sessionId) &&
              workspace.sessionIds.includes(item.sessionId) &&
              item.cwd === workspace.path,
          )
          .map((item) => item.sessionId),
      )
      const last = ids.find((row) => live.has(row.id))
      if (last) return last.id
    }
    signal.throwIfAborted()
    const { sessionId } = await ctx.sessionController.create({ workspaceId: key })
    save.run(sessionId, key)
    return sessionId
  }
  const lookup = workspace
  return {
    owns,
    workspace,
    async run({ action, workspace = '', sessionId }, signal) {
      if (action === 'owns' && typeof sessionId === 'string') {
        const key = lookup(sessionId)
        return { owned: !!key, workspace: key }
      }
      if (
        action === 'entry' &&
        workspaces.list().length === 0 &&
        ctx.workspaceController?.initializeDefault
      ) {
        // 与宿主共用首次启动机制，避免 DSH 在建默认工作区时同时出现另一个创建入口。
        try {
          await ctx.workspaceController.initializeDefault(signal)
        } catch (e) {
          signal.throwIfAborted()
          if (workspaces.list().length) throw e
        }
      }
      if (action === 'init' && workspaces.list().length === 0) {
        const path = join(homedir(), 'WTT Bot')
        mkdirSync(path, { recursive: true })
        const created = await ctx.workspaceController.create({ path })
        workspace = created.workspace.id
      }
      if (['entry', 'list', 'init'].includes(action)) {
        const items = workspaces.list().map(({ id, title, path }) => ({ id, title, path }))
        if (action === 'list') return { items }
        // 只恢复已经确认的工作区。多个候选时由用户选，不根据排序猜。
        if (items.length === 1) workspace = items[0].id
        else if (
          !items.some((w) => w.id === workspace) ||
          (action !== 'init' && !history.get(workspace))
        )
          return { items }
      }
      if (!['entry', 'init', 'open', 'new'].includes(action) || typeof workspace !== 'string')
        throw Error('无效操作')
      if (!creating.has(workspace)) {
        creating.set(
          workspace,
          open(workspace, action === 'new', signal).finally(() => creating.delete(workspace)),
        )
      }
      return { sessionId: await creating.get(workspace), workspace }
    },
  }
}

export function apply(ctx) {
  const dir = join(process.env.DSH_HOME || join(homedir(), '.dsh'), name)
  mkdirSync(dir, { recursive: true })
  const db = new DatabaseSync(join(dir, 'sessions.sqlite'))
  const sessions = registry(ctx, db)
  ctx.provide('wttBotSessions', { owns: sessions.owns })
  const hub = controller(ctx, db, sessions)
  ctx.on('dispose', () => {
    hub.close()
    db.close()
  })
  ctx.on('agent/pre-step', (event, next) => identify(event, next, sessions.owns, hub.report))
  ctx.effect(() =>
    ctx.connection.fetch.register({
      path: '/api/wtt-bot',
      methods: ['POST'],
      requestBody: 'buffered',
      async fetch(req) {
        try {
          if (req.headers.get('x-wtt-bot') !== '1' || req.headers.get('sec-fetch-site') === 'cross-site')
            return Response.json({ error: '无效来源' }, { status: 403 })
          const raw = await req.text()
          if (raw.length > 48000) throw Error('请求太长')
          const input = JSON.parse(raw)
          const actor = ['entry', 'init', 'list', 'new', 'open', 'owns'].includes(input.action)
            ? sessions
            : hub
          const result = await actor.run(input, req.signal)
          return Response.json(result, { headers: { 'cache-control': 'no-store' } })
        } catch (error) {
          return Response.json({ error: error.message }, { status: 400 })
        }
      },
    }),
  )
}
