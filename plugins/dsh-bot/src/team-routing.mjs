import { secret } from './delegated-memory.mjs'
import { instruction, pickAgent } from './agent-registry.mjs'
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

export function mentions(text, members, onMatch, native = false) {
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
    if (native && (!bot || /^[./]/u.test(rest.slice(bot.name.length)))) {
      if (
        !bot &&
        /^[^\s，。！？、,:：/]+(?:助手|机器人|设计师|评审员)(?:[\s，。！？、,:：]|$)/u.test(rest)
      )
        throw Error('找不到点名的成员，请从 @ 列表选择')
      continue
    }
    if (!bot) throw Error('找不到点名的成员，请从 @ 列表选择')
    onMatch?.(i, bot.name.length + 1)
    if (!found.includes(bot)) found.push(bot)
  }
  return found
}

export function withoutMentions(text, members, joinNames = false) {
  let clean = '',
    last = 0
  try {
    mentions(text, members, (start, length) => {
      const between = text.slice(last, start)
      if (!joinNames || !last || !/^\s*[和与及]\s*$/u.test(between)) clean += between
      last = start + length
    })
  } catch {
    return text
  }
  return (clean + text.slice(last)).replace(/^[，,、：:\s]+/u, '')
}

function teamwork(request, named = false) {
  const action = request.replace(/^(?:(?:请|帮我|麻烦|一下|群主[，, ]*){0,4})/u, '').trimStart()
  if (/^(?:不用|不必|先别|不要|别|取消|禁止)/u.test(action)) return false
  if (/^先(?:请|让|组织|安排)?(?:大家|全组|团队|各位)?(?:一起)?(?:研讨|讨论)/u.test(action))
    return true
  if (named) return false
  if (/^(?:开启|开始|进行|发起)(?:一次)?(?:团队协作|团队研讨|集体讨论|全员讨论)/u.test(action))
    return true
  const team = action.match(
    /^(?:(?:让|召集|组织|安排|带领|邀请|叫上|带着|指派|协调|发动)(?:一下)?)?(?:大家|各位|全体成员|所有成员|每位成员|团队|全组|全员|各个助手|群成员)[，, ]*(?:请)?/u,
  )
  if (!team) return false
  return /^(?:一起(?:来|讨论|设计|做|完成|分析|制作|给|想|整理|准备|评|看|写|出|创作|策划|研究|协作|分工)|讨论|研讨|分别|协作(?!的|是|有|能|怎么|好|指)|分工(?!的|是|有|能|怎么|好|指)|各自|都来|共同|集思广益|设计|撰写|制作|出题|准备|分析|创作|策划|给出|介绍自己)/u.test(
    action.slice(team[0].length),
  )
}

export function conversationText(text) {
  return text
    .replace(/^\s*>.*$/gm, '')
    .replace(/```[\s\S]*?(?:```|$)|`[^`]*`|“[^”]*”|「[^」]*」|『[^』]*』|"[^"]*"/gu, ' ')
    .replace(/@\[[^\n]*?\]\([^\n)]*\)/gu, ' ')
    .trim()
}

function delegation(request, members) {
  const action = request.replace(/^(?:请你?|麻烦你?)?(?:帮我|给我|替我)?\s*/, '')
  const match = action.match(
    /^(?:调用|调动|指派|请来|叫上|请|让|叫|找|邀请|交给|安排|委托给?|转给|派)\s*(.+)$/su,
  )
  if (!match && !/^(?:请|麻烦)/u.test(request)) return []
  const names = (match?.[1] || action).replace(/^一下\s*/, '')
  const selected = []
  let rest = names
  while (rest) {
    const bot = members
      .filter((b) => rest.startsWith(b.name))
      .sort((a, b) => b.name.length - a.name.length)[0]
    if (!bot) break
    if (!selected.includes(bot)) selected.push(bot)
    rest = rest.slice(bot.name.length).trimStart()
    if (!/^(?:和|与|、|及)/u.test(rest)) break
    rest = rest.slice(1).trimStart()
  }
  if (
    !/^[，,：: ]*(?:来|为|替|按|根据|针对|面向|用|先|负责|创作|撰写|起草|编写|一起|各自|分别|帮|给|请|回|评|说|写|做|出|拟|看|审|改|设计|整理|制作|生成|分析|讨论|检查|总结|提供|看看|解释|负责|参与|加入|补充)/u.test(
      rest,
    )
  )
    return []
  return selected
}

// 只拆当前用户明确写在句首的单人指派。保留原始正文，避免把引号内的示例当成点名。
export function namedRequest(text, roster) {
  const request = text
    .trim()
    .replace(/^(?:[@＠]?小瓦[，,、：:\s]*)?(?:请你?|麻烦你?)?(?:帮我|给我|替我)?\s*/u, '')
  const match = request.match(
    /^(?:(?:调用|调动|指派|请来|叫上|请|让|叫|找|邀请|交给|安排|委托给?|转给|派)\s*(?:一下)?\s*[@＠]?|[@＠])\s*(.+)$/su,
  )
  if (!match) return
  const bot = [...roster]
    .sort((a, b) => b.name.length - a.name.length)
    .find((b) => match[1].startsWith(b.name))
  if (!bot || bot.id === chief.id) return
  const goal = match[1]
    .slice(bot.name.length)
    .replace(/^[，,：:\s]+/u, '')
    .replace(/^(?:来|负责)\s*/u, '')
  if (!goal || /^(?:和|与|、|及)/u.test(goal) || /[@＠]/u.test(goal)) return
  return { bot, goal }
}

function specialty(request) {
  const action = request.replace(/^(?:请你?|麻烦你?)?(?:帮我|给我|替我)?\s*/, '')
  if (
    /[？?]|能否|能不能|怎么|如何|是否|不要|不用|不需要|别|示例|举例|模拟|解释|为什么|吗[。！!]*$/u.test(
      action,
    )
  )
    return
  if (
    /^(?:出|给|[一二三四五六七八九十两0-9]+道|编写?|设计|生成|拟|制作|写|(?:围绕|针对|根据|为|关于).{0,48}(?:出|设计|编|生成|给)).{0,80}(?:选择题|单选题|多选题|判断题|练习题|测试题|道题|试题)/u.test(
      action,
    )
  )
    return 'exam'
  if (
    /^(?:设计|编写|拟定|写|制作|规划|整理|列|做).{0,60}(?:课程大纲|教学大纲|课程方案|教案|课件大纲|PPT大纲|教学设计|培训大纲)/iu.test(
      action,
    )
  )
    return 'lesson'
  if (
    /^(?:写|撰写|起草|创作|润色|改写|续写|修改).{0,60}(?:文案|讲稿|文章|推文|脚本|公众号|发言稿|邮件)/u.test(
      action,
    )
  )
    return 'writer'
  if (/^(?:分析|解读|复盘|研判).{0,40}(?:行情|走势|K线|成交量|股票|股价)/iu.test(action))
    return 'analyst'
  if (/^(?:检索|查找|查阅|搜一下|从|在).{0,40}(?:知识库|资料库|原文出处)/u.test(action))
    return 'reader'
}

export function planTurn(room, roster, text, collaborate, channel = false) {
  const group = room.type === 'group'
  const main = room.type === 'chief'
  const invite = main || (!channel && room.type === 'dm' && room.owner !== chief.id)
  const members = invite ? roster : membersFor(room, roster)
  const candidates =
    group && !channel
      ? roster.filter((b) => b.id !== chief.id || room.members.includes(b.id))
      : members
  const owner = members.find((b) => b.id === room.owner)
  const raw = invite ? conversationText(text) : text.trim()
  const prefix = [owner?.name, chief.name]
    .filter(Boolean)
    .flatMap((name) => [name, '@' + name, '＠' + name])
    .find((name) => raw.startsWith(name))
  const request = (prefix ? raw.slice(prefix.length) : raw).replace(/^[，,、：:\s]+/, '')
  const blocked =
    invite &&
    /^(?:请)?(?:不用|不必|先别|不要|别|取消|禁止|如何|怎么|为什么|能否|能不能|可以让|可不可以|假如|如果|模拟|解释|翻译|举例|复述)/u.test(
      request,
    )
  let tagged = []
  if (!blocked && (group || invite)) {
    tagged = mentions(
      group && !channel
        ? conversationText(raw).replace(/[@＠]小小瓦(?=[，,:：\s]|$)/gu, '小小瓦')
        : raw,
      candidates,
      undefined,
      main,
    )
    if (!tagged.length && invite) tagged = delegation(request, members)
    if (!tagged.length && group && !channel) {
      const direct = conversationText(request)
      if (!/^(?:不|先别|别|如何|怎么|如果|假设|比如|举例|模拟|复述|解释|为什么)/u.test(direct)) {
        tagged = delegation(direct, candidates)
        if (!tagged.length) {
          const match = direct.match(
            /^(?:请把|把|将)?[^。！？\n]{0,60}?(?:交给|委托给|安排|指派|由|让)\s*(.+)/u,
          )
          const person =
            match &&
            [...candidates]
              .sort((a, b) => b.name.length - a.name.length)
              .find((b) => match[1].startsWith(b.name))
          if (
            person &&
            /^(?:中心)?[，,：:\s]*(?:来|用|按|在|帮|给|先|根据|使用|重新|负责|执行|接手|完成|制作|设计|写|做|出|创作|发言|回答|生成|编写|分析|审|改|评|说|看)/u.test(
              match[1].slice(person.name.length),
            )
          )
            tagged = [person]
        }
      }
    }
    if (!tagged.length && main) {
      const goal = instruction(request)
      const kind = specialty(goal)
      const customText =
        !kind &&
        /^(?:帮我|替我|请|给我|为我)?(?:写|编写|拟|整理|设计|起草|撰写|生成).{1,100}(?:手册|清单|指南|简报|纪要|总结|摘要|说明书|策划案|对照表|分析表|评估表|问卷|提案|案例|教程|评语|方案)[。！!]*$/u.test(
          goal,
        ) &&
        !/[？?]|怎么|如何|不要|不用|示例|如果|假设|能否|是否|取消|付费|发给|画布|联网|附件|知识库|文件|讨论/.test(
          goal,
        )
      if (
        (kind || customText) &&
        !secret.test(raw) &&
        !/只讨论|先讨论|只聊|仅讨论|不要执行|只给建议|暂停|取消|示例|先别|授权|密码|密钥|上传|外发|发布|删除|覆盖|付款|付费|不调用|你自己|只让小瓦/.test(
          request,
        )
      ) {
        const best = pickAgent(members, goal, kind || 'writer')
        if (best && (!customText || best.score >= 9)) tagged = [best.bot]
      }
    }
  }
  const named = tagged.some((b) => b !== owner)
  const together =
    (group || main) &&
    !blocked &&
    (collaborate === true ||
      (collaborate !== false &&
        (named
          ? group &&
            !channel &&
            teamwork(withoutMentions(/^[@＠]/.test(raw) ? raw : request, tagged, true), true)
          : teamwork(request))))
  const selected = together
    ? [...new Set([...members, ...tagged])].filter(
        (b) => b !== owner && (!main || b.enabled) && (!named || tagged.includes(b)),
      )
    : tagged.length
      ? tagged
      : [owner]
  if ((together && !owner) || !selected.length || selected.includes(undefined))
    throw Error('请检查群主和成员设置')
  const participants = together ? [owner, ...selected] : selected
  if (participants.length > limit) throw Error('本轮最多 ' + limit + ' 位成员，请用 @ 指定参与者')
  const unavailable = participants.find((b) => !b.enabled)
  if (unavailable) throw Error(unavailable.name + '已停用，请先调整成员或重新启用')
  return {
    owner,
    selected,
    tagged,
    together,
    invited: invite && participants.some((b) => b !== owner),
    calls: selected.length + (together ? 2 : 0),
    signature: JSON.stringify([
      room.revision,
      together,
      ...participants.map((b) => [b.id, b.revision]),
      // 点名成员时，群主不计入回复次数，但仍须核对负责本次调度的群主版本。
      ...(group && !channel && owner && !participants.includes(owner)
        ? [['owner', owner.id, owner.revision]]
        : []),
    ]),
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
