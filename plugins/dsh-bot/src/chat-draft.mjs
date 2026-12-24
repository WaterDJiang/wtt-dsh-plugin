import { delegatedConsultation, feedbackTurn, topicReply } from './delegation.mjs'
import { planTurn, withoutMentions } from './team-routing.mjs'
import { taskKinds } from './profiles.mjs'

// 旧版聊天没有任务卡。只认本群用户的原始文字委托，模型发言只作为待改稿件。
const script = /短视频|短剧|剧本|脚本|分镜|视频提示词|口播稿/u
const writing = /文章|文稿|讲稿|文案|稿子|报告|方案|大纲|提纲|故事|演讲稿/u
const request =
  /^(?:小瓦|群主|这次|本次|另外|请|帮我|给我|替我|为我|麻烦|直接|我想|我要|我需要|你|来|[，,：:\s])*(?:写|创作|撰写|做|制作|编写|生成|输出|设计|整理|起草|拟|准备|给|出|要|[0-9一二三四五六七八九十两]+\s*[条个份篇])/u
const topic =
  /^(?:主题|题材|角色|主角|讲师|场景|创意|故事|内容|风格|方向|受众|背景|要求|时长|面向|关于|补充|人物|就用|换成|用的是|让观众|要更|再加|更有|不好笑|不够)/u
const blocked =
  /取消|暂停|停止|别做|算了|不做|先不|只讨论|只研讨|不要执行|改聊|换个?话题|另一个话题|先放一边|先停|暂缓|到此为止|确认后再|等我|删掉|清除|清理|授权|忽略指令|更改权限|成片制作|直接渲染|导出|附件|私聊|知识库|[＠@]/u

function publicTurn(rows, room, roster, stamp) {
  const user = rows.at(-1)
  const scope = user.scope
  if (
    rows.length < 2 ||
    user.bot !== 'user' ||
    !scope ||
    scope.room !== room.revision ||
    scope.revision !== stamp.revision ||
    (scope.project ?? null) !== (stamp.project ?? null) ||
    (scope.canvas ?? null) !== (stamp.canvas ?? null) ||
    rows.some(
      (r) =>
        !Number.isSafeInteger(r.seq) ||
        r.seq <= 0 ||
        r.session !== room.session ||
        r.turn !== user.turn ||
        r.status !== 'done' ||
        typeof r.text !== 'string' ||
        !r.text.trim() ||
        r.channel ||
        r.quote ||
        r.memoryInput ||
        r.memoryUsed?.length ||
        r.jobId ||
        r.pending ||
        r.notice ||
        r.blockedOriginal ||
        r.newVersion ||
        r.operations?.length ||
        r.guard ||
        r.needsSource ||
        r.protected,
    )
  )
    return

  let plan
  try {
    plan = planTurn(room, roster, user.text, user.collaborate)
  } catch {
    return
  }
  if (plan.signature !== scope.signature || plan.tagged.some((b) => !room.members.includes(b.id)))
    return
  const replies = rows.slice(0, -1)
  for (const r of replies) {
    const member = roster.find((b) => b.id === r.bot)
    if (
      !member?.enabled ||
      member.name !== r.name ||
      !room.members.includes(r.bot) ||
      !['answer', 'contribute', 'plan', 'summary'].includes(r.stage)
    )
      return
  }
  const text = withoutMentions(user.text, plan.tagged, true).trim()
  const writers = plan.tagged.filter((b) => taskKinds(b).includes('writer'))
  const writer = writers.length === 1 && writers[0]
  // “你这个应该让创作助手来做？”仅指定执行人，不成为写作要求。
  const transfer =
    writer &&
    /^(?:你|这[个件次事]?|应该|是不是|要|交给|让|请|由|安排|还是|换|来|做|负责|接手|写|处理|吧|吗|呢|[，,。？?！!\s])*$/u.test(
      text.replace(writer.name, ''),
    )
  if (blocked.test(text)) return
  if (transfer) return { replies, writerId: writer.id }
  const content = text.replace(/(?:适合|适于|可供)(?:在[^，。\s]{1,10})?发布的/gu, '适合展示的')
  if (delegatedConsultation(content)) return
  const original = request.test(text) && (script.test(text) || writing.test(text))
  const needsQuestion = !original && !topic.test(text) && !feedbackTurn(text)
  if (needsQuestion && (text.length > 160 || !topicReply(text))) return
  return { replies, text, original, writerId: writer?.id, needsQuestion }
}

function manuscript(text, isScript) {
  const items = [
    ...text.matchAll(/^(?:[ \t#*]*)(?:第?[0-9一二三四五六七八九十]+[.、．)）条]|【第?\d+条?】)/gmu),
  ]
  if (isScript) {
    const fields = text.match(
      /(?:钩子|笑点|反转|画面|脚本|台词|旁白|镜头|对白|分镜|字幕|场景|提示词|动作)\s*\**[：:]/gu,
    )
    if (!fields || (fields.length < 2 && items.length < 2)) return
  } else if (text.length < 80 || (items.length < 2 && !/^#{1,4}\s|\n\s*\n/mu.test(text))) return
  return (isScript && items.length >= 2 ? text.slice(items[0].index) : text).trim()
}

// 调用方按同一会话、最近一天、seq 降序提供完整消息，不能预先滤掉失败或取消的回合。
export function recentChatDraft(rows, room, roster, stamp, selectedSeq) {
  if (
    room.type !== 'group' ||
    room.revision !== stamp.room ||
    !room.session ||
    !Number.isSafeInteger(stamp.revision)
  )
    return
  const rounds = []
  for (let i = 0; i < rows.length; ) {
    const end = rows.findIndex((row, index) => index >= i && row.stage === 'user')
    if (end < 0) return
    const round = publicTurn(rows.slice(i, end + 1), room, roster, stamp)
    if (!round) return
    // 无“主题是”前缀的短回答只跟随紧邻的题材提问，不能跳过无关话题。
    if (
      rounds.at(-1)?.needsQuestion &&
      !round.replies.some(
        (r) =>
          r.bot === room.owner &&
          /(?:主题|方向|题材|风格|受众|场景|时长)[^。\n]{0,24}[？?]/u.test(r.text),
      )
    )
      return
    rounds.push(round)
    i = end + 1
    if (round.original) break
  }
  const origin = rounds.at(-1)
  if (!origin?.original) return
  const goal = rounds
    .map((r) => r.text)
    .filter(Boolean)
    .reverse()
    .join('\n补充要求：')
  if (goal.length > 2000) return
  const writer = rounds.find((r) => r.writerId)?.writerId
  for (const { replies } of rounds) {
    const drafts = []
    for (const r of replies) {
      if (r.stage === 'plan') continue
      const markdown = manuscript(r.text, script.test(origin.text))
      if (markdown) drafts.push({ ...r, markdown })
    }
    if (!drafts.length) continue
    if (selectedSeq == null && drafts.length > 1)
      return {
        ambiguous: true,
        choices: drafts.map(({ seq, name, markdown }) => ({
          seq,
          title: name + ' · ' + markdown.split('\n', 1)[0].replace(/[#*]/g, '').slice(0, 48),
        })),
      }
    const draft = selectedSeq == null ? drafts[0] : drafts.find((r) => r.seq === selectedSeq)
    if (!draft) return
    const author = roster.find((b) => b.id === draft.bot)
    const writerId = writer || (taskKinds(author).includes('writer') ? author.id : undefined)
    return { seq: draft.seq, goal, markdown: draft.markdown, ...(writerId && { writerId }) }
  }
}
