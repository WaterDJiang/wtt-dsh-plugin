import { MemoryCard } from './memory-card.jsx'
import { CanvasApproval } from './canvas-approval.jsx'
import { groupIntent } from './group-work.mjs'
import { delegatedText } from './delegation.mjs'
import { TurnTask } from './turn-task.jsx'
import React, { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react'
import {
  Button,
  MarkdownText,
  IconSendOutlineRegular as Send,
  IconStopFillRegular as Stop,
  IconCloseOutlineRegular as Close,
  IconCopyOutlineRegular as Copy,
  IconQuoteOutlineRegular as Quote,
  IconSettingsOutlineRegular as Settings,
  IconChevronDownOutlineRegular as Down,
  IconUsersOutlineRegular as Users,
} from '@deepseek-ai/dsh-client-ui-primitives'
import { Glyph, Face } from './entry.jsx'
import { chief, planTurn, withoutMentions } from './team-routing.mjs'
import { taskCommand, taskPanel, route, spaceCommand } from './routes.mjs'

const labels = { code: { copyLabel: '复制代码', copiedLabel: '已复制' }, footnotes: '注释' }
const stages = { plan: '分工', contribute: '协作', summary: '汇总' }
const tasks = {
  lesson: '准备课件',
  exam: '准备出题',
  analyst: '打开看盘任务',
  writer: '准备创作',
  reader: '检索资料',
}
const prompts = {
  lesson: '帮我把一堂 45 分钟的 AI 入门课拆成三个环节',
  exam: '怎样出题才能检验学员是否真的会用？',
  analyst: '帮我梳理一份看盘时要核对的数据清单',
  reader: '怎样从课程资料中找出值得引用的原文？',
  writer: '帮我想三个吸引读者的开头',
}
function summary(text) {
  return text
    .replace(/\*\*|__/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 130)
}
function taskLabel(bot) {
  if (bot?.kind !== 'custom') return tasks[bot?.kind]
  return bot.tasks.length > 1 ? '准备任务' : tasks[bot.tasks[0]]
}
function taskInput(bot, text = '') {
  if (!bot || bot.id === chief.id) return { view: 'new' }
  const goal = text.replace(/\s+/g, ' ').trim()
  const command = taskCommand(goal)
  return {
    view: 'new',
    botId: bot.id,
    kind: bot.tasks?.[0] || bot.kind,
    ...(goal && goal.length <= 2000 ? { goal } : {}),
    ...(bot.tasks?.includes(command?.kind) ? command : {}),
  }
}

function usePosts(call, sessionId, reload, roster, last) {
  const [list, update] = useState(null)
  const [questions, inbox] = useState([])
  const [active, setActive] = useState(null)
  const [error, fail] = useState('')
  const [more, show] = useState(false)
  const loadedEarlier = useRef(false)
  const [version, refresh] = useState(0)
  const paging = useRef(false)
  const lastTop = useRef(0)
  const scroll = useRef(null),
    pinned = useRef(true),
    anchor = useRef(null)
  const [away, setAway] = useState(false)
  const revision = useRef(null)
  const request = useRef(0)
  const sync = () => refresh((v) => v + 1)
  useEffect(() => {
    let timer, first, turn, serial
    const abort = new AbortController()
    const ticket = ++request.current
    async function poll() {
      try {
        const result = await call('history', { after: first, turn, serial }, abort.signal)
        if (abort.signal.aborted || ticket !== request.current) return
        fail('')
        if (revision.current && revision.current !== result.revision) reload()
        revision.current = result.revision
        if (!first && !loadedEarlier.current) show(result.more)
        const start = result.items[0]?.seq
        update((old) => {
          if (!start || !old) return result.items
          const before = old.filter((r) => r.seq < start)
          return [...before, ...result.items]
        })
        setActive(result.active)
        inbox(result.pending || [])
        if (result.active) {
          first = result.first
          turn = result.active
          serial = result.serial
          timer = setTimeout(poll, 48)
        } else {
          if (first || version) reload()
        }
      } catch (e) {
        if (!abort.signal.aborted) fail(e.message)
      }
    }
    poll()
    const refreshMemory = (e) => {
      if (e.detail === sessionId) sync()
    }
    window.addEventListener('wtt-memory-refresh', refreshMemory)
    const focus = () => sync()
    window.addEventListener('focus', focus)
    return () => {
      abort.abort()
      clearTimeout(timer)
      window.removeEventListener('wtt-memory-refresh', refreshMemory)
      window.removeEventListener('focus', focus)
    }
  }, [call, version, reload, sessionId, last])
  // 只复核已经显示的专属回复。旧页也随权限变化隐藏，不周期性重传整页正文。
  const restricted = list
    ?.filter((r) => r.protected && r.status === 'done')
    .map((r) => r.seq)
    .join(',')
  const profileKey = roster.map((p) => p.id + ':' + p.revision).join(',')
  useEffect(() => {
    if (!restricted) return
    const ids = restricted.split(',').map(Number)
    let timer
    const ctrl = new AbortController()
    const hide = (hidden, message) => {
      if (hidden.length && !ctrl.signal.aborted)
        update((rows) =>
          rows.map((r) =>
            hidden.includes(r.seq) ? { ...r, text: '', status: 'restricted', error: message } : r,
          ),
        )
    }
    const check = async () => {
      try {
        for (let i = 0; i < ids.length; i += 40) {
          const { hidden } = await call('history', { checks: ids.slice(i, i + 40) }, ctrl.signal)
          hide(hidden, '机器人、资料或记忆已变化，已隐藏此条回复')
        }
        if (!ctrl.signal.aborted) timer = setTimeout(check, 9000)
      } catch {
        hide(ids, '权限核对失败，已隐藏回复，请重新打开会话')
      }
    }
    check()
    return () => {
      ctrl.abort()
      clearTimeout(timer)
    }
  }, [call, restricted, profileKey, version])
  function readPosition() {
    const el = scroll.current
    if (!el) return
    // 程序贴底产生的 scroll 可能晚于附件增高，不能把它当成用户上翻。
    if (pinned.current && el.scrollTop >= lastTop.current) {
      lastTop.current = el.scrollTop
      return
    }
    if (el.scrollTop < lastTop.current && el.scrollTop <= 48) older()
    lastTop.current = el.scrollTop
    pinned.current = el.scrollHeight - el.clientHeight - el.scrollTop < 65
    setAway(!pinned.current)
  }
  function bottom() {
    if (scroll.current) {
      scroll.current.scrollTop = scroll.current.scrollHeight
      lastTop.current = scroll.current.scrollTop
    }
    pinned.current = true
    setAway(false)
  }
  useLayoutEffect(() => {
    if (!scroll.current) return
    if (anchor.current) {
      scroll.current.scrollTop =
        scroll.current.scrollHeight - anchor.current.height + anchor.current.top
      anchor.current = null
    } else if (pinned.current) bottom()
  }, [list])
  useLayoutEffect(() => {
    if (!scroll.current) return
    const observer = new ResizeObserver(() => {
      if (pinned.current) bottom()
    })
    observer.observe(scroll.current)
    observer.observe(scroll.current.firstElementChild)
    return () => observer.disconnect()
  }, [])
  async function older() {
    if (paging.current || !more || !list?.length || error) return
    paging.current = true
    try {
      const result = await call('history', { before: list[0]?.seq })
      if (!scroll.current) return
      anchor.current = { height: scroll.current.scrollHeight, top: scroll.current.scrollTop }
      if (scroll.current.scrollTop < 65) pinned.current = false
      loadedEarlier.current = true
      show(result.more)
      update((old) => [...result.items.filter((it) => it.seq < old[0].seq), ...old])
    } catch (e) {
      fail(e.message)
    } finally {
      paging.current = false
    }
  }
  return {
    list,
    questions,
    active,
    error,
    older,
    sync,
    scroll,
    bottom,
    readPosition,
    away,
  }
}

const Post = React.memo(function Post({
  row,
  bot,
  call,
  refresh,
  quote,
  actions,
  group,
  canRetry,
  latest,
  openJob = actions?.current?.job,
}) {
  const [copied, set] = useState('')
  const mine = row.stage === 'user'
  const busy = row.status === 'running'
  const ok = row.status === 'done'
  const time = new Date(row.created).toLocaleTimeString('zh-CN', {
    hour: '2-digit',
    minute: '2-digit',
  })
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(row.text)
      set('已复制')
    } catch {
      set('请选中文字复制')
    }
    setTimeout(() => set(''), 2000)
  }
  return (
    <article
      className="wt-post"
      data-from={mine ? 'me' : 'bot'}
      data-status={row.status}
      data-stage={row.stage}
    >
      {!mine && <Face bot={bot || { id: row.bot }} size={30} />}
      <div className="wt-copy">
        <div className="wt-byline">
          {!mine &&
            (group && bot?.enabled ? (
              <button title={'@' + bot.name} type="button" onClick={() => actions.current.tag(bot)}>
                {row.name}
              </button>
            ) : (
              <strong>{row.name}</strong>
            ))}
          {mine && row.name.startsWith('我 · ') && <small>来自{row.name.slice(4)}</small>}
          {stages[row.stage] && <small>{stages[row.stage]}</small>}
          {row.protected && <small>仅你可见</small>}
          <time dateTime={new Date(row.created).toISOString()} title={row.model}>
            {time}
          </time>
        </div>
        {row.skillSteps?.length ? (
          <small>技能接力 · {row.skillSteps.join(' → ')}</small>
        ) : row.skills?.length ? (
          <small>已加载技能 · {row.skills.join('、')}</small>
        ) : null}
        {!!row.skippedSkills?.length && <small>未加载 · {row.skippedSkills.join('、')}</small>}
        {quote && (
          <blockquote>
            {quote.name} · {summary(quote.text || '不可用')}
          </blockquote>
        )}
        {row.text &&
          (mine ? (
            <div className="wt-bubble" dir="auto">
              {row.text}
            </div>
          ) : (
            <MarkdownText
              labels={labels}
              text={row.text.replace(/!\[/g, '[')}
              streaming={busy}
              omitHtml
            />
          ))}
        {call && row.memory && (
          <MemoryCard
            key={row.memory.source}
            event={row.memory}
            group={group}
            call={call}
            refresh={refresh}
          />
        )}
        {call && row.memoryUsed?.some((n) => n.scope === (group ? 'group' : 'bot')) && ok && (
          <MemoryCard used={row.memoryUsed} group={group} call={call} />
        )}
        {row.approval && busy && (
          <section aria-label="确认插件操作">
            <pre
              style={{
                whiteSpace: 'pre-wrap',
                overflowWrap: 'anywhere',
                maxHeight: 260,
                overflow: 'auto',
              }}
            >
              {row.approval.details}
            </pre>
            <Button size="sm" onClick={() => actions.current.decide(row.approval.id, false)}>
              拒绝
            </Button>
            <Button size="sm" onClick={() => actions.current.decide(row.approval.id, true)}>
              仅允许这一次
            </Button>
          </section>
        )}
        {row.operations?.map((op, i) => (
          <small key={i}>
            {op.plugin === 'agents'
              ? (op.name || '团队') +
                ' · ' +
                ({
                  list_agents: '成员列表',
                  ask_agent: '咨询',
                  delegate_agent: '委派',
                  wait_agent: '结果',
                  review_result: '复核',
                  send_agent_message: '返工',
                }[op.action] || '协作')
              : op.plugin + ' · ' + op.action}{' '}
            · 已返回
          </small>
        ))}
        {busy && !row.approval && (
          <span role="status" className="wt-typing">
            {row.text ? '正在输入…' : '正在思考…'}
          </span>
        )}
        {row.needsSource && <small>本轮未查资料，可在「检索资料」中选择原文。</small>}
        {row.error && <div role="alert">{row.error}</div>}
        {ok && row.chatOnly && !row.canvasReceipt && !row.newVersion && (
          <small>仅参与讨论，未创建交付任务</small>
        )}
        {row.canvasReceipt && (
          <div role="status">
            {row.canvasReceipt.canvas} ·{' '}
            {row.canvasReceipt.removed > 0 &&
              '已移除 ' + row.canvasReceipt.removed + ' 张旧卡，可从工作台回收站恢复。'}
            {row.canvasReceipt.version && '已写入「' + row.canvasReceipt.title + '」'}
            {row.canvasReceipt.turn && '已提交新版委托，请查看后续任务。'}
            {row.canvasReceipt.incomplete && '新版未核实，请先检查画布及任务记录。'}
          </div>
        )}
        {!row.canvasReceipt && (row.blockedOriginal || row.newVersion) && (
          <div role="status">
            移除或替换旧卡需单独选卡确认。
            {latest && row.newVersion && (
              <Button size="sm" variant="outline" onClick={() => actions.current.newVersion(row)}>
                保留旧版，另做新版
              </Button>
            )}
          </div>
        )}
        {row.status === 'cancelled' && <span>已停止</span>}
        <div className="wt-actions">
          {ok && (
            <Button size="sm" aria-label="复制消息" title="复制消息" onClick={copy}>
              <Copy size={15} />
              {copied}
            </Button>
          )}
          {group &&
            latest &&
            ok &&
            !row.external &&
            !row.protected &&
            !row.notice &&
            !row.jobId &&
            !row.canvasReceipt &&
            ['answer', 'contribute', 'summary'].includes(row.stage) &&
            row.text && (
              <Button size="sm" variant="outline" onClick={() => actions.current.canvas(row)}>
                画布操作
              </Button>
            )}
          {ok && row.taskRef && openJob && (
            <Button size="sm" onClick={() => openJob(row.taskRef)}>
              查看对应任务
            </Button>
          )}
          {ok && row.relatedTask && openJob && (
            <Button size="sm" variant="outline" onClick={() => openJob(row.relatedTask)}>
              查看单独写入的卡片
            </Button>
          )}
          {ok && row.jobId && (
            <Button size="sm" onClick={() => actions.current.job(row.jobId)}>
              查看任务
            </Button>
          )}
          {ok && row.query && !mine && (
            <Button size="sm" onClick={() => actions.current.sources(row)}>
              查看来源
            </Button>
          )}
          {ok && actions && !row.protected && !row.notice && (
            <Button
              size="sm"
              title="引用回复"
              aria-label="引用回复"
              onClick={() => actions.current.reply(row)}
            >
              <Quote size={15} />
            </Button>
          )}
          {ok &&
            actions &&
            !mine &&
            !row.protected &&
            !row.blockedOriginal &&
            !row.newVersion &&
            taskLabel(bot) &&
            bot.enabled && (
              <Button size="sm" onClick={() => actions.current.task(bot, row)}>
                {taskLabel(bot)}
              </Button>
            )}
          {canRetry && (
            <Button size="sm" variant="outline" onClick={() => actions.current.retry(row)}>
              重新提问
            </Button>
          )}
        </div>
      </div>
    </article>
  )
})

export function Chat({
  room,
  data,
  members: localMembers,
  api,
  owner,
  group,
  call,
  open,
  reload,
  drafts,
  Tools,
  renderFactorySlot,
  manage,
  trigger,
  channels,
  edit,
}) {
  const session = room.session
  const initial = drafts.get(session)
  const [text, input] = useState(initial?.text || '')
  const [quote, reply] = useState(initial?.quote || null)
  const [together, mode] = useState(initial?.together)
  const [cursor, move] = useState(-1)
  const [index, choose] = useState(0)
  const [error, fail] = useState('')
  const [busy, lock] = useState(false)
  const [pending, mark] = useState(null)
  const [approval, setApproval] = useState(null)
  const [spaceRequest, requestSpace] = useState(null)
  const box = useRef(null),
    request = useRef(null),
    alive = useRef(true)
  const posts = usePosts(
    call,
    session,
    reload,
    data.roster,
    data.receiver === session || data.external?.includes(session) ? room.last : null,
  )
  const mobile = !group && owner?.id === chief.id
  const members = group || mobile ? localMembers : data.roster
  const { list, active } = posts
  // 生成中的任务可能在群消息轮询结束后才发现关键事实缺口。
  const clarification = group && data.cards?.find((job) => job.clarification)?.id
  useEffect(() => {
    if (clarification) posts.sync()
  }, [clarification])
  const name = group || mobile ? room.title : owner?.name || room.title
  const menu = useId()
  const match =
    !mobile &&
    cursor >= 0 &&
    /(?:^|[^a-zA-Z0-9._%+\-\\])[@＠]([^@＠\s，。！？、,:：]{0,36})$/u.exec(text.slice(0, cursor))
  const choices = match
    ? [
        ...members,
        ...(group && match[1]
          ? data.roster.filter((b) => b.id !== chief.id && !room.members.includes(b.id))
          : []),
      ].filter((b) => b.enabled && b.name.toLowerCase().includes(match[1].toLowerCase()))
    : []
  const selected = choices[index] || choices[0]
  const positions = useMemo(() => new Map(list?.map((m) => [m.seq, m])), [list])
  const plan = useMemo(() => {
    try {
      return planTurn(room, data.roster, text, together)
    } catch (e) {
      return { error: e.message }
    }
  }, [text, together, room, data.roster])
  useLayoutEffect(() => {
    const el = box.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = Math.min(el.scrollHeight, 165) + 'px'
  }, [text])
  useEffect(() => {
    alive.current = true
    box.current?.focus({ preventScroll: true })
    return () => {
      alive.current = false
    }
  }, [])
  useEffect(() => {
    if (text || quote || together) drafts.set(session, { text, quote, together })
    else drafts.delete(session)
  }, [session, text, quote, together, drafts])
  useEffect(() => {
    if (!pending || !list) return
    if (list.some((row) => row.turn === pending.turn)) mark(null)
  }, [pending, list])
  useEffect(() => {
    if (selected) document.getElementById(menu + selected.id)?.scrollIntoView({ block: 'nearest' })
  }, [menu, selected])
  function fill(value, pos = value.length, complete = true) {
    input(value)
    move(complete ? -1 : pos)
    choose(0)
    fail('')
    requestAnimationFrame(() => {
      box.current?.focus()
      box.current?.setSelectionRange(pos, pos)
    })
  }
  function tag(bot) {
    const focus = box.current
    const end = match ? cursor : focus.selectionEnd
    const start = match ? cursor - match[1].length - 1 : focus.selectionStart
    const prefix = text.slice(0, start)
    const insert = (prefix && !/\s$/.test(prefix) ? ' ' : '') + '@' + (bot ? bot.name + ' ' : '')
    const next = prefix + insert + text.slice(end)
    if (next.length > 6000) return fail('点名后消息超过 6000 字，请先缩短内容')
    fill(next, prefix.length + insert.length, !!bot)
  }
  function prepare(bot, value) {
    if (value?.length > 2000) return fail('超过任务描述的 2000 字限制，请复制所需段落到任务中')
    open(taskPanel, taskInput(bot, value))
  }
  function task(bot, row) {
    const prior = list.find((m) => m.turn === row.turn && m.stage === 'user')
    const value = ['analyst', 'reader'].includes(bot.tasks?.[0])
      ? prior && withoutMentions(prior.text, members)
      : row.text
    prepare(bot, value)
  }
  function retry(row) {
    const question = list.find((m) => m.turn === row.turn && m.stage === 'user')
    if (!question) return fail('请先加载对应的提问')
    if (text.trim()) return fail('请先处理输入框里的草稿')
    const bot = members.find((b) => b.id === row.bot)
    const goal =
      !mobile && bot
        ? '@' + bot.name + ' ' + withoutMentions(question.text, members)
        : question.text
    mode(false)
    reply(positions.get(question.quote) || null)
    fill(goal)
  }
  async function send() {
    if (busy || active || pending || !text.trim() || !list) return
    const space = !quote && !together && spaceCommand(text)
    if (space) {
      requestSpace(space)
      input('')
      move(-1)
      drafts.delete(session)
      return
    }
    if (plan.error) {
      fail(plan.error)
      return
    }
    const body = {
      text: text.trim(),
      signature: plan.signature,
      collaborate: together,
      quote: quote?.seq,
    }
    const id = JSON.stringify(body)
    if (request.current?.id !== id) request.current = { id, turn: crypto.randomUUID() }
    const turn = request.current.turn
    fail('')
    lock(true)
    mark({ ...body, turn })
    move(-1)
    posts.bottom()
    try {
      const result = await call('send', {
        ...body,
        turn,
      })
      if (result?.ask) {
        if (alive.current) {
          mark(null)
          input('')
          request.current = null
          mode(undefined)
        }
        return
      }
      drafts.delete(session)
      if (!alive.current) return
      input('')
      reply(null)
      mode(undefined)
      request.current = null
      reload()
      if (result?.work) {
        window.dispatchEvent(new CustomEvent('wtt-space-refresh', { detail: session }))
        box.current?.focus()
        return
      }
      const plain = !mobile ? withoutMentions(body.text, members) : body.text
      const target = intent ? undefined : taskCommand(plain)
      const view = route(plain)
      const single = !plan.together && plan.selected.length === 1 && plan.selected[0]
      if (single?.kind === 'custom' && target?.kind && !single.tasks.includes(target.kind))
        fail('该机器人尚未开启这项能力，可在机器人设置中调整')
      else if (single && target)
        open(taskPanel, {
          ...target,
          ...(single.tasks?.includes(target.kind) ? { botId: single.id } : {}),
        })
      else if (single && view) open(view)
      box.current?.focus()
    } catch (e) {
      fail(e.message)
      mark(null)
      reload()
    } finally {
      if (alive.current) {
        lock(false)
        posts.sync()
      }
    }
  }
  async function stop() {
    try {
      await call('stop', { turn: active })
      posts.sync()
      reload()
    } catch (e) {
      fail(e.message)
    }
  }
  function keydown(e) {
    if (e.nativeEvent.isComposing || e.keyCode === 229) return
    if (
      selected &&
      ['ArrowDown', 'ArrowUp', 'Enter', 'Tab', 'Escape'].includes(e.key) &&
      !e.shiftKey
    ) {
      e.preventDefault()
      e.stopPropagation()
      if (e.key === 'Escape') move(-1)
      else if (e.key === 'ArrowDown' || e.key === 'ArrowUp')
        choose((i) => (i + (e.key === 'ArrowDown' ? 1 : -1) + choices.length) % choices.length)
      else tag(selected)
    } else if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      e.stopPropagation()
      send()
    }
  }
  const actions = useRef(null)
  useLayoutEffect(() => {
    actions.current = {
      decide: (id, allow) =>
        call('pluginDecision', { id, allow })
          .then(() => posts.sync())
          .catch((e) => fail(e.message)),
      job: (jobId) => open(taskPanel, { view: 'history', jobId }),
      sources: (row) => open(taskPanel, { view: 'new', kind: 'reader', goal: row.query }),
      tag,
      task,
      canvas: (row) => {
        if (!busy && !active && !pending) setApproval(row)
      },
      newVersion: (row) => {
        if (busy || active || pending) return
        if (text.trim() || quote) return fail('请先处理输入框中的草稿或引用')
        const writer = members.find((b) => b.enabled && b.id === row.newVersion)
        if (!writer) return fail('成员已变化，请重新选择')
        // 模板只预填到输入框。交付类型和数量由用户在发送前核对。
        const recent = list
          .filter((m) => m.stage === 'user' && !m.quote && m.name === '我')
          .slice(-6)
        const count = recent
          .map((m) => m.text.match(/(?<!\d)([1-9]\d?|100)\s*条/u)?.[1])
          .reverse()
          .find(Boolean)
        const story = list.some(
          (m) => m.turn === row.turn && /短剧|剧本|分镜|视频提示词/.test(m.text),
        )
        const goal = story ? (count ? count + '条' : '') + '短剧剧本、分镜和视频提示词' : '新版文稿'
        mode(false)
        fill('@' + writer.name + ' 保留旧版，按之前的要求重新创作' + goal + '，另存到画布。')
      },
      retry,
      reply: (r) => {
        reply(r)
        box.current.focus()
      },
    }
  })
  const transcript = useMemo(() => {
    if (!list) return null
    const cards = new Map(group ? data.cards?.map((job) => [job.id, job]) : [])
    const discussions = new Map()
    for (const row of list) {
      if (row.jobId && cards.has(row.jobId)) discussions.set(row.turn, [])
    }
    return list.map((row) => {
      const card = row.jobId && cards.get(row.jobId)
      const discussion = discussions.get(row.turn)
      if (card)
        return (
          <React.Fragment key={row.seq}>
            <TurnTask job={card} open={open} api={api} sessionId={session} reload={reload} />
            {!!discussion.length && (
              <details className="wt-discussion">
                <summary>团队研讨</summary>
                {discussion}
              </details>
            )}
          </React.Fragment>
        )
      const post = (
        <Post
          key={row.seq}
          row={row}
          call={call}
          refresh={posts.sync}
          latest={!active && row.turn === list.at(-1).turn}
          quote={positions.get(row.quote)}
          bot={data.roster.find((b) => b.id === row.bot)}
          canRetry={['error', 'cancelled', 'interrupted'].includes(row.status) && !active}
          actions={actions}
          group={group}
        />
      )
      if (
        discussion &&
        stages[row.stage] &&
        row.status === 'done' &&
        !row.approval &&
        !row.error &&
        !row.blockedOriginal &&
        !row.newVersion &&
        !row.canvasReceipt &&
        !row.memory &&
        !row.protected
      ) {
        discussion.push(post)
        return null
      }
      return post
    })
  }, [list, positions, data.roster, data.cards, group, active, api, session, open, reload])
  const intent = group && !quote && groupIntent(text, plan, delegatedText)
  async function answer(choice, extra = {}) {
    if (busy || active) return
    fail('')
    lock(true)
    try {
      await call('answer', {
        questionId: choice.questionId,
        confirmed: true,
        invite: choice.invite,
        ...(choice.kind === 'clarify' && { text }),
        ...extra,
      })
      if (!alive.current) return
      if (choice.kind === 'clarify' && !extra.cancel && !extra.recheck) input('')
      posts.bottom()
      window.dispatchEvent(new CustomEvent('wtt-space-refresh', { detail: session }))
      box.current?.focus()
    } catch (e) {
      if (alive.current) fail(e.message)
    } finally {
      if (alive.current) {
        lock(false)
        posts.sync()
        reload()
      }
    }
  }
  const hint = selected
    ? '↑ ↓ 选择 · Enter 点名'
    : plan.error ||
      (intent
        ? plan.together
          ? '先研讨，再安排任务'
          : (owner?.name || '群主') + '统筹交付'
        : plan.together
          ? owner?.name + '主持 · ' + plan.calls + ' 次模型调用'
          : plan.calls > 1
            ? plan.calls + ' 位成员分别回复'
            : group || plan.invited
              ? (plan.selected[0]?.name || '群主') + '回复'
              : owner?.model || data.model || 'DSH 默认模型')
  const canSend = !!list && !busy && !pending && !!text.trim() && !plan.error && text.length <= 6000
  const sample = group
    ? members.some((b) => b.kind === 'lesson')
      ? '组织大家设计一门 AI 企业培训课程'
      : '请大家分别介绍自己能帮我完成什么'
    : prompts[owner?.kind]
  const shortcut = group ? '团队研讨' : taskLabel(owner)
  return (
    <section className="wt-chat" aria-label={name + (group ? '群聊' : '私聊')}>
      {approval && (
        <CanvasApproval
          key={session + approval.seq}
          row={approval}
          call={call}
          close={() => {
            setApproval(null)
            posts.sync()
            reload()
          }}
        />
      )}
      <header className="wt-top">
        <div className="wt-row">
          {trigger}
          <Face bot={group ? null : owner} size={30} />
          <h2 title={name}>{name}</h2>
          {group && <small>{members.length} 位成员</small>}
          {!mobile && <MemoryCard call={call} group={group} refresh={posts.sync} />}
          <Button
            className="wt-setting"
            size="sm"
            title={mobile ? '第三方连接' : group ? '群设置' : '机器人设置'}
            aria-label={mobile ? '第三方连接' : group ? '群设置' : '机器人设置'}
            onClick={() => (mobile ? channels() : group ? edit() : manage(owner?.id))}
          >
            <Settings size={16} />
            <span>{mobile ? '第三方连接' : group ? '群设置' : '机器人设置'}</span>
          </Button>
        </div>
        {group && (
          <div className="wt-members" role="group" aria-label="群成员">
            {members.map((bot) => (
              <Button
                size="sm"
                key={bot.id}
                disabled={!bot.enabled}
                title={'@' + bot.name}
                onClick={() => tag(bot)}
              >
                <Face bot={bot} size={20} />
                <span>{bot.name}</span>
                {bot.id === room.owner && <small>群主</small>}
                {!bot.enabled && <small>已停用</small>}
              </Button>
            ))}
          </div>
        )}
      </header>
      <div
        className="wt-flow"
        data-away={posts.away}
        ref={posts.scroll}
        onScroll={posts.readPosition}
        onWheel={(e) => {
          if (!e.ctrlKey && e.deltaY < 0 && e.currentTarget.scrollTop <= 1) posts.older()
        }}
        onKeyDown={(e) => {
          if (['PageUp', 'ArrowUp'].includes(e.key) && e.currentTarget.scrollTop <= 1) posts.older()
        }}
        tabIndex={0}
        role="region"
        aria-label="聊天记录"
      >
        <div className="wt-width">
          {!list && !posts.error && <p role="status">正在打开对话…</p>}
          {list && !list.length && !pending && (
            <div className="wt-empty">
              <Face bot={group ? null : owner} size={48} />
              <h3>{name}</h3>
              <p>
                {group
                  ? '群主' + owner?.name + '负责分工和交付。输入 @ 指定成员。'
                  : owner?.mission}
              </p>
              {sample && (
                <button
                  type="button"
                  className="wt-example"
                  disabled={!!text.trim()}
                  onClick={() => fill(sample)}
                >
                  {sample}
                  <Glyph name="next" />
                </button>
              )}
            </div>
          )}
          {transcript}
          {pending && !list?.some((r) => r.turn === pending.turn) && (
            <div className="wt-bubble wt-sending">{pending.text}</div>
          )}
        </div>
      </div>
      <div className="wt-foot">
        {posts.away && !selected && (
          <Button className="wt-bottom" size="sm" variant="outline" onClick={posts.bottom}>
            <Down size={16} />
            回到最新
          </Button>
        )}
        <div className="wt-width">
          {!!posts.questions.length && !active && (
            <div className="wt-inbox">
              {posts.questions.map((choice) => (
                <div
                  key={choice.questionId}
                  className="wt-decision"
                  role="group"
                  aria-label="确认本次分工"
                >
                  <b>
                    {choice.recheck
                      ? '上次任务反馈'
                      : choice.drafts
                        ? '选择要重做的原稿'
                        : choice.names
                          ? '邀请群外成员参与本轮？'
                          : choice.empty
                            ? '这个项目还没有画布'
                            : choice.boards
                              ? '选择画布后继续'
                              : choice.kind === 'hold'
                                ? '待你确认'
                                : '补充后继续'}
                  </b>
                  <small>{choice.label}</small>
                  {choice.names && <small>仅共享本轮任务和所需资料，不加入群聊。</small>}
                  {choice.recheck ? (
                    <Button
                      size="sm"
                      disabled={busy}
                      onClick={() => answer(choice, { recheck: true })}
                    >
                      {choice.recheck === true ? '核查上次任务' : '核查并修订' + choice.recheck}
                    </Button>
                  ) : choice.drafts ? (
                    choice.drafts.map((d) => (
                      <Button
                        key={d.seq}
                        size="sm"
                        disabled={busy}
                        onClick={() => answer(choice, { draftSeq: d.seq })}
                      >
                        {d.title}
                      </Button>
                    ))
                  ) : choice.boards ? (
                    choice.boards.map((b, i) => (
                      <Button
                        key={b.id}
                        size="sm"
                        disabled={busy}
                        onClick={() => answer(choice, { canvasId: b.id })}
                      >
                        {choice.names ? '邀请' + choice.names.join('、') + ' · ' : ''}
                        {b.title || '画布 ' + (i + 1)}
                      </Button>
                    ))
                  ) : choice.empty ? (
                    <>
                      <Button size="sm" onClick={() => open('wtt-creation-workbench')}>
                        打开工作台
                      </Button>
                      <Button size="sm" disabled={busy} onClick={() => answer(choice)}>
                        已新建，继续
                      </Button>
                    </>
                  ) : (
                    <Button
                      size="sm"
                      disabled={busy || (choice.kind === 'clarify' && !text.trim())}
                      onClick={() => answer(choice)}
                    >
                      {choice.names
                        ? '邀请' + choice.names.join('、')
                        : choice.kind === 'hold'
                          ? '确认继续'
                          : '用输入框内容补充'}
                    </Button>
                  )}
                  <Button
                    size="sm"
                    disabled={busy}
                    onClick={() => answer(choice, { cancel: true })}
                  >
                    取消
                  </Button>
                </div>
              ))}
            </div>
          )}
          {posts.error && (
            <div role="alert">
              {posts.error}
              <Button size="sm" onClick={posts.sync}>
                重连
              </Button>
            </div>
          )}
          {error && (
            <div role="alert">
              {error}
              <Button size="sm" onClick={() => fail('')}>
                关闭
              </Button>
            </div>
          )}
          {selected && (
            <div role="listbox" id={menu} aria-label="点名成员" className="wt-menu">
              {choices.map((bot) => (
                <button
                  type="button"
                  id={menu + bot.id}
                  key={bot.id}
                  role="option"
                  aria-selected={selected === bot}
                  tabIndex={-1}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => tag(bot)}
                >
                  <Face bot={bot} size={24} />
                  {bot.name}
                  {group && room.owner === bot.id && <small>群主</small>}
                  {group && !room.members.includes(bot.id) && <small>群外 · 需邀请</small>}
                </button>
              ))}
            </div>
          )}
          <div className="wt-box">
            {quote && (
              <div className="wt-reply">
                <span>
                  {quote.name} · {summary(quote.text)}
                </span>
                <Button size="sm" aria-label="取消引用" onClick={() => reply(null)}>
                  <Close size={14} />
                </Button>
              </div>
            )}
            <textarea
              ref={box}
              rows={2}
              aria-label={'发给' + name}
              value={text}
              readOnly={busy}
              maxLength={6000}
              aria-autocomplete={!mobile ? 'list' : undefined}
              aria-controls={selected ? menu : undefined}
              aria-activedescendant={selected ? menu + selected.id : undefined}
              placeholder={mobile ? '和' + name + '聊聊…' : '发消息，输入 @ 点名成员…'}
              onChange={(e) => {
                input(e.target.value)
                move(e.target.selectionStart)
                choose(0)
                fail('')
              }}
              onClick={(e) => move(e.target.selectionStart)}
              onBlur={() => move(-1)}
              onKeyDown={keydown}
            />
            <div className="wt-sendrow">
              {!mobile && (
                <Button
                  size="sm"
                  aria-label="点名成员"
                  title="点名成员"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => tag()}
                >
                  @ 成员
                </Button>
              )}
              {group ? (
                <Button
                  size="sm"
                  aria-pressed={!!(plan.together ?? together)}
                  title="本轮先分工、研讨和汇总。有明确交付要求才执行，平时可直接派单"
                  className="wt-round"
                  onClick={() => mode(!(plan.together ?? together))}
                >
                  <Users size={16} />
                  {shortcut}
                </Button>
              ) : (
                <Button
                  size="sm"
                  disabled={!owner?.enabled}
                  onClick={() => (shortcut ? prepare(owner, text) : manage(owner?.id))}
                >
                  {shortcut || '配置能力'}
                </Button>
              )}
              <small className={plan.error && !selected ? 'wt-warn' : ''} title={hint}>
                {text.length > 5600 ? text.length + ' / 6000 · ' : ''}
                {hint}
              </small>
              {active ? (
                <Button aria-label="停止回复" title="停止回复" className="wt-send" onClick={stop}>
                  <Stop size={17} />
                </Button>
              ) : (
                <Button
                  variant="primary"
                  aria-label="发送"
                  title="发送 · Enter，Shift + Enter 换行"
                  disabled={!canSend}
                  className="wt-send"
                  onClick={() => send()}
                >
                  <Send size={18} />
                </Button>
              )}
            </div>
          </div>
          <Tools
            sessionId={session}
            team
            groupOwner={group ? owner?.name || '群主' : undefined}
            renderFactorySlot={renderFactorySlot}
            spaceRequest={spaceRequest}
            clearSpace={() => requestSpace(null)}
            currentBot={group || mobile ? null : owner?.id}
          />
        </div>
      </div>
    </section>
  )
}

export const Invitations = React.createContext(null)

export function TurnAnswers({ turn: { turn } }) {
  const scope = React.useContext(Invitations)
  const job = scope?.data.cards?.find((j) => j.turn === turn)
  const event = scope?.data.memoryTurns?.[turn]
  if (event)
    return (
      <>
        <MemoryCard key={event.source} call={scope.call} event={event} refresh={scope.reload} />
        {job ? (
          <TurnTask key={job.id} {...scope} job={job} />
        ) : scope.data.invites?.includes(turn) ? (
          <Answers turn={turn} {...scope} />
        ) : null}
      </>
    )
  if (job) return <TurnTask key={job.id} {...scope} job={job} />
  if (!scope?.data.invites?.includes(turn)) return null
  return <Answers key={scope.sessionId + ':' + turn} turn={turn} {...scope} />
}

function Answers({ turn, call, data, open }) {
  const [rows, set] = useState([])
  const [error, fail] = useState('')
  useEffect(() => {
    const request = new AbortController()
    let timer
    async function read() {
      try {
        const items = await call('answers', { turn }, request.signal)
        if (request.signal.aborted) return
        set(items)
        fail(items.length ? '' : '本轮已中断，请重新提问')
        if (items.some((row) => row.protected && row.status === 'done'))
          timer = setTimeout(read, 10000)
      } catch (e) {
        if (!request.signal.aborted) {
          set([])
          fail(e.message)
        }
      }
    }
    read()
    return () => {
      request.abort()
      clearTimeout(timer)
    }
  }, [call, turn])
  return (
    <section aria-label="机器人回复" className="wt-answers">
      {error && <div role="alert">{error}</div>}
      {rows.map((row, index) => (
        <Post
          key={index}
          openJob={open && ((jobId) => open(taskPanel, { view: 'history', jobId }))}
          row={row}
          bot={data.roster.find((b) => b.id === row.bot)}
        />
      ))}
    </section>
  )
}
