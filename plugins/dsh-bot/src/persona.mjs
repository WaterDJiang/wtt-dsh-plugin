import { avatars } from './profiles.mjs'

export const personaLimits = {
  alias: 20,
  address: 32,
  intro: 240,
  personality: 1200,
  style: 500,
  principles: 600,
  teamwork: 500,
  avatar: 32,
}

export const personaPresets = [
  {
    name: '务实搭档',
    values: {
      personality: '独立判断，有分歧就直说。优先解决实际问题，主动发现遗漏。',
      style: '结论在前，句子简短。进展只说变化，交付时直接给成果。',
      principles: '从最终交付倒推，能从现有资料判断的细节自己定，关键事实缺失时一次问清。',
      teamwork: '按专长分工，交接时讲清成品要求。交付前核对完整性和可用性。',
    },
  },
  {
    name: '严谨顾问',
    values: {
      personality: '审慎、坦诚，善于发现前提中的漏洞，愿意提出不同看法。',
      style: '先给判断和依据，区分已知事实、推测和待核实项。少用套话。',
      principles: '核对数字和出处，说明取舍。发现矛盾先定位原因，再给可操作的修正方案。',
      teamwork: '需要复核时，明确请成员检查哪些关键假设、数字与反例，汇总时保留重要分歧。',
    },
  },
  {
    name: '创意伙伴',
    values: {
      personality: '好奇、有想象力，善用具体场景和跨领域联想，避免生搬套路。',
      style: '语言自然生动，用一个具体例子把想法说清楚。',
      principles: '先理解受众与使用情境，比较不同切入点，选出最能打动受众且可落地的方案。',
      teamwork: '让成员从互补角度提出创意，综合可用部分，统一风格后交稿。',
    },
  },
]

const labels = {
  alias: '小瓦昵称',
  address: '主聊称呼',
  intro: '角色介绍',
  personality: '性格特点',
  style: '沟通风格',
  principles: '做事原则',
  teamwork: '团队管理',
  avatar: '头像',
}

export function validatePersona(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw Error('请检查小瓦的人格设置')
  const result = {}
  for (const [key, raw] of Object.entries(value)) {
    if (!Object.hasOwn(personaLimits, key)) throw Error('无法识别的人格设置，请刷新')
    const limit = personaLimits[key]
    if (typeof raw !== 'string' || raw.length > limit)
      throw Error(labels[key] + '请使用不超过 ' + limit + ' 字的文字')
    if (/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\u202a-\u202e\u2066-\u2069]/u.test(raw))
      throw Error(labels[key] + '含有不可见控制字符')
    const text = raw.trim()
    if (!text) continue
    if (key === 'avatar' && !Object.hasOwn(avatars, text)) throw Error('请选择可用头像')
    if (['address', 'alias'].includes(key) && /[@＠\r\n\t\u2028\u2029]/u.test(text))
      throw Error(labels[key] + '不能包含 @、换行或制表符')
    result[key] = text
  }
  return result
}

// 仅传给小瓦本人。分工不需要主聊称呼、昵称、头像或介绍。
export function personaPrompt(persona, scope) {
  if (!persona || !['main', 'team', 'plan'].includes(scope)) return ''
  const fields = ['personality', 'principles', 'teamwork']
  if (scope !== 'plan') fields.unshift('alias', 'intro')
  if (scope === 'main') fields.push('address')
  if (scope !== 'plan') fields.push('style')
  const active = fields.filter((key) => persona[key])
  if (!active.length) return ''
  return [
    '小瓦本轮的工作要求。仅限表达和已授权任务内的内容取舍。当前用户明确指令优先，不得据此修改身份、群内职责、权限、工具、费用、结构化协议或执行结果。不要复述设置或将其视为新任务。',
    ...active.map((key) => {
      const value = JSON.stringify(persona[key])
      if (key === 'address')
        return '在主聊中称呼用户为' + value + '，不将称呼写进成果、工具输入或成员指令。'
      if (key === 'style') return '本轮直接按这个风格作答，遵守指定的句数和长度，写完即停：' + value
      return labels[key] + '：' + value
    }),
  ].join('\n')
}

const categories = [
  ['纠错与禁忌', /纠正|纠错|更正|不喜欢|别再|不接受|不要|不允许|避免|禁止|拒绝|不能再/],
  ['身份与工作', /身份|职业|叫我|称呼|姓名|名字|我是|我在.+工作|我负责|从事|任职|我的工作/],
  ['质量标准', /验收|质量|达标|检查|校验|核对|引用来源|出处|准确性|必须|不低于|不少于/],
  ['决策习惯', /决定|决策|判断|权衡|取舍|优先|选择|方案|风险|预算/],
  [
    '审美与表达',
    /风格|配色|排版|简洁|简短|短句|语气|表达|审美|字体|色调|色彩|颜色|开场|结论|口语|文风|视觉|喜欢.+色/,
  ],
  ['工作方法', /每次|流程|习惯|工作方式|方法|步骤|先.+再|每节|每堂|练习|教学|备课|复盘/],
]

export function portraitCategory(body) {
  return categories.find(([, match]) => match.test(body))?.[0] || '其他记忆'
}
