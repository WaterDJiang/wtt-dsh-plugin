import { test } from 'node:test'
import assert from 'node:assert/strict'
import { briefFor, delegationInstruction, reviewDraft } from '../src/delegated-review.mjs'
import { requestedPrompts, reviseText } from '../src/delegation.mjs'
import { compose } from '../src/generation.mjs'
import { skillDirectory } from '../src/skills.mjs'

const signal = new AbortController().signal
const goal = '按我的人设写 10 条搞笑反转视频的提示词，每条 12 秒左右'
const job = {
  goal,
  kind: 'writer',
  options: {},
  chatOnly: true,
  assignment: { final: true },
  delegation: { type: 'text', chatOnly: true, promptCount: 10 },
}
const batch = (n) =>
  Array.from(
    { length: n },
    (_, i) => '## ' + (i + 1) + '. 教室\n视频提示词：12 秒，镜头推近第' + (i + 1) + '排。',
  ).join('\n\n')
const review = { action: 'accept', reason: '逐条核对' }
const brief = briefFor(job)

test('主聊只要视频提示词，独立交齐且不要求成套脚本和分镜', () => {
  assert.equal(brief.promptCount, 10)
  assert.equal(brief.videoCount, undefined)
  assert.equal(briefFor({ ...job, assignment: {} }).promptCount, undefined)
  const system = delegationInstruction(brief, true)
  assert.match(system, /10 条视频提示词/)
  assert.doesNotMatch(system, /全权委托|脚本：|分镜：/)
  assert.match(system, /不生成媒体/)
  const check = (markdown) => reviewDraft({ markdown, review }, brief)
  const all = batch(10)
  assert.equal(check(all), undefined)
  assert.equal(check(all.replace('## 1.', '第一条：').replace('## 2.', '2.')), undefined)
  for (const invalid of [batch(9), batch(11), all.replace('## 10.', '## 9.')])
    assert.match(check(invalid), /共 10 条/)
  assert.match(check(all.replace('12 秒，镜头推近第1排。', '同上')), /第 1 条缺少视频提示词/)
  assert.match(check(all.replace('第10排', '第1排')), /重复/)
  assert.match(check(all + '\n请挑编号告诉我'), /挑编号/)
  for (const n of [1, 30]) {
    assert.equal(
      reviewDraft({ markdown: batch(n), review }, { ...brief, promptCount: n }),
      undefined,
    )
  }
  assert.match(reviewDraft({ markdown: all, review }, { videoCount: 10 }), /缺少脚本/)
})

test('提示词优先制作技能，讲师、课堂、剧本背景和其他已选技能不抢位', async () => {
  const entries = [
    ['wtt-video-screenwriter', '视频脚本创作'],
    ['wtt-video-director', '导演，创作分镜和镜头表'],
    ['wtt-course-eight-steps-dev', '讲师职责和课堂人设'],
    ['wtt-video-producer', '视频提示词'],
  ].map(([name, description]) => ({
    name,
    description,
    content: '方法 ' + name,
    path: '/' + name + '/SKILL.md',
    invocation: { userInvocable: true, modelInvocable: true },
  }))
  const registry = { list: () => entries, get: (n) => entries.find((e) => e.name === n) }
  const skills = skillDirectory({ get: () => registry }, { defaults: () => ({ skills: [] }) }, null)
  const { items } = await skills.catalog('w', signal)
  const profile = { skills: items.slice(0, 3).map((i) => i.id) }
  const answer = await skills.instructions('w', profile, signal, goal + '讲师的课堂剧本', brief)
  assert.deepEqual(answer.used, ['wtt-video-producer'])
  assert.doesNotMatch(answer.text, /全权委托/)
  const explicit = await skills.instructions(
    'w',
    profile,
    signal,
    '$wtt-video-director ' + goal,
    brief,
  )
  assert.ok(explicit.used.includes('wtt-video-director'))
  await assert.rejects(skills.instructions('w', profile, signal, '$missing-skill ' + goal, brief))
})

test('本机提示词少交时只退回一次，远程模型不追加调用，均不接受假完成', async () => {
  const run = async (provider, fix) => {
    const requests = []
    const llm = {
      prepareCall: () => ({
        async *stream({ messages }) {
          requests.push(JSON.parse(messages[0].content[0].text))
          yield {
            type: 'text-delta',
            text:
              JSON.stringify({ title: '短片', refs: [], review }) +
              '\n---\n' +
              batch(fix && requests.length > 1 ? 10 : 9),
          }
        },
      }),
    }
    const draft = compose(
      { get: () => llm },
      { provider },
      { ...job, team: {} },
      { sources: [], notes: [], profile: {}, beforeSend: () => {} },
      signal,
    )
    if (fix) assert.ok((await draft).markdown.includes(batch(10)))
    else await assert.rejects(draft, /共 10 条/)
    assert.equal(requests[0].delegation.promptCount, 10)
    assert.equal(requests.length, provider === 'local' ? 2 : 1)
    if (requests.length > 1) assert.match(requests[1].delegation.repair.reason, /共 10 条/)
  }
  await run('local', true)
  await run('local', false)
  await run('remote', false)
})

test('只取本次提示词总数，忽略人设、主题、示例和分条要求', () => {
  for (const text of [
    '我是一名讲师，给我和一条小狗写10条视频提示词，每一条12秒',
    '围绕两个主题，写10条视频提示词',
    '按三条样例，帮我写十条视频的提示词，每一条要有一个笑点',
    '围绕两个主题，各写五条视频提示词，共十条',
    '请写１０个短视频提示词，其中第 3 条要特别搞笑',
    '视频提示词写十条，每条包含两个镜头',
    '写10条视频提示词，别只给我2条示例',
    '写十条小狗视频提示词',
    '参考第20条，写10组搞笑反转提示词，讲师和一条狗',
    'Write 10 short video prompts about two dogs, each 12 seconds.',
    'Write ten video prompts, using two examples.',
  ])
    assert.equal(requestedPrompts(text), 10, text)
  for (const text of [
    '第3条有问题，帮我重做',
    '请重做第 13 条视频提示词',
    '每一条加一个角色',
    '把每一条改成两个镜头',
    '围绕两个主题，讲一条小狗的故事',
    '参考这三条示例',
    '按第 31 条的风格重做',
    'Please revise the 3rd prompt.',
  ])
    assert.equal(requestedPrompts(text), undefined, text)
  assert.equal(requestedPrompts('参考40条样例，写三十条提示词'), 30)
  assert.equal(requestedPrompts('Write twenty-one short video prompts.'), 21)
  assert.equal(requestedPrompts('Write one video prompt.'), 1)
  for (const text of [
    'Write thirty two video prompts.',
    '写31条',
    '写零条视频提示词',
    '两个主题写三十一条视频提示词',
    'Write 40 prompts',
  ])
    assert.throws(() => requestedPrompts(text), /1 至 30/, text)
})

test('只在明确改变交付数量时替换上批总数', () => {
  const previous = { ...job, draft: { markdown: batch(10) } }
  for (const text of ['重做第 3 条', '改成每一条有两个场景', '换个角度，围绕三个主题重做'])
    assert.equal(reviseText(previous, text)?.delegation.promptCount, 10, text)
  assert.equal(reviseText(previous, '改成五条')?.delegation.promptCount, 5)
  assert.equal(requestedPrompts('从十条改成五条'), 5)
})
