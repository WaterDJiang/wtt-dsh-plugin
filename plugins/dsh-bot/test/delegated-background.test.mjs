import { test } from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { fixture } from './jobs-fixture.mjs'
import { delegatedText, outlineFileRequest } from '../src/delegation.mjs'
import { identify } from '../src/host.mjs'

import { briefFor } from '../src/delegated-review.mjs'
import { readDelegatedFile } from '../src/delegated-file.mjs'

const ref = '@"/training/课程 资料/项目背景.md"'
const question = '根据这个项目背景，帮我开发课程大纲'
const text = ref + ' ' + question
const sample = '背景资料测试甲，目标学员为一线员工。'
const route = { provider: 'local', model: 'scripted' }
test('BOT-036 · 只接管明确的单文件大纲委托，文件名不参与意图或预览判断', () => {
  assert.equal(delegatedText('帮我开发培训大纲')?.needsTopic, true)
  assert.equal(delegatedText('开发一份沟通培训大纲').delegation.type, 'outline')
  assert.equal(outlineFileRequest(text).task.goal, question)
  assert.equal(outlineFileRequest(text).task.needsTopic, false)
  assert.equal(outlineFileRequest(text + '，先给我看').task.preview, true)
  for (const x of [
    text + '，仅讨论',
    text + '，发给客户',
    text + '，覆盖旧稿',
    text + ' ' + ref,
    ref + ' 如何开发课程大纲',
    ref + ' 查看附件',
    ref + ' @同事 开发课程大纲',
    '开发课程大纲',
  ])
    assert.equal(outlineFileRequest(x), undefined, x)
})

async function setup(t) {
  const s = await fixture(t)
  await s.api('space.permission', {
    revision: 1,
    confirmed: true,
    delegated: true,
    readOnly: false,
  })
  s.result = () => ({
    title: '会议培训',
    markdown: '## 案例（10分钟）\n从例子出发。\n## 练习（20分钟）\n对照标准核对。',
    review: { action: 'accept', reason: '时长正确，练习已核对。', minutes: [10, 20] },
  })
  const { task } = outlineFileRequest(text)
  let reads = 0
  const file = {
    task,
    route,
    revision: 2,
    read: async () => {
      reads++
      return sample
    },
  }
  s.run = (extra = {}, rpcId = randomUUID()) =>
    s.dispatch(
      'a',
      { source: { kind: 'user', rpcId }, content: [{ type: 'text', text }] },
      new AbortController().signal,
      1,
      undefined,
      { ...file, ...extra },
    )
  s.reads = () => reads
  return s
}
test('BOT-036 · 背景仅进入已授权模型，重放不重复读，修订只取成品', async (t) => {
  const s = await setup(t)
  const first = await s.run({}, 'rpc')
  assert.ok(first.id, JSON.stringify(first))
  const job = await s.until(first, 'completed')
  assert.equal(s.calls[0].delegation.background, sample)
  assert.ok(!JSON.stringify(job).includes(sample))
  assert.ok(!s.db.prepare('SELECT data FROM bot_job').get().data.includes(sample))
  assert.equal((await s.run({}, 'rpc')).id, first.id)
  assert.equal(s.reads(), 1)
  await s.until(await s.send('这次缩到30分钟', undefined, 'user', 'a', 2), 'completed')
  assert.ok(s.calls[1].delegation.previous.markdown)
  assert.ok(!JSON.stringify(s.calls[1]).includes(sample))
})
test('BOT-036 · 不转交其他模型、读失败和失效不执行，拒绝保留过期引用重试', async (t) => {
  const s = await setup(t)
  assert.match((await s.run({ route: { ...route, model: 'other' } })).error, /模型/)
  assert.equal(s.reads(), 0)
  assert.match(
    (
      await s.run({
        read: async () => {
          throw Error('拒绝')
        },
      })
    ).error,
    /拒绝/,
  )
  assert.equal(s.calls.length, 0)
  s.result = () => ({ review: { action: 'ask', reason: sample } })
  const old = await s.until(await s.run(), 'failed')
  assert.ok(!JSON.stringify(old).includes(sample))
  await assert.rejects(
    s.api('retry', { id: old.id, revision: old.revision, confirmed: true }),
    /原文件/,
  )
  assert.equal(s.calls.length, 1)
})
test('BOT-036 · 主对话专属文件读取能力仅来自本轮，保留原始引用', async () => {
  const data = { source: { kind: 'user', rpcId: 'x' }, content: [{ type: 'text', text }] }
  const saved = []
  const agent = { id: 'a', session: { header: {}, append: (kind, v) => saved.push(v) } }
  for (const delegated of [false, true]) {
    let file
    const r = await identify(
      {
        agent,
        messages: [data],
        step: 1,
        turn: 1,
        modelSelection: route,
        signal: new AbortController().signal,
      },
      async () => ({ kind: 'enter', messages: [data] }),
      () => true,
      undefined,
      async (...args) => {
        file = args[5]
        return file && {}
      },
      undefined,
      () => ({ delegated, bindingRevision: 1 }),
    )
    assert.equal(!!file, delegated)
    if (delegated) {
      assert.equal(file.task.goal, question)
      assert.equal(r.messages.length, 0)
      assert.equal(saved[0], data)
    }
  }
})

test('BOT-036 · 文件按当前宿主权限读取，截断、错误和路径错配均无正文', async () => {
  const cancel = new AbortController()
  const path = '/training/课程 资料/项目背景.md'
  const result = () => ({
    meta: { path, offset: 1, totalLines: 1, lines: [{ number: 1, text: sample }] },
  })
  let called = 0,
    reply = result()
  const tools = {
    getAll: () => [{ name: 'read' }],
    async execute({ agent: cur, signal, calls }) {
      called++
      assert.equal(cur, agent)
      assert.equal(signal, cancel.signal)
      assert.equal(calls.length, 1)
      assert.equal(calls[0].name, 'read')
      assert.deepEqual(JSON.parse(calls[0].arguments), { file_path: path })
      return { results: [{ callId: calls[0].id, result: reply }] }
    },
  }
  const agent = { ctx: { get: () => tools } }
  const read = (p = path) => readDelegatedFile(agent, p, cancel.signal)
  for (const p of [
    '../secret.md',
    '/tmp/../secret.md',
    '/a/.private/x.md',
    '/tmp/key.png',
    '/tmp/a\0.md',
  ])
    await assert.rejects(read(p))
  assert.equal(called, 0)
  assert.equal(await read(), sample)
  for (const change of [
    { path: '/different.md' },
    { offset: 10 },
    { totalLines: 2 },
    { lines: [{ number: 1, text: 'x... (line truncated to 100 chars)' }] },
    { lines: [{ number: 1, text: 'x'.repeat(16001) }] },
  ]) {
    reply = result()
    Object.assign(reply.meta, change)
    await assert.rejects(read())
  }
  reply = { ...result(), isError: true }
  await assert.rejects(read())
  tools.execute = async () => {
    throw Error(sample)
  }
  await assert.rejects(read(), (e) => !e.message.includes(sample))
  tools.getAll = () => []
  await assert.rejects(read())
  cancel.abort()
  await assert.rejects(read(), { name: 'AbortError' })
})
test('BOT-036 · 宿主等待文件期间关闭授权，停止发送', async (t) => {
  const s = await setup(t)
  const reply = await s.run({
    read: async () => {
      await s.api('space.permission', {
        revision: 2,
        confirmed: true,
        delegated: false,
        readOnly: false,
      })
      return sample
    },
  })
  assert.match(reply.error, /授权已变化/)
  assert.equal(s.calls.length, 0)
})

test('BOT-036 · 从背景提取总时长，忽略练习局部用时，当前消息优先', () => {
  const total = (background, goal = '请开发课程大纲') =>
    briefFor({
      goal,
      assignment: { final: true },
      delegation: { type: 'outline', background, requiresBackground: true },
    }).course.totalMinutes
  assert.equal(total('目标是仓管人员，为时 60 分钟，含练习。'), 60)
  assert.equal(total('练习 10 分钟，课程总时长 1 个半小时。'), 90)
  assert.equal(total('每日培训含练习 15 分钟。'), undefined)
  assert.equal(total('总时长 60 分钟。', '开发课程大纲，这次45分钟'), 45)
})
