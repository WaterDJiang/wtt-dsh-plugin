import React, { useEffect, useRef, useState } from 'react'
import { Button, Input, Modal } from '@deepseek-ai/dsh-client-ui-primitives'

const modes = {
  write: '把回复写入新卡',
  remove: '仅移除旧卡',
  replace: '先移除，再写入回复',
  generate: '先移除，再生成新版',
}

// 沿用工作台现有的同源操作。只传选中的节点和版本，不提供文件或永久删除选项。
async function recycle(projectId, action, data) {
  const url = new URL('api/wtt-creation-workbench', document.baseURI)
  url.searchParams.set('projectId', projectId)
  const res = await fetch(url, {
    method: 'POST',
    mode: 'same-origin',
    cache: 'no-store',
    redirect: 'error',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action, data }),
  })
  const value = await res.json()
  if (!res.ok || value.error) throw Error(value.error?.message || value.error || '工作台未确认操作')
  return value
}
export function CanvasApproval({ row, call, close }) {
  const [info, set] = useState(null)
  const [mode, choose] = useState('write')
  const [title, name] = useState(
    row.name +
      ' · ' +
      (row.text
        .replace(/[#*\s]+/g, ' ')
        .trim()
        .slice(0, 26) || '群聊文稿'),
  )
  const [markdown, edit] = useState(row.text)
  const [goal, change] = useState('')
  const [nodes, select] = useState([])
  const [writer, assign] = useState('')
  const [risk, accept] = useState(false)
  const [busy, lock] = useState(false)
  const [error, fail] = useState('')
  const [ended, stop] = useState(false)
  const sending = useRef(false)
  const alive = useRef(true)
  const removing = mode !== 'write'
  const writing = mode === 'write' || mode === 'replace'
  const generating = mode === 'generate'
  useEffect(() => {
    alive.current = true
    const c = new AbortController()
    call('canvasOpen', { seq: row.seq }, c.signal)
      .then((value) => {
        if (c.signal.aborted) return
        set(value)
        change(value.goal)
        assign(
          value.writers.find((w) => w.id === (row.newVersion || row.bot))?.id ||
            value.writers[0].id,
        )
      })
      .catch((e) => {
        if (!c.signal.aborted) fail(e.message)
      })
    return () => {
      alive.current = false
      c.abort()
    }
  }, [call, row.seq])
  function cancel() {
    if (sending.current) return
    if (info) call('canvasCancel', { id: info.id }).catch(() => {})
    close()
  }
  async function commit() {
    if (sending.current || ended || !info) return
    sending.current = true
    lock(true)
    fail('')
    let attempted = false,
      removed
    const id = info.id
    try {
      const { target, selected } = await call('canvasConfirm', {
        id,
        mode,
        nodes: removing ? nodes : [],
        writer,
        confirmed: true,
        risk,
        ...(writing && { title, markdown }),
        ...(generating && { goal }),
      })
      if (!alive.current) {
        await call('canvasCancel', { id })
        return
      }
      if (removing) {
        const plan = await recycle(target.projectId, 'canvas-recycle-plan', {
          requirementId: target.canvasId,
          selections: selected.map(({ nodeId, versionId }) => ({ nodeId, versionId })),
        })
        if (
          !plan.id ||
          plan.requirementId !== target.canvasId ||
          plan.nodes?.length !== selected.length ||
          selected.some(
            (c, i) =>
              plan.nodes[i].nodeId !== c.nodeId ||
              plan.nodes[i].headVersionId !== c.versionId ||
              plan.nodes[i].versionId !== c.versionId ||
              plan.nodes[i].executionWarning,
          )
        )
          throw Error('旧卡版本或执行状态已变化，请重新核对')
        await call('canvasCheck', { id, plan: plan.id })
        if (!alive.current) {
          await call('canvasCancel', { id })
          return
        }
        attempted = true
        const result = await recycle(target.projectId, 'canvas-recycle-remove', {
          planId: plan.id,
          deleteFiles: false,
        })
        if (result.state !== 'removed' || result.id !== plan.id) throw Error('工作台未返回移除回执')
        removed = result.id
      }
      await call('canvasFinish', { id, removed })
      if (alive.current) close()
    } catch (e) {
      if (!alive.current) return
      const prefix = removed
        ? '已移除旧卡，可从工作台回收站恢复。'
        : attempted
          ? '请先核对画布和回收站，未继续生成。'
          : ''
      fail(prefix + e.message)
      if (!attempted && generating && e.message.includes('请写明单独的新稿要求')) {
        accept(false)
        return
      }
      stop(true)
      await call('canvasCancel', { id }).catch(() => {})
    } finally {
      sending.current = false
      if (alive.current) lock(false)
    }
  }
  return (
    <Modal
      open
      title="画布操作"
      className="wt-modal wt-approval"
      closeLabel="关闭"
      onClose={cancel}
    >
      <div className="wt-form">
        {!info && !error && <span role="status">正在核对当前画布…</span>}
        {info && (
          <>
            <strong>
              {info.project} / {info.target.title}
            </strong>
            <fieldset disabled={busy || ended} onChange={() => accept(false)}>
              <label>
                本次操作
                <select
                  value={mode}
                  onChange={(e) => {
                    choose(e.target.value)
                    select([])
                  }}
                >
                  {Object.entries(modes).map(([key, label]) => (
                    <option key={key} value={key}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
              {mode !== 'remove' && info.writers.length > 1 && (
                <label>
                  创作成员
                  <select value={writer} onChange={(e) => assign(e.target.value)}>
                    {info.writers.map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.name}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              {removing && (
                <div>
                  <strong>移除整张文字卡 · 已选 {nodes.length} 张</strong>
                  {!info.cards.length && <p>当前画布没有可移除的文字成果卡。</p>}
                  <div className="wt-old-list">
                    {info.cards.map((c) => (
                      <label key={c.nodeId}>
                        <input
                          type="checkbox"
                          checked={nodes.includes(c.nodeId)}
                          onChange={(e) =>
                            select(
                              e.target.checked
                                ? [...nodes, c.nodeId]
                                : nodes.filter((id) => id !== c.nodeId),
                            )
                          }
                        />
                        <span>
                          {c.title}{' '}
                          <small>
                            v{c.number} · {c.cardId.slice(0, 8)}
                          </small>
                        </span>
                      </label>
                    ))}
                  </div>
                </div>
              )}
              {writing && (
                <>
                  <label>
                    新卡标题
                    <Input value={title} maxLength={80} onChange={(e) => name(e.target.value)} />
                  </label>
                  <label>
                    写入正文
                    <textarea
                      rows={7}
                      value={markdown}
                      maxLength={60000}
                      onChange={(e) => edit(e.target.value)}
                    />
                  </label>
                </>
              )}
              {generating && (
                <label>
                  交给{info.writers.find((w) => w.id === writer)?.name}的新任务
                  <textarea
                    value={goal}
                    rows={4}
                    maxLength={1900}
                    placeholder="按之前的主题重新生成 10 条短剧剧本，交到画布"
                    onChange={(e) => change(e.target.value)}
                  />
                </label>
              )}
            </fieldset>
            {removing && (
              <label className="wt-risk">
                <input
                  type="checkbox"
                  disabled={busy || ended || !nodes.length}
                  checked={risk}
                  onChange={(e) => accept(e.target.checked)}
                />
                <span>
                  我确认先移除选中的 {nodes.length} 张卡。源文件和历史版本保留，
                  {mode !== 'remove' && '新版失败不会自动撤销，'}可从工作台回收站恢复。
                </span>
              </label>
            )}
          </>
        )}
        {error && <div role="alert">{error}</div>}
        <div className="wt-row">
          <Button variant="outline" disabled={busy} onClick={cancel}>
            {ended || error ? '关闭' : '取消'}
          </Button>
          {info && !ended && (
            <Button
              variant="primary"
              disabled={
                busy ||
                (writing && (!title.trim() || !markdown.trim())) ||
                (generating && !goal.trim()) ||
                (removing && (!nodes.length || nodes.length > 100 || !risk))
              }
              onClick={commit}
            >
              {busy
                ? '正在核对回执…'
                : mode === 'write'
                  ? '确认写入'
                  : '确认移除 ' +
                    nodes.length +
                    ' 张' +
                    (generating ? '并生成' : mode === 'replace' ? '并写入' : '')}
            </Button>
          )}
        </div>
      </div>
    </Modal>
  )
}
