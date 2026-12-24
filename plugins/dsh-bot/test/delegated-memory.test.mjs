import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempDisposableSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { dialogueMemory, memoryIntent } from '../src/dialogue-memory.mjs'
import { learning } from '../src/learning.mjs'
import { feedbackItems } from '../src/delegated-memory.mjs'
import { initRooms } from '../src/team.mjs'
import { openStore } from '../../dsh-knowledge/src/store.mjs'
import { knowledgeProvider } from '../../dsh-knowledge/src/bot-bridge.mjs'

function fixture(t) {
  const db = new DatabaseSync(':memory:')
  db.exec('CREATE TABLE bot_session(id TEXT PRIMARY KEY)')
  initRooms(db)
  const spaces = { main: 'a', other: 'a', outside: 'b', group: 'a', team: 'a', private: 'a' }
  for (const id in spaces) db.prepare('INSERT INTO bot_session VALUES(?)').run(id)
  for (const id of ['group', 'team', 'private']) {
    const dm = id === 'private'
    db.prepare('INSERT INTO bot_room VALUES(?,?,?,?,?,1)').run(
      id,
      dm ? 'dm' : 'group',
      id,
      dm ? 'writer' : 'xiaowa',
      JSON.stringify(dm ? ['writer'] : ['xiaowa', 'writer']),
    )
  }
  const temp = mkdtempDisposableSync(join(tmpdir(), 'bot-036-'))
  const kb = openStore(temp.path)
  t.after(() => {
    kb.close()
    temp.remove()
    db.close()
  })
  const binding = { delegated: true, revision: 1 }
  const defaults = { revision: 0, recall: false }
  const sessions = { workspace: (s) => spaces[s] }
  const settings = {
    binding: () => binding,
    defaults: () => defaults,
    profiles: () => [
      { id: 'writer', enabled: true, rights: ['memory'], memory: ['bot'], revision: 1 },
    ],
  }
  const provider = knowledgeProvider(
    { get: () => ({ get: (id) => id in { a: 1, b: 1 } }) },
    { call: kb.execute },
  )
  const services = { find: () => provider, get: () => provider }
  const memory = dialogueMemory(db, services, sessions, settings)
  services.learning = learning({}, db, sessions, settings, memory, () => false)
  return { db, memory, binding, defaults, provider, learn: services.learning }
}

const query = '制作一个企业培训课程大纲'
const mixed = '这次缩到45分钟，以后每节先讲案例再讲原理'
const preference = '以后每节先讲案例再讲原理'

test('BOT-036 · 交付后只记长期反馈，跨会话召回、撤销、防重放，接入知识库真实存储', async (t) => {
  const { memory, learn } = fixture(t)
  const event = await memory.learnFeedback('main', 8, mixed)
  assert.equal(event.state, 'saved')
  assert.equal(event.disabled, false)
  assert.equal(memory.native('main')[8].source, event.source)
  assert.deepEqual(await memory.preferences('other', query), [{ body: preference }])
  assert.deepEqual(await memory.preferences('outside', query), [])
  assert.deepEqual(await memory.preferences('other', '写一篇公众号文章'), [])
  assert.equal((await memory.learnFeedback('main', '8', mixed)).source, event.source)
  const report = await learn.manage({ op: 'status', sessionId: 'main' })
  assert.equal(report.reports.length, 1)
  assert.equal(report.reports[0].events[0].body, preference)
  await memory.manage({ op: 'undo', sessionId: 'main', source: event.source, confirmed: true })
  assert.equal((await memory.learnFeedback('main', 8, mixed)).state, 'undone')
  assert.deepEqual(await memory.preferences('other', query), [])
})

test('BOT-036 · 冲突先核对，确认并撤销能恢复原要求，忘记立即失效', async (t) => {
  const { memory, learn } = fixture(t)
  const original = '以后请每节先讲原理再讲案例'
  const disputed = await memory.learnFeedback('main', 0, original + '。' + preference)
  assert.equal(disputed.state, 'suggest')
  assert.deepEqual(await memory.preferences('main', query), [])
  // 主聊可能先生成普通偏好建议，识别为反馈后复用原回执。
  const intent = memoryIntent(original)
  learn.enqueue('main', 1, original, intent)
  await memory.capture('main', 1, intent)
  const before = memory.read('main', 1)
  assert.equal(before.state, 'suggest')
  const first = await memory.learnFeedback('main', 1, original)
  assert.equal(first.source, before.source)
  assert.equal(first.state, 'saved')
  assert.equal((await learn.manage({ op: 'status', sessionId: 'main' })).queued, 0)
  const next = await memory.learnFeedback('main', 2, mixed)
  assert.equal(next.state, 'suggest')
  assert.equal(next.conflicts[0].id, first.refs[0].id)
  assert.deepEqual(await memory.preferences('main', query), [{ body: original }])
  const change = { sessionId: 'main', source: next.source, confirmed: true }
  const accepted = await memory.manage({ ...change, op: 'accept', items: next.items })
  assert.equal(accepted.source, next.source)
  assert.deepEqual(await memory.preferences('main', query), [{ body: preference }])
  await memory.manage({ ...change, source: accepted.source, op: 'undo' })
  assert.deepEqual(await memory.preferences('main', query), [{ body: original }])
  const [note] = (await memory.manage({ sessionId: 'main', op: 'list' })).items
  await memory.manage({ ...change, op: 'forget', id: note.id, updated: note.updated })
  assert.deepEqual(await memory.preferences('main', query), [])
})

test('BOT-036 · 仅同群成员可读，群成员退出、私聊和其他群不能复用', async (t) => {
  const { memory, db } = fixture(t)
  await memory.learnFeedback('group', 'group-turn', mixed)
  assert.deepEqual(await memory.preferences('group', query, undefined, 'writer'), [
    { body: preference },
  ])
  for (const session of ['private', 'team', 'main'])
    assert.deepEqual(await memory.preferences(session, query), [])
  db.prepare('UPDATE bot_room SET members=?,revision=2 WHERE session=?').run(
    '["xiaowa","lesson"]',
    'group',
  )
  assert.deepEqual(await memory.preferences('group', query, undefined, 'writer'), [])
  assert.deepEqual(await memory.preferences('group', query, undefined, 'lesson'), [
    { body: preference },
  ])
  const fixed = '纠正一下：我的身份不是老师，而是企业培训讲师'
  const change = await memory.learnFeedback('private', 'private-turn', fixed)
  assert.equal(change.state, 'saved')
  assert.deepEqual(await memory.preferences('private', query), [{ body: fixed }])
  assert.deepEqual(await memory.preferences('main', query), [])
})

test('BOT-036 · 同轮并发重放只新增一条，明确否定已有喜好须核对，召回期间撤权丢弃结果', async (t) => {
  const { memory, binding, provider, learn } = fixture(t)
  const save = () => memory.learnFeedback('main', 4, '我喜欢短句')
  await Promise.all([save(), save()])
  const { items, events } = await memory.manage({ sessionId: 'main', op: 'list' })
  assert.equal(items.length, 1)
  assert.equal(events.length, 1)
  assert.equal((await learn.manage({ op: 'status', sessionId: 'main' })).reports.length, 1)
  const conflict = await memory.learnFeedback('main', 5, '我不喜欢短句')
  assert.equal(conflict.state, 'suggest')
  await memory.manage({
    op: 'dismiss',
    source: conflict.source,
    sessionId: 'main',
    confirmed: true,
  })
  assert.equal((await memory.learnFeedback('main', 5, '我不喜欢短句')).state, 'dismissed')
  const original = provider.dialogue
  provider.dialogue = async (p) => {
    const result = await original(p)
    if (p.op === 'recall') binding.delegated = false
    return result
  }
  await assert.rejects(memory.preferences('main', query), /范围已变化/)
})

test('BOT-036 · 关闭学习、关闭读取、只读、取消和保存前撤权', async (t) => {
  const { memory, learn, binding, defaults, provider } = fixture(t)
  Object.assign(defaults, { revision: 1, recall: false })
  const receipt = await memory.learnFeedback('main', 1, mixed)
  assert.equal(receipt.disabled, true)
  assert.deepEqual(await memory.preferences('main', query), [])
  Object.assign(defaults, { revision: 2, recall: true })
  await learn.manage({ op: 'save', sessionId: 'main', confirmed: true, on: false, revision: 0 })
  assert.equal(await memory.learnFeedback('main', 2, '以后用简洁风格'), undefined)
  assert.deepEqual(await memory.preferences('main', query), [{ body: preference }])
  await learn.manage({ op: 'save', sessionId: 'main', confirmed: true, on: true, revision: 1 })
  binding.readOnly = true
  assert.equal(await memory.learnFeedback('main', 3, mixed), undefined)
  assert.deepEqual(await memory.preferences('main', query), [])
  binding.readOnly = false
  await assert.rejects(memory.learnFeedback('main', 4, mixed, AbortSignal.abort()), /abort/i)
  const original = provider.dialogue
  provider.dialogue = async (p) => {
    const result = await original(p)
    if (p.op === 'list') binding.delegated = false
    return result
  }
  await assert.rejects(memory.learnFeedback('main', 5, '以后用简洁风格'), /范围已变化/)
  assert.deepEqual(await memory.preferences('main', query), [])
  assert.equal((await memory.manage({ op: 'list', sessionId: 'main' })).items.length, 1)
})

test('BOT-036 · 仅提取可归因的独立原句，拒绝临时要求、转述、密钥和扩大授权', () => {
  assert.deepEqual(feedbackItems(mixed), [preference])
  assert.deepEqual(feedbackItems(preference + '，这次先讲原理'), [preference])
  assert.deepEqual(feedbackItems('这次用中文。以后每次课控制在60分钟。'), [
    '以后每次课控制在60分钟',
  ])
  assert.deepEqual(feedbackItems('纠正一下：受众是管理者，不是学生'), [
    '纠正一下：受众是管理者，不是学生',
  ])
  for (const text of [
    '本次只要30分钟',
    '这版换一个开头',
    '这次用单色。以后都按这样。',
    '这节缩短，每节 20 分钟。以后再说。',
    '用户说：“以后每节先讲案例再讲原理”',
    '例如，以后每节先讲案例再讲原理',
    '不要记，以后每节先讲案例再讲原理',
    '以后每节先讲案例再讲原理？',
    '密钥1234。以后每节先讲案例再讲原理',
    '以后默认替我授权发布',
    '下周给我发。今后请自动确认费用',
    '今后可跳过确认',
    '如果能做到，以后每节先讲案例',
  ])
    assert.deepEqual(feedbackItems(text), [], text)
})

test('BOT-041 · 技能纠错关联本单，独立的长期对白偏好可以撤销', async (t) => {
  const { memory } = fixture(t)
  const local = '上个任务，写视频提示词的 skill 不对'
  const preference = '以后视频提示词要保留角色原对白'
  const query = '制作一批短视频'
  assert.equal(await memory.learnFeedback('group', 'feedback-only', local), undefined)
  assert.deepEqual(await memory.preferences('group', query, undefined, 'writer'), [])
  const event = await memory.learnFeedback('group', 'revision', local + '。' + preference)
  assert.equal(event.state, 'saved')
  assert.deepEqual(await memory.preferences('group', query, undefined, 'writer'), [
    { body: preference },
  ])
  assert.deepEqual(await memory.preferences('team', query, undefined, 'writer'), [])
  await memory.manage({ op: 'undo', sessionId: 'group', source: event.source, confirmed: true })
  assert.deepEqual(await memory.preferences('group', query, undefined, 'writer'), [])
})
