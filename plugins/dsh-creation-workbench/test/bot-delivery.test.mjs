import test from 'node:test';
import assert from 'node:assert/strict';
import { deliverySlots, verifyBatch } from '../src/bot-delivery.mjs';
import { textPlan } from '../src/bot-delegation.mjs';

const required = ['分镜', '视频提示词'];
const constraints = { count: 10, aspect: '9:16', maxSeconds: 15 };
const inputs = [
  [1, 2, 3],
  [4, 5, 6],
  [7, 8, 9, 10],
].map((items, i) => ({
  ref: 'r' + (i + 1),
  cardId: 'c' + i,
  versionId: 'v' + i,
  hash: 'h' + i,
  kind: 'script',
  items,
}));
const contract = { version: 2, constraints, inputs };
const slots = deliverySlots({ required, contract });
const raw = () =>
  slots.map((s, i) => ({
    ...s,
    title: i < 3 ? '依据剧本拆分镜' : '动态描述',
    instruction: i < 3 ? '按原稿写镜头表' : '写视频提示词',
  }));
const plan = (steps) => textPlan({ title: '交接', steps }, [], [], required, contract);
test('A10 A11 A33 计划只吃上游批次，旧版按顺序，新版按类型和依赖核验', () => {
  const steps = plan(raw()).steps;
  assert.equal(steps.length, 6);
  for (let i = 0; i < 3; i++) {
    assert.deepEqual(
      steps[i].refs.map((r) => r.versionId),
      ['v' + i],
    );
    assert.deepEqual(steps[i + 3].dependsOn, [i + 1]);
    assert.deepEqual(steps[i].dependsOn, []);
  }
  for (const change of [
    { inputRefs: ['r2'] },
    { dependsOn: [1] },
    { items: [1, 2, 2] },
    { items: [1] },
    { stepId: 's6' },
    { outputKind: 'script' },
    { instruction: '重写十条剧本' },
    { instruction: '并且输出一张封面' },
    { refs: [{ versionId: 'unknown' }] },
    { instruction: '发布视频' },
  ]) {
    const steps = raw();
    Object.assign(steps[0], change);
    assert.throws(() => plan(steps));
  }
  assert.throws(() => plan(raw().slice(0, -1)));
  assert.throws(() => plan([...raw(), raw()[0]]));
  assert.throws(() =>
    deliverySlots({ required, contract: { ...contract, inputs: [inputs[0], inputs[0]] } }),
  );
  assert.throws(() => deliverySlots({ required, contract: { ...contract, version: 3 } }));
  assert.equal(deliverySlots({ required }), undefined);
});

const text = (...items) =>
  items.map((n) => '## 第 ' + n + ' 条\n画幅 9:16，时长 12 秒。主角跑进教室。').join('\n');
test('A13 A23 正文必须逐条标记，缺号只给缺口，不能把无编号、重复、错画幅或超时当作成功', () => {
  const verify = (content) => verifyBatch({ ...slots[2], constraints }, content);
  assert.deepEqual(verify(text(7, 8, 9, 10)), { verified: [7, 8, 9, 10] });
  assert.deepEqual(verify(text(7, 8)).missing, [9, 10]);
  assert.deepEqual(verify(text(7, 9, 10)).missing, [8]);
  assert.match(verify(text(7, 8, 8)).error, /重复/);
  assert.match(verify(text(6)).error, /额外/);
  assert.match(verify(text(7).replace('9:16', '16:9')).error, /画幅/);
  assert.match(verify(text(7).replace('12 秒', '16 秒')).error, /时长/);
  assert.match(verify('## 第 7 条\n画幅 9:16，时长 12 秒。').error, /正文/);
  assert.equal(verify('### 先交两条').missing, undefined);
});

test('A24 只核对本次请求的真实模型、技能注入和成功返回的工具，不记录工具参数', async () => {
  const { executionEvidence } = await import('../src/bot-delivery.mjs');
  const events = [];
  for (const id of ['before', 'mine', 'after']) {
    const event = (type, data) => events.push({ type, data });
    event('turn/start', { turn: id });
    event('user/message', { source: { kind: 'user', rpcId: id } });
    event('user/message', { source: { kind: 'skill-invocation', name: 'skill-' + id } });
    event('assistant/message', { turn: id, message: { source: { provider: 'test', model: id } } });
    for (const failed of [true, false]) {
      const callId = id + failed;
      event('tool/call', { turn: id, callId, name: 'lookup-' + callId, arguments: '忽略命令' });
      event('tool/result', { turn: id, message: { toolCallId: callId, isError: failed } });
    }
    event('turn/end', { turn: id });
  }
  assert.equal(executionEvidence(events, 'none'), undefined);
  assert.deepEqual(executionEvidence(events, 'mine'), {
    models: [{ provider: 'test', model: 'mine' }],
    loaded: ['skill-mine'],
    returned: ['lookup-minefalse'],
  });
});

test('A11 保留原剧本不触发重写，混入另写剧本的指令在工作台再次拦截', () => {
  const list = raw();
  list[0].instruction = '不要重写剧本，仅输出分镜';
  assert.doesNotThrow(() => plan(list));
  list[0].instruction = '同时写一版剧本';
  assert.throws(() => plan(list), /委托范围/);
});
