export const panels = [
  ['wtt-creation-workbench', '创作', '创作工作台'],
  ['wtt-wanalysis', '股票', '股票分析'],
  ['wtt-course-exam', '题库', '题库'],
  ['wtt-knowledge', '知识库', '记忆知识库'],
]
const routes = [
  /^(创作|画布|创作画布|创作工作台|工作台)$/,
  /^(股票|股票分析|股市|行情|股票行情|自选股)$/,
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

// 仅处理宿主追加的用户消息。恢复会话或加载更早记录时不重放指令。
export function watchCommands(source, open, space) {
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
  if (/^(?:打开|查看|看看|跟踪)(?:我的)?任务(?:列表|进度)?$/.test(goal)) return { view: 'history' }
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
