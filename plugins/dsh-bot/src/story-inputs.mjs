import { allowed } from './profiles.mjs'
import { readTogether } from './work-graph.mjs'

const cn = '零一二三四五六七八九'
function numeral(s) {
  if (/^\d+$/.test(s)) return Number(s)
  if (s === '两') return 2
  if (s.includes('十')) {
    const [a, b] = s.split('十')
    return (a ? cn.indexOf(a) : 1) * 10 + (b ? cn.indexOf(b) : 0)
  }
  return cn.indexOf(s)
}

export function storyLimits(goal) {
  goal = goal.split('\n同群题材背景（')[0]
  const count = goal.match(/([0-9一二三四五六七八九十两]{1,3})\s*(?:条|篇|集|个剧本|个脚本)/u)
  const aspect = goal.match(/(?:9\s*[:：∶]\s*16|16\s*[:：∶]\s*9|竖屏|横屏)/u)?.[0]
  const limit = goal.match(/(?:不超过|最多|最长|上限|不超|限时)\s*(?:为)?\s*(\d+)\s*秒/u)
  const target = goal.match(/(?:目标(?:时长)?|每条(?:约)?|时长约)\s*(?:为|是|[:：])?\s*(\d+)\s*秒/u)
  return {
    ...(count && { count: numeral(count[1]) }),
    ...(aspect && { aspect: /^9|竖/.test(aspect) ? '9:16' : '16:9' }),
    ...(limit && { maxSeconds: Number(limit[1]) }),
    ...(target && { targetSeconds: Number(target[1]) }),
  }
}

// 只读取剧本条目标题，不把时间码、镜头号或段落序号当成剧本编号。
export function itemNumbers(text) {
  const rows = String(text).matchAll(
    /^\s{0,12}(?:#{1,6}\s*)?(?:\*{1,2})?(?:第\s*([0-9一二三四五六七八九十两]{1,3})\s*(?:条|集|篇)|(?:剧本|脚本|分镜|视频提示词)\s*[#：:]?\s*(\d{1,3})(?!\d))/gmu,
  )
  return Array.from(rows, (match) => numeral(match[1] || match[2]))
}

const sameTarget = (a, b) => a?.projectId === b.projectId && a?.canvasId === b.canvasId
const scriptStep = (step) =>
  step.outputKind
    ? step.outputKind === 'script'
    : /剧本|脚本/.test(step.title) &&
      !/评审|审校|审阅|校对|审核|设定|大纲|规范|汇总|汇编|整理|清单|规划|选题|分镜|提示词|点评|建议|审稿/.test(
        step.title,
      )
const problem = (message, code = 'INPUT_UNAVAILABLE') => Object.assign(Error(message), { code })

export async function readSet(old, job, canvas, signal) {
  const candidates = old.project.steps
    .filter((step) => step.state === 'done' && scriptStep(step))
    .flatMap((step) => step.outputs)
  if (!candidates.length) return
  const original = old.project.constraints || storyLimits(old.goal)
  const current = job.project?.constraints || storyLimits(job.goal)
  if (candidates.length > 8) throw problem('上游剧本批次过多，请先在工作台核对原稿')
  const inputs = await readTogether(
    candidates,
    async (receipt, index) => {
      signal.throwIfAborted()
      const { nodeId, cardId, versionId, number, hash } = receipt
      const { source, text } = await canvas.read(
        { ...job.target, nodeId, cardId, versionId, hash },
        signal,
      )
      if (
        !sameTarget(source, job.target) ||
        source.type !== 'text' ||
        !source.hash ||
        (hash && hash !== source.hash) ||
        source.cardId !== cardId ||
        source.versionId !== versionId ||
        source.number !== number ||
        source.nodeId !== nodeId
      )
        throw problem('剧本版本或归属已变化，请核对原卡')
      const items = itemNumbers(text)
      if (!items.length && candidates.length === 1 && original.count === 1) items.push(1)
      if (!items.length) throw problem('原稿缺少可核对的剧本编号，请在工作台核对原卡')
      return {
        ref: 'r' + (index + 1),
        kind: 'script',
        nodeId,
        cardId,
        versionId,
        number,
        hash: source.hash,
        headVersionId: source.headVersionId,
        items,
      }
    },
    signal,
  )
  const items = inputs.flatMap((i) => i.items)
  const count = current.count ?? original.count ?? items.length
  if (!(count >= 1 && count <= 100)) throw problem('请核对剧本数量，本次可接续 1 至 100 条')
  const missing = Array.from({ length: count }, (_, i) => i + 1).filter((n) => !items.includes(n))
  if (missing.length) throw problem('缺少第 ' + missing.join('、') + ' 条剧本，请核对原卡')
  if (items.length !== count || new Set(items).size !== count)
    throw problem('剧本编号重复或数量不符，请核对原卡')
  return {
    jobId: old.id,
    updated: old.updated,
    inputs,
    constraints: { ...original, ...current, count },
    stale: inputs.some((i) => i.headVersionId !== i.versionId),
  }
}

export function storyInputs(db, services, rules) {
  const load = (job, id) => {
    const row = db
      .prepare(
        "SELECT data FROM bot_job WHERE session=? AND workspace=? AND id=? AND phase='completed'",
      )
      .get(job.sessionId, job.workspace, id)
    if (!row) throw problem('原委托已不可用')
    const old = JSON.parse(row.data)
    if (
      old.channel ||
      old.privateContext ||
      !old.project ||
      !sameTarget(old.target, job.target) ||
      old.team?.roomRevision !== job.team?.roomRevision ||
      !old.project.steps?.some(scriptStep)
    )
      throw problem('原委托范围已变化，请核对原稿')
    return old
  }
  function check(job, signal) {
    if (!job.project?.reuse) return
    allowed(rules.check(job, signal), 'source')
    if (!job.project.inputs) return
    const old = load(job, job.project.from)
    rules.check(old, signal, false)
    const canvas = services.get('canvas', 'read')
    for (const r of job.project.inputs) {
      const live = canvas.verify({ ...job.target, ...r })
      if (
        live.versionId !== r.versionId ||
        live.hash !== r.hash ||
        live.headVersionId !== r.headVersionId
      )
        throw problem('原稿已有变化，请核对后再继续')
    }
  }
  async function select(job, signal) {
    const project = job.project
    if (!project.reuse) return true
    check(job, signal)
    if (project.inputs) return true
    const canvas = services.get('canvas', 'read')
    const rows = db
      .prepare(
        "SELECT id FROM bot_job WHERE session=? AND workspace=? AND phase='completed' AND json_extract(data,'$.target.projectId')=? AND json_extract(data,'$.target.canvasId')=? AND json_type(data,'$.project')='object' ORDER BY updated DESC,rowid DESC LIMIT 51",
      )
      .all(job.sessionId, job.workspace, job.target.projectId, job.target.canvasId)
    const choices = []
    let rejected = 0,
      reason
    for (const row of rows) {
      if (project.from && row.id !== project.from) continue
      const info = JSON.parse(
        db.prepare('SELECT summary FROM bot_job WHERE id=?').get(row.id).summary,
      )
      if (!info.project?.steps?.some(scriptStep)) continue
      try {
        const old = load(job, row.id)
        await rules.verifyEvidence(old, signal, false)
        const set = await readSet(old, job, canvas, signal)
        if (set) choices.push(set)
      } catch (e) {
        signal.throwIfAborted()
        rejected++
        reason = e.code === 'INPUT_UNAVAILABLE' ? e.message : '原稿不可用或权限已变化，请核对原任务'
      }
    }
    check(job, signal)
    if (!choices.length) throw problem(reason || '当前对话和画布没有可用的剧本成果，请核对来源任务')
    if (!project.from && (choices.length > 1 || choices[0].stale || rejected || rows.length > 50)) {
      project.choices = choices
      return false
    }
    const set = choices[0]
    if (project.from && !project.choices?.some((c) => JSON.stringify(c) === JSON.stringify(set)))
      throw problem('候选版本已变化，请重新核对原稿')
    project.from = set.jobId
    project.inputs = set.inputs
    project.constraints = set.constraints
    delete project.choices
    check(job, signal)
    return true
  }
  async function verify(job, signal) {
    if (!job.project?.inputs) return
    check(job, signal)
    await rules.verifyEvidence(load(job, job.project.from), signal, false)
    check(job, signal)
  }
  return { check, select, verify }
}
