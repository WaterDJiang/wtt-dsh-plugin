import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdir, mkdtemp, writeFile, symlink, rm, realpath } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { fixture } from './jobs-fixture.mjs'
import { round, repair, toolsFor } from '../src/execution.mjs'
import { skillDirectory } from '../src/skills.mjs'
import { compose } from '../src/generation.mjs'
import { feedbackTurn, delegatedText } from '../src/delegation.mjs'
const first = '请按我的人设写10条搞笑反转视频提示词，每条12秒'
const signal = new AbortController().signal
const skill = {
  name: 'wtt-video-producer',
  description: '视频提示词',
  content: '每条视频提示词都必须包含标志 V_CHECK，格式见 references/example.md。',
  path: '/virtual/prod/SKILL.md',
  invocation: { userInvocable: true, modelInvocable: true },
}
const review = { action: 'accept', reason: '核对完毕' }
const row = (i, extra = '') =>
  '## ' +
  i +
  '. 情境\n视频提示词：V_CHECK ' +
  extra +
  [
    '教室忽然停电',
    '老师走错教室',
    '猫抢了话筒',
    '狗打开投影仪',
    '椅子排队出门',
    '学员反问讲师',
    '白板冒出问号',
    '学生关了电脑',
    '讲师走进屏幕',
    '铅笔在跳舞',
  ][i - 1]
const batch = (n = 10, extra = '') =>
  Array.from({ length: n }, (_, i) => row(i + 1, extra)).join('\n\n')
async function setup(t) {
  const s = await fixture(t)
  s.host.skills = { list: () => [skill], get: () => skill }
  s.result = () => ({ markdown: batch(), review })
  s.ask = async (text, turn, status = 'completed') => {
    const j = await s.send(text, undefined, 'user', 'a', turn)
    assert.ok(j?.id, JSON.stringify(j))
    return s.until(j, status)
  }
  return s
}
test('明确交付默认接单，改成即梦版后只改第4条，原版本及其余九条不变', async (t) => {
  const s = await setup(t)
  const a = await s.ask(first, 1)
  assert.equal(s.calls.length, 1)
  s.result = () => ({ markdown: batch(10, '即梦'), review })
  const b = await s.ask('把这十条改成能直接喂给即梦的版本', 2)
  assert.deepEqual(b.usedSkills, [skill.name])
  assert.equal(s.calls.at(-1).delegation.previous.id, a.id)
  s.restart()
  s.result = (data) =>
    data.task === 'wtt-revision-check'
      ? { results: [{ id: 4, action: 'accept', quote: '反转狗打开投影仪', reason: '测试回执' }] }
      : { markdown: row(4, '反转'), review }
  const c = await s.ask('只改第4条，改成讲师被投影仪吐槽，其他不要动', 3)
  assert.equal(c.draft.markdown, b.draft.markdown.replace(row(4, '即梦'), row(4, '反转')))
  assert.equal((await s.api('job', { id: a.id })).draft.markdown, a.draft.markdown)
  assert.equal(s.count, 0)
  assert.equal(s.calls.at(-2).delegation.previous.id, b.id)
  assert.deepEqual(
    s.calls.at(-1).items.map((r) => r.id),
    [4],
  )
  assert.ok(!s.calls.at(-1).delegation)
})
test('补交缺项，已交七条不被重写，同一缺项有进展才继续', async (t) => {
  const s = await setup(t)
  let n = 0
  s.result = () => ({ markdown: [batch(7), row(8), row(9) + '\n\n' + row(10)][n++], review })
  const j = await s.ask(first, 1)
  assert.equal(j.rounds.length, 3)
  assert.ok(j.checked)
  assert.ok(j.draft.markdown.endsWith(batch()))
  assert.deepEqual(s.calls[1].delegation.repair.missing, [8, 9, 10])
  assert.deepEqual(s.calls[2].delegation.repair.missing, [9, 10])
})
test('数量正确但技能逐条要求不满足，不交稿并阻止相同输出空转', async (t) => {
  const s = await setup(t)
  s.result = () => ({ markdown: batch().replaceAll('V_CHECK', ''), review })
  const j = await s.ask(first, 1, 'failed')
  assert.match(j.error, /V_CHECK/)
  assert.equal(s.calls.length, 2)
  assert.ok(!j.chatDelivered)
})
test('用数字伪装不同情节时拒绝交付', async (t) => {
  const s = await setup(t)
  s.result = () => ({
    markdown: Array.from(
      { length: 10 },
      (_, i) =>
        '## ' +
        (i + 1) +
        '. 讲师\n视频提示词：V_CHECK 12 秒，讲师请第 ' +
        (i + 1) +
        ' 位学员走上讲台。',
    ).join('\n\n'),
    review,
  })
  const j = await s.ask(first, 1, 'failed')
  assert.match(j.error, /数字不同/)
})
test('不跨话题接旧稿，取消、咨询和只讨论不接单', async (t) => {
  const s = await setup(t)
  await s.ask(first, 1)
  for (const [i, q] of [
    '你好',
    '只改第4条',
    '只讨论，写十条视频提示词',
    '如何做课程大纲？',
    '别写报告',
    '取消',
  ].entries())
    assert.equal(await s.send(q, undefined, 'user', 'a', i + 2), undefined, q)
  assert.equal(s.calls.length, 1)
})
test('自然表达按任务识别，拒绝通用词误选，阶段选题优先', async () => {
  const items = [
    skill,
    { ...skill, name: 'resume', description: '简历优化，直接生成不同版本' },
    { ...skill, name: 'topic-finder', description: '选题推荐' },
    { ...skill, name: 'pptx-builder', description: '制作PPT' },
  ]
  const dir = skillDirectory(
    { get: () => ({ list: () => items, get: (n) => items.find((i) => i.name === n) }) },
    { defaults: () => ({ skills: [] }) },
    null,
  )
  const pick = async (q, d) => (await dir.instructions('W', {}, signal, q, d)).used
  assert.deepEqual(await pick('直接给个新版本'), [])
  assert.deepEqual(await pick('把这十条改成能直接喂给即梦的版本'), [skill.name])
  assert.deepEqual(await pick('先选题，再制作PPT', { stage: '选题' }), ['topic-finder'])
})
test('可信同名目录映射去重，读取正文点到的参考，拒绝外链和替换', async (t) => {
  const home = await realpath(await mkdtemp(join(tmpdir(), 'bot-refs-')))
  t.after(() => rm(home, { recursive: true, force: true }))
  const folder = join(home, '.wattter-skills-runtime', 'skills', skill.name)
  await mkdir(join(folder, 'references'), { recursive: true })
  for (const root of ['.codex', '.claude']) {
    const path = join(home, root, 'skills')
    await mkdir(path, { recursive: true })
    await symlink(folder, join(path, skill.name))
    await symlink(folder, join(path, 'wtt-else'))
  }
  await writeFile(join(folder, 'SKILL.md'), skill.content + ' references/outside.md')
  await writeFile(join(folder, 'references/example.md'), '示例')
  await symlink(join(folder, 'SKILL.md'), join(folder, 'references/outside.md'))
  const dir = skillDirectory({ get: () => null }, { defaults: () => ({ skills: [] }) }, home)
  assert.equal((await dir.catalog('W')).items.length, 1)
  const got = await dir.instructions('W', {}, signal, first, { promptCount: 10 })
  assert.deepEqual(got.checks, ['V_CHECK'])
  assert.equal(await got.references[0].read(), '示例')
  await assert.rejects(got.references[1].read())
  await writeFile(join(folder, 'SKILL.md'), '撤销')
  await assert.rejects(got.references[0].read())
})
test('按需读取参考并交还模型，停止重复操作，已有权限外的写入不能走只读通道', async () => {
  const job = {
    kind: 'writer',
    goal: '参考已有画布写一篇文章',
    options: {},
    route: { provider: 'local' },
    assignment: { final: true },
    delegation: { type: 'text' },
    team: {},
  }
  const calls = []
  const inputs = [
    { read: { reference: 1 } },
    { read: { plugin: 'canvas', action: 'cards' } },
    { title: '文章', markdown: '根据材料整理的正文', review, refs: [] },
  ]
  const llm = {
    prepareCall: () => ({
      async *stream({ messages }) {
        calls.push(JSON.parse(messages[0].content[0].text))
        yield { type: 'text-delta', text: JSON.stringify(inputs.shift()) }
      },
    }),
  }
  let count = 0
  const tools = toolsFor(
    job,
    {
      references: [
        { skill: 'writer', relative: 'references/sample.md', read: async () => '参考例句' },
      ],
    },
    {
      catalog: () => ({ canvas: ['cards', 'delete'] }),
      run: async (c) => {
        assert.ok(c.readOnly)
        count++
        return { id: 42 }
      },
    },
    {},
    signal,
    () => {},
  )
  const draft = await compose(
    { get: () => llm },
    job.route,
    job,
    { profile: {}, notes: [], sources: [], tools, beforeSend: () => {} },
    signal,
  )
  assert.match(draft.markdown, /整理的正文/)
  assert.equal(calls[2].observations[0].observation, '参考例句')
  assert.equal(calls[2].observations[1].observation.id, 42)
  assert.equal(count, 1)
  assert.doesNotMatch(JSON.stringify(job), /参考例句/)
  await assert.rejects(tools.run({ reference: 1 }), /重复/)
  await assert.rejects(tools.run({ plugin: 'canvas', action: 'delete' }), /只读/)
})
test('预算上限跨序列化保留，连续空转立即停', () => {
  const j = {}
  for (let n = 1; n <= 8; n++) assert.equal(round(j, '检查'), n)
  assert.throws(() => round(JSON.parse(JSON.stringify(j)), '超额'), /8 轮/)
  assert.ok(repair(j, '缺字段', 'a'))
  assert.ok(repair(j, '缺字段', 'b'))
  assert.ok(!repair(j, '缺字段', 'c'))
  assert.ok(repair(j, '缺引用', 'c'))
  assert.ok(!repair(j, '缺引用', 'c'))
})
for (const text of [
  '只讨论，写大纲',
  '不做课件',
  '先不写稿子',
  '怎么写课程大纲',
  '打开工作台',
  '停止',
  '帮我发布文章到公众号',
  '删除原稿',
  '如何调整这份大纲？',
  '我想了解课程结构',
  '你好',
]) {
  test('不以委托名义接管「' + text + '」', () => assert.equal(delegatedText(text), undefined))
}
for (const text of [
  '只改第4条',
  '第4条不好笑，换一个角度',
  '把这十条改成能直接喂给即梦的版本',
  '第3条换个故事',
  '只改第十条，其他不要动',
  '只修改第 4 条',
  '把这批提示词重做',
  '太长了',
  '改成45分钟',
  '换个角度重做',
]) {
  test('识别接续「' + text + '」', () => assert.ok(feedbackTurn(text)))
}
test('只改第4条却照抄原稿，不能宣称修订完成', async (t) => {
  const s = await setup(t)
  await s.ask(first, 1)
  const j = await s.ask('只改第4条，换个角度', 2, 'failed')
  assert.match(j.error, /补交 4/)
})
test('群聊和外部渠道不能借主聊交稿工具访问私人插件数据', () => {
  const p = { catalog: () => ({ exam: ['state'] }) }
  for (const prop of [
    { team: { roomRevision: 2 } },
    { channel: 'qq' },
    { platform: 'wechat' },
    { privateContext: true },
    { team: { guest: true } },
  ]) {
    assert.equal(
      toolsFor(
        { goal: '根据现有题库写报告', route: { provider: 'local' }, delegation: {}, ...prop },
        {},
        p,
      ),
      undefined,
    )
  }
})
test('指定修订按用户要求独立验收，语义偏离和虚构引文分别退回，第三版交付', async (t) => {
  const s = await setup(t)
  const previous = await s.ask(first, 1)
  let i = 0
  s.result = ({ task }) =>
    task === 'wtt-revision-check'
      ? {
          results: [
            {
              id: 4,
              action: i === 1 ? 'revise' : 'accept',
              quote: '投影仪吐槽讲师',
              reason: '核对主客体',
            },
          ],
        }
      : { review, markdown: row(4, ['讲师吐槽投影仪', '投影仪叹气', '投影仪吐槽讲师'][i++]) }
  const j = await s.ask('只改第4条，改成讲师被投影仪吐槽', 2)
  assert.equal(j.rounds.length, 6)
  assert.equal(j.draft.markdown, previous.draft.markdown.replace(row(4), row(4, '投影仪吐槽讲师')))
})
test('自检理由引用台词兼容未转义引号，不吞掉额外字段', async () => {
  const { structured } = await import('../src/generation.mjs')
  async function parse(reason) {
    const llm = {
      prepareCall: () => ({
        async *stream() {
          yield {
            type: 'text-delta',
            text:
              '{"title":"投影仪","refs":[],"review":{"action":"accept","reason":"' +
              reason +
              '"}}\n---\n投影仪吐槽讲师',
          }
        },
      }),
    }
    return structured(
      { get: () => llm },
      {},
      999,
      '',
      { task: 'wtt-writer', delegation: {}, assignment: { final: true }, options: {} },
      () => {},
      signal,
    )
  }
  const text = '投影仪打字说"请重启您自己"'
  assert.equal((await parse(text)).review.reason, text)
  await assert.rejects(parse('说"台词"","action":"revise'), /结构化内容/)
})
