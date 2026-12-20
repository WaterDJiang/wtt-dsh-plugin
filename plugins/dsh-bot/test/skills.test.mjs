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
  assert.match((await use('设计测试课程评审方案')).text, /独立指令/)
  assert.match((await use('请使用 $dupe')).text, /优先取宿主/)
  assert.doesNotMatch((await use('请使用 $dupe')).text, /不应选中/)
  await create('review', '已撤销', 'user-invocable: false')
  const disabled = await use('请使用 $review')
  assert.deepEqual(disabled.skipped, ['review'])
  assert.doesNotMatch(disabled.text, /已撤销/)
})
