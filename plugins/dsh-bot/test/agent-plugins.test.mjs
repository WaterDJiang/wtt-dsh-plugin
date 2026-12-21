import { test } from 'node:test'
import assert from 'node:assert/strict'
import { agentPlugins } from '../src/agent-plugins.mjs'

function fixture() {
  const calls = [],
    updates = []
  const binding = { revision: 4, projectId: 'p', canvas: { projectId: 'p', canvasId: 'c' } }
  const api = {
    id: 'wtt-creation-workbench',
    projects: () => [{ id: 'p', name: '培训' }],
    canvases: () => [{ id: 'c' }],
    check: (t) => t,
    agent: {
      actions: {
        cards: { risk: 'read', label: '查看卡片', args: [] },
        publish: { risk: 'write', label: '写入', args: ['title'] },
      },
      invoke(...args) {
        calls.push(args)
        return { id: 'result', apiKey: 'secret', path: '/private/example' }
      },
    },
  }
  const ctx = {
    workspaceRegistry: { list: () => [], archivedSessionIds: [] },
    get: () => ({
      request: async (r) => {
        updates.push(r)
        return 'allowed-once'
      },
    }),
  }
  const plugins = agentPlugins(
    ctx,
    { find: (k) => (k === 'canvas' ? api : null), get: () => api },
    { workspace: (id) => (id === 's' ? 'w' : null), owns: () => false },
    { binding: () => binding },
  )
  const control = new AbortController()
  const caller = {
    bot: { id: 'custom', name: '自建', rights: ['source'] },
    workspace: 'w',
    session: 's',
    signal: control.signal,
    update: (r) => updates.push(r),
  }
  const write = { plugin: 'canvas', action: 'publish', input: { title: '第一稿' } }
  return { caller, control, plugins, binding, calls, updates, write }
}
test('只读自动执行，拒绝模型伪授权、跨项目目标和非业务方法', async () => {
  const { plugins, caller, write, binding, calls } = fixture()
  const r = await plugins.run(caller, { plugin: 'canvas', action: 'cards' })
  assert.deepEqual(r.result, { id: 'result', path: '[本地路径]' })
  for (const x of [
    { input: { confirmed: true } },
    { input: { path: 'x' } },
    { target: { projectId: 'other' } },
    { action: 'constructor' },
    { action: 'open-project' },
  ])
    await assert.rejects(plugins.run(caller, { ...write, ...x }))
  binding.readOnly = true
  await assert.rejects(plugins.run(caller, write), /只读/)
  assert.equal(calls.length, 1)
})
test('每次确认锁定原会话、参数和版本，拒绝重放和取消后的提交', async () => {
  for (const kind of ['confirm', 'reject', 'abort', 'change', 'close']) {
    const { plugins, caller, write, binding, calls, updates, control } = fixture()
    const job = plugins.run(caller, write)
    write.input.title = '替换'
    const { id, details } = updates[0].approval
    assert.match(details, /第一稿/)
    assert.throws(() => plugins.decide('other', id, true))
    if (kind === 'change') binding.revision++
    if (kind === 'abort') control.abort()
    else if (kind === 'close') plugins.close()
    else plugins.decide('s', id, kind !== 'reject')
    if (kind === 'confirm') {
      await job
      assert.equal(calls[0][1].title, '第一稿')
    } else await assert.rejects(job)
    assert.equal(calls.length, Number(kind === 'confirm'))
    assert.throws(() => plugins.decide('s', id, true))
  }
})
test('原生和工作台会话使用宿主逐次决定，工具回传插件结果', async () => {
  const { plugins, updates, caller, calls } = fixture()
  const exec = {
    agent: { id: 'native', session: { header: { cwd: 'project' } } },
    signal: caller.signal,
    callId: 'r',
  }
  const use = (args) => plugins.tool.execute(args, exec)
  assert.ok(JSON.parse(await use({ action: 'catalog' })).canvas.includes('cards'))
  const args = { plugin: 'canvas', action: 'cards', target: '{"projectId":"p","canvasId":"c"}' }
  assert.equal(JSON.parse(await use(args)).result.id, 'result')
  await use(args)
  assert.equal(updates.length, 2)
  assert.equal(updates[0].agent, exec.agent)
  assert.equal(calls.length, 2)
})
