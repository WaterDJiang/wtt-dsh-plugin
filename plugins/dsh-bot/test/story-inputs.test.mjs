import test from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { draftSet } from './story-fixture.mjs'
import { storyInputs, readSet } from '../src/story-inputs.mjs'
import { validateScope, verifyDelivery, storyScope } from '../src/story-scope.mjs'
import { orchestrator } from '../src/orchestrator.mjs'

const signal = new AbortController().signal
function fixture() {
  const db = new DatabaseSync(':memory:')
  db.exec(
    'CREATE TABLE bot_job(id TEXT PRIMARY KEY, session TEXT, workspace TEXT, phase TEXT, updated INTEGER, data TEXT, summary TEXT)',
  )
  const cards = new Map()
  const read = []
  const live = (ref) => {
    if (!cards.has(ref.versionId)) throw Error('原卡已删除')
    return cards.get(ref.versionId)
  }
  const canvas = {
    verify: (ref) => live(ref).source,
    read(ref) {
      read.push(ref.versionId)
      return live(ref)
    },
  }
  const rules = { check: () => ({ enabled: true, rights: ['source'] }), verifyEvidence() {} }
  const inputs = storyInputs(db, { get: () => canvas }, rules)
  const add = (...args) => {
    const { job, rows } = draftSet(...args)
    db.prepare("INSERT INTO bot_job VALUES(?,?,?,'completed',?,?,?)").run(
      job.id,
      job.sessionId,
      job.workspace,
      job.updated,
      JSON.stringify(job),
      JSON.stringify(job),
    )
    for (const { ref, text } of rows)
      cards.set(ref.versionId, {
        source: {
          ...ref,
          type: 'text',
          headVersionId: ref.versionId,
          hash: 'hash' + ref.versionId,
        },
        text,
      })
    return job
  }
  const task = {
    ...draftSet().job,
    id: 'new',
    goal: '接着原剧本做分镜和视频提示词',
    project: { reuse: true },
  }
  return { db, add, cards, canvas, inputs, task, read, rules }
}
test('A03 A08 同名七张卡只取原群原项目三张剧本，跨群跨项目不读取', async () => {
  const { task, add, inputs, read, db } = fixture()
  add()
  add('other', 'other')
  add('else', 'group', { projectId: 'Else', canvasId: 'C' })
  assert.ok(await inputs.select(task, signal))
  assert.deepEqual(read, ['set1v2', 'set1v3', 'set1v4'])
  assert.deepEqual(
    task.project.inputs.flatMap((s) => s.items),
    [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
  )
  assert.deepEqual(task.project.constraints, {
    count: 10,
    maxSeconds: 15,
    targetSeconds: 12,
    aspect: '9:16',
  })
  db.close()
})
test('A03 A09 缺号、重号、原卡删除、版本错位与撤权时保留明确原因', async () => {
  for (const [edit, expected] of [
    [(r) => (r.text = r.text.slice(r.text.indexOf('## 第 8'))), /缺少第 7/],
    [(r) => (r.text += '\n## 第 6 条'), /重复/],
    [(r, f) => f.cards.delete('set1v4'), /不可用/],
    [(r) => (r.source.versionId = 'other'), /版本/],
    [(r, f) => (f.rules.check = () => ({ enabled: true, rights: [] })), /未获准/],
  ]) {
    const f = fixture()
    f.add()
    edit(f.cards.get('set1v4'), f)
    await assert.rejects(f.inputs.select(f.task, signal), expected)
    assert.equal(f.task.project.inputs, undefined)
    f.db.close()
  }
})
test('A09 两套候选选定后不追随另一版本，过期候选不可沿用', async () => {
  const f = fixture()
  f.add()
  f.add('set2')
  assert.equal(await f.inputs.select(f.task, signal), false)
  assert.equal(f.task.project.choices.length, 2)
  f.task.project.from = 'set1'
  f.cards.get('set1v4').source.headVersionId = 'new'
  await assert.rejects(f.inputs.select(f.task, signal), /候选版本已变化/)
  f.cards.get('set1v4').source.headVersionId = 'set1v4'
  assert.ok(await f.inputs.select(f.task, signal))
  await f.inputs.verify(f.task, signal)
  f.cards.get('set1v3').source.hash = 'changed'
  assert.throws(() => f.inputs.check(f.task, signal), /变化/)
  f.db.close()
})
test('A10 A12 只有授权且尚有预算才允许纠正范围一次，预览和只读不能自动修正', async () => {
  for (const [budget, auto, bad, expected, success] of [
    [1, true, 1, 2, true],
    [1, true, 2, 2, false],
    [0, true, 1, 1, false],
    [1, false, 1, 1, false],
  ]) {
    let calls = 0
    const ctx = {
      get: () => ({
        prepareCall: async () => ({
          config: {},
          async *stream() {
            const title = ++calls <= bad ? '封面' : '剧本'
            yield {
              type: 'text-delta',
              text: JSON.stringify({ title, steps: [{ title, instruction: '写一个故事' }] }),
            }
          },
        }),
      }),
    }
    const api = { prepare: async (req, ask) => ask('任务', req) }
    const rules = {
      check() {},
      async verifyEvidence() {},
      async generate() {
        return { sources: [] }
      },
    }
    const engine = orchestrator(
      ctx,
      {
        exec() {},
        prepare() {
          return {}
        },
      },
      { binding: () => ({ revision: 1 }) },
      { find: () => ({ delegate: api }) },
      rules,
      {},
    )
    const job = {
      goal: '写剧本',
      project: { required: ['剧本'], repairBudget: budget },
      team: { binding: 1, auto },
      options: {},
      route: {},
    }
    const run = () =>
      engine.plan(
        job,
        signal,
        () => {},
        async () => {},
      )
    if (success) await run()
    else await assert.rejects(run, /超出/)
    assert.equal(calls, expected)
    job.project.reuse = true
    await assert.rejects(run, /更新/)
    assert.equal(calls, expected)
    delete api.prepare
    assert.throws(() => engine.status(job))
  }
})
test('A11 A13 小瓦核对实际槽位、原卡编号和文件回读，不能只凭 done 收单', () => {
  const slot = {
    stepId: 's1',
    outputKind: 'storyboard',
    items: [1, 2],
    dependsOn: [],
    inputRefs: ['r1'],
  }
  const ref = { versionId: 'v1', hash: 'h', number: 1, cardId: 'o1', nodeId: 'n', items: [1, 2] }
  const job = { project: { protocol: 2, proposal: { steps: [{ botDelivery: slot }] } } }
  const step = { ...slot, state: 'done', outputs: [ref], verified: [1, 2] }
  const verify = (s, v = ref) => verifyDelivery(job, [s], { verify: () => v })
  verify(step)
  for (const output of [{}, null, { versionId: 'v', cardId: 'c', number: 0 }])
    assert.throws(
      () => verifyDelivery({ project: {} }, [{ ...step, outputs: [output] }]),
      /成果版本/,
    )
  validateScope(
    { steps: [{ ...slot, title: '分镜', instruction: '不要重写原剧本，仅输出分镜' }] },
    ['分镜'],
    true,
  )
  assert.throws(() =>
    validateScope(
      { steps: [{ ...slot, title: '分镜', instruction: '同时写一版剧本' }] },
      ['分镜'],
      true,
    ),
  )
  for (const edit of [
    { items: [1] },
    { inputRefs: ['r2'] },
    { outputKind: 'script' },
    { verified: [1] },
    { outputs: [{ ...ref, items: [1, 1] }] },
  ])
    assert.throws(() => verify({ ...step, ...edit }))
  assert.throws(() => verify(step, { ...ref, hash: 'change' }))
  assert.throws(() =>
    validateScope(
      { steps: [{ ...slot, title: '分镜', instruction: '重写原剧本' }] },
      ['分镜'],
      true,
    ),
  )
  assert.deepEqual(storyScope('按照要求写剧本和分镜').labels, ['剧本', '分镜'])
})

test('修正计划区分上游引用、否定约束和本步新增动作', () => {
  const verify = (instruction) =>
    validateScope(
      { steps: [{ title: '分镜', outputKind: 'storyboard', instruction }] },
      ['分镜'],
      true,
    )
  for (const text of [
    '将重新创作的短剧剧本拆成分镜',
    '不重写剧本，只拆分镜',
    '不生成视频，仅给出提示词',
  ])
    verify(text)
  for (const text of [
    '不重写剧本，另外生成图片',
    '重写剧本',
    '先生成视频',
    '对外发布',
    '付费生成',
    '将重新创作的短剧剧本拆成分镜，再写一个剧本',
  ])
    assert.throws(
      () => verify(text),
      (e) => e.code === 'PLAN_SCOPE' && e.message.startsWith('第 1 步'),
    )
})
