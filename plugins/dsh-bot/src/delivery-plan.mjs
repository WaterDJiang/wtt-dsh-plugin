// 仅解析本人明确要的交付物。聊天地点不是文件格式，模型也不能扩大清单。
const picture = /配(?:好|上|齐)?(?:[0-9一二两三四五六七八九十]+张)?图|插图|图文并茂|图文稿|封面图/
const poster = /海报|宣传图/
const word = /(?<![a-z])(?:word|docx?)(?![a-z])/iu
const deck = /(?<![a-z])pptx?(?![a-z])|幻灯片|课件/iu
const excluded =
  /[@＠]|画布|工作台|插件|交易|发出去|发到|转发|群发|付款|转账|等我确认|确认后再|待我确认|假如|如果|比如说|复述|模拟一下|只聊|先聊|请勿|禁止|别做|不执行|上网|保存到|写入|脚本|视频|音频|附件|原文|文件夹|路径|读取|上传|发给|发布|发送|删除|替换|覆盖|权限|付费|购买|外发|联网|调用接口|记住|忘记|^[/`“「]|引用|举例|假设|只讨论|仅讨论|先讨论|先不|先别|不做|暂停|停止|取消|不需要|不要(?!再找我)|无需|不用|只要文字|仅文字|纯文|建议|提示词|[?？]|^(?:如何|怎么|能否|可以|请问|为什么)|是否|怎样|能不能|只想了解|用什么|吗[。！! ]*$/iu
export function deliveryPlan(text) {
  if (typeof text !== 'string' || text.length > 2000) return
  const s = text
    .trim()
    .normalize('NFKC')
    .replace(
      /(?:不要|不用|无需|不需要)(?:我|再|每步|每一步|逐步|逐项|反复|多次|手动){0,5}(?:确认|审批|过问|问我|询问)/gu,
      '',
    )
    .replace(/《([^》\n]{1,100})》/gu, '选题')
  if (
    !/^(?:(?:小瓦|现在|请你?|麻烦你?|帮我|为我|给我|直接|我要|我想|需要|替我|来|先|全权委托)[ ,、:]*){0,7}(?:写|创作|撰写|做|制作|开发|设计|准备|交付|输出|生成|整理|完成|起草|编写|策划|导出|一份|一篇|一套)/u.test(
      s,
    ) ||
    excluded.test(s)
  )
    return
  const article = /公众号|文章|推文|图文稿/.test(s)
  const course = /课程|培训|课纲|大纲|提纲|内训|讲师手册|学员手册/.test(s)
  if (!article && !course) return
  const illustrations = article && picture.test(s)
  const manuals = ['讲师手册', '学员手册'].filter((k) => s.includes(k))
  if (!illustrations && !poster.test(s) && !word.test(s) && !manuals.length) return
  if (article && /课程大纲|课纲|课件|讲师手册|学员手册/.test(s)) return
  if (
    /出题|试题|题库|pdf|xlsx|excel|zip以外|视频|网页|html|动画|音频|配音|逐字稿|真[人实]照片|摄影|写实|生图|即梦|midjourney|png|jpe?g/i.test(
      s,
    )
  )
    return
  const requestedPages = s.match(
    /(\d{1,3})\s*页(?:的)?(?:可编辑)?\s*(?:pptx?|幻灯片|课件)|(?:pptx?|幻灯片|课件)[^\d\n]{0,6}(\d{1,3})\s*页/i,
  )
  const items = []
  function add(id, label, name, dependsOn = [1]) {
    items.push({ id, label, name, dependsOn, state: 'pending' })
  }
  add('body', article ? '文章正文' : '课程大纲', article ? '文章.md' : '课程大纲.md', [])
  if (word.test(s)) add('word', 'Word 文档', article ? '文章.docx' : '课程大纲.docx')
  if (deck.test(s)) {
    add('slides', '可编辑课件', '课件.pptx')
    if (requestedPages) items.at(-1).pages = Number(requestedPages[1] || requestedPages[2])
  }
  for (const k of manuals) add(k, k, k + '.docx')
  if (poster.test(s)) add('poster', '宣传海报', '宣传海报.svg')
  if (illustrations) {
    const count = s.match(/(\d+|[一二两三四五六七八九十]+)\s*张(?:正文)?(?:配图|插图|图)/u)?.[1]
    const n = count
      ? Number(count) || '零一二三四五六七八九十'.indexOf(count.replace('两', '二'))
      : /只配封面|只要封面/.test(s)
        ? 0
        : 2
    if (n < 0 || n > 10 || count === '0') return
    add('cover', '封面', '封面.svg')
    for (let i = 1; i <= n; i++) add('figure' + i, '插图 ' + i, '插图' + i + '.svg')
  }
  if (items.length === 1) return
  add(
    'bundle',
    '核对并打包',
    article ? '图文稿.zip' : '课程资料.zip',
    items.map((_, i) => i + 1),
  )
  return items
}
// 当原请求含当前对话无法制作的实物时，禁止降级为一篇文稿后报完成。
export function unmetFormat(goal) {
  if (
    !/文章|公众号|大纲|课程|培训|推文|图文稿|课纲/.test(goal) ||
    /只要文字|只写文字|只要.{0,6}建议|不(?:要|用|需要)配图|只要.{0,6}提示词/.test(goal)
  )
    return
  if (/发出去|发到|上传|外发|替换原稿/.test(goal))
    return '当前交付需要另行确认外发或覆盖。请先仅制作内容，再单独确认操作。'
  if (
    (picture.test(goal) || poster.test(goal)) &&
    /生图|即梦|照片|摄影|写实|png|jpe?g|midjourney/i.test(goal)
  )
    return '当前对话可以制作 SVG 信息图。指定图片格式或实拍风格需使用相应图像工具，未生成或扣费。'
  if (/(?:配|插图|配图)[^\n，。]{0,4}(?:1[1-9]|[2-9]\d|十[一二三四五六七八九])张/.test(goal))
    return '单次最多 10 张正文插图，请分批制作。'
  if (/(?:输出|交付|生成|导出|做成|制作|另存为).{0,8}(?:\.?pdf|xlsx|excel)/i.test(goal))
    return '当前对话还不能核对该文件格式，请更换交付格式或使用对应插件。'
}
export function fileIntent(goal) {
  const outputs = deliveryPlan(goal)
  if (!outputs) return
  return {
    kind: 'writer',
    goal,
    stages: [],
    chatOnly: true,
    library: /资料库|知识库/.test(goal),
    delegation: {
      type: outputs[0].label === '课程大纲' ? 'outline' : 'text',
      chatOnly: true,
      outputs,
    },
  }
}

export function deliveryIssue(plan, raw) {
  if (!plan) return
  const body = typeof raw?.markdown === 'string' ? raw.markdown.trim() : ''
  if (/(?:封面图|配图|插图|海报)(?:建议|思路|提示词)\s*[:：]/u.test(body))
    return '删去配图建议，交付可直接使用的完整正文'
  if (
    body.replace(/^#+.*$/gm, '').trim().length < 32 ||
    body.length < 64 ||
    /^(?:以下是|这是)?(?:配图|封面|图片|海报)(?:图)?(?:建议|思路|提示词)/.test(body)
  )
    return '缺少可直接交付的正文，请完成正文，不要只写配图建议'
  if (/(?:海报|文档|插图|手册|配图|课件).{0,14}(?:不在|另行|后续再|另做|超出|自行制作)/.test(body))
    return '不能排除用户要求的成果。只写正文，配套文件由系统按清单制作'
  for (const { id, pages } of plan) {
    if (id === 'slides' && pages != null) {
      if (pages < 3 || pages > 80) return '本次可制作 3 到 80 页课件，请核对页数'
      const [intro, ...sections] = body.replace(/^# [^\n]*\n/, '').split(/^##\s+/gm)
      if (
        intro.trim() ||
        sections.length !== pages - 1 ||
        sections.some((s) => {
          const [, ...lines] = s.trim().split('\n')
          const size = lines.reduce(
            (count, line) => count + Math.ceil(Array.from(line.trim()).length / 29),
            0,
          )
          return !size || size > 7
        })
      )
        return (
          '课件共 ' +
          pages +
          ' 页，须用 ' +
          (pages - 1) +
          ' 个二级标题分节，无前言，每节一页，含 1 至 7 行简短内容'
        )
    }
    if (
      id.endsWith('手册') &&
      (!raw[id] ||
        typeof raw[id] !== 'string' ||
        raw[id].trim().length < 100 ||
        raw[id].length > 16000 ||
        raw[id].trim() === body)
    )
      return '请按角色另写' + id + '，在元数据同名字段返回完整内容'
  }
  if (raw['讲师手册'] && raw['学员手册'] === raw['讲师手册']) return '讲师与学员手册必须分别撰写'
}

// 对没有文件的复合文稿也逐项验收。只取用户明确列举的交付物，不能用规划模型自报的结果增删。
export function textChecklist(goal) {
  const found = []
  for (const clause of goal.split(/[，,。；;\n]/u)) {
    const list = clause.match(
      /(?:分别|同时|还需|还要|顺便|并|再|最后|请|给我|帮我)*(?:写出|写|输出|交付|提供|制作|附上|补充|完成|生成|整理)(?:一份|一篇|一套|以下|这几项|一段|一封|一个)?[：:\s]*([^。；;\n]+)$/u,
    )
    if (!list) continue
    for (const item of list[1].split(/(?:、|以及|和|与|及|还有|并附上|再写)/u)) {
      const label = item
        .trim()
        .match(
          /(?:会议纪要|行动清单|执行清单|课程简介|招生文案|宣传文案|报名文案|开场白|结束语|主持词|邀请函|通知邮件|邀请邮件|复盘报告|复盘清单|培训方案|实施方案|演讲稿|发言稿|讲师简介|课程介绍|宣传短文|学员须知|检查清单|项目计划|活动方案|常见问题|问答清单)$/u,
        )?.[0]
      if (label && !found.includes(label)) found.push(label)
    }
  }
  if (found.length >= 2 && found.length <= 8) return found
}
export function checkSections(names, markdown) {
  const valid = new Set()
  for (const part of markdown.split(/^#{1,3}\s+/gm).slice(1)) {
    const [heading, ...rest] = part.split('\n')
    const name = names.find((x) => heading.includes(x))
    if (name && rest.join('').trim().length >= 16) valid.add(name)
  }
  return names.filter((x) => !valid.has(x))
}
