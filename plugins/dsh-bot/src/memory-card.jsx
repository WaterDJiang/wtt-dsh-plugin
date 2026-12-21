import React, { useState, useEffect } from 'react'
import { Button, Modal } from '@deepseek-ai/dsh-client-ui-primitives'

function date(time) {
  return new Date(time).toLocaleString('zh-CN', { hour12: false })
}
export function MemoryCard({ call, event, used, group, refresh }) {
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState(null)
  const [view, show] = useState(null)
  const [error, fail] = useState('')
  const [busy, lock] = useState(false)
  const [receipt, replace] = useState(null)
  const current = receipt || event
  const suggest = current?.state === 'suggest'
  const label = group ? '群记忆' : '机器人记忆'
  const list = () => call('memory', { op: 'list' })
  useEffect(() => {
    if (!open) return
    let live = true
    list().then(
      (v) => {
        if (live) show(v)
      },
      (e) => {
        if (live) fail(e.message)
      },
    )
    return () => {
      live = false
    }
  }, [open, call])
  async function change(op, extra = {}) {
    if (busy) return
    lock(true)
    fail('')
    try {
      const result = await call('memory', {
        op,
        source: current?.source,
        confirmed: true,
        ...extra,
      })
      if (!Array.isArray(result)) replace(result)
      setDraft(null)
      if (open) show(await list())
      refresh?.()
    } catch (e) {
      fail(e.message)
    } finally {
      lock(false)
    }
  }
  if (current?.state === 'skip') return null
  const undo = current?.refs?.some((r) => r.kind === 'added' || r.kind === 'edited')
  const items = (view?.items || []).filter(
    (n) =>
      !used ||
      used.some(
        (u) => u.scope === (group ? 'group' : 'bot') && n.id === u.id && n.updated === u.updated,
      ),
  )
  const close = () => {
    setOpen(false)
    show(null)
    setDraft(null)
    fail('')
  }
  return (
    <div className="wt-memory" data-receipt={current?.state}>
      {current && (
        <span role="status">
          {current.text} · {current.label}
        </span>
      )}
      {current?.disabled && <small>自动读取已关闭</small>}
      {suggest && current.items.map((body, i) => <div key={i}>{body}</div>)}
      {suggest && (
        <>
          <Button
            size="sm"
            disabled={busy}
            onClick={() => {
              setDraft({ op: 'accept', items: current.items })
              setOpen(true)
            }}
          >
            核对并保存
          </Button>
          <Button size="sm" variant="outline" disabled={busy} onClick={() => change('dismiss')}>
            忽略
          </Button>
        </>
      )}
      {!suggest && (
        <Button size="sm" variant="outline" onClick={() => setOpen(true)}>
          {used ? '本轮记忆' : current ? '查看记忆' : label}
        </Button>
      )}
      {undo && (
        <Button
          size="sm"
          variant="outline"
          onClick={() => {
            setDraft({ op: 'undo' })
            setOpen(true)
          }}
        >
          撤销本次
        </Button>
      )}
      {!open && error && <span role="alert">{error}</span>}
      {open && (
        <Modal
          open
          title={used ? '本轮采用的' + label : label}
          className="wt-modal wt-approval"
          closeLabel="关闭"
          onClose={close}
        >
          <div className="wt-form">
            {error && <div role="alert">{error}</div>}
            {!view && !error && <span role="status">读取中…</span>}
            {view && draft && (
              <section className="wt-memory-edit">
                <strong>
                  {
                    {
                      undo: '撤销这次新增或修改？',
                      edit: '编辑记忆',
                      forget: '忘记这条记忆？',
                      accept: '核对记忆',
                    }[draft.op]
                  }
                </strong>
                {draft.op === 'forget' && <p>{draft.body}</p>}
                {draft.op === 'undo' &&
                  items
                    .filter((n) =>
                      current.refs.some(
                        (r) => r.kind !== 'existing' && r.id === n.id && r.updated === n.updated,
                      ),
                    )
                    .map((n) => <p key={n.id}>{n.body}</p>)}
                {draft.items?.map((v, i) => {
                  const prior = current?.conflicts?.[i]
                  return (
                    <label key={i}>
                      {prior && (
                        <small>
                          将替换　{items.find((n) => n.id === prior.id)?.body || '原记录已更改'}
                        </small>
                      )}
                      <textarea
                        aria-label={'记忆内容 ' + (i + 1)}
                        maxLength={1200}
                        rows={3}
                        value={v}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            items: draft.items.map((s, j) => (j === i ? e.target.value : s)),
                          })
                        }
                      />
                    </label>
                  )
                })}
                <div className="wt-row">
                  <Button disabled={busy} variant="outline" onClick={() => setDraft(null)}>
                    取消
                  </Button>
                  <Button
                    disabled={busy || draft.items?.some((v) => !v.trim())}
                    onClick={() =>
                      change(draft.op, {
                        id: draft.id,
                        updated: draft.updated,
                        items: draft.items,
                        body: draft.items?.[0],
                      })
                    }
                  >
                    {draft.op === 'forget'
                      ? '确认忘记'
                      : draft.op === 'undo'
                        ? '确认撤销'
                        : '确认保存'}
                  </Button>
                </div>
              </section>
            )}
            {view && !draft && !items.length && <p>{used ? '记录已更新或已忘记' : '暂无记忆'}</p>}
            {view &&
              !draft &&
              items.map((n) => {
                const origin = view.events.find((e) => e.id === n.id && e.kind === 'added')
                return (
                  <section className="wt-note" key={n.id}>
                    <div>{n.body}</div>
                    <small>
                      {origin
                        ? '来自对话 · ' + date(origin.created || origin.updated)
                        : '机器人设置'}
                      　{n.kind === 'edited' ? '已编辑 · ' + date(n.updated) : ''}
                    </small>
                    {!used && (
                      <div className="wt-row">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setDraft({ ...n, op: 'edit', items: [n.body] })}
                        >
                          编辑
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setDraft({ ...n, op: 'forget' })}
                        >
                          忘记
                        </Button>
                      </div>
                    )}
                  </section>
                )
              })}
            {view && !draft && !used && view.events.length > 0 && (
              <details>
                <summary>变更记录</summary>
                {view.events.map((e) => (
                  <p key={e.id + ':' + e.updated}>
                    {date(e.updated)} ·{' '}
                    {{ added: '新增', edited: '修改', forgotten: '忘记' }[e.kind]} #{e.id}
                  </p>
                ))}
              </details>
            )}
          </div>
        </Modal>
      )}
    </div>
  )
}
