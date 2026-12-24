import React, { useState, useEffect } from 'react'
import { Button } from '@deepseek-ai/dsh-client-ui-primitives'
import { waitForSession } from './history.mjs'
import { SpacePicker } from './space-picker.jsx'
import { Entry, rememberWorkspace } from './entry.jsx'
import logo from './assets/wattter-agent.png'
import { registerPanes, usePanels } from './panes.jsx'
import { ChannelDialog } from './channels-view.jsx'
import { TurnAnswers } from './team-chat.jsx'
import { TeamFrame } from './team-view.jsx'
import { watchCommands } from './routes.mjs'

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

export function apply(ctx) {
  const delegated = new Set()
  function modeChanged({ detail }) {
    if (!detail?.sessionId) return
    if (detail.delegated) delegated.add(detail.sessionId)
    else delegated.delete(detail.sessionId)
  }
  window.addEventListener('wtt-delegation', modeChanged)
  ctx.on('dispose', () => window.removeEventListener('wtt-delegation', modeChanged))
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
      const changedMemory =
        (action === 'team.memory' && data.op !== 'list') ||
        (data?.portrait && (action === 'saveMemory' || action === 'forgetMemory'))
      if ((action === 'learning' && data.op === 'review') || changedMemory)
        window.dispatchEvent(new CustomEvent('wtt-memory-refresh', { detail: data.sessionId }))
      if (action === 'bind')
        window.dispatchEvent(new CustomEvent('wtt-space-bound', { detail: data.sessionId }))
      if (
        (action === 'learning' && data.op !== 'status') ||
        changedMemory ||
        ['saveProfile', 'deleteProfile', 'restoreProfile', 'saveDefaults'].includes(action)
      )
        for (const refresh of refreshTeam) refresh()
      if (
        (action === 'dispatch.lookup' && result.jobId) ||
        ['approve', 'start', 'retry', 'cancel', 'project.canvas'].includes(action) ||
        (action === 'job' && data.wait && !['generating', 'publishing'].includes(result.phase))
      )
        for (const refresh of refreshTeam) refresh()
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

  function Dock({ sessionId, team, groupOwner, spaceRequest, clearSpace, renderFactorySlot }) {
    const [request, requestSpace] = useState(null)
    useEffect(() => {
      requestSpace(null)
    }, [sessionId])
    const [verified, setVerified] = useState(null)
    const [error, setError] = useState('')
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
      if (source) return watchCommands(source, open, requestSpace, () => delegated.has(sessionId))
    }, [mine, sessionId, team])
    if (!mine) return null
    return (
      <div className="wtt-bot-dock" role="group" aria-label="WTT Bot">
        <SpacePicker
          key={sessionId}
          {...{ api, sessionId, open, groupOwner, renderFactorySlot }}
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
        </div>
        {error && <span role="alert">{error}</span>}
      </div>
    )
  }

  function Frame({ children, renderFactorySlot }) {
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
        renderFactorySlot={renderFactorySlot}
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
