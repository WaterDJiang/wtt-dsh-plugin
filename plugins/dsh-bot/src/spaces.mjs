// 工作区沿用工作台项目 ID。DSH 工作区内共享资源预设，实际选择保留在各自的会话。
export function spaces(db, services, settings, sessions) {
  db.exec(`CREATE TABLE IF NOT EXISTS bot_space (
    workspace TEXT, project TEXT, preset TEXT NOT NULL, used INTEGER NOT NULL,
    PRIMARY KEY(workspace,project));
    CREATE TABLE IF NOT EXISTS bot_space_default(workspace TEXT PRIMARY KEY,project TEXT NOT NULL)`)
  const defaults = db.prepare('SELECT project FROM bot_space_default WHERE workspace=?')
  const presets = db.prepare('SELECT * FROM bot_space WHERE workspace=? ORDER BY used DESC')
  function list(workspace, session) {
    const provider = services.find('canvas')
    const binding = settings.binding(session)
    const saved = new Map(presets.all(workspace).map((r) => [r.project, r]))
    const projects = (provider?.projects?.() || [])
      .map((p) => ({
        ...p,
        used: saved.get(p.id)?.used || 0,
        preset: JSON.parse(saved.get(p.id)?.preset || '{}'),
      }))
      .sort((a, b) => b.used - a.used)
    const projectId = binding.projectId || binding.canvas?.projectId || ''
    const fallback = defaults.get(workspace)?.project || ''
    const root = provider?.defaultProject?.()
    return {
      projects,
      binding,
      projectId,
      fallback,
      root,
      canChooseParent: typeof provider?.registerSpaceAt === 'function',
      name:
        projects.find((p) => p.id === projectId)?.name || (projectId ? '工作区失效' : '默认工作区'),
    }
  }
  function choose(items, name) {
    let hits = items.filter((p) => p.name === name)
    if (!hits.length) hits = items.filter((p) => p.name === name.replace(/(工作区|项目)$/, ''))
    if (hits.length !== 1)
      throw Error(hits.length ? '同名工作区或资源，请在桌面选择' : '找不到指定的工作区或资源')
    return hits[0]
  }
  function candidate(workspace, session, projectId, overrides = {}) {
    const { projects } = list(workspace, session)
    const project = projects.find((p) => p.id === projectId)
    if (!projectId) return { projectId: '', canvas: null, course: null, libraries: [], stock: null }
    if (!project) throw Error('找不到指定的工作区')
    const config = { ...project.preset, ...overrides }
    const boards = services.get('canvas').canvases(projectId)
    const canvasId = config.canvasId ?? (boards.length === 1 ? boards[0].id : null)
    if (canvasId && !boards.some((c) => c.id === canvasId)) throw Error('请选择有效的画布')
    return {
      projectId,
      canvas: canvasId ? { projectId, canvasId } : null,
      course: config.course || null,
      libraries: config.libraries || [],
      stock: null,
    }
  }
  async function select(workspace, session, p, signal, guard = () => {}) {
    const state = list(workspace, session)
    if (state.binding.revision !== p.revision) throw Error('工作区已更新，请刷新后重试')
    function check() {
      signal.throwIfAborted()
      guard()
      if (sessions.workspace(session) !== workspace) throw Error('原会话已归档或移出工作区')
    }
    check()
    let projectId = p.projectId
    if (p.parent !== undefined && !p.create) throw Error('新建工作区需要名称')
    if (p.path && p.create) throw Error('请选择一种新建方式')
    if (!p.path && !p.create && typeof projectId !== 'string') throw Error('请选择工作区')
    if (p.create || p.path) {
      if (p.confirmed !== true || state.binding.readOnly)
        throw Error('请先确认可在此目录创建工作区')
      if (p.create && state.projects.some((r) => r.name === p.create))
        throw Error('同名工作区已存在')
      const canvas = services.get('canvas', 'registerSpace')
      projectId =
        p.parent === undefined
          ? canvas.registerSpace({ name: p.create, path: p.path })
          : services.get('canvas', 'registerSpaceAt').registerSpaceAt(p.parent, p.create)
    }
    const selection = candidate(workspace, session, projectId, p.options)
    if (selection.libraries.length) {
      const libs = await services.get('knowledge').libraries(workspace, signal)
      if (
        !Array.isArray(selection.libraries) ||
        !selection.libraries.every((id) => libs.some((l) => l.enabled && l.id === id))
      )
        throw Error('资料库已变化，请检查授权')
    }
    check()
    const current = settings.binding(session)
    if (current.revision !== p.revision) throw Error('工作区已更新，请刷新后重试')
    const bound = await settings.bind(session, { ...selection, revision: p.revision }, signal, {
      projectId,
      libraries: selection.libraries,
      spaceRevision: p.revision + 1,
    })
    if (settings.binding(session).revision !== bound.revision)
      throw Error('工作区已更新，请刷新后重试')
    if (projectId) {
      const preset = {
        canvasId: bound.canvas?.canvasId || '',
        course: bound.course,
        libraries: selection.libraries,
      }
      db.prepare('INSERT OR REPLACE INTO bot_space VALUES (?,?,?,?)').run(
        workspace,
        projectId,
        JSON.stringify(preset),
        Date.now(),
      )
    }
    if (p.makeDefault)
      db.prepare('INSERT OR REPLACE INTO bot_space_default VALUES (?,?)').run(workspace, projectId)
    return list(workspace, session)
  }
  const initializing = new Map()
  async function initialize(workspace, session, signal, guard) {
    const projectId = defaults.get(workspace)?.project
    if (!projectId || settings.binding(session).revision) return
    if (!initializing.has(session)) {
      initializing.set(
        session,
        select(workspace, session, { projectId, revision: 0 }, signal, guard).finally(() =>
          initializing.delete(session),
        ),
      )
    }
    await initializing.get(session)
  }
  return { list, select, initialize, choose, candidate }
}
