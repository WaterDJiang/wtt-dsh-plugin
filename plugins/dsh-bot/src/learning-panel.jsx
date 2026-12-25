import React, { useState, useEffect, useCallback } from 'react'
import { Block, Btn, ErrorText } from './task-common.jsx'
import { Generation } from './profile-tools.jsx'
import { MemoryCard } from './memory-card.jsx'

const date = (time) => new Date(time).toLocaleString('zh-CN', { hour12: false })
const kinds = { writer: '内容创作', lesson: '课件', exam: '题库', project: '工作台' }
export function LearningPanel({ ctx, useMobile, useDocumentPortal, call, perform, busy, data }) {
  const [view, show] = useState(null)
  const [draft, set] = useState(null)
  const [error, fail] = useState('')
  const [message, tell] = useState('')
  const team = useCallback((op, p) => call('team.' + op, p), [call])
  const refresh = useCallback(
    () =>
      call('learning', { op: 'status' }).then(
        (v) => {
          show(v)
          fail('')
        },
        (e) => fail(e.message),
      ),
    [call],
  )
  useEffect(() => {
    refresh()
  }, [refresh])
  useEffect(() => {
    if (!view?.running) return
    const timer = setTimeout(refresh, 2000)
    return () => clearTimeout(timer)
  }, [view, refresh])
  const run = (op, extra = {}) =>
    perform(async () => {
      tell('')
      try {
        const v = await call('learning', { op, confirmed: true, ...extra })
        show(v)
        set(null)
        fail('')
        tell(
          op === 'save'
            ? '已保存学习设置'
            : v.reports[0]?.error
              ? '部分完成，已处理 ' + (v.reports[0].count - v.reports[0].pending) + ' 条'
              : '复盘完成',
        )
      } catch (e) {
        await refresh()
        if (op !== 'review' || !e.message?.includes('复盘未完成')) fail(e.message)
      }
    })
  const cfg = draft || view?.config
  if (!view) return error ? <ErrorText>{error}</ErrorText> : <p>正在读取学习记录…</p>
  return (
    <div className="wb-learning">
      <Block
        title="记忆与学习"
        action={<MemoryCard call={team} group={view.group} refresh={refresh} />}
      >
        <label>
          <input
            type="checkbox"
            checked={cfg.on}
            disabled={busy}
            onChange={(e) => set({ ...cfg, on: e.target.checked })}
          />{' '}
          本工作区自动学习
        </label>
        <small>
          {cfg.on
            ? '每天 03:00 空闲时复盘，错过后补跑。本人消息与相关记忆会提交给所选模型，产生模型用量。高置信度新增自动保存，冲突先核对。'
            : '关闭会清空本工作区待复盘消息，保留已保存记忆。仍可明确要求记住。'}
        </small>
        {cfg.on && (
          <Generation
            {...{ ctx, useMobile, useDocumentPortal, data, call, busy }}
            bot={cfg}
            patch={(p) => set({ ...cfg, ...p })}
          />
        )}
        {draft && (
          <div className="wb-actions">
            <Btn primary disabled={busy} run={() => run('save', draft)}>
              保存设置
            </Btn>
            <Btn disabled={busy} run={() => set(null)}>
              取消
            </Btn>
          </div>
        )}
        <ErrorText>{error}</ErrorText>
        {message && <span role="status">{message}</span>}
      </Block>
      <Block
        title={'本会话 · 待复盘 ' + view.queued + ' 条'}
        action={
          <Btn
            disabled={busy || !!draft || !cfg.on || view.running || !view.queued}
            run={() => run('review')}
          >
            {view.running || (busy && !draft)
              ? '复盘中'
              : view.queued && view.retryAt
                ? '重试待处理项'
                : '立即复盘'}
          </Btn>
        }
      >
        {view.queued > 0 && !!view.retryAt && <small>下次空闲重试 · {date(view.retryAt)}</small>}
        {!view.reports.length && <small>暂无复盘记录</small>}
        {view.reports.map((r, i) => (
          <article key={r.created + '-' + i}>
            <small>
              {date(r.created)} · {r.count} 条消息
            </small>
            {r.error &&
              (!r.code ? (
                <div>旧版复盘未完成，未记录具体原因</div>
              ) : (
                <>
                  <ErrorText>{r.error}</ErrorText>
                  {r.issues?.map((item) => (
                    <div key={item.index}>
                      第 {item.index + 1} 条 · {date(item.created)} · {item.reason}
                    </div>
                  ))}
                </>
              ))}
            {!r.error && !r.events.length && <div>没有新增记忆</div>}
            {r.events.map(({ topic, event, body }) => (
              <div key={event.source}>
                <strong>{topic}</strong>
                {body && <div>{body}</div>}
                {event.text && (
                  <MemoryCard
                    key={event.source + event.state}
                    call={team}
                    group={view.group}
                    event={event}
                    refresh={refresh}
                  />
                )}
              </div>
            ))}
          </article>
        ))}
      </Block>
      {view.work.length > 0 && (
        <Block title="本会话 · 交付日志">
          {view.work.map((r, i) => (
            <small key={i}>
              {date(r.created)} · {kinds[r.kind] || '任务'}已交付
            </small>
          ))}
        </Block>
      )}
    </div>
  )
}
