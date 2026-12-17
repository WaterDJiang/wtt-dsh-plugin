// 只有消息渠道界面的固定操作走工作台原有同源接口。对话和任务没有通用请求入口。
export const states = {
  unbound: ['未连接', 'idle'],
  preparing: ['正在获取二维码', 'ongoing'],
  scan: ['等待扫码', 'warning'],
  scanned: ['请在手机上确认', 'ongoing'],
  pin: ['等待校验', 'warning'],
  connecting: ['已绑定，正在连接', 'ongoing'],
  online: ['已连接', 'done'],
  expired: ['授权已过期', 'error'],
  retrying: ['正在重连', 'ongoing'],
  elsewhere: ['已在另一台 DSH 运行', 'warning'],
}
export const isPairing = (phase) => ['preparing', 'scan', 'scanned', 'pin'].includes(phase)
export const unavailable = '请安装或启用 WTT 创作工作台，已有安装可检查更新。'

function payload(action, input) {
  const { projectId, canvasId, pairingId, parentProjectId, pin } = input
  switch (action) {
    case 'status':
      return {}
    case 'disconnect':
      return { routeVersion: input.routeVersion }
    case 'connect':
    case 'pair':
      if (!projectId) throw Error('请选择起始项目')
      return { canvasId: canvasId || undefined, routeVersion: input.routeVersion }
    case 'parent':
      if (!parentProjectId) throw Error('请选择存放目录')
      return { parentProjectId, routeVersion: input.routeVersion }
    case 'cancel':
    case 'pin':
      if (!pairingId) throw Error('请重新获取二维码')
      if (action === 'cancel') return { pairingId }
      if (typeof pin !== 'string' || !/^\d{1,10}$/.test(pin))
        throw Error('请输入手机微信显示的数字校验码')
      return { pairingId, pin }
    default:
      throw Error('不支持的微信操作')
  }
}

export async function wechat(action, input = {}, signal, base = document.baseURI) {
  const url = new URL('api/wtt-creation-workbench', base)
  const data = payload(action, input)
  if (action === 'connect' || action === 'pair') url.searchParams.set('projectId', input.projectId)
  const res = await fetch(url, {
    method: 'POST',
    mode: 'same-origin',
    credentials: 'same-origin',
    redirect: 'error',
    cache: 'no-store',
    signal,
    headers: { 'Content-Type': 'application/json', 'X-WTT-WeChat': '1' },
    body: JSON.stringify({ action: 'project-wechat-' + action, data }),
  })
  const value = await res.json().catch(() => null)
  if (res.status === 404 || res.status === 405 || !value) throw Error(unavailable)
  if (!res.ok || value.ok === false) {
    const message = typeof value.error === 'string' ? value.error : value.error?.message
    throw Error(message || '暂时无法读取微信连接，请重试')
  }
  if (
    !Object.hasOwn(states, value.phase) ||
    !Array.isArray(value.projects) ||
    typeof value.bound !== 'boolean'
  )
    throw Error(unavailable)
  return value
}

export function pickProject(rows, chosen, defaultId) {
  if (chosen) return rows.some((v) => v.id === chosen) ? chosen : ''
  return rows.find((v) => v.id === defaultId)?.id || rows[0]?.id || ''
}

export function projectLabel(projects, current) {
  return projects.some((p) => p.id !== current.id && p.name === current.name)
    ? current.name + ' · ' + current.path
    : current.name
}
