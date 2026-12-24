import { test } from 'node:test'
import assert from 'node:assert/strict'
import { briefFor, reviewDraft } from '../src/delegated-review.mjs'
import { compose } from '../src/generation.mjs'
import { mergeVideoRevision, videoIssue } from '../src/video-revision.mjs'

const title = '10 条办公室短剧'
const review = { action: 'accept', reason: '逐条核对原句' }
const draft = (change = (s) => s) =>
  Array.from({ length: 10 }, (_, i) => {
    const n = i + 1
    return change(
      [
        '## ' + n + '. 第' + n + '天',
        '脚本：讲师说：“今天是第' + n + '天。”学员问：「还早吗？」',
        '分镜：0–4 秒白板全景，4–12 秒切到学员。',
        '视频提示词：镜头推近，讲师说“今天是第' + n + '天”，学员问“还早吗？”',
      ].join('\n\n'),
      n,
    )
  }).join('\n\n')
const previous = { id: 'prev', title, markdown: '# ' + title + '\n\n' + draft() }
const cut = (text) => text.replaceAll('镜头推近', '镜头缓慢拉远')
const omitted = draft((s, i) => (i === 8 ? s.replace('，学员问“还早吗？”', '') : s))
const delegation = {
  previous,
  videoField: '视频提示词',
  type: 'text',
  videoCount: 10,
  feedback: '上个任务，写视频提示词的 skill 不对',
}
const response = (markdown) => ({ title: '模型另起标题', markdown, review })

test('按条核对对白原句和先后次序，容许标点、空格的差异，忽略非对白文字', () => {
  assert.equal(videoIssue(previous.markdown, 10), undefined)
  assert.match(videoIssue(omitted, 10), /第 8 条视频提示词.*对白/)
  assert.match(reviewDraft(response(omitted), { videoCount: 10 }), /第 8 条/)
  assert.equal(videoIssue(omitted, 10, '分镜'), undefined)
  assert.equal(videoIssue(omitted, 10, '脚本'), undefined)
  const check = (script, prompt) =>
    videoIssue('## 1. 教室\n脚本：' + script + '\n分镜：慢拉\n视频提示词：' + prompt, 1)
  assert.equal(check('屏幕上写着“不要说话”，点击“开始”。', '教室全景'), undefined)
  assert.equal(check('讲师：“上课！”学员：“好！”', '讲师说上 课，学员说好。'), undefined)
  assert.match(check('甲：“不早了。”乙：“还早。”', '乙说还早。甲说不早了。'), /对白/)
  assert.match(check('学员喊："快来！" 讲师喊："快来！"', '学员喊快来'), /对白/)
  assert.match(check('“人齐了吗？”', '讲师举起名单'), /对白/)
})

test('仅在最终步骤传递指定字段。合并时忽略模型改动的标题、脚本、分镜和原有排版', () => {
  const job = { delegation }
  assert.equal(briefFor(job).videoField, undefined)
  job.assignment = { final: true }
  assert.equal(briefFor(job).videoField, '视频提示词')
  const candidate = cut(draft())
    .replaceAll('学员问：「还早吗？」', '讲师挥手')
    .replaceAll('切到学员', '切到钟表')
    .replaceAll('天\n\n脚本', '日\n\n脚本')
    .replaceAll('\n\n', '\n')
  const revised = mergeVideoRevision(response(candidate), delegation)
  assert.deepEqual(revised, { title, markdown: cut(draft()) })
  assert.equal(previous.markdown, '# ' + title + '\n\n' + draft())
})

test('拒绝重复、漏项、错序、无实际修改和无原稿的局部返工', () => {
  for (const text of [
    cut(draft()).replace('## 5.', '## 4.'),
    cut(draft()).replace('## 5.', '## 6.'),
    cut(draft()).replace(/视频提示词：[^\n]*/, ''),
    cut(draft()).replace('分镜：', '视频提示词：第二份\n分镜：'),
    draft().replaceAll('切到学员', '切到讲师'),
    draft().replaceAll('镜头推近', '镜头 推近。'),
  ])
    assert.ok(mergeVideoRevision(response(text), delegation).issue)
  assert.match(
    mergeVideoRevision(response(cut(draft())), { ...delegation, previous: null }).issue,
    /原稿/,
  )
})

async function run(replies, calls, provider, task = delegation) {
  const host = {
    prepareCall: () => ({
      async *stream({ messages, system }) {
        calls.push({ system, ...JSON.parse(messages[0].content[0].text) })
        yield { type: 'text-delta', text: JSON.stringify(response(replies.shift())) }
      },
    }),
  }
  return compose(
    { get: () => host },
    { provider },
    {
      kind: 'writer',
      options: {},
      assignment: { final: true },
      delegation: task,
      team: { supervisor: {} },
      groupOwner: '小瓦',
    },
    { sources: [], notes: [], profile: {}, beforeSend: () => {} },
    new AbortController().signal,
  )
}

test('以原脚本验收修改后的提示词。本地退回一次，远程不额外调用', async () => {
  const faulty = cut(omitted).replaceAll('学员问：「还早吗？」', '学员挥手')
  const calls = []
  const done = await run([faulty, cut(draft())], calls, 'local')
  assert.equal(done.markdown, cut(previous.markdown))
  assert.equal(calls.length, 2)
  assert.match(calls[0].system, /仅修订.*视频提示词/)
  assert.match(calls[1].delegation.repair.reason, /第 8 条视频提示词.*对白/)
  for (const provider of ['local', 'remote']) {
    const attempts = []
    await assert.rejects(run([faulty, faulty], attempts, provider), /第 8 条视频提示词/)
    assert.equal(attempts.length, provider === 'local' ? 2 : 1)
  }
})

test('仅修改脚本或分镜时，保留旧提示词，旧提示词的未修问题不阻断指定字段', async () => {
  for (const [videoField, before, after] of [
    ['脚本', '还早吗？', '赶上了吗？'],
    ['分镜', '白板全景', '教室全景'],
  ]) {
    const result = await run([cut(draft()).replaceAll(before, after)], [], 'remote', {
      ...delegation,
      videoField,
      feedback: '只改' + videoField,
    })
    const expected = previous.markdown
      .split('\n')
      .map((line) => (line.startsWith(videoField + '：') ? line.replace(before, after) : line))
      .join('\n')
    assert.equal(result.markdown, expected)
  }
})

test('拒绝调换整条后重新编号或挪用另一条唯一的提示词，退回时明确指出编号', async () => {
  const row = (i, name, prompt) =>
    `## ${i}. ${name}\n脚本：${name}跳起\n分镜：逆光\n视频提示词：${prompt}`
  const pair = (a, b) => row(1, ...a) + '\n\n' + row(2, ...b)
  const source = pair(['兔子', '草地上的兔子'], ['青蛙', '水塘里的青蛙'])
  const task = {
    ...delegation,
    videoCount: 2,
    previous: { title: '两只小动物', markdown: '# 两只小动物\n\n' + source },
  }
  const swap = pair(['青蛙', '青蛙跳出水塘'], ['兔子', '兔子跳出草丛']).replace(
    '1. 青蛙',
    '第一条｜「青蛙」',
  )
  const original = task.previous.markdown
  assert.match(mergeVideoRevision(response(swap), task).issue, /第 1 条.*标题.*第 2 条/)
  const stolen = pair(['小白兔', '水塘里的青蛙'], ['小青蛙', '青蛙跳出水塘'])
  assert.match(mergeVideoRevision(response(stolen), task).issue, /第 1 条.*视频提示词.*第 2 条/)
  const fixed = pair(['小白兔', '兔子跳出草丛'], ['小青蛙', '青蛙跳出水塘'])
  const calls = []
  const draft = await run([swap, fixed], calls, 'local', task)
  assert.equal(calls.length, 2)
  assert.match(calls[1].delegation.repair.reason, /第 1 条.*标题.*第 2 条/)
  assert.equal(
    draft.markdown,
    original.replace('草地上的兔子', '兔子跳出草丛').replace('水塘里的青蛙', '青蛙跳出水塘'),
  )
  assert.equal(task.previous.markdown, original)
})

test('同名标题与重复目标字段不能充当唯一的错位证据', () => {
  const text = draft().replaceAll(/第\d+天/g, '开会')
  const prior = { title, markdown: '# ' + title + '\n\n' + text }
  const candidate = text.replace('## 1. 开会', '## 1. 会前').replace('镜头推近', '镜头拉远')
  const result = mergeVideoRevision(response(candidate), { ...delegation, previous: prior })
  assert.deepEqual(result, { title, markdown: text.replace('镜头推近', '镜头拉远') })
})
