import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react'
import { Button, Input, Menu, Modal } from '@deepseek-ai/dsh-client-ui-primitives'
import { Glyph } from './entry.jsx'
import { conversations, dayLabel } from './history.mjs'

function useSnapshot(store) {
  return useSyncExternalStore(
    useCallback((fn) => store.subscribe(fn), [store]),
    () => store.getSnapshot(),
  )
}

export function Conversations({
  ctx,
  ids,
  sessionId,
  workspace,
  api,
  activate,
  dismiss,
  term,
  disabled,
}) {
  const spaces = useSnapshot(ctx.workspaces.list)
  const sessions = useSnapshot(ctx.sessions.list)
  const all = useMemo(
    () => conversations(ids, workspace, spaces, sessions),
    [ids, workspace, spaces, sessions],
  )
  const [archive, toggle] = useState(false)
  const [menu, more] = useState(null)
  const [dialog, prompt] = useState(null)
  const [title, edit] = useState('')
  const [busy, lock] = useState(false)
  const [error, fail] = useState('')
  const [limit, show] = useState(30)
  const query = term.trim().toLowerCase()
  const [hits, setHits] = useState(null)
  useEffect(() => {
    if (!query || !ctx.sessions.search) {
      setHits(null)
      return
    }
    const request = new AbortController()
    const timer = setTimeout(async () => {
      let result
      try {
        result = await ctx.sessions.search(query, request.signal)
      } catch {}
      if (!request.signal.aborted)
        setHits({
          query,
          unavailable: !result?.ok,
          ids: new Set(result?.ok ? result.value.items.map((item) => item.sessionId) : []),
        })
    }, 250)
    return () => {
      clearTimeout(timer)
      request.abort()
    }
  }, [ctx, query])
  const rows = all.filter(
    (row) =>
      row.archived === archive &&
      (row.title.toLowerCase().includes(query) ||
        row.id.includes(query) ||
        (hits?.query === query && hits.ids.has(row.id))),
  )
  const locked = busy || disabled

  async function perform(action, row) {
    if (locked) return
    more(null)
    fail('')
    const id = row.id
    if (action === 'rename' || action === 'remove') {
      edit(row.title)
      prompt({ action, row })
      return
    }
    lock(true)
    try {
      const live = conversations(
        [id],
        workspace,
        ctx.workspaces.list.getSnapshot(),
        ctx.sessions.list.getSnapshot(),
      )[0]
      if (!live || live.archived !== row.archived) throw Error('会话已变更，请重新选择')
      if (action === 'restore') {
        await ctx.uiWorkspace.unarchiveSession(id)
        toggle(false)
        return
      }
      if (action === 'visit') {
        if (id !== sessionId) {
          const target = await api('owns', { sessionId: id })
          if (!target.owned || target.workspace !== workspace) throw Error('会话已移出当前工作区')
          await activate({ sessionId: id, workspace, directory: target.directory })
        }
        dismiss()
      } else if (action === 'save') {
        if (!title.trim()) throw Error('请输入对话标题')
        const result = await ctx.sessions.using(id, { source: 'workspaceOperation' }, (ref) =>
          ref.binding.session.rename(title.trim()),
        )
        if (!result.ok) throw Error(result.error.message)
        prompt(null)
      } else if (action === 'archive') {
        if (live.running) throw Error('请等本轮回复完成后再移除')
        await ctx.uiWorkspace.archiveSession(id)
        prompt(null)
        if (id === sessionId) await activate(await api('open', { workspace }))
      } else if (action === 'pin') await ctx.uiWorkspace.pinSession(id)
      else if (action === 'unpin') await ctx.uiWorkspace.unpinSession(id)
    } catch (e) {
      fail(e.message || '操作失败，请重试')
    } finally {
      lock(false)
    }
  }

  const rename = dialog?.action === 'rename'
  const submit = () => perform(rename ? 'save' : 'archive', dialog.row)
  const cancel = () => {
    if (!busy) {
      prompt(null)
      fail('')
    }
  }
  const today = new Date()
  return (
    <section className="wt-history" aria-label="历史对话">
      <div className="wt-section">
        <h3>{archive ? '已归档' : '小瓦的对话'}</h3>
        <Button
          size="sm"
          variant="ghost"
          onClick={() => {
            toggle(!archive)
            show(30)
            fail('')
          }}
        >
          {archive ? '返回历史' : '已归档'}
        </Button>
      </div>
      {error && !dialog && <div role="alert">{error}</div>}
      <div className="wt-past">
        {query && hits?.query === query && hits.unavailable && !rows.length && (
          <p role="status">暂时只能按标题和编号查找对话</p>
        )}
        {!rows.length && (
          <p role="status">
            {query
              ? ctx.sessions.search && hits?.query !== query
                ? '正在搜索…'
                : '没有匹配的对话'
              : archive
                ? '暂无归档'
                : '暂无历史对话'}
          </p>
        )}
        {rows.slice(0, limit).map((row, index) => {
          const { id, title, pin, running } = row
          const section = dayLabel(row, today)
          const pinned = pin != null
          return (
            <React.Fragment key={id}>
              {(!index || section !== dayLabel(rows[index - 1], today)) && <h4>{section}</h4>}
              <div className="wt-past-row" data-selected={id === sessionId}>
                {archive ? (
                  <span title={title}>{title}</span>
                ) : (
                  <button
                    className="wt-past-title"
                    type="button"
                    disabled={locked}
                    aria-current={id === sessionId ? 'page' : undefined}
                    title={title + ' · ' + new Date(row.time).toLocaleString('zh-CN')}
                    onClick={() => perform('visit', row)}
                  >
                    {title}
                  </button>
                )}
                {archive ? (
                  <Button size="sm" disabled={locked} onClick={() => perform('restore', row)}>
                    恢复
                  </Button>
                ) : (
                  <Menu
                    open={menu === id}
                    onClose={() => more(null)}
                    autoFocus
                    portal
                    anchor={
                      <Button
                        size="sm"
                        variant="ghost"
                        aria-label={'管理对话 ' + title}
                        aria-haspopup="menu"
                        aria-expanded={menu === id}
                        disabled={locked}
                        onClick={() => more(menu === id ? null : id)}
                      >
                        <Glyph name="dots" size={18} />
                      </Button>
                    }
                    items={[
                      { id: pinned ? 'unpin' : 'pin', label: pinned ? '取消置顶' : '置顶' },
                      { id: 'rename', label: '重命名' },
                      {
                        id: 'remove',
                        label: running ? '回复中，暂不可移除' : '从历史移除',
                        disabled: running,
                      },
                    ]}
                    onSelect={(action) => perform(action, row)}
                  />
                )}
              </div>
            </React.Fragment>
          )
        })}
        {rows.length > limit && (
          <Button size="sm" onClick={() => show(limit + 30)}>
            显示更多
          </Button>
        )}
      </div>
      {dialog && (
        <Modal
          open
          title={rename ? '重命名对话' : '从历史移除？'}
          className="wt-modal"
          closeLabel="关闭"
          onClose={cancel}
          footer={
            <>
              <Button variant="outline" disabled={busy} onClick={cancel}>
                取消
              </Button>
              <Button
                variant="primary"
                disabled={busy || (rename && !title.trim())}
                onClick={submit}
              >
                {rename ? '保存' : '确认移除'}
              </Button>
            </>
          }
        >
          {rename ? (
            <Input
              aria-label="对话标题"
              data-modal-autofocus=""
              value={title}
              maxLength={100}
              disabled={busy}
              onChange={(e) => edit(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.nativeEvent.isComposing && title.trim()) {
                  e.preventDefault()
                  submit()
                }
              }}
            />
          ) : (
            <div>「{dialog.row.title}」将同步移到 DSH 归档，可从「已归档」恢复。</div>
          )}
          {error && <div role="alert">{error}</div>}
        </Modal>
      )}
    </section>
  )
}

// 仅在小瓦原生主聊上方显示。回看不切换活动会话，不更改输入框或投递模型。
export function EarlierMessages({ ctx, sessionId, workspace, ids, api, activate }) {
  const spaces = useSnapshot(ctx.workspaces.list)
  const sessions = useSnapshot(ctx.sessions.list)
  const others = useMemo(
    () =>
      conversations(ids, workspace, spaces, sessions)
        .filter((row) => !row.archived && row.id !== sessionId)
        .sort((a, b) => b.time - a.time),
    [ids, workspace, spaces, sessions, sessionId],
  )
  const scope = JSON.stringify(others.map((row) => row.id))
  return others.length ? (
    <Transcript key={scope} {...{ api, sessionId, workspace, others, activate }} />
  ) : null
}

function Transcript({ api, sessionId, workspace, others, activate }) {
  const bar = useRef(null)
  const panel = useRef(null)
  const request = useRef(null)
  const anchor = useRef(null)
  const [pages, setPages] = useState([])
  const [error, fail] = useState('')
  const [busy, lock] = useState(false)
  const first = pages[0]
  const index = first ? first.index + (first.next == null ? 1 : 0) : 0
  const before = first?.next ?? undefined
  const target = others[index]
  const load = useCallback(async () => {
    if (!target || request.current) return
    const abort = (request.current = new AbortController())
    lock(true)
    fail('')
    try {
      const result = await api('earlier', { sessionId, target: target.id, before }, abort.signal)
      if (abort.signal.aborted) return
      const view = panel.current
      anchor.current = view ? view.scrollHeight - view.scrollTop : 0
      setPages((old) => [{ index, ...result }, ...old])
    } catch (e) {
      if (!abort.signal.aborted) fail(e.message || '读取失败')
    } finally {
      if (request.current === abort) {
        request.current = null
        lock(false)
      }
    }
  }, [target, api, sessionId, before, index])
  useLayoutEffect(() => {
    const view = panel.current
    if (view && anchor.current !== null) view.scrollTop = view.scrollHeight - anchor.current
    anchor.current = null
  }, [pages])
  useEffect(() => () => request.current?.abort(), [])
  useEffect(() => {
    // 原生消息仍有上一页时交还宿主。只响应主动上翻，避免首次渲染和切换会话时读取正文。
    if (first || error || busy) return
    const main = bar.current.parentElement
    function wheel(e) {
      if (e.deltaY >= 0 || e.ctrlKey) return
      const flow = main.querySelector('[data-chat-flow]')
      const scroll = flow?.parentElement
      if (!scroll?.contains(e.target) || scroll.scrollTop > 1) return
      const earlier = flow.querySelector('[data-chat-history] button')
      if (earlier && !earlier.disabled) return
      load()
    }
    main.addEventListener('wheel', wheel, { passive: true })
    return () => main.removeEventListener('wheel', wheel)
  }, [load, first, error, busy])
  function close() {
    request.current?.abort()
    request.current = null
    setPages([])
    lock(false)
    fail('')
  }
  async function visit(id) {
    if (request.current) return
    const abort = (request.current = new AbortController())
    lock(true)
    fail('')
    try {
      const ref = await api('owns', { sessionId: id }, abort.signal)
      if (abort.signal.aborted) return
      if (!ref.owned || ref.workspace !== workspace) throw Error('该对话已被移除')
      await activate({ sessionId: id, workspace, directory: ref.directory })
    } catch (e) {
      if (!abort.signal.aborted) fail(e.message || '打开失败')
    } finally {
      if (request.current === abort) {
        request.current = null
        lock(false)
      }
    }
  }
  return (
    <section ref={bar} className="wt-earlier" aria-label="小瓦往期消息">
      <div className="wt-earlier-bar">
        {target && (
          <Button size="sm" variant="ghost" disabled={busy} onClick={load}>
            <Glyph name="history" size={14} />
            {busy ? '读取中…' : first ? '加载更早消息' : '查看往期消息'}
          </Button>
        )}
        {(first || error || busy) && (
          <Button size="sm" variant="ghost" onClick={close}>
            回到当前
          </Button>
        )}
      </div>
      {error && <div role="alert">{error}</div>}
      {first && (
        <div
          className="wt-transcript"
          ref={panel}
          tabIndex={0}
          aria-label="往期消息正文"
          onWheel={(e) => {
            if (e.deltaY < 0 && e.currentTarget.scrollTop <= 1 && !e.ctrlKey && !error) load()
          }}
          onScroll={(e) => {
            if (e.currentTarget.scrollTop <= 1 && !busy && !error) load()
          }}
        >
          {pages.map(({ index, messages }, i) => {
            const row = others[index]
            const end = pages[i + 1]?.index !== index
            return (
              <React.Fragment key={row.id + ':' + (pages.length - i)}>
                {(!i || pages[i - 1].index !== index) && (
                  <div className="wt-transcript-topic">
                    <span title={row.title}>{row.title}</span>
                    <Button size="sm" disabled={busy} onClick={() => visit(row.id)}>
                      打开原对话
                    </Button>
                  </div>
                )}
                {messages.map((m) => (
                  <div key={m.seq} className="wt-transcript-line">
                    <strong>{m.user ? '我' : '小瓦'}</strong>
                    <small>{new Date(m.time).toLocaleString('zh-CN')}</small>
                    <div>{m.text}</div>
                  </div>
                ))}
                {!messages.length && end && <p>此段没有可显示的文字，可打开原对话查看。</p>}
              </React.Fragment>
            )
          })}
        </div>
      )}
    </section>
  )
}
