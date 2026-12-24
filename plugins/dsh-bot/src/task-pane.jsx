import React, { useCallback, useState, useRef, useEffect, useSyncExternalStore, useId } from 'react'
import { SegmentedControl } from '@deepseek-ai/dsh-client-ui-primitives'
import { Btn, ErrorText } from './task-common.jsx'
import { LearningPanel } from './learning-panel.jsx'
import { Manage } from './profiles-view.jsx'
import { NewTask } from './task-form.jsx'
import { History, Detail } from './task-detail.jsx'

const tabs = [
  { value: 'new', label: '新任务' },
  { value: 'history', label: '任务记录' },
  { value: 'manage', label: '机器人' },
  { value: 'learning', label: '记忆' },
]
export function TaskPane({
  ctx,
  sessionId,
  api,
  chat,
  request,
  jump,
  local,
  useMobile,
  useDocumentPortal,
  useTabInfo,
}) {
  const { tab } = useTabInfo()
  const visible = tab.visible
  const area = useRef(),
    ref = useRef(0),
    loaded = useRef(0),
    pending = useRef(false)
  const [data, put] = useState(null)
  const [error, alert] = useState('')
  const [busy, wait] = useState(false)
  const [screen, set] = useState({ view: 'new' })
  const [rows, list] = useState(null)
  const [refresh, reset] = useState(0)
  const [job, select] = useState(null)
  const received = useRef(null)
  const id = useId()
  const watch = useCallback((fn) => ctx.slots.subscribe('main', fn), [ctx])
  const addons = useSyncExternalStore(watch, () =>
    ctx.slots
      .entries('main')
      .map((e) => e.options.key)
      .join(','),
  ).split(',')
  const call = useCallback(
    (action, p, signal) => api(action, { ...p, sessionId }, signal),
    [sessionId, api],
  )
  const reload = useCallback(async () => {
    const key = ++loaded.current
    const value = await call('context')
    if (key === loaded.current) put({ ...value, nonce: key })
    return value
  }, [call])
  function navigate(next) {
    alert('')
    ref.current++
    select(null)
    set({ ...next, key: ref.current })
    area.current?.scrollTo(0, 0)
  }
  const showJob = (jobId, page) => navigate({ view: 'history', jobId, page })
  const manage = (botId) => navigate({ view: 'manage', botId })
  const onNew = (initial) => navigate({ ...initial, view: 'new' })
  const perform = async (task) => {
    if (pending.current) return
    pending.current = true
    wait(true)
    alert('')
    try {
      await task()
    } catch (e) {
      alert(e.message)
    } finally {
      wait(false)
      pending.current = false
    }
  }
  const update = useCallback(
    async (jobId, command) => {
      const key = ref.current
      if (jobId) {
        const reply = await command?.()
        if (key !== ref.current) return
        const item =
          reply?.id === jobId && Object.hasOwn(reply, 'blocked')
            ? reply
            : await call('job', { id: jobId })
        if (key === ref.current) {
          select((old) => (old?.id === jobId && old.revision > item.revision ? old : item))
          received.current = { key, item }
          reset((n) => n + 1)
        }
      } else {
        const all = await call('jobs')
        if (key === ref.current) list(all)
      }
    },
    [call],
  )
  useEffect(() => {
    if (!visible) return
    let live = true
    reload().catch((e) => {
      if (live) alert(e.message)
    })
    return () => {
      live = false
    }
  }, [visible, reload, request])
  useEffect(() => {
    if (!request) return
    const key = ref.current
    let live = true
    if (request.dispatch) {
      navigate({ view: 'history', waiting: true })
      const current = ref.current
      async function follow() {
        for (let i = 0; i < 35 && live && current === ref.current; i++) {
          const result = await call('dispatch.lookup', { rpc: request.dispatch })
          if (!live || current !== ref.current) return
          if (result.jobId) {
            showJob(result.jobId)
            return
          }
          await new Promise((resolve) => setTimeout(resolve, Math.min(600, 60 + i * 60)))
        }
        if (live && current === ref.current) throw Error('尚未收到任务回执，请在任务记录核对')
      }
      follow().catch((e) => {
        if (live && current === ref.current) {
          navigate({ view: 'history' })
          alert(e.message)
        }
      })
    } else if (request.adopt || request.page) {
      call('jobs')
        .then(async (records) => {
          const row = records.find(
            (j) =>
              j.kind === 'lesson' &&
              (j.phase === 'completed' || (request.page && j.phase === 'review')),
          )
          if (!live || key !== ref.current) return
          if (!row) {
            navigate({ view: 'history' })
            alert('请先在本会话中选择已交付的课件')
            return
          }
          if (request.page) {
            showJob(row.id, request.page)
            return
          }
          const parent = await call('job', { id: row.id })
          if (!live || key !== ref.current) return
          if (!parent.receipt) {
            showJob(row.id)
            return
          }
          onNew({ ...request, parent })
        })
        .catch((e) => {
          if (live) alert(e.message)
        })
    } else navigate(request)
    return () => {
      live = false
    }
  }, [request, call])
  useEffect(() => {
    if (!visible || screen.waiting || screen.view !== 'history') return
    const key = ref.current
    const abort = new AbortController()
    const isActive = (j) => ['generating', 'publishing'].includes(j.phase)
    let live = true,
      timer
    async function poll(revision) {
      if (!live || key !== ref.current) return
      try {
        const fields = screen.jobId
          ? { id: screen.jobId, ...(revision != null ? { revision, wait: true } : {}) }
          : {}
        const item = await call(screen.jobId ? 'job' : 'jobs', fields, abort.signal)
        if (!live || key !== ref.current) return
        if (screen.jobId) {
          select((old) =>
            old?.id === item.id &&
            (old.revision > item.revision ||
              (old.revision === item.revision &&
                old.blocked === item.blocked &&
                old.headVersionId === item.headVersionId))
              ? old
              : item,
          )
          if (item.project && isActive(item)) {
            timer = setTimeout(poll, 1000)
            return
          } else if (isActive(item)) return void poll(item.revision)
          // 已显示预览仍须复核撤权和原件变化。
          if (item.draft || item.quotes?.length || item.blocked) timer = setTimeout(poll, 5500)
        } else {
          list(item)
          timer = setTimeout(poll, item.some(isActive) ? 1000 : 10000)
        }
      } catch (e) {
        if (live && key === ref.current) alert(e.message)
      }
    }
    const last = received.current
    received.current = null
    if (last?.key === key && last.item.id === screen.jobId) {
      if (isActive(last.item)) poll(last.item.revision)
      else if (last.item.draft || last.item.quotes?.length || last.item.blocked)
        timer = setTimeout(poll, 5500)
    } else poll()
    return () => {
      live = false
      abort.abort()
      clearTimeout(timer)
    }
  }, [visible, screen, call, refresh])
  useEffect(() => {
    if (!visible || screen.view !== 'history') return
    function refreshTask({ detail }) {
      if (detail?.sessionId !== sessionId || (screen.jobId && screen.jobId !== detail.id)) return
      update(screen.jobId).catch((e) => alert(e.message))
    }
    window.addEventListener('wtt-task-updated', refreshTask)
    return () => window.removeEventListener('wtt-task-updated', refreshTask)
  }, [sessionId, screen, update, visible])
  useEffect(() => {
    function refreshSpace(e) {
      if (e.detail !== sessionId || !visible) return
      reload()
        .then(() => {
          if (screen.jobId) return update(screen.jobId)
        })
        .catch((e) => alert(e.message))
    }
    window.addEventListener('wtt-space-refresh', refreshSpace)
    return () => window.removeEventListener('wtt-space-refresh', refreshSpace)
  }, [sessionId, screen.jobId, update, reload, visible])
  const props = { data, busy, call, jump, perform, manage, onNew, showJob, local }
  return (
    <div className="wb-tasks" ref={area}>
      <header>
        <SegmentedControl
          id={id}
          label="小瓦任务"
          value={screen.view}
          options={tabs}
          disabled={busy}
          onChange={(view) => navigate({ view })}
        />
        <Btn
          quiet
          disabled={busy}
          run={() =>
            perform(async () => {
              await reload()
              if (screen.view === 'history') await update(screen.jobId)
            })
          }
        >
          刷新
        </Btn>
      </header>
      <div
        className="wb-content"
        role="tabpanel"
        id={id + '-' + screen.view + '-panel'}
        aria-labelledby={id + '-' + screen.view}
      >
        <ErrorText>{error}</ErrorText>
        {data?.issues?.map((e, i) => (
          <ErrorText key={i}>{e}</ErrorText>
        ))}
        {!data ? (
          !error && <p>正在读取项目…</p>
        ) : screen.waiting ? (
          <p role="status">小瓦正在接收任务…</p>
        ) : screen.view === 'learning' ? (
          <LearningPanel
            key={data.nonce}
            {...{ ctx, useMobile, useDocumentPortal, call, perform, busy, data }}
          />
        ) : screen.view === 'manage' ? (
          <Manage
            {...props}
            key={screen.key}
            {...{
              ctx,
              useMobile,
              useDocumentPortal,
              addons,
              reload,
              initial: screen.botId,
              create: screen.create,
              chat,
            }}
            openLearning={() => navigate({ view: 'learning' })}
            onMove={() => {
              alert('')
              area.current?.scrollTo(0, 0)
            }}
          />
        ) : screen.view === 'history' ? (
          screen.jobId ? (
            <Detail
              {...props}
              key={screen.key}
              job={job}
              page={screen.page}
              back={() => navigate({ view: 'history' })}
              update={update}
            />
          ) : (
            <History {...props} rows={rows} />
          )
        ) : (
          <NewTask
            key={screen.key}
            {...props}
            initial={screen}
            onBinding={(binding) => put((old) => ({ ...old, binding }))}
          />
        )}
      </div>
    </div>
  )
}
