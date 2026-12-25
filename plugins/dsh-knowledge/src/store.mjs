import { schema, records } from './structured.mjs'
import { dialogueNotes } from './dialogue-notes.mjs'
import { DatabaseSync } from 'node:sqlite'
import { randomUUID, createHash } from 'node:crypto'
import { join, extname, basename, isAbsolute } from 'node:path'
import { mkdir, readFile, realpath } from 'node:fs/promises'
import { writeFileSync, unlinkSync, statSync, realpathSync } from 'node:fs'
import { discover, checked, stampOf } from './wiki.mjs'
import { parseFile, words, normalized, question, isOffice } from './text.mjs'
const sha = (b) => createHash('sha256').update(b).digest('hex')
function clean(value, n = 100) {
  if (
    typeof value !== 'string' ||
    !value.trim() ||
    value.length > n ||
    value.includes('\0')
  )
    throw Error('请填写有效内容，最多 ' + n + ' 字符')
  return value.trim()
}
function index(id) {
  if (!Number.isSafeInteger(id) || id < 1) throw Error('无效库编号')
  return 'idx' + id
}
export function openStore(home, reader = false) {
  const db = new DatabaseSync(join(home, 'knowledge.sqlite'), {
    readOnly: reader,
  })
  db.exec('PRAGMA busy_timeout=2000;PRAGMA foreign_keys=ON;')
  if (db.prepare('PRAGMA user_version').get().user_version > 3)
    throw Error('知识库版本较新，请先更新插件')
  if (!reader)
    db.exec(`
 PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL;
 ${schema}
 CREATE TABLE IF NOT EXISTS libraries(id INTEGER PRIMARY KEY AUTOINCREMENT,scope TEXT NOT NULL,name TEXT NOT NULL,root TEXT,enabled INTEGER DEFAULT 1,summary TEXT DEFAULT '{}',updated INTEGER DEFAULT 0,UNIQUE(scope,name));
 CREATE TABLE IF NOT EXISTS docs(id INTEGER PRIMARY KEY,lib INTEGER REFERENCES libraries ON DELETE CASCADE,path TEXT NOT NULL,title TEXT,hash TEXT,stamp TEXT,blob TEXT,links TEXT,direct INTEGER,linked INTEGER,UNIQUE(lib,path));
 CREATE TABLE IF NOT EXISTS passages(id INTEGER PRIMARY KEY,doc INTEGER REFERENCES docs ON DELETE CASCADE,heading TEXT,body TEXT,page INTEGER,first INTEGER,last INTEGER);
 CREATE INDEX IF NOT EXISTS byDoc ON passages(doc);
 CREATE TABLE IF NOT EXISTS notes(id INTEGER PRIMARY KEY AUTOINCREMENT,scope TEXT NOT NULL,body TEXT NOT NULL,origin TEXT DEFAULT 'panel',updated INTEGER NOT NULL,UNIQUE(scope,body));
 CREATE TABLE IF NOT EXISTS note_events(scope TEXT NOT NULL,note INTEGER NOT NULL,updated INTEGER NOT NULL,kind TEXT NOT NULL,source TEXT NOT NULL,previous TEXT,PRIMARY KEY(scope,note,updated));
 CREATE TABLE IF NOT EXISTS note_commits(scope TEXT NOT NULL,request TEXT NOT NULL,digest TEXT NOT NULL,receipt TEXT NOT NULL,PRIMARY KEY(scope,request));
 CREATE TRIGGER IF NOT EXISTS erase_note_history AFTER DELETE ON notes BEGIN
   UPDATE note_events SET previous=NULL WHERE scope=OLD.scope AND note=OLD.id;
 END;
 CREATE TABLE IF NOT EXISTS office_text(doc INTEGER PRIMARY KEY REFERENCES docs ON DELETE CASCADE,body TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS file_queue(lib INTEGER NOT NULL,blob TEXT PRIMARY KEY);
 CREATE TABLE IF NOT EXISTS shares(lib INTEGER REFERENCES libraries ON DELETE CASCADE,target TEXT NOT NULL,PRIMARY KEY(lib,target));
 CREATE TABLE IF NOT EXISTS settings(key TEXT PRIMARY KEY,value INTEGER);
 INSERT OR IGNORE INTO settings VALUES('auto',0);
 CREATE INDEX IF NOT EXISTS note_event_scope ON note_events(scope);
 CREATE INDEX IF NOT EXISTS note_order ON notes(scope,updated DESC,id DESC);
 CREATE INDEX IF NOT EXISTS shared_to ON shares(target,lib);
 `)
  const get = (sql, ...v) => db.prepare(sql).get(...v)
  const all = (sql, ...v) => db.prepare(sql).all(...v)
  const run = (sql, ...v) => db.prepare(sql).run(...v)
  function tx(fn) {
    db.exec('BEGIN IMMEDIATE')
    try {
      const v = fn()
      db.exec('COMMIT')
      return v
    } finally {
      if (db.isTransaction) db.exec('ROLLBACK')
    }
  }
  const noteBucket = (scope) => 's' + sha(scope).slice(0, 24)
  // Version 1 kept the notes as plain rows. Rebuild atomically once, before opening readers.
  if (!reader && get('PRAGMA user_version').user_version < 3) {
    tx(() => {
      if (get('PRAGMA user_version').user_version >= 3) return
      db.exec(
        "DROP TABLE IF EXISTS note_fts; CREATE VIRTUAL TABLE note_fts USING fts5(bucket,terms,content='',contentless_delete=1)",
      )
      const insert = db.prepare(
        'INSERT INTO note_fts(rowid,bucket,terms) VALUES (?,?,?)',
      )
      for (const row of db.prepare('SELECT id,body,scope FROM notes').iterate())
        insert.run(row.id, noteBucket(row.scope), words(row.body).join(' '))
      db.exec('PRAGMA user_version=3')
    })
  }
  const lib = (scope, id) => {
    const l = get('SELECT * FROM libraries WHERE scope=? AND id=?', scope, id)
    if (!l) throw Error('未找到此范围内的知识库')
    return l
  }
  const readable = (scope, id) => {
    const l = get(
      'SELECT * FROM libraries WHERE id=? AND (scope=? OR (enabled=1 AND EXISTS(SELECT 1 FROM shares WHERE lib=? AND target=?)))',
      id,
      scope,
      id,
      scope,
    )
    if (!l) throw Error('未找到此范围内的知识库')
    return l
  }
  function dropDoc(l, id) {
    run(
      'INSERT OR IGNORE INTO file_queue SELECT lib,blob FROM docs WHERE lib=? AND id=? AND blob IS NOT NULL',
      l.id,
      id,
    )
    run(
      'DELETE FROM ' +
        index(l.id) +
        ' WHERE rowid IN (SELECT id FROM passages WHERE doc=?)',
      id,
    )
    run('DELETE FROM docs WHERE id=? AND lib=?', id, l.id)
  }
  function put(l, key, parsed, hash, stamp, blob, info) {
    const old = get('SELECT id FROM docs WHERE lib=? AND path=?', l.id, key)
    if (old) dropDoc(l, old.id)
    const doc = run(
      'INSERT INTO docs(lib,path,title,hash,stamp,blob,links,direct,linked) VALUES (?,?,?,?,?,?,?,?,?)',
      l.id,
      key,
      parsed.title,
      hash,
      stamp,
      blob,
      JSON.stringify(info.links),
      Number(!!info.direct),
      Number(info.linked),
    ).lastInsertRowid
    if (isOffice(key))
      run('INSERT INTO office_text(doc,body) VALUES (?,?)', doc, parsed.source)
    const add = db.prepare(
      'INSERT INTO passages(doc,heading,body,page,first,last) VALUES(?,?,?,?,?,?)',
    )
    const fts = db.prepare(
      'INSERT INTO ' + index(l.id) + '(rowid,terms) VALUES (?,?)',
    )
    const prefix =
      parsed.title + ' ' + basename(key, extname(key)) + ' ' + parsed.meta
    const titleTerms = words(prefix).join(' ')
    for (const c of parsed.chunks) {
      const id = add.run(
        doc,
        c.heading,
        c.text,
        c.page,
        c.start,
        c.end,
      ).lastInsertRowid
      fts.run(id, titleTerms + ' ' + words(c.heading + ' ' + c.text).join(' '))
    }
  }
  async function sync(l, force = false) {
    if (!l.root) throw Error('仅在连接的 Wiki 中同步')
    const old = new Map(
      all(
        'SELECT id,path,hash,stamp,links,direct,linked FROM docs WHERE lib=?',
        l.id,
      ).map((r) => [r.path, r]),
    )
    const { records, indexRel, missing, indexStamp } = await discover(
      l.root,
      force ? new Map() : old,
    )
    const errors = []
    let changed = 0
    for (const info of records) {
      const key = info.key,
        prev = old.get(key)
      try {
        const st = await checked(l.root, key),
          stamp = stampOf(st)
        if (!force && prev?.stamp === stamp) {
          if (
            prev.direct !== Number(info.direct) ||
            prev.linked !== Number(info.linked) ||
            prev.links !== JSON.stringify(info.links)
          )
            run(
              'UPDATE docs SET linked=?,direct=?,links=? WHERE id=?',
              Number(info.linked),
              Number(info.direct),
              JSON.stringify(info.links),
              prev.id,
            )
          old.delete(key)
          continue
        }
        const b = await readFile(join(l.root, key)),
          hash = sha(b)
        if (prev?.hash === hash)
          run(
            'UPDATE docs SET linked=?,direct=?,links=?,stamp=? WHERE id=?',
            Number(info.linked),
            Number(info.direct),
            JSON.stringify(info.links),
            stamp,
            prev.id,
          )
        else {
          const parsed = await parseFile(key, b)
          tx(() => put(l, key, parsed, hash, stamp, null, info))
          changed++
        }
        old.delete(key)
      } catch (e) {
        errors.push(key + ' · ' + e.message)
      }
    }
    const summary = {
      indexRel,
      indexStamp,
      missing,
      errors: errors.slice(0, 20),
      failed: errors.length,
      changed,
      removed: old.size,
    }
    tx(() => {
      for (const doc of old.values()) dropDoc(l, doc.id)
      run(
        'UPDATE libraries SET summary=?,updated=? WHERE id=?',
        JSON.stringify(summary),
        Date.now(),
        l.id,
      )
    })
    return summary
  }
  async function recover() {
    for (const row of all('SELECT * FROM file_queue'))
      await discard({ id: row.lib }, row.blob)
    for (const l of all(
      'SELECT * FROM libraries WHERE updated=0 AND root IS NOT NULL AND enabled=1',
    )) {
      try {
        await sync(l)
      } catch (e) {
        run(
          'UPDATE libraries SET summary=? WHERE id=?',
          JSON.stringify({ failed: 1, errors: [e.message] }),
          l.id,
        )
      }
    }
  }
  async function relocate(l, value) {
    if (!l.root) throw Error('仅可重新定位 Wiki')
    const path = clean(value, 2048)
    if (!isAbsolute(path)) throw Error('请输入绝对路径')
    const root = await realpath(path)
    if (
      get(
        'SELECT id FROM libraries WHERE scope=? AND root=? AND id<>?',
        l.scope,
        root,
        l.id,
      )
    )
      throw Error('该目录已经连接')
    const { records, indexRel, indexStamp, missing } = await discover(root)
    const previous = all('SELECT path,hash FROM docs WHERE lib=?', l.id)
    const byKey = new Map(records.map((r) => [r.key, r]))
    const mismatch = () =>
      Error('目录内容与原库不一致，请检查位置或作为新库连接')
    if (previous.length !== records.length || !previous.length) throw mismatch()
    for (const row of previous) {
      const info = byKey.get(row.path)
      if (!info) throw mismatch()
      info.stamp = stampOf(await checked(root, row.path))
      if (sha(await readFile(join(root, row.path))) !== row.hash)
        throw mismatch()
    }
    if (stampOf(await checked(root, indexRel)) !== indexStamp) throw mismatch()
    tx(() => {
      const latest = lib(l.scope, l.id)
      if (latest.updated !== l.updated || latest.root !== l.root)
        throw mismatch()
      const update = db.prepare(
        'UPDATE docs SET stamp=?,direct=?,linked=?,links=? WHERE lib=? AND path=?',
      )
      for (const r of records)
        update.run(
          r.stamp,
          Number(r.direct),
          Number(r.linked),
          JSON.stringify(r.links),
          l.id,
          r.key,
        )
      run(
        'UPDATE libraries SET root=?,updated=?,summary=? WHERE id=?',
        root,
        Date.now(),
        JSON.stringify({ indexRel, indexStamp, missing }),
        l.id,
      )
    })
    return { moved: records.length }
  }
  async function discard(l, blob) {
    if (!/^[0-9a-f-]{36}\.[a-z]+$/.test(blob)) throw Error('无效的副本编号')
    tx(() => {
      if (!get('SELECT 1 FROM file_queue WHERE lib=? AND blob=?', l.id, blob))
        return
      try {
        const dir = join(home, 'raw', String(l.id))
        if (realpathSync(dir) !== dir) throw Error('原件目录含符号链接')
        unlinkSync(join(dir, blob))
      } catch (e) {
        if (e.code !== 'ENOENT')
          throw Error(
            '索引已更新，原件副本清理失败，请检查 raw/' + l.id + '/' + blob,
          )
      }
      run('DELETE FROM file_queue WHERE lib=? AND blob=?', l.id, blob)
    })
  }
  async function upload(l, p) {
    if (l.root) throw Error('已连接的 Wiki 只读')
    const key = clean(p.filename, 220)
    if (key !== basename(key) || /[\\/:]/.test(key) || key.startsWith('.'))
      throw Error('无效文件名')
    if (typeof p.content !== 'string' || p.content.length > 28000000)
      throw Error('文件过大')
    const b = Buffer.from(p.content, 'base64'),
      hash = sha(b)
    const prev = get('SELECT * FROM docs WHERE lib=? AND path=?', l.id, key)
    if (prev?.hash === hash && (await valid(l, prev)))
      return { unchanged: true }
    if (prev && p.replace !== prev.hash)
      throw Error('同名资料已存在，请核对后重新导入')
    let parsed
    if (isOffice(key)) {
      if (!(p.converted instanceof Uint8Array))
        throw Error('Office 转换未完成，请先导出为文本 PDF')
      parsed = await parseFile(
        basename(key, extname(key)) + '.pdf',
        p.converted,
      )
    } else parsed = await parseFile(key, b)
    const blob = randomUUID() + extname(key).toLowerCase()
    const base = join(home, 'raw')
    const dir = join(base, String(l.id))
    for (const folder of [base, dir]) {
      await mkdir(folder, { recursive: true, mode: 0o700 })
      if ((await realpath(folder)) !== folder) throw Error('原件目录含符号链接')
    }
    const dest = join(dir, blob)
    // A durable intent survives a crash before the document transaction commits.
    // The file is created under the writer lock so a second host cannot collect it mid-write.
    run('INSERT INTO file_queue(lib,blob) VALUES(?,?)', l.id, blob)
    try {
      tx(() => {
        if (!get('SELECT 1 FROM file_queue WHERE blob=?', blob))
          throw Error('导入发生冲突，请重试')
        if (
          get('SELECT hash FROM docs WHERE lib=? AND path=?', l.id, key)
            ?.hash !== prev?.hash
        )
          throw Error('同名资料已变化，请刷新')
        writeFileSync(dest, b, { flag: 'wx', mode: 0o600, flush: true })
        put(l, key, parsed, hash, stampOf(statSync(dest)), blob, {
          linked: true,
          links: [],
        })
        run('DELETE FROM file_queue WHERE blob=?', blob)
        run('UPDATE libraries SET updated=? WHERE id=?', Date.now(), l.id)
      })
    } catch (e) {
      await discard(l, blob)
      throw e
    }
    if (prev?.blob) await discard(l, prev.blob)
    return { title: parsed.title }
  }
  async function current(l) {
    if (!l.root) return true
    try {
      const { indexRel, indexStamp } = JSON.parse(l.summary)
      return indexRel && stampOf(await checked(l.root, indexRel)) === indexStamp
    } catch {
      return false
    }
  }
  async function valid(l, d) {
    if (!l.root) {
      try {
        if (!d.blob) return false
        const path = join('raw', String(l.id), d.blob)
        const stamp = stampOf(await checked(home, path))
        return (
          d.stamp === stamp || sha(await readFile(join(home, path))) === d.hash
        )
      } catch {
        return false
      }
    }
    try {
      const st = await checked(l.root, d.path)
      return stampOf(st) === d.stamp
    } catch {
      return false
    }
  }
  async function snapshot(scope, offset, catalog = false) {
    const rows = all(
      'SELECT l.*,(SELECT count(*) FROM docs d WHERE d.lib=l.id) count FROM libraries l WHERE scope=? OR (enabled=1 AND EXISTS(SELECT 1 FROM shares s WHERE s.lib=l.id AND s.target=?)) ORDER BY id DESC',
      scope,
      scope,
    )
    const libraries = []
    for (const l of rows) {
      const shared = l.scope !== scope
      const offline = !(await current(l))
      if (catalog) {
        const { id, name, count, enabled } = l
        libraries.push({ id, name, count, enabled, scope: l.scope, shared, offline })
        continue
      }
      const recipients = shared
        ? []
        : all(
            'SELECT target FROM shares WHERE lib=? ORDER BY target',
            l.id,
          ).map((r) => r.target)
      libraries.push({
        ...l,
        shared,
        offline,
        recipients,
        root: shared && l.root ? '只读 Wiki' : l.root,
        summary: shared ? {} : JSON.parse(l.summary),
      })
    }
    if (catalog) return { libraries }
    const noteCount = get('SELECT count(*) n FROM notes WHERE scope=?', scope).n
    const noteOffset = Math.max(
      0,
      Math.min(
        Math.floor((noteCount - 1) / 100) * 100,
        Number.isSafeInteger(offset) ? offset : 0,
      ),
    )
    return {
      libraries,
      noteCount,
      noteOffset,
      capture: !!get(
        'SELECT value FROM settings WHERE key=?',
        'capture/' + scope,
      )?.value,
      notes: all(
        'SELECT * FROM notes WHERE scope=? ORDER BY updated DESC,id DESC LIMIT 100 OFFSET ?',
        scope,
        noteOffset,
      ),
      auto: !!get("SELECT value FROM settings WHERE key='auto'").value,
    }
  }
  let interrupted
  function checkpoint() {
    if (
      (interrupted?.cancel && Atomics.load(interrupted.cancel, 0)) ||
      (interrupted?.until && Date.now() >= interrupted.until)
    )
      throw Error('查询已取消或超时')
    return 1
  }
  db.function('kb_check', checkpoint)
  async function search(scope, p) {
    const q = clean(p.q, 2000),
      query = normalized(q)
    const { terms, primary, expanded, identifiers, match, strong } = question(q)
    if (p.auto && !get("SELECT value FROM settings WHERE key='auto'").value)
      return { hits: [], notes: [] }
    const ids = identifiers.map(
      (id) => new RegExp('(?<![a-z0-9])' + id + '(?![a-z0-9])', 'i'),
    )
    const correctIds = (text) =>
      ids.every((id) => id.test(text.normalize('NFKC')))
    const scopes = p.combined ? [scope, '*'] : [scope, scope]
    const libs = p.notesOnly ? [] : all(
      'SELECT * FROM libraries WHERE (scope IN (?,?) OR EXISTS (SELECT 1 FROM shares s WHERE s.lib=libraries.id AND s.target=?)) AND enabled=1 AND (? IS NULL OR id=?) ORDER BY scope=? DESC,updated DESC',
      ...scopes,
      scope,
      p.lib ?? null,
      p.lib ?? null,
      scope,
    )
    // Intersect important words first, then add recent partial matches. Reading the FTS
    // rowids backwards avoids scoring every note when a term appears in the entire collection.
    const byNote = new Map()
    if (!p.lib)
      for (const target of new Set(scopes)) {
        checkpoint()
        for (const expr of new Set([strong, match])) {
          if (!expr) continue
          const rows = all(
            `WITH candidates AS MATERIALIZED (
          SELECT rowid AS id FROM note_fts WHERE note_fts MATCH ? ORDER BY rowid DESC LIMIT 96
        ) SELECT n.* FROM candidates c JOIN notes n ON n.id=c.id WHERE n.scope=?`,
            'bucket : ' + noteBucket(target) + ' AND terms : (' + expr + ')',
            target,
          )
          for (const n of rows) byNote.set(n.id, n)
        }
        if (!match && !p.auto)
          for (const n of all(
            'SELECT * FROM notes WHERE scope=? AND instr(lower(body),?) ORDER BY updated DESC LIMIT 96',
            target,
            query,
          ))
            byNote.set(n.id, n)
      }
    const candidates = [...byNote.values()]
    const notes = candidates
      .map((n) => {
        const text = normalized(n.body)
        return {
          ...n,
          score: terms.filter((t) => text.includes(t)).length,
          exact: text.includes(query),
        }
      })
      .filter(
        (n) =>
          correctIds(n.body) &&
          (n.exact ||
            (n.score > 0 && (!p.auto || n.score >= Math.min(2, terms.length)))),
      )
      .sort(
        (a, b) =>
          Number(b.exact) - Number(a.exact) ||
          b.score - a.score ||
          Number(b.scope === scope) - Number(a.scope === scope) ||
          b.updated - a.updated,
      )
      .slice(0, p.auto ? 3 : 12)
    const hits = []
    if (match)
      for (const l of libs) {
        checkpoint()
        if (!(await current(l))) continue
        const ft = index(l.id)
        // Rank inside a single FTS index, keeping full text and metadata out of the sort.
        const rows = all(
          `WITH top AS MATERIALIZED (
        SELECT rowid AS id, bm25(${ft}) AS rankScore FROM ${ft}
        WHERE ${ft} MATCH ? AND CASE WHEN rowid % 64 = 0 THEN kb_check() ELSE 1 END
        ORDER BY rankScore LIMIT 96)
        SELECT p.doc,p.heading,p.body,p.page,p.first,p.last,d.path,d.stamp,d.hash,d.title,d.linked,d.links,d.blob
        FROM top JOIN passages p ON p.id=top.id JOIN docs d ON d.id=p.doc
        WHERE d.lib=? ORDER BY top.rankScore`,
          match,
          l.id,
        )
        const best = new Map()
        for (const [i, row] of rows.entries()) {
          const raw =
            row.title + ' ' + row.heading + ' ' + row.body + ' ' + row.path
          if (!correctIds(raw)) continue
          const text = normalized(raw),
            title = normalized(row.title)
          const label =
            title + ' ' + normalized(basename(row.path, extname(row.path)))
          const named = title.length >= 2 && query.includes(title)
          const exact = text.includes(query)
          let count = 0,
            score = 0
          for (const t of terms) {
            if (!text.includes(t)) continue
            count++
            const weight =
              (primary.has(t) ? 1 : 0.6) *
              (t.length >= 3 ? 1.4 : 1) *
              (t === 'ai' ? 0.4 : 1)
            score += weight * (label.includes(t) ? 2.4 : 1)
          }
          for (const t of expanded)
            if (text.includes(t)) score += label.includes(t) ? 1.35 : 0.55
          if (
            !exact &&
            !named &&
            !ids.length &&
            ((count === 0 && score < 1) ||
              (p.auto &&
                (count < Math.min(3, Math.ceil(terms.length * 0.35)) ||
                  score < 1.3)))
          )
            continue
          score += (named ? 10 : 0) + (exact ? 6 : 0) + 3 / (1 + i * 0.15)
          if (best.has(row.doc) && best.get(row.doc).score >= score) continue
          best.set(row.doc, { ...row, lib: l.id, library: l.name, score })
        }
        let selected = 0
        for (const row of [...best.values()].sort(
          (a, b) => b.score - a.score,
        )) {
          checkpoint()
          if (!(await valid(l, row))) continue
          const { blob, stamp, ...result } = row
          hits.push({ ...result, links: JSON.parse(row.links) })
          if (++selected === 10) break
        }
      }
    checkpoint()
    if (p.auto && !get("SELECT value FROM settings WHERE key='auto'").value)
      return { hits: [], notes: [] }
    const visible = db.prepare(
      'SELECT 1 FROM docs d JOIN libraries l ON d.lib=l.id WHERE d.id=? AND d.hash=? AND d.lib=? AND l.enabled=1 AND (l.scope IN (?,?) OR EXISTS (SELECT 1 FROM shares WHERE lib=l.id AND target=?))',
    )
    const noteVisible = db.prepare(
      'SELECT 1 FROM notes WHERE id=? AND scope IN (?,?) AND body=?',
    )
    return {
      hits: hits
        .sort((a, b) => b.score - a.score)
        .filter((h) => visible.get(h.doc, h.hash, h.lib, ...scopes, scope))
        .slice(0, p.auto ? 4 : 20),
      notes: notes.filter((n) => noteVisible.get(n.id, ...scopes, n.body)),
    }
  }
  const record=records({get,all,run,tx,clean})
  const dialogue = dialogueNotes({get,all,run,tx,clean,sha,words,noteBucket})
  async function execute(p) {
    const scope = clean(p.scope, 512)
    switch (p.action) {
      case 'records':
      case 'recordSearch':
      case 'recordSave':
      case 'recordGrant':
      case 'recordDelete': return record(scope,p)
      case 'dialogue': return dialogue(scope,p)
      case 'catalog': return snapshot(scope, 0, true)
      case 'status':
        return snapshot(scope, p.noteOffset)
      case 'search':
        interrupted = p
        try {
          return await search(scope, p)
        } finally {
          interrupted = undefined
        }
      case 'watch':
        return all('SELECT * FROM libraries WHERE enabled AND root IS NOT NULL')
      case 'create': {
        const name = clean(p.name),
          root = p.root ? await realpath(clean(p.root, 2048)) : null
        if (root && !isAbsolute(p.root.trim())) throw Error('请输入绝对路径')
        if (
          get('SELECT id FROM libraries WHERE scope=? AND name=?', scope, name)
        )
          throw Error('此范围内已有同名知识库')
        if (
          root &&
          get('SELECT id FROM libraries WHERE scope=? AND root=?', scope, root)
        )
          throw Error('该目录已经连接')
        const id = tx(() => {
          const key = run(
            'INSERT INTO libraries(scope,name,root) VALUES(?,?,?)',
            scope,
            name,
            root,
          ).lastInsertRowid
          db.exec(
            'CREATE VIRTUAL TABLE ' +
              index(key) +
              " USING fts5(terms,content='',contentless_delete=1)",
          )
          return key
        })
        if (root)
          try {
            await sync(lib(scope, id), true)
          } catch (e) {
            await execute({ action: 'remove', scope, lib: id })
            throw e
          }
        return { id }
      }
      case 'share': {
        const l = lib(scope, p.lib)
        const target = clean(p.target, 512)
        if (scope === '*' || target === '*' || target === scope)
          throw Error('只允许共享给其他项目')
        if (p.enabled === true)
          run(
            'INSERT OR IGNORE INTO shares(lib,target) VALUES(?,?)',
            l.id,
            target,
          )
        else run('DELETE FROM shares WHERE lib=? AND target=?', l.id, target)
        return {}
      }
      case 'relocate':
        return relocate(lib(scope, p.lib), p.root)
      case 'sync':
        return sync(lib(scope, p.lib), !p.background)
      case 'upload':
        return upload(lib(scope, p.lib), p)
      case 'list': {
        const l = readable(scope, p.lib)
        return all(
          'SELECT id,title,path,hash,linked FROM docs WHERE lib=? AND (instr(lower(title),lower(?)) OR instr(lower(path),lower(?))) ORDER BY path LIMIT 100 OFFSET ?',
          l.id,
          p.filter || '',
          p.filter || '',
          Math.max(0, Number(p.offset) || 0),
        )
      }
      case 'preview': {
        const l = readable(scope, p.lib)
        const d = get(
          'SELECT * FROM docs WHERE lib=? AND path=?',
          l.id,
          clean(p.path, 2048),
        )
        if (
          !d ||
          (p.hash && d.hash !== p.hash) ||
          !(await current(l)) ||
          !(await valid(l, d))
        )
          throw Error('来源已变更，请同步后重查')
        const file = l.root
          ? join(l.root, d.path)
          : join(home, 'raw', String(l.id), d.blob)
        const b = await readFile(file)
        if (sha(b) !== d.hash) throw Error('来源已变更，请同步后重查')
        const parsed = isOffice(d.path)
          ? {
              source: get('SELECT body FROM office_text WHERE doc=?', d.id)
                ?.body,
            }
          : await parseFile(d.path, b)
        readable(scope, l.id)
        if (
          !parsed.source ||
          !get('SELECT 1 FROM docs WHERE id=? AND hash=?', d.id, d.hash)
        )
          throw Error('来源已变化，请重新导入')
        return {
          title: d.title,
          path: d.path,
          source: parsed.source,
          links: JSON.parse(d.links),
          hash: d.hash,
        }
      }
      case 'enabled':
        lib(scope, p.lib)
        run(
          'UPDATE libraries SET enabled=? WHERE id=?',
          p.enabled === true ? 1 : 0,
          p.lib,
        )
        return {}
      case 'remove': {
        const l = lib(scope, p.lib)
        const blobs = all(
          'SELECT blob FROM docs WHERE lib=? AND blob IS NOT NULL',
          l.id,
        )
        tx(() => {
          run(
            'INSERT OR IGNORE INTO file_queue SELECT lib,blob FROM docs WHERE lib=? AND blob IS NOT NULL',
            l.id,
          )
          db.exec('DROP TABLE ' + index(l.id))
          run('DELETE FROM libraries WHERE id=?', l.id)
        })
        for (const { blob } of blobs) await discard(l, blob)
        return {}
      }
      case 'forgetFile': {
        const l = lib(scope, p.lib),
          d = get('SELECT * FROM docs WHERE lib=? AND id=?', l.id, p.doc)
        if (l.root || !d || p.hash !== d.hash) throw Error('不可移除此资料')
        tx(() => dropDoc(l, d.id))
        await discard(l, d.blob)
        return {}
      }
      case 'capture': {
        if (scope === '*') throw Error('仅可在项目中开启')
        run(
          'INSERT OR REPLACE INTO settings VALUES (?,?)',
          'capture/' + scope,
          Number(p.enabled === true),
        )
        return {}
      }
      case 'remember': {
        if (
          p.origin === 'chat' &&
          (scope === '*' ||
            !get('SELECT value FROM settings WHERE key=?', 'capture/' + scope)
              ?.value)
        )
          return { saved: false }
        const body = clean(p.body, 1200)
        return tx(() => {
          let id = p.id
          if (id) {
            if (
              get(
                'SELECT 1 FROM notes WHERE scope=? AND body=? AND id<>?',
                scope,
                body,
                id,
              )
            )
              throw Error('该记忆已存在')
            if (
              !run(
                'UPDATE notes SET body=?,updated=max(updated+1,?) WHERE id=? AND scope=? AND body=?',
                body,
                Date.now(),
                id,
                scope,
                p.previous,
              ).changes
            )
              throw Error('记忆已变化，请刷新')
            run('DELETE FROM note_fts WHERE rowid=?', id)
          } else {
            const r = run(
              'INSERT OR IGNORE INTO notes(scope,body,updated,origin) VALUES (?,?,?,?)',
              scope,
              body,
              Date.now(),
              p.origin || 'panel',
            )
            if (!r.changes) return { saved: true, unchanged: true }
            id = r.lastInsertRowid
          }
          run(
            'INSERT INTO note_fts(rowid,bucket,terms) VALUES (?,?,?)',
            id,
            noteBucket(scope),
            words(body).join(' '),
          )
          return { saved: true }
        })
      }
      case 'forget':
        return tx(() => {
          if (
            run('DELETE FROM notes WHERE scope=? AND id=?', scope, p.id).changes
          )
            run('DELETE FROM note_fts WHERE rowid=?', p.id)
          return {}
        })
      case 'auto':
        run(
          "UPDATE settings SET value=? WHERE key='auto'",
          p.enabled === true ? 1 : 0,
        )
        return {}
      default:
        throw Error('不支持的操作')
    }
  }
  return { execute, recover, close: () => db.close() }
}
