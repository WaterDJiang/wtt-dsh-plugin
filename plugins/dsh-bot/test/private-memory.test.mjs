import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempDisposableSync, mkdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { openMemory } from '../src/private-memory.mjs'
import { directory, retrieve } from '../src/catalog.mjs'
import { verifySources } from '../src/team-model.mjs'

function fixture(t) {
  const tmp = mkdtempDisposableSync(join(tmpdir(), 'memory-'))
  t.after(() => tmp.remove())
  const dir = join(tmp.path, 'wtt-bot'),
    old = join(tmp.path, 'wtt-knowledge')
  mkdirSync(dir)
  return { dir, old }
}
const actor = { workspace: 'a', botId: 'xiaowa' }
const list = { ...actor, op: 'list' }
test('只装 Bot，设置、Agent、私聊使用同一库，重启和撤销保留范围', async (t) => {
  const { dir } = fixture(t)
  let store = openMemory(dir)
  t.after(() => store.close())
  const services = directory({ get: () => null }, store)
  assert.equal(services.find('knowledge'), null)
  await services.resources().agent.invoke('remember', { body: '喜欢简洁' }, actor)
  const [n] = await store.dialogue(list)
  assert.equal(n.body, '喜欢简洁')
  const profile = { id: 'xiaowa', libraries: [], rights: ['memory'], memory: ['bot', 'project'] }
  const result = await retrieve(services, 'a', profile, { query: '简洁' })
  assert.equal(result.notes.length, 1)
  const guard = { refs: [], preferences: result.notes, botId: 'xiaowa' }
  await verifySources(services, 'a', guard)
  const [edit] = await store.dialogue({
    ...actor,
    op: 'edit',
    source: 'abc',
    key: 'abc',
    items: [{ ...n, body: '简洁明了' }],
  })
  await assert.rejects(verifySources(services, 'a', guard), /记忆已变化/)
  store.close()
  store = openMemory(dir)
  await store.dialogue({ ...actor, op: 'undo', source: 'abc', key: 'undo', items: [edit] })
  assert.equal((await store.dialogue(list))[0].body, n.body)
  assert.deepEqual(await store.dialogue({ ...list, workspace: 'b' }), [])
  assert.deepEqual(await store.dialogue({ ...list, botId: 'writer' }), [])
  await assert.rejects(store.remember({ ...actor, body: '密码 123' }))
  await store.forget({ ...actor, id: n.id })
  assert.deepEqual(await store.dialogue(list), [])
})
test('首次迁移只读专属范围，保留事件、请求和群 ID；遗忘重启不会复活旧稿', async (t) => {
  const { dir, old } = fixture(t)
  mkdirSync(old)
  const db = new DatabaseSync(join(old, 'knowledge.sqlite'))
  t.after(() => db.close())
  db.exec(`CREATE TABLE notes(id INTEGER PRIMARY KEY AUTOINCREMENT,scope,body,origin,updated);
 CREATE TABLE note_events(scope,note,updated,kind,source,previous);
 CREATE TABLE note_commits(scope,request,digest,receipt);
 INSERT INTO notes VALUES(1,'*','global','panel',1),(2,'a','project','panel',2),(3,'wtt-bot/a/xiaowa','新','wtt-bot',3),(4,'wtt-group/a/group-123456','群','wtt-bot',4);
 INSERT INTO note_events VALUES('wtt-bot/a/xiaowa',3,3,'edited','turn','旧');
 INSERT INTO note_commits VALUES('wtt-bot/a/xiaowa','turn','digest','[{"id":3,"updated":3}]');`)
  let store = openMemory(dir)
  t.after(() => store.close())
  assert.deepEqual(JSON.parse(store.migration.counts), {
    notes: 2,
    note_events: 1,
    note_commits: 1,
  })
  assert.equal(
    (await store.dialogue({ workspace: 'a', groupId: 'group-123456', op: 'list' }))[0].id,
    4,
  )
  const items = await store.dialogue({ ...actor, key: 'turn', source: 'turn', op: 'receipt' })
  await store.dialogue({ ...actor, source: 'turn', key: 'undo', op: 'undo', items })
  assert.equal((await store.dialogue(list))[0].body, '旧')
  await store.forget({ ...actor, id: 3 })
  store.close()
  store = openMemory(dir)
  assert.equal(db.prepare('SELECT body FROM notes WHERE id=3').get().body, '新')
  assert.equal(db.prepare('SELECT count(*) n FROM notes').get().n, 4)
  assert.deepEqual(await store.dialogue(list), [])
})
test('损坏的迁移源不会留下部分数据或成功标记，修复后能再试', (t) => {
  const { dir, old } = fixture(t)
  mkdirSync(old)
  const db = new DatabaseSync(join(old, 'knowledge.sqlite'))
  db.exec(
    "CREATE TABLE notes(id INTEGER PRIMARY KEY AUTOINCREMENT,scope,body,origin,updated); INSERT INTO notes VALUES(5,'wtt-bot/a/xiaowa','abc','wtt-bot',4); CREATE TABLE note_events(scope)",
  )
  assert.throws(() => openMemory(dir), /初始化失败/)
  const copy = new DatabaseSync(join(dir, 'memory.sqlite'), { readOnly: true })
  for (const table of ['migration', 'notes'])
    assert.equal(copy.prepare('SELECT count(*) n FROM ' + table).get().n, 0)
  copy.close()
  db.exec('DROP TABLE note_events')
  db.close()
  const store = openMemory(dir)
  assert.equal(JSON.parse(store.migration.counts).notes, 1)
  store.close()
})
test('旧版知识服务与新库组合时所有写入仍在 Bot，撤权、断开后仅保留私人记忆', async (t) => {
  const { dir } = fixture(t),
    store = openMemory(dir)
  t.after(() => store.close())
  let access = true,
    installed = true
  const external = {
    id: 'wtt-knowledge',
    api: 1,
    revision: () => 1,
    memories: async () => [],
    agent: {
      invoke() {
        assert.fail('写回了旧库')
      },
    },
  }
  const shared = {
    api: 1,
    revision: () => Number(access),
    search: async () =>
      access ? [{ id: 1, type: '项目', title: '课程', body: '练习', updated: 3, fields: {} }] : [],
  }
  const services = directory(
    { get: (key) => installed && { wttKnowledgeV1: external, wttStructuredV1: shared }[key] },
    store,
  )
  await services.resources().agent.invoke('remember', { body: '我的偏好' }, actor)
  const profile = { id: 'xiaowa', libraries: [], rights: ['memory'], memory: ['bot', 'project'] }
  const read = () => retrieve(services, 'a', profile, { query: '课程' })
  const { notes } = await read()
  assert.deepEqual(
    notes.map((n) => n.scope),
    ['bot', 'structured'],
  )
  access = false
  await assert.rejects(
    verifySources(services, 'a', { preferences: notes, botId: 'xiaowa', refs: [], query: '课程' }),
    /记忆已变化/,
  )
  installed = false
  assert.deepEqual(
    (await read()).notes.map((n) => n.scope),
    ['bot'],
  )
})

test('主聊仅召回授权资料；开关、临时跳过、撤权与专属记忆独立', async (t) => {
  const { controller } = await import('../src/controller.mjs')
  const { registry } = await import('../src/host.mjs')
  const { dir } = fixture(t)
  const store = openMemory(dir)
  const db = new DatabaseSync(':memory:')
  const workspaceRegistry = { archivedSessionIds: [], get: (id) => ({ id, sessionIds: [id] }) }
  let granted = true
  const structured = {
    api: 1,
    revision: () => Number(granted),
    search: async ({ workspace }) =>
      workspace === 'a' && granted
        ? [{ id: 1, updated: 1, title: '练习风格', type: '经验', body: '使用校对卡', fields: {} }]
        : [],
  }
  const ctx = {
    get: (key) => ({ workspaceRegistry, wttStructuredV1: structured })[key],
    workspaceRegistry,
  }
  const sessions = registry(ctx, db)
  db.exec("INSERT INTO bot_session VALUES('a','a'),('b','b')")
  const hub = controller(ctx, db, sessions, null, store)
  t.after(() => {
    hub.close()
    db.close()
    store.close()
  })
  const signal = new AbortController().signal
  const read = (id = 'a', q = '练习风格') => hub.support(id, q, signal)
  await store.remember({ ...actor, body: '先讲案例' })
  assert.match(await read(), /校对卡/)
  assert.doesNotMatch(await read(), /先讲案例/)
  assert.doesNotMatch(await read('b'), /校对卡/)
  await hub.run(
    {
      action: 'saveDefaults',
      sessionId: 'a',
      revision: 0,
      skills: [],
      recall: true,
      structured: false,
    },
    signal,
  )
  assert.match(await read(), /先讲案例/)
  assert.doesNotMatch(await read(), /校对卡/)
  await hub.run(
    {
      action: 'saveDefaults',
      sessionId: 'a',
      revision: 1,
      skills: [],
      recall: true,
      structured: true,
    },
    signal,
  )
  assert.match(await read(), /校对卡/)
  assert.doesNotMatch(await read('a', '这次不用我的记忆'), /校对卡|先讲案例/)
  granted = false
  assert.doesNotMatch(await read(), /校对卡/)
  assert.match(await read(), /先讲案例/)
})
