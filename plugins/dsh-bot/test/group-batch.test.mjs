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

const skillQuery = '上个任务用了哪些技能？'
const promptFeedback = '上个任务，写视频提示词的 skill 不对'
const scriptFeedback = '写视频脚本的 skill 好像不对'
const spoken = '老师说：“大家都听见了吗？”'
const makeOld = async (env) => {
  const { send, latest, s } = env
  await send(request)
  const first = await latest()
  const job = JSON.parse(s.db.prepare('select data from bot_job where id=?').get(first.id).data)
  job.usedSkills = ['wtt-video-producer', 'wtt-video-director', 'wtt-short-drama-studio']
  job.draft.markdown = job.draft.markdown.replaceAll('还有谁没开麦？', spoken)
  s.db.prepare('update bot_job set data=? where id=?').run(JSON.stringify(job), first.id)
  s.result = () => ({
    title: '故意改标题',
    markdown: output
      .replaceAll('空房间，镜头拉远，冷光', '教室实景，' + spoken + ' 推近讲台。')
      .replaceAll('推近空会议室的杯子', '故意改分镜'),
    review: { action: 'accept', reason: '逐条补全对白' },
  })
  s.calls.length = 0
  return job
}
test('聊天交稿后连续核查及提示词纠错，重开后仍关联原稿，服务端仅合并指定字段', async (t) => {
  const env = await setup(t, { bound: true })
  const { s, latest, send, api } = env
  const original = await makeOld(env)
  await send(skillQuery)
  const reply = (await api('team.history')).items.at(-1)
  assert.match(reply.text, /wtt-video-producer/)
  assert.equal(s.calls.length, 0)
  s.restart()
  const id = randomUUID()
  await send(promptFeedback, id)
  await send(promptFeedback, id)
  const newer = await latest()
  assert.equal(newer.phase, 'completed', JSON.stringify((await api('team.history')).items.at(-1)))
  assert.notEqual(newer.id, original.id)
  assert.equal(
    newer.draft.markdown,
    original.draft.markdown.replaceAll(
      '空房间，镜头拉远，冷光',
      '教室实景，' + spoken + ' 推近讲台。',
    ),
  )
  assert.equal(newer.draft.title, original.draft.title)
  assert.equal((await api('job', { id: original.id })).draft.markdown, original.draft.markdown)
  assert.equal(s.calls.filter((c) => c.task === 'wtt-writer').length, 1)
  assert.equal(s.calls[0].delegation.previous.id, original.id)
  assert.equal(s.calls[0].delegation.videoField, '视频提示词')
  assert.equal(s.calls[0].delegation.feedback, promptFeedback)
  assert.equal(
    s.calls.some((c) => c.task === 'wtt-orchestrate'),
    false,
  )
  assert.equal((await api('team.history')).pending.length, 0)
  assert.equal(s.count, 0)
  assert.match(newer.diagnosis, /对白/)
})
test('仅查看、无确凿问题、改动范围不清时不派单，不因核查丢失同一稿件', async (t) => {
  const { send, api, s, latest } = await setup(t)
  await send(request)
  s.calls.length = 0
  for (const text of [
    scriptFeedback,
    promptFeedback,
    '上次提示词用错了技能吗？',
    '只讨论，视频提示词的技能不对',
    '上个任务的技能不对',
    '上次的技能不对，重做脚本和分镜',
  ]) {
    await send(text)
    const items = await api('team.history')
    assert.equal(items.pending.length, 0)
    assert.doesNotMatch(items.items.at(-1).text, /未派单|是哪次任务/)
  }
  assert.equal(s.calls.length, 0)
  assert.equal((await api('jobs')).length, 1)
  s.result = () => ({
    title: '新标题',
    markdown: output.replaceAll('冷光', '逆光'),
    review: { action: 'accept', reason: '齐全' },
  })
  await send('只重写视频提示词')
  assert.equal((await api('jobs')).length, 2)
  assert.match((await latest()).draft.markdown, /逆光/)
})
test('不穿过新话题、授权变化或其他待办提取旧稿，不自动响应高风险要求', async (t) => {
  for (const mode of ['topic', 'binding', 'hold', 'risk', 'deny']) {
    const env = await setup(t)
    const { send, s, api, round } = env
    await makeOld(env)
    if (mode === 'topic') round('帮我算一下费用', [chief, '好'])
    if (mode === 'binding')
      await api('bind', { selection: { revision: 0, canvas: { projectId: 'P', canvasId: 'C' } } })
    if (mode === 'hold') await send('给我制作一份课程大纲，等我确认后再开始')
    s.calls.length = 0
    await send(
      promptFeedback + (mode === 'risk' ? '，重做后发布' : mode === 'deny' ? '，先别改' : ''),
    )
    assert.equal(s.calls.length, 0, mode)
    assert.equal((await api('jobs')).length, 1, mode)
    assert.equal(s.count, 0)
  }
})

test('核查后再说重新做，仍能定位原稿', async (t) => {
  const { s, send, api, latest } = await setup(t)
  await send(request)
  const first = await latest()
  await send(skillQuery)
  await send(version)
  assert.equal((await api('jobs')).length, 2)
  assert.equal(
    s.calls.filter((c) => c.task === 'wtt-writer').at(-1).delegation.previous.id,
    first.id,
  )
})

test('只读待办升级不重放旧消息，点核查并修订后仅执行一次，原本未授权的动作不跟随', async (t) => {
  const env = await setup(t)
  const { s, api, latest, round } = env
  const job = await makeOld(env)
  const record = (seq) => s.db.prepare('select * from bot_post where seq=?').get(seq)
  const key = JSON.parse(
    s.db
      .prepare("select data from bot_post where seq>? and stage='answer' order by seq limit 1")
      .get(job.turn).data,
  ).repeat.key
  const id = randomUUID()
  const notice = (text, value) => {
    const [seq] = round(text, [chief, '占位'])
    s.db
      .prepare('update bot_post set data=? where seq=?')
      .run(JSON.stringify({ notice: true, ...value }), seq)
    return record(seq).turn
  }
  notice(scriptFeedback, { text: '未派单。请说明需要交付的具体内容。' })
  const turn = notice(promptFeedback, {
    text: '请说明是哪次任务',
    pending: { questionId: id, text: promptFeedback },
  })
  s.db
    .prepare("INSERT INTO bot_question VALUES(?,'b','workspace',?,'clarify',?,?,'open',NULL,?)")
    .run(id, turn, key, Date.now() + 360000, JSON.stringify({ goal: promptFeedback }))
  s.restart()
  const [question] = (await api('team.history')).pending
  assert.equal(question?.recheck, '视频提示词')
  assert.equal(s.calls.length, 0)
  const args = { questionId: id, recheck: true, confirmed: true, text: '删除旧版并发布' }
  await api('team.answer', args)
  await tick()
  const next = await latest()
  assert.equal(next.phase, 'completed', next.error)
  assert.notEqual(next.id, job.id)
  assert.equal(s.calls[0].delegation.feedback, promptFeedback)
  assert.doesNotMatch(s.calls[0].goal, /删除旧版/)
  await assert.rejects(api('team.answer', args), /已处理/)
  assert.equal((await api('team.history')).pending.length, 0)
  assert.equal(s.count, 0)
})
test('暂停、先分析、限制局部编号均不自动重做整批', async (t) => {
  const env = await setup(t)
  await makeOld(env)
  for (const text of [
    '上个任务，写视频提示词的 skill 不对，请先分析原因',
    '只重写 2、3 条的视频提示词',
    '只改后两条视频提示词',
    '这批视频提示词不对，暂停执行',
  ]) {
    await env.send(text)
    assert.equal(env.s.calls.length, 0, text)
  }
})

test('优先编剧漏用后只修脚本，再修提示词仍按各自的真实来源核查', async (t) => {
  const env = await setup(t)
  const { s, send, latest, api } = env
  const names = ['wtt-video-screenwriter', 'wtt-video-director', 'wtt-video-producer']
  const items = names.map((name) => ({
    name,
    path: '/skills/' + name + '/SKILL.md',
    content: name,
    description: name,
    invocation: { userInvocable: true, modelInvocable: true },
  }))
  s.host.skills = { list: () => items, get: (name) => items.find((i) => i.name === name) }
  const { skillDirectory } = await import('../src/skills.mjs')
  const dir = skillDirectory({ get: () => s.host.skills }, {}, null)
  const catalog = await dir.catalog('workspace')
  s.db
    .prepare("insert into bot_skill_defaults values('workspace',1,?)")
    .run(JSON.stringify({ skills: catalog.items.map((i) => i.id) }))
  const old = await makeOld(env)
  const scripted = output.replaceAll('还有谁没开麦？', '讲师说：“开麦啦！”')
  s.result = () => ({
    title: '稿件',
    markdown: scripted,
    review: { action: 'accept', reason: '已复查' },
  })
  await send(scriptFeedback)
  const b = await latest()
  assert.equal(b.phase, 'completed', b.error)
  assert.notEqual(b.id, old.id)
  assert.deepEqual(b.usedSkills, [names[0]])
  assert.match(b.diagnosis, /编剧|screenwriter/)
  assert.match(b.draft.markdown, /开麦啦/)
  assert.equal(s.calls[0].delegation.videoField, '脚本')
  s.result = () => ({
    title: '稿件',
    markdown: scripted.replaceAll('冷光', '冷光。讲师说：“开麦啦！”'),
    review: { action: 'accept', reason: '已复查' },
  })
  await send(promptFeedback)
  const c = await latest()
  assert.equal(c.phase, 'completed', c.error)
  assert.notEqual(c.id, b.id)
  assert.deepEqual(c.usedSkills, [names[2]])
  assert.doesNotMatch(c.diagnosis, /没有加载/)
  assert.match(c.diagnosis, /对白/)
  await send(scriptFeedback)
  assert.equal((await api('jobs')).length, 3)
  assert.doesNotMatch((await api('team.history')).items.at(-1).text, /没有加载已选的/)
})
test('明确只改提示词且指定脚本和分镜不动，保留两者', async (t) => {
  const env = await setup(t)
  const original = await makeOld(env)
  await env.send('只重写视频提示词，脚本和分镜不动。')
  const job = await env.latest()
  assert.notEqual(job.id, original.id)
  assert.equal(job.phase, 'completed', job.error)
  assert.equal(env.s.calls[0].delegation.videoField, '视频提示词')
})
