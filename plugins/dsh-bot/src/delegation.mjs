import { fileIntent, textChecklist } from './delivery-plan.mjs'
import { amount } from './video-revision.mjs'

const englishCounts =
  'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(
    ' ',
  )
const englishTens = 'zero ten twenty thirty forty fifty sixty seventy eighty ninety'.split(' ')

function promptNumber(token) {
  if (!/^[a-z]/.test(token)) return amount(token)
  const [word, unit] = token.split(/[ -]/)
  if (word === 'hundred') return 100
  const tens = englishTens.indexOf(word)
  if (tens >= 2) return tens * 10 + (unit ? englishCounts.indexOf(unit) : 0)
  return englishCounts.indexOf(word)
}

// 优先采用明确的改数和总计。序号、示例、背景人物与每条内部的要求不改变交付数量。
export function requestedPrompts(text) {
  const source = text.normalize('NFKC').toLowerCase()
  const quantities =
    /([0-9零一二两三四五六七八九十百千万]+)\s*(?:条|组|段|套|个|份|则)|\b(\d+|(?:twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)[ -](?:one|two|three|four|five|six|seven|eight|nine)|[a-z]+)\s+(?=(?:[a-z-]+\s+){0,4}prompts?\b)/gu
  let count,
    best = 0
  for (const match of source.matchAll(quantities)) {
    const before = source.slice(0, match.index).trimEnd()
    const after = source.slice(match.index + match[0].length).trimStart()
    if (/(?:每|第|其中|前|后|倒数|参考|依据|不要|不用|不是|\beach|\bevery)$/u.test(before)) continue
    if (/^(?:样例|示例|例子|参考|素材|sample\b|example\b)/u.test(after)) continue
    const n = promptNumber(match[1] ?? match[2])
    if (n < 0) continue
    const total =
      /(?:共|合计|总计|总数|数量|改成|改为|改到|调到|换成|缩到|扩到|只要|只需)(?:是|为|至|:)?$/u.test(
        before,
      )
    const command =
      /(?:写|做|生成|给我|提供|制作|输出|创作|交付|来|出|需要|要|提示词|\bwrite|\bgenerate|\bcreate)$/u.test(
        before,
      )
    const prompts = !!match[2] || /^[^,。;!?\n\d]{0,20}(?:提示词|prompts?\b)/u.test(after)
    if (!prompts && /^(?:人|角色|镜头|场景|主题|笑点|小时|月|小?狗|小?猫)/u.test(after)) continue
    if (!total && !command && !prompts && after && !/^[,。;!\n]/u.test(after)) continue
    const score = total ? 4 : (command ? 2 : 0) + (prompts ? 1 : 0)
    if (score >= best) {
      best = score
      count = n
    }
  }
  if (count === undefined) return
  if (!Number.isInteger(count) || count < 1 || count > 30)
    throw Error('一次可交付 1 至 30 条视频提示词，请调整数量。')
  return count
}

// 只判断本轮用户文字，模型发言、画布权限和群成员范围不从这里推断。
const outline = /大纲|提纲|课程结构|教学纲要/u
const deck = /课件|PPTX?|幻灯片/iu
const document =
  /开场白|文稿|稿子|文案|讲稿|报告|文章|周报|方案|策划书|策划案|发言稿|演讲稿|教案|培训手册|白皮书|通知稿|邮件|故事|随笔|小说|推文|计划书|会议纪要|行动清单|公众号正文|简报|对照表|评估表|复盘总结|调研问卷|产品说明书|操作指南|项目提案|检查清单/u

// 只剔除局部限制。其余否定、外发、费用等仍按原文判断，不能因“仅预览”而放宽。
const noWrite =
  /(?:暂时?|先|请)?(?:不要|不用|不必|无需|不需要|不能|别|禁止|请勿|不)(?:再|自动|直接|现在|帮我|实际|立即){0,3}(?:(?:在|往|向|到)(?:当前|我的|这个|该)?(?:创作)?(?:工作台)?画布(?:上|里|中)?)?(?:保存|另存|存档|落盘|写入|上画布|落画布|放到画布|交付(?!任务))(?:(?:在|至|到)?(?:当前|我的|这个|该)?(?:创作)?(?:工作台)?画布(?:上|里|中)?)?/gu
const waitToSave =
  /(?:请|先)?(?:等|待)?(?:我|本人|用户)?(?:先|再)?(?:确认|看过|同意|批准|审核)(?:好|过|通过)?(?:以后|之后|后|完|了|[,，])\s*(?:才可|才能|才|再|方可)?(?:自动|直接)?(?:保存|另存|存档|写入|上画布|落画布|交付)/gu
const noDeck =
  /(?:先|暂时?|请)?(?:不要|不用|不必|无需|不需要|别|禁止|请勿|不)(?:再|实际|直接|自动)?(?:做成|做|生成|写|产出|制作|输出|交付|提供|转成)?\s*(?:课件|PPTX?|幻灯片)(?!\s*(?:大纲|提纲))/giu

const onlyLook =
  /(?:^|[，,。；;])(?:请)?(?:先给我|先让我|只给我|仅给我)(?:看(?:看|一下)?|确认(?:一下)?|预览)(?:[，,。；;！!\s]|$)/gu

// 只移除独立的例行沟通偏好。不能把“确认后执行”、某个具体授权或否定动作剥成新指令。
export function withoutRoutineChecks(text) {
  return text
    .replace(
      /(?:^|[，,。；;！!\n])\s*(?:请)?(?:不要|不用|无需|不必|不需要|别)(?:再)?(?:一步一问|(?:每一步|每步|逐项|逐步|一步步|一步一步|反复|每次|多次|一项项)(?:都)?(?:让我确认|要我确认|找我确认|跟我确认|向我确认|确认|问我|询问我?|请示我?|打断我))(?=\s*(?:[，,。；;！!\n]|$))/gu,
      '',
    )
    .replace(/^[，,。；;！!\s]+/u, '')
}

export function delegationDirective(text) {
  const source = text.replace(noWrite, ' ').replace(waitToSave, ' ').replace(onlyLook, ' ')
  // “讲如何做好周报”是教学内容。“如何做好周报的培训大纲”仍然是咨询。
  const topic = source
    .replace(
      /(讲解?|讲清楚|教会|演示|围绕|关于|主题(?:是|为)?|题目(?:是|为)?)[：:\s]*(?:如何|怎样|怎么)/gu,
      '$1方法',
    )
    .replace(/《(?:如何|怎样|怎么)/gu, '《方法')
  return outline.test(source) ? topic.replace(noDeck, ' ') : topic
}

export function previewRequested(text) {
  if (typeof text !== 'string') return false
  if (text.replace(noWrite, '').replace(waitToSave, '') !== text) return true
  const request = text.replace(
    /(?:不要|不用|无需|不必|不需要)(?:我|再|每步|逐项|反复|手动){0,4}(?:确认|预览|审核)/gu,
    '',
  )
  return /预览|(?:只|仅)(?:发|放|交)?(?:在|到)?(?:本群|群聊|群里)|只(?:在|发在|放在)(?:对话|聊天)|仅(?:在)?(?:对话|聊天)|先(?:给我|让(?:我|本人))?(?:看|过目|确认|审阅)|只给我看|(?:等我|待我|交付前|保存前|写入前|我先|由我|需要我|给我)(?:先|再)?(?:确认|审核|批准)|确认后|再确认|待确认|仅供参考|不落地/.test(
    request,
  )
}

// 对相邻口语前缀逐个消耗，避免重复前缀和可选空白反复回溯。
const polite =
  /^(?:小瓦|请你|请|你|现在|那就|直接|麻烦你?|帮我|替我|为我|希望你|全权委托|交给你)[\s，,：:]*/u
function stripPrefix(text, pattern) {
  let rest = text.trim()
  for (let i = 0; i < 10; i++) {
    const prefix = pattern.exec(rest)
    if (!prefix) break
    rest = rest.slice(prefix[0].length)
  }
  return rest
}

const ask =
  /[?？]|(?:吗|呢|怎么办|行不行|好不好|可以么)[。！!\s]*$|(?:怎么|如何)(?:做|写|生成|制作|设计|列|修改|调整|解决|处理|操作|安排)|怎么样|为什么|怎么办|有什么|有何|是否|有没有|可行吗|写作建议|给我.{0,15}建议|能否|能不能|可不可以|可否|是不是|该不该|怎样才能|想听听|听听你的|你怎么看|你的看法|你的意见|你觉得|写作方法|写法|举个例|给点建议|有什么建议/u
const discuss =
  /^(?:我(?:想要?|需要|要|就是想)|想要?|需要|给我|帮我|和我|跟我|让我们|咱们|我们|先|再|只|只是|就|简单|一起){0,4}(?:问|请教|知道|了解|学习|咨询|听|讨论|研讨|看看|讲讲|说说|谈谈|聊|教我|解释|讲解|分析一下|点评|评审|评价|模拟|举例|复述|翻译|想想|如何|怎么|怎样|假如|如果|假设|比如|譬如)/u
const pause =
  /取消|停止|暂停|先别|先不|别急|等一下|等一等|等会儿|这句话|转述|假装|比如说|只(?:是|想|需|要)?(?:聊|讨论|研讨|分析|解释|建议|思路|给计划)|仅(?:供)?(?:讨论|研讨|聊天)|(?:今天|这次|现在|暂时)?(?:先)?到(?:这里|这儿|此|这吧)|(?:暂时|稍后|改天|以后|明天|下次)再说|换个话题/u
const negated =
  /(?:别|不要|不用|不必|不希望|不需要|不想|不许|不能|无需|请勿|禁止|不)(?:再|你|帮我|现在|直接|真的|实际|自动|马上|继续|先|替我){0,5}(?:写|做|生成|执行|动|交付任务|启动|调用|创建|制作|改|出稿|派|委托|继续|整理|设计|产出)/u
const conversation =
  /^(?:太好了|很好|挺好|太棒了|太赞了|太感谢|非常好|辛苦了|谢谢|收到|明白了|好的|可以了|没(?:有|啥|什么|别的)?(?:问题|意见|其他|别的|事了|需要|要求|要改|要补充)|没事|不用改|不需要改|没了|算了|知道了|做得好|满意了|没毛病|就这样)(?:了|啦|吧)?[，,。!！…\s]*$/u
export function delegatedConsultation(text) {
  if (fileIntent(text) && !risk.test(text) && !pause.test(text) && !negated.test(text)) return false
  if (typeof text !== 'string' || !text.trim() || text.length > 2000) return true
  const request = stripPrefix(delegationDirective(text), polite).replace(
    /(?:其他|其它|其余)(?:的|内容|条目)?(?:都)?(?:不要动|不要改|不动|不改|保持不变)[。！!\s]*$/u,
    '',
  )
  if (risk.test(text)) return true
  const question = request.replace(/《[^《》\n]{1,100}》/gu, '标题')
  if (
    !request ||
    /^(?:[“「『"'‘>\x60/]|请问|打开|查看|切换|等我确认|待我确认|我确认后再)/u.test(request)
  )
    return true
  if (ask.test(question) || pause.test(request) || negated.test(request)) return true
  const clauses = request
    .split(/[，,。；;！!\n]/u)
    .map((s) => s.trim())
    .filter(Boolean)
  return (
    !clauses.length ||
    clauses.every((s) => conversation.test(s)) ||
    clauses.some((s) => discuss.test(stripPrefix(s, polite)))
  )
}

const risk =
  /发送|发给|群发|外发|发表|发布|上传|转发|购买|付费|付款|扣费|删除|清空|移除|覆盖|替换原|改权|更改权限|授权给|开通|允许访问|运行|执行代码|安装插件|交易|下单|密码|令牌|密钥|授权码|(?:调整|修改|改动|设置|更改|新建|创建|切换|重命名|添加|更新|换个|更换|改成).{0,12}(?:机器人|助手(?:的)?名|模型配置|群聊|昵称|权限|工作区|账号|密码|设置|插件|群主|群名|记忆库|知识库|技能配置|Bot\b)/iu
const unrelated =
  /剧本|拍摄|短剧|脚本|分镜|视频提示词|小小瓦|网页|可交互|动画|插件|看板|出题|组卷|试卷|选择题|行情|股票|股价|编程|HTML|[.](?:docx?|xlsx?|pdf|pptx?)\b|导出|上网|联网|实时|最新数据|读取文件|附件|原文件|根据原文|画布上|上一张卡|当前卡/i
const memory =
  /^(?:请|我想|帮我|麻烦|你|小瓦|以后|今后|再|给我|一定要|务必|[，,：:\s]){0,8}(?:记住|记下|记得|记一下|忘记|别记|不要记|不要保存到记忆|写到记忆|保存到记忆|查看记忆|修改记忆)/u
export function mayDelegate(text) {
  return (
    !delegatedConsultation(text) &&
    !/[＠@]/.test(text) &&
    !memory.test(text) &&
    !unrelated.test(delegationDirective(text))
  )
}
const notTopic =
  /^(?:换个|等等|算了|好的?|可以|继续|确认|谢谢|你好|不用|算啦|停|在吗|你是|随便|帮我|请|我想|我知道|我也|我还|我不|不要|别|不做|先不|如何|怎么|查看|查询|查一下|说个|还是|另(?:外|一个)|接下来|回头|什么|哪里|为什么|这个问题|那就|你来|你决定|你看|你说|你选|你定|你自己|自己看|都可以|都行|不清楚|不知道|还没|没想好|稍等|没关系|没有|没什么|明白|收到|晚点|下次|暂时|目前不|取消|结束|再见|回见|就这样|辛苦|再聊|嗯|哦|行了|没事|对了|不对|是的|再说|跳过|以后|今后|每次|默认|我喜欢|我希望|我的偏好|我习惯|记忆|忘掉|另外|另写|另做|重新|换成|调整|改成|新建|创建|打开|使用|运行|做一|写一|给我|开始|(?:ok|no|yes|hi|hello)\b)/iu
export function topicReply(text) {
  if (typeof text !== 'string' || text.length > 700 || !mayDelegate(text)) return false
  const topic = text.trim().replace(/^(?:主题|题材|课程主题|题目)(?:是|为|叫|就用|[：:])?\s*/u, '')
  return (
    /[\p{Script=Han}A-Za-z]{2}/u.test(topic) &&
    !notTopic.test(topic) &&
    !feedbackTurn(text) &&
    !delegatedText(text)
  )
}

const revisionPrefix =
  /^(?:这次|本次|这版|刚才|刚刚|这份|上一版|大纲|讲稿|报告|文案|稿子|这篇|文章|内容|整体|感觉|我觉得|我感觉|我认为|我|有点|还是|这里|现在|把|再)[\s，,：:]*/u
const revision =
  /^(?:缩(?:到|短|成|减)|压缩|改(?:成|为|下|一下|一版|得|动|写|短|长|回|到)|修改|调整|换(?:成|个|一|种|到)|扩写|补充|补上|加(?:入|上|一点|些|一|个)|删减|精简|去掉|优化|重写|重做|重新(?:写|做|设计|生成)|少(?:点|一|讲|写)|多(?:点|一|讲|写)|太(?:长|短|难|简单|抽象|笼统|复杂|泛|多|少|空|慢|快|专业|口语|理论|啰嗦|单薄|冗长|僵硬|生硬|机械|死板|像|学术|枯燥)|不够|不对|没(?:有|能)(?:包含|体现|提到|说明|写|讲|覆盖|给出|达到|解决|突出|练习|案例|实操|重点|细节|结论|逻辑|例子|时间|时长)|不喜欢|不合适|不是.{1,40}是|不满意|不符合|更(?:短|精炼|具体|实用|口语)|按(?:上面|刚才|前面|刚说|这个|原来)|(?:时长|受众|案例|结构|开头|结尾|第.{1,5}[章节部分]|每节).{0,12}(?:换|改|要|先|加|缩|太|少|多|更))/u
export function feedbackTurn(text) {
  if (!mayDelegate(text) || /(?:另|新|再)(?:写|做|起草|生成)一(?:篇|份|个)|换个话题/u.test(text))
    return false
  const request = stripPrefix(text, polite)
  if (/^(?:纠正(?:一下|一点)?|更正|纠错)[：:,， ]\s*\S/u.test(request)) return true
  const parts = request
    .split(/[，,。；;！!\n]/u)
    .map((s) => s.trim())
    .filter(Boolean)
  if (/^(?:以后|今后|下次|每次)/u.test(request))
    return parts.some(
      (s) => /^(?:这次|本次|这版|这份)/u.test(s) && revision.test(stripPrefix(s, revisionPrefix)),
    )
  if (/^(?:这次|这版|本次|这份)(?:不用|不需要|不要)/u.test(request))
    return parts.slice(1).some((s) => revision.test(stripPrefix(s, revisionPrefix)))
  return (
    /^(?:仅|只|单独)?(?:改|重做|重写|修改|调整|优化)第\s*[0-9一二两三四五六七八九十]+\s*条/u.test(
      request,
    ) ||
    revision.test(stripPrefix(request, revisionPrefix)) ||
    /^(?:请|帮我)?(?:只|仅|单独)?(?:把)?(?:这批(?:视频)?提示词|这[0-9一二两三四五六七八九十]*条|第\s*[0-9一二两三四五六七八九十]+\s*条).{0,25}(?:改|换|重写|重做|调整|优化|不好笑|不够)/u.test(
      request,
    )
  )
}

const action =
  /^(?:开发|做|写|起草|列|生成|拟|整理|撰写|创作|编写|制作|输出|准备|设计|策划|交付|规划|提供|来一|出一|完成|产出|出一份|给我|只要|只需|只给我|只做|只写|我要|要一)/u
const intro = /^(?:我想要?|我需要|再|先|来|只要|想要|需要|只需|仅需|仅要)[\s，,：:]*/u
const actionAfterSubject =
  /^(?:为|给|面向|针对|基于|围绕|按照?|用|从|根据|关于|把|以|请用).{1,180}?(?:开发|写|做|拟|设计|列|制作|出一|编写|创作|生成|整理|提供|完成|交付|起草)/u
const compound =
  /(?:然后|再|最后|并且?|接着|→|->|转成|做成|到).{0,16}(?:课件|PPTX?|幻灯片)|(?:课件|PPTX?|幻灯片).{0,15}(?:然后|再|接着|最后|并且?).{0,18}(?:大纲|文章|讲稿|提纲|出题|测试题)/iu
function pages(goal) {
  const n = goal.normalize('NFKC').match(/([0-9]+|[零一二两三四五六七八九十百]+)\s*页/)?.[1]
  if (!n) return 5
  if (/^\d+$/.test(n)) return Number(n)
  const digit = (s) => '零一二三四五六七八九'.indexOf(s.replace('两', '二'))
  if (n.length === 1 && n !== '十') return digit(n)
  const tens = /^([一二三四五六七八九]?)十([一二三四五六七八九]?)$/.exec(n)
  if (tens) return (tens[1] ? digit(tens[1]) : 1) * 10 + (tens[2] ? digit(tens[2]) : 0)
  // 不认识或超出支持范围的页数由任务策略阻止，不将明确页数降为默认值。
  return -1
}

export function delegatedText(raw) {
  const files = fileIntent(raw)
  if (files && !delegatedConsultation(raw)) return { ...files, preview: previewRequested(raw) }
  if (!mayDelegate(raw)) return
  const goal = raw.trim()
  const visible = delegationDirective(goal)
    .trim()
    .replace(/^[，,、：:\s]+/u, '')
  const checklist = textChecklist(visible)
  if (checklist && !deck.test(visible) && !outline.test(visible))
    return {
      kind: 'writer',
      goal,
      stages: [],
      preview: previewRequested(goal),
      library: /知识库|资料库/.test(goal),
      delegation: { type: 'text', checklist, chatOnly: true },
    }
  const isOutline = outline.test(visible)
  const isDeck = deck.test(visible)
  if (!isOutline && !document.test(visible) && !isDeck) return
  if (
    isDeck &&
    (compound.test(visible) ||
      /(?:出|设计|生成)\s*[0-9零一二两三四五六七八九十]*\s*(?:道)?(?:练习|测试|选择)?题/u.test(
        visible,
      ))
  )
    return
  const verb = stripPrefix(visible, polite).replace(
    /^(?:用|使用|调用)?\s*\$?wtt-course-eight-steps-dev(?:\s*技能)?[，,:： ]*/i,
    '',
  )
  const phrase = stripPrefix(stripPrefix(verb, intro), polite)
  const sequential =
    /^先(?:梳理|提炼|归纳|列出|提取|整理|比较|对比|设计|总结).{1,40}(?:再|然后|最后|接着).{0,100}(?:输出|形成|撰写|整理|交付|完成|写)/u.test(
      visible,
    )
  if (
    !sequential &&
    !action.test(phrase) &&
    !actionAfterSubject.test(phrase) &&
    !/^(?:一份|一个|一篇|一套).{0,100}(?:大纲|提纲|方案|报告|文章|稿子|课件|PPT|幻灯片)/iu.test(
      phrase,
    ) &&
    !/^(?:只要|仅要|只需|仅需|我需要|我想要|需要|想要)(?:一份|一个)?[^。！？\n]{0,80}?(?:大纲|提纲|课件|PPT|幻灯片|报告|方案|文章)/iu.test(
      verb,
    )
  )
    return
  const common = {
    goal,
    stages: [],
    preview: previewRequested(goal),
    library: /知识库|资料库/.test(goal),
  }
  if (isDeck && !isOutline)
    return { kind: 'lesson', ...common, pageCount: pages(visible), delegation: { type: 'chain' } }
  const subject = verb.replace(
    /(?:课程结构|教学纲要|培训课程|大纲|提纲|课件|培训|课程|教学|企业内训|PPTX?|幻灯片|小瓦|帮我|为我|给我|请|我想要?|需要|只要|只需|开发|做|写|设计|列|一份|一个|一篇|生成|制作|整理|准备|起草|拟|规划|输出|完整|详细|直接|来|给|的|个|份|出|先|分钟|小时|[0-9\s，,。.！!：:])/gi,
    '',
  )
  return {
    kind: 'writer',
    ...common,
    delegation: { type: isOutline ? 'outline' : 'text' },
    ...(isOutline && !subject && { needsTopic: true }),
  }
}

// 原生输入框把显式引用序列化为 @"绝对路径"。永远只解析文件之外的指令。
export function outlineFileRequest(text) {
  if (typeof text !== 'string' || text.length > 4096) return
  const ref = /@"([^"\r\n]+\.(?:md|txt))"/iu.exec(text)
  if (!ref) return
  const instruction = text.replace(ref[0], ' ').trim()
  if (!/课程|教学|培训|授课|内训|讲师|工作坊/u.test(instruction)) return
  const task = delegatedText(
    instruction.replace(
      /(?:根据|参考|依据|结合|按照?)?(?:这个|这份|该)?(?:附件|原文件|原文)/gu,
      '根据资料',
    ),
  )
  if (task?.delegation.type !== 'outline') return
  return { path: ref[1], task: { ...task, goal: instruction, needsTopic: false } }
}

export function reviseText(previous, text) {
  if (
    previous?.kind !== 'writer' ||
    !previous.delegation ||
    !previous.draft?.markdown ||
    !feedbackTurn(text)
  )
    return
  const count = previous.delegation.promptCount
  const ids =
    count &&
    [...text.matchAll(/第\s*([0-9一二两三四五六七八九十]+)\s*条/gu)].map((m) => amount(m[1]))
  if (ids?.some((i) => !Number.isInteger(i) || i < 1 || i > count))
    throw Error('指定的编号超出原稿，请核对要修改哪一条')
  if (
    ids?.length &&
    /(?:到|至|、|[-~])\s*(?:第)?[0-9一二两三四五六七八九十]+\s*条/u.test(text) &&
    ids.length < 2
  )
    throw Error('请逐个指定修改编号，如第 3 条和第 4 条')
  if (ids?.length && /第\s*[0-9一二两三四五六七八九十]+\s*条\s*(?:到|至|[-~])/.test(text))
    throw Error('请逐个指定要修改的条目')
  const base = previous.delegation.original || previous.goal
  const goal = base + '\n本次修改（与原要求冲突时以本次为准）：' + text.trim()
  return {
    kind: 'writer',
    goal,
    stages: [],
    preview: previewRequested(text) || !!previous.delegation.preview,
    library: !!previous.requireLibrary || /知识库|资料库/.test(text),
    lead: { id: previous.botId, revision: previous.botRevision },
    delegation: {
      type: previous.delegation.type,
      ...(previous.delegation.checklist && { checklist: previous.delegation.checklist }),
      ...(previous.delegation.outputs && {
        outputs: previous.delegation.outputs.map(({ id, name, label, dependsOn, pages }) => ({
          id,
          name,
          label,
          dependsOn,
          pages,
          state: 'pending',
        })),
      }),
      ...(previous.delegation.videoCount && { videoCount: previous.delegation.videoCount }),
      ...(previous.delegation.promptCount && {
        promptCount: requestedPrompts(text) ?? previous.delegation.promptCount,
        ...(ids?.length &&
          !/全部|每条|整批|所有|按照?第|参考第/.test(text) && { only: [...new Set(ids)] }),
      }),
      ...(previous.delegation.chatOnly && { chatOnly: true }),
      original: base,
      feedback: text.trim(),
      previous: { id: previous.id, title: previous.draft.title },
    },
  }
}
