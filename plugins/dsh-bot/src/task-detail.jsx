import { DeliveryFiles } from './delivery-files.jsx'
import { ProjectCard, deliveryStatus } from './turn-task.jsx'
import React, { useState } from 'react'
import { Btn, Block, Toggle, ErrorText, Source, modelLabel, labelFor } from './task-common.jsx'
import { Input } from './task-common.jsx'
import { templates } from './profiles.mjs'

const states = {
  generating: '生成中',
  review: '待确认',
  publishing: '写入中',
  completed: '已交付',
  failed: '失败',
  interrupted: '已中断',
  cancelled: '已取消',
}
function statusLabel(job) {
  if (job.groupOwner && job.clarification) return '待补充'
  return deliveryStatus(job) || states[job.phase]
}
const when = new Intl.DateTimeFormat('zh-CN', {
  month: 'numeric',
  day: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
})
export function History({ rows, showJob, onNew }) {
  const [query, filter] = useState('')
  const list = rows?.filter((j) =>
    [j.title, j.groupOwner, j.botName, statusLabel(j), j.number && 'V' + j.number]
      .filter(Boolean)
      .join(' ')
      .toLowerCase()
      .includes(query.trim().toLowerCase()),
  )
  const attention = (j) => ['review', 'interrupted', 'failed'].includes(j.phase)
  return (
    <Block title="会话任务" action={<Btn run={() => onNew({})}>新任务</Btn>}>
      {(rows?.length > 5 || query) && (
        <Input
          type="search"
          placeholder="搜索任务、机器人或版本"
          aria-label="搜索任务"
          value={query}
          onChange={(e) => filter(e.target.value)}
        />
      )}
      {!rows && <small role="status">读取中…</small>}
      {rows?.length === 0 ? <p>本次对话还没有任务</p> : list?.length === 0 && <p>没有匹配的任务</p>}
      <div className="wb-records">
        {list
          ?.sort((a, b) => Number(attention(b)) - Number(attention(a)))
          .map((j) => (
            <button type="button" className="wb-history" key={j.id} onClick={() => showJob(j.id)}>
              <span className="wb-row">
                <strong>{j.title}</strong>
                <span data-state={j.phase}>{statusLabel(j)}</span>
              </span>
              <small>
                {[
                  j.groupOwner && j.groupOwner !== j.botName && j.groupOwner + '统筹',
                  j.botName,
                  j.number && 'V' + j.number,
                  j.kind === 'exam' && j.count && j.count + ' 题',
                  j.kind === 'lesson' && j.pageCount && j.pageCount + ' 页',
                  when.format(j.updated),
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </small>
            </button>
          ))}
      </div>
    </Block>
  )
}

function CopyText({ text }) {
  const [result, set] = useState('')
  return (
    <div className="wb-actions">
      <Btn
        run={async () => {
          try {
            await navigator.clipboard.writeText(text)
            set('已复制')
          } catch {
            set('复制受限，可选中正文手动复制')
          }
        }}
      >
        复制正文
      </Btn>
      <small role="status">{result}</small>
    </div>
  )
}

function Citations({ refs, job, jump }) {
  return refs.map((r, i) => {
    const row = job.evidence.find((e) => e.id === r.id)
    function open() {
      if (row.lib)
        jump('wtt-knowledge', {
          workspace: job.workspace,
          lib: row.lib,
          path: row.path,
          hash: row.hash,
        })
      else if (row.id === 'S1') jump('wtt-wanalysis', job.stock)
      else jump('wtt-creation-workbench', job.source)
    }
    return (
      <blockquote key={i}>
        <p>「{r.quote}」</p>
        <button type="button" className="wb-link" onClick={open}>
          {row?.library && row.library + ' / '}
          {r.label} · {r.hash?.slice?.(0, 8)}
        </button>
      </blockquote>
    )
  })
}
function Preview({ job, jump, page, showJob }) {
  const { draft } = job
  if (draft.kind === 'writer')
    return (
      <div className="wb-stack">
        <div className="wb-paper">{draft.markdown}</div>
        <DeliveryFiles files={draft.files} />
        <CopyText text={draft.markdown} />
        <Citations refs={draft.refs} job={job} jump={jump} />
      </div>
    )
  if (draft.kind === 'lesson')
    return (
      <>
        {page && page > draft.pages.length && (
          <ErrorText>该课件只有 {draft.pages.length} 页</ErrorText>
        )}
        {draft.pages.map((p, i) => (
          <article
            key={i}
            className="wb-result"
            data-page={i + 1}
            hidden={!!page && page !== i + 1}
          >
            <small>
              第 {i + 1} 页 · {{ list: '要点', compare: '对照', steps: '步骤' }[p.layout]}
            </small>
            <h3>{p.title}</h3>
            <p>{p.lead}</p>
            <ul>
              {p.points.map((point, k) => (
                <li key={k}>{point}</li>
              ))}
            </ul>
            <Citations job={job} refs={p.refs} jump={jump} />
            {page && !p.refs.length && <small>这页没有标注出处</small>}
            {p.notes && (
              <details>
                <summary>讲师备注</summary>
                <p>{p.notes}</p>
              </details>
            )}
          </article>
        ))}
      </>
    )
  return draft.questions.map((q, i) => (
    <article key={i} className="wb-result" data-question={i + 1}>
      <strong>
        {i + 1} · {q.stem}
      </strong>
      {q.options.map((s, k) => (
        <div key={k}>
          {String.fromCharCode(65 + k)}. {s}
        </div>
      ))}
      <b>答案　{q.answer.map((n) => String.fromCharCode(65 + n)).join('、')}</b>
      <p>{q.explanation}</p>
      <blockquote>
        「{q.quote}」
        <small>
          {job.parentId && job.source.type === 'pptx' && /^第 (\d+) 页/.test(q.source.title) ? (
            <Btn run={() => showJob(job.parentId, Number(q.source.title.match(/^第 (\d+) 页/)[1]))}>
              {q.source.title} · V{job.source.number}
            </Btn>
          ) : (
            q.source.title + ' · V' + job.source.number
          )}
        </small>
      </blockquote>
    </article>
  ))
}

export function Detail({
  job,
  page,
  call,
  showJob,
  update,
  busy,
  perform,
  back,
  onNew,
  jump,
  data,
}) {
  const [agreed, set] = useState(null)
  const [stop, confirm] = useState(false)
  if (!job) return <p>正在读取任务…</p>
  if (job.project)
    return (
      <ProjectCard
        job={job}
        open={jump}
        call={call}
        back={back}
        reload={() => update(job.id, () => call('job', { id: job.id }))}
      />
    )
  const { id, revision, phase, kind, draft, receipt, headVersionId: head, source, options } = job
  const exam = kind === 'exam',
    lesson = kind === 'lesson',
    done = phase === 'completed'
  const chatOnly = (job.chatOnly && !job.groupOwner) || !!job.outputs
  const readOnly = job.readOnly || (chatOnly && job.chatReadOnly)
  const fresh = source && head && head !== source.versionId
  const post = (action) =>
    perform(async () => {
      await update(id, () =>
        call(action, { id, revision, confirmed: true, acceptedHead: agreed, returnDetail: true }),
      )
    })
  const bot = data.profiles.find((p) => p.id === job.botId)
  const link = receipt?.source
  const deliver = chatOnly
    ? '确认交付到对话'
    : exam
      ? '确认入库 ' + job.count + ' 题'
      : job.revise
        ? '确认追加版本'
        : '确认写入画布'
  const writing = phase === 'publishing'
  return (
    <>
      <div className="wb-row">
        <Btn quiet run={back}>
          ‹ 任务列表
        </Btn>
        <span role="status" data-state={phase}>
          {statusLabel(job)}
        </span>
      </div>
      <Block title={draft?.title || job.goal}>
        <p className="wb-meta">
          {[job.groupOwner, job.delegator?.name, job.botName]
            .filter((n, i, a) => n && a.indexOf(n) === i)
            .join(' → ')}
          {lesson ? ' · ' + job.pageCount + ' 页' : exam ? ' · ' + job.count + ' 题' : ''}
          {job.preview?.editable && !done ? ' · 已核验可编辑 PPTX' : ''}
        </p>
        {!chatOnly && !job.chatDelivered && !(job.groupOwner && job.clarification) && (
          <p>
            {job.target ? job.target.projectName + ' / ' + job.target.title : '预览 · 尚未指定画布'}
            {exam ? ' → ' + job.course.name : ''}
          </p>
        )}
        {source && <Source source={source} jump={jump} examJobId={done && exam ? id : null} />}
        {!!job.skippedSkills?.length && (
          <small role="status">
            {job.skillIssue || '技能不可用或超出限制'} · 未加载 {job.skippedSkills.join('、')}
          </small>
        )}
        <details className="wb-info">
          <summary>任务详情</summary>
          <div className="wb-stack">
            {draft && <p>{job.goal}</p>}
            <small>
              {modelLabel(job.route)} · 第 {job.attempt} 次 · {id.slice(0, 8)}
            </small>
            {job.dispatch?.steps
              .filter((s) => s.decision)
              .map((s) => (
                <small key={s.step}>负责人答复 · {s.decision}</small>
              ))}
            {job.outputs?.map((s) => (
              <div key={s.label}>
                {s.done ? '✓' : '·'} {s.label}
              </div>
            ))}
            {!!job.rounds?.length && (
              <ol>
                {job.rounds.map((label, i) => (
                  <li key={i}>{label}</li>
                ))}
              </ol>
            )}
            {!!job.usedSkills?.length && <small>已加载技能 · {job.usedSkills.join('、')}</small>}
            {lesson && (
              <small>
                {labelFor(templates, options.template)} · 可编辑
                {options.notes ? ' · 含讲师备注' : ''}
              </small>
            )}
            {exam && <small>{options.singleOnly ? '单选' : '按比例混合'} · 逐题引用</small>}
            {job.parentId && (
              <button type="button" className="wb-link" onClick={() => showJob(job.parentId)}>
                查看上游任务
              </button>
            )}
          </div>
        </details>
        {job.dispatch?.selection && (
          <small>
            {job.botName} · {job.dispatch.selection}
          </small>
        )}
        {job.dispatch?.steps.length > 0 && (
          <section className="wb-steps" aria-label={(job.groupOwner || '小瓦') + '分工'}>
            <strong>
              {job.groupOwner || '小瓦'}分工 ·{' '}
              {chatOnly && done
                ? '交付到对话'
                : job.chatDelivered ||
                    job.dispatch.automatic ||
                    (!done && phase === 'generating' && job.dispatch.auto)
                  ? '自动交付'
                  : done
                    ? '确认交付'
                    : '生成预览'}
            </strong>
            {job.dispatch.steps.map((s, i) => (
              <details key={i}>
                <summary>
                  {s.output ? '✓ ' : ''}
                  {i + 1}. {s.step} · {s.name}
                  {s.origin === '工作台' ? '（工作台）' : ''}
                </summary>
                <div>{s.output?.replace(/^# [^\n]+\n\n/, '') || '暂无成果'}</div>
                {s.model && (
                  <small>
                    {[
                      s.model,
                      s.loaded?.length && '已加载 ' + s.loaded.join('、'),
                      s.attempt > 1 && '第 ' + s.attempt + ' 次',
                      s.parentStep && '转自 ' + s.parentStep,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </small>
                )}
                {s.review && (
                  <p>
                    {s.review.by} · {s.review.reason}
                  </p>
                )}
              </details>
            ))}
            <div>
              {draft ? '✓ ' : ''}
              {job.dispatch.steps.length + 1}. {lesson ? '制作课件' : '完成文稿'} · {job.botName}
            </div>
          </section>
        )}
        {job.stock && (
          <small>
            {job.stock.name} · {job.stock.symbol} · {options.period === 'daily' ? '日线' : '周线'}
          </small>
        )}
        {(phase === 'generating' || writing) && (
          <div role="status" className="wb-working">
            <progress aria-label={job.step} />
            {job.step}
          </div>
        )}
        {phase === 'interrupted' && <small>{job.step}</small>}
        {job.market && (
          <small>
            本机归档 · 截至 {job.market.asOf} · {job.market.adjust === 'qfq' ? '前复权' : '不复权'}
            {job.market.first &&
              ' · ' +
                job.market.market +
                ' ' +
                job.market.first +
                ' 至 ' +
                job.market.last +
                ' · 快照 ' +
                String(job.market.snapshotId).slice(0, 10)}
          </small>
        )}
        <ErrorText>{job.blocked || job.error}</ErrorText>
        {job.pointers?.map((r, i) => (
          <small key={i}>
            原引用 #{r.lib} · {r.hash?.slice(0, 12)}{' '}
            {r.page ? ' · 第 ' + r.page + ' 页' : r.first ? ' · 第 ' + r.first + ' 行' : ''}
          </small>
        ))}
      </Block>
      {done && receipt && !job.chatDelivered && (
        <Block title={job.step}>
          <p>
            {exam
              ? receipt.title + ' · ' + receipt.count + ' 题'
              : link.title + ' · V' + link.number}
          </p>
          <small>
            {lesson && receipt.validation.editable ? '通过可编辑性校验 · ' : ''}
            {'校验码 ' + link.hash.slice(0, 10)}
          </small>
          <div className="wb-actions">
            {exam ? (
              <Btn
                primary
                run={() =>
                  jump('wtt-course-exam', {
                    courseId: receipt.courseId,
                    paperId: receipt.paperId,
                    examJobId: id,
                    title: link.title,
                    number: link.number,
                  })
                }
              >
                打开试卷
              </Btn>
            ) : (
              <>
                <Btn primary run={() => jump('wtt-creation-workbench', link)}>
                  在画布中查看
                </Btn>
                {job.follow?.id ? (
                  <Btn run={() => showJob(job.follow.id)}>查看关联练习</Btn>
                ) : (
                  lesson &&
                  bot?.rights.includes('delegate') && (
                    <Btn
                      run={() =>
                        onNew({
                          parent: job,
                          kind: 'exam',
                          count: job.follow?.count || 10,
                          goal: '依照确认的课件设计课堂练习',
                        })
                      }
                    >
                      采用 V{link.number} 出题
                    </Btn>
                  )
                )}
                <Btn
                  run={() =>
                    onNew({
                      parent: job,
                      kind,
                      botId: job.botId,
                      revise: true,
                      pageCount: job.pageCount,
                    })
                  }
                >
                  继续修订
                </Btn>
              </>
            )}
          </div>
        </Block>
      )}
      {draft && (
        <Block
          title={page ? '第 ' + page + ' 页出处' : done ? '交付内容' : '内容预览'}
          action={
            page && (
              <Btn quiet run={() => showJob(id)}>
                查看全部
              </Btn>
            )
          }
        >
          <Preview
            job={{ ...job, workspace: data.workspace }}
            jump={jump}
            page={page}
            showJob={showJob}
          />
        </Block>
      )}
      {!done && !writing && phase !== 'cancelled' && !(job.groupOwner && job.clarification) && (
        <div className="wb-foot wb-stack">
          {fresh && job.revise ? (
            <ErrorText>已有更新，不能从旧版本追加</ErrorText>
          ) : fresh ? (
            <Toggle
              label={'已有新版本，确认采用 V' + source.number}
              value={agreed === head}
              on={(ok) => set(ok ? head : null)}
            />
          ) : null}
          <div className="wb-actions">
            {draft && !job.blocked && !stop && !chatOnly && !job.target && (
              <Btn disabled={busy} run={() => post('locate')}>
                核对当前工作区的画布
              </Btn>
            )}
            {draft && !job.blocked && !stop && readOnly && <small>本次任务仅允许预览</small>}
            {draft &&
              !job.blocked &&
              !stop &&
              (chatOnly ? phase === 'review' : job.target) &&
              !readOnly && (
                <Btn
                  primary
                  disabled={busy || (!!fresh && (job.revise || agreed !== head))}
                  run={() => post('approve')}
                >
                  {deliver}
                </Btn>
              )}
            {!stop && !job.pendingWrite && ['failed', 'interrupted'].includes(phase) && (
              <Btn primary disabled={busy} run={() => post('retry')}>
                {job.resumeFiles
                  ? '继续制作附件'
                  : job.remoteRepair
                    ? '确认用量并返修一次'
                    : '重新调用模型'}
              </Btn>
            )}
            {stop ? (
              <>
                <small>{draft ? '取消后丢弃预览' : '停止本次任务'}</small>
                <Btn disabled={busy} run={() => post('cancel')}>
                  确认取消
                </Btn>
                <Btn quiet run={() => confirm(false)}>
                  保留任务
                </Btn>
              </>
            ) : (
              <Btn quiet disabled={busy} run={() => confirm(true)}>
                取消任务
              </Btn>
            )}
          </div>
        </div>
      )}
    </>
  )
}
