import { chief } from './team-routing.mjs'
import { mobileTasks } from './mobile-tasks.mjs'

export function channels(ctx, db, sessions, services, settings, tasks, chats) {
  const assistant = mobileTasks(ctx, db, services, settings, tasks, chats)
  function connection() {
    const wx = ctx.get('wttWeChatV1')
    if (wx?.api !== 1 || wx.id !== 'wtt-creation-workbench')
      throw Error('请更新并启用 WTT 创作工作台 0.69.0 或更高版本')
    return wx
  }

  function list(workspace, wx) {
    const current = wx.current()
    if (!current) throw Error('请先完成微信绑定')
    const { version, target, position } = current
    const rooms = chats.rooms(workspace)
    const bots = settings.profiles(workspace).filter((b) => b.enabled)
    const roster = [chief, ...bots]
    const options = [
      { kind: 'workbench', id: 'workbench', name: '工作台小瓦' },
      { kind: 'chief', id: chief.id, name: '小瓦 · 总助手' },
      ...bots.map(({ id, name, revision }) => ({ kind: 'dm', id, name, revision })),
      ...rooms
        .filter((r) => r.type === 'group' && roster.some((b) => b.id === r.owner))
        .map((r) => ({ kind: 'group', id: r.session, name: r.title, revision: r.revision })),
    ]
    const room = rooms.find((r) => r.session === target?.session && target.workspace === workspace)
    const selected = target
      ? room &&
        options.find(
          (o) =>
            o.kind === target.kind && o.id === (room.type === 'group' ? room.session : room.owner),
        )
      : options[0]
    const mobile = rooms.find((r) => r.type === 'dm' && r.owner === chief.id)
    const binding = mobile ? settings.binding(mobile.session) : null
    let courses = [],
      courseError = ''
    try {
      courses = services.find('exam')?.projects() || []
    } catch {
      courseError = '题库项目暂不可用'
    }
    return {
      version,
      options,
      selected: selected || null,
      sessionId: selected ? room?.session : null,
      elsewhere: !!target && target.workspace !== workspace,
      position,
      courses,
      courseError,
      course: binding?.course,
      bindingRevision: binding?.revision || 0,
      moved:
        target?.kind === 'chief' &&
        (binding?.canvas?.projectId !== position?.projectId ||
          binding?.canvas?.canvasId !== (position?.canvasId ?? undefined)),
    }
  }

  async function manage(p, workspace, signal) {
    const wx = connection()
    const state = list(workspace, wx)
    if (p.action === 'channel.info') return state
    if (p.action !== 'channel.save' || p.confirmed !== true) throw Error('请先确认接待设置')
    const pick = state.options.find(
      (o) => o.kind === p.kind && o.id === p.id && o.revision === p.revision,
    )
    if (!pick || p.version !== state.version) throw Error('接待设置已变化，请刷新后核对')
    signal.throwIfAborted()
    const { kind, id } = pick
    let receiver = null
    let move, course
    if (kind === 'chief') {
      if (state.position?.projectId !== p.projectId || state.position?.canvasId !== p.canvasId)
        throw Error('微信工作位置已变化，请重新核对')
      if (p.move) {
        if (!p.move.projectId || !p.move.canvasId || !wx.check)
          throw Error('请选择有效的工作项目和画布')
        move = { from: state.position, projectId: p.move.projectId, canvasId: p.move.canvasId }
      }
      course = state.courses.find((c) => c.id === p.course?.id && c.epoch === p.course?.epoch)
      if (p.course && !course) throw Error('题库项目已变化，请重新选择')
      if (p.bindingRevision !== state.bindingRevision) throw Error('项目已更新，请刷新后重试')
    } else if (p.move || p.course) throw Error('请先选择总助手')
    wx.check?.(state.version, move)
    if (kind !== 'workbench') {
      const session =
        kind === 'group' ? id : (await chats.direct(p.sessionId, workspace, id, signal)).sessionId
      receiver = { kind, workspace, session }
      chats.describe(receiver)
      if (
        sessions.workspace(p.sessionId) !== workspace ||
        wx !== connection() ||
        wx.current()?.version !== state.version
      )
        throw Error('微信或工作区已变化，请刷新')
      if (kind === 'chief') {
        const original = wx.current().position
        if (original?.canvasId !== p.canvasId || original?.projectId !== p.projectId)
          throw Error('微信工作位置已变化，请重新核对')
        wx.check?.(state.version, move)
        const position = move || original
        const current = settings.binding(session)
        if (p.bindingRevision !== current.revision) throw Error('项目已更新，请刷新后重试')
        const same =
          current.canvas &&
          position?.projectId === current.canvas.projectId &&
          position.canvasId === current.canvas.canvasId
        // 只在用户核对过位置并保存时绑定专属会话。其他会话的来源和任务不变。
        if (!same || course?.id !== current.course?.id || course?.epoch !== current.course?.epoch) {
          await settings.bind(
            session,
            {
              revision: current.revision,
              course: course || null,
              ...(same ? {} : { canvas: position?.canvasId ? position : null }),
            },
            signal,
          )
        }
      }
    }
    signal.throwIfAborted()
    if (sessions.workspace(p.sessionId) !== workspace || wx !== connection())
      throw Error('微信或工作区已变化，请刷新')
    if (kind === 'dm') settings.profile(workspace, id, pick.revision)
    wx.select(state.version, receiver, move)
    return list(workspace, wx)
  }

  const bridge = {
    id: 'wtt-bot',
    api: 1,
    describe: chats.describe,
    async receive(event) {
      const { target, text, requestId, current, signal } = event
      if (!current() || signal.aborted || !target?.id || !/^[a-f0-9-]{36}$/i.test(requestId))
        throw Error('接待请求已失效')
      chats.describe(target)
      const bound = connection().target()
      if (!bound || ['id', 'kind', 'session', 'workspace'].some((k) => target[k] !== bound[k]))
        throw Error('接待对象已变化，请刷新')
      if (target.kind === 'chief') {
        const answer = await assistant(event)
        if (answer) return answer
      }
      if (!current() || signal.aborted) throw Error('接待已更改')
      return chats.receive({ ...event, text: text.trim() })
    },
  }
  return { manage, bridge }
}
