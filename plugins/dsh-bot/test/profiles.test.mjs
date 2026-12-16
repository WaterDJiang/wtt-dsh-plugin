import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { baseProfile, validateProfile, effective, allowed } from '../src/profiles.mjs'
import { directory, preferences, retrieve } from '../src/catalog.mjs'

test('双 Bot 强制值互不污染，不能降级模板和编辑能力', () => {
  const a = { ...baseProfile('lesson'), notes: 'require' }
  const b = { ...baseProfile('lesson'), notes: 'forbid', template: 'workshop-jade@1' }
  assert.equal(effective(a).notes, true)
  assert.equal(effective(b).notes, false)
  assert.throws(() => effective(a, { notes: false }), /强制/)
  assert.throws(() => effective(b, { template: a.template }), /固定/)
  assert.throws(() => effective(a, { editable: false }), /可编辑/)
  assert.throws(() => validateProfile({ ...a, rights: ['publish'] }), /权限/)
  assert.throws(() => allowed(a, 'quote'), /未获准/)
  assert.throws(
    () => validateProfile({ ...a, cite: 'forbid', libraries: [{ id: 1, mode: 'cite' }] }),
    /引用/,
  )
  assert.throws(
    () =>
      validateProfile({
        ...a,
        libraries: [
          { id: 1, mode: 'cite' },
          { id: 1, mode: 'cite' },
        ],
      }),
    /重复/,
  )
})

test('配置按工作区隔离、陈旧修改被拒绝，自定义机器人可停用', async (t) => {
  const db = new DatabaseSync(':memory:')
  t.after(() => db.close())
  const services = directory({ get: () => null })
  const prefs = preferences(db, services)
  const original = prefs.profile('A', 'lesson')
  const edited = await prefs.save('A', { ...original, mission: '只使用课程手册' })
  assert.equal(edited.revision, 1)
  await assert.rejects(prefs.save('A', original), /配置已改变/)
  assert.deepEqual(prefs.profile('B', 'lesson'), original)
  const custom = await prefs.save('A', { ...original, id: null, name: '内部培训', enabled: false })
  assert.ok(custom.id)
  assert.throws(() => effective(custom), /已停用/)
  assert.throws(() => services.get('knowledge'), /未接入/)
  assert.throws(() => prefs.profile('B', custom.id), /找不到/)
})

test('调用方不能临时添加未绑定库、未选可选库不取内容、必检索无匹配暂停', async () => {
  const bot = {
    ...baseProfile('lesson'),
    libraries: [
      { id: 1, mode: 'optional' },
      { id: 2, mode: 'search' },
    ],
  }
  const reads = []
  const provider = {
    id: 'wtt-knowledge',
    api: 1,
    revision: () => 0,
    search: async ({ lib }) => {
      reads.push(lib)
      return []
    },
  }
  const services = directory({ get: () => provider })
  await assert.rejects(retrieve(services, 'A', bot, { query: '合同', optional: [3] }), /未绑定/)
  await assert.rejects(retrieve(services, 'A', bot, { query: '合同' }), /没有命中/)
  assert.deepEqual(reads, [2])
})
