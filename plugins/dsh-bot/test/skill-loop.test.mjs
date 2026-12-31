import { test } from 'node:test'
import assert from 'node:assert/strict'
import { respond } from '../src/team-model.mjs'
import { skillDirectory } from '../src/skills.mjs'
import { baseProfile } from '../src/profiles.mjs'

const goal = '帮我制作一组入职演练，输出十段不同题材的提示词'
const finalBatch = Array.from(
  { length: 10 },
  (_, i) => '## ' + (i + 1) + '. 演练' + i + '\n练习独立场景' + i,
).join('\n')
function setup(replies) {
  const available = [
    'desk-research',
    'brief',
    'peer-check',
    'rewrite',
    'design',
    'alternate',
    'supplement',
    'another',
    'more',
  ].map((name) => ({
    name,
    description: '测试方法',
    path: '/example/' + name + '/SKILL.md',
    content: '仅执行方法-' + name,
    invocation: { modelInvocable: true, userInvocable: true },
  }))
  const loaded = [],
    calls = [],
    abort = new AbortController()
  const state = { epoch: 1, preference: '每次演练应该使用不同 skill，后一步用前一步的输出' }
  const kb = {
    revision: () => state.epoch,
    dialogue: async () => [{ id: 3, updated: 1, body: state.preference }],
  }
  const route = { provider: 'local', model: 'pinned' }
  const host = {
    skills: {
      list: () => available,
      get: (name) => {
        loaded.push(name)
        return available.find((i) => i.name === name)
      },
    },
    modelController: {
      catalog: () => ({
        routableProviders: [route.provider],
        groups: [{ id: route.provider, models: [{ id: 'pinned' }, { id: 'changed' }] }],
      }),
    },
    llm: {
      prepareCall: async (config) => ({
        async *stream({ system, messages }) {
          const payload = JSON.parse(messages[0].content[0].text)
          calls.push({ system, payload, config })
          const result = replies.shift()
          state.after?.(calls.length)
          yield {
            type: 'text-delta',
            text: typeof result === 'string' ? result : JSON.stringify(result),
          }
        },
      }),
    },
  }
  const ctx = { get: (k) => host[k] }
  const services = {
    resources: () => kb,
    skills: skillDirectory(ctx, { defaults: () => ({ skills: [] }) }, null),
  }
  const run = (question = goal, extra = {}) =>
    respond(
      ctx,
      services,
      {
        workspace: 'test',
        room: { type: 'dm' },
        signal: abort.signal,
        stage: 'answer',
        bot: {
          ...baseProfile('writer'),
          model: route,
          memory: ['bot'],
          libraries: [],
          rights: ['memory'],
        },
        data: { question, history: [] },
        ...extra,
      },
      () => {},
      () => {},
    )
  return { loaded, calls, run, state, available, abort, route }
}
test('私聊的流程偏好参与选法。观察结果后改换后续方法，完整传递产物，聊天记录不含中间稿', async () => {
  const f = setup([
    { sequence: ['brief', 'design'] },
    { artifact: 'A-102 入职资料', remaining: ['peer-check', 'rewrite'], reason: '先校准受众' },
    { artifact: 'B-107 已校准受众' },
    finalBatch,
  ])
  const out = await f.run()
  assert.deepEqual(out.skillSteps, ['brief', 'peer-check', 'rewrite'])
  assert.deepEqual(
    f.calls.map((x) => x.payload.task),
    ['wtt-skill-select', 'wtt-skill-step', 'wtt-skill-step', 'wtt-chat'],
  )
  assert.deepEqual(f.calls[0].payload.preferences, [f.state.preference])
  assert.equal(f.calls[2].payload.artifacts[0].body, 'A-102 入职资料')
  assert.equal(f.calls[3].payload.skillArtifacts[1].body, 'B-107 已校准受众')
  assert.doesNotMatch(JSON.stringify(out), /A-102|B-107/)
  assert.doesNotMatch(JSON.stringify(f.calls[0]), /SKILL.md|仅执行方法/)
  for (const [idx, call] of f.calls.slice(1).entries()) {
    assert.equal(call.config.model, 'pinned')
    assert.ok(call.system.includes('仅执行方法-' + out.skillSteps[idx]))
    assert.equal(call.system.split('仅执行方法-').length, 2)
  }
})
test('复用现成产物时可以只选一个，对话和只讨论不增加调用', async () => {
  const f = setup([{ sequence: ['rewrite'] }, '小范围改稿'])
  const out = await f.run('按已有内容只帮我改写第二段')
  assert.deepEqual(out.skills, ['rewrite'])
  assert.equal(out.skillSteps, undefined)
  for (const t of ['你好', '只是问一下，怎么写？', '只讨论如何制作', '请帮我写开场白，先只讨论']) {
    const s = setup(['简短回复'])
    await s.run(t)
    assert.equal(s.calls.length, 1)
  }
})
test('成员接力使用当前目标和交接稿，群聊不读私聊偏好，外部入口不进入接力', async () => {
  const f = setup([{ sequence: ['brief', 'rewrite'] }, { artifact: '已有正文' }, '正式交稿'])
  const out = await f.run('请依次用 $brief 和 $rewrite 帮我完成演练', {
    room: { type: 'group' },
    stage: 'contribute',
  })
  assert.deepEqual(out.skills, ['brief', 'rewrite'])
  assert.deepEqual(f.calls[0].payload.preferences, [])
  const g = setup(['交稿'])
  await g.run(goal, { skipSkillWork: true })
  assert.equal(g.calls.length, 1)
})
test('禁止越目录、虚构步骤、静默丢失指定技能及超出预算', async () => {
  for (const [plan, msg] of [
    [['ghost'], /目录/],
    [['brief', 'brief'], /重复/],
    [
      ['brief', 'rewrite', 'design', 'supplement', 'another', 'more', 'peer-check', 'alternate'],
      /上限|轮次/,
    ],
  ]) {
    const f = setup([{ sequence: plan }])
    await assert.rejects(f.run(), msg)
    assert.equal(f.calls.length, 1)
  }
  const f = setup([
    { sequence: ['brief', 'rewrite', 'design'] },
    { artifact: '保留实际内容', remaining: ['design'] },
  ])
  await assert.rejects(f.run('依次用 $brief 和 $rewrite 完成演练'), /遗漏/)
})
test('技能停用、记忆撤回、停止均不交接，原始内容不持久化', async () => {
  for (const kind of ['skill', 'memory', 'stop']) {
    const f = setup([{ sequence: ['brief', 'rewrite'] }, { artifact: '实际中间稿' }, '不该返回'])
    f.state.after = (n) => {
      if (n !== 2) return
      if (kind === 'skill')
        f.available.find((i) => i.name === 'rewrite').invocation.modelInvocable = false
      if (kind === 'memory') f.state.epoch++
      if (kind === 'stop') f.abort.abort()
    }
    await assert.rejects(f.run(), /停用|已变化|abort/i)
    assert.equal(f.calls.length, 2)
  }
})
test('空产物本地有限修复，重复无进展停止，不扩大远程返修预算', async () => {
  const f = setup([
    { sequence: ['brief', 'rewrite'] },
    { artifact: '' },
    { artifact: '已补齐场景' },
    finalBatch,
  ])
  assert.equal((await f.run()).text, finalBatch)
  assert.ok(f.calls[2].payload.feedback)
  const g = setup([{ sequence: ['brief', 'rewrite'] }, { artifact: '' }, { artifact: '' }])
  await assert.rejects(g.run(), /有效产物/)
  assert.equal(g.calls.length, 3)
  const h = setup([{ sequence: ['brief', 'rewrite'] }, { artifact: '' }])
  h.route.provider = 'cloud'
  await assert.rejects(h.run(), /有效产物/)
  assert.equal(h.calls.length, 2)
})

test('只读取选中技能的正文，明确不用时不加载，点名缺失和模型切换都停止', async () => {
  const f = setup([{ sequence: ['brief', 'design'] }, { artifact: '已有初稿' }, '已完成'])
  await assert.rejects(f.run('制作一份演练'), /缺少交付正文/)
  assert.deepEqual(f.loaded, ['brief', 'design'])
  const g = setup(['直接回答'])
  await g.run('请不要使用任何 Skill，帮我写一段话')
  assert.deepEqual(g.loaded, [])
  const h = setup([])
  await assert.rejects(h.run('请用 $unknown 完成演练'), /未能加载/)
  assert.equal(h.calls.length, 0)
  const j = setup([{ sequence: ['brief', 'rewrite'] }])
  j.state.after = () => {
    j.route.model = 'changed'
  }
  await assert.rejects(j.run(), /模型已变化/)
  assert.equal(j.calls.length, 1)
})
test('接力与成员共享次数，不足时不启动下一步', async () => {
  const f = setup([{ sequence: ['brief', 'rewrite'] }])
  const skillBudget = { left: 1 }
  await assert.rejects(f.run(goal, { skillBudget }), /超出剩余轮次/)
  assert.equal(skillBudget.left, 0)
  assert.equal(f.calls.length, 1)
})

test('无需已知领域词或流程记忆就能按用户要求选法，只用指定技能时不附加其他方法', async () => {
  const f = setup([{ sequence: ['design', 'brief'] }, { artifact: '观察到的主题' }, '简报'])
  f.state.preference = '喜欢短句'
  const out = await f.run('请自行挑选合适的 Skill，概括主题')
  assert.deepEqual(out.skillSteps, ['design', 'brief'])
  const g = setup(['简报'])
  await g.run('这次只用 $brief 完成简报')
  assert.deepEqual(g.loaded, ['brief'])
  assert.equal(g.calls.length, 1)
})

test('独立成品不能平分时长，已完成的上游稿在返修时仍可用，明确拆分不套用批次规则', async () => {
  const short = '## 1. 山顶\n前6秒迎接晨曦\n## 2. 水底\n后6秒穿过珊瑚'
  const complete = '## 1. 山顶\n12秒迎接晨曦\n## 2. 水底\n12秒穿过珊瑚'
  const question = '请帮我制作12秒演练，给我输出两段不同题材的提示词'
  const f = setup([{ sequence: ['brief', 'rewrite'] }, { artifact: '开场设计' }, short, complete])
  const out = await f.run(question)
  assert.equal(out.text, complete)
  assert.match(f.calls[3].payload.deliveryFeedback, /独立覆盖 12 秒/)
  assert.equal(f.calls[3].payload.skillArtifacts[0].body, '开场设计')
  const g = setup([{ sequence: ['brief', 'rewrite'] }, { artifact: '开场设计' }, short])
  assert.equal((await g.run('请帮我把12秒演练拆成两段不同场景')).text, short)
  const h = setup([{ sequence: ['brief', 'rewrite'] }, { artifact: '开场设计' }, short])
  h.route.provider = 'cloud'
  await assert.rejects(h.run(question), /独立覆盖 12 秒/)
  assert.equal(h.calls.length, 3)
})
