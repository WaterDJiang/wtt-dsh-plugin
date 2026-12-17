// 预告和服务端采用同一套点名规则。只解析用户本次输入，历史、引用和模型回复都不参与调度。
export const chief = {
  id: 'xiaowa',
  kind: 'chief',
  name: '小瓦',
  enabled: true,
  revision: 0,
  mission: '协调团队分工，回答问题，核对成果。在群里遵守该群的群主安排。',
  libraries: [],
  memory: [],
  rights: [],
}
export const limit = 8

export function membersFor(room, roster) {
  return room.members.map((id) => roster.find((b) => b.id === id)).filter(Boolean)
}

export function mentions(text, members, onMatch) {
  const found = []
  const sorted = [...members].sort((a, b) => b.name.length - a.name.length)
  for (const match of text.matchAll(/[@＠]/gu)) {
    const i = match.index
    if (i && /[a-z0-9._%+\-\\]/i.test(text[i - 1])) continue
    const rest = text.slice(i + 1)
    const bot = sorted.find(
      (b) =>
        rest.startsWith(b.name) &&
        !(/[a-z0-9_]$/i.test(b.name) && /^[a-z0-9_]/i.test(rest.slice(b.name.length))),
    )
    if (!bot) throw Error('找不到点名的成员，请从 @ 列表选择')
    onMatch?.(i, bot.name.length + 1)
    if (!found.includes(bot)) found.push(bot)
  }
  return found
}

export function withoutMentions(text, members) {
  let clean = '',
    last = 0
  try {
    mentions(text, members, (start, length) => {
      clean += text.slice(last, start)
      last = start + length
    })
  } catch {
    return text
  }
  return (clean + text.slice(last)).replace(/^[，,、：:\s]+/u, '')
}

function teamwork(request) {
  const action = request.replace(/^(?:(?:请|帮我|麻烦|一下|群主[，, ]*){0,4})/u, '')
  if (/^(?:不用|不必|先别|不要|别|取消|禁止)/u.test(action)) return false
  if (/^(?:开启|开始|进行|发起)(?:一次)?(?:团队协作|集体讨论|全员讨论)/u.test(action)) return true
  const team = action.match(
    /^(?:(?:让|召集|组织|安排|带领|邀请|叫上|带着|指派|协调|发动)(?:一下)?)?(?:大家|各位|全体成员|所有成员|每位成员|团队|全组|全员|各个助手|群成员)[，, ]*(?:请)?/u,
  )
  if (!team) return false
  return /^(?:一起(?:来|讨论|设计|做|完成|分析|制作|给|想|整理|准备|评|看|写|出|创作|策划|研究|协作|分工)|讨论|分别|协作(?!的|是|有|能|怎么|好|指)|分工(?!的|是|有|能|怎么|好|指)|各自|都来|共同|集思广益|设计|撰写|制作|出题|准备|分析|创作|策划|给出|介绍自己)/u.test(
    action.slice(team[0].length),
  )
}

export function planTurn(room, roster, text, collaborate) {
  const group = room.type === 'group'
  const members = membersFor(room, roster)
  const owner = members.find((b) => b.id === room.owner)
  const tagged = group ? mentions(text, members) : []
  const raw = text.trim()
  const prefix = [owner?.name, chief.name]
    .filter(Boolean)
    .flatMap((name) => [name, '@' + name, '＠' + name])
    .find((name) => raw.startsWith(name))
  const request = (prefix ? raw.slice(prefix.length) : raw).replace(/^[，,、：:\s]+/, '')
  const together =
    group &&
    (collaborate === true ||
      (collaborate !== false &&
        (!tagged.length || (tagged.length === 1 && tagged[0] === owner)) &&
        teamwork(request)))
  const selected = together
    ? members.filter((b) => b !== owner && (!tagged.some((t) => t !== owner) || tagged.includes(b)))
    : tagged.length
      ? tagged
      : [owner]
  if ((together && !owner) || !selected.length || selected.includes(undefined))
    throw Error('请检查群主和成员设置')
  const participants = together ? [owner, ...selected] : selected
  const unavailable = participants.find((b) => !b.enabled)
  if (unavailable) throw Error(unavailable.name + '已停用，请先调整成员或重新启用')
  return {
    owner,
    selected,
    together,
    calls: selected.length + (together ? 2 : 0),
    signature: JSON.stringify([room.revision, together, ...participants.map((b) => [b.id, b.revision])]),
  }
}

export function validateGroup(group, roster) {
  const title = group?.title?.trim?.()
  if (!title || title.length > 40 || /[\p{Cc}]/u.test(title)) throw Error('群名须为 1 至 40 字')
  const { members, owner } = group
  if (
    !Array.isArray(members) ||
    members.length < 2 ||
    members.length > limit ||
    new Set(members).size !== members.length
  )
    throw Error('请选择 2 至 ' + limit + ' 位不同的成员')
  if (!members.includes(owner)) throw Error('请从群成员中选择一位群主')
  const bots = membersFor(group, roster)
  if (bots.length !== members.length || bots.some((b) => !b.enabled))
    throw Error('群成员不存在或已停用，请重新选择')
  if (new Set(bots.map((b) => b.name)).size !== bots.length) throw Error('请先修改同名机器人的名称')
  return { title, owner, members }
}
