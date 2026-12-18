import { test } from 'node:test'
import assert from 'node:assert/strict'
import { conversations, dayLabel } from '../src/history.mjs'

test('历史使用会话摘要，隔离空白、子会话、其他目录、未登记和已移出项', () => {
  const keys = [
    'p',
    'q',
    'recent',
    'older',
    'archive',
    'moved',
    'missing',
    'blank',
    'child',
    'wrong',
    'outside',
  ]
  const spaces = {
    items: [{ workspaceId: 'A', path: '/a', sessionIds: keys.filter((k) => k !== 'moved') }],
    archivedSessionIds: ['archive'],
    pinnedSessionIds: ['q', 'p'],
  }
  const byId = Object.fromEntries(keys.map((id) => [id, { title: id, cwd: '/a', updatedAt: 1 }]))
  byId.recent.updatedAt = 88
  byId.older.updatedAt = 20
  byId.older.title = ' '
  byId.child.parentId = 'p'
  byId.wrong.cwd = '/b'
  byId.blank.blank = true
  delete byId.missing
  const result = conversations(keys.slice(0, -1), 'A', spaces, { byId })
  assert.deepEqual(
    result.map((row) => row.id),
    ['q', 'p', 'recent', 'older', 'archive'],
  )
  assert.equal(result.at(-1).archived, true)
  assert.match(result[3].title, /对话/)
  assert.deepEqual(conversations(keys, 'B', spaces, { byId }), [])
})

test('置顶和本地日历分组', () => {
  const now = new Date(2026, 0, 1, 15)
  assert.equal(dayLabel({ pin: 0, time: 0 }, now), '置顶')
  assert.equal(dayLabel({ time: new Date(2026, 0, 1).getTime() }, now), '今天')
  assert.equal(dayLabel({ time: new Date(2025, 11, 31, 23, 59).getTime() }, now), '昨天')
  assert.equal(dayLabel({ time: new Date(2025, 11, 30, 23, 59).getTime() }, now), '更早')
})

test('冷启动只在目录确认会话后恢复，超时解除订阅', async () => {
  const { waitForSession } = await import('../src/history.mjs')
  const byId = {}
  const listeners = new Set()
  let refreshes = 0
  const sessions = {
    list: {
      getSnapshot: () => ({ byId }),
      subscribe: (fn) => {
        listeners.add(fn)
        return () => listeners.delete(fn)
      },
    },
    refresh: async () => {
      refreshes++
    },
  }
  const pending = waitForSession(sessions, 'old')
  await new Promise((r) => setImmediate(r))
  assert.equal(listeners.size, 1)
  byId.old = { id: 'old' }
  for (const cb of listeners) cb()
  await pending
  await waitForSession(sessions, 'old')
  assert.equal(refreshes, 1)
  assert.equal(listeners.size, 0)
  await assert.rejects(waitForSession(sessions, 'missing', 10), /暂时无法打开/)
  assert.equal(listeners.size, 0)
})
