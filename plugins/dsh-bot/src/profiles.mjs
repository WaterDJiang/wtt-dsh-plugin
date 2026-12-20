export const templates = [
  { id: 'lecture-blue@1', name: '教学蓝 · 第 1 版' },
  { id: 'workshop-jade@1', name: '研讨绿 · 第 1 版' },
]
export const roles = {
  lesson: ['课件设计师', '根据选定资料编排课程，按页标明材料依据，使用可编辑版式。'],
  exam: ['命题助手', '根据采用的课件版本设计有原文依据的练习，逐题核对答案和解析。'],
  writer: ['创作助手', '结合指定资料创作文章、讲稿或其他文本，保留可核查的出处。'],
  analyst: ['看盘助手', '只读本机已归档行情，按选定证券和周期展示数据。'],
  reader: ['资料助手', '仅从已绑定的资料库检索并列出可核验的原文。'],
}
export const templatesForBots = { custom: ['空白创建', ''], ...roles }
export const avatars = {
  custom: '机器人',
  initial: '名字首字',
  lesson: '讲台',
  exam: '试题',
  writer: '文笔',
  analyst: '图表',
  reader: '书本',
}

export const rights = {
  source: ['读取指定画布卡片', ['lesson', 'writer', 'exam', 'custom']],
  library: ['检索绑定资料库', ['lesson', 'writer', 'reader', 'custom']],
  memory: ['自动读取记忆', ['lesson', 'writer', 'custom', 'analyst', 'reader', 'exam']],
  write: ['确认后写入画布', ['lesson', 'writer']],
  delegate: ['委托命题助手', ['lesson', 'custom']],
  receive: ['接收课件委托', ['exam', 'custom']],
  publish: ['确认后入题库', ['exam', 'custom']],
  quote: ['读取指定行情', ['analyst', 'lesson', 'writer', 'custom']],
  writeText: ['创作文本', ['custom']],
  writeDeck: ['制作课件', ['custom']],
}
export const modes = { optional: '可引用', search: '必须检索', cite: '必须引用' }
export const switches = {
  inherit: '沿用',
  on: '默认开启',
  off: '默认关闭',
  require: '强制开启',
  forbid: '强制关闭',
}
export const memoryScopes = { personal: '个人记忆', project: '项目记忆', bot: '本机器人记忆' }

// 空白机器人不进入默认名单，也不从内置模板继承任何操作权限。
export function baseProfile(kind, id = kind === 'custom' ? null : kind) {
  if (!Object.hasOwn(templatesForBots, kind)) throw Error('请选择可用的机器人类型')
  const [name, mission] = templatesForBots[kind]
  return {
    id,
    kind,
    name: kind === 'custom' ? '' : name,
    mission,
    avatar: kind,
    enabled: true,
    revision: 0,
    model: null,
    skills: null,
    libraries: [],
    rights:
      kind === 'custom'
        ? []
        : Object.entries(rights)
            .filter(
              ([key, [, types]]) =>
                types.includes(kind) &&
                (key !== 'quote' || kind === 'analyst') &&
                (key !== 'memory' || ['lesson', 'writer'].includes(kind)),
            )
            .map(([key]) => key),
    memory: ['bot'],
    template: templates[0].id,
    fixedTemplate: true,
    period: 'daily',
    fixedPeriod: false,
    cite: kind === 'reader' ? 'require' : 'inherit',
    notes: 'on',
    singleOnly: 'on',
  }
}

export function validateSkills(value) {
  if (
    !Array.isArray(value) ||
    value.length > 12 ||
    new Set(value).size !== value.length ||
    value.some(
      (id) =>
        typeof id !== 'string' ||
        !/^(?:codex|claude|dsh:[a-f0-9]{16}):[\p{L}\p{N}_-][\p{L}\p{N}_.-]{0,127}$/u.test(id),
    )
  )
    throw Error('请选择本机可用技能，最多 12 个且不能重复')
  return value
}

export function validateProfile(p) {
  const baseline = baseProfile(p.kind)
  if (typeof p.name !== 'string' || !p.name.trim() || p.name.length > 36)
    throw Error('请填写 1 至 36 字的机器人名称')
  if (typeof p.mission !== 'string' || !p.mission.trim() || p.mission.length > 1200)
    throw Error('职责须为 1 至 1200 字')
  for (const key of ['enabled', 'fixedTemplate', 'fixedPeriod'])
    if (typeof p[key] !== 'boolean') throw Error('开关无效')
  for (const key of ['cite', 'notes', 'singleOnly'])
    if (!Object.hasOwn(switches, p[key])) throw Error('选项模式无效')
  if (!templates.some((t) => t.id === p.template) || !['daily', 'weekly'].includes(p.period))
    throw Error('模板版本或行情周期不可用')
  if (p.avatar !== undefined && (typeof p.avatar !== 'string' || !Object.hasOwn(avatars, p.avatar)))
    throw Error('请选择可用的头像')
  if (
    !Array.isArray(p.rights) ||
    p.rights.some(
      (k) => typeof k !== 'string' || !Object.hasOwn(rights, k) || !rights[k][1].includes(p.kind),
    )
  )
    throw Error('存在超出职责范围的权限')
  if (p.kind === 'custom') {
    if (p.rights.includes('publish') && !p.rights.includes('source'))
      throw Error('命题需要读取指定画布卡片')
    if (p.rights.includes('delegate') && !p.rights.includes('writeDeck'))
      throw Error('委托命题需要制作课件权限')
    if (p.rights.includes('receive') && !p.rights.includes('publish'))
      throw Error('接收课件委托需要命题权限')
  }
  if (!Array.isArray(p.memory) || p.memory.some((k) => !Object.hasOwn(memoryScopes, k)))
    throw Error('记忆范围无效')
  if (
    !Array.isArray(p.libraries) ||
    p.libraries.length > 12 ||
    new Set(p.libraries.map((l) => l.id)).size !== p.libraries.length
  )
    throw Error('资料库不能重复，最多绑定 12 个')
  const libraries = p.libraries.map(({ id, mode }) => {
    if (!Number.isSafeInteger(id) || id <= 0 || !Object.hasOwn(modes, mode))
      throw Error('资料库或绑定方式无效')
    return { id, mode }
  })
  if (libraries.length && !p.rights.includes('library'))
    throw Error('未允许检索资料库，请解除绑定或开启权限')
  if (libraries.some((l) => l.mode === 'cite') && p.cite === 'forbid')
    throw Error('资料库要求引用，不能强制关闭引用')
  if (
    p.model &&
    ![p.model.provider, p.model.model].every(
      (x) => typeof x === 'string' && x.trim() && x.length <= 200,
    )
  )
    throw Error('所选模型无效')
  const profile = Object.fromEntries(Object.keys(baseline).map((k) => [k, p[k]]))
  return {
    ...profile,
    name: p.name.trim(),
    avatar: p.avatar ?? baseline.avatar,
    mission: p.mission.trim(),
    libraries,
    rights: [...new Set(p.rights)],
    memory: [...new Set(p.memory)],
    skills: p.skills == null ? null : validateSkills(p.skills),
    model: p.model
      ? {
          provider: p.model.provider,
          model: p.model.model,
          ...(typeof p.model.reasoningEffort === 'string' &&
          p.model.reasoningEffort.length <= 64 &&
          p.model.reasoningEffort
            ? { reasoningEffort: p.model.reasoningEffort }
            : {}),
        }
      : null,
  }
}

// 存储身份和职责不随任务改变。服务端根据同一个已保存的授权表重新解析每一次请求。
const capabilities = {
  writer: 'writeText',
  lesson: 'writeDeck',
  exam: 'publish',
  analyst: 'quote',
  reader: 'library',
}
export const actionNames = {
  writer: '创作文本',
  lesson: '制作课件',
  exam: '从原稿出题',
  analyst: '查看行情',
  reader: '检索资料',
}

export function taskKinds(profile) {
  if (!profile || profile.kind === 'chief') return []
  if (profile.kind !== 'custom') return [profile.kind]
  return Object.keys(capabilities).filter((kind) => profile.rights.includes(capabilities[kind]))
}

export function forTask(profile, kind = profile.kind) {
  if (!taskKinds(profile).includes(kind)) throw Error('机器人未获准执行此类任务')
  if (profile.kind !== 'custom') return profile
  const writes = kind === 'writer' || kind === 'lesson'
  return { ...profile, kind, rights: writes ? [...profile.rights, 'write'] : profile.rights }
}

export function examScope(profile) {
  if (profile.kind === 'exam' && profile.libraries.some((l) => l.mode !== 'optional'))
    return '命题只使用选定的画布原稿，此机器人还要求检索资料库，请选择独立的命题助手'
  return ''
}

export function allowed(profile, key) {
  if (!profile.enabled) throw Error(profile.name + '已停用')
  if (!profile.rights.includes(key)) throw Error(profile.name + '未获准' + rights[key][0])
}

export function optionValue(mode, specified, fallback, name) {
  if (specified !== undefined && typeof specified !== 'boolean') throw Error(name + '必须为开关')
  if (mode === 'require' || mode === 'forbid') {
    const required = mode === 'require'
    if (specified !== undefined && specified !== required)
      throw Error(name + '与机器人强制设置冲突')
    return required
  }
  return specified ?? (mode === 'inherit' ? fallback : mode === 'on')
}

export function effective(profile, options = {}) {
  if (!profile.enabled) throw Error(profile.name + '已停用')
  const fixed = (key, locked, values, label) => {
    const v = options[key] ?? profile[key]
    if (!values.includes(v) || (locked && v !== profile[key]))
      throw Error(label + '不可用或与固定设置冲突')
    return v
  }
  const mustCite = profile.libraries.some((l) => l.mode === 'cite')
  const cite = optionValue(profile.cite, options.cite, mustCite, '标明出处')
  if (mustCite && !cite && (profile.cite === 'forbid' || options.cite === false))
    throw Error('必引库不能关闭引用')
  if (options.editable === false && profile.kind === 'lesson') throw Error('课件必须可编辑')
  return {
    template: fixed(
      'template',
      profile.fixedTemplate,
      templates.map((t) => t.id),
      '课件模板',
    ),
    period: fixed('period', profile.fixedPeriod, ['daily', 'weekly'], '行情周期'),
    editable: profile.kind === 'lesson',
    cite: cite || mustCite,
    notes: optionValue(profile.notes, options.notes, true, '讲师备注'),
    singleOnly: optionValue(profile.singleOnly, options.singleOnly, true, '仅单选'),
  }
}
