import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { openStore } from '../src/store.mjs';
import { equivalent, graphProblem } from '../src/math.mjs';
import { mathHtml } from '../src/formula.mjs';
import { worksheet } from '../src/worksheet.mjs';
import { grade, inferCounts, roundScore } from '../src/exam.mjs';
import { expansionCounts } from '../src/bank.mjs';

const img =
  'data:image/png;base64,' +
  readFileSync(new URL('./fixtures/choice-sample.png', import.meta.url)).toString('base64');
async function setup(t) {
  const dir = mkdtempSync(join(tmpdir(), 'wtt-math-'));
  const requests = [],
    files = [];
  const route = { provider: 'mock', model: 'vision' };
  const services = {
    agentDefaultModel: { currentSelection: () => route },
    modelController: {
      catalog: () => ({
        groups: [
          {
            id: 'mock',
            models: [
              { id: 'vision', inputModalities: ['text', 'image'] },
              { id: 'plain', inputModalities: ['text'] },
            ],
          },
        ],
        routableProviders: ['mock'],
      }),
    },
    attachments: {
      saveImage: async (file) => {
        files.push(file);
        return { id: files.length };
      },
    },
    llm: {
      prepareCall: async () => ({
        config: {},
        async *stream({ messages }) {
          const [text, ...images] = messages[0].content;
          const prompt = JSON.parse(text.text);
          requests.push({ images, prompt });
          const q = graphProblem('直角三角形', 3, 4);
          const data =
            prompt.task === 'review'
              ? { steps: ['逐项核对'], checks: [true, false], cause: '看图' }
              : ['transcribe', 'handwriting'].includes(prompt.task)
                ? { markdown: '识别文字' }
                : prompt.task
                  ? { questions: [q] }
                  : [{ ...q, source: prompt.course[0].key }];
          yield { type: 'text-delta', text: JSON.stringify(data) };
        },
      }),
    },
  };
  const db = openStore(dir, { get: (k) => services[k] });
  t.after(() => {
    db.close();
    rmSync(dir, { recursive: true, force: true });
  });
  const { id: course } = await db.dispatch({ action: 'create', name: '几何' });
  const call = (action, p = {}) => db.dispatch({ action, course, ...p });
  return { course, call, requests, files };
}
test('等价判定保留变量、符号、指数与定义域', () => {
  for (const [a, b] of [
    ['1/2', '50%'],
    ['−0.50', '$\\frac{-1}{2}$'],
    ['(x-1)^2', 'x²-2x+1'],
    ['2√2', '$\\sqrt{8}$'],
    ['1.25', '5/4'],
  ])
    assert.ok(equivalent(a, b), a);
  for (const [a, b] of [
    ['x²', 'x2'],
    ['1/0', '1'],
    ['x/x', '1'],
    ['x', 'y'],
    ['x²', '-x²'],
    ['-1/3', '1/3'],
    ['1/3', '0.3333'],
    ['globalThis.process.exit()', '0'],
    ['x^100000', '1'],
  ])
    assert.ok(!equivalent(a, b), a);
  assert.ok(grade({ type: 'fill', reference: '5 cm', aliases: ['5厘米'] }, '5厘米'));
  assert.equal(inferCounts('填空题\n1. a\n2. b').fill, 2);
  assert.equal(expansionCounts([], { fill: 1, single: 0, multi: 0, judge: 0, essay: 0 }, 15).fill, 15);
});
test('参数图答案、离线数学排版与学员卷隔离', () => {
  const q = graphProblem('直角三角形', 2, 2);
  assert.ok(grade(q, '√8'));
  assert.equal(graphProblem('一次函数', -3, 4).reference, '-2');
  assert.equal(graphProblem('二次函数', 3, -4, 1).reference, '5');
  assert.throws(() => graphProblem('直角三角形', 0, 2));
  assert.match(mathHtml('$\\frac{1}{2}$'), /<mfrac>/);
  assert.doesNotMatch(mathHtml('<script>$\\htmlClass{abc}{x}$'), /<script|class="abc"/);
  const html = worksheet('数学', [{ ...q, figure: 'id' }], false, { id: img });
  assert.match(html, /<img src="data:image\/png/);
  assert.match(html, /<math/);
  assert.doesNotMatch(html, /根据勾股定理/);
  assert.match(worksheet('数学', [q], true), /根据勾股定理/);
});
test('核对入库、题图隔离、抽题、错因重练、恢复和副本', async (t) => {
  const { call, course } = await setup(t);
  const q = { ...graphProblem('直角三角形', 3, 4), image: img };
  await assert.rejects(
    call('saveMath', { title: '练习', rows: [q, { ...q, stem: '新题', reference: '' }] }),
    /标准答案/,
  );
  assert.equal((await call('state')).docs.length, 0);
  const { id, ids } = await call('saveMath', { title: '练习', rows: [q] });
  const s = await call('state'),
    figure = s.questions[0].figure;
  assert.equal((await call('figure', { id: figure })).image, img);
  assert.match(s.docs[0].markdown, /wtt:/);
  const { id: round } = await call('start', { paper: id });
  assert.equal((await call('submit', { q: ids[0], round, value: '6' })).correct, false);
  await call('errorCause', { q: ids[0], cause: '计算' });
  assert.equal((await call('state')).errorCauses[ids[0]], '计算');
  await assert.rejects(call('retry', { cause: '读题' }), /暂无/);
  const retry = await call('retry', { cause: '计算' });
  assert.equal((await call('submit', { q: ids[0], round: retry.id, value: '10/2' })).correct, true);
  assert.equal((await call('state')).mistakes[0].pending, false);
  const drawn = await call('drawBank', {
    title: '抽题',
    counts: { single: 0, multi: 0, judge: 0, essay: 0, fill: 1 },
  });
  assert.ok(drawn.id);
  const other = (await call('create', { name: '复习' })).id;
  await assert.rejects(call('figure', { id: figure, course: other }), /找不到/);
  await call('copyFiles', { from: course, course: other, versions: [s.docs[0].version] });
  await call('deleteProject', { archived: false, name: '几何', mode: 'keep' });
  await call('restoreProject');
  assert.equal((await call('figure', { id: figure })).image, img);
  await call('deleteProject', { archived: false, name: '几何', mode: 'purge' });
  assert.equal((await call('figure', { id: figure, course: other })).image, img);
});
test('图片识别、图文命题、变式、手写核对均走 DSH 视觉附件，审核前不计分', async (t) => {
  const { call, requests, files } = await setup(t);
  await assert.rejects(
    call('readMath', { task: 'read', image: img, selection: { provider: 'mock', model: 'plain' } }),
    /只接受文字/,
  );
  assert.equal(files.length, 0);
  const read = await call('readMath', { task: 'read', image: img });
  assert.equal(read.questions.length, 1);
  assert.equal((await call('state')).questions.length, 0);
  const markdown = '![配图](assets/geo.png)\n已知两直角边为 3 和 4。';
  const base64 = Buffer.from(markdown).toString('base64');
  const d = await call('import', { role: 'course', name: '图形.md', base64, figures: { 'geo.png': img } });
  assert.equal((await call('original', { id: d.id })).base64, base64);
  const doc = (await call('state')).docs[0];
  assert.match(doc.markdown, /wtt:/);
  const scanned = await call('readMath', { task: 'read', text: doc.markdown });
  assert.equal(scanned.figureOrder.length, 1);
  assert.equal(requests.at(-1).images.length, 1);
  assert.equal((await call('readMath', { task: 'handwriting', image: img })).markdown, '识别文字');
  await call('generate', {
    counts: { single: 0, multi: 0, judge: 0, essay: 0, fill: 1 },
    config: [{ version: doc.version }],
  });
  assert.equal(requests.at(-1).images[0].type, 'image');
  assert.equal(requests.at(-1).prompt.course[0].imageNumber, 1);
  const s = await call('state');
  assert.ok(s.questions[0].figure);
  await call('mathVariant', { q: s.questions[0].id, strategy: '变式' });
  assert.equal(requests.at(-1).images.length, 1);
  const { id, ids } = await call('saveMath', {
    title: '解答',
    rows: [
      { ...read.questions[0], stem: '列出证明步骤', type: 'essay', image: img, rubric: ['列式', '计算'] },
    ],
  });
  const { id: round } = await call('start', { paper: id });
  await call('submit', { round, q: ids[0], value: '手写过程' });
  const r = await call('mathReview', { round, q: ids[0], image: img });
  assert.deepEqual(r.checks, [true, false]);
  assert.equal(requests.at(-1).images.length, 2);
  assert.equal((await call('state')).rounds[0].answers[ids[0]].correct, null);
  await call('self', { round, q: ids[0], checks: r.checks });
  const end = await call('state');
  assert.equal(roundScore(end.rounds[0], new Map(end.questions.map((q) => [q.id, q]))).points, 50);
});
test('拒绝损坏图片，整页课程只给模型参考，题目不直接展示原卷', async (t) => {
  const { call, requests } = await setup(t);
  const q = graphProblem('直角三角形', 3, 4);
  assert.ok(grade(q, '√25'));
  assert.ok(!grade(q, '−√25'));
  await assert.rejects(
    call('saveMath', { title: '坏图', rows: [{ ...q, image: 'https://example.invalid/a.png' }] }),
    /PNG/,
  );
  const base64 = Buffer.from('![原图](a.png)\n右侧为作答区域').toString('base64');
  await call('import', { role: 'course', name: '原题.md', base64, figures: { 'a.png': img } });
  const { version } = (await call('state')).docs[0];
  await call('generate', {
    config: [{ version }],
    counts: { single: 0, multi: 0, judge: 0, essay: 0, fill: 1 },
  });
  assert.equal(requests.at(-1).prompt.course[0].referenceOnly, true);
  assert.equal((await call('state')).questions[0].figure, undefined);
});
