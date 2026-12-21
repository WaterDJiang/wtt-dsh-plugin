import test from 'node:test';
import assert from 'node:assert/strict';
import { textPlan, projectDelegation } from '../src/bot-delegation.mjs';

const people = [{ id: 'writer', selectedSkills: ['screenplay'] }];
const step = { title: '脚本', instruction: '写一个 12 秒的故事', assistantId: 'writer' };
const plan = (steps, required = []) => textPlan({ title: '短剧', steps }, people, ['screenplay'], required);

test('委托按前序真实版本执行，带上项目角色的技能，按交付要求独立成卡', () => {
  const raw = [step, { ...step, title: '分镜' }, { ...step, title: 'AI 视频生成提示词', dependsOn: [1] }];
  const actual = plan(raw, ['剧本', '分镜', '视频提示词']);
  assert.deepEqual(
    actual.steps.map((s) => s.dependsOn),
    [[], [1], [1, 2]],
  );
  assert.ok(actual.steps.every((s) => s.type === 'text' && s.selectedSkills[0] === 'screenplay'));
  assert.throws(() => plan(raw, ['剧本', '资产卡']), /独立/);
  assert.throws(() => plan(raw, ['分镜', '剧本']), /独立/);
  assert.throws(() => plan([{ ...step, title: '剧本分镜' }], ['剧本', '分镜']), /独立/);
});

test('模型不决定画布、媒体生成、执行器、文件、授权或未登记的角色和技能', () => {
  for (const extra of [
    { type: 'video' },
    { canvasId: 'other' },
    { executor: 'codex' },
    { authorized: true },
    { path: 'other' },
    { selectedSkills: ['secret'] },
    { assistantId: 'other' },
    { dependsOn: [1] },
    { instruction: '/other 写故事' },
  ])
    assert.throws(() => plan([{ ...step, ...extra }]));
  assert.throws(() => plan([]));
  assert.throws(() => plan(Array(9).fill(step)));
});

test('工作台拒绝查询其他画布和原生会话的委托', () => {
  const service = { store: { getCanvasTitle: () => ({}) } };
  const read = projectDelegation({ get: () => service }, () => ({
    get: () => ({
      db: {
        prepare: () => ({
          get: (id) => ({
            data: JSON.stringify({ origin: id, requirementId: 'first' }),
          }),
        }),
      },
    }),
  })).status;
  assert.throws(() => read({ id: 'bot', target: { projectId: 'p', canvasId: 'second' } }), /不属于/);
  assert.throws(() => read({ id: 'wechat', target: { projectId: 'p', canvasId: 'first' } }), /不属于/);
});
