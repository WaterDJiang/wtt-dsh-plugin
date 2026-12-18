import React, { useLayoutEffect, useState } from 'react'
import {
  Button,
  Menu,
  Input,
  IconUsersOutlineRegular as Users,
  IconLinkOutlineRegular as Link,
  IconSettingsOutlineRegular as Settings,
} from '@deepseek-ai/dsh-client-ui-primitives'
import logo from './assets/wattter-agent.png'
import { taskPanel } from './routes.mjs'

const paths = {
  'wtt-bot-tasks': 'M9 5h11M9 12h11M9 19h11M2 5l1.5 1.5L6 3M2 12l1.5 1.5L6 10M2 19l1.5 1.5L6 17',
  'wtt-creation-workbench': 'M14 5l5 5M4 15L16 3q1.5-1.5 3 0l2 2q1.5 1.5 0 3L9 20l-6 1zM13 21h8',
  'wtt-wanalysis': 'M3 5v15h18M6 15l5-6 4 3 6-8M16 4h5v5',
  'wtt-course-exam': 'M9 4H5v17h14V4h-4M9 2h6v4H9zM9 12l2 2 4-4M9 17h6',
  'wtt-knowledge': 'M12 6Q8 3 2 4v15q6-1 10 2 4-3 10-2V4q-6-1-10 2v15',
  slides: 'M2 4h20M4 4v12h16V4M12 16v5M8 21h8M8 12l3-3 3 2 2-3',
  down: 'M6 9l6 6 6-6',
  next: 'M5 12h14M13 6l6 6-6 6',
  add: 'M5 12h14M12 5v14',
  dots: 'M5 12h.3M12 12h.3M19 12h.3',
  history: 'M3 5v5h5M3 10a9 9 0 1 1 2 8M12 7v5l3 2',
  bots: 'M7 7h10q3 0 3 3v7q0 3-3 3H7q-3 0-3-3v-7q0-3 3-3zM12 7V3M10 3h4M9 12v2M15 12v2M2 12v3M22 12v3',
  folder: 'M2 6q0-2 2-2h5l3 3h8q2 0 2 2v9q0 2-2 2H4q-2 0-2-2Z',
}
export function Glyph({ name, size = 16 }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[name]} />
    </svg>
  )
}
const storageKey = 'wtt-bot.workspace'
export function lastWorkspace() {
  try {
    return localStorage.getItem(storageKey) || ''
  } catch {
    return ''
  }
}
export function recentConversation(id) {
  try {
    return localStorage.getItem('wtt-bot.native.' + id)
  } catch {}
}
export function rememberWorkspace(id, sessionId, native = false) {
  try {
    localStorage.setItem(storageKey, id)
    if (native) localStorage.setItem('wtt-bot.native.' + id, sessionId)
    if (sessionId) localStorage.setItem('wtt-bot.recent.' + id, sessionId)
  } catch {
    /* 私密窗口只保留本次会话 */
  }
}
const titleOf = (w) =>
  w.title === 'default-workspace'
    ? '默认工作区'
    : w.title || w.path.split('/').filter(Boolean).at(-1) || w.path
function label(w, items) {
  return items.some((x) => x.id !== w.id && titleOf(x) === titleOf(w))
    ? titleOf(w) + ' · ' + w.path
    : titleOf(w)
}

export function Entry({ api, activate }) {
  const [items, set] = useState(null)
  const [error, notify] = useState('')
  const [term, search] = useState('')
  const [busy, lock] = useState(false)
  async function run(action, workspace, signal) {
    notify('')
    lock(true)
    try {
      let recent
      if (action === 'entry' && workspace) {
        try {
          recent = localStorage.getItem('wtt-bot.recent.' + workspace)
        } catch {}
      }
      if (action === 'open') recent = recentConversation(workspace)
      const result = await api(action, { workspace, recent }, signal)
      if (signal?.aborted) return
      if (result.sessionId) await activate(result)
      else set(result.items)
    } catch (e) {
      if (!signal?.aborted) notify(e.message)
    } finally {
      if (!signal?.aborted) lock(false)
    }
  }
  useLayoutEffect(() => {
    const abort = new AbortController()
    run('entry', lastWorkspace(), abort.signal)
    return () => abort.abort()
  }, [])
  const filtered = items?.filter((w) =>
    (titleOf(w) + ' ' + w.path).toLowerCase().includes(term.trim().toLowerCase()),
  )
  if (!items && !error)
    return (
      <main className="wtt-bot-home" aria-busy="true">
        <span role="status">正在打开小瓦…</span>
      </main>
    )
  return (
    <main className="wtt-bot-home">
      <div>
        <img src={logo} width="42" height="42" alt="" />
        <h1>{!items?.length ? 'WTT Bot' : '和小瓦在哪个工作区聊？'}</h1>
        {items?.length === 0 && (
          <Button disabled={busy} variant="primary" onClick={() => run('init')}>
            创建工作区 ~/WTT Bot
          </Button>
        )}
        {!!items?.length && (
          <>
            {items.length > 5 && (
              <Input
                placeholder="搜索工作区"
                aria-label="搜索工作区"
                value={term}
                onChange={(e) => search(e.target.value)}
              />
            )}
            <div className="wb-spaces" role="group" aria-label="工作区">
              {filtered.map((w) => (
                <button
                  type="button"
                  key={w.id}
                  disabled={busy}
                  title={w.path}
                  data-workspace={w.id}
                  onClick={() => run('open', w.id)}
                >
                  <Glyph name="folder" size={19} />
                  <span dir="auto">{label(w, items)}</span>
                  <Glyph name="next" />
                </button>
              ))}
              {!filtered.length && <p>没有匹配的工作区</p>}
            </div>
          </>
        )}
        {error && (
          <div role="alert">
            {error}{' '}
            <Button variant="outline" disabled={busy} onClick={() => run('list')}>
              重新选择
            </Button>
          </div>
        )}
      </div>
    </main>
  )
}

const management = [
  { id: 'manage', label: '机器人管理', icon: <Glyph name="bots" /> },
  { id: 'channels', label: '第三方连接', icon: <Link size={16} /> },
]

export function Management({ manage, channels }) {
  const [open, toggle] = useState(false)
  return (
    <Menu
      open={open}
      autoFocus
      portal
      side="top"
      onClose={() => toggle(false)}
      anchor={
        <button
          type="button"
          className="wt-manage"
          aria-label="管理"
          aria-haspopup="menu"
          aria-expanded={open}
          onClick={() => toggle((v) => !v)}
        >
          <Settings size={17} />
          管理
          <Glyph name="down" size={13} />
        </button>
      }
      items={management}
      onSelect={(key) => {
        toggle(false)
        if (key === 'manage') manage()
        else if (key === 'channels') channels()
      }}
    />
  )
}

export function BotMenu({ api, activate, workspace, open, notify, channels }) {
  const [visible, show] = useState(false)
  const [busy, lock] = useState(false)
  const [items, set] = useState()
  function toggle() {
    if (!visible)
      api('list')
        .then((r) => set(r.items))
        .catch((e) => notify(e.message))
    show((v) => !v)
  }
  async function select(key) {
    show(false)
    if (key === 'channels') return channels()
    if (key === 'workbench') return open(taskPanel, { view: 'new', workbench: true })
    if (key === 'create') return open(taskPanel, { view: 'manage', create: {} })
    if (key === 'history' || key === 'manage') return open(taskPanel, { view: key })
    if (busy) return
    lock(true)
    notify('')
    try {
      await activate(
        await api(key === 'new' ? 'new' : 'open', {
          workspace: key === 'new' ? workspace : key.slice(3),
          recent: key === 'new' ? undefined : recentConversation(key.slice(3)),
        }),
      )
    } catch (e) {
      notify(e.message)
    } finally {
      lock(false)
    }
  }
  const actions = [
    { id: 'new', label: '新对话', icon: <Glyph name="add" /> },
    { id: 'workbench', label: '交给工作台', icon: <Glyph name="wtt-creation-workbench" /> },
    { id: 'history', label: '任务记录', icon: <Glyph name="history" /> },
    { id: 'create', label: '新建机器人', icon: <Glyph name="add" /> },
    { id: 'manage-menu', label: '管理', icon: <Settings size={16} />, submenu: management },
  ]
  if (items?.length > 1)
    actions.push({
      id: 'spaces',
      label: '切换 DSH 工作区',
      icon: <Glyph name="folder" />,
      submenu: items.map((w) => ({
        id: 'ws:' + w.id,
        label: label(w, items),
        disabled: w.id === workspace,
      })),
    })
  return (
    <Menu
      open={visible}
      onClose={() => show(false)}
      autoFocus
      portal
      side="top"
      anchor={
        <Button
          type="button"
          size="sm"
          variant="ghost"
          className="wb-trigger"
          title="小瓦菜单"
          aria-label="小瓦菜单"
          aria-haspopup="menu"
          aria-expanded={visible}
          disabled={busy}
          onClick={toggle}
        >
          <img src={logo} alt="" width="18" height="18" />
          <strong>小瓦</strong>
          <Glyph name="down" size={12} />
        </Button>
      }
      items={actions}
      onSelect={select}
    />
  )
}

const glyphs = {
  lesson: 'slides',
  exam: 'wtt-course-exam',
  writer: 'wtt-creation-workbench',
  reader: 'wtt-knowledge',
  analyst: 'wtt-wanalysis',
}
export function Face({ bot, size = 29 }) {
  if (bot?.id === 'xiaowa')
    return <img className="wt-logo" src={logo} width={size} height={size} alt="" />
  const glyph = bot?.avatar || bot?.kind
  return (
    <span
      className="wt-face"
      data-kind={glyph}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      {bot && glyph === 'initial' ? (
        <b style={{ fontSize: Math.round(size * 0.52) }}>
          {Array.from(bot.name?.trim() || '名')[0]}
        </b>
      ) : bot ? (
        <Glyph name={glyphs[glyph] || 'bots'} size={Math.round(size * 0.57)} />
      ) : (
        <Users size={Math.round(size * 0.61)} />
      )}
    </span>
  )
}
