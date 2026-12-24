import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  delegatedConsultation,
  delegatedText,
  feedbackTurn,
  topicReply,
  reviseText,
  previewRequested,
} from '../src/delegation.mjs'
import { groupIntent } from '../src/group-work.mjs'
import { deliveryIntent } from '../src/routes.mjs'

const group = (text) => groupIntent(text, { tagged: [] }, delegatedText)
test('明确委托中嵌入教学话题不误判为咨询，原文完整交给主会话与群聊', () => {
  for (const text of [
    '帮我做一份60分钟的AI培训课程大纲，给一线主管讲如何做好周报。',
    '帮我做一份《如何做好周报》的培训大纲',
    '写一份销售培训大纲，主题是如何做好客户跟进',
  ]) {
    assert.equal(delegatedConsultation(text), false, text)
    assert.equal(delegatedText(text)?.delegation.type, 'outline', text)
    assert.equal(group(text)?.chain?.goal, text)
  }
  for (const text of ['如何做好周报的培训大纲', '请问如何做大纲', '给我讲讲如何制作课件大纲']) {
    assert.equal(delegatedConsultation(text), true, text)
    assert.equal(delegatedText(text), undefined)
    assert.equal(group(text), undefined)
  }
})
const original = {
  kind: 'writer',
  id: 'job',
  botId: 'writer',
  botRevision: 1,
  goal: '写 AI 课程大纲',
  draft: { title: '大纲', markdown: '原稿' },
  delegation: { type: 'outline' },
}

test('普通寒暄、赞扬、咨询和聊天结束，不成为委托、修订或待办主题', () => {
  for (const text of [
    '太好了，辛苦了',
    '没有问题，谢谢',
    '没有别的了',
    '怎么做大纲',
    '给我讲讲大纲',
    '给我讲讲 AI 课程大纲',
    '我想知道',
    '我想讨论',
    '我想知道如何做一份培训大纲',
    '我想讨论下大纲结构',
    '今天先到这里',
    '想听听你的看法',
    '这个问题怎么解决',
    '请问你能不能做课件',
    '小瓦，给我说说做大纲的思路',
    '太好了，先到这里',
    '现在先不做大纲了',
    '暂停，先别生成PPT',
  ]) {
    assert.equal(delegatedConsultation(text), true, text)
    assert.equal(delegatedText(text), undefined, text)
    assert.equal(group(text), undefined, text)
    assert.equal(feedbackTurn(text), false, text)
    assert.equal(topicReply(text), false, text)
    assert.equal(reviseText(original, text), undefined, text)
  }
})

test('改设置、转话题、纯偏好、记忆和模糊响应不能自动接续上一份稿子', () => {
  for (const text of [
    '修改机器人的名字',
    '切换工作区',
    '修改模型配置',
    '请记住我喜欢案例开场',
    '以后每次先讲案例',
    '换个话题',
    '你自己定',
    '都行',
    '随便',
    '谢谢',
    '先不做',
    '哦',
    '想问一下',
    '这个呢',
    '明天再说',
    '好',
    '知道了',
    '确认',
    '继续',
    '…',
    'OK',
    '还没想好',
    '想想再说',
    '另写一份课程大纲',
  ]) {
    assert.equal(topicReply(text), false, text)
    assert.equal(feedbackTurn(text), false, text)
  }
  assert.equal(delegatedText('帮我修改机器人的名字'), undefined)
  assert.equal(delegatedText('做一份大纲').needsTopic, true)
  for (const text of [
    'AI',
    '主题是会议管理',
    'AI 培训，面向销售主管',
    '企业新人入职培训，90分钟',
  ]) {
    assert.equal(topicReply(text), true, text)
    assert.ok(!delegatedText('做一份大纲\n补充要求：' + text).needsTopic)
  }
})

test('明确修订关联上一版文稿，临时限制和长期偏好可以前后换序', () => {
  for (const text of [
    '这次缩到45分钟，以后每节先讲案例再讲原理',
    '以后每节先讲案例再讲原理，这次缩到45分钟',
    '纠正一下：受众不是老师，而是企业培训讲师',
    '太长了，压缩到一页',
    '不满意，重新写一版',
    '讲稿没有练习',
    '这次不用理论，换成实操',
  ]) {
    assert.equal(feedbackTurn(text), true, text)
    const next = reviseText(original, text)
    assert.equal(next.delegation.feedback, text)
    assert.equal(next.delegation.previous.id, original.id)
    assert.equal(reviseText({ ...original, kind: 'lesson' }, text), undefined)
  }
  assert.equal(reviseText(original, '缩到45分钟，别保存').preview, true)
  assert.equal(
    reviseText({ ...original, delegation: { type: 'outline', preview: true } }, '请再压缩一版')
      .preview,
    true,
  )
})

test('写入否定和确认条件只能给预览，主对话、群聊和大纲修改均保留边界', () => {
  for (const tail of [
    '我确认后再保存',
    '别保存',
    '无需保存',
    '不要在画布里保存',
    '先给我确认',
    '不要写入',
    '先别写入画布',
    '等我确认后再写入',
    '仅预览',
    '先给我看',
    '不要保存在画布上',
    '先给我看看',
  ]) {
    const text = '帮我做一份 AI 课程大纲，' + tail
    assert.equal(previewRequested(text), true, text)
    assert.equal(delegatedText(text)?.preview, true, text)
    assert.equal(group(text)?.chain?.preview, true, text)
  }
  assert.equal(previewRequested('请按已有权限交付，不需要我确认'), false)
  for (const text of [
    '帮我做课程大纲，先别生成',
    '做课程大纲，只讨论',
    '写一份课程大纲并发给客户',
    '做课程大纲，付费生成',
    '写课件，覆盖原稿',
    '做份大纲并上传',
    '做一份大纲，删除原稿再保存',
    '帮我做大纲，先买课，再付款',
    '请做课程大纲并修改权限',
  ]) {
    assert.equal(delegatedText(text), undefined, text)
    assert.equal(group(text), undefined, text)
  }
})

test('单独做课件使用课件类型，页数和仅交付大纲互不混淆，多步沿用原流程', () => {
  for (const [text, count] of [
    ['小瓦，做一份 AI 培训课件', 5],
    ['帮我做 8 页 PPT', 8],
    ['请给销售团队做十二页幻灯片', 12],
    ['做两页课件，我确认后再保存', 2],
    ['做二十页PPT', 20],
  ]) {
    const intent = delegatedText(text)
    assert.equal(intent?.kind, 'lesson', text)
    assert.equal(intent.pageCount, count, text)
    assert.equal(intent.delegation.type, 'chain')
    assert.deepEqual(intent.stages, [])
    assert.equal(group(text)?.chain?.kind, 'lesson', text)
  }
  for (const text of [
    '帮我做一份 AI 课件大纲',
    '只要大纲，不做PPT',
    '不用做PPT，只要AI培训大纲',
    '给我做一份 AI 课程大纲，不用生成课件',
    '用 wtt-course-eight-steps-dev 给我做 AI 课程大纲',
  ]) {
    assert.equal(delegatedText(text)?.delegation.type, 'outline', text)
    assert.equal(group(text)?.chain?.kind, 'writer', text)
  }
  const chain = '先列大纲，再制作5页PPT'
  assert.equal(delegatedText(chain), undefined)
  assert.deepEqual(group(chain).chain, deliveryIntent(chain))
  assert.equal(delegatedText('做 5 页课件，再出 8 道题'), undefined)
})
