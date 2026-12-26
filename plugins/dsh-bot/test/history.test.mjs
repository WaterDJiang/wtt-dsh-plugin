import { test } from 'node:test'
import assert from 'node:assert/strict'
import { conversations, dayLabel, transcriptPage } from '../src/history.mjs'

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

test('旧消息翻页只返回正文，隐藏工具、内部消息、思考和替换事件，拒绝无进展的游标', () => {
  const record = (seq, type, data, surfaceOp = 'append') => ({
    event: { seq, time: 123, type, data, surfaceOp },
  })
  const content = [
    { type: 'thinking', text: '内部推理' },
    { type: 'text', text: '正文' },
    { type: 'tool-call', text: '工具' },
  ]
  const user = { source: { kind: 'user' }, content }
  const records = [
    record(10, 'turn/start', {}),
    record(11, 'user/message', user),
    record(12, 'user/message', { content, source: { kind: 'system' } }),
    record(13, 'assistant/message', { message: { content } }),
    record(14, 'assistant/message', { message: { content } }, 'replace'),
    record(15, 'tool/result', user),
  ]
  const page = { records, hasMore: true }
  assert.deepEqual(transcriptPage(page, 16), {
    next: 10,
    messages: [
      { seq: 11, time: 123, user: true, text: '正文' },
      { seq: 13, time: 123, user: false, text: '正文' },
    ],
  })
  assert.throws(() => transcriptPage(page, 10), /无法继续读取/)
  assert.throws(() => transcriptPage({ records: [], hasMore: true }), /无法继续读取/)
  content[1].text = '长'.repeat(17000)
  const last = transcriptPage({ records, hasMore: false })
  assert.equal(last.next, null)
  assert.equal(last.messages[0].text, '长'.repeat(16000) + '…（完整内容见原对话）')
})
