import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { randomUUID } from 'node:crypto'
import { setImmediate as tick } from 'node:timers/promises'
import { identify, registry } from '../src/host.mjs'
import { controller } from '../src/controller.mjs'
import { planTurn, mentions, validateGroup, chief, withoutMentions } from '../src/team-routing.mjs'
import { baseProfile } from '../src/profiles.mjs'

const lesson = baseProfile('lesson'),
  exam = baseProfile('exam')
const roster = [chief, lesson, exam]
const group = {
  type: 'group',
  title: '课程研发组',
  owner: chief.id,
  members: roster.map((b) => b.id),
  revision: 1,
}

test('点名支持中文标点、全角 @、重名消歧、并列和去重，拒绝未知或停用成员', () => {
  const plan = (text, all) => planTurn(group, roster, text, all)
  assert.deepEqual(plan('请看看').selected, [chief])
  assert.deepEqual(plan('＠命题助手，@课件设计师 一起看 @命题助手').selected, [exam, lesson])
  assert.equal(plan('请写给 test@local.dev').calls, 1)
  assert.equal(
    withoutMentions('@课件设计师帮我写给 test@local.dev', roster),
    '帮我写给 test@local.dev',
  )
  assert.equal(plan('小瓦，组织大家设计一门 AI 企业培训课程。').calls, 4)
  assert.equal(plan('不要让大家一起讨论').calls, 1)
  assert.equal(plan('请大家一起讨论', false).calls, 1)
  assert.equal(plan('大家，下午好').calls, 1)
  assert.equal(plan('大家都在吗？').calls, 1)
  assert.equal(plan('请大家注意安全').calls, 1)
  assert.equal(plan('团队协作的定义是什么？').calls, 1)
  assert.equal(plan('请大家先不要讨论').calls, 1)
  assert.equal(plan('请大家一起写一个大纲').calls, 4)
  assert.equal(plan('帮我组织大家一起写个报告').calls, 4)
  assert.equal(plan('@命题助手').calls, 1)
  assert.equal(plan('@命题助手 帮我讨论', true).calls, 3)
  assert.throws(() => plan('@不存在 请不要派错人'), /找不到/)
  assert.deepEqual(mentions('@创作助手', [{ name: '创作' }, { name: '创作助手' }]), [
    { name: '创作助手' },
  ])
  assert.throws(
    () => planTurn(group, [chief, lesson, { ...exam, enabled: false }], '@命题助手'),
    /停用/,
  )
  for (const invalid of [
    { title: ' ' },
    { members: ['exam'] },
    { members: ['exam', 'exam'] },
    { members: ['lesson', 'exam'] },
    { members: ['xiaowa', 'other'] },
  ]) {
    assert.throws(() => validateGroup({ ...group, ...invalid }, roster))
  }
})

async function fixture(t) {
  const db = new DatabaseSync(':memory:')
  const spaces = ['a', 'b'].map((id) => ({
    id,
    path: '/' + id,
    sessionIds: [],
    async attachSession(key) {
      this.sessionIds.push(key)
    },
  }))
  const state = { db, calls: [], memos: 0, epoch: 1 }
  const ctx = {
    workspaceRegistry: {
      list: () => spaces,
      archivedSessionIds: [],
      async archiveSession(id) {
        assert.ok(spaces.some((w) => w.sessionIds.includes(id)))
        if (!this.archivedSessionIds.includes(id)) this.archivedSessionIds.push(id)
      },
      async unarchiveSession(id) {
        this.archivedSessionIds = this.archivedSessionIds.filter((key) => key !== id)
      },
      get: (id) => spaces.find((w) => w.id === id),
    },
    agents: {
      async create({ seed }) {
        assert.deepEqual(
          seed.map((e) => e.type),
          ['turn/start', 'session/title', 'turn/end'],
        )
        return { dispose: async () => {} }
      },
    },
    sessionController: {
      async list() {
        return {
          items: spaces.flatMap((w) =>
            w.sessionIds.map((sessionId) => ({ cwd: w.path, sessionId })),
          ),
        }
      },
      async create({ workspaceId }) {
        const sessionId = randomUUID()
        spaces.find((w) => w.id === workspaceId).sessionIds.push(sessionId)
        return { sessionId }
      },
    },
    agentDefaultModel: { currentSelection: () => ({ provider: 'local', model: 'default' }) },
    modelController: {
      catalog: () => ({
        groups: [{ id: 'local', models: [{ id: 'custom' }] }],
        routableProviders: ['local'],
      }),
    },
    wttKnowledgeV1: {
      id: 'wtt-knowledge',
      api: 1,
      revision: () => state.epoch,
      libraries: () => [{ id: 1, enabled: true }],
      search: async () =>
        state.empty
          ? []
          : [
              {
                lib: 1,
                library: '规章',
                title: '原始材料',
                hash: 'abc',
                path: 'a.md',
                body: '不可转发的原文',
              },
            ],
      preview: async () => {
        if (state.block) throw Error('已撤销')
      },
      memories: async () => {
        state.memos++
        return state.memory
          ? [{ body: '私人语气', id: 4, scope: 'bot', updated: state.updated || 1 }]
          : []
      },
    },
    llm: {
      async prepareCall(route) {
        return {
          config: {},
          async *stream({ messages, system }) {
            const data = JSON.parse(messages[0].content[0].text)
            state.systems?.push(system)
            state.calls.push({ ...data, model: route.model })
            if (state.pause) await state.pause
            if (state.fail === data.speaker.id) throw Error('provider error raw')
            yield {
              type: 'text-delta',
              text: data.speaker.name + '的' + data.stage + '：' + data.question + ' @小瓦',
            }
            if (data.sources.length && !state.noCite) yield { type: 'text-delta', text: ' [K1]' }
          },
        }
      },
    },
    get(id) {
      return this[id]
    },
  }
  state.ctx = ctx
  const sessions = (state.sessions = registry(ctx, db))
  let hub = controller(ctx, db, sessions, null)
  state.hub = () => hub
  state.bridge = () => hub.receiver
  state.restart = () => {
    hub.close()
    hub = controller(ctx, db, sessions, null)
  }
  t.after(() => {
    hub.close()
    db.close()
  })
  const signal = new AbortController().signal
  const main = (state.main = (
    await sessions.run({ action: 'open', workspace: 'a' }, signal)
  ).sessionId)
  const api = (state.api = (action, fields = {}, sessionId = main) =>
    hub.run({ action, sessionId, ...fields }, signal))
  state.create = async (g = group) => (await api('team.create', { group: g })).sessionId
  state.dm = async (botId = 'lesson') => (await api('team.direct', { botId })).sessionId
  state.history = async (id, fields = {}) => api('team.history', fields, id)
  state.send = async (id, text, extra = {}) => {
    const { rooms, roster } = await api('team.list', {}, id)
    const plan = planTurn(
      rooms.find((r) => r.session === id),
      roster,
      text,
      extra.collaborate,
    )
    return api('team.send', { text, turn: randomUUID(), signature: plan.signature, ...extra }, id)
  }
  state.done = async (id) => {
    for (let i = 0; i < 100; i++) {
      const result = await state.history(id)
      if (!result.active) return result.items
      await tick()
    }
    assert.fail('回复未结束')
  }
  return state
}

test('按工作区隔离。创建私聊幂等、跨会话引用拒绝、持久化后仍能回到原生小瓦', async (t) => {
  const f = await fixture(t)
  const [a, b] = await Promise.all([f.dm(), f.dm()])
  assert.equal(a, b)
  const id = await f.create()
  const signal = new AbortController().signal
  const open = (action, workspace, recent) => f.sessions.run({ action, workspace, recent }, signal)
  const other = (await open('open', 'b')).sessionId
  assert.equal((await f.api('team.list', {}, other)).rooms.length, 0)
  assert.deepEqual((await f.api('team.list', {}, other)).conversations, [other])
  assert.deepEqual((await f.api('team.list', {}, id)).conversations, [f.main])
  assert.equal((await open('entry', 'b', id)).sessionId, other)
  assert.equal((await open('open', 'a')).sessionId, f.main)
  assert.equal((await open('entry', 'a', id)).sessionId, id)
  await f.send(a, '只在私聊出现')
  const replies = await f.done(a)
  await assert.rejects(f.send(id, '不能引用', { quote: replies.at(-1).seq }), /本对话/)
  await f.send(id, '@课件设计师 只在群内回答')
  await f.done(id)
  assert.ok(!JSON.stringify(f.calls.at(-1)).includes('只在私聊出现'))
  f.restart()
  await f.send(a, '继续')
  await f.done(a)
  assert.match(JSON.stringify(f.calls.at(-1).history), /只在私聊出现/)
  assert.doesNotMatch(JSON.stringify(f.calls.at(-1)), /只在群内回答/)
  f.ctx.workspaceRegistry.archivedSessionIds.push(a)
  await assert.rejects(f.history(a), /工作区/)
  assert.notEqual(await f.dm(), a)
})

test('更改群主、成员和群名，旧版本与已移除成员无法发起调用', async (t) => {
  const f = await fixture(t)
  const id = await f.create()
  await assert.rejects(f.create(), /同名群/)
  const edit = { revision: 1, group: { title: '新群', members: ['lesson', 'exam'], owner: 'exam' } }
  await f.api('team.edit', edit, id)
  await assert.rejects(f.api('team.edit', edit, id), /已更新/)
  await assert.rejects(f.send(id, '@小瓦'), /找不到/)
  await f.send(id, '接着说')
  assert.equal((await f.done(id)).at(-1).bot, 'exam')
  await assert.rejects(f.send(id, '不能伪造', { signature: 'x' }), /重新确认/)
  await assert.rejects(f.api('saveProfile', { profile: { ...lesson, name: '小瓦' } }), /名称/)
})

test('删除整个群无需转让群主，重启恢复原成员、消息和群记忆，保留私聊和其他群', async (t) => {
  const f = await paired(t)
  const id = await f.create({ ...group, owner: 'lesson' })
  const dm = await f.dm()
  const sibling = await f.create({ ...group, title: '保留群' })
  const target = f.hub().services.memory.target(id)
  assert.ok(target.groupId)
  await f.send(id, '只在原群出现的问候')
  const posts = await f.done(id)
  const { rooms, roster } = await f.api('team.list')
  const before = rooms.find((r) => r.session === id)
  const drop = { groupId: id, revision: before.revision, confirmed: true }
  await f.api('team.delete', drop, id)
  assert.ok(f.ctx.workspaceRegistry.archivedSessionIds.includes(id))
  f.restart()
  const after = await f.api('team.list')
  assert.deepEqual(after.roster, roster)
  assert.deepEqual(after.rooms.map((r) => r.session).sort(), [dm, sibling].sort())
  assert.deepEqual(after.conversations, [f.main])
  assert.deepEqual(
    after.deletedGroups.map((r) => ({ ...r })),
    [{ session: id, title: group.title, revision: 2 }],
  )
  assert.ok(!(await f.api('channel.info')).options.some((o) => o.id === id))
  const entry = await f.sessions.run(
    { action: 'entry', workspace: 'a', recent: id },
    new AbortController().signal,
  )
  assert.equal(entry.sessionId, f.main)
  await assert.rejects(f.history(id))
  await assert.rejects(f.api('team.memory', { op: 'list' }, id))
  assert.throws(() => f.hub().services.memory.target(id))
  const stale = {
    text: '继续聊',
    turn: randomUUID(),
    signature: planTurn(before, roster, '继续聊').signature,
  }
  await assert.rejects(f.api('team.send', stale, id))
  const restore = { ...drop, revision: 2 }
  const result = await f.api('team.restore', restore)
  assert.equal(result.sessionId, id)
  assert.equal(result.workspace, 'a')
  assert.deepEqual(f.ctx.workspaceRegistry.archivedSessionIds, [])
  f.restart()
  const back = await f.api('team.list')
  assert.deepEqual(back.deletedGroups, [])
  assert.deepEqual(
    back.rooms.find((r) => r.session === id),
    { ...before, revision: 3 },
  )
  assert.deepEqual(f.hub().services.memory.target(id), target)
  assert.deepEqual(await f.done(id), posts)
  assert.equal(f.calls.length, 1)
  await assert.rejects(f.api('team.send', stale, id))
  await f.send(id, '再来一句问候')
  assert.equal((await f.done(id)).at(-1).bot, 'lesson')
})

test('删群和恢复校验当前群、确认、版本、工作区和归档状态，不能操作主聊或私聊', async (t) => {
  const f = await fixture(t)
  const id = await f.create()
  const dm = await f.dm()
  const other = (
    await f.sessions.run({ action: 'open', workspace: 'b' }, new AbortController().signal)
  ).sessionId
  const drop = { groupId: id, revision: 1, confirmed: true }
  for (const session of [f.main, dm, other]) {
    await assert.rejects(f.api('team.delete', drop, session))
    await assert.rejects(f.api('team.delete', { ...drop, groupId: session }, session))
  }
  await assert.rejects(f.api('team.delete', { ...drop, groupId: dm }, id))
  await assert.rejects(f.api('team.delete', { ...drop, confirmed: false }, id))
  await assert.rejects(f.api('team.delete', { ...drop, revision: 2 }, id))
  await assert.rejects(f.api('team.restore', drop))
  assert.deepEqual(f.ctx.workspaceRegistry.archivedSessionIds, [])
  await f.api('team.delete', drop, id)
  await assert.rejects(f.api('team.delete', drop, id))
  const restore = { ...drop, revision: 2 }
  assert.deepEqual((await f.api('team.list', {}, other)).deletedGroups, [])
  await assert.rejects(f.api('team.restore', restore, other))
  await assert.rejects(f.api('team.restore', drop))
  await assert.rejects(f.api('team.restore', { ...restore, confirmed: false }))
  await f.ctx.workspaceRegistry.archiveSession(dm)
  await assert.rejects(f.api('team.restore', { ...drop, groupId: dm }))
  assert.deepEqual(f.ctx.workspaceRegistry.archivedSessionIds, [id, dm])
  await f.api('team.restore', restore)
  await assert.rejects(f.api('team.restore', restore))
  await assert.rejects(f.api('team.delete', drop, id))
  assert.deepEqual(f.ctx.workspaceRegistry.archivedSessionIds, [dm])
})

test('归档期间阻止重复删除和旧窗口操作，宿主拒绝后原群可继续使用并重试', async (t) => {
  const f = await fixture(t)
  const id = await f.create()
  const host = f.ctx.workspaceRegistry
  const archive = host.archiveSession
  const pending = Promise.withResolvers()
  host.archiveSession = () => pending.promise
  const drop = () => f.api('team.delete', { groupId: id, revision: 1, confirmed: true }, id)
  const deleting = drop()
  await assert.rejects(drop())
  await assert.rejects(f.history(id))
  await assert.rejects(f.api('team.edit', { group, revision: 1 }, id))
  pending.reject(Error('workspace/session-active'))
  await assert.rejects(deleting)
  assert.equal((await f.history(id)).revision, 1)
  host.archiveSession = archive
  await drop()
  assert.deepEqual(host.archivedSessionIds, [id])
})

test('原生归档群也可恢复，同名新群或原成员停用时先解决冲突', async (t) => {
  const { f, say } = await learner(t)
  const id = await f.create()
  const memories = async (session) => (await f.api('team.memory', { op: 'list' }, session)).items
  await say(id, '请记住，开场用紫色')
  const original = await memories(id)
  assert.equal(original.length, 1)
  await f.ctx.workspaceRegistry.archiveSession(id)
  const [entry] = (await f.api('team.list')).deletedGroups
  assert.equal(entry.session, id)
  const restore = { groupId: id, revision: entry.revision, confirmed: true }
  const other = await f.create()
  assert.deepEqual(await memories(other), [])
  await assert.rejects(f.api('team.restore', restore))
  await f.api('team.edit', { group: { ...group, title: '另一个群' }, revision: 1 }, other)
  const paused = await f.api('saveProfile', { profile: { ...lesson, enabled: false } })
  await assert.rejects(f.api('team.restore', restore))
  assert.deepEqual(f.ctx.workspaceRegistry.archivedSessionIds, [id])
  await f.api('saveProfile', { profile: { ...paused, enabled: true } })
  assert.equal((await f.api('team.restore', restore)).sessionId, id)
  assert.deepEqual(await memories(id), original)
})

test('未创建任务的待办也保护原群，删除被拒后仍可取消待办并重试', async (t) => {
  const f = await fixture(t)
  const id = await f.create({ ...group, members: ['xiaowa', 'writer'] })
  await f.send(id, '等我确认后再让创作助手写橘猫短剧剧本')
  await f.done(id)
  const { pending } = await f.history(id)
  assert.equal(pending.length, 1)
  assert.equal(f.db.prepare('SELECT count(*) n FROM bot_job WHERE session=?').get(id).n, 0)
  const drop = () => f.api('team.delete', { groupId: id, revision: 1, confirmed: true }, id)
  await assert.rejects(drop(), /待办/)
  assert.deepEqual((await f.history(id)).pending, pending)
  await f.api('team.answer', { questionId: pending[0].questionId, cancel: true }, id)
  await drop()
  assert.deepEqual(f.ctx.workspaceRegistry.archivedSessionIds, [id])
})

test('群聊接待微信、其他平台或有执行中和待确认任务时不能删除，解除后可重试', async (t) => {
  const f = await paired(t)
  const id = await f.create()
  const drop = () => f.api('team.delete', { groupId: id, revision: 1, confirmed: true }, id)
  await f.select('group', id)
  await assert.rejects(drop())
  assert.equal(f.ctx.wttWeChatV1.target().session, id)
  await f.select('workbench', 'workbench')
  f.db
    .prepare("INSERT INTO bot_im(platform,workspace,config) VALUES ('feishu','a',?)")
    .run(JSON.stringify({ kind: 'group', session: id, bot: id }))
  await assert.rejects(drop())
  f.db.prepare("DELETE FROM bot_im WHERE platform='feishu'").run()
  for (const phase of ['generating', 'publishing', 'review']) {
    f.db.prepare("INSERT INTO bot_job VALUES('busy',?,'a',1,?,0,'{}','{}')").run(id, phase)
    await assert.rejects(drop())
    f.db.prepare("DELETE FROM bot_job WHERE id='busy'").run()
  }
  assert.deepEqual(f.ctx.workspaceRegistry.archivedSessionIds, [])
  await drop()
  assert.deepEqual(f.ctx.workspaceRegistry.archivedSessionIds, [id])
})

test('多人并发，模型不可递归调度，重复提交不产生重复费用，可停止、重启并忽略迟到结果', async (t) => {
  const f = await fixture(t)
  const id = await f.create()
  let resume
  f.pause = new Promise((resolve) => {
    resume = resolve
  })
  const turn = randomUUID()
  const question = '@命题助手 @课件设计师 讨论'
  await Promise.all([f.send(id, question, { turn }), f.send(id, question, { turn })])
  await tick()
  assert.equal(f.calls.length, 2)
  assert.equal(f.memos, 0)
  await assert.rejects(f.send(id, '继续'), /正在回复/)
  await assert.rejects(f.api('team.edit', { revision: 1, group }, id), /先停止/)
  await assert.rejects(f.api('team.delete', { groupId: id, revision: 1, confirmed: true }, id))
  assert.equal((await f.history(id)).items.filter((r) => r.status === 'running').length, 2)
  await f.api('team.stop', { turn: 'wrong' }, id)
  assert.equal((await f.history(id)).active, turn)
  await f.api('team.stop', { turn }, id)
  const dm = await f.dm()
  await f.send(dm, '另一个私聊')
  await tick()
  f.restart()
  resume()
  await tick()
  assert.equal((await f.done(id)).filter((r) => r.status === 'cancelled').length, 2)
  assert.equal((await f.done(dm)).at(-1).status, 'interrupted')
  await f.send(id, '再发一条')
  await f.done(id)
  assert.equal(f.calls.length, 4)
})

test('分工实际传入两位成员，群主只汇总真实结果，成员可引用其他人发言继续追问', async (t) => {
  const f = await fixture(t)
  const id = await f.create()
  f.fail = 'exam'
  await f.send(id, '小瓦，组织大家设计一门 AI 企业培训课程。')
  const rows = await f.done(id)
  assert.deepEqual(
    f.calls.map((c) => c.stage),
    ['plan', 'contribute', 'contribute', 'summary'],
  )
  assert.match(f.calls[1].brief.text, /小瓦的plan/)
  assert.equal(f.calls[3].replies[1].failed, true)
  assert.match(f.calls[3].replies[0].text, /课件设计师的contribute/)
  assert.equal(rows[3].status, 'error')
  assert.doesNotMatch(rows[3].error, /provider/)
  f.fail = null
  await f.send(id, '@命题助手 可以补充吗', { quote: rows[2].seq })
  await f.done(id)
  assert.equal(f.calls.at(-1).quoted.name, '课件设计师')
  assert.equal(f.calls.length, 5)
})

test('使用角色指定模型和职责，群内不读个人记忆，不向其他模型转发受限材料，核对引用及撤权', async (t) => {
  const f = await fixture(t)
  const bot = await f.api('saveProfile', {
    profile: {
      ...lesson,
      mission: '设计练习',
      model: { provider: 'local', model: 'custom' },
      libraries: [{ id: 1, mode: 'cite' }],
    },
  })
  const dm = await f.dm()
  f.memory = true
  await f.send(dm, '我的问题')
  await f.done(dm)
  assert.equal(f.calls[0].model, 'custom')
  assert.equal(f.calls[0].speaker.mission, '设计练习')
  assert.deepEqual(f.calls[0].preferences, ['私人语气'])
  const id = await f.create()
  await f.send(id, '讨论一下', { collaborate: true })
  const rows = await f.done(id)
  assert.deepEqual(f.calls[2].preferences, [])
  assert.ok(f.calls.at(-1).replies[0].private)
  assert.ok(rows[2].protected)
  assert.match(rows[2].text, /原始材料/)
  await assert.rejects(f.send(id, '继续', { quote: rows[2].seq }), /不能转发/)
  f.noCite = true
  await f.send(dm, '没有引用')
  assert.match((await f.done(dm)).at(-1).error, /来源编号/)
  f.empty = true
  await f.send(dm, '必查')
  assert.match((await f.done(dm)).at(-1).error, /没有命中/)
  f.block = true
  assert.equal((await f.done(id))[2].status, 'restricted')
  await f.api('saveProfile', { profile: { ...bot, enabled: false } })
  await assert.rejects(f.send(dm, '继续'), /停用/)
  assert.equal((await f.done(dm))[1].status, 'restricted')
})

test('私聊配置改名、独立职责、重启和翻页不串会话。旧页记忆撤回后不再展示', async (t) => {
  const f = await fixture(t)
  const dm = await f.dm()
  assert.equal(f.sessions.native(f.main), true)
  assert.equal(f.sessions.native(dm), false)
  const titles = []
  f.ctx.sessionController.rename = async (input) => {
    titles.push(input)
  }
  const saved = await f.api('saveProfile', { profile: { ...lesson, name: '小课' } })
  assert.deepEqual(titles, [{ sessionId: dm, title: 'WTT · 小课' }])
  assert.equal((await f.api('team.list')).rooms[0].title, '小课')
  f.memory = true
  await f.send(dm, '按我喜欢的格式')
  const record = (await f.done(dm))[1]
  assert.equal(record.protected, true)
  const checks = [record.seq]
  assert.deepEqual(await f.history(dm, { checks }), { hidden: [] })
  f.memory = false
  for (let n = 0; n < 21; n++) {
    await f.send(dm, '讨论' + n)
    await f.done(dm)
  }
  const last = await f.history(dm)
  assert.ok(last.more)
  assert.equal(last.items.length, 40)
  assert.deepEqual(await f.history(dm, { checks }), { hidden: checks })
  f.restart()
  const older = await f.history(dm, { before: last.items[0].seq })
  assert.equal(older.items.length, 4)
  assert.equal(older.items[1].text, '')
  assert.equal(older.items[1].status, 'restricted')
  await assert.rejects(f.history(dm, { checks: [0] }), /编号无效/)
  const id = await f.create()
  assert.deepEqual(await f.history(id, { checks }), { hidden: [] })
  const other = await f.api('saveProfile', {
    profile: { ...saved, id: '', name: '小练', mission: '只给出练习' },
  })
  const next = await f.dm(other.id)
  await f.send(next, '请出一道')
  assert.equal((await f.done(next))[1].name, '小练')
  assert.equal(f.calls.at(-1).speaker.mission, '只给出练习')
  assert.deepEqual(f.calls.at(-1).history, [])
})

test('每一位默认成员均可独立私聊，引用不足时明确标记，生成时撤权不返回受保护内容', async (t) => {
  const f = await fixture(t)
  for (const id of ['reader', 'lesson', 'exam', 'writer', 'analyst']) {
    const session = await f.dm(id)
    await f.send(session, '说说你的职责')
    const row = (await f.done(session))[1]
    assert.equal(row.bot, id)
    assert.equal(row.status, 'done')
    assert.equal(row.needsSource, id === 'reader')
    assert.equal(f.calls.at(-1).speaker.id, id)
    assert.deepEqual(f.calls.at(-1).history, [])
  }
  await f.api('saveProfile', { profile: { ...lesson, libraries: [{ id: 1, mode: 'cite' }] } })
  const dm = await f.dm()
  let resume
  f.pause = new Promise((resolve) => {
    resume = resolve
  })
  await f.send(dm, '检索原文')
  await tick()
  f.epoch++
  resume()
  const row = (await f.done(dm)).at(-1)
  assert.equal(row.status, 'error')
  assert.equal(row.text, undefined)
  assert.match(row.error, /已变化/)
})

test('空白机器人能私聊和担任群主，修改身份保留记录，重复、冒名、停用和过时设置受限', async (t) => {
  const f = await fixture(t)
  const make = (profile) => f.api('saveProfile', { profile })
  const base = {
    ...baseProfile('custom'),
    name: '课程评审员',
    mission: '审阅教学目标',
    avatar: 'initial',
  }
  const bot = await make(base)
  await assert.rejects(make(base), /同名/)
  await assert.rejects(make({ ...base, name: '小瓦' }), /名称/)
  await assert.rejects(make({ ...base, name: '＠课程' }), /名称/)
  const roster = (await f.api('team.list')).roster
  const b = roster.find((v) => v.id === bot.id)
  assert.equal(b.avatar, 'initial')
  assert.deepEqual(b.tasks, [])
  const room = await f.dm(bot.id)
  await f.send(room, '评一下课程')
  await f.done(room)
  assert.equal(f.calls.at(-1).speaker.mission, base.mission)
  assert.equal(f.memos, 0)
  const g = await f.create({ ...group, owner: bot.id, members: [chief.id, bot.id] })
  await f.send(g, '我想讨论')
  await f.done(g)
  assert.deepEqual(
    f.calls.map((v) => v.speaker.id),
    [bot.id, bot.id],
  )
  const paused = await make({ ...bot, enabled: false })
  assert.equal(await f.dm(bot.id), room)
  assert.match(JSON.stringify(await f.history(room)), /评一下课程/)
  await assert.rejects(f.send(room, '停用后不再接话'), /停用|不可用/)
  await assert.rejects(f.send(g, '群主已停用'), /停用|不可用/)
  assert.equal(f.calls.length, 2)
  await assert.rejects(make(bot), /配置已改变/)
  const on = await make({ ...paused, enabled: true, name: '评审组长', rights: ['writeDeck'] })
  f.restart()
  assert.equal(await f.dm(on.id), room)
  assert.match(JSON.stringify(await f.history(room)), /评一下课程/)
  assert.deepEqual((await f.api('team.list')).roster.find((v) => v.id === bot.id).tasks, ['lesson'])
})

async function paired(t) {
  const f = await fixture(t)
  let version = randomUUID(),
    target = null
  const wx = (f.ctx.wttWeChatV1 = {
    id: 'wtt-creation-workbench',
    api: 1,
    current: () => ({ version, target }),
    target: () => target,
    select(value, next) {
      assert.equal(version, value)
      version = randomUUID()
      target = next ? { ...next, id: version } : null
    },
  })
  f.select = async (kind, id, options = {}) => {
    const state = await f.api('channel.info')
    const item = state.options.find((o) => o.kind === kind && o.id === id)
    assert.ok(item)
    return f.api('channel.save', {
      ...item,
      version: state.version,
      bindingRevision: state.bindingRevision,
      confirmed: true,
      ...options,
    })
  }
  f.event = (text, opts = {}) => ({
    text,
    requestId: randomUUID(),
    target,
    signal: new AbortController().signal,
    current: () => wx.target()?.id === target?.id,
    ...opts,
  })
  f.receive = async (event) => {
    for (let i = 0; i < 120; i++) {
      const r = await f.bridge().receive(event)
      if (!r.pending) return r
      await tick()
    }
    assert.fail('未完成微信轮次')
  }
  return f
}

test('微信接待默认不变，保存需明确选择，跨区、重放、旧版本、归档、冒充微信消息均被拒绝', async (t) => {
  const f = await paired(t)
  const s = await f.api('channel.info')
  assert.equal(s.selected.kind, 'workbench')
  assert.equal(s.options.length, 7)
  assert.equal((await f.api('team.list')).rooms.length, 0)
  await assert.rejects(f.select('dm', 'lesson', { confirmed: false }), /确认/)
  await assert.rejects(f.select('dm', 'lesson', { version: 'expired' }), /变化/)
  await assert.rejects(f.select('dm', 'lesson', { revision: 500 }), /变化/)
  assert.equal((await f.api('team.list')).rooms.length, 0)
  const { sessionId: id } = await f.select('dm', 'lesson')
  assert.equal(id, await f.dm())
  const other = (
    await f.sessions.run({ action: 'open', workspace: 'b' }, new AbortController().signal)
  ).sessionId
  const o = await f.api('channel.info', {}, other)
  assert.equal(o.elsewhere, true)
  assert.equal(o.selected, null)
  assert.ok(!JSON.stringify(o).includes(id))
  await assert.rejects(f.send(id, '伪造', { turn: 'wx-' + randomUUID() }))
  await f.send(id, '桌面内容不可传给微信')
  await f.done(id)
  const hello = f.event('在手机上提问')
  const reply = await f.receive(hello)
  assert.match(reply.text, /在手机上提问/)
  assert.doesNotMatch(JSON.stringify(f.calls.at(-1)), /桌面内容/)
  const rows = await f.done(id)
  assert.equal(rows.length, 4)
  assert.equal(rows[2].name, '我 · 微信')
  assert.ok(!JSON.stringify(rows).includes(hello.target.id))
  f.restart()
  assert.deepEqual(await f.receive(hello), reply)
  assert.equal(f.calls.length, 2)
  await assert.rejects(f.receive({ ...hello, text: '篡改原文' }), /不符/)
  await assert.rejects(f.receive({ ...hello, current: () => false }), /失效/)
  await assert.rejects(f.receive({ ...hello, target: { ...hello.target, workspace: 'b' } }))
  f.ctx.workspaceRegistry.archivedSessionIds.push(id)
  assert.equal((await f.api('channel.info')).selected, null)
  assert.equal((await f.api('team.activity')).session, null)
  await assert.rejects(f.receive(hello))
  await f.select('workbench', 'workbench')
  assert.equal(f.ctx.wttWeChatV1.target(), null)
})

test('微信群聊沿用群主、点名和协作规则，只返回汇总，重绑不带入旧微信历史', async (t) => {
  const f = await paired(t),
    id = await f.create()
  await f.select('group', id)
  const first = f.event('仅第一次的问候')
  assert.match((await f.receive(first)).text, /小瓦/)
  assert.equal(f.calls[0].speaker.id, 'xiaowa')
  assert.match((await f.receive(f.event('@命题助手 说说练习'))).text, /命题助手/)
  assert.equal(f.calls.length, 2)
  assert.match((await f.receive(f.event('@已删除成员'))).text, /点名/)
  assert.equal(f.calls.length, 2)
  const answer = await f.receive(f.event('请大家一起讨论'))
  assert.match(answer.text, /summary/)
  assert.doesNotMatch(answer.text, /的plan|的answer/)
  assert.equal(f.calls.length, 6)
  await f.select('workbench', 'workbench')
  await f.select('group', id)
  await f.receive(f.event('再来'))
  assert.doesNotMatch(JSON.stringify(f.calls.at(-1)), /仅第一次/)
  assert.equal(f.calls.length, 7)
})

test('微信不发专属资料和记忆，停用机器人后既不重放也不转交小瓦', async (t) => {
  const f = await paired(t)
  const role = await f.api('saveProfile', {
    profile: { ...lesson, libraries: [{ id: 1, mode: 'cite' }] },
  })
  f.memory = true
  const { sessionId: id } = await f.select('dm', 'lesson')
  const event = f.event('查询规章')
  const r = await f.receive(event)
  assert.match(r.text, /请在桌面/)
  assert.doesNotMatch(r.text, /原始材料|私人语气|不可转发/)
  assert.equal((await f.done(id)).at(-1).protected, true)
  await f.api('saveProfile', { profile: { ...role, enabled: false } })
  await assert.rejects(f.receive(event), /停用/)
  assert.equal((await f.api('channel.info')).selected, null)
  assert.equal(f.calls.length, 1)
})

test('微信总助手由手动选择创建，帮助、预览、拒绝错误码和转交工作台无需模型或写入权限', async (t) => {
  const f = await paired(t)
  await assert.rejects(f.dm('xiaowa'))
  const { sessionId: id } = await f.select('chief', chief.id)
  assert.notEqual(id, f.main)
  assert.equal((await f.api('team.activity')).session, id)
  assert.match((await f.receive(f.event('菜单'))).text, /WTT Bot/)
  assert.match((await f.receive(f.event('做课件'))).text, /画布/)
  assert.match((await f.receive(f.event('查看任务'))).text, /还没有/)
  assert.deepEqual(await f.receive(f.event('工作台 菜单')), { project: true, text: '菜单' })
  assert.deepEqual(await f.receive(f.event('设计一张插画')), {
    project: true,
    text: '设计一张插画',
  })
  for (const d of [
    null,
    {},
    { expiresAt: Date.now() - 10 },
    { expiresAt: Date.now() + 50, channel: 'wrong' },
  ]) {
    const event = f.event('确认写入 1234ABCD')
    const dialog = { kind: 'bot-review', code: '1234ABCD', channel: event.target.id, ...d }
    assert.match((await f.receive({ ...event, dialog })).text, /当前预览/)
  }
  assert.equal(f.calls.length, 0)
  assert.equal((await f.api('jobs', {}, id)).length, 0)
  assert.doesNotMatch(JSON.stringify(await f.done(id)), /1234ABCD/)
})

test('主对话仅按本轮正文指派，支持自建、多选和专业请求，保留原生引用及咨询', () => {
  const bots = [
    ...roster,
    baseProfile('writer'),
    baseProfile('reader'),
    baseProfile('analyst'),
    { ...baseProfile('custom', 'review'), name: '课程评审员' },
  ]
  const choose = (text) => planTurn({ type: 'chief', owner: chief.id }, bots, text)
  for (const text of [
    '聊天吧',
    '如何出一道选择题？',
    '小瓦，请不要让命题助手回答',
    '命题助手回答得很棒',
    '看看“@命题助手 出题”',
    '> @命题助手 出题',
    '`@命题助手`',
    '能不能让命题助手参与？',
    'test@domain.com',
    '@[命题助手](plugin://@wtt/bot)',
    '@命题助手.md',
    '打开 @文件夹/说明.md',
    '怎么 @课件设计师',
    '关于选择题的想法',
  ]) {
    assert.equal(choose(text).invited, false, text)
  }
  for (const [text, ids] of [
    ['＠课程评审员 @命题助手 @课程评审员 评论', ['review', 'exam']],
    ['小瓦，请让课程评审员和课件设计师分别给建议', ['review', 'lesson']],
    ['让命题助手回答', ['exam']],
    ['帮我出三道关于时间管理的选择题', ['exam']],
    ['给我一道关于时间管理的选择题', ['exam']],
    ['帮我设计一份课程大纲', ['lesson']],
    ['请写一篇演讲稿', ['writer']],
    ['从知识库检索原文', ['reader']],
    ['帮我分析近期股价走势', ['analyst']],
    ['@课件设计师 帮我出一道选择题', ['lesson']],
  ])
    assert.deepEqual(
      choose(text).selected.map((b) => b.id),
      ids,
      text,
    )
  assert.equal(choose('小瓦，请组织大家一起讨论培训开场。').calls, bots.length + 1)
  assert.throws(() => choose('@不存在助手 出题'), /找不到/)
  assert.equal(
    planTurn(
      { type: 'dm', owner: 'lesson', members: ['lesson'] },
      bots,
      '@命题助手 回答',
      undefined,
      true,
    ).selected[0],
    lesson,
  )
})

test('桌面私聊外援只读本对话最近三轮，下一条回到私聊对象', async (t) => {
  const f = await fixture(t)
  const dm = await f.dm()
  const other = await f.dm('exam')
  await f.send(other, '另一个私聊')
  await f.done(other)
  for (const question of ['已过期', '练习一', '练习二', '练习三']) {
    await f.send(dm, question)
    await f.done(dm)
  }
  await f.send(dm, '@命题助手 出题')
  assert.equal((await f.done(dm)).at(-1).bot, 'exam')
  const last = f.calls.at(-1)
  assert.equal(last.history.length, 6)
  assert.deepEqual(
    last.history.filter((r) => r.name === '我').map((r) => r.text),
    ['练习一', '练习二', '练习三'],
  )
  assert.doesNotMatch(JSON.stringify(last), /另一个私聊|已过期/)
  assert.deepEqual(last.preferences, [])
  await f.send(dm, '谢谢')
  assert.equal((await f.done(dm)).at(-1).bot, 'lesson')
})

function mainChat(f) {
  const events = []
  const session = {
    header: {},
    surface: { nodes: [] },
    snapshotEvents: () => events,
    append(type, data, options) {
      const seq = events.length
      events.push({ seq, type, data })
      if (options?.surfaceOp === 'append') this.surface.nodes.push(seq)
    },
  }
  const agent = { id: f.main, session }
  const send = async (turn, text, rpcId = randomUUID(), signal = new AbortController().signal) => {
    const messages = [
      { role: 'user', source: { kind: 'user', rpcId }, content: [{ type: 'text', text }] },
    ]
    const hub = f.hub()
    const result = await identify(
      { agent, step: 1, turn, signal, messages },
      async () => ({ kind: 'enter', messages }),
      f.sessions.native,
      hub.report,
      hub.dispatch,
      hub.invite,
    )
    session.append('turn/end', { turn })
    return result
  }
  return { send, session, events, answers: (turn) => f.api('team.answers', { turn }) }
}

test('仅本地小瓦获得团队人格，成员和微信不继承，邀请时过滤主对话的私人称呼', async (t) => {
  const f = await paired(t)
  const id = await f.create()
  const persona = { alias: '总协调', avatar: 'writer', intro: '主理课程验收', address: '陈先生' }
  await f.api('saveDefaults', { revision: 0, skills: [], recall: false, persona })
  const roster = (await f.api('team.list')).roster
  const me = roster.find((bot) => bot.id === chief.id)
  assert.equal(me.alias, persona.alias)
  assert.equal(me.avatar, persona.avatar)
  assert.equal(me.name, '小瓦')
  assert.doesNotMatch(JSON.stringify(roster), /陈先生|主理课程验收/)
  f.systems = []
  await f.send(id, '请大家一起讨论')
  await f.done(id)
  assert.equal(f.systems.length, 4)
  for (const [index, system] of f.systems.entries()) {
    assert.equal(system.includes(persona.intro), f.calls[index].speaker.id === chief.id)
    assert.doesNotMatch(system, /陈先生/)
  }
  await f.select('group', id)
  await f.receive(f.event('仅限微信的问候'))
  assert.equal(f.calls.at(-1).speaker.id, chief.id)
  assert.doesNotMatch(f.systems.at(-1), /陈先生|主理课程验收/)
  const chat = mainChat(f)
  chat.session.append(
    'user/message',
    {
      source: { kind: 'wtt-bot', form: 'snapshot' },
      content: [{ type: 'text', text: '过期人格配置' }],
    },
    { surfaceOp: 'append' },
  )
  const text = '陈先生，之前决定在开场做示范。'
  chat.session.append(
    'assistant/message',
    { message: { content: [{ type: 'text', text }] } },
    { surfaceOp: 'append' },
  )
  await chat.send(1, '@命题助手 设计开场')
  assert.equal(f.calls.at(-1).speaker.id, 'exam')
  assert.match(JSON.stringify(f.calls.at(-1).history), /开场做示范/)
  assert.equal(chat.events[1].data.message.content[0].text, text)
  assert.doesNotMatch(f.systems.at(-1), /主理课程验收/)
  assert.doesNotMatch(JSON.stringify(f.calls), /陈先生|主理课程验收|过期人格配置/)
  await f.api('saveDefaults', { revision: 1, skills: [], recall: false, persona: {} })
  await f.send(id, '今天想聊什么')
  await f.done(id)
  assert.equal(f.calls.at(-1).speaker.id, chief.id)
  assert.doesNotMatch(f.systems.at(-1), /主理课程验收|过期人格配置/)
})

test('主对话独立请求、回执去重、真实身份、同一会话历史与重载后的受限正文', async (t) => {
  const f = await fixture(t)
  const chat = mainChat(f)
  const custom = await f.api('saveProfile', {
    profile: { ...baseProfile('custom'), name: '课程评审员', mission: '核对教学目标' },
  })
  await f.api('saveProfile', { profile: { ...lesson, libraries: [{ id: 1, mode: 'cite' }] } })
  const rpc = randomUUID()
  const first = await chat.send(1, '@课程评审员 @课件设计师 核对目标', rpc)
  assert.deepEqual(first.messages, [])
  await chat.send(1, '@课程评审员 @课件设计师 核对目标', rpc)
  assert.equal(f.calls.length, 2)
  assert.deepEqual(
    (await chat.answers(1)).map((row) => row.bot),
    [custom.id, 'lesson'],
  )
  assert.equal((await chat.answers(1))[1].protected, true)
  assert.doesNotMatch(JSON.stringify(chat.events), /原始材料|不可转发的原文/)
  chat.session.append(
    'user/message',
    { source: { kind: 'system' }, content: [{ type: 'text', text: '隐藏提示' }] },
    { surfaceOp: 'append' },
  )
  await chat.send(2, '请让命题助手给建议')
  const history = JSON.stringify(f.calls.at(-1).history)
  assert.match(history, /课程评审员的answer/)
  assert.doesNotMatch(history, /隐藏提示|课件设计师的answer|原始材料/)
  const follow = await chat.send(3, '接着说')
  assert.match(JSON.stringify(follow), /命题助手的answer/)
  assert.doesNotMatch(JSON.stringify(follow), /课件设计师的answer|原始材料/)
  const other = await f.sessions.run(
    { action: 'new', workspace: 'a' },
    new AbortController().signal,
  )
  assert.deepEqual(await f.api('team.answers', { turn: 1 }, other.sessionId), [])
  f.restart()
  f.block = true
  const [plain, hidden] = await chat.answers(1)
  assert.equal(plain.status, 'done')
  assert.equal(hidden.status, 'restricted')
  assert.equal(hidden.text, '')
  assert.equal(f.calls.length, 3)
})

test('主对话成员调用失败、停止、停用时保留署名，不改派默认模型', async (t) => {
  const f = await fixture(t)
  const chat = mainChat(f)
  f.fail = 'exam'
  await chat.send(1, '@命题助手 @课件设计师 请讨论')
  assert.deepEqual(
    (await chat.answers(1)).map((row) => row.status),
    ['error', 'done'],
  )
  await f.api('saveProfile', { profile: { ...exam, enabled: false } })
  await chat.send(2, '@命题助手 继续')
  assert.match((await chat.answers(2))[0].error, /停用/)
  const abort = new AbortController()
  let resume
  f.pause = new Promise((resolve) => {
    resume = resolve
  })
  const run = chat.send(3, '小瓦，请组织大家讨论课程开场', randomUUID(), abort.signal)
  await tick()
  abort.abort()
  resume()
  await run
  assert.equal(f.calls.length, 3)
  assert.deepEqual(
    (await chat.answers(3)).map((r) => r.status),
    ['interrupted'],
  )
})

test('固定当前同款模型后切换主模型，私聊和群聊仍走固定模型，缺失时不回退', async (t) => {
  const f = await fixture(t)
  const fixed = { provider: 'local', model: 'custom', reasoningEffort: 'high' }
  f.ctx.agentDefaultModel.currentSelection = () => fixed
  const saved = await f.api('saveProfile', { profile: { ...lesson, model: fixed } })
  f.ctx.agentDefaultModel.currentSelection = () => ({ provider: 'local', model: 'second' })
  f.restart()
  const context = await f.api('context')
  assert.deepEqual(context.profiles.find((p) => p.id === lesson.id).model, fixed)
  const dm = await f.dm()
  await f.send(dm, '核对模型')
  await f.done(dm)
  const groupId = await f.create()
  await f.send(groupId, '@课件设计师 说明你的做法')
  await f.done(groupId)
  assert.deepEqual(
    f.calls.map((r) => r.model),
    ['custom', 'custom'],
  )
  f.ctx.modelController.catalog = () => ({ groups: [], routableProviders: [] })
  await f.send(dm, '再次核对')
  assert.match((await f.done(dm)).at(-1).error, /指定模型不可用/)
  assert.equal(f.calls.length, 2)
  await f.api('saveProfile', { profile: { ...saved, model: null } })
  await f.send(dm, '改回跟随')
  await f.done(dm)
  assert.equal(f.calls.at(-1).model, 'second')
})

test('删除内置及自建机器人跨重启生效，恢复保留旧记录，拒绝未确认、群成员和小瓦', async (t) => {
  const f = await fixture(t)
  const custom = await f.api('saveProfile', {
    profile: { ...baseProfile('custom'), name: '编辑', mission: '润色' },
  })
  for (const bot of [custom, lesson]) {
    const session = await f.dm(bot.id)
    await f.send(session, '保存这条历史')
    await f.done(session)
    const ref = { botId: bot.id, botRevision: bot.revision }
    await assert.rejects(f.api('deleteProfile', ref), /确认/)
    const archived = await f.api('deleteProfile', { ...ref, confirmed: true })
    f.restart()
    assert.ok(!(await f.api('team.list')).roster.some((b) => b.id === bot.id))
    assert.ok((await f.api('context')).deleted.some((b) => b.id === bot.id))
    await assert.rejects(f.api('saveProfile', { profile: bot }), /找不到/)
    await assert.rejects(f.api('restoreProfile', { ...ref, confirmed: true }), /已变化/)
    const restored = await f.api('restoreProfile', {
      ...ref,
      botRevision: archived.revision,
      confirmed: true,
    })
    assert.equal(restored.enabled, false)
    await f.api('saveProfile', { profile: { ...restored, enabled: true } })
    assert.equal(await f.dm(bot.id), session)
    assert.match((await f.history(session)).items[0].text, /保存这条历史/)
  }
  await f.create()
  await assert.rejects(
    f.api('deleteProfile', { botId: 'exam', botRevision: 0, confirmed: true }),
    /群设置/,
  )
  await assert.rejects(
    f.api('deleteProfile', { botId: 'xiaowa', botRevision: 0, confirmed: true }),
    /确认/,
  )
})

test('优先技能可独立、跟随、清空，私聊能点名其他技能，禁止越权和跨工作区读取', async (t) => {
  const f = await fixture(t)
  const available = ['memo', 'visual', 'local-only'].map((name) => ({
    name,
    path: '/a/' + name + '/SKILL.md',
    invocation: { modelInvocable: name !== 'local-only', userInvocable: true },
    description: name,
    content: '方法-' + name,
  }))
  f.ctx.skills = {
    list: async ({ cwd }) => (cwd === '/a' ? available : []),
    get: async (name) => available.find((s) => s.name === name),
  }
  const { items } = await f.api('skills')
  assert.deepEqual(
    items.map((s) => s.name),
    ['memo', 'visual'],
  )
  assert.doesNotMatch(JSON.stringify(items), /SKILL.md|方法-/)
  const [memo, visual] = items.map((s) => s.id)
  const save = (skills, revision = 0) => f.api('saveDefaults', { revision, skills, recall: false })
  await assert.rejects(save(['codex:../../tmp']), /技能/)
  await assert.rejects(save(['codex:unknown']), /不可用/)
  await save([memo])
  await assert.rejects(save([]), /已变化/)
  const dm = await f.dm()
  const reply = async (text) => {
    await f.send(dm, text)
    return (await f.done(dm)).at(-1)
  }
  assert.deepEqual((await reply('请帮我梳理材料')).skills, ['memo'])
  const independent = await f.api('saveProfile', { profile: { ...lesson, skills: [visual] } })
  f.restart()
  assert.deepEqual((await reply('请帮我梳理材料')).skills, ['visual'])
  assert.deepEqual((await reply('请用 $memo')).skills.slice(0, 1), ['memo'])
  assert.match(
    await f.hub().support(f.main, '请帮我梳理材料', new AbortController().signal),
    /方法-memo/,
  )
  const other = (
    await f.sessions.run({ action: 'open', workspace: 'b' }, new AbortController().signal)
  ).sessionId
  assert.deepEqual((await f.api('context', {}, other)).defaults.skills, [])
  assert.deepEqual((await f.api('skills', {}, other)).items, [])
  available[1].invocation.modelInvocable = false
  assert.deepEqual((await reply('再次核对材料')).skippedSkills, ['visual'])
  await f.api('saveProfile', { profile: { ...independent, skills: [] } })
  assert.deepEqual((await reply('再写一条')).skills, [])
  assert.deepEqual((await reply('请用 $memo')).skills, ['memo'])
})

test('管理专属记忆不自动打开读取权限，小瓦仅在本人主对话授权后读取', async (t) => {
  const f = await fixture(t)
  const notes = []
  const kb = f.ctx.wttKnowledgeV1
  kb.remember = ({ workspace, botId, body }) => notes.push({ workspace, botId, body })
  kb.memories = ({ workspace, botId }) =>
    notes.filter((n) => n.workspace === workspace && n.botId === botId)
  const ref = { botId: 'xiaowa', botRevision: 0 }
  await assert.rejects(f.api('saveMemory', { ...ref, body: '文字' }), /确认/)
  await f.api('saveMemory', { ...ref, body: '先结论', confirmed: true })
  const signal = new AbortController().signal
  assert.equal(await f.hub().support(f.main, '测试', signal), '')
  assert.equal((await f.api('manageMemories', { ...ref, botId: 'reader' })).length, 0)
  const b = (await f.sessions.run({ action: 'open', workspace: 'b' }, signal)).sessionId
  assert.equal((await f.api('manageMemories', ref, b)).length, 0)
  await f.api('saveDefaults', { revision: 0, skills: [], recall: true })
  assert.match(await f.hub().support(f.main, '测试', signal), /先结论/)
  assert.equal(await f.hub().support(b, '测试', signal), '')
})

test('群主识别成员分工，问句、示例、讨论、否定和引用不触发自动任务', async () => {
  const { groupIntent } = await import('../src/group-work.mjs')
  const writer = baseProfile('writer')
  const room = { ...group, members: [...group.members, writer.id] }
  const plan = (text) => planTurn(room, [...roster, writer], text)
  const text = '剧本由创作助手中心负责重新生成，竖屏版。'
  assert.deepEqual(plan(text).selected, [writer])
  assert.equal(groupIntent(text, plan(text)).kind, 'writer')
  assert.equal(plan('让创作助手回答').selected[0].id, 'writer')
  const film = '开发一批短视频，先帮我做编剧，创作 6 条反转故事。'
  assert.match(groupIntent(film, plan(film)).goal, /文字剧本/)
  for (const q of [
    '不要让创作助手生成剧本',
    '能不能写一份剧本？',
    '比如说帮我写一份剧本',
    '大家讨论一下怎么写剧本',
    '「请写剧本」',
    '> @创作助手 写剧本',
    '我不想生成剧本',
    '这是写剧本的建议',
    '先别写剧本',
    '解释一下如何生成剧本',
    '谢谢',
  ])
    assert.equal(groupIntent(q, plan(q)), undefined, q)
  assert.equal(planTurn(room, [...roster, writer], text, false, true).selected[0].id, 'xiaowa')
})

test('明确记忆和普通偏好、引用、否定与连续任务分流', async () => {
  const { memoryIntent } = await import('../src/dialogue-memory.mjs')
  assert.deepEqual(memoryIntent('先请记住，我的身份是设计师，我的风格是简洁的，喜欢短句。').items, [
    '我的身份是设计师',
    '我的风格是简洁的，喜欢短句',
  ])
  assert.equal(memoryIntent('请帮我记一下：我喜欢蓝色，然后写一篇文章').task, '写一篇文章')
  assert.equal(memoryIntent('我习惯看表格').explicit, false)
  for (const t of [
    '> 请记住：海蓝色',
    '请不要记住这条',
    '“记住：使用海蓝色”',
    '记住了吗？',
    '如果我说记住呢',
    '请举例说明记住这句话',
  ])
    assert.equal(memoryIntent(t), undefined)
  assert.ok(memoryIntent('记住我的密码 123456').error)
})

test('群记忆单次保存、建议核对、真实成员、变更、主会话和撤销', async (t) => {
  const f = await fixture(t)
  const db = new Map()
  const writes = []
  f.ctx.wttKnowledgeV1.dialogue = async ({ groupId, botId, op, items }) => {
    const key = groupId || botId
    const list = db.get(key) || []
    if (op === 'history') return []
    if (op === 'list' || op === 'recall') return [...list]
    if (op === 'undo') {
      db.delete(key)
      return []
    }
    writes.push(key)
    const refs = items.map(({ body }, i) => ({
      id: list.length + i + 1,
      updated: 1,
      kind: 'added',
      body,
    }))
    db.set(key, [...list, ...refs])
    return refs.map(({ body, ...ref }) => ref)
  }
  const id = await f.create()
  await f.send(id, '先请记住，我的身份是设计师，我的风格是简洁的。')
  const posts = await f.done(id)
  assert.equal(posts.length, 1)
  assert.equal(posts[0].memory.refs.length, 2)
  assert.equal(f.calls.length, 0)
  f.restart()
  await f.send(id, '@课件设计师 说说你的理解')
  await f.done(id)
  assert.equal(f.calls.at(-1).preferences.length, 2)
  const other = await f.create({ ...group, title: '另一个群' })
  await f.send(other, '@课件设计师 继续聊聊')
  await f.done(other)
  assert.deepEqual(f.calls.at(-1).preferences, [])
  await f.api('team.edit', { group: { ...group, members: ['xiaowa', 'writer'] }, revision: 1 }, id)
  await f.send(id, '@创作助手 说说看')
  await f.done(id)
  assert.equal(f.calls.at(-1).preferences.length, 2)
  assert.deepEqual(await f.hub().services.memory.recall(id, 'lesson', '问题'), [])
  const dm = await f.dm()
  await f.send(dm, '我喜欢短句')
  const rows = await f.done(dm)
  assert.equal(writes.length, 1)
  assert.deepEqual(f.calls.at(-1).preferences, [])
  const suggestion = rows[0].memory
  assert.equal(suggestion.state, 'suggest')
  await f.api(
    'team.memory',
    { op: 'accept', confirmed: true, source: suggestion.source, items: ['喜欢简洁'] },
    dm,
  )
  await f.send(dm, '记住：使用海蓝色')
  await f.done(dm)
  assert.equal(db.get('lesson').length, 2)
  const agent = { id: f.main, session: { header: {}, append() {} } }
  const message = {
    source: { kind: 'user', rpcId: randomUUID() },
    content: [{ type: 'text', text: '请记住：喜欢青色' }],
  }
  const out = await identify(
    { messages: [message], turn: 1, step: 1, agent, signal: new AbortController().signal },
    async () => ({ kind: 'enter', messages: [message] }),
    () => true,
    undefined,
    null,
    null,
    null,
    null,
    f.hub().services.memory,
  )
  assert.deepEqual(out.messages, [])
  assert.equal(db.get('xiaowa').length, 1)
  const undo = { source: posts[0].memory.source, op: 'undo', confirmed: true }
  await assert.rejects(f.api('team.memory', undo, other))
  await f.api('team.memory', undo, id)
  assert.equal((await f.api('team.memory', { op: 'list' }, id)).items.length, 0)
})

test('记忆写入出现断库、只读或回执丢失时不伪造完成', async (t) => {
  const f = await fixture(t),
    id = await f.create()
  await f.send(id, '请记住，字幕为蓝色')
  assert.equal((await f.done(id)).at(-1).memory.state, 'error')
  const requests = []
  f.ctx.wttKnowledgeV1.dialogue = async (p) => {
    requests.push(p.op)
    if (p.op === 'add') throw Error('模拟回执丢失')
    if (p.op === 'receipt') return [{ id: 7, kind: 'added', updated: 1 }]
    return []
  }
  await f.send(id, '开场用绿色，请记住')
  assert.equal((await f.done(id)).at(-1).memory.state, 'saved')
  assert.deepEqual(requests, ['add', 'receipt'])
  await f.api('space.permission', { readOnly: true, revision: 0, confirmed: true }, id)
  f.ctx.wttKnowledgeV1.dialogue = async (p) => {
    assert.notEqual(p.op, 'add')
    return p.op === 'list' ? [] : null
  }
  await f.send(id, '请记住，开场用紫色')
  assert.equal((await f.done(id)).at(-1).memory.state, 'error')
})

async function learner(t) {
  const f = await fixture(t)
  const notes = new Map()
  const runs = []
  const original = f.ctx.llm.prepareCall
  f.ctx.llm.prepareCall = async (route) => {
    const ordinary = await original(route)
    return {
      ...ordinary,
      async *stream(args) {
        const v = JSON.parse(args.messages[0].content[0].text)
        if (v.task !== 'wtt-learning') {
          yield* ordinary.stream(args)
          return
        }
        assert.ok(!args.tools)
        runs.push({ ...v, route })
        const result = v.lines.map(({ index, text }) => ({
          index,
          quote: text,
          topic: '偏好',
          confidence: 0.96,
          relation: '新增',
          ...f.change,
        }))
        if (f.during) await f.during()
        if (f.response) {
          yield* f.response(result)
          return
        }
        yield { type: 'text-delta', text: JSON.stringify(result) }
      },
    }
  }
  f.ctx.wttKnowledgeV1.dialogue = async ({ groupId, botId, op, items }) => {
    const k = groupId || botId
    const list = notes.get(k) || []
    if (op === 'history') return []
    if (op === 'list' || op === 'recall') return [...list]
    if (op === 'undo') {
      notes.delete(k)
      return []
    }
    assert.equal(op, 'add')
    const n = { id: list.length + 1, updated: 1, body: items[0].body }
    notes.set(k, [...list, n])
    return [{ id: n.id, updated: 1, kind: 'added' }]
  }
  const learn = (id, op = 'status', p = {}) => f.api('learning', { op, confirmed: true, ...p }, id)
  const say = async (id, text) => {
    await f.send(id, text)
    await f.done(id)
  }
  return { f, learn, say, notes, runs }
}

test('BOT-031 · 凌晨前不跑，错过后补跑，重启保持固定模型、每条原文只交给本会话', async (t) => {
  const { f, learn, say, notes, runs } = await learner(t)
  const id = await f.create(),
    dm = await f.dm()
  await learn(id, 'save', { revision: 0, on: true, model: { provider: 'local', model: 'custom' } })
  await say(id, '我喜欢用对照表')
  await say(dm, '我喜欢绿色封面')
  f.restart()
  const { slot } = await import('../src/learning.mjs')
  const at = slot(Date.now() + 86400000)
  assert.equal(new Date(at).getHours(), 3)
  const tick = f.hub().services.learning.tick
  await tick(at - 100)
  assert.equal(runs.length, 0)
  await tick(at + 3600000)
  await tick(at + 3610000)
  await tick(at + 3620000)
  assert.equal(runs.length, 2)
  assert.equal(runs[0].route.model, 'custom')
  assert.deepEqual(
    runs.map((r) => r.lines.map((l) => l.text)),
    [['我喜欢用对照表'], ['我喜欢绿色封面']],
  )
  assert.equal(notes.size, 2)
  assert.equal((await learn(id)).reports[0].events[0].body, '我喜欢用对照表')
  assert.equal((await learn(dm)).reports[0].events[0].body, '我喜欢绿色封面')
})
test('BOT-031 · 低置信、已有风格冲突、证据伪造都不能新增，失败可重试', async (t) => {
  const { f, learn, say, notes, runs } = await learner(t)
  const id = await f.create()
  await say(id, '请记住，我的风格是简洁')
  await say(id, '以后固定先给结论')
  f.change = { quote: '先给结论' }
  await assert.rejects(learn(id, 'review'), /复盘未完成/)
  assert.equal((await learn(id)).queued, 1)
  f.change = { relation: '冲突', prior: 0 }
  const conflict = await learn(id, 'review')
  assert.equal(conflict.reports[0].events[0].event.conflicts[0].id, 1)
  await say(id, '我喜欢看例子')
  f.change = { confidence: 0.61 }
  assert.equal((await learn(id, 'review')).reports[0].events[0].event.state, 'suggest')
  assert.equal(runs[0].route.model, 'default')
  assert.equal([...notes.values()][0].length, 1)
})
test('BOT-031 · 已忽略、秘密、转述和单次要求不交给复盘模型，关闭清空队列', async (t) => {
  const { f, learn, say, runs } = await learner(t)
  const id = await f.create()
  await say(id, '我喜欢极简风格')
  const old = (await f.done(id))[0].memory
  await f.api('team.memory', { op: 'dismiss', source: old.source, confirmed: true }, id)
  for (const s of ['这次只用蓝色', '我的密码是样例', '他说以后都写诗', '别记我刚才说的'])
    await say(id, s)
  await learn(id, 'review')
  assert.equal(runs.length, 0)
  await say(id, '以后统一交付清单')
  assert.equal((await learn(id)).queued, 1)
  await learn(id, 'save', { revision: 0, on: false })
  await say(id, '以后改用表格')
  assert.equal((await learn(id)).queued, 0)
  await assert.rejects(learn(id, 'save', { revision: 0, on: true }), /设置已变化/)
})
test('BOT-031 · 复盘期间关停不写入，忙碌阻止调用，工作简报去重且不读外部交付', async (t) => {
  const { f, learn, say, notes, runs } = await learner(t)
  const id = await f.create(),
    svc = f.hub().services.learning
  await say(id, '以后固定按日期排序')
  for (const [i, channel] of [
    [1, false],
    [1, false],
    [2, true],
  ])
    svc.completed({
      id: String(i),
      sessionId: id,
      workspace: 'a',
      phase: 'completed',
      kind: 'writer',
      channel,
    })
  assert.equal((await learn(id)).work.length, 1)
  f.db.prepare("INSERT INTO bot_job VALUES('busy',?, 'a', 1, 'generating', 0,'{}','{}')").run(id)
  await assert.rejects(learn(id, 'review'), /空闲/)
  assert.equal(runs.length, 0)
  f.db.prepare("DELETE FROM bot_job WHERE id='busy'").run()
  f.during = () => learn(id, 'save', { revision: 0, on: false })
  await assert.rejects(learn(id, 'review'), /复盘未完成/)
  assert.equal(notes.size, 0)
  assert.equal((await learn(id)).queued, 0)
})
test('BOT-031 · 主对话真实收件，确认后不重复分析，任务摘要不代替本人原文', async (t) => {
  const { f, learn, runs } = await learner(t)
  const agent = { id: f.main, session: { header: {} } }
  const message = {
    source: { kind: 'user', rpcId: randomUUID() },
    content: [{ type: 'text', text: '以后文章默认先列结论' }],
  }
  const send = () =>
    identify(
      { agent, turn: 23, step: 1, signal: new AbortController().signal, messages: [message] },
      async () => ({ kind: 'enter', messages: [message] }),
      () => true,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      f.hub().services.memory,
    )
  await send()
  await send()
  assert.equal((await learn(f.main)).queued, 1)
  const saved = await learn(f.main, 'review')
  assert.equal(saved.reports[0].events[0].body, '以后文章默认先列结论')
  await send()
  await learn(f.main, 'review')
  assert.equal(runs.length, 1)
})

test('任务面板同时读取独立来源，失败按面板顺序显示并保留成功结果', async (t) => {
  const f = await fixture(t)
  let reject
  const waiting = new Promise((_, fail) => (reject = fail))
  let examStarted = false
  f.ctx.wttCanvasV1 = { api: 1, id: 'wtt-creation-workbench', projects: () => waiting }
  f.ctx.wttExamV1 = {
    api: 1,
    id: 'wtt-course-exam',
    async projects() {
      examStarted = true
      throw Error('课程离线')
    },
  }
  const pending = f.api('context')
  await tick()
  const simultaneous = examStarted
  reject(Error('画布离线'))
  const data = await pending
  assert.equal(simultaneous, true)
  assert.deepEqual(data.issues, ['画布离线', '课程离线'])
  assert.equal(data.libraries.length, 1)
})

test('群记忆公开轮次接得上，忘记后不重播，30 轮后保留原决定和纠正', async (t) => {
  const f = await fixture(t)
  let notes = [{ id: 2, updated: 10, body: '简洁' }]
  f.ctx.wttKnowledgeV1.dialogue = async ({ op }) => (['list', 'recall'].includes(op) ? notes : [])
  const id = await f.create()
  const send = async (text) => {
    await f.send(id, text)
    await f.done(id)
    return f.calls.at(-1)
  }
  await send('主角确定用柴犬')
  assert.ok(
    (await send('保留这个设定')).history.some((x) => x.name === '小瓦' && x.text.includes('柴犬')),
  )
  notes = []
  assert.ok(
    !(await send('换个说法')).history.some((x) => x.name === '小瓦' && x.text.includes('柴犬')),
  )
  await send('主角改成橘猫，其他不变')
  for (let i = 0; i < 30; i++) await send('随便聊聊' + i)
  f.restart()
  const last = await send('最初主角定的是什么，后来改成了什么？')
  assert.match(JSON.stringify(last.decisions), /柴犬.*橘猫/)
})

test('同群旧版已移出、重做失败、单写说明卡，四次追问均不把历史当新交付', async (t) => {
  const f = await fixture(t)
  const id = await f.create()
  const target = { projectId: 'P', canvasId: 'C' }
  f.db
    .prepare('insert or replace into bot_binding values(?,1,?)')
    .run(id, JSON.stringify({ projectId: 'P', canvas: target }))
  let cards = [{ cardId: 'memo', headVersionId: 'M' }]
  f.ctx.wttCanvasV1 = { id: 'wtt-creation-workbench', api: 1, cards: () => cards }
  const put = (n, data) => {
    const job = {
      sessionId: id,
      workspace: 'a',
      kind: 'writer',
      id: String(n),
      revision: 1,
      phase: 'completed',
      created: n,
      updated: n,
      target,
      ...data,
    }
    f.db
      .prepare('insert into bot_job values(?,?,?,?,?,?,?,?)')
      .run(job.id, id, 'a', 1, job.phase, n, JSON.stringify(job), JSON.stringify(job))
  }
  const outputs = Array.from({ length: 23 }, (_, i) => ({ cardId: 'c' + i, versionId: 'v' + i }))
  put(1, { turn: 1, project: { steps: [{ skills: ['wtt-video-screenwriter'], outputs }] } })
  put(2, { turn: 2, phase: 'failed', project: { steps: [], code: 'PLAN_SCOPE' } })
  put(3, { draft: { title: '方案说明' }, receipt: { source: { cardId: 'memo', versionId: 'M' } } })
  const ask = async (text) => {
    await f.send(id, text)
    return (await f.done(id)).at(-1)
  }
  for (const text of [
    '确认执行',
    '做完了吗',
    '为什么画布上没有产出对应的内容？',
    '你这些剧本有没有用编剧技能写的啊？',
  ]) {
    const post = await ask(text)
    assert.equal(post.taskRef, '2')
    assert.doesNotMatch(post.text, /本轮已交付/)
    if (text.includes('技能')) assert.match(post.text, /编剧技能/)
    if (text.includes('画布')) assert.match(post.text, /23.*不在.*画布.*说明/)
  }
  cards = [{ cardId: 'c0', headVersionId: 'other' }]
  assert.match((await ask('为什么画布上没有？')).text, /版本.*变/)
  delete f.ctx.wttCanvasV1
  assert.match((await ask('为什么画布上没有？')).text, /无法核实/)
  assert.equal(f.calls.length, 0)
  assert.equal(f.db.prepare('select count(*) n from bot_job').get().n, 3)
})

test('主对话与私聊独立查对应任务，其他话题和项目不沿用旧回执', async (t) => {
  const f = await fixture(t)
  const chat = mainChat(f),
    dm = await f.dm('writer')
  for (const session of [dm, f.main]) {
    const target = { projectId: 'P', canvasId: 'C' }
    f.db
      .prepare('insert or replace into bot_binding values(?,1,?)')
      .run(session, JSON.stringify({ projectId: 'P', canvas: target }))
    const job = {
      id: session,
      kind: 'writer',
      phase: 'failed',
      target,
      project: { code: 'PLAN_SCOPE', steps: [] },
    }
    f.db
      .prepare("insert into bot_job values(?,?,'a',1,'failed',1,?,?)")
      .run(session, session, JSON.stringify(job), JSON.stringify(job))
  }
  await chat.send(1, '为什么画布上没有产出对应的内容？')
  assert.equal((await chat.answers(1))[0]?.taskRef, f.main)
  await f.send(dm, '做完了吗')
  assert.equal((await f.done(dm)).at(-1).taskRef, dm)
  assert.equal(f.calls.length, 0)
  for (const text of [
    '股票最近怎么样了',
    '你会用哪些技能？',
    '在吗',
    '怎么用编剧技能？',
    '请推荐三本书',
  ]) {
    await f.send(dm, text)
    assert.equal((await f.done(dm)).at(-1).taskRef, undefined)
  }
  f.db
    .prepare('update bot_binding set revision=2,target=? where session=?')
    .run(JSON.stringify({ projectId: 'Other' }), dm)
  await f.send(dm, '任务到哪了？')
  assert.equal((await f.done(dm)).at(-1).taskRef, undefined)
  assert.ok(!JSON.stringify(f.calls.at(-1)).includes('PLAN_SCOPE'))
})

test('六类短对话各五轮，核查不抢答，点名和研讨按参与者署名', async (t) => {
  const f = await fixture(t)
  const id = await f.create()
  const cases = [
    ['在吗', '谢谢', '接着说', '说重点', '上一句呢'],
    ['主角改成橘猫', '那就蓝色', '不用这个例子', '结尾再短点', '保留第一段'],
    ['这个太长了', '你说反了', '你没回答我的问题', '这个节奏不对', '又重复了'],
    [
      '@命题助手 你怎么看',
      '@课件设计师 请评价',
      '@命题助手 说重点',
      '@课件设计师 补一句',
      '@命题助手 同意吗',
    ],
    ['一起看', '从两个角度看', '比较风险', '找共同点', '给结论'],
    [
      '@课件设计师 @命题助手 你们怎么看',
      '@课件设计师 @命题助手 说说风险',
      '@课件设计师 @命题助手 各说一句',
      '@课件设计师 @命题助手 补充',
      '@课件设计师 @命题助手 还有呢',
    ],
  ]
  for (const [i, items] of cases.entries())
    for (const text of items) {
      await f.send(id, text, { collaborate: i === 4 })
      const all = await f.done(id)
      const rows = all.filter((r) => r.turn === all.at(-1).turn && r.stage !== 'user')
      assert.equal(rows.length, i === 4 ? 4 : i === 5 ? 2 : 1, text)
      assert.ok(rows.every((r) => r.status === 'done' && !r.jobId))
      if (i === 3) assert.ok(text.includes(rows[0].name))
      if (i === 5) assert.equal(new Set(rows.map((r) => r.bot)).size, 2)
    }
})

test('BOT-045 · 部分证据截断只保留问题项，重试不重复写入', async (t) => {
  const { f, learn, say, notes, runs } = await learner(t),
    id = await f.create()
  await say(id, '以后固定用表格说明')
  await say(id, '以后不要用红色封面')
  f.response = ([a, b]) => [
    { type: 'text-delta', text: JSON.stringify([a, { ...b, quote: '用红色封面' }]) },
  ]
  const v = await learn(id, 'review')
  assert.equal(v.queued, 1)
  assert.ok(v.retryAt > Date.now())
  assert.equal(v.reports[0].issues[0].index, 1)
  assert.match(v.reports[0].issues[0].reason, /完整原句/)
  assert.equal(v.reports[0].events.length, 1)
  assert.equal([...notes.values()][0].length, 1)
  f.response = undefined
  const done = await learn(id, 'review')
  assert.equal(runs[1].lines.length, 1)
  assert.equal(done.queued, 0)
  assert.equal(done.retryAt, undefined)
  assert.equal([...notes.values()][0].length, 2)
})
test('BOT-045 · 多句同源只作一张核对卡，同句重复判断不得写入', async (t) => {
  const { f, learn, say, notes } = await learner(t),
    id = await f.create()
  await say(id, '以后先给结论。以后不要用红色封面。')
  const answer =
    (indices) =>
    ([a]) => [
      {
        type: 'text-delta',
        text: JSON.stringify(indices.map((sentence) => ({ ...a, quote: undefined, sentence }))),
      },
    ]
  f.response = answer([0, 0])
  await assert.rejects(learn(id, 'review'), /复盘未完成/)
  assert.equal((await learn(id)).queued, 1)
  f.response = answer([0, 1])
  const v = await learn(id, 'review')
  const [{ event }] = v.reports[0].events
  assert.equal(event.state, 'suggest')
  assert.deepEqual(event.items, ['以后先给结论', '以后不要用红色封面'])
  assert.equal(notes.size, 0)
})
test('BOT-045 · 中断、空输出、鉴权、限流、非法编号与格式不吞队列或记录模型原文', async (t) => {
  const { f, learn, say, notes } = await learner(t),
    id = await f.create()
  await say(id, '以后固定先给结论')
  const text = (text) => ({ type: 'text-delta', text })
  for (const [code, parts] of [
    ['limit', [text('[]'), { type: 'finish', reason: { kind: 'max-tokens' } }]],
    [
      'auth',
      [
        {
          type: 'finish',
          reason: { kind: 'error', failure: { status: 403, message: 'private-raw' } },
        },
      ],
    ],
    ['rate', [{ type: 'finish', reason: { kind: 'error', failure: { status: 429 } } }]],
    ['empty', []],
    ['index', [text('[{"index":7}]')]],
    ['format', [text('private-raw')]],
  ]) {
    f.response = () => parts
    await assert.rejects(learn(id, 'review'), /复盘未完成/)
    const v = await learn(id)
    assert.equal(v.reports[0].code, code)
    assert.equal(v.queued, 1)
    assert.ok(!JSON.stringify(v.reports).includes('private-raw'))
  }
  f.response = () => [text('[]')]
  assert.equal((await learn(id, 'review')).queued, 0)
  assert.equal(notes.size, 0)
})
test('BOT-045 · 单条保存未确认可用原回执重试，不影响其余原句', async (t) => {
  const { f, learn, say, notes } = await learner(t),
    id = await f.create()
  await say(id, '以后固定先给结论')
  await say(id, '以后固定使用蓝色封面')
  const orig = f.ctx.wttKnowledgeV1.dialogue
  let failed = false
  f.ctx.wttKnowledgeV1.dialogue = async (p) => {
    if (p.op === 'receipt') return null
    if (p.op === 'add' && !failed) {
      failed = true
      throw Error('private-raw')
    }
    return orig(p)
  }
  const r = await learn(id, 'review')
  assert.equal(r.queued, 1)
  assert.match(r.reports[0].issues[0].reason, /写入/)
  assert.equal((await learn(id, 'review')).queued, 0)
  assert.equal([...notes.values()][0].length, 2)
})

function courseHandoff(f) {
  const hub = f.hub()
  const signal = new AbortController().signal
  const agent = { id: f.main, session: mainChat(f).session }
  const question =
    '@"/home/local-user/Archive12345/' +
    '课程资料/'.repeat(30) +
    '《星云 WorkBuddy 进阶实战》①课程大纲.md" 请根据这个大纲，帮我完成制作一个课程的 ppt'
  const incoming = (text) => ({
    role: 'user',
    source: { kind: 'user', rpcId: randomUUID() },
    content: [{ type: 'text', text }],
  })
  const job = {
    action: 'delegate_agent',
    agentId: 'lesson',
    message: '按七个环节组织课件。'.repeat(105),
  }
  const call = (args) => hub.agentTool.execute(args, { agent, signal })
  const send = async (turn, text) => {
    const messages = [incoming(text)]
    return identify(
      { agent, step: 1, turn, signal, messages },
      async () => ({ kind: 'enter', messages }),
      f.sessions.native,
      hub.report,
      hub.dispatch,
      hub.invite,
      () => ({ native: true }),
      null,
      null,
      hub.begin,
    )
  }
  return {
    job,
    call,
    send,
    question,
    agent,
    start: () => hub.begin(agent, 1, incoming(question), signal),
    end: () => hub.stopping({ agent, turn: 1, signal }),
    answers: (turn) => f.api('team.answers', { turn }),
  }
}

test('主聊长附件委派按主题查双库，仅补查缺项。受保护成稿留在本人卡，撤权后隐藏', async (t) => {
  const f = await fixture(t)
  const seen = []
  f.ctx.wttKnowledgeV1.libraries = () => [1, 2].map((id) => ({ id, enabled: true }))
  const original = f.ctx.wttKnowledgeV1.search
  f.ctx.wttKnowledgeV1.search = async (req) => {
    seen.push([req.lib, req.query])
    if (req.lib === 2 && req.query !== 'WorkBuddy') return []
    return (await original()).map((r) => ({ ...r, lib: req.lib }))
  }
  await f.api('saveProfile', {
    profile: {
      ...lesson,
      libraries: [
        { id: 1, mode: 'cite' },
        { id: 2, mode: 'search' },
      ],
    },
  })
  const h = courseHandoff(f)
  await h.start()
  const response = JSON.parse(await h.call(h.job))
  assert.equal(response.protected, true)
  assert.equal(response.text, undefined)
  assert.deepEqual(seen, [
    [1, '星云 WorkBuddy 进阶实战'],
    [2, '星云 WorkBuddy 进阶实战'],
    [2, 'WorkBuddy'],
  ])
  assert.equal(f.calls.length, 1)
  assert.doesNotMatch(JSON.stringify(f.calls), /Archive12345|local-user/)
  assert.equal(f.calls[0].assignment.instruction, h.job.message)
  assert.deepEqual(f.calls[0].assignment.attachments, ['《星云 WorkBuddy 进阶实战》①课程大纲.md'])
  assert.deepEqual(
    JSON.parse(await h.call({ action: 'wait_agent', ticket: response.ticket })),
    response,
  )
  await assert.rejects(
    h.call({ action: 'review_result', ticket: response.ticket, agentId: 'exam' }),
    /受保护/,
  )
  await h.end()
  const [answer] = await h.answers(1)
  assert.equal(answer.protected, true)
  assert.match(answer.text, /原始材料/)
  assert.doesNotMatch(f.hub().report(f.main, 2), /原始材料|WorkBuddy/)
  assert.deepEqual((await h.send(2, '你好像没找课件设计师来做？')).messages, [])
  assert.match((await h.answers(2))[0].text, /已提交文字/)
  assert.equal(f.calls.length, 1)
  f.block = true
  assert.equal((await h.answers(1))[0].status, 'restricted')
})

test('无命中不绕过必查。只查回执不重派，明确重试复用同一会话唯一已授权的委托', async (t) => {
  const f = await fixture(t)
  await f.api('saveProfile', {
    profile: { ...lesson, name: '课程开发经理', libraries: [{ id: 1, mode: 'search' }] },
  })
  const h = courseHandoff(f)
  f.empty = true
  await h.start()
  await assert.rejects(h.call(h.job), /已绑定的必查库没有命中/)
  await h.end()
  assert.doesNotMatch(JSON.stringify(await h.answers(1)), /retryAssignment|七个环节|Archive12345/)
  await h.send(2, '你好像没找课程开发助手来做？')
  assert.match((await h.answers(2))[0].text, /尝试委托过课程开发经理.*必查库没有命中/)
  assert.equal(f.calls.length, 0)
  f.empty = false
  await h.send(3, '重新派单')
  assert.equal(f.calls.length, 1)
  assert.equal((await h.answers(3))[0].bot, 'lesson')
  assert.equal(f.calls[0].assignment.instruction, h.job.message)
  await h.send(4, '重新派单')
  assert.equal(f.calls.length, 1)
})

test('变更项目后不接续失败分工', async (t) => {
  const f = await fixture(t)
  await f.api('saveProfile', { profile: { ...lesson, libraries: [{ id: 1, mode: 'search' }] } })
  const h = courseHandoff(f)
  f.empty = true
  await h.start()
  await assert.rejects(h.call(h.job), /没有命中/)
  await h.end()
  f.empty = false
  f.db.prepare("INSERT OR REPLACE INTO bot_binding VALUES(?,7,'{}')").run(f.main)
  await h.send(2, '重试派单')
  assert.match((await h.answers(2))[0].text, /范围一致/)
  assert.equal(f.calls.length, 0)
})
