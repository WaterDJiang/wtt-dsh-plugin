import React, { useState, useEffect } from 'react'
import { Button } from '@deepseek-ai/dsh-client-ui-primitives'
import { waitForSession } from './history.mjs'
import { SpacePicker } from './space-picker.jsx'
import { Entry, BotMenu, Glyph, rememberWorkspace } from './entry.jsx'
import logo from './assets/wattter-agent.png'
import { registerPanes, usePanels } from './panes.jsx'
import { ChannelDialog } from './channels-view.jsx'
import { TurnAnswers } from './team-chat.jsx'
import { TeamFrame } from './team-view.jsx'
import { panels, taskPanel, watchCommands } from './routes.mjs'

export const name = 'wtt-bot-client'
export const inject = [
  'slots',
  'locale',
  'layout',
  'uiWorkspace',
  'sessions',
  'workspaces',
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
  const refreshTeam = new Set()
  const drafts = new Map()
  const read = new Map()
  const onChange = (listener) => {
    refreshTeam.add(listener)
    return () => refreshTeam.delete(listener)
  }
  const navigate = registerPanes(
    ctx,
    async (action, data, signal) => {
      const result = await api(action, data, signal)
      if (action === 'bind')
        window.dispatchEvent(new CustomEvent('wtt-space-bound', { detail: data.sessionId }))
      if (action === 'saveProfile') for (const refresh of refreshTeam) refresh()
      if (
        (action === 'dispatch.lookup' && result.jobId) ||
        ['approve', 'start', 'retry', 'cancel'].includes(action) ||
        (action === 'job' && data.wait && !['generating', 'publishing'].includes(result.phase))
      )
        watchers.get(data.sessionId)?.()
      return result
    },
    async (sessionId, botId) => {
      const target = await api('team.direct', { sessionId, botId })
      if (ctx.uiSession.adapter.current.getSnapshot().key === sessionId) await activate(target)
    },
  )
  const memberMenus = new Map()
  const known = new Map()
  const directory = new Map()
  const pending = new Map()
  function verify(sessionId) {
    if (known.has(sessionId)) return Promise.resolve(known.get(sessionId))
    if (!pending.has(sessionId))
      pending.set(
        sessionId,
        api('owns', { sessionId })
          .then(({ owned, workspace, directory: initial }) => {
            if (owned) {
              known.set(sessionId, workspace)
              if (initial) directory.set(sessionId, initial)
            }
            return owned ? workspace : null
          })
          .finally(() => pending.delete(sessionId)),
      )
    return pending.get(sessionId)
  }
  async function activate({ sessionId, workspace, directory: initial }) {
    if (initial) directory.set(sessionId, initial)
    else directory.delete(sessionId)
    await waitForSession(ctx.sessions, sessionId)
    known.set(sessionId, workspace)
    await ctx.uiWorkspace.openSession(sessionId)
    rememberWorkspace(workspace, sessionId)
  }
  function Home() {
    return <Entry api={api} activate={activate} />
  }

  function Channels({ sessionId, close }) {
    const enabled = usePanels(ctx).includes('wtt-creation-workbench')
    const updated = () => {
      for (const refresh of refreshTeam) refresh()
    }
    return (
      <ChannelDialog
        {...{ enabled, api, sessionId, close, updated }}
        visit={async (target) => {
          await activate({ workspace: known.get(sessionId), sessionId: target })
          close()
        }}
      />
    )
  }
  function showMembers(sessionId) {
    const input = ctx.get('conversation')?.input
    const triggers = input?.inputTriggers?.(sessionId)
    if (!triggers || !memberMenus.has(sessionId)) return
    const keyboard = input.keyboard(sessionId)
    keyboard.focus()
    const { end } = keyboard.caretSpan()
    const { draft, draftRev } = keyboard.snapshot
    triggers.toggleSource('wtt-bot', {
      trigger: '@',
      query: '',
      quoted: false,
      position: draft.slice(0, end).trim() ? 'inline' : 'leading',
      span: { start: end, end, draftRev },
    })
  }

  function Dock({ sessionId, team, currentBot, spaceRequest, clearSpace }) {
    const [request, requestSpace] = useState(null)
    const [channelSession, channel] = useState(null)
    useEffect(() => {
      requestSpace(null)
      channel(null)
    }, [sessionId])
    const [verified, setVerified] = useState(null)
    const [error, setError] = useState('')
    const [progress, setProgress] = useState(null)
    const mine = sessionId && (known.has(sessionId) || verified === sessionId)
    useEffect(() => {
      setError('')
      if (!sessionId || mine) return
      let live = true
      verify(sessionId)
        .then((workspace) => {
          if (live && workspace) {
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
        if (key === 'wtt-creation-workbench' && !target) {
          api('space.list', { sessionId })
            .then(({ binding }) => navigate(sessionId, key, binding.canvas || undefined))
            .catch((e) => setError(e.message))
          return
        }
        navigate(sessionId, key, target)
      } catch (e) {
        setError(e.message)
      }
    }
    useEffect(() => {
      if (!mine || team) return
      const source = ctx.sessions.binding(sessionId)?.eventSource
      if (source) return watchCommands(source, open, requestSpace)
    }, [mine, sessionId, team])
    if (!mine) return null
    return (
      <div className="wtt-bot-dock" role="group" aria-label="WTT Bot">
        {!team && (
          <>
            <BotMenu
              {...{ api, activate, workspace: known.get(sessionId), open, notify: setError }}
              channels={() => channel(sessionId)}
            />
            {channelSession === sessionId && (
              <Channels sessionId={sessionId} close={() => channel(null)} />
            )}
            <span className="wb-vline" aria-hidden="true" />
          </>
        )}
        <SpacePicker
          key={sessionId}
          {...{ api, sessionId, open }}
          request={team ? spaceRequest : request}
          clear={team ? clearSpace : () => requestSpace(null)}
        />
        <div className="wb-tools">
          {!team && ctx.get('conversation')?.input?.inputTriggers && (
            <Button
              size="sm"
              variant="ghost"
              aria-label="点名成员"
              title="点名成员"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => showMembers(sessionId)}
            >
              @<span>成员</span>
            </Button>
          )}
          <Button
            size="sm"
            variant="ghost"
            data-view={taskPanel}
            aria-label="小瓦任务"
            title="小瓦任务"
            onClick={() =>
              open(taskPanel, currentBot ? { view: 'new', botId: currentBot } : undefined)
            }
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

  function Frame({ children }) {
    return (
      <TeamFrame
        {...{
          api,
          known,
          verify,
          activate,
          navigate,
          onChange,
          drafts,
          read,
          directory,
          memberMenus,
        }}
        ctx={ctx}
        Channels={Channels}
        Tools={Dock}
      >
        {children}
      </TeamFrame>
    )
  }
  ctx.slots.inject('conversation.chat.turnTail', () =>
    ctx.slots.register({ name: 'conversation.chat.turnTail', id }, TurnAnswers),
  )
  ctx.inject(['inputTriggers'], (scope) => {
    scope.effect(
      () =>
        scope.inputTriggers.registerSource({
          trigger: '@',
          name: 'wtt-bot',
          order: -10,
          showGroupTitle: false,
          async candidates({ sessionId }, { query, signal }) {
            const roster = memberMenus.get(sessionId)
            if (signal.aborted || !roster) return []
            const needle = query.trim().toLowerCase()
            return roster
              .filter(
                (b) => b.enabled && b.id !== 'xiaowa' && b.name.toLowerCase().includes(needle),
              )
              .map((b) => ({
                name: b.name,
                section: 'WTT Bot',
                description: b.mission.slice(0, 50),
                value: b.name,
              }))
          },
          onPick({ candidate, position, span }) {
            const gap = position === 'inline' && span.start === span.end ? ' ' : ''
            return { text: gap + '@' + candidate.value + ' ' }
          },
        }),
      'WTT Bot 成员点名',
    )
  })
  ctx.slots.inject('conversation.hero.frame', () =>
    ctx.slots.register({ name: 'conversation.hero.frame', id, order: -50 }, Frame),
  )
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
