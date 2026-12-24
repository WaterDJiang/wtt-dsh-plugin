import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { service } from '../../dsh-knowledge/dist/host.mjs'
import { knowledgeProvider } from '../../dsh-knowledge/src/bot-bridge.mjs'
import { controller } from '../src/controller.mjs'
import { registry } from '../src/host.mjs'

test('真实知识库的画像直接修改原记忆，保留来源、隔离范围、过期写入拦截和撤权', async (t) => {
  const home = await mkdtemp(join(tmpdir(), 'chief-portrait-'))
  const db = new DatabaseSync(':memory:')
  const store = service(home)
  const ctx = {
    get: (k) => ctx[k],
    workspaceRegistry: { archivedSessionIds: [], get: (id) => ({ id, sessionIds: [id] }) },
  }
  const kb = (ctx.wttKnowledgeV1 = knowledgeProvider(ctx, store))
  const sessions = registry(ctx, db)
  db.exec("INSERT INTO bot_session VALUES ('a','a'),('b','b')")
  const hub = controller(ctx, db, sessions, null)
  t.after(async () => {
    hub.close()
    db.close()
    await store.close()
    await rm(home, { recursive: true, force: true })
  })
  const signal = new AbortController().signal
  let botRevision = 0
  const api = (action, params = {}, sessionId = 'a') =>
    hub.run(
      {
        action,
        sessionId,
        botId: 'xiaowa',
        portrait: true,
        botRevision,
        confirmed: true,
        ...params,
      },
      signal,
    )
  await kb.remember({ workspace: 'a', botId: 'writer', body: '其他机器人专属' })
  await kb.dialogue({
    workspace: 'a',
    groupId: 'sandbox-group-99',
    op: 'add',
    key: 'k',
    source: 's',
    items: [{ body: '群专属' }],
  })
  await hub.services.memory.capture('a', 11, { explicit: true, items: ['我的职业是讲师'] }, signal)
  await api('saveMemory', { body: '我的习惯是每天整理素材' })
  const list = await api('manageMemories')
  assert.equal(list.length, 2)
  assert.ok(list.some((x) => x.sourceLabel === '主对话保存' && x.category === '身份与工作'))
  const n = list.find((x) => x.sourceLabel === '手动添加')
  assert.equal(n.category, '工作方法')
  assert.deepEqual(await api('manageMemories', {}, 'b'), [])
  const version = { id: n.id, updated: n.updated }
  await api('saveMemory', { ...version, body: '我的风格是青色极简' })
  await assert.rejects(api('forgetMemory', version), /记忆已变化/)
  const edited = (await api('manageMemories')).find((x) => x.id === n.id)
  assert.equal(edited.sourceLabel, '手动修改')
  assert.equal(edited.category, '审美与表达')
  assert.equal(await hub.support('a', '你好', signal), '')
  await api('saveDefaults', {
    persona: { principles: '交付前核验' },
    recall: true,
    revision: 0,
    skills: [],
  })
  botRevision = 1
  assert.match(await hub.support('a', '我的风格', signal), /青色极简/)
  await api('forgetMemory', { id: edited.id, updated: edited.updated })
  assert.doesNotMatch(await hub.support('a', '我的风格', signal), /青色极简|其他机器人专属|群专属/)
  const left = await kb.memories({ workspace: 'a', scope: 'bot', botId: 'xiaowa' })
  assert.deepEqual(
    left.map((n) => n.body),
    ['我的职业是讲师'],
  )
  assert.equal((await kb.memories({ workspace: 'a', scope: 'bot', botId: 'writer' })).length, 1)
  await api('saveDefaults', { revision: 1, skills: [], recall: false })
  assert.doesNotMatch(await hub.support('a', '我的职业', signal), /讲师/)
  assert.match(await hub.support('a', '你好', signal), /交付前核验/)
})
