import { DatabaseSync } from 'node:sqlite'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { registry, identify } from '../src/host.mjs'

function harness(t) {
  const db = new DatabaseSync(':memory:')
  t.after(() => db.close())
  const spaces = ['a', 'b'].map((id) => ({ id, path: '/' + id, sessionIds: [] }))
  const items = [{ sessionId: 'existing', cwd: '/a' }]
  const workspaces = {
    get: (id) => spaces.find((w) => w.id === id),
    list: () => spaces,
    archivedSessionIds: [],
  }
  const ctx = {
    workspaceRegistry: workspaces,
    sessionController: {
      list: async () => ({ items }),
      async create({ workspaceId }) {
        const space = workspaces.get(workspaceId)
        const sessionId = 'id' + items.length
        space.sessionIds.push(sessionId)
        items.push({ sessionId, cwd: space.path })
        return { sessionId }
      },
    },
  }
  const bot = registry(ctx, db)
  const open = async (workspace, action = 'open') =>
    (await bot.run({ action, workspace }, new AbortController().signal)).sessionId
  return { db, ctx, items, bot, open, workspaces }
}

test('恢复仅限本工作区的专用会话，重载后仍能识别身份', async (t) => {
  const { ctx, db, bot, open } = harness(t)
  assert.equal(bot.owns('existing'), false)
  const [a, b] = await Promise.all([open('a'), open('a')])
  assert.equal(a, b)
  assert.equal(await open('a'), a)
  assert.notEqual(await open('b'), a)
  assert.notEqual(await open('a', 'new'), a)
  assert.equal(registry(ctx, db).owns(a), true)
  await assert.rejects(open('x'), /工作区不可用/)
  await assert.rejects(open('a', 'delete'), /无效操作/)
})

test('已归档、移出工作区或目录发生变化均不复用', async (t) => {
  const { items, open, workspaces, bot } = harness(t)
  const a = await open('a')
  workspaces.archivedSessionIds.push(a)
  const b = await open('a')
  assert.notEqual(a, b)
  items.at(-1).cwd = '/other'
  const c = await open('a')
  assert.notEqual(b, c)
  workspaces.get('a').sessionIds = []
  assert.equal(bot.owns(c), false)
  assert.notEqual(await open('a'), c)
})

test('身份只进专属主会话首步，保留原有消息与拒绝结果', async (t) => {
  const { bot, open } = harness(t)
  const id = await open('a')
  const original = { kind: 'enter', messages: [{ role: 'user' }] }
  const run = (key, step = 1, parentSession, next = original) =>
    identify(
      {
        agent: { id: key, session: { header: { parentSession } } },
        step,
      },
      async () => next,
      bot.owns,
    )
  const result = await run(id)
  assert.match(result.messages.at(-1).content[0].text, /小瓦/)
  assert.equal(original.messages.length, 1)
  assert.equal(await run('existing'), original)
  assert.equal(await run(id, 2), original)
  assert.equal(await run(id, 1, 'parent'), original)
  assert.equal((await run(id, 1, null, { kind: 'reject' })).kind, 'reject')
})

test('点击入口只自动进入唯一或明确选择过的工作区，空列表与同名工作区不误建', async (t) => {
  const { bot, workspaces, open, items } = harness(t)
  const run = (workspace) => bot.run({ action: 'entry', workspace }, new AbortController().signal)
  const spaces = workspaces.list()
  spaces.forEach((w) => (w.title = '同名项目'))
  assert.equal((await run('')).items.length, 2)
  assert.equal((await run('a')).items.length, 2)
  assert.equal(items.length, 1)
  const sessionId = await open('b')
  assert.deepEqual(await run('b'), { workspace: 'b', sessionId })
  workspaces.list = () => [spaces[0]]
  assert.equal((await run('b')).workspace, 'a')
  workspaces.list = () => []
  assert.deepEqual(await run('b'), { items: [] })
})

test('首次进入和宿主并发初始化时复用默认工作区，不重复创建', async (t) => {
  const { ctx, workspaces, bot } = harness(t)
  const first = workspaces.list()[0]
  let ready = false
  workspaces.list = () => (ready ? [first] : [])
  ctx.workspaceController = {
    initializeDefault: async () => {
      ready = true
    },
    create: () => assert.fail('重复创建'),
  }
  const result = await bot.run({ action: 'entry' }, new AbortController().signal)
  assert.equal(result.workspace, first.id)
  assert.equal(first.sessionIds.length, 1)
})

test('小瓦优先恢复最近访问的旧会话，跨区、改目录或归档时退回有效记录', async (t) => {
  const { bot, open, items, workspaces } = harness(t)
  const first = await open('a')
  const second = await open('a', 'new')
  const foreign = await open('b')
  const enter = async (recent, action = 'entry') =>
    (await bot.run({ action, workspace: 'a', recent }, new AbortController().signal)).sessionId
  assert.equal(await enter(first), first)
  assert.equal(await enter(first, 'open'), first)
  assert.equal(await enter(foreign), second)
  assert.equal(await enter('existing'), second)
  workspaces.archivedSessionIds.push(first)
  assert.equal(await enter(first), second)
  assert.deepEqual(bot.conversationIds('a'), [second, first])
  workspaces.archivedSessionIds.length = 0
  items.find((i) => i.sessionId === first).cwd = '/changed'
  assert.equal(await enter(first), second)
  workspaces.get('a').sessionIds = [second]
  assert.deepEqual(bot.conversationIds('a'), [second])
  assert.notEqual(await enter(second, 'new'), second)
})

test('小瓦跳过旧版空白入口，保留显式选择和运行中的会话，不重复创建', async (t) => {
  const { bot, items, open } = harness(t)
  const first = await open('a')
  const latest = await open('a', 'new')
  const empty = await open('a', 'new')
  const entry = async (recent) =>
    (await bot.run({ action: 'entry', workspace: 'a', recent }, new AbortController().signal)).sessionId
  items[1].updatedAt = 1
  items[2].updatedAt = 2
  Object.assign(items[3], { blank: true, updatedAt: 3 })
  assert.equal(await entry(empty), latest)
  assert.equal(await open('a'), latest)
  assert.equal(await entry(first), first)
  items[3].running = true
  assert.equal(await entry(empty), empty)
  items[3].running = false
  items[1].blank = items[2].blank = true
  assert.equal(await entry(first), first)
  assert.equal(items.length, 4)
})

test('往期正文只读两端均有效的主聊，翻页校验，读取中归档不返回正文', async (t) => {
  const { bot, ctx, db, items, open, workspaces } = harness(t)
  const current = await open('a')
  const old = await open('a', 'new')
  const other = await open('b')
  const room = await open('a', 'new')
  db.prepare("INSERT INTO bot_room VALUES(?, 'dm', '私聊', 'xiaowa', '[]', 1)").run(room)
  const signal = new AbortController().signal
  const read = (target, before, sessionId = current) =>
    bot.run({ action: 'earlier', sessionId, target, before }, signal)
  const calls = []
  ctx.sessionController.events = async (req, s) => {
    assert.equal(s, signal)
    calls.push(req)
    return { records: [], hasMore: false }
  }
  for (const id of [room, other, 'existing', current, undefined]) {
    await assert.rejects(read(id), /只能查看/)
  }
  await assert.rejects(read(old, undefined, room), /只能查看/)
  await assert.rejects(read(old, -1), /翻页位置无效/)
  const row = items.find((item) => item.sessionId === old)
  row.parentSessionId = current
  await assert.rejects(read(old), /只能查看/)
  delete row.parentSessionId
  row.cwd = '/b'
  await assert.rejects(read(old), /只能查看/)
  row.cwd = '/a'
  assert.equal(calls.length, 0)
  assert.deepEqual(await read(old, 24), { messages: [], next: null })
  assert.deepEqual(calls, [
    { address: { kind: 'session', sessionId: old }, maxMessages: 16, beforeSeq: 24 },
  ])
  ctx.sessionController.events = async () => {
    workspaces.archivedSessionIds.push(old)
    return { records: [], hasMore: false }
  }
  await assert.rejects(read(old), /只能查看/)
})

test('DSH 0.4 专属房间用会话数据创建，失败时不重建或登记', async (t) => {
  const { ctx, bot, workspaces } = harness(t)
  const space = workspaces.get('a')
  const signal = new AbortController().signal
  space.attachSession = async (id) => space.sessionIds.push(id)
  let count = 0, disposed = 0
  const services = {
    sessionData: {
      async create(id, meta, options) {
        count++
        assert.equal(meta.cwd, space.path)
        assert.equal(options.signal, signal)
        assert.deepEqual(options.seed.map((e) => e.type), ['turn/start', 'session/title', 'turn/end'])
        assert.equal(options.seed[1].data.title, 'WTT · 小瓦 · 微信')
        return { id }
      },
    },
    agents: {
      create() { assert.fail('不得用空白会话接口写入历史') },
      async createFromData(data, options) {
        assert.equal(options.signal, signal)
        assert.ok(data.id)
        return { async dispose() { disposed++ } }
      },
    },
  }
  ctx.get = (name) => services[name]
  const id = await bot.createRoom('a', '小瓦 · 微信', signal)
  assert.equal(disposed, 1)
  assert.equal(bot.workspace(id), 'a')
  services.agents.createFromData = async () => { throw Error('挂载失败') }
  await assert.rejects(bot.createRoom('a', '小瓦 · 微信', signal), /挂载失败/)
  assert.deepEqual(space.sessionIds, [id])
  assert.equal(count, 2)
})

test('DSH 0.4 用默认环境主目录恢复主聊和建立团队房间，禁止无目录会话', async (t) => {
  const { ctx, bot, open, workspaces } = harness(t)
  const current = await open('a')
  const space = workspaces.get('a')
  delete space.path
  space.defaultEnvironmentId = 'environment-a'
  workspaces.environments = {
    mainDirectory: (id) => (id === 'environment-a' ? '/a' : undefined),
  }
  assert.equal(await open('a'), current)
  space.attachSession = async (id) => space.sessionIds.push(id)
  ctx.get = (key) =>
    key === 'agents'
      ? { createFromData: async (data) => ({ dispose() { assert.equal(data.cwd, '/a') } }) }
      : { create: async (_id, meta) => meta }
  assert.ok(await bot.createRoom('a', '课件设计师', new AbortController().signal))
  space.defaultEnvironmentId = 'missing'
  await assert.rejects(bot.createRoom('a', '错误目录', new AbortController().signal), /主目录/)
})
