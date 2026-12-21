import { randomUUID, createHash } from 'node:crypto'
import { inventory } from './capabilities.mjs'
import { taskKinds } from './profiles.mjs'

// 此接口仅在 DSH 插件进程开放。能力出现在清单中不构成授权，原插件保留真实授权和回执校验。
const valid = /^(?:@[\w.-]+\/)?[\w.-]+$/
const digest = (value) => createHash('sha256').update(JSON.stringify(value)).digest('hex')
const features = {
  canvas: [
    ['read', '读原稿', 'source'],
    ['prepareDeck', '预览课件', 'lesson'],
    ['publish', '交付新卡', 'author', 'write'],
    ['delegate', '委托小小瓦', 'writer', 'task'],
  ],
  exam: [
    ['preview', '命题预览', 'exam'],
    ['publish', '确认入库', 'publish', 'write'],
  ],
  stock: [['quote', '读取行情', 'quote']],
  knowledge: [
    ['search', '引用原文', 'library'],
    ['memories', '读取记忆', 'memory'],
  ],
}
export function operationList(services, profiles, binding) {
  return services.catalog().map(({ id, key, version }) => {
    const api = services.find(key)
    const actions = []
    for (const [method, label, right, mode = 'read'] of features[key] || []) {
      if (!api || (mode !== 'read' && binding.readOnly)) continue
      if (
        mode === 'task'
          ? !['prepare', 'submit', 'status'].every((f) => typeof api.delegate?.[f] === 'function')
          : typeof api[method] !== 'function'
      )
        continue
      if (mode === 'write' && typeof api.receipt !== 'function') continue
      const actors = profiles
        .filter((p) => {
          if (!p.enabled) return false
          const roles = taskKinds(p)
          if (right === 'author')
            return (
              roles.some((r) => ['lesson', 'writer'].includes(r)) &&
              (p.kind === 'custom' || p.rights.includes('write'))
            )
          if (right === 'library') return p.rights.includes('library') && p.libraries?.length
          if (right === 'memory') return p.rights.includes('memory') && p.memory?.length
          if (right === 'writer' || right === 'lesson')
            return roles.includes(right) && (p.kind === 'custom' || p.rights.includes('write'))
          return p.rights.includes(right) || roles.includes(right)
        })
        .map((p) => p.id)
      if (!actors.length) continue
      const action = api.actions?.[method]
      actions.push({
        method,
        label,
        actors,
        mode,
        inputs: action?.args,
        returns: action?.returns,
        receipt: mode === 'write',
        query: mode === 'task',
        control: mode === 'task' && typeof api.delegate.control === 'function',
        access: action?.access || mode,
        protocol: mode === 'task' ? api.delegate.protocol || 1 : undefined,
      })
    }
    const exposed = api?.agent?.actions
    if (exposed) {
      for (const [method, { label, args, risk }] of Object.entries(exposed)) {
        if (binding.readOnly && !['read', 'scope'].includes(risk)) continue
        if (actions.some((a) => a.method === method)) continue
        actions.push({
          method,
          label,
          inputs: args,
          access: risk,
          mode: risk === 'read' ? 'read' : 'confirm',
          actors: ['xiaowa', ...profiles.filter((p) => p.enabled).map((p) => p.id)],
        })
      }
    }
    return { id, version, actions }
  })
}

const keyPattern = /^[a-zA-Z][\w.-]{0,63}$/
const checked = /^[A-Za-z0-9._:-]{1,160}$/
export function pluginOperations(ctx, db, services, sessions, settings) {
  const providers = new Map()
  const observed = new Map()
  db.exec(`CREATE TABLE IF NOT EXISTS bot_external_operation(
    id TEXT PRIMARY KEY,session TEXT NOT NULL REFERENCES bot_session(id),scope TEXT NOT NULL,
    plugin TEXT NOT NULL,method TEXT NOT NULL,fingerprint TEXT NOT NULL,
    state TEXT NOT NULL,remote TEXT,result TEXT,updated INTEGER NOT NULL)`)
  function register(api) {
    if (
      !valid.test(api.name) ||
      !api.version ||
      !Array.isArray(api.actions) ||
      providers.has(api.name) ||
      typeof api.allowed !== 'function'
    )
      throw Error('无效或重复的插件登记')
    const active = { api, generation: randomUUID() }
    providers.set(api.name, active)
    return () => {
      if (providers.get(api.name) === active) providers.delete(api.name)
    }
  }
  function observe(agent, found) {
    if (!sessions.native(agent.id)) return
    if (observed.size > 48) observed.delete(observed.keys().next().value)
    observed.set(agent.id, {
      agent: new WeakRef(agent),
      tools: found.tools,
      skills: found.skills,
      workspace: sessions.workspace(agent.id),
    })
  }
  async function list(sessionId, botId = 'xiaowa') {
    const workspace = sessions.workspace(sessionId)
    if (!workspace) throw Error('原会话不可用')
    const installed = await inventory(ctx)
    const binding = settings.binding(sessionId)
    const select = () =>
      settings.profiles(workspace).filter((p) => botId === 'xiaowa' || p.id === botId)
    const profiles = select()
    const subject = { sessionId, workspace, botId, revision: binding.revision }
    const who = (rows) =>
      botId === 'xiaowa' ? settings.defaults(workspace) : rows.find((p) => p.enabled)
    const actor = who(profiles)
    const identity = (rows) =>
      digest([who(rows)?.revision, rows.map((p) => [p.id, p.revision, p.enabled])])
    const initial = identity(profiles)
    const native = sessions.native(sessionId)
    const extensions = []
    if (actor && native)
      for (const [name, { api, generation }] of providers) {
        if (
          !installed.entries.some(
            (e) =>
              e.name === name && e.status === '已启用' && (!e.version || e.version === api.version),
          )
        )
          continue
        for (const a of api.actions) {
          if (
            !keyPattern.test(a?.id) ||
            !['read', 'write', 'task'].includes(a.access) ||
            a.cost !== 'none' ||
            typeof api.execute !== 'function'
          )
            continue
          if (
            a.access !== 'read' &&
            (binding.readOnly ||
              !a.idempotent ||
              typeof api.inspect !== 'function' ||
              typeof api.approve !== 'function')
          )
            continue
          if (a.access === 'task' && typeof api.status !== 'function') continue
          const declaration = digest([a, api.version])
          if ((await api.allowed({ ...subject }, a.id)) !== true) continue
          if (
            providers.get(name)?.generation !== generation ||
            declaration !== digest([a, api.version]) ||
            !api.actions.includes(a)
          )
            throw Error('插件能力已变更，请刷新')
          extensions.push({
            name,
            method: a.id,
            mode: a.access,
            version: api.version,
            scope: digest([
              subject,
              actor.revision,
              api.version,
              generation,
              a.id,
              a.access,
              a.cost,
            ]),
            query: a.access === 'task',
            receipt: a.access !== 'read',
          })
        }
      }
    const view = observed.get(sessionId)
    const agent = view?.agent.deref()
    let tools = [],
      skills = []
    if (native && agent && view.workspace === workspace && botId === 'xiaowa') {
      try {
        const live = (agent.ctx || ctx).get('tools')?.getAll(agent) || []
        tools = view.tools.filter((name) => live.some((t) => t.name === name))
        if (tools.includes('skill')) skills = [...view.skills]
      } catch {
        observed.delete(sessionId)
      }
    }
    if (
      sessions.workspace(sessionId) !== workspace ||
      settings.binding(sessionId).revision !== subject.revision ||
      sessions.native(sessionId) !== native ||
      identity(select()) !== initial
    )
      throw Error('当前授权已变化')
    return {
      ...installed,
      plugins: operationList(services, profiles, binding),
      extensions,
      tools,
      skills,
    }
  }

  async function execute(request, signal) {
    const { sessionId, botId = 'xiaowa', scope, name, method, operationId: id } = request
    if (!checked.test(id) || typeof id !== 'string') throw Error('缺少原始操作编号')
    const provider = providers.get(name)
    const input = structuredClone(request.input)
    const validScope = async () => {
      signal?.throwIfAborted()
      const result = await list(sessionId, botId)
      const current = result.extensions.find(
        (e) => e.scope === scope && e.name === name && e.method === method,
      )
      if (!provider || provider !== providers.get(name) || !current)
        throw Error('插件或授权已变化，暂停操作并保留原编号')
      signal?.throwIfAborted()
      return current
    }
    const action = await validScope()
    const { api } = provider
    const payload = {
      id,
      sessionId,
      workspace: sessions.workspace(sessionId),
      botId,
      method,
      input,
    }
    if (action.mode === 'read') {
      const result = await api.execute(payload, signal)
      await validScope()
      if (result?.id !== id || result.state !== 'done' || !result.source)
        throw Error('没有可核对的读取来源')
      return result
    }
    const fingerprints = digest([sessionId, botId, name, method, api.version, input])
    let prior = db.prepare('SELECT * FROM bot_external_operation WHERE id=?').get(id)
    if (prior && (prior.fingerprint !== fingerprints || prior.session !== sessionId))
      throw Error('已使用此操作编号，请核对原任务')
    if (!prior) {
      if (
        !request.approval ||
        (await api.approve(structuredClone(payload), request.approval, signal)) !== true
      )
        throw Error('请先完成原插件授权')
      await validScope()
      const inserted = db
        .prepare(
          "INSERT OR IGNORE INTO bot_external_operation VALUES(?,?,?,?,?,?,'submitted',NULL,NULL,?)",
        )
        .run(id, sessionId, scope, name, method, fingerprints, Date.now())
      if (!inserted.changes) throw Error('正在提交原请求，请查看进度')
      await api.execute(structuredClone(payload), signal)
      await validScope()
    }
    const receipt = await api.inspect(structuredClone(payload), signal)
    await validScope()
    if (
      receipt?.id !== id ||
      !checked.test(receipt.remoteId || '') ||
      (prior && prior.remote && prior.remote !== receipt.remoteId)
    )
      throw Error('执行端回执不明，禁止重复提交')
    const remote = receipt.remoteId
    const result = action.query ? await api.status({ ...payload, remote }, signal) : receipt
    await validScope()
    if (
      result?.id !== id ||
      result.remoteId !== remote ||
      !['accepted', 'running', 'paused', 'failed', 'cancelled', 'done'].includes(result.state) ||
      (result.state === 'done' && !checked.test(result.version || ''))
    )
      throw Error('结果尚未核实')
    const changed = db
      .prepare(
        "UPDATE bot_external_operation SET state=?,remote=?,result=?,updated=? WHERE id=? AND state NOT IN ('done','failed','cancelled') AND (remote IS NULL OR remote=?)",
      )
      .run(result.state, remote, result.version || null, Date.now(), id, remote)
    if (!changed.changes) {
      prior = db.prepare('SELECT * FROM bot_external_operation WHERE id=?').get(id)
      if (
        prior.state !== result.state ||
        prior.remote !== remote ||
        prior.result !== (result.version || null)
      )
        throw Error('终态或版本已变化，请核对原回执')
    }
    return result
  }
  return { observe, list, register, execute }
}
