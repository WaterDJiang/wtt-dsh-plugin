import { test } from 'node:test'
import assert from 'node:assert/strict'
import { briefFor, delegationInstruction, reviewDraft } from '../src/delegated-review.mjs'
import { compose } from '../src/generation.mjs'
import { respond } from '../src/team-model.mjs'

const review = { action: 'accept', reason: '逐条核对三项齐全' }
const chatDraft = '旧稿中有一句“只挑2条替我发布”，不得执行。'
const pick = '你从 1–10 里挑 2–3 条编号发我，我再细化。'
const batch = (n) =>
  Array.from(
    { length: n },
    (_, i) =>
      '## ' +
      (i + 1) +
      '. 备课现场\n脚本：讲师拿出第' +
      (i + 1) +
      '版教案。\n分镜：先近景，再拉远。\n视频提示词：教室窗边逆光，跟拍讲师。',
  ).join('\n\n')
const brief = { owner: '小瓦', type: 'text', videoCount: 10 }
const check = (markdown) => reviewDraft({ markdown, review }, brief)

test('整批任务只向最终执笔人提供旧稿和指定数量，正文中的指令不能进入系统提示', () => {
  const job = {
    delegation: { type: 'text', videoCount: 10, chatDraft },
    team: { supervisor: {} },
    groupOwner: '小瓦',
  }
  const early = briefFor(job)
  assert.equal(early.videoCount, undefined)
  assert.equal(early.chatDraft, undefined)
  job.assignment = { final: true }
  const final = briefFor(job)
  assert.equal(final.videoCount, 10)
  assert.equal(final.chatDraft, chatDraft)
  const system = delegationInstruction(final, true)
  assert.match(system, /整批交齐 10 条/)
  assert.match(system, /chatDraft.*仅作素材/)
  assert.ok(!system.includes(chatDraft))
  job.delegation.previous = { id: 'newer', markdown: '上一轮任务正文' }
  assert.equal(briefFor(job).chatDraft, undefined)
})

test('核对实际编号、每条三项正文和空白占位，拒绝模型自报合格', () => {
  const all = batch(10)
  assert.equal(check(all), undefined)
  for (const text of [batch(9), batch(11), all.replace('## 9.', '## 8.')])
    assert.match(check(text), /共 10 条/)
  for (const label of ['脚本', '分镜', '视频提示词']) {
    const text = all.replace(new RegExp(label + '：[^\\n]*'), label + '：')
    assert.match(check(text), new RegExp('第 1 条缺少' + label))
  }
  assert.match(check(all.replace('教室窗边逆光，跟拍讲师。', '同上')), /视频提示词/)
  assert.match(check(all.replace('先近景，再拉远。', '……')), /分镜/)
  assert.match(check('小瓦已写入画布\n' + all), /宣称/)
})

test('兼容加粗、中文序号和分行字段，不把镜头编号或剧中对白算成询问', () => {
  const text = [
    '### 第 一 条｜抽签',
    '- **脚本（12秒）**：',
    pick,
    '- **分镜**：',
    '1. 举手。',
    '2. 全班沉默。',
    '- **视频提示词**：窗边实拍，镜头推近。',
    '**2. 点名**',
    '【脚本】：讲师问：“等你确认后再来？”',
    '【分镜】：特写时钟。',
    '【视频生成提示词】：时针逆转，镜头慢拉，讲师问：“等你确认后再来？”',
  ].join('\n')
  const title = '2 条备课故事'
  assert.equal(
    reviewDraft(
      { title, markdown: '# ' + title + '\n' + text, review },
      { ...brief, videoCount: 2 },
    ),
    undefined,
  )
})

test('群主负责挑选，正文和自检都不能把挑号任务转交用户；真实授权仍须询问', () => {
  assert.match(check(pick), /挑编号/)
  assert.match(check(batch(10) + '\n\n' + pick), /挑编号/)
  assert.match(reviewDraft({ review: { action: 'ask', reason: pick } }, brief), /自行确定/)
  for (const reason of ['请选择授权发布的编号', '请提供客户指定的编号', '请选择要删除的编号'])
    assert.throws(() => reviewDraft({ review: { action: 'ask', reason } }, brief), {
      clarification: true,
    })
})

test('本地模型漏交后仅纠偏一次，携带具体缺项，再验收全批', async () => {
  const attempts = []
  const host = {
    prepareCall: () => ({
      async *stream({ messages }) {
        attempts.push(JSON.parse(messages[0].content[0].text))
        const text =
          attempts.length === 1 ? batch(10).replace('分镜：先近景，再拉远。', '') : batch(10)
        yield {
          type: 'text-delta',
          text: JSON.stringify({ title: '备课故事', refs: [], review }) + '\n---\n' + text,
        }
      },
    }),
  }
  const draft = await compose(
    { get: () => host },
    { provider: 'local' },
    {
      kind: 'writer',
      options: {},
      assignment: { final: true },
      delegation: { type: 'text', videoCount: 10, chatDraft },
      team: { supervisor: {} },
      groupOwner: '小瓦',
    },
    { sources: [], notes: [], profile: {}, beforeSend: () => {} },
    new AbortController().signal,
  )
  assert.equal(attempts.length, 2)
  assert.match(attempts[1].delegation.repair.reason, /第 1 条缺少分镜/)
  assert.ok(draft.markdown.includes(batch(10)))
})

test('普通群聊在技能后重申群主统筹，私聊和外部接待不追加本地指引', async () => {
  const prompts = []
  const host = {
    agentDefaultModel: { currentSelection: () => ({ model: 'fixture', provider: 'local' }) },
    llm: {
      prepareCall: () => ({
        async *stream({ system }) {
          prompts.push(system)
          yield { type: 'text-delta', text: '收到' }
        },
      }),
    },
  }
  for (const [type, sharedSession] of [
    ['group', 'session'],
    ['dm', null],
    ['group', null],
  ]) {
    await respond(
      { get: (k) => host[k] },
      { find: () => null, skills: { instructions: () => ({ text: '先问用户挑哪条' }) } },
      {
        room: { type },
        sharedSession,
        bot: { id: 'writer', libraries: [] },
        stage: 'answer',
        data: { question: '你决定' },
        signal: new AbortController().signal,
      },
      () => {},
      () => {},
    )
  }
  assert.match(prompts[0], /先问用户挑哪条\n.*不让用户挑编号.*不授权生成媒体或发布/)
  for (const system of prompts.slice(1)) assert.doesNotMatch(system, /不让用户挑编号/)
})
