import React, { useState, useEffect } from 'react'
import { Button } from '@deepseek-ai/dsh-client-ui-primitives'
import { Entry, BotMenu, Glyph, rememberWorkspace } from './entry.jsx'
import logo from './assets/wattter-agent.png'
import { registerPanes, usePanels } from './panes.jsx'
import { panels, taskPanel, watchCommands } from './routes.mjs'

export const name = 'wtt-bot-client'
export const inject = [
  'slots',
  'locale',
  'layout',
  'uiWorkspace',
  'sessions',
  'uiSession',
  'sidebarRight',
  'sidebarRightTabs',
]
const id = 'wtt-bot'

async function api(action, data, signal) {
  const res = await fetch(new URL('api/wtt-bot', document.baseURI), {
    method: 'POST',
    signal,
    headers: { 'content-type': 'application/json', 'x-wtt-bot': '1' },
    body: JSON.stringify({ action, ...data }),
  })
  const value = await res.json()
  if (!res.ok) throw Error(value.error || '请求失败')
  return value
}

function Brand() {
  return <img src={logo} alt="" style={{ width: 18, height: 18, flex: 'none' }} />
}

function Choices({ ctx, onOpen }) {
  const available = usePanels(ctx)
  return panels.map(([key, short, title]) => {
    const enabled = available.includes(key)
    return (
      <Button
        key={key}
        size="sm"
        variant="ghost"
        type="button"
        data-view={key}
        disabled={!enabled}
        title={enabled ? title : title + '未启用'}
        aria-label={enabled ? title : title + '未启用'}
        onClick={() => onOpen(key)}
      >
        <Glyph name={key} />
        <span>{short}</span>
      </Button>
    )
  })
}

export function apply(ctx) {
  const watchers = new Map()
  const navigate = registerPanes(ctx, async (action, data, signal) => {
    const result = await api(action, data, signal)
    if (
      ['approve', 'start', 'retry', 'cancel'].includes(action) ||
      (action === 'job' && data.wait && !['generating', 'publishing'].includes(result.phase))
    )
      watchers.get(data.sessionId)?.()
    return result
  })
  const known = new Map()
  async function activate({ sessionId, workspace }) {
    known.set(sessionId, workspace)
    await ctx.uiWorkspace.openSession(sessionId)
    rememberWorkspace(workspace)
  }
  function Home() {
    return <Entry api={api} activate={activate} />
  }

  function Dock({ sessionId }) {
    const [verified, setVerified] = useState(null)
    const [error, setError] = useState('')
    const [progress, setProgress] = useState(null)
    const mine = sessionId && (known.has(sessionId) || verified === sessionId)
    useEffect(() => {
      setError('')
      if (!sessionId || mine) return
      let live = true
      api('owns', { sessionId })
        .then(({ owned, workspace }) => {
          if (live && owned) {
            known.set(sessionId, workspace)
            setVerified(sessionId)
          }
        })
        .catch((e) => console.warn('WTT Bot 会话检查失败', e.message))
      return () => {
        live = false
      }
    }, [sessionId, mine])
    useEffect(() => {
      if (!mine) return
      let live = true,
        serial = 0,
        timer
      async function sync() {
        const current = ++serial
        clearTimeout(timer)
        try {
          const list = await api('jobs', { sessionId })
          if (!live || current !== serial) return
          const pending = list.filter((j) => j.phase === 'review').length
          const active = list.filter((j) => ['generating', 'publishing'].includes(j.phase)).length
          const interrupted = list.filter((j) => j.phase === 'interrupted').length
          const label = pending
            ? pending + ' 待确认'
            : active
              ? active + ' 进行中'
              : interrupted
                ? interrupted + ' 待恢复'
                : ''
          const matches = list.filter((j) =>
            pending
              ? j.phase === 'review'
              : active
                ? ['generating', 'publishing'].includes(j.phase)
                : j.phase === 'interrupted',
          )
          setProgress({ sessionId, label, jobId: matches.length === 1 ? matches[0].id : undefined })
          if (active) timer = setTimeout(sync, 1300)
        } catch (e) {
          if (live) setError(e.message)
        }
      }
      watchers.set(sessionId, sync)
      sync()
      return () => {
        live = false
        clearTimeout(timer)
        if (watchers.get(sessionId) === sync) watchers.delete(sessionId)
      }
    }, [mine, sessionId])
    function open(key, target) {
      try {
        setError('')
        navigate(sessionId, key, target)
      } catch (e) {
        setError(e.message)
      }
    }
    useEffect(() => {
      if (!mine) return
      const source = ctx.sessions.binding(sessionId)?.eventSource
      if (source) return watchCommands(source, open)
    }, [mine, sessionId])
    if (!mine) return null
    return (
      <div className="wtt-bot-dock" role="group" aria-label="WTT Bot">
        <BotMenu {...{ api, activate, workspace: known.get(sessionId), open, notify: setError }} />
        <span className="wb-vline" aria-hidden="true" />
        <div className="wb-tools">
          <Button
            size="sm"
            variant="ghost"
            data-view={taskPanel}
            aria-label="小瓦任务"
            title="小瓦任务"
            onClick={() => open(taskPanel)}
          >
            <Glyph name={taskPanel} />
            <span>任务</span>
          </Button>
          <Choices ctx={ctx} onOpen={open} />
        </div>
        {progress?.sessionId === sessionId && progress.label && (
          <Button
            size="sm"
            variant="outline"
            className="wb-progress"
            onClick={() => open(taskPanel, { view: 'history', jobId: progress.jobId })}
          >
            {progress.label}
          </Button>
        )}
        {error && <span role="alert">{error}</span>}
      </div>
    )
  }

  ctx.slots.inject('main', () => ctx.slots.register({ name: 'main', key: id }, Home))
  ctx.slots.inject('sidebar.panellist', () =>
    ctx.slots.register(
      {
        name: 'sidebar.panellist',
        id,
        order: 9,
        label: 'WTT Bot',
      },
      Brand,
    ),
  )
  const ChatTools = React.memo(Dock, (old, next) => old.sessionId === next.sessionId)
  ctx.slots.inject('conversation.input.dock', () =>
    ctx.slots.register(
      {
        name: 'conversation.input.dock',
        id,
        order: 2,
      },
      ChatTools,
    ),
  )
}
