import React, { useMemo, useCallback, useSyncExternalStore } from 'react'
import { Button } from '@deepseek-ai/dsh-client-ui-primitives'
import { TaskPane } from './task-pane.jsx'
import { panels, taskPanel } from './routes.mjs'

export const tabId = (key) => 'bot-' + key
const scoped = (name) => 'wtt.bot.' + name
const scopeTree = (children) =>
  Object.fromEntries(Object.entries(children).map(([key, spec]) => [scoped(key), spec]))
const workbenchSlots = {
  'wtt.course.conversation': { kind: 'single', scope: 'session' },
  'wtt.course.documentPreview': { kind: 'single', scope: 'session' },
}

function useScopedProps(props) {
  const wrap = (fn) => fn && ((name, ...args) => fn(scoped(name), ...args))
  const renderSlot = useMemo(() => wrap(props.renderSlot), [props.renderSlot])
  const renderSlotChain = useMemo(() => wrap(props.renderSlotChain), [props.renderSlotChain])
  return { ...props, renderSlot, renderSlotChain }
}

// 与右栏插槽同生命周期，多个会话共用一份声明。原工作台仍使用自己的子树。
function mirrorWorkbench(slots) {
  let cleanup = [],
    busy = false
  const clear = () => {
    for (const stop of cleanup.splice(0).reverse()) stop()
  }
  function sync() {
    if (busy) return
    busy = true
    const seen = new Set()
    function copy(key) {
      if (seen.has(key)) return
      seen.add(key)
      cleanup.push(slots.subscribe(key, sync))
      for (const entry of slots.entriesOfSlot(key)) {
        const { inject, store, locale, select, children, component: Component } = entry
        cleanup.push(
          slots.register(
            {
              ...entry.options,
              inject,
              store,
              locale,
              select,
              name: scoped(key),
              ...(children ? { children: scopeTree(children) } : {}),
            },
            function Child(props) {
              const mapped = useScopedProps(props)
              return <Component {...mapped} />
            },
          ),
        )
        for (const child of Object.keys(children || {})) copy(child)
      }
    }
    try {
      clear()
      for (const key of Object.keys(workbenchSlots)) copy(key)
    } catch (error) {
      clear()
      throw error
    } finally {
      busy = false
    }
  }
  sync()
  return clear
}

export function usePanels(ctx) {
  const listen = useCallback((fn) => ctx.slots.subscribe('main', fn), [ctx])
  const read = () =>
    ctx.slots
      .entries('main')
      .map((e) => e.options.key)
      .join(',')
  return useSyncExternalStore(listen, read).split(',')
}

function Related({ request, panel, api, sessionId, jump }) {
  const [error, fail] = React.useState('')
  const fromExam = panel === 'wtt-course-exam'
  async function follow() {
    try {
      const { receipt, source, blocked } = await api('job', { sessionId, id: request.examJobId })
      if (blocked || !receipt) throw Error(blocked || '原回执已不可用')
      const target = fromExam
        ? source
        : {
            courseId: receipt.courseId,
            paperId: receipt.paperId,
            title: source.title,
            number: source.number,
          }
      jump(fromExam ? 'wtt-creation-workbench' : 'wtt-course-exam', {
        ...target,
        examJobId: request.examJobId,
      })
    } catch (e) {
      fail(e.message)
    }
  }
  return (
    <div className="wb-related">
      <span>
        {request.title} · V{request.number}
      </span>
      <Button type="button" size="sm" variant="ghost" onClick={follow}>
        {fromExam ? '回到采用稿' : '打开对应试卷'}
      </Button>
      {error && <span role="alert">{error}</span>}
    </div>
  )
}

export function registerPanes(ctx, api, chat) {
  const { slots } = ctx
  let ticket = 0
  const requests = new Map(),
    listeners = new Set(),
    drafts = new Map()
  function open(sessionId, key, target) {
    if (
      ctx.uiSession.adapter.current.getSnapshot().key !== sessionId ||
      ctx.layout.panelInfo.getSnapshot().activePanelId !== null
    )
      return
    if (key !== taskPanel && !slots.entries('main').some((e) => e.options.key === key))
      throw Error(panels.find((p) => p[0] === key)[2] + '未启用')
    if (target) {
      requests.set(sessionId + '|' + key, { ...target, ticket: ++ticket })
      for (const notify of listeners) notify()
    }
    ctx.sidebarRight.openTab(tabId(key))
  }
  const subscribe = (fn) => {
    listeners.add(fn)
    return () => listeners.delete(fn)
  }
  for (const [key, label] of [...panels, [taskPanel, '任务']]) {
    const id = tabId(key)
    const workbench = key === panels[0][0]
    ctx.effect(() =>
      ctx.sidebarRightTabs.register({ id, kind: id, title: () => label, keepMounted: true }),
    )
    ctx.effect(() =>
      slots.inject('sidebar.right.pane.tab', () =>
        slots.register(
          {
            name: 'sidebar.right.pane.tab',
            key: id,
            ...(workbench ? { children: scopeTree(workbenchSlots) } : {}),
          },
          function Pane(props) {
            const watch = useCallback((fn) => slots.subscribe('main', fn), [])
            const entry = useSyncExternalStore(watch, () =>
              slots.entries('main').find((e) => e.options.key === key),
            )
            const injected = useMemo(() => entry?.inject?.() || {}, [entry])
            const mapped = useScopedProps(props)
            const session = props.sessionId
            const local = useMemo(() => {
              if (!drafts.has(session)) drafts.set(session, { forms: new Map(), profiles: new Map() })
              return drafts.get(session)
            }, [session])
            const handle = session + '|' + key
            const request = useSyncExternalStore(subscribe, () => requests.get(handle))
            React.useEffect(
              () => () => {
                if (request && requests.get(handle) === request) requests.delete(handle)
              },
              [request, handle],
            )
            const jump = useCallback((name, target) => open(session, name, target), [session])
            return (
              <div className="wtt-bot-pane" data-panel={key}>
                {key === taskPanel ? (
                  <TaskPane
                    key={session}
                    {...props}
                    ctx={ctx}
                    api={api}
                    chat={(botId) => chat(session, botId)}
                    jump={jump}
                    request={request}
                    local={local}
                  />
                ) : entry ? (
                  <div className="wb-surface">
                    {request?.examJobId && (
                      <Related
                        key={request.ticket}
                        sessionId={session}
                        request={request}
                        panel={key}
                        api={api}
                        jump={jump}
                      />
                    )}
                    <div className="wb-original">
                      <entry.component {...mapped} {...injected} botTarget={request} />
                    </div>
                  </div>
                ) : (
                  <p>请启用 WTT {label}插件</p>
                )}
              </div>
            )
          },
        ),
      ),
    )
  }
  ctx.effect(() => slots.inject(scoped('wtt.course.conversation'), () => mirrorWorkbench(slots)))
  return open
}
