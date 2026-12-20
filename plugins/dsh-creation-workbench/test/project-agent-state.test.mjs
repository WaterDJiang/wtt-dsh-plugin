import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { WorkbenchService } from '../src/service.mjs';
import { projectAgents, interactionKind } from '../src/project-agent-host.mjs';

test('原生待办只按明确的费用、权限和方案信号区分原因',()=>{
  assert.equal(interactionKind('approval/request',{reason:'允许执行命令'}),'approval');
  assert.equal(interactionKind('approval/request',{reason:'将消耗 30 积分'}),'cost');
  const question=item=>interactionKind('user-questions/request',{questions:[item]});
  assert.equal(question({question:'请确认本次费用'}),'cost');
  assert.equal(question({question:'选择免费图片'}),'question');
  assert.equal(question({intent:{kind:'plan-review'}}),'plan-review');
});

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
  const progress = data => api.api(service,'progress',data);
  return {agent,db,state,progress,native,requirementId,turn,workspaceRoot};
}

test('工作台助手按项目覆盖、恢复默认，跨窗口旧表单不得回写',async t=>{
  const root=mkdtempSync(path.join(tmpdir(),'wtt-assistants-'));
  const projects={registryFile:path.join(root,'settings','projects.json'),records:new Map()};
  const services=['a','b'].map(id=>new WorkbenchService({workspaceRoot:path.join(root,id)}));
  const api=projectAgents({},projects,{});
  t.after(()=>{api.close();services.forEach(s=>s.close());rmSync(root,{recursive:true,force:true});});
  const list=(i=0)=>api.api(services[i],'assistants');
  const before=await api.api(services[0],'preferences');
  assert.equal(before.autoAssign,false);
  await api.api(services[0],'set-preference',{name:'autoAssign',enabled:true});
  assert.equal((await api.api(services[0],'preferences')).autoAssign,true);
  assert.deepEqual(await api.api(services[1],'preferences'),before);
  assert.equal((await api.api(services[0],'requirements')).settings.length,0);
  assert.deepEqual((await api.api(services[0],'records')).hits,[]);
  const save=({revision},scope,assistant)=>api.api(services[0],'save-assistant',{scope,revision,assistant});
  const empty=await list(),custom={name:'校对',role:'核查引用',instruction:'保留出处与原文'};
  const added=await save(empty,'workspace',custom);
  assert.equal((await list(1)).assistants.at(-1).name,custom.name);
  await assert.rejects(save(empty,'workspace',custom),/已更新/);
  await assert.rejects(save(added,'workspace',custom),/重复/);
  const member=added.assistants.at(-1);
  const local=await save(added,'project',{...member,instruction:'保留页码'});
  assert.equal(local.assistants.at(-1).overridden,true);
  const changed=await save(local,'workspace',{...member,role:'找出错误',instruction:'附原文'});
  const projectA=(await list()).assistants.at(-1),projectB=(await list(1)).assistants.at(-1);
  assert.equal(projectA.role,projectB.role);
  assert.equal(projectA.instruction,'保留页码');assert.equal(projectB.instruction,'附原文');
  assert.equal(projectB.overridden,false);
  await api.api(services[0],'reset-assistant',{id:member.id,revision:changed.revision});
  assert.deepEqual((await list()).assistants.at(-1),projectB);
});

test('首次打开普通画布只读成果进度，不启动小小瓦或初始化记忆',async t=>{
  const workspaceRoot=mkdtempSync(path.join(tmpdir(),'wtt-agent-idle-'));
  const service=new WorkbenchService({workspaceRoot});
  const api=projectAgents({}, {records:new Map()}, {});
  t.after(()=>{api.close();service.close();rmSync(workspaceRoot,{recursive:true,force:true});});
  const changes=()=>service.store.db.prepare('SELECT total_changes() AS n').get().n;
  const before=changes();
  const state=await api.api(service,'progress');
  assert.deepEqual(state.outputs,[]);
  assert.equal(state.outputCursor,0);
  assert.equal(api.existing(service),undefined);
  assert.equal(changes(),before);
  assert.equal(service.store.db.prepare("SELECT 1 FROM sqlite_schema WHERE name='pa_events'").get(),undefined);
});

test('小小瓦仅增量提示正式上画布的卡片，聊天只保留本会话最近一轮的交付',async t=>{
  const {agent,db,state,progress,requirementId,turn}=fixture(t);
  const prompt=agent.promptContext('session',turn.id);
  assert.match(prompt,/创作任务必须用 plan.*短文案/);
  assert.match(prompt,/普通问答.*不生成卡片/);
  for(const afterOutput of [-1,1.3,'2'])await assert.rejects(progress({afterOutput}),/成果位置/);
  const {outputCursor:before,outputs}=await progress({});
  assert.equal(before,0);
  assert.deepEqual(outputs,[]);
  const [step]=agent.steps(turn.id);
  const other=agent.service.store.createCanvas({title:'其他画布',operationId:randomUUID()}).id;
  const create=operationId=>agent.service.createTask({requirementId,operationId,outputType:'text',instruction:'写脚本',
    selectedCardIds:[],selectedSkills:[],generation:{mode:'new'}});
  async function publish({task,prepared}){
    const sessionId=randomUUID(),relative=prepared.deliveryDirectory+'/剧本.md';
    agent.service.tasks.bindSession({taskId:task.id,sessionId});
    writeFileSync(path.join(agent.service.workspaceRoot,relative),'# 剧本正文');
    await agent.service.tasks.files.register({taskId:task.id,title:'交付剧本',kind:'text',path:relative,primary:true,operationId:randomUUID()},{sessionId});
    return agent.service.cards.binding(task.id);
  }
  const created=create(step.id),taskId=created.task.id;
  const {outputCardId:cardId,cardVersionId:versionId}=await publish(created);
  db.prepare("UPDATE pa_steps SET task_id=?,state='done',receipt=? WHERE id=?").run(taskId,JSON.stringify({versionId,cardId,number:1}),step.id);
  db.prepare("UPDATE pa_plans SET state='done' WHERE id=?").run(turn.id);
  assert.equal((await progress({afterOutput:before})).outputs[0].title,'交付剧本');
  db.prepare("INSERT INTO card_display_names VALUES (?,?,'剧本定稿')").run(requirementId,'output:'+cardId);
  const expected={cardId,versionId,requirementId,title:'剧本定稿',canvasTitle:'短片',planId:turn.id,number:1};
  const initial=await state({view:'chat'});
  assert.deepEqual(initial.outputs,[]);
  assert.deepEqual(initial.activity,{id:turn.id,title:'制作视频',state:'done',stepTitle:'剧本',latestOutput:expected});
  assert.equal(agent.chatActivity('other',[]),null);
  const replay=await state({view:'chat',afterOutput:before,revision:initial.revision});
  assert.deepEqual(replay.outputs.map(item=>({...item})),[expected]);
  assert.equal(replay.outputCursor,1);
  assert.deepEqual((await progress({afterOutput:0,canvasId:other})).outputs,replay.outputs);
  const next=await state({view:'chat',afterOutput:replay.outputCursor,revision:replay.revision});
  assert.deepEqual(next.outputs,[]);
  assert.equal((await state({view:'chat',afterOutput:next.outputCursor,revision:next.revision})).unchanged,true);
  await publish(create(randomUUID()));
  const unrelated=await progress({afterOutput:next.outputCursor});
  assert.equal(unrelated.outputCursor,2);
  assert.deepEqual(unrelated.outputs,[]);
  assert.equal(unrelated.signature,next.signature);
  db.prepare("INSERT INTO canvas_hidden_nodes VALUES (?,?,'purged')").run(requirementId,'output:'+cardId);
  assert.deepEqual((await progress({afterOutput:0})).outputs,[]);
  assert.equal((await state({view:'chat'})).activity,null);
  db.prepare("DELETE FROM canvas_hidden_nodes WHERE node_id=?").run('output:'+cardId);
  agent.turn({sessionId:'session',requirementId,mode:'plan',text:'下一步要做什么？'});
  assert.equal((await state({view:'chat'})).activity,null);
});

test('小小瓦状态仅在同项目、同视图、同数据且宿主运行状态相同时跳过重读', async t => {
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

test('同一聊天有新计划时仍可直达等待确认的成果，不把别的会话带进来',async t=>{
  const {agent,db,state,turn,requirementId}=fixture(t);
  await agent.control({id:turn.id,command:'approve-plan',scopeToken:agent.approvalToken(turn.id)});
  const {id}=agent.steps(turn.id)[1];
  db.prepare("UPDATE pa_steps SET state='done' WHERE seq=1").run();
  db.prepare("UPDATE pa_steps SET state='awaiting-version',receipt=? WHERE id=?")
    .run(JSON.stringify({number:2,versionId:'v2',cardId:'c'}),id);
  const draft=agent.turn({sessionId:'session',requirementId,mode:'plan',text:'新任务',refs:[]});
  await agent.tool('session','plan',draft.id,{title:'新任务',steps:[{type:'text',title:'写文案',instruction:'写一段文案'}]});
  const {activity,review}=await state({view:'chat'});
  assert.equal(review.item.plan.id,draft.id);
  assert.equal(activity.id,turn.id);
  assert.equal(activity.stepId,id);
  assert.deepEqual([activity.seq,activity.total,activity.stepTitle,activity.resultCount,activity.version],[2,2,'分镜',1,2]);
  assert.equal(agent.chatActivity('other',agent.pendingEvents()),null);
  db.prepare("UPDATE pa_steps SET state='working',interaction='question' WHERE id=?").run(id);
  assert.equal((await state({view:'chat'})).activity.question,1);
});

test('聊天以首轮为主题，跨画布追问不换题，未变化的轮询跳过分工和授权读取',async t=>{
  const {agent,state,requirementId,turn,native}=fixture(t);
  const chat=(canvasId,revision)=>state({view:'chat',canvasId,revision});
  const first=await chat(requirementId);
  assert.equal(first.emptyChat,false);
  assert.equal(first.topic,'制作视频');
  assert.equal(first.review.item.plan.id,turn.id);
  assert.deepEqual(first.plans,[]);
  assert.ok(first.revision);
  const reviews=t.mock.method(agent,'reviews');
  const activity=t.mock.method(agent,'chatActivity');
  assert.deepEqual(await chat(requirementId,first.revision),{unchanged:true,revision:first.revision});
  assert.equal(reviews.mock.callCount(),0);
  assert.equal(activity.mock.callCount(),0);

  const other=agent.service.store.createCanvas({title:'宣传文案',operationId:randomUUID()}).id;
  agent.turn({sessionId:'session',mode:'smart',requirementId:other,text:'这段介绍怎么缩短？'});
  const next=await chat(other,first.revision);
  assert.notEqual(next.revision,first.revision);
  assert.equal(next.topic,first.topic);
  assert.equal(next.review.item.plan.id,turn.id);
  assert.equal(next.emptyChat,false);
  assert.equal(reviews.mock.callCount(),1);
  assert.equal(activity.mock.callCount(),1);
  native.status='running';
  const running=await chat(other,next.revision);
  assert.equal(running.running,true);
  assert.equal(running.topic,first.topic);
  assert.deepEqual(await chat(other,running.revision),{unchanged:true,revision:running.revision});
});

test('新话题不显示原会话的任务和授权，恢复会话时只显示该会话的分工',async t=>{
  const {agent,db,state,requirementId,turn}=fixture(t);
  const chat=revision=>state({view:'chat',revision});
  db.prepare('INSERT INTO pa_owned_sessions VALUES(?)').run('session');
  agent.host.createSession=async()=> 'new';
  agent.host.restoreSession=async(_,id)=>id;
  agent.host.bound=()=>{};
  // Keep the accepted plan pending. Background dispatch would change the revision mid-poll.
  agent.host.wake=()=>{};
  await agent.control({id:turn.id,command:'approve-plan',scopeToken:agent.approvalToken(turn.id)});
  const old=await chat();
  assert.equal(old.activity.id,turn.id);
  assert.equal(old.workPlan.id,turn.id);

  await agent.session('session');
  const fresh=await chat(old.revision);
  assert.equal(fresh.sessionId,'new');
  assert.equal(fresh.emptyChat,true);
  assert.equal(fresh.topic,'');
  assert.deepEqual(fresh.plans,[]);
  assert.deepEqual(fresh.review,{total:0,page:0,item:null});
  assert.equal(fresh.activity,null);
  assert.equal(fresh.workPlan,null);
  assert.equal((await state()).plans[0].id,turn.id,'原任务仍保留在项目任务进度');
  assert.deepEqual(await chat(fresh.revision),{unchanged:true,revision:fresh.revision});

  const draft=agent.turn({sessionId:'new',requirementId,mode:'plan',text:'  写一句问候语  '});
  const question=await chat(fresh.revision);
  assert.equal(question.emptyChat,false);
  assert.equal(question.topic,'写一句问候语');
  assert.equal(question.activity,null);
  await agent.tool('new','plan',draft.id,{title:'春日贺卡',steps:[
    {type:'text',title:'开场白',instruction:'写一句问候语'},
  ]});
  const proposed=await chat(question.revision);
  assert.equal(proposed.topic,'春日贺卡');
  assert.equal(proposed.review.item.plan.id,draft.id);
  assert.equal(proposed.activity,null);
  assert.equal(proposed.workPlan,null);

  await agent.session('new','session');
  const restored=await chat(proposed.revision);
  assert.equal(restored.topic,old.topic);
  assert.equal(restored.review.item,null);
  assert.equal(restored.activity.id,turn.id);
  assert.equal(restored.workPlan.id,turn.id);
  assert.equal(restored.emptyChat,false);
  assert.deepEqual(await chat(restored.revision),{unchanged:true,revision:restored.revision});
});

test('最近对话只列本项目标题，恢复前核对归属与状态并保留原对话',async t=>{
  const {agent,db,native}=fixture(t);
  db.prepare('INSERT INTO pa_owned_sessions VALUES(?)').run('session');
  agent.host.createSession=async()=> 'new';
  agent.host.bound=()=>{};
  await agent.session('session');
  assert.deepEqual(agent.recentSessions().map(item=>({...item})),[
    {id:'new',title:'新对话',canvasTitle:null},{id:'session',title:'制作视频',canvasTitle:'短片'}
  ]);
  await assert.rejects(agent.session('new','unrelated'),/本项目|当前项目/);
  agent.host.restoreSession=async()=>{throw Error('原对话已不可用');};
  await assert.rejects(agent.session('new','session'),/不可用/);
  assert.equal(agent.sessionId(),'new');
  agent.host.restoreSession=async(_,id)=>id;
  assert.equal((await agent.session('new','session')).sessionId,'session');
  native.status='running';
  await assert.rejects(agent.session('session','new'),/正在回复/);
  assert.equal(agent.sessionId(),'session');
});
