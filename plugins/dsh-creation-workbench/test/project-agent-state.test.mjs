import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { WorkbenchService } from '../src/service.mjs';
import { projectAgents } from '../src/project-agent-host.mjs';

function fixture(t) {
  const workspaceRoot = mkdtempSync(path.join(tmpdir(), 'wtt-agent-state-'));
  const service = new WorkbenchService({workspaceRoot});
  const native = {status:'idle'};
  const api = projectAgents({agents:new Map([['session', native]])}, {records:new Map()}, {});
  t.after(() => {
    api.close();
    service.close();
    rmSync(workspaceRoot, {recursive:true,force:true});
  });
  const agent = api.get(service);
  const {db} = agent;
  db.prepare('INSERT INTO pa_session VALUES(1,?)').run('session');
  const requirementId = service.store.createCanvas({title:'短片',operationId:randomUUID()}).id;
  const {material} = service.canvas.addMaterial({
    requirementId,title:'参考资料',content:'仅交付时需要的正文',operationId:randomUUID(),
  });
  const turn = agent.turn({sessionId:'session',requirementId,mode:'plan',text:'制作视频',
    refs:[{cardId:'material:'+material.id}]});
  agent.tool('session','plan',turn.id,{title:'制作视频',steps:[
    {type:'text',title:'剧本',instruction:'写脚本'},
    {type:'text',title:'分镜',instruction:'画分镜',dependsOn:[1]},
  ]});
  const state = data => api.api(service,'state',{view:'plans',...data});
  return {agent,db,state,native,requirementId,turn,workspaceRoot};
}

test('小瓦状态仅在同项目、同视图、同数据且宿主运行状态相同时跳过重读', async t => {
  const {agent,db,state,native,requirementId,turn,workspaceRoot} = fixture(t);
  const first = await state();
  const {revision} = first;
  assert.ok(revision);
  const original = agent.planView;
  agent.planView = () => assert.fail('未变化的轮询不应组装计划详情');
  assert.deepEqual(await state({revision}),{unchanged:true,revision});
  agent.planView = original;
  for (const change of [{page:1},{planId:turn.id},{filter:'history'},{query:'查找'},{view:'chat'},{reviewPage:1}]) {
    const read = await state({revision,...change});
    assert.ok(Array.isArray(read.plans));
    assert.notEqual(read.revision, revision);
  }
  assert.equal((await state({revision,cardId:'missing',requirementId})).card,null);
  native.status = 'running';
  assert.equal((await state({revision})).running,true);
  native.status = 'idle';
  const other = fixture(t);
  assert.notEqual((await other.state({revision})).revision,revision);

  const plan = first.plans[0];
  await agent.control({id:plan.id,scopeToken:plan.scopeToken,command:'configure-step',
    stepId:plan.steps[0].id,instruction:'新提示词',selectedSkills:['test-skill'],confirmVersion:true});
  const edited = await state({revision});
  assert.equal(edited.signature,first.signature);
  assert.equal(edited.plans[0].steps[0].instruction,'新提示词');
  assert.notEqual(edited.revision,revision);
  assert.equal((await state({revision:edited.revision})).unchanged,true);

  const external = new DatabaseSync(path.join(workspaceRoot,'.wtt-workbench','workbench.sqlite'));
  try {
    external.prepare('UPDATE pa_plans SET title=? WHERE id=?').run('其他窗口改名',plan.id);
  } finally { external.close(); }
  const updated = await state({revision:edited.revision});
  assert.equal(updated.plans[0].title,'其他窗口改名');
  db.exec('BEGIN');
  try {
    assert.ok((await state({revision:updated.revision})).plans);
  } finally { db.exec('ROLLBACK'); }
});

test('筛选先于分页，聊天定位所属计划，操作后可只返回回执', async t => {
  const {agent,db,state,turn,requirementId}=fixture(t);
  for(let i=0;i<23;i++){
    const data={mode:'plan',requirementId,sources:[],text:'整理资料'};
    const id=randomUUID();
    db.prepare('INSERT INTO pa_turns VALUES(?,?,?)').run(id,'other',JSON.stringify(data));
    agent.proposal(id,{title:'Demo '+i+'%',steps:[{type:'text',title:'整理',instruction:'整理资料'}]},data);
  }
  const last=await state({planId:turn.id});
  assert.equal(last.page,1);
  assert.equal(last.plans.at(-1).id,turn.id);
  assert.equal((await state({filter:'waiting',query:'demo 1%'})).matched,1);
  assert.equal((await state({filter:'history',page:5})).page,0);
  assert.equal((await state({query:'制作',page:1})).plans[0].id,turn.id);
  await assert.rejects(state({filter:'constructor'}),/任务状态/);
  const result=await agent.control({command:'approve-plan',id:turn.id,scopeToken:agent.approvalToken(turn.id),ackOnly:true});
  assert.deepEqual(result,{saved:true});
  assert.equal((await state({filter:'running'})).plans[0].id,turn.id);
  const chat=await state({view:'chat'});
  assert.equal(chat.activity.id,turn.id);
  assert.equal(chat.activity.stepTitle,'剧本');
  db.prepare("UPDATE pa_steps SET state='awaiting-version' WHERE plan_id=? AND seq=1").run(turn.id);
  assert.equal((await state({filter:'running'})).matched,0);
  assert.equal((await state({filter:'waiting'})).matched,24);
  assert.equal((await state({view:'chat'})).activity.needsAction,1);
});

test('轻量步骤和助手上下文保留引用、接管、成果集合及已派发约束', async t => {
  const {agent,db,state,turn} = fixture(t);
  const plan = (await state()).plans[0];
  assert.equal(plan.steps[0].refs[0].title,'参考资料');
  assert.ok(!JSON.stringify(plan).includes('仅交付时需要的正文'));
  assert.equal(agent.steps(turn.id)[0].data.sources[0].content,'仅交付时需要的正文');
  assert.equal(plan.scopeToken,agent.approvalToken(turn.id));
  db.prepare("INSERT INTO operations VALUES(?,'create-task','hash','task')").run(plan.steps[0].id);
  const locked = (await state()).plans[0];
  assert.equal(locked.editableFrom,2);
  assert.equal(locked.steps[0].settingsEditable,false);
  assert.equal(locked.steps[0].modelEditable,false);
  const receipt = {cardId:'c1',versionId:'v1',hash:'one'};
  db.prepare("UPDATE pa_steps SET state='done',receipt=? WHERE seq=1").run(JSON.stringify(receipt));
  const context = async () => (await agent.tool('session','context',turn.id)).plans[0];
  agent.planView = () => assert.fail('助手上下文不应读取完整任务详情');
  assert.deepEqual(await context(),{
    id:turn.id,title:'制作视频',state:'approval',next:'分镜',handoff:undefined,lastResult:[receipt],
  });
  const receipts = [receipt,{cardId:'c2',versionId:'v2',hash:'two'}];
  db.prepare("UPDATE pa_steps SET artifact_set=?,handoff=1 WHERE seq=1").run(JSON.stringify(receipts));
  const handed = await context();
  assert.equal(handed.next,'剧本');
  assert.equal(handed.handoff,'剧本');
  assert.deepEqual(handed.lastResult,receipts);
});
