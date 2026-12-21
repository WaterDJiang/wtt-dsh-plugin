// 依赖编号从 1 开始，与工作台一致。同一任务的独立只读操作至多两路。
export function validateGraph(steps) {
  if (!Array.isArray(steps) || steps.length > 24) throw Error('步骤数量超出本次预算')
  const done = new Set()
  function visit(id, stack) {
    if (done.has(id)) return
    if (!Number.isInteger(id) || id < 1 || id > steps.length) throw Error('未知的前序步骤')
    if (stack.includes(id)) throw Error('步骤循环等待 ' + [...stack, id].join(' → '))
    const deps = steps[id - 1].dependsOn || []
    if (!Array.isArray(deps) || deps.length !== new Set(deps).size) throw Error('步骤依赖无效')
    for (const upstream of deps) visit(upstream, [...stack, id])
    done.add(id)
  }
  for (let i = 0; i < steps.length; i++) visit(i + 1, [])
}

export async function readTogether(items, read, signal, limit = 2) {
  let next = 0,
    failed
  const output = new Array(items.length)
  async function worker() {
    while (next < items.length && !failed) {
      const index = next++
      try {
        signal?.throwIfAborted()
        output[index] = await read(items[index], index)
        signal?.throwIfAborted()
      } catch (error) {
        failed = error
      }
    }
  }
  await Promise.all(
    Array.from(
      {
        length: Math.min(
          limit === 1 || process.env.WTT_BOT_COMPAT_MODE === '1' ? 1 : 2,
          items.length,
        ),
      },
      worker,
    ),
  )
  if (failed) throw failed
  return output
}

// 同进程排队只减少竞争。跨进程的最终裁决始终由业务事务、版本和操作编号保证。
export function writes() {
  const queues = new Map()
  return async function write(resource, apply, signal) {
    const previous = queues.get(resource)
    const release = Promise.withResolvers()
    queues.set(resource, release.promise)
    try {
      if (previous) await previous
      signal?.throwIfAborted()
      return await apply()
    } finally {
      if (queues.get(resource) === release.promise) queues.delete(resource)
      release.resolve()
    }
  }
}
export function targetLock(job, api) {
  if (job.kind === 'exam') return JSON.stringify(['exam', job.course.id])
  if (!api.checksBaseVersion) return 'canvas'
  return JSON.stringify([
    'canvas',
    job.target.projectId,
    job.target.canvasId,
    job.revise ? job.source.cardId : 'append',
  ])
}

// 只可建议变更已经委托的下一步。模型无权增添任意工作、内容、工具或授权。
export function suggest(team, index, suggestion, budget) {
  if (!suggestion) return
  const proposer = team.steps[index],
    next = team.steps[index + 1]
  if (
    !next ||
    suggestion.step !== next.step ||
    Object.keys(suggestion).some((k) => !['id', 'step'].includes(k))
  )
    throw Error('成员建议超出原委托，未增加任务')
  const parents = proposer.parents || []
  if (parents.length >= 2 || !Number.isSafeInteger(budget?.remaining) || budget.remaining <= 0)
    throw Error('本次转交层数或预算已用完')
  if ([proposer.person.id, ...parents].includes(suggestion.id)) throw Error('成员循环转交，已停止')
  const selected = team.candidates?.find((p) => p.id === suggestion.id)
  if (!selected || !team.members?.includes(selected.id)) throw Error('建议的成员不在获准范围')
  if (team.named.includes(next.person.name) && next.person.id !== selected.id)
    throw Error('不能变更用户点名的执行人')
  if (next.output || next.started) throw Error('已开始的步骤不能再次转交')
  if (selected.modelKey !== next.person.modelKey)
    throw Error('转交会改变本步模型，需重新核对费用与授权')
  next.person = selected
  next.parents = [...parents, proposer.person.id]
  next.parentStep = proposer.stepId
  budget.remaining--
}

export function reviewTarget(team, index, review, local) {
  if (!review) return
  const step = team.steps[index]
  if (step?.step !== '评审' || !['accept', 'revise'].includes(review.action))
    throw Error('未委托此项审校')
  const target = team.steps[index - 1]
  if (
    !target?.output ||
    review.step !== target.step ||
    typeof review.reason !== 'string' ||
    !review.reason.trim() ||
    review.reason.length > 600
  )
    throw Error('缺少可追溯的审校结论')
  if (target.person.id === step.person.id) throw Error('同一成员不能独立审校自己的成果')
  const decision = {
    action: review.action,
    reason: review.reason,
    by: step.person.name,
    step: target.step,
  }
  if (review.action === 'revise' && (!local || team.rework || !team.auto))
    throw Error('审校要求返工，需要在桌面确认模型预算')
  return decision
}
