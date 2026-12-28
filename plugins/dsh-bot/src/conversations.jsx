import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react'
import { createPortal } from 'react-dom'
import { Button, Input, MarkdownText, Menu, Modal } from '@deepseek-ai/dsh-client-ui-primitives'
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
  const scope = JSON.stringify([workspace, sessionId, ...others.map((row) => row.id)])
  return others.length ? (
    <Transcript key={scope} {...{ api, sessionId, workspace, others, activate }} />
  ) : null
}

function Transcript({ api, sessionId, workspace, others, activate }) {
  const marker = useRef(null)
  const [{ mount, view }, connectView] = useState({})
  const position = useRef(0)
  const request = useRef(null)
  const anchor = useRef(null)
  const [pages, setPages] = useState([])
  const [error, fail] = useState('')
  const [busy, lock] = useState(false)
  const first = pages[0]
  const index = first ? first.index + (first.next == null ? 1 : 0) : 0
  const before = first?.next ?? undefined
  const target = others[index]
  const load = useCallback(
    async (distance = 0) => {
      if (!target || request.current) return
      const abort = (request.current = new AbortController())
      lock(true)
      fail('')
      try {
        const result = await api('earlier', { sessionId, target: target.id, before }, abort.signal)
        if (abort.signal.aborted || !mount?.isConnected) return
        anchor.current = { height: mount.offsetHeight, top: view.scrollTop, distance }
        setPages((old) => [{ index, ...result }, ...old])
      } catch (e) {
        if (!abort.signal.aborted) fail(e.message || '读取失败')
      } finally {
        if (request.current === abort) {
          request.current = null
          lock(false)
        }
      }
    },
    [target, api, sessionId, before, index, mount, view],
  )

  // 只在原生消息列前挂自己的节点。滚动、定位及输入框仍由 DSH 管理。
  useLayoutEffect(() => {
    const main = marker.current.parentElement
    let slot
    function connect() {
      if (slot && main.contains(slot) && slot.nextElementSibling?.matches('[data-chat-flow]'))
        return
      slot?.remove()
      const flow = main.querySelector('[data-chat-flow]')
      if (!flow) return
      // 0.3 在消息列父节点滚动，0.4 在会话外层滚动。
      let scroll = flow.parentElement
      while (
        scroll &&
        scroll !== main &&
        !/^(auto|scroll)$/.test(getComputedStyle(scroll).overflowY)
      )
        scroll = scroll.parentElement
      if (!scroll || scroll === main) return
      slot = document.createElement('div')
      flow.before(slot)
      position.current = scroll.scrollTop
      connectView({ mount: slot, view: scroll })
    }
    connect()
    const observer = new MutationObserver(connect)
    observer.observe(main, { childList: true, subtree: true })
    return () => {
      observer.disconnect()
      request.current?.abort()
      slot?.remove()
    }
  }, [])

  useLayoutEffect(() => {
    const previous = anchor.current
    if (!view) return
    if (!previous) {
      position.current = view.scrollTop
      return
    }
    anchor.current = null
    // 续页保持阅读位置；在绝对顶部上翻时，将刚才的滚动带入新页。
    const added = mount.offsetHeight - previous.height
    const reveal = previous.top <= 1 ? Math.min(added, previous.distance, view.clientHeight / 2) : 0
    view.scrollTop = previous.top + added - reveal
    position.current = view.scrollTop
  }, [pages, mount, view])

  useEffect(() => {
    if (!view) return
    function move(delta) {
      const top = view.scrollTop
      if (delta < 0 && top <= 48 && !busy && !error) {
        const history = mount.nextElementSibling?.querySelector('[data-chat-history]')
        if (
          history?.querySelector('button:enabled') ||
          ['loading', 'processing'].includes(history?.dataset.chatHistory)
        )
          return
        load(-delta)
      }
      if (
        delta > 0 &&
        (first || request.current || error) &&
        top + view.clientHeight >= view.scrollHeight - 1
      ) {
        request.current?.abort()
        request.current = null
        anchor.current = null
        setPages([])
        lock(false)
        fail('')
      }
    }
    function scroll() {
      const delta = view.scrollTop - position.current
      position.current = view.scrollTop
      move(delta)
    }
    function wheel(e) {
      if (!e.ctrlKey && Math.abs(e.deltaY) > Math.abs(e.deltaX)) move(e.deltaY)
    }
    function key(e) {
      if (e.target.closest('input,textarea,[contenteditable=true]')) return
      if (e.key === 'PageUp') move(-view.clientHeight)
      if (e.key === 'ArrowUp') move(-40)
      if (e.key === 'End' || e.key === 'PageDown' || e.key === 'ArrowDown') move(1)
    }
    view.addEventListener('scroll', scroll)
    view.addEventListener('wheel', wheel, { passive: true })
    view.addEventListener('keydown', key)
    return () => {
      view.removeEventListener('scroll', scroll)
      view.removeEventListener('wheel', wheel)
      view.removeEventListener('keydown', key)
    }
  }, [mount, view, first, load, busy, error])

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
  const content = mount && (first || busy || error) && (
    <section className="wt-earlier" aria-label="小瓦往期消息">
      {busy && <div role="status">读取中…</div>}
      {error && (
        <div role="alert">
          {error}
          {target && (
            <Button size="sm" variant="ghost" onClick={() => load(160)}>
              重试
            </Button>
          )}
        </div>
      )}
      {first && (
        <div className="wt-transcript" aria-label="往期消息正文">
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
                  <div key={m.seq} className="wt-transcript-line" data-user={m.user}>
                    <small>
                      {m.user ? '我' : '小瓦'} · {new Date(m.time).toLocaleString('zh-CN')}
                    </small>
                    {m.user ? (
                      <div className="wt-bubble">{m.text}</div>
                    ) : (
                      <MarkdownText
                        labels={{
                          code: { copyLabel: '复制代码', copiedLabel: '已复制' },
                          footnotes: '注释',
                        }}
                        streaming={false}
                        omitHtml
                        text={m.text.replace(/!\[/g, '[')}
                      />
                    )}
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
  return (
    <>
      <span hidden ref={marker} />
      {content && createPortal(content, mount)}
    </>
  )
}
