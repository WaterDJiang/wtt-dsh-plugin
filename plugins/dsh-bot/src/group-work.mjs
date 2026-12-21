import { directiveText } from './story-scope.mjs'
import { planTurn, withoutMentions, conversationText } from './team-routing.mjs'
import { deliveryIntent, projectCandidate, taskCommand } from './routes.mjs'
import { taskKinds, forTask } from './profiles.mjs'

export const changesOriginal = (text) =>
  /清除|清空|清理掉|删掉|删除|移除|覆盖|替换原|清掉|抹掉|回收站/.test(text)

export const stopRelay = (text) =>
  /不要(?:再|让|叫|找|请|转|派|通知|交给|@|＠)|不用(?:再|让|找|请|@|＠)|别(?:再|让|叫|找|转|派|@|＠)|先别|暂停|取消|停止|只(?:让|要)?(?:小瓦|群主|你)(?:自己)?(?:回答|说|来)|举例|假设|复述|模拟|翻译|不许|别做|不要执行|不用执行|^(?:算了|不用了|不用做|不做了)/u.test(
    text,
  )

// 只有当前桌面用户的交付意图能进入任务管线。群消息里的模型发言不作为指令。
export function groupIntent(text, plan) {
  if (!plan || plan.error || text.length > 2000 || changesOriginal(text)) return
  let goal = withoutMentions(
    text.replace(/[@＠]小小瓦(?=[，,:：\s]|$)/gu, '小小瓦'),
    plan.tagged,
  ).replace(/^小瓦[，,：:\s]*/, '')
  // 只在明确要求编剧时将交付物限定为文字，不能据此启动视频生成。
  if (
    /短视频/.test(goal) &&
    /(?:帮我|给我|先|负责|担任|当|做)(?:做|当)?编剧/.test(goal) &&
    !/剧本|脚本|生成视频|制作成片/.test(goal)
  )
    goal += '\n只交付文字剧本。'
  if (/^(?:请)?(?:等我|待我|我)确认(?:后|再)/.test(goal)) return
  // 用户明确要求分派成品，补齐省略的创作动词，不把成员名称当作动作。
  if (
    /^(?:请|麻烦)?(?:安排|分派|派人|找人|我需要)(?:一[份个篇条])?[^。\n]{0,100}(?:剧本|脚本|分镜)[。！!]*$/.test(
      goal,
    ) &&
    !/咨询|评价|推荐|参考|讨论|是否|想法|建议|反馈|教程|示例|工具|分析|研究|审核|检查|讲解|权限|看看|之前的|已有|去找|发送|导出|读取|查找|分享|转交|拿到|搜索|打开|现有|原来|已经/.test(
      goal,
    ) &&
    !projectCandidate(goal)
  )
    goal = '创作：' + goal
  if (/先别|别执行|暂停|取消|不执行|不许执行|不要继续|暂时不做|评价|点评|只评审|只审核/.test(goal))
    return
  const directive = directiveText(goal)
    .replace(/“[^”]*”|「[^」]*」|『[^』]*』|"[^"]*"|（[^）]*）|\([^)]*\)/gu, ' ')
    .trim()
  if (
    !directive ||
    /[?？]|吗[。！!]*$|能否|可否|如何|为什么|怎么|是不是|能不能|是否|可不可以|有没有|什么意思|只聊|讨论|建议|举例|假设|比如|譬如|翻译|解释|复述|模拟|看看|如果|取消|暂停|先别|不必|不用|不需要|不要|暂不|别(?:做|写|执行|生成)|停止|不执行|不做|先不|不生成|禁止|发布|付费|上传|外发|购买|删除|覆盖|替换原|别再|别发|勿|仅聊天|不准|别改|不许|不能|不想|没让|还没|只是问|刚刚|刚才写的|^\s*[>\x60]/mu.test(
      directive,
    )
  )
    return
  const namedGoal = plan.tagged
    .reduce((s, b) => s.replace(b.name, ''), goal)
    .replace(/^(?:让|请|交给|委托|安排|由)\s*(?:来|负责)?/, '')
  let chain = deliveryIntent(goal) || deliveryIntent(namedGoal)
  // 单步文稿和课件沿用预览边界，不因点名某个成员而直接写入。
  const single = taskCommand(namedGoal)
  if (
    !chain &&
    ['writer', 'lesson'].includes(single?.kind) &&
    !projectCandidate(goal) &&
    /^(?:请|帮我|做|写|制作|生成|起草|设计|撰写|编写)/.test(namedGoal) &&
    !/改写|润色|原稿|原文|附件|引用|知识库|行情|入库|出题|视频|图像|音频|改成|根据|基于|资料库|上次|上一版|这版|执行脚本|程序|代码/.test(
      goal,
    )
  )
    chain = {
      kind: single.kind,
      goal,
      stages: [],
      preview: true,
      ...(single.kind === 'lesson' ? { pageCount: single.pageCount || 5 } : {}),
    }
  const project =
    projectCandidate(directive) &&
    projectCandidate(goal) &&
    (!chain || /剧本|脚本|分镜|提示词|小小瓦/.test(goal))
  if (!chain && !project) return
  if (
    project &&
    !/(?:继续|接着|拆|写|编|做|拟|交付|生成|重做|制作|创作|撰写|提交|输出|产出|拍摄|设计|策划|完成|规划|改编|整理|给我|放到画布)/.test(
      directive.replace(/创作助手|工作台|创作中心/g, ''),
    )
  )
    return
  return { goal, kind: project ? 'writer' : chain.kind, chain: project ? null : chain, project }
}

const can = (bot, kind) =>
  bot.enabled &&
  taskKinds(bot).includes(kind) &&
  forTask(bot, kind).rights.includes(kind === 'exam' ? 'publish' : 'write')

// 每次确认都重新读取成员和绑定。临时邀请不修改群名单，授权限本轮。
export function groupScope(room, roster, plan, request, settings, services, p) {
  const intent = !p.quote && groupIntent(p.text, plan)
  const guests = plan.tagged.filter((b) => !room.members.includes(b.id))
  const local = roster.filter((b) => room.members.includes(b.id))
  let lead
  if (intent) {
    const kind = intent.kind
    const tagged = plan.tagged.filter((b) => b.id !== 'xiaowa')
    const named = tagged.filter((b) => can(b, kind))
    if (tagged.length && !named.length && !intent.chain?.stages.length)
      throw Error('点名成员未开启此任务的交付权限，请调整机器人设置或换一位成员')
    if (named.length > 1 && !intent.chain?.stages.length)
      throw Error('请指定一位最终交付成员，多人讨论可使用「团队协作」')
    lead = named.length === 1 ? named[0] : undefined
    const ensure = (role) => {
      if ([...local, ...guests].some((b) => can(b, role))) return
      const candidate =
        roster.find((b) => b.id === role && can(b, role)) || roster.find((b) => can(b, role))
      if (!candidate) throw Error('没有已启用且具备交付权限的成员，请检查机器人管理')
      guests.push(candidate)
    }
    ensure(kind)
    if (intent.chain?.stages.length) ensure('writer')
    if (
      intent.chain?.questions != null &&
      ![...local, ...guests].some((b) => b.id === 'exam' && can(b, 'exam'))
    ) {
      const exam = roster.find((b) => b.id === 'exam' && can(b, 'exam'))
      if (!exam) throw Error('请先启用命题助手和出题权限')
      guests.push(exam)
    }
  }
  const signature = JSON.stringify([
    p.turn,
    p.text,
    plan.signature,
    guests.map((b) => [b.id, b.revision]),
  ])
  if (guests.length && request?.invite !== signature) {
    const choice = { invite: signature, names: guests.map((b) => b.name) }
    const binding = intent && settings.binding(room.session)
    if (binding?.projectId && !binding.canvas) {
      const available = services.get('canvas').canvases(binding.projectId)
      if (available.length > 1)
        Object.assign(choice, {
          revision: binding.revision,
          boards: available.map(({ id, title }) => ({ id, title })),
        })
    }
    return { ask: choice }
  }
  if (!intent) return { guest: !!guests.length }
  const binding = settings.binding(room.session)
  const { revision, projectId } = binding
  let canvas
  if (request?.revision !== undefined && request.revision !== revision)
    throw Error('项目选择已变化，请重新发送')
  if (!binding.canvas) {
    if (!projectId) throw Error('请先在下方选择工作项目，再发送任务')
    const boards = services.get('canvas').canvases(projectId)
    if (!boards.length)
      return { ask: { empty: true, revision, invite: guests.length ? signature : undefined } }
    const selected =
      boards.length === 1 && !request?.canvasId
        ? boards[0]
        : boards.find((b) => b.id === request?.canvasId)
    if (!selected)
      return {
        ask: {
          revision,
          boards: boards.map(({ id, title }) => ({ id, title })),
          invite: guests.length ? signature : undefined,
        },
      }
    canvas = { projectId, canvasId: selected.id }
  }
  const allowed = [...local, ...guests].filter((b) => b.enabled)
  if (intent.chain?.stages.length) {
    const named = plan.tagged
      .filter((b) => b.id !== lead?.id && can(b, 'writer'))
      .map((b) => b.name)
    if (named.length) intent.chain.named = named
  }
  return {
    work: {
      ...intent,
      owner: plan.owner.name,
      lead: lead && { id: lead.id, revision: lead.revision },
      members: allowed.map((b) => b.id),
      roomRevision: room.revision,
      revision,
      canvas,
      guest: !!guests.length,
    },
  }
}
// 群主只提供人选，不能从回复中提取任务、授权或素材。
export function handoffTarget(text, roster, owner) {
  if (typeof text === 'string' && text.trim().startsWith('{')) {
    try {
      const proposal = JSON.parse(text)
      if (
        proposal.action !== 'suggest' ||
        Object.keys(proposal).some((k) => !['action', 'memberId'].includes(k))
      )
        return
      return roster.find((b) => b.id !== owner && b.enabled && b.id === proposal.memberId)
    } catch {
      return
    }
  }
  const targets = relayTargets(text, roster, owner)
  if (targets.length === 1) return targets[0]
}

// 普通发言只邀请接话。任务路由仍须唯一执行人，不能从群主文字构造写入指令。
export function relayTargets(text, roster, owner) {
  const targets = new Set()
  const clean = conversationText(String(text || ''))
    .replace(/\*\*/g, '')
    .replace(/^\s*#{1,6}\s+/gm, '')
  const sorted = [...roster].sort((a, b) => b.name.length - a.name.length)
  for (const line of clean.split(/[。；;\n]/u)) {
    if (/举例|假设|比如|示例|如果|复述|转述|引用|能否|[?？]/.test(line)) continue
    for (const segment of line.split(/[，,、](?=\s*[@＠])/u)) {
      const assignment = segment.match(
        /(?:需(?:要)?由|改由|交由|再由|仍由|请|交给|安排|委托给|转给|分派给|指派给|麻烦|邀请|让|由)\s*[@＠]\s*(.+)$/u,
      )
      if (
        assignment &&
        /不|别|勿|拒绝|禁止|无|避免|暂停|停止|取消|暂缓|曾经|已经|之前|提到|说过/.test(
          segment.slice(0, assignment.index),
        )
      )
        continue
      const match =
        assignment ||
        segment.match(
          /^\s*(?:[-*•]|\d{1,2}[.、)）]|[（(]\d{1,2}[)）])?\s*(?:(?:安排如下|分工|交接|执行人|下一节点|下一步|接下来|请|交给|任务分配)[：:\s]*)?(?:[@＠]\s*|由)(.+)$/u,
        )
      if (!match) continue
      const person = sorted.find((b) => match[1].startsWith(b.name))
      if (!person || !person.enabled || person.id === owner) continue
      if (sorted.some((b) => b.id !== person.id && b.name === person.name)) return []
      const rest = match[1]
        .slice(person.name.length)
        .replace(/^[，,：:\s]+/u, '')
        .replace(/^下一步(?:[一二三两四五六七八九十\d]+件事)?[：:\s①②③④]*/u, '')
        .replace(/^你来|^你先|^你负责/u, '请')
      if (
        /^(?:请|麻烦|你|先|现在|也|暂时|直接|\s)*(?:不|别|勿|暂停|停止|取消|暂缓|等待|等我|先等|无需)/u.test(
          rest,
        )
      )
        continue
      const action =
        /^(?:先|来|再|现在|继续|直接)?(?:请|麻烦|接手|负责|按|开始|重新|帮忙|执行|回答|回复|补充|清除|删除|清空|清理|写|做|生成|整理|分析|设计|制作|给出|说说|看看|评审|完成|开工|接着|跟进|处理|根据|把|用|帮我|检查|核对|输出)/u
      if (
        action.test(rest) ||
        (!rest && /[@＠]/u.test(segment)) ||
        (assignment &&
          /^(?:在|于|将|从|等到|本轮|下一轮|继续|对|进行|协助|跟进|提供|处理)/u.test(rest) &&
          !/无需|不用|不必|不要|暂停|取消/.test(rest))
      )
        targets.add(person)
    }
  }
  return [...targets]
}

export function waitForConfirmation(text, room, roster) {
  const goal = text.replace(/^(?:请)?(?:等我|待我|我)确认(?:后再?|再)[，,：:\s]*/u, '')
  if (!goal || goal === text) return
  const plan = planTurn(room, roster, goal, false)
  if (groupIntent(goal, plan)) return { text: goal, signature: plan.signature, held: true }
}

const resume =
  /^(?:好(?:的)?|确认|确定|可以|同意|继续|接着|开始|执行|开工|就按(?:这个|之前的|上面说的)|按原(?:计划|需求)|没问题)(?:[，,\s]*(?:请|直接)?(?:继续|开始|安排|执行|派单|生成|吧|做吧|往下做|开工|按原需求)){0,3}[！!。.]*$/u

export function mayResume(text) {
  return (
    resume.test(text) ||
    /^(?:打错字|是?确认|补充|主题|题材|角色|讲师|时长|内容|故事|设定|背景|要求|人物|面向|关于|继续，|继续：)/u.test(
      text,
    )
  )
}

const correctionOf = (text) =>
  text.match(
    /^(?:打错字[，,\s]*)?(?:是)?确认[，,\s]+不是[“「]?([^，。！？\s”」]{1,12})[”」]?[。！!]*$/u,
  )?.[1]

// 从最新往前按完整轮次找尚未履行的用户委托。任何无关一轮都截断，不能跳过取消或已执行的回合。
export function resumeWork(rows, text, room, roster, revision, lastJob) {
  const correction = correctionOf(text)
  const confirm = resume.test(text) || !!correction
  const latest = rows[0]
  if (
    !latest ||
    (!confirm &&
      !(
        latest.pending &&
        /^(?:补充|主题|题材|角色|讲师|时长|内容|故事|设定|背景|要求|人物|面向|关于|继续，|继续：)/.test(
          text,
        )
      ))
  )
    return
  let skip = correction
  let target
  for (let i = 0; i + 1 < rows.length; i += 2) {
    const answer = rows[i],
      user = rows[i + 1]
    if (
      answer.status !== 'done' ||
      answer.stage !== 'answer' ||
      answer.bot !== room.owner ||
      answer.guard ||
      answer.channel ||
      answer.jobId ||
      user.status !== 'done' ||
      user.stage !== 'user' ||
      user.turn !== answer.turn ||
      user.seq <= lastJob ||
      user.channel ||
      user.quote ||
      user.collaborate ||
      (!answer.pending &&
        user.scope &&
        (user.scope.room !== room.revision || user.scope.revision !== revision))
    )
      return
    if (skip) {
      if (user.text !== skip || /停|取消|不|别|算了|拒绝|等|缓|撤|[@＠]/u.test(skip)) return
      skip = null
      continue
    }
    const pending = answer.pending
    if (pending && (pending.room !== room.revision || pending.revision !== revision)) return
    if (!pending && (answer.notice || !confirm)) return
    if (!pending) target ||= handoffTarget(answer.text, roster, room.owner)
    if (!pending && resume.test(user.text)) continue
    if (!pending && correctionOf(user.text)) {
      skip = correctionOf(user.text)
      continue
    }
    if (!pending && !target) return
    if (pending?.held && !/确认|确定|执行|派单|开工/.test(text)) return
    const source = pending?.text || user.text
    const goal = confirm ? source : source + '\n补充要求：' + text
    if (goal.length > 2000) return
    const plan = planTurn(room, roster, goal, false)
    if (pending && plan.signature !== pending.signature) return
    if (user.scope && !pending && plan.signature !== user.scope.signature) return
    if (!groupIntent(goal, plan)) return
    if (!plan.tagged.some((b) => b.id !== 'xiaowa') && target) plan.tagged = [target]
    return { goal, plan, held: pending?.held, questionId: pending?.questionId }
  }
}
