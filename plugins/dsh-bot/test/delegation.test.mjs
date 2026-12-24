import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fixture, fakePlanner } from './jobs-fixture.mjs'
import { watchCommands } from '../src/routes.mjs'
import { structured } from '../src/generation.mjs'
import { reviewDraft } from '../src/delegated-review.mjs'
import { randomUUID } from 'node:crypto'

const accepted = (n = 90) => ({
  title: 'AI 高效会议',
  markdown:
    '## 案例（10分钟）\n学员复述目标。\n## 实操练习（' +
    (n - 10) +
    '分钟）\n提取待办并核对每一条责任人。',
  review: { action: 'accept', reason: '逐节核对课时、练习和产出', minutes: [10, n - 10] },
})
const missing = { review: { action: 'ask', reason: '要采用哪一年的官方数据？' } }
async function setup(t) {
  const s = await fixture(t)
  s.result = (d) => accepted(d.delegation?.course?.totalMinutes)
  await s.api('space.permission', {
    confirmed: true,
    revision: 1,
    readOnly: false,
    delegated: true,
  })
  s.issue = (text, turn = 1, rpc = undefined) => s.send(text, rpc, 'user', 'a', turn)
  s.finish = async (text, turn = 1, phase = 'completed') => {
    const job = await s.issue(text, turn)
    assert.ok(job?.id, JSON.stringify(job) || text)
    return s.until(job, phase)
  }
  return s
}

test('BOT-036 · 同义委托只交一张成果，不抢占右栏，原权限不变', async (t) => {
  const s = await setup(t)
  const opened = []
  const text = '帮我写一份90分钟的AI培训大纲'
  const event = {
    type: 'user/message',
    seq: 2,
    data: { source: { kind: 'user', rpcId: 't' }, content: [{ type: 'text', text }] },
  }
  const source = {
    subscribe: (f) => f(),
    getSnapshot: () => ({ change: { kind: 'append', entries: [{ event }] } }),
  }
  watchCommands(
    source,
    (...a) => opened.push(a),
    null,
    () => true,
  )
  assert.equal(opened.length, 0)
  watchCommands(source, (...a) => opened.push(a))
  assert.equal(opened.length, 0)
  const key = randomUUID()
  const [a, b] = await Promise.all([s.issue(text, 1, key), s.issue(text, 1, key)])
  assert.equal(a.id, b.id)
  assert.equal((await s.until(a, 'completed')).chatDelivered, true)
  assert.equal(s.count, 0)
  assert.deepEqual(
    s.calls.map((r) => r.task),
    ['wtt-writer'],
  )
  s.restart()
  assert.equal((await s.issue(text, 1, key)).id, a.id)
  assert.equal(s.count, 0)
  const v2 = await s.finish('这次缩到45分钟，以后每节先讲案例再讲原理', 2)
  assert.ok(v2.amended)
  const next = s.calls.at(-1).delegation
  assert.equal(next.previous.id, a.id)
  assert.match(next.previous.markdown, /80分钟/)
  assert.match(v2.draft.markdown, /35分钟/)
  assert.equal(s.count, 0)
  const stored = JSON.parse(s.db.prepare('SELECT data FROM bot_job WHERE id=?').get(v2.id).data)
  assert.equal(stored.delegation.previous.markdown, undefined)
  assert.equal(stored.delegation.feedback, '这次缩到45分钟，以后每节先讲案例再讲原理')
  for (const phrase of [
    '太好了，辛苦了',
    '没有问题，谢谢',
    '怎么做课程大纲',
    '给我讲讲课程大纲',
    '修改机器人的名字',
    '只讨论，不要写课程大纲',
    '帮我做一份AI培训大纲，发给客户',
    '帮我做一份AI培训大纲，删除旧版',
  ]) {
    assert.equal(await s.issue(phrase, 3), undefined, phrase)
  }
  assert.equal(s.calls.length, 2)
})
test('BOT-036 · 预览有人能读的正文，显式要求本人审阅时不得自动写入', async (t) => {
  const s = await setup(t)
  for (const [i, stop] of [
    '我确认后再保存',
    '先给我确认',
    '别保存',
    '不要在画布里保存',
    '无需保存',
  ].entries()) {
    const job = await s.finish('帮我做一份AI培训大纲，' + stop, i + 1, 'review')
    assert.ok(job.draft.markdown)
    assert.equal(s.count, 0)
  }
  await s.api('bind', { selection: { revision: 2, canvas: null } })
  const draft = await s.finish('做个AI课程的大纲', 7, 'completed')
  assert.ok(draft.draft.markdown)
  assert.ok(!draft.target)
  assert.equal(s.count, 0)
})
test('BOT-036 · 唯一缺口问一次，取消、改话题、明确补充与修订的承接', async (t) => {
  const s = await setup(t)
  const a = await s.issue('帮我做一个大纲')
  assert.match(a.error, /主题/)
  assert.equal(s.calls.length, 0)
  assert.equal(await s.issue('今天先到这里', 2), undefined)
  assert.equal(s.count, 0)
  await s.issue('帮我做一个大纲', 3)
  s.restart()
  const v1 = await s.finish('企业中层的AI培训', 4)
  assert.equal(v1.delegated, 'outline')
  s.result = () => missing
  const waiting = await s.finish('这次改成结合我们的数据做案例', 5, 'failed')
  assert.match(waiting.error, /官方数据/)
  assert.ok(waiting.clarification)
  s.result = () => accepted()
  const v2 = await s.finish('公司2024年报', 6)
  assert.equal(s.calls.at(-1).delegation.previous.id, v1.id)
  assert.ok(v2.amended)
  assert.match(s.calls.at(-1).goal, /公司2024年报/)
  assert.equal(s.count, 0)
})
test('BOT-036 · 模型追问后取消或重试完成，不能让旧问题触发下一次写入', async (t) => {
  for (const op of ['cancel', 'retry']) {
    const s = await setup(t)
    s.result = () => missing
    const job = await s.finish('帮我做个AI培训大纲', 1, 'failed')
    s.result = () => accepted()
    const result = await s.api(op, { id: job.id, revision: job.revision, confirmed: true })
    if (op === 'retry') await s.until(result, 'completed')
    assert.equal(await s.issue('第二版', 2), undefined)
    assert.equal(s.count, 0)
  }
})
test('BOT-036 · 真实长文格式可含英文双引号、空行和正文分隔线，保留完整分节并独立核算时间', async () => {
  const body = '## 案例（10分钟）\n讲师问"能交付吗"。\n\n---\n\n## 练习（35分钟）\n核对责任人。'
  const value =
    JSON.stringify({
      title: '项目管理',
      refs: [],
      review: { action: 'accept', reason: '检查练习' },
    }) +
    '\n\n---\n\n' +
    body
  const model = {
    prepareCall: () => ({
      async *stream() {
        yield { type: 'text-delta', text: value }
      },
    }),
  }
  const parse = (task) =>
    structured(
      { get: () => model },
      {},
      1,
      '',
      { task, delegation: {}, assignment: { final: true } },
      () => {},
      new AbortController().signal,
    )
  const result = await parse('wtt-writer')
  assert.equal(result.markdown, body)
  assert.equal(
    reviewDraft(result, {
      type: 'outline',
      course: { timed: true, practice: true, totalMinutes: 45 },
    }),
    undefined,
  )
  await assert.rejects(parse('wtt-plan'), /结构化/)
})
test('BOT-036 · 项目委托把本次范围传到工作台并保留人工门', async (t) => {
  const s = await setup(t)
  fakePlanner(s)
  const job = await s.issue('帮我写一个关于会议的短剧剧本，保存到画布')
  for (let i = 0; i < 20 && !s.submitted; i++) await new Promise((r) => setImmediate(r))
  assert.ok(job.id)
  assert.equal(s.submitted, 1)
  assert.match(s.planned, /全权委托/)
  assert.match(s.planned, /本人审阅/)
})
