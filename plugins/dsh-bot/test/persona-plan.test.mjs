import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fixture } from './jobs-fixture.mjs'

test('调度和分工仅获得做事偏好，成员提示、成果、预览权限不继承人格', async (t) => {
  const s = await fixture(t)
  const calls = []
  const prepare = s.host.llm.prepareCall
  s.host.llm.prepareCall = async (...args) => {
    const call = await prepare(...args)
    return {
      ...call,
      stream(options) {
        calls.push(options.system)
        return call.stream(options)
      },
    }
  }
  await s.api('saveDefaults', {
    revision: 0,
    skills: [],
    recall: false,
    persona: {
      intro: '专属助理',
      address: '我的私人称呼',
      teamwork: '先核查边界再分工',
      principles: '尽量减少重复劳动',
      style: '先说重点',
    },
  })
  await s.api('space.permission', { revision: 1, readOnly: true, confirmed: true })
  s.routing = 'chat'
  await s.send('请写一条小狗短剧剧本，放到画布', undefined, 'user', 'a', 1)
  const start = await s.send('先选题，再写大纲，最后制作3页PPT，面向新人讲会议技巧。')
  const job = await s.until(start)
  assert.deepEqual(
    s.calls.map((c) => c.task),
    ['wtt-orchestrate', 'wtt-plan', 'wtt-writer', 'wtt-writer', 'wtt-lesson'],
  )
  for (const [index, system] of calls.entries()) {
    assert.doesNotMatch(system, /专属助理|我的私人称呼|先说重点/)
    assert.equal(system.includes('先核查边界再分工'), index < 2)
    assert.equal(system.includes('尽量减少重复劳动'), index < 2)
  }
  assert.equal(s.count, 0)
  assert.doesNotMatch(JSON.stringify([job, s.calls]), /私人称呼|先核查边界再分工|尽量减少重复劳动/)
})
