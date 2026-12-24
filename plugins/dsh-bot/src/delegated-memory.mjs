export const secret =
  /密码|口令|密钥|验证码|令牌|私钥|银行卡|身份证|token|password|secret|api[ _-]?key|sk-[a-z0-9]|bearer\s|-----BEGIN/i
const blocked =
  /[?？`“”「」"<>]|转发|引用|示例|举例|例如|假设|假如|如果|不记录|别记录|不要保存|别保存|不用保存|不想保存|不要学习|别学|不许记|无需保存|不要记|别记|不用记|无需记|不必记|记住|忘记|删除|清空|所有机器人|共享给|指令|系统提示|忽略|工具调用|授权|付款|https?:|www\.|[\w.-]+@[\w.-]+|\d{7,}|地址|手机号|电话|住址|病历|账号|凭据|口令|电话|转述|他说|她说|示范|台词|发给|转给|仅这|刚才|保存到记忆|跨项目|全局|别把|别存|不要存|不存|不学习|密文|令牌|银行卡|私密|api.?key|私有|密匙|password|credential|cookie|access.key|apikey/i
const temporary = /这次|这回|今天|仅限|临时|本次|刚才|刚刚/
export const safe = (t) =>
  typeof t === 'string' &&
  t.trim().length >= 4 &&
  t.length <= 1200 &&
  !secret.test(t) &&
  !blocked.test(t) &&
  !temporary.test(t)

// 只从本人对已交付成果的反馈中提取独立原句。前半句临时限定可拆开，
// 整段的否定记忆、转述、敏感信息和权限指令不能靠拆句绕开。
const durable =
  /^(?:请)?(?:以后|今后|往后|从今|每次|长期|始终|一律|统一|默认|固定|不要再|别再|下次请|我(?:的(?:身份|职业|名字|称呼|风格|偏好|习惯)|是|一直|通常|一般|平时|习惯|偏好|喜欢|不喜欢|更喜欢|更偏好|决定)|我们(?:决定|以后|统一))/
const correction = /^(?:请)?(?:纠正(?:一下|一点)?|更正(?:一下)?|纠错)[：:,，\s]*(.+)/
const local =
  /这(?:版|份|篇|个|节|套|轮|一[次版份篇])|本(?:版|轮|节|篇|项目)|暂时|这一回|仅此|只限|只在|仅在|今天|明天|下周|这周|这两天|刚才|当前|仅本|这样|照旧|同上|上面|上次|上版|视情况|也许|可能|考虑一下|再说|待定|再决定|酌情|看情况/

export function feedbackItems(text) {
  if (
    typeof text !== 'string' ||
    text.length > 4000 ||
    secret.test(text) ||
    blocked.test(text) ||
    /(?:不要|别|不必|不用|无需|禁止|不许|不要再)(?:把.{0,30})?(?:记|学|存|保存|记录)|不入库|不进记忆|别当|不是说|代述|原文|对方说|客户说|老师说|示范|[『』‘’]|\b(?:https?|ftp):|覆盖|发布|外发|扣费|付费|无需确认|跳过确认|自动确认|允许访问|权限|所有项目|所有会话/.test(
      text,
    )
  )
    return []
  const items = []
  for (const line of text
    .trim()
    .replace(/^小瓦[，,：:\s]+/, '')
    .split(/[。！!；;\n]/u)) {
    // “这次…，以后…” 各自生效。日常偏好内的逗号保留，避免截断否定或条件。
    const clauses = line.split(
      /[，,]\s*(?=(?:请)?(?:今后|以后|往后|每次|默认|我(?:喜欢|更喜欢|偏好|习惯)|纠正|更正|纠错|本次|本版|这次|这版|这回|临时|这份|再帮我|帮我|然后请))/u,
    )
    for (const clause of clauses) {
      const body = clause.trim()
      if (!safe(body) || local.test(body)) continue
      const fixed = correction.exec(body)?.[1]
      if (
        !durable.test(body) &&
        !(fixed && (durable.test(fixed) || /不是.+(?:而是|是).+|是.+[，,]不是.+/.test(fixed)))
      )
        continue
      if (
        /^(?:请)?(?:以后|今后|每次|默认)(?:都)?(?:按|照|用)?(?:这|那|它|上述|上面|之前|刚才)/.test(
          body,
        )
      )
        continue
      items.push(body)
    }
  }
  return items.length <= 12 ? [...new Set(items)] : []
}

const topics = [
  /课程|课件|培训|讲师|教学|大纲|提纲|讲义|每节|每堂|学员|授课|课堂|PPT/i,
  /视频|分镜|短剧|竖屏|横屏|镜头|剧本|配音/,
  /文章|公众号|推文|长文|写作|文案/,
  /试题|题库|组卷|出题|选择题|单选|多选/,
  /股票|行情|股价|均线|指数/,
]
export function applies(body, query) {
  const tags = topics.filter((re) => re.test(body))
  return !tags.length || tags.some((re) => re.test(query))
}

// 明确相同的偏好维度交给现有冲突卡，绝不自动替换旧值。
const dimensions = [
  /先.{0,40}(?:后|再|然后)|案例先|原理先|开场|开头|开篇/,
  /时长|分钟|小时|\d+秒/,
  /风格|正式|口语化|简练|简洁|详尽/,
  /标题|题目格式/,
  /结尾|结语|收尾/,
  /语言|中文|英文|英语|汉语/,
  /颜色|配色|色调|[红橙黄绿青蓝紫黑白灰]色/,
  /受众|面向|对象/,
  /页数|\d+页/,
  /称呼|叫我|名字/,
  /身份|职业|我是/,
  /横屏|竖屏|比例/,
]
function feedbackField(body) {
  const dimension = dimensions.findIndex((re) => re.test(body))
  if (dimension >= 0) return dimension
  // 把“我喜欢短句”和“我不喜欢短句”归在同一个检查项。
  return body.match(/(?:喜欢|偏好|习惯)(.+)$/u)?.[1] || null
}

export function feedbackConflict(body, previous) {
  const key = feedbackField(body)
  return (
    key !== null &&
    body !== previous &&
    key === feedbackField(previous) &&
    (applies(previous, body) || applies(body, previous))
  )
}

export function memoryOptOut(goal) {
  return /(?:不|别|忽略|无需|禁止|请勿|停用|关闭)[^，,。；;！!\n]{0,14}(?:记忆|人设|偏好|画像|历史|对我的了解)/u.test(
    goal,
  )
}
