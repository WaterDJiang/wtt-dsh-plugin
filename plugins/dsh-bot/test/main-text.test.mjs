import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fixture, fakePlanner } from './jobs-fixture.mjs'
import { canvasRequested } from '../src/routes.mjs'
import { requestedPrompts } from '../src/delegation.mjs'

const goal = '按我的人设写 10 条搞笑反转视频的提示词，每一条 12 秒左右。'
const memory = '我是一位培训讲师，喜欢用小实验。'
async function setup(t, recall = true) {
  const s = await fixture(t)
  fakePlanner(s)
  s.host.wttKnowledgeV1.dialogue = ({ botId }) =>
    botId === 'xiaowa' ? [{ body: memory }, { body: '股票只看周线' }] : []
  await s.api('saveDefaults', { revision: 0, skills: [], recall })
  s.ask = (text, turn = 1, key = undefined) => s.send(text, key, 'user', 'a', turn)
  s.result = (input) => ({
    markdown: Array.from(
      { length: input.delegation?.promptCount || 1 },
      (_, i) =>
        '## ' + (i + 1) + '. 讲师\n视频提示词：12 秒，讲师请第 ' + (i + 1) + ' 位学员走上讲台。',
    ).join('\n\n'),
    review: { action: 'accept', reason: '已核对数量和内容' },
  })
  return s
}

test('主聊文字在默认权限交付，空项目、已绑定画布和已授权记忆互相独立', async (t) => {
  for (const recall of [false, true]) {
    const s = await setup(t, recall)
    if (recall) await s.api('space.select', { revision: 1, projectId: '' })
    const before = (await s.api('context')).binding
    const start = await s.ask(goal, 1, 'same')
    const job = await s.until(start, 'completed')
    assert.equal(job.chatDelivered, true)
    assert.ok(job.chatOnly && !job.target && !job.receipt && !job.project)
    assert.equal(s.submitted, 0)
    assert.equal(s.count, 0)
    const request = s.calls.at(-1)
    assert.equal(request.delegation.promptCount, 10)
    assert.equal(request.preferences.includes(memory), recall)
    assert.ok(!request.preferences.includes('股票只看周线'))
    assert.equal(job.draft.markdown.match(/视频提示词：/g).length, 10)
    s.restart()
    assert.equal((await s.ask(goal, 1, 'same')).id, job.id)
    assert.equal(s.calls.filter((c) => c.task === 'wtt-writer').length, 1)
    assert.deepEqual((await s.api('context')).binding, before)
  }
})
test('主聊不依赖创作工作台。找按钮的补充不进入旧稿，不把继续误解为要引用画布', async (t) => {
  const s = await setup(t)
  await s.api('space.select', { revision: 1, projectId: '' })
  delete s.host.wttCanvasV1
  const give = goal + '\n补充要求：参考我的记忆。'
  s.db
    .prepare('INSERT INTO bot_brief VALUES(?,?,?,?,?)')
    .run('a', 'workspace', 6, give + '\n补充要求：没看到下方选择项目或发布', Date.now())
  s.restart()
  const help = await s.ask('找不到选择画布的地方', 7)
  assert.match(help.error, /直接在这里交付/)
  assert.equal(s.calls.length, 0)
  const job = await s.until(await s.ask('继续', 8), 'completed')
  assert.ok(job.chatDelivered)
  assert.equal(job.goal, give)
  assert.equal(s.calls.at(-1).goal, give)
  assert.equal(s.db.prepare("SELECT count(*) n FROM bot_brief WHERE session='a'").get().n, 0)
  assert.equal(await s.ask('继续', 9), undefined)
})
test('只看预览不能写，交付前确认只交回当前对话，审批幂等', async (t) => {
  for (const mode of [{ readOnly: true }, { readOnly: false, reviewTeam: true }, null]) {
    const s = await setup(t)
    if (mode) await s.api('space.permission', { revision: 1, confirmed: true, ...mode })
    const job = await s.until(await s.ask(goal + (mode ? '' : '先给我看')))
    assert.ok(job.draft.markdown && !job.target && !job.chatDelivered)
    await assert.rejects(s.api('locate', { id: job.id, revision: job.revision, confirmed: true }))
    if (mode?.readOnly) await assert.rejects(s.approve(job), /仅允许预览/)
    else {
      assert.equal((await s.approve(job)).chatDelivered, true)
      assert.equal((await s.approve(job)).chatDelivered, true)
    }
    assert.equal(s.count, 0)
  }
})
test('普通任务默认不写入画布，明确要上画布才走工作台，指令不从标题或否定推断', async (t) => {
  for (const msg of [
    '写个短剧脚本',
    '写个脚本讲《如何写入画布》',
    '写剧本，不要存到画布',
    '只在聊天交稿，不上画布',
    '写一篇关于画布的文章',
  ])
    assert.equal(canvasRequested(msg), false, msg)
  for (const msg of [
    '保存到画布',
    '放到当前画布',
    '在画布里写一个脚本',
    '脚本写完后上画布',
    '写入工作台画布',
  ])
    assert.equal(canvasRequested(msg), true, msg)
  const s = await setup(t)
  const result = await s.until(await s.ask('帮我写一条讲师的搞笑短剧脚本'), 'completed')
  assert.ok(result.chatDelivered && !result.target)
  assert.equal(s.submitted, 0)
  assert.equal(s.count, 0)
})
test('提示词数量兼容中文、个、每一条，禁止把范围错误变成示例', async (t) => {
  assert.equal(requestedPrompts('帮我写十个搞笑短视频提示词，每一条12秒'), 10)
  assert.equal(requestedPrompts('每一条12秒'), undefined)
  assert.throws(() => requestedPrompts('写31条'), /30/)
  const s = await setup(t)
  const result = await s.until(
    await s.ask('请写十个柴犬的视频提示词，不要脚本和分镜，每一条12秒'),
    'completed',
  )
  assert.equal(result.draft.markdown.match(/视频提示词：/g).length, 10)
})

test('旧版卡片能主动继续，重开不重放，不接收客户端篡改的要求，重复点击只生成一次', async (t) => {
  const s = await setup(t)
  s.db.exec("ALTER TABLE bot_session ADD COLUMN workspace TEXT DEFAULT 'workspace'")
  const brief = goal + '\n补充要求：参考我的记忆。'
  s.db
    .prepare('INSERT INTO bot_brief VALUES(?,?,?,?,?)')
    .run('a', 'workspace', 6, brief + '\n补充要求：没看到下方选择项目或发布', Date.now())
  s.restart()
  const [card] = (await s.api('team.list')).cards
  assert.equal(card.resumeText, true)
  assert.equal(card.error, brief)
  assert.equal(s.calls.length, 0)
  const run = (p = {}) => s.api('brief.resume', { id: card.id, confirmed: true, ...p })
  await assert.rejects(run({ confirmed: false }), /确认/)
  await assert.rejects(run({ sessionId: 'b' }))
  const completed = await Promise.allSettled([run({ goal: '更换原主题，覆盖旧画布' }), run()])
  assert.equal(
    completed.filter((r) => r.status === 'fulfilled').length,
    1,
    JSON.stringify(completed),
  )
  const job = await s.until(card, 'completed')
  assert.equal(job.goal, brief)
  assert.ok(job.chatDelivered && !job.target)
  assert.equal(s.count, 0)
  s.restart()
  assert.equal((await s.api('team.list')).cards.length, 1)
  await assert.rejects(run(), /过期/)
  assert.equal(s.calls.filter((c) => c.task === 'wtt-writer').length, 1)
})

test('未来、用户自己操作与否定均不允许写当前画布，本轮禁用记忆覆盖默认读取', async (t) => {
  for (const clause of [
    '我同意后再写入画布',
    '稍后我自己保存到画布',
    '写入画布的事情以后再说',
    '不放进当前画布',
    '等我同意，再写到画布',
  ]) {
    const s = await setup(t)
    const msg = '帮我写一个柴犬短剧剧本，' + clause
    assert.equal(canvasRequested(msg), false, msg)
    const job = await s.ask(msg)
    assert.ok(job.chatOnly && !job.target, msg)
  }
  const s = await setup(t)
  let retrievals = 0
  s.host.wttKnowledgeV1.dialogue = () => {
    retrievals++
    return [{ body: memory }]
  }
  const final = await s.until(await s.ask('帮我写一个柴犬短剧剧本，不要使用我的记忆'), 'completed')
  assert.ok(final.chatDelivered && !final.target)
  assert.deepEqual(s.calls.at(-1).preferences, [])
  assert.equal(s.submitted, 0)
  assert.equal(s.count, 0)
  assert.equal(retrievals, 0)
})
test('模型追问去向、接着写或沿用风格不要求选择画布', async (t) => {
  for (const msg of [
    '继续帮我写10条反转视频提示词，只在聊天交付',
    '帮我再写10条视频提示词，接着前面的风格，不用画布',
    goal,
  ]) {
    const s = await setup(t)
    await s.api('space.select', { revision: 1, projectId: '' })
    s.routing = 'clarify'
    s.question = msg === goal ? '请选择工作区' : '你希望把文字放到哪个项目、哪个画布？'
    const job = await s.until(await s.ask(msg), 'completed')
    assert.ok(job.chatDelivered && !job.target)
    assert.equal(s.calls.at(-1).delegation.promptCount, 10)
  }
})
test('全权委托和多步文稿明确要画布时也在卡上选去向', async (t) => {
  for (const [delegated, text] of [
    [true, '写一篇会议文章，保存到画布'],
    [false, '先选题再写一篇关于沟通的文章，放到画布'],
    [false, '请写一篇会议文章，再放到主画布'],
    [false, '写文稿，写到项目画布'],
  ]) {
    const s = await setup(t)
    await s.api('space.select', { revision: 1, projectId: '' })
    if (delegated)
      await s.api('space.permission', {
        confirmed: true,
        revision: 2,
        readOnly: false,
        delegated: true,
      })
    s.routing = 'clarify'
    s.question = '请选择工作区'
    const job = await s.ask(text)
    assert.ok(job.project?.projects, JSON.stringify(job) || text)
    assert.equal(s.submitted, 0)
  }
})

test('引用上次剧本不会授权写入，接续同一对话的成稿，不跨项目代取原稿', async (t) => {
  const s = await setup(t, false)
  const first = await s.until(await s.ask('写一个讲师和柴犬的搞笑剧本'), 'completed')
  const next = await s.until(await s.ask('接着上次的剧本做分镜', 2), 'completed')
  assert.ok(next.chatDelivered && !next.target)
  assert.equal(s.calls.at(-1).delegation.previous.markdown, first.draft.markdown)
  assert.equal(s.submitted, 0)
  const other = await setup(t, false)
  const fresh = await other.ask('接着上次的剧本做分镜')
  assert.match(fresh.error, /请贴上原稿/)
  assert.equal(other.submitted, 0)
})
