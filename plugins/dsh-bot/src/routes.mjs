import { delegatedText, feedbackTurn, outlineFileRequest } from './delegation.mjs'
import { directiveText } from './story-scope.mjs'
export const panels = [
  ['wtt-creation-workbench', '创作', '创作工作台'],
  ['wtt-wanalysis', '股票', '股票分析'],
  ['wtt-course-exam', '题库', '题库'],
  ['wtt-knowledge', '知识库', '记忆知识库'],
]
const routes = [
  /^(创作|画布|创作画布|创作工作台|工作台)$/,
  /^(股票|股票分析|股市|行情|股票行情|自选股|股票自选列表|自选列表)$/,
  /^(题库|考试|练习题库)$/,
  /^(记忆|记忆库|知识库|记忆知识库)$/,
]
export function route(text) {
  const command = text
    .trim()
    .replace(/^(小瓦[，, ]*)?(请)?(帮我|给我)?/, '')
    .replace(/[。！! ]+$/, '')
  if (/^(做|制作|生成|创建)(一份|一个)?(课件|PPT)$/i.test(command)) return panels[0][0]
  const request = command.match(
    /^(?:打开|展开|切换到|切到|进入|查看|看看|看一下|看)(?:右侧的?)?(.+)$/,
  )
  if (request) return panels[routes.findIndex((re) => re.test(request[1]))]?.[0]
}

export const nativeRequest = (request) =>
  !/[@＠]/.test(request) &&
  /网页|HTML|互动看板|交互看板|仪表盘|数据看板|动画|可交互|插件|技能|[a-z]+-[a-z]+/i.test(request)

// 仅处理宿主追加的用户消息。恢复会话或加载更早记录时不重放指令。
export function watchCommands(source, open, space, delegated = () => false) {
  let last = -1
  return source.subscribe(() => {
    const { change } = source.getSnapshot()
    if (change.kind !== 'append') return
    for (const { event } of change.entries) {
      if (event?.type !== 'user/message' || event.data.source.kind !== 'user' || event.seq <= last)
        continue
      last = event.seq
      const { content } = event.data
      if (content.length !== 1 || content[0].type !== 'text') continue
      const request = space && spaceCommand(content[0].text)
      if (request) {
        space(request)
        continue
      }
      if (
        event.data.source.rpcId &&
        (deliveryIntent(content[0].text) ||
          projectCandidate(content[0].text) ||
          delegatedText(content[0].text)?.kind === 'writer' ||
          (delegated() &&
            (outlineFileRequest(content[0].text) ||
              delegatedText(content[0].text) ||
              feedbackTurn(content[0].text))))
      ) {
        // 由 turnTail 展示，避免发送后自动抢占右栏。
        continue
      }
      if (
        nativeRequest(content[0].text) &&
        !profileCommand(content[0].text) &&
        !workbenchCommand(content[0].text)
      )
        continue
      const task =
        profileCommand(content[0].text) ||
        workbenchCommand(content[0].text) ||
        taskCommand(content[0].text)
      if (task) {
        open(taskPanel, task)
        continue
      }
      const panel = route(content[0].text)
      if (panel) open(panel)
    }
  })
}

export const taskPanel = 'wtt-bot-tasks'

// 仅由小瓦的原生会话调用。只返回身份草稿，不解析模型、权限、资料库或写入指令。
export function suggestedMission(name) {
  if (!name) return ''
  if (/(课程|课件|教学).*(评审|审校|审核|质检|点评)/.test(name))
    return '审阅课程目标、内容和练习是否一致，指出具体问题，并给出可操作的修改建议。'
  if (/(课程|课件|教学|教研|培训)/.test(name))
    return '根据学员、场景和学习目标设计课程，安排教学内容、案例与练习，给出检验学习效果的方法。'
  if (/命题|出题|题库/.test(name)) return '围绕指定材料设计练习，核对题意、答案、解析和原文依据。'
  if (/商业模式|商业顾问/.test(name))
    return '梳理目标客户、价值主张、收入和成本，识别关键假设，提出可验证的下一步。'
  if (/编辑|审稿|校对/.test(name))
    return '检查文章的结构、论据和表达，标注具体问题，保留原意并给出修改示例。'
  if (/研究|调研|分析/.test(name))
    return '澄清研究问题，核对材料来源，区分事实与推断，列出结论和有待验证的信息。'
  return '以' + name + '的身份协助我，先明确目标和约束，再给出具体建议和下一步行动。'
}

export function profileCommand(text) {
  if (typeof text !== 'string' || text.length > 1600 || /[\r\n？?]/u.test(text)) return
  const goal = text
    .trim()
    .replace(/^(?:小瓦[，,、：:\s]*)?(?:请|麻烦)?(?:你)?\s*(?:帮我|为我|给我|帮忙)?\s*/u, '')
    .replace(/[。！! ]+$/u, '')
  if (
    /(吗|么|呢|行不行|好不好|如何|怎么做|有什么用|要多少钱)$|[，,；;。]\s*(再|同时|然后)(打开|进入|切换|帮我|建|创建|发布)/u.test(
      goal,
    )
  )
    return
  const match = goal.match(/^(?:创建|新建|新增|添加|建)\s*(?:一?[个位名])?\s*(.*)$/u)
  if (!match || !match[1] || /^(?:不要|不需要|别|取消|能否|如何|怎么|可以吗)/u.test(match[1]))
    return
  const raw = match[1]
  const parts = raw.split(/[，,；;。]/u)
  let title = parts.shift().trim()
  const head = /^(?:机器人|智能体|bot)(?=$|[：:\s]|名叫|取名|叫|名为|名字|名称)[：:\s]*/i
  const explicit = head.test(title) || /(?:机器人|智能体|助手|bot)$/i.test(title)
  if (
    /(?:指南|文档|视频|宣传片|手册|案例|教程|操作步骤|介绍|功能|模型|名单|设置|方案|页面|项目|课件|文章|脚本|报告|课程|PPTX?)$/i.test(
      title,
    ) &&
    !/[：:「“"《]/.test(title)
  )
    return
  if (
    /^(?:机器人|智能体|bot)$/i.test(title) &&
    /^(?:名叫|取名|叫|名为|名字|名称)/u.test(parts[0]?.trim() || '')
  )
    title = parts.shift().trim()
  const mission = parts
    .join('，')
    .replace(/^\s*(?:职责(?:是|为)?|专门负责|负责|用于|主要负责|专门用来|用来)[：:\s]*/u, '')
    .trim()
  title = title
    .replace(head, '')
    .replace(/^(?:名叫|取名为?|叫做?|名为|名字(?:是|叫)?|名称(?:是|为)?)[：:\s]*/u, '')
    .replace(/(?:的)?\s*(?:机器人|智能体|bot)$/i, '')
    .trim()
    .replace(/^[“「『"《]([^”」』"》]+)[”」』"》]$/u, '$1')
    .trim()
  if (
    !explicit &&
    !/(员|师|顾问|助理|专家|教练|搭档|管家|主编|总监|编辑|秘书|研究者|小编|老师|经理|架构师|导师|审校|陪练|策划|分析官|评委|翻译官)$/u.test(
      title,
    )
  )
    return
  if (
    !explicit &&
    /(?:文章|报告|方案|指南|大纲|教程|名单|岗位|课程介绍|表格|脚本|故事|课件|PPT|培训)的/u.test(
      title,
    )
  )
    return
  if (title.length > 36 || /[@＠，,。；;：:、\p{Cc}]/u.test(title) || mission.length > 1200) return
  if (!title && !explicit) return
  return { view: 'manage', create: { name: title, mission: mission || suggestedMission(title) } }
}

// 保留媒体制作和项目操作的原生工具。问句、否定和多步指令不自动展开。
export function workbenchCommand(text) {
  if (typeof text !== 'string' || text.length > 2000 || /[\r\n]/.test(text)) return
  const phrase = text
    .trim()
    .replace(/^(?:小瓦[，, ]*)?(?:请)?(?:帮我|给我)?/, '')
    .replace(/[。！! ]+$/, '')
  if (/[？?]$|[，,](?:再|同时|然后)(?:打开|进入|切换|帮我)/.test(phrase)) return
  const direct = phrase.match(/^(?:交给|让|用)(?:创作)?工作台[，,：:\s]*(.*)$/)
  if (direct) return { view: 'new', workbench: true, goal: direct[1] }
  if (
    /^(?:做|画|创作|制作|生成|设计|剪辑|拍摄|绘制|画出|剪一段).*(图片|插画|配图|海报|视频|短片|宣传片|音频|动画|封面|信息图|长图)(?:$|[，,：: ].*)/.test(
      phrase,
    )
  )
    return { view: 'new', workbench: true, goal: phrase }
}

// 对话只能填入任务草稿，不能启动模型、修改选择或确认写入。
export function taskCommand(text) {
  if (typeof text !== 'string' || text.length > 2000 || /[\r\n]/.test(text)) return
  const goal = text
    .trim()
    .replace(/^(小瓦[，, ]*)?(请)?(帮我|给我)?/, '')
    .replace(/[。！! ]+$/, '')
  if (/^(别|不要|不必|禁止|“|「)|[，,](再|同时|然后)(打开|进入|切换|帮我)/.test(goal)) return
  if (/^(?:打开|查看|管理|设置|配置)(?:我的)?机器人(?:设置)?$/.test(goal)) return { view: 'manage' }
  if (/^(?:打开|查看|看看|跟踪)(?:我的)?任务(?:列表|记录|进度)?$/.test(goal))
    return { view: 'history' }
  const page = goal.match(/^第\s*(\d+)\s*页.*(?:出自哪里|来源|出处|引用)[？?]?$/)
  if (page) return { view: 'history', page: Number(page[1]) }
  if (/[？?]$/.test(goal)) return
  const exam = goal.match(
    /^(?:请)?((?:采用|使用|按|根据|用)(?:我(?:已经|已)?确认的)?(?:这一?版|这份课件|该课件|这份材料|所选材料))?[，, ]*(?:出|生成|设计|制作)\s*(\d{1,2}|十)?\s*(?:道)?(?:单选|练习|测试|选择|考试|培训)?题(?:目)?$/,
  )
  if (exam)
    return {
      view: 'new',
      kind: 'exam',
      goal,
      count: exam[2] && exam[2] !== '十' ? Number(exam[2]) : 10,
      adopt: !!exam[1] && /版|课件/.test(exam[1]),
    }
  if (
    /^(?:做|制作|生成|创建|设计|写|撰写|编写|根据|基于|把.+(?:做成|整理成|改成|转成|制成)).*(课件|幻灯片|PPTX?)(?:$|[，,：: ].*)/i.test(
      goal,
    )
  ) {
    const n = goal.match(/(\d{1,2})\s*页/)
    return { view: 'new', kind: 'lesson', goal, ...(n ? { pageCount: Number(n[1]) } : {}) }
  }
  if (
    /^(写|起草|撰写|创作|编写|改写|润色|生成|制作|根据|基于).*(文章|稿子|文案|讲稿|脚本|报告|一篇|周报|提纲|大纲|方案|邮件|故事|内容|随笔|小说|策划书|演讲稿|通知稿|通知书)/.test(
      goal,
    )
  )
    return { view: 'new', kind: 'writer', goal }
  const query = goal.match(/^(?:检索|查询|搜索|查找|查一下)(?:知识库|资料库)[，,：: ]*(.+)$/)
  if (query) return { view: 'new', kind: 'reader', goal: query[1] }
  const explicit = goal.match(
    /^(?:查看|看看|打开|看一下|看|查)(?:股票|行情)?\s*((?:(?:sh|sz|bj|hk)?\d{5,6})(?:的?行情)?|[\u4e00-\u9fa5]{2,10}的行情)$/i,
  )
  if (explicit)
    return {
      view: 'new',
      kind: 'analyst',
      goal: explicit[1].replace(/的?行情$/, ''),
      period: 'daily',
    }
  const symbol = goal.match(
    /^(?:查看|看看|打开|看一下|看|查)(?:我的)?(?:自选股|股票|行情)?\s*([a-zA-Z.]{0,5}\d{5,6}[.a-zA-Z]*|[\u4e00-\u9fa5]{0,10}?)(?:[，, ]*(?:切到|切换到|切|的)?)?(日线|周线)$/,
  )
  if (symbol)
    return {
      view: 'new',
      kind: 'analyst',
      goal: symbol[1],
      period: symbol[2] === '周线' ? 'weekly' : 'daily',
    }
}

// 控制语句必须占整条消息。带正文的请求只预填任务，不更改会话选择。
export function spaceCommand(text) {
  if (typeof text !== 'string' || /[\n\r]/.test(text)) return
  const s = text
    .trim()
    .replace(/^(小瓦[，, ]*)?(请)?(帮我|给我)?/, '')
    .replace(/[。！!]+$/, '')
  if (/^(?:我?现在|当前|查看|我)?(?:在哪个|的|使用的)?工作区(?:是什么|是哪个|列表)?[？?]?$/.test(s))
    return { type: 'list' }
  if (/^(?:回到|返回|恢复|切换到?)默认工作区$/.test(s)) return { type: 'default' }
  const name = '([^，,。；;？！?!/\\\\]{1,80})'
  for (const [type, prefix] of [
    ['create', '(?:新建|创建)(?:一个)?工作区[，, ]*(?:叫|名为)?'],
    ['canvas', '(?:选择|切换到?|切到)画布'],
    ['course', '(?:选择|切换到?|切到)题库'],
    ['switch', '(?:切换到?|切到|进入)(?:工作区)?'],
    ['locate', '(?:把刚才的内容|把这份预览|将本次预览)?保存到'],
  ]) {
    const m = s.match(new RegExp('^' + prefix + '[ ：:]*' + name + '$'))
    if (
      m &&
      m[1].trim() &&
      (type !== 'switch' || (!route(s) && !/(?:^项目 |^画布 |^题库 |^右侧)/.test(m[1])))
    )
      return { type, name: m[1].trim().replace(/^[「“]|[」”]$/g, '') || m[1].trim() }
  }
  const task = s.match(
    /^(?:仅本次|这次)?(?:用|在)\s*(?:工作区)?[「“]?([^，,」”]+)[」”]?\s*[，,]\s*(.+)$/,
  )
  const intent = task && taskCommand(task[2])
  if (['writer', 'lesson'].includes(intent?.kind))
    return { type: 'once', name: task[1].trim(), task: intent }
}

// 客户端只定位任务。真正派发还要从原生会话本轮的用户消息重新判断。
export function deliveryIntent(raw) {
  if (typeof raw !== 'string' || raw.length > 2000) return
  const goal = raw.trim()
  if (!goal || spaceCommand(goal) || profileCommand(goal) || workbenchCommand(goal)) return
  const request = goal.replace(
    /(?:不要|不需要|无需|不用)(?:我|再|每步|每一步|逐步|逐项|反复|多次|手动)*(?:确认|授权|审批|过问|问我|询问)/g,
    '',
  )
  // 只接受有明确顺序与交付物的指令。网页演示等特殊格式交由宿主技能处理。
  if (nativeRequest(request)) return
  const follow = request.match(
    /(?:课件|PPTX?|幻灯片).*?(?:再|然后|并且?|接着|最后|之后|，|,|→)\s*(?:按(?:这份)?课件|根据课件|基于课件)?\s*(?:出|生成|设计)\s*(\d+|[一二两三四五六七八九十]+)?\s*(?:道)?(?:练习|测试|选择)?题(?:目)?(?:[，,。！!\s]*(?:先预览|仅预览|不入库|先给我看))?[。！!\s]*$/i,
  )
  const library = /(?:查找?|检索|搜索|引用|按|根据|基于|参考|从).{0,26}(?:知识库|资料库|手册)/.test(
    request,
  )
  const market =
    /(?:行情|自选股|股票|股价)/.test(request) &&
    /(?:整理|做|写|生成|撰写|制作|输出).*(?:周报|复盘报告|分析报告)/.test(request)
  const excluded = [
    /[?？]|能否|能不能|可不可以|怎么|如何|为什么|是否|哪些|吗[。！!\s]*$|是不是|可否|有没有|想了解|行不行|好不好|有办法|可行|的话|能做(?:到)?么/,
    /这句话|这段话|流程介绍|流程说明|操作方法|步骤说明|翻译|复述|模拟|看看|举个例|咨询|解释|分析一下|举例|比如|譬如|假如|假设|如果|提示词|讨论|只想|只要|[“「『"](?:小瓦|帮我|请|先|制作)/,
    /不做|不生成|不执行|别执行|别启动|别生成|暂时不|不要|无需|不用|别做|先别|暂不|不需要|请勿|禁止|取消|停止|等一下|稍后再|先不/,
    /(?:交给|让|用)(?:创作)?工作台|切换到|保存到|外发|转发|发给|发送给|上传|发布|付费|购买|覆盖|替换|删除|改稿|追加版本|入库|出题|原稿|附件|根据资料|视频|海报|https?:\/\//i,
  ]
  if (!follow && /(?:再|然后|并|接着|最后).{0,10}(?:出|生成|设计).{0,8}题/.test(request)) return
  const checked = follow
    ? request
        .replace(/不入库(?=[。！!\s]*$)/, '')
        .replace(/出题(?=[，,。！!\s]*(?:仅预览|先预览|先给我看)?[。！!\s]*$)/, '命题')
    : request
  if (excluded.some((re) => re.test(checked))) return
  const imperative = request.replace(
    /^(?:小瓦[，,：:\s]*)?(?:请你?|麻烦你?)?(?:帮我|给我|替我|我要|我想要|我需要)?\s*/,
    '',
  )
  if (
    !/^(?:查|检索|搜索|参考|根据|基于|先|从|选题|按|为|针对|面向|做|写|生成|制作|完成|设计|创作|策划|安排|组织|调度|让|用|启动|自动|全自动|一条龙|[＠@])/.test(
      imperative,
    )
  )
    return
  const kind = /(?:PPTX?|幻灯片|课件)/i.test(goal)
    ? 'lesson'
    : /文章|文稿|讲稿|文案|报告|脚本|正文|成稿|周报/.test(goal)
      ? 'writer'
      : null
  if (
    !kind ||
    !/(?:帮我从|做|写|整理|生成|制作|完成|设计|创作|交付|输出|产出|撰写|编写|一条龙|全自动|→|->)/i.test(
      goal,
    )
  )
    return
  if (
    /不出题|不做题|别出|不再出|不需要出|请勿|勿做|勿写|不交付.*等我|无需生成|暂停|不要执行|先等/.test(
      request,
    )
  )
    return
  if (
    follow &&
    !/(?:做|制作|生成|编写|设计|创作|完成|输出).{0,50}(?:课件|PPTX?|幻灯片)/i.test(goal)
  )
    return
  const chain =
    !!follow ||
    (library && kind === 'lesson' && /查|检索|搜索/.test(request)) ||
    (market && kind === 'writer')
  const first = goal.match(/先(.+?)(?:再|然后|接着)/s)?.[1]
  const stages = [
    ['选题', /选题|选一个主题|确定主题|策划主题|定主题/],
    ['大纲', /大纲|提纲|课程结构|列纲/],
    ['初稿', /初稿|起草|逐字稿|撰写讲稿/],
    ['评审', /评审|审稿|审校|校对|审核初稿/],
  ]
    .filter(([, re]) => re.test(goal))
    .sort(([, a], [, b]) => (first ? Number(b.test(first)) - Number(a.test(first)) : 0))
    .map(([name]) => name)
  if (
    !chain &&
    (!stages.length ||
      !/(先|接着|然后|最后|再|一条龙|自动|分工|依次|按顺序|到|→|->|之后|并且|并制作|并生成)/.test(
        goal,
      ))
  )
    return
  if (
    stages.length === 1 &&
    /(?:的|写|做|列|整理|制作|设计|生成|先出|拟)(?:一份)?(?:PPT|课件|文章|文稿|报告)?(?:选题|大纲|提纲|初稿)[。！!]*$/i.test(
      imperative,
    )
  )
    return
  if (
    /(?:只|先)(?:需要|想|做|写|出|生成|制作|列)(?:一份)?(?:PPT|课件|文章|报告)的?(?:大纲|提纲|选题)/i.test(
      goal,
    ) &&
    !/(?:再|然后|最后|并).*(?:做|写|制作|生成|交付)/.test(goal)
  )
    return
  const pages = goal.match(/([0-9]+|[一二两三四五六七八九十]+)\s*页/)?.[1]
  const digit = (s) =>
    s.length === 1 ? '零一二三四五六七八九'.indexOf(s.replace('两', '二')) : s === '' ? 0 : -1
  const number = (pages, fallback) =>
    !pages
      ? fallback
      : /^\d+$/.test(pages)
        ? Number(pages)
        : /^十[一二三四五六七八九]?$/.test(pages)
          ? 10 + digit(pages.slice(1))
          : digit(pages)
  return {
    kind,
    goal,
    stages,
    preview:
      /预览|等我|先看|确认后|先确认|只看|逐步确认|不写入|不保存|不交付|待确认|给我看|再确认|每步确认|先发我/.test(
        request,
      ),
    pageCount: kind === 'lesson' ? number(pages, 5) : null,
    ...(follow && { questions: number(follow[1], 10) }),
    ...(library && { library: true }),
    ...(market && { market: true }),
  }
}

// 筛出可规划的文字委托。项目、技能和执行人都不能由这层规则直接决定。
export function canvasRequested(text) {
  // 只认用户要求的去向。标题、示例、否定和将来的安排都不能触发写入。
  const plain = text.replace(/[“「『《"][^”」』》"\n]*[”」』》"]/gu, '').replace(/\s+/gu, '')
  if (!plain.includes('画布')) return false
  if (
    /(?:不|别|禁止|无需|请勿|等我|待我|我自己|我来|自己再|稍后|以后|下次|暂缓|如果|确认后|批准后|同意后)[^，,。；;]{0,20}画布|画布[^，,。；;]{0,12}(?:暂不|先不|不写|不用|别动|之后|稍后|以后|下次|暂缓|等我|我自己|我来)|(?:仅|只)(?:要|在|发到|放在|给我)?(?:文字|文本|对话|聊天)|(?:等我|经我|待我|我先)(?:确认|同意|批准|审核)/u.test(
      plain,
    )
  )
    return false
  return /(?:放|写|存|另存|保存|交付|输出|提交|添加|同步|落|放置|放进|放入|写入|存入|放上)(?:到|至|进|在|入|上)?(?:当前|这个|本次|我的|指定的?)?(?:创作)?(?:工作台|项目)?(?:的?主)?画布|(?:^|[，,。；;]|并且?|直接|请|再|然后|稿|后|也)上画布|(?:在|到|往|向)(?:当前|这个|我的)?(?:创作)?(?:工作台|项目)?(?:的?主)?画布(?:上|里|中)?(?:写|生成|创作|制作|新建|创建|添加|保存|交付|输出|做)/u.test(
    plain,
  )
}
export function projectCandidate(raw) {
  if (typeof raw !== 'string' || !raw.trim() || raw.length > 2000) return false
  if (
    /^\s*(?:[>‘“「『\x60"]|(?:请)?(?:评价|点评|假设|比如|举例|复述|帮我评价|讨论))|先别|不要继续|不想生成/u.test(
      raw,
    )
  )
    return false
  const t = directiveText(raw)
    .trim()
    .replace(/^(?:小瓦[，,：:\s]*)?/, '')
  if (
    /(?:^|\s)\/[a-z]|(?:@|＠)(?!小小瓦)|^(?:打开|展开|帮我打开|交给工作台|切换|看看|查看|介绍|解释|教我|(?:请问|想问一下)?(?:如何|为什么|能不能|能否|是否|怎么|什么是|可否))|[?？]$|吗[。！!]*$|取消|停止|先别|别做|不执行|不启动|不要做|不要写|不需要写|别写|请勿|勿写|不做|不生成|暂停|无需生成|不要生成|不用写|不要调用|不需要调用|不用工作台|不要用工作台|不使用工作台|不委托|别调用|只讨论|只聊|举例说明|仅解释|翻译|模拟|发布到|转发|发给|上传|购买|付款|付费|删掉|删除|覆盖|替换原|运行脚本|测试脚本|自动化脚本|部署脚本|代码|程序|编程|[Pp]ython|[Ss]hell|[Jj]ava[Ss]cript|[Pp][Pp][Tt]|课件|出题|股票|行情|网页|HTML|互动看板|海报|新建机器人|创建机器人/.test(
      t,
    )
  )
    return false
  if (
    !/(?:继续|接着|做|写|创作|制作|生成|准备|产出|策划|输出|整理|编排|编导|拍|拆|给我|设计|规划|交付|拟|完成|改编)/.test(
      t,
    )
  )
    return false
  const film =
    /剧本|脚本|分镜|口播稿|台词|视频.{0,8}提示词|资产卡|拍摄清单|镜头表|旁白稿|短剧|微电影文案/.test(
      t,
    )
  if (!film && /视频|图片|动画|音频/.test(t)) return false
  return (
    film ||
    canvasRequested(t) ||
    /(?:策划案|策划书|长文|宣传文案|演讲稿|培训手册|白皮书|公众号文章|调研报告|课程大纲)/.test(t) ||
    /小小瓦|(?:画布|工作台).*(?:创作|稿|文|方案|计划)|(?:写|做|创作|生成|整理|策划|制作|输出).*(?:上画布|到画布|放在画布|放进画布)/s.test(
      t,
    ) ||
    (/(?:再|然后|接着|分别|并|最后|分步|一条龙|→|\n\s*2[.、])/.test(
      t.replace(/^(?:(?:请|帮我|麻烦你?)[，,\s]*)*(?:接着|继续|然后|再)/u, ''),
    ) &&
      /方案|文案|文章|报告|策划|讲稿|手册|故事|笔记|清单|大纲|提纲|长文|文稿/.test(t))
  )
}
