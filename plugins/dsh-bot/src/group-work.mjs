import { withoutMentions } from './team-routing.mjs'
import { deliveryIntent, projectCandidate, taskCommand } from './routes.mjs'
import { taskKinds, forTask } from './profiles.mjs'

// 只有当前桌面用户的交付意图能进入任务管线。群消息里的模型发言不作为指令。
export function groupIntent(text, plan) {
  if (!plan || plan.error || text.length > 2000) return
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
  const directive = goal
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
    !/(?:写|编|做|拟|交付|生成|重做|制作|创作|撰写|提交|输出|产出|拍摄|设计|策划|完成|规划|改编|整理|给我|放到画布)/.test(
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
  if (guests.length && request?.invite !== signature)
    return { ask: { invite: signature, names: guests.map((b) => b.name) } }
  if (!intent) return { guest: !!guests.length }
  const binding = settings.binding(room.session)
  const { revision, projectId } = binding
  let canvas
  if (request?.revision !== undefined && request.revision !== revision)
    throw Error('项目选择已变化，请重新发送')
  if (!binding.canvas) {
    if (!projectId) throw Error('请先在下方选择工作项目，再发送任务')
    const boards = services.get('canvas').canvases(projectId)
    if (!boards.length) throw Error('当前项目还没有画布，请在工作台新建后再发送')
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
