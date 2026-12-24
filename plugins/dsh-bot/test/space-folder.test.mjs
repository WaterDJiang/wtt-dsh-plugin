import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { mkdtempSync, mkdirSync, rmSync, readdirSync, realpathSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { spaces } from '../src/spaces.mjs'

function setup(t) {
  const db = new DatabaseSync(':memory:')
  const parent = realpathSync(mkdtempSync(join(tmpdir(), 'wtt 工作区 ')))
  t.after(() => {
    db.close()
    rmSync(parent, { recursive: true })
  })
  const projects = []
  const bindings = { a: { revision: 1 }, b: { revision: 1, readOnly: true } }
  const settings = {
    binding: (id) => bindings[id],
    bind: (id, data, signal, extra) => (bindings[id] = { ...extra, revision: data.revision + 1 }),
  }
  const canvas = {
    projects: () => projects,
    registerSpaceAt(parent, name) {
      const path = join(parent, name)
      mkdirSync(path)
      return this.registerSpace({ path })
    },
    registerSpace: ({ path }) => {
      projects.push({ id: 'P', name: '中文 项目', path })
      return 'P'
    },
    canvases: () => [],
  }
  const { select } = spaces(db, { find: () => canvas, get: () => canvas }, settings, {
    workspace: () => 'W',
  })
  const create = (patch = {}, id = 'a') =>
    select(
      'W',
      id,
      {
        confirmed: true,
        revision: 1,
        create: '中文 项目',
        parent,
        ...patch,
      },
      new AbortController().signal,
    )
  return { create, projects, parent, canvas, bindings }
}

test('更改位置仅在确认后创建一级子目录并切换当前会话', async (t) => {
  const { create, projects, parent, bindings } = setup(t)
  const result = await create()
  assert.equal(result.projectId, 'P')
  assert.deepEqual(readdirSync(parent), ['中文 项目'])
  assert.equal(projects[0].path, join(parent, '中文 项目'))
  assert.deepEqual(bindings.b, { revision: 1, readOnly: true })
  await assert.rejects(create(), /已更新/)
  assert.equal(projects.length, 1)
})
test('只读、未确认、过期时不创建也不登记', async (t) => {
  const { create, projects, parent } = setup(t)
  await assert.rejects(create({}, 'b'), /确认/)
  await assert.rejects(create({ confirmed: false }), /确认/)
  await assert.rejects(create({ revision: 0 }), /已更新/)
  assert.deepEqual(readdirSync(parent), [])
  assert.equal(projects.length, 0)
})
