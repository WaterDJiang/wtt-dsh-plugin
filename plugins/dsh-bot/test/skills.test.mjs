import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdir, mkdtemp, symlink, writeFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { skillDirectory } from '../src/skills.mjs'

test('本机方法按显式名称或用途查找，去重、权限过滤和文件替换重新检查，不传目录路径', async (t) => {
  const home = await mkdtemp(join(tmpdir(), 'bot-skills-'))
  t.after(() => rm(home, { recursive: true, force: true }))
  const create = async (name, body, extra = '') => {
    const dir = join(home, '.codex', 'skills', name)
    await mkdir(dir, { recursive: true })
    await writeFile(
      join(dir, 'SKILL.md'),
      '---\nname: ' + name + '\ndescription: 设计测试课程评审方案\n' + extra + '\n---\n' + body,
    )
  }
  await create('review', '独立指令')
  await create('blocked', '私有正文', 'disable-model-invocation: true')
  await create('dupe', '不应选中')
  await symlink(join(home, '.codex', 'skills', 'review'), join(home, '.codex', 'skills', 'alias'))
  const item = {
    name: 'dupe',
    description: 'DSH',
    path: '/other/dupe/SKILL.md',
    invocation: { modelInvocable: true, userInvocable: true },
  }
  const registry = { list: () => [item], get: () => ({ ...item, content: '优先取宿主' }) }
  const skills = skillDirectory({ get: () => registry }, { defaults: () => ({ skills: [] }) }, home)
  const signal = new AbortController().signal
  const { items } = await skills.catalog('w', signal)
  assert.deepEqual(
    items.map((i) => i.name),
    ['dupe', 'review'],
  )
  assert.ok(!JSON.stringify(items).includes(home))
  const use = (text) => skills.instructions('w', {}, signal, text)
  assert.deepEqual((await use('角色就是课程评审方案的培训讲师')).used, [])
  assert.deepEqual((await use('角色是培训讲师 $review')).used, ['review'])
  assert.match((await use('设计测试课程评审方案')).text, /独立指令/)
  assert.match((await use('请使用 $dupe')).text, /优先取宿主/)
  assert.doesNotMatch((await use('请使用 $dupe')).text, /不应选中/)
  await create('review', '已撤销', 'user-invocable: false')
  const disabled = await use('请使用 $review')
  assert.deepEqual(disabled.skipped, ['review'])
  assert.doesNotMatch(disabled.text, /已撤销/)
})

test('剧本任务不加载无关优先项，显式点名仍有效', async (t) => {
  const home = await mkdtemp(join(tmpdir(), 'group-skills-'))
  t.after(() => rm(home, { recursive: true, force: true }))
  for (const [name, description] of [
    ['draft-scenes', '短剧剧本和竖屏分镜'],
    ['review-data', '根据需求重新生成格式和资料'],
  ]) {
    const folder = join(home, '.codex', 'skills', name)
    await mkdir(folder, { recursive: true })
    await writeFile(
      join(folder, 'SKILL.md'),
      '---\nname: ' + name + '\ndescription: ' + description + '\n---\n方法',
    )
  }
  const service = skillDirectory(
    { get: () => null },
    { defaults: () => ({ skills: ['codex:review-data'] }) },
    home,
  )
  const goal = '请创作助手根据新需求重新生成剧本，竖屏格式。'
  const use = async (goal) =>
    (await service.instructions('w', null, new AbortController().signal, goal)).used
  assert.deepEqual(await use(goal), ['draft-scenes'])
  assert.equal((await use('$review-data ' + goal))[0], 'review-data')
})

test('按交付物选择，角色与输入材料不占用其他专业的技能槽位', async () => {
  const items = [
    ['class-design', '讲师授课用的课件分镜与课程脚本'],
    ['meeting', '根据会议纪要整理文件与记录脚本'],
    ['direction', '导演，创作分镜与镜头表'],
    ['custom-screenwriter', '为影视编剧提供剧本创作方法'],
    ['my-video-producer', '视频提示词与素材制作'],
    ['short-drama', '从剧本接手，协调编剧与导演，交付短剧'],
    ['layout', '导演的灯光预览，分镜设计辅助'],
    ['class-pptx-builder', '制作可编辑的幻灯片'],
    ['questions', '根据已有试题出题，支持单选与判断'],
    ['own-script', '短剧剧本与台词设计'],
    ['local-comments', '整理公众号文章的留言评论'],
    ['local-writing', '撰写公众号文章与短文'],
    ['my-legal', '合同审查'],
  ].map(([name, description]) => ({
    name,
    description,
    path: '/' + name + '/SKILL.md',
    content: '内容 ' + name,
    invocation: { userInvocable: true, modelInvocable: true },
  }))
  const registry = { list: () => items, get: (name) => items.find((i) => i.name === name) }
  const skills = skillDirectory({ get: () => registry }, { defaults: () => ({ skills: [] }) }, null)
  const signal = new AbortController().signal
  const select = async (q, bot = {}) => (await skills.instructions('a', bot, signal, q)).used
  const brief = '写十条竖屏短剧脚本，讲师和柴犬，小狗不能说话。'
  const picks = await select(brief)
  assert.equal(picks[0], 'custom-screenwriter')
  assert.ok(!picks.includes('class-design'))
  const sequel = await select('接着上次的剧本做分镜和视频提示词，不要生成视频。')
  assert.ok(
    sequel.includes('direction') &&
      sequel.includes('my-video-producer') &&
      !sequel.includes('custom-screenwriter'),
  )
  assert.equal((await select('帮我把大纲做成可编辑的 PPT 课件'))[0], 'class-pptx-builder')
  assert.deepEqual(await select('根据课件出十道单选题'), ['questions'])
  assert.deepEqual(await select('写一篇公众号文章'), ['local-writing'])
  assert.deepEqual(await select('写一个 Python 脚本整理文件'), [])
  assert.deepEqual(await select('根据资料做一次合同审查'), ['my-legal'])
  const { items: catalog } = await skills.catalog('a', signal)
  const bot = { skills: [catalog.find((i) => i.name === 'own-script').id] }
  assert.equal((await select(brief, bot))[0], 'own-script')
  assert.equal((await select('$class-design ' + brief, bot))[0], 'class-design')
  assert.deepEqual(await select('审核合同 $my-legal'), ['my-legal'])
})

test('整批短视频的脚本、分镜、视频提示词各选一项，局部反馈只取对应职责', async () => {
  const writer = 'wtt-video-screenwriter'
  const director = 'wtt-video-director'
  const producer = 'wtt-video-producer'
  const items = [
    [writer, ''],
    [director, '按编剧原稿设计分镜，供制作视频提示词使用'],
    [producer, '接收导演分镜并制作视频提示词'],
    ['my-author', '创作短剧剧本'],
    ['another-author', '专业编剧'],
    ['class-slides', '制作课件分镜和授课讲稿'],
    ['other', '讲师日常培训和短视频教学'],
  ].map(([name, description]) => ({
    name,
    description,
    path: '/' + name + '/SKILL.md',
    content: '方法 ' + name,
    invocation: { userInvocable: true, modelInvocable: true },
  }))
  const registry = { list: () => items, get: (name) => items.find((i) => i.name === name) }
  const skills = skillDirectory({ get: () => registry }, { defaults: () => ({ skills: [] }) }, null)
  const signal = new AbortController().signal
  const goal = '讲师日常培训，10 条短视频，每条包含脚本、分镜和视频提示词。保留原稿。'
  const spec = { owner: '小瓦', videoCount: 10 }
  const pick = (bot, field, text = goal, requiredSkill) =>
    skills.instructions('w', bot, signal, text, { ...spec, videoField: field, requiredSkill })
  assert.deepEqual((await pick({})).used, [writer, director, producer])
  const { items: catalog } = await skills.catalog('w', signal)
  const bot = {
    skills: catalog
      .filter((s) => ['my-author', 'another-author', 'other'].includes(s.name))
      .map((s) => s.id),
  }
  const batch = await pick(bot)
  assert.deepEqual(batch.used, ['another-author', director, producer])
  assert.doesNotMatch(batch.text, /方法 other|方法 my-author/)
  assert.deepEqual((await pick(bot, '视频提示词')).used, [producer])
  assert.deepEqual((await pick(bot, '分镜')).used, [director])
  assert.deepEqual((await pick({}, '脚本')).used, [writer])
  assert.deepEqual((await pick(bot, '脚本', '$' + writer + ' ' + goal)).used, [writer])
  assert.deepEqual((await pick({}, '视频提示词', '$other ' + goal)).used, ['other', producer])
  assert.ok((await skills.instructions('w', {}, signal, goal)).used.includes(writer))

  const required = catalog.find((s) => s.name === producer).id
  assert.deepEqual((await pick(bot, '视频提示词', goal, required)).used, [producer])
  await assert.rejects(pick(bot, '视频提示词', goal, 'codex:' + producer), /指定技能未能加载/)
  registry.get(producer).content = '大'.repeat(64001)
  const limited = await pick({})
  assert.deepEqual(limited.used, [writer, director])
  assert.deepEqual(limited.skipped, [producer])
  await assert.rejects(pick({}, '视频提示词', '$' + producer + ' ' + goal), /指定技能未能加载/)
  await assert.rejects(pick(bot, '视频提示词', goal, required), /指定技能未能加载/)
  registry.get(producer).invocation.modelInvocable = false
  assert.deepEqual((await pick(bot, '视频提示词')).used, [])
  await assert.rejects(pick(bot, '视频提示词', goal, required), /指定技能未能加载/)
  assert.deepEqual(
    (await skills.instructions('w', {}, signal, '写个 Python 脚本处理短视频')).used,
    [],
  )
})

test('纯问候无需加载技能目录，取消仍生效', async () => {
  let calls = 0
  const service = skillDirectory({ get: () => ({ list: () => (calls++, []) }) }, {}, null)
  const abort = new AbortController()
  const run = () => service.instructions('a', { skills: [] }, abort.signal, '你好！')
  assert.deepEqual((await run()).used, [])
  assert.equal(calls, 0)
  abort.abort()
  await assert.rejects(run(), { name: 'AbortError' })
})
