import { DatabaseSync } from 'node:sqlite'
import { createHash, randomUUID } from 'node:crypto'
import { join } from 'node:path'
import { statSync } from 'node:fs'
import { dialogueNotes } from './private-dialogue.mjs'
import { secret } from './delegated-memory.mjs'
const sha = (b) => createHash('sha256').update(b).digest('hex')
function clean(value, n = 100) {
  if (typeof value !== 'string' || !value.trim() || value.length > n || value.includes('\0'))
    throw Error('请填写有效内容，最多 ' + n + ' 字符')
  return value.trim()
}
const zh = new Intl.Segmenter('zh', { granularity: 'word' })
const stop = new Set(
  '请问 麻烦 可以 需要 什么 怎么 哪些 如何 能否 能不能 为什么 多少 哪个 哪家 什么时候 哪里 怎么样 能够 帮我 介绍 总结 这个 那个 有哪些 根据 以及 我们 大家 这样 什么样 一个 一种 使用 找到 有何 有什么 怎么办 有没有 关于 提供 可否 怎样 帮忙 之前 之后 还是 具体 等等 是什么 说明 有没有 想看 一下 几个 里面 哪儿 叫做 叫什 做什么 时候'.split(
    ' ',
  ),
)
function tokens(text) {
  const out = []
  for (const { segment, isWordLike } of zh.segment(text)) {
    if (isWordLike && !stop.has(segment) && (segment.length > 1 || /^[a-z0-9]$/.test(segment)))
      out.push(segment)
  }
  return out
}
function pairs(text) {
  const out = []
  for (const m of text.matchAll(/[\p{Script=Han}]{2,}/gu)) {
    for (let i = 1; i < m[0].length; i++) out.push(m[0].slice(i - 1, i + 1))
  }
  return out
}
export function words(text) {
  const s = text.normalize('NFKC').toLowerCase()
  return [...tokens(s), ...pairs(s)]
}

function migrate(db, file, get, run, tx) {
  const existing = () => get('SELECT * FROM migration WHERE version=1')
  if (existing()) return existing()
  const old = statSync(file, { throwIfNoEntry: false })?.size
    ? new DatabaseSync(file, { readOnly: true })
    : null
  try {
    old?.exec('PRAGMA busy_timeout=3000; BEGIN')
    return tx(() => {
      if (existing()) return existing()
      const counts = {}
      const tables = {
        notes: 'id,scope,body,origin,updated',
        note_events: 'scope,note,updated,kind,source,previous',
        note_commits: 'scope,request,digest,receipt',
      }
      for (const [table, columns] of Object.entries(tables)) {
        counts[table] = 0
        if (!old) continue
        if (!old.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name=?").get(table)) {
          if (table === 'notes') throw Error('旧库缺少记忆表')
          continue
        }
        const fields = columns.split(',')
        const insert = db.prepare(
          'INSERT INTO ' +
            table +
            '(' +
            columns +
            ') VALUES(' +
            fields.map(() => '?').join(',') +
            ')',
        )
        const rows = old.prepare(
          'SELECT ' +
            columns +
            ' FROM ' +
            table +
            " WHERE scope GLOB 'wtt-bot/*/*' OR scope GLOB 'wtt-group/*/*' ORDER BY rowid",
        )
        for (const row of rows.iterate()) {
          if (!/^wtt-(?:bot|group)\/.+\/[a-z0-9-]{1,72}$/i.test(row.scope))
            throw Error('旧记忆范围不完整')
          insert.run(...fields.map((k) => row[k]))
          counts[table]++
        }
      }
      // Keep deleted IDs reserved for pending receipts, including a now empty store.
      const high = Math.max(
        get('SELECT coalesce(max(note),0) n FROM note_events').n,
        old?.prepare("SELECT seq FROM sqlite_sequence WHERE name='notes'").get()?.seq || 0,
      )
      if (
        high &&
        !run("UPDATE sqlite_sequence SET seq=max(seq,?) WHERE name='notes'", high).changes
      )
        run("INSERT INTO sqlite_sequence VALUES('notes',?)", high)
      run(
        'INSERT INTO migration VALUES(1,?,?,?,?)',
        Date.now(),
        old ? 'wtt-knowledge/knowledge.sqlite' : null,
        JSON.stringify(counts),
        '保留独立库，恢复升级前的插件与会话快照，旧库未改动',
      )
      return existing()
    })
  } finally {
    old?.close()
  }
}

export function openMemory(dir) {
  const db = new DatabaseSync(join(dir, 'memory.sqlite'))
  try {
    db.exec(`
 PRAGMA busy_timeout=3000; PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL;
 CREATE TABLE IF NOT EXISTS migration(version INTEGER PRIMARY KEY,created INTEGER,source TEXT,counts TEXT,rollback TEXT);
 CREATE TABLE IF NOT EXISTS notes(id INTEGER PRIMARY KEY AUTOINCREMENT,scope TEXT NOT NULL,body TEXT NOT NULL,origin TEXT DEFAULT 'panel',updated INTEGER NOT NULL,UNIQUE(scope,body));
 CREATE TABLE IF NOT EXISTS note_events(scope TEXT NOT NULL,note INTEGER NOT NULL,updated INTEGER NOT NULL,kind TEXT NOT NULL,source TEXT NOT NULL,previous TEXT,PRIMARY KEY(scope,note,updated));
 CREATE TABLE IF NOT EXISTS note_commits(scope TEXT NOT NULL,request TEXT NOT NULL,digest TEXT NOT NULL,receipt TEXT NOT NULL,PRIMARY KEY(scope,request));
 CREATE TRIGGER IF NOT EXISTS erase_note_history AFTER DELETE ON notes BEGIN
   UPDATE note_events SET previous=NULL WHERE scope=OLD.scope AND note=OLD.id;
 END;
 CREATE INDEX IF NOT EXISTS note_event_scope ON note_events(scope);
 CREATE INDEX IF NOT EXISTS note_order ON notes(scope,updated DESC,id DESC);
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
    const migration = migrate(
      db,
      join(dir, '..', 'wtt-knowledge', 'knowledge.sqlite'),
      get,
      run,
      tx,
    )
    const execute = dialogueNotes({ get, all, run, tx, clean, sha, words })
    function target({ workspace, botId, groupId }) {
      if (!workspace || workspace === '*' || clean(workspace, 450) !== workspace)
        throw Error('工作区无效')
      if (groupId !== undefined) {
        if (botId || typeof groupId !== 'string' || !/^[a-z0-9-]{12,72}$/i.test(groupId))
          throw Error('群记忆目标无效')
        return 'wtt-group/' + workspace + '/' + groupId
      }
      if (typeof botId !== 'string' || !/^[a-z0-9-]{1,64}$/.test(botId)) throw Error('请选择机器人')
      return 'wtt-bot/' + workspace + '/' + botId
    }
    async function dialogue(p, signal) {
      signal?.throwIfAborted()
      if (Array.isArray(p.items) && p.items.some((i) => i?.body && secret.test(i.body)))
        throw Error('记忆不能包含敏感凭据')
      return execute(target(p), p)
    }
    async function change(p, signal, forget = false) {
      if (p.groupId !== undefined) throw Error('请选择机器人')
      const key = 'settings-' + randomUUID()
      let item = {}
      if (p.id != null || forget) {
        const n = get('SELECT body,updated FROM notes WHERE scope=? AND id=?', target(p), p.id)
        if (!n || (!forget && n.body !== p.previous)) throw Error('记忆已变化，请刷新')
        item = { id: p.id, updated: n.updated }
      }
      if (!forget) item.body = p.body
      const [ref] = await dialogue(
        {
          ...p,
          op: forget ? 'forget' : p.id != null ? 'edit' : 'add',
          items: [item],
          key,
          source: key,
        },
        signal,
      )
      return forget ? {} : { saved: true, ...(ref.kind === 'existing' ? { unchanged: true } : {}) }
    }
    return {
      migration,
      close: () => db.close(),
      dialogue,
      remember: change,
      forget: (p, s) => change(p, s, true),
      revision: () => {
        const r = get(
          'SELECT total_changes() AS writes,data_version AS other FROM pragma_data_version',
        )
        return r.writes + ':' + r.other
      },
      async memories(p, signal) {
        if (p.scope !== 'bot' || p.groupId !== undefined) throw Error('请选择机器人')
        return (await dialogue({ ...p, op: p.query ? 'recall' : 'list' }, signal)).map(
          ({ id, body, updated }) => ({ id, body, updated, scope: 'bot' }),
        )
      },
    }
  } catch (e) {
    db.close()
    throw Error('Bot 记忆库初始化失败，旧库未改动。请检查后重试。' + e.message, { cause: e })
  }
}

// The Bot boundary owns all bot/group verbs, even when the old bridge is installed.
export function memoryResources(local, ctx, external) {
  const actions = {
    memories: { risk: 'read', label: '本机器人记忆', args: ['query'] },
    remember: { risk: 'overwrite', label: '新增或修订记忆', args: ['body', 'id', 'previous'] },
    forget: { risk: 'delete', label: '忘记指定记忆', args: ['id'] },
  }
  const remote = () => {
    const service = ctx.get('wttStructuredV1')
    return service?.api === 1 &&
      typeof service.revision === 'function' &&
      typeof service.search === 'function'
      ? service
      : null
  }
  async function shared(workspace, query, signal) {
    const service = remote()
    if (!service || !query?.trim()) return []
    const result = await service.search({ workspace, query }, signal)
    return result.slice(0, 4).map((row) => ({
      scope: 'structured',
      id: row.id,
      updated: row.updated,
      body: (
        '授权资料【' +
        row.type +
        ' · ' +
        row.title +
        '】' +
        row.body +
        ' ' +
        JSON.stringify(row.fields)
      ).slice(0, 1000),
    }))
  }
  const api = {
    ...external,
    id: external?.id || 'wtt-bot',
    revision: () => JSON.stringify([local.revision(), external?.revision(), remote()?.revision()]),
    dialogue: local.dialogue,
    remember: local.remember,
    forget: local.forget,
    shared,
    async memories(p, signal) {
      if (p.scope === 'bot') return local.memories(p, signal)
      if (p.scope === 'structured') return shared(p.workspace, p.query, signal)
      return external?.memories(p, signal) ?? []
    },
    agent: {
      actions: { ...external?.agent?.actions, ...actions },
      invoke(action, data, target, signal, verify) {
        if (!Object.hasOwn(actions, action))
          return external.agent.invoke(action, data, target, signal, verify)
        return api[action](
          { ...data, workspace: target.workspace, botId: target.botId, scope: 'bot' },
          signal,
        )
      },
    },
  }
  return api
}
