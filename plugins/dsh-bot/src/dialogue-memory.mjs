import { randomUUID } from 'node:crypto'

export const secret =
  /密码|口令|密钥|验证码|令牌|私钥|银行卡|身份证|token|password|secret|api[ _-]?key|sk-[a-z0-9]|bearer\s|-----BEGIN/i
const request =
  /^(?:请|先|你|帮我|给我|替我|麻烦|要|务必|一定要|长期|永久|把以下内容|\s)*(?:记住(?:以下内容|这点|下来)?|记一下|记下来|保存到记忆(?:库)?|加入长期记忆|记录到记忆(?:库)?)[\s，,:：、。]*/u
const stable =
  /^(?:我的(?:身份|职业|名字|风格|偏好|习惯|工作|称呼)|我是(?:一名|一位|一个)|我(?:平时|一直|通常|更)?(?:喜欢|偏好|习惯)|以后(?:都|请|叫我)|请叫我)/
const field = (t) =>
  /^(我的身份|我的职业|我是)/.test(t)
    ? '身份'
    : /^(我的)?(?:创作|视频|写作|表达)?风格/.test(t)
      ? '风格'
      : /^(我的名字|请叫我|以后叫我)/.test(t)
        ? '称呼'
        : null
const split = (body) =>
  body
    .split(/(?:[；;\n]+|[，,。]\s*(?=我的(?:身份|职业|风格|名字|偏好)|我(?:是|习惯|偏好)))/u)
    .map((s) => s.trim().replace(/[。！!]+$/, ''))
    .filter(Boolean)
export function memoryIntent(text) {
  const t = text
    .trim()
    .replace(/^(?:[@＠][^\s，,：:]+[\s，,：:]+)+/u, '')
    .replace(/^小瓦[，,：:\s]+/, '')
  if (
    !t ||
    /[?？]|(?:^|\n)\s*>|三方转发|\x60|举例|例如|比如说|不要记|不必记|不用记|别记|无需记|不需要记|假如|假设|如果|只限本次|仅本次|这次先|临时/.test(
      t,
    )
  )
    return
  const suffix =
    /^(.{2,1200})[，,。；;]\s*(?:请|帮我|务必|你|要)*(?:记住|记一下|记下来|记住这一点)[！!。]*$/u.exec(
      t,
    )
  if (suffix && !request.test(t) && !/[“”「」"']|转述|示例|不[要用]|不要转发/.test(suffix[1]))
    return memoryIntent('记住：' + suffix[1])
  const explicit = request.test(t)
  if (
    explicit &&
    /^(?:请|先|你|帮我|给我|替我|麻烦|要|务必|一定要|长期|永久|\s)*(?:记住了[吗么吧]|记住没有|记住不[？?]|记住[:：，, ]*(?:不要保存|仅这次|仅本轮|本次|这次|只是举例))/.test(
      t,
    )
  )
    return
  if (!explicit && !stable.test(t)) return
  const parts = t
    .replace(request, '')
    .split(
      /(?:[，,。；;！!\n]\s*|\s+)(?=(?:然后|接下来|并且|同时|再帮我|再请|接着|并帮|另外请|请帮我|帮我|现在请|请(?:用|按|写|生成|制作|创作|给|做|根据|输出|查询)|@))/u,
    )
  const body = parts
    .shift()
    .trim()
    .replace(/^(?:这句话|这条|这件事|这点|以下内容)[：:，, ]+/, '')
  const task = parts.join('，').replace(/^(然后|接下来|接着|并且|同时)[，,\s]*/, '')
  if (
    secret.test(body) ||
    /所有项目|跨项目|全局|共享给|所有机器人|覆盖|删除|忘记|改成|改为/.test(body)
  ) {
    if (explicit) return { error: '未保存。请去掉敏感内容，跨范围或替换请在记忆管理中确认。', task }
    return
  }
  const items = split(body)
  if (
    !items.length ||
    items.some(
      (s) =>
        /^(这[个些点]|这句话$|这件事$|这条$|上面|以上|刚才|之前|它|那|按这|以后都按这|了$|吗$)/.test(
          s,
        ) || s.length > 1200,
    ) ||
    items.length > 12
  ) {
    if (explicit) return { error: '未保存。请明确要记住的内容，每条最多 1200 字。', task }
    return
  }
  return { items, explicit, task }
}

export function dialogueMemory(db, services, sessions, settings) {
  db.exec(`CREATE TABLE IF NOT EXISTS bot_memory_group(session TEXT PRIMARY KEY, uid TEXT NOT NULL UNIQUE);
  CREATE TABLE IF NOT EXISTS bot_memory_turn(session TEXT, turn TEXT, source TEXT UNIQUE, data TEXT, PRIMARY KEY(session,turn));
  CREATE INDEX IF NOT EXISTS bot_memory_recent ON bot_memory_turn(session);`)
  db.exec(
    "CREATE INDEX IF NOT EXISTS pending_memories ON bot_memory_turn(session) WHERE json_extract(data,'$.state')='pending'",
  )
  const row = db.prepare('SELECT * FROM bot_memory_turn WHERE session=? AND turn=?')
  const byId = db.prepare('SELECT * FROM bot_memory_turn WHERE session=? AND source=?')
  const roomFor = (session) => db.prepare('SELECT * FROM bot_room WHERE session=?').get(session)
  function target(session) {
    const workspace = sessions.workspace(session)
    if (!workspace) throw Error('会话已失效')
    const room = roomFor(session)
    if (room?.type === 'group') {
      let groupId = db.prepare('SELECT uid FROM bot_memory_group WHERE session=?').get(session)?.uid
      if (!groupId) {
        groupId = randomUUID()
        db.prepare('INSERT INTO bot_memory_group VALUES(?,?)').run(session, groupId)
      }
      return { workspace, groupId }
    }
    return { workspace, botId: room?.owner || 'xiaowa' }
  }
  const record = (session, turn, source, data) => {
    db.prepare('INSERT OR REPLACE INTO bot_memory_turn VALUES(?,?,?,?)').run(
      session,
      String(turn),
      source,
      JSON.stringify(data),
    )
    return data
  }
  function read(session, turn) {
    const saved = row.get(session, String(turn))
    if (saved) return { ...JSON.parse(saved.data), source: saved.source }
  }
  function native(session) {
    return Object.fromEntries(
      db
        .prepare('SELECT * FROM bot_memory_turn WHERE session=? ORDER BY rowid DESC LIMIT 200')
        .all(session)
        .map((r) => [r.turn, { ...JSON.parse(r.data), source: r.source }]),
    )
  }
  function call(session, op, fields = {}, signal) {
    const resolved = target(session)
    const kb = services.get('knowledge', 'dialogue')
    if (
      !['recall', 'history', 'list', 'receipt'].includes(op) &&
      settings.binding(session).readOnly
    )
      throw Error('当前只读，未保存记忆')
    return kb.dialogue({ ...resolved, ...fields, op }, signal)
  }
  const label = (session) => (roomFor(session)?.type === 'group' ? '本群' : '本机器人')
  async function capture(session, turn, intent, signal, created = Date.now()) {
    if (!intent) return
    const old = read(session, turn)
    if (
      old &&
      old.state !== 'pending' &&
      !(intent.learned && old.state === 'suggest' && !old.learned)
    )
      return old
    const source = old?.source || randomUUID()
    const dest = target(session)
    const disabled =
      dest.botId === 'xiaowa'
        ? !settings.defaults(dest.workspace).recall
        : dest.botId
          ? !settings
              .profiles(dest.workspace)
              .some(
                (b) =>
                  b.id === dest.botId && b.rights.includes('memory') && b.memory.includes('bot'),
              )
          : false
    const base = {
      label: label(session),
      created,
      disabled,
      ...(intent.learned && { learned: true }),
    }
    const finish = (data) => record(session, turn, source, { ...base, ...data })
    if (intent.error) return finish({ state: 'error', text: intent.error })
    const pending = () => finish({ state: 'pending', text: '核对保存结果中' })
    if (!intent.learned) pending()
    try {
      const items = [...new Set(intent.items)]
      // The storage transaction already de-duplicates explicit, unclassified notes.
      const saved =
        intent.learned || !intent.explicit || items.some(field)
          ? await call(session, 'list', {}, signal)
          : []
      if (intent.learned) {
        intent.check()
        if (read(session, turn)?.state !== old?.state) return read(session, turn)
        if (
          intent.prior &&
          !saved.some((n) => n.id === intent.prior.id && n.updated === intent.prior.updated)
        )
          throw Error('原记忆已变化')
        pending()
      }
      const conflict = items.map((body) => {
        const key = field(body)
        return intent.prior || (key && saved.find((n) => key === field(n.body) && n.body !== body))
      })
      if (
        (!intent.explicit && !items.every((b) => saved.some((n) => n.body === b))) ||
        conflict.some(Boolean)
      ) {
        return finish({
          state: 'suggest',
          text: conflict.some(Boolean) ? '与已有记忆不同，请核对' : '建议记住',
          items,
          conflicts: conflict.map((n) => (n ? { id: n.id, updated: n.updated } : null)),
        })
      }
      if (!intent.explicit) return finish({ state: 'skip' })
      const result = await call(
        session,
        'add',
        { source, key: source, items: items.map((body) => ({ body })) },
        signal,
      )
      return finish(receipt(result))
    } catch (e) {
      // 写入可能已经提交，回执在传输中丢失。只查原操作，不重新写入。
      if (intent.learned && (signal?.aborted || read(session, turn)?.state !== 'pending')) throw e
      if (!signal?.aborted) {
        try {
          const refs = await call(session, 'receipt', { source, key: source }, signal)
          if (refs?.length) return finish(receipt(refs))
        } catch {
          /* 保留第一次失败原因 */
        }
      }
      return finish({ state: 'error', text: '未确认保存 · ' + e.message })
    }
  }
  function receipt(refs) {
    const count = refs.filter((x) => x.kind === 'added').length
    return {
      state: 'saved',
      refs,
      text: count
        ? '已保存 ' + count + ' 条记忆' + (refs.length > count ? '，其余已存在' : '')
        : '记忆已存在',
    }
  }
  async function manage(p, signal) {
    const { sessionId: session, op, source } = p
    if (op === 'list') {
      const items = await call(session, 'list', {}, signal)
      const events = await call(session, 'history', {}, signal)
      return {
        items,
        events: events.map((e) => ({ ...e, created: readSource(session, e.source)?.created })),
      }
    }
    if (p.confirmed !== true) throw Error('请确认本次记忆操作')
    const r = byId.get(session, source || '')
    const saved = r && JSON.parse(r.data)
    const finish = (data) =>
      record(session, r.turn, r.source, { label: saved.label, created: saved.created, ...data })
    if (op === 'dismiss' || op === 'accept') {
      if (saved?.state !== 'suggest') throw Error('建议已失效')
      if (op === 'dismiss') return finish({ state: 'dismissed', text: '已忽略' })
      if (
        !Array.isArray(p.items) ||
        p.items.length !== saved.items.length ||
        p.items.some((b) => typeof b !== 'string' || secret.test(b))
      )
        throw Error('请检查记忆内容')
      const items = p.items.map((body, i) => ({ body, ...saved.conflicts[i] }))
      const refs = await call(session, 'apply', { source, key: source, items }, signal)
      return finish({ ...receipt(refs), text: '已确认 ' + refs.length + ' 条记忆', state: 'saved' })
    }
    if (op === 'undo') {
      if (saved?.state !== 'saved') throw Error('无法撤销此回执')
      const items = saved.refs.filter((n) => ['added', 'edited'].includes(n.kind))
      await call(session, op, { items, key: 'undo-' + source, source }, signal)
      return finish({ state: 'undone', text: '已撤销本次保存' })
    }
    if (
      !['edit', 'forget'].includes(op) ||
      !Number.isSafeInteger(p.id) ||
      !Number.isSafeInteger(p.updated) ||
      (op === 'edit' && (typeof p.body !== 'string' || secret.test(p.body)))
    )
      throw Error('请核对记忆与操作')
    const key = randomUUID()
    return call(
      session,
      op,
      { source: key, key, items: [{ id: p.id, updated: p.updated, body: p.body }] },
      signal,
    )
  }
  function readSource(session, source) {
    const r = byId.get(session, source)
    return r && JSON.parse(r.data)
  }
  async function recall(session, botId, query, signal) {
    const room = roomFor(session)
    if (
      room?.type !== 'group' ||
      !JSON.parse(room.members).includes(botId) ||
      !services.find('knowledge')?.dialogue
    )
      return []
    const result = await call(session, 'recall', { query }, signal)
    if (roomFor(session)?.revision !== room.revision) throw Error('群成员已变化')
    return result.map(({ id, body, updated }) => ({ id, body, updated, scope: 'group' }))
  }
  async function validateGroupHistory(session, botId, signal) {
    const room = roomFor(session)
    if (room?.type !== 'group' || !JSON.parse(room.members).includes(botId)) return []
    const refs = await call(session, 'list', {}, signal)
    if (roomFor(session)?.revision !== room.revision) throw Error('群成员已变化')
    return refs.map(({ id, updated }) => ({ id, updated }))
  }
  async function recover() {
    const rows = db
      .prepare("SELECT * FROM bot_memory_turn WHERE json_extract(data,'$.state')='pending'")
      .all()
    for (const { session, turn, source, data } of rows) {
      if (Date.now() - JSON.parse(data).created < 30000) continue
      try {
        const refs = await call(session, 'receipt', { source, key: source })
        if (read(session, turn)?.state === 'pending')
          record(session, turn, source, {
            ...JSON.parse(data),
            ...(refs ? receipt(refs) : { state: 'error', text: '上次保存中断，请重新确认' }),
          })
      } catch {
        /* 插件启动中，下一次打开时再核对 */
      }
    }
  }
  return { capture, read, native, manage, recall, validateGroupHistory, target, recover }
}
