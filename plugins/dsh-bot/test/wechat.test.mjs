import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mobilePreview } from '../src/mobile-tasks.mjs'
import { workbenchCommand, taskCommand } from '../src/routes.mjs'
import { wechat, pickProject, projectLabel } from '../src/wechat.mjs'

test('第三方连接只调用同源白名单，查询不申请二维码，未启用或旧版返回可操作提示', async (t) => {
  const calls = []
  const original = globalThis.fetch
  t.after(() => {
    globalThis.fetch = original
  })
  const state = { phase: 'unbound', bound: false, projects: [] }
  globalThis.fetch = async (url, init) => {
    calls.push([url, init])
    return Response.json(state)
  }
  const request = (name, input) => wechat(name, input, undefined, 'https://example.org/local/')
  assert.deepEqual(await request('status', { arbitrary: 'x' }), state)
  const [url, init] = calls[0]
  assert.equal(url.href, 'https://example.org/local/api/wtt-creation-workbench')
  assert.equal(init.mode, 'same-origin')
  assert.equal(init.redirect, 'error')
  assert.equal(init.cache, 'no-store')
  assert.equal(init.headers['X-WTT-WeChat'], '1')
  assert.deepEqual(JSON.parse(init.body), { action: 'project-wechat-status', data: {} })
  await request('connect', { canvasId: 'C', projectId: 'P&malicious=1' })
  assert.equal(calls[1][0].searchParams.get('projectId'), 'P&malicious=1')
  assert.equal(calls[1][0].searchParams.size, 1)
  for (const args of [
    ['pin', { pairingId: 'a', pin: 'abc' }],
    ['disconnect-now'],

    ['cancel'],
    ['parent'],
  ])
    await assert.rejects(request(...args))
  assert.equal(calls.length, 2)
  await request('connect', {})
  assert.equal(calls[2][0].searchParams.size, 0)
  assert.deepEqual(JSON.parse(calls[2][1].body).data, {})
  globalThis.fetch = async () => new Response(null, { status: 404 })
  await assert.rejects(request('status'), /安装或启用/)
  globalThis.fetch = async () => Response.json({ ok: true })
  await assert.rejects(request('status'), /安装或启用/)
  globalThis.fetch = async () => Response.json({ error: '二维码已更换' }, { status: 400 })
  await assert.rejects(request('status'), /已更换/)
})
test('同名工作项目显示位置，原项目已移除时不悄悄切换', () => {
  const projects = [
    { id: 'a', name: '入职', path: '甲/入职' },
    { id: 'b', name: '入职', path: '乙/入职' },
  ]
  assert.equal(pickProject(projects, '', 'b'), 'b')
  assert.equal(pickProject(projects, 'x', 'b'), '')
  assert.equal(projectLabel(projects, projects[0]), '入职 · 甲/入职')
  assert.equal(projectLabel([projects[1]], projects[1]), '入职')
})
test('工作台媒体和明确委托只产生待交接草稿，原有内容指令照常交给专属机器人', () => {
  for (const text of [
    '设计一张封面',
    '小瓦，帮我做一张开业海报',
    '画一幅插画',
    '生成视频',
    '制作短片',
    '请交给工作台 开始策划',
  ]) {
    const x = workbenchCommand(text)
    assert.equal(x.view, 'new')
    assert.ok(x.goal && x.workbench)
  }
  for (const text of [
    '不要做海报',
    '“生成视频”',
    '做海报吗？',
    '帮我谈谈海报是什么',
    '写一篇视频脚本',
    '生成课件',
    '做海报，然后打开题库',
    '交给工作台\n新建画布',
    '设计一张海报？',
  ]) {
    assert.equal(workbenchCommand(text), undefined, text)
  }
  assert.equal(taskCommand('起草一份会议通知稿').kind, 'writer')
  assert.equal(taskCommand('写一个视频脚本').kind, 'writer')
  assert.equal(taskCommand('做一份5页的入职课件').kind, 'lesson')
})
test('手机写入仅附在未过期、完整可见、未受保护且仍可交付的预览', () => {
  const draft = {
    kind: 'lesson',
    title: '新人',
    pages: [{ title: '跟岗', lead: '开场', points: ['问问题'], notes: '现场演示' }],
  }
  const job = {
    id: 'a',
    botName: '设计师',
    revision: 4,
    kind: 'lesson',
    phase: 'review',
    target: { projectName: '培训', title: '课程' },
    draft,
  }
  const review = (other = {}) => mobilePreview({ ...job, ...other }, 'abc')
  const one = review()
  assert.match(one.text, /现场演示/)
  assert.match(one.text, /培训 \/ 课程/)
  assert.match(one.text, /确认写入 [A-F0-9]{8}/)
  assert.deepEqual(one.dialog, {
    kind: 'bot-review',
    job: 'a',
    channel: 'abc',
    revision: 4,
    code: one.dialog.code,
  })
  assert.ok(one.text.includes(one.dialog.code))
  for (const patch of [
    { privateContext: true },
    { blocked: '权限已失效' },
    { evidence: [{ lib: 1 }] },
    { phase: 'cancelled' },
    { phase: 'interrupted' },
    { phase: 'completed' },
    { source: { versionId: '1' }, headVersionId: '2' },
    { draft: { ...draft, title: '长'.repeat(3500) } },
  ]) {
    const result = review(patch)
    assert.doesNotMatch(result.text, /现场演示|确认写入/)
    assert.equal(result.dialog, undefined)
  }
  const paper = review({
    kind: 'exam',
    course: { name: '练习' },
    draft: {
      kind: 'exam',
      title: '测验',
      questions: [
        {
          stem: '选择答案',
          options: ['甲', '乙'],
          answer: [0],
          explanation: '理由',
          quote: '教材原文',
        },
      ],
    },
  })
  assert.match(paper.text, /答案 A\n理由\n原文 · 教材原文/)
  assert.ok(paper.dialog)
  const article = review({ kind: 'writer', draft: { kind: 'writer', markdown: '全文' } })
  assert.match(article.text, /全文/)
})
