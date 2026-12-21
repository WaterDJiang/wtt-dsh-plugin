// 保留完整用户原文。这里只屏蔽明确作用于角色、媒体或后续阶段的局部限制。
export function directiveText(text) {
  return text
    .replace(
      /(?:无需|不要|不用|禁止|不再|不得|不必|不能)(?:再)?(?:重写|改写|改编|重新(?:生成|撰写|创作)|新写|重做)(?:旧|原|已有的?|这份)?(?:剧本|脚本)(?=[，,。；;！!、）)\s]|$)/gu,
      '保留原稿',
    )
    .replace(
      /(?:不能|不许|不要|禁止|不得)(?:开口)?(?:说话|讲话|说台词|出现台词|拟人化)(?=[，,。；;！!、）)\s]|$)/gu,
      '无台词',
    )
    .replace(
      /(?:不要|不必|不用|禁止|不要再|暂不|无需|先不|不得)(?:实际)?(?:生成|制作|输出|渲染)(?:任何)?(?:视频|图片|影片|成片|配音|音频)(?:(?:[和、或及])(?:视频|图片|影片|成片|配音|音频))*(?=[，,。；;！!）)\s]|$)/gu,
      '仅做文字',
    )
}

export function storyScope(goal) {
  const active = directiveText(goal)
    .split(/[。；;\n，,]/u)
    .filter((part) => !/后面再|稍后再|先搁置|以后再|下次再|暂缓|先放一放/u.test(part))
    .join('，')
  // 只去除用作输入的名词，保留同句前面独立要求新写的剧本。
  let source = false
  const outputs = active
    .replace(
      /(?:按(?:照)?|根据|基于|依据|引用|接着|继续用?|拿|把|用|沿用|将|从|已有|上次|之前|这份|原)(?:[^，。；;！?\n]{0,28}?)(?:剧本|脚本)(?=(?:[，的\s]|来|做|生成|拆|改编|创作|写|输出|整理|制作|编排|转|分镜|$))/gu,
      (s) => {
        if (/(?:写|生成|创作|重新|制作|设计|起草|产出)/.test(s)) return s
        source = true
        return '原稿'
      },
    )
    .replace(/(?:剧本|脚本)(?=(?:拆(?:成|解|分镜)|转成|做成|改编为))/gu, () => {
      source = true
      return '原稿'
    })
    .replace(
      /(?:根据|基于|用|引用)(?:已有|这些|上述|当前)?分镜(?=写|生成|做|制作|输出|整理)/gu,
      '原镜头',
    )
  const labels = []
  if (/剧本|脚本/.test(outputs)) labels.push('剧本')
  if (/分镜|镜头表/.test(outputs)) labels.push('分镜')
  if (/视频[^，。；;\n]{0,8}提示词/i.test(outputs)) labels.push('视频提示词')
  if (/资产卡/.test(outputs)) labels.push('资产卡')
  const reuse =
    !labels.includes('剧本') &&
    labels.some((label) => label === '分镜' || label === '视频提示词') &&
    (source || /接着|继续|上次|之前的|原稿|旧稿|上一版|已交付|这版|刚才的/.test(active))
  return { labels, reuse }
}

export const kinds = {
  剧本: 'script',
  分镜: 'storyboard',
  视频提示词: 'video_prompt',
  资产卡: 'assets',
}

export function planError(message) {
  return Object.assign(Error(message), { code: 'PLAN_SCOPE' })
}

// 旧协议只能接受可唯一判定的标题。新协议仅使用显式类型与引用，交由工作台再次验证。
export function validateScope(raw, required, typed = false) {
  if (!required?.length) return
  if (!Array.isArray(raw?.steps) || !raw.steps.length || raw.steps.length > 8)
    throw planError('需要 1 至 8 个有效的计划步骤')
  const allowed = new Set(required.map((label) => kinds[label]))
  const seen = new Set()
  for (const [index, step] of raw.steps.entries()) {
    const label = '第 ' + (index + 1) + ' 步'
    const found = storyScope(String(step?.title || '')).labels
    const kind = typed ? step?.outputKind : found.length === 1 ? kinds[found[0]] : null
    if (!allowed.has(kind))
      throw planError(label + '超出本轮交付范围，要求独立产出' + required.join('、'))
    if (!typed && seen.has(kind)) throw planError(label + '重复产出，旧接口无法核对分批范围')
    // 否定指令和对上游产物的引用不能抹掉同一句中实际要求的其他动作。
    const content = directiveText(String(step.title || '') + '，' + String(step.instruction || ''))
      .replace(
        /(?:^|[，,。；;！!\s])不(?:重写|改写|重做)(?:原|旧)?(?:剧本|脚本)(?=[，,。；;！!\s]|$)/gu,
        '，',
      )
      .replace(
        /(?:^|[，,。；;！!\s])不(?:生成|制作)(?:视频|图片|配音|成片)(?=[，,。；;！!\s]|$)/gu,
        '，',
      )
      .replace(
        /(?:将|把|依据|根据|基于)(?:本轮|上一步)?重新(?:创作|生成|撰写)的(?:短剧)?(?:剧本|脚本)(?=拆成|拆分|制作分镜|编写分镜|写分镜)/gu,
        '上游原稿',
      )
    if (
      /(?:重写|重做|改写|改编|重新(?:生成|撰写|创作)|新写|另写|加写|补写|再写|多写|并写|同时写)[^。；，\n]{0,12}(剧本|脚本)/u.test(
        content,
      ) &&
      kind !== 'script'
    )
      throw planError(label + '又安排了重写剧本。修正时让这一步只引用上游剧本。')
    if (/对外发布|替用户确认|付费生成/u.test(content))
      throw planError(label + '包含对外发布、代为确认或付费生成。请移除这些额外操作。')
    if (
      /(?:另|并|附|顺便|额外|再)?(?:制作|生成|撰写|写|输出|设计|产出|画)(?:一[份张个条])?(?:封面|海报|图片|成片|插图|配音|资产图|视频(?![^，。；\n]{0,8}提示词))/u.test(
        content,
      )
    )
      throw planError(label + '要求制作实际素材。请只写文字或提示词。')
    seen.add(kind)
  }
  const missing = required.filter((label) => !seen.has(kinds[label]))
  if (missing.length) throw planError('缺少独立的' + missing.join('、') + '步骤')
}

// 工作台拥有内容，Bot 在最终交付前按冻结的请求与实际版本交叉核验。
export function verifyDelivery(job, steps, canvas) {
  const expected = job.project.proposal?.steps
  if (!steps?.length || (expected && expected.length !== steps.length))
    throw Error('回执和原计划的步骤不一致')
  if (
    steps.some(
      (s) =>
        s?.state !== 'done' ||
        !s.outputs?.length ||
        s.outputs.some(
          (o) => !o?.cardId || !o.versionId || !Number.isSafeInteger(o.number) || o.number < 1,
        ),
    )
  )
    throw Error('工作台未返回可定位的成果版本')
  if (job.project.protocol !== 2) return
  const unique = new Set()
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)
  const sorted = (a) => [...a].sort((a, b) => a - b)
  for (const [i, step] of steps.entries()) {
    const req = expected?.[i]?.botDelivery
    if (
      !req ||
      !['stepId', 'outputKind', 'items', 'inputRefs', 'dependsOn'].every((k) =>
        same(req[k], step[k]),
      ) ||
      !same(sorted(step.verified || []), sorted(req.items)) ||
      !step.outputs?.length ||
      !same(sorted(step.outputs.flatMap((r) => r.items || [])), sorted(req.items))
    )
      throw Error('第 ' + (i + 1) + ' 步回执缺项或超出要求')
    for (const output of step.outputs) {
      if (!output.hash || !output.cardId || !output.versionId || unique.has(output.cardId))
        throw Error('缺少有效版本或重复交付了同一张卡')
      unique.add(output.cardId)
      const actual = canvas.verify({
        ...job.target,
        nodeId: output.nodeId,
        cardId: output.cardId,
        versionId: output.versionId,
        hash: output.hash,
      })
      if (
        !['cardId', 'versionId', 'hash', 'number', 'nodeId'].every((k) => actual[k] === output[k])
      )
        throw Error('第 ' + (i + 1) + ' 步成果版本已变化')
    }
  }
}
