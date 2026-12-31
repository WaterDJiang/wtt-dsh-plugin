import { test } from 'node:test'
import assert from 'node:assert/strict'
import { briefFor, reviewDraft } from '../src/delegated-review.mjs'
import { dispatcher } from '../src/dispatch.mjs'
import { policy } from '../src/job-policy.mjs'
import { baseProfile } from '../src/profiles.mjs'
import { skillDirectory } from '../src/skills.mjs'

const accepted = {
  title: '新主管的会议管理',
  markdown:
    '## 案例（15分钟）\n从真实分歧识别问题。\n## 练习（30分钟）\n各组写出决议，交叉核对责任人和日期。',
  review: { action: 'accept', reason: '时长合计45分钟，有练习和检验。', minutes: [15, 30] },
}
const original = { id: 'old', title: '旧稿', markdown: '上次的课程正文' }
const feedback = '这次缩到45分钟，以后每节先讲案例再讲原理'
const goal = '给新主管做一份90分钟会议管理培训大纲\n本次修改：' + feedback
const delegation = { type: 'outline', previous: original, feedback }

async function setup(replies, provider = 'local', options = {}) {
  const binding = { delegated: true, revision: 7 }
  const writer = baseProfile('writer')
  const settings = {
    binding: () => binding,
    profiles: () => [writer],
    profile: () => writer,
    defaults: () => ({ skills: [] }),
  }
  const model = { provider, model: 'fixture' }
  const calls = [],
    preferences = []
  const skills = [
    ['wtt-course-pptx-builder', '制作课件和培训材料'],
    ['wtt-course-eight-steps-dev', '课程开发'],
    ['unrelated', '每节课的练习'],
  ].map(([name, description]) => ({
    name,
    description,
    path: name + '/SKILL.md',
    content: name + ' 的方法',
    invocation: { userInvocable: true, modelInvocable: true },
  }))
  const host = {
    skills: { list: () => skills, get: (name) => skills.find((s) => s.name === name) },
    agentDefaultModel: { currentSelection: () => model },
    modelController: {
      catalog: () => ({
        routableProviders: [provider],
        groups: [{ id: provider, models: [{ id: 'other' }] }],
      }),
    },
    llm: {
      prepareCall: () => ({
        async *stream({ messages, system }) {
          const payload = JSON.parse(messages[0].content[0].text)
          calls.push({ system, payload })
          yield { type: 'text-delta', text: JSON.stringify(replies.shift()) }
        },
      }),
    },
  }
  const ctx = { get: (key) => host[key] }
  const services = {
    find: () => null,
    skills: skillDirectory(ctx, settings, null),
    memory: {
      preferences: async (session, query, signal, actor) => {
        preferences.push({ session, query, actor })
        return [{ body: '每节先讲案例再讲原理' }]
      },
      recall: () => assert.fail('不得再次召回群记忆'),
    },
  }
  const rules = policy(ctx, { workspace: () => 'w' }, services, settings, (job) => team.verify(job))
  const team = dispatcher(ctx, settings, services, rules)
  const signal = new AbortController().signal
  if (options.fixed) writer.model = { provider, model: 'other' }
  const job = await team.create(
    's',
    'w',
    'request',
    { kind: 'writer', goal, stages: [], delegation, ...options },
    signal,
  )
  const run = () =>
    team.generate(
      job,
      signal,
      () => {},
      async () => {},
    )
  return { run, job, binding, calls, preferences, writer }
}

test('全权委托保留一个成品标题和完整正文', async () => {
  for (const prefix of ['', '# ']) {
    const s = await setup([
      { ...accepted, markdown: prefix + accepted.title + '\n\n' + accepted.markdown },
    ])
    const draft = await s.run()
    assert.ok(draft.markdown.startsWith('# ' + accepted.title + '\n\n' + accepted.markdown))
  }
})

test('全权委托在最终成品使用偏好、旧稿与本轮反馈，课程设计技能优先，一次内容返工后交付', async () => {
  const s = await setup([
    { ...accepted, markdown: accepted.markdown.replace('30分钟', '45分钟') },
    accepted,
  ])
  const draft = await s.run()
  assert.equal(s.calls.length, 2)
  assert.equal(s.job.execution.steps.length, 2)
  assert.equal(s.job.execution.checked, true)
  assert.deepEqual(s.preferences, [{ session: 's', query: goal, actor: 'writer' }])
  assert.deepEqual(s.job.usedSkills, ['wtt-course-eight-steps-dev'])
  const { payload, system } = s.calls[0]
  assert.equal(payload.delegation.mode, 'auto')
  assert.equal(payload.delegation.course.totalMinutes, 45)
  assert.deepEqual(payload.delegation.previous, original)
  assert.equal(payload.delegation.feedback, feedback)
  assert.deepEqual(payload.preferences, ['每节先讲案例再讲原理'])
  assert.match(system, /自动模式/)
  assert.match(system, /不可代理/)
  assert.match(s.calls[1].payload.delegation.repair.reason, /分钟数/)
  assert.ok(draft.markdown.includes(accepted.markdown))
  assert.match(draft.markdown, /未经用户逐步确认/)
  assert.equal(s.job.target, undefined)
})

test('没有自检、伪交付、时长错误、缺练习均不放行，修复不能突破本地预算', async () => {
  const wrong = { ...accepted, markdown: '请先提供受众。' }
  const s = await setup([wrong, { ...accepted, review: null }, accepted])
  assert.match((await s.run()).markdown, /练习/)
  assert.equal(s.calls.length, 3)
  const stagnant = await setup([wrong, wrong, accepted])
  await assert.rejects(stagnant.run(), /验收未通过/)
  assert.equal(stagnant.calls.length, 2)
  const paid = await setup([wrong, accepted], 'remote')
  await assert.rejects(paid.run(), /未交付/)
  assert.equal(paid.calls.length, 1)
  const brief = briefFor({ goal, delegation, assignment: { final: true } })
  assert.match(
    reviewDraft({ ...accepted, markdown: accepted.markdown.replace('练习', '总结') }, brief),
    /练习/,
  )
  assert.match(
    reviewDraft(accepted, { ...brief, course: { ...brief.course, totalMinutes: 90 } }),
    /90/,
  )
  assert.match(reviewDraft({ ...accepted, markdown: '小瓦已写入画布' }, brief), /宣称/)
})

test('关键事实待问、绑定变更、撤权不会自动继续', async () => {
  const s = await setup([{ review: { action: 'ask', reason: '指定的是哪份原始数据？' } }])
  await assert.rejects(s.run(), (e) => e.clarification && e.message.includes('原始数据'))
  assert.equal(s.calls.length, 1)
  const revoked = await setup([accepted])
  revoked.binding.delegated = false
  await assert.rejects(revoked.run(), /全权委托/)
  assert.equal(revoked.calls.length, 0)
  const missing = await setup([accepted], 'local', { goal: '调用 $wtt-absent 做一个课程大纲' })
  await assert.rejects(missing.run(), /指定技能未能加载.*wtt-absent/)
  assert.equal(missing.calls.length, 0)
  const fixed = await setup([accepted], 'local', { fixed: true })
  await fixed.run()
  assert.equal(fixed.preferences.length, 0)
  assert.deepEqual(fixed.calls[0].payload.preferences, [])
  for (const which of ['guest', 'memory', 'group']) {
    const q = await setup([accepted], 'local', { roomRevision: 4 })
    if (which === 'guest') q.job.team.guest = true
    if (which === 'memory') q.writer.rights = q.writer.rights.filter((k) => k !== 'memory')
    await q.run()
    assert.equal(q.preferences.length, which === 'group' ? 1 : 0)
  }
})

test('仅课程大纲要求时长与练习，尊重明确豁免。未开放委托沿用原有模型协议', async () => {
  const brief = (goal) =>
    briefFor({ goal, delegation: { type: 'outline' }, assignment: { final: true } })
  assert.equal(brief('给我一份企业报告大纲').course, undefined)
  assert.equal(brief('制作一份融资路演PPT大纲').course, undefined)
  const v3 = briefFor({
    goal: '设计90分钟培训大纲\n本次修改：换个案例',
    delegation: { type: 'outline', previous: accepted, feedback: '换个案例' },
    assignment: { final: true },
  })
  assert.equal(v3.course.totalMinutes, 45)
  assert.equal(brief('写一份一个半小时培训大纲').course.totalMinutes, 90)
  assert.equal(brief('做一份四十五分钟课程大纲').course.totalMinutes, 45)
  const free = brief('课程大纲不要时间也不需要练习')
  assert.equal(free.course.timed, false)
  assert.equal(free.course.practice, false)
  assert.equal(
    reviewDraft({ ...accepted, markdown: '## 背景\n分析原因\n## 行动\n列出要点' }, free),
    undefined,
  )
  const s = await setup([{ ...accepted, review: null }], 'local', { delegation: undefined })
  await s.run()
  assert.equal(s.calls[0].payload.delegation, undefined)
  assert.equal(s.preferences.length, 0)
})

test('已授权的选题与写作链保留原有成员与阶段，只向最终执笔人传递偏好', async () => {
  const s = await setup(
    [
      { steps: [{ id: 'writer', instruction: '选一个本次主题' }] },
      { title: '选题', markdown: '以会议安排为主题' },
      {
        title: '会议',
        markdown: '会议前确认与会人员、目的与需要参与的决策，会议后复核。',
        review: { action: 'accept', reason: '核对了会前与会后的阶段。' },
      },
    ],
    'local',
    { goal: '帮我先选题，再写一篇会议管理文章', stages: ['选题'], delegation: { type: 'chain' } },
  )
  const out = await s.run()
  assert.equal(out.title, '会议')
  assert.equal(s.calls.length, 3)
  assert.equal(s.calls[0].payload.delegation.mode, 'auto')
  assert.equal(s.calls[1].payload.assignment.step, '选题')
  assert.equal(s.calls[2].payload.assignment.final, true)
  assert.equal(s.preferences.length, 1)
})

test('委托文稿先接力再按原规则验收，不把中间稿当交付或另存', async () => {
  const s = await setup(
    [
      { sequence: ['unrelated', 'wtt-course-eight-steps-dev'] },
      { artifact: '课间产物' },
      accepted,
    ],
    'local',
    {
      goal: '依次用 $unrelated 和 $wtt-course-eight-steps-dev 给新主管做一份45分钟会议管理培训大纲',
      delegation: { type: 'outline' },
    },
  )
  const result = await s.run()
  assert.equal(s.calls[2].payload.skillArtifacts[0].body, '课间产物')
  assert.ok(result.markdown.includes(accepted.markdown))
  assert.equal(s.job.execution.checked, true)
  assert.doesNotMatch(JSON.stringify(s.job), /课间产物/)
})
