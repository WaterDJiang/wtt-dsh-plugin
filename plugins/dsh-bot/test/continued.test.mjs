import test from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { setTimeout as wait } from 'node:timers/promises'
import Zip from 'jszip'
import { fixture } from './jobs-fixture.mjs'
import { chief, planTurn } from '../src/team-routing.mjs'
import { deliveryPlan } from '../src/delivery-plan.mjs'
import { verifyFiles } from '../src/delivery-files.mjs'

const article = '帮我写一篇 远程团队如何开好周会的 公众号文章，配好图'
const course =
  '我要做一个团队协作相关的课程，帮我完成以下任务：\n1. 输出课纲，最后需要是“机构版”的 doc大纲。\n2. 根据这个大纲，帮我制作一张可以宣传的海报。\n请自行核对，全部完成后再交稿。'
const body = () => ({
  title: '团队如何分工',
  markdown:
    '## 从问题开始（15分钟）\n团队先定义一个要解决的问题，再选择适合它的工具，把决定写下来并明确负责人。\n## 实操练习（30分钟）\n请学员模拟会议，核对行动项和时间表。复盘过程时，要找出可以由工具完成的那一步。',
  review: { action: 'accept', reason: '核对正文和练习', minutes: [15, 30] },
})
const unpack = (file) => Buffer.from(file.data, 'base64')
async function settled(s, id, sessionId = 'a') {
  for (let i = 0; i < 300; i++) {
    const j = await s.api('job', { id, sessionId })
    if (!['generating', 'publishing'].includes(j.phase)) return j
    await wait(5)
  }
  throw Error('task stalled')
}
test('明确交付与纯讨论、否定、画布、敏感操作分离', () => {
  for (const text of [
    '只讨论怎样写文章和配图',
    '帮我写公众号文章，不要配图',
    '帮我写公众号文章，配图后直接发布',
    '帮我写公众号文章和配图到画布',
    '帮我写公众号文章，只要配图建议',
    '举例：写文章并配图',
    '怎么写公众号文章和配图？',
    '停止制作 Word 课纲和海报',
  ])
    assert.ok(!deliveryPlan(text), text)
  assert.ok(deliveryPlan(article))
})
for (const mode of ['default', 'delegated', 'remote'])
  test(mode + ' · 同一任务交付正文和真实配图，重复事件不重做', async (t) => {
    const s = await fixture(t)
    if (mode === 'delegated')
      await s.api('space.permission', {
        confirmed: true,
        readOnly: false,
        delegated: true,
        revision: 1,
      })
    if (mode === 'remote')
      s.host.agentDefaultModel.currentSelection = () => ({
        provider: 'test-remote',
        model: 'scripted',
      })
    s.result = body
    const rpc = randomUUID()
    const { id } = await s.send(article, rpc, 'user', 'a', 1)
    assert.ok(id)
    const j = await settled(s, id)
    assert.equal(j.phase, 'completed', j.error)
    assert.ok(j.chatDelivered && j.checked && j.outputs.every((o) => o.done))
    assert.equal(s.count, 0)
    const count = s.calls.length
    assert.equal((await s.send(article, rpc, 'user', 'a', 1)).id, id)
    assert.equal(s.calls.length, count)
    const zip = await Zip.loadAsync(unpack(j.draft.files.find((f) => f.name.endsWith('.zip'))), {
      checkCRC32: true,
    })
    const md = await zip.file('文章.md').async('text')
    const refs = [...md.matchAll(/!\[.*?\]\((.+?)\)/g)]
    assert.ok(refs.length >= 2)
    for (const [, name] of refs) assert.match(await zip.file(name).async('text'), /<svg /)
  })
test('群聊点名后继续交付 Word 和海报，无需选画布', async (t) => {
  const s = await fixture(t)
  s.result = body
  const room = { type: 'group', owner: 'xiaowa', members: ['xiaowa', 'writer'], revision: 1 }
  s.db
    .prepare("INSERT INTO bot_room VALUES('b','group','课程组',?,?,1)")
    .run(room.owner, JSON.stringify(room.members))
  const text = '@创作助手 ' + course
  const roster = [chief, ...(await s.api('context', { sessionId: 'b' })).profiles]
  await s.api('team.send', {
    sessionId: 'b',
    text,
    turn: randomUUID(),
    signature: planTurn(room, roster, text).signature,
  })
  for (let i = 0; i < 100 && !(await s.api('jobs', { sessionId: 'b' })).length; i++) await wait(5)
  const [j] = await s.api('jobs', { sessionId: 'b' })
  assert.ok(j)
  const result = await settled(s, j.id, 'b')
  assert.equal(result.phase, 'completed', result.error)
  assert.equal(result.botId, 'writer')
  assert.equal(result.groupOwner, '小瓦')
  assert.ok(result.chatDelivered)
  assert.ok(result.draft.files.some((f) => f.name.endsWith('.svg')))
  const doc = await Zip.loadAsync(unpack(result.draft.files.find((f) => f.name.endsWith('.docx'))))
  assert.match(await doc.file('word/document.xml').async('string'), /模拟会议/)
})
test('验收不接受空正文、建议、缺文件、伪造回执', async (t) => {
  const s = await fixture(t)
  s.result = () => ({ ...body(), markdown: '封面图建议：一场会议。' })
  const { id } = await s.send(article, undefined, 'user', 'a', 1)
  const j = await settled(s, id)
  assert.equal(j.phase, 'failed')
  assert.ok(!j.chatDelivered)
  assert.ok(s.calls.length <= 3)
  assert.throws(() => verifyFiles(deliveryPlan(course), []))
})
test('同一轮交付多份文稿，缺项自动补齐，已通过的部分不被返工覆盖', async (t) => {
  const s = await fixture(t)
  s.result = (data) => ({
    ...body(),
    markdown: data.delegation.repair
      ? '## 邀请函\n亲爱的同事，请在本周五前确认参加课程并提交希望讨论的问题。'
      : '## 宣传文案\n团队会议实操课，学会把一次开放讨论变成清晰的行动清单。',
  })
  const { id } = await s.send('帮我写一份课程宣传文案和邀请函', undefined, 'user', 'a', 1)
  assert.ok(id)
  const j = await settled(s, id)
  assert.equal(j.phase, 'completed', j.error)
  assert.equal(s.calls.length, 2)
  assert.deepEqual(s.calls.at(-1).delegation.repair.missing, ['邀请函'])
  assert.match(j.draft.markdown, /团队会议实操课/)
  assert.match(j.draft.markdown, /亲爱的同事/)
})
test('课程缺学员手册时只补该项，课件页数和讲师手册不变', async (t) => {
  const s = await fixture(t)
  const goal = '帮我做团队会议培训课程大纲、3页PPT、讲师手册和学员手册、宣传海报'
  const teacher = '请讲师先展示一段会议记录，再请大家讨论记录中的歧义。'.repeat(5)
  s.result = (data) =>
    data.delegation.repair
      ? {
          ...body(),
          markdown: '不要改变正文',
          学员手册: '请学员两人一组，分别写下行动清单并核对时间和联系人。'.repeat(6),
        }
      : { ...body(), 讲师手册: teacher }
  const { id } = await s.send(goal, undefined, 'user', 'a', 1)
  assert.ok(id)
  const j = await settled(s, id)
  assert.equal(j.phase, 'completed', j.error)
  assert.equal(j.draft.manuals['讲师手册'], teacher)
  assert.match(j.draft.markdown, /模拟会议/)
  assert.equal(s.calls.length, 2)
  const ppt = await Zip.loadAsync(unpack(j.draft.files.find((f) => f.name.endsWith('.pptx'))), {
    checkCRC32: true,
  })
  assert.equal(
    Object.keys(ppt.files).filter((k) => /^ppt\/slides\/slide\d+\.xml$/.test(k)).length,
    3,
  )
  assert.ok(j.draft.files.some((f) => f.name === '学员手册.docx'))
})
test('隔离数据库在附件阶段重开，不重放已验模型或已有附件', async (t) => {
  const s = await fixture(t)
  s.result = body
  const { id } = await s.send(course, undefined, 'user', 'a', 1)
  const done = await settled(s, id)
  assert.equal(done.phase, 'completed', done.error)
  const select = () => JSON.parse(s.db.prepare('SELECT data FROM bot_job WHERE id=?').get(id).data)
  const row = select()
  const count = s.calls.length
  const original = row.deliveryFiles[1].data
  row.phase = 'generating'
  row.deliverySource = row.draft
  delete row.draft
  delete row.chatDelivered
  row.execution.checked = false
  row.deliveryFiles[2].data = 'eA=='
  s.db
    .prepare("UPDATE bot_job SET phase='generating', data=? WHERE id=?")
    .run(JSON.stringify(row), id)
  s.restart()
  await wait(5)
  const j = await settled(s, id)
  assert.equal(j.phase, 'completed', j.error)
  assert.equal(j.draft.files[1].data, original)
  assert.match(unpack(j.draft.files[2]).toString(), /<svg /)
  assert.equal(s.calls.length, count)
  verifyFiles(select().delegation.outputs, j.draft.files)
  assert.throws(() => verifyFiles(select().delegation.outputs, row.deliveryFiles))
})
test('预览不直接下发附件，确认后才可下载，任务摘要不含文件', async (t) => {
  const s = await fixture(t)
  s.result = body
  const { id } = await s.send(article + '，仅预览', undefined, 'user', 'a', 1)
  const j = await settled(s, id)
  assert.equal(j.phase, 'review', j.error)
  assert.ok(!j.draft.files)
  await s.approve(j)
  const done = await settled(s, id)
  assert.ok(done.draft.files.length)
  assert.ok(!JSON.stringify(await s.api('jobs')).includes(done.draft.files[0].data))
})
test('远程模型先核对费用，确认后带上原缺项继续，同一个任务只多调用一次', async (t) => {
  const s = await fixture(t)
  s.host.agentDefaultModel.currentSelection = () => ({ provider: 'remote', model: 'scripted' })
  s.result = (data) => (data.delegation.repair ? body() : { ...body(), markdown: '太短' })
  const { id } = await s.send(article, undefined, 'user', 'a', 1)
  const j = await settled(s, id)
  assert.equal(j.phase, 'failed')
  assert.ok(j.remoteRepair)
  assert.equal(s.calls.length, 1)
  await s.api('retry', { id, revision: j.revision, confirmed: true })
  const done = await settled(s, id)
  assert.equal(done.phase, 'completed', done.error)
  assert.equal(s.calls.length, 2)
})
test('成员反问受众由负责人直接决定并回传，缺真实事实才中止', async (t) => {
  for (const question of ['受众是哪类人？', '客户的真实订单数据是什么？']) {
    const s = await fixture(t)
    await s.api('space.permission', {
      confirmed: true,
      readOnly: false,
      delegated: true,
      revision: 1,
    })
    s.result = (d) => (d.assignment.final || d.assignment.decision ? body() : { ask: question })
    const { id } = await s.send(article, undefined, 'user', 'a', 1)
    const j = await settled(s, id)
    assert.equal(s.calls[0].task, 'wtt-plan')
    if (question.includes('客户')) {
      assert.equal(j.phase, 'failed')
      assert.equal(j.error, question)
      assert.ok(j.clarification && !j.chatDelivered)
    } else {
      assert.equal(j.phase, 'completed', j.error)
      assert.match(s.calls[2].assignment.decision, /读者/)
      assert.equal(s.calls.at(-1).assignment.previous.length, 1)
      assert.ok(j.checked && j.rounds.length <= 8)
    }
  }
})
test('实物限制不会降级成一份已交付的文稿', async (t) => {
  const s = await fixture(t)
  s.result = body
  const result = await s.send('帮我写一篇公众号文章，配图要求是写实照片', undefined, 'user', 'a', 1)
  assert.match(result.error, /图像工具/)
  assert.equal(s.calls.length, 0)
  assert.equal(
    deliveryPlan('帮我写一篇团队复盘文章，配好三张图').filter((x) => x.id.startsWith('figure'))
      .length,
    3,
  )
})
test('手动取消委托后，旧轮模型不能恢复执行和写回文件', async (t) => {
  const s = await fixture(t)
  s.wait = Promise.withResolvers()
  s.result = body
  const { id } = await s.send(article, undefined, 'user', 'a', 1)
  for (let i = 0; i < 50 && !s.calls.length; i++) await wait(2)
  const current = await s.api('job', { id })
  await s.api('cancel', { id, revision: current.revision })
  s.wait.resolve()
  await wait(10)
  s.restart()
  const job = await settled(s, id)
  assert.equal(job.phase, 'cancelled')
  assert.ok(!job.draft && !job.chatDelivered)
})

test('显式导出扩展名不会被普通文稿的过滤器截断', async (t) => {
  const s = await fixture(t)
  s.result = body
  const { id } = await s.send(
    '帮我制作一份AI课程大纲，导出 .docx 并制作海报',
    undefined,
    'user',
    'a',
    1,
  )
  const done = await settled(s, id)
  assert.equal(done.phase, 'completed', done.error)
  assert.deepEqual(
    done.draft.files.map((f) => f.name),
    ['课程大纲.md', '课程大纲.docx', '宣传海报.svg', '课程资料.zip'],
  )
})
