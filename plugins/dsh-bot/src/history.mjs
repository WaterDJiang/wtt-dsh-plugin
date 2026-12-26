// 仅用宿主已投影的摘要，不打开会话或遍历消息。
export function conversations(ids, workspace, spaces, sessions) {
  const space = spaces.items.find((w) => w.workspaceId === workspace)
  if (!space) return []
  const attached = new Set(space.sessionIds)
  const archived = new Set(spaces.archivedSessionIds)
  const pins = new Map(spaces.pinnedSessionIds.map((id, index) => [id, index]))
  const rows = []
  for (const id of ids) {
    const item = sessions.byId[id]
    if (!attached.has(id) || !item || item.blank || item.parentId || item.cwd !== space.path)
      continue
    const time = item.updatedAt
    rows.push({
      id,
      time,
      running: item.running,
      archived: archived.has(id),
      pin: pins.get(id),
      title:
        item.title?.trim() ||
        '对话 · ' +
          new Date(time).toLocaleString('zh-CN', {
            month: 'numeric',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
            hour12: false,
          }),
    })
  }
  return rows.sort((a, b) => (a.pin ?? Infinity) - (b.pin ?? Infinity) || b.time - a.time)
}

export function dayLabel(row, today = new Date()) {
  if (row.pin != null && !row.archived) return '置顶'
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate())
  if (row.time >= start.getTime()) return '今天'
  start.setDate(start.getDate() - 1)
  return row.time >= start.getTime() ? '昨天' : '更早'
}

// 冷启动时 refresh 可能与已有的目录请求合并。等目标行真正进入宿主目录再申请引用。
export async function waitForSession(sessions, id, timeout = 5000) {
  const ready = () => !!sessions.list.getSnapshot().byId[id]
  if (ready()) return
  await sessions.refresh()
  if (ready()) return
  await new Promise((resolve, reject) => {
    const stop = sessions.list.subscribe(check)
    const timer = setTimeout(() => {
      stop()
      reject(Error('暂时无法打开这段对话，请稍后重试'))
    }, timeout)
    function check() {
      if (!ready()) return
      clearTimeout(timer)
      stop()
      resolve()
    }
    check()
  })
}

// 旧话题只展示可见正文。原生卡片与权限检查仍在原话题内进行。
export function transcriptPage({ records, hasMore }, before) {
  const next = hasMore ? records[0]?.event?.seq : null
  if (hasMore && (!Number.isSafeInteger(next) || next <= 0 || (before != null && next >= before)))
    throw Error('无法继续读取，请打开原对话')
  const messages = []
  for (const { event } of records) {
    if (event?.surfaceOp !== 'append') continue
    const user = event.type === 'user/message' && event.data?.source?.kind === 'user'
    const body = user ? event.data : event.type === 'assistant/message' ? event.data?.message : null
    if (!Array.isArray(body?.content)) continue
    const text = body.content
      .filter((part) => part?.type === 'text' && typeof part.text === 'string')
      .map((part) => part.text)
      .join('\n')
      .trim()
    if (text)
      messages.push({
        seq: event.seq,
        time: event.time,
        user,
        text: text.length > 16000 ? text.slice(0, 16000) + '…（完整内容见原对话）' : text,
      })
  }
  return { messages, next }
}
