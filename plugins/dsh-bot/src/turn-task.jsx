import { DeliveryFiles } from './delivery-files.jsx'
import React, { useState } from 'react'
import { Button, MarkdownText } from '@deepseek-ai/dsh-client-ui-primitives'
import { taskPanel } from './routes.mjs'
import { Glyph } from './entry.jsx'

const labels = {
  generating: '生成中',
  publishing: '正在写入',
  review: '预览就绪',
  failed: '需要处理',
  interrupted: '已中断',
  cancelled: '已取消',
  completed: '已交付',
  blocked: '未开始',
}
export function deliveryStatus(job) {
  if (job.chatDelivered) return job.groupOwner ? '已交付到群聊' : '已交付到对话'
  if (job.phase !== 'review') return
  if (job.project?.projects) return '待选项目'
  if (job.project?.boards) return '待选画布'
  if ((job.chatOnly && !job.groupOwner) || job.outputs)
    return job.chatReadOnly || job.readOnly ? '仅预览' : '待确认交付'
}

function TaskProcess({ fold, children }) {
  if (!fold) return children
  return (
    <details className="wt-process">
      <summary>执行过程</summary>
      {children}
    </details>
  )
}
function Step({ done, title, detail, run }) {
  return (
    <button className="wt-step" type="button" disabled={!run} onClick={run}>
      <span data-done={!!done}>{done ? '✓' : '·'}</span>
      <span>
        {title}
        <small>{detail}</small>
      </span>
      {run && <Glyph name="next" size={14} />}
    </button>
  )
}

const kinds = { script: '剧本', storyboard: '分镜', video_prompt: '视频提示词', assets: '资产卡' }
function range(items) {
  const consecutive = items.length > 1 && items.every((n, i) => !i || items[i - 1] === n - 1)
  return '第 ' + (consecutive ? items[0] + '–' + items.at(-1) : items.join('、')) + ' 条'
}

function NumberedProgress({ steps, visit, busy, blocked }) {
  const grouped = Array.from(new Set(steps.map((s) => s.outputKind)))
  return grouped.map((kind) => {
    const list = steps.filter((s) => s.outputKind === kind)
    const done = list.reduce((n, s) => n + (s.verified?.length || 0), 0)
    const all = list.reduce((n, s) => n + s.items.length, 0)
    const pending = list.find((s) => s.state !== 'done')
    return (
      <section key={kind} className="wt-batches" aria-label={kinds[kind]}>
        <div>
          <b>{kinds[kind]}</b>{' '}
          <span>
            已核对 {done}/{all} 条
          </span>
        </div>
        {list.flatMap((s) =>
          s.outputs.map((o) => {
            const items = o.items?.length ? range(o.items) : '核对原稿'
            return (
              <Button
                key={o.versionId}
                variant="outline"
                size="sm"
                disabled={busy || !!blocked}
                aria-label={kinds[kind] + ' · ' + items + ' · V' + o.number}
                title={s.worker + ' · ' + s.title}
                onClick={() => visit(o)}
              >
                {items} · V{o.number}
              </Button>
            )
          }),
        )}
        {pending && !pending.canFill && (
          <small>
            {pending.worker} ·{' '}
            {pending.state === 'working'
              ? '正在创作'
              : pending.state === 'checking'
                ? '核验中'
                : pending.state === 'blocked' || pending.interaction
                  ? '需处理'
                  : '待执行'}{' '}
            · {range(pending.items)}
          </small>
        )}
      </section>
    )
  })
}

const markdownLabels = { code: { copyLabel: '复制代码', copiedLabel: '已复制' }, footnotes: '注释' }
function DelegatedResult({ job, api, sessionId, onPreview }) {
  const [result, setResult] = useState(null)
  const [copied, setCopied] = useState(false)
  const [expanded, expand] = useState(false)
  const [long, measure] = useState(false)
  const body = React.useRef(null)
  const inChat = (job.chatOnly && !job.groupOwner) || !!job.outputs
  React.useLayoutEffect(() => {
    const el = body.current
    if (!inChat || !el || expanded) return
    const check = () => measure(el.scrollHeight > el.clientHeight + 1)
    check()
    const observer = new ResizeObserver(check)
    observer.observe(el)
    return () => observer.disconnect()
  }, [inChat, result, expanded])
  React.useEffect(() => {
    const abort = new AbortController()
    onPreview?.(null)
    const read = () =>
      api('job', { sessionId, id: job.id }, abort.signal)
        .then((detail) => {
          if (abort.signal.aborted) return
          setResult(detail.blocked ? { error: detail.blocked } : detail.draft)
          if (
            detail.phase === 'review' &&
            !detail.blocked &&
            !detail.readOnly &&
            !detail.chatReadOnly &&
            detail.draft?.markdown
          )
            onPreview?.(detail.revision)
        })
        .catch((e) => {
          if (!abort.signal.aborted) setResult({ error: e.message })
        })
    read()
    return () => abort.abort()
  }, [api, sessionId, job.id, job.revision, onPreview])
  if (result?.error) return <p role="alert">{result.error}</p>
  if (!result?.markdown) return null
  return (
    <section className="wt-result" data-chat={inChat || undefined} aria-label="委托成果">
      <div ref={body} className={inChat && !expanded ? 'wt-text-preview' : undefined}>
        <MarkdownText
          labels={markdownLabels}
          streaming={false}
          omitHtml
          text={result.markdown.replace(/!\[/g, '[')}
        />
      </div>
      <DeliveryFiles files={result.files} />
      <div className={inChat ? 'wt-actions' : undefined}>
        {inChat && (long || expanded) && (
          <Button
            size="sm"
            variant="outline"
            aria-expanded={expanded}
            onClick={() => expand(!expanded)}
          >
            {expanded ? '收起全文' : '展开全文'}
          </Button>
        )}
        <Button
          size="sm"
          variant="outline"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(result.markdown)
              setCopied('已复制')
            } catch {
              setCopied('复制失败，请选中正文复制')
            }
          }}
        >
          {copied || '复制全文'}
        </Button>
      </div>
    </section>
  )
}
export function TurnTask({ job, open, api, sessionId, reload }) {
  const [error, fail] = useState('')
  const [busy, lock] = useState(false)
  const [previewRevision, ready] = useState(null)
  const owner = job.groupOwner || '小瓦'
  const chatOnly = (job.chatOnly && !job.groupOwner) || !!job.outputs
  function refresh() {
    window.dispatchEvent(new CustomEvent('wtt-task-updated', { detail: { sessionId, id: job.id } }))
    return reload()
  }
  if (job.clarification)
    return (
      <article className="wt-turn-task" aria-label={owner + '任务进度'}>
        <b>{owner}</b>
        <p>{job.error}</p>
        {job.resumeText && (
          <div className="wt-actions">
            <Button
              variant="primary"
              disabled={busy}
              onClick={async () => {
                if (busy) return
                lock(true)
                fail('')
                try {
                  await api('brief.resume', { sessionId, id: job.id, confirmed: true })
                  await refresh()
                } catch (e) {
                  fail(e.message)
                } finally {
                  lock(false)
                }
              }}
            >
              {busy ? '正在接续' : '在对话中继续创作'}
            </Button>
            {error && <span role="alert">{error}</span>}
          </div>
        )}
      </article>
    )
  if (job.project)
    return (
      <ProjectCard
        job={job}
        open={open}
        call={(action, data) => api(action, { ...data, sessionId })}
        reload={refresh}
      />
    )
  const { child, follow, phase } = job
  const done = phase === 'completed'
  const target = child || job
  const label = job.outputs
    ? job.delegated === 'outline'
      ? '课程资料'
      : '图文稿'
    : job.delegated === 'outline'
      ? '大纲'
      : job.kind === 'writer'
        ? '文稿'
        : '课件'
  const showResult =
    (job.delegated || job.chatDelivered || chatOnly) &&
    job.kind === 'writer' &&
    (done || phase === 'review')
  const details = (item) => open(taskPanel, { view: 'history', jobId: item.id })
  async function change(action) {
    if (busy) return
    lock(true)
    fail('')
    try {
      await api(action, {
        sessionId,
        id: job.id,
        ...(['approve', 'retry'].includes(action) && { revision: job.revision, confirmed: true }),
      })
      await refresh()
    } catch (e) {
      fail(e.message)
    } finally {
      lock(false)
    }
  }
  async function visit() {
    lock(true)
    fail('')
    try {
      const result = await api('job', { id: job.id, sessionId })
      if (!result.receipt?.source || result.blocked)
        throw Error(result.blocked || '无法核实原始交付，请打开任务记录')
      open('wtt-creation-workbench', result.receipt.source)
    } catch (e) {
      fail(e.message)
    } finally {
      lock(false)
    }
  }
  const problem = error || target.error || follow?.error
  return (
    <article className="wt-turn-task" aria-label={owner + '任务进度'} data-state={target.phase}>
      <div className="wt-plan-heading">
        <b>
          {job.groupOwner
            ? owner + ' · ' + (follow ? '课件与练习' : (job.amended ? '修订' : '') + label)
            : phase === 'blocked'
              ? '小瓦'
              : follow
                ? '课件与练习'
                : job.delegated || chatOnly
                  ? '小瓦 · ' + (job.amended ? '修订' : '') + label
                  : label + '制作'}
        </b>
        <span role="status">
          {deliveryStatus(job) ||
            (job.paused
              ? '已请求暂停，当前步骤结束后生效'
              : done && follow && !child
                ? job.busy
                  ? '正在交接'
                  : '待接续'
                : child?.phase === 'review'
                  ? '待确认入库'
                  : labels[target.phase])}
        </span>
      </div>
      {job.outputs && !done && phase !== 'cancelled' && (
        <small>
          {job.outputs.filter((s) => s.done).length} / {job.outputs.length} · {job.step}
        </small>
      )}
      {job.diagnosis && <small>{job.diagnosis}</small>}
      {job.groupOwner && !showResult && job.outputTitle && <strong>{job.outputTitle}</strong>}
      {showResult && (
        <DelegatedResult
          job={job}
          api={api}
          sessionId={sessionId}
          onPreview={chatOnly && phase === 'review' ? ready : undefined}
        />
      )}
      {job.memoryIssue && <small role="alert">{job.memoryIssue}</small>}
      {phase !== 'blocked' && (
        <TaskProcess fold={job.groupOwner || chatOnly}>
          {job.checklist?.map((name) => (
            <Step
              key={name}
              done={done || phase === 'review'}
              title={name}
              run={() => details(job)}
            />
          ))}
          {job.outputs?.map((s) => (
            <Step key={s.label} done={s.done} title={s.label} run={() => details(job)} />
          ))}
          {!!job.rounds?.length && (
            <small>
              {job.rounds.length} / 8 轮 · {job.checked ? '内容核验通过' : job.rounds.at(-1)}
            </small>
          )}
          {(job.groupOwner || chatOnly) && !!job.usedSkills?.length && (
            <small>已加载技能 · {job.usedSkills.join('、')}</small>
          )}
          {job.library && (
            <Step
              done={job.sources > 0}
              title="查找资料"
              detail={job.sources ? job.sources + ' 条依据 · 知识库' : '仅检索已授权资料'}
              run={() => details(job)}
            />
          )}
          {job.stock && (
            <Step
              done={done || job.pendingWrite}
              title="读取行情"
              detail={job.stock + ' · 股票分析'}
              run={() => details(job)}
            />
          )}
          {job.stages.map((s) => (
            <Step
              key={s.step}
              title={s.step}
              done={s.done}
              detail={s.name || '等待分工'}
              run={() => details(job)}
            />
          ))}
          <Step
            done={done || job.phase === 'review'}
            title={
              job.chatDelivered
                ? '完成' + label
                : showResult
                  ? chatOnly
                    ? '正文预览'
                    : done
                      ? '已核对并新建画布卡片'
                      : '正文已就绪，未写入画布'
                  : '制作' + label + (job.pageCount ? ' · ' + job.pageCount + ' 页' : '')
            }
            detail={[
              job.botName,
              done ? job.number && 'V' + job.number : job.step,
              !job.chatDelivered &&
                !chatOnly &&
                (job.destination || (phase === 'review' && '仅生成预览')),
            ]
              .filter(Boolean)
              .join(' · ')}
            run={() => details(job)}
          />
          {job.ownerApproved && (
            <Step done title="验收通过" detail={job.groupOwner} run={() => details(job)} />
          )}
          {follow && (
            <Step
              done={child?.phase === 'review' || child?.phase === 'completed'}
              title={'按课件出题 · ' + follow.count + ' 题'}
              detail={
                child
                  ? ['命题助手', 'V' + child.number, follow.course, child.step]
                      .filter(Boolean)
                      .join(' · ')
                  : done
                    ? '采用已交付的课件版本'
                    : '等待课件写入画布，取得原文版本'
              }
              run={child ? () => details(child) : undefined}
            />
          )}
          {!job.chatDelivered && !chatOnly && (
            <details className="wt-reason">
              <summary>选用依据</summary>
              {job.library && <p>只查课件机器人已授权的资料库，引用可在课件详情中核对。</p>}
              {job.stock && <p>使用当前选择的本地行情快照。交易日与周期见任务详情。</p>}
              <p>
                {job.kind === 'lesson' ? '工作台生成可编辑 PPT。' : '工作台接收文稿。'}
                {job.auto ? '按当前项目已有授权新建画布卡片。' : '确认交付前，内容留在预览。'}
              </p>
              {job.follow && <p>命题助手只读已交付的课件版本，入库前可逐题查看原文。</p>}
            </details>
          )}
        </TaskProcess>
      )}
      {problem && <p role="alert">{problem}</p>}
      <div className="wt-step-actions">
        {phase === 'blocked' ? (
          job.clarification ? null : (
            <Button size="sm" onClick={() => open(taskPanel, { view: 'manage' })}>
              机器人管理
            </Button>
          )
        ) : (
          <>
            {phase === 'failed' && (job.resumeFiles || job.remoteRepair) && (
              <Button size="sm" variant="primary" disabled={busy} onClick={() => change('retry')}>
                {job.resumeFiles ? '继续制作附件' : '确认用量并返修一次'}
              </Button>
            )}
            {phase === 'generating' && (
              <Button
                size="sm"
                disabled={busy}
                onClick={() => change(job.paused ? 'resume' : 'pause')}
              >
                {job.paused ? '继续' : '暂停后续步骤'}
              </Button>
            )}
            {chatOnly &&
              phase === 'review' &&
              !job.chatReadOnly &&
              !job.readOnly &&
              !job.blocked && (
                <Button
                  size="sm"
                  variant="primary"
                  disabled={busy || previewRevision !== job.revision}
                  onClick={() => change('approve')}
                >
                  确认交付到对话
                </Button>
              )}
            {done && !job.chatDelivered && (
              <Button size="sm" disabled={busy} onClick={visit}>
                在画布中查看
              </Button>
            )}
            <Button size="sm" variant="outline" onClick={() => details(target)}>
              {child
                ? child.phase === 'completed'
                  ? '查看试卷'
                  : child.phase === 'review'
                    ? '查看题目'
                    : '命题进度'
                : done && follow && !job.busy
                  ? '查看课件与出题选项'
                  : phase === 'review' && !chatOnly
                    ? '查看预览'
                    : job.busy
                      ? '进度与取消'
                      : '任务详情'}
            </Button>
          </>
        )}
      </div>
    </article>
  )
}

function PlanProblem({ job, back, busy, error, open, retry }) {
  const [note, setNote] = useState(job.supplement || '')
  const step = job.error?.match(/^第 ?\d+ ?步/)?.[0]
  const legacy = job.error?.includes('未委托的重写、媒体或外部操作')
  const scope = job.project.required?.join('、')
  const [goal, background] = (job.goal || '').split(/\n同群题材背景（[^\n]*）\n/)
  return (
    <article
      className="wt-turn-task wt-plan-problem"
      aria-label={(job.groupOwner || '小瓦') + '任务进度'}
      data-state={back ? undefined : 'failed'}
    >
      <div className="wt-plan-heading">
        <b>
          {job.groupOwner && job.groupOwner + ' · '}
          {step ? step + '超出委托范围' : '计划需要调整'}
        </b>
        <span role="status">画布未改动</span>
      </div>
      <small>{job.destination}</small>
      {back && !job.blocked && (
        <>
          <h4>原始委托</h4>
          <p>{goal}</p>
          {background && (
            <details>
              <summary>本次引用的群聊背景</summary>
              <p>{background}</p>
            </details>
          )}
          {scope && <small>交付内容 · {scope}</small>}
        </>
      )}
      <p>
        {legacy
          ? back
            ? '旧任务未保留这一步的原文。系统当时判定可能涉及重写、制作素材或外部操作，无法确认具体是哪一项。'
            : '工作台尚未接单。可按原要求修正，或点「查看原因」补充要求。'
          : job.error}
      </p>
      {!job.blocked && (
        <>
          {back && (
            <label>
              补充要求（可选）
              <textarea
                rows={3}
                maxLength={500}
                value={note}
                disabled={busy}
                placeholder="例如，分镜只引用本轮剧本，视频只写提示词"
                onChange={(e) => setNote(e.target.value)}
              />
            </label>
          )}
          <small>
            {job.project.preview
              ? '仅生成计划预览，不会执行。'
              : '先看修正后的计划，确认后再执行。'}
          </small>
        </>
      )}
      {(error || job.blocked) && <p role="alert">{error || job.blocked}</p>}
      <div className="wt-step-actions">
        {!job.blocked && (
          <Button
            size="sm"
            variant="primary"
            disabled={busy}
            onClick={() => retry(back ? note : undefined)}
          >
            修正并预览计划
          </Button>
        )}
        {back ? (
          <Button size="sm" onClick={back}>
            返回任务记录
          </Button>
        ) : (
          <Button
            size="sm"
            variant="outline"
            onClick={() => open(taskPanel, { view: 'history', jobId: job.id })}
          >
            查看原因
          </Button>
        )}
      </div>
    </article>
  )
}

export function ProjectCard({ job, open, call, reload, back }) {
  const [error, fail] = useState('')
  const [busy, lock] = useState(false)
  const [stop, ask] = useState(false)
  const { project, id, revision, phase } = job
  const numbered =
    !back &&
    phase !== 'review' &&
    project.steps.length >= 3 &&
    project.steps.every((s) => kinds[s.outputKind] && s.items?.length)
  const fold = job.groupOwner && !back
  // 确认前要能看清计划，已交付的原稿链接和需手动处理的步骤也留在卡面。
  const inProcess = (step) =>
    fold &&
    !numbered &&
    phase !== 'review' &&
    !step.outputs.length &&
    !step.interaction &&
    !step.canFill &&
    step.state !== 'blocked'
  const paused = project.state === 'paused'
  async function doAction(action, output, sourceJob, supplement) {
    if (busy) return
    lock(true)
    fail('')
    try {
      const current = await call(action, {
        id,
        revision,
        confirmed: true,
        ...(sourceJob && { sourceJob }),
        ...(supplement !== undefined && { supplement }),
        ...(action === 'project.canvas' && output),
      })
      if (action === 'job') {
        if (current.blocked || !current.target) throw Error(current.blocked || '请核对目标画布')
        const found =
          output &&
          current.project.steps
            .flatMap((s) => s.outputs)
            .concat(current.project.inputs || [])
            .find((o) => o.cardId === output.cardId && o.versionId === output.versionId)
        if (output && !found) throw Error('成果版本已变化，请刷新')
        open('wtt-creation-workbench', { ...current.target, ...found })
      } else await reload()
    } catch (e) {
      fail(e.message)
    } finally {
      lock(false)
      ask(false)
    }
  }
  if (project.canReplan && project.code === 'PLAN_SCOPE')
    return (
      <PlanProblem
        key={id}
        job={job}
        back={back}
        open={open}
        busy={busy}
        error={error}
        retry={(value) => doAction('project.replan', undefined, undefined, value)}
      />
    )
  return (
    <article
      className="wt-turn-task"
      aria-label={(job.groupOwner || '小瓦') + '任务进度'}
      data-state={back ? undefined : phase}
    >
      <div className="wt-plan-heading">
        <b>
          {job.groupOwner && job.groupOwner + ' · '}
          {project.title || (job.groupOwner ? '创作工作台' : '小小瓦 · 创作工作台')}
        </b>
        <span role="status" data-state={back ? phase : undefined}>
          {deliveryStatus(job) ||
            (paused
              ? '已暂停'
              : phase === 'review'
                ? project.choices
                  ? '待选原稿'
                  : '计划预览'
                : phase === 'generating'
                  ? project.steps.some((s) => s.state === 'blocked' || s.interaction)
                    ? '待处理'
                    : project.state
                      ? '已接单'
                      : project.sent
                        ? '等待接单'
                        : '已登记'
                  : labels[phase])}
        </span>
      </div>
      <small>
        {[job.destination, job.step, job.sources > 0 && '已检索 ' + job.sources + ' 条资料']
          .filter(Boolean)
          .join(' · ')}
      </small>
      {back && job.supplement && <p>补充要求 · {job.supplement}</p>}
      {project.boards && !job.blocked && phase === 'review' && (
        <div
          className="wt-step-actions wt-target-list"
          role="group"
          aria-label={project.projects ? '选择本次交付项目' : '选择本次交付画布'}
        >
          {(project.projects || project.boards).map((item, i) => (
            <Button
              key={item.id}
              variant="outline"
              disabled={busy}
              size="sm"
              onClick={() =>
                doAction(
                  'project.canvas',
                  project.projects ? { projectId: item.id } : { canvasId: item.id },
                )
              }
            >
              {project.projects && <Glyph name="folder" />}
              {project.projects ? item.name || '项目 ' + (i + 1) : item.title || '画布 ' + (i + 1)}
            </Button>
          ))}
          {!(project.projects || project.boards).length && (
            <Button
              size="sm"
              variant="outline"
              disabled={busy}
              onClick={() => {
                try {
                  open(
                    'wtt-creation-workbench',
                    project.projectId ? { projectId: project.projectId } : undefined,
                  )
                } catch (e) {
                  fail(e.message)
                }
              }}
            >
              打开工作台
            </Button>
          )}
          {project.canChangeProject && (
            <Button
              size="sm"
              disabled={busy}
              onClick={() => doAction('project.canvas', { projectId: '' })}
            >
              换项目
            </Button>
          )}
          <Button size="sm" disabled={busy} onClick={() => doAction('project.canvas')}>
            {project.projects ? '刷新项目' : '刷新画布'}
          </Button>
        </div>
      )}
      {project.choices && !job.blocked && phase === 'review' && (
        <div className="wt-step-actions" role="group" aria-label="选择剧本版本">
          {project.choices.map((choice, i) => (
            <Button
              key={choice.jobId}
              disabled={busy}
              size="sm"
              onClick={() => doAction('project.select', null, choice.jobId)}
            >
              第 {i + 1} 套 · {new Date(choice.updated).toLocaleString()} · {choice.count} 条
              {' · V' + choice.versions.join('/V')}
              {choice.stale ? '（有新版）' : ''}
            </Button>
          ))}
        </div>
      )}
      <TaskProcess fold={fold}>
        {(back || job.groupOwner) && (
          <p>
            {job.groupOwner || '小瓦'} · {project.lead} · 小小瓦
          </p>
        )}
        {!!job.usedSkills?.length && <small>规划已加载 · {job.usedSkills.join('、')}</small>}
        {fold &&
          project.steps
            .filter(inProcess)
            .map((step, index) => (
              <Step
                key={step.stepId || index}
                done={step.state === 'done'}
                title={step.title}
                detail={[
                  step.worker,
                  step.state === 'working' ? '执行中' : step.state === 'checking' ? '验收中' : null,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              />
            ))}
        {(project.inputs?.length > 0 || project.model) && !job.blocked && (
          <details>
            <summary>
              {[
                project.inputs?.length && '沿用 ' + project.inputs.length + ' 张原稿',
                project.model && '规划模型 ' + project.model,
              ]
                .filter(Boolean)
                .join(' · ')}
            </summary>
            {project.inputs?.map((r) => (
              <Step
                key={r.versionId}
                done
                title={'剧本 · 第 ' + r.items.join('、') + ' 条'}
                detail={'V' + r.number}
                run={() => doAction('job', r)}
              />
            ))}
            {project.steps.map((s, i) => (
              <React.Fragment key={i}>
                <small>
                  第 {i + 1} 步 ·{' '}
                  {[
                    s.worker,
                    s.items?.length && range(s.items),
                    s.model?.model && '指定 ' + s.model.model,
                    s.skills?.length && '所选技能 ' + s.skills.join('、'),
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </small>
                {(numbered || inProcess(s)) && !!s.skipped?.length && (
                  <small>未使用的技能 · {s.skipped.join('、')}</small>
                )}
                {s.executions?.map((e) => (
                  <small key={e.taskId}>
                    {[
                      e.models?.length &&
                        '实际模型 ' + e.models.map((m) => m.provider + '/' + m.model).join('、'),
                      e.loaded?.length && '已加载 ' + e.loaded.join('、'),
                      e.returned?.length && '工具已返回 ' + e.returned.join('、'),
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </small>
                ))}
              </React.Fragment>
            ))}
          </details>
        )}
        {!!job.quotes?.length && (
          <details>
            <summary>已核对的资料摘录</summary>
            {job.quotes.map((quote, i) => (
              <p key={i}>{quote}</p>
            ))}
          </details>
        )}
      </TaskProcess>
      {numbered ? (
        <NumberedProgress
          steps={project.steps}
          blocked={job.blocked}
          busy={busy}
          visit={(o) => doAction('job', o)}
        />
      ) : (
        project.steps.map(
          (s, i) =>
            !inProcess(s) && (
              <React.Fragment key={i}>
                <Step
                  done={s.state === 'done'}
                  title={s.title + (s.items?.length ? ' · 第 ' + s.items.join('、') + ' 条' : '')}
                  detail={[
                    s.worker,
                    s.verified?.length && '已核 ' + s.verified.length + '/' + s.items.length,
                    s.outputs[0]?.items?.length > 0 &&
                      s.outputs.length > 1 &&
                      '第 ' + s.outputs[0].items.join('、') + ' 条',
                    s.interaction
                      ? '待处理'
                      : s.state === 'working'
                        ? '执行中'
                        : s.state === 'blocked'
                          ? '需处理'
                          : s.state === 'checking'
                            ? '验收中'
                            : s.outputs.length
                              ? 'V' + s.outputs[0].number
                              : '待执行',
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                  run={s.outputs.length ? () => doAction('job', s.outputs[0]) : undefined}
                />
                {s.outputs.slice(1).map((o, n) => (
                  <Button key={o.versionId} size="sm" onClick={() => doAction('job', o)}>
                    {o.items?.length ? '第 ' + o.items.join('、') + ' 条' : '成果 ' + (n + 2)} · V
                    {o.number}
                  </Button>
                ))}
                {!!s.skipped?.length && <small>未使用的技能 · {s.skipped.join('、')}</small>}
                {job.instructions?.[i] && (
                  <details>
                    <summary>步骤要求</summary>
                    <p>{job.instructions[i]}</p>
                  </details>
                )}
              </React.Fragment>
            ),
        )
      )}
      {(error || job.blocked || job.error) && (
        <p role="alert">{error || job.blocked || job.error}</p>
      )}
      <div className="wt-step-actions">
        {project.canReplan && !job.blocked && (
          <Button size="sm" disabled={busy} onClick={() => doAction('project.replan')}>
            重新规划一次
          </Button>
        )}
        {project.canResubmit && !job.blocked && (
          <Button size="sm" disabled={busy} onClick={() => doAction('project.resubmit')}>
            按原计划再提交
          </Button>
        )}
        {project.sent && phase === 'failed' && !job.blocked && (
          <Button size="sm" disabled={busy} onClick={() => doAction('project.check')}>
            核对原任务
          </Button>
        )}
        {phase === 'generating' &&
          !job.blocked &&
          project.state === 'running' &&
          project.steps
            .filter((s) => s.canFill)
            .map((s) => (
              <Button
                key={s.stepId}
                size="sm"
                disabled={busy}
                onClick={() => doAction('project.fill')}
              >
                仅补第 {s.missing.join('、')} 条
              </Button>
            ))}
        {!project.sent && (phase === 'review' || phase === 'generating') && (
          <Button size="sm" disabled={busy} onClick={() => doAction('cancel')}>
            取消委托
          </Button>
        )}
        {project.canApprove && !job.blocked && (
          <Button
            size="sm"
            variant={project.corrected ? 'primary' : 'outline'}
            disabled={busy}
            onClick={() => doAction('approve')}
          >
            确认执行计划
          </Button>
        )}
        {project.sent &&
          phase === 'generating' &&
          project.state &&
          project.state !== 'stopping' && (
            <>
              <Button
                size="sm"
                disabled={busy}
                onClick={() => doAction(paused ? 'resume' : 'pause')}
              >
                {paused ? '继续' : '暂停后续步骤'}
              </Button>
              {stop ? (
                <>
                  <Button size="sm" disabled={busy} onClick={() => doAction('cancel')}>
                    确认停止
                  </Button>
                  <Button size="sm" onClick={() => ask(false)}>
                    返回
                  </Button>
                </>
              ) : (
                <Button size="sm" onClick={() => ask(true)}>
                  停止
                </Button>
              )}
            </>
          )}
        {project.sent && project.state && (
          <Button size="sm" disabled={busy} onClick={() => doAction('job')}>
            在画布中查看
          </Button>
        )}
        {back ? (
          <Button size="sm" onClick={back}>
            返回任务记录
          </Button>
        ) : (
          <Button
            size="sm"
            variant="outline"
            onClick={() => open(taskPanel, { view: 'history', jobId: id })}
          >
            {phase === 'review' && project.corrected ? '查看完整计划' : '任务详情'}
          </Button>
        )}
      </div>
    </article>
  )
}
