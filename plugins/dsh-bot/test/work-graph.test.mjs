import test from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { pluginOperations, operationList } from '../src/plugin-operations.mjs'
import {
  validateGraph,
  readTogether,
  writes,
  targetLock,
  suggest,
  reviewTarget,
} from '../src/work-graph.mjs'
import { baseProfile } from '../src/profiles.mjs'
import { checkReceipt, questionProof, snapshot } from '../src/delivery-proof.mjs'
import { commissions } from '../src/commission-store.mjs'

test('A15 增量建表失败不留半套，打开旧数据不重建委托', () => {
  const db = new DatabaseSync(':memory:')
  db.exec(
    "CREATE TABLE bot_session(id TEXT PRIMARY KEY); CREATE TABLE bot_job(id TEXT PRIMARY KEY);INSERT INTO bot_job VALUES('old');CREATE TABLE bot_outbox(broken INTEGER)",
  )
  assert.throws(() => commissions(db), /no such column/)
  assert.equal(
    db.prepare("SELECT count(*) n FROM sqlite_master WHERE name='bot_origin'").get().n,
    0,
  )
  assert.equal(db.prepare('SELECT id FROM bot_job').get().id, 'old')
  db.exec('DROP TABLE bot_outbox')
  commissions(db)
  commissions(db)
  assert.equal(db.prepare('SELECT count(*) n FROM bot_outbox').get().n, 0)
  db.close()
})

test('A22 A33 依赖环与未知前置均被拒绝。两路读取有界，结果按原顺序，取消不再领取', async () => {
  assert.throws(() => validateGraph([{ dependsOn: [1] }]), /循环/)
  assert.throws(() => validateGraph([{ dependsOn: [2] }, { dependsOn: [1] }]), /1 → 2 → 1/)
  assert.throws(() => validateGraph([{ dependsOn: [7] }]), /未知/)
  assert.doesNotThrow(() => validateGraph([{}, {}, { dependsOn: [1, 2] }]))
  for (const limit of [1, 2, 9]) {
    let active = 0,
      peak = 0
    const values = await readTogether(
      [1, 2, 3, 4, 5],
      async (n) => {
        peak = Math.max(++active, peak)
        await new Promise((resolve) => setTimeout(resolve, n === 1 ? 8 : 1))
        active--
        return n
      },
      undefined,
      limit,
    )
    assert.deepEqual(values, [1, 2, 3, 4, 5])
    assert.equal(peak, Math.min(2, limit))
  }
  const controller = new AbortController()
  let started = 0
  await assert.rejects(
    readTogether(
      [1, 2, 3],
      async () => {
        started++
        controller.abort()
      },
      controller.signal,
    ),
  )
  assert.equal(started, 1)
})

test('A27 A31 本轮权限过滤、清单与面板不当成可执行工具，撤权和卸载后不能用旧请求', async () => {
  const db = new DatabaseSync(':memory:')
  db.exec("CREATE TABLE bot_session(id TEXT PRIMARY KEY);INSERT INTO bot_session VALUES ('x')")
  let enabled = true,
    allow = true,
    space = 's',
    binding = { revision: 1 },
    calls = 0,
    tools = ['observe', 'skill']
  const ctx = {
    get: (key) =>
      key === 'pluginInventory'
        ? {
            list: () => ({
              entries: [{ moduleName: 'fixture', enabled, fiberPhase: 'active', version: '1.0.0' }],
            }),
          }
        : { getAll: () => tools.map((name) => ({ name })) },
  }
  let revision = 1
  const settings = {
    binding: () => binding,
    profiles: () => [baseProfile('writer'), baseProfile('exam')],
    defaults: () => ({ revision }),
  }
  const services = {
    catalog: () => [{ key: 'canvas', id: 'test', version: 1 }],
    find: () => ({ read() {}, publish() {}, receipt() {} }),
  }
  const session = { workspace: () => space, native: () => true }
  const book = pluginOperations(ctx, db, services, session, settings)
  const list = () => book.list('x')
  const api = {
    name: 'fixture',
    version: '1.0.0',
    actions: [],
    allowed: () => allow,
    execute: ({ id }) => ({ id, state: 'done', source: 'doc-v1' }),
  }
  const remove = book.register(api)
  assert.deepEqual((await list()).extensions, [])
  assert.ok((await list()).plugins[0].actions.some((a) => a.mode === 'write'))
  assert.deepEqual(operationList(services, [baseProfile('reader')], binding)[0].actions, [])
  const agent = { id: 'x' }
  book.observe(agent, { tools, skills: ['doc'] })
  assert.deepEqual((await list()).skills, ['doc'])
  tools = []
  assert.deepEqual((await list()).skills, [])
  api.actions = [
    { id: 'fetch', access: 'read', cost: 'none' },
    { id: 'other', access: 'read', cost: 'paid' },
    { id: 'generate', access: 'task', cost: 'none' },
  ]
  const declared = (await list()).extensions
  assert.equal(declared.length, 1)
  const ref = { sessionId: 'x', operationId: 'o', ...declared[0] }
  assert.equal((await book.execute(ref)).source, 'doc-v1')
  api.allowed = async () => {
    revision++
    return true
  }
  await assert.rejects(book.execute(ref), /当前授权已变化/)
  api.allowed = () => allow
  revision = 1
  allow = false
  await assert.rejects(book.execute(ref), /授权/)
  allow = true
  space = 'other'
  await assert.rejects(book.execute(ref), /授权/)
  space = 's'
  binding = { revision: 2, readOnly: true }
  assert.ok((await list()).plugins[0].actions.every((a) => a.mode === 'read'))
  await assert.rejects(book.execute(ref), /授权/)
  binding = { revision: 3 }
  api.actions = [
    { id: 'draft', access: 'write', cost: 'none', idempotent: true },
    { id: 'run', access: 'task', cost: 'none', idempotent: true },
  ]
  api.execute = () => {
    calls++
  }
  api.approve = (_, token) => token === 'native'
  api.inspect = ({ id }) => ({ id, remoteId: 'original', state: 'done', version: 'V1' })
  let state = 'running'
  api.status = ({ id, remote }) => ({
    id,
    remoteId: remote,
    state,
    version: state === 'done' ? 'V2' : null,
  })
  const [write, task] = (await list()).extensions.map((a) => ({
    ...ref,
    ...a,
    operationId: a.method,
  }))
  await assert.rejects(book.execute(write), /原插件授权/)
  assert.equal(calls, 0)
  assert.equal((await book.execute({ ...write, approval: 'native' })).version, 'V1')
  assert.equal((await book.execute(write)).state, 'done')
  assert.equal(calls, 1)
  const running = await book.execute({ ...task, approval: 'native' })
  assert.equal(running.state, 'running')
  enabled = false
  await assert.rejects(book.execute(task), /保留原编号/)
  enabled = true
  state = 'done'
  assert.equal((await book.execute(task)).remoteId, running.remoteId)
  assert.equal(calls, 2)
  state = 'running'
  await assert.rejects(book.execute(task), /终态/)
  remove()
  await assert.rejects(book.execute(write), /授权/)
  db.close()
})
test('A28 A29 课件不可编辑、错页、错引、数量不足及部分入库拒绝结算并指明题号', () => {
  const source = {
    projectId: 'P',
    canvasId: 'C',
    cardId: 'card',
    versionId: 'old',
    hash: 'hash',
    type: 'pptx',
  }
  const job = { kind: 'lesson', id: 'job', pageCount: 6, target: source }
  const validation = { hash: source.hash, operationId: 'job', pages: 6, editable: true }
  checkReceipt(job, { validation, source })
  assert.throws(
    () => checkReceipt(job, { validation: { ...validation, editable: false }, source }),
    /可编辑/,
  )
  assert.throws(
    () => checkReceipt(job, { validation: { ...validation, pages: 5 }, source }),
    /页数/,
  )
  const doc = { pages: [{ page: 1, text: '团队需要分工' }] }
  const q = { stem: '为什么', source: { title: '第 1 页' }, quote: '团队需要分工' }
  questionProof([q], 1, doc)
  assert.throws(() => questionProof([q], 2, doc), /题数/)
  assert.throws(() => questionProof([q, { ...q, quote: '假' }], 2, doc), /第 2 题/)
  const exam = { id: 'job', kind: 'exam', count: 3, course: { id: 1 }, source }
  const result = {
    source,
    operationId: 'job',
    questionIds: [1, 2, 3],
    courseId: 1,
    paperId: 2,
    count: 3,
  }
  checkReceipt(exam, result)
  assert.throws(() => checkReceipt(exam, { ...result, questionIds: [1, 2, 2] }), /第 3 题/)
  assert.throws(
    () => checkReceipt(exam, { ...result, source: { ...source, versionId: 'new' } }),
    /版本/,
  )
})
test('A30 同名两市场、日线和周线不能互换。无价格和旧快照不给出最新结论', () => {
  const stock = { databaseId: 'a', symbol: 'hk00001', name: '合成', period: 'weekly' }
  const market = {
    ...stock,
    asOf: '2024-01-02',
    snapshotId: 'sample',
    bars: [{ open: 2, close: 3, low: 1, high: 4, date: '2024-01-02' }],
  }
  assert.equal(snapshot(stock, market, '按港股周线做周报').market, '港股')
  for (const goal of ['按 A股行情写周报', '读取日线写周报', '最新行情做周报', '股票 000001'])
    assert.throws(() => snapshot(stock, market, goal, new Date('2026-01-02')))
  for (const bad of [
    { symbol: 'sz000001' },
    { period: 'daily' },
    { stale: true },
    { bars: [] },
    { bars: [{ date: '2024-01-02' }] },
  ])
    assert.throws(() => snapshot(stock, { ...market, ...bad }, '周报'))
})
test('A34 同张卡按基准提交，过期操作只保留候选。独立目标并行，未承诺版本检查的服务串行', async () => {
  const queue = writes()
  for (const checksBaseVersion of [true, false]) {
    let head = 1,
      peak = 0,
      active = 0
    function write(id) {
      const key = targetLock(
        {
          kind: 'writer',
          target: { projectId: 'P', canvasId: 'C' },
          revise: true,
          source: { cardId: id },
        },
        { checksBaseVersion },
      )
      return queue(key, async () => {
        if (id === 'one' && head !== 1) throw Error('版本冲突')
        peak = Math.max(++active, peak)
        await new Promise((r) => setImmediate(r))
        if (id === 'one') head++
        active--
        return id
      })
    }
    const result = await Promise.allSettled([write('one'), write('one'), write('two')])
    assert.equal(head, 2)
    assert.equal(peak, checksBaseVersion ? 2 : 1)
    assert.match(result[1].reason.message, /版本冲突/)
  }
})
test('A35 拒绝循环、跨范围和超预算建议。两层均有父级记录，审稿退回必须限步', () => {
  const candidates = ['a', 'b', 'c', 'd'].map((id) => ({ id, name: id, modelKey: 'local' }))
  const team = {
    named: [],
    candidates,
    members: candidates.map((p) => p.id),
    auto: true,
    steps: ['选题', '大纲', '初稿', '评审'].map((step, i) => ({
      step,
      stepId: 's' + (i + 1),
      person: candidates[i],
      output: i === 0 ? '选题' : undefined,
    })),
  }
  const budget = { remaining: 3 }
  assert.throws(() => suggest(team, 0, { id: 'e', step: '大纲' }, budget), /范围/)
  assert.throws(() => suggest(team, 0, { id: 'b', step: '其他' }, budget), /委托/)
  suggest(team, 0, { id: 'b', step: '大纲' }, budget)
  assert.equal(team.steps[1].parentStep, 's1')
  assert.throws(() => suggest(team, 1, { id: 'a', step: '初稿' }, budget), /循环/)
  suggest(team, 1, { id: 'c', step: '初稿' }, budget)
  assert.throws(() => suggest(team, 2, { id: 'd', step: '评审' }, budget), /层数/)
  assert.throws(() => suggest(team, 0, { id: 'b', step: '大纲' }, { remaining: 0 }), /预算/)
  const review = { action: 'revise', step: '初稿', reason: '缺少例子' }
  assert.throws(() => reviewTarget(team, 3, review, true), /缺少/)
  team.steps[2].output = '原稿'
  assert.equal(reviewTarget(team, 3, review, true).by, 'd')
  assert.throws(() => reviewTarget(team, 3, review, false), /预算/)
  team.rework = {}
  assert.throws(() => reviewTarget(team, 3, review, true), /预算/)
})
