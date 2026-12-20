import { chief } from './team-routing.mjs'
import { mobileTasks } from './mobile-tasks.mjs'

export function channels(ctx, db, sessions, services, settings, tasks, chats, places) {
  const assistant = mobileTasks(ctx, db, services, settings, tasks, chats, places)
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
      { kind: 'workbench', id: 'workbench', name: '小小瓦 · 创作工作台' },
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
    return {
      version,
      options,
      selected: selected || null,
      sessionId: selected ? room?.session : null,
      elsewhere: !!target && target.workspace !== workspace,
      position,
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
    if (p.move || p.course || p.projectId || p.canvasId) throw Error('请在对话中选择工作区')
    wx.check?.(state.version)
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
    }
    signal.throwIfAborted()
    if (sessions.workspace(p.sessionId) !== workspace || wx !== connection())
      throw Error('微信或工作区已变化，请刷新')
    if (kind === 'dm') settings.profile(workspace, id, pick.revision)
    wx.select(state.version, receiver)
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
  return { manage, bridge, assistant }
}
