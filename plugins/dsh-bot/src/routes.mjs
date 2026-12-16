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
  const request = command.match(/^(?:打开|展开|切换到|切到|进入|查看|看看|看一下|看)(?:右侧的?)?(.+)$/)
  if (request) return panels[routes.findIndex((re) => re.test(request[1]))]?.[0]
}

// 仅处理宿主追加的用户消息。恢复会话或加载更早记录时不重放指令。
export function watchCommands(source, open) {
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
      const task = taskCommand(content[0].text)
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
    /^(写|起草|撰写|创作|编写|改写|润色|生成|制作|根据|基于).*(文章|稿子|文案|讲稿|脚本|报告|一篇|周报|提纲|大纲|方案|邮件|故事|内容|随笔|小说|策划书|演讲稿)/.test(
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
    return { view: 'new', kind: 'analyst', goal: explicit[1].replace(/的?行情$/, ''), period: 'daily' }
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
