import { memoryResources } from './private-memory.mjs'
import { randomUUID } from 'node:crypto'
import { readTogether } from './work-graph.mjs'
import { roles, allowed, baseProfile, validateProfile } from './profiles.mjs'
import { validatePersona } from './persona.mjs'
import { panels } from './routes.mjs'

const providers = {
  canvas: ['wttCanvasV1', 'wtt-creation-workbench'],
  stock: ['wttStockV1', 'wtt-wanalysis'],
  exam: ['wttExamV1', 'wtt-course-exam'],
  knowledge: ['wttKnowledgeV1', 'wtt-knowledge'],
}

export function directory(ctx, local) {
  let last, combined
  function resources() {
    const external = find('knowledge')
    if (!local) return external
    if (!combined || last !== external) {
      last = external
      combined = memoryResources(local, ctx, external)
    }
    return combined
  }
  function find(key) {
    const [service, id] = providers[key]
    const api = ctx.get(service)
    return api?.id === id && api.api === 1 ? api : null
  }
  function get(key, method) {
    const api = find(key)
    if (!api || (method && typeof api[method] !== 'function')) {
      const title = panels.find((p) => p[0] === providers[key][1])[2]
      throw Error(title + '未接入所需能力，请启用或更新插件')
    }
    return api
  }
  const catalog = () =>
    Object.keys(providers).map((key) => {
      const api = find(key)
      const [id, , name] = panels.find((row) => row[0] === providers[key][1])
      return {
        key,
        id,
        name,
        version: api?.version,
        actions: api?.actions,
        structured: key === 'knowledge' && ctx.get('wttStructuredV1')?.api === 1,
        settings: api?.settings,
        view: api?.view,
      }
    })
  return { get, find, catalog, resources }
}

export function preferences(db, services) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS bot_profile (
      workspace TEXT NOT NULL, id TEXT NOT NULL, revision INTEGER NOT NULL, config TEXT NOT NULL,
      PRIMARY KEY(workspace,id));
    CREATE TABLE IF NOT EXISTS bot_skill_defaults (
      workspace TEXT PRIMARY KEY, revision INTEGER NOT NULL, skills TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS bot_binding (
      session TEXT PRIMARY KEY REFERENCES bot_session(id), revision INTEGER NOT NULL, target TEXT NOT NULL);
  `)
  function defaults(workspace) {
    const row = db.prepare('SELECT * FROM bot_skill_defaults WHERE workspace=?').get(workspace)
    return row
      ? { revision: row.revision, persona: {}, ...JSON.parse(row.skills) }
      : { revision: 0, skills: [], recall: false, persona: {} }
  }
  function saveDefaults(
    workspace,
    revision,
    skills,
    recall,
    persona,
    disableTaskRecall,
    structured,
  ) {
    const old = defaults(workspace)
    if (old.revision !== revision) throw Error('小瓦的设置已变化，请刷新')
    // 旧客户端只提交技能和读取开关。仅修改人格不能改动此前按当次委托生效的记忆范围。
    const saved = persona === undefined ? old.persona : validatePersona(persona)
    const inheritDelegated =
      disableTaskRecall !== true &&
      persona !== undefined &&
      !recall &&
      !old.recall &&
      (revision === 0 || old.inheritDelegated === true) &&
      JSON.stringify(skills) === JSON.stringify(old.skills)
    db.prepare('INSERT OR REPLACE INTO bot_skill_defaults VALUES(?,?,?)').run(
      workspace,
      revision + 1,
      JSON.stringify({
        skills,
        recall,
        persona: saved,
        ...((structured ?? old.structured) === false && { structured: false }),
        ...(inheritDelegated && { inheritDelegated }),
      }),
    )
    return defaults(workspace)
  }
  function profiles(workspace, deleted = false) {
    const index = new Map(Object.keys(roles).map((kind) => [kind, baseProfile(kind)]))
    for (const { id, config } of db
      .prepare('SELECT id,config FROM bot_profile WHERE workspace=? ORDER BY rowid')
      .all(workspace))
      index.set(id, JSON.parse(config))
    return [...index.values()].filter((p) => !!p.deleted === deleted)
  }
  function profile(workspace, id, revision) {
    const p = profiles(workspace).find((item) => item.id === id)
    if (!p) throw Error('找不到这个机器人')
    if (revision !== undefined && p.revision !== revision)
      throw Error('机器人配置已改变，请刷新并重新确认')
    return p
  }
  async function save(workspace, input, signal) {
    const p = validateProfile(input)
    if (p.name === '小瓦' || /[@＠\p{Cc}]/u.test(p.name))
      throw Error('名称不能为小瓦，也不能包含 @ 或控制字符')
    if (p.libraries.length && p.enabled) {
      const libs = await services.get('knowledge').libraries(workspace, signal)
      for (const binding of p.libraries)
        if (!libs.some((l) => l.id === binding.id && l.enabled))
          throw Error('绑定的资料库不可用，请检查授权')
    }
    signal?.throwIfAborted()
    const existing = profiles(workspace)
    if (existing.some((other) => other.id !== p.id && other.name === p.name))
      throw Error('已有同名机器人')
    if (!p.id) {
      if (existing.length >= 50) throw Error('每个工作区最多 50 个机器人')
      p.id = randomUUID()
      p.revision = 0
    } else if (profile(workspace, p.id, p.revision).kind !== p.kind)
      throw Error('不能更换已建机器人的类型')
    if (!Number.isSafeInteger(p.revision)) throw Error('缺少配置版本')
    const next = { ...p, revision: p.revision + 1 }
    const result = db
      .prepare(
        `INSERT INTO bot_profile VALUES(?,?,?,?)
      ON CONFLICT(workspace,id) DO UPDATE SET revision=excluded.revision,config=excluded.config
      WHERE bot_profile.revision=excluded.revision-1`,
      )
      .run(workspace, p.id, next.revision, JSON.stringify(next))
    if (!result.changes) throw Error('配置已更新，请刷新')
    return next
  }
  function archive(workspace, id, revision, restore) {
    const bot = profiles(workspace, restore).find((p) => p.id === id)
    if (!bot || bot.revision !== revision) throw Error('机器人已变化，请刷新')
    if (id === 'xiaowa') throw Error('小瓦不可删除')
    if (restore) {
      const active = profiles(workspace)
      if (active.length >= 50) throw Error('每个工作区最多 50 个机器人')
      if (active.some((p) => p.name === bot.name)) throw Error('已有同名机器人，请先更名')
    }
    const next = { ...bot, enabled: false, revision: revision + 1 }
    if (restore) delete next.deleted
    else next.deleted = true
    const result = db
      .prepare(
        `INSERT INTO bot_profile VALUES(?,?,?,?)
      ON CONFLICT(workspace,id) DO UPDATE SET revision=excluded.revision,config=excluded.config
      WHERE bot_profile.revision=excluded.revision-1`,
      )
      .run(workspace, id, next.revision, JSON.stringify(next))
    if (!result.changes) throw Error('机器人已变化，请刷新')
    return next
  }
  function binding(session) {
    const row = db.prepare('SELECT revision,target FROM bot_binding WHERE session=?').get(session)
    return row
      ? { revision: row.revision, ...JSON.parse(row.target) }
      : { revision: 0, canvas: null, course: null, source: null, stock: null }
  }
  // 只保存业务方确认过的标识、版本和名称，不信任客户端传入的内容、目录或标题。
  async function bind(session, selection, signal, space = {}) {
    const { canvas, course, source, stock, revision } = selection
    const previous = binding(session)
    if (previous.revision !== revision) throw Error('项目选择已更新，请刷新')
    const next = {
      canvas: null,
      course: null,
      source: null,
      stock: null,
      projectId: previous.projectId || previous.canvas?.projectId || '',
      libraries: previous.libraries || [],
      readOnly: !!previous.readOnly,
      ...(previous.reviewTeam ? { reviewTeam: true } : {}),
      ...(previous.delegated === true ? { delegated: true } : {}),
      spaceRevision: previous.spaceRevision || 0,
      ...space,
    }
    if (!next.delegated || next.reviewTeam || next.readOnly) delete next.delegated
    if (!Object.hasOwn(selection, 'canvas') && !Object.hasOwn(selection, 'source')) {
      next.canvas = previous.canvas
      next.source = previous.source
    }
    if (!Object.hasOwn(selection, 'course')) next.course = previous.course
    if (!Object.hasOwn(selection, 'stock')) next.stock = previous.stock
    if (canvas) {
      const provider = services.get('canvas')
      next.canvas = provider.check(canvas)
      const project = provider.projects().find((row) => row.id === canvas.projectId)
      if (!project) throw Error('未登记此创作项目')
      next.canvas.projectName = project.name
      if (next.projectId !== canvas.projectId) {
        next.projectId = canvas.projectId
        next.libraries = []
        if (!Object.hasOwn(selection, 'course')) next.course = null
      }
      if (source) {
        if (source.projectId !== canvas.projectId || source.canvasId !== canvas.canvasId)
          throw Error('所选材料与目标画布不符')
        next.source = (await provider.read(source, signal)).source
      }
    } else if (source) throw Error('请先选择画布')
    if (course) next.course = services.get('exam').check(course)
    if (stock) {
      const quote = await services.get('stock').quote(stock)
      next.stock = {
        databaseId: quote.databaseId,
        symbol: quote.symbol,
        name: quote.name,
        period: quote.period,
      }
    }
    signal?.throwIfAborted()
    const { changes } = db
      .prepare(
        `INSERT INTO bot_binding VALUES(?,?,?)
      ON CONFLICT(session) DO UPDATE SET revision=excluded.revision,target=excluded.target
      WHERE bot_binding.revision=excluded.revision-1`,
      )
      .run(session, revision + 1, JSON.stringify(next))
    if (!changes) throw Error('其他窗口已更改项目，请刷新')
    return { ...next, revision: revision + 1 }
  }
  return { profiles, profile, save, binding, bind, defaults, saveDefaults, archive }
}

export async function retrieve(
  services,
  workspace,
  profile,
  { query, optional = [] },
  signal,
  fallbacks = [],
) {
  const required = profile.libraries.filter((l) => l.mode !== 'optional')
  if (
    !Array.isArray(optional) ||
    optional.some((id) => !profile.libraries.some((l) => l.id === id))
  )
    throw Error('未绑定这个资料库')
  const libraries = profile.libraries.filter(
    (l) => l.mode !== 'optional' || optional.includes(l.id),
  )
  if (libraries.length) allowed(profile, 'library')
  const knowledge = services.resources?.() ?? services.find('knowledge')
  if (!knowledge?.search && libraries.length) throw Error('请启用记忆知识库')
  if (!knowledge) return { evidence: [], notes: [] }
  const epoch = knowledge.revision()
  const evidence = [],
    notes = []
  const batches = await readTogether(
    libraries,
    async (library) => {
      const queries = required.includes(library) ? [query, ...fallbacks.slice(0, 2)] : [query]
      for (const q of queries) {
        signal?.throwIfAborted()
        if (epoch !== knowledge.revision()) throw Error('资料或记忆授权已变化，请重试')
        const hits = await knowledge.search({ workspace, lib: library.id, query: q }, signal)
        if (hits.length) return hits
      }
      return []
    },
    signal,
  )
  for (const [index, library] of libraries.entries()) {
    const hits = batches[index]
    if (!hits.length && required.includes(library))
      throw Object.assign(Error('已绑定的必查库没有命中，请核对主题和资料范围'), {
        code: 'WTT_REQUIRED_MISS',
      })
    for (const hit of hits.slice(0, 3)) {
      const { lib, library: name, path, hash, title, heading, page, first, last, body } = hit
      evidence.push({
        id: 'K' + (evidence.length + 1),
        lib,
        library: name,
        path,
        hash,
        title,
        heading,
        page,
        first,
        last,
        text: body.slice(0, 1400),
        mustCite: library.mode === 'cite',
      })
    }
  }
  if (profile.rights.includes('memory'))
    for (const scope of profile.memory) {
      if (scope === 'bot' && knowledge.dialogue) {
        const selected = await knowledge.dialogue(
          { workspace, botId: profile.id, query, op: 'recall' },
          signal,
        )
        notes.push(...selected.map(({ id, updated, body }) => ({ id, updated, body, scope })))
        continue
      }
      const rows = await knowledge.memories(
        { workspace, scope, botId: profile.id, query: scope === 'bot' ? undefined : query },
        signal,
      )
      notes.push(...rows.slice(0, 4))
      if (scope === 'project' && knowledge.shared)
        notes.push(...(await knowledge.shared(workspace, query, signal)))
    }
  if (knowledge.revision() !== epoch) throw Error('资料或记忆授权已变化，请重试')
  return { evidence, notes, epoch }
}
