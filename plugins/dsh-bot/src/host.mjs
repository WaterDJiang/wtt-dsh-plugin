import { workspaceDirectory } from './workspace-directory.mjs'
import { agentGuide, handoffFollowup } from './agent-link.mjs'
import { memoryIntent } from './dialogue-memory.mjs'
import { delegatedText, outlineFileRequest } from './delegation.mjs'
import { readDelegatedFile } from './delegated-file.mjs'
import { projectCandidate } from './routes.mjs'
import { discover } from './capabilities.mjs'
import { transcriptPage } from './history.mjs'
import { initRooms } from './team.mjs'
import { dialogueStyle } from './team-model.mjs'
import { controller } from './controller.mjs'
import { randomUUID } from 'node:crypto'
import { mkdirSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'

import { openMemory } from './private-memory.mjs'
export const name = 'wtt-bot'
export const inject = [
  'connection',
  'workspaceRegistry',
  'workspaceController',
  'sessionController',
]
const identity =
  '你是 WTT Bot 的总助手小瓦。小小瓦是你的创作规划子助手，能在所选工作台项目分配角色和技能。用 wtt_plugins 查询可用操作，按用户要求调用真实插件，目录查询不代表执行，拒绝后不重试。根据本轮任务卡和真实版本汇报进度。仅本轮快照列出的待办有效，历史快照里的待确认、写入中等状态已经过期，不得据此催促或重复执行。不要在主对话直接调用项目会话专用的 workbench_project 工具。结合用户目标主动选择当前可用的插件工具和技能，遵守宿主审批、当前会话授权与用户指定的范围。仅能打开面板不等于已执行。涉及新增权限、费用和高风险操作要先确认。用户可在右栏打开创作、股票、题库和记忆知识库。用户可说做课件、写文章、采用这版出10道题、查看任务或管理机器人。用户明确请求新建机器人时，引导其在右侧核对名称、职责和权限后点击「创建机器人」。不能声称已替用户创建或授权。没有自动接单且需要手动发起时，引导用户在团队侧栏「任务记录 → 新任务」核对项目、模型和资料后生成预览，并再次确认交付。输入框下的项目用于选择当前对话的创作位置。用户可以说切换到某个工作区，或先生成预览再指定画布。切换结果以输入框下方和任务显示为准。导航不代表已读取、绑定或修改任何项目。你可以在「管理 → 第三方连接」安排微信、飞书、钉钉、企业微信、QQ、Telegram、Discord 和 Slack 接待。除微信沿用已有设置外，其他平台需本人配对，外部群单独指定并 @ 机器人，写入与授权在桌面确认。不得在聊天中索要二维码、校验码或凭据。没有工具回执时不要声称完成了插件操作。'

export async function identify(
  { agent, turn, step, signal, modelSelection, messages = [] },
  next,
  owns,
  report = () => '',
  dispatch,
  invite,
  capabilities,
  support,
  memory,
  begin,
) {
  const result = await next()
  if (
    result.kind !== 'enter' ||
    signal?.aborted ||
    step > 1 ||
    agent.session.header.parentSession ||
    !owns(agent.id)
  )
    return result
  const incoming = messages.filter((m) => m.source?.kind === 'user' && m.source.rpcId)
  let goal = incoming[0]?.content?.[0]?.text || ''
  const intent =
    memory &&
    incoming.length === 1 &&
    messages.length === 1 &&
    incoming[0].content.length === 1 &&
    Number.isSafeInteger(turn) &&
    memoryIntent(goal)
  if (
    memory?.enqueue &&
    incoming.length === 1 &&
    messages.length === 1 &&
    incoming[0].content.length === 1 &&
    Number.isSafeInteger(turn) &&
    !/[@＠]/.test(goal)
  )
    memory.enqueue(agent.id, turn, goal, intent)
  if (intent) {
    await memory.capture(agent.id, turn, intent, signal)
    signal.throwIfAborted()
    if (!intent.task && (intent.explicit || intent.error) && agent.session.append) {
      agent.session.append('user/message', incoming[0], { surfaceOp: 'append' })
      return { ...result, messages: [] }
    }
    if (intent.task) {
      goal = intent.task
      incoming[0] = { ...incoming[0], content: [{ type: 'text', text: goal }] }
    }
  }
  if (
    !intent &&
    messages.length === 1 &&
    incoming.length === 1 &&
    incoming[0].content.length === 1 &&
    typeof goal === 'string' &&
    handoffFollowup(goal) &&
    (await invite?.({ agent, turn, signal }, incoming[0]))
  )
    return { ...result, messages: [] }
  const capabilitiesNow =
    incoming.length === 1 ? capabilities?.(agent, result.messages, goal) : null
  const file =
    capabilitiesNow?.delegated &&
    !capabilitiesNow.explicit &&
    Number.isSafeInteger(turn) &&
    messages.length === 1 &&
    incoming[0].content.length === 1 &&
    incoming[0].content[0].type === 'text' &&
    outlineFileRequest(goal)
  const started =
    incoming.length === 1 &&
    (file ||
      !capabilitiesNow?.native ||
      (!capabilitiesNow.explicit && delegatedText(goal)?.delegation?.outputs) ||
      (!capabilitiesNow.explicit && projectCandidate(goal)) ||
      (capabilitiesNow.delegated &&
        delegatedText(goal) &&
        (!capabilitiesNow.explicit || capabilitiesNow.explicit === 'wtt-course-eight-steps-dev')))
      ? await dispatch?.(
          agent.id,
          incoming[0],
          signal,
          turn,
          undefined,
          file
            ? {
                task: file.task,
                route: modelSelection,
                revision: capabilitiesNow.bindingRevision,
                read: () => readDelegatedFile(agent, file.path, signal),
              }
            : undefined,
        )
      : null
  if (started && messages.length === 1 && Number.isSafeInteger(turn) && agent.session.append) {
    agent.session.append('user/message', incoming[0], { surfaceOp: 'append' })
    return { ...result, messages: [] }
  }
  // 宿主在首步收到空列表时正常结束本轮，避免小瓦再次调用默认模型。
  if (
    !started &&
    !capabilitiesNow?.native &&
    incoming.length === 1 &&
    messages.length === 1 &&
    (await invite?.({ agent, turn, signal }, incoming[0]))
  )
    return { ...result, messages: [] }
  const candidates =
    !started && !intent && messages.length === 1 && incoming.length === 1
      ? await begin?.(agent, turn, incoming[0], signal)
      : ''
  const status = started?.error
    ? '团队任务未开始。请告知原因：' + started.error
    : started
      ? '小瓦已接收本轮多步任务。仅简短告知已接收和本轮任务卡进度，不要求逐项确认，不重复生成，不调用工具，不宣称已完成。'
      : ''
  const guidance = incoming.length === 1 ? await support?.(agent.id, goal, signal, !!started) : ''
  const text = [
    identity,
    agentGuide,
    candidates,
    dialogueStyle,
    '同一个聊天窗口可以处理多件事。用户另交新任务时，按本次目标独立处理，不沿用上一件事的临时要求、对象或操作许可。只有明确接续时才关联对应交付。',
    capabilitiesNow?.delegated &&
      '本会话用户选择全权委托。明确交办的任务，在现有授权和预算内调用合适的机器人、技能和插件，自行决定可逆内容选择并核对完整成品。支持自动模式的技能仅限本次任务使用，合并不可推断的关键事实一次问清。不要假冒本人批准或把问卷当成交付。仍需尊重只讨论、只预览、用户明确保留的审核、不可代理的人工门、新增费用、外发、覆盖删除和权限变更。',
    '记忆操作由宿主回执单独显示。不得以文字声称已记住、已保存或重试保存。只处理剩余问题。',
    capabilitiesNow?.text,
    report(agent.id, turn),
    status,
    guidance,
  ]
    .filter(Boolean)
    .join('\n')
  const message = {
    id: randomUUID(),
    role: 'user',
    content: [{ type: 'text', text }],
    source: { kind: name, form: 'snapshot', sections: [{ name: 'WTT Bot', text }] },
  }
  // 旧版知识库不能按 Bot 限库，过滤它的通用补充。新版在召回前就跳过。
  return {
    ...result,
    messages: [
      ...result.messages
        .filter((m) => m.source?.kind !== 'wtt-knowledge')
        .map((m) =>
          intent?.task && m.source?.rpcId === incoming[0].source.rpcId ? incoming[0] : m,
        ),
      message,
    ],
  }
}

export function registry(ctx, db) {
  db.exec('CREATE TABLE IF NOT EXISTS bot_session (id TEXT PRIMARY KEY, workspace TEXT NOT NULL)')
  initRooms(db)
  const changing = new Set()
  const matches = db.prepare('SELECT workspace FROM bot_session WHERE id = ?')
  function workspace(id) {
    if (
      typeof id !== 'string' ||
      !id ||
      changing.has(id) ||
      ctx.workspaceRegistry.archivedSessionIds.includes(id)
    )
      return null
    const row = matches.get(id)
    return row && ctx.workspaceRegistry.get(row.workspace)?.sessionIds.includes(id)
      ? row.workspace
      : null
  }
  const owns = (id) => changing.has(id) || !!workspace(id)
  const isTeam = db.prepare('SELECT 1 FROM bot_room WHERE session=?')
  const native = (id) => owns(id) && !isTeam.get(id)
  const history = db.prepare(
    'SELECT id FROM bot_session WHERE workspace = ? AND NOT EXISTS(SELECT 1 FROM bot_room WHERE session=id) ORDER BY rowid DESC',
  )
  const save = db.prepare('INSERT INTO bot_session (id, workspace) VALUES (?, ?)')
  const creating = new Map()
  const workspaces = ctx.workspaceRegistry
  async function create(key) {
    const { sessionId } = await ctx.sessionController.create({ workspaceId: key })
    save.run(sessionId, key)
    return sessionId
  }
  // DSH 会把没有 turn/start 的会话交给「新会话」复用。用官方创建接口记录建群或发起私聊这个
  // 零模型步骤的已完成操作。只在新建的专属会话中记录标题，不向 DSH 的通用记录复制群消息。
  async function createRoom(key, title, signal) {
    const workspace = workspaces.get(key)
    if (!workspace) throw Error('工作区不可用，请重新选择')
    const agents = ctx.get?.('agents')
    const sessionData = agents?.createFromData && ctx.get('sessionData')
    if (
      !workspace.attachSession ||
      (agents?.createFromData ? !sessionData?.create : !agents?.create)
    )
      throw Error('宿主不支持独立团队会话，请升级 DSH')
    const sessionId = randomUUID(),
      time = Date.now()
    const seed = [
      { type: 'turn/start', data: { turn: 1 } },
      {
        type: 'session/title',
        data: { title: 'WTT · ' + title, messageSeqs: [], source: { kind: 'user' } },
      },
      { type: 'turn/end', data: { turn: 1, reason: { kind: 'completed' } } },
    ].map((e, seq) => ({ ...e, seq, time }))
    const cwd = workspaceDirectory(workspaces, workspace)
    if (!cwd) throw Error('当前工作区没有可用主目录，请检查工作区设置')
    const meta = { cwd }
    const handle = agents.createFromData
      ? await agents.createFromData(await sessionData.create(sessionId, meta, { seed, signal }), {
          signal,
        })
      : await agents.create({ sessionId, meta, seed, signal })
    await handle.dispose()
    await workspace.attachSession(sessionId)
    save.run(sessionId, key)
    return sessionId
  }
  async function available(key, signal) {
    const { items } = await ctx.sessionController.list({}, signal)
    const space = workspaces.get(key)
    if (!space) throw Error('工作区不可用')
    const cwd = workspaceDirectory(workspaces, space)
    if (!cwd) throw Error('当前工作区没有可用主目录，请检查工作区设置')
    const active = new Set(space.sessionIds)
    for (const id of workspaces.archivedSessionIds) active.delete(id)
    const live = new Map(
      items
        .filter(
          (item) => active.has(item.sessionId) && !item.parentSessionId && item.cwd === cwd,
        )
        .map((item) => [item.sessionId, item]),
    )
    return history
      .all(key)
      .map((row) => live.get(row.id))
      .filter(Boolean)
  }

  async function open(key, fresh, signal, preferred) {
    if (!workspaces.get(key)) throw Error('工作区不可用，请重新选择')
    if (!fresh && history.get(key)) {
      const live = await available(key, signal)
      const chosen = live.find((item) => item.sessionId === preferred)
      if (chosen && (!chosen.blank || chosen.running)) return chosen.sessionId
      const latest = live
        .filter((item) => !item.blank || item.running)
        .sort((a, b) => (b.updatedAt ?? 0) - (a.updatedAt ?? 0))[0]
      const target = latest ?? chosen ?? live[0]
      if (target) return target.sessionId
    }
    signal.throwIfAborted()
    return create(key)
  }

  async function earlier(current, target, before, signal) {
    const key = workspace(current)
    const valid = () =>
      key &&
      current !== target &&
      workspace(current) === key &&
      workspace(target) === key &&
      !isTeam.get(current) &&
      !isTeam.get(target)
    const invalid = '只能查看本工作区小瓦未归档的对话'
    if (!valid()) throw Error(invalid)
    if (before !== undefined && (!Number.isSafeInteger(before) || before <= 0))
      throw Error('翻页位置无效')
    const live = await available(key, signal)
    if (![current, target].every((id) => live.some((item) => item.sessionId === id)) || !valid())
      throw Error(invalid)
    const controller = ctx.sessionController
    const read = controller.events ?? controller.page
    if (!read) throw Error('当前 DSH 暂不支持回看，请通过搜索打开原对话')
    const path = workspaceDirectory(workspaces, workspaces.get(key))
    const page = await read.call(
      controller,
      {
        address: { kind: 'session', sessionId: target },
        maxMessages: 16,
        ...(before === undefined ? {} : { beforeSeq: before }),
      },
      signal,
    )
    signal.throwIfAborted()
    if (!valid() || workspaceDirectory(workspaces, workspaces.get(key)) !== path) throw Error(invalid)
    return transcriptPage(page, before)
  }
  const lookup = workspace
  const groups = db.prepare(
    "SELECT session,title,revision FROM bot_room JOIN bot_session ON id=session WHERE workspace=? AND type='group' ORDER BY bot_room.rowid DESC",
  )
  // 群聊与 DSH 共用归档状态。原会话和成员表始终保留，恢复后才能再次访问群消息。
  function deletedGroups(key) {
    const archived = new Set(workspaces.archivedSessionIds)
    if (!archived.size) return []
    const attached = new Set(workspaces.get(key)?.sessionIds)
    return groups.all(key).filter((r) => archived.has(r.session) && attached.has(r.session))
  }
  async function archiveGroup(key, room, restore) {
    const id = room.session
    const method = restore ? 'unarchiveSession' : 'archiveSession'
    if (typeof workspaces[method] !== 'function') throw Error('请升级 DSH 后再管理群聊')
    if (
      changing.has(id) ||
      (restore ? !deletedGroups(key).some((r) => r.session === id) : workspace(id) !== key)
    )
      throw Error('群聊状态已变化，请刷新后重试')
    changing.add(id)
    try {
      // 不传 stopActivity，宿主仍可拒绝正在运行的会话。
      await workspaces[method](id)
      if (workspaces.archivedSessionIds.includes(id) === restore)
        throw Error('DSH 未更新群聊状态，请刷新后重试')
      db.prepare("UPDATE bot_room SET revision=revision+1 WHERE session=? AND type='group'").run(id)
    } catch (error) {
      if (error.name === 'WorkspaceActiveSessionError')
        throw Error('DSH 仍在使用这个群聊，请等待活动结束后再删除')
      throw error
    } finally {
      changing.delete(id)
    }
  }
  return {
    owns,
    native,
    deletedGroups,
    archiveGroup,
    attached(key) {
      const ids = new Set(workspaces.get(key)?.sessionIds)
      for (const id of workspaces.archivedSessionIds) ids.delete(id)
      return ids
    },
    conversationIds(key) {
      const attached = new Set(workspaces.get(key)?.sessionIds)
      return history
        .all(key)
        .map((row) => row.id)
        .filter((id) => attached.has(id))
    },
    createRoom,
    workspace,
    async run({ action, workspace = '', sessionId, recent, target, before }, signal) {
      if (action === 'earlier') return earlier(sessionId, target, before, signal)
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
      if (action === 'entry' && recent && lookup(recent) === workspace && isTeam.get(recent))
        return { sessionId: recent, workspace }
      if (!creating.has(workspace)) {
        creating.set(
          workspace,
          open(workspace, action === 'new', signal, recent).finally(() =>
            creating.delete(workspace),
          ),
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
  const local = openMemory(dir)
  const hub = controller(ctx, db, sessions, undefined, local)
  hub.startLearning()
  ctx.inject(['tools'], (c) => c.effect(() => c.tools.register(hub.services.plugins.tool)))
  ctx.inject(['tools'], (c) => c.effect(() => c.tools.register(hub.agentTool)))
  ctx.on('agent/turn-stopping', hub.stopping)
  ctx.provide('wttBotSessions', { owns: sessions.owns, allowsStep: hub.allowsStep })
  ctx.provide('wttBotReceiverV1', hub.receiver)
  const { register, list, execute } = hub.operations
  ctx.provide('wttBotOperationsV1', { register, list, execute })
  ctx.inject(['credentials'], () => {
    void hub.restore()
  })
  ctx.on('dispose', () => {
    hub.close()
    local.close()
    db.close()
  })
  // 先让时间等宿主中间件补充上下文，再决定是否由本轮受邀成员独立作答。
  ctx.on(
    'agent/pre-step',
    (event, next) =>
      identify(
        event,
        next,
        sessions.native,
        hub.report,
        hub.dispatch,
        hub.invite,
        (agent, messages, goal) => {
          try {
            const found = discover(ctx, agent, messages, goal)
            hub.operations.observe(agent, found)
            const binding = hub.settings.binding(agent.id)
            return { ...found, delegated: !!binding.delegated, bindingRevision: binding.revision }
          } catch (e) {
            console.warn('WTT Bot 读取当前工具目录失败', e.message)
            return { text: '当前无法核实插件目录，请以实际可用工具为准。' }
          }
        },
        hub.support,
        hub.services.memory,
        hub.begin,
      ),
    { prepend: true },
  )
  ctx.effect(() =>
    ctx.connection.fetch.register({
      path: '/api/wtt-bot',
      methods: ['POST'],
      requestBody: 'buffered',
      async fetch(req) {
        try {
          if (
            req.headers.get('x-wtt-bot') !== '1' ||
            req.headers.get('sec-fetch-site') === 'cross-site'
          )
            return Response.json({ error: '无效来源' }, { status: 403 })
          const raw = await req.text()
          if (raw.length > 48000) throw Error('请求太长')
          const input = JSON.parse(raw)
          if (
            ([
              'space.select',
              'space.permission',
              'channel.save',
              'skills',
              'saveDefaults',
              'saveProfile',
              'deleteProfile',
              'restoreProfile',
              'manageMemories',
              'promoteMemory',
              'saveMemory',
              'forgetMemory',
              'learning',
              'team.memory',
              'team.delete',
              'team.restore',
              'team.pluginDecision',
              'team.answer',
              'brief.resume',
              'project.fill',
              'project.replan',
              'project.select',
              'project.canvas',
              'project.resubmit',
            ].includes(input.action) ||
              input.action?.startsWith('im.') ||
              input.action === 'team.send') &&
            (!req.headers.get('content-type')?.toLowerCase().startsWith('application/json') ||
              ![null, 'same-origin', 'none'].includes(req.headers.get('sec-fetch-site')))
          )
            return Response.json({ error: '请从 WTT Bot 本机界面操作' }, { status: 403 })
          const actor = ['entry', 'init', 'list', 'new', 'open', 'owns', 'earlier'].includes(
            input.action,
          )
            ? sessions
            : hub
          const result = await actor.run(input, req.signal)
          // 进入会话时一并返回本工作区名单。避免挂载主区域后再发一次阻塞首屏的请求。
          if (
            actor === sessions ||
            input.action === 'team.create' ||
            input.action === 'team.direct'
          ) {
            const sessionId = result.sessionId || (result.owned ? input.sessionId : null)
            if (sessionId)
              result.directory = await hub.run({ action: 'team.list', sessionId }, req.signal)
          }
          return Response.json(result, { headers: { 'cache-control': 'no-store' } })
        } catch (error) {
          return Response.json({ error: error.message }, { status: 400 })
        }
      },
    }),
  )
}
