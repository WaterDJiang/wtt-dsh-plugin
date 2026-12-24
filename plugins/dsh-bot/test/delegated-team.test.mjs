import { test } from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { setImmediate as tick } from 'node:timers/promises'
import { fixture } from './jobs-fixture.mjs'
import { chief, planTurn } from '../src/team-routing.mjs'
import { groupIntent, groupScope } from '../src/group-work.mjs'
import { delegatedText } from '../src/delegation.mjs'
import { baseProfile } from '../src/profiles.mjs'

const enable = { confirmed: true, delegated: true, readOnly: false }
const group = {
  session: 'b',
  owner: chief.id,
  type: 'group',
  revision: 1,
  members: ['xiaowa', 'writer'],
}
const roster = [chief, baseProfile('writer'), baseProfile('lesson')]

test('全权委托仅限当前对话，检查确认和版本，切回原交付方式即撤销', async (t) => {
  const { api, db, restart } = await fixture(t)
  db.exec("INSERT INTO bot_room VALUES ('b','dm','创作助手','writer','[\"writer\"]',1)")
  const mode = (revision, options = {}) =>
    api('space.permission', { ...enable, revision, ...options })
  assert.equal((await api('space.list')).canDelegate, true)
  assert.equal((await api('space.list', { sessionId: 'b' })).canDelegate, false)
  await assert.rejects(mode(0, { sessionId: 'b' }), /仅限/)
  await assert.rejects(mode(1, { confirmed: false }), /确认/)
  await assert.rejects(mode(1, { readOnly: true }), /单独选择/)
  await assert.rejects(mode(1, { reviewTeam: true }), /单独选择/)
  assert.equal((await mode(1)).binding.delegated, true)
  await assert.rejects(mode(1), /已更新/)
  restart()
  assert.equal((await api('space.list')).binding.delegated, true)
  assert.ok(!(await api('space.list', { sessionId: 'b' })).binding.delegated)
  await api('bind', { selection: { revision: 2, canvas: null } })
  assert.equal((await api('space.list')).binding.delegated, true)
  for (const options of [
    { readOnly: false },
    { readOnly: false, reviewTeam: true },
    { readOnly: true },
  ]) {
    const { binding } = await api('space.list')
    const result = await api('space.permission', {
      ...options,
      revision: binding.revision,
      confirmed: true,
    })
    assert.ok(!result.binding.delegated)
    assert.equal(result.binding.readOnly, options.readOnly)
    assert.equal(result.binding.reviewTeam, !!options.reviewTeam)
    await mode(result.binding.revision)
  }
})

test('群聊全权委托保留点名、讨论、预览、群外授权和画布选择边界', () => {
  const scope = (text, { members = group.members, boards = [], quote, projectId, choice } = {}) => {
    const room = { ...group, members }
    return groupScope(
      room,
      roster,
      planTurn(room, roster, text),
      choice,
      { binding: () => ({ revision: 1, delegated: true, projectId }) },
      { get: () => ({ canvases: () => boards }) },
      { turn: 'turn', text, quote },
      delegatedText,
    )
  }
  const text = '帮我做一份 AI 课程的大纲'
  assert.equal(groupIntent(text, planTurn(group, roster, text)), undefined)
  for (const prompt of [
    text,
    '@小瓦 帮我做一份 AI 课程大纲',
    '帮我写一份 AI 培训提纲',
    '先研讨，再帮我做一份 AI 大纲',
  ]) {
    const { work } = scope(prompt)
    assert.equal(work.chain.delegation.type, 'outline')
    assert.equal(work.project, false)
    assert.ok(!work.canvas)
  }
  const boards = [
    { id: 'one', title: '第一版' },
    { id: 'two', title: '第二版' },
  ]
  assert.equal(scope(text, { projectId: 'P' }).work.chain.kind, 'writer')
  assert.equal(
    scope(text, { projectId: 'P', boards: boards.slice(0, 1) }).work.canvas.canvasId,
    'one',
  )
  assert.deepEqual(scope(text, { projectId: 'P', boards }).ask.boards, boards)
  assert.equal(scope(text + '，仅预览', { projectId: 'P', boards }).work.chain.preview, true)
  assert.equal(scope('帮我做一个大纲', { projectId: 'P', boards }).work.chain.needsTopic, true)
  const members = ['xiaowa', 'lesson']
  const { ask } = scope(text, { members })
  assert.deepEqual(ask.names, ['创作助手'])
  const invited = scope(text, { members, choice: { invite: ask.invite } }).work
  assert.ok(invited.guest && invited.chain.preview && !invited.chain.delegation)
  assert.ok(!scope(text, { quote: 3 }).work)
  const location = { projectId: 'P', boards: boards.slice(0, 1) }
  assert.equal(scope('@创作助手 帮我做一份 AI 课程大纲', location).work.project, true)
  for (const blocked of [
    '只讨论，' + text,
    '暂停，' + text,
    text + '，发给客户',
    text + '，覆盖旧版',
    '怎么写课程大纲？',
  ]) {
    assert.ok(!scope(blocked).work, blocked)
  }
  assert.equal(
    scope('先列课程大纲，再制作5页PPT', { ...location, members: ['xiaowa', 'writer', 'lesson'] })
      .work.chain.kind,
    'lesson',
  )
})

async function setup(t, room = group) {
  const s = await fixture(t)
  s.db
    .prepare("INSERT INTO bot_room VALUES('b','group','课程组','xiaowa',?,1)")
    .run(JSON.stringify(room.members))
  const call = (action, args = {}) => s.api(action, { sessionId: 'b', ...args })
  await call('space.permission', { ...enable, revision: 0 })
  s.result = () => ({
    title: 'AI 培训',
    markdown:
      '## 开发场景（15分钟）\n培训讲师识别案例。\n## 实操练习（30分钟）\n学员分组复盘课程目标，核对可验证的行动清单。',
    review: { action: 'accept', reason: '有练习，合计45分钟', minutes: [15, 30] },
  })
  const send = async (text, turn = randomUUID()) => {
    const result = await call('team.send', {
      text,
      turn,
      signature: planTurn(room, roster, text).signature,
    })
    await tick()
    return result
  }
  return { s, call, send }
}

test('本群缺主题接续一次，无画布仍给出大纲，修改关联原稿，反馈仅附本轮用户原话', async (t) => {
  const { s, call, send } = await setup(t)
  assert.ok((await send('帮我做一份大纲')).work)
  assert.equal((await call('team.history')).pending[0].kind, 'clarify')
  assert.ok((await send('AI 培训')).work)
  assert.equal((await call('team.history')).pending.length, 0)
  const [v1] = await call('jobs')
  assert.equal(v1.phase, 'review')
  assert.match((await call('job', { id: v1.id })).draft.markdown, /实操练习/)
  const feedback = '这次缩到45分钟，以后每节先讲案例再讲原理'
  const turn = randomUUID()
  await send('@小瓦 ' + feedback, turn)
  await send('@小瓦 ' + feedback, turn)
  const jobs = await call('jobs')
  assert.equal(jobs.length, 2)
  assert.equal(jobs[0].amended, true)
  assert.equal(s.calls.length, 2)
  assert.equal(s.calls[1].delegation.previous.id, v1.id)
  assert.equal(s.calls[1].delegation.feedback, feedback)
  assert.equal(s.count, 0)
})

test('本群已绑定唯一画布时自动交付，关闭委托后不再接续，取消的追问不自动复活', async (t) => {
  const { s, call, send } = await setup(t)
  await send('帮我做一份大纲')
  await send('取消')
  assert.equal((await call('team.history')).pending.length, 0)
  assert.equal((await call('jobs')).length, 0)
  await call('bind', { selection: { revision: 1, canvas: { projectId: 'P', canvasId: 'C' } } })
  await send('帮我做一份 AI 培训大纲')
  assert.equal((await call('jobs'))[0].phase, 'completed')
  assert.equal(s.count, 1)
  await call('space.permission', { revision: 2, readOnly: false, confirmed: true })
  await send('这次缩到45分钟')
  assert.equal((await call('jobs')).length, 1)
  assert.equal(s.count, 1)
})

test('缺群内创作成员需单次邀请，确认后只生成预览，拒绝复用邀请', async (t) => {
  const { s, call, send } = await setup(t, { ...group, members: ['xiaowa', 'lesson'] })
  await call('bind', { selection: { revision: 1, canvas: { projectId: 'P', canvasId: 'C' } } })
  const { ask } = await send('帮我做一份 AI 培训大纲')
  assert.deepEqual(ask.names, ['创作助手'])
  assert.equal(s.calls.length, 0)
  const answer = { questionId: ask.questionId, confirmed: true }
  await assert.rejects(call('team.answer', answer), /请明确邀请/)
  answer.invite = ask.invite
  await call('team.answer', answer)
  await tick()
  const [job] = await call('jobs')
  assert.equal(job.phase, 'review')
  assert.ok(!job.delegated)
  assert.equal(s.count, 0)
  assert.equal(s.calls.length, 1)
  await assert.rejects(call('team.answer', answer), /已处理/)
})
