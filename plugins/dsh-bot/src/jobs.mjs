import { unmetFormat } from './delivery-plan.mjs'
import { deliverFiles, verifyFiles } from './delivery-files.mjs'
import { videoBatch } from './group-work.mjs'
import { memoryOptOut } from './delegated-memory.mjs'
import {
  delegatedText,
  delegatedConsultation,
  previewRequested,
  feedbackTurn,
  topicReply,
  reviseText,
  mayDelegate,
} from './delegation.mjs'
import { recentChatDraft } from './chat-draft.mjs'
import { chief, namedRequest } from './team-routing.mjs'
import { taskKinds } from './profiles.mjs'
import { routeFor } from './generation.mjs'
import { dispatcher, operation } from './dispatch.mjs'
import { orchestrator } from './orchestrator.mjs'
import { canvasRequested, deliveryIntent, projectCandidate } from './routes.mjs'
import { policy, requestFor } from './job-policy.mjs'
import { verifyDelivery } from './story-scope.mjs'
import { atomic, commissions } from './commission-store.mjs'
import { checkReceipt } from './delivery-proof.mjs'

const active = new Set(['generating', 'publishing'])
const names = {
  generating: '生成中',
  review: '待确认',
  publishing: '写入中',
  completed: '已交付',
  failed: '失败',
  interrupted: '中断',
  cancelled: '已取消',
}
const errorText = (e) =>
  e?.name === 'TimeoutError'
    ? '模型或插件响应超时，请检查连接后重试'
    : String(e?.message || '任务执行失败，请核对原插件').slice(0, 360)
function destinationStep({ projects, boards, projectName }) {
  if (projects)
    return projects.length ? '选择本次交付项目，只有一张画布时自动继续' : '请先在创作工作台新建项目'
  return (
    (projectName ? projectName + ' · ' : '') +
    (boards.length ? '选择本次交付画布' : '当前项目没有画布，请先在创作工作台创建')
  )
}

// 同名项目或画布只补充标识，避免将本地目录写入对话。
function destinationLabels(rows, key) {
  if (!rows?.length) return rows
  const counts = new Map()
  for (const row of rows) counts.set(row[key], (counts.get(row[key]) || 0) + 1)
  return rows.map((row) =>
    counts.get(row[key]) > 1 ? { ...row, [key]: row[key] + ' · ' + row.id.slice(-8) } : row,
  )
}

function summary(job) {
  const {
    id,
    kind,
    botId,
    botName,
    revision,
    phase,
    step,
    created,
    updated,
    attempt,
    parentId,
    error,
  } = job
  return {
    id,
    kind,
    botId,
    botName,
    revision,
    phase,
    step,
    created,
    updated,
    attempt,
    parentId,
    error,
    ...(Number.isSafeInteger(job.turn) && {
      turn: job.turn,
      stages: job.team.stages.map((step, i) => ({
        step,
        name: job.team.steps[i]?.person.name,
        done: !!job.team.steps[i]?.output,
      })),
      destination:
        job.target && [job.target.projectName, job.target.title].filter(Boolean).join(' / '),
      follow: job.follow,
      library: !!job.requireLibrary,
      sources: job.evidence.filter((x) => x.lib).length,
      stock: job.stock?.name || job.stock?.symbol,
      auto: job.team.auto,
    }),
    ...(job.project && {
      project: {
        lead: job.project.lead,
        title: job.project.title,
        steps: job.project.steps || [],
        sent: !!job.project.sent,
        state: job.project.state,
        ...(job.project.boardQuestion &&
          job.phase === 'review' && {
            projects: destinationLabels(job.project.boardQuestion.projects, 'name'),
            projectId: job.project.boardQuestion.projectId,
            canChangeProject: job.project.boardQuestion.canChangeProject,
            boards: destinationLabels(job.project.boardQuestion.boards, 'title'),
          }),
        constraints: job.project.constraints,
        preview: job.project.preview,
        choices: job.project.choices?.map((c) => ({
          jobId: c.jobId,
          updated: c.updated,
          count: c.constraints.count,
          stale: c.stale,
          versions: c.inputs.map((r) => r.number),
        })),
        inputs: job.project.inputs?.map(({ ref, versionId, number, cardId, nodeId, items }) => ({
          ref,
          versionId,
          number,
          cardId,
          nodeId,
          items,
        })),
        canApprove: job.phase === 'review' && !!job.project.proposal && !job.project.preview,
        canReplan: job.phase === 'failed' && !job.project.sent && !job.project.proposal,
        canResubmit: job.phase === 'failed' && job.project.code === 'NOT_ACCEPTED',
        model: job.route?.model,
        code: job.project.code,
        required: job.project.required,
        corrected: !!job.project.correction || !!job.project.repaired,
      },
    }),
    ...(job.delegation && {
      delegated: job.delegation.type,
      ...(job.delegation.diagnosis && { diagnosis: job.delegation.diagnosis }),
      amended: !!(job.delegation.previous || job.delegation.chatSeq),
      outputTitle: job.draft?.title,
      ...(job.delegation.checklist && { checklist: job.delegation.checklist }),
      ...(job.delegation.outputs && {
        outputs: job.delegation.outputs.map(({ label, state }) => ({
          label,
          done: state === 'done',
        })),
      }),
      clarification: !!job.clarification,
      memoryIssue: job.memoryIssue,
    }),
    ...(job.team?.approved && { ownerApproved: true }),
    ...(job.chatOnly && { chatOnly: true, chatReadOnly: job.chatReadOnly }),
    ...(job.chatDelivered && { chatDelivered: true }),
    ...(job.deliverySource && { resumeFiles: true }),
    ...(job.execution?.remoteRepair && { remoteRepair: true }),
    groupOwner: job.groupOwner,
    ...((job.groupOwner || job.chatOnly) && { usedSkills: job.usedSkills }),
    ...(job.execution && { rounds: job.execution.steps, checked: job.execution.checked === true }),
    title: job.goal.slice(0, 64),
    number: job.receipt?.source?.number ?? job.source?.number,
    count: job.count,
    pageCount: job.pageCount,
    pendingWrite: !!job.draft && phase !== 'completed',
  }
}

export function jobs(ctx, db, sessions, services, settings, matchesIM) {
  db.exec(
    'CREATE TABLE IF NOT EXISTS bot_job(id TEXT PRIMARY KEY, session TEXT NOT NULL REFERENCES bot_session(id), workspace TEXT NOT NULL, revision INTEGER NOT NULL, phase TEXT NOT NULL, updated INTEGER NOT NULL, summary TEXT NOT NULL, data TEXT NOT NULL);' +
      `CREATE INDEX IF NOT EXISTS bot_job_history ON bot_job(session,workspace,updated DESC);
      CREATE INDEX IF NOT EXISTS bot_job_cards ON bot_job(session,workspace) WHERE json_type(summary,'$.turn')='integer';
      CREATE INDEX IF NOT EXISTS bot_job_turn ON bot_job(session,workspace,json_extract(summary,'$.turn'));
      CREATE INDEX IF NOT EXISTS bot_job_busy ON bot_job(phase) WHERE phase IN ('generating','publishing');
      CREATE INDEX IF NOT EXISTS bot_job_recover ON bot_job(session,workspace) WHERE phase IN ('interrupted','failed');`,
  )
  const journal = commissions(db)
  const rules = policy(
    ctx,
    sessions,
    services,
    settings,
    (job) => {
      if (
        job.team.roomRevision != null &&
        db.prepare('SELECT revision FROM bot_room WHERE session=?').get(job.sessionId)?.revision !==
          job.team.roomRevision
      )
        throw Error('群成员已变化，请重新核对任务')
      if (
        job.team.supervisor &&
        (job.team.guest ||
          job.channel ||
          job.platform ||
          db
            .prepare("SELECT owner FROM bot_room WHERE session=? AND type='group' AND revision=?")
            .get(job.sessionId, job.team.roomRevision)?.owner !== job.team.supervisor.id)
      )
        throw Error('群主或群聊已变化，请重新核对任务')
      team.verify(job)
    },
    matchesIM,
  )
  const team = dispatcher(ctx, settings, services, rules)
  const coordinator = orchestrator(ctx, db, settings, services, rules, team)
  const starts = new Map()
  const problems = new Map()
  const running = new Map()
  const monitors = new Map()
  const pauses = new Map()
  function resume(id) {
    const pending = pauses.get(id)
    pauses.delete(id)
    pending?.resolve()
  }
  const onSettled = new Map()
  let closed = false
  // 只等待正在执行的任务，完成或离开页面立即释放。重新读取时再次确认会话归属。
  const listeners = new Map()
  function changed(id) {
    const group = listeners.get(id)
    if (group) for (const finish of group) finish()
  }
  function waitForChange(id, signal, timeout = 10000) {
    signal.throwIfAborted()
    const group = listeners.get(id) ?? new Set()
    if (group.size >= 12 || listeners.size >= 96) throw Error('同时打开的任务过多，请稍后刷新')
    listeners.set(id, group)
    return new Promise((resolve) => {
      function finish() {
        group.delete(finish)
        if (!group.size) listeners.delete(id)
        clearTimeout(timer)
        signal.removeEventListener('abort', finish)
        resolve()
      }
      const timer = setTimeout(finish, timeout)
      group.add(finish)
      signal.addEventListener('abort', finish, { once: true })
    })
  }
  function find(id, session, workspace) {
    const row = db
      .prepare('SELECT data FROM bot_job WHERE id=? AND session=? AND workspace=?')
      .get(id, session, workspace)
    if (!row) throw Error('本会话找不到该任务')
    return JSON.parse(row.data)
  }
  function origin(session, workspace, source) {
    const row = db
      .prepare(
        "SELECT data FROM bot_job WHERE session=? AND workspace=? AND phase='completed' " +
          "AND json_extract(data,'$.kind') IN ('lesson','writer') AND json_extract(data,'$.receipt.source.cardId')=? " +
          "AND json_extract(data,'$.receipt.source.versionId')=? AND json_extract(data,'$.receipt.source.hash')=? LIMIT 1",
      )
      .get(session, workspace, source.cardId, source.versionId, source.hash)
    return row ? JSON.parse(row.data) : null
  }
  function read(job) {
    return find(job.id, job.sessionId, job.workspace)
  }
  function save(job, initial = false) {
    const previous = job.revision
    try {
      atomic(db, () => {
        if (!initial) job.revision++
        job.updated = Date.now()
        if (job.project?.boardQuestion && !job.project.questionId && job.phase === 'review') {
          job.project.questionId = journal.inbox.open(
            job.sessionId,
            job.workspace,
            job.id + '-' + job.revision,
            'destination',
            String(job.team.binding),
            job.project.boardQuestion,
          )
        }
        if (job.project?.choices && !job.project.questionId && job.phase === 'review') {
          job.project.questionId = journal.inbox.open(
            job.sessionId,
            job.workspace,
            job.id + '-' + job.revision,
            'source',
            String(job.team.binding),
            { ids: job.project.choices.map((c) => c.jobId) },
          )
        }
        if (job.project?.questionId && job.phase !== 'review') {
          if (job.phase === 'cancelled')
            db.prepare(
              "UPDATE bot_question SET state='cancelled',data='{}' WHERE id=? AND state='open'",
            ).run(job.project.questionId)
          else
            journal.inbox.consume(job.project.questionId, job.project.from || job.target?.canvasId)
          delete job.project.questionId
        }
        const args = [
          job.revision,
          job.phase,
          job.updated,
          JSON.stringify(summary(job)),
          JSON.stringify(job),
        ]
        const { changes } = initial
          ? db
              .prepare('INSERT OR IGNORE INTO bot_job VALUES(?,?,?,?,?,?,?,?)')
              .run(job.id, job.sessionId, job.workspace, ...args)
          : db
              .prepare(
                'UPDATE bot_job SET revision=?,phase=?,updated=?,summary=?,data=? WHERE id=? AND revision=?',
              )
              .run(...args, job.id, previous)
        if (!changes) throw Error('任务状态已变化，请刷新')
        journal.record(job, initial)
        if (job.phase === 'completed') services.learning?.completed(job)
        if (initial && job.groupOwner && job.turn) {
          db.prepare(
            `UPDATE bot_post SET data=json_set(data,'$.jobId',?,'$.notice',1)
       WHERE session=? AND turn=(SELECT turn FROM bot_post WHERE session=? AND seq=?)
       AND stage='answer' AND status='running'`,
          ).run(job.id, job.sessionId, job.sessionId, job.turn)
        }
      })
    } catch (e) {
      job.revision = previous
      throw e
    }
    changed(job.id)
    return summary(job)
  }
  function discard(job) {
    if (job.kind !== 'lesson' || !job.target) return
    try {
      services.find('canvas')?.discardDeck?.(job.target, job.id)
    } catch {
      /* 项目已被移除，旧进程的预览会按时释放。 */
    }
  }
  function mark(job, phase, step, error = null) {
    if (phase === 'cancelled' || phase === 'failed') discard(job)
    Object.assign(job, { phase, step, error })
    return save(job)
  }
  function chooseBoard(job, provider, project, board, live) {
    const target = provider.check({ projectId: project.id, canvasId: board.id })
    if (target.projectId !== project.id || target.canvasId !== board.id)
      throw Error('画布已移除或不在原项目')
    // 仅锁定本次目标。并行任务、当前会话和新对话默认设置互不影响。
    job.target = { ...target, projectName: project.name }
    job.once = true
    job.team.auto = !job.project.preview && !live.readOnly && !live.reviewTeam
    delete job.project.boardQuestion
  }
  function destination(job, signal) {
    coordinator.guard(job, signal)
    return journal.inbox.get(
      job.sessionId,
      job.workspace,
      job.project.questionId,
      String(job.team.binding),
    )
  }
  function complete(job, receipt) {
    checkReceipt(job, receipt)
    job.receipt = receipt
    return mark(job, 'completed', job.kind === 'exam' ? '已存入题库' : '已写入画布')
  }
  // 只在本次正常交付拿到真实回执后接续。恢复历史、补查回执和重启都不再请求模型。
  async function handoff(job, signal) {
    if (!job.follow || job.phase !== 'completed' || closed || signal.aborted) return
    const { sessionId, workspace, follow } = job
    const id = operation(job.id, 'exam')
    try {
      const binding = settings.binding(sessionId)
      if (!binding.course) throw Error('请选择题库项目，再采用此版本出题')
      if (binding.revision !== job.team.binding || binding.readOnly)
        throw Error('项目或授权已改变，请核对后采用此版本出题')
      await rules.verifyEvidence(job, signal)
      const exam = settings.profile(workspace, 'exam', follow.revision)
      const model = await routeFor(ctx, exam)
      if (
        job.privateContext &&
        (model.provider !== job.route.provider || model.model !== job.route.model)
      )
        throw Error('课件含专属资料，请先核对命题模型和资料授权')
      const child = await rules.plan(
        {
          sessionId,
          id,
          parentId: job.id,
          kind: 'exam',
          botId: 'exam',
          botRevision: follow.revision,
          bindingRevision: binding.revision,
          count: follow.count,
          model,
          confirmed: true,
          goal: '依据已交付的课件逐页命题，每题附原文出处。原需求：' + job.goal.slice(0, 1800),
        },
        workspace,
        job,
        signal,
      )
      if (closed || signal.aborted) return
      if (settings.binding(sessionId).revision !== binding.revision)
        throw Error('工作区已变化，请核对后继续')
      follow.id = child.id
      db.exec('BEGIN IMMEDIATE')
      try {
        save(child, true)
        save(job)
        db.exec('COMMIT')
      } catch (e) {
        db.exec('ROLLBACK')
        throw e
      }
      launch(child)
    } catch (e) {
      if (closed || signal.aborted) return
      delete follow.id
      follow.error = errorText(e)
      save(job)
    }
  }
  function allowsStep(id, canvasId) {
    if (closed) return false
    const row = db.prepare('SELECT data FROM bot_job WHERE id=?').get(id)
    if (!row) return false
    const job = JSON.parse(row.data)
    if (!job.project?.sent || job.phase !== 'generating' || job.target?.canvasId !== canvasId)
      return false
    try {
      coordinator.guard(job, undefined, true)
      if (
        job.evidence.length &&
        job.project.epoch !== (services.resources?.() ?? services.find('knowledge'))?.revision()
      )
        return false
      return true
    } catch {
      return false
    }
  }
  function progress(job, state) {
    if (['completed', 'cancelled'].includes(job.phase)) return
    if (
      !state ||
      state.id !== job.id ||
      !Array.isArray(state.steps) ||
      !['approval', 'running', 'paused', 'stopping', 'stopped', 'done'].includes(state.state) ||
      state.steps.some((s) => !s || !Array.isArray(s.outputs))
    ) {
      job.project.code = 'RECEIPT_UNKNOWN'
      return mark(job, 'failed', '接单状态待核对', '请核对工作台任务，未自动重新派发')
    }
    const unfinished = state.steps.find((s) => s.state !== 'done')
    const before = JSON.stringify([job.phase, job.step, job.error, job.project])
    delete job.project.code
    Object.assign(job.project, { steps: state.steps, state: state.state, title: state.title })
    const complete =
      state.state === 'done' &&
      state.steps.length &&
      !unfinished &&
      state.steps.every((s) => s.outputs.length)
    if (state.state === 'done' && !complete)
      return mark(job, 'failed', '交付待核对', '工作台未返回全部成果版本')
    if (complete) {
      try {
        if (job.project.protocol === 2) coordinator.guard(job)
        verifyDelivery(
          job,
          state.steps,
          job.project.protocol === 2 ? services.get('canvas', 'read') : null,
        )
      } catch (error) {
        return mark(job, 'failed', '交付待核对', errorText(error))
      }
    }
    const stopped = state.state === 'stopped'
    job.phase = complete ? 'completed' : stopped ? 'cancelled' : 'generating'
    job.error = unfinished?.error || null
    job.step = complete
      ? '小瓦已核对 ' + state.steps.reduce((n, s) => n + s.outputs.length, 0) + ' 张成果卡'
      : stopped
        ? '已停止'
        : state.state === 'paused'
          ? '已暂停'
          : state.state === 'stopping'
            ? '正在停止'
            : unfinished?.canFill
              ? '本批部分完成，可只补缺失条目'
              : unfinished?.interaction ||
                  unfinished?.authorized === false ||
                  ['review-waiting', 'awaiting-version', 'blocked'].includes(unfinished?.state)
                ? '请在小小瓦的任务进度中处理'
                : unfinished
                  ? '小小瓦 · ' + unfinished.title
                  : '核对成果版本'
    if (before !== JSON.stringify([job.phase, job.step, job.error, job.project])) save(job)
  }
  // 停止后不再轮询或领取步骤。用户回看时只补原计划原步骤的迟到版本。
  function checkStopped(job) {
    if (job.phase !== 'cancelled' || !job.project.sent || job.project.state !== 'stopped') return
    const state = coordinator.status(job)
    const original = job.project.steps
    if (
      state?.id !== job.id ||
      !['stopped', 'done'].includes(state.state) ||
      !Array.isArray(state.steps) ||
      state.steps.length !== original.length
    )
      return
    let added = false
    const steps = original.map((s, i) => {
      const row = state.steps[i]
      if (
        row?.stepId !== s.stepId ||
        row?.title !== s.title ||
        !Array.isArray(row.outputs) ||
        (s.taskId && s.taskId !== row.taskId)
      )
        return s
      const known = new Set(s.outputs.map((o) => o.versionId))
      const extra = []
      for (const o of row.outputs) {
        if (
          !o?.cardId ||
          !o.versionId ||
          !Number.isInteger(o.number) ||
          o.number < 1 ||
          known.has(o.versionId)
        )
          continue
        known.add(o.versionId)
        extra.push(o)
      }
      if (!extra.length) return s
      added = true
      return { ...s, outputs: [...s.outputs, ...extra] }
    })
    if (added) {
      job.project.steps = steps
      job.step = '已停止，收到迟到版本，未启动后续步骤'
      save(job)
    }
  }
  function refresh(job) {
    if (job.project?.sent && job.phase === 'generating' && !running.has(job.id)) {
      try {
        progress(job, coordinator.status(job))
      } catch (e) {
        if (job.error !== errorText(e)) mark(job, 'generating', '工作台进度待核对', errorText(e))
      }
    }
    return job
  }
  function recent(row) {
    const j = JSON.parse(row)
    return j.project?.sent && j.phase === 'generating'
      ? summary(
          refresh(JSON.parse(db.prepare('SELECT data FROM bot_job WHERE id=?').get(j.id).data)),
        )
      : j
  }
  function list(session, workspace, limit = 100) {
    return db
      .prepare(
        'SELECT summary FROM bot_job WHERE session=? AND workspace=? ORDER BY updated DESC,rowid DESC LIMIT ?',
      )
      .all(session, workspace, limit)
      .map((row) => recent(row.summary))
  }
  function recoverable(session, workspace) {
    if (!sessions.native(session)) return
    const pending = coordinator.recover(session, workspace)
    if (
      !pending ||
      db
        .prepare('SELECT 1 FROM bot_job WHERE session=? AND workspace=? AND updated>=? LIMIT 1')
        .get(session, workspace, pending.updated)
    )
      return
    const revision = settings.binding(session).revision
    const rpc = 'brief-' + pending.updated + '-' + pending.turn + '-' + revision
    return { ...pending, rpc, revision, id: operation(session, rpc) }
  }
  function cards(session, workspace) {
    const rows = db
      .prepare(
        `SELECT parent.summary, child.summary AS linked
      FROM bot_job AS parent LEFT JOIN bot_job AS child
      ON child.id=json_extract(parent.summary,'$.follow.id')
      AND child.session=parent.session AND child.workspace=parent.workspace
      WHERE parent.session=? AND parent.workspace=? AND json_type(parent.summary,'$.turn')='integer'
      ORDER BY parent.rowid DESC`,
      )
      .all(session, workspace)
    const items = rows.map((row) => {
      const job = recent(row.summary)
      if (row.linked) job.child = JSON.parse(row.linked)
      job.paused = pauses.has(job.id)
      job.busy = running.has(job.id) || active.has(job.phase) || active.has(job.child?.phase)
      return job
    })
    const old = recoverable(session, workspace)
    if (old && !items.some((item) => item.turn === old.turn))
      items.push({
        id: old.id,
        turn: old.turn,
        phase: 'blocked',
        clarification: true,
        resumeText: true,
        error: old.task.goal,
      })
    for (const item of problems.values())
      if (item.sessionId === session && Number.isSafeInteger(item.turn))
        items.push({
          turn: item.turn,
          id: item.id,
          error: item.error,
          phase: 'blocked',
          clarification: item.clarification,
        })
    return items
  }
  function reconcile(job) {
    if (job.draft && job.approvedAt && ['failed', 'interrupted'].includes(job.phase)) {
      const receipt = rules.receipt(job)
      if (receipt) complete(job, receipt)
    }
  }
  // 只监听非终态的工作台委托。未知回执仅查原编号，绝不再次提交。
  function monitor(key, delay = 1000, failures = 0) {
    if (closed || monitors.has(key.id)) return
    const timer = setTimeout(() => {
      monitors.delete(key.id)
      if (closed) return
      let job
      try {
        job = read(key)
        if (!job.project?.sent || job.phase !== 'generating' || running.has(job.id)) return
        const before = job.revision
        const result = coordinator.status(job)
        if (!result) throw Error('执行端尚无匹配的回执')
        progress(job, result)
        if (
          job.phase === 'generating' &&
          result.state !== 'paused' &&
          !result.steps.some((s) => s.interaction || s.state === 'blocked')
        )
          monitor(key, job.revision !== before ? 1000 : Math.min(12000, delay * 2))
      } catch (e) {
        if (failures < 3) return monitor(key, delay * 2, failures + 1)
        if (job?.phase === 'generating' && job.revision === read(key).revision) {
          job.project.code = 'RECEIPT_UNKNOWN'
          mark(job, 'failed', '工作台进度待核对', errorText(e))
        }
      }
    }, delay)
    monitors.set(key.id, timer)
    timer.unref?.()
  }
  // 不重放聊天。只有已登记且从未发出的委托或已冻结、未提交的计划能继续。
  for (const { data } of db
    .prepare("SELECT data FROM bot_job WHERE phase IN ('publishing','generating')")
    .all()) {
    const job = JSON.parse(data)
    const delivery = journal.find(job.id)
    if (job.project?.sent) {
      monitor(job, 250)
      continue
    }
    const resumeFiles =
      job.deliverySource &&
      job.delegation?.outputs &&
      !job.project &&
      !job.target &&
      !job.channel &&
      job.phase === 'generating'
    if (resumeFiles || (job.project && ['registered', 'ready'].includes(delivery?.state))) {
      queueMicrotask(() => {
        if (closed || running.has(job.id)) return
        const latest = read(job)
        if (latest.revision !== job.revision || latest.phase !== 'generating') return
        try {
          if (resumeFiles) rules.check(latest, new AbortController().signal)
          else coordinator.guard(latest)
          mark(latest, 'generating', resumeFiles ? '正在恢复附件制作' : '正在恢复尚未发出的委托')
          launch(latest)
        } catch (e) {
          if (read(job).revision === job.revision)
            mark(latest, 'failed', '恢复前需要核对', errorText(e))
        }
      })
      continue
    }
    if (job.project) {
      mark(job, 'failed', '规划中断', '未提交工作台，重新规划会再次请求模型')
      continue
    }
    mark(
      job,
      'interrupted',
      '等待恢复',
      job.draft ? '交付结果待核对' : '生成中断，重试将再次调用模型',
    )
    if (delivery && job.approvedAt && job.draft)
      queueMicrotask(() => {
        if (closed) return
        const latest = read(job)
        if (latest.phase === 'interrupted')
          try {
            reconcile(latest)
          } catch (e) {
            mark(latest, 'interrupted', '交付结果待核对', errorText(e))
          }
      })
  }
  // 只允许接续本会话、同一授权及群成员版本的最后一笔文字委托。
  db.exec(`CREATE TABLE IF NOT EXISTS bot_delegate_question(
    session TEXT PRIMARY KEY REFERENCES bot_session(id), binding INTEGER, turn INTEGER, goal TEXT, created INTEGER)`)
  const clearQuestion = db.prepare('DELETE FROM bot_delegate_question WHERE session=?')
  function forgetQuestion(job) {
    if (!job.clarification) return
    db.prepare('DELETE FROM bot_delegate_question WHERE session=? AND binding=? AND turn=?').run(
      job.sessionId,
      job.team.binding,
      job.turn,
    )
    delete job.clarification
  }
  function rememberQuestion(session, binding, turn, goal) {
    if (Number.isSafeInteger(turn) && settings.binding(session).revision === binding)
      db.prepare(
        `INSERT INTO bot_delegate_question VALUES(?,?,?,?,?) ON CONFLICT(session)
        DO UPDATE SET binding=excluded.binding,turn=excluded.turn,goal=excluded.goal,created=excluded.created
        WHERE excluded.turn>=bot_delegate_question.turn`,
      ).run(session, binding, turn, goal, Date.now())
  }
  function delegatedIntent(session, text, roomRevision, turn) {
    const live = settings.binding(session)
    const task = delegatedText(text)
    if (task?.delegation?.outputs) return task
    if (!mayDelegate(text)) return

    if (feedbackTurn(text)) {
      const row = db
        .prepare(
          'SELECT data FROM bot_job WHERE session=? AND workspace=? ORDER BY rowid DESC LIMIT 1',
        )
        .get(session, sessions.workspace(session))
      const old = row && JSON.parse(row.data)
      if (
        old?.delegation &&
        (roomRevision != null ||
          (old.turn === turn - 1 &&
            (old.chatOnly || (live.delegated && !live.reviewTeam && !live.readOnly)) &&
            !(old.privateContext && memoryOptOut(text)))) &&
        // 群里只能修订当前话题的交付。普通对话、另一批聊天稿或新委托之后不能取旧任务。
        (roomRevision == null ||
          (old.turn &&
            old.turn ===
              db
                .prepare("SELECT max(seq) AS seq FROM bot_post WHERE session=? AND stage='user'")
                .get(session).seq)) &&
        old.draft?.markdown &&
        ['review', 'completed'].includes(old.phase) &&
        old.team.binding === live.revision &&
        (old.team.roomRevision ?? null) === (roomRevision ?? null) &&
        !old.team.guest &&
        !old.stock &&
        !old.channel &&
        !old.platform &&
        !old.source &&
        Date.now() - old.updated < 24 * 3600000
      )
        return reviseText(old, text)
    }
    return task
  }
  function personalTask(session, text, turn, live) {
    const waiting = db.prepare('SELECT * FROM bot_delegate_question WHERE session=?').get(session)
    const current = delegatedIntent(session, text, undefined, turn)
    if (waiting && turn > waiting.turn) {
      clearQuestion.run(session)
      if (
        !current &&
        waiting.binding === live.revision &&
        turn === waiting.turn + 1 &&
        Date.now() - waiting.created < 3600000 &&
        topicReply(text) &&
        !deliveryIntent(text) &&
        !projectCandidate(text)
      ) {
        const goal = waiting.goal + '\n补充要求：' + text.trim()
        const row = db
          .prepare(
            `SELECT data FROM bot_job WHERE session=? AND workspace=? AND phase='failed'
          AND json_extract(summary,'$.turn')=? AND json_extract(data,'$.clarification')=1 LIMIT 1`,
          )
          .get(session, sessions.workspace(session), waiting.turn)
        const old = row && JSON.parse(row.data)
        if (old?.delegation && old.goal === waiting.goal && old.team.binding === live.revision) {
          return {
            kind: old.kind,
            goal,
            stages: [],
            lead: { id: old.botId, revision: old.botRevision },
            library: !!old.requireLibrary,
            preview: !!old.delegation.preview,
            delegation: { ...old.delegation, clarified: true },
          }
        }
        const next = delegatedText(goal)
        if (next) {
          next.delegation.clarified = true
          return next
        }
      }
    }
    return current
  }
  async function prepareDelegation(job, signal) {
    const d = job.delegation
    if (!d) return
    const live = settings.binding(job.sessionId)
    if (
      live.revision !== job.team.binding ||
      (!job.team.supervisor &&
        !job.chatOnly &&
        (!live.delegated || live.readOnly || live.reviewTeam))
    )
      throw Error('委托或项目已变化，未继续执行')
    if (d.requiresBackground && !d.background)
      throw Error('本次没有保留文件内容，请重新 @ 原文件并发送要求')
    if (d.chatSeq) {
      // 任务只保存消息编号，每次生成和重试都重新核对原始轮次，不能把旧稿混进可执行目标。
      const room = db.prepare('SELECT * FROM bot_room WHERE session=?').get(job.sessionId)
      if (
        !room ||
        !job.team.supervisor ||
        job.team.guest ||
        job.team.roomRevision !== room.revision
      )
        throw Error('原群或成员已变化，未读取旧稿')
      room.members = JSON.parse(room.members)
      const rows = db
        .prepare(
          'SELECT * FROM bot_post WHERE session=? AND seq<? AND created>? ORDER BY seq DESC LIMIT 24',
        )
        .all(job.sessionId, job.turn, Date.now() - 86400000)
        .map(({ data, ...row }) => ({ ...row, ...JSON.parse(data) }))
      const draft = recentChatDraft(
        rows,
        room,
        [chief, ...settings.profiles(job.workspace)],
        {
          room: room.revision,
          revision: live.revision,
          project: live.projectId,
          canvas: live.canvas?.canvasId,
        },
        d.chatSeq,
      )
      if (!draft?.markdown || (draft.writerId && draft.writerId !== job.botId))
        throw Error('本群旧稿或执行成员已变化，请重新指定原稿')
      Object.defineProperty(d, 'chatDraft', { value: draft.markdown, configurable: true })
    }
    if (!d.previous) return
    const prior = find(d.previous.id, job.sessionId, job.workspace)
    await rules.verifyEvidence(prior, signal)
    if (
      !prior.draft?.markdown ||
      !['review', 'completed'].includes(prior.phase) ||
      prior.botId !== job.botId ||
      prior.botRevision !== job.botRevision ||
      prior.route.provider !== job.route.provider ||
      prior.route.model !== job.route.model ||
      prior.team.binding !== job.team.binding ||
      prior.team.roomRevision !== job.team.roomRevision ||
      prior.team.guest ||
      job.team.guest
    )
      throw Error('原稿、执行成员或模型已变化，请重新指定内容')
    if (prior.phase === 'completed' && !prior.chatDelivered) {
      const src = prior.receipt?.source
      if (
        !src ||
        !rules.receipt(prior) ||
        rules.currentHead({ source: src, target: prior.target }) !== src.versionId
      )
        throw Error('原成果已变化，请在画布中核对要修改的版本')
    }
    const refs = [...prior.inherited, ...prior.evidence]
      .filter((r) => r.lib)
      .map(({ lib, path, hash, botId }) => ({ lib, path, hash, botId: botId || prior.botId }))
    job.inherited = Array.from(new Map(refs.map((x) => [JSON.stringify(x), x])).values())
    if (prior.privateContext) job.privateContext = true
    // 旧稿只在生成时使用。任务记录只存引用，恢复和重试时重新检查访问权限。
    Object.defineProperty(d.previous, 'markdown', {
      value: prior.draft.markdown,
      configurable: true,
    })
  }
  async function learnRevision(job, group, turn, signal) {
    const text = job.delegation.feedback
    if (group && group.userText?.trim() !== text) return
    try {
      await services.memory?.learnFeedback?.(job.sessionId, group?.userTurn ?? turn, text, signal)
    } catch (e) {
      signal.throwIfAborted()
      job.memoryIssue = '修改要求仅用于本次任务，未能保存长期记忆。'
    }
  }
  // 只接受宿主本轮真实输入。重入和刷新均使用同一个操作编号。
  async function dispatch(sessionId, message, signal, turn, group, file) {
    const rpc = message?.source?.rpcId
    if (
      message?.source?.kind !== 'user' ||
      !rpc ||
      (!group && !sessions.native(sessionId)) ||
      message.content?.length !== 1 ||
      message.content[0].type !== 'text'
    )
      return
    const text = message.content[0].text
    const legacy = deliveryIntent(text)
    const film = /剧本|脚本|分镜|提示词|小小瓦/.test(text)
    const intent = group ? group.chain : film && projectCandidate(text) ? null : legacy
    const workspace = sessions.workspace(sessionId)
    const id = operation(sessionId, rpc)
    if (starts.has(id)) return starts.get(id)
    if (problems.has(id)) return { error: problems.get(id).error }
    const start = async () => {
      if (db.prepare('SELECT 1 FROM bot_job WHERE id=?').get(id))
        return summary(find(id, sessionId, workspace))
      if (group) {
        group.check()
        if (group.canvas) {
          await settings.bind(sessionId, { revision: group.revision, canvas: group.canvas }, signal)
          group.revision++
        }
        if (settings.binding(sessionId).revision !== group.revision)
          throw Error('项目选择已变化，请重新发送')
      }
      const live = settings.binding(sessionId)
      const delegated =
        (group ? !!group.supervisor : live.delegated && !live.readOnly && !live.reviewTeam) &&
        !group?.guest &&
        Number.isSafeInteger(turn)
      if (file && (group || !delegated || file.revision !== live.revision))
        throw Error('会话授权已变化，请重新引用项目背景')
      const named =
        !group && !file && !intent && Number.isSafeInteger(turn)
          ? namedRequest(text, settings.profiles(workspace))
          : null
      const assigned =
        named &&
        !canvasRequested(text) &&
        taskKinds(named.bot).includes('writer') &&
        delegatedText(named.goal)
      const direct =
        file?.task ||
        (assigned?.kind === 'writer' && assigned) ||
        (!group && Number.isSafeInteger(turn) ? personalTask(sessionId, text, turn, live) : null)
      const batch =
        !group && !file && Number.isSafeInteger(turn) && !canvasRequested(text) && videoBatch(text)
      if (batch?.delegation?.chatOnly) batch.chatOnly = true
      if (delegated && !group && !direct && delegatedConsultation(text)) return
      const candidate =
        file ||
        direct?.delegation.checklist ||
        direct?.delegation.outputs ||
        direct?.delegation.previous ||
        direct?.delegation.clarified
          ? direct
          : intent ||
            (batch?.chatOnly ? batch : null) ||
            (delegated || (direct?.kind === 'writer' && !canvasRequested(text)) ? direct : null)
      const needsDestination =
        !group &&
        !file &&
        !live.canvas &&
        candidate?.kind === 'writer' &&
        !candidate.market &&
        !candidate.delegation?.previous &&
        !candidate.delegation?.clarified &&
        canvasRequested(text) &&
        projectCandidate(text)
      const chosen =
        (!needsDestination && candidate) ||
        (await coordinator.decide(sessionId, workspace, text, turn, signal, group))
      if (
        named &&
        chosen?.kind === 'writer' &&
        !chosen.delegation?.previous &&
        !chosen.questions &&
        taskKinds(named.bot).includes('writer')
      ) {
        chosen.lead = { id: named.bot.id, revision: named.bot.revision }
      }
      if (
        chosen?.kind === 'writer' &&
        !chosen.project &&
        !chosen.delegation?.outputs &&
        !canvasRequested(chosen.goal) &&
        !chosen.market
      ) {
        const gap = unmetFormat(chosen.goal)
        if (gap) throw Error(gap)
      }
      if (!group && chosen?.kind === 'writer' && !chosen.project && !chosen.questions) {
        if (!canvasRequested(chosen.goal) || chosen.delegation?.chatOnly) {
          chosen.chatOnly = true
          if (chosen.delegation) chosen.delegation.chatOnly = true
        }
      }
      if (chosen?.delegation && !delegated && (group || !chosen.chatOnly))
        throw Error('当前会话未授权这次委托，请核对成员和权限')
      if (chosen?.needsTopic) {
        if (!group) rememberQuestion(sessionId, live.revision, turn, chosen.goal)
        throw Object.assign(
          Error('这份大纲讲什么主题？有指定受众或时长可以一起说，其余我来安排。'),
          { clarification: true },
        )
      }
      if (
        (delegated || (chosen?.chatOnly && Number.isSafeInteger(turn))) &&
        chosen &&
        !chosen.project &&
        !chosen.delegation &&
        !chosen.market &&
        !chosen.missing &&
        (!group || chosen.stages?.length || group.supervisor)
      )
        chosen.delegation = { type: 'chain' }
      if (delegated && chosen && previewRequested(file?.task.goal || group?.userText || text))
        chosen.preview = true
      if (chosen?.delegation) chosen.delegation.preview = !!chosen.preview
      if (!chosen) return
      if (chosen.missing) throw Object.assign(Error(chosen.missing), { clarification: true })
      if (group) {
        group.check()
        chosen.members = group.members
        chosen.guest = !!group.guest
        chosen.roomRevision = group.roomRevision
        if (delegated) {
          chosen.supervisor = group.supervisor
          if (chosen.delegation && group.clarified) chosen.delegation.clarified = true
        }
        if (group.lead) chosen.lead = group.lead
        if (settings.binding(sessionId).revision !== group.revision)
          throw Error('项目或授权已变化，请重新发起')
      }
      const job = await team.create(sessionId, workspace, rpc, chosen, signal)
      if (job.team.supervisor && job.delegation && group.request) job.team.request = group.request()
      if (
        delegated &&
        (chosen.delegation || chosen.project) &&
        job.team.binding !== live.revision &&
        !(
          !live.canvas &&
          job.target &&
          live.projectId === job.target.projectId &&
          job.team.binding === live.revision + 1 &&
          settings.binding(sessionId).delegated
        )
      )
        throw Error('委托权限已变化，请核对后重新发起')
      if (file) {
        if (
          job.delegation?.type !== 'outline' ||
          job.kind !== 'writer' ||
          job.team.stages.length ||
          job.route.provider !== file.route?.provider ||
          job.route.model !== file.route?.model
        )
          throw Error(
            '引用文件仅用于当前会话模型。请先将创作助手和当前会话设为同一模型，再引用文件',
          )
        if (job.team.binding !== file.revision) throw Error('工作区已变化，请重新引用项目背景')
        const background = await file.read()
        signal.throwIfAborted()
        if (settings.binding(sessionId).revision !== job.team.binding)
          throw Error('授权已变化，未使用项目背景')
        job.privateContext = true
        job.delegation.requiresBackground = true
        // 本文仅供同一轮生成。磁盘、任务详情、反馈记忆都不保存文件或路径。
        Object.defineProperty(job.delegation, 'background', { value: background })
      }
      job.event = rpc
      group?.check()
      if (group) {
        job.groupOwner = group.owner
        job.team.guest = !!group.guest
      }
      if (group?.discussion) job.team.discussion = group.discussion
      if (job.delegation?.previous) {
        await prepareDelegation(job, signal)
        if (job.delegation.feedback && !job.delegation.clarified)
          await learnRevision(job, group, turn, signal)
        group?.check()
        if (settings.binding(sessionId).revision !== job.team.binding)
          throw Error('项目或授权已变化，请重新发起')
      }
      if (chosen.project) {
        if (!job.target && !chosen.boardQuestion) throw Error('本次目标已失效，请重新发起委托')
        job.project = {
          ...(delegated &&
            !chosen.preview &&
            !live.readOnly &&
            !live.reviewTeam && { delegated: true }),
          lead: job.botName,
          boardQuestion: chosen.boardQuestion,
          reuse: chosen.reuse,
          constraints: chosen.constraints,
          repairBudget: job.route?.provider === 'local' && !chosen.preview ? 1 : 0,
          required: chosen.required,
          outputs: chosen.outputs,
          preview: chosen.preview || settings.binding(sessionId).readOnly,
        }
        job.botName = '小小瓦'
        job.step = '已登记，等待小小瓦规划'
        if (chosen.boardQuestion) {
          const selection = chosen.boardQuestion
          if (job.team.binding !== selection.revision || job.target)
            throw Error('项目选择已变化，请核对')
          coordinator.guard(job, signal)
          const provider = services.get('canvas')
          if (provider.version) job.versions.canvas = provider.version
          if (selection.projectId && selection.boards.length === 1) {
            const project = provider.projects().find((p) => p.id === selection.projectId)
            if (!project || live.projectId !== project.id) throw Error('项目选择已变化，请核对')
            const boards = provider.canvases(project.id)
            if (boards.length !== 1 || boards[0].id !== selection.boards[0].id)
              throw Error('画布选择已变化，请重新核对')
            chooseBoard(job, provider, project, boards[0], live)
          } else {
            job.phase = 'review'
            job.step = destinationStep(selection)
          }
        }
      }
      signal.throwIfAborted()
      if (closed || (!group && !sessions.native(sessionId))) throw Error('原会话已关闭')
      if (Number.isSafeInteger(turn)) job.turn = turn
      if (db.prepare('SELECT 1 FROM bot_job WHERE id=?').get(job.id))
        return summary(find(id, sessionId, workspace))
      save(job, true)
      if (job.project?.boardQuestion) return summary(job)
      return launch(job)
    }
    const promise = start()
      .catch((e) => {
        if (group) return { error: errorText(e), clarify: e.clarification }
        if (problems.size >= 80) problems.delete(problems.keys().next().value)
        problems.set(id, {
          id,
          sessionId,
          turn,
          error: errorText(e),
          clarification: e.clarification,
        })
        return { error: errorText(e) }
      })
      .finally(() => starts.delete(id))
    starts.set(id, promise)
    return promise
  }
  function launch(job) {
    const abort = new AbortController()
    const { signal } = abort
    running.set(job.id, abort)
    const current = () => !closed && !signal.aborted && running.get(job.id) === abort
    async function checkpoint() {
      while (pauses.has(job.id)) {
        signal.throwIfAborted()
        await pauses.get(job.id).promise
      }
      signal.throwIfAborted()
    }
    async function execute() {
      try {
        if (job.project) {
          if (!job.project.proposal)
            await coordinator.plan(job, signal, (step) => mark(job, 'generating', step), checkpoint)
          await checkpoint()
          if (!current()) return
          if (job.project.choices) {
            mark(job, 'review', '选择要接续的剧本版本')
            return
          }
          if (job.project.repaired || job.project.correction) job.team.auto = false
          if (!job.team.auto && !job.project.confirmed) {
            mark(
              job,
              'review',
              job.project.preview ? '仅预览计划，未写入画布' : '确认计划后由小小瓦执行',
            )
            return
          }
          mark(job, 'generating', '计划已就绪，等待工作台接收')
          job.project.sent = true
          mark(job, 'generating', '正在向小小瓦提交计划')
          const state = await coordinator.submit(job, signal)
          if (current()) progress(job, state)
          return
        }
        if (
          !job.deliverySource &&
          job.delegation &&
          job.phase !== 'publishing' &&
          !job.delegation.previous?.markdown
        )
          await prepareDelegation(job, signal)
        if (job.phase === 'publishing') {
          const receipt = await rules.publish(job, signal)
          if (current()) complete(job, receipt)
        } else {
          const draft =
            job.deliverySource ??
            (await (job.team ? team : rules).generate(
              job,
              signal,
              (step) => {
                signal.throwIfAborted()
                if (job.step !== step) mark(job, 'generating', step)
              },
              checkpoint,
            ))
          await checkpoint()
          if (!current()) return
          await rules.verifyEvidence(job, signal)
          await checkpoint()
          if (!current()) return
          if (job.delegation?.outputs) {
            if (job.target || job.channel || job.kind !== 'writer')
              throw Error('附件仅可交付到当前对话')
            job.deliverySource = draft
            job.execution.checked = false
            await deliverFiles(
              job,
              async (step) => {
                await checkpoint()
                rules.check(job, signal)
                mark(job, 'generating', step)
              },
              signal,
            )
            await rules.verifyEvidence(job, signal)
            await checkpoint()
            if (!current()) return
            job.execution.checked = true
            delete job.deliverySource
          }
          job.draft = draft
          const live = settings.binding(job.sessionId)
          if (
            job.team?.auto &&
            job.target &&
            !live.reviewTeam &&
            !live.readOnly &&
            live.revision === job.team.binding &&
            !job.source &&
            !job.revise &&
            !job.channel
          ) {
            job.approvedAt = Date.now()
            job.automatic = true
            mark(job, 'publishing', (job.groupOwner || '小瓦') + '正在核对成果并新建画布卡片')
            const receipt = await rules.publish(job, signal)
            if (current()) complete(job, receipt)
          } else if (
            (job.chatOnly || (job.team?.supervisor && job.delegation)) &&
            !job.chatPreview &&
            !job.delegation?.preview &&
            !live.reviewTeam &&
            !live.readOnly &&
            !job.target &&
            !job.follow &&
            job.kind === 'writer' &&
            draft.markdown &&
            live.revision === job.team.binding
          ) {
            job.chatDelivered = true
            mark(job, 'completed', job.chatOnly ? '已交付到对话' : '已交付到群聊，未写入画布')
          } else
            mark(
              job,
              'review',
              job.chatOnly
                ? live.readOnly
                  ? '仅预览'
                  : '请核对文稿后确认交付到对话'
                : live.readOnly || job.delegation?.preview
                  ? '仅预览，未写入画布'
                  : '请核对内容和写入目标',
            )
        }
        if (current() && job.phase === 'completed' && job.follow) await handoff(job, signal)
      } catch (e) {
        if (current()) {
          const original = read(job)
          if (job.execution) original.execution = job.execution
          if (original.project) {
            if (original.project.sent) {
              try {
                const state = coordinator.status(original)
                if (state) return progress(original, state)
                if (coordinator.unclaimed(original)) {
                  original.project.sent = false
                  original.project.code = 'NOT_ACCEPTED'
                  mark(original, 'failed', '小小瓦尚未接单', errorText(e))
                  return
                }
              } catch {}
            }
            original.project.code =
              e.code === 'PLAN_SCOPE'
                ? 'PLAN_SCOPE'
                : e.code === 'INPUT_UNAVAILABLE'
                  ? 'INPUT_UNAVAILABLE'
                  : original.project.sent
                    ? 'RECEIPT_UNKNOWN'
                    : 'PLAN_FAILED'
            mark(
              original,
              'failed',
              original.project.sent
                ? '工作台接收待核对'
                : original.project.code === 'INPUT_UNAVAILABLE'
                  ? '原稿待核对'
                  : '委托未完成',
              errorText(e),
            )
            return
          }
          try {
            if (original.phase === 'publishing') {
              const receipt = rules.receipt(original)
              if (receipt) return complete(original, receipt)
            }
          } catch (err) {
            return mark(original, 'failed', '交付结果待核对', errorText(err))
          }
          if (original.delegation?.requiresBackground && !original.draft) {
            return mark(
              original,
              'failed',
              '请重新引用项目背景',
              e.clarification
                ? '请把必需的课程主题、对象、时长和不可假设的事实补充到背景中，重新 @ 文件。'
                : '项目背景任务未完成。请核对模型、访问权限和要求后重新 @ 文件。',
            )
          }
          if (
            e.clarification &&
            original.delegation &&
            !original.draft &&
            !original.delegation.clarified &&
            ['outline', 'text', 'chain'].includes(original.delegation.type) &&
            (!original.groupOwner || original.team?.request)
          ) {
            if (original.groupOwner) {
              const { scope, goal, signature } = original.team.request
              return atomic(db, () => {
                original.clarification = true
                journal.inbox.open(
                  original.sessionId,
                  original.workspace,
                  original.id,
                  'clarify',
                  scope,
                  { goal, signature, failedJob: original.id },
                )
                return mark(original, 'failed', '等待补充关键信息', errorText(e))
              })
            }
            rememberQuestion(
              original.sessionId,
              original.team.binding,
              original.turn,
              original.goal,
            )
            original.clarification = true
            return mark(original, 'failed', '等待补充关键信息', errorText(e))
          }
          mark(
            original,
            'failed',
            original.deliverySource
              ? '附件尚未齐全'
              : original.draft
                ? '写入未完成'
                : '未生成可用预览',
            errorText(e),
          )
        }
      } finally {
        if (running.get(job.id) === abort) {
          resume(job.id)
          running.delete(job.id)
          if (!closed && job.project?.sent) monitor(job)
          const wake = onSettled.get(job.id)
          onSettled.delete(job.id)
          wake?.()
        }
      }
    }
    void execute()
    return summary(job)
  }
  async function detail(job, signal) {
    let blocked = ''
    let headVersionId = null
    try {
      reconcile(job)
      if (job.draft || job.team) {
        await rules.verifyEvidence(job, signal, job.phase !== 'completed')
        headVersionId = rules.currentHead(job)
        if (job.phase === 'completed' && !job.chatDelivered && !rules.receipt(job))
          throw Error('原交付回执不可用')
        if (job.chatDelivered && job.delegation?.outputs)
          verifyFiles(job.delegation.outputs, job.deliveryFiles)
      }
    } catch (e) {
      blocked = errorText(e)
      if (!signal.aborted) discard(job)
    }
    const {
      goal,
      query,
      options,
      source,
      target,
      course,
      stock,
      route,
      delegator,
      botRevision,
      revise,
      draft,
      evidence,
      receipt,
    } = job
    const pointers = evidence
      .filter((row) => row.lib)
      .map(({ lib, hash, page, first }) => ({ lib, hash, page, first }))
    return {
      ...summary(job),
      ...(job.team &&
        !blocked && {
          dispatch: {
            selection: job.team.selection,
            auto: job.team.auto,
            automatic: !!job.automatic,
            steps: job.team.steps.map(
              ({ person, step, output, model, loaded, review, parentStep, attempt, decision }) => ({
                name: person.name,
                decision,
                model,
                loaded,
                review,
                parentStep,
                attempt,
                origin: person.origin,
                step,
                output: job.phase === 'cancelled' ? undefined : output,
              }),
            ),
          },
        }),
      goal,
      options,
      source,
      target,
      course,
      stock,
      route,
      delegator,
      botRevision,
      revise,
      market: job.market,
      skillIssue: job.skillIssue,
      usedSkills: job.usedSkills,
      skippedSkills: job.skippedSkills,
      blocked,
      readOnly: !!settings.binding(job.sessionId).readOnly,
      headVersionId,
      ...(job.privateContext ? { privateContext: true } : {}),
      ...(blocked
        ? { pointers }
        : {
            draft:
              job.chatDelivered && job.deliveryFiles
                ? { ...draft, files: job.deliveryFiles }
                : draft,
            evidence,
            receipt,
            query,
            preview: job.preview,
          }),
    }
  }
  async function run(data, workspace, signal, channel, platform) {
    if (platform && (!channel || !['start', 'job'].includes(data.action)))
      throw Error('请在桌面确认操作')
    const { action, id, sessionId, revision } = data
    if (action === 'dispatch.lookup') {
      const key = operation(sessionId, data.rpc)
      if (problems.has(key)) throw Error(problems.get(key).error)
      return {
        jobId: db
          .prepare('SELECT id FROM bot_job WHERE id=? AND session=? AND workspace=?')
          .get(key, sessionId, workspace)?.id,
      }
    }
    if (action === 'jobs') {
      const interrupted = db
        .prepare(
          "SELECT data FROM bot_job WHERE session=? AND workspace=? AND phase IN ('interrupted','failed') AND json_extract(data,'$.approvedAt') IS NOT NULL",
        )
        .all(sessionId, workspace)
      for (const { data: record } of interrupted) {
        const job = JSON.parse(record)
        try {
          reconcile(job)
        } catch (e) {
          if (job.error !== errorText(e)) mark(job, 'failed', '交付结果待核对', errorText(e))
        }
      }
      return list(sessionId, workspace)
    }
    if (typeof id !== 'string' || !/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(id))
      throw Error('任务编号无效')
    if (action === 'brief.resume') {
      if (data.confirmed !== true || channel || platform) throw Error('请在原对话中确认继续')
      const old = recoverable(sessionId, workspace)
      if (!old || id !== old.id) throw Error('原要求已处理、过期或工作区已变化，请核对后重发')
      const job = await team.create(sessionId, workspace, old.rpc, old.task, signal)
      signal.throwIfAborted()
      if (
        closed ||
        sessions.workspace(sessionId) !== workspace ||
        recoverable(sessionId, workspace)?.id !== id ||
        job.target ||
        !job.chatOnly ||
        job.team.binding !== old.revision
      )
        throw Error('原任务状态已变化，请刷新')
      job.turn = old.turn
      job.event = old.rpc
      atomic(db, () => {
        const result = db
          .prepare('DELETE FROM bot_brief WHERE session=? AND workspace=? AND updated=?')
          .run(sessionId, workspace, old.updated)
        if (!result.changes) throw Error('原任务已处理')
        save(job, true)
      })
      return launch(job)
    }
    if (action === 'start') {
      const exists = () => db.prepare('SELECT 1 FROM bot_job WHERE id=?').get(id)
      if (exists()) return summary(find(id, sessionId, workspace))
      const parent = data.parentId ? find(data.parentId, sessionId, workspace) : null
      const job = await rules.plan(data, workspace, parent, signal, (source) =>
        origin(sessionId, workspace, source),
      )
      if (exists()) return summary(find(id, sessionId, workspace))
      if (closed) throw Error('服务已关闭')
      if (channel) {
        job.channel = channel
        if (platform) job.platform = platform
        rules.check(job, signal)
      }
      save(job, true)
      return launch(job)
    }
    const job = find(id, sessionId, workspace)
    if (job.project) {
      if (channel || platform) throw Error('请在原桌面对话处理委托')
      refresh(job)
      if (action === 'job') {
        let blocked = ''
        try {
          await rules.verifyEvidence(job, signal, false)
          if (job.project.boardQuestion && job.phase === 'review') destination(job, signal)
          if (job.project.inputs) await coordinator.verifyInputs(job, signal)
          checkStopped(job)
        } catch (e) {
          blocked = errorText(e)
        }
        return {
          ...summary(job),
          goal: job.goal,
          blocked,
          target: blocked ? null : job.target,
          quotes: blocked ? [] : job.project.quotes,
          instructions: blocked ? [] : job.project.proposal?.steps.map((s) => s.instruction),
          supplement: blocked ? undefined : job.project.correction?.supplement,
        }
      }
      if (
        action === 'approve' &&
        !!job.project.proposal &&
        job.phase === 'review' &&
        data.confirmed &&
        revision === job.revision &&
        !running.has(id)
      ) {
        if (job.project.preview) throw Error('仅预览的任务不能写入')
        job.project.confirmed = true
        coordinator.guard(job, signal, true)
        mark(job, 'generating', '正在核对委托')
        return launch(job)
      }
      if (action === 'project.canvas') {
        if (
          data.confirmed !== true ||
          revision !== job.revision ||
          running.has(id) ||
          job.phase !== 'review' ||
          !job.project.boardQuestion
        )
          throw Error('已选过画布或任务已更新')
        const pending = destination(job, signal)
        const { projectId, boards, projects, canChangeProject } = pending.data
        const live = settings.binding(sessionId)
        if (live.canvas || (live.projectId || '') !== (canChangeProject ? '' : projectId))
          throw Error('项目选择已变化')
        const provider = services.get('canvas')
        const available = provider.projects().map(({ id, name }) => ({ id, name }))
        const replace = (selection) =>
          atomic(db, () => {
            journal.inbox.consume(pending.id, selection.projectId || null, 'replaced')
            delete job.project.questionId
            job.project.boardQuestion = { ...selection, revision: job.team.binding }
            return mark(job, 'review', destinationStep(selection))
          })
        if (
          (projects && data.canvasId !== undefined) ||
          (!projects &&
            data.projectId !== undefined &&
            !(canChangeProject && data.projectId === ''))
        )
          throw Error('请按本次任务的项目和画布列表选择')
        if (
          (projects && data.projectId === undefined) ||
          (canChangeProject && data.projectId === '')
        ) {
          if (data.canvasId !== undefined) throw Error('请先选择项目')
          return replace({ projects: available, projectId: '', boards: [] })
        }
        const project = available.find((p) => p.id === (projects ? data.projectId : projectId))
        if (
          !project ||
          (projects && !projects.some((p) => p.id === project.id && p.name === project.name)) ||
          (pending.data.projectName && pending.data.projectName !== project.name)
        )
          throw Error('项目已移除或已变化，请刷新项目')
        const current = provider.canvases(project.id).map(({ id, title }) => ({ id, title }))
        let board
        if (data.canvasId === undefined) {
          if (!projects && !boards.length && !current.length) throw Error('请先在此项目创建画布')
          // 多画布列表刷新时，不把突然出现的陌生画布当作用户原来的选择。
          if (
            current.length !== 1 ||
            (boards.length &&
              !boards.some((b) => b.id === current[0].id && b.title === current[0].title))
          )
            return replace({
              projectId: project.id,
              projectName: project.name,
              boards: current,
              canChangeProject: !!(projects || canChangeProject),
            })
          board = current[0]
        } else {
          board = current.find((b) => b.id === data.canvasId)
          if (board && !boards.some((b) => b.id === board.id && b.title === board.title))
            throw Error('画布已移除或不在原项目，请刷新画布')
        }
        if (!board) throw Error('画布已移除或不在原项目')
        chooseBoard(job, provider, project, board, live)
        if (provider.version) job.versions.canvas = provider.version
        mark(job, 'generating', '画布已选，正在核对原委托')
        return launch(job)
      }
      if (action === 'project.check' || action === 'project.resubmit') {
        if (revision !== job.revision || running.has(id) || job.phase !== 'failed')
          throw Error('请刷新后核对接单状态')
        if (action === 'project.check' && job.project.sent) {
          const state = coordinator.status(job)
          if (!state) throw Error('还没有匹配的回执，未再次投递')
          progress(job, state)
          monitor(job)
          return summary(job)
        }
        if (
          action !== 'project.resubmit' ||
          !data.confirmed ||
          job.project.code !== 'NOT_ACCEPTED' ||
          job.project.sent ||
          !job.project.proposal ||
          !coordinator.unclaimed(job)
        )
          throw Error('不能确认原操作未被接收')
        coordinator.guard(job, signal, true)
        delete job.project.code
        mark(job, 'generating', '正在核对原计划')
        return launch(job)
      }
      if (action === 'project.select' || action === 'project.replan') {
        if (
          revision !== job.revision ||
          running.has(id) ||
          job.project.sent ||
          job.project.proposal
        )
          throw Error('计划已更新，请刷新')
        coordinator.guard(job, signal)
        if (action === 'project.select') {
          if (
            job.phase !== 'review' ||
            !job.project.choices?.some((s) => s.jobId === data.sourceJob)
          )
            throw Error('请从可用的原稿版本中选择')
          const pending = journal.inbox.get(
            job.sessionId,
            job.workspace,
            job.project.questionId,
            String(job.team.binding),
          )
          if (!pending.data.ids.includes(data.sourceJob)) throw Error('原稿候选已失效')
          job.project.from = data.sourceJob
        } else {
          if (job.phase !== 'failed' || !data.confirmed) throw Error('请确认重新规划')
          if (job.project.code === 'PLAN_SCOPE' || job.project.correction) {
            const supplement = data.supplement ?? job.project.correction?.supplement ?? ''
            if (
              typeof supplement !== 'string' ||
              supplement.length > 500 ||
              supplement.includes('\0')
            )
              throw Error('补充要求最多 500 字，请精简后重试')
            job.project.correction = {
              reason: job.project.code === 'PLAN_SCOPE' ? job.error : job.project.correction.reason,
              supplement: supplement.trim(),
            }
            // 原任务可能使用自动执行。修正后须在同一任务的新版本上单独确认。
            job.team.auto = false
            delete job.project.confirmed
          } else {
            delete job.project.from
            delete job.project.inputs
          }
          delete job.project.choices
          job.project.repairBudget = 0
        }
        delete job.project.code
        mark(job, 'generating', '正在核对原稿和计划')
        return launch(job)
      }
      if (job.project.sent) {
        if (action === 'project.fill') {
          if (
            revision !== job.revision ||
            running.has(id) ||
            job.phase !== 'generating' ||
            !data.confirmed ||
            !job.project.steps.some((s) => s.canFill)
          )
            throw Error('请核对最新的缺失条目')
          coordinator.guard(job, signal, true)
          await coordinator.verifyInputs(job, signal)
          await rules.verifyEvidence(job, signal)
          if (read(job).revision !== revision) throw Error('任务已更新')
          const state = await coordinator.control(job, 'complete-missing')
          progress(read(job), state)
          monitor(job)
          return summary(read(job))
        }
        if (
          job.phase !== 'generating' ||
          !['pause', 'resume', 'cancel'].includes(action) ||
          running.has(id)
        )
          throw Error('请刷新工作台进度')
        if (action === 'resume') {
          coordinator.guard(job, signal, true)
          await rules.verifyEvidence(job, signal)
        }
        const state = await coordinator.control(job, action === 'cancel' ? 'stop' : action)
        progress(read(job), state)
        monitor(job)
        return summary(read(job))
      }
      if (!['cancel', 'pause', 'resume'].includes(action))
        throw Error('请核对后在对话中重新发起委托')
    }
    if (action === 'job') {
      if (data.wait === true && revision === job.revision && active.has(job.phase)) {
        await waitForChange(job.id, signal)
        signal.throwIfAborted()
        if (closed || sessions.workspace(sessionId) !== workspace) throw Error('小瓦会话已关闭')
        return detail(find(id, sessionId, workspace), signal)
      }
      return detail(job, signal)
    }
    if (action === 'pause' || action === 'resume') {
      if (!job.team || job.phase !== 'generating' || !running.has(id))
        throw Error('当前步骤已经结束，请查看最新进度')
      if (action === 'pause') {
        if (!pauses.has(id)) pauses.set(id, Promise.withResolvers())
      } else resume(id)
      return { paused: pauses.has(id) }
    }
    if (action === 'approve' && ['publishing', 'completed'].includes(job.phase)) return summary(job)
    if (revision !== job.revision) throw Error('任务状态已更新，请重新核对')
    reconcile(job)
    if (job.phase === 'completed') return summary(job)
    if (action === 'cancel') {
      if (job.phase === 'publishing') throw Error('正在写入，请等待业务回执')
      if (job.phase === 'cancelled') return summary(job)
      forgetQuestion(job)
      running.get(id)?.abort()
      resume(id)
      delete job.draft
      delete job.deliverySource
      delete job.deliveryFiles
      delete job.assignment
      for (const step of job.team?.steps || []) delete step.output
      return mark(job, 'cancelled', '已取消')
    }
    if (data.confirmed !== true) throw Error('需要本人确认本次操作')
    if (
      action === 'locate' &&
      !job.delegation?.outputs &&
      !job.chatOnly &&
      job.phase === 'review' &&
      job.draft &&
      !job.target &&
      !job.source &&
      job.kind !== 'exam'
    ) {
      const live = settings.binding(sessionId)
      if (data.once) {
        const canvas = services.get('canvas')
        const target = canvas.check(data.once)
        const project = canvas.projects().find((p) => p.id === target.projectId)
        if (!project) throw Error('未登记此创作项目')
        job.target = { ...target, projectName: project.name }
        job.once = true
      } else {
        if (!live.canvas) throw Error('请先在对话下方选择工作区和画布')
        job.target = live.canvas
      }
      await rules.verifyEvidence(job, signal)
      if (job.kind === 'lesson') {
        const canvas = services.get('canvas')
        await canvas.checkTemplate(job.target, job.options.template, signal)
        if (canvas.prepareDeck) job.preview = await canvas.prepareDeck(requestFor(job), signal)
      }
      rules.check(job, signal)
      if (read(job).revision !== revision) throw Error('任务状态已更新，请重新核对')
      mark(job, 'review', '请核对写入位置和预览')
      return summary(job)
    }
    if (action === 'retry' && ['interrupted', 'failed'].includes(job.phase) && !job.draft) {
      if (job.groupOwner && job.clarification)
        throw Error('请从本群待办补充关键信息，已处理的委托不会重复执行')
      if (job.delegation?.requiresBackground)
        throw Error('请重新 @ 原文件并附上要求，未重复使用之前的文件')
      rules.check(job, signal)
      forgetQuestion(job)
      job.attempt++
      if (!job.deliverySource && job.execution?.steps.length >= 8)
        throw Error('本项已达 8 轮上限，请根据缺项另行发起')
      if (!job.deliverySource) job.evidence = []
      if (job.execution?.remoteRepair) {
        job.execution.retryIssue = job.execution.remoteRepair
        delete job.execution.remoteRepair
      }
      mark(job, 'generating', '检查输入')
      return launch(job)
    }
    if (
      action === 'approve' &&
      job.draft &&
      ['review', 'interrupted', 'failed'].includes(job.phase)
    ) {
      rules.check(job, signal)
      if (job.chatOnly || job.delegation?.outputs) {
        if (job.chatReadOnly || settings.binding(sessionId).readOnly)
          throw Error('当前对话仅允许预览')
        if (
          job.phase !== 'review' ||
          job.target ||
          !job.draft.markdown ||
          !(
            sessions.native(sessionId) ||
            (job.team?.supervisor &&
              job.delegation?.outputs &&
              job.team.binding === settings.binding(sessionId).revision)
          )
        )
          throw Error('请核对本次对话文稿')
        await rules.verifyEvidence(job, signal)
        rules.check(job, signal)
        if (read(job).revision !== revision) throw Error('任务状态已更新，请重新核对')
        if (job.delegation?.outputs) verifyFiles(job.delegation.outputs, job.deliveryFiles)
        job.chatDelivered = true
        const result = mark(job, 'completed', '已交付到对话')
        return data.returnDetail === true ? detail(job, signal) : result
      }
      if (!job.target) throw Error('请先选择工作区并核对写入位置')
      if (settings.binding(sessionId).readOnly) throw Error('当前对话仅允许预览')
      const head = rules.currentHead(job)
      if (job.source && head !== job.source.versionId && head !== data.acceptedHead)
        throw Error('请确认仍采用 V' + job.source.number + '，不使用新版')
      if (job.revise && head !== job.source.versionId) throw Error('不能从旧版本覆盖最新成果')
      delete job.automatic
      job.approvedAt = Date.now()
      job.approvedHead = head
      mark(job, 'publishing', '复核来源与目标')
      const result = launch(job)
      if (data.returnDetail !== true) return result
      if (job.phase === 'publishing') await waitForChange(id, signal, 90)
      signal.throwIfAborted()
      if (closed || sessions.workspace(sessionId) !== workspace) throw Error('小瓦会话已关闭')
      return detail(find(id, sessionId, workspace), signal)
    }
    throw Error('当前任务不接受此操作，请刷新')
  }
  // 按发起顺序找委托，不能让旧任务后来的更新时间覆盖用户最新的要求。
  function conversationStatus(session, text, roomRevision) {
    const query = text.trim().replace(/^小瓦[，,：: ]*/, '')
    const skills =
      /(?:有没有|有没|是否|用了|用过|使用了|没用|没.*使用|走了|调了|哪些|什么|哪个|有用|使用过).{0,32}(?:技能|skill)|(?:技能|skill).{0,12}(?:用了|用过|用到|生效|调用|没用)/i.test(
        query,
      )
    const canvas = /画布|找不到|没看到|看不见|没看见|没找到|没产出|没出来|在哪|哪里看/.test(query)
    const checking =
      /为什么|怎么没|为啥|哪[里儿]|在哪|有没有|[没不](?:有|在|看到|看见|产出|出来|找到)|找不到|看不见|还在吗|核实|查一下|查下|看一下|进度|完成了?吗|好了?吗|做完|做了没|交付了?吗|执行了?吗|到哪|搞定|什么情况|有结果|现在怎样|怎么样了|状态|弄完/.test(
        query,
      )
    const follow =
      /^(?:确认(?:执行)?|继续|按刚说的继续|确定执行|执行|开工|开始|全新创作执行|重新来吧[，, ]*全新写一遍)[吧。！!]*$/.test(
        query,
      )
    if (skills && !/编剧|剧本|分镜|脚本|视频|这次|刚才|上次|上轮|这轮|创作|稿|任务/.test(query))
      return
    if (!skills && !follow && /股票|股价|上证|知识库|题库|行情|考试|天气|插件市场/.test(query))
      return
    if (
      !follow &&
      canvas &&
      !skills &&
      !/画布|交付|成果|稿|没看到|没产出|没出来|没找到|没看见/.test(query)
    )
      return
    if (
      query.length > 100 ||
      (!skills && !follow && !checking) ||
      (!follow &&
        /帮我(?:写|做|生成)|重新创作|请(?:做|写|生成)|再做|如何|怎么用|删除|移除|取消|不要|先别|总结|说说|列出|推荐|解释|介绍|天气|股价/.test(
          query,
        )) ||
      (!skills &&
        !canvas &&
        !follow &&
        !/进度|完成了?吗|好了?吗|做完|做了没|交付了?吗|执行了?吗|到哪|搞定|结果|怎么样了|任务状态|弄完/.test(
          query,
        ))
    )
      return
    const binding = settings.binding(session)
    const workspace = sessions.workspace(session)
    const project = binding.projectId || binding.canvas?.projectId
    if (!workspace || !project) return
    const rows = db
      .prepare(
        `SELECT summary,json_extract(data,'$.target.canvasId') board,
       json_extract(data,'$.receipt.source.cardId') card,json_extract(data,'$.receipt.source.versionId') version,
       json_extract(data,'$.draft.title') label,json_extract(data,'$.team.roomRevision') room
       FROM bot_job WHERE session=? AND workspace=? AND json_extract(data,'$.target.projectId')=?
       AND json_extract(data,'$.channel') IS NULL AND json_extract(data,'$.platform') IS NULL
       AND (json_type(data,'$.project')='object' OR json_type(data,'$.receipt.source.cardId')='text')
       ORDER BY rowid DESC LIMIT 32`,
      )
      .all(session, workspace, project)
      .filter(
        (r) =>
          r.board &&
          (!binding.canvas || binding.canvas.canvasId === r.board) &&
          (r.room == null || r.room === roomRevision),
      )
    if (!rows.length) return
    if (new Set(rows.map((r) => r.board)).size > 1)
      return { text: '这个项目有多个画布。请在工作区选定要核对的画布。' }
    const jobs = rows.map((r) => ({ ...r, job: JSON.parse(r.summary) }))
    const plans = jobs.filter((r) => r.job.project)
    const current = plans[0]
    if (!current) return
    const j = (current.job = recent(current.summary))
    const previous = plans.filter((r) => r.job.phase === 'completed' && r !== current)
    const latest = j.phase === 'completed'
    if (follow && latest) return
    if (follow && j.phase !== 'review' && !active.has(j.phase) && j.phase !== 'failed') return
    const refs = (r) => r.job.project.steps.flatMap((s) => s.outputs || [])
    const prior = previous
    const old = prior.flatMap(refs)
    let summary
    if (j.phase === 'failed' && j.project.code === 'PLAN_SCOPE' && !j.project.sent)
      summary = '这次计划没通过检查，工作台还没接单。打开对应任务，点「修正并预览计划」。'
    else if (j.phase === 'review')
      summary = j.project.preview
        ? '目前只有计划预览，尚未执行。'
        : '计划正在等你核对。请打开任务查看并确认。'
    else if (latest) summary = '最近一笔计划有交付记录。'
    else summary = '最近一笔计划' + (names[j.phase] || '状态待核实') + '，请打开任务查看进度。'
    const result = { taskRef: j.id, notice: true }
    if (skills) {
      const selected = [current, ...previous].find((r) =>
        r.job.project.steps.some((s) =>
          /编剧/.test(query) ? s.skills?.includes('wtt-video-screenwriter') : s.skills?.length,
        ),
      )
      const list = [...new Set(selected?.job.project.steps.flatMap((s) => s.skills || []) || [])]
      const evidence = list.includes('wtt-video-screenwriter')
        ? '编剧技能（wtt-video-screenwriter）'
        : list.slice(0, 4).join('、')
      result.text =
        (evidence
          ? (selected === current ? '这份计划' : '旧版计划') +
            '选用了' +
            evidence +
            '。我能核实选择记录，无法逐步确认实际使用情况。'
          : '没查到对应的技能记录，无法确认是否使用。') + summary
      return result
    }
    if (!follow || canvas) {
      try {
        const directory = services
          .get('canvas', 'cards')
          .cards({ projectId: project, canvasId: current.board })
        const heads = new Map(directory.map((c) => [c.cardId, c.headVersionId]))
        const describe = (items, label) => {
          const unique = new Map(items.map((o) => [o.cardId, o.versionId]))
          let absent = 0,
            changed = 0
          for (const [id, v] of unique) {
            if (!id || !v) throw Error('缺少版本')
            if (!heads.has(id)) absent++
            else if (heads.get(id) !== v) changed++
          }
          return [
            absent && label + ' ' + absent + ' 张卡不在当前画布上。',
            changed && label + ' ' + changed + ' 张卡的版本已变化。',
            unique.size - absent - changed > 0 &&
              label + ' ' + (unique.size - absent - changed) + ' 张卡仍在画布，版本一致。',
          ]
            .filter(Boolean)
            .join('')
        }
        const live = describe(refs(current), '这份计划的')
        const history = !latest && (canvas || checking) && describe(old, '旧任务的')
        const other = jobs
          .slice(0, jobs.indexOf(current))
          .find((r) => r.card && r.version && heads.get(r.card) === r.version)
        if (history) summary = history + summary
        if (live) summary += live
        if (other && !latest && j.phase === 'failed') {
          summary += /说明|方案|核对/.test(other.label || '')
            ? '后来单独保存的是说明卡，整套新稿还没交付。'
            : '另有单独保存的卡片，和这份计划是两笔任务。'
          result.relatedTask = other.job.id
        }
      } catch {
        summary += '当前无法核实画布上的卡片，请检查工作台连接。'
      }
    }
    return { ...result, text: summary }
  }
  function report(id) {
    const workspace = sessions.workspace(id)
    if (!workspace) return ''
    const binding = settings.binding(id)
    const activeRows = db
      .prepare(
        `SELECT summary FROM bot_job WHERE session=? AND workspace=?
      AND phase IN ('generating','publishing','review')
      AND json_extract(data,'$.channel') IS NULL AND json_extract(data,'$.platform') IS NULL
      AND (json_extract(data,'$.target.projectId') IS NULL OR
        (json_extract(data,'$.target.projectId')=? AND (? IS NULL OR json_extract(data,'$.target.canvasId')=?)))
      ORDER BY updated DESC LIMIT 6`,
      )
      .all(
        id,
        workspace,
        binding.projectId || binding.canvas?.projectId || null,
        binding.canvas?.canvasId || null,
        binding.canvas?.canvasId || null,
      )
      .map((r) => recent(r.summary))
      .filter((j) => active.has(j.phase) || j.phase === 'review')
    return activeRows.length
      ? '以下仅为其他待办，不是本轮执行结果。请勿把历史交付当作本次成果。\n' +
          activeRows.map((j) => [j.id.slice(0, 8), j.kind, names[j.phase]].join(' ')).join('\n')
      : ''
  }
  function close() {
    closed = true
    for (const timer of monitors.values()) clearTimeout(timer)
    monitors.clear()
    for (const id of listeners.keys()) changed(id)
    for (const abort of running.values()) abort.abort()
    for (const id of pauses.keys()) resume(id)
    running.clear()
    onSettled.clear()
  }
  function notifyWhenReady(id, wake) {
    if (wake && running.has(id)) onSettled.set(id, wake)
  }
  // 仅由已校验成员、授权和当前输入的桌面群会话调用，不接收客户端构造的任务。
  function dispatchGroup(session, turn, seq, work, signal) {
    return dispatch(
      session,
      {
        source: { kind: 'user', rpcId: 'group-' + turn },
        content: [{ type: 'text', text: work.goal }],
      },
      signal,
      seq,
      work,
    )
  }
  return {
    run,
    dispatch,
    dispatchGroup,
    delegatedIntent,
    report,
    conversationStatus,
    cards,
    close,
    notifyWhenReady,
    allowsStep,
  }
}
