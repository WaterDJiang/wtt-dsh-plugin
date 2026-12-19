import { test } from 'node:test'
import assert from 'node:assert/strict'
import { discover, inventory } from '../src/capabilities.mjs'

test('第三方技能只使用当前助手可调用的目录，空目录替代旧目录，不转交技能路径或描述', () => {
  const agent = {
    session: {
      surface: { nodes: [0] },
      eventAt: () => ({
        type: 'user/message',
        data: {
          source: {
            kind: 'skill-catalog',
            entries: [{ name: 'example-slides', description: '隐私信息' }],
          },
        },
      }),
    },
  }
  const ctx = {
    get: () => ({
      getAll(scope) {
        assert.equal(scope, agent)
        return [{ name: 'skill' }]
      },
    }),
  }
  const before = discover(ctx, agent, [], '用 example-slides 做课件')
  assert.ok(before.native)
  assert.deepEqual(before.skills, ['example-slides'])
  assert.ok(!before.text.includes('隐私信息'))
  assert.deepEqual(
    discover(ctx, agent, [{ source: { kind: 'skill-catalog', entries: [] } }], '写文章').skills,
    [],
  )
  assert.deepEqual(discover({ get: () => null }, agent, [], '写文章').skills, [])
})
test('登记信息按宿主刷新，不回传插件选项、错误详情或本机路径', async () => {
  const row = {
    moduleName: 'thirdparty',
    enabled: true,
    fiberPhase: 'active',
    diagnostic: 'secret',
  }
  const ctx = { get: () => ({ list: () => ({ entries: [row, { moduleName: '/private/a' }] }) }) }
  assert.deepEqual((await inventory(ctx)).entries, [{ name: 'thirdparty', status: '已启用' }])
  row.enabled = false
  assert.equal((await inventory(ctx)).entries[0].status, '未启用')
})
