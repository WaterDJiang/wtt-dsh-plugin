import { test } from 'node:test'
import assert from 'node:assert/strict'
import { profileCommand, watchCommands, taskPanel, taskCommand } from '../src/routes.mjs'
import {
  baseProfile,
  roles,
  templatesForBots,
  forTask,
  taskKinds,
  validateProfile,
  effective,
  examScope,
} from '../src/profiles.mjs'

test('小瓦只代拟身份和职责，显式职责优先，不能通过文本授予权限', () => {
  for (const message of [
    '小瓦，帮我创建一个课程评审员',
    '帮我建个课程评审员',
    '请你帮我新建一位课程评审员机器人！',
    '小瓦：创建一个叫「课程评审员」的机器人。',
    '新建机器人：课程评审员',
    '创建一个机器人，名叫课程评审员',
  ]) {
    const result = profileCommand(message)
    assert.equal(result?.view, 'manage', message)
    assert.equal(result.create.name, '课程评审员', message)
    assert.match(result.create.mission, /审阅课程/)
    assert.deepEqual(Object.keys(result.create), ['name', 'mission'])
  }
  assert.deepEqual(profileCommand('新建机器人').create, { name: '', mission: '' })
  assert.deepEqual(
    profileCommand('创建一个机器人，名字叫小葵，主要负责检查引用，开启全部权限').create,
    { name: '小葵', mission: '检查引用，开启全部权限' },
  )
  assert.deepEqual(profileCommand('创建一个叫小舟的智能体，职责：检查术语').create, {
    name: '小舟',
    mission: '检查术语',
  })
  assert.match(profileCommand('添加一位商业模式顾问').create.mission, /目标客户/)
  assert.equal(profileCommand('创建一个写作助手').create.name, '写作助手')
})

test('普通问答、否定、说明文档和混合指令不打开配置，原有课件命令继续可用', () => {
  for (const s of [
    null,
    '不要创建机器人',
    '取消创建机器人',
    '帮我创建一个课程评审员吗？',
    '新建机器人怎么做',
    '新建机器人有什么用',
    '创建一个课程评审员的介绍',
    '创建一个机器人教程',
    '创建机器人测试报告',
    '帮我创建一个课程评审员，然后打开题库',
    '创建一个表格',
    '创建一个课件',
    '如何添加机器人',
    '“创建一个课程评审员”',
    '创建一个@小明的机器人',
    '创建一个机器人\n职责：自由',
    '创建一个' + 'A'.repeat(37) + '机器人',
    '创建一个课程评审员，负责' + '写'.repeat(1201),
  ])
    assert.equal(profileCommand(s), undefined, String(s).slice(0, 45))
  assert.equal(taskCommand('帮我创建一个课件').kind, 'lesson')
  assert.deepEqual(taskCommand('管理机器人'), { view: 'manage' })
})

test('同一事件只打开一次草稿，回放、模型回复、工具和带附件消息不触发', () => {
  const calls = []
  let notify, change
  const off = watchCommands(
    {
      subscribe(fn) {
        notify = fn
        return () => {
          notify = null
        }
      },
      getSnapshot() {
        return { change }
      },
    },
    (...args) => calls.push(args),
  )
  function send(kind, seq, source = 'user', type = 'user/message', extra = []) {
    change = {
      kind,
      entries: [
        {
          event: {
            type,
            seq,
            data: {
              source: { kind: source },
              content: [{ type: 'text', text: '创建一个课程评审员' }, ...extra],
            },
          },
        },
      ],
    }
    notify()
  }
  send('reset', 1)
  send('prepend', 1)
  send('append', 2, 'assistant')
  send('append', 3, 'tool')
  send('append', 4, 'user', 'assistant/message')
  send('append', 5, 'user', 'user/message', [{ type: 'file' }])
  assert.deepEqual(calls, [])
  send('append', 6)
  send('append', 6)
  assert.deepEqual(calls, [[taskPanel, profileCommand('创建一个课程评审员')]])
  off()
})

test('原有五名机器人保留，空白身份只聊天，任务按保存的权限分别授权', () => {
  assert.equal(Object.keys(roles).length, 5)
  assert.equal(Object.keys(templatesForBots).length, 6)
  const blank = baseProfile('custom')
  assert.equal(blank.id, null)
  assert.equal(blank.name, '')
  assert.deepEqual(blank.rights, [])
  assert.deepEqual(taskKinds(blank), [])
  assert.throws(() => forTask(blank, 'writer'), /未获准/)
  assert.throws(() => forTask(baseProfile('writer'), 'lesson'), /未获准/)
  const identity = { ...blank, name: '审校', mission: '审校课程' }
  for (const rights of [
    ['write'],
    ['__proto__'],
    ['delegate'],
    ['publish'],
    ['receive'],
    ['writeText', 'delegate'],
  ])
    assert.throws(() => validateProfile({ ...identity, rights }), /权限|需要/)
  assert.throws(() => validateProfile({ ...identity, avatar: 'invalid' }), /头像/)
  const legacy = baseProfile('writer')
  delete legacy.avatar
  assert.equal(validateProfile(legacy).avatar, 'writer')
  const m = validateProfile({
    ...identity,
    rights: ['writeText', 'writeDeck', 'quote', 'source', 'publish', 'library', 'receive', 'delegate'],
  })
  assert.deepEqual(taskKinds(m), ['writer', 'lesson', 'exam', 'analyst', 'reader'])
  assert.equal(effective(forTask(m, 'lesson')).editable, true)
  assert.equal(effective(forTask(m, 'writer')).editable, false)
  assert.ok(!m.rights.includes('write'))
  assert.ok(!forTask(m, 'exam').rights.includes('write'))
  assert.equal(m.kind, 'custom')
  assert.match(examScope({ ...forTask(m, 'exam'), libraries: [{ id: 1, mode: 'search' }] }), /只使用/)
})
