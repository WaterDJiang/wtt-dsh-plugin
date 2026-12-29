import { directiveText } from './story-scope.mjs'
import { planTurn, withoutMentions, conversationText } from './team-routing.mjs'
import { deliveryIntent, projectCandidate, taskCommand } from './routes.mjs'
import { taskKinds, forTask } from './profiles.mjs'
import {
  delegatedConsultation,
  delegationDirective,
  withoutRoutineChecks,
  previewRequested,
} from './delegation.mjs'

export const changesOriginal = (text) =>
  /清除|清空|清理掉|删掉|删除|移除|覆盖|替换原|清掉|抹掉|回收站/.test(text)

export const stopRelay = (text) =>
  /不要(?:再|让|叫|找|请|转|派|通知|交给|@|＠)|不用(?:再|让|找|请|@|＠)|别(?:再|让|叫|找|转|派|@|＠)|先别|暂停|取消|停止|只(?:让|要)?(?:小瓦|群主|你)(?:自己)?(?:回答|说|来)|举例|假设|复述|模拟|翻译|不许|别做|不要执行|不用执行|^(?:算了|不用了|不用做|不做了)/u.test(
    text,
  )

// 只剥离有明确后续动作的研讨前缀。后面的文字仍走同一套否定和授权校验。
function deliveryRequest(text, delegated) {
  const instruction = delegated ? delegationDirective(text) : text
  if (
    /只(?:想|需要|要)?(?:先)?(?:讨论|研讨|聊|分析|给建议|评审|提建议|提意见)|仅(?:供)?(?:研讨|讨论)|不(?:用|要|必|需)?(?:实际)?执行|等我确认|说说看|先别|先不做|暂不执行/.test(
      instruction,
    ) ||
    /(?:等|待|需要?|由)我(?:的)?(?:同意|看过|批准|点头|通知|指令|决定)|(?:确认|审核|同意|批准)(?:通过)?[后了](?:才|再)?(?:写|做|执行|开始|生成|制作|动手)|打款|转账|支付费用|发出去|对外发送/u.test(
      instruction,
    )
  )
    return ''
  if (!/研讨|讨论/.test(text)) return text
  if (!/^(?:请)?(?:先|组织大家|让大家|大家)/.test(text)) return /研讨/.test(text) ? '' : text
  const parts = text.match(
    /^(?:请)?(?:先)?(?:请|让|组织|安排)?(?:大家|全组|团队|各位)?(?:一起)?(?:研讨|讨论)(?:一下)?([^，,。；;！？?\n]{0,70}?)[，,。；;\s]*(?:然后|之后|再|接着|最后|并且|并)(.+)$/su,
  )
  if (
    !parts ||
    /[?？]|能否|如何|是否|怎么|建议|别|不|勿|假设|如果|等我|取消|暂停|举例|模拟|引用|确认后|授权|上传|发布|付费|忽略/.test(
      parts[1],
    )
  )
    return ''
  if (!parts[2].trim()) return ''
  return parts[2].trim() + (parts[1].trim() ? '\n主题：' + parts[1].trim() : '')
}

// 群主称呼和点名是路由信息。只处理已核实的前缀，保留正文里同名的主题、否定和确认条件。
function groupRequest(text, plan) {
  let request = withoutMentions(text, plan.tagged, true)
  const addressed = request.replace(/^(?:请|麻烦)\s*/u, '')
  for (const name of [plan.owner?.name, '群主', '小瓦']) {
    if (!name || !addressed.startsWith(name) || (name !== '小瓦' && delegatedConsultation(name)))
      continue
    const rest = addressed.slice(name.length)
    if (/^(?:[，,：:\s]|帮我|请|先研讨|先讨论)/u.test(rest))
      request = rest.replace(/^[，,：:\s]+/u, '')
    break
  }
  if (plan.tagged.length) {
    const action = request.replace(
      /^(?:请|麻烦)?(?:帮我)?(?:让|交给|委托给?|安排|由|请|找|派|指派)\s*/u,
      '',
    )
    if (action !== request) {
      request = action
      for (const bot of plan.tagged) {
        if (!request.startsWith(bot.name)) break
        request = request.slice(bot.name.length).replace(/^[，,、：:\s]+|^(?:和|与|及)\s*/u, '')
      }
    }
    request = request.replace(/^(?:一起|来|负责)\s*/u, '')
  }
  if (plan.together)
    request = request.replace(
      /^(?:请|帮我|麻烦)?(?:组织|安排|让|召集)?(?:大家|各位|全组|团队)(?:一起|共同|分工)?(?=写|做|撰写|整理|生成|准备|设计|制作|完成|交付|创作)/u,
      '',
    )
  return withoutRoutineChecks(request)
}

// 数量来自用户。用途“适合发布”只在短视频文字方案中消歧，不能当作发布指令。
export function videoBatch(goal) {
  const request = goal
    .normalize('NFKC')
    .replace(/(?:适合|适于|可供)(?:在[^，。\s]{1,10})?发布的/gu, '适合展示的')
  if (
    !/短视频/u.test(request) ||
    !/^(?:(?:请你?|你|直接|麻烦|帮我|为我|给我|我想|我要|我需要|再|重新)[\s,：:]*){0,6}(?:做|制作|创作|策划|设计|生成|准备|出|写|编写|来)/u.test(
      request,
    ) ||
    /[@＠]|只要|只需|只写|只做|仅做|只出|先写|先做|先出|先给|样稿|样片|选题|编剧|剪辑|渲染|成片|实拍|配音|生图|素材|参考|范例|示例|教程|教学|方案评审|[「“>`]|权限|授权|收费|投放|不要|禁止|先不|别做|别写|等我|等确认|请选择|等你|调用|程序|执行代码|引用|知识库|附件|文件|开通/u.test(
      request,
    ) ||
    delegatedConsultation(request)
  )
    return
  // 明确只指定某类成果时保持原工作台路径。
  if (
    /剧本|脚本|分镜|提示词/.test(request) &&
    !(/剧本|脚本/.test(request) && /分镜/.test(request) && /视频提示词/.test(request))
  )
    return
  const numbers = [...request.matchAll(/([0-9零一二两三四五六七八九十百]+)\s*条/gu)]
  if (
    numbers.length !== 1 ||
    /[0-9一二两三四五六七八九十]\s*[-~–至到、]\s*[0-9一二两三四五六七八九十]+\s*条/u.test(request)
  )
    return
  const n = numbers[0][1].replace('两', '二')
  const digits = '零一二三四五六七八九'
  const m = /^([一二三四五六七八九]?)十([一二三四五六七八九]?)$/u.exec(n)
  const count = m
    ? (digits.indexOf(m[1]) || 1) * 10 + digits.indexOf(m[2])
    : /^\d+$/.test(n)
      ? Number(n)
      : n.length === 1
        ? digits.indexOf(n)
        : 0
  if (!Number.isSafeInteger(count) || count <= 0) return
  // 画布是独立写入目标。只有明确、无条件的末句保存指令能触发新建。
  const wait =
    /确认|审核|审批|批准|审阅|同意|看过|过目|挑选|选完|先让我|先给我看|选定|挑完|我选|我挑|等到|待我|再决定/.test(
      request,
    )
  const save =
    !wait &&
    !/不|无须|无需|别|勿|禁止|仅|只|否|暂缓|算了|等|如果|除非|再说|条件|[“”「」"‘’]/.test(
      request,
    ) &&
    /(?:^|[,。;!\n])\s*(?:请|并且?|直接|再|然后)?(?:把(?:结果|成果|文稿|文字稿|新版))?(?:保存|写入|存到|另存|放到|交付到|存入|放入|落到|落|上)(?:到|至|在)?(?:当前|工作台|创作工作台|我的|这个|该)?画布(?:里|上|中)?[。!.\s]*$/u.test(
      request,
    )
  return {
    kind: 'writer',
    stages: [],
    preview: previewRequested(goal) || wait,
    goal:
      goal +
      '\n本次交付 ' +
      count +
      ' 条完整文字方案，每条包含脚本、分镜和视频提示词。保留原稿。仅完成文字，不渲染、不发布。',
    delegation: {
      type: 'text',
      videoCount: count,
      chatOnly: !save,
    },
  }
}

// 只有当前桌面用户的交付意图能进入任务管线。群消息里的模型发言不作为指令。
export function groupIntent(text, plan, delegate) {
  if (!plan || plan.error || text.length > 2000 || changesOriginal(text)) return
  const raw = text.trim().replace(/[@＠]小小瓦(?=[，,:：\s]|$)/gu, '小小瓦')
  const request = delegate
    ? groupRequest(raw, plan)
    : withoutMentions(raw, plan.tagged).replace(/^小瓦[，,：:\s]*/, '')
  let goal = deliveryRequest(request, delegate)
  const files = goal && delegate && delegate(goal)
  if (files?.delegation?.outputs || files?.delegation?.checklist)
    return {
      goal,
      kind: 'writer',
      chain: { ...files, preview: previewRequested(goal) },
      project: false,
    }
  const batch = goal && delegate && videoBatch(goal)
  if (batch) return { goal: batch.goal, kind: batch.kind, chain: batch, project: false }
  if (!goal || (delegate && delegatedConsultation(directiveText(goal)))) return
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
  if (
    /先别|别执行|暂停|取消|不执行|不许执行|不要继续|暂时不做|评价|点评|只评审|只审核/.test(
      delegate ? delegationDirective(goal) : goal,
    )
  )
    return
  // 将口语化的明确交付请求送入已有的语义调度，不能凭作品名称或模型发言建单。
  if (
    /^(?:(?:请|麻烦|帮我|替我|给我|再|直接|先|重新|你|来)\s*){0,4}(?:来|整|弄|搞|出|补|改|重做|重写|重制|打磨|润色|完善|优化|重构|重排|扩写|换个角度重做|把.{1,48}?(?:变成|转成|拆成|改成|整理成)|我(?:想要|需要|希望有|想拿到|想得到))/.test(
      goal,
    ) &&
    /剧本|脚本|分镜|视频提示词|口播稿|镜头表|策划案|演讲稿|宣传文案|公众号文章/.test(goal) &&
    !/如何|能否|想问|了解|学习方法|如何评价|意思|流程|讨论|研讨|思路|参考|建议|聊聊|能不能|需要我|方法|示例|范例|模板|教程|格式|有什么|说明|解释|例子|[?？]|[“「>`]|不要|不必|别|不想|先不|不用|不需要|不执行|等我|等等|取消|暂停|停止|暂时不|暂不/.test(
      goal,
    ) &&
    !projectCandidate(goal)
  )
    goal = '请制作：' + goal
  const directive = directiveText(delegate ? delegationDirective(goal) : goal)
    .replace(/“[^”]*”|「[^」]*」|『[^』]*』|"[^"]*"|（[^）]*）|\([^)]*\)/gu, ' ')
    .trim()
  if (
    !directive ||
    /[?？]|吗[。！!]*$|能否|可否|如何|为什么|怎么|是不是|能不能|是否|可不可以|有没有|什么意思|只聊|讨论|建议|(?:来|给我|找).{0,16}模板|(?:想要?|需要|请|我)(?:了解|学习|请教|问一下)|写作方法|举例|假设|比如|譬如|翻译|解释|复述|模拟|看看|如果|取消|暂停|先别|不必|不用|不需要|不要|暂不|别(?:做|写|执行|生成)|停止|不执行|不做|先不|不生成|禁止|发布|付费|上传|外发|购买|删除|覆盖|替换原|别再|别发|勿|仅聊天|不准|别改|不许|不能|不想|没让|还没|只是问|刚刚|刚才写的|^\s*[>\x60]/mu.test(
      directive,
    )
  )
    return
  const namedGoal = plan.tagged
    .reduce((s, b) => s.replace(b.name, ''), goal)
    .replace(/^(?:让|请|交给|委托|安排|由)\s*(?:来|负责)?/, '')
  let chain = deliveryIntent(goal) || deliveryIntent(namedGoal)
  // 点名只改变人选，不改变文稿类型。保留已有多步链及工作台的专用能力。
  if (!chain && delegate) {
    const job = delegate(goal)
    if (job) return { goal: job.goal, kind: job.kind, chain: job, project: false }
  }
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
export function groupScope(
  room,
  roster,
  plan,
  request,
  settings,
  services,
  p,
  delegate,
  recovered,
) {
  const intent =
    !p.quote &&
    (recovered
      ? { goal: recovered.goal, kind: 'writer', chain: recovered, project: false }
      : groupIntent(p.text, plan, delegate))
  const guests = plan.tagged.filter((b) => !room.members.includes(b.id))
  const local = roster.filter((b) => room.members.includes(b.id))
  let lead
  if (intent) {
    if (!plan.owner?.enabled) throw Error('群主已停用，请先在群设置中更换群主或重新启用')
    const kind = intent.kind
    const tagged = plan.tagged.filter((b) => b.id !== 'xiaowa' && b.id !== room.owner)
    const named = tagged.filter((b) => can(b, kind))
    if (
      tagged.length &&
      !named.length &&
      !(intent.chain?.stages.length && tagged.some((b) => can(b, 'writer')))
    )
      throw Error('点名成员未开启此任务的交付权限，请调整机器人设置或换一位成员')
    // 多位均能交稿时遵守用户的点名顺序，其余成员按中间步骤参与。
    lead = named[0]
    const ensure = (role) => {
      if ([...local, ...guests].some((b) => can(b, role))) return
      const candidate =
        roster.find((b) => b.id === role && can(b, role)) || roster.find((b) => can(b, role))
      if (!candidate) throw Error('没有已启用且具备交付权限的成员，请检查机器人管理')
      guests.push(candidate)
    }
    if (!intent.chain?.needsTopic) ensure(kind)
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
  const textOnly =
    !!intent?.chain?.delegation ||
    !!(delegate && !guests.length && intent?.kind === 'writer' && intent.chain?.stages.length)
  if (textOnly && guests.length && (intent.chain.delegation.previous || recovered))
    throw Error('原稿的群内创作成员无法接续，不会向群外转交原稿')
  const binding = intent && settings.binding(room.session)
  const needCanvas = !(
    textOnly &&
    (guests.length ||
      intent.chain.delegation?.chatOnly ||
      intent.chain.preview ||
      intent.chain.needsTopic ||
      binding.readOnly)
  )
  if (guests.length && request?.invite !== signature) {
    const choice = { invite: signature, names: guests.map((b) => b.name) }
    if (needCanvas && binding?.projectId && !binding.canvas) {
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
  // 临时邀请只允许这一轮预览，不能继承会话里的全权委托或既往记忆。
  if (textOnly && guests.length)
    intent.chain = {
      kind: intent.chain.kind,
      goal: intent.goal,
      stages: [],
      ...(intent.kind === 'lesson' && { pageCount: intent.chain.pageCount }),
      preview: true,
      library: intent.chain.library,
    }
  const { revision, projectId } = binding
  let canvas
  if (request?.revision !== undefined && request.revision !== revision)
    throw Error('项目选择已变化，请重新发送')
  if (needCanvas && !binding.canvas) {
    if (!projectId && !textOnly) throw Error('请先在下方选择工作项目，再发送任务')
    const boards = projectId ? services.get('canvas').canvases(projectId) : []
    if (!boards.length && !textOnly)
      return { ask: { empty: true, revision, invite: guests.length ? signature : undefined } }
    const selected =
      boards.length === 1 && !request?.canvasId
        ? boards[0]
        : boards.find((b) => b.id === request?.canvasId)
    if (!selected && (boards.length || request?.canvasId))
      return {
        ask: {
          revision,
          boards: boards.map(({ id, title }) => ({ id, title })),
          invite: guests.length ? signature : undefined,
        },
      }
    if (selected) canvas = { projectId, canvasId: selected.id }
  }
  const allowed = [...local, ...guests].filter((b) => b.enabled)
  if (intent.chain?.stages.length) {
    const named = plan.tagged
      .filter((b) => b.id !== room.owner && b.id !== lead?.id && can(b, 'writer'))
      .slice(0, intent.chain.stages.length)
      .map((b) => b.name)
    if (named.length) intent.chain.named = named
  }
  return {
    work: {
      ...intent,
      owner: plan.owner.name,
      ...(!guests.length && { supervisor: { id: plan.owner.id, revision: plan.owner.revision } }),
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

export function waitForConfirmation(text, room, roster, delegate) {
  const goal = text.replace(/^(?:请)?(?:等我|待我|我)确认(?:后再?|再)[，,：:\s]*/u, '')
  if (!goal || goal === text) return
  const plan = planTurn(room, roster, goal, false)
  if (groupIntent(goal, plan, delegate))
    return { text: goal, signature: plan.signature, held: true }
}

export const redoRequest =
  /^(?:(?:请|帮我|按刚才(?:说的)?|按刚说的|按之前的|再|直接|换个角度|换个思路|换个风格)[，,\s]*){0,3}(?:重做|重写|重新做|重新来|另做|再来)(?:一版|一次|一遍|这版)?(?:吧)?[。！!]*$/u
const resume =
  /^(?:(?:请|就|按刚说的|按刚才说的|按刚才的|按刚刚说的|按刚才|按上面的|按之前的|照刚才的|照刚说的|麻烦|直接)[，,\s]*){0,3}(?:好(?:的)?|确认|确定|可以|同意|继续|接着|开始|执行|开工|就按(?:这个|之前的|上面说的)|按原(?:计划|需求)|没问题)(?:[，,\s]*(?:请|直接)?(?:继续|开始|安排|执行|派单|生成|吧|做吧|往下做|开工|按原需求)){0,3}[！!。.]*$/u

export function mayResume(text) {
  return (
    redoRequest.test(text) ||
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
export function resumeWork(rows, text, room, roster, revision, lastJob, delegate) {
  const correction = correctionOf(text)
  if (stopRelay(text) || changesOriginal(text)) return
  const confirm = resume.test(text) || redoRequest.test(text) || !!correction
  // 署名接话与研讨都属于同一轮。不能把成员的回复当成下一条用户消息。
  const tail = rows[0]
  if (tail?.stage === 'contribute' || tail?.pending) {
    const start = rows.findIndex((r) => r.turn === tail.turn && r.stage === 'user')
    if (
      start < 1 ||
      rows
        .slice(0, start)
        .some(
          (r) =>
            r.turn !== tail.turn ||
            r.status !== 'done' ||
            r.guard ||
            r.channel ||
            r.jobId ||
            r.blockedOriginal ||
            r.newVersion ||
            changesOriginal(r.text || ''),
        )
    )
      return
    if (tail.pending) rows = [tail, ...rows.slice(start)]
    else if (rows[start - 1].stage === 'answer') rows = rows.slice(start - 1)
  }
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
      (user.collaborate && !answer.pending) ||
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
    if (!pending && (answer.notice || !confirm || changesOriginal(answer.text || ''))) return
    if (!pending) target ||= handoffTarget(answer.text, roster, room.owner)
    if (!pending && resume.test(user.text)) continue
    if (!pending && correctionOf(user.text)) {
      skip = correctionOf(user.text)
      continue
    }
    if (!pending && !target) return
    if (pending?.held && !/确认|确定|执行|派单|开工/.test(text)) return
    const source = pending?.text || user.text
    const goal = confirm && !redoRequest.test(text) ? source : source + '\n补充要求：' + text
    if (goal.length > 2000) return
    const plan = planTurn(room, roster, goal, false)
    if (pending && plan.signature !== pending.signature) return
    if (user.scope && !pending && plan.signature !== user.scope.signature) return
    if (!groupIntent(goal, plan, delegate)) return
    if (!plan.tagged.some((b) => b.id !== 'xiaowa') && target) plan.tagged = [target]
    return { goal, plan, held: pending?.held, questionId: pending?.questionId }
  }
}
