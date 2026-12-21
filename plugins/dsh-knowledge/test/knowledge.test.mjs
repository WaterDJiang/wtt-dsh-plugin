import test from 'node:test'
import assert from 'node:assert/strict'
import {
  mkdir,
  mkdtemp,
  realpath,
  writeFile,
  readFile,
  rm,
  rename,
  symlink,
  readdir,
  unlink,
} from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { service, scopeFor, recall } from '../dist/host.mjs'
import { parseFile } from '../src/text.mjs'
async function fixture(t) {
  const home = await realpath(await mkdtemp(join(tmpdir(), 'wtt-kb-')))
  let api = service(home)
  t.after(async () => {
    await api.close()
    await rm(home, { recursive: true, force: true })
  })
  const call = (action, fields = {}, scope = 'one') =>
    api.call({ action, scope, ...fields })
  const search = (q, fields, scope) => call('search', { q, ...fields }, scope)
  const create = async (name, root, scope) =>
    (await call('create', { name, root }, scope)).id
  const upload = (lib, text, replace, filename = '指南.md') =>
    call('upload', {
      lib,
      filename,
      content: Buffer.from(text).toString('base64'),
      replace,
    })
  return {
    api,
    home,
    call,
    search,
    create,
    upload,
    restart: async () => {
      await api.close()
      api = service(home)
    },
  }
}
test('导入去重、替换校验、引用行号、重启与删除', async (t) => {
  const { call, search, create, upload, restart, home } = await fixture(t)
  const lib = await create('手册')
  const body = '---\ntitle: 课程资料\n---\n## 模块\n复习采用间隔重复'
  await upload(lib, body)
  assert.ok((await upload(lib, body)).unchanged)
  await assert.rejects(upload(lib, '同名资料'), /同名/)
  await assert.rejects(upload(lib, 'bad', null, '../a.md'), /文件名/)
  await restart()
  const [hit] = (await search('间隔重复')).hits
  assert.equal(hit.first, 4)
  assert.equal(hit.title, '课程资料')
  assert.equal((await call('preview', hit)).source, body)
  await upload(lib, '最新课程资料', hit.hash)
  assert.equal((await search('间隔重复')).hits.length, 0)
  await assert.rejects(call('preview', hit), /变更/)
  const [doc] = await call('list', { lib })
  await call('forgetFile', { lib, doc: doc.id, hash: doc.hash })
  assert.deepEqual(await readdir(join(home, 'raw', String(lib))), [])
  await call('remove', { lib })
  assert.equal((await call('status')).libraries.length, 0)
})
test('全局、项目、停用与错误编号隔离', async (t) => {
  const { call, search, create, upload } = await fixture(t)
  const lib = await create('专用')
  await upload(lib, '任务编号 WTT-90210 海蓝色手册')
  await call('remember', { body: '海蓝色标题页' }, '*')
  await call('remember', { body: '海蓝色目录' }, 'two')
  assert.equal(
    (await search('海蓝色', { combined: true }, 'two')).hits.length,
    0,
  )
  assert.equal((await search('海蓝色', { combined: true }, '*')).hits.length, 0)
  assert.equal((await search('海蓝色', { combined: true })).notes.length, 1)
  await assert.rejects(call('list', { lib }, 'two'), /范围/)
  assert.equal((await search('海蓝色', { auto: true })).hits.length, 0)
  await call('auto', { enabled: true })
  assert.equal((await search('海蓝色', { auto: true })).hits.length, 1)
  assert.deepEqual(
    await search('海蓝色 WTT-90211', { auto: true, combined: true }),
    { hits: [], notes: [] },
  )
  assert.equal((await search('海蓝色 WTT-9021', { auto: true })).hits.length, 0)
  await call('enabled', { lib, enabled: false })
  assert.equal((await search('海蓝色')).hits.length, 0)
})
test('记忆重复、编辑冲突、撤销', async (t) => {
  const { call, search } = await fixture(t)
  for (let i = 0; i < 2; i++) await call('remember', { body: '记录要求' })
  const { notes } = await call('status')
  assert.equal(notes.length, 1)
  const { id, body: previous } = notes[0]
  await call('remember', { id, previous, body: '调整后的规则' })
  await assert.rejects(call('remember', { id, previous, body: '旧版' }), /刷新/)
  await call('forget', { id }, 'two')
  assert.equal((await search('调整')).notes.length, 1)
  await call('forget', { id })
  assert.equal((await search('调整')).notes.length, 0)
})
test('Wiki 只读、断链、软链接、增量、移动与来源失效', async (t) => {
  const { home, call, search, create, upload } = await fixture(t)
  const root = join(home, 'demo'),
    entry = join(root, 'wiki/indexes/index.md')
  await mkdir(join(root, 'wiki/indexes'), { recursive: true })
  await mkdir(join(root, '知识点分类库'))
  await writeFile(entry, '[目录](样例.md) → 辅助.md\n[[失效]] [[外部]]')
  await writeFile(join(root, '样例.md'), '# 蓝色手册\n参考 [[资料|文件]]')
  await writeFile(join(root, '资料.md'), '附录')
  await writeFile(join(root, '辅助.md'), '图表')
  await writeFile(join(root, '知识点分类库/重要.md'), '知识点')
  await writeFile(join(root, '私人.md'), '不得读取')
  await symlink(join(root, '私人.md'), join(root, '外部.md'))
  const lib = await create('Wiki', root)
  const l = (await call('status')).libraries[0]
  assert.equal(l.count, 4)
  assert.ok(l.summary.missing.includes('失效'))
  assert.deepEqual((await search('蓝色')).hits[0].links, ['资料.md'])
  assert.equal((await search('不得读取')).hits.length, 0)
  await assert.rejects(upload(lib, '测试'), /只读/)
  assert.equal((await call('sync', { lib, background: true })).changed, 0)
  await writeFile(join(root, '样例.md'), '更新后内容')
  assert.equal((await search('蓝色')).hits.length, 0)
  assert.equal((await call('sync', { lib, background: true })).changed, 1)
  await rename(join(root, '样例.md'), join(root, '移动.md'))
  await writeFile(entry, '[[移动]]')
  assert.equal((await search('图表')).hits.length, 0)
  await call('sync', { lib })
  assert.equal((await search('更新后')).hits[0].path, '移动.md')
  await unlink(entry)
  assert.equal((await search('更新后')).hits.length, 0)
  await call('remove', { lib })
  assert.equal(await readFile(join(root, '移动.md'), 'utf8'), '更新后内容')
})
function pdf(text) {
  const stream = 'BT /F1 16 Tf 30 210 Td (' + text + ') Tj ET'
  const bodies = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 400 400] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    '<< /Length ' + stream.length + ' >>\nstream\n' + stream + '\nendstream',
  ]
  let doc = '%PDF-1.4\n',
    xref = 'xref\n0 6\n0000000000 65535 f \n'
  for (const [i, obj] of bodies.entries()) {
    xref += String(doc.length).padStart(10, '0') + ' 00000 n \n'
    doc += i + 1 + ' 0 obj\n' + obj + '\nendobj\n'
  }
  return Buffer.from(
    doc +
      xref +
      'trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n' +
      doc.length +
      '\n%%EOF',
  )
}
test('文本 PDF 标页码，空白 PDF 说明 OCR，拒绝二进制', async (t) => {
  const { upload, create, search } = await fixture(t)
  const lib = await create('素材')
  await upload(lib, pdf('Azure'), null, 'demo.pdf')
  assert.equal((await search('azure')).hits[0].page, 1)
  await assert.rejects(upload(lib, pdf(''), null, 'image.pdf'), /OCR/)
  await assert.rejects(parseFile('a.txt', Buffer.from('a\0b')), /二进制/)
})
const ctx = {
  get: (k) =>
    k === 'workspaceRegistry'
      ? {
          list: () => [
            { id: 'one', path: '/work' },
            { id: 'two', path: '/work/a' },
          ],
        }
      : undefined,
}
const agent = { session: { header: { cwd: '/work/a/sub' } } }
test('当前工作区与会话生命周期，超时、取消和过期结果', async () => {
  assert.equal(scopeFor(ctx, agent), 'two')
  assert.equal(scopeFor(ctx, { session: { header: { cwd: '/work2' } } }), null)
  const decision = { kind: 'enter', messages: [] },
    next = async () => decision
  const event = {
    agent,
    step: 1,
    messages: [
      {
        source: { kind: 'user' },
        content: [{ type: 'text', text: '蓝色手册' }],
      },
    ],
  }
  const result = { hits: [], notes: [{ body: '蓝色手册' }] }
  const api = {
    epoch: 1,
    call: async (p) => {
      assert.equal(p.scope, 'two')
      return result
    },
  }
  assert.match(
    (await recall(ctx, api, event, next)).messages[0].content[0].text,
    /蓝色手册/,
  )
  for (const extra of [{ step: 2 }, { signal: AbortSignal.abort() }])
    assert.equal(await recall(ctx, api, { ...event, ...extra }, next), decision)
  api.call = async () => {
    api.epoch++
    return result
  }
  assert.equal(await recall(ctx, api, event, next), decision)
  api.call = () => new Promise(() => {})
  const start = performance.now()
  assert.equal(await recall(ctx, api, event, next), decision)
  assert.ok(performance.now() - start < 200)
})
test('仅本项目显式开启后保存单行记忆', async (t) => {
  const { api, call } = await fixture(t)
  const chat = (text, kind = 'user') =>
    recall(
      ctx,
      api,
      {
        agent,
        step: 1,
        messages: [{ source: { kind }, content: [{ type: 'text', text }] }],
      },
      async () => ({ kind: 'enter', messages: [] }),
    )
  const count = async () => (await call('status', {}, 'two')).notes.length
  await chat('记住：海蓝色封面')
  assert.equal(await count(), 0)
  await call('capture', { enabled: true }, 'two')
  await chat('记住：海蓝色封面')
  await chat('记住：海蓝色封面')
  await chat('记住：全局要求')
  await chat('记住：临时要求')
  await chat('记住：密码内容')
  await chat('记住：工作台上下文', 'other')
  await chat('记住：文章\n多行')
  assert.equal(await count(), 1)
  await call('capture', { enabled: false }, 'two')
  await chat('记住：新的要求')
  assert.equal(await count(), 1)
  assert.equal((await call('status')).notes.length, 0)
})
test('单份库共享给两个项目，接收方只读，停用和撤销按范围即时生效', async (t) => {
  const { create, call, search, upload, restart } = await fixture(t)
  const lib = await create('共享手册')
  await upload(lib, '标题使用海盐蓝')
  await call('remember', { body: '海盐蓝私人偏好' })
  for (const target of ['*', 'one'])
    await assert.rejects(
      call('share', { lib, target, enabled: true }),
      /其他项目/,
    )
  for (const target of ['two', 'three'])
    await call('share', { lib, target, enabled: true })
  await restart()
  const two = await call('status', {}, 'two')
  assert.ok(two.libraries[0].shared)
  assert.deepEqual(two.libraries[0].recipients, [])
  assert.equal(two.notes.length, 0)
  const [d] = await call('list', { lib }, 'two')
  const address = { lib, path: d.path, hash: d.hash }
  assert.ok((await call('preview', address, 'two')).source.includes('海盐蓝'))
  for (const action of [
    'remove',
    'forgetFile',
    'share',
    'enabled',
    'sync',
    'relocate',
    'upload',
  ])
    await assert.rejects(call(action, { lib, target: 'three' }, 'two'), /范围/)
  assert.equal((await search('海盐蓝', {}, '*')).hits.length, 0)
  await call('enabled', { lib, enabled: false })
  await assert.rejects(call('preview', address, 'two'), /范围/)
  await call('enabled', { lib, enabled: true })
  await call('share', { lib, target: 'two', enabled: false })
  await assert.rejects(call('preview', address, 'two'), /范围/)
  assert.equal((await search('海盐蓝', {}, 'two')).hits.length, 0)
  assert.equal((await search('海盐蓝', {}, 'three')).hits.length, 1)
})
test('Wiki 迁移校验卡片哈希，失败保留原位置，移动后重新连接', async (t) => {
  const { home, create, call, search } = await fixture(t)
  const root = join(home, 'old'),
    next = join(home, 'new')
  await mkdir(root)
  await writeFile(join(root, 'index.md'), '[[手册]]')
  await writeFile(join(root, '手册.md'), '蓝莓布丁')
  const lib = await create('手册', root)
  await rename(root, next)
  assert.equal((await call('status')).libraries[0].offline, true)
  await writeFile(join(next, '手册.md'), '完全不同')
  await assert.rejects(call('relocate', { lib, root: next }), /不一致/)
  assert.equal((await call('status')).libraries[0].root, root)
  await writeFile(join(next, '手册.md'), '蓝莓布丁')
  assert.equal((await call('relocate', { lib, root: next })).moved, 1)
  assert.equal((await search('蓝莓布丁')).hits.length, 1)
})
test('PDF 重排字体绘制顺序，Office 引用转换页且原件仍可校验', async (t) => {
  const { pageText } = await import('../src/text.mjs')
  const item = (str, x, y, width) => ({
    str,
    transform: [10, 0, 0, 10, x, y],
    width,
    height: 10,
  })
  assert.equal(
    pageText([
      item('松林', 0, 40, 20),
      item('展厅', 20, 40, 20),
      item(' ', 40, 40, 120),
      item('莓布丁', 170, 40, 30),
      item('蓝', 160, 40, 10),
      item('次行', 0, 25, 20),
    ]),
    '松林展厅 蓝莓布丁\n次行',
  )
  const { call, create, search, home } = await fixture(t)
  const lib = await create('表格'),
    upload = {
      lib,
      filename: '样本.docx',
      content: Buffer.from('fixture').toString('base64'),
    }
  await assert.rejects(call('upload', upload), /转换/)
  await call('upload', { ...upload, converted: pdf('Apricot') })
  const [hit] = (await search('Apricot')).hits
  assert.equal(hit.page, 1)
  assert.equal((await call('preview', hit)).source.trim(), 'Apricot')
  await assert.rejects(
    call('upload', {
      ...upload,
      replace: hit.hash,
      content: 'bmV3',
      converted: pdf(''),
    }),
    /OCR/,
  )
  const dir = join(home, 'raw', String(lib))
  assert.equal((await readdir(dir)).length, 1)
  assert.equal((await search('Apricot')).hits.length, 1)
  await unlink(join(dir, (await readdir(dir))[0]))
  assert.equal((await search('Apricot')).hits.length, 0)
})
test('取消和超时不把迟到结果带进下一轮', async (t) => {
  const { api, create, upload, search } = await fixture(t)
  const lib = await create('任务')
  await upload(
    lib,
    Array.from(
      { length: 2000 },
      (_, i) => '## 编号 ' + i + '\n项目管理关键要点',
    ).join('\n'),
  )
  const controller = new AbortController()
  const pending = api.call(
    { action: 'search', scope: 'one', q: '项目管理' },
    controller.signal,
  )
  await new Promise((r) => setTimeout(r, 1))
  controller.abort()
  await assert.rejects(pending, /取消|aborted/)
  await assert.rejects(search('项目管理', { until: Date.now() - 1 }), /过期/)
  assert.equal((await search('项目管理')).hits.length, 1)
})
test('写入中进程退出后恢复未完成索引和文件清理，不丢已提交资料', async (t) => {
  const { spawnSync } = await import('node:child_process')
  const { DatabaseSync } = await import('node:sqlite')
  const { home, api, create, upload, restart, search, call } = await fixture(t)
  const lib = await create('原件')
  await upload(lib, '日出云海')
  const root = join(home, 'wiki')
  await mkdir(root)
  await writeFile(join(root, 'index.md'), '[[日落]]')
  await writeFile(join(root, '日落.md'), '日落山岗')
  const wiki = await create('连接', root)
  await api.close()
  const file = join(home, 'knowledge.sqlite')
  const blob = 'aaccc999-1111-2222-8888-bbffcc123456.txt'
  const stray = join(home, 'raw', String(lib), blob)
  const crash = spawnSync(process.execPath, [
    '--input-type=module',
    '-e',
    `
  import {DatabaseSync} from 'node:sqlite'
  import {writeFileSync} from 'node:fs'
  const [file,stray,blob,lib,wiki]=process.argv.slice(1)
  const db=new DatabaseSync(file)
  db.prepare('UPDATE libraries SET updated=0,summary=? WHERE id=?').run('{}',wiki)
  db.prepare('INSERT INTO file_queue(lib,blob) VALUES(?,?)').run(lib,blob)
  db.exec('BEGIN IMMEDIATE')
  writeFileSync(stray,'未完成副本')
  db.exec('DELETE FROM docs')
  process.exit(70)
 `,
    file,
    stray,
    blob,
    String(lib),
    String(wiki),
  ])
  assert.equal(crash.status, 70)
  await restart()
  assert.equal((await search('日出云海')).hits.length, 1)
  assert.equal((await search('日落山岗')).hits.length, 1)
  assert.equal((await call('list', { lib: wiki })).length, 1)
  await assert.rejects(readFile(stray), /ENOENT/)
  const db = new DatabaseSync(file, { readOnly: true })
  try {
    assert.equal(
      db.prepare('PRAGMA integrity_check').get().integrity_check,
      'ok',
    )
    assert.equal(db.prepare('SELECT count(*) AS n FROM file_queue').get().n, 0)
  } finally {
    db.close()
  }
})

test('分页浏览、编辑删除与旧版记忆迁移，索引不跨项目', async (t) => {
  const { api, call, home, restart, search } = await fixture(t)
  const { DatabaseSync } = await import('node:sqlite')
  await api.ready
  await api.close()
  const db = new DatabaseSync(join(home, 'knowledge.sqlite'))
  db.exec('DROP TABLE note_fts;PRAGMA user_version=1')
  const insert = db.prepare(
    'INSERT INTO notes(scope,body,updated) VALUES(?,?,?)',
  )
  for (let i = 0; i < 125; i++)
    insert.run('one', '颜色编号 AUR-' + (41000 + i), i)
  insert.run('two', '颜色编号 AUR-42000', 0)
  db.close()
  await restart()
  const a = await call('status')
  const b = await call('status', { noteOffset: 100 })
  assert.equal(a.noteCount, 125)
  assert.equal(a.notes.length, 100)
  assert.equal(b.notes.length, 25)
  assert.equal(new Set([...a.notes, ...b.notes].map((n) => n.id)).size, 125)
  assert.equal((await search('颜色编号 AUR-42000')).notes.length, 0)
  const [n] = (await search('颜色编号 AUR-41000')).notes
  assert.ok(n)
  await call('remember', { id: n.id, previous: n.body, body: '雾凇松林' })
  assert.equal((await search('颜色编号 AUR-41000')).notes.length, 0)
  assert.equal((await search('雾凇松林')).notes[0].id, n.id)
  await call('forget', { id: n.id })
  await restart()
  assert.equal((await search('雾凇松林')).notes.length, 0)
})
test('受损副本不参与检索，重新导入可修复', async (t) => {
  const { home, create, upload, search } = await fixture(t)
  const lib = await create('修复')
  await upload(lib, '山茶花园')
  const [hit] = (await search('山茶花园')).hits
  const dir = join(home, 'raw', String(lib))
  const path = join(dir, (await readdir(dir))[0])
  await writeFile(path, '雨后晴天')
  assert.equal((await search('山茶花园')).hits.length, 0)
  await upload(lib, '山茶花园', hit.hash)
  assert.equal((await search('山茶花园')).hits.length, 1)
  assert.equal((await readdir(dir)).length, 1)
})
test('允许从 indexes 上级连接并解析带扩展名的双链别名', async (t) => {
  const { home, create, search } = await fixture(t)
  const root = join(home, '手册')
  await mkdir(join(root, 'indexes'), { recursive: true })
  await mkdir(join(root, '目录'))
  await writeFile(
    join(root, 'indexes/index.md'),
    '[[步骤.md|开始]] [[../步骤.md]]',
  )
  await writeFile(join(root, '目录/步骤.md'), '杏仁拿铁')
  await create('手册', root)
  assert.equal((await search('杏仁拿铁')).hits[0].path, '目录/步骤.md')
})
test('常用词超过一页时保留早期精确匹配，自动引用只给用户主会话', async (t) => {
  const { api, call, search } = await fixture(t)
  const body = '海报颜色采用松林绿'
  await call('remember', { body })
  for (let i = 0; i < 120; i++)
    await call('remember', { body: '海报颜色使用蓝色 ' + i })
  await call('auto', { enabled: true })
  assert.equal(
    (await search('海报颜色 松林绿', { auto: true })).notes[0].body,
    body,
  )
  const chat = { session: { header: { cwd: '/work' } } }
  const next = async () => ({ kind: 'enter', messages: [] })
  const send = (kind, header) =>
    recall(
      ctx,
      api,
      {
        agent: header
          ? { session: { header: { cwd: '/work', ...header } } }
          : chat,
        step: 1,
        messages: [
          {
            source: { kind },
            content: [{ type: 'text', text: '海报颜色 松林绿' }],
          },
        ],
      },
      next,
    )
  assert.equal((await send('user')).messages.length, 1)
  assert.equal((await send('external')).messages.length, 0)
  assert.equal(
    (await send('user', { parentSession: 'main' })).messages.length,
    0,
  )
  assert.equal(
    (await send('user', { agentPreset: 'minimal' })).messages.length,
    0,
  )
})

test('Agent 复用真实资料库检索、撤权和机器人记忆隔离',async t=>{
 const {api,create}=await fixture(t)
 const {knowledgeProvider}=await import('../src/bot-bridge.mjs')
 const {knowledgeActions}=await import('../src/agent-actions.mjs')
 const ctx={get:()=>({get:id=>id==='one'})}
 const p=knowledgeActions(ctx,api,knowledgeProvider(ctx,api))
 const lib=await create('培训')
 const target={workspace:'one',ids:[lib],botId:'writer'}
 const invoke=(action,data,scope=target)=>p.invoke(action,data,scope,new AbortController().signal)
 await invoke('upload',{lib,filename:'方向.md',text:'蓝色指南针是演示资料。'})
 const hits=await invoke('search',{lib,query:'指南针'})
 assert.ok(hits.length)
 await assert.rejects(invoke('search',{lib,query:'指南针'},{...target,ids:[]}))
 await invoke('remember',{body:'偏好短标题'})
 assert.equal((await invoke('memories',{})).length,1)
 assert.equal((await invoke('memories',{},{...target,botId:'other'})).length,0)
 await invoke('enabled',{lib,enabled:false})
 await assert.rejects(invoke('search',{lib,query:'指南针'}))
})

test('对话记忆提交重放、隔离、重启、旧版本保护与遗忘', async t=>{
 const {call,restart}=await fixture(t)
 const run=(op,data={},scope='wtt-group/a/abc')=>call('dialogue',{op,...data},scope)
 const add={source:'turn1',key:'one',items:[{body:'喜欢孔雀蓝'},{body:'我是设计师'}]}
 const receipt=await run('add',add)
 assert.equal(receipt.length,2)
 await restart()
 assert.deepEqual(await run('add',add),receipt)
 assert.deepEqual(await run('list',{},'wtt-bot/a/abc'),[])
 await assert.rejects(run('add',{...add,items:[{body:'不同内容'}]}),/已处理/)
 const edits={key:'two',source:'turn2',items:[{...receipt[0],body:'喜欢深蓝'}]}
 await run('edit',edits)
 await assert.rejects(run('undo',{source:'turn1',key:'undo',items:receipt.slice().reverse()}),/已变化/)
 assert.equal((await run('list')).length,2)
 await assert.rejects(run('edit',{...edits,key:'three'}),/已变化/)
 const list=await run('list')
 await run('forget',{key:'four',source:'manual',items:list})
 await assert.rejects(run('add',add),/记录已变化/)
 assert.equal((await run('list')).length,0)
 assert.equal((await run('history')).length,5)
})

test('最早相关偏好跨重启召回，同轮写入后可用回执核实',async t=>{
 const {call,restart}=await fixture(t)
 const scope='wtt-bot/test/writer'
 const r=(op,fields={})=>call('dialogue',{op,source:'turn',key:'write',...fields},scope)
 const ref=await r('add',{items:[{body:'封面使用孔雀蓝'},...Array.from({length:10},(_,i)=>({body:'字号'+i}))]})
 await restart()
 assert.deepEqual(await r('receipt'),ref)
 const rows=await r('recall',{query:'封面使用孔雀蓝吗'})
 assert.equal(rows[0].body,'封面使用孔雀蓝')
 assert.ok(rows.length<=8)
})

test('召回按范围隔离，独立连接修改、删除和本连接写入后废弃旧结果', async (t) => {
  const { home, call } = await fixture(t)
  const { openStore } = await import('../src/store.mjs')
  const other = openStore(home)
  t.after(() => other.close())
  const read = (scope = 'one') => call('dialogue', { op: 'recall', query: '讲义' }, scope)
  const [ref] = await call('dialogue', {
    op: 'add', key: 'first', source: 'turn', items: [{ body: '讲义蓝色' }],
  })
  assert.equal((await read())[0].body, '讲义蓝色')
  assert.deepEqual(await read('two'), [])
  const [edited] = await other.execute({
    action: 'dialogue', scope: 'one', op: 'edit', key: 'second', source: 'turn',
    items: [{ ...ref, body: '讲义绿色' }],
  })
  assert.equal((await read())[0].body, '讲义绿色')
  await other.execute({
    action: 'dialogue', scope: 'one', op: 'forget', key: 'third', source: 'turn', items: [edited],
  })
  assert.deepEqual(await read(), [])
  await call('dialogue', {
    op: 'add', key: 'fourth', source: 'turn', items: [{ body: '讲义红色' }],
  })
  assert.equal((await read())[0].body, '讲义红色')
  assert.deepEqual(await call('catalog'), { libraries: [] })
})
