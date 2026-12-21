import test from 'node:test'
import assert from 'node:assert/strict'
import { route, watchCommands, deliveryIntent, projectCandidate } from '../src/routes.mjs'

test('明确的中文指令打开对应面板', () => {
  for (const [text, key] of [
    ['小瓦，帮我打开画布。', 'creation-workbench'],
    ['帮我做一份课件', 'creation-workbench'],
    ['看股票', 'wanalysis'],
    ['请打开股票分析', 'wanalysis'],
    ['进入题库', 'course-exam'],
    ['打开右侧的记忆知识库', 'knowledge'],
  ])
    assert.equal(route(text), 'wtt-' + key)
})

test('否定、引用、歧义、多意图不触发', () => {
  for (const text of [
    '别打开画布',
    '“看股票”',
    '题库',
    '打开股票吗？',
    '打开题库，再打开股票',
    '查资料',
    '打开画布\n然后出题',
  ])
    assert.equal(route(text), undefined)
})

test('忽略回放、重复、助手和附件，支持取消订阅', () => {
  let change, listener
  const outputs = []
  const stop = watchCommands(
    {
      subscribe(fn) {
        listener = fn
        return () => {
          listener = null
        }
      },
      getSnapshot: () => ({ change }),
    },
    (key) => outputs.push(key),
  )
  function send(kind, seq, source = 'user', blocks = []) {
    change = {
      kind,
      entries: [
        {
          event: {
            type: 'user/message',
            seq,
            data: {
              source: { kind: source },
              content: [{ type: 'text', text: '打开题库' }, ...blocks],
            },
          },
        },
      ],
    }
    listener()
  }
  send('reset', 10)
  send('append', 11, 'assistant')
  send('append', 12, 'user', [{ type: 'file' }])
  send('append', 13)
  send('append', 13)
  assert.deepEqual(outputs, ['wtt-course-exam'])
  stop()
  assert.equal(listener, null)
})

import { taskCommand } from '../src/routes.mjs'
test('会话只准备任务，拒绝否定与引用，提取目标、题数和页码', () => {
  assert.equal(taskCommand('小瓦，帮我做一份3页的培训课件').pageCount, 3)
  assert.equal(taskCommand('请根据手册写一篇文章').kind, 'writer')
  assert.equal(taskCommand('看看我的自选股切周线').period, 'weekly')
  assert.equal(taskCommand('按这版出 10 道题').adopt, true)
  assert.equal(taskCommand('用我确认的这一版出 10 道题').count, 10)
  assert.equal(taskCommand('帮我把访谈做成课件').kind, 'lesson')
  assert.equal(taskCommand('看看我的自选股，切到周线').goal, '')
  assert.equal(taskCommand('第3页这个案例出自哪里？').page, 3)
  assert.equal(taskCommand('管理机器人').view, 'manage')
  assert.equal(taskCommand('小瓦，帮我创作一个故事').kind, 'writer')
  assert.equal(taskCommand('帮我起草一封邮件').kind, 'writer')
  assert.equal(taskCommand('看一下 000001').goal, '000001')
  assert.equal(taskCommand('看看平安银行的行情').goal, '平安银行')
  assert.equal(taskCommand('别看股票000001'), undefined)
  assert.equal(taskCommand('看看我的日程'), undefined)
  assert.equal(taskCommand('查看今天的邮件'), undefined)
  assert.equal(taskCommand('看看股票'), undefined)
  assert.equal(taskCommand('不要生成课件'), undefined)
  assert.equal(taskCommand('“做课件”'), undefined)
  assert.equal(taskCommand('帮我做课件，再打开股票'), undefined)
})

test('工作区名称完整优先，普通导航、引述和多步请求不改工作区', async () => {
  const { spaceCommand } = await import('../src/routes.mjs')
  assert.equal(spaceCommand('当前在哪个工作区？').type, 'list')
  assert.equal(spaceCommand('新建一个工作区，叫培训项目').name, '培训项目')
  assert.equal(spaceCommand('在其他项目，写一篇文章').name, '其他项目')
  assert.equal(spaceCommand('在 AI 办公课程，做一份课件').name, 'AI 办公课程')
  assert.equal(spaceCommand('把刚才的内容保存到公众号项目').name, '公众号项目')
  assert.equal(spaceCommand('切换到股票研究').name, '股票研究')
  for (const text of [
    '别创建工作区',
    '切换到股票',
    '进入题库',
    '切换到画布',
    '“新建工作区，叫测试”',
    '切换到培训，然后删除原稿',
    '新建工作区 ../目录',
  ])
    assert.equal(spaceCommand(text), undefined)
})

test('多步交付识别页数、预览和明确的授权，给旧工作区选项与单步让路', () => {
  for (const [pages, n] of [
    ['三', 3],
    ['十', 10],
    ['十六', 16],
    ['十二', 12],
    ['8', 8],
  ]) {
    const r = deliveryIntent('先定主题，再写大纲，最后做' + pages + '页PPT，不用每步确认。')
    assert.equal(r.pageCount, n)
    assert.equal(r.preview, false)
    assert.deepEqual(r.stages, ['选题', '大纲'])
  }
  assert.equal(deliveryIntent('帮我先选题、再列大纲、最后写一篇文章，先给我预览。').preview, true)
  assert.equal(deliveryIntent('用培训项目，制作一份课件，先写大纲再做PPT'), undefined)
  assert.equal(deliveryIntent('帮我创建一个从选题到大纲再做PPT的机器人'), undefined)
})
test('课件与出题保留顺序和数量，否定、咨询、外发、特殊格式不误派', () => {
  const intent = deliveryIntent('先选题，再做大纲，最后制作 6 页 PPT，然后出 10 道题')
  assert.deepEqual(intent.stages, ['选题', '大纲'])
  assert.equal(intent.questions, 10)
  assert.equal(intent.pageCount, 6)
  assert.equal(deliveryIntent('查知识库，按手册做六页课件，再按课件出五道题').questions, 5)
  assert.equal(deliveryIntent('用本周行情写一份周报').market, true)
  for (const text of [
    '怎么先选题，再做课件，再出3道题',
    '不要做课件再出题',
    '查知识库，做3页课件再出题并发布',
    '先写大纲，再用 claude-slides 做 PPT',
    '先写大纲，再做网页课件',
    '查知识库按手册做课件，再出5道题并发给甲方',
    '根据手册制作 5 页入职课件',
  ])
    assert.equal(deliveryIntent(text), undefined, text)
})

test('文字委托保留嵌入的教学问题，避开咨询、否定、程序、费用、外发和点名', () => {
  for (const text of [
    '请帮我写脚本',
    '用合适的技能做一条搞笑反转短剧',
    '@小小瓦 写剧本并拆分镜',
    '帮我写一条讲师脚本，主题是怎么写提示词。',
    '先写文章大纲，再生成成稿',
  ])
    assert.ok(projectCandidate(text), text)
  for (const text of [
    '咨询',
    '怎么写视频脚本',
    '请问能不能做分镜',
    '接着列检查清单',
    '请接着列出检查清单',
    '再写一份清单',
    '然后帮我整理笔记',
    '不要写脚本',
    '帮我写 Python 脚本',
    '请写分镜再付费生成',
    '帮我写脚本发给客户',
    '@编剧 帮我写脚本',
    '帮我制作课件和脚本',
    '/tool 写脚本',
  ])
    assert.equal(projectCandidate(text), false, text)
})
