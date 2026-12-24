import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fixture, fakePlanner } from './jobs-fixture.mjs'

const afterTurn = () => new Promise((resolve) => setImmediate(resolve))
const request = '帮我写一个柴犬短剧剧本，交付到画布'
async function setup(t, bound = false) {
  const s = await fixture(t)
  fakePlanner(s)
  const provider = s.host.wttCanvasV1
  const projects = [{ id: 'P', name: '项目', path: '不要存储目录' }]
  const boards = { P: [{ id: 'C', title: '课程' }] }
  provider.projects = () => projects
  provider.canvases = (id) => boards[id]
  provider.check = ({ projectId, canvasId }) => ({
    projectId,
    canvasId,
    title: boards[projectId].find((b) => b.id === canvasId).title,
  })
  if (bound) await s.api('bind', { selection: { revision: 1, canvas: null } })
  else await s.api('space.select', { projectId: '', revision: 1 })
  const send = () => s.send(request, undefined, 'user', 'a', 2)
  const choose = ({ id, revision }, fields) =>
    s.api('project.canvas', { id, revision, confirmed: true, ...fields })
  const pending = () =>
    s.db.prepare("SELECT * FROM bot_question WHERE state='open' AND kind='destination'").all()
  return { s, projects, boards, send, choose, pending }
}

test('主聊无项目时卡片选项目，单画布自动接续，重载和重复点击不重派也不改会话', async (t) => {
  const { s, send, choose, pending } = await setup(t)
  const before = (await s.api('context')).binding
  const job = await send()
  assert.equal(job.phase, 'review')
  assert.deepEqual(job.project.projects, [{ id: 'P', name: '项目' }])
  assert.equal(s.planned, undefined)
  assert.doesNotMatch(pending()[0].data, /不要存储目录/)
  s.restart()
  const restored = await s.api('job', { id: job.id })
  assert.deepEqual(restored.project.projects, job.project.projects)
  const results = await Promise.allSettled([
    choose(job, { projectId: 'P' }),
    choose(job, { projectId: 'P' }),
  ])
  assert.equal(results.filter((r) => r.status === 'fulfilled').length, 1)
  await afterTurn()
  const current = await s.api('job', { id: job.id })
  assert.equal(current.target.canvasId, 'C')
  assert.equal(current.target.projectId, 'P')
  assert.equal(current.project.projects, undefined)
  assert.equal(s.planned, request)
  assert.equal(s.submitted, 1)
  assert.deepEqual((await s.api('context')).binding, before)
  assert.equal(pending().length, 0)
})

test('主聊已选项目且仅一张画布时自动选择，仅对本次有效', async (t) => {
  const { s, send, pending } = await setup(t, true)
  const before = (await s.api('context')).binding
  const job = await send()
  await afterTurn()
  assert.equal((await s.api('job', { id: job.id })).target.canvasId, 'C')
  assert.equal(s.submitted, 1)
  assert.deepEqual((await s.api('context')).binding, before)
  assert.equal(pending().length, 0)
})

test('单次多画布选择允许换项目，不接受越过步骤、其他项目或已变更的选项', async (t) => {
  const { s, projects, boards, send, choose, pending } = await setup(t)
  projects.push({ id: 'Q', name: '项目' })
  boards.P.push({ id: 'D', title: '课程' })
  boards.Q = [{ id: 'E', title: '外部' }]
  const job = await send()
  assert.equal(new Set(job.project.projects.map((p) => p.name)).size, 2)
  await assert.rejects(choose(job, { projectId: 'P', canvasId: 'D' }), /列表选择/)
  await assert.rejects(choose(job, { projectId: 'unknown' }), /已变化/)
  const choice = await choose(job, { projectId: 'P' })
  assert.equal(choice.project.projects, undefined)
  assert.equal(choice.project.projectId, 'P')
  assert.equal(choice.project.canChangeProject, true)
  assert.equal(new Set(choice.project.boards.map((b) => b.title)).size, 2)
  assert.equal(pending().length, 1)
  await assert.rejects(choose(job, { projectId: 'Q' }), /任务已更新/)
  await assert.rejects(choose(choice, { canvasId: 'E' }), /原项目/)
  await assert.rejects(choose(choice, { projectId: 'Q' }), /列表选择/)
  boards.P[1].title = '新名称'
  await assert.rejects(choose(choice, { canvasId: 'D' }), /刷新/)
  const latest = await choose(choice)
  assert.equal(latest.project.boards[1].title, '新名称')
  const back = await choose(latest, { projectId: '' })
  assert.equal(back.project.projects.length, 2)
  assert.equal(s.submitted, 0)
  const next = await choose(back, { projectId: 'P' })
  s.restart()
  await choose(next, { canvasId: 'D' })
  await afterTurn()
  assert.equal(s.submitted, 1)
  assert.equal((await s.api('job', { id: job.id })).target.canvasId, 'D')
  assert.equal(pending().length, 0)
})

test('项目或画布为空可刷新，项目不猜选，确认项目后新建唯一画布即可继续', async (t) => {
  const { s, projects, boards, send, choose } = await setup(t)
  projects.pop()
  boards.P = []
  const job = await send()
  assert.deepEqual(job.project.projects, [])
  projects.push({ id: 'P', name: '课程' })
  await assert.rejects(choose(job, { projectId: 'P' }), /已变化/)
  const refreshed = await choose(job)
  assert.equal(refreshed.project.projects[0].name, '课程')
  const empty = await choose(refreshed, { projectId: 'P' })
  assert.deepEqual(empty.project.boards, [])
  await assert.rejects(choose(empty), /创建画布/)
  assert.equal(s.submitted, 0)
  boards.P.push({ id: 'NEW', title: '主画布' })
  await choose(empty)
  await afterTurn()
  assert.equal(s.submitted, 1)
  assert.equal((await s.api('job', { id: job.id })).target.canvasId, 'NEW')
})

test('目标选择按原会话和时限消费，拒绝跨会话、过期、撤权、取消和丢失的项目', async (t) => {
  const { s, projects, send, choose, pending } = await setup(t)
  const pick = { projectId: 'P' }
  const job = await send()
  await assert.rejects(choose(job, { ...pick, confirmed: false }), /已选过|任务已更新/)
  await assert.rejects(choose(job, { ...pick, sessionId: 'b' }), /找不到/)
  const saved = projects.pop()
  await assert.rejects(choose(job, pick), /移除/)
  projects.push(saved)
  s.db.exec('UPDATE bot_question SET expires=0')
  await assert.rejects(choose(job, pick), /过期/)
  assert.match((await s.api('job', { id: job.id })).blocked, /过期/)
  const other = await send()
  await s.api('cancel', { id: other.id, revision: other.revision })
  await assert.rejects(choose(other, pick), /任务已更新/)
  assert.equal(pending().length, 1)
  const waiting = await send()
  await s.api('space.permission', { revision: 2, readOnly: true, confirmed: true })
  await assert.rejects(choose(waiting, pick), /授权已变化/)
  assert.equal(s.submitted, 0)
})

test('仅预览及交付前确认模式，选完画布只出计划', async (t) => {
  for (const readOnly of [false, true]) {
    const { s, send, choose } = await setup(t)
    await s.api('space.permission', {
      revision: 2,
      readOnly,
      reviewTeam: !readOnly,
      confirmed: true,
    })
    const job = await send()
    await choose(job, { projectId: 'P' })
    const result = await s.until(job)
    assert.equal(result.project.canApprove, !readOnly)
    assert.equal(result.target.canvasId, 'C')
    assert.equal(s.submitted, 0)
    if (readOnly) await assert.rejects(s.approve(result), /仅预览/)
  }
})

test('刷新遇到项目改名、原画布全部移除或执行插件版本变化时不自动派发', async (t) => {
  const { s, projects, boards, send, choose } = await setup(t)
  s.host.wttCanvasV1.version = '1.0'
  boards.P.push({ id: 'D', title: '其他' })
  const job = await send()
  const selected = await choose(job, { projectId: 'P' })
  projects[0].name = '已改名'
  await assert.rejects(choose(selected, { canvasId: 'D' }), /项目已移除或已变化/)
  const back = await choose(selected, { projectId: '' })
  const again = await choose(back, { projectId: 'P' })
  boards.P = [{ id: 'V', title: '新建' }]
  const latest = await choose(again)
  assert.equal(latest.phase, 'review')
  assert.deepEqual(latest.project.boards, boards.P)
  s.host.wttCanvasV1.version = '2.0'
  await assert.rejects(choose(latest, { canvasId: 'V' }), /插件已变化/)
  assert.equal(s.submitted, 0)
})
