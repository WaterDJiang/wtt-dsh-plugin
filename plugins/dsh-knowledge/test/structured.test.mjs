import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempDisposableSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { service } from '../dist/host.mjs'
import { structuredService } from '../src/structured.mjs'
function setup(t) {
  const temp = mkdtempDisposableSync(join(tmpdir(), 'kb-'))
  const api = service(temp.path)
  t.after(async () => {
    await api.close()
    temp.remove()
  })
  const s = structuredService(
    { get: () => ({ get: (id) => ['a', 'b'].includes(id) }) },
    api,
  )
  const caller = (name) =>
    new Proxy(s, {
      get: (v, k) =>
        k === Symbol.for('cordis.caller') ? { fiber: { name } } : v[k],
    })
  const call = (action, p = {}) =>
    api.call({ scope: 'a', action, confirmed: true, ...p })
  return { s, call, caller }
}
test('结构化资料独立管理，关系只展示双侧授权，撤权和内容修订即时生效', async (t) => {
  const { s, call, caller } = setup(t)
  const first = {
    type: '项目',
    title: '课程',
    body: '智造',
    fields: { 行业: '智能制造' },
  }
  const one = await call('recordSave', first)
  const two = await call('recordSave', {
    ...first,
    title: '课时',
    links: [one.id],
  })
  const target = caller('wtt-bot')
  const query = { workspace: 'a', query: '智能制造' }
  await assert.rejects(s.search({ ...query, plugin: 'wtt-bot' }))
  assert.deepEqual(await target.search(query), [])
  await assert.rejects(
    call('recordGrant', {
      scope: 'b',
      ...one,
      plugin: 'wtt-bot',
      enabled: true,
    }),
  )
  await assert.rejects(
    call('recordSave', { scope: 'b', ...first, links: [one.id] }),
  )
  const grant = async (row, enabled = true) =>
    call('recordGrant', {
      id: row.id,
      updated: row.updated,
      plugin: 'wtt-bot',
      enabled,
    })
  const b = await grant(two)
  assert.deepEqual((await target.search(query))[0].links, [])
  const a = await grant(one)
  assert.deepEqual((await target.search({ ...query, id: b.id }))[0].links, [
    one.id,
  ])
  assert.deepEqual(
    await caller('wtt-wanalysis').search({ ...query, plugin: 'wtt-bot' }),
    [],
  )
  assert.deepEqual(await target.search({ ...query, workspace: 'b' }), [])
  const result = await call('search', { q: '智能制造' })
  assert.equal(result.hits.length + result.notes.length, 0)
  await grant(a, false)
  await assert.rejects(grant(a), /资料已变化/)
  assert.deepEqual((await target.search(query))[0].links, [])
  const edited = await call('recordSave', {
    ...first,
    id: b.id,
    updated: b.updated,
  })
  assert.deepEqual(await target.search(query), [])
  await call('recordDelete', edited)
  assert.equal((await call('records')).total, 1)
})
test('只有 Bot 可手动沉淀，未确认拒绝，重放去重，默认私有', async (t) => {
  const { call, caller } = setup(t)
  const data = {
    workspace: 'a',
    body: '喜欢留白',
    title: '版式',
    confirmed: true,
  }
  await assert.rejects(caller('other').deposit(data))
  const bot = caller('wtt-bot')
  await assert.rejects(bot.deposit({ ...data, confirmed: false }))
  const saved = await bot.deposit(data)
  assert.equal((await bot.deposit(data)).id, saved.id)
  const { items } = await call('records')
  assert.equal(items.length, 1)
  assert.deepEqual(items[0].plugins, [])
  assert.deepEqual(await bot.search({ workspace: 'a', query: '版式' }), [])
})
