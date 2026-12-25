import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { DatabaseSync } from 'node:sqlite';
import { coaching, outcomes, prompts } from '../src/coaching.mjs';
import { worksheet } from '../src/worksheet.mjs';
import { openStore } from '../src/store.mjs';

async function demo(t) {
  const dir = mkdtempSync(join(tmpdir(), 'exam-coach-'));
  let store = openStore(dir, { get() {} });
  t.after(() => { store.close(); rmSync(dir, {recursive: true, force: true}); });
  const { id: course } = await store.dispatch({action: 'demo'});
  return {
    act: (action, args = {}) => store.dispatch({action, course, ...args}),
    restart() { store.close(); store = openStore(dir, { get() {} }); },
    db: () => new DatabaseSync(join(dir,'course-exam.sqlite')),
  };
}

test('专项独立于试卷，跨天续练，不重复出例题，提示与自评持久化', async t => {
  const {act, restart, db} = await demo(t);
  const state = await act('state');
  const { daily, weekly } = coaching(state);
  assert.equal(weekly, null);
  assert.equal(new Set([daily.example,...daily.ids]).size, 4);
  const {id: round} = await act('daily');
  const q = daily.ids[0];
  assert.equal(state.questions.find(x => x.id === q).type, 'essay');
  await act('hint',{round,q});
  await act('hint',{round,q,manual:true});
  restart();
  const s = await act('state');
  assert.deepEqual(s.rounds[0].help[q],{steps:1,manual:1});
  assert.equal(coaching(s,Date.now()+86400000).daily.round,round);
  assert.deepEqual(await act('daily'),{id:round});
  assert.equal(s.papers.length,1);
  const pending = await act('submit',{round,q,value:'登记、评估、批准'});
  assert.equal(pending.at,null);
  await assert.rejects(act('hint',{round,q}),/未提交/);
  const saved = await act('self',{round,q,checks:[true,true,true]});
  assert.equal(saved.hints,2);
  assert.ok(saved.dueIds.includes(q));
  assert.ok(saved.at > 0);
  const second = daily.ids[1];
  await act('hint',{round,q:second});
  const correct = await act('submit',{round,q:second,value:[1]});
  assert.equal(correct.correct,true);
  assert.ok(correct.dueIds.includes(second));
  assert.deepEqual(await act('submit',{round,q:second,value:[0]}),correct);
  const last = daily.ids.at(-1);
  await assert.rejects(act('hint',{round,q:last}),/独立检验/);
  await act('submit',{round,q:last,value:[0,1,2]});
  const next = await act('state');
  const report = coaching(next);
  assert.equal(report.daily.complete,true);
  assert.equal(coaching(next,Date.now()+86400000).daily.round,undefined);
  assert.deepEqual(report.totals,{independent:1, assisted:2, missed:0});
  assert.equal(report.byTopic.get(daily.topic).independent,1);
  assert.equal(next.topics.find(x => x.topic === daily.topic).right,2);
  assert.equal(next.mistakes.length,0);
  await act('deleteProject',{mode:'purge',archived:false,name:'项目变更管理 · 示例'});
  const sql = db();
  try {
    for (const table of ['lessons','practice_notes'])
      assert.equal(sql.prepare('SELECT count(*) AS n FROM '+table).get().n, 0);
  } finally { sql.close(); }
});

test('错两次推荐小测，独立答对解除待复习，历史记录不虚构日期', async t => {
  const {act} = await demo(t);
  const state = await act('state');
  const q = state.questions[0].id;
  const {id} = await act('start',{paper:state.papers[0].id});
  await assert.rejects(act('hint',{round:id,q}),/未提交/);
  await act('submit',{round:id,q,value:[0]});
  const {id:retry} = await act('dueReview');
  await act('submit',{round:retry,q,value:[0]});
  const before = await act('state');
  const report = coaching(before);
  assert.equal(report.daily.example,q);
  assert.ok(!report.weekly.ids.includes(q));
  assert.equal(report.totals.missed,2);
  const {id:round} = await act('weekly');
  await assert.rejects(act('hint',{round,q:report.weekly.ids[0],manual:true}),/未提交/);
  for (const id of report.weekly.ids) {
    const question = state.questions.find(x => x.id===id);
    await act('submit',{round,q:id,value:question.type==='essay' ? '回答' : question.answer});
    if(question.type==='essay') await act('self',{round,q:id,checks:question.rubric.map(()=>true)});
  }
  assert.equal(coaching(await act('state')).weekly.complete,true);
  assert.equal(coaching(await act('state'),Date.now()+8*86400000).weekly,null);
  for (const r of before.rounds) delete r.answers[q].at;
  const legacy = coaching(before);
  assert.equal(legacy.weekly,null);
  assert.equal(legacy.totals.missed,0);
  assert.equal(legacy.daily.example,q);
  const {id:again} = await act('dueReview');
  const result = await act('submit',{round:again,q,value:[1]});
  assert.ok(!result.dueIds.includes(q));
  assert.equal((await act('state')).mistakes[0].pending,false);
});

test('陪练提示后答对不抹去错题或多记错误，独立答对才解除', async t => {
  const {act} = await demo(t);
  const {id:round} = await act('daily');
  const state = await act('state');
  const q = state.rounds[0].ids.at(-1);
  const {id:exam} = await act('start',{paper:state.papers[0].id});
  await act('submit',{round:exam,q,value:[0]});
  const [essay, single] = state.rounds[0].ids;
  await act('submit',{round,q:essay,value:'回答'});
  await act('self',{round,q:essay,checks:[true,true,true]});
  await act('submit',{round,q:single,value:[1]});
  await act('hint',{round,q,manual:true});
  await act('submit',{round,q,value:[0,1,2]});
  const s = await act('state');
  assert.equal(s.mistakes[0].pending,true);
  assert.equal(s.mistakes[0].errors,1);
  const {id:retry} = await act('dueReview');
  await act('submit',{round:retry,q,value:[0,1,2]});
  assert.equal((await act('state')).mistakes[0].pending,false);
});

test('少题时缩短，学生版不含答案，陪练指南转义导入内容', () => {
  const q = {id:'q',topic:'读取条件',type:'single',stem:'首先怎么做？<script>bad()</script>',options:['开始','继续'],answer:[1],explanation:'隐藏的解析',rubric:[]};
  const {daily} = coaching({questions:[q],rounds:[]});
  assert.deepEqual(daily.ids,['q']);
  assert.ok(!daily.example);
  assert.match(prompts(q)[0],/首先/);
  const student = worksheet(q.topic,[q]);
  assert.doesNotMatch(student,/参考答案|隐藏的解析|<script>/);
  const guide = worksheet(q.topic,[q],true);
  assert.match(guide,/参考答案.*B.*隐藏的解析/);
  assert.doesNotMatch(guide,/<script>/);
  assert.deepEqual(outcomes([{correct:null}]),{independent:0,assisted:0,missed:0});
});

test('按考点本地练习无需试卷和模型，限三题、续练并按项目隔离', async t => {
  const { act, db, restart } = await demo(t);
  const sql = db();
  sql.exec('DELETE FROM papers');
  sql.close();
  const state = await act('state');
  const topic = state.questions[0].topic;
  const { id } = await act('topicPractice', { topic });
  const r = (await act('state')).rounds[0];
  assert.equal(r.lesson.topic, topic);
  assert.equal(r.ids.length, 3);
  for (const key of r.ids) {
    const q = state.questions.find(row => row.id === key);
    assert.equal(q.topic, topic);
    assert.equal((await act('topicPractice',{topic})).id, id);
    await act('submit', {round:id, q:key, value:q.type === 'essay' ? '练习' : q.answer});
    restart();
    if (q.type === 'essay') {
      assert.equal((await act('topicPractice',{topic})).id, id);
      await act('self', {round:id,q:key,checks:q.rubric.map(() => true)});
    }
  }
  const second = await act('topicPractice',{topic});
  assert.notEqual(second.id,id);
  assert.ok(!r.ids.includes((await act('state')).rounds[0].ids[0]));
  const {id: other} = await act('create',{name:'独立项目'});
  await assert.rejects(act('topicPractice',{course:other,topic}),/找不到该考点/);
});

test('只有题库的项目可以直接订正和强化，仍拒绝无效试卷', async t => {
  const { act, db } = await demo(t);
  const sql = db();
  sql.exec('DELETE FROM papers');
  sql.close();
  const q = (await act('state')).questions[0];
  const { id: round } = await act('topicPractice', { topic: q.topic });
  await act('submit', {round,q:q.id,value:[0]});
  await assert.rejects(act('start'), /生成试卷/);
  await assert.rejects(act('retry',{paper:'invalid'}), /生成试卷/);
  const retry = await act('retry');
  assert.deepEqual((await act('state')).rounds[0].ids,[q.id]);
  await act('submit',{round:retry.id,q:q.id,value:q.answer});
  await act('strengthen',{topic:q.topic});
  const s = await act('state');
  assert.equal(s.mistakes[0].pending,false);
  assert.equal(s.rounds[0].mode,'strengthen');
  assert.ok(!s.rounds[0].ids.includes(q.id));
  assert.equal(s.papers.length,0);
});
