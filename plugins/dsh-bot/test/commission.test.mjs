import test from 'node:test'
import assert from 'node:assert/strict'
import { chief, planTurn } from '../src/team-routing.mjs'
import { baseProfile } from '../src/profiles.mjs'
import { groupIntent, handoffTarget, resumeWork } from '../src/group-work.mjs'
import { projectCandidate } from '../src/routes.mjs'
import { orchestrator, requiredOutputs } from '../src/orchestrator.mjs'

const roster = [chief, baseProfile('writer'), baseProfile('reader')]
const room = { type: 'group', members: roster.map((b) => b.id), owner: 'xiaowa', revision: 1 }
const intent = (text) => groupIntent(text, planTurn(room, roster, text))

test('A04–06 分开创作指令、角色限制、禁止媒体和停止动作', () => {
  for (const text of [
    '请安排团队写一份橘猫短剧剧本',
    '@创作助手 接着创作分镜和输出最后的视频提示词',
    '接着做分镜和视频提示词',
    '写橘猫短剧剧本，小猫不能说话',
    '写橘猫短剧剧本（小猫不能说话）',
    '帮我把这份剧本做成分镜，不要生成视频',
    '请按原剧本做分镜，不要重写剧本，也不要生成视频',
    '帮我生成剧本。资产卡后面再说。',
    '生成 3 条竖屏短剧剧本',
    '请帮我把原剧本拆成逐秒分镜，不要生成视频和图片',
    '请继续上次的分镜和视频提示词',
  ]) {
    assert.equal(intent(text)?.project, true, text)
    if (!text.startsWith('@')) assert.ok(projectCandidate(text), text)
  }
  for (const text of [
    '@创作助手 你觉得呢',
    '继续',
    '请取消生成剧本',
    '先不要写剧本',
    '不要继续做分镜',
    '请写剧本（先别执行）',
    '不要生成视频提示词',
    '请帮我把这份剧本做成分镜，不要生成视频，先别做',
    '「请写一份讲师剧本」',
    '> 写讲师剧本',
    '如果要写分镜该怎么做？',
    '请评价我写的剧本',
  ])
    assert.equal(intent(text), undefined, text)
})
test('A07 群主点名提取只接受唯一启用接收人，忽略引用和转述', () => {
  for (const text of [
    '@创作助手 请接手',
    '安排如下：@创作助手 请接手',
    '2. 下一节点：@创作助手 先**清除画布上的两个旧包**，再做新稿',
    '2、**＠创作助手** 先写开场',
    '- @创作助手 下一步两件事：① 先清除旧包，再生成剧本。',
    '清理操作需由 @创作助手 在下一轮带工具权限时执行，移入回收站并回报。',
    '把本轮工作转给 @创作助手 继续',
    '@创作助手',
    '**@创作助手** 请按原需求执行',
    '由创作助手负责',
    '我来核对。@创作助手 请接手，@创作助手 负责',
  ]) {
    assert.equal(handoffTarget(text, roster, room.owner)?.id, 'writer', text)
  }
  for (const text of [
    '@创作助手 请不要执行',
    '假设 @创作助手 请接手',
    '@小瓦 请接手',
    '> @创作助手 请接手',
    '“@创作助手 请接手”',
    '```\n@创作助手 请接手\n```',
    '@创作助手 先别做',
    '2. 下一步：@创作助手 请先不要执行',
    '无需由 @创作助手 负责',
    '之前交给 @创作助手 负责',
    '不要交给 @创作助手',
    '由 @创作助手 在本轮暂停工作',
    '示例：@创作助手 请接手',
    '@创作助手 请接手，@' + roster[2].name + ' 负责检查',
  ]) {
    assert.equal(handoffTarget(text, roster, room.owner), undefined, text)
  }
  const twin = { ...roster[1], id: 'twin' }
  assert.equal(handoffTarget('@创作助手 请接手', [...roster, twin], room.owner), undefined)
})
test('A19 旧记录仅在未执行且仍可核对时继续', () => {
  const rows = [
    { stage: 'answer', seq: 2, turn: 'a', status: 'done', bot: 'xiaowa', text: '@创作助手 请开始' },
    {
      stage: 'user',
      seq: 1,
      turn: 'a',
      status: 'done',
      bot: 'user',
      text: '请安排团队写一份橘猫短剧剧本',
    },
  ]
  for (const [last, word, id] of [
    [0, '继续', 'writer'],
    [0, '好', 'writer'],
    [1, '确认'],
    [0, '就这么办'],
  ])
    assert.equal(resumeWork(rows, word, room, roster, 1, last)?.plan.tagged[0]?.id, id)
})
test('A11 明确输入稿件与输出种类，剔除推迟的资产制作', () => {
  for (const goal of [
    '接着上次的十条剧本做分镜和视频提示词',
    '请根据已有剧本拆分镜，接着写视频提示词',
    '拿脚本生成分镜和视频提示词',
  ]) {
    assert.deepEqual(requiredOutputs(goal), ['分镜', '视频提示词'], goal)
  }
  assert.deepEqual(
    requiredOutputs('写剧本，再根据剧本做成分镜，根据分镜写出视频提示词以及资产卡提示词。'),
    ['剧本', '分镜', '视频提示词', '资产卡'],
  )
  assert.deepEqual(requiredOutputs('帮我生成剧本。资产卡后面再说。'), ['剧本'])
  assert.deepEqual(requiredOutputs('帮我把这份剧本做成分镜，不要生成视频'), ['分镜'])
  assert.deepEqual(requiredOutputs('请按原剧本做分镜，不要重写剧本，也不要生成视频'), ['分镜'])
})
test('A11 旧候选不能因标题里出现原稿被误拒，也不能添加未委托的产物', async () => {
  // 旧协议最小替身。检查总助手处理模型计划的边界，独立工作台套件再测严格校验。
  let planned
  const ctx = {
    get: () => ({
      prepareCall: async () => ({
        config: {},
        async *stream() {
          yield { type: 'text-delta', text: JSON.stringify(planned) }
        },
      }),
    }),
  }
  const api = { prepare: async ({ goal, required }, ask) => ask('模拟规划', { goal, required }) }
  const rules = {
    check() {},
    async verifyEvidence() {},
    async generate() {
      return { sources: [], preferences: [], mission: '', guidance: '' }
    },
  }
  const engine = orchestrator(
    ctx,
    {
      exec() {},
      prepare() {
        return {}
      },
    },
    { binding: () => ({ revision: 1 }) },
    { find: () => ({ delegate: api }) },
    rules,
    {},
  )
  for (const [valid, ...titles] of [
    [true, '分镜', '视频提示词'],
    [false, '剧本', '分镜', '视频提示词'],
    [true, '依据剧本拆分镜', '视频提示词'],
    [false, '分镜', '视频提示词', '资产卡'],
    [false, '分镜', '资产卡', '视频提示词'],
    [false, '分镜与视频提示词'],
    [false, '分镜', '视频提示词', '说明'],
    [false, '分镜', '视频提示词', '封面文案'],
  ]) {
    const goal = '做分镜和视频提示词'
    planned = {
      title: '制作',
      steps: titles.map((title) => ({ title, instruction: '制作' + title, dependsOn: [] })),
    }
    const job = {
      groupOwner: '小瓦',
      goal,
      project: { required: requiredOutputs(goal) },
      team: { binding: 1 },
      options: {},
      route: {},
    }
    const run = () =>
      engine.plan(
        job,
        new AbortController().signal,
        () => {},
        async () => {},
      )
    if (valid) await run()
    else await assert.rejects(run, undefined, titles.join(' → '))
  }
})

test('研讨不添加指令，口语创作只交给已有授权的调度路径', () => {
  for (const q of [
    '小瓦，先讨论一下，再写三条职场短剧剧本',
    '组织大家研讨，再写橘猫剧本',
    '我希望有三条橘猫短剧剧本',
    '先讨论一下，再写三条职场短剧剧本',
    '给我来一份橘猫短剧脚本',
    '把这个剧本转成分镜',
    '帮我弄一版短剧剧本',
  ])
    assert.ok(intent(q)?.project, q)
  for (const q of [
    '讨论写剧本',
    '只研讨写一条剧本',
    '先讨论如何写剧本',
    '请给我来份剧本模板',
    '我想要了解剧本写作方法',
    '先讨论不写剧本，再说',
    '讨论一下再写剧本吗？',
    '先研讨再删除旧稿，写剧本',
    '请只分析这份短视频剧本',
    '仅供讨论，生成一个剧本',
  ])
    assert.equal(intent(q), undefined, q)
})
