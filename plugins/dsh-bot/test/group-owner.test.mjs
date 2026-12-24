import { test } from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { setImmediate as tick } from 'node:timers/promises'
import { fixture } from './jobs-fixture.mjs'
import { chief, planTurn } from '../src/team-routing.mjs'

const prompt = '@创作助手 帮我写一份会议管理培训大纲'
const draft = () => ({
  title: '会议管理',
  markdown:
    '## 定目标（15分钟）\n列出会议要解决的三个问题。\n## 练习（30分钟）\n请学员模拟会议，核对负责人和时间表。',
  review: { action: 'accept', reason: '两段共45分钟，含演练', minutes: [15, 30] },
})
async function setup(t, settings = {}) {
  const s = await fixture(t)
  const owner = settings.chief ? 'xiaowa' : 'lesson'
  const room = { type: 'group', revision: 1, owner, members: [owner, 'writer'] }
  s.db
    .prepare("INSERT INTO bot_room VALUES('b','group','课程组',?,?,1)")
    .run(room.owner, JSON.stringify(room.members))
  const call = (action, fields = {}) => s.api(action, { sessionId: 'b', ...fields })
  let revision = 0
  if (settings.canvas) {
    await call('bind', {
      selection: { revision: revision++, canvas: { projectId: 'P', canvasId: 'C' } },
    })
  }
  if (settings.mode)
    await call('space.permission', {
      confirmed: true,
      revision,
      readOnly: settings.mode === 'readOnly',
      reviewTeam: settings.mode === 'reviewTeam',
    })
  const roster = [chief, ...(await call('context')).profiles]
  const send = async (text = prompt, turn = randomUUID()) => {
    const result = await call('team.send', {
      text,
      turn,
      signature: planTurn(room, roster, text).signature,
    })
    await tick()
    return result
  }
  s.result = draft
  const latest = async () => {
    const [job] = await call('jobs')
    assert.ok(job)
    return call('job', { id: job.id })
  }
  return { s, send, call, latest }
}
test('默认群主接单，成员交稿后群主退回一次，真实验收通过才新建画布成果', async (t) => {
  const { s, send, latest, call } = await setup(t, { canvas: true })
  let n = 0
  s.ownerReview = ({ owner, author, draft }) => {
    assert.equal(owner.id, 'lesson')
    assert.equal(author, '创作助手')
    assert.match(draft.markdown, /练习/)
    return n++ === 0
      ? { action: 'revise', reason: '补充实操' }
      : { action: 'accept', reason: '已核对' }
  }
  const turn = randomUUID()
  await send(prompt, turn)
  await send(prompt, turn)
  const job = await latest()
  assert.equal(job.phase, 'completed', job.error)
  assert.ok(job.ownerApproved && job.receipt?.source && !job.chatDelivered)
  assert.equal(s.count, 1)
  assert.deepEqual(
    s.calls.map((x) => x.task),
    ['wtt-writer', 'wtt-owner-review', 'wtt-writer', 'wtt-owner-review'],
  )
  assert.equal(s.calls[2].assignment.feedback.reason, '补充实操')
  assert.equal((await call('team.history')).pending.length, 0)
})
test('例行选择不打扰用户，成员自行修正，正文直接在群内交付，刷新不重做', async (t) => {
  const { s, send, latest, call } = await setup(t)
  let n = 0
  s.result = () =>
    n++ ? draft() : { review: { action: 'ask', reason: '需要多长时长和什么风格？' } }
  await send()
  s.restart()
  const job = await latest()
  assert.equal(job.phase, 'completed', job.error)
  assert.ok(job.chatDelivered && job.ownerApproved && !job.receipt && !job.blocked)
  assert.equal(s.count, 0)
  assert.equal((await call('team.history')).pending.length, 0)
  assert.equal(n, 2)
})
test('成员缺真实事实只在原群问一次，用户直接补充后原执行人完成交稿', async (t) => {
  const { s, send, call, latest } = await setup(t)
  s.result = () => ({ review: { action: 'ask', reason: '请补充客户指定的会议制度名称。' } })
  await send()
  let job = await latest()
  assert.ok(job.clarification, JSON.stringify(job))
  const [q] = (await call('team.history')).pending
  assert.equal(q.kind, 'clarify')
  s.result = draft
  await send('制度名称是周会管理办法')
  job = await latest()
  assert.equal(job.phase, 'completed', job.error)
  assert.match(job.goal, /周会管理办法/)
  assert.equal(job.botId, 'writer')
  assert.equal((await call('team.history')).pending.length, 0)
  await assert.rejects(
    call('team.answer', { questionId: q.questionId, text: '再次补充', confirmed: true }),
    /已处理/,
  )
})
test('群主遇到不可代签的事实不自动放行，重复提问不产生第二张待办', async (t) => {
  const { s, send, call, latest } = await setup(t, { canvas: true })
  s.ownerReview = () => ({ action: 'ask', reason: '请给出客户指定的真实项目资料和准确时长' })
  await send()
  const [q] = (await call('team.history')).pending
  assert.ok(q)
  await call('team.answer', {
    questionId: q.questionId,
    text: '项目资料为主管训练营，固定45分钟',
    confirmed: true,
  })
  await tick()
  assert.equal((await latest()).phase, 'failed')
  assert.equal((await call('team.history')).pending.length, 0)
  assert.equal(s.count, 0)
})
for (const mode of ['readOnly', 'reviewTeam', 'preview'])
  test('群主不跳过 ' + mode + '，正文可读，未写入', async (t) => {
    const { s, send, latest, call } = await setup(t, { canvas: true, mode })
    await send(prompt + (mode === 'preview' ? '，先给我看' : ''))
    const job = await latest()
    assert.equal(job.phase, 'review', job.error)
    assert.ok(!job.auto && job.draft.markdown && !job.receipt && !job.blocked && !job.chatDelivered)
    assert.equal(s.count, 0)
    if (mode === 'readOnly')
      await assert.rejects(
        call('approve', { id: job.id, revision: job.revision, confirmed: true }),
        /仅允许预览/,
      )
  })
test('审批前换群主或撤销权限均不写入，不允许无限返工', async (t) => {
  const { s, send, latest } = await setup(t, { canvas: true })
  s.ownerReview = () => ({ action: 'revise', reason: '例子不足' })
  await send()
  assert.equal((await latest()).phase, 'failed')
  assert.equal(s.calls.length, 4)
  s.ownerReview = () => {
    s.db.exec("UPDATE bot_room SET owner='writer',revision=2 WHERE session='b'")
    return { action: 'accept', reason: '合格' }
  }
  await send()
  assert.equal((await latest()).phase, 'failed')
  assert.equal(s.count, 0)
})

test('原群刚指定主题则沿用，研讨结论交给执笔人，不把群主建议当成授权', async (t) => {
  const { s, send, call, latest } = await setup(t, { chief: true })
  await send('课程主题是会议管理')
  await send('帮我做一份大纲')
  assert.match((await latest()).goal, /课程主题：会议管理/)
  assert.equal((await call('team.history')).pending.length, 0)
  s.reply = '建议用小组实操，不要实际向外发送'
  await send('@创作助手 先研讨，再帮我写一份会议管理培训大纲')
  const body = s.calls.filter((c) => c.task === 'wtt-writer').at(-1)
  assert.match(body.assignment.discussion, /小组实操/)
  assert.equal(s.count, 0)
})

test('仅要求在群里展示时，不论有无画布均不写入', async (t) => {
  const { s, send, latest } = await setup(t, { canvas: true })
  await send(prompt + '，只在群里给我看')
  const job = await latest()
  assert.equal(job.phase, 'review')
  assert.equal(s.count, 0)
})

test('群主专属资料不能自动转交成员，研讨暂停派单', async (t) => {
  const { send, call, s } = await setup(t)
  await send('@创作助手 先研讨，再帮我写一份会议管理培训大纲')
  assert.equal((await call('jobs')).length, 0)
  const posts = await call('team.history')
  assert.match(posts.items.at(-1).text, /研讨未完成|仅你可见/)
  assert.equal(s.count, 0)
})
