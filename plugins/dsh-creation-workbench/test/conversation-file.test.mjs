import assert from 'node:assert/strict'
import test from 'node:test'
import { conversationFileSelection, nativeConversationFilePath, reviewDraftFromQuestion, reviewMediaFromQuestion, reviewMediaFromInteraction, reviewMediaForActiveQuestion, conversationDisplayNode } from '../src/conversation-file.mjs'

test('card chat opens project-relative and same-project absolute file links', () => {
  const root = '/tmp/项目'
  const path = 'courses/tasks/working/审阅稿 r2.md'
  const selection = { path, name: '审阅稿 r2.md', fromConversation: true }
  assert.deepEqual(conversationFileSelection(root, './' + path), selection)
  assert.deepEqual(conversationFileSelection(root, root + '/' + path), selection)
})

test('card chat rejects paths outside the project and private workbench data', () => {
  const root = '/tmp/项目'
  for (const path of ['../other.md', '/tmp/项目副本/other.md', './.wtt-workbench/cache.md',
    '/tmp/项目/../other.md', '/tmp/项目', '~/other.md', 'https://example.com/doc.md']) {
    assert.throws(() => conversationFileSelection(root, path), /当前项目/)
  }
})

test('DSH tool rows use the full path as button text while Markdown uses title', () => {
  const path = 'courses/tasks/working/审阅稿 r2.md'
  assert.equal(nativeConversationFilePath({ classList: ['o3BgMG_fileLink'], title: '', textContent: path }), path)
  assert.equal(nativeConversationFilePath({ classList: ['_fileMention_1ypvv_85', '_fileLink_1ypvv_59'],
    title: path, textContent: '审阅稿 r2.md' }), path)
  assert.equal(nativeConversationFilePath({ classList: ['other'], title: path, textContent: path }), '')
})

test('the review opens only the explicit draft and pins it to the checksum in the current question', () => {
  const root = '/tmp/项目', hash = 'ab'.repeat(32)
  const path = 'courses/任务/working/分镜 待确认.md'
  const reference = `文件：\`${path}\`；草稿 SHA-256：\`${hash.toUpperCase()}\`。`
  assert.deepEqual(reviewDraftFromQuestion(root, `请审阅。${reference}`), {
    path, name: '分镜 待确认.md', fromConversation: true, hash, reviewDraft: true,
  })
  assert.equal(reviewDraftFromQuestion(root, reference + reference)?.hash, hash)
  for (const question of [
    reference.replace(path, '../其他项目/待确认.md'),
    reference.replace(path, '/tmp/项目副本/待确认.md'),
    reference.replace(path, '.wtt-workbench/内部.md'),
    `文件：\`${path}\`。`,
    reference + reference.replace(path, 'courses/任务/working/另一稿.md'),
  ]) assert.equal(reviewDraftFromQuestion(root, question), null)
})

test('image choices in native plain-text questions retain paths, order and exact SHA-256', () => {
  const root = '/tmp/项目', hash = 'AB'.repeat(32)
  const question = `候选及 SHA-256：\n1. [首张](courses/task/working/a.png) —\n${hash}\n2. ![第二张](<courses/task/working/有 空格.jpg>) SHA-256：\`${hash}\`\n3. \`courses/task/working/第三.webp\`；校验值：${hash}`
  const images = reviewMediaFromQuestion(root, question + '\n' + question)
  assert.deepEqual(images.map(image => image.path), ['courses/task/working/a.png', 'courses/task/working/有 空格.jpg', 'courses/task/working/第三.webp'])
  assert(images.every(image => image.hash === hash.toLowerCase() && image.fromConversation))
  assert.equal(images[1].name, '有 空格.jpg')
  assert.equal(reviewMediaFromQuestion(root, `[a](courses/%E5%9B%BE.png) — ${hash}`)[0].name, '图.png')
})

test('image preview never guesses a hash from a different file, remote link, internal path or prose', () => {
  const root = '/tmp/项目', hash = 'ab'.repeat(32)
  for (const question of [
    `[a](../a.png) — ${hash}`, `[a](/tmp/别的项目/a.png) — ${hash}`,
    `[a](https://example.test/a.png) — ${hash}`, `[a](.wtt-workbench/a.png) — ${hash}`,
    `[a](%2e%2e/a.png) — ${hash}`, `[a](courses/a.svg) — ${hash}`, '[a](courses/a.png)',
    `[a](courses/a.png)\n[b](courses/b.md) — ${hash}`, `[a](courses/a.png) 请对比后使用 ${hash}`,
    `[a](courses/a.png) — ${hash}0`, `[a](courses/a.png) — \`${hash}0\``,
  ]) assert.deepEqual(reviewMediaFromQuestion(root, question), [], question)
  assert.deepEqual(reviewMediaFromQuestion(root, null), [])
  const many = Array.from({ length: 30 }, (_, index) => `[${index}](courses/${index}.gif) — ${hash}`).join('\n')
  assert.equal(reviewMediaFromQuestion(root, many).length, 24)
})

test('candidate videos need a matching project path and checksum', () => {
  const root = '/tmp/项目', hash = 'ab'.repeat(32)
  const question = [
    `[初剪](working/初剪%20V1.MP4) — SHA-256: ${hash}`,
    `[候选](working/final.webm) — ${hash}`,
    `[封面](working/cover.png) — ${hash}`,
    `[外部](https://example.test/file.mp4) — ${hash}`,
    `[内部](./.wtt-workbench/private.webm) — ${hash}`,
    '[未验证](working/other.mp4)',
  ].join('\n')
  assert.deepEqual(reviewMediaFromQuestion(root, question).map(({ name, kind }) => [name, kind]),
    [['初剪 V1.MP4', 'video'], ['final.webm', 'video'], ['cover.png', 'image']])
})

test('plain-text media rows with a SHA-256 work beside Markdown without guessing adjacent files', () => {
  const root = '/tmp/项目', hash = 'ab'.repeat(32), imageHash = 'cd'.repeat(32)
  const question = [
    '请审阅样片：',
    `视频： courses/task/working/开场 v1.mp4 — SHA-256: ${hash}`,
    `四帧拼图： courses/task/working/四帧拼图.jpg — SHA-256:\n${imageHash}`,
    `[候选](working/final.webm) — ${hash}`,
    `视频： https://example.test/outside.mp4 — SHA-256: ${hash}`,
    `视频： ../outside.mp4 — SHA-256: ${hash}`,
    `视频： ./.wtt-workbench/private.mp4 — SHA-256: ${hash}`,
    '视频： working/missing.mp4',
    `拼图： working/other.png — SHA-256: ${imageHash}0`,
    `视频： working/another.mp4 校验值：${hash.slice(1)}`,
  ].join('\n')
  assert.deepEqual(reviewMediaFromQuestion(root, question).map(({ path, kind, hash }) => [path, kind, hash]), [
    ['courses/task/working/开场 v1.mp4', 'video', hash],
    ['courses/task/working/四帧拼图.jpg', 'image', imageHash],
    ['working/final.webm', 'video', hash],
  ])
})

test('中文说明、行内路径和括号内指纹均保留原任务媒体，不把说明当成目录', () => {
  const hash = 'ad'.repeat(32), base = 'courses/abc-123/tasks/task-1/working'
  const rows = [
    `剪辑已完成。样片：${base}/预览.mp4 — SHA-256: ${hash}（12 秒）`,
    `角色图（第一版）${base}/预览.png — SHA-256: ${hash}`,
    `请看 working/拼图.jpg（四帧拼图，SHA-256: ${hash}）再选。`,
    `视频（竖版 / 字幕）：${base}/视频.mp4 — SHA-256: ${hash}`,
    `请检查 working/封面.webp — SHA-256: ${hash}`,
  ]
  assert.deepEqual(reviewMediaFromQuestion('/project', rows.join('\n')).map(m => m.path),
    [base+'/预览.mp4', base+'/预览.png', 'working/拼图.jpg', base+'/视频.mp4', 'working/封面.webp'])
  for (const prefix of ['https://host/', '../', '.wtt-workbench/', '/other/', 'file:///']) {
    assert.deepEqual(reviewMediaFromQuestion('/project', `视频：${prefix}${base}/test.mp4 — SHA-256: ${hash}`), [])
  }
  assert.deepEqual(reviewMediaFromQuestion('/project', `请看 working/a.jpg（working/b.png，SHA-256: ${hash}）`).filter(m=>m.path==='working/a.jpg'), [])
})

test('task reviews include candidates in detail and option descriptions without pairing hashes across fields or questions', () => {
  const root = '/tmp/项目', hash = 'ab'.repeat(32)
  const images = reviewMediaFromInteraction(root, { questions: [
    { question: `对比 [原始](courses/base.png) — ${hash}`, detail: `[候选](courses/candidate.png) SHA256=${hash}`,
      options: [{ label: '第二张', description: `[对照](courses/option.jpg) — ${hash}` }, { label: '保留', description: `[重复](courses/base.png) — ${hash}` }] },
    { question: '[不能猜](courses/no-hash.png)', detail: hash },
    { question: hash },
  ] })
  assert.deepEqual(images.map(image => image.path), ['courses/base.png', 'courses/candidate.png', 'courses/option.jpg'])
  assert.deepEqual(reviewMediaFromInteraction(root, null), [])
})

test('card chat uses the open native question and rejects sources from a previous call or another question', () => {
  const root = '/tmp/项目', hash = 'ab'.repeat(32), key = 'question:session-a:call-1'
  const text = '确认四帧拼图？'
  const request = { key, questions: [
    { question: text, options: [{ description: `[四帧拼图](working/grid.png) — SHA-256: ${hash}` }] },
    { question: text, detail: `[另一个问题](working/other.png) — ${hash}` },
  ] }
  const active = { callKey: key, questionId: `question-${key}-0`, text }
  assert.deepEqual(reviewMediaForActiveQuestion(root, active, request).map(img => img.name), ['grid.png'])
  assert.deepEqual(reviewMediaForActiveQuestion(root, { ...active, questionId: `question-${key}-1` }, request).map(img => img.name), ['other.png'])
  assert.deepEqual(reviewMediaForActiveQuestion(root, active, { ...request, key: 'question:session-a:old-call' }), [])
  assert.deepEqual(reviewMediaForActiveQuestion(root, { ...active, text: '先定风格' }, request), [])
  const legacy = { questionId: 'legacy-heading', text: `[待审图](working/legacy.png) — ${hash}` }
  assert.deepEqual(reviewMediaForActiveQuestion(root, legacy).map(img => img.name), ['legacy.png'])
})

test('对话内按顺序显示所有试听与其他媒体，已核验版本优先，不将无校验值的链接当成审核版本', () => {
  const root = '/tmp/项目', hash = '2d'.repeat(32)
  const text = [
    '语音：working/音色 A.wav',
    '[试听 B](working/音色%20B(1).mp3 "普通话")',
    '（working/样片.mp4）',
    '![封面](file:///tmp/项目/封面.png)',
    '`working/music.m4a`',
    'working/music.m4a — SHA256: '+hash,
    '音频：https://cdn.example/voice.ogg?token=a%2Fb&v=1（点击试听）',
    '[试听](https://cdn.example/listen?id=4)',
    '[网页](https://cdn.example/help)',
  ].join('\n')
  const items = reviewMediaFromQuestion(root,text,true)
  assert.deepEqual(items.map(x => x.path), ['working/音色 A.wav','working/音色 B(1).mp3','working/样片.mp4','封面.png','working/music.m4a','https://cdn.example/voice.ogg?token=a%2Fb&v=1','https://cdn.example/listen?id=4'])
  assert.deepEqual(items.map(x=>x.kind),['audio','audio','video','image','audio','audio','audio'])
  assert.equal(items[4].hash,hash)
  assert.equal(items.filter(item=>item.external).length,2)
  assert.equal(reviewMediaFromQuestion(root,Array.from({length:30},(_,i)=>`working/${i}.mp3`).join('\n'),true).length,30)
})

test('对话内不将无效校验值降级为普通链接，不读取私有目录和越界路径', () => {
  for (const text of ['[试听](working/demo.wav) SHA-256: bad', 'working/a.mp3 — SHA256: ' + 'e'.repeat(65),
    '[/](file:///outside/a.wav)', 'file:///outside/a.mp3', '![私有](.wtt-workbench/result.png)',
    '试听：../外部 音频.mp3','[试听](%2e%2e%2faudio.mp3)','https://name:password@example.test/a.wav',
    '[打开](javascript:bad.mp3)','[网页](https://example.test/post?q=working/a.mp3)']) {
    assert.deepEqual(reviewMediaFromQuestion('/tmp/项目',text,true),[],text)
  }
})

test('原生消息渲染时外部图片先显示链接，保留原会话、附件和代码示例', () => {
  const text = '![样片](https://cdn.example/show.png) · `![代码](https://cdn.example/a.png)`'
  const node = { kind:'assistant-step', data:{status:'running',blocks:[{kind:'text',text},{kind:'image',attachment:{}}]} }
  const display = conversationDisplayNode(node)
  assert.equal(display.data.blocks[0].text,text.slice(1))
  assert.equal(display.data.blocks[1],node.data.blocks[1])
  assert.equal(node.data.blocks[0].text,text)
  assert.equal(conversationDisplayNode(display),display)
  const local = {kind:'assistant-step',data:{blocks:[{kind:'text',text:'![图](working/样张.png)'}]}}
  assert.equal(conversationDisplayNode(local).data.blocks[0].text,'[图](working/样张.png)')
})
