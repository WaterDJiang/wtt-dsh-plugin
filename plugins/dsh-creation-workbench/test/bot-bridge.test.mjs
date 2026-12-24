import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { symlinkSync, unlinkSync, existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { ProjectRegistry } from '../src/project-registry.mjs';
import { projectAssistants } from '../src/project-assistants.mjs';
import { canvasProvider } from '../src/bot-bridge.mjs';
import { fileURLToPath } from 'node:url';

const builtin = fileURLToPath(
  new URL('../resources/course-capabilities/wtt-course-pptx-builder-builtin', import.meta.url),
);
function context(t) {
  const root = mkdtempSync(join(tmpdir(), 'wtt-bridge-'));
  const projects = new ProjectRegistry({
    workspaceRoot: root,
    registryFile: join(root, 'registry.json'),
    ...(existsSync(builtin) ? { pptSkillDir: builtin } : {}),
  });
  const api = canvasProvider(projects),
    service = projects.get();
  t.after(() => {
    projects.close();
    rmSync(root, { recursive: true, force: true });
  });
  const target = { projectId: api.projects()[0].id, canvasId: service.store.ensureDefaultCanvas().id };
  return { target, api, service, root,projects };
}
const signal = () => new AbortController().signal;

test('项目、正文、历史版本与凭据均由工作台复核，不能在错误画布写入', async (t) => {
  const { target, api, service, root } = context(t);
  await service.importMaterial({
    requirementId: target.canvasId,
    filename: '原稿.md',
    bytes: Buffer.from('版本原稿'),
    operationId: randomUUID(),
  });
  const card = api.cards(target)[0];
  const { source, text } = await api.read({ ...target, ...card, ...card.versions[0] });
  assert.equal(text, '版本原稿');
  await assert.rejects(api.read({ ...source, hash: 'wrong' }), /版本已变化/);
  assert.throws(() => api.cards({ ...target, projectId: '../' }), /标识无效/);
  const draft = { kind: 'writer', title: '自测文章', markdown: '# 计划\n\n确定目标与边界' };
  const request = { target, source, draft, operationId: randomUUID() };
  const guard = () => {};
  await assert.rejects(
    api.publish(
      request,
      () => {
        throw Error('授权已撤销');
      },
      signal(),
    ),
    /撤销/,
  );
  assert.equal(api.cards(target).length, 1);
  assert.equal(api.receipt(request), null);
  const result = await api.publish(request, guard, signal());
  assert.equal(result.source.number, 1);
  assert.equal((await api.read(result.source)).text, draft.markdown);
  const next = {
    ...request,
    source: result.source,
    revise: true,
    operationId: randomUUID(),
    draft: { ...draft, markdown: '第二稿' },
  };
  const revised = await api.publish(next, guard, signal());
  assert.equal(revised.source.number, 2);
  assert.equal(api.receipt(next).source.hash, revised.source.hash);
  assert.equal((await api.publish(next, guard, signal())).source.versionId, revised.source.versionId);
  await assert.rejects(api.publish({ ...next, operationId: randomUUID() }, guard, signal()), /新版本/);
  await assert.rejects(api.publish({ ...request, draft: next.draft }, guard, signal()), /标识已用于/);
  const history = await api.read(result.source);
  assert.equal(history.text, draft.markdown);
  assert.equal(history.source.headVersionId, revised.source.versionId);
  assert.equal(api.cards(target).length, 2);
  const file = service.tasks.files.get(result.source.sourceRef.split(':')[1]);
  writeFileSync(join(root, file.path), '文件已被修改');
  await assert.rejects(api.read(result.source), /外改/);
});

test('续作核对三张现行成果只构造一次画布目录，重复验证仍读取文件', async (t) => {
  const { target, service, api, root } = context(t);
  const sources = [];
  for (let i = 0; i < 3; i++) {
    const draft = { kind: 'writer', title: '脚本' + i, markdown: '第' + (i + 1) + '条正文' };
    const result = await api.publish({ target, draft, operationId: randomUUID() }, () => {}, signal());
    sources.push(result.source);
  }
  // 另建一张画布，强制目录失效后再计数。
  const other = service.store.createCanvas({ title: '其他画布', operationId: randomUUID() });
  const build = t.mock.method(service.canvas, 'getRawBoard');
  for (const ref of [...sources, ...sources]) assert.equal(api.verify(ref).hash, ref.hash);
  assert.equal(build.mock.callCount(), 1);
  assert.throws(() => api.verify({ ...sources[0], versionId: sources[1].versionId }), /版本/);
  assert.throws(() => api.verify({ ...sources[0], canvasId: other.id }), /目标画布/);
  const file = service.tasks.files.get(sources[1].sourceRef.split(':')[1]);
  assert.equal(api.verify(sources[1]).hash, sources[1].hash);
  writeFileSync(join(root, file.path), '外部修订');
  assert.throws(() => api.verify(sources[1]), /外改/);
});

test('课件原生元素、备注、页数、读取和同卡追版', async (t) => {
  const { target, api, service } = context(t);
  const draft = {
    kind: 'lesson',
    title: '小组协作',
    template: 'lecture-blue@1',
    editable: true,
    notes: true,
    pages: ['判断障碍', '设计行动', '核对结果'].map((title) => ({
      title,
      lead: '先核对原始事实，再分配责任。',
      points: ['说明现状', '给出证据', '确认下一步'],
      notes: '给小组一分钟思考。',
      refs: [],
    })),
  };
  const req = { target, operationId: randomUUID(), draft };
  await assert.rejects(
    api.publish({ ...req, draft: { ...draft, editable: false } }, () => {}, signal()),
    /可编辑/,
  );
  await assert.rejects(api.checkTemplate(target, 'fake', signal()), /模板/);
  const info = await api.prepareDeck(req, signal());
  assert.equal(info.pages, 3);
  assert.equal(info.editable, true);
  assert.equal(api.receipt(req), null);
  assert.equal(api.cards(target).length, 0);
  assert.equal(service.tasks.list(target.canvasId).length, 0);
  const a = await api.publish(req, () => {}, signal());
  assert.equal(a.validation.editable, true);
  assert.equal(a.validation.pages, 3);
  assert.equal(a.validation.template, draft.template);
  const first = await api.read(a.source);
  first.pages[1].title = '被修改';
  assert.equal((await api.read(a.source)).pages[1].title, '设计行动');
  const abort = new AbortController();
  abort.abort();
  await assert.rejects(api.read(a.source, abort.signal), /abort/i);
  const change = randomUUID();
  await api.prepareDeck({ ...req, operationId: change, source: a.source, revise: true }, signal());
  const revised = await api.publish(
    {
      ...req,
      operationId: change,
      source: a.source,
      revise: true,
      draft: { ...draft, notes: false, template: 'workshop-jade@1' },
    },
    () => {},
    signal(),
  );
  assert.equal(revised.source.number, 2);
  assert.equal(revised.source.cardId, a.source.cardId);
  assert.equal(revised.validation.template, 'workshop-jade@1');
  assert.equal(api.cards(target).length, 1);
  assert.equal(service.store.listCanvases().length, 1);
  const old = await api.read(a.source);
  assert.equal(old.source.headVersionId, revised.source.versionId);
  const file = service.tasks.files.get(a.source.sourceRef.split(':')[1]);
  writeFileSync(join(service.store.workspaceRoot, file.path), Buffer.alloc(file.byteSize));
  await assert.rejects(api.read(a.source), /外改|外部修改/);
  assert.throws(() => api.receipt(req), /外改|外部修改/);
});

test('最大长度双来源课件支持两种模板，最终审批撤回不登记卡片', async (t) => {
  const { target, api } = context(t);
  const page = {
    title: '题'.repeat(28),
    lead: '导'.repeat(52),
    points: ['一'.repeat(60), '二'.repeat(60), '三'.repeat(60)],
    layout: 'steps',
    notes: '备'.repeat(900),
    refs: [1, 2].map((n) => ({ label: '原'.repeat(28) + ' · ' + '段'.repeat(20) + n, quote: '引'.repeat(180) })),
  };
  const draft = {
    kind: 'lesson',
    title: '题'.repeat(42),
    template: 'lecture-blue@1',
    editable: true,
    notes: true,
    pages: [page, page, { ...page, points: [...page.points, '四'.repeat(60)] }],
  };
  const req = { target, operationId: randomUUID(), draft };
  await api.prepareDeck(req, signal());
  await assert.rejects(
    api.publish(
      req,
      () => {
        throw Error('撤权');
      },
      signal(),
    ),
    /撤权/,
  );
  assert.equal(api.receipt(req), null);
  assert.equal(api.cards(target).length, 0);
  for (const template of api.settings.templates) {
    const next = { ...req, operationId: randomUUID(), draft: { ...draft, template } };
    const { source, validation } = await api.publish(next, () => {}, signal());
    assert.equal(validation.template, template);
    assert.equal(api.verify(source).versionId, source.versionId);
    assert.equal((await api.read(source)).pages[2].text.split('\n').length, 6);
  }
});

test('同名卡片查询隔离，外部连接回收与恢复和事务回滚后重建目录', async (t) => {
  const { target, service, api, root } = context(t);
  const req = target.canvasId;
  const { WorkbenchService } = await import('../src/service.mjs');
  service.canvas.addMaterial({
    requirementId: req,
    title: '原卡片',
    content: '内容原文',
    operationId: randomUUID(),
  });
  const c = api.cards(target)[0];
  const ref = { ...target, ...c, ...c.versions[0] };
  const first = api.verify(ref);
  c.title = '伪造';
  c.versions[0].number = 99;
  assert.equal(api.cards(target)[0].title, '原卡片');
  assert.equal(api.cards(target)[0].versions[0].number, 1);
  const db = service.store.db;
  db.exec('BEGIN');
  try {
    db.prepare('UPDATE canvas_materials SET title=? WHERE requirement_id=?').run('临时重命名', req);
    assert.equal(api.cards(target)[0].title, '临时重命名');
  } finally {
    db.exec('ROLLBACK');
  }
  assert.equal(api.cards(target)[0].title, '原卡片');
  const other = new WorkbenchService({ workspaceRoot: root });
  try {
    const plan = other.recycle.plan({ requirementId: req, selections: [{ nodeId: first.nodeId }] });
    other.recycle.remove({ planId: plan.id });
    assert.throws(() => api.verify(first), /不在目标画布/);
    assert.deepEqual(api.cards(target), []);
    other.recycle.restore({ entryId: plan.id });
    assert.equal(api.verify(first).hash, first.hash);
    assert.equal(api.cards(target).length, 1);
  } finally {
    other.close();
  }
});

test('无私有技能可独立验证原生版式，缺正文、普通上传和验证器拒绝均不放行', async (t) => {
  const { target, service, api, root } = context(t);
  const { execFileSync } = await import('node:child_process');
  const { mkdirSync } = await import('node:fs');
  const { validateArtifact } = await import('../src/artifact-validation.mjs');
  const pptSkillDir = (service.pptSkillDir = join(root, 'empty'));
  const initial = { title: '演练', lead: '先明确题目。', points: ['对话', '交接'], refs: [] };
  const draft = {
    kind: 'lesson',
    title: '独立校验',
    template: 'lecture-blue@1',
    editable: true,
    notes: false,
    pages: [initial, initial],
  };
  for (const template of api.settings.templates) {
    const req = { target, operationId: randomUUID(), draft: { ...draft, template } };
    await api.prepareDeck(req, signal());
    const { source } = await api.publish(req, () => {}, signal());
    const { artifact, bytes } = service.tasks.files.read(source.sourceRef.split(':')[1]);
    assert.equal(artifact.validation.editability.checker, 'wtt-native-1');
    assert.ok(artifact.validation.editability.totals.editable_leaf_objects >= 8);
    await assert.rejects(validateArtifact('pptx', '普通.pptx', bytes, { pptSkillDir }), /验证器不可用/);
    const damaged = execFileSync(
      service.python,
      [
        '-I',
        '-c',
        [
          'from pptx import Presentation',
          'from io import BytesIO',
          'import sys',
          'p=Presentation(BytesIO(sys.stdin.buffer.read()))',
          'next(s for s in p.slides[0].shapes if s.name=="Title").text=""',
          'out=BytesIO();p.save(out);sys.stdout.buffer.write(out.getvalue())',
        ].join('\n'),
      ],
      { input: bytes },
    );
    await assert.rejects(
      validateArtifact('pptx', '缺标题.pptx', damaged, { pptSkillDir, botTemplate: template }),
      /可编辑文字/,
    );
  }
  mkdirSync(join(pptSkillDir, 'scripts'), { recursive: true });
  writeFileSync(join(pptSkillDir, 'scripts/validate_pptx_editability.py'), 'print(\'{"ok":false}\')');
  await assert.rejects(api.prepareDeck({ target, operationId: randomUUID(), draft }, signal()), /未通过原生/);
  assert.equal(api.cards(target).length, 2);
});

test(
  '重复预检仍拦截取消、版式变化、替换同名解释器和依赖缺失',
  { skip: process.platform === 'win32' },
  async (t) => {
    const { target, api, service, root } = context(t);
    const run = (abort = signal()) => api.checkTemplate(target, 'lecture-blue@1', abort);
    const executable = join(root, 'python3');
    const { execFileSync } = await import('node:child_process');
    const original = execFileSync(service.python, ['-I', '-c', 'import sys; print(sys.executable)'], {
      encoding: 'utf8',
    }).trim();
    symlinkSync(original, executable);
    service.python = executable;
    assert.equal((await run()).editable, true);
    assert.equal((await run()).editable, true);
    await assert.rejects(run(AbortSignal.abort()), { name: 'AbortError' });
    await assert.rejects(api.checkTemplate(target, 'old', signal()), /模板/);
    unlinkSync(executable);
    writeFileSync(executable, '#!/bin/sh\necho "测试依赖缺失" >&2\nexit 1\n', { mode: 0o755 });
    await assert.rejects(run(), /测试依赖缺失/);
    await assert.rejects(run(), /测试依赖缺失/);
    service.python = original;
    assert.equal((await run()).editable, true);
  },
);

test('只列目录不伪造状态，原画布和引用仍能识别外改', async (t) => {
  const { target, api, service, root } = context(t);
  await service.importMaterial({
    requirementId: target.canvasId,
    filename: '原文.md',
    bytes: Buffer.from('第一次'),
    operationId: randomUUID(),
  });
  const raw = () => service.canvas.getBoard(target.canvasId).nodes.find((n) => n.kind === 'material');
  const directory = service.canvas
    .getBoard(target.canvasId, { catalogOnly: true })
    .nodes.find((n) => n.kind === 'material');
  assert.equal(directory.status, null);
  assert.equal(raw().status, 'ready');
  const [card] = api.cards(target);
  assert.equal(card.title, directory.displayTitle || directory.title);
  assert.equal(Object.hasOwn(card, 'content'), false);
  writeFileSync(join(root, directory.path), '文件已经改过');
  assert.notEqual(raw().status, 'ready');
  await assert.rejects(api.read({ ...target, ...card, ...card.versions[0] }), /变化|修改|外改|不可用/);
});

test('CW-151 创建工作区、登记目录、拒绝越界和同名，默认项目保持不变', t => {
  const { api, target, root } = context(t);
  const id = api.registerSpace({ name: '课程' });
  assert.notEqual(id, target.projectId);
  assert.equal(api.registerSpace({ path: join(root, '课程') }), id);
  assert.equal(api.defaultProject(), target.projectId);
  assert.ok(api.canvases(id).length);
  assert.throws(() => api.registerSpace({ name: '../test' }));
  assert.throws(() => api.registerSpace({ name: '课程' }));
});

test('小瓦读取所选画布项目的最新助手设置，拒绝错误画布', t => {
  const {target,api,root,service}=context(t);
  const team=api.assistants(target);
  const assistant={...team.assistants[0],instruction:'比较选题'};
  projectAssistants({service,host:{assistantFile:join(root,'registry.json.assistants.sqlite')}},
    'save-assistant',{scope:'project',revision:team.revision,assistant});
  assert.equal(api.assistants(target).assistants[0].instruction,'比较选题');
  assert.notEqual(api.assistants(target).revision,team.revision);
  assert.throws(()=>api.assistants({...target,canvasId:randomUUID()}));
});

test('Agent 写入当前画布，版本可核验，目录不暴露磁盘路径',async t=>{
 const {canvasActions}=await import('../src/agent-actions.mjs')
 const {projects,api,target}=context(t)
 const plugin=canvasActions(projects,api,()=>assert.fail('交付无需网络或界面'))
 const call=(name,data={})=>plugin.invoke(name,data,target,signal(),()=>{})
 assert.ok((await call('projects')).every(p=>!p.path))
 const {source}=await call('publish',{title:'自动交付',markdown:'来自团队的第一稿'})
 assert.ok((await call('cards')).some(c=>c.cardId===source.cardId))
 assert.match((await call('read',source)).text,/第一稿/)
 const revised=await call('revise',{title:'修订',markdown:'第二稿',source})
 assert.equal(revised.source.cardId,source.cardId)
 assert.notEqual(revised.source.versionId,source.versionId)
 await assert.rejects(call('open-project'))
})

test('CW-158 在所选位置只创建一级目录，校验名称并初始化画布', t => {
  const { api, target, root } = context(t);
  const parent = mkdtempSync(join(root, '测试 目录'));
  for (const name of ['..','../escape','sub/file','sub\\file','.wtt-workbench','  ','x'.repeat(81)])
    assert.throws(() => api.registerSpaceAt(parent, name), /名称/);
  assert.throws(() => api.registerSpaceAt('relative','项目'), /位置/);
  assert.throws(() => api.registerSpaceAt(join(parent, 'missing'),'项目'), /新建文件夹/);
  const id = api.registerSpaceAt(parent, '方案 A');
  assert.ok(api.canvases(id).length);
  assert.equal(api.registerSpace({ path: join(parent, '方案 A') }), id);
  assert.throws(() => api.registerSpaceAt(parent,'方案 A'), /同名/);
  assert.equal(api.defaultProject(), target.projectId);
});
