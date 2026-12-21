// Only the host bridge can supply the resolved bot/group bucket. The public HTTP API
// never accepts these verbs. Keep operation receipts after a deletion, without its text.
export function dialogueNotes({ get, all, run, tx, clean, sha, words, noteBucket }) {
  const note = (scope, id) =>
    get('SELECT id,body,updated,origin FROM notes WHERE scope=? AND id=?', scope, id)
  function index(scope, id, body) {
    run('DELETE FROM note_fts WHERE rowid=?', id)
    run(
      'INSERT INTO note_fts(rowid,bucket,terms) VALUES(?,?,?)',
      id,
      noteBucket(scope),
      words(body).join(' '),
    )
  }
  function change(scope, source, n, body) {
    const updated = Math.max(Date.now(), (n?.updated || 0) + 1)
    let id = n?.id
    if (n && body === n.body) return { id, updated: n.updated, kind: 'existing' }
    if (body) {
      const same = get('SELECT id,updated FROM notes WHERE scope=? AND body=?', scope, body)
      if (same) {
        if (n) throw Error('该内容已有记录，未覆盖')
        return { ...same, kind: 'existing' }
      }
      if (n)
        run('UPDATE notes SET body=?,updated=? WHERE id=? AND scope=?', body, updated, id, scope)
      else
        id = run(
          'INSERT INTO notes(scope,body,origin,updated) VALUES(?,?,?,?)',
          scope,
          body,
          'wtt-bot',
          updated,
        ).lastInsertRowid
      index(scope, id, body)
    } else {
      run('DELETE FROM notes WHERE id=? AND scope=?', id, scope)
      run('DELETE FROM note_fts WHERE rowid=?', id)
    }
    const kind = !body ? 'forgotten' : n ? 'edited' : 'added'
    run(
      'INSERT INTO note_events(scope,note,updated,kind,source,previous) VALUES(?,?,?,?,?,?)',
      scope,
      id,
      updated,
      kind,
      source,
      body ? (n?.body ?? null) : null,
    )
    return { id, updated, kind }
  }
  function execute(scope, p) {
    if (p.op === 'list' || p.op === 'recall') {
      const items = all(
        `SELECT n.id,n.body,n.updated,n.origin,e.source,e.kind FROM notes n
        LEFT JOIN note_events e ON e.scope=n.scope AND e.note=n.id AND e.updated=n.updated
        WHERE n.scope=? ORDER BY n.updated DESC,n.id DESC`,
        scope,
      )
      if (p.op === 'list') return items
      const query = new Set(words(String(p.query || '').slice(0, 1600)))
      const score = (n) => {
        const terms = new Set(words(n.body))
        const hits = [...terms].filter((t) => query.has(t)).length
        return (
          (hits * 8) / Math.sqrt(terms.size || 1) +
          (/身份|我是|风格|偏好|习惯|称呼|职业|喜欢/.test(n.body) ? 1 : 0)
        )
      }
      const ranked = items.map((n) => [score(n), n]).sort((a, b) => b[0] - a[0])
      let budget = 3200
      return ranked
        .map(([, n]) => n)
        .filter((n) => {
          if (n.body.length > budget) return false
          budget -= n.body.length
          return true
        })
        .slice(0, 8)
    }
    if (p.op === 'history')
      return all(
        'SELECT note AS id,updated,kind,source FROM note_events WHERE scope=? ORDER BY rowid DESC LIMIT 80',
        scope,
      )
    const source = clean(p.source, 240)
    const key = clean(p.key, 240)
    if (p.op === 'receipt') {
      const commit = get('SELECT receipt FROM note_commits WHERE scope=? AND request=?', scope, key)
      if (!commit) return null
      const refs = JSON.parse(commit.receipt)
      return refs.every((ref) => note(scope, ref.id)?.updated === ref.updated) ? refs : null
    }
    const digest = sha(JSON.stringify([p.op, source, p.items]))
    const result = tx(() => {
      const old = get(
        'SELECT digest,receipt FROM note_commits WHERE scope=? AND request=?',
        scope,
        key,
      )
      if (old) {
        if (old.digest !== digest) throw Error('原请求已处理，请刷新')
        return JSON.parse(old.receipt)
      }
      if (!Array.isArray(p.items) || !p.items.length || p.items.length > 12)
        throw Error('记忆条数无效')
      const receipt = p.items.map((item) => {
        if (p.op === 'add' || (p.op === 'apply' && !item.id))
          return change(scope, source, null, clean(item.body, 1200))
        const n = note(scope, item.id)
        if (!n || n.updated !== item.updated) throw Error('记忆已变化，请刷新后核对')
        if (p.op === 'edit' || p.op === 'apply')
          return change(scope, source, n, clean(item.body, 1200))
        if (p.op === 'forget') return change(scope, source, n, null)
        if (p.op === 'undo') {
          const e = get(
            'SELECT * FROM note_events WHERE scope=? AND note=? AND updated=?',
            scope,
            n.id,
            n.updated,
          )
          if (!e || e.source !== source || !['added', 'edited'].includes(e.kind))
            throw Error('此更改已无法撤销')
          return change(scope, source, n, e.previous)
        }
        throw Error('无效记忆操作')
      })
      run('INSERT INTO note_commits VALUES(?,?,?,?)', scope, key, digest, JSON.stringify(receipt))
      return receipt
    })
    for (const ref of result) {
      const current = note(scope, ref.id)
      if (ref.kind === 'forgotten' ? current : current?.updated !== ref.updated)
        throw Error('记录已变化，未重新执行')
    }
    return result
  }
  return execute
}
