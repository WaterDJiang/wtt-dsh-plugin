import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { controller } from '../src/controller.mjs'
import { preferences } from '../src/catalog.mjs'
import { identify, registry } from '../src/host.mjs'
import {
  personaPresets,
  personaPrompt,
  portraitCategory,
  validatePersona,
} from '../src/persona.mjs'

const persona = {
  alias: '小杉',
  avatar: 'initial',
  address: '林老师',
  style: '有不同判断就直接指出',
  teamwork: '先核实分工',
}
const standard = { revision: 0, skills: [], recall: false, persona }
function fixture(t) {
  const db = new DatabaseSync(':memory:')
  const host = { wttKnowledgeV1: { id: 'wtt-knowledge', api: 1 } }
  const ctx = {
    get: (key) => host[key],
    workspaceRegistry: {
      archivedSessionIds: [],
      get: (id) => ({ id, sessionIds: [id] }),
    },
  }
  const sessions = registry(ctx, db)
  db.exec("INSERT INTO bot_session VALUES ('a','a'),('b','b')")
  const hub = controller(ctx, db, sessions, null)
  const signal = new AbortController().signal
  const api = (action, fields = {}, sessionId = 'a') =>
    hub.run({ sessionId, action, ...fields }, signal)
  t.after(() => {
    hub.close()
    db.close()
  })
  return { db, host, hub, api, signal, sessions }
}
test('人格字段的白名单、字数与预设，私人称呼只进主对话', () => {
  for (const preset of personaPresets)
    assert.deepEqual(validatePersona(preset.values), preset.values)
  assert.deepEqual(validatePersona({ alias: ' 小杉  ', style: '  ' }), { alias: '小杉' })
  for (const bad of [
    null,
    [],
    { intro: 2 },
    { role: 'chief' },
    { alias: '@小瓦' },
    { address: '甲\n乙' },
    { avatar: 'unknown' },
    { style: '长'.repeat(501) },
    { teamwork: '\u0000' },
    { recall: true },
  ])
    assert.throws(() => validatePersona(bad))
  assert.match(personaPrompt(persona, 'main'), /林老师/)
  for (const room of ['team', 'plan']) {
    assert.match(personaPrompt(persona, room), /先核实分工/)
    assert.doesNotMatch(personaPrompt(persona, room), /林老师/)
  }
  assert.equal(personaPrompt(persona, 'external'), '')
  assert.equal(personaPrompt({}, 'team'), '')
  assert.equal(personaPrompt({ address: '林老师' }, 'team'), '')
  assert.equal(portraitCategory('每节先案例再讲解'), '工作方法')
  assert.equal(portraitCategory('以后不要堆砌套话'), '纠错与禁忌')
  assert.equal(portraitCategory('交付需要核对出处'), '质量标准')
  assert.equal(portraitCategory('做决定优先考虑可逆性'), '决策习惯')
  assert.equal(portraitCategory('今天天气不错'), '其他记忆')
})
test('工作区隔离，同一版本只保存一次，兼容旧客户端和原有委托授权', async (t) => {
  const { api, db, hub } = fixture(t)
  const prev = hub.settings.binding('a')
  const saved = await api('saveDefaults', standard)
  assert.equal(saved.inheritDelegated, true)
  assert.deepEqual(hub.settings.binding('a'), prev)
  assert.deepEqual(preferences(db, {}).defaults('a').persona, persona)
  assert.deepEqual(hub.settings.defaults('b').persona, {})
  await assert.rejects(api('saveDefaults', standard), /已变化/)
  await assert.rejects(
    api('saveDefaults', { ...standard, revision: 1, persona: { delegated: true } }),
    /无法识别/,
  )
  const stopped = await api('saveDefaults', { ...saved, disableTaskRecall: true })
  assert.ok(!stopped.inheritDelegated)
  const old = await api('saveDefaults', { revision: 2, skills: [], recall: true })
  assert.deepEqual(old.persona, persona)
  assert.equal(old.recall, true)
  const reset = await api('saveDefaults', { ...old, persona: {}, recall: false })
  assert.deepEqual(reset.persona, {})
  assert.ok(!reset.inheritDelegated)
  db.prepare('INSERT INTO bot_skill_defaults VALUES(?,?,?)').run(
    'b',
    3,
    JSON.stringify({ skills: [], recall: false }),
  )
  const original = await api('saveDefaults', { ...standard, revision: 3 }, 'b')
  assert.ok(!original.inheritDelegated)
})
test('小瓦的真实首步快照在不读取记忆时也带人格；状态回执不重复读取，关闭后拒绝迟到结果', async (t) => {
  const { api, hub, host, sessions, signal } = fixture(t)
  let reads = 0
  host.wttKnowledgeV1.dialogue = async ({ workspace, botId, op }) => {
    assert.deepEqual([workspace, botId, op], ['a', 'xiaowa', 'recall'])
    reads++
    return [{ body: '我偏好简洁的案例' }]
  }
  const main = async (id, started) => {
    const messages = [
      { content: [{ type: 'text', text: '你好' }], source: { kind: 'user', rpcId: 'A' } },
    ]
    const res = await identify(
      { agent: { id, session: { header: {} } }, step: 1, messages, signal },
      async () => ({ kind: 'enter', messages }),
      sessions.native,
      () => '',
      async () => started,
      undefined,
      undefined,
      hub.support,
    )
    return res.messages.at(-1).content[0].text
  }
  await api('saveDefaults', standard)
  const on = await main('a')
  assert.match(on, /林老师/)
  assert.match(on, /有不同判断就直接指出/)
  assert.doesNotMatch(on, /简洁的案例/)
  assert.doesNotMatch(await main('b'), /林老师|先核实分工/)
  assert.equal(reads, 0)
  await api('saveDefaults', { ...standard, revision: 1, recall: true })
  assert.match(await main('a', true), /林老师/)
  assert.equal(reads, 0)
  assert.match(await main('a'), /简洁的案例/)
  assert.equal(reads, 1)
  host.wttKnowledgeV1.dialogue = async () => {
    await api('saveDefaults', { ...standard, revision: 2 })
    return [{ body: '迟到' }]
  }
  await assert.rejects(main('a'), /配置已变化/)
  assert.doesNotMatch(await main('a'), /迟到|简洁的案例/)
})
test('画像只按小瓦的专属区管理，来源不暴露原始会话和后台标识，修改遗忘须确认版本', async (t) => {
  const { api, db, host } = fixture(t)
  const args = { botId: 'xiaowa', botRevision: 0, portrait: true }
  const source = 'private-uuid'
  db.prepare("INSERT INTO bot_memory_turn VALUES ('a','1',?,?)").run(source, '{"learned":true}')
  host.wttKnowledgeV1.dialogue = async (payload) => {
    assert.equal(payload.workspace, 'a')
    assert.equal(payload.botId, 'xiaowa')
    return [
      { id: 4, body: '我是培训讲师', updated: 99, source },
      { id: 5, body: '保留老记录', updated: 12 },
    ]
  }
  const list = await api('manageMemories', args)
  assert.equal(list[0].sourceLabel, '自动学习')
  assert.equal(list[0].category, '身份与工作')
  assert.equal(list[1].sourceLabel, '来源未知')
  assert.doesNotMatch(JSON.stringify(list), /private-uuid/)
  await assert.rejects(
    api('manageMemories', { ...args, botId: 'writer', botRevision: 0 }),
    /仅限小瓦/,
  )
  await assert.rejects(api('saveMemory', { ...args, body: '我爱运动' }), /确认/)
  await assert.rejects(api('saveMemory', { ...args, confirmed: true, body: '我的验证码' }), /凭据/)
  await assert.rejects(api('forgetMemory', { ...args, confirmed: true, id: 4 }), /核对/)
})
