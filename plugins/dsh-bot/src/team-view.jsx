import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import {
  Button,
  Input,
  Modal,
  IconCloseOutlineRegular as Close,
  IconPanelLeftOutlineRegular as Panel,
  IconSettingsOutlineRegular as Settings,
} from '@deepseek-ai/dsh-client-ui-primitives'
import { Glyph, Face, rememberWorkspace, recentConversation, Management } from './entry.jsx'
import { chief, limit, membersFor, validateGroup } from './team-routing.mjs'
import { taskPanel, panels } from './routes.mjs'
import { Conversations, EarlierMessages } from './conversations.jsx'
import { Chat, Invitations } from './team-chat.jsx'

function GroupForm({ initial, roster, submit, remove, hasDraft, close }) {
  const [original] = useState(initial)
  const [deleting, confirm] = useState(false)
  const [title, name] = useState(initial?.title || '')
  const [members, set] = useState(initial?.members || [chief.id])
  const [owner, lead] = useState(initial?.owner || chief.id)
  const [error, fail] = useState('')
  const [busy, lock] = useState(false)
  const bots = roster.filter((b) => b.enabled || members.includes(b.id))
  function pick(id) {
    const next = members.includes(id) ? members.filter((v) => v !== id) : [...members, id]
    if (!next.includes(owner)) lead(next[0] || '')
    set(next)
    fail('')
  }
  async function save() {
    if (busy) return
    lock(true)
    try {
      if (deleting) await remove(original)
      else await submit(validateGroup({ title, members, owner }, roster), original?.revision)
    } catch (e) {
      fail(e.message)
      lock(false)
    }
  }
  function cancelDelete() {
    if (busy) return
    fail('')
    confirm(false)
  }
  if (deleting)
    return (
      <Modal
        key="delete"
        open
        title="删除群聊"
        tone="warning"
        closeLabel="关闭"
        className="wt-modal"
        onClose={cancelDelete}
        footer={
          <>
            <Button
              data-modal-autofocus=""
              variant="outline"
              disabled={busy}
              onClick={cancelDelete}
            >
              取消
            </Button>
            <Button variant="primary" disabled={busy} onClick={save}>
              确认删除
            </Button>
          </>
        }
      >
        <div>将「{original.title}」移入「已删除群聊」？</div>
        <div>群聊记录和群记忆可随群恢复。机器人、私聊和项目成果均保留。</div>
        {error && <div role="alert">{error}</div>}
      </Modal>
    )
  return (
    <Modal
      open
      title={initial ? '群设置' : '新建群聊'}
      closeLabel="关闭"
      className="wt-modal"
      onClose={() => !busy && close()}
      footer={
        <>
          {original && (
            <Button
              className="wt-delete-group"
              disabled={busy}
              onClick={() => {
                if (hasDraft) return fail('群里有未发送的草稿，请先发送或清空后再删除')
                fail('')
                confirm(true)
              }}
            >
              删除群聊
            </Button>
          )}
          <Button variant="outline" disabled={busy} onClick={close}>
            取消
          </Button>
          <Button variant="primary" disabled={busy} onClick={save}>
            {initial ? '保存更改' : '创建群聊'}
          </Button>
        </>
      }
    >
      <div className="wt-form">
        <label>
          群名
          <Input
            aria-label="群名"
            data-modal-autofocus=""
            value={title}
            maxLength={40}
            disabled={busy}
            placeholder="例如，课程研发组"
            onChange={(e) => name(e.target.value)}
          />
        </label>
        <div className="wt-row">
          <span>
            成员 · {members.length} / {limit}
          </span>
          {!initial &&
            ['lesson', 'exam'].every((k) => bots.some((b) => b.id === k && b.enabled)) && (
              <Button
                size="sm"
                disabled={busy}
                onClick={() => {
                  name(title || '课程研发组')
                  set([chief.id, 'lesson', 'exam'])
                  lead(chief.id)
                  fail('')
                }}
              >
                预选课程研发组
              </Button>
            )}
        </div>
        <div className="wt-picks" role="group" aria-label="选择群成员">
          {bots.map((b) => {
            const checked = members.includes(b.id)
            return (
              <label key={b.id}>
                <input
                  type="checkbox"
                  disabled={busy || (!checked && (!b.enabled || members.length >= limit))}
                  checked={checked}
                  onChange={() => pick(b.id)}
                />
                <Face bot={b} size={24} />
                <span>{b.name}</span>
                {!b.enabled && <small>已停用</small>}
              </label>
            )
          })}
        </div>
        <label>
          群主
          <select
            aria-label="群主"
            value={owner}
            disabled={!members.length || busy}
            onChange={(e) => lead(e.target.value)}
          >
            {members
              .map((id) => bots.find((b) => b.id === id))
              .filter(Boolean)
              .map((b) => (
                <option value={b.id} key={b.id} disabled={!b.enabled}>
                  {b.name}
                </option>
              ))}
          </select>
        </label>
        <small>未点名时由群主回复。成员能看到本群的普通发言。</small>
        {error && <div role="alert">{error}</div>}
      </div>
    </Modal>
  )
}

function DeletedGroups({ groups, restore, close }) {
  const [busy, lock] = useState(false)
  const [error, fail] = useState('')
  const counts = new Map()
  for (const group of groups) counts.set(group.title, (counts.get(group.title) || 0) + 1)
  // 宿主目录按创建顺序倒排，同名时标清先后，避免恢复错群。
  const order = new Map(counts)
  const rows = groups.map((group) => {
    const index = order.get(group.title)
    order.set(group.title, index - 1)
    const label =
      counts.get(group.title) > 1 ? group.title + '（第 ' + index + ' 个创建）' : group.title
    return { group, label }
  })
  async function recover(group) {
    if (busy) return
    lock(true)
    fail('')
    try {
      await restore(group)
    } catch (e) {
      fail(e.message)
      lock(false)
    }
  }
  return (
    <Modal
      open
      title="已删除群聊"
      closeLabel="关闭"
      className="wt-modal"
      onClose={() => !busy && close()}
    >
      {error && <div role="alert">{error}</div>}
      <div className="wt-form">
        {!groups.length && <small>暂无已删除群聊</small>}
        {rows.map(({ group, label }) => (
          <div className="wt-row wt-restore-group" key={group.session}>
            <span>{label}</span>
            <Button
              variant="outline"
              size="sm"
              aria-label={'恢复' + label}
              disabled={busy}
              onClick={() => recover(group)}
            >
              恢复
            </Button>
          </div>
        ))}
      </div>
    </Modal>
  )
}

function Directory({
  history,
  data,
  current,
  pick,
  close,
  manage,
  create,
  deleted,
  addBot,
  records,
  capabilities,
  learning,
  notify,
  disabled,
  read,
  channels,
}) {
  const key = 'wtt-bot.sections.' + history.workspace
  const [opened, setOpened] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(key))
      return {
        team: saved?.team !== false,
        groups: saved?.groups === true,
        direct: saved?.direct === true,
      }
    } catch {
      return { team: true, groups: false, direct: false }
    }
  })
  const [term, search] = useState(null)
  const searching = term !== null
  const query = term?.trim().toLowerCase()
  const matches = (name) => !query || name.toLowerCase().includes(query)
  const mobiles = data.rooms.filter(
    (r) => r.type === 'dm' && r.owner === chief.id && matches(r.title),
  )
  const groups = data.rooms.filter((r) => r.type === 'group' && matches(r.title))
  const assistant = data.roster.find((b) => b.id === chief.id) ?? chief
  const showChief = matches([chief.name, assistant.alias].join(' '))
  function unread(room) {
    return (
      room?.last > 0 &&
      room.session !== current?.session &&
      room.last > (read.get(room.session) ?? room.last)
    )
  }
  function section(id, title, rooms, actions) {
    if (searching) return <h3 className="wt-match">{title}</h3>
    const expanded = opened[id]
    const notice =
      !expanded && (rooms.some(unread) ? '新消息' : rooms.some((r) => r.running) ? '回复中' : '')
    return (
      <div className="wt-section">
        <button
          type="button"
          className="wt-toggle-team"
          aria-expanded={expanded}
          onClick={() => {
            const next = { ...opened, [id]: !expanded }
            setOpened(next)
            try {
              localStorage.setItem(key, JSON.stringify(next))
            } catch {}
          }}
        >
          <Glyph name="down" size={15} />
          {title}
          {notice && <small>{notice}</small>}
        </button>
        {actions}
      </div>
    )
  }
  function row(bot, room, label, active = false) {
    return (
      <button
        type="button"
        key={bot?.id || room.session}
        data-bot={bot?.id}
        data-group={room?.type === 'group' ? room.session : undefined}
        disabled={disabled || (!bot?.enabled && bot && !room)}
        className="wt-person"
        aria-current={active ? 'page' : undefined}
        onClick={() => {
          search(null)
          pick(bot, room)
        }}
        title={bot?.alias ? bot.alias + ' · ' + bot.name : bot?.name || room.title}
      >
        <Face bot={bot} />
        <span>{bot?.alias || bot?.name || room.title}</span>
        {room?.running ? (
          <small>回复中</small>
        ) : unread(room) ? (
          <small>新消息</small>
        ) : (
          label && <small>{label}</small>
        )}
      </button>
    )
  }
  const visible = data.roster
    .slice(1)
    .filter(
      (b) =>
        (b.enabled || data.rooms.some((r) => r.type === 'dm' && r.owner === b.id)) &&
        matches([b.name, b.alias].join(' ')),
    )
  return (
    <>
      <div className="wt-search">
        <Input
          aria-label="搜索对话和团队"
          type="search"
          placeholder="搜索对话和团队"
          value={term ?? ''}
          onFocus={() => search((value) => value ?? '')}
          onChange={(e) => search(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Escape' && !e.nativeEvent.isComposing && searching) {
              e.preventDefault()
              e.stopPropagation()
              e.currentTarget.blur()
              search(null)
            }
          }}
        />
        {!searching ? (
          <Button
            data-modal-autofocus=""
            size="sm"
            variant="ghost"
            aria-label="收起团队"
            title="收起团队"
            onClick={close}
          >
            <Panel size={17} />
          </Button>
        ) : (
          <Button
            size="sm"
            variant="ghost"
            aria-label="退出搜索"
            title="退出搜索"
            onClick={() => search(null)}
          >
            <Close size={15} />
          </Button>
        )}
      </div>
      <div className="wt-directory" key={searching ? 'search' : 'team'}>
        {(!searching || (query && (showChief || mobiles.length > 0))) && (
          <>
            {section('team', '我的团队', mobiles)}
            {(searching || opened.team) && (
              <>
                {showChief && (
                  <div className="wt-chief-row">
                    {row(assistant, null, assistant.alias ? '小瓦' : '总助手', !current)}
                    <Button
                      size="sm"
                      variant="ghost"
                      aria-label="小瓦设置"
                      title="小瓦设置"
                      disabled={disabled}
                      onClick={() => manage(chief.id)}
                    >
                      <Settings size={16} />
                    </Button>
                  </div>
                )}
                {mobiles.map((mobile) =>
                  row(
                    {
                      ...chief,
                      id: mobile.title === '小瓦 · 微信' ? 'wx-chief' : 'im-' + mobile.session,
                      name: mobile.title,
                    },
                    mobile,
                    data.receiver === mobile.session || data.external?.includes(mobile.session)
                      ? '接待中'
                      : '',
                    current?.session === mobile.session,
                  ),
                )}
              </>
            )}
          </>
        )}
        {(!searching || (query && groups.length > 0)) && (
          <>
            {section(
              'groups',
              '群聊',
              groups,
              <>
                {!!data.deletedGroups?.length && (
                  <Button
                    size="sm"
                    variant="ghost"
                    aria-label="已删除群聊"
                    title="已删除群聊"
                    disabled={disabled}
                    onClick={deleted}
                  >
                    <Glyph name="restore" />
                  </Button>
                )}
                <Button
                  size="sm"
                  variant="ghost"
                  aria-label="新建群聊"
                  title="新建群聊"
                  disabled={disabled}
                  onClick={create}
                >
                  <Glyph name="add" size={17} />
                </Button>
              </>,
            )}
            {(searching || opened.groups) &&
              (groups.length ? (
                groups.map((r) =>
                  row(null, r, r.members.length + ' 位', current?.session === r.session),
                )
              ) : (
                <p>暂无群聊</p>
              ))}
          </>
        )}
        {(!searching || (query && visible.length > 0)) && (
          <>
            {section(
              'direct',
              '私聊',
              data.rooms.filter((r) => r.type === 'dm' && r.owner !== chief.id),
              <Button
                size="sm"
                variant="ghost"
                aria-label="新建机器人"
                title="新建机器人"
                disabled={disabled}
                onClick={addBot}
              >
                <Glyph name="add" size={17} />
              </Button>,
            )}
            {(searching || opened.direct) && (
              <>
                {visible.map((b) => {
                  const room = data.rooms.find((r) => r.type === 'dm' && r.owner === b.id)
                  return row(
                    b,
                    room,
                    !b.enabled ? '已停用' : '',
                    current?.type === 'dm' && current.owner === b.id,
                  )
                })}
                {!visible.length && <p>暂无可用机器人</p>}
              </>
            )}
          </>
        )}
        {searching && (
          <Conversations
            {...history}
            dismiss={() => {
              search(null)
              history.dismiss()
            }}
            disabled={disabled}
            term={term}
            ids={data.conversations}
          />
        )}
      </div>
      <Button size="sm" variant="ghost" className="wt-records" onClick={records}>
        <Glyph name="history" />
        任务记录
      </Button>
      <Management {...history} {...{ manage, channels, addBot, capabilities, learning, notify }} />
    </>
  )
}

function Team({
  ctx,
  known,
  sessionId,
  workspace,
  api,
  activate,
  onChange,
  children,
  navigate,
  drafts,
  Tools,
  renderFactorySlot,
  Channels,
  read,
  directory,
  memberMenus,
}) {
  const [data, set] = useState(() => directory.get(sessionId) || null)
  const [error, fail] = useState('')
  const [modal, show] = useState(null)
  const [plugins, setPlugins] = useState(null)
  const [busy, lock] = useState(false)
  const [fold, collapse] = useState(() => {
    try {
      return localStorage.getItem('wtt-bot.fold') === '1'
    } catch {
      return false
    }
  })
  const [narrow, compact] = useState(false)
  const area = useRef(null)
  const count = useRef(0)
  const active = useRef(false)
  const call = useCallback(
    (action, p, signal) => api('team.' + action, { sessionId, ...p }, signal),
    [api, sessionId],
  )
  const reload = useCallback(async () => {
    const mine = ++count.current
    try {
      const result = await call('list')
      if (active.current && mine === count.current) {
        set(result)
      }
    } catch (e) {
      if (active.current && mine === count.current) fail(e.message)
    }
  }, [call])
  useEffect(() => {
    for (const r of data?.rooms || [])
      if (r.session === sessionId || !read.has(r.session)) read.set(r.session, r.last || 0)
  }, [data, sessionId, read])
  useEffect(() => {
    active.current = true
    rememberWorkspace(workspace, sessionId)
    if (!directory.delete(sessionId)) reload()
    const off = onChange(reload)
    window.addEventListener('focus', reload)
    return () => {
      active.current = false
      off()
      window.removeEventListener('focus', reload)
    }
  }, [reload, onChange, directory, sessionId, workspace])
  useLayoutEffect(() => {
    const small = window.matchMedia('(max-width: 960px)')
    const measure = () => compact(small.matches || area.current.clientWidth < 770)
    // 恢复右栏时先按会话实宽布置，避免首帧管理菜单挂到即将收起的侧栏上。
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(area.current)
    small.addEventListener('change', measure)
    return () => {
      observer.disconnect()
      small.removeEventListener('change', measure)
    }
  }, [])
  const room = data?.rooms.find((r) => r.session === sessionId)
  useEffect(() => {
    if (data && !room) rememberWorkspace(workspace, sessionId, true)
  }, [!!data, room, workspace, sessionId])
  useEffect(() => {
    if (room) return
    const source = ctx.sessions.binding(sessionId)?.eventSource
    return source?.subscribe(() => {
      const { change } = source.getSnapshot()
      if (
        change.kind === 'append' &&
        change.entries.some(({ event }) => event?.type === 'turn/end')
      )
        reload()
    })
  }, [ctx, sessionId, !!room, reload])
  useLayoutEffect(() => {
    if (room || !data) return
    memberMenus.set(sessionId, data.roster)
    return () => memberMenus.delete(sessionId)
  }, [memberMenus, sessionId, data, room])
  const members = room ? membersFor(room, data.roster) : []
  const owner = members.find((b) => b.id === room?.owner)
  const group = room?.type === 'group'
  useEffect(() => {
    if (!data?.rooms.some((r) => r.running && r.session !== sessionId)) return
    const timer = setTimeout(reload, 1800)
    return () => clearTimeout(timer)
  }, [data, sessionId, reload])
  // 只有本工作区确实接待外部消息时才检查新发言，后台或未连接时不轮询。
  useEffect(() => {
    if (!data?.receiver && !data?.external?.length) return
    const abort = new AbortController()
    let timer
    async function poll() {
      if (!document.hidden) {
        try {
          const { last, session, others = [] } = await call('activity', {}, abort.signal)
          const item = data.rooms.find((r) => r.session === data.receiver)
          if (
            !abort.signal.aborted &&
            (session !== data.receiver ||
              (item && (item.last !== last || item.running)) ||
              others.some((other) =>
                data.rooms.some(
                  (r) => r.session === other.session && (r.last !== other.last || r.running),
                ),
              ))
          ) {
            await reload()
            if (session === sessionId && item?.last !== last)
              window.dispatchEvent(new CustomEvent('wtt-space-refresh', { detail: sessionId }))
          }
        } catch {}
      }
      if (!abort.signal.aborted) timer = setTimeout(poll, 2600)
    }
    timer = setTimeout(poll, 2600)
    return () => {
      abort.abort()
      clearTimeout(timer)
    }
  }, [data, call, reload, sessionId])
  function toggle(value) {
    collapse(value)
    try {
      localStorage.setItem('wtt-bot.fold', value ? '1' : '0')
    } catch {}
  }
  function open(key, target) {
    try {
      navigate(sessionId, key, target)
      fail('')
    } catch (e) {
      fail(e.message)
    }
  }
  async function select(bot, target) {
    if (busy) return
    show(null)
    if (target?.session === sessionId || (bot?.id === chief.id && !room)) return
    fail('')
    lock(true)
    try {
      const result =
        bot?.id === chief.id
          ? await api('open', { workspace, recent: recentConversation(workspace) })
          : target
            ? { workspace, sessionId: target.session }
            : await call('direct', { botId: bot.id })
      if (active.current) await activate(result)
    } catch (e) {
      fail(e.message)
      reload()
    } finally {
      lock(false)
    }
  }
  const manage = (botId) => {
    show(null)
    open(taskPanel, { view: 'manage', botId })
  }
  async function save(form, revision) {
    const editing = modal === 'edit'
    const result = await call(editing ? 'edit' : 'create', { group: form, revision })
    if (!active.current) return
    if (editing) {
      await reload()
      show(null)
    } else await activate(result)
  }
  async function remove(target) {
    await call('delete', { groupId: target.session, revision: target.revision, confirmed: true })
    known.delete(target.session)
    directory.delete(target.session)
    read.delete(target.session)
    show(null)
    // 宿主归档当前群后可能已卸载此页，仍须切回工作区的小瓦。
    try {
      await activate(await api('open', { workspace, recent: recentConversation(workspace) }))
    } catch (e) {
      fail('群聊已删除，请重新打开 WTT Bot。' + e.message)
    }
  }
  async function restore(target) {
    const result = await call('restore', {
      groupId: target.session,
      revision: target.revision,
      confirmed: true,
    })
    if (!active.current) return
    show(null)
    try {
      await activate(result)
    } catch (e) {
      fail('已恢复，请在群聊列表打开。' + e.message)
      reload()
    }
  }
  useEffect(() => {
    if (!data?.cards?.some((j) => j.busy)) return
    const timer = setTimeout(reload, 900)
    return () => clearTimeout(timer)
  }, [data, reload])
  const dir = data && (
    <Directory
      key={workspace}
      history={{ ctx, api, sessionId, workspace, activate, dismiss: () => show(null) }}
      {...{ data, read, current: room, pick: select, disabled: busy }}
      close={() => (modal ? show(null) : toggle(true))}
      create={() => show('create')}
      deleted={() => show('deleted')}
      addBot={() => {
        show(null)
        open(taskPanel, { view: 'manage', create: {} })
      }}
      notify={fail}
      records={() => {
        show(null)
        open(taskPanel, { view: 'history' })
      }}
      learning={() => {
        show(null)
        open(taskPanel, { view: 'learning' })
      }}
      capabilities={async (view) => {
        show(view)
        setPlugins(null)
        try {
          setPlugins(await api('capabilities', { sessionId, team: view === 'agents' }))
        } catch (e) {
          setPlugins({ error: e.message })
        }
      }}
      channels={() => show('channels')}
      manage={manage}
    />
  )
  const sidebar = !narrow && !fold && data
  const trigger = (
    <Button
      size="sm"
      aria-label="展开团队"
      title="展开团队"
      onClick={() => (narrow ? show('directory') : toggle(false))}
    >
      <Panel size={17} />
      团队
    </Button>
  )
  return (
    <div ref={area} className="wt-layout" data-channel={room?.type || 'native'}>
      {sidebar && (
        <nav aria-label="团队会话" className="wt-sidebar">
          {dir}
        </nav>
      )}
      <div className="wt-main">
        {error && (
          <div role="alert" className="wt-error">
            {error}
            <Button
              size="sm"
              onClick={() => {
                fail('')
                reload()
              }}
            >
              重试
            </Button>
          </div>
        )}
        {!data ? (
          <span role="status" className="wt-loading">
            正在打开会话…
          </span>
        ) : room ? (
          <Chat
            {...{
              room,
              data,
              owner,
              group,
              members,
              api,
              call,
              open,
              reload,
              drafts,
              Tools,
              renderFactorySlot,
              manage,
              channels: () => show('channels'),
              trigger: sidebar ? null : trigger,
              edit: () => show('edit'),
            }}
            key={sessionId}
          />
        ) : (
          <>
            {!sidebar && data && <div className="wt-opener">{trigger}</div>}
            {data.conversations?.length > 1 && (
              <EarlierMessages
                {...{ ctx, sessionId, api, workspace, activate }}
                ids={data.conversations}
              />
            )}
            <Invitations.Provider value={{ sessionId, data, call, open, api, reload }}>
              {children}
            </Invitations.Provider>
          </>
        )}
      </div>
      {modal === 'directory' && (
        <Modal
          open
          headless
          title="团队会话"
          className="wt-modal wt-drawer"
          onClose={() => show(null)}
        >
          <nav aria-label="团队会话" className="wt-sidebar">
            {dir}
          </nav>
        </Modal>
      )}
      {modal === 'agents' && (
        <Modal open title="团队能力" className="wt-modal wt-agent-map" onClose={() => show(null)}>
          {!plugins ? (
            <p role="status">正在读取…</p>
          ) : plugins.error ? (
            <p role="alert">{plugins.error}</p>
          ) : !plugins.agents?.length ? (
            <p>当前工作区没有启用的成员</p>
          ) : (
            <>
              <p>本工作区 · {plugins.agents.length} 位成员</p>
              {plugins.agents.map((c) => (
                <details key={c.id}>
                  <summary>
                    <strong>{c.name}</strong>
                    <small>
                      {c.recent?.busy ? '本会话执行中 · ' : ''}
                      {c.outputs.join('、') || '对话咨询'}
                    </small>
                  </summary>
                  <p>{c.mission}</p>
                  <dl>
                    <dt>优先技能{c.inherits ? ' · 跟随小瓦' : ''}</dt>
                    <dd>{c.skills.join('、') || '按任务匹配'}</dd>
                    <dt>角色操作</dt>
                    <dd>{c.operations.join('、') || '暂无匹配操作'}</dd>
                    <dt>绑定资料库</dt>
                    <dd>{c.sources} 个</dd>
                    <dt>本会话近期任务</dt>
                    <dd>
                      完成 {c.recent.done} · 返修 {c.recent.reworked}
                    </dd>
                  </dl>
                </details>
              ))}
              <small>通用操作见「插件状态」。实际执行时核对授权。</small>
            </>
          )}
        </Modal>
      )}
      {modal === 'capabilities' && (
        <Modal open title="插件状态" className="wt-modal" onClose={() => show(null)}>
          {panels
            .filter(([key]) => ctx.slots.entries('main').some((e) => e.options.key === key))
            .map(([key, , title]) => (
              <div key={key} className="wt-extension">
                <span>
                  {title}
                  <small>
                    {plugins?.plugins?.find((p) => p.id === key)?.actions.length > 0 && (
                      <details>
                        <summary>
                          {plugins.plugins.find((p) => p.id === key).actions.length} 项操作
                        </summary>
                        {plugins.plugins
                          .find((p) => p.id === key)
                          .actions.map((a) => a.label)
                          .join(' · ')}
                      </details>
                    )}
                  </small>
                </span>
                <Button
                  size="sm"
                  variant="ghost"
                  data-view={key}
                  onClick={() => {
                    show(null)
                    open(key)
                  }}
                >
                  右侧打开
                </Button>
              </div>
            ))}
          {!plugins ? (
            '正在读取宿主注册信息…'
          ) : plugins.error ? (
            <p role="alert">{plugins.error}</p>
          ) : !plugins.available ? (
            '宿主未提供插件目录'
          ) : (
            <>
              {(plugins.tools?.length > 0 || plugins.skills?.length > 0) && (
                <details>
                  <summary>
                    本轮可用工具 {plugins.tools.length} · 技能 {plugins.skills.length}
                  </summary>
                  <p>{plugins.tools.join('、')}</p>
                  <p>{plugins.skills.join('、')}</p>
                </details>
              )}
              {plugins.entries
                .filter((item) => !item.name.startsWith('@wtt/'))
                .map((item, i) => (
                  <div className="wt-extension" key={i}>
                    <span>
                      {item.name} {item.version}
                      <small>
                        {plugins.extensions
                          ?.filter((op) => op.name === item.name)
                          .map(
                            (op) =>
                              op.method +
                              ' · ' +
                              { read: '只读', write: '原插件确认', task: '可查进度' }[op.mode],
                          )
                          .join(' / ')}
                      </small>
                    </span>
                    <small>{item.status}</small>
                  </div>
                ))}
            </>
          )}
        </Modal>
      )}
      {modal === 'channels' && <Channels sessionId={sessionId} close={() => show(null)} />}
      {modal === 'deleted' && (
        <DeletedGroups
          groups={data.deletedGroups || []}
          restore={restore}
          close={() => show(null)}
        />
      )}
      {(modal === 'edit' || modal === 'create') && (
        <GroupForm
          initial={modal === 'edit' ? room : null}
          roster={data.roster}
          submit={save}
          remove={remove}
          hasDraft={!!(drafts.get(sessionId)?.text || drafts.get(sessionId)?.quote)}
          close={() => show(null)}
        />
      )}
    </div>
  )
}

// 这个宿主插槽也用于画布内嵌会话。只订阅当前发生位置的公开会话标识，完全保留其他插槽内容。
export function TeamFrame(props) {
  const ref = useRef(null)
  const [scope, set] = useState()
  const { known, verify, children } = props
  useLayoutEffect(() => {
    const element = ref.current.closest('[data-conversation-content]')
    if (!element || element.dataset.conversationVariant !== 'main') {
      set(null)
      return
    }
    let ticket = 0
    const sync = () => {
      const seq = ++ticket
      const sessionId = element.dataset.conversationSession
      const change = (workspace) => {
        if (seq === ticket) set(workspace ? { sessionId, workspace } : null)
      }
      change(known.get(sessionId))
      if (sessionId && !known.has(sessionId))
        verify(sessionId)
          .then(change)
          .catch(() => change(null))
    }
    sync()
    const observer = new MutationObserver(sync)
    observer.observe(element, { attributes: true, attributeFilter: ['data-conversation-session'] })
    return () => {
      ticket++
      observer.disconnect()
    }
  }, [known, verify])
  return (
    <>
      <span hidden ref={ref} />
      {scope === undefined ? null : scope ? (
        <Team key={scope.sessionId} {...props} {...scope} />
      ) : (
        children
      )}
    </>
  )
}
