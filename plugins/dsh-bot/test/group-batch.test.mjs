import { test } from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { setImmediate as tick } from 'node:timers/promises'
import { fixture } from './jobs-fixture.mjs'
import { chief, planTurn } from '../src/team-routing.mjs'
import { structured } from '../src/generation.mjs'
import { groupIntent, videoBatch } from '../src/group-work.mjs'
import { delegatedText } from '../src/delegation.mjs'
const request = '帮我制作 10 条适合发布的 12 秒左右的短视频，风格幽默。'
const topic = '题材是办公室的咖啡机'
const version = '重新做。'
const oldDraft = Array.from(
  { length: 10 },
  (_, i) => '**' + (i + 1) + '. 开会**\n钩子：门开了。反转：大家走了。笑点：咖啡还在。',
).join('\n')
const output = Array.from(
  { length: 10 },
  (_, i) =>
    '## ' +
    (i + 1) +
    '. 会议室\n脚本：还有谁没开麦？\n分镜：推近空会议室的杯子\n视频提示词：空房间，镜头拉远，冷光',
).join('\n')
async function setup(t, { bound, mode } = {}) {
  const s = await fixture(t)
  const room = { type: 'group', owner: chief.id, revision: 1, members: [chief.id, 'writer'] }
  s.db
    .prepare("INSERT INTO bot_room VALUES('b','group','小组','xiaowa',?,1)")
    .run(JSON.stringify(room.members))
  const api = (action, data = {}) => s.api(action, { sessionId: 'b', ...data })
  if (bound)
    await api('bind', { selection: { revision: 0, canvas: { projectId: 'P', canvasId: 'C' } } })
  if (mode)
    await api('space.permission', {
      revision: bound ? 1 : 0,
      confirmed: true,
      readOnly: mode === 'preview',
      reviewTeam: mode === 'confirm',
    })
  const { profiles, binding } = await api('context')
  const roster = [chief, ...profiles]
  const writer = profiles.find((b) => b.id === 'writer')
  const signature = (text) => planTurn(room, roster, text).signature
  function round(text, ...responses) {
    const turn = randomUUID()
    const post = (bot, name, stage, data) =>
      s.db
        .prepare(
          "insert into bot_post(session,turn,bot,name,stage,created,status,data) values('b',?,?,?,?,?,'done',?)",
        )
        .run(turn, bot, name, stage, Date.now(), JSON.stringify(data)).lastInsertRowid
    post('user', '我', 'user', {
      text,
      scope: {
        room: room.revision,
        revision: binding.revision,
        project: binding.projectId,
        canvas: binding.canvas?.canvasId,
        signature: signature(text),
      },
    })
    return responses.map(([who, value], index) =>
      post(who.id, who.name, index ? 'contribute' : 'answer', { text: value, guard: null }),
    )
  }
  const seed = () => {
    round(request, [chief, '想拍什么题材？'])
    round(topic, [chief, '10 条脚本，请挑两条。\n' + oldDraft])
    round('这个应该让创作助手负责？', [writer, '你挑 2–3 条编号发我，我推荐 5 和 8。'])
  }
  const send = async (text, turn = randomUUID()) => {
    const result = await api('team.send', { text, signature: signature(text), turn })
    await tick()
    return result
  }
  s.result = () => ({
    title: '咖啡机',
    markdown: output,
    review: { action: 'accept', reason: '十条均已核对' },
  })
  const latest = async () => {
    const [job] = await api('jobs')
    assert.ok(job, JSON.stringify((await api('team.history')).items.at(-1)))
    return api('job', { id: job.id })
  }
  return { s, send, api, latest, seed, writer, round }
}
test('有绑定的群，普通聊天旧稿与成员答话后整批重做，不改画布，重放和第二次修订安全', async (t) => {
  const { s, send, seed, api, latest } = await setup(t, { bound: true })
  seed()
  const turn = randomUUID()
  assert.equal((await send(version, turn)).work, true)
  await send(version, turn)
  const done = await latest()
  assert.equal(done.phase, 'completed', done.error)
  assert.ok(done.chatDelivered && done.amended && !done.target)
  assert.equal(done.botId, 'writer')
  assert.match(done.goal, /10 条.*12 秒/)
  assert.ok(done.goal.includes(topic))
  assert.doesNotMatch(done.goal, /推荐|编号/)
  const first = s.calls.find((x) => x.task === 'wtt-writer')
  assert.equal(first.delegation.videoCount, 10)
  assert.match(first.delegation.chatDraft, /10\. 开会/)
  assert.equal((await api('jobs')).length, 1)
  assert.equal((await api('team.history')).pending.length, 0)
  assert.equal(
    s.db.prepare('select data from bot_job where id=?').get(done.id).data.includes('门开了'),
    false,
  )
  s.restart()
  await send(version)
  const newer = await latest()
  assert.notEqual(newer.id, done.id)
  assert.ok(newer.chatDelivered, newer.error)
  assert.equal(s.calls.filter((x) => x.task === 'wtt-writer').at(-1).delegation.videoCount, 10)
  assert.equal(s.count, 0)
})
test('多稿待选择，不能任意指定旧消息，只消费一次', async (t) => {
  const { writer, round, send, api, s, latest } = await setup(t)
  const ids = round(request, [chief, oldDraft], [writer, oldDraft.replaceAll('开会', '表决')])
  const { ask } = await send(version)
  assert.deepEqual(ask.drafts.map((d) => d.seq).sort(), ids)
  const args = { questionId: ask.questionId, confirmed: true }
  await assert.rejects(api('team.answer', { ...args, draftSeq: 1 }), /候选/)
  assert.equal(s.calls.length, 0)
  await api('team.answer', { ...args, draftSeq: ids[1] })
  await tick()
  assert.ok((await latest()).chatDelivered)
  assert.match(s.calls[0].delegation.chatDraft, /表决/)
  await assert.rejects(api('team.answer', { ...args, draftSeq: ids[1] }), /已处理/)
})
test('新任务不交给用户挑号，预览、交付确认、既有画布授权分别验收', async (t) => {
  for (const mode of [null, 'preview', 'confirm']) {
    const { send, latest, s } = await setup(t, { bound: true, mode })
    await send('@创作助手 ' + request + ' 另存到画布。')
    const job = await latest()
    assert.equal(job.phase, mode ? 'review' : 'completed', job.error)
    assert.equal(s.count, mode ? 0 : 1)
    assert.equal(s.calls[0].delegation.videoCount, 10)
  }
})
test('同群换题后不能重放之前的任务卡', async (t) => {
  const { send, api, round } = await setup(t)
  await send(request)
  round('今天天气如何？', [chief, '我不能实时查天气。'])
  await assert.rejects(send(version), /指定/)
  assert.equal((await api('jobs')).length, 1)
})
test('数量与用途不放宽执行授权，剧本单项仍保留原路径', () => {
  const plan = { tagged: [] }
  for (const text of [
    '做十条短视频并发布',
    '做10条适合发布的短视频，发布到社交平台',
    '做2条短视频并扣费',
    '先别做10条短视频',
    '只讨论如何做十条短视频',
    '做十条短视频可以吗？',
    '做十条短视频，覆盖旧稿',
    '帮我制作三条短视频并转发',
  ])
    assert.ok(!groupIntent(text, plan, delegatedText), text)
  for (const text of ['做2–3条短视频', '做10条短视频脚本', '做10条短视频，先写分镜'])
    assert.ok(!videoBatch(text), text)
  assert.equal(videoBatch('做十条适合发布的搞笑短视频').delegation.videoCount, 10)
})
test('群主复审允许同一行说明理由，拒绝无理由或冲突的结论', async () => {
  const parse = async (out) =>
    structured(
      {
        get: () => ({
          prepareCall: () => ({
            async *stream() {
              yield { type: 'text-delta', text: out }
            },
          }),
        }),
      },
      {},
      600,
      '',
      { task: 'wtt-owner-review' },
      () => {},
      new AbortController().signal,
    )
  for (const row of ['accept\n已核对', 'accept 已核对', 'accept：已核对'])
    assert.deepEqual(await parse(row), { action: 'accept', reason: '已核对' })
  for (const row of ['accept', 'accept revise', 'accept\nask\n需要本人确认'])
    await assert.rejects(parse(row), /结构化|缺少理由/)
})

test('本地群主漏掉依据时仅补验一次，补验结论冲突不写入', async (t) => {
  for (const conflict of [false, true]) {
    const { s, send, latest } = await setup(t, { bound: true })
    const prepare = s.host.llm.prepareCall
    let reviews = 0
    s.host.llm.prepareCall = async (...args) => {
      const call = await prepare(...args)
      const stream = call.stream.bind(call)
      return {
        ...call,
        async *stream(input) {
          if (JSON.parse(input.messages[0].content[0].text).task === 'wtt-owner-review') {
            reviews++
            yield {
              type: 'text-delta',
              text: reviews === 1 ? 'accept' : (conflict ? 'revise' : 'accept') + ' 核对十条完整性',
            }
            return
          }
          yield* stream(input)
        },
      }
    }
    await send(request + ' 另存到画布。')
    const job = await latest()
    assert.equal(reviews, 2)
    assert.equal(job.phase, conflict ? 'failed' : 'completed', job.error)
    assert.equal(s.count, conflict ? 0 : 1)
    assert.equal(s.calls.filter((c) => c.task === 'wtt-writer').length, 1)
  }
})

test('绑定画布后，否定、条件和引用均不自动写入', async (t) => {
  const { send, s, latest } = await setup(t, { bound: true })
  for (const limit of [
    '不许放到画布',
    '不用落到画布',
    '确认无误后才写入画布',
    '我审批后才写入画布',
    '先让我选，选完再放到画布',
    '如果审核通过，写入画布',
    '对白是"写入画布"',
  ]) {
    const task = videoBatch('做十条短视频，' + limit)
    assert.ok(!task || task.preview || task.delegation.chatOnly, limit)
    await send('做十条短视频，' + limit)
    if (task) assert.ok(!(await latest()).receipt, limit)
    assert.equal(s.count, 0, limit)
  }
})
