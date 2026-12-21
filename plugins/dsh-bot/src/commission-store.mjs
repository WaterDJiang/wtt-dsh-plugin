import { randomUUID, createHash } from 'node:crypto'

// savepoint 可嵌入已有交付事务。任何一个写入失败都不能留下可领取的操作。
export function atomic(db, write) {
  db.exec('SAVEPOINT bot_commission')
  try {
    const value = write()
    db.exec('RELEASE bot_commission')
    return value
  } catch (error) {
    db.exec('ROLLBACK TO bot_commission; RELEASE bot_commission')
    throw error
  }
}

export function questions(db) {
  db.exec(`CREATE TABLE IF NOT EXISTS bot_question(
    id TEXT PRIMARY KEY,session TEXT NOT NULL REFERENCES bot_session(id),
    workspace TEXT NOT NULL,origin TEXT NOT NULL,kind TEXT NOT NULL,
    scope TEXT NOT NULL,expires INTEGER NOT NULL,state TEXT NOT NULL,
    answer TEXT,data TEXT NOT NULL,UNIQUE(session,workspace,origin,kind)
    );
    CREATE INDEX IF NOT EXISTS bot_inbox ON bot_question(session,workspace,state,expires)`)
  const select = db.prepare('SELECT * FROM bot_question WHERE id=? AND session=? AND workspace=?')
  function open(session, workspace, origin, kind, scope, data) {
    const id = randomUUID()
    const expires = Date.now() + 3600000
    const saved = db
      .prepare(
        `INSERT INTO bot_question VALUES(?,?,?,?,?,?,?,'open',NULL,?)
       ON CONFLICT(session,workspace,origin,kind) DO NOTHING`,
      )
      .run(id, session, workspace, origin, kind, scope, expires, JSON.stringify(data))
    if (saved.changes) return id
    const old = db
      .prepare(
        'SELECT id,data FROM bot_question WHERE session=? AND workspace=? AND origin=? AND kind=?',
      )
      .get(session, workspace, origin, kind)
    const existing = get(session, workspace, old.id, scope)
    if (JSON.stringify(existing.data) !== JSON.stringify(data))
      throw Error('本次待办内容已变化，请刷新')
    return old.id
  }
  function get(session, workspace, id, scope) {
    const row = select.get(id, session, workspace)
    if (!row || row.state !== 'open' || row.expires <= Date.now())
      throw Error('待办不存在、已处理或已过期')
    if (scope !== undefined && scope !== row.scope)
      throw Error('成员、权限或项目选择已变化，请重新核对')
    return { ...row, data: JSON.parse(row.data) }
  }
  function list(session, workspace, scope) {
    const rows = db
      .prepare(
        "SELECT * FROM bot_question WHERE session=? AND workspace=? AND state='open' ORDER BY rowid DESC",
      )
      .all(session, workspace)
    const valid = []
    for (const row of rows) {
      if (row.expires <= Date.now() || (row.kind !== 'source' && row.scope !== scope)) {
        db.prepare(
          "UPDATE bot_question SET state='stale',data='{}' WHERE id=? AND state='open'",
        ).run(row.id)
      } else if (row.kind !== 'source') valid.push({ ...row, data: JSON.parse(row.data) })
    }
    return valid
  }
  function consume(id, answer, state = 'answered') {
    const result = db
      .prepare(
        "UPDATE bot_question SET state=?,answer=?,data='{}' WHERE id=? AND state='open' AND expires>?",
      )
      .run(state, answer, id, Date.now())
    if (!result.changes) throw Error('待办已处理或已过期，请刷新')
  }
  return { open, get, list, consume }
}

const digest = (value) => createHash('sha256').update(JSON.stringify(value)).digest('hex')
export function commissions(db) {
  const inbox = atomic(db, () => {
    db.exec(`CREATE TABLE IF NOT EXISTS bot_origin(
      job TEXT PRIMARY KEY REFERENCES bot_job(id), session TEXT NOT NULL,workspace TEXT NOT NULL,
      channel TEXT NOT NULL,event TEXT NOT NULL,created INTEGER NOT NULL,
      UNIQUE(session,workspace,channel,event));
      CREATE TABLE IF NOT EXISTS bot_execution(
      job TEXT NOT NULL REFERENCES bot_job(id),step TEXT NOT NULL,parent TEXT,person TEXT,
      dependencies TEXT NOT NULL,state TEXT NOT NULL,executor TEXT,attempt INTEGER NOT NULL,
      receipts TEXT NOT NULL,PRIMARY KEY(job,step));
      CREATE TABLE IF NOT EXISTS bot_outbox(
      job TEXT PRIMARY KEY REFERENCES bot_job(id),operation TEXT UNIQUE NOT NULL,attempt INTEGER NOT NULL,
      state TEXT NOT NULL,request TEXT NOT NULL,executor TEXT,updated INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS bot_transition(
      job TEXT NOT NULL REFERENCES bot_job(id),revision INTEGER NOT NULL,stage TEXT NOT NULL,
      state TEXT NOT NULL,created INTEGER NOT NULL,PRIMARY KEY(job,revision));
      CREATE INDEX IF NOT EXISTS bot_outbox_work ON bot_outbox(state,updated)`)
    return questions(db)
  })
  const origin = db.prepare('INSERT INTO bot_origin VALUES(?,?,?,?,?,?)')
  const find = db.prepare('SELECT * FROM bot_outbox WHERE job=?')
  const step = db.prepare(`INSERT INTO bot_execution VALUES(?,?,?,?,?,?,?,?,?)
    ON CONFLICT(job,step) DO UPDATE SET state=excluded.state,executor=excluded.executor,
    person=excluded.person,parent=excluded.parent,dependencies=excluded.dependencies,attempt=excluded.attempt,receipts=excluded.receipts
    WHERE state<>excluded.state OR receipts<>excluded.receipts OR person IS NOT excluded.person
      OR parent IS NOT excluded.parent OR executor IS NOT excluded.executor OR dependencies<>excluded.dependencies OR attempt<>excluded.attempt`)
  const event = db.prepare('INSERT INTO bot_transition VALUES(?,?,?,?,?)')
  const update = db.prepare(`INSERT INTO bot_outbox VALUES(?,?,?,?,?,?,?)
    ON CONFLICT(job) DO UPDATE SET state=excluded.state,request=excluded.request,
      attempt=excluded.attempt,executor=excluded.executor,updated=excluded.updated`)
  function record(job, initial) {
    const { id, sessionId, workspace, phase, project: p, team, revision, updated } = job
    const old = initial ? null : find.get(id)
    if (!initial && !old) return // 历史库不重新入队
    if (initial)
      origin.run(
        id,
        sessionId,
        workspace,
        job.channel || job.platform || (job.groupOwner && 'group') || 'desktop',
        job.event || id,
        updated,
      )
    const state =
      phase === 'completed'
        ? 'delivered'
        : phase === 'cancelled'
          ? 'cancelled'
          : p?.code === 'RECEIPT_UNKNOWN' || phase === 'interrupted'
            ? 'unknown'
            : phase === 'failed'
              ? 'failed'
              : phase === 'review'
                ? 'waiting'
                : p?.state
                  ? 'accepted'
                  : p?.sent || phase === 'publishing'
                    ? 'submitted'
                    : p?.proposal
                      ? 'ready'
                      : initial
                        ? 'registered'
                        : 'planning'
    const executor = p?.state ? id : job.receipt?.source?.versionId || null
    const request =
      initial || old?.state !== state
        ? digest([id, job.kind, job.target, team?.binding, p?.proposal?.steps, job.approvedAt])
        : old.request
    update.run(id, id, job.attempt || 1, state, request, executor, updated)
    if (state !== old?.state) event.run(id, revision, job.step || phase, state, updated)
    const steps = p?.steps || team?.steps || []
    const member = team?.lead || { id: job.botId, revision: job.botRevision }
    step.run(
      id,
      'root',
      job.parentId || null,
      JSON.stringify(member),
      '[]',
      state,
      executor,
      job.attempt || 1,
      JSON.stringify(job.receipt?.source?.versionId || null),
    )
    for (const [i, s] of steps.entries()) {
      const who = s.person || { name: s.worker, revision: p?.proposal?.revision }
      const receipts =
        s.outputs?.map(({ cardId, versionId, number, hash, items }) => ({
          cardId,
          versionId,
          number,
          hash,
          items,
        })) || []
      step.run(
        id,
        s.stepId || 's' + (i + 1),
        s.parentStep || 'root',
        JSON.stringify({ id: who.id, name: who.name, revision: who.revision }),
        JSON.stringify(s.dependsOn ?? (i ? [i] : [])),
        s.state || (s.output ? 'done' : 'ready'),
        s.taskId || s.operationId || null,
        s.attempt || 1,
        JSON.stringify(receipts),
      )
    }
  }
  return { record, inbox, find: (id) => find.get(id) }
}
