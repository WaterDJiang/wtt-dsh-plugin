import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { tmpdir } from 'node:os';
import { createHash } from 'node:crypto';
import { inferCounts, grade, sections, roundScore } from '../src/exam.mjs';
import { openStore } from '../src/store.mjs';

const sampleRuleFixture = { skills: '应用', difficulty: '单步决策', stemStyle: '案例问首选动作', distractors: '步骤错序' };

function fixture(t, make, analyze = () => sampleRuleFixture) {
  const dir = mkdtempSync(join(tmpdir(), 'wtt-exam-test-'));
  const ctx = {
    get(name) {
      if (name === 'agentDefaultModel')
        return {
          currentSelection: () => ({ provider: 'fixture', model: 'fixture' }),
        };
      if (name === 'llm')
        return {
          prepareCall: async () => ({
            config: {},
            async *stream({ messages }) {
              const prompt = JSON.parse(messages[0].content[0].text);
              yield { type: 'text-delta', text: JSON.stringify(prompt.task === 'analyzeSample' ? analyze(prompt) : make(prompt)) };
            },
          }),
        };
    },
  };
  let store = openStore(dir, ctx);
  t.after(() => {
    store.close();
    rmSync(dir, { recursive: true, force: true });
  });
  return {
    dir,
    ctx,
    call: (action, fields = {}, signal) => store.dispatch({ action, ...fields }, signal),
    reopen() {
      store.close();
      store = openStore(dir, ctx);
    },
  };
}
test('DSH 0.3 与 0.2 的模型菜单和学习地图使用同一目录，读取失败不重复请求', async (t) => {
  const { ctx, call } = fixture(t, () => ({
    units: [{ title: '入门', points: [{ topic: '归档' }] }],
  }));
  const { id: course } = await call('create', { name: '目录兼容' });
  await call('import', { course, name: '课程.md', role: 'course', base64: Buffer.from('归档须核验。').toString('base64') });
  const original = ctx.get;
  const services = {};
  ctx.get = (name) => services[name] ?? original(name);
  for (const provider of ['legacy', 'modern']) {
    const selection = { provider, model: 'exam' };
    const catalog = () => ({
      groups: [{ id: provider, models: [{ id: selection.model }] }],
      routableProviders: [provider],
    });
    if (provider === 'legacy') services.sessionController = { modelCatalog: catalog };
    else services.modelController = { catalog };
    assert.deepEqual((await call('models')).groups, catalog().groups);
    const result = await call('generateMap', { course, selection, force: true });
    assert.equal(result.map.units[0].title, '入门');
  }
  services.modelController.catalog = async () => { throw Error('目录连接失败'); };
  await assert.rejects(call('models'), /目录连接失败/);
});

test('样题数量、正文定位和多选集合判分', () => {
  assert.deepEqual(inferCounts('一、单选题（共3题）\n二、多选题\n1. X\n2. Y'), {
    single: 3,
    multi: 2,
    judge: 0,
    essay: 0,
  });
  assert.equal(sections('# 来源\n甲。\n\n乙。')[1].title, '来源');
  const q = { type: 'multi', options: ['一', '二', '三'], answer: [0, 2] };
  assert.equal(grade(q, [2, 0]), true);
  assert.equal(grade(q, [0]), false);
  assert.throws(() => grade(q, []));
  assert.throws(() => grade(q, [2, 2]));
});
test('原件与修订隔离；实际生成入口校验引用，错题重练与新题各自统计', async (t) => {
  let next = 0,
    broken = false;
  const { call, reopen } = fixture(
    t,
    ({ course, sample, counts, requiredTopic, avoidStems, assignedSource }) => {
      assert.match(sample, /单选/);
      const topic = requiredTopic || '归档';
      return Object.entries(counts).flatMap(([type, n]) =>
        Array.from({ length: n }, () => ({
          type,
          stem: '情境 ' + ++next + ' 如何处理？',
          topic,
          source: broken && assignedSource ? '无关来源' : course[0].key,
          quote: broken ? '不存在的原文' : course[0].text,
          options: type === 'judge' ? ['对', '错'] : ['登记', '跳过'],
          answer: [0],
          explanation: '先登记以便核验。',
        })),
      );
    },
  );
  const { id: course } = await call('create', { name: '验收课程' });
  const act = (a, p = {}) => call(a, { course, ...p });
  const original = Buffer.from('# 归档\n先登记，再核验。');
  const { id } = await act('import', {
    name: '讲义',
    role: 'course',
    base64: original.toString('base64'),
  });
  await act('import', {
    name: '样题.txt',
    role: 'sample',
    base64: Buffer.from('单选题，按情境命题。').toString('base64'),
  });
  let s = await act('state');
  const config = s.docs.map((d) => ({ version: d.version })),
    ver = config[0].version;
  assert.equal(
    s.docs[0].sha,
    createHash('sha256').update(original).digest('hex'),
  );
  const { id: paper } = await act('generate', {
    title: '随堂',
    config,
    counts: { single: 1, multi: 0, judge: 0, essay: 0 },
  });
  await act('revise', { id, version: ver, markdown: '修订后课程' });
  await assert.rejects(
    act('revise', { id, version: ver, markdown: '过期草稿' }),
    /新版本/,
  );
  assert.equal(
    (await act('source', { version: ver, index: 1 })).section.text,
    '先登记，再核验。',
  );
  assert.equal(
    (await act('original', { id })).base64,
    original.toString('base64'),
  );
  const { id: round } = await act('start', { paper });
  s = await act('state');
  const q = s.questions[0].id;
  await act('submit', { round, q, value: [1] });
  await act('submit', { round, q, value: [0] });
  reopen();
  s = await act('state');
  assert.equal(s.mistakes[0].errors, 1);
  const retry = (await act('retry', { paper })).id;
  await act('submit', { round: retry, q, value: [0] });
  s = await act('state');
  assert.equal(s.mistakes[0].pending, false);
  assert.deepEqual(s.topics[0], {
    topic: '归档',
    first: 1,
    right: 0,
    retry: 1,
    corrected: 1,
  });
  const { id: more } = await act('strengthen', { topic: '归档', paper });
  s = await act('state');
  const ids = s.rounds.find((r) => r.id === more).ids;
  assert.equal(ids.length, 3);
  assert(!ids.includes(q));
  await act('submit', { round: more, q: ids[0], value: [0] });
  assert.equal((await act('state')).topics[0].first, 2);
  broken = true;
  await assert.rejects(
    act('generate', {
      config,
      counts: { single: 1, multi: 0, judge: 0, essay: 0 },
    }),
    /引文无法定位/,
  );
  assert.equal((await act('state')).papers.length, 1);
});
test('多选漏选、误选均零分，重复提交不重复计错，重练全对才订正', async (t) => {
  const { call, reopen } = fixture(t);
  const { id: course } = await call('demo');
  const act = (action, fields) => call(action, { course, ...fields });
  const { questions, papers } = await act('state');
  const q = questions.find((item) => item.type === 'multi');
  const { id: round } = await act('start', { paper: papers[0].id });
  const submit = (round, value) => act('submit', { round, q: q.id, value });
  const missed = await submit(round, [0, 2]);
  assert.equal(missed.correct, false);
  assert.deepEqual(missed.dueIds, [q.id]);
  assert.deepEqual(await submit(round, [0, 1, 2]), missed);
  reopen();
  const state = await act('state');
  assert.equal(roundScore(state.rounds[0], new Map([[q.id, q]])).points, 0);
  assert.equal(state.mistakes[0].pending, true);
  assert.equal(state.mistakes[0].errors, 1);
  for (const value of [[0], [0, 1, 2, 3], [0, 1, 3]]) {
    const retry = await act('retry');
    assert.equal((await submit(retry.id, value)).correct, false);
  }
  const last = await act('retry');
  const corrected = await submit(last.id, [2, 0, 1]);
  assert.equal(corrected.correct, true);
  assert.deepEqual(corrected.dueIds, []);
  const after = await act('state');
  assert.equal(after.mistakes[0].errors, 4);
  assert.equal(after.mistakes[0].pending, false);
  assert.equal(after.topics.find((topic) => topic.topic === q.topic).right, 0);
});

test('逐题追问关联作答、原版依据与检索段落，隔离项目、保留历史和成绩', async (t) => {
  const prompts = [];
  const { call, reopen, dir } = fixture(t, (prompt) => {
    prompts.push(prompt);
    if (prompt.message === '失败') return {};
    return { content: '需要评估工期。', citations: [prompt.course[0].key, '无效', prompt.course[0].key] };
  });
  const { id: course } = await call('demo');
  const act = (action, fields) => call(action, { course, ...fields });
  const { questions, papers, docs } = await act('state');
  const question = questions.find((q) => q.type === 'multi');
  const q = question.id;
  const { id: round } = await act('start', { paper: papers[0].id });
  const ask = (message, after) => act('followUp', { q, round, message, after });
  await assert.rejects(ask('能提示吗', 0), /先提交/);
  await act('submit', { round, q, value: [0, 2] });
  const doc = docs.find((d) => d.role === 'course');
  await act('revise', { id: doc.id, version: doc.version, markdown: '甲段\n\n乙段\n\n丙段\n\n丁段\n\n延期要调整里程碑。' });
  const before = await act('state');
  const first = await ask('延期影响里程碑吗？', 0);
  assert.deepEqual(prompts[0].question.response, ['A', 'C']);
  assert.deepEqual(prompts[0].question.answer, ['A', 'B', 'C']);
  assert.equal(prompts[0].course[0].key, question.source.key);
  assert.match(prompts[0].course[1].text, /里程碑/);
  assert.equal(first.citations.length, 1);
  assert.equal(first.citations[0].version, doc.version);
  assert.doesNotMatch(JSON.stringify(prompts[0]), /考试样题|多选题（共/);
  await assert.rejects(ask('失败', 1), /未返回回答/);
  const replies = await Promise.allSettled([ask('换个例子', 1), ask('继续', 1)]);
  assert.equal(replies.filter((r) => r.status === 'fulfilled').length, 1);
  assert.match(replies.find((r) => r.status === 'rejected').reason.message, /刷新对话/);
  assert.deepEqual(prompts.at(-1).history, [{ message: first.message, content: first.content }]);
  reopen();
  assert.equal((await act('dialogue', { q })).length, 2);
  assert.deepEqual(await act('dialogue', { q: questions[0].id }), []);
  assert.deepEqual(await act('state'), before);
  const other = await call('create', { name: '其他项目' });
  await assert.rejects(call('dialogue', { course: other.id, q }), /找不到该题/);
  const { name } = (await call('list')).courses.find((c) => c.id === course);
  await act('deleteProject', { name, archived: false, mode: 'keep' });
  await assert.rejects(act('dialogue', { q }), /已删除/);
  await act('restoreProject');
  assert.equal((await act('dialogue', { q })).length, 2);
  await act('deleteProject', { name, archived: false, mode: 'purge' });
  const db = new DatabaseSync(join(dir, 'course-exam.sqlite'), { readOnly: true });
  assert.equal(db.prepare('SELECT count(*) AS n FROM question_dialogue').get().n, 0);
  db.close();
});

test('议论题先提交、后自评，缺失要点入集且排除客观准确率', async (t) => {
  const { call } = fixture(t);
  await call('demo');
  const act = (a, p = {}) => call(a, { course: 'demo', ...p });
  const s = await act('state'),
    q = s.questions.find((q) => q.type === 'essay');
  const { id: round } = await act('start', { paper: s.papers[0].id });
  await act('submit', { round, q: q.id, value: '记录请求' });
  assert.equal((await act('state')).mistakes.length, 0);
  await act('self', { round, q: q.id, checks: [true, false, false] });
  const result = await act('state');
  assert.equal(result.mistakes[0].id, q.id);
  assert.equal(result.topics.find((t) => t.topic === q.topic).first, 0);
});
test('HTML / CSV 转换与未知二进制原件保留、补录', async (t) => {
  const { call } = fixture(t);
  const { id: course } = await call('create', { name: '导入' });
  for (const [name, data, expected] of [
    ['网页.html', '<h1>标题</h1><p>内容</p>', /# 标题/],
    ['表.csv', '列一,列二\n甲,乙', /\| 甲 \| 乙 \|/],
    ['材料.bin', Buffer.from([0, 1, 2, 3]), /^$/],
  ]) {
    const base64 = Buffer.from(data).toString('base64');
    const { id } = await call('import', {
      course,
      name,
      role: 'course',
      base64,
    });
    const row = (await call('state', { course })).docs.find((d) => d.id === id);
    assert.match(row.markdown, expected);
    assert.equal((await call('original', { course, id })).base64, base64);
    if (!row.markdown) {
      assert(row.warning);
      await call('revise', {
        course,
        id,
        version: row.version,
        markdown: '补录文本',
      });
    }
  }
});

test('FDE 选题另存与 OPC 材料复用，统计隔离并可恢复', async (t) => {
  const { call, reopen } = fixture(t);
  const { id: fde } = await call('demo');
  const act = (course, action, fields = {}) =>
    call(action, { course, ...fields });
  await act(fde, 'renameProject', { name: 'FDE 考试' });
  const { id: opc } = await call('create', { name: 'OPC 考试' });
  await assert.rejects(act(opc, 'renameProject', { name: 'FDE 考试' }), /同名/);
  const state = await act(fde, 'state'),
    original = state.papers[0],
    q = original.ids[0];
  const { id: b } = await act(fde, 'reusePaper', {
    paper: original.id,
    title: 'B 卷',
    mode: 'existing',
    ids: [q],
  });
  const { id: r } = await act(fde, 'start', { paper: original.id });
  await act(fde, 'submit', { round: r, q, value: [0] });
  const { id: r2 } = await act(fde, 'start', { paper: b });
  await act(fde, 'submit', { round: r2, q, value: [1] });
  let f = await act(fde, 'state');
  assert.equal(f.questions.length, state.questions.length);
  assert.deepEqual(f.papers.find((p) => p.id === b).ids, [q]);
  assert.equal(f.papers.find((p) => p.id === b).parent, original.id);
  assert.deepEqual(
    f.papers.find((p) => p.id === original.id).ids,
    original.ids,
  );
  assert.equal(
    f.topics.find(
      (t) => t.topic === f.questions.find((row) => row.id === q).topic,
    ).first,
    1,
  );
  assert.equal(f.rounds.length, 2);
  const sample = state.docs.find((d) => d.role === 'sample');
  const copy = { from: fde, versions: [sample.version] };
  await assert.rejects(
    act(opc, 'copyFiles', { from: fde, versions: [sample.version, -1] }),
    /找不到/,
  );
  assert.equal((await act(opc, 'state')).docs.length, 0);
  const copyId = (await act(opc, 'copyFiles', copy)).ids[0];
  assert.deepEqual((await act(opc, 'copyFiles', copy)).ids, [copyId]);
  assert.equal(
    (await act(opc, 'original', { id: copyId })).base64,
    (await act(fde, 'original', { id: sample.id })).base64,
  );
  await assert.rejects(
    act(opc, 'reusePaper', {
      paper: original.id,
      title: '无效',
      mode: 'existing',
      ids: [q],
    }),
    /本项目/,
  );
  await assert.rejects(
    act(opc, 'source', { version: sample.version, index: 1 }),
    /不存在/,
  );
  await assert.rejects(
    act(opc, 'submit', { round: r, q, value: [1] }),
    /不存在/,
  );
  const o = await act(opc, 'state');
  assert.equal(o.docs.length, 1);
  assert.deepEqual(
    [o.questions, o.mistakes, o.rounds, o.topics],
    [[], [], [], []],
  );
  await act(opc, 'revise', {
    id: copyId,
    version: o.docs[0].version,
    markdown: 'OPC 样题',
  });
  reopen();
  assert.equal(
    (await act(fde, 'state')).docs.find((d) => d.id === sample.id).markdown,
    sample.markdown,
  );
  assert.equal((await act(opc, 'state')).docs[0].markdown, 'OPC 样题');
  const projects = (await call('list')).courses;
  assert.equal(projects.find((p) => p.id === fde).papers, 2);
  assert.equal(projects.find((p) => p.id === opc).files, 1);
});
test('沿用原卷锁定的正文、样题与段落生成新题', async (t) => {
  let n = 0;
  const { call } = fixture(t, (prompt) => {
    assert.equal(prompt.sample, '第一版样题');
    assert.equal(prompt.course.length, 1);
    assert.equal(prompt.course[0].text, '项目先登记。');
    return [
      {
        type: 'single',
        topic: '登记',
        stem: '练习场景 ' + ++n,
        options: ['登记', '忽略'],
        answer: [0],
        source: prompt.course[0].key,
        quote: '项目先登记。',
        explanation: '先登记。',
      },
    ];
  });
  const { id: course } = await call('create', { name: 'FDE' });
  const act = (action, fields = {}) => call(action, { course, ...fields });
  for (const [role, content] of [
    ['course', '还有一段。\n\n项目先登记。'],
    ['sample', '第一版样题'],
  ])
    await act('import', {
      role,
      name: role + '.txt',
      base64: Buffer.from(content).toString('base64'),
    });
  const { docs } = await act('state');
  const config = [
    { version: docs[0].version, sections: [2] },
    { version: docs[1].version },
  ];
  const counts = { single: 1, multi: 0, judge: 0, essay: 0 };
  const { id: paper } = await act('generate', { title: 'A卷', config, counts });
  for (const d of docs)
    await act('revise', { id: d.id, version: d.version, markdown: '新的正文' });
  const { id: b } = await act('reusePaper', {
    paper,
    mode: 'fresh',
    counts,
    title: 'B卷',
  });
  const state = await act('state');
  assert.deepEqual(state.papers[0].config, config);
  assert.equal(state.papers[0].id, b);
  assert.notEqual(state.papers[0].ids[0], state.papers[1].ids[0]);
});

test('无样题按选择题组卷并可复用，只有样题或空课程范围时不能生成', async (t) => {
  const defaults = { single: 3, multi: 2, judge: 0, essay: 0 };
  assert.deepEqual(inferCounts(' \n '), defaults);
  let sequence = 0;
  const { call } = fixture(t, ({ course, counts, sample }) => {
    assert.equal(sample, '');
    assert.deepEqual(counts, defaults);
    return Object.entries(counts).flatMap(([type, amount]) =>
      Array.from({ length: amount }, () => ({
        type,
        stem: '归档情境 ' + ++sequence + ' 应如何处理？',
        topic: '归档',
        source: course[0].key,
        quote: course[0].text,
        options: ['登记', '核验', '忽略'],
        answer: type === 'multi' ? [0, 1] : [0],
        explanation: '依据课程，先登记，再核验。',
      })),
    );
  });
  const { id: course } = await call('create', { name: '仅课程' });
  const act = (action, fields = {}) => call(action, { course, ...fields });
  await act('import', { role: 'course', name: '课程.txt', base64: Buffer.from('先登记，再核验。').toString('base64') });
  const { docs } = await act('state');
  const config = [{ version: docs[0].version, sections: [1] }];
  const { id: paper } = await act('generate', { config });
  const state = await act('state');
  assert.deepEqual(state.questions.map((q) => q.type), ['single', 'single', 'single', 'multi', 'multi']);
  assert.deepEqual(state.papers[0].config, config);
  const { id: round } = await act('start', { paper });
  assert.equal((await act('submit', { round, q: state.questions[3].id, value: [1, 0] })).correct, true);
  await act('import', { role: 'sample', name: '样题.txt', base64: Buffer.from('判断题 2 题').toString('base64') });
  await act('reusePaper', { mode: 'fresh', title: '复习卷', paper });
  assert.deepEqual((await act('state')).papers[0].config, config);
  const { sampleVersions } = await act('state');
  for (const empty of [[], [{ version: docs[0].version, sections: [] }], [{ version: sampleVersions[0] }]])
    await assert.rejects(act('generate', { config: empty }), /课程正文/);
});

test('60 题混合卷完整保存；后批次重复时整卷回滚，超限不调用模型', async (t) => {
  let modelCalls = 0;
  let duplicate = false;
  const sizes = [];
  const { call, reopen } = fixture(t, ({ course, counts, avoidStems }) => {
    modelCalls++;
    const size = Object.values(counts).reduce((a, b) => a + b, 0);
    sizes.push(size);
    let index = 0;
    return Object.entries(counts).flatMap(([type, count]) =>
      Array.from({ length: count }, () => ({
        type,
        stem: duplicate && modelCalls === 6 ? avoidStems.at(-1) : `情境 ${modelCalls}-${++index} 如何办理？`,
        topic: '归档', source: course[0].key, quote: course[0].text,
        options: type === 'judge' ? ['对', '错'] : ['登记', '核验', '忽略'],
        answer: type === 'multi' ? [0, 1] : [0],
        explanation: '根据课程先登记再核验。', reference: '先登记再核验。', rubric: ['登记', '核验'],
      })),
    );
  });
  const { id: course } = await call('create', { name: '大卷' });
  const act = (action, fields = {}) => call(action, { course, ...fields });
  await act('import', { role: 'course', name: '归档.txt', base64: Buffer.from('先登记，再核验。').toString('base64') });
  const [{ version }] = (await act('state')).docs;
  const config = [{ version }];
  const counts = { single: 27, multi: 19, judge: 10, essay: 4 };
  const { id: paper } = await act('generate', { config, counts });
  assert.deepEqual(sizes, [16, 16, 16, 12]);
  reopen();
  const state = await act('state');
  assert.equal(state.papers[0].ids.length, 60);
  for (const [type, count] of Object.entries(counts)) {
    assert.equal(state.questions.filter((q) => q.type === type).length, count);
  }
  duplicate = true;
  const single = { single: 60, multi: 0, judge: 0, essay: 0 };
  const reuse = () => act('reusePaper', { paper, mode: 'fresh', title: '单选卷', counts: single });
  await assert.rejects(reuse(), /重复/);
  const afterFailure = await act('state');
  assert.equal(afterFailure.papers.length, 1);
  assert.equal(afterFailure.questions.length, 60);
  for (const n of [61, -1, 1.5, 0]) {
    await assert.rejects(act('generate', { config, counts: { ...single, single: n } }), /1–60/);
  }
  assert.equal(modelCalls, 6);
  await reuse();
  assert.equal(modelCalls, 9); // Continue after the first accepted batch.
  assert.equal((await act('state')).papers[0].ids.length, 60);
});

test('长课程按批发出原文并核验引用，12 份课程无样题生成 40 单选和 20 多选', async (t) => {
  let serial = 0;
  const keys = new Set();
  const sizes = [];
  const { call } = fixture(t, (prompt) => {
    sizes.push(JSON.stringify(prompt).length);
    for (const part of prompt.course) keys.add(part.key);
    const section = prompt.course.at(-1);
    return Object.entries(prompt.counts).flatMap(([type, count]) =>
      Array.from({ length: count }, () => ({
        type, stem: '情境 ' + ++serial, topic: '归档',
        source: section.key, quote: section.text.slice(0, 30),
        options: ['登记', '归档', '遗漏'], answer: type === 'multi' ? [0, 1] : [0],
        explanation: '登记后归档。',
      })),
    );
  });
  const { id: course } = await call('create', { name: '长课程' });
  const act = (action, fields = {}) => call(action, { course, ...fields });
  for (let i = 0; i < 12; i++) {
    const sections = Array.from({ length: 8 }, (_, j) => (i + '.' + j + '登记后归档。').repeat(200));
    await act('import', { role: 'course', name: i + '.md', base64: Buffer.from(sections.join('\n\n')).toString('base64') });
  }
  const { docs } = await act('state');
  const counts = { single: 40, multi: 20, judge: 0, essay: 0 };
  await act('generate', { config: docs.map(({ version }) => ({ version })), counts });
  const { questions, papers } = await act('state');
  assert.equal(keys.size, 96);
  assert.equal(sizes.length, 4);
  assert.ok(sizes.every((n) => n <= 90000));
  assert.equal(papers[0].ids.length, 60);
  assert.equal(questions.filter((q) => q.type === 'single').length, 40);
});

test('引文不符只补出缺失题位，询问前锁定原文并回写引用', async (t) => {
  const requested = [];
  const { call } = fixture(t, ({ course, counts, assignedSource }) => {
    requested.push(counts.single);
    const row = {
      type: 'single', topic: '归档', source: course[0].key,
      quote: course[0].text, options: ['归档', '跳过'], answer: [0], explanation: '按要求归档。',
    };
    return assignedSource
      ? { ...row, type: undefined, stem: '补出的题目', source: undefined, quote: undefined }
      : [{ ...row, stem: '保留的题目' }, { ...row, stem: '丢弃的题目', quote: '缺失引文' }];
  });
  const { id: course } = await call('create', { name: '补题' });
  const act = (action, fields = {}) => call(action, { course, ...fields });
  await act('import', { name: '方案.md', role: 'course', base64: Buffer.from('签收后必须按要求归档。').toString('base64') });
  const { docs } = await act('state');
  await act('generate', { config: [{ version: docs[0].version }], counts: { single: 2, multi: 0, judge: 0, essay: 0 } });
  const { questions } = await act('state');
  assert.deepEqual(requested, [2, 1]);
  assert.deepEqual(questions.map((q) => q.stem), ['保留的题目', '补出的题目']);
  assert.equal(questions[1].quote, '签收后必须按要求归档。');
});

test('整卷百分制按轮次计分，兼容未完成自评和历史记录', async () => {
  const { roundScore } = await import('../src/exam.mjs');
  const ids = Array.from({ length: 60 }, (_, i) => String(i));
  const questions = new Map(ids.map((id) => [id, { type: Number(id) < 40 ? 'single' : 'multi' }]));
  const answers = Object.fromEntries(ids.map((id) => [id, { correct: Number(id) < 48 }]));
  const round = { ids, answers };
  assert.deepEqual(roundScore(round, questions), { points: 80, graded: 60, complete: true });
  const retry = { ids: ['59'], answers: { '59': { correct: true } } };
  assert.equal(roundScore(retry, questions).points, 100);
  assert.equal(roundScore(round, questions).points, 80);
  assert.equal(roundScore({ ids, answers: { '0': answers['0'] } }, questions).points, 1.7);
  questions.set('essay', { type: 'essay' });
  const mixed = { ids: ['1', 'essay'], answers: { '1': answers['1'], essay: { correct: null } } };
  assert.deepEqual(roundScore(mixed, questions), { points: 50, graded: 1, complete: false });
  mixed.answers.essay = { correct: false, checks: [true, false, true] };
  assert.deepEqual(roundScore(mixed, questions), { points: 83.3, graded: 2, complete: true });
});

test('图片识别保留原件，旧图可补识别，并发校订不会被覆盖', async (t) => {
  const { dir, call } = fixture(t);
  const { id: course } = await call('create', { name: '图片样题' });
  const act = (action, fields = {}) => call(action, { course, ...fields });
  const base64 = readFileSync(new URL('./fixtures/choice-sample.png', import.meta.url)).toString('base64');
  const imported = await act('import', { role: 'sample', name: '考题.PNG', base64 });
  if (imported.warning?.includes('Tesseract')) return t.skip(imported.warning);
  assert.equal(imported.warning, '');
  const [d] = (await act('state')).docs;
  assert.deepEqual(inferCounts(d.markdown), { single: 1, multi: 1, judge: 0, essay: 0 });
  assert.equal((await act('original', { id: d.id })).base64, base64);
  const db = new DatabaseSync(join(dir, 'course-exam.sqlite'));
  t.after(() => db.close());
  function legacyVersion() {
    return Number(db.prepare('INSERT INTO versions(doc,markdown,warning) VALUES(?,?,?)')
      .run(d.id, '', '未识别文本编码或文档格式，可补录 Markdown').lastInsertRowid);
  }
  const old = legacyVersion();
  const recovered = await act('recognizeImage', { id: d.id, version: old });
  assert.equal(recovered.markdown, d.markdown);
  assert.ok(recovered.version > old);
  await assert.rejects(act('recognizeImage', { id: d.id, version: old }), /新版本|已有正文/);
  const previous = legacyVersion();
  const pending = act('recognizeImage', { id: d.id, version: previous });
  await act('revise', { id: d.id, version: previous, markdown: '人工校订' });
  await assert.rejects(pending, /已有新版本/);
  assert.equal((await act('state')).docs[0].markdown, '人工校订');
});

test('长截图连续题型标签计数，题干中的判断一词不增加判断题', () => {
  const sample = Array.from({ length: 15 }, (_, i) =>
    (i+1) + ' ”' + (i < 10 ? '单选' : '多选') + '  ' + (i+1) + '/15\n请判断下列步骤。\nA 核验\nB 登记'
  ).join('\n');
  assert.deepEqual(inferCounts(sample), { single: 10, multi: 5, judge: 0, essay: 0 });
  assert.deepEqual(inferCounts('单选题（共10题）\n' + sample), { single: 10, multi: 5, judge: 0, essay: 0 });
});

test('项目题库增量至百题，分批恢复、原文变式、抽卷轮换与轮次隔离', async (t) => {
  let serial = 0, calls = 0, failAt = 3;
  const { call, reopen } = fixture(t, ({ course, counts, requiredTopic }) => {
    if (++calls === failAt) throw Error('模拟模型中断');
    return Object.entries(counts).flatMap(([type, n]) => Array.from({ length: n }, () => ({
      type, stem: '归档情境 ' + ++serial, topic: requiredTopic || '流程' + serial % 9,
      source: course[0].key, quote: course[0].text, explanation: '依课程登记与核验。',
      options: type === 'judge' ? ['对', '错'] : ['登记', '核验', '跳过'], answer: type === 'multi' ? [0,1] : [0],
    })));
  });
  const { id: course } = await call('create', { name: 'FDE' });
  const act = (action, fields = {}) => call(action, { course, ...fields });
  for (const name of ['入场','验收','复盘']) {
    await act('import', { role: 'course', name: name+'.md', base64: Buffer.from(name+'按要求登记，再核验。').toString('base64') });
  }
  const { docs } = await act('state');
  const orig = await act('generate', { title: '已存试卷', config: [{version:docs[0].version}], counts:{single:3,multi:2,judge:0,essay:0} });
  const before = (await act('state')).papers[0];
  const counts = { single: 10, multi: 5, judge: 0, essay: 0 };
  await assert.rejects(act('fillBank', {target:100,counts}),/模拟模型中断/);
  reopen();
  const partial = await act('state');
  assert.ok(partial.questions.length>5 && partial.questions.length<100);
  await act('fillBank', {target:100,counts});
  const full = await act('state');
  assert.equal(full.questions.length,100);
  assert.equal(full.papers.length,1);
  assert.deepEqual(full.papers[0].ids,before.ids);
  assert.equal(new Set(full.questions.map((q)=>q.source.version)).size,3);
  const genCalls=calls;
  await act('fillBank',{target:100,counts});
  const first = await act('drawBank',{counts});
  const second = await act('drawBank',{counts});
  assert.equal(calls,genCalls);
  reopen();
  const state = await act('state');
  const papers = [first,second].map(({id})=>state.papers.find((p)=>p.id===id));
  assert.equal(new Set(papers.flatMap((p)=>p.ids)).size,30);
  for (const paper of papers) {
    const qs = state.questions.filter((q)=>paper.ids.includes(q.id));
    assert.equal(qs.filter((q)=>q.type==='single').length,10);
    assert.equal(qs.filter((q)=>q.type==='multi').length,5);
    assert.ok(qs.every((q)=>paper.config.some((v)=>v.version===q.source.version && v.sections.includes(q.source.index))));
  }
  const { id: round } = await act('start',{paper:first.id});
  assert.deepEqual((await act('state')).rounds.find((r)=>r.id===round).ids,papers[0].ids);
  const q = full.questions[0];
  const variant = await act('bankVariant',{q:q.id,type:'judge'});
  const v = (await act('state')).questions.find((r)=>r.id===variant.id);
  assert.equal(v.type,'judge');assert.equal(v.topic,q.topic);assert.equal(v.source.key,q.source.key);
  assert.notEqual(v.stem,q.stem);
  const practice = await act('practiceVariant', {q:q.id,type:'judge'});
  const updated = await act('state');
  const practiceRound = updated.rounds.find(r => r.id === practice.round);
  assert.equal(practiceRound.lesson.topic, q.topic);
  assert.deepEqual(practiceRound.ids,[practice.id]);
  assert.notEqual(practice.id,variant.id);
  assert.equal(updated.questions.find(x => x.id === practice.id).source.key,q.source.key);
  assert.deepEqual((await act('state')).papers.find((p)=>p.id===orig.id).ids,before.ids);
  await assert.rejects(act('drawBank',{counts:{...counts,essay:1}}),/议论需要/);
  const other=await call('create',{name:'OPC'});
  await assert.rejects(call('drawBank',{course:other.id,counts}),/现有 0/);
  await assert.rejects(call('bankVariant',{course:other.id,q:q.id,type:'judge'}),/找不到/);
});

test('移入与恢复项目保留原件及历史，彻底清理不影响来源文件和其他项目副本', async (t) => {
  const { call, dir, reopen } = fixture(t);
  const { id: course } = await call('demo');
  const db = new DatabaseSync(join(dir, 'course-exam.sqlite'));
  t.after(() => db.close());
  const act = (action, fields = {}) => call(action, { course, ...fields });
  const name = (await call('list')).courses[0].name;
  const remove = (mode, archived = false) => act('deleteProject', { name, mode, archived });
  const before = await act('state');
  const original = await act('original', { id: before.docs[0].id });
  const originalVersion = before.docs[0].version;
  const { id: other } = await call('create', { name: '其他项目' });
  const { ids: [copy] } = await call('copyFiles', { course: other, from: course, versions: [originalVersion] });
  await act('revise', { id: before.docs[0].id, version: originalVersion, markdown: '校订资料' });
  const { id: paper, round } = await act('drawBank', { counts: { single: 1, multi: 0, judge: 0, essay: 0 }, startNow: true });
  const quiz = (await act('state')).rounds.find((r) => r.id === round);
  await act('submit', { round, q: quiz.ids[0], value: [0] });
  await act('reusePaper', { paper, mode: 'existing', ids: quiz.ids, title: '复用卷' });
  const saved = await act('state');
  await assert.rejects(act('deleteProject', { name: '错误项目名', mode: 'purge', archived: false }), /重新确认/);
  await remove('keep');
  reopen();
  assert.equal((await call('list')).deleted[0].id, course);
  await assert.rejects(act('state'), /已删除/);
  await assert.rejects(call('projectFiles', { course: other, from: course }), /已删除/);
  const sameName = await call('create', { name });
  const restored = await act('restoreProject');
  assert.notEqual(restored.name, name);
  assert.deepEqual(await act('state'), saved);
  assert.deepEqual(await act('original', { id: before.docs[0].id }), original);
  assert.equal((await act('source', { version: originalVersion, full: true })).markdown, before.docs[0].markdown);

  const details = { name: restored.name, mode: 'purge', archived: false };
  db.exec("CREATE TRIGGER fail_deletion BEFORE DELETE ON questions BEGIN SELECT RAISE(ABORT,'模拟中断'); END");
  await assert.rejects(act('deleteProject', details), /模拟中断/);
  assert.deepEqual(await act('state'), saved);
  db.exec('DROP TRIGGER fail_deletion');
  await act('deleteProject', details);
  assert.equal((await call('list')).deleted.length, 0);
  assert.deepEqual(await call('original', { course: other, id: copy }), original);
  assert.equal((await call('state', { course: other })).docs[0].markdown, before.docs[0].markdown);
  assert.ok(await call('state', { course: sameName.id }));
  for (const table of ['answers','bank_draws','rounds','papers','questions','paper_origins','material_copies','project_lifecycle']) {
    assert.equal(db.prepare('SELECT count(*) n FROM ' + table).get().n, 0, table);
  }
  assert.equal(db.prepare('SELECT count(*) n FROM versions').get().n, 1);
  assert.equal(db.prepare('SELECT count(*) n FROM docs').get().n, 1);
});

test('已删除项目可永久清空，进行中的导入不能写回已删除项目', async (t) => {
  const { call } = fixture(t);
  const name = '导入中';
  const { id: course } = await call('create', { name });
  const importing = call('import', { course, role: 'course', name: '源.md', base64: Buffer.from('原文').toString('base64') });
  const blocked = assert.rejects(importing, /已删除|已发生变化/);
  await call('deleteProject', { course, name, mode: 'keep', archived: false });
  await blocked;
  await assert.rejects(call('deleteProject', { course, name, mode: 'purge', archived: false }), /重新确认/);
  await call('deleteProject', { course, name, mode: 'purge', archived: true });
  assert.deepEqual((await call('list')).deleted, []);
  await assert.rejects(call('restoreProject', { course }), /不存在/);
});

test('按无标签旧题的选项与答案识别题量，缺少证据时使用内置配比', () => {
  const single = '1. 遇到需求变更时，第一步是什么？\nA. 登记\nB. 执行\n答案：A';
  const multi = '2. 需要哪些材料？\nＡ．登记单\nＢ．估算表\nＣ．草稿\n正确答案：Ａ、Ｂ';
  const judge = '3. 变更可直接执行。\n答案：错';
  const essay = '4. 请说明变更流程并说明理由。\n参考答案：先登记，再评估。';
  assert.deepEqual(inferCounts(single), { single: 1, multi: 0, judge: 0, essay: 0 });
  assert.deepEqual(inferCounts([single, multi, judge, essay].join('\n')), { single: 1, multi: 1, judge: 1, essay: 1 });
  assert.deepEqual(inferCounts('1. 选出正确的步骤。\nA. 登记\nB. 核验\n【答案】\nAB'), { single: 0, multi: 1, judge: 0, essay: 0 });
  assert.deepEqual(inferCounts('1. 先核验后归档。\nA. 正确\nB. 错误\n答案：A'), { single: 0, multi: 0, judge: 1, essay: 0 });
  assert.deepEqual(inferCounts('只有封面和课程名称'), inferCounts(''));
});

test('样题规则随项目和版本保存，命卷、扩题、变式、补题及旧卷复用', async t => {
  let analyses = 0, serial = 0, failAnalysis = true, breakCitation = false;
  const inputs = [];
  const { call, reopen } = fixture(t, prompt => {
    inputs.push(prompt);
    return Object.entries(prompt.counts).flatMap(([type, n]) => Array.from({length: n}, () => ({
      type, topic: '变更', stem: '情境 ' + ++serial + ' 如何审批？', options: ['登记','执行'], answer: [0],
      source: prompt.course[0].key, quote: breakCitation && !prompt.assignedSource ? '找不到的测试引文' : prompt.course[0].text,
      explanation: '先登记后核验。'
    })));
  }, prompt => {
    assert.deepEqual(Object.keys(prompt).sort(), ['sample','task']);
    analyses++;
    if (failAnalysis) return {};
    return { ...sampleRuleFixture, stemStyle: prompt.sample.includes('新版') ? '新版设问' : '案例问首选动作' };
  });
  async function project(name) {
    const { id: course } = await call('create', {name});
    const act = (action, props = {}) => call(action, {course, ...props});
    for (const [role, text] of [['course','审批前应先登记变更请求并核验。'],['sample','1. 先做什么？\nA. 登记\nB. 执行\n答案：A']]) {
      await act('import', {role, name: role + '.md', base64: Buffer.from(text).toString('base64')});
    }
    const { docs } = await act('state');
    return {act, docs, config: docs.map(d => ({version:d.version}))};
  }
  const counts = {single:1,multi:0,judge:0,essay:0};
  const {act, docs, config} = await project('FDE');
  await assert.rejects(act('generate', {config, counts}), /样题分析/);
  assert.equal(inputs.length, 0);
  assert.deepEqual((await act('state')).sampleRules, {});
  failAnalysis = false;
  const {id:paper} = await act('generate', {config, counts});
  assert.deepEqual(inputs.at(-1).sampleRules, sampleRuleFixture);
  reopen();
  await act('fillBank', {target:2, counts, sampleVersion:docs[1].version});
  const base = (await act('state')).questions.at(-1);
  await act('bankVariant', {q:base.id, type:'single'});
  breakCitation = true;
  await act('replace',{paper,q:(await act('state')).papers[0].ids[0]});
  assert.ok(inputs.at(-1).assignedSource);
  breakCitation = false;
  assert.equal(analyses, 2);
  assert.ok(inputs.every(p => p.sampleRules.stemStyle === '案例问首选动作'));
  const {version} = await act('revise',{id:docs[1].id,version:docs[1].version,markdown:'新版单选题'});
  await act('generate', {config:[config[0],{version}], counts});
  assert.equal(inputs.at(-1).sampleRules.stemStyle, '新版设问');
  await act('reusePaper', {paper,mode:'fresh',title:'旧版再练',counts});
  assert.deepEqual(inputs.at(-1).sampleRules, sampleRuleFixture);
  assert.equal(analyses,3);
  await act('generate',{config:[config[0]],counts});
  assert.equal(inputs.at(-1).sampleRules, undefined);
  assert.equal(analyses,3);
  const other = await project('OPC');
  await other.act('generate',{config:other.config,counts});
  assert.equal(analyses,4);
});

test('扩库按库存补缺，等价权重、零权重和已超配题型', async () => {
  const { validPattern, expansionPlan } = await import('../src/bank.mjs');
  const stock = [...Array(221).fill({type:'single'}), ...Array(110).fill({type:'multi'})];
  for (const [single,multi] of [[2,1],[4,2],[80,40]]) {
    const pattern = {single,multi,judge:0,essay:0};
    assert.ok(validPattern(pattern));
    assert.deepEqual(expansionPlan(stock,pattern,69), {single:46,multi:23,judge:0,essay:0});
  }
  assert.deepEqual(expansionPlan(stock,{single:1,multi:0,judge:0,essay:0},69), {single:69,multi:0,judge:0,essay:0});
  assert.deepEqual(expansionPlan(stock,{single:1,multi:5,judge:0,essay:0},10), {single:0,multi:10,judge:0,essay:0});
  assert.equal(validPattern({single:0,multi:0,judge:0,essay:0}),false);
});

test('扩库保留合格题、过滤超额和重复，三次后报告缺口并可续补', async t => {
  let obstruct = true, serial = 0;
  const requests = [];
  const {call,reopen} = fixture(t, ({counts,course}) => {
    requests.push({...counts});
    const row = type => ({
      type, stem:'入库题 ' + ++serial, topic:'归档', source:course[0].key, quote:course[0].text,
      options:['记录','核验','忽略'], answer:type === 'multi' ? [0,1] : [0], explanation:'依课程登记。'
    });
    if (obstruct && requests.length === 1) {
      const first = row('single');
      return {questions:[row('essay'), first, first, {...row('single'),answer:[8]}, row('single'), row('single'), row('single'), row('single')]};
    }
    if (obstruct) return [];
    return {items:Object.entries(counts).flatMap(([type,n]) => Array.from({length:n},()=>row(type)))};
  });
  const {id:course} = await call('create',{name:'增量验收'});
  const act = (action,fields) => call(action,{course,...fields});
  await act('import',{name:'讲义.md',role:'course',base64:Buffer.from('归档时要登记和核验。').toString('base64')});
  const run = () => act('fillBank',{target:6,counts:{single:80,multi:40,judge:0,essay:0}});
  await assert.rejects(run(),/多选 2 道。已入库 4 \/ 6 道/);
  assert.deepEqual(requests.map(c=>[c.single,c.multi]),[[4,2],[0,2],[0,2]]);
  const {questions} = await act('state');
  assert.equal(questions.length,4);
  assert.equal(new Set(questions.map(q=>q.stem)).size,4);
  reopen(); obstruct=false;
  await run();
  assert.deepEqual(requests.at(-1),{single:0,multi:2,judge:0,essay:0});
  const final = (await act('state')).questions;
  assert.deepEqual(final.slice(0,4).map(q=>q.id),questions.map(q=>q.id));
  assert.equal(final.filter(q=>q.type==='multi').length,2);
});

test('学员画像、学习地图与分龄讲解支持缓存、临时切换与版本失效', async t => {
  let mapCalls = 0, explainCalls = 0;
  const seenAudiences = [];
  const {call} = fixture(t, (input) => {
    if (input.task === 'knowledgeMap') {
      mapCalls++;
      return {
        units: [{
          title: '第一单元：基础概念',
          summary: '掌握核心流程',
          points: [{ topic: '归档核验', summary: '归档时必须登记与核验', sourceKeys: [input.course[0].key, 'invalid#99'] }],
        }],
      };
    }
    if (input.task === 'explainTopic') {
      explainCalls++;
      seenAudiences.push(input.audience);
      return { content: `【${input.audience.tier}】${input.topic}讲解（${input.audience.customNote || '默认'}）` };
    }
    return [];
  });
  const {id:course} = await call('create',{name:'学习地图验收'});
  const act = (action,fields) => call(action,{course,...fields});
  const imported = await act('import',{name:'课程.md',role:'course',base64:Buffer.from('# 第一章\n归档时要登记和核验。').toString('base64')});

  await assert.rejects(act('saveProfile',{tier:'unknown',note:''}),/有效的学员档位/);
  const saved = await act('saveProfile',{tier:'primary',note:'三年级，喜欢恐龙'});
  assert.deepEqual(saved.profile,{tier:'primary',note:'三年级，喜欢恐龙'});
  assert.deepEqual((await act('state')).profile,{tier:'primary',note:'三年级，喜欢恐龙'});

  const m1 = await act('generateMap');
  assert.equal(m1.cached,false);
  assert.equal(mapCalls,1);
  assert.equal(m1.map.units[0].points[0].sourceKeys.length,1);
  const m2 = await act('generateMap');
  assert.equal(m2.cached,true);
  assert.equal(mapCalls,1);
  const m3 = await act('generateMap',{force:true});
  assert.equal(m3.cached,false);
  assert.equal(mapCalls,2);

  const e1 = await act('explainTopic',{topic:'归档核验'});
  assert.equal(e1.cached,false);
  assert.equal(explainCalls,1);
  assert.match(e1.content,/小学 \/ 启蒙.*三年级，喜欢恐龙/);
  const e2 = await act('explainTopic',{topic:'归档核验'});
  assert.equal(e2.cached,true);
  assert.equal(explainCalls,1);
  const e3 = await act('explainTopic',{topic:'归档核验',tier:'adult'});
  assert.equal(e3.cached,false);
  assert.equal(explainCalls,2);
  assert.match(e3.content,/大学 \/ 职场 \/ 考证/);

  const doc = (await act('state')).docs[0];
  await act('revise',{id:doc.id,version:doc.version,markdown:'# 第一章\n归档时要登记、核验并留存凭证。'});
  assert.equal((await act('state')).knowledgeMap,null);
  const m4 = await act('generateMap');
  assert.equal(m4.cached,false);
  assert.equal(mapCalls,3);

  await call('deleteProject',{course,name:'学习地图验收',archived:false,mode:'purge'});
  assert.equal((await call('list')).courses.length,0);
});

test('间隔重复调度与题目收藏支持到期复习、取消收藏与永久清理', async t => {
  const {call} = fixture(t, () => []);
  const {id:course} = await call('demo');
  const act = (action,fields) => call(action,{course,...fields});
  const init = await act('state');
  const q1 = init.questions.find(q => q.type === 'single');
  const wrong = q1.answer[0] === 0 ? [1] : [0];

  const {id:r1} = await act('start',{paper:init.papers[0].id});
  await act('submit',{round:r1,q:q1.id,value:wrong});
  assert.ok((await act('state')).dueIds.includes(q1.id));

  const {id:rDue} = await act('dueReview');
  await act('submit',{round:rDue,q:q1.id,value:q1.answer});
  assert.ok(!(await act('state')).dueIds.includes(q1.id));

  assert.equal((await act('toggleBookmark',{q:q1.id})).bookmarked,true);
  assert.deepEqual((await act('state')).bookmarks,[q1.id]);
  const {id:rBm} = await act('bookmarkRetry');
  assert.ok(rBm);
  assert.equal((await act('toggleBookmark',{q:q1.id})).bookmarked,false);
  assert.deepEqual((await act('state')).bookmarks,[]);
  await assert.rejects(act('bookmarkRetry'),/暂无已收藏/);
});

test('错题小练最多 5 题，按错次排序，保留整组重练并排除已订正题', async t => {
  const {call, reopen} = fixture(t, () => []);
  const {id:course} = await call('demo');
  const act = (action,fields) => call(action,{course,...fields});
  const {questions} = await act('state');
  const counts = {single:3, multi:1, judge:1, essay:1};
  const {round} = await act('drawBank',{counts,startNow:true});
  for (const q of questions) {
    const value = q.type === 'essay' ? '待补充' : [q.answer[0] === 0 ? 1 : 0];
    await act('submit',{round,q:q.id,value});
    if (q.type === 'essay') await act('self',{round,q:q.id,checks:q.rubric.map(() => false)});
  }
  const {id:full} = await act('retry');
  assert.equal((await act('state')).rounds[0].ids.length,6);
  const first = questions[0];
  await act('submit',{round:full,q:first.id,value:[0]});
  const before = await act('state');
  const {id:group} = await act('retry',{smallGroup:true});
  reopen();
  const current = (await act('state')).rounds[0];
  assert.deepEqual(current.ids,before.mistakes.slice(0,5).map(m => m.id));
  assert.equal(current.ids[0],first.id);
  for (const id of current.ids) {
    const q = questions.find(q => q.id === id);
    await act('submit',{round:group,q:id,value:q.type === 'essay' ? '已补充' : q.answer});
    if (q.type === 'essay') await act('self',{round:group,q:id,checks:q.rubric.map(() => true)});
  }
  await act('retry',{smallGroup:true});
  assert.deepEqual((await act('state')).rounds[0].ids,[before.mistakes[5].id]);
});

test('升级旧讲解并保留所有新版，按讲法、题目和项目隔离，恢复和清空遵循项目生命周期', async t => {
  let calls = 0;
  const { call, dir, reopen } = fixture(t, () => ({ content: '讲解 ' + ++calls + '。后续例子。' }));
  const { id: course } = await call('demo');
  const state = await call('state', { course });
  const q = state.questions[0];
  const base = { course, topic: q.topic, sourceKeys: [q.source.key] };
  const history = fields => call('explanationHistory', { ...base, ...fields });
  const generate = fields => call('explainTopic', { ...base, includeHistory: true, ...fields });
  const db = new DatabaseSync(join(dir, 'course-exam.sqlite'));
  t.after(() => db.close());
  db.prepare('INSERT INTO topic_explanations VALUES(?,?,?)').run(course,
    JSON.stringify([q.topic, '', base.sourceKeys, 'adult', '']), '旧版讲解');
  reopen();
  const legacy = await history();
  assert.equal(legacy.content, '旧版讲解');
  assert.equal(legacy.versions[0].createdAt, null);
  assert.equal((await generate()).content, legacy.content);
  assert.equal(calls, 0);
  const v2 = await generate({ force: true });
  const v3 = await generate({ force: true });
  assert.deepEqual(v3.versions.map(v => v.number), [3, 2, 1]);
  assert.ok(v3.versions[0].createdAt > 0);
  assert.equal(v3.versions[0].summary, '讲解 2');
  assert.equal((await generate({ tier: 'primary' })).versions.length, 1);
  assert.equal((await generate({ questionId: q.id })).versions.length, 1);
  assert.equal((await history({ questionId: state.questions[1].id })).versions.length, 0);
  reopen();
  assert.equal((await history()).versionId, v3.versionId);
  assert.equal((await history({ versionId: v2.versionId })).content, v2.content);
  assert.equal((await history({ versionId: legacy.versionId })).content, '旧版讲解');
  assert.equal((await history()).versions.length, 3);
  assert.equal((await history({ tier: 'primary' })).content, '讲解 3。后续例子。');
  assert.equal((await call('state', { course })).profile.tier, 'adult');
  await assert.rejects(history({ tier: 'primary', versionId: v3.versionId }), /未找到/);
  await assert.rejects(history({ questionId: q.id, versionId: v3.versionId }), /未找到/);
  const other = await call('create', { name: '另一个项目' });
  await call('import', {course:other.id, name:'课程.md',role:'course',base64:Buffer.from('课程').toString('base64')});
  await assert.rejects(history({ course: other.id, versionId: v3.versionId }), /未找到/);
  await assert.rejects(history({ course: other.id, questionId: q.id }), /找不到/);
  assert.equal(calls, 4);
  const deletion = { course, name: state.name ?? (await call('list')).courses.find(c => c.id === course).name, archived: false };
  await call('deleteProject', { ...deletion, mode: 'keep' });
  await assert.rejects(history(), /已删除/);
  await call('restoreProject', { course });
  assert.equal((await history()).versions.length, 3);
  await call('deleteProject', { ...deletion, mode: 'purge' });
  reopen();
  for (const table of ['topic_explanations', 'explanation_versions'])
    assert.equal(db.prepare('SELECT count(*) AS n FROM ' + table + ' WHERE course=?').get(course).n, 0);
});

test('旧资料或要求只作历史回看，生成失败、取消和无效内容均不覆盖旧版', async t => {
  let calls = 0;
  const controller = new AbortController();
  const { call } = fixture(t, () => {
    calls++;
    if (calls === 3) return { content: '  ' };
    if (calls === 4) controller.abort();
    return { content: '第 ' + calls + ' 次结果' };
  });
  const { id: course } = await call('demo');
  const base = { course, topic: '变更审批' };
  const history = () => call('explanationHistory', base);
  const generate = signal => call('explainTopic', { ...base, force: true, includeHistory: true }, signal);
  assert.equal((await history()).content, '');
  const first = await generate();
  await call('saveProfile', {course, tier: 'adult', note: '使用案例'});
  assert.equal((await history()).versions[0].noteChanged, true);
  const second = await generate();
  await call('saveProfile', {course, tier: 'adult', note: ''});
  assert.equal((await history()).versionId, first.versionId);
  const doc = (await call('state', { course })).docs.find(d => d.role === 'course');
  await call('revise', { course, id:doc.id, version:doc.version, markdown: '# 变更审批\n新规则' });
  const old = await history();
  assert.equal(old.versionId, second.versionId);
  assert.ok(old.versions.every(v => v.sourceChanged));
  assert.equal(calls, 2);
  await assert.rejects(generate(), /未返回有效讲解/);
  await assert.rejects(generate(controller.signal), { name: 'AbortError' });
  assert.deepEqual(await history(), old);
  const fresh = await generate();
  assert.equal(fresh.versions.length, 3);
  assert.equal(fresh.versions[0].sourceChanged, false);
  assert.equal((await history()).content, fresh.content);
});

test('考试乱序改答与重开只保留草稿，交卷才判分、记错题和安排复习', async t => {
  const { call, reopen } = fixture(t);
  const { id: course } = await call('demo');
  const act = (action, fields = {}) => call(action, { course, ...fields });
  const { papers: [paper] } = await act('state');
  const [single, multi, judge, essay] = paper.ids;
  const { id: round } = await act('exam', { paper: paper.id });
  const draft = { round, revision: 0, position: 3, values: { [essay]: '先登记', [single]: [0] } };
  assert.deepEqual(await act('saveExam', draft), { revision: 1 });
  await assert.rejects(act('submit', { round, q: single, value: [0] }), /整卷/);
  await assert.rejects(act('self', { round, q: essay, checks: [true] }), /请先提交/);
  await assert.rejects(act('saveExam', draft), /其他窗口/);
  await assert.rejects(act('saveExam', { ...draft, revision: 1, values: { [single]: [9] } }), /有效选项/);
  await assert.rejects(act('saveExam', { ...draft, revision: 1, values: { fake: [0] } }), /不在本场/);
  const other = await call('create', { name: '另一个项目' });
  await assert.rejects(call('handIn', { course: other.id, round, revision: 1, allowBlanks: true }), /不存在/);
  reopen();
  const s = await act('state');
  assert.deepEqual(s.rounds[0].draft, { revision: 1, position: 3, values: draft.values });
  assert.deepEqual(s.rounds[0].answers, {});
  assert.equal(s.mistakes.length + s.dueIds.length, 0);
  assert(s.topics.every(x => !x.first));
  await act('saveExam', { round, revision: 1, position: 1, values: { ...draft.values, [single]: [1], [multi]: [0] } });
  await assert.rejects(act('handIn', { round, revision: 1, allowBlanks: true }), /其他窗口/);
  await assert.rejects(act('handIn', { round, revision: 2 }), /未作答/);
  assert.deepEqual((await act('state')).rounds[0].answers, {});
  const submit = () => act('handIn', { round, revision: 2, allowBlanks: true });
  await submit();
  const after = await act('state');
  const r = after.rounds[0];
  assert(!r.draft);
  assert.equal(r.answers[single].correct, true);
  assert.equal(r.answers[multi].correct, false);
  assert.deepEqual(r.answers[judge].value, []);
  assert.equal(r.answers[essay].correct, null);
  assert.deepEqual(new Set(after.mistakes.map(m => m.id)), new Set([multi, judge]));
  assert.deepEqual(new Set(after.dueIds), new Set([multi, judge]));
  await submit();
  assert.deepEqual((await act('state')).rounds[0], r);
  await assert.rejects(act('saveExam', draft), /已提交/);
  await act('self', { round, q: essay, checks: [true, true, false] });
  assert.deepEqual(roundScore((await act('state')).rounds[0], new Map(s.questions.map(q => [q.id,q]))),
    { points: 41.7, graded: 4, complete: true });
  const old = await act('start', { paper: paper.id });
  assert.equal((await act('submit', { round: old.id, q: single, value: [1] })).correct, true);
});

test('60 题考试支持首尾跳转、清空、等价分数、整卷提交与草稿清理', async t => {
  const { call, dir } = fixture(t);
  const name = '数学考试';
  const { id: course } = await call('create', { name });
  const act = (action, fields = {}) => call(action, { course, ...fields });
  const rows = Array.from({ length: 60 }, (_,i) => ({
    type:'fill', topic:'分数', stem:'计算 ' + (i+1) + '÷' + (2*i+2),
    reference:'1/2', explanation:'分母是分子的两倍。',
  }));
  await act('saveMath', { title:'分数', rows });
  const counts = { single:0, multi:0, judge:0, essay:0, fill:60 };
  const { round, id: paper } = await act('drawBank', { counts, startNow:true, exam:true });
  const { ids } = (await act('state')).rounds[0];
  await act('saveExam', { round, position:59, revision:0, values:{ [ids[59]]:'4' } });
  await act('saveExam', { round, position:0, revision:1, values:{} });
  assert.deepEqual((await act('state')).rounds[0].draft.values, {});
  await act('saveExam', { round, position:59, revision:2, values:Object.fromEntries(ids.map(id => [id,'0.5'])) });
  await act('handIn', { round, revision:3 });
  const s = await act('state');
  assert.equal(roundScore(s.rounds[0], new Map()).points, 100);
  const next = await act('exam', { paper });
  await act('deleteProject', { name, mode:'keep', archived:false });
  await act('restoreProject');
  assert.equal((await act('state')).rounds[0].id, next.id);
  await act('deleteProject', { name, mode:'purge', archived:false });
  const db = new DatabaseSync(join(dir, 'course-exam.sqlite'), { readOnly:true });
  try { assert.equal(db.prepare('SELECT count(*) AS n FROM exam_drafts').get().n, 0); }
  finally { db.close(); }
});
