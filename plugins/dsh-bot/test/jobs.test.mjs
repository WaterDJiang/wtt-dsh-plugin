import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { randomUUID } from 'node:crypto'
import { baseProfile } from '../src/profiles.mjs'
import { chief, planTurn } from '../src/team-routing.mjs'
import { operation } from '../src/dispatch.mjs'
import { controller } from '../src/controller.mjs'
import { validateDraft } from '../src/generation.mjs'

const model = { provider: 'local', model: 'scripted' }
const sleep = () => new Promise((resolve) => setImmediate(resolve))
async function fixture(t) {
  const db = new DatabaseSync(':memory:')
  db.exec(
    "CREATE TABLE bot_session(id TEXT PRIMARY KEY);INSERT INTO bot_session VALUES ('a'),('b')",
  )
  const calls = [],
    deliveries = new Map()
  const target = { projectId: 'P', canvasId: 'C', title: '课程' }
  const course = { id: 'E', name: '入门', epoch: null }
  const state = {
    db,
    calls,
    deliveries,
    epoch: 0,
    head: 'V3',
    count: 0,
    body: '开会前用一句话说明目标。',
  }
  const source = {
    ...target,
    cardId: 'card',
    nodeId: 'node',
    versionId: 'V3',
    number: 3,
    hash: 'b'.repeat(64),
    type: 'pptx',
    title: '会议',
  }
  const host = (state.host = {
    agentDefaultModel: { currentSelection: () => model },
    llm: {
      async prepareCall() {
        await state.onPrepare?.()
        return {
          config: {},
          async *stream({ messages }) {
            const data = JSON.parse(messages[0].content[0].text)
            calls.push(data)
            await state.wait?.promise
            if (data.task === 'wtt-chat') {
              yield { type: 'text-delta', text: state.reply || '收到' }
              return
            }
            if (data.task === 'wtt-orchestrate') {
              yield {
                type: 'text-delta',
                text: JSON.stringify({
                  action: state.routing || 'delegate',
                  writerId: state.writerId,
                  question: '补充主题',
                  outputs: ['剧本'],
                }),
              }
              return
            }
            if (data.task === 'wtt-plan') {
              const steps = data.stages.map((stage, i) => ({
                instruction: '只做' + stage,
                id: state.illegal
                  ? 'nobody'
                  : data.candidates.find((p) => p.name === data.named[i])?.id || 'writer',
              }))
              yield { type: 'text-delta', text: JSON.stringify({ steps }) }
              return
            }
            const refs = data.options.cite
              ? [{ id: 'K1', quote: state.forge ? '虚构的来源不应通过' : state.body }]
              : []
            const pages = Array.from({ length: data.pageCount }, () => ({
              title: '准备',
              lead: '对齐目标',
              layout: 'steps',
              points: ['确认参会范围', '明确分工'],
              refs,
              notes: '现场提问',
            }))
            yield {
              type: 'text-delta',
              text: JSON.stringify({
                title: '会议',
                markdown: data.assignment?.step || '示例',
                refs,
                pages,
              }),
            }
          },
        }
      },
    },
    wttCanvasV1: {
      api: 1,
      id: 'wtt-creation-workbench',
      projects: () => [{ id: 'P', name: '项目' }],
      check: (o) => ({ ...target, canvasId: o.canvasId }),
      checkTemplate() {},
      cards: () => [{ ...source, headVersionId: state.head, versions: [{ versionId: 'V3' }] }],
      async read() {
        return { source: { ...source, headVersionId: state.head }, text: '已采用的第三版' }
      },
      receipt: (r) => deliveries.get(r.operationId),
      async publish(r, guard) {
        await guard()
        state.count++
        const result = {
          source: { ...source, headVersionId: state.head },
          validation: { operationId: r.operationId },
        }
        deliveries.set(r.operationId, result)
        await state.afterWrite?.()
        if (state.lost) throw Error('响应丢失')
        return result
      },
    },
    wttExamV1: {
      api: 1,
      id: 'wtt-course-exam',
      projects: () => [course],
      check: () => course,
      async preview({ document, count, beforeSend }) {
        await beforeSend()
        calls.push({ document })
        return Array(count).fill({ stem: '题目' })
      },
      receipt: (r) => deliveries.get(r.operationId),
      publish(r) {
        state.count++
        const result = { operationId: r.operationId, paperId: 'paper', source: r.source }
        deliveries.set(r.operationId, result)
        return result
      },
    },
    wttKnowledgeV1: {
      api: 1,
      id: 'wtt-knowledge',
      libraries: () => [{ id: 1, enabled: true }],
      revision: () => state.epoch,
      memories: () => [{ body: '只作语言偏好' }],
      preview: async () => {
        if (state.revoked) throw Error('已撤权')
      },
      search: async () => [
        {
          lib: 1,
          library: '手册',
          title: '会议准备',
          path: '会议.md',
          hash: '9',
          body: state.body,
        },
      ],
    },
  })
  const sessions = {
    native: (id) => id === 'a',
    workspace: (id) => (['a', 'b'].includes(id) ? 'workspace' : null),
  }
  const open = () => controller({ get: (key) => host[key] }, db, sessions, null)
  let hub = open()
  state.allowed = (...a) => hub.allowsStep(...a)
  state.restart = () => {
    hub.close()
    hub = open()
  }
  t.after(() => {
    hub.close()
    db.close()
  })
  const api = (state.api = (action, fields = {}, signal = new AbortController().signal) =>
    hub.run({ action, sessionId: 'a', ...fields }, signal))
  await api('bind', { selection: { canvas: target, course, revision: 0 } })
  const profile = (await api('context')).profiles[0]
  state.profile = await api('saveProfile', {
    profile: { ...profile, libraries: [{ id: 1, mode: 'cite' }] },
  })
  state.start = (extra) =>
    api('start', {
      id: randomUUID(),
      confirmed: true,
      botId: 'lesson',
      botRevision: 1,
      goal: '会议流程',
      model,
      bindingRevision: 1,
      ...extra,
    })
  state.until = async ({ id }, phase = 'review') => {
    for (let i = 0; i < 50; i++) {
      await sleep()
      const j = await api('job', { id })
      if (j.phase === phase) return j
      if (!['generating', 'publishing'].includes(j.phase))
        throw Error(j.phase + ' ' + j.error + ' ' + j.blocked)
    }
    throw Error('timeout ' + phase)
  }
  state.approve = ({ id, revision }, opts) =>
    api('approve', { id, revision, confirmed: true, ...opts })
  state.send = (text, rpcId = randomUUID(), kind = 'user', sid = 'a', turn) =>
    hub.dispatch(
      sid,
      { source: { kind, rpcId }, content: [{ type: 'text', text }] },
      new AbortController().signal,
      turn,
    )
  state.report = () => hub.report('a')
  return state
}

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
  assert.equal((await s.until(b, 'completed')).kind, 'writer')
  s.wait = Promise.withResolvers()
  const c = await s.send(commission)
  await s.api('space.permission', { revision: 1, readOnly: true, confirmed: true })
  s.wait.resolve()
  assert.equal((await s.until(c)).readOnly, true)
  assert.equal(s.count, 1)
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

function fakePlanner(s) {
  const steps = [{ title: '剧本', instruction: '写剧本', state: 'ready', outputs: [] }]
  s.submitted = 0
  s.host.wttCanvasV1.delegate = {
    async prepare({ goal }) {
      s.planned = goal
      return { title: '短剧', steps }
    },
    async submit({ id, target }, plan, check) {
      await check()
      assert.equal(s.allowed(id, target.canvasId), true)
      s.submitted++
      return (s.live = { id, title: plan.title, state: 'running', steps })
    },
    status: () => s.live,
    async control({ id }, cmd) {
      assert.equal(id, s.live.id)
      s.live.state = { pause: 'paused', resume: 'running', stop: 'stopped' }[cmd]
      return s.live
    },
  }
}
test('桌面委托按会话补全、并发去重、重启只回读，完成须有真实版本', async (t) => {
  const s = await fixture(t)
  fakePlanner(s)
  s.routing = 'clarify'
  const first = await s.send('帮我写剧本', undefined, 'user', 'a', 1)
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
  const { id } = await s.send('帮我写柴犬脚本', undefined, 'user', 'a', 1)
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
  const preview = await s.until(await s.send('帮我写柴犬脚本，先预览', undefined, 'user', 'a', 1))
  assert.equal(preview.project.canApprove, false)
  await assert.rejects(s.approve(preview), /仅预览/)
  assert.equal(s.submitted, 0)
  delete s.host.wttCanvasV1.delegate
  const failed = await s.until(await s.send('帮我写柴犬脚本', undefined, 'user', 'a', 2), 'failed')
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
  const row = await s.send('写一条讲师的反转短剧', undefined, 'user', 'a', 1)
  await sleep()
  assert.equal((await s.api('job', { id: row.id })).project.lead, custom.name)
  s.writerId = 'forged'
  const invalid = await s.send('帮我写剧本', undefined, 'user', 'a', 2)
  assert.match(invalid.error, /不可用/)
  assert.equal(s.submitted, 1)
})
test('未选项目时先询问，选好后继续，切换画布停止放行旧任务', async (t) => {
  const s = await fixture(t)
  fakePlanner(s)
  await s.api('space.select', { projectId: '', revision: 1 })
  const row = await s.send('帮我写柴犬脚本', undefined, 'user', 'a', 1)
  assert.match(row.error, /选择项目/)
  assert.equal(s.submitted, 0)
  await s.api('bind', { selection: { canvas: { projectId: 'P', canvasId: 'C' }, revision: 2 } })
  const job = await s.send('继续', undefined, 'user', 'a', 2)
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
      signature: planTurn(group, roster, text).signature,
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
