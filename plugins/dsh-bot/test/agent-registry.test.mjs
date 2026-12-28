import { test } from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { baseProfile } from '../src/profiles.mjs'
import { planTurn, chief } from '../src/team-routing.mjs'
import { agentLink, canConsult } from '../src/agent-link.mjs'
import { agentCards, pickAgent, routingHint } from '../src/agent-registry.mjs'
import { textStages } from '../src/dispatch.mjs'
import { skillDirectory } from '../src/skills.mjs'
import { fixture } from './jobs-fixture.mjs'

const writer = baseProfile('writer')
const specialist = {
  ...baseProfile('writer', 'clip'),
  name: '代码短视频生成助手',
  mission: '制作程序化视频和动效',
}
const lesson = { ...baseProfile('lesson'), name: '课程开发经理' }
const roster = [chief, writer, specialist, lesson]
const main = { type: 'chief', owner: chief.id }
const select = (s, people = roster) => planTurn(main, people, s).selected.map((b) => b.id)
const signal = new AbortController().signal

test('同类不同专长、明确点名、礼貌问号及否定和咨询', () => {
  assert.deepEqual(select('写一个代码短视频脚本'), ['clip'])
  assert.deepEqual(select('写一个短视频脚本'), ['writer'])
  assert.deepEqual(select('让创作助手写一个代码短视频脚本'), ['writer'])
  assert.deepEqual(select('帮我写个培训大纲？'), ['lesson'])
  assert.ok(canConsult('帮我写个培训大纲？'))
  for (const q of [
    '帮我写一个代码短视频脚本，token 为 xyz',
    '请问如何写培训大纲？',
    '你能不能写一个代码短视频脚本？',
    '只讨论写一个代码短视频脚本',
    '不要写一个代码短视频脚本',
    '帮我写个培训大纲可以吗？',
    '“帮我写个培训大纲？”',
  ]) {
    assert.deepEqual(select(q), ['xiaowa'], q)
    assert.equal(canConsult(q), false, q)
  }
  assert.deepEqual(
    select('写一个代码短视频脚本', [chief, writer, { ...specialist, enabled: false }]),
    ['writer'],
  )
  const custom = {
    ...baseProfile('custom', 'buyer'),
    name: '采购经理',
    mission: '供应商采购流程和采购清单',
    rights: ['writeText'],
  }
  assert.deepEqual(select('帮我整理一份采购清单', [chief, writer, custom]), ['buyer'])
})

test('能力卡只透露可用技能名、职责和范围，当前成员与停用者不可选', async () => {
  const actor = {
    ...specialist,
    skills: ['private-id'],
    availableSkills: ['wtt-code-video-studio'],
    libraries: [{ id: 'private-lib' }],
    mission: '密码 abc',
  }
  const disabled = { ...lesson, enabled: false }
  const link = agentLink({
    roster: [chief, disabled, actor],
    owner: chief.id,
    question: '帮我写一个视频脚本',
    check() {},
  })
  const cards = await link.run({ action: 'list_agents' }, signal)
  assert.deepEqual(
    cards.map((c) => c.id),
    ['clip'],
  )
  assert.equal(cards[0].sources, 1)
  assert.ok(routingHint(cards).includes('wtt-code-video-studio'))
  assert.doesNotMatch(JSON.stringify(cards), /private-id|private-lib|密码/)
  await assert.rejects(
    link.run({ action: 'delegate_agent', agentId: disabled.id }, signal),
    /可用成员/,
  )
})

test('Skill 可以独立区分同类机器人，代码视频不会误用程序脚本', async () => {
  const items = ['wtt-code-video-studio', 'python', 'video-screenwriter'].map((name) => ({
    name,
    description: name,
    path: '/' + name + '/SKILL.md',
    content: 'skill ' + name,
    invocation: { modelInvocable: true, userInvocable: true },
  }))
  const skills = skillDirectory(
    { get: () => ({ list: () => items, get: (name) => items.find((i) => i.name === name) }) },
    { defaults: () => ({ skills: [] }) },
    null,
  )
  const {
    items: [first],
  } = await skills.catalog('a', signal)
  const bot = { ...writer, id: 'new', skills: [first.id], availableSkills: [first.name] }
  const goal = '写一个代码短视频脚本'
  assert.equal(pickAgent([writer, bot], goal, 'writer').bot.id, 'new')
  const result = await skills.instructions('a', bot, signal, goal)
  assert.equal(result.used[0], first.name)
  assert.ok(!result.used.includes('python'))
})

test('同会话记录仅辅助同类匹配，能力与授权优先', () => {
  const experienced = {
    ...specialist,
    id: 'experienced',
    recent: { done: 4, reworked: 0, busy: false },
  }
  const bots = [specialist, experienced]
  assert.equal(pickAgent(bots, '写一个代码短视频脚本', 'writer').bot.id, 'experienced')
  assert.equal(pickAgent(bots, '做课件', 'lesson'), undefined)
  assert.equal(
    agentCards([{ ...writer, recent: experienced.recent }, specialist], '写一个代码短视频脚本')[0]
      .id,
    'clip',
  )
})

const approve = () => ({
  title: '访谈准备',
  markdown: '请记录客户使用频率、购买场景和改善建议。',
  review: { action: 'accept', reason: '逐项核对过交付要求' },
})
test('按能力交付并跨重启修订，同一会话能读取交付计数，其他会话不可见', async (t) => {
  const s = await fixture(t)
  const saved = await s.api('saveProfile', {
    profile: {
      ...baseProfile('writer', null),
      name: '访谈研究员',
      mission: '负责客户访谈和调研问卷',
    },
  })
  s.result = approve
  const run = await s.send('写一份客户访谈调研问卷', randomUUID(), 'user', 'a', 1)
  const job = await s.until(run, 'completed')
  assert.equal(job.botId, saved.id)
  assert.match(job.dispatch.selection, /匹配专长/)
  s.restart()
  const stats = async (sessionId) =>
    (await s.api('capabilities', { sessionId, team: true })).agents.find((c) => c.id === saved.id)
      .recent
  assert.equal((await stats('a')).done, 1)
  assert.equal((await stats('b')).done, 0)
  const next = await s.send('改得更具体一点', randomUUID(), 'user', 'a', 2)
  assert.equal((await s.until(next, 'completed')).botId, saved.id)
  assert.equal(s.deliveries.size, 0)
})

test('本地授权的通用分工真实执行，规划候选含能力，不把文字回执当画布写入', async (t) => {
  const s = await fixture(t)
  const goal = '先梳理客户痛点，再设计访谈问题，最后整理一份调研问卷'
  assert.deepEqual(textStages(goal), ['梳理客户痛点', '设计访谈问题'])
  assert.deepEqual(textStages('先讨论，最后不要写文章'), [])
  await s.api('space.permission', {
    revision: 1,
    confirmed: true,
    readOnly: false,
    delegated: true,
  })
  s.result = approve
  const run = await s.send(goal, randomUUID(), 'user', 'a', 1)
  const job = await s.until(run, 'completed')
  assert.deepEqual(
    job.dispatch.steps.map((step) => step.step),
    textStages(goal),
  )
  assert.equal(s.calls[0].task, 'wtt-plan')
  assert.equal(s.calls[0].candidates[0].capabilities.role, 'writer')
  assert.equal(job.chatDelivered, true)
  assert.equal(s.deliveries.size, 0)
})

test('明确要求预览时，新增的多步骤委派不运行、不写入', async (t) => {
  const s = await fixture(t)
  await s.api('space.permission', {
    revision: 1,
    confirmed: true,
    readOnly: false,
    delegated: true,
  })
  s.result = approve
  const run = await s.send(
    '先梳理客户痛点，再设计访谈问题，最后整理一份调研问卷，先给我确认',
    randomUUID(),
    'user',
    'a',
    1,
  )
  const job = await s.until(run, 'review')
  assert.equal(job.dispatch.steps.length, 0)
  assert.ok(!s.calls.some((c) => c.task === 'wtt-plan'))
  assert.equal(s.deliveries.size, 0)
})
