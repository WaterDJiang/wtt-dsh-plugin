import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  agentLink,
  agentTool,
  canConsult,
  handoffFollowup,
  previousAttempts,
  assignmentInput,
} from '../src/agent-link.mjs'
import { namedRequest, planTurn, chief } from '../src/team-routing.mjs'
import { delegatedText } from '../src/delegation.mjs'

const writer = {
  id: 'story',
  name: '故事助手',
  kind: 'custom',
  rights: ['writeText'],
  enabled: true,
}
const lesson = { id: 'lesson', name: '课件设计师', kind: 'lesson', enabled: true }
const roster = [
  chief,
  writer,
  lesson,
  { ...lesson, id: 'disabled', name: '已停用', enabled: false },
]
const signal = new AbortController().signal
function scenario(overrides = {}) {
  const calls = []
  const link = agentLink({
    roster,
    owner: chief.id,
    question: '请帮我准备一个入职开场',
    check() {},
    async reply(bot, data) {
      calls.push({ bot, data })
      return { text: bot.name + calls.length }
    },
    ...overrides,
  })
  return { link, calls, run: (request, s = signal) => link.run(request, s) }
}

test('同义指派交同一个自建成员，不把引文和否定当作任务', () => {
  for (const prefix of [
    '小瓦，调用故事助手',
    '让故事助手来',
    '让故事助手',
    '@故事助手 ',
    '＠故事助手 ',
  ]) {
    const text = prefix + '为新人培训写一段开场白'
    const { bot, goal } = namedRequest(text, roster)
    assert.equal(bot.id, 'story')
    assert.equal(delegatedText(goal).kind, 'writer')
    assert.deepEqual(planTurn({ type: 'chief', owner: chief.id }, roster, text).selected, [writer])
  }
  for (const text of [
    '“让故事助手写文章”',
    '不要调用故事助手写文章',
    '如果让故事助手写文章呢',
    '只讨论让故事助手写文章',
    '请复述 @故事助手 写文章',
  ]) {
    assert.ok(!namedRequest(text, roster))
    assert.equal(canConsult(text), false)
  }
})

test('发现、委派、回执、复核、原作者修订有真实依赖，重复调用不重做', async () => {
  const { run, calls } = scenario()
  assert.deepEqual(
    (await run({ action: 'list_agents' })).map((r) => r.id),
    ['story', 'lesson'],
  )
  const job = { action: 'delegate_agent', agentId: 'story', message: '写初稿' }
  const [first, second] = await Promise.all([run(job), run(job)])
  assert.equal(first, second)
  assert.equal(await run({ action: 'wait_agent', ticket: first.ticket }), first)
  assert.equal(calls.length, 1)
  const review = await run({ action: 'review_result', agentId: 'lesson', ticket: first.ticket })
  assert.equal(calls[1].data.draft, first.text)
  const revise = { action: 'send_agent_message', ticket: first.ticket, message: '按建议修改' }
  const next = await run(revise)
  assert.equal(calls[2].bot.id, 'story')
  assert.equal(calls[2].data.review, review.text)
  const again = await run({ ...revise, ticket: next.ticket })
  await assert.rejects(run({ ...revise, ticket: again.ticket }), /上限/)
  await assert.rejects(
    run({ action: 'review_result', ticket: first.ticket, agentId: 'story' }),
    /另一位/,
  )
  await assert.rejects(scenario().run({ action: 'wait_agent', ticket: first.ticket }), /没有该回执/)
})

test('只在本轮接力一次，不接受自调、停用、群外、过期或未授权调用', async () => {
  const { link, calls, run } = scenario()
  for (const agentId of ['xiaowa', 'disabled', 'outside'])
    await assert.rejects(run({ action: 'ask_agent', agentId }), /另一位/)
  await link.relay('“@故事助手 请接手”', signal)
  await link.relay('@故事助手 请帮我写一段', signal)
  await link.relay('@故事助手 请帮我写一段', signal)
  assert.equal(calls.length, 1)
  const agent = {}
  const tool = agentTool(new WeakMap([[agent, { link }]]))
  await assert.rejects(tool.execute({ action: 'list_agents' }, { agent: {}, signal }), /仅可/)
  await assert.rejects(
    run({ action: 'ask_agent', agentId: 'lesson' }, AbortSignal.abort()),
    /abort/i,
  )
  const limited = scenario()
  for (let i = 0; i < 8; i++)
    await limited.run({ action: 'ask_agent', agentId: 'lesson', message: '分段' + i })
  await assert.rejects(limited.run({ action: 'ask_agent', agentId: 'story' }), /上限/)
})

test('资料保护、记忆、权限变更、敏感信息和闲聊不触发越界通信', async () => {
  const q = { action: 'ask_agent', agentId: 'story' }
  for (const extra of [{ guard: {} }, { memoryUsed: [{}] }, { needsSource: true }]) {
    await assert.rejects(
      scenario({ reply: async () => ({ text: '内部内容', ...extra }) }).run(q),
      /未跨成员/,
    )
  }
  let valid = true
  const revoked = scenario({
    check() {
      if (!valid) throw Error('已撤权')
    },
    async reply() {
      valid = false
      return { text: '响应' }
    },
  })
  await assert.rejects(revoked.run(q), /已撤权/)
  await assert.rejects(scenario().run({ ...q, message: '我的密码' }), /敏感/)
  for (const question of [
    '你好',
    '只讨论不写',
    '请帮我发送密码',
    '请帮我删除旧稿',
    '怎么写作',
    '小瓦，不要叫别人帮我写',
    '小瓦，请你自己写',
  ]) {
    await assert.rejects(scenario({ question }).run(q), /未委托/)
  }
})

test('分工长度、敏感信息和缺参分别处理。按本人明确的长任务派单', async () => {
  const { run, calls } = scenario()
  const job = { action: 'delegate_agent', agentId: 'lesson' }
  await run({ ...job, message: '甲'.repeat(1056) })
  await run({ ...job, message: '乙'.repeat(6000) })
  await assert.rejects(run({ ...job, message: '丙'.repeat(6001) }), /6000/)
  await assert.rejects(run({ ...job, message: '密码' + '丁'.repeat(1400) }), /敏感/)
  await assert.rejects(run({ ...job, message: 123 }), /有效的文字/)
  assert.equal(calls.length, 2)
})

test('只清理目录，不改链接和任务内容。普通问句和否定不进入重派流程', () => {
  const input = assignmentInput(
    '@"/home/demo/session/专题大纲.md" 帮我制作课件',
    '对应 https://example.org 手册',
  )
  assert.equal(input.instruction, '对应 https://example.org 手册')
  assert.deepEqual(input.attachments, ['专题大纲.md'])
  assert.deepEqual(handoffFollowup('你好像没找课程开发助手来做？'), { name: '课程开发助手' })
  assert.deepEqual(handoffFollowup('重新委托课程开发经理来做。'), {
    name: '课程开发经理',
    retry: true,
  })
  for (const s of [
    '请帮我写文章？',
    '找个地方喝咖啡？',
    '暂时别重新派单',
    '“重新派单”',
    '重新派单并发布',
    '再找创作助手来做？',
  ])
    assert.equal(handoffFollowup(s), undefined, s)
})

test('旧版派单失败只认同轮同工具真实事件，不按模型自述归因', () => {
  const call = {
    type: 'tool/call',
    data: {
      turn: 7,
      name: 'wtt_agents',
      callId: 'a',
      arguments: JSON.stringify({
        action: 'delegate_agent',
        agentId: 'lesson',
        message: '字'.repeat(1056),
      }),
    },
  }
  const result = {
    type: 'tool/result',
    data: {
      turn: 7,
      message: {
        role: 'tool',
        toolCallId: 'a',
        isError: true,
        content: [{ text: 'Error: 请提供不含敏感信息的简短要求' }],
      },
    },
  }
  assert.match(previousAttempts([call, result], 7)[0].error, /800/)
  assert.deepEqual(previousAttempts([call, result], 8), [])
  assert.deepEqual(previousAttempts([{ ...call, type: 'assistant/message' }, result], 7), [])
  result.data.message.toolCallId = 'other'
  assert.deepEqual(previousAttempts([call, result], 7), [])
})
