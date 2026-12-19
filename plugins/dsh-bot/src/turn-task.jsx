import React, { useState } from 'react'
import { Button } from '@deepseek-ai/dsh-client-ui-primitives'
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

export function TurnTask({ job, open, api, sessionId, reload }) {
  const [error, fail] = useState('')
  const [busy, lock] = useState(false)
  const { child, follow, phase } = job
  const done = phase === 'completed'
  const target = child || job
  const label = job.kind === 'writer' ? '文稿' : '课件'
  const details = (item) => open(taskPanel, { view: 'history', jobId: item.id })
  async function pause() {
    lock(true)
    fail('')
    try {
      await api(job.paused ? 'resume' : 'pause', { sessionId, id: job.id })
      await reload()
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
    <article className="wt-turn-task" aria-label="小瓦任务进度" data-state={target.phase}>
      <div className="wt-plan-heading">
        <b>{phase === 'blocked' ? '小瓦' : follow ? '课件与练习' : label + '制作'}</b>
        <span role="status">
          {job.paused
            ? '已请求暂停，当前步骤结束后生效'
            : done && follow && !child
              ? job.busy
                ? '正在交接'
                : '待接续'
              : child?.phase === 'review'
                ? '待确认入库'
                : labels[target.phase]}
        </span>
      </div>
      {phase !== 'blocked' && (
        <>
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
            title={'制作' + label + (job.pageCount ? ' · ' + job.pageCount + ' 页' : '')}
            detail={[
              job.botName,
              done ? 'V' + job.number : job.step,
              job.destination || '仅生成预览',
            ]
              .filter(Boolean)
              .join(' · ')}
            run={() => details(job)}
          />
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
        </>
      )}
      {job.phase !== 'blocked' && (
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
      {problem && <p role="alert">{problem}</p>}
      <div className="wt-step-actions">
        {phase === 'blocked' ? (
          <Button size="sm" onClick={() => open(taskPanel, { view: 'manage' })}>
            机器人管理
          </Button>
        ) : (
          <>
            {phase === 'generating' && (
              <Button size="sm" disabled={busy} onClick={pause}>
                {job.paused ? '继续' : '暂停后续步骤'}
              </Button>
            )}
            {done && (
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
                  : phase === 'review'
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
