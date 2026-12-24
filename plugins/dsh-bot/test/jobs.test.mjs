import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fixture, fakePlanner } from './jobs-fixture.mjs'
import { randomUUID } from 'node:crypto'
import { baseProfile } from '../src/profiles.mjs'
import { chief, planTurn } from '../src/team-routing.mjs'
import { operation } from '../src/dispatch.mjs'
import { validateDraft } from '../src/generation.mjs'

const model = { provider: 'local', model: 'scripted' }
const sleep = () => new Promise((resolve) => setImmediate(resolve))
test('并发独立、二次确认、重复请求和另一个会话的任务隔离，模型不能指定写入内容', async (t) => {
  const s = await fixture(t)
  const id = randomUUID()
  const [x, y, z] = await Promise.all([
    s.start({ id }),
    s.start({ id }),
    s.start({ botId: 'writer', botRevision: 0 }),
  ])
  assert.equal(x.id, y.id)
  const first = await s.until(x)
  assert.equal((await s.until(z)).kind, 'writer')
  assert.equal(s.calls.length, 2)
  assert.equal(s.count, 0)
  assert.deepEqual(await s.api('jobs', { sessionId: 'b' }), [])
  await assert.rejects(s.api('job', { id, sessionId: 'b' }), /找不到/)
  assert.match(s.report(), /待确认/)
  assert.doesNotMatch(s.report(), /开会|偏好/)
  await assert.rejects(s.approve(first, { confirmed: false }), /本人确认/)
  await assert.rejects(s.approve(first, { revision: first.revision - 1 }), /已更新/)
  s.lost = true
  await Promise.all([s.approve(first, { draft: { title: '越权' } }), s.approve(first)])
  const result = await s.until(x, 'completed')
  assert.equal(result.draft.title, '会议')
  await s.approve(first)
  assert.equal(s.count, 1)
  assert.equal(s.calls[0].preferences[0], '只作语言偏好')
  assert.equal(s.calls.find((x) => x.task === 'wtt-lesson').sources[0].text, s.body)
})

test('委托只发采用稿，出现 V4 需再确认，确认仍按 V3，审批后查业务回执', async (t) => {
  const s = await fixture(t)
  const parent = await s.until(await s.start())
  await s.approve(parent)
  await s.until(parent, 'completed')
  const child = await s.until(await s.start({ botId: 'exam', botRevision: 0, parentId: parent.id }))
  assert.equal(child.draft.questions.length, 10)
  assert.equal(s.calls[1].document.text, '已采用的第三版')
  assert.doesNotMatch(JSON.stringify(s.calls[1]), /偏好|开会前/)
  s.head = 'V4'
  await assert.rejects(s.approve(child), /仍采用 V3/)
  await s.approve(child, { acceptedHead: 'V4' })
  assert.equal((await s.until(child, 'completed')).receipt.source.versionId, 'V3')
  await assert.rejects(s.start({ parentId: parent.id, revise: true }), /新版本/)
  await assert.rejects(s.start({ botId: 'exam', botRevision: 0, parentId: parent.id }), /新版本/)
  s.revoked = true
  const blocked = await s.api('job', { id: child.id })
  assert.match(blocked.blocked, /撤权/)
  assert.equal(blocked.draft, undefined)
})

test('撤权、伪造引用、禁用、目标变更和被篡改的模型选择均不能发布', async (t) => {
  const s = await fixture(t)
  await assert.rejects(s.start({ model: { ...model, model: 'unexpected' } }), /模型已更改/)
  await assert.rejects(s.start({ confirmed: false }), /确认/)
  s.onPrepare = () => s.epoch++
  assert.match((await s.until(await s.start(), 'failed')).error, /授权已变化/)
  assert.equal(s.calls.length, 0)
  s.onPrepare = null
  s.forge = true
  assert.match((await s.until(await s.start(), 'failed')).error, /逐字/)
  s.forge = false
  const job = await s.until(await s.start())
  s.revoked = true
  assert.equal((await s.api('job', { id: job.id })).draft, undefined)
  await s.approve(job)
  const failed = await s.until(job, 'failed')
  assert.match(failed.error, /撤权/)
  assert.equal(s.count, 0)
  s.revoked = false
  await s.api('bind', { selection: { canvas: { projectId: 'P', canvasId: 'other' }, revision: 1 } })
  await assert.rejects(s.approve(failed), /已更改/)
  await s.api('saveProfile', { profile: { ...s.profile, enabled: false } })
  await assert.rejects(s.approve(failed), /已改变/)
  assert.equal(s.count, 0)
})

test('取消或重载后忽略迟到的响应，用户同意后再恢复，已落盘的交付只核对一次', async (t) => {
  const s = await fixture(t)
  s.wait = Promise.withResolvers()
  const a = await s.start()
  await sleep()
  await s.api('cancel', await s.api('job', { id: a.id }))
  const b = await s.start()
  await sleep()
  s.restart()
  s.wait.resolve()
  await sleep()
  assert.equal((await s.api('job', { id: a.id })).phase, 'cancelled')
  const interrupted = await s.until(b, 'interrupted')
  assert.equal(s.calls.length, 2)
  await s.api('retry', { ...interrupted, confirmed: true })
  const job = await s.until(b)
  assert.equal(job.attempt, 2)
  assert.equal(s.calls.length, 3)
  s.afterWrite = s.restart
  await s.approve(job)
  await s.until(job, 'completed')
  assert.equal(s.count, 1)
  assert.equal(s.calls.length, 3)
})

test('确定性校验页数、逐页引文、必引库、讲师备注和恶意结构', () => {
  const options = { notes: true, cite: true, template: 'lecture-blue@1' }
  const check = (pages) =>
    validateDraft({ title: '标题', pages }, { pageCount: 2, kind: 'lesson', options }, [
      { id: 'K1', title: '资料', lib: 1, text: '可验证原文片段', mustCite: true },
      { id: 'K2', title: '材料', lib: 2, text: '另一个合法片段' },
    ])
  const page = {
    title: '准备',
    lead: '对齐目标',
    points: ['团队', '会议'],
    notes: '提问',
    refs: [{ id: 'K2', quote: '另一个合法片段' }],
  }
  assert.throws(() => check([page]), /页数/)
  assert.throws(() => check([page, page]), /必引/)
  assert.throws(() => check([page, { ...page, refs: [] }]), /缺少必需引用/)
  assert.throws(() => check([page, { ...page, notes: null }]), /讲师备注/)
  assert.throws(
    () => check([page, { ...page, refs: [{ id: 'K1', quote: '另一个合法片段' }] }]),
    /逐字/,
  )
})

test('手动重选已交付卡片仍需复核原资料，禁止通过独立命题绕过撤权', async (t) => {
  const s = await fixture(t)
  const lesson = await s.until(await s.start())
  await s.approve(lesson)
  const done = await s.until(lesson, 'completed')
  const { canvas, course } = (await s.api('context')).binding
  const binding = await s.api('bind', {
    selection: { revision: 1, source: done.receipt.source, canvas, course },
  })
  s.revoked = true
  const child = await s.until(
    await s.start({ botId: 'exam', botRevision: 0, bindingRevision: binding.revision }),
    'failed',
  )
  assert.equal(child.parentId, done.id)
  assert.match(child.error, /撤权/)
  assert.equal(s.calls.length, 1)
  assert.equal(s.count, 1)
  s.revoked = false
  const ready = await s.until(
    await s.api('retry', { id: child.id, revision: child.revision, confirmed: true }),
  )
  await s.api('saveProfile', {
    profile: { ...s.profile, rights: s.profile.rights.filter((k) => k !== 'delegate') },
  })
  await assert.rejects(s.approve(ready), /已改变/)
})

test('缺失题库或模型时只影响相关能力，纯写作仍可运行', async (t) => {
  const s = await fixture(t)
  delete s.host.wttExamV1
  delete s.host.wttKnowledgeV1
  const writer = await s.until(await s.start({ botId: 'writer', botRevision: 0 }))
  assert.equal(s.calls[0].sources.length, 0)
  assert.equal(s.calls[0].preferences.length, 0)
  await s.approve(writer)
  await s.until(writer, 'completed')
  const lesson = await s.until(await s.start(), 'failed')
  assert.match(lesson.error, /记忆知识库/)
  delete s.host.llm
  await assert.rejects(s.start({ botId: 'writer', botRevision: 0 }), /文本模型/)
})

test('待批稿会话失效、授权变更和错误配置不能越过交付保护', async (t) => {
  const s = await fixture(t)
  const pending = await s.until(await s.start())
  await assert.rejects(
    s.api('approve', { ...pending, sessionId: 'stranger', confirmed: true }),
    /专属会话/,
  )
  await s.api('saveProfile', { profile: { ...s.profile, enabled: false } })
  const blocked = await s.api('job', { id: pending.id })
  assert.ok(blocked.pointers.length > 0)
  assert.equal(blocked.draft, undefined)
  await assert.rejects(s.approve(pending), /配置已改变/)
  assert.equal(s.count, 0)
})

test('等待进度按会话隔离，取消监听不取消生成，写入结束立即取得当前回执', async (t) => {
  const s = await fixture(t)
  s.wait = Promise.withResolvers()
  const { id } = await s.start()
  await sleep()
  const row = await s.api('job', { id })
  assert.equal(row.phase, 'generating')
  const opts = { id, revision: row.revision, wait: true }
  await assert.rejects(s.api('job', { ...opts, sessionId: 'b' }), /找不到/)
  const abort = new AbortController()
  const stop = s.api('job', opts, abort.signal)
  abort.abort()
  await assert.rejects(stop, /abort/i)
  const waiting = s.api('job', opts)
  s.wait.resolve()
  const preview = await waiting
  assert.equal(preview.phase, 'review')
  assert.equal(s.calls.length, 1)
  const writing = await s.approve(preview)
  const done = await s.api('job', { id, wait: true, revision: writing.revision })
  assert.equal(done.phase, 'completed')
  assert.equal(done.receipt.validation.operationId, id)
  assert.equal(s.count, 1)
})

test('中途卸载不泄漏长请求或触发重复模型', async (t) => {
  const s = await fixture(t)
  s.wait = Promise.withResolvers()
  const { id } = await s.start()
  await sleep()
  const { revision } = await s.api('job', { id })
  const waiter = s.api('job', { id, revision, wait: true })
  s.restart()
  await assert.rejects(waiter, /已关闭/)
  s.wait.resolve()
  await sleep()
  assert.equal((await s.api('job', { id })).phase, 'interrupted')
  assert.equal(s.calls.length, 1)
})

test('快速审批仅在真实回执到达后返回可展示详情，重复审批和会话隔离不变', async (t) => {
  const s = await fixture(t)
  const ready = await s.until(await s.start())
  await assert.rejects(s.approve(ready, { returnDetail: true, sessionId: 'b' }), /找不到/)
  const result = await s.approve(ready, { returnDetail: true })
  assert.equal(result.phase, 'completed')
  assert.equal(result.receipt.validation.operationId, ready.id)
  assert.equal((await s.approve(ready, { returnDetail: true })).phase, 'completed')
  assert.equal(s.count, 1)
})

test('慢交付返回进行中，回读时已撤权不得展示内容', async (t) => {
  const s = await fixture(t)
  const ready = await s.until(await s.start())
  const gate = Promise.withResolvers()
  s.afterWrite = () => gate.promise
  const pending = await s.approve(ready, { returnDetail: true })
  assert.equal(pending.phase, 'publishing')
  assert.equal(pending.receipt, undefined)
  s.revoked = true
  gate.resolve()
  const blocked = await s.api('job', { id: ready.id, revision: pending.revision, wait: true })
  assert.equal(blocked.phase, 'completed')
  assert.equal(blocked.receipt, undefined)
  assert.equal(blocked.draft, undefined)
  assert.match(blocked.blocked, /撤权/)
  assert.equal(s.count, 1)
})

test('同一机器人可按授权分别制作文章和课件，切换不改身份，撤权后不得确认旧稿', async (t) => {
  const s = await fixture(t)
  const profile = await s.api('saveProfile', {
    profile: {
      ...baseProfile('custom'),
      name: '课程评审员',
      mission: '审阅目标和内容',
      rights: ['writeText', 'writeDeck'],
    },
  })
  const ref = { botId: profile.id, botRevision: profile.revision }
  await assert.rejects(s.start({ ...ref, kind: 'exam', rights: ['publish'] }), /未获准/)
  await assert.rejects(s.start({ ...ref, kind: 'custom' }), /未获准/)
  for (const action of ['botMemories', 'lookup', 'quote', 'read'])
    await assert.rejects(s.api(action, ref), /未获准/)
  const a = await s.until(await s.start({ ...ref, kind: 'writer' }))
  const b = await s.until(await s.start({ ...ref, kind: 'lesson' }))
  assert.deepEqual([a.kind, b.kind], ['writer', 'lesson'])
  assert.equal(a.botId, b.botId)
  assert.equal(s.count, 0)
  assert.ok(s.calls.every((c) => !c.preferences.length))
  await s.approve(a)
  await s.until(a, 'completed')
  assert.equal(s.count, 1)
  const next = await s.api('saveProfile', { profile: { ...profile, rights: ['writeText'] } })
  await assert.rejects(s.approve(b), /配置已改变|配置已更新/)
  await assert.rejects(s.start({ ...ref, botRevision: next.revision, kind: 'lesson' }), /未获准/)
  assert.equal(s.count, 1)
})

test('只读和命题权限隔离，强制资料和原稿范围相冲突时停止，不能夹带行情或库', async (t) => {
  const s = await fixture(t)
  const parent = await s.until(await s.start())
  await s.approve(parent)
  await s.until(parent, 'completed')
  const p = await s.api('saveProfile', {
    profile: {
      ...baseProfile('custom'),
      name: '练习审核员',
      mission: '出题',
      rights: ['source', 'publish', 'receive', 'library', 'quote'],
      libraries: [{ id: 1, mode: 'search' }],
    },
  })
  const args = { botId: p.id, botRevision: p.revision, kind: 'exam', parentId: parent.id }
  await assert.rejects(s.start({ ...args, optional: [1] }), /画布原稿/)
  await assert.rejects(s.start({ ...args, useStock: true }), /画布原稿/)
  await assert.rejects(s.start(args), /只使用选定/)
  await assert.rejects(s.start({ ...args, kind: 'writer' }), /未获准/)
  assert.equal(s.calls.length, 1)
  const next = await s.api('saveProfile', {
    profile: { ...p, libraries: [{ id: 1, mode: 'optional' }] },
  })
  const q = await s.until(await s.start({ ...args, botRevision: next.revision }))
  assert.equal(q.draft.questions.length, 10)
  assert.equal(s.calls[1].document.text, '已采用的第三版')
  assert.doesNotMatch(JSON.stringify(s.calls[1]), /偏好|开会前/)
})

test('工作区预设只影响新会话，默认、权限、旧项目和跨会话选择在重启后仍分开', async (t) => {
  const s = await fixture(t)
  const api = s.api
  s.host.wttCanvasV1.canvases = () => [{ id: 'C', title: '课程' }]
  const first = await api('space.list')
  assert.equal(first.name, '项目')
  const space = await api('space.select', {
    revision: 1,
    projectId: 'P',
    options: { course: first.binding.course, libraries: [1] },
    makeDefault: true,
  })
  assert.equal(space.binding.course.id, 'E')
  assert.deepEqual(space.binding.libraries, [1])
  await assert.rejects(api('space.select', { revision: 1, projectId: '' }), /更新/)
  const second = await api('space.list', { sessionId: 'b', initialize: true })
  assert.equal(second.projectId, 'P')
  assert.equal(second.binding.course.id, 'E')
  await api('space.select', { sessionId: 'b', projectId: '', revision: 1 })
  s.restart()
  assert.equal((await api('space.list', { sessionId: 'b', initialize: true })).projectId, '')
  assert.equal((await api('space.list')).projectId, 'P')
  await assert.rejects(
    api('space.select', { revision: 2, projectId: 'P', options: { libraries: [85] } }),
    /授权/,
  )
  const job = await s.until(await s.start({ bindingRevision: 2 }))
  await api('space.permission', { revision: 2, readOnly: true, confirmed: true })
  await assert.rejects(s.approve(job), /仅允许预览/)
  assert.equal(s.count, 0)
})
test('预览不要求画布，补选位置必须重新审阅，改工作区后旧预览不能改投', async (t) => {
  const s = await fixture(t)
  s.host.wttCanvasV1.canvases = () => [{ id: 'C', title: '课程' }]
  await s.api('space.select', { revision: 1, projectId: '' })
  const job = await s.until(await s.start({ bindingRevision: 2, previewOnly: true }))
  assert.equal(job.target, null)
  await assert.rejects(s.approve(job), /工作区/)
  await s.api('space.select', { revision: 2, projectId: 'P' })
  const located = await s.api('locate', { id: job.id, revision: job.revision, confirmed: true })
  await assert.rejects(s.approve(job), /任务状态已更新/)
  await s.api('space.select', { revision: 3, projectId: '' })
  await assert.rejects(s.approve(located), /更改/)
  assert.equal(s.count, 0)
  await s.api('space.select', { revision: 4, projectId: 'P' })
  await s.until(await s.approve(located), 'completed')
  assert.equal(s.count, 1)
})
test('仅本次指定画布不切换当前对话，确认写入明确指定的目标', async (t) => {
  const s = await fixture(t)
  const task = await s.until(await s.start({ once: { projectId: 'P', canvasId: 'other' } }))
  assert.equal(task.target.canvasId, 'other')
  assert.equal((await s.api('space.list')).binding.canvas.canvasId, 'C')
  await s.until(await s.approve(task), 'completed')
  assert.equal(s.count, 1)
})

const commission =
  '小瓦，帮我从选题到大纲再到 PPT 一条龙自动完成，面向新员工讲团队协作，最后交付 3 页可编辑课件。'
test('小瓦调度自建、工作台与内置成员，连续传递正文，同轮并发和重启只交付一次', async (t) => {
  const s = await fixture(t)
  await s.api('saveProfile', {
    profile: {
      ...baseProfile('custom'),
      name: '选题官',
      mission: '比较培训主题',
      rights: ['writeText'],
    },
  })
  s.host.wttCanvasV1.assistants = () => ({
    revision: 'R',
    assistants: [
      {
        id: 'writer',
        name: '编剧',
        role: '文案',
        instruction: '按岗位场景撰写',
        selectedSkills: [],
      },
    ],
  })
  const msg = '小瓦，先让 @选题官 选题，再让 @编剧 写大纲，最后制作3页PPT。'
  const rpc = randomUUID()
  const [a, b] = await Promise.all([s.send(msg, rpc), s.send(msg, rpc)])
  assert.equal(a.id, b.id)
  const j = await s.until(a, 'completed')
  assert.equal(j.dispatch.automatic, true)
  assert.deepEqual(
    j.dispatch.steps.map((x) => x.name),
    ['选题官', '编剧'],
  )
  assert.equal(j.botName, '课件设计师')
  assert.deepEqual(
    s.calls.map((c) => c.task),
    ['wtt-plan', 'wtt-writer', 'wtt-writer', 'wtt-lesson'],
  )
  assert.equal(s.calls[1].mission, '比较培训主题')
  assert.match(s.calls[2].mission, /按岗位场景/)
  assert.match(s.calls[2].assignment.previous[0].markdown, /选题/)
  assert.match(s.calls[3].assignment.previous[1].markdown, /大纲/)
  assert.equal(s.calls[3].pageCount, 3)
  s.restart()
  assert.equal((await s.send(msg, rpc)).phase, 'completed')
  assert.equal((await s.api('dispatch.lookup', { sessionId: 'b', rpc })).jobId, undefined)
  assert.equal(s.count, 1)
  assert.equal(s.calls.length, 4)
})
test('普通咨询、单步、引用、否定、工具、其他会话和高风险操作不自动派发', async (t) => {
  const s = await fixture(t)
  for (const text of [
    '我想了解如何从选题到大纲再到 PPT',
    '小瓦，可以先选题再制作 PPT 吗？',
    '先选题，再写大纲并制作PPT是否可行',
    '制作3页课件',
    '先不要做，先选题再做PPT',
    '请帮我写一份 PPT 的大纲',
    '请先制作PPT大纲',
    '帮我写一份文章，讲讲如何从选题到大纲',
    '交给工作台，' + commission,
    '先写大纲再做课件并发布',
    '“' + commission + '”',
  ])
    assert.equal(await s.send(text), undefined, text)
  assert.equal(await s.send(commission, randomUUID(), 'tool'), undefined)
  assert.equal(await s.send(commission, randomUUID(), 'user', 'b'), undefined)
  assert.equal(s.calls.length, 0)
})
test('预览、交付前确认、仅预览和无位置均不自动交付', async (t) => {
  for (const mode of ['preview', 'reviewTeam', 'readOnly', 'empty']) {
    const s = await fixture(t)
    if (mode === 'empty') await s.api('bind', { selection: { revision: 1, canvas: null } })
    if (['reviewTeam', 'readOnly'].includes(mode))
      await s.api('space.permission', {
        revision: 1,
        confirmed: true,
        readOnly: mode === 'readOnly',
        reviewTeam: mode === 'reviewTeam',
      })
    const j = await s.until(await s.send(commission + (mode === 'preview' ? '先给我预览' : '')))
    assert.equal(j.dispatch.auto, false)
    assert.equal(s.count, 0)
    if (mode === 'readOnly') await assert.rejects(s.approve(j), /仅允许预览/)
    if (mode === 'reviewTeam') {
      await s.approve(j)
      await s.until(j, 'completed')
      assert.equal(s.count, 1)
    }
  }
})
test('调度拒绝伪造成员、缺少授权的点名和计划生成期间撤权', async (t) => {
  const s = await fixture(t)
  assert.match((await s.send(commission + ' @未知人员')).error, /找不到/)
  assert.match((await s.send(commission + ' @命题助手')).error, /未获文本权限/)
  s.illegal = true
  const j = await s.until(await s.send(commission), 'failed')
  assert.match(j.error, /未知助手/)
  assert.equal(s.calls.length, 1)
  s.illegal = false
  s.wait = Promise.withResolvers()
  const job = await s.send(commission)
  await sleep()
  await s.api('saveProfile', { profile: { ...s.profile, enabled: false } })
  s.wait.resolve()
  const blocked = await s.until(job, 'failed')
  assert.match(blocked.error, /已改变|已停用/)
  assert.equal(s.calls.length, 2)
  assert.equal(s.count, 0)
})
test('取消阻止迟到回执，收窄权限后只留预览；多步文稿可单独交付', async (t) => {
  const s = await fixture(t)
  s.wait = Promise.withResolvers()
  const a = await s.send(commission)
  await sleep()
  const current = await s.api('job', { id: a.id })
  await s.api('cancel', { id: a.id, revision: current.revision })
  s.wait.resolve()
  await sleep()
  assert.equal((await s.api('job', { id: a.id })).phase, 'cancelled')
  const b = await s.send('请先选题，然后写大纲，最后写一篇文章。')
  const article = await s.until(b, 'completed')
  assert.equal(article.kind, 'writer')
  assert.equal(article.chatDelivered, true)
  s.wait = Promise.withResolvers()
  const c = await s.send(commission)
  await s.api('space.permission', { revision: 1, readOnly: true, confirmed: true })
  s.wait.resolve()
  assert.equal((await s.until(c)).readOnly, true)
  assert.equal(s.count, 0)
})

test('团队操作编号在不同会话和输入上始终符合工作台 UUID 要求', () => {
  const ids = new Set()
  for (let n = 0; n < 256; n++) {
    const id = operation('session', String(n))
    assert.match(id, /^[a-f0-9]{8}-[a-f0-9]{4}-8[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/)
    assert.notEqual(id, operation('other', String(n)))
    ids.add(id)
  }
  assert.equal(ids.size, 256)
})

test('查资料、课件、题库一次派发，基于真实版本生成预览，重复进入不重复交付', async (t) => {
  const s = await fixture(t)
  const goal = '查知识库，按手册做 6 页课件，再出 10 道题'
  const rpc = randomUUID()
  const [a, b] = await Promise.all([
    s.send(goal, rpc, 'user', 'a', 12),
    s.send(goal, rpc, 'user', 'a', 12),
  ])
  assert.equal(a.id, b.id)
  await s.until(a, 'completed')
  await sleep()
  const j = await s.api('job', { id: a.id })
  assert.ok(j.follow.id, JSON.stringify(j.follow))
  const exam = await s.until({ id: j.follow.id }, 'review')
  assert.equal(exam.parentId, j.id)
  assert.equal(exam.source.versionId, 'V3')
  assert.equal(exam.draft.questions.length, 10)
  assert.equal(j.draft.pages.length, 6)
  assert.equal(s.count, 1)
  assert.equal(s.calls.length, 2)
  s.restart()
  await s.send(goal, rpc)
  assert.equal(s.calls.length, 2)
  await s.approve(exam)
  await s.until(exam, 'completed')
  assert.equal(s.count, 2)
})
test('未命中资料、题数超限、无法取得指定版本不冒充交付', async (t) => {
  const s = await fixture(t)
  assert.match((await s.send('做 3 页课件再出 20 道题')).error, /16/)
  s.host.wttKnowledgeV1.search = () => []
  const job = await s.send('查知识库，按手册做 3 页课件，再出 5 道题')
  const fail = await s.until(job, 'failed')
  assert.match(fail.error, /命中/)
  assert.equal(s.count, 0)
  assert.equal(s.calls.length, 0)
})
test('暂停在当前步骤之后生效，其他会话不可恢复，继续只创建一份成果', async (t) => {
  const s = await fixture(t)
  s.wait = Promise.withResolvers()
  const { id } = await s.send(commission)
  await sleep()
  await s.api('pause', { id })
  s.wait.resolve()
  await sleep()
  assert.equal(s.count, 0)
  assert.equal((await s.api('job', { id })).phase, 'generating')
  await assert.rejects(s.api('resume', { sessionId: 'b', id }), /找不到/)
  await s.api('resume', { id })
  await s.until({ id }, 'completed')
  assert.equal(s.count, 1)
})
test('知识库要求不可绕过，切换项目后命题不沿用旧授权', async (t) => {
  const s = await fixture(t)
  s.afterWrite = async () =>
    s.api('space.permission', { revision: 1, readOnly: true, confirmed: true })
  const parent = await s.send(
    '查知识库，按会议手册做 3 页课件，再出 5 道题',
    randomUUID(),
    'user',
    'a',
    1,
  )
  const j = await s.until(parent, 'completed')
  assert.equal(j.follow.id, undefined)
  assert.match(j.follow.error, /授权/)
  assert.equal(s.calls.length, 1)
  assert.equal(s.count, 1)
})
test('周报只读取授权且选定的行情，指定其他代码时不得静默替代', async (t) => {
  const s = await fixture(t)
  s.host.wttStockV1 = {
    api: 1,
    id: 'wtt-wanalysis',
    quote: (args) => ({
      ...args,
      snapshotId: 's1',
      asOf: '2026-01-06',
      bars: [{ date: '2026-01-06', open: 1, high: 1, low: 1, close: 1 }],
    }),
  }
  const args = { symbol: '000001', databaseId: 'local', period: 'daily' }
  await s.api('bind', { selection: { revision: 1, stock: args } })
  assert.match((await s.send('按行情写一份周报')).error, /未获准/)
  const writer = baseProfile('writer')
  await s.api('saveProfile', { profile: { ...writer, rights: [...writer.rights, 'quote'] } })
  assert.match((await s.send('按 600000 行情写一份周报')).error, /不符/)
  const report = await s.until(await s.send('按 000001 行情写一份周报，先预览'), 'review')
  assert.equal(report.market.snapshotId, 's1')
  assert.ok(s.calls.at(-1).sources.some((r) => r.id === 'S1'))
  assert.equal(s.count, 0)
})

test('桌面委托按会话补全、并发去重、重启只回读，完成须有真实版本', async (t) => {
  const s = await fixture(t)
  fakePlanner(s)
  s.routing = 'clarify'
  const first = await s.send('帮我写剧本，放到画布', undefined, 'user', 'a', 1)
  assert.equal(first.error, '补充主题')
  assert.equal(await s.send('角色是柴犬', undefined, 'user', 'b', 2), undefined)
  s.routing = 'delegate'
  const rpc = randomUUID()
  const go = () => s.send('角色是柴犬', rpc, 'user', 'a', 2)
  const [a, b] = await Promise.all([go(), go()])
  assert.equal(a.id, b.id)
  await sleep()
  assert.match(s.planned, /帮我写剧本[\s\S]*柴犬/)
  assert.equal(s.submitted, 1)
  assert.equal(s.allowed(a.id, 'D'), false)
  s.restart()
  await go()
  assert.equal(s.submitted, 1)
  await s.api('pause', { id: a.id })
  assert.equal(s.live.state, 'paused')
  await s.api('resume', { id: a.id })
  assert.equal(s.live.state, 'running')
  s.live.state = 'done'
  s.live.steps = [
    { title: '剧本', state: 'done', outputs: [{ cardId: 'x', versionId: 'a', number: 1 }] },
  ]
  assert.equal((await s.until(a, 'completed')).project.steps[0].outputs[0].number, 1)
  assert.equal(s.allowed(a.id, 'C'), false)
})
test('委托执行中的权限收窄阻止下一步骤，停止仍可执行', async (t) => {
  const s = await fixture(t)
  fakePlanner(s)
  const { id } = await s.send('帮我写柴犬脚本，放到画布', undefined, 'user', 'a', 1)
  await sleep()
  assert.equal(s.allowed(id, 'C'), true)
  await s.api('space.permission', { revision: 1, readOnly: true, confirmed: true })
  assert.equal(s.allowed(id, 'C'), false)
  await assert.rejects(s.api('resume', { id }))
  await s.api('cancel', { id })
  assert.equal(s.live.state, 'stopped')
})
test('只预览不写入，桥未接通不转为成功', async (t) => {
  const s = await fixture(t)
  fakePlanner(s)
  const preview = await s.until(
    await s.send('帮我写柴犬脚本，先预览，放到画布', undefined, 'user', 'a', 1),
  )
  assert.equal(preview.project.canApprove, false)
  await assert.rejects(s.approve(preview), /仅预览/)
  assert.equal(s.submitted, 0)
  delete s.host.wttCanvasV1.delegate
  const failed = await s.until(
    await s.send('帮我写柴犬脚本，放到画布', undefined, 'user', 'a', 2),
    'failed',
  )
  assert.match(failed.error, /更新并启用/)
})

test('总助手能选择已授权的自建创作机器人，拒绝伪造的角色', async (t) => {
  const s = await fixture(t)
  fakePlanner(s)
  const custom = await s.api('saveProfile', {
    profile: {
      ...baseProfile('custom'),
      name: '反转短剧编审',
      mission: '审稿',
      rights: ['writeText'],
    },
  })
  s.writerId = custom.id
  const row = await s.send('写一条讲师的反转短剧，放到画布', undefined, 'user', 'a', 1)
  await sleep()
  assert.equal((await s.api('job', { id: row.id })).project.lead, custom.name)
  s.writerId = 'forged'
  const invalid = await s.send('帮我写剧本，放到画布', undefined, 'user', 'a', 2)
  assert.match(invalid.error, /不可用/)
  assert.equal(s.submitted, 1)
})
test('明确要求画布时在卡片里选项目，原工作区变化使旧卡失效', async (t) => {
  const s = await fixture(t)
  fakePlanner(s)
  await s.api('space.select', { projectId: '', revision: 1 })
  const row = await s.send('帮我写柴犬脚本，放到画布', undefined, 'user', 'a', 1)
  assert.deepEqual(row.project.projects, [{ id: 'P', name: '项目' }])
  assert.equal(s.submitted, 0)
  await s.api('bind', { selection: { canvas: { projectId: 'P', canvasId: 'C' }, revision: 2 } })
  await assert.rejects(
    s.api('project.canvas', {
      id: row.id,
      revision: row.revision,
      confirmed: true,
      projectId: 'P',
    }),
    /变化|更新/,
  )
  const job = await s.send('帮我写柴犬脚本，放到画布', undefined, 'user', 'a', 2)
  await sleep()
  assert.equal(s.allowed(job.id, 'C'), true)
  await s.api('bind', { selection: { canvas: { projectId: 'P', canvasId: 'D' }, revision: 3 } })
  assert.equal(s.allowed(job.id, 'C'), false)
})

test('命题接续使用命题助手固定模型，超长技能不覆盖题库原指令，也不阻止出题', async (t) => {
  const s = await fixture(t)
  const examModel = { provider: 'local', model: 'quiz' }
  s.host.modelController = {
    catalog: () => ({
      groups: [{ id: 'local', models: [{ id: 'quiz' }] }],
      routableProviders: ['local'],
    }),
  }
  s.host.wttKnowledgeV1.memories = () => []
  await s.api('saveProfile', { profile: { ...s.profile, libraries: [] } })
  const entry = {
    name: 'test-quiz',
    path: '/isolated/test-quiz/SKILL.md',
    invocation: { modelInvocable: true, userInvocable: true },
  }
  s.host.skills = { list: () => [entry], get: () => ({ ...entry, content: '题'.repeat(3000) }) }
  const item = (await s.api('skills')).items[0]
  await s.api('saveProfile', {
    profile: { ...baseProfile('exam'), model: examModel, skills: [item.id] },
  })
  const preview = s.host.wttExamV1.preview
  let call
  s.host.wttExamV1.preview = (args) => {
    call = args
    return preview(args)
  }
  const parent = await s.send('做 3 页课件，再出 5 道题', randomUUID(), 'user', 'a', 1)
  await s.until(parent, 'completed')
  await sleep()
  const job = await s.api('job', { id: parent.id })
  assert.ok(job.follow.id, JSON.stringify(job.follow))
  const child = await s.until({ id: job.follow.id })
  assert.deepEqual(call.selection, examModel)
  assert.ok(call.mission.includes('逐页命题'))
  assert.match(child.skillIssue, /1200/)
  assert.deepEqual(child.skippedSkills, ['test-quiz'])
  assert.equal(child.draft.questions.length, 5)
})

async function groupFixture(t, members = ['xiaowa', 'writer']) {
  const s = await fixture(t)
  fakePlanner(s)
  s.db
    .prepare("INSERT INTO bot_room VALUES('b','group','编剧组','xiaowa',?,1)")
    .run(JSON.stringify(members))
  const group = { type: 'group', owner: 'xiaowa', members, revision: 1 }
  const call = (action, p = {}) => s.api(action, { sessionId: 'b', ...p })
  const roster = [chief, ...(await call('context')).profiles]
  s.host.wttCanvasV1.canvases = () => [{ id: 'C', title: '课程' }]
  await call('bind', { selection: { revision: 0, canvas: { projectId: 'P', canvasId: 'C' } } })
  await call('bind', { selection: { revision: 1, canvas: null } })
  const send = (text, extra = {}) =>
    call('team.send', {
      text,
      signature: planTurn(group, roster, text, extra.collaborate).signature,
      turn: randomUUID(),
      ...extra,
    })
  const done = async () => {
    for (let i = 0; i < 120; i++) {
      await sleep()
      const h = await call('team.history')
      if (!h.active) return h.items
    }
    throw Error('群聊未结束')
  }
  return { s, call, send, done }
}
test('群聊派单只取本群用户题材，唯一画布自动选择，刷新和重复发送不重做', async (t) => {
  const { s, call, send, done } = await groupFixture(t)
  s.db
    .prepare(
      "INSERT INTO bot_post(session,turn,bot,name,stage,created,status,data) VALUES('b','old','user','我','user',?,'done',?)",
    )
    .run(
      Date.now(),
      JSON.stringify({
        text: '园丁和橘猫的 12 秒短剧。使用技能，创作 6 条反转故事，每条最长 18 秒。不要发布。',
      }),
    )
  const text = '剧本由创作助手中心来重新生成，按之前的主题写。配图以后再做，竖屏。'
  const turn = randomUUID()
  assert.ok((await send(text, { turn })).work)
  await send(text, { turn })
  const h = await done()
  assert.ok(h.at(-1).jobId, JSON.stringify(h.at(-1)))
  await sleep()
  assert.equal(s.submitted, 1)
  assert.match(s.planned, /12 秒短剧/)
  assert.match(s.planned, /6 条反转故事/)
  assert.match(s.planned, /最长 18 秒/)
  assert.doesNotMatch(s.planned, /发布|使用技能/)
  assert.deepEqual(
    s.calls[0].writers.map((b) => b.id),
    ['writer'],
  )
  assert.equal((await call('context')).binding.canvas.canvasId, 'C')
  s.restart()
  await send(text, { turn })
  assert.equal((await call('jobs')).length, 1)
  assert.equal(s.submitted, 1)
})
test('群外邀请、多个画布均须选择，旧绑定与未经确认的请求不派发', async (t) => {
  const { s, call, send, done } = await groupFixture(t, ['xiaowa', 'reader'])
  s.host.wttCanvasV1.canvases = () => [
    { id: 'C', title: '课程' },
    { id: 'D', title: '短剧' },
  ]
  const text = '@创作助手 写园丁和橘猫的短剧剧本，放到画布'
  const turn = randomUUID()
  const { ask } = await send(text, { turn })
  assert.deepEqual(ask.names, ['创作助手'])
  const { ask: boards } = await send(text, { turn, choice: ask })
  assert.equal(boards.boards.length, 2)
  assert.equal((await done()).length, 0)
  assert.equal(s.calls.length, 0)
  await assert.rejects(
    send(text, { turn, choice: { ...boards, revision: 9, canvasId: 'D' } }),
    /项目选择/,
  )
  await send(text, { turn, choice: { ...boards, canvasId: 'D' } })
  await done()
  assert.equal(s.submitted, 1)
  assert.equal((await call('context')).binding.canvas.canvasId, 'D')
})
test('群聊仅预览不写入，拒绝中途变更的群成员', async (t) => {
  const { s, call, send, done } = await groupFixture(t)
  await send('@创作助手 写柴犬短剧剧本，先给我看预览')
  await done()
  const j = (await call('jobs'))[0]
  assert.equal(j.phase, 'review')
  assert.equal(s.submitted, 0)
  s.db.exec("UPDATE bot_room SET revision=revision+1 WHERE session='b'")
  assert.match((await call('job', { id: j.id })).blocked, /群成员/)
})
test('群主澄清后补充题材沿用创作助手，群外邀请取消时未发出请求', async (t) => {
  const { s, send, call, done } = await groupFixture(t)
  const guest = await send('@资料助手 请补充')
  assert.ok(guest.ask)
  assert.equal(s.calls.length, 0)
  assert.equal((await done()).length, 0)
  s.routing = 'clarify'
  await send('@创作助手 帮我写剧本')
  assert.equal((await done()).at(-1).text, '补充主题')
  assert.equal((await call('jobs')).length, 0)
  s.routing = 'delegate'
  await send('角色设定：园丁和橘猫。时长 12 秒')
  const result = await done()
  for (let i = 0; i < 20 && !s.submitted; i++) await sleep()
  assert.equal(s.submitted, 1, JSON.stringify([result, await call('jobs')]))
  assert.match(s.planned, /写剧本[\s\S]*橘猫/)
})
test('群内选题、大纲、课件接力使用限定的创作者和真实交付回执', async (t) => {
  const { s, send, call, done } = await groupFixture(t, ['xiaowa', 'writer', 'lesson'])
  await send(commission)
  await done()
  for (let i = 0; i < 20; i++) await sleep()
  const [j] = await call('jobs')
  assert.ok(j)
  assert.equal(j.phase, 'completed', JSON.stringify(j))
  assert.equal(j.botId, 'lesson')
  assert.equal(s.count, 1)
  assert.deepEqual(
    j.stages.map((row) => row.name),
    ['创作助手', '创作助手'],
  )
  assert.equal(j.number, 3)
})

function previousRound(s, text, reply, extra = {}) {
  const add = s.db.prepare(
    "INSERT INTO bot_post(session,turn,bot,name,stage,created,status,data) VALUES('b',?,?,?,?,?,'done',?)",
  )
  const turn = randomUUID()
  add.run(turn, 'user', '我', 'user', Date.now(), JSON.stringify({ text, ...extra }))
  add.run(turn, 'xiaowa', '小瓦', 'answer', Date.now(), JSON.stringify({ text: reply }))
}

test('旧群主交接后确认或纠正错字，创作助手只接一次，模型自行推断不能改变用户设定', async (t) => {
  for (const confirm of ['继续', '确认', '确认，不是却认', '接着']) {
    const { s, send, done, call } = await groupFixture(t)
    previousRound(s, '主角是园丁和一只能说话的橘猫。6 条反转故事，每条最长 18 秒。', '收到')
    previousRound(
      s,
      '剧本由创作助手中心根据我的需求重新生成。格式是竖屏。',
      '分工如下。\n**@创作助手** 请接手：让橘猫失声，另外生成资产卡。',
    )
    if (confirm.includes('不是') || confirm === '接着') {
      previousRound(s, '继续', '@创作助手 请开始')
      previousRound(s, '却认', '是否让橘猫失声？')
      if (confirm === '接着') previousRound(s, '确认，不是却认', '@创作助手 请按新要求生成剧本')
    }
    assert.equal((await send(confirm)).work, true)
    assert.ok((await done()).at(-1).jobId)
    await sleep()
    assert.equal(s.submitted, 1)
    assert.match(s.planned, /能说话的橘猫/)
    assert.match(s.planned, /6 条反转故事/)
    assert.match(s.planned, /竖屏/)
    assert.doesNotMatch(s.planned, /失声|资产卡|却认/)
    assert.deepEqual(
      s.calls[0].writers.map((b) => b.id),
      ['writer'],
    )
    s.restart()
    await send('确认')
    await done()
    assert.equal((await call('jobs')).length, 1)
    assert.equal(s.submitted, 1)
  }
})
test('群主当轮实际点名，立即交接，且不会执行回复附带的新任务', async (t) => {
  const { s, send, done } = await groupFixture(t)
  s.reply = '@创作助手 请接手，额外生成资产卡'
  await send('请安排团队写一份橘猫短剧剧本')
  const posts = await done()
  assert.ok(
    posts.some((p) => p.stage === 'handoff' && p.text.includes('@创作助手')),
    JSON.stringify(posts),
  )
  assert.ok(posts.at(-1).jobId)
  assert.equal(s.submitted, 1)
  assert.doesNotMatch(s.planned, /额外生成/)
  assert.doesNotMatch(JSON.stringify(posts), /额外生成/)
})
test('先等用户确认，多个画布只问一次，选中后续办', async (t) => {
  const { s, send, done, call } = await groupFixture(t)
  s.host.wttCanvasV1.canvases = () => [
    { id: 'C', title: '课程' },
    { id: 'D', title: '短剧' },
  ]
  await send('等我确认后再让创作助手写橘猫短剧剧本')
  assert.match((await done()).at(-1).text, /等你确认/)
  assert.equal(s.calls.length, 0)
  const turn = randomUUID()
  const { ask } = await send('确认', { turn })
  assert.equal(ask.boards.length, 2)
  await send('确认', { turn, choice: { ...ask, canvasId: 'D' } })
  await done()
  assert.equal(s.submitted, 1)
  assert.equal((await call('context')).binding.canvas.canvasId, 'D')
})
test('模型自行点名、取消、引用、跨渠道、过期、变更绑定后确认均不建单', async (t) => {
  const { s, send, done, call } = await groupFixture(t)
  s.reply = '@创作助手 请接手写一份剧本'
  await send('今天天气如何？')
  await done()
  await send('确认')
  await done()
  const req = '请安排写一份橘猫短剧剧本'
  for (const change of ['取消', '谢谢', '渠道', '引用', '过期', '变更']) {
    previousRound(
      s,
      req,
      s.reply,
      change === '渠道'
        ? { channel: 'wx' }
        : change === '引用'
          ? { quote: 10 }
          : change === '变更'
            ? { scope: { room: 1, revision: 99 } }
            : {},
    )
    if (change === '取消' || change === '谢谢') previousRound(s, change, s.reply)
    if (change === '过期') s.db.exec('UPDATE bot_post SET created=1')
    await send('继续')
    await done()
    assert.equal((await call('jobs')).length, 0, change)
  }
  assert.equal(s.submitted, 0)
})

test('群主邀请群内成员在本轮回答，成员不会递归邀请或写入', async (t) => {
  const { s, send, done } = await groupFixture(t)
  s.reply = '@创作助手 请回答这个问题'
  await send('请找一位成员给建议')
  const posts = await done()
  assert.deepEqual(
    posts.map((p) => p.bot),
    ['user', 'xiaowa', 'writer'],
  )
  assert.equal(s.submitted, 0)
})

test('旧版群主点名群外创作助手，确认后仍需明确邀请且不能带走旧题材', async (t) => {
  const { s, send, done } = await groupFixture(t, ['xiaowa', 'reader'])
  previousRound(s, '主角是一只橘猫', '知道了')
  previousRound(s, '根据之前的要求写竖屏剧本', '@创作助手 请接手')
  const turn = randomUUID()
  const { ask } = await send('继续', { turn })
  assert.deepEqual(ask.names, ['创作助手'])
  assert.equal(s.calls.length, 0)
  await send('继续', { turn, choice: ask })
  await done()
  assert.equal(s.submitted, 1)
  assert.doesNotMatch(s.planned, /橘猫/)
})

test('A15 A17 登记失败整体回滚，迁移两次不激活旧记录', async (t) => {
  const { s, call, send, done } = await groupFixture(t)
  s.db.exec(
    "CREATE TRIGGER fail_attach BEFORE INSERT ON bot_execution BEGIN SELECT RAISE(ABORT,'fixture write failed'); END",
  )
  await send('写一份柴犬短剧剧本')
  const history = await done()
  assert.match(history.at(-1).text, /未派单.*fixture write failed/)
  for (const table of ['bot_job', 'bot_transition', 'bot_origin', 'bot_outbox'])
    assert.equal(s.db.prepare('SELECT count(*) n FROM ' + table).get().n, 0)
  assert.equal(s.submitted, 0)
  s.db.exec('DROP TRIGGER fail_attach')
  s.restart()
  s.restart()
  assert.equal((await call('jobs')).length, 0)
  assert.equal((await done()).length, history.length)
  assert.equal(s.db.prepare('PRAGMA integrity_check').get().integrity_check, 'ok')
})
test('A16 A17 重入与另做，来源唯一且只有接收成功才有执行端', async (t) => {
  for (let n = 0; n < 10; n++) {
    const s = await fixture(t)
    fakePlanner(s)
    const rpc = randomUUID()
    const run = () => s.send('请写一条小狗短剧剧本，放到画布', rpc, 'user', 'a', 1)
    const [first, next] = await Promise.all([run(), run()])
    await sleep()
    assert.equal(first.id, next.id)
    s.restart()
    assert.equal((await run()).id, first.id)
    const log = () =>
      s.db
        .prepare('SELECT state FROM bot_transition WHERE job=? ORDER BY revision')
        .all(first.id)
        .map((r) => r.state)
    assert.deepEqual(log(), ['registered', 'planning', 'ready', 'submitted', 'accepted'])
    await s.api('job', { id: first.id })
    assert.equal(log().filter((x) => x === 'accepted').length, 1)
    const another = await s.send('请另写一版小狗短剧剧本，放到画布', randomUUID(), 'user', 'a', 2)
    await sleep()
    assert.notEqual(first.id, another.id)
    assert.equal(s.submitted, 2)
    assert.equal(s.db.prepare('SELECT count(*) n FROM bot_origin').get().n, 2)
  }
})
test('A14 A17 工作台忙、拒收、回执不明分开处理。只有可证明未接收的才允许提交原计划', async (t) => {
  for (const known of [true, false]) {
    const s = await fixture(t)
    fakePlanner(s)
    const api = s.host.wttCanvasV1.delegate
    const submit = api.submit
    api.protocol = 2
    api.unclaimed = () => known
    api.submit = () => {
      throw Error(known ? '工作台忙' : '执行端拒绝')
    }
    const job = await s.until(
      await s.send('帮我写柴犬短剧剧本，放到画布', undefined, 'user', 'a', 1),
      'failed',
    )
    assert.match(job.error, /工作台忙|执行端拒绝/)
    assert.ok(!job.project.state)
    assert.equal(job.project.canResubmit, known)
    assert.equal(s.submitted, 0)
    api.submit = submit
    const again = () =>
      s.api('project.resubmit', { id: job.id, revision: job.revision, confirmed: true })
    if (!known) {
      await assert.rejects(again)
      continue
    }
    await again()
    await sleep()
    assert.equal(s.submitted, 1)
    assert.equal(s.calls.length, 1)
  }
})
test('A18 画布问题跨重启恢复，重复消费不派两次，没有画布可回到工作台', async (t) => {
  const { s, send, call, done } = await groupFixture(t)
  const canvas = s.host.wttCanvasV1
  canvas.canvases = () => []
  const { ask: empty } = await send('请写一份小狗剧本')
  assert.ok(empty.empty)
  canvas.canvases = () => [
    { id: 'D', title: '长标题画布' },
    { id: 'C', title: '课程' },
  ]
  const { ask } = await call('team.answer', { questionId: empty.questionId, confirmed: true })
  assert.equal(ask.boards.length, 2)
  s.restart()
  const inbox = await call('team.history')
  assert.equal(inbox.pending[0].questionId, ask.questionId)
  const answer = () =>
    call('team.answer', { questionId: ask.questionId, confirmed: true, canvasId: 'D' })
  await answer()
  await assert.rejects(answer, /已处理/)
  await done()
  assert.equal(s.submitted, 1)
  const [job] = await call('jobs')
  assert.equal((await call('job', { id: job.id })).target.canvasId, 'D')
  assert.equal((await call('team.history')).pending.length, 0)
})
test('A19 多个问题必须指明，撤权、跨会话、过期及取消后拒绝消费', async (t) => {
  const { s, send, call, done } = await groupFixture(t)
  for (const name of ['橘猫', '小狗']) {
    await send('等我确认后再写' + name + '短剧剧本')
    await done()
  }
  const questions = (await call('team.history')).pending
  assert.equal(questions.length, 2)
  await assert.rejects(send('确认'), /多项/)
  const q = { confirmed: true, questionId: questions[0].questionId }
  await assert.rejects(s.api('team.answer', q))
  await call('team.answer', { ...q, cancel: true })
  await assert.rejects(call('team.answer', q), /已处理/)
  s.db.exec('UPDATE bot_question SET expires=1')
  await assert.rejects(call('team.answer', { ...q, questionId: questions[1].questionId }), /过期/)
  await send('等我确认后再写一份短剧剧本')
  await done()
  const last = (await call('team.history')).pending[0]
  s.db.exec('UPDATE bot_room SET revision=revision+1')
  await assert.rejects(call('team.answer', { ...q, questionId: last.questionId }), /变化/)
  assert.equal(s.submitted, 0)
})
test('A21 四处中断各十次，恢复只查编号，未投递的仅做一次', async (t) => {
  for (let n = 0; n < 10; n++) {
    for (const point of ['registered', 'submitted', 'received', 'written']) {
      const s = await fixture(t)
      fakePlanner(s)
      if (point === 'written') {
        const draft = await s.until(await s.start())
        s.afterWrite = () => s.restart()
        await s.approve(draft)
        await s.until(draft, 'completed')
        assert.equal(s.count, 1)
        assert.equal(s.calls.length, 1)
        continue
      }
      const api = s.host.wttCanvasV1.delegate
      const submit = api.submit
      let crash
      if (point === 'registered') {
        // 还未请求规划模型，先保留登记态，关掉原执行器。
        const original = api.prepare
        api.prepare = async (...args) => {
          await crash.promise
          return original(...args)
        }
        crash = Promise.withResolvers()
      } else if (point === 'submitted') {
        api.submit = async (...args) => {
          const result = await submit(...args)
          s.restart()
          return result
        }
      }
      const created = await s.send('写一份橘猫短剧剧本，放到画布', randomUUID(), 'user', 'a', 1)
      await sleep()
      if (point === 'registered') {
        const id = created.id
        s.db.prepare("UPDATE bot_outbox SET state='registered' WHERE job=?").run(id)
        s.restart()
        crash.resolve()
      }
      await sleep()
      assert.equal(s.submitted, 1, point)
      s.live.state = 'done'
      s.live.steps = [
        { title: '剧本', state: 'done', outputs: [{ cardId: 'card', versionId: 'v1', number: 1 }] },
      ]
      if (point === 'received') s.restart()
      const result = await s.until(created, 'completed')
      assert.equal(result.project.steps[0].outputs[0].versionId, 'v1')
      assert.equal(s.submitted, 1)
      assert.equal(
        s.db.prepare("SELECT count(*) n FROM bot_transition WHERE state='delivered'").get().n,
        1,
      )
    }
  }
})

test('A18 主对话多画布按本次委托选择，零画布新建后可刷新，重开和双击均不重复派单', async (t) => {
  for (const quantity of [0, 1, 2]) {
    const s = await fixture(t)
    fakePlanner(s)
    let boards = [
      { id: 'C', title: '课程' },
      { id: 'D', title: '剧本' },
    ].slice(0, quantity)
    s.host.wttCanvasV1.canvases = () => boards
    await s.api('bind', { selection: { revision: 1, canvas: null } })
    let job = await s.send('帮我写一个柴犬短剧剧本，放到画布', randomUUID(), 'user', 'a', 2)
    if (quantity !== 1) {
      assert.equal(job.phase, 'review', JSON.stringify(job))
      assert.equal(job.project.boards.length, quantity)
      assert.equal(s.submitted, 0)
      s.restart()
      const action = (canvasId) =>
        s.api('project.canvas', { id: job.id, revision: job.revision, confirmed: true, canvasId })
      if (!quantity) {
        await assert.rejects(action(), /创建画布/)
        boards = [{ id: 'D', title: '新增' }]
        job = await action()
        assert.equal(job.phase, 'generating')
      } else {
        await assert.rejects(action('F'), /移除/)
        const result = await Promise.allSettled([action('D'), action('D')])
        assert.equal(result.filter((r) => r.status === 'fulfilled').length, 1)
      }
    }
    await sleep()
    const now = await s.api('job', { id: job.id })
    assert.equal(now.target.canvasId, quantity === 1 ? 'C' : 'D')
    assert.equal(s.submitted, 1)
    assert.equal(s.db.prepare("SELECT count(*) n FROM bot_question WHERE state='open'").get().n, 0)
  }
})
test('A35 实际交付链转交大纲、独立评审、只修订被退回的大纲并再审，必需结论缺失时停止', async (t) => {
  for (const answer of ['revise', 'absent', 'loop']) {
    const s = await fixture(t)
    const add = (name) =>
      s.api('saveProfile', {
        profile: { ...baseProfile('custom'), name, mission: name, rights: ['writeText'] },
      })
    const worker = await add('大纲设计')
    const reviewer = await add('评审助手')
    let reviews = 0
    s.result = ({ assignment: a }) => {
      if (a?.step === '选题') return { suggest: { step: '大纲', id: worker.id } }
      if (a?.reviewOf && answer !== 'absent') {
        reviews++
        return {
          review: {
            action: reviews === 1 || answer === 'loop' ? 'revise' : 'accept',
            step: a.reviewOf,
            reason: '核对章节覆盖',
          },
        }
      }
    }
    const started = await s.send('先选题，再做大纲，然后评审，最后制作3页PPT，面向新人讲会议技巧。')
    const delivered = answer === 'revise'
    const j = await s.until(started, delivered ? 'completed' : 'failed')
    assert.equal(s.count, delivered ? 1 : 0)
    if (!delivered) {
      assert.match(j.error, answer === 'loop' ? /预算/ : /评审未明确/)
      continue
    }
    const assignments = s.calls.flatMap((c) => (c.assignment ? [c.assignment] : []))
    assert.deepEqual(
      assignments.map((a) => a.step),
      ['选题', '大纲', '评审', '大纲', '评审', '制作可编辑课件'],
    )
    assert.equal(assignments[3].feedback.reason, '核对章节覆盖')
    assert.equal(assignments.at(-1).previous.length, 3)
    const [first, outline, review] = s.db
      .prepare("SELECT * FROM bot_execution WHERE step<>'root' ORDER BY step")
      .all()
    assert.equal(outline.parent, first.step)
    assert.equal(JSON.parse(outline.person).id, worker.id)
    assert.equal(JSON.parse(review.person).id, reviewer.id)
    assert.deepEqual([first.attempt, outline.attempt, review.attempt], [1, 2, 2])
  }
})

test('A22 停止后同一任务的迟到版本只核对一次，重启和重复回报不能唤醒下一步', async (t) => {
  const s = await fixture(t)
  fakePlanner(s)
  const { id } = await s.send('帮我写柴犬脚本，放到画布', undefined, 'user', 'a', 1)
  await sleep()
  await s.api('cancel', { id })
  const late = { cardId: 'card1', versionId: 'late-1', number: 1 }
  const live = s.live
  live.steps[0].outputs.push(late, late)
  live.state = 'done'
  s.live = { ...live, id: randomUUID() }
  const before = await s.api('job', { id })
  assert.equal(before.project.steps[0].outputs.length, 0)
  s.live = live
  s.restart()
  const after = await s.api('job', { id })
  assert.equal(after.phase, 'cancelled')
  assert.match(after.step, /迟到版本/)
  assert.deepEqual(after.project.steps[0].outputs, [late])
  assert.equal(after.project.state, 'stopped')
  assert.equal((await s.api('job', { id })).revision, after.revision)
  await assert.rejects(s.api('resume', { id }))
  assert.equal(s.allowed(id, 'C'), false)
  assert.equal(s.submitted, 1)
  assert.equal(s.db.prepare('SELECT state FROM bot_outbox WHERE job=?').get(id).state, 'cancelled')
})

test('A17 A22 未知状态和错误任务编号一律待核对，恢复查询只读原任务', async (t) => {
  for (const mode of ['bad-state', 'bad-id', 'timeout']) {
    const s = await fixture(t)
    fakePlanner(s)
    const { id } = await s.send('请写一条小狗短剧剧本，放到画布', undefined, 'user', 'a', 1)
    await sleep()
    const api = s.host.wttCanvasV1.delegate
    api.status = () =>
      mode === 'timeout'
        ? null
        : mode === 'bad-id'
          ? { ...s.live, id: randomUUID() }
          : { ...s.live, state: 'mismatch' }
    const job = await s.api('job', { id })
    assert.equal(job.phase, 'failed')
    assert.match(job.step, /待核对/)
    assert.equal(job.project.code, 'RECEIPT_UNKNOWN')
    api.status = () => s.live
    const result = await s.api('project.check', { id, revision: job.revision, confirmed: true })
    assert.equal(result.phase, 'generating')
    assert.equal(s.submitted, 1)
  }
})

test('普通对话中群主编号点名，按原消息接话一次，清旧被拦截且提供另做新版', async (t) => {
  const { s, send, done, call } = await groupFixture(t)
  const turn = randomUUID()
  const text = '角色就是培训讲师和他的柴犬助理'
  s.reply = '2. 下一节点：@创作助手 先**清除画布上的旧成果**，再做新版剧本。'
  await send(text, { turn })
  const posts = await done()
  assert.deepEqual(
    posts.map((p) => p.bot),
    ['user', 'xiaowa', 'writer'],
  )
  assert.equal(posts[2].stage, 'contribute')
  assert.equal(posts[2].newVersion, 'writer')
  assert.equal(s.calls[1].speaker.id, 'writer')
  assert.equal(s.calls[1].question, text)
  assert.equal(s.calls[1].brief.name, '小瓦')
  await send(text, { turn })
  await done()
  assert.equal(s.calls.length, 2)
  s.restart()
  assert.equal((await call('team.history')).items.at(-1).newVersion, 'writer')
  assert.deepEqual(await call('jobs'), [])
  assert.equal(s.submitted, 0)
})
test('普通群主点名可接力多人，禁止成员套娃、取消后接力和跨群调用', async (t) => {
  const { s, send, done } = await groupFixture(t, ['xiaowa', 'writer', 'lesson'])
  s.reply = '1. @创作助手 先写开场。\n2、@课件设计师 负责结构。\n3. @创作助手 请补充。'
  await send('开场还不够清楚')
  assert.deepEqual(
    (await done()).map((p) => p.bot),
    ['user', 'xiaowa', 'writer', 'lesson'],
  )
  for (const msg of ['先别做了', '取消', '请不要让其他人参与', '只让小瓦回答']) {
    await send(msg)
    await done()
  }
  assert.equal(s.calls.filter((c) => c.stage === 'contribute').length, 2)
  s.reply = '@命题助手 请接手'
  await send('这套题太简单了')
  assert.match((await done()).at(-1).text, /群外/)
  assert.equal(s.calls.filter((c) => c.stage === 'contribute').length, 2)
  assert.equal(s.submitted, 0)
})
test('清除再写不能当成普通写稿。旧版历史点名仅提供选择，不重发', async (t) => {
  const { s, send, done, call } = await groupFixture(t)
  previousRound(s, '角色是讲师和柴犬', '2. 下一节点：@创作助手 先清除旧稿，再生成剧本。', {
    scope: { room: 1, revision: 2 },
  })
  assert.equal((await call('team.history')).items.at(-1).newVersion, 'writer')
  assert.equal(s.calls.length, 0)
  s.reply = '@创作助手 请按新设定重新创作'
  await send('先清除旧稿，再写10条剧本')
  assert.equal((await done()).at(-1).newVersion, 'writer')
  assert.equal(s.submitted, 0)
  await send('@创作助手 保留旧版，按之前的要求重新创作10条短剧剧本，交付到画布。')
  assert.ok((await done()).at(-1).jobId)
  assert.equal(s.submitted, 1)
  assert.doesNotMatch(s.planned, /清除旧稿/)
})

test('普通群口语委托无需开关，实际派给创作助手；研讨后再派单，重发不重复', async (t) => {
  for (const collaborate of [undefined, true]) {
    const { s, call, send, done } = await groupFixture(t)
    const turn = randomUUID()
    const goal = '给我来一版园丁和橘猫的竖屏短剧剧本'
    s.reply = '@创作助手 请接手，额外做一组资产卡'
    await send(goal, { collaborate, turn })
    const h = await done()
    assert.deepEqual(
      h.map((r) => r.stage),
      collaborate ? ['user', 'plan', 'contribute', 'summary', 'answer'] : ['user', 'answer'],
    )
    assert.ok(h.at(-1).jobId, JSON.stringify(h.at(-1)))
    assert.equal(s.calls.at(-1).task, 'wtt-orchestrate')
    assert.match(s.planned, /园丁和橘猫/)
    assert.doesNotMatch(s.planned, /资产卡/)
    await send(goal, { collaborate, turn })
    assert.equal((await call('jobs')).length, 1)
    assert.equal(s.submitted, 1)
  }
})
test('研讨成功后交付，只有讨论或研讨失败时不写入', async (t) => {
  const { s, call, send, done } = await groupFixture(t)
  await send('只研讨怎么写橘猫剧本', { collaborate: true })
  assert.equal((await done()).at(-1).stage, 'summary')
  assert.equal(s.submitted, 0)
  await send('先研讨，再写橘猫短剧剧本')
  const h = await done()
  assert.deepEqual(
    h.slice(-4).map((r) => r.stage),
    ['plan', 'contribute', 'summary', 'answer'],
  )
  assert.ok(h.at(-1).jobId)
  s.onPrepare = () => {
    throw Error('成员离线')
  }
  await send('请写柴犬短剧剧本', { collaborate: true })
  assert.match((await done()).at(-1).text, /研讨未完成.*尚未派单/)
  assert.equal((await call('jobs')).length, 1)
})
test('按刚说的继续只接未履约委托，允许群主后有署名接话，成员原文不作授权', async (t) => {
  const { s, send, done } = await groupFixture(t)
  previousRound(s, '写园丁和橘猫的短剧剧本', '@创作助手 请接手')
  s.db
    .prepare(
      "INSERT INTO bot_post(session,turn,bot,name,stage,created,status,data) SELECT session,turn,'writer','创作助手','contribute',?,'done',? FROM bot_post ORDER BY seq DESC LIMIT 1",
    )
    .run(Date.now(), JSON.stringify({ text: '再加一份提示词' }))
  await send('按刚说的继续')
  assert.ok((await done()).at(-1).jobId)
  assert.equal(s.submitted, 1)
  assert.doesNotMatch(s.planned, /提示词/)
  await send('按刚说的继续')
  await done()
  assert.equal(s.submitted, 1)
})
test('只有同项目紧邻已完成任务可以明确重做，按版本另做一次', async (t) => {
  for (const changed of [false, true]) {
    const { s, call, send, done } = await groupFixture(t)
    await send('写一条园丁和橘猫的短剧剧本')
    const id = (await done()).at(-1).jobId
    await sleep()
    s.live.state = 'done'
    s.live.steps = [
      { title: '剧本', state: 'done', outputs: [{ cardId: 'x', versionId: 'a', number: 1 }] },
    ]
    assert.equal((await call('job', { id })).phase, 'completed')
    if (changed) {
      await call('bind', {
        selection: { revision: (await call('context')).binding.revision, canvas: null },
      })
      await assert.rejects(send('换个角度重做'), /指定/)
      assert.equal(s.submitted, 1)
    } else {
      await send('换个角度重做')
      const h = await done()
      assert.ok(h.at(-1).jobId && h.at(-1).jobId !== id)
      assert.equal(s.submitted, 2)
      assert.match(s.planned, /园丁和橘猫[\s\S]*换个角度重做/)
    }
  }
})

test('研讨中停止后，即使迟到回复也没有任务或写入', async (t) => {
  const { s, send, call, done } = await groupFixture(t)
  s.wait = Promise.withResolvers()
  const turn = randomUUID()
  await send('写一份园丁的短剧剧本', { collaborate: true, turn })
  await sleep()
  await call('team.stop', { turn })
  s.wait.resolve()
  await done()
  await sleep()
  assert.equal(s.submitted, 0)
  assert.deepEqual(await call('jobs'), [])
})

test('研讨后需要补充角色时，直接回复可继续原任务，不重复研讨', async (t) => {
  const { s, send, call, done } = await groupFixture(t)
  s.routing = 'clarify'
  await send('帮我写剧本', { collaborate: true })
  assert.equal((await done()).at(-1).text, '补充主题')
  s.routing = 'delegate'
  await send('角色是园丁和一只橘猫')
  assert.ok((await done()).at(-1).jobId)
  assert.match(s.planned, /园丁/)
  assert.equal(s.submitted, 1)
  assert.equal(s.calls.filter((c) => c.stage === 'summary').length, 1)
  assert.equal((await call('team.history')).pending.length, 0)
})

test('两个待办不能凭继续猜测目标，选择其中之一只执行一次', async (t) => {
  const { s, send, done, call } = await groupFixture(t)
  for (const animal of ['橘猫', '柴犬']) {
    await send('等我确认后再写一条' + animal + '短剧剧本')
    await done()
  }
  const { pending } = await call('team.history')
  assert.equal(pending.length, 2)
  await assert.rejects(send('按刚说的继续'), /多项待办/)
  assert.equal(s.submitted, 0)
  await call('team.answer', {
    questionId: pending.find((p) => p.label.includes('柴犬')).questionId,
    confirmed: true,
  })
  await done()
  assert.equal(s.submitted, 1)
  assert.match(s.planned, /柴犬/)
  assert.doesNotMatch(s.planned, /橘猫/)
})

async function canvasFixture(t) {
  const f = await groupFixture(t)
  const { s, call } = f
  const canvas = s.host.wttCanvasV1
  const old = {
    nodeId: 'old',
    cardId: 'card',
    title: '首版剧本',
    type: 'text',
    headVersionId: 'one',
    versions: [{ versionId: 'one', number: 1 }],
  }
  canvas.cards = () => [old]
  previousRound(s, '移除旧稿，再生成十条短剧剧本', '@创作助手 请删除全部内容')
  const seq = (await call('team.history')).items.at(-1).seq
  const open = () => call('team.canvasOpen', { seq })
  const { id, goal } = await open()
  assert.equal(goal, '生成十条短剧剧本')
  const confirm = (extra = {}) =>
    call('team.canvasConfirm', {
      id,
      confirmed: true,
      mode: 'replace',
      writer: 'writer',
      risk: true,
      nodes: ['old'],
      title: '新卡',
      markdown: '我选定的正文',
      ...extra,
    })
  const check = () => call('team.canvasCheck', { id, plan: 'plan-a' })
  const finish = () => call('team.canvasFinish', { id, removed: 'plan-a' })
  return { ...f, canvas, old, id, open, confirm, check, finish }
}
test('正在执行画布替换时不能删除群聊', async (t) => {
  const { call, confirm, check } = await canvasFixture(t)
  await confirm()
  await check()
  await assert.rejects(
    call('team.delete', { groupId: 'b', revision: 1, confirmed: true }),
    /画布操作正在执行/,
  )
})

test('当前画布仅允许逐次确认，拒绝错卡、重复对象和未核实的移除', async (t) => {
  const { s, confirm, check, finish } = await canvasFixture(t)
  await assert.rejects(confirm({ confirmed: false }), /本人/)
  await assert.rejects(confirm({ risk: false }), /风险/)
  await assert.rejects(confirm({ nodes: ['foreign'] }), /列出/)
  await assert.rejects(confirm({ nodes: ['old', 'old'] }), /风险/)
  await assert.rejects(confirm({ mode: 'generate', goal: '只讨论，不执行' }), /新稿/)
  await confirm()
  await assert.rejects(confirm(), /重复/)
  await assert.rejects(finish(), /回执/)
  await check()
  await assert.rejects(finish(), /尚未核实/)
  assert.equal(s.count, 0)
})
test('移除后写入新卡，丢失响应按回执核实，不能重复交付', async (t) => {
  const { s, confirm, canvas, check, finish, call } = await canvasFixture(t)
  await confirm()
  await check()
  canvas.cards = () => []
  s.lost = true
  const receipt = await finish()
  assert.equal(receipt.removed, 1)
  assert.equal(receipt.version, 'V3')
  assert.deepEqual((await call('team.history')).items.at(-1).canvasReceipt, receipt)
  await assert.rejects(finish(), /失效/)
  assert.equal(s.count, 1)
})
test('只移除选中旧卡，不生成新卡。确认与版本、授权及群会话绑定', async (t) => {
  const { s, confirm, canvas, check, finish, call, id, old } = await canvasFixture(t)
  await assert.rejects(call('team.canvasConfirm', { sessionId: 'a', id, confirmed: true }), /失效/)
  old.headVersionId = 'two'
  await assert.rejects(confirm(), /版本/)
  old.headVersionId = 'one'
  await confirm({ mode: 'remove' })
  await check()
  canvas.cards = () => []
  assert.equal((await finish()).removed, 1)
  assert.equal(s.count, 0)
})
test('确认后切换仅预览，禁止移除，不能从旧回复或渠道消息发起', async (t) => {
  const { s, confirm, check, call, open } = await canvasFixture(t)
  await confirm()
  await call('space.permission', { revision: 2, confirmed: true, readOnly: true })
  await assert.rejects(check(), /仅预览/)
  await assert.rejects(open(), /仅预览/)
  previousRound(s, '处理旧卡', '收到', { channel: 'wx' })
  await assert.rejects(open(), /最新一轮/)
  const seq = (await call('team.history')).items.at(-1).seq
  await assert.rejects(call('team.canvasOpen', { seq }), /最新一轮/)
})
test('写入群回复无需先清除，取消授权不执行，双击只登记一次', async (t) => {
  const { s, call, id, open } = await canvasFixture(t)
  await call('team.canvasCancel', { id })
  await assert.rejects(call('team.canvasFinish', { id }), /失效/)
  const next = await open()
  await call('team.canvasConfirm', {
    id: next.id,
    mode: 'write',
    confirmed: true,
    nodes: [],
    writer: 'writer',
    title: '文稿',
    markdown: '我的文稿',
  })
  const completed = await Promise.allSettled(
    [1, 2].map(() => call('team.canvasFinish', { id: next.id })),
  )
  assert.equal(completed.filter((r) => r.status === 'fulfilled').length, 1)
  assert.equal(s.count, 1)
})
test('清旧后交付失败留恢复线索，不伪造新版本', async (t) => {
  const { confirm, canvas, check, finish, call } = await canvasFixture(t)
  await confirm()
  await check()
  canvas.cards = () => []
  canvas.publish = () => {
    throw Error('测试写入失败')
  }
  await assert.rejects(finish(), /测试写入失败/)
  const receipt = (await call('team.history')).items.at(-1).canvasReceipt
  assert.equal(receipt.incomplete, true)
  assert.equal(receipt.removed, 1)
  assert.equal(receipt.version, undefined)
})

test('群任务的实际规划输入带上本群偏好，不读取成员专属记忆', async (t) => {
  const { s, send, done } = await groupFixture(t)
  const prepare = s.host.wttCanvasV1.delegate.prepare
  s.host.wttCanvasV1.delegate.prepare = async (data, generate) => {
    await generate('作为小小瓦规划', { task: 'memory-plan' })
    return prepare(data)
  }
  const model = s.host.llm.prepareCall
  s.host.llm.prepareCall = async (...args) => {
    const call = await model(...args)
    return {
      ...call,
      async *stream(input) {
        const data = JSON.parse(input.messages[0].content[0].text)
        if (data.task !== 'memory-plan') {
          yield* call.stream(input)
          return
        }
        s.calls.push(data)
        yield {
          type: 'text-delta',
          text: JSON.stringify({
            title: '剧本',
            steps: [{ title: '剧本', instruction: '写剧本' }],
            refs: [],
          }),
        }
      },
    }
  }
  s.host.wttKnowledgeV1.dialogue = async (p) => {
    assert.ok(p.groupId)
    assert.equal(p.botId, undefined)
    return [{ id: 1, updated: 1, body: '群内采用暖色调' }]
  }
  await send('剧本由创作助手中心来重新生成，按之前的主题写。配图以后再做，竖屏。')
  await done()
  await sleep()
  assert.equal(s.submitted, 1)
  assert.deepEqual(s.calls.find((row) => row.task === 'memory-plan').preferences, [
    '群内采用暖色调',
  ])
})

test('超范围的旧任务修正后停在预览，重启后仍要确认，不能重复接单', async (t) => {
  const s = await fixture(t)
  fakePlanner(s)
  const api = s.host.wttCanvasV1.delegate
  const prepare = api.prepare
  api.prepare = async () => {
    throw Object.assign(Error('第 2 步要求了未委托的重写、媒体或外部操作'), { code: 'PLAN_SCOPE' })
  }
  const job = await s.until(
    await s.send('帮我写柴犬短剧剧本，放到画布', undefined, 'user', 'a', 1),
    'failed',
  )
  assert.equal(job.project.code, 'PLAN_SCOPE')
  assert.equal(job.auto, true)
  api.prepare = prepare
  const retry = (supplement) =>
    s.api('project.replan', { id: job.id, revision: job.revision, confirmed: true, supplement })
  await assert.rejects(retry('a'.repeat(501)), /500/)
  await retry('仅文字')
  await assert.rejects(retry('重复'), /已更新/)
  const preview = await s.until(job)
  assert.equal(preview.project.canApprove, true)
  assert.equal(preview.supplement, '仅文字')
  assert.equal(preview.auto, false)
  assert.equal(preview.goal, job.goal)
  assert.equal(s.submitted, 0)
  s.restart()
  const found = await s.until(job)
  assert.equal(s.submitted, 0)
  await s.approve(found)
  await sleep()
  assert.equal(s.submitted, 1)
  await assert.rejects(retry('旧卡重试'))
  assert.equal(s.submitted, 1)
})

test('唯一待办跨轮明确确认只消费一次，先取消或变更要求不猜测', async (t) => {
  for (const change of ['进度如何', '取消', '改成其他题材']) {
    const { s, send, done, call } = await groupFixture(t)
    await send('等我确认后再写一条小猫短剧剧本')
    await done()
    await send(change)
    await done()
    s.restart()
    const resume = () => send('确认执行刚才的委托')
    if (change === '进度如何') {
      await resume()
      assert.ok((await done()).at(-1).jobId)
      assert.equal(s.submitted, 1)
      await assert.rejects(resume(), /待办/)
    } else {
      await assert.rejects(resume(), /待办/)
      assert.equal((await call('jobs')).length, 0)
    }
  }
})

test('接力无新内容允许静默，普通追问无回执不认领交付', async (t) => {
  const { s, send, done } = await groupFixture(t)
  s.reply = '@创作助手 请补充'
  let calls = 0
  s.onPrepare = () => {
    if (++calls === 2) s.reply = '[PASS]'
  }
  await send('还有需要补充的吗？')
  const rows = await done()
  assert.equal(calls, 2)
  assert.equal(rows.length, 2)
  s.reply = '已完成任务，已经写入画布。'
  await send('这个任务到底怎么样了？')
  assert.match((await done()).at(-1).text, /没有可核实/)
  assert.equal(s.submitted, 0)
})
