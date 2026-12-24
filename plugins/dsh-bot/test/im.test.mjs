import test from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { messaging } from '../src/im.mjs'
import { platforms } from '../src/im-platforms.mjs'

function setup(t, platform = 'feishu') {
  const db = new DatabaseSync(':memory:')
  const records = new Map(),
    sent = [],
    turns = [],
    tasks = [],
    links = []
  const ctx = {
    get: () => ({
      readRecord: async (key) => records.get(key),
      modifyRecord: async (key, edit) => {
        records.set(key, edit())
        runtime.onSaved?.()
      },
      deleteRecord: async (key) => {
        if (runtime.failRemove) throw Error('vault unavailable')
        records.delete(key)
      },
    }),
  }
  const sessions = { workspace: () => 'W' }
  const settings = {
    profiles: () => [{ id: 'design', name: '设计师', enabled: true, revision: 2 }],
  }
  const chats = {
    rooms: () => [{ type: 'group', session: 'G', title: '课程组', revision: 1 }],
    direct: async (_id, _ws, id) => ({ sessionId: 'S' + id }),
    describe: () => {},
    receive: ({ target, text }) => {
      turns.push({ target, text })
      return { text: '收到' }
    },
  }
  const drivers = {
    [platform]: {
      check: async (fields) => {
        if (Object.values(fields).includes('bad-secret')) throw Error('bad-secret')
      },
      connect: (_, env, events) => {
        const link = {
          env,
          events,
          stop() {
            this.stopped = true
          },
          send: async (chat, { text }) => sent.push({ chat, text }),
        }
        links.push(link)
        events.onStatus({ state: 'ready' })
        return link
      },
    },
  }
  const runtime = {
    assistant: async (e) => {
      tasks.push(e)
      return null
    },
  }
  const boot = () =>
    messaging(ctx, db, sessions, settings, chats, (e) => runtime.assistant(e), drivers)
  let service = boot(),
    version,
    n = 0
  t.after(() => {
    service.close()
    db.close()
  })
  const fields = Object.fromEntries(
    Object.keys(platforms[platform].fields).map((k) => [k, 'fixture-secret']),
  )
  async function run(action, extra = {}, ws = 'W') {
    const state = await service.manage(
      { action: 'im.' + action, platform, version, sessionId: 'S', confirmed: true, ...extra },
      ws,
      new AbortController().signal,
    )
    const row = state.connections[platform]
    if (ws === 'W') version = row?.version
    return row
  }
  const start = (extra) => run('connect', { fields, kind: 'chief', bot: 'xiaowa', ...extra })
  const emit = (
    text,
    {
      user = 'owner',
      group = false,
      mentioned = true,
      key = group ? 'room' : 'private',
      id = ++n,
      link = links.at(-1),
    } = {},
  ) =>
    link.events.onMessage({
      chat: { kind: group ? 'group' : 'direct', key },
      sender: { id: user },
      messageId: id,
      mentioned,
      text,
    })
  return {
    runtime,
    chats,
    db,
    sessions,
    records,
    sent,
    turns,
    tasks,
    links,
    fields,
    start,
    run,
    emit,
    matches: (job) => service.matches(job),
    async restart() {
      service.close()
      service = boot()
      await service.restore()
    },
  }
}

test('绑定第三方时群聊被删除，回收本次凭据并阻止启动接待', async (t) => {
  const { runtime, chats, start, records, links, db } = setup(t)
  runtime.onSaved = () => {
    chats.rooms = () => []
  }
  await assert.rejects(start({ kind: 'group', bot: 'G', revision: 1 }), /群聊已变化/)
  assert.equal(records.size, 0)
  assert.equal(links.length, 0)
  assert.equal(db.prepare('SELECT count(*) n FROM bot_im').get().n, 0)
})

for (const platform of Object.keys(platforms))
  test(platform + ' 配对、群点名、重复投递、隔离、解绑与断开', async (t) => {
    const { db, start, run, emit, sent, tasks, turns, records, links, matches } = setup(t, platform)
    const first = await start()
    const code = '配对 ' + first.pin.code
    await emit('hi')
    await emit(code, { group: true })
    await emit('配对 123')
    assert.equal(sent.length, 0)
    await emit(code)
    assert.equal((await run('list')).paired, true)
    await emit(code, { user: 'stranger' })
    await emit('hi', { user: 'stranger' })
    await emit('hi', { group: true })
    await emit('hi', { id: 'msg' })
    await emit('hi', { id: 'msg' })
    assert.equal(sent.length, 2)
    assert.equal(tasks.length, 1)
    const job = { workspace: 'W', sessionId: 'Sxiaowa', platform, channel: tasks[0].target.id }
    assert.ok(matches(job))
    assert.ok(!matches({ ...job, workspace: 'X' }))
    const group = '配对 ' + (await run('pin', { group: true })).pin.code
    await emit(group, { group: true, mentioned: false })
    if (platform !== 'qq') await emit(group, { group: true, user: 'stranger' })
    assert.equal((await run('list')).group, false)
    await emit(group, { group: true })
    await run('list')
    for (const opts of [{ user: 'stranger' }, { key: 'wrong' }, { mentioned: false }, {}])
      await emit('帮我做课件', { group: true, ...opts })
    assert.equal(tasks.length, 1)
    assert.equal(turns.length, 2)
    assert.notEqual(turns[0].target.id, turns[1].target.id)
    assert.equal(sent.length, 4)
    await run('ungroup')
    await emit('hi', { group: true })
    assert.equal(sent.length, 4)
    const config = db.prepare('SELECT config FROM bot_im').get().config
    assert.ok(!config.includes('fixture-secret') && !config.includes(first.pin.code))
    assert.deepEqual(await run('list', {}, 'X'), { elsewhere: true })
    await assert.rejects(run('disconnect', {}, 'X'), /已变化/)
    await run('disconnect')
    assert.ok(!matches(job))
    assert.ok(links[0].stopped)
    assert.equal(records.size, 0)
    await emit('late')
    assert.equal(sent.length, 4)
  })

test('凭据失败不泄露，重启恢复配对与偏移，重放不重复回复', async (t) => {
  const { start, fields, emit, run, restart, links, sent, records } = setup(t, 'telegram')
  await assert.rejects(
    start({ fields: { ...fields, token: 'bad-secret' } }),
    (e) => !e.message.includes('bad-secret') && /平台校验/.test(e.message),
  )
  assert.equal(records.size, 0)
  await emit('配对 ' + (await start()).pin.code)
  await emit('ok', { id: 'replay' })
  links[0].env.runtime.set({ offset: 55 })
  await restart()
  assert.equal(links[1].env.runtime.get().offset, 55)
  assert.ok((await run('list')).paired)
  await emit('ok', { id: 'replay' })
  await emit('late', { link: links[0] })
  assert.equal(sent.length, 2)
  await emit('next')
  assert.equal(sent.length, 3)
})

test('切换机器人和团队后丢弃旧回复，禁止跨工作区继续', async (t) => {
  const { start, emit, run, runtime, turns, sent, sessions } = setup(t)
  await emit('配对 ' + (await start()).pin.code)
  await run('list')
  let resume
  runtime.assistant = () => new Promise((resolve) => (resume = resolve))
  const pending = emit('hi')
  await run('route', { kind: 'dm', bot: 'design', revision: 2 })
  resume({ text: '迟到的回复' })
  await pending
  assert.equal(sent.length, 1)
  await emit('私聊')
  assert.equal(turns[0].target.session, 'Sdesign')
  await run('route', { kind: 'group', bot: 'G', revision: 1 })
  await emit('讨论')
  assert.equal(turns[1].target.session, 'G')
  sessions.workspace = () => null
  await emit('hi')
  assert.equal(sent.length, 3)
})

test('断开时凭据删除失败也停止接待，重启不重连，可再次清理', async (t) => {
  const { start, run, emit, restart, runtime, links, sent, records } = setup(t)
  await emit('配对 ' + (await start()).pin.code)
  await run('list')
  runtime.failRemove = true
  await assert.rejects(run('disconnect'), /凭据清理失败/)
  await restart()
  assert.equal(links.length, 1)
  assert.equal((await run('list')).disabled, true)
  await emit('hi')
  assert.equal(sent.length, 1)
  runtime.failRemove = false
  await run('disconnect')
  assert.equal(records.size, 0)
})
