import { chief, membersFor, planTurn, validateGroup } from './team-routing.mjs'
import { respond, verifySources } from './team-model.mjs'
import { taskKinds } from './profiles.mjs'

const info = ({
  id,
  name,
  kind,
  mission,
  enabled,
  model,
  revision,
  libraries,
  avatar,
  rights,
}) => ({
  id,
  name,
  kind,
  avatar,
  tasks: taskKinds({ kind, rights }),
  mission,
  enabled,
  model: model?.model,
  revision,
  bound: libraries.some((l) => l.mode !== 'optional'),
})
const keyPattern = /^[a-zA-Z0-9-]{12,72}$/
const publicText = (row) => ({ name: row.name, text: row.text.slice(0, 5000) })
const valid = (n) => Number.isSafeInteger(n) && n > 0

export function initRooms(db) {
  db.exec(`CREATE TABLE IF NOT EXISTS bot_room(
    session TEXT PRIMARY KEY REFERENCES bot_session(id), type TEXT NOT NULL, title TEXT NOT NULL,
    owner TEXT NOT NULL, members TEXT NOT NULL, revision INTEGER NOT NULL)`)
}
export function team(ctx, db, sessions, services, settings, tasks) {
  initRooms(db)
  db.exec(`
    CREATE TABLE IF NOT EXISTS bot_post(
      seq INTEGER PRIMARY KEY, session TEXT NOT NULL REFERENCES bot_room(session),
      turn TEXT NOT NULL, bot TEXT NOT NULL, name TEXT NOT NULL, stage TEXT NOT NULL,
      created INTEGER NOT NULL, status TEXT NOT NULL, data TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS bot_post_room ON bot_post(session,seq);
    CREATE UNIQUE INDEX IF NOT EXISTS bot_post_user ON bot_post(session,turn) WHERE stage='user';
    UPDATE bot_post SET status='interrupted' WHERE status='running';
  `)
  const live = new Map()
  const opening = new Map()
  function changed(run) {
    run.serial++
    for (const wake of run.listeners) wake()
  }
  function waitForUpdate(run, signal) {
    signal.throwIfAborted()
    if (run.listeners.size >= 12) throw Error('打开的窗口过多，请稍后重试')
    return new Promise((resolve) => {
      function wake() {
        clearTimeout(timer)
        run.listeners.delete(wake)
        signal.removeEventListener('abort', wake)
        resolve()
      }
      const timer = setTimeout(wake, 8500)
      signal.addEventListener('abort', wake, { once: true })
      run.listeners.add(wake)
    })
  }
  let closed = false
  const read = db.prepare('SELECT * FROM bot_room WHERE session=?')
  const insert = db.prepare(
    'INSERT INTO bot_post(session,turn,bot,name,stage,created,status,data) VALUES(?,?,?,?,?,?,?,?)',
  )
  const finish = db.prepare("UPDATE bot_post SET status=?,data=? WHERE seq=? AND status='running'")
  const botList = (workspace) => [chief, ...settings.profiles(workspace)]
  function roomFor(session) {
    const row = read.get(session)
    if (!row) throw Error('请先打开一个私聊或群聊')
    return { ...row, members: JSON.parse(row.members) }
  }
  function guard(session, workspace) {
    if (closed || sessions.workspace(session) !== workspace) throw Error('会话已归档或移出工作区')
  }
  function rooms(workspace) {
    return db
      .prepare(
        `SELECT r.*,(SELECT max(seq) FROM bot_post p WHERE p.session=r.session) AS last
      FROM bot_room r JOIN bot_session s ON s.id=r.session WHERE s.workspace=? ORDER BY last DESC,r.rowid DESC`,
      )
      .all(workspace)
      .filter((r) => sessions.workspace(r.session) === workspace)
      .map((r) => ({ ...r, members: JSON.parse(r.members), running: live.has(r.session) }))
  }
  function checkTitle(all, group, except) {
    if (all.some((r) => r.session !== except && r.type === 'group' && r.title === group.title))
      throw Error('已有同名群聊，请换一个名称')
  }
  async function enter(p, workspace, signal, channel = false) {
    const direct = p.action === 'team.direct'
    const roster = botList(workspace)
    const existing = rooms(workspace)
    const bot = direct ? roster.find((b) => b.id === p.botId && (channel || b !== chief)) : null
    if (direct && !bot) throw Error('找不到这位机器人')
    if (bot) {
      const old = existing.find((r) => r.type === 'dm' && r.owner === bot.id)
      if (old) return { workspace, sessionId: old.session }
      if (!bot.enabled) throw Error(bot.name + '已停用')
    }
    const group = bot
      ? { title: bot === chief ? '小瓦 · 微信' : bot.name, members: [bot.id], owner: bot.id }
      : validateGroup(p.group, roster)
    if (!bot) checkTitle(existing, group)
    const key = JSON.stringify([workspace, bot ? 'dm' : 'group', bot?.id || group.title])
    if (!opening.has(key)) {
      signal.throwIfAborted()
      const create = async () => {
        const sessionId = await sessions.createRoom(workspace, group.title, signal)
        guard(p.sessionId, workspace)
        guard(sessionId, workspace)
        if (!bot) {
          validateGroup(group, botList(workspace))
          checkTitle(rooms(workspace), group)
        } else if (bot !== chief && !settings.profile(workspace, bot.id, bot.revision).enabled)
          throw Error('已停用')
        db.prepare('INSERT INTO bot_room VALUES(?,?,?,?,?,1)').run(
          sessionId,
          bot ? 'dm' : 'group',
          group.title,
          group.owner,
          JSON.stringify(group.members),
        )
        return { workspace, sessionId }
      }
      opening.set(
        key,
        create().finally(() => opening.delete(key)),
      )
    }
    return opening.get(key)
  }
  async function rename(sessionId, title) {
    // DSH 仍保留独立会话入口。聊天以本插件的群名及成员 ID 为准。
    try {
      await ctx.sessionController?.rename?.({ sessionId, title: 'WTT · ' + title })
    } catch {
      console.warn('WTT Bot 未能同步 DSH 会话标题')
    }
  }
  async function syncTitle(workspace, bot) {
    const room = db.prepare("SELECT session FROM bot_room WHERE type='dm' AND owner=? AND title<>?")
    for (const { session } of room.all(bot.id, bot.name)) {
      if (sessions.workspace(session) !== workspace) continue
      db.prepare('UPDATE bot_room SET title=? WHERE session=?').run(bot.name, session)
      await rename(session, bot.name)
    }
  }
  function unpack(row) {
    const { data, ...rest } = row
    return { ...rest, ...JSON.parse(data), ...live.get(row.session)?.partial.get(row.seq) }
  }
  function find(session, seq) {
    const row = db.prepare('SELECT * FROM bot_post WHERE session=? AND seq=?').get(session, seq)
    if (!row || row.status !== 'done') throw Error('请引用本对话已完成的消息')
    return unpack(row)
  }
  async function history(p, workspace, signal) {
    const { sessionId: session, before, after } = p
    const room = roomFor(session)
    const prev = live.get(session)
    if (prev && p.turn === prev.turn && p.serial === prev.serial) {
      await waitForUpdate(prev, signal)
      signal.throwIfAborted()
      guard(session, workspace)
    }
    const current = live.get(session),
      serial = current?.serial
    const checks = p.checks
    if (
      checks &&
      (!Array.isArray(checks) || !checks.length || checks.length > 40 || !checks.every(valid))
    )
      throw Error('需要核对的消息编号无效')
    const rows = checks
      ? db
          .prepare(
            'SELECT * FROM bot_post WHERE session=? AND seq IN (' +
              checks.map(() => '?').join(',') +
              ') ORDER BY seq DESC',
          )
          .all(session, ...checks)
      : db
          .prepare(
            'SELECT * FROM bot_post WHERE session=? AND seq<? AND seq>=? ORDER BY seq DESC LIMIT 41',
          )
          .all(session, valid(before) ? before : Number.MAX_SAFE_INTEGER, valid(after) ? after : 0)
    const roster = botList(workspace)
    const items = []
    for (const row of rows.slice(0, 40).reverse()) {
      const { guard: permission, channel: internal, ...post } = unpack(row)
      if (post.status === 'interrupted') post.error = '上次回复中断，未自动重发'
      if (permission) {
        post.protected = true
        try {
          const profile = roster.find((b) => b.id === row.bot)
          if (!profile?.enabled || profile.revision !== permission.revision) throw Error()
          await verifySources(services, workspace, permission, signal)
          settings.profile(workspace, row.bot, permission.revision)
        } catch {
          signal.throwIfAborted()
          post.text = ''
          post.status = 'restricted'
          post.error = '机器人或资料权限已变化，已隐藏此条回复'
        }
      }
      items.push(post)
    }
    guard(session, workspace)
    if (checks) return { hidden: items.filter((r) => r.status === 'restricted').map((r) => r.seq) }
    return {
      items,
      serial,
      more: rows.length > 40,
      revision: room.revision,
      active: current?.turn ?? null,
      first: current?.first,
    }
  }
  function start(p, workspace, channel) {
    const { sessionId: session, turn, quote } = p
    const room = roomFor(session)
    if (typeof turn !== 'string' || !keyPattern.test(turn) || (!channel && turn.startsWith('wx-')))
      throw Error('消息编号无效')
    if (
      db
        .prepare("SELECT seq FROM bot_post WHERE session=? AND turn=? AND stage='user'")
        .get(session, turn)
    )
      return { turn }
    if (live.has(session)) throw Error('正在回复，请等待完成或先停止')
    if (live.size >= 8) throw Error('同时对话过多，请稍后再发')
    const text = typeof p.text === 'string' ? p.text.trim() : ''
    if (!text || text.length > 6000) throw Error('请填写 1 至 6000 字的消息')
    const roster = botList(workspace)
    const plan = planTurn(room, roster, text, p.collaborate)
    if (p.signature !== plan.signature) throw Error('成员或配置已变化，请刷新后重新确认')
    const cited = quote ? find(session, quote) : null
    if (cited?.guard) throw Error('含专属资料的回复不能转发给其他成员')
    // 控制模型能看到的历史。私人偏好、知识来源和其他对话不得通过引用、分工、总结转发。
    let remaining = 16000
    const history = []
    for (const row of db
      .prepare(
        "SELECT * FROM bot_post WHERE session=? AND status='done' ORDER BY seq DESC LIMIT 24",
      )
      .all(session)) {
      const post = unpack(row)
      if (post.guard || post.notice || (channel && channel !== post.channel)) continue
      const entry = publicText(post)
      if ((remaining -= entry.text.length) < 0) break
      history.unshift(entry)
    }
    const first = insert.run(
      session,
      turn,
      'user',
      channel ? '我 · 微信' : '我',
      'user',
      Date.now(),
      'done',
      JSON.stringify({ text, quote, collaborate: plan.together, channel }),
    ).lastInsertRowid
    const run = {
      first,
      turn,
      abort: new AbortController(),
      partial: new Map(),
      serial: 0,
      listeners: new Set(),
    }
    live.set(session, run)
    const signal = run.abort.signal
    const check = () => {
      signal.throwIfAborted()
      guard(session, workspace)
      if (
        roomFor(session).revision !== room.revision ||
        planTurn(room, botList(workspace), text, p.collaborate).signature !== plan.signature
      )
        throw Error('成员或机器人配置已改变，请重新发起')
    }
    const data = {
      room:
        room.type === 'group'
          ? {
              title: room.title,
              owner: plan.owner.name,
              members: membersFor(room, roster).map((b) => b.name),
            }
          : null,
      participants: plan.selected.map((b) => ({ name: b.name, role: b.kind })),
      history,
      quoted: cited ? publicText(cited) : undefined,
      question: text,
      receipts: channel ? '' : tasks.report(session),
    }
    async function say(bot, stage, details = {}) {
      if (signal.aborted) return
      const seq = insert.run(
        session,
        turn,
        bot.id,
        bot.name,
        stage,
        Date.now(),
        'running',
        '{}',
      ).lastInsertRowid
      const message = {}
      changed(run)
      const update = (delta) => {
        if (!signal.aborted) {
          run.partial.set(seq, Object.assign(message, delta))
          changed(run)
        }
      }
      try {
        check()
        const result = await respond(
          ctx,
          services,
          { workspace, room, bot, signal, stage, data: { ...data, ...details } },
          update,
          check,
        )
        check()
        finish.run('done', JSON.stringify({ ...result, channel }), seq)
        return result.guard
          ? { name: bot.name, private: true }
          : publicText({ ...result, name: bot.name })
      } catch (e) {
        if (signal.aborted) return
        const error =
          e.name === 'TimeoutError'
            ? '回复超时，请重试'
            : String(e.message || '回复失败').slice(0, 200)
        finish.run('error', JSON.stringify({ error }), seq)
        return { name: bot.name, failed: true }
      } finally {
        run.partial.delete(seq)
        changed(run)
      }
    }
    async function exchange() {
      if (!plan.together) return Promise.all(plan.selected.map((bot) => say(bot, 'answer')))
      const brief = await say(plan.owner, 'plan')
      if (!brief || brief.failed) return
      const replies = await Promise.all(
        plan.selected.map((bot) => say(bot, 'contribute', { brief })),
      )
      if (!signal.aborted) await say(plan.owner, 'summary', { brief, replies })
    }
    exchange()
      .catch(() => {
        if (!signal.aborted) stop(session, run, 'interrupted')
      })
      .finally(() => {
        if (live.get(session) === run) {
          live.delete(session)
          changed(run)
          run.wake?.()
        }
      })
    return { turn }
  }
  function stop(session, run, status) {
    run.abort.abort()
    db.prepare("UPDATE bot_post SET status=? WHERE session=? AND turn=? AND status='running'").run(
      status,
      session,
      run.turn,
    )
    live.delete(session)
    changed(run)
    run.wake?.()
  }
  function receiverId(workspace) {
    const target = ctx.get('wttWeChatV1')?.target?.()
    if (target?.workspace === workspace && sessions.workspace(target.session) === workspace)
      return target.session
    return null
  }
  async function run(p, workspace, signal) {
    const session = p.sessionId
    switch (p.action) {
      case 'team.activity': {
        const session = receiverId(workspace)
        const last = session
          ? db.prepare('SELECT max(seq) AS last FROM bot_post WHERE session=?').get(session).last
          : null
        return { session, last }
      }
      case 'team.list':
        return {
          conversations: sessions.conversationIds(workspace),
          receiver: receiverId(workspace),
          roster: botList(workspace).map(info),
          rooms: rooms(workspace),
          model: ctx.get('agentDefaultModel')?.currentSelection()?.model,
        }
      case 'team.direct':
      case 'team.create':
        return enter(p, workspace, signal)
      case 'team.edit': {
        const room = roomFor(session)
        if (room.type !== 'group' || room.revision !== p.revision)
          throw Error('群聊已更新，请重新打开群设置')
        if (live.has(session)) throw Error('请等本轮回复结束或先停止')
        const group = validateGroup(p.group, botList(workspace))
        checkTitle(rooms(workspace), group, session)
        db.prepare(
          'UPDATE bot_room SET title=?,owner=?,members=?,revision=revision+1 WHERE session=?',
        ).run(group.title, group.owner, JSON.stringify(group.members), session)
        if (group.title !== room.title) await rename(session, group.title)
        return roomFor(session)
      }
      case 'team.history':
        return history(p, workspace, signal)
      case 'team.send':
        return start(p, workspace)
      case 'team.stop': {
        const run = live.get(session)
        if (run && run.turn === p.turn) stop(session, run, 'cancelled')
        return { active: live.has(session) }
      }
      default:
        throw Error('无法识别此操作')
    }
  }
  // 微信只能进入已选且仍然可用的本地会话。目标按会话标识和所属工作区校验。
  function describe({ workspace, session, kind }) {
    guard(session, workspace)
    const room = roomFor(session)
    if (kind === 'group' && room.type === 'group') {
      if (!botList(workspace).some((b) => b.id === room.owner && b.enabled))
        throw Error('群主已停用')
      return '群聊 · ' + room.title
    }
    if (room.type !== 'dm') throw Error('接待会话不匹配')
    if (room.owner === chief.id && kind === 'chief') return '小瓦 · 总助手'
    if (kind !== 'dm') throw Error('机器人接待配置无效')
    const bot = settings.profile(workspace, room.owner)
    if (!bot.enabled) throw Error('机器人已停用')
    return '机器人 · ' + bot.name
  }

  const turnRows = db.prepare('SELECT * FROM bot_post WHERE session=? AND turn=? ORDER BY seq')
  function receive({ target, requestId, text, wake }) {
    const { session, workspace, id } = target
    describe(target)
    const turn = 'wx-' + requestId
    const rows = turnRows.all(session, turn).map(unpack)
    if (!rows.length) {
      if (live.has(session) || live.size >= 8) return { pending: true }
      let plan
      try {
        plan = planTurn(roomFor(session), botList(workspace), text)
      } catch {
        return { text: '未找到可接话的成员，请检查点名和启用状态。' }
      }
      start({ sessionId: session, text, turn, signature: plan.signature }, workspace, id)
      const run = live.get(session)
      if (run && wake) run.wake = wake
      return { pending: true }
    }
    if (rows[0].channel !== id || rows[0].text !== text.trim()) throw Error('本轮消息与原请求不符')
    if (live.get(session)?.turn === turn) return { pending: true }
    // 协作只回传汇总。带来源或偏好保护的正文只保留在本机。
    const replies = rows.filter((row) => row.stage === (rows[0].collaborate ? 'summary' : 'answer'))
    if (!replies.length) return { text: '本轮未能完成，请在桌面 WTT Bot 查看。' }
    const lines = replies.map((row) => {
      const label = target.kind === 'group' ? row.name + '\n' : ''
      if (row.status !== 'done') return label + '回复中断，请在桌面查看。'
      if (row.guard) return label + '回复包含专属资料或记忆，请在桌面查看。'
      return label + row.text
    })
    const answer = lines.join('\n\n')
    return {
      text: answer.length > 3500 ? answer.slice(0, 3450) + '\n\n完整回复请在桌面查看。' : answer,
    }
  }

  function notice(target, requestId, text, reply, jobId, query) {
    const turn = 'wx-' + requestId
    if (turnRows.get(target.session, turn)) return
    const stamp = Date.now()
    db.exec('BEGIN IMMEDIATE')
    try {
      for (const [bot, name, stage, body] of [
        ['user', '我 · 微信', 'user', text],
        [chief.id, chief.name, 'answer', reply],
      ]) {
        insert.run(
          target.session,
          turn,
          bot,
          name,
          stage,
          stamp,
          'done',
          JSON.stringify({
            text: body,
            notice: true,
            channel: target.id,
            ...(stage === 'answer' ? { jobId, query } : {}),
          }),
        )
      }
      db.exec('COMMIT')
    } catch (error) {
      db.exec('ROLLBACK')
      throw error
    }
  }

  function close() {
    closed = true
    for (const [id, run] of live) stop(id, run, 'interrupted')
  }
  return {
    run,
    close,
    syncTitle,
    describe,
    receive,
    notice,
    roomFor,
    rooms,
    direct: (sessionId, workspace, botId, signal) =>
      enter({ action: 'team.direct', sessionId, botId }, workspace, signal, true),
  }
}
