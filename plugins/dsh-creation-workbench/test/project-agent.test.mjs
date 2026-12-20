import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { existsSync,mkdtempSync,readFileSync,writeFileSync,rmSync,symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import {WorkbenchService} from '../src/service.mjs';
import {ProjectAgent} from '../src/project-agent.mjs';
import {projectAgents} from '../src/project-agent-host.mjs';
import {planTemplates,readTemplate} from '../src/project-plan-templates.mjs';
import {splicePlanSteps} from '../src/plan-step-order.mjs';
import {projectAssistants} from '../src/project-assistants.mjs';
import {ProjectCodexExecutor} from '../src/project-codex-executor.mjs';

const localHost = await Promise.all([
  import('../.runtime/host/node_modules/@deepseek-ai/cordis/lib/index.js'),
  import('../.runtime/host/node_modules/@deepseek-ai/dsh-subprocess-local/lib/index.js'),
]).catch(()=>null);
async function codexExecutor(t) {
  const [{Context},{LocalSubprocessRuntime}] = localHost;
  const ctx = new Context();
  const registration = ctx.plugin(LocalSubprocessRuntime);
  await registration;
  t.after(()=>registration.dispose());
  return new ProjectCodexExecutor(()=>ctx.subprocess);
}

async function fixture(t,mode='plan',assistantId){
  const root=mkdtempSync(path.join(tmpdir(),'wtt-project-agent-'));
  let service=new WorkbenchService({workspaceRoot:root}),agent;
  const sent=[];
  const host={createSession:async()=>randomUUID(),prompt:async(_service,sid,prepared)=>{sent.push({sid,prepared});return {accepted:true};},
    createTask:(svc,input,sources,settings,authorized,title,_session,executor)=>authorized()&&svc.createTask({...input,selectedSkills:[]},{projectInputs:{title,sources,settings,...(executor==='codex'?{executor}:{})}}),stop:async()=>{}};
  agent=new ProjectAgent(service,host);
  t.after(()=>{service.close();rmSync(root,{recursive:true,force:true});});
  const a=service.store.createCanvas({title:'采访',operationId:randomUUID()}).id,b=service.store.createCanvas({title:'制作',operationId:randomUUID()}).id;
  const {material}=service.canvas.addMaterial({requirementId:a,title:'采访甲',content:'采访的冻结正文',operationId:randomUUID()});
  const session=(await agent.session()).sessionId;
  const turn=agent.turn({sessionId:session,requirementId:a,refs:[{cardId:'material:'+material.id}],mode,assistantId,text:'用采访写脚本，再做分镜'});
  const plan={title:'两项交付',steps:[{type:'text',title:'脚本',instruction:'写脚本',requirementId:b},{type:'text',title:'分镜',instruction:'按脚本制作分镜',useSelection:false,dependsOn:[1],requirementId:a}]};
  const propose=()=>agent.tool(session,'plan',turn.id,plan);
  function restart(){service.close();service=new WorkbenchService({workspaceRoot:root});agent=new ProjectAgent(service,host);}
  async function publish(i,extra={}){
    const {sid,prepared}=sent[i],file=prepared.deliveryDirectory+'/result'+i+'-'+randomUUID()+'.md';
    writeFileSync(path.join(root,file),'# 已保存的内容');
    return service.tasks.files.register({operationId:randomUUID(),taskId:prepared.taskId,kind:'text',title:'成果 '+i,path:file,...extra},{sessionId:sid});
  }
  return {get agent(){return agent},get service(){return service},host,sent,a,b,root,session,turn,plan,propose,restart,publish};
}

function useSkillHost(f,resolve){
  const api=projectAgents({sessionController:{resolveAgent:async id=>({agent:{id}})}},
    {records:new Map()},{catalogReady:Promise.resolve({resolve})});
  f.host.createTask=api.get(f.service).host.createTask;
  api.close(); // Use the fixture's manual clock, never a second scheduler.
}

test('旧计划第二步因技能缺失卡住，恢复时只跳过缺失项，保留版本、来源、其他技能和手动确认',async t=>{
  const f=await fixture(t,'auto');
  const original='/absent 从脚本写分镜 /real-skill 参考 https://example.org/absent';
  Object.assign(f.plan.steps[1],{selectedSkills:['absent','real-skill'],instruction:original,confirmVersion:true});
  f.propose();await f.agent.tick();await f.publish(0,{primary:true});await f.agent.tick();
  const plan=f.agent.plans()[0], [first,second]=plan.steps;
  assert.equal(first.state,'done');
  const old='技能「absent」不存在或当前不可调用；原任务与文件保留，请重新选择本机技能创建任务。';
  f.agent.db.prepare("UPDATE pa_steps SET state='blocked',error=? WHERE id=?").run(old,second.id);
  let calls=0;
  useSkillHost(f,async(_cwd,names,scope,{onMissing})=>{
    calls++;assert.deepEqual(names,['absent','real-skill']);assert.equal(scope.id,f.session);
    onMissing('absent');return [{name:'real-skill',hash:'f'.repeat(64)}];
  });
  await f.agent.control({id:plan.id,command:'pause'});
  f.restart();await f.agent.tick();assert.equal(calls,0);
  await f.agent.control({id:plan.id,command:'resume'});await f.agent.tick();await f.agent.tick();
  assert.equal(calls,1);assert.equal(f.sent.length,2);
  const {input}=f.service.tasks.get(f.sent[1].prepared.taskId);
  assert.deepEqual(input.selectedSkills,['real-skill']);
  assert.equal(input.instruction,'从脚本写分镜 /real-skill 参考 https://example.org/absent');
  assert.equal(input.sources[0].versionId,first.receipt.versionId);
  await f.publish(1,{primary:true});await f.agent.tick();f.restart();await f.agent.tick();
  const step=f.agent.plans()[0].steps[1];
  assert.equal(step.state,'awaiting-version');assert.equal(step.instruction,original);
  assert.deepEqual(step.skippedSkills,['absent']);assert.deepEqual(step.selectedSkills,['absent','real-skill']);
  assert.equal(f.sent.length,2);
});

test('技能目录临时故障不自动重发，手动重试可恢复，旧点击不可复用',async t=>{
  const f=await fixture(t,'auto');
  f.plan.steps[0].selectedSkills=['retry-skill'];
  let calls=0;
  useSkillHost(f,async()=>{if(++calls<3)throw Error('读取技能目录超时');return [{name:'retry-skill',hash:'e'.repeat(64)}];});
  f.propose();await f.agent.tick();f.restart();await f.agent.tick();await f.agent.tick();
  assert.equal(calls,1);assert.equal(f.sent.length,0);
  const {id,scopeToken,steps:[step]}=f.agent.plans()[0];
  assert(step.canRepair&&step.canRecheck);assert.equal(step.skippedSkills,undefined);
  const retry={id,stepId:step.id,scopeToken,command:'recheck'};
  await f.agent.control(retry);await f.agent.tick();await f.agent.tick();
  await assert.rejects(f.agent.control(retry),/已变化/);assert.equal(calls,2);
  await f.agent.control({...retry,scopeToken:f.agent.plans()[0].scopeToken});await f.agent.tick();await f.agent.tick();
  assert.equal(calls,3);assert.equal(f.sent.length,1);
});

test('创建会话超时后保留草稿，手动重试复用原任务，成功发送后显示执行中',async t=>{
  const f=await fixture(t,'auto');
  let calls=0;
  f.host.createSession=async()=>{if(++calls===1)throw Error('创建会话超时');return randomUUID();};
  f.propose();await f.agent.tick();f.restart();await f.agent.tick();await f.agent.tick();
  const {id,scopeToken,steps:[step]}=f.agent.plans()[0];
  assert(step.taskId&&step.canRecheck&&!step.canRepair);
  assert.equal(calls,1);assert.equal(f.sent.length,0);
  await f.agent.control({id,stepId:step.id,scopeToken,command:'recheck'});
  await f.agent.tick();await f.agent.tick();
  assert.equal(calls,2);assert.equal(f.sent.length,1);
  assert.equal(f.sent[0].prepared.taskId,step.taskId);
  assert.equal(f.agent.plans()[0].steps[0].state,'working');
});

test('只有缺失命令时不发送空提示，手动补充当前步后继续，不能改动确认方式或重复提交',async t=>{
  const f=await fixture(t,'auto');
  Object.assign(f.plan.steps[0],{instruction:'/absent',confirmVersion:true});
  useSkillHost(f,async(_cwd,names,scope,{onMissing})=>{onMissing('absent');return [];});
  f.propose();await f.agent.tick();
  const {id,scopeToken,steps:[step]}=f.agent.plans()[0];
  assert.match(step.error,/未找到技能「absent」。.*补充创作要求/);assert.equal(f.sent.length,0);
  const fix={id,stepId:step.id,scopeToken,command:'repair-step',instruction:'写一份脚本',selectedSkills:[],confirmVersion:true};
  await assert.rejects(f.agent.control({...fix,confirmVersion:false}),/确认方式/);
  await f.agent.control(fix);await assert.rejects(f.agent.control(fix),/计划已更新/);
  await f.agent.tick();await f.publish(0,{primary:true});await f.agent.tick();await f.agent.tick();
  assert.equal(f.sent.length,1);assert.equal(f.agent.plans()[0].steps[0].state,'awaiting-version');
});

test('回执不明禁止重试或修改步骤，重开项目不重复发出',async t=>{
  const f=await fixture(t,'auto');
  let sends=0;
  f.host.prompt=async()=>{sends++;throw Error('受理回执超时');};
  f.propose();await f.agent.tick();f.restart();await f.agent.tick();
  const {id,scopeToken,steps:[step]}=f.agent.plans()[0];
  assert(!step.canRepair&&!step.canRecheck);
  await assert.rejects(f.agent.control({id,scopeToken,stepId:step.id,command:'recheck'}),/已有发送记录/);
  await assert.rejects(f.agent.control({id,scopeToken,stepId:step.id,command:'repair-step'}),/步骤已变化/);
  assert.equal(sends,1);
});

test('独立计划最多三路派发，慢回执和失败不阻塞其他计划，排队时仍可暂停和停止',async t=>{
  const f=await fixture(t,'auto');
  const ids=[];
  for(let index=0;index<6;index++){
    const turn=f.agent.turn({sessionId:f.session,requirementId:f.a,mode:'auto',text:'独立任务 '+index});
    f.agent.tool(f.session,'plan',turn.id,f.plan);
    ids.push(turn.id);
  }
  const gates=ids.map(()=>Promise.withResolvers());
  const ready=Promise.withResolvers(),last=Promise.withResolvers(),submitted=[];
  f.host.prompt=async(_service,_session,{taskId})=>{
    const index=ids.findIndex(id=>f.agent.steps(id)[0].task_id===taskId);
    submitted.push(index);
    if(submitted.length===3)ready.resolve();
    if(index===5)last.resolve();
    return gates[index].promise;
  };
  const first=f.agent.tick();
  await ready.promise;
  await f.agent.tick();
  assert.deepEqual(submitted,[0,1,2]);
  await f.agent.control({id:ids[3],command:'pause'});
  await f.agent.control({id:ids[4],command:'stop'});
  gates[2].reject(Error('模拟受理失败'));
  await last.promise;
  assert.deepEqual(submitted,[0,1,2,5]);
  await f.agent.control({id:ids[0],command:'stop'});
  gates[0].reject(Error('迟到的失败'));
  gates[1].resolve({accepted:true});
  gates[5].resolve({accepted:true});
  await first;
  assert.deepEqual(submitted,[0,1,2,5]);
  assert.equal(f.agent.steps(ids[2])[0].state,'blocked');
  assert.equal(f.agent.steps(ids[0])[0].state,'stopped');
  assert.equal(f.agent.steps(ids[3])[0].task_id,null);
  assert.equal(f.agent.steps(ids[4])[0].state,'stopped');
});

test('任务已创建但回执迟到时，停止从操作记录恢复任务且保留停止状态',async t=>{
  const f=await fixture(t,'auto');
  f.propose();
  const created=Promise.withResolvers(),release=Promise.withResolvers();
  const create=f.host.createTask;
  f.host.createTask=async(...args)=>{
    const result=create(...args);
    created.resolve(result.task.id);
    await release.promise;
    return result;
  };
  const tick=f.agent.tick();
  const taskId=await created.promise;
  await f.agent.control({id:f.turn.id,command:'stop'});
  release.resolve();
  await tick;
  f.restart();
  const plan=f.agent.plans()[0];
  assert.equal(plan.steps[0].taskId,taskId);
  assert.equal(plan.steps[0].state,'stopped');
  assert.equal(plan.state,'stopped');
  assert.equal(f.sent.length,0);
});

test('批准计划、采集正式稿和确认版本唤醒同一计划，重复唤醒不重复派发',async t=>{
  const f=await fixture(t);
  const {id}=f.turn;
  f.plan.steps[1].confirmVersion=true;
  f.propose();
  const wakes=[];
  f.host.wake=(service,planId)=>{
    assert.equal(service,f.service);
    assert.equal(planId,id);
    wakes.push(Promise.resolve().then(()=>f.agent.tick(planId)));
  };
  await f.agent.control({id,command:'approve-plan',scopeToken:f.agent.approvalToken(id)});
  await Promise.all(wakes);
  assert.equal(f.sent.length,1);
  await f.publish(0,{primary:true});
  await f.agent.tick();
  await Promise.all(wakes);
  assert.equal(f.sent.length,2);
  await f.publish(1,{primary:true});
  await f.agent.tick();
  assert.equal(wakes.length,2);
  const step=f.agent.plans()[0].steps[1];
  assert.equal(step.state,'awaiting-version');
  await f.agent.control({id,command:'confirm-versions',stepId:step.id,taskId:step.taskId,
    scopeToken:f.agent.approvalToken(id),versions:step.receipts});
  await Promise.all(wakes);
  assert.equal(wakes.length,3);
  assert.equal(f.agent.plans()[0].state,'done');
  assert.equal(f.sent.length,2);
});

test('共享主会话的两份计划在异步投递和验收期间只能占用一轮',async t=>{
  const f=await fixture(t,'auto');
  f.plan.steps[0].acceptance={criteria:['已有正式稿']};
  f.propose();
  const second=f.agent.turn({sessionId:f.session,requirementId:f.a,mode:'auto',text:'另一份计划'});
  f.agent.tool(f.session,'plan',second.id,f.plan);
  const deliveries=[];
  f.host.deliverReview=async(_service,session,reviewId)=>{
    deliveries.push(reviewId);
    await Promise.resolve();
    assert(f.agent.results.admit(session,reviewId));
    return 'sent';
  };
  await f.agent.tick();
  await f.publish(0,{primary:true});
  await f.publish(1,{primary:true});
  await f.agent.tick();
  await f.agent.tick();
  await f.agent.tick();
  assert.equal(deliveries.length,1);
  f.agent.results.decide(f.session,{reviewId:deliveries[0],decision:'accept',reason:'已有正式稿'});
  f.agent.results.end(f.session);
  await f.agent.tick();
  assert.equal(new Set(deliveries).size,2);
});

test('智能档由模型提交结构化交付，单步纯文字直接交给本轮助手，其余先确认计划',async t=>{
  const f=await fixture(t),{agent,session:sessionId}=f;
  const input={sessionId,requirementId:f.a,mode:'smart',text:'做一个开场'};
  const turn=agent.turn({...input,text:'你会做什么？'});
  assert.match(agent.promptContext(sessionId,turn.id),/你是小小瓦，是 WTT 创作工作台的项目助手/);
  assert.match(agent.promptContext(sessionId,turn.id),/小小瓦自己完成/);
  assert.equal(agent.plans().length,0);
  assert.throws(()=>agent.turn(input,{origin:'wechat'}),/执行档位/);
  const submit=(steps,overrides={})=>{
    const {id}=agent.turn({...input,...overrides});
    return agent.tool(sessionId,'plan',id,{title:'开场',steps});
  };
  const step={title:'开场稿',type:'text',instruction:'写一段短文案',assistantId:'writer'};
  const wake=[];
  f.host.wake=(_service,id)=>wake.push(id);
  const simple=submit([step]);
  assert.equal(simple.mode,'auto');
  assert.deepEqual(wake,[simple.planId]);
  assert.equal(agent.steps(simple.planId)[0].data.assistant,undefined);
  for(const extra of [{review:true},{confirmVersion:true},{acceptance:{criteria:['核对片长']}},
    {executor:'codex',assistantId:undefined},{type:'video'},{type:'pptx'},{type:'image'},
    {selectedSkills:['write-copy']},{instruction:'/write-copy 写开场'},{requirementId:f.b},
    {scope:'短片'},{modelSelection:{provider:'fixture',model:'pro'}}])
    assert.equal(submit([{...step,...extra}]).mode,'plan',JSON.stringify(extra));
  assert.equal(submit([step,step]).mode,'plan');
  assert.equal(submit([step],{hasAttachments:true}).mode,'plan');
  assert.equal(submit([step],{text:'/write-copy 做一个开场'}).mode,'plan');
  assert.equal(submit([step],{refs:[{cardId:agent.service.canvas.getBoard(f.a).nodes.find(n=>n.title==='采访甲').id}]}).mode,'plan');
  const team=projectAssistants(agent);
  projectAssistants(agent,'save-assistant',{revision:team.revision,scope:'workspace',
    assistant:{...team.defaults[0],selectedSkills:['storyboard']}});
  assert.equal(submit([{...step,selectedSkills:[]}],{text:'@编剧 写一个开场'}).mode,'plan');
  await agent.tick();
  assert.equal(f.sent.length,1);
  assert.equal(f.service.tasks.get(f.sent[0].prepared.taskId).input.sources.length,0);
  assert.equal(submit([step],{mode:'plan'}).mode,'plan');
  assert.equal(submit([step],{mode:'step'}).mode,'step');
  assert.equal(submit([step],{mode:'auto'}).mode,'auto');
});

test('默认多步由小小瓦执行，模型不能自行指派助手，点名只影响本轮',async t=>{
  const f=await fixture(t,'auto'),{agent,session}=f;
  const data={...f.plan,steps:f.plan.steps.map(s=>({...s,assistantId:'writer'}))};
  assert.deepEqual(agent.tool(session,'context',f.turn.id).assistants,[]);
  assert.match(agent.promptContext(session,f.turn.id),/小小瓦自己完成/);
  agent.tool(session,'plan',f.turn.id,data);
  assert.ok(agent.steps(f.turn.id).every(s=>!s.data.assistant));
  await agent.tick();await f.publish(0,{primary:true});await agent.tick();await agent.tick();
  assert.equal(f.sent.length,2);
  const create=text=>agent.turn({sessionId:session,requirementId:f.a,mode:'plan',text}).id;
  const named=create('@编剧 写短片'),next=create('再来一版');
  agent.tool(session,'plan',named,data);agent.tool(session,'plan',next,data);
  assert.equal(agent.steps(named)[0].data.assistant.id,'writer');
  assert.equal(agent.steps(next)[0].data.assistant,undefined);
});

test('项目记忆按轮次生效，关闭不删除原文，不影响显式查阅，不改变已拟定步骤',async t=>{
  const f=await fixture(t),{agent,session}=f;
  agent.memory.save({name:'画幅',body:'宽屏'});
  const create=()=>agent.turn({sessionId:session,requirementId:f.a,mode:'plan',text:'画幅'}).id;
  const before=create();
  assert.deepEqual(agent.tool(session,'context',before).history,[]);
  agent.memory.event('record','创作日志','画幅','用户要求查阅时可见',{});
  assert.equal(agent.tool(session,'context',before).history[0].id,'record');
  for(const name of ['useRequirements','recallHistory','suggestMemory'])agent.setPreference({name,enabled:false});
  const id=create();
  const context=agent.tool(session,'context',id);
  assert.deepEqual(context.settings,[]);assert.deepEqual(context.history,[]);
  assert.equal(agent.tool(session,'context',before).settings.length,1);
  assert.ok(agent.tool(session,'search',id,{query:'画幅'}).length);
  assert.throws(()=>agent.tool(session,'suggest',id,{name:'画幅',body:'竖屏'}),/关闭/);
  assert.throws(()=>agent.setPreference({name:'autoAssign',enabled:'true'}),/无效/);
  assert.throws(()=>agent.setPreference({name:'other',enabled:true}),/无效/);
  agent.tool(session,'plan',id,f.plan);
  agent.setPreference({name:'useRequirements',enabled:true});
  f.restart();
  assert.equal(f.agent.preferences().recallHistory,false);
  assert.equal(f.agent.memory.settings().length,1);
  const original=f.host.createTask;let applied;
  f.host.createTask=(service,input,sources,settings,...args)=>{applied=settings;return original(service,input,sources,settings,...args);};
  await f.agent.control({id,command:'approve-plan',scopeToken:f.agent.approvalToken(id)});
  await f.agent.tick();assert.deepEqual(applied,[]);
});

test('本轮 @ 助手固定模型、技能和工作要求，下一轮自动分工不沿用点名',async t=>{
  const f=await fixture(t),{agent,session}=f;
  agent.setPreference({name:'autoAssign',enabled:true});
  const model={provider:'test-provider',model:'writer',reasoningEffort:'high'};
  const team=projectAssistants(agent);
  const assistant={...team.defaults[0],instruction:'每个镜头标明起止时间',modelSelection:model,selectedSkills:['sample-script']};
  const saved=projectAssistants(agent,'save-assistant',{scope:'workspace',revision:team.revision,assistant});
  const turn=text=>agent.turn({sessionId:session,requirementId:f.a,mode:'plan',text});
  const {id}=turn('@编剧 给我一版短片脚本');
  projectAssistants(agent,'save-assistant',{scope:'project',revision:saved.revision,
    assistant:{...assistant,instruction:'只使用静态画面',modelSelection:null,selectedSkills:[]}});
  const context=JSON.parse(agent.promptContext(session,id).split('\n')[0].slice('[工作台发送现场] '.length));
  assert.equal(context.assistant.instruction,assistant.instruction);
  const step={title:'编写脚本',type:'text',instruction:'写三个镜头',assistantId:'art'};
  agent.tool(session,'plan',id,{title:'主任务',steps:[step]});
  const plan=agent.plans()[0];
  assert.equal(plan.steps[0].assistantName,'编剧');
  assert.deepEqual(plan.steps[0].selectedSkills,['sample-script']);
  assert.equal(plan.steps[0].instruction,step.instruction);
  const next=turn('请再做一张审片图');
  const nextContext=agent.promptContext(session,next.id);
  assert.doesNotMatch(nextContext,/每个镜头标明起止时间|只使用静态画面/);
  assert.match(nextContext,/"assistants".*"art"/);
  agent.tool(session,'plan',next.id,{title:'新任务',steps:[step]});
  assert.equal(agent.steps(next.id)[0].data.assistant.name,'美术指导');
  const selected=[],created=[];
  f.host.selectModel=async(_service,_session,selection)=>selected.push(selection);
  const original=f.host.createTask;
  f.host.createTask=(service,input,...args)=>{created.push(input);return original(service,input,...args);};
  await agent.control({command:'approve-plan',id,scopeToken:plan.scopeToken});
  f.restart();await f.agent.tick();
  assert.deepEqual(selected,[model]);assert.equal(created.length,1);
  assert.deepEqual(created[0].selectedSkills,['sample-script']);
  assert.match(created[0].instruction,/每个镜头标明起止时间[\s\S]*写三个镜头/);
  assert.doesNotMatch(created[0].instruction,/只使用静态画面/);
});

test('切换助手使旧审批失效，模板跟随助手默认并保留单步覆盖',async t=>{
  const f=await fixture(t),{agent}=f;
  f.propose();
  const current=()=>agent.plans()[0],plan=current(),stepId=plan.steps[0].id;
  const control=(command,extra={})=>agent.control({id:plan.id,stepId,command,scopeToken:current().scopeToken,...extra});
  await assert.rejects(control('select-step-assistant',{assistantId:'missing'}),/不可用/);
  await control('select-step-assistant',{assistantId:'writer'});
  assert.equal(current().steps[0].assistantName,'编剧');
  await assert.rejects(control('approve-plan',{scopeToken:plan.scopeToken}),/批准范围/);
  await control('select-step-assistant',{assistantId:''});
  assert.equal(current().steps[0].assistantId,undefined);
  await control('select-step-assistant',{assistantId:'writer'});
  await control('configure-step',{instruction:'改写结尾',selectedSkills:['example-script'],confirmVersion:true});
  const {templateId}=await control('save-template',{name:'常用助手'});
  const team=projectAssistants(agent);
  const assistant={...team.assistants[0],modelSelection:{provider:'example',model:'another'},instruction:'项目的特定要求',selectedSkills:['example-other']};
  projectAssistants(agent,'save-assistant',{scope:'project',revision:team.revision,assistant});
  const requestId=randomUUID();
  await agent.control({command:'use-template',templateId,requestId,sessionId:f.session,requirementId:f.b,title:'新项目',brief:'另一份简报'});
  const next=current().steps[0];
  assert.equal(next.assistantInstruction,assistant.instruction);
  assert.equal(next.instruction,'改写结尾');assert.equal(next.confirmVersion,true);
  assert.deepEqual(next.selectedSkills,['example-script']);assert.deepEqual(next.modelSelection,assistant.modelSelection);
  assert.equal(agent.steps(plan.id)[0].data.modelSelection,null);
  assert.deepEqual(next.refs,[]);
  const first=agent.plans().find(p=>p.id===plan.id);
  await agent.control({command:'approve-plan',id:first.id,scopeToken:first.scopeToken});
  await assert.rejects(agent.control({id:first.id,stepId,command:'select-step-assistant',scopeToken:first.scopeToken,assistantId:'art'}),/已授权/);
});

test('授权前独立选模型和推理等级，重开后各任务按冻结参数派发',async t=>{
  const f=await fixture(t), selected=[];
  const flash={provider:'dsh-fixture',model:'flash',reasoningEffort:'low'};
  const pro={provider:'dsh-fixture',model:'pro',reasoningEffort:'high'};
  f.host.validateModel=async model=>{if(model.model==='missing')throw Error('指定模型当前不可用');};
  f.host.selectModel=async(_service,sessionId,model)=>selected.push({sessionId,model});
  f.plan.steps[1].modelSelection=flash;
  f.propose();
  const draft=f.agent.plans()[0];
  const choose=(stepId,modelSelection,scopeToken=f.agent.approvalToken(draft.id))=>
    f.agent.control({id:draft.id,command:'select-step-model',stepId,scopeToken,modelSelection});
  const [first,second]=draft.steps;
  assert(first.modelEditable&&second.modelEditable);
  await assert.rejects(choose(first.id,{...flash,model:'missing'}),/模型当前不可用/);
  await choose(first.id,flash);
  await assert.rejects(choose(second.id,pro,draft.scopeToken),/计划已更新/);
  await choose(second.id,null);
  assert.equal(f.agent.reviews(f.session).item.plan.steps[1].modelSelection,null);
  await choose(second.id,pro);
  await f.agent.tick();
  assert.equal(f.sent.length,0);
  assert(f.agent.plans()[0].steps.every(step=>!step.taskId));
  f.restart();
  const saved=f.agent.plans()[0];
  assert.deepEqual(saved.steps.map(step=>step.modelSelection),[flash,pro]);
  await assert.rejects(f.agent.control({id:draft.id,command:'approve-plan',scopeToken:draft.scopeToken}),/批准范围已变化/);
  await f.agent.control({id:saved.id,command:'approve-plan',scopeToken:saved.scopeToken});
  await assert.rejects(choose(second.id,null),/已授权或派发/);
  await f.agent.tick();
  await assert.rejects(choose(first.id,null),/已授权或派发/);
  await f.publish(0,{primary:true});
  await f.agent.tick();
  await f.agent.tick();
  assert.deepEqual(selected,f.sent.map(({sid},index)=>({sessionId:sid,model:[flash,pro][index]})));
  assert.deepEqual(f.sent.map(({prepared})=>f.service.tasks.get(prepared.taskId).input.modelSelection),[flash,pro]);
});

test('逐项审批和范围变更核对模型，审批先于模型目录响应时保留已批准的选择',async t=>{
  const f=await fixture(t,'step');
  const flash={provider:'dsh-fixture',model:'flash'};
  f.host.validateModel=async()=>{};
  f.host.selectModel=async()=>{};
  f.propose();
  const approve=(plan,stepId)=>f.agent.control({id:plan.id,command:'approve-step',stepId,scopeToken:plan.scopeToken});
  const choose=(plan,props)=>f.agent.control({id:plan.id,command:'select-step-model',scopeToken:plan.scopeToken,...props});
  const before=f.agent.plans()[0],stepId=before.steps[0].id;
  await choose(before,{stepId,modelSelection:flash});
  await assert.rejects(approve(before,stepId),/批准范围已变化/);
  const after=f.agent.plans()[0];
  const validation=Promise.withResolvers();
  f.host.validateModel=()=>validation.promise;
  const slow=choose(after,{stepId,modelSelection:{...flash,model:'pro'}});
  const rejected=assert.rejects(slow,/已授权或派发/);
  await approve(after,stepId);
  validation.resolve();
  await rejected;
  await f.agent.tick();
  assert.deepEqual(f.service.tasks.get(f.sent[0].prepared.taskId).input.modelSelection,flash);

  const turn=f.agent.turn({sessionId:f.session,requirementId:f.a,mode:'plan',text:'调整剩下两步'});
  f.agent.tool(f.session,'amend',turn.id,{planId:after.id,replaceFrom:2,steps:[
    {title:'归档',type:'text',instruction:'整理脚本'}, {title:'报告',type:'text',instruction:'核对脚本',executor:'codex'},
  ]});
  const proposed=f.agent.plans()[0];
  assert.deepEqual(proposed.change.steps.map(step=>step.modelEditable),[true,false]);
  assert.equal(proposed.steps[1].modelEditable,false);
  await assert.rejects(choose(proposed,{changeId:turn.id,changeIndex:1,modelSelection:flash}),/无法更换模型/);
  await choose(proposed,{changeId:turn.id,changeIndex:0,modelSelection:flash});
  const accept=plan=>f.agent.control({id:plan.id,command:'accept-change',changeId:turn.id,scopeToken:plan.scopeToken});
  await assert.rejects(accept(proposed),/批准范围已变化/);
  await accept(f.agent.plans()[0]);
  assert.deepEqual(f.agent.plans()[0].steps[1].modelSelection,flash);
});

test('多成果验收持久化，暂停后恢复原会话，同卡修订再向下游冻结两版',async t=>{
  const f=await fixture(t,'auto'), deliveries=[];
  f.host.deliverReview=async(_service,session,id,allowed,read)=>{
    assert.equal(session,f.session);
    assert(allowed());
    deliveries.push(read());
    assert(f.agent.results.admit(session,id));
    return 'sent';
  };
  f.plan.steps[0].acceptance={criteria:['脚本写出评分标准'],minCards:2};
  f.propose();
  await f.agent.tick();
  await f.publish(0,{primary:true});
  await f.publish(0,{title:'配套表'});
  await f.publish(0,{title:'附件',primary:false,presentation:'attachment'});
  await f.agent.control({id:f.turn.id,command:'pause'});
  await f.agent.tick();
  assert.equal(f.agent.plans()[0].steps[0].state,'checking');
  assert.equal(deliveries.length,0);
  const first=f.agent.plans()[0].steps[0], [script,table]=first.receipts;
  f.restart();
  await f.agent.control({id:f.turn.id,command:'resume'});
  await f.agent.tick();await f.agent.tick();
  assert.deepEqual(deliveries.map(item=>item.reviewId),[first.resultReviewId]);
  const action={reviewId:first.resultReviewId,decision:'revise',reason:'脚本缺少评分标准',cardId:script.cardId,versionId:script.versionId,instruction:'补充评分标准'};
  assert.throws(()=>f.agent.results.decide(randomUUID(),action),/本轮/);
  assert.throws(()=>f.agent.results.decide(f.session,{...action,instruction:'/wtt-new-skill 补充评分'}),/新增 Skill/);
  await f.agent.control({id:f.turn.id,command:'pause'});
  assert.throws(()=>f.agent.results.decide(f.session,action),/已失效/);
  f.agent.results.end(f.session);
  await f.agent.control({id:f.turn.id,command:'resume'});
  assert.throws(()=>f.agent.results.decide(f.session,action),/本轮/);
  await f.agent.control({id:f.turn.id,command:'review-again',stepId:first.id,resultReviewId:first.resultReviewId,scopeToken:f.agent.approvalToken(f.turn.id)});
  await f.agent.tick();
  action.reviewId=f.agent.plans()[0].steps[0].resultReviewId;
  f.agent.results.decide(f.session,action);
  assert.throws(()=>f.agent.results.decide(f.session,action),/已失效/);
  f.agent.results.end(f.session);
  f.restart();await f.agent.tick();await f.agent.tick();
  assert.equal(f.sent.length,2);
  const task=f.service.tasks.get(f.sent[1].prepared.taskId);
  assert.equal(task.outputCardId,script.cardId);
  assert.equal(task.input.revision.versionId,script.versionId);
  await f.publish(1,{primary:true});
  await f.agent.tick();await f.agent.tick();
  const final=f.agent.plans()[0].steps[0];
  assert.equal(final.receipts[0].cardId,script.cardId);
  assert.notEqual(final.receipts[0].versionId,script.versionId);
  assert.deepEqual(final.receipts[1],table);
  assert.equal(final.receipts[0].number,2);
  f.agent.results.decide(f.session,{reviewId:final.resultReviewId,decision:'accept',reason:'评分标准和配套表已齐全'});
  f.agent.results.end(f.session);
  await f.agent.tick();await f.agent.tick();
  assert.equal(f.sent.length,3);
  assert.deepEqual(f.service.tasks.get(f.sent[2].prepared.taskId).input.sources.map(({versionId,hash})=>({versionId,hash})),
    final.receipts.map(({versionId,hash})=>({versionId,hash})));
});

test('验收已投递冷启动、结果张数门禁、修订上限和停止',async t=>{
  const f=await fixture(t,'auto'), history=new Set();
  f.host.deliverReview=async(_service,session,id)=>{
    if(history.has(id))return 'observed';
    history.add(id);assert(f.agent.results.admit(session,id));return 'sent';
  };
  f.plan.steps[0].acceptance={criteria:['两份成果'],minCards:2};
  f.propose();await f.agent.tick();
  await f.publish(0,{primary:true});
  await f.agent.tick();await f.agent.tick();
  let step=f.agent.plans()[0].steps[0];
  assert.throws(()=>f.agent.results.decide(f.session,{reviewId:step.resultReviewId,decision:'accept',reason:'检查张数'}),/张数/);
  f.restart();await f.agent.tick();
  step=f.agent.plans()[0].steps[0];
  assert.equal(step.state,'review-waiting');
  assert.equal(history.size,1);
  const command={id:f.turn.id,stepId:step.id,resultReviewId:step.resultReviewId,scopeToken:f.agent.approvalToken(f.turn.id)};
  await assert.rejects(f.agent.control({...command,command:'accept-result'}),/张数/);
  await f.agent.control({...command,command:'review-again'});
  await assert.rejects(f.agent.control({...command,command:'review-again'}),/已变化/);
  await f.agent.tick();
  step=f.agent.plans()[0].steps[0];
  const review={reviewId:step.resultReviewId,reason:'补齐子项',cardId:step.receipt.cardId,versionId:step.receipt.versionId,instruction:'补充'};
  f.agent.db.prepare('UPDATE pa_steps SET revision_count=2 WHERE id=?').run(step.id);
  assert.throws(()=>f.agent.results.decide(f.session,{...review,decision:'revise'}),/修订次数/);
  f.agent.results.decide(f.session,{...review,decision:'ask'});
  await f.agent.control({id:f.turn.id,command:'stop'});
  f.restart();await f.agent.tick();
  assert.equal(f.sent.length,1);
  assert.equal(f.agent.plans()[0].state,'stopped');
});

test('验收调整未派发步骤走原范围审批，Codex 在自动档仍需逐项授权',async t=>{
  const f=await fixture(t,'auto');
  f.host.deliverReview=async(_service,session,id)=>{assert(f.agent.results.admit(session,id));return 'sent';};
  f.plan.steps[0].acceptance={criteria:['已有正式稿']};
  f.propose();await f.agent.tick();await f.publish(0,{primary:true});
  await f.agent.tick();await f.agent.tick();
  const step=f.agent.plans()[0].steps[0];
  f.agent.results.decide(f.session,{reviewId:step.resultReviewId,decision:'adjust',reason:'有正式稿，将下一项改为文字核验',
    replaceFrom:2,steps:[{title:'报告',type:'text',instruction:'核验脚本',dependsOn:[1],executor:'codex'}]});
  f.agent.results.end(f.session);
  let p=f.agent.plans()[0];
  assert.equal(p.steps[0].state,'done');
  assert.equal(p.change.steps[0].executor,'codex');
  await f.agent.tick();
  assert.equal(f.sent.length,1);
  await f.agent.control({id:p.id,command:'accept-change',changeId:p.change.id,scopeToken:p.scopeToken});
  p=f.agent.plans()[0];
  assert.equal(p.steps[1].authorized,false);
  await f.agent.tick();
  assert.equal(f.sent.length,1);
  assert.equal(f.agent.reviews(f.session).item.kind,'step');
});

test('Codex 缺失、首次启动围栏、失败与受理不明保留单次派发',{skip:!localHost},async t=>{
  const f=await fixture(t,'auto'), executor=await codexExecutor(t);
  const binary=path.join(f.root,'fake-codex');
  writeFileSync(binary,'#!/bin/sh\ncat >/dev/null\nexit 17\n',{mode:0o700});
  f.plan.steps[0].executor='codex';
  f.propose();
  let starts=0, execution;
  f.host.externalPreflight=async()=>{throw Error('找不到 Codex CLI');};
  f.host.externalRunning=id=>executor.running(id);
  f.host.runExternal=(...args)=>{starts++;execution=executor.start(...args);};
  f.host.stopExternal=(...args)=>executor.stop(...args);
  const {id:stepId}=f.agent.plans()[0].steps[0];
  await f.agent.tick();assert.equal(starts,0);
  await f.agent.control({id:f.turn.id,stepId,command:'approve-step',scopeToken:f.agent.approvalToken(f.turn.id)});
  await f.agent.tick();
  assert.match(f.agent.plans()[0].steps[0].error,/找不到 Codex/);
  assert.equal(f.agent.plans()[0].steps[0].taskId,null);
  f.host.externalPreflight=async()=>binary;
  await f.agent.control({id:f.turn.id,stepId,command:'recheck'});
  await f.agent.tick();
  const {taskId}=f.agent.plans()[0].steps[0];
  assert.throws(()=>f.service.prepareTask({taskId}),/小小瓦/);
  await execution;
  await f.agent.tick();
  assert.equal(starts,1);assert.equal(f.sent.length,0);
  assert.match(f.agent.plans()[0].steps[0].error,/退出码 17/);
  f.service.tasks.setDispatch({taskId,status:'accepted'});
  f.agent.db.prepare("UPDATE pa_steps SET state='working' WHERE id=?").run(stepId);
  f.restart();await f.agent.tick();await f.agent.tick();
  assert.equal(starts,1);
  assert.equal(f.service.tasks.get(taskId).dispatchStatus,'unknown');
  assert.match(f.agent.plans()[0].steps[0].error,/回执不明/);
  await assert.rejects(f.agent.control({id:f.turn.id,command:'stop'}),/没有原进程/);
  assert.equal(f.agent.plans()[0].state,'stopping');
});

test('只停止宿主拥有的 Codex 进程并保留任务记录',{skip:!localHost},async t=>{
  const f=await fixture(t,'auto'), executor=await codexExecutor(t);
  const previous = process.env.WTT_TEST_SECRET;
  process.env.WTT_TEST_SECRET = 'synthetic-only';
  t.after(()=>{ if(previous===undefined) delete process.env.WTT_TEST_SECRET; else process.env.WTT_TEST_SECRET=previous; });
  const marker=path.join(f.root,'started');
  const binary=path.join(f.root,'fake-codex');
  writeFileSync(binary,`#!/usr/bin/env node
const marker=${JSON.stringify(marker)},fs=require('node:fs');
fs.writeFileSync(marker+'.tmp',JSON.stringify({filtered:process.env.WTT_TEST_SECRET===undefined && process.env.OPENAI_API_KEY===undefined,args:process.argv.slice(2),cwd:process.cwd()}));
fs.renameSync(marker+'.tmp',marker);
process.stdin.resume();
setInterval(()=>{},1000);
`,{mode:0o700});
  f.plan.steps[0].executor='codex';f.propose();
  f.host.externalPreflight=async()=>binary;
  f.host.externalRunning=id=>executor.running(id);
  f.host.runExternal=(...args)=>executor.start(...args);
  f.host.stopExternal=(...args)=>executor.stop(...args);
  t.after(()=>executor.close());
  await f.agent.control({id:f.turn.id,stepId:f.agent.plans()[0].steps[0].id,command:'approve-step',scopeToken:f.agent.approvalToken(f.turn.id)});
  await f.agent.tick();
  const taskId=f.agent.plans()[0].steps[0].taskId;
  const deadline=Date.now()+3000;
  while(!existsSync(marker)&&Date.now()<deadline)await new Promise(resolve=>setTimeout(resolve,25));
  assert(existsSync(marker));
  const observed = JSON.parse(readFileSync(marker));
  assert.equal(observed.filtered,true); assert.notEqual(observed.cwd,f.root);
  assert(observed.args.includes('read-only') && observed.args.includes('shell_tool'));
  assert.equal(executor.state(f.service.tasks.get(taskId)).phase,'generating');
  await f.agent.control({id:f.turn.id,command:'stop'});
  assert.equal(executor.running(taskId),false);
  assert.equal(f.agent.plans()[0].state,'stopped');
  assert.match(f.service.tasks.get(taskId).error,/用户已停止 Codex/);
  assert.equal(f.service.tasks.get(taskId).files.length,0);
});
for(const [mode,approvals] of [['auto',0],['plan',1],['step',2]])test('跨画布冻结、冷启动、实际主产物与 '+mode+' 授权',async t=>{
  const f=await fixture(t,mode);f.agent.memory.save({name:'画幅',body:'横屏'});f.propose();f.propose();
  let count=0;const approve=async(command,stepId)=>{count++;await f.agent.control({id:f.turn.id,command,stepId,scopeToken:f.agent.approvalToken(f.turn.id)});};
  await f.agent.tick();if(mode!=='auto'){assert.equal(f.sent.length,0);await approve(mode==='plan'?'approve-plan':'approve-step',f.agent.steps(f.turn.id)[0].id);}
  f.restart();await f.agent.tick();await f.agent.tick();assert.equal(f.sent.length,1);
  const first=f.service.tasks.get(f.sent[0].prepared.taskId);assert.equal(first.input.sources[0].requirementId,f.a);assert.equal(first.requirementId,f.b);
  assert.match(first.input.sources[0].content,/冻结正文/);assert.match(f.sent[0].prepared.prompt,/横屏/);
  await f.publish(0,{primary:false,presentation:'attachment'});await f.agent.tick();assert.equal(f.sent.length,1);
  await f.publish(0,{primary:true});await f.agent.tick();f.restart();await f.agent.tick();
  if(mode==='step'){assert.equal(f.sent.length,1);await approve('approve-step',f.agent.steps(f.turn.id)[1].id);await f.agent.tick();}
  assert.equal(f.sent.length,2);const second=f.service.tasks.get(f.sent[1].prepared.taskId);
  assert.equal(second.input.sources[0].versionId,first.cardVersionId||f.service.tasks.get(first.id).cardVersionId);
  assert.equal(second.input.sources[0].requirementId,f.b);await f.publish(1,{primary:true});
  await f.agent.tick();await f.agent.tick();assert.equal(f.agent.plans()[0].state,'done');assert.equal(count,approvals);
  assert.ok(f.agent.memory.search('成果').length);assert.equal(f.agent.sessionId(),f.session);
});
test('暂停、回执未知、重开和更换总会话均不会重新派发',async t=>{
  const f=await fixture(t,'auto');f.propose();await f.agent.control({id:f.turn.id,command:'pause'});f.restart();await f.agent.tick();assert.equal(f.sent.length,0);
  f.host.prompt=async()=>{f.sent.push('received');throw Error('通信中断');};
  await f.agent.control({id:f.turn.id,command:'resume'});await f.agent.tick();f.restart();await f.agent.tick();
  assert.equal(f.sent.length,1);assert.match(f.agent.steps(f.turn.id)[0].error,/通信中断/);
  await f.agent.session(f.session);assert.throws(()=>f.propose(),/已绑定/);await f.agent.control({id:f.turn.id,command:'stop'});await f.agent.tick();assert.equal(f.sent.length,1);
});

test('新会话以新画布为默认上下文，旧委托、技能范围和设定保留',async t=>{
  const f=await fixture(t);
  f.agent.memory.save({name:'画幅',body:'横屏'});
  f.propose();
  f.host.sessionRunning=id=>id===f.session;
  await assert.rejects(f.agent.session(f.session),/正在回复/);
  f.host.sessionRunning=()=>false;
  const open=Promise.withResolvers();
  const createSession=f.host.createSession;
  f.host.createSession=()=>open.promise;
  const replacement=f.agent.session(f.session), reopening=f.agent.session();
  assert.throws(()=>f.agent.turn({sessionId:f.session,requirementId:f.a,mode:'plan',text:'旧消息'}),/正在切换/);
  open.resolve(randomUUID());
  const {sessionId}=await replacement;
  assert.equal((await reopening).sessionId,sessionId);
  f.host.createSession=createSession;
  await assert.rejects(f.agent.session(f.session),/已更新/);
  assert.equal(f.agent.reviews(sessionId).total,0);
  const turn=f.agent.turn({sessionId,requirementId:f.b,mode:'plan',text:'从这里开始'});
  f.agent.tool(sessionId,'plan',turn.id,{title:'新委托',steps:[{title:'新步骤',type:'text',instruction:'从当前画布开始'}]});
  const current=f.agent.reviews(sessionId).item.plan;
  assert.equal(current.steps[0].requirementId,f.b);
  assert.deepEqual(current.steps[0].refs,[]);
  assert.ok(f.agent.memory.effective().some(setting=>setting.name==='画幅'));
  const old=f.agent.plans().find(plan=>plan.id===f.turn.id);
  const createTask=f.host.createTask;
  f.host.createTask=(...args)=>{assert.equal(args[6],f.session);return createTask(...args);};
  await f.agent.control({id:old.id,command:'approve-plan',scopeToken:old.scopeToken});
  await f.agent.tick();
  assert.equal(f.sent.length,1);
});

test('对话授权分页按会话读取计划、当前步骤和该会话提出的范围变更',async t=>{
  const f=await fixture(t,'step');
  f.propose();
  const input=(sessionId,text)=>f.agent.turn({sessionId,requirementId:f.b,mode:'plan',text});
  const data={title:'额外交付',steps:[{type:'text',title:'摘要',instruction:'写摘要'}]};
  const second=input(f.session,'再写摘要');
  f.agent.tool(f.session,'plan',second.id,data);
  const review=f.agent.reviews(f.session);
  assert.equal(review.item.kind,'step');
  assert.equal(review.item.stepId,f.agent.steps(f.turn.id)[0].id);
  assert.equal(review.total,2);
  assert.equal(f.agent.reviews(f.session,1).item.plan.id,second.id);
  await f.agent.control({id:second.id,command:'approve-plan',scopeToken:f.agent.approvalToken(second.id)});
  assert.equal(f.agent.reviews(f.session,1).page,0);
  const {sessionId}=await f.agent.session(f.session);
  const amendment=input(sessionId,'调整旧计划');
  f.agent.tool(sessionId,'amend',amendment.id,{planId:f.turn.id,replaceFrom:1,steps:data.steps});
  const change=f.agent.reviews(sessionId).item;
  assert.equal(change.kind,'change');
  assert.equal(change.plan.change.id,amendment.id);
  assert.equal(f.agent.reviews(f.session).total,0);
  await f.agent.control({id:f.turn.id,command:'reject-change',changeId:amendment.id});
  assert.equal(f.agent.reviews(sessionId).total,0);
  assert.equal(f.agent.reviews(f.session).item.kind,'step');
});

async function uploadRevision(f,taskId,number){
  const {outputCardId,cardVersionId}=f.service.cards.binding(taskId);
  const {node}=f.service.cards.describe({requirementId:f.b,cardId:outputCardId,versionId:cardVersionId});
  const {versionId}=await f.service.cardFiles.upload({requirementId:f.b,nodeId:node.id,versionId:cardVersionId,
    headVersionId:cardVersionId,sourceHash:node.sourceHash,filename:`revision-${number}.md`,
    bytes:Buffer.from(`# 人工修订 V${number}`),operationId:randomUUID()});
  return f.service.cards.describe({requirementId:f.b,cardId:outputCardId,versionId});
}

test('接管后的停止先阻断后续步骤，共享会话未确认时保留核对入口，重启仍可停止',async t=>{
  const f=await fixture(t,'auto');f.propose();await f.agent.tick();
  const id=f.turn.id,{taskId}=f.sent[0].prepared;
  await f.publish(0,{primary:true});await f.agent.tick();
  f.agent.takeOver({id,taskId,requirementId:f.b});
  const seen=[];
  f.host.stop=async(_service,canvas,task)=>{
    seen.push([canvas,task]);
    if(seen.length===1)throw Error('共享会话需要确认');
  };
  await assert.rejects(f.agent.control({id,command:'stop'}),/共享会话/);
  const pending=f.agent.plans()[0];
  assert.equal(pending.state,'stopping');assert.equal(pending.steps[0].stopTarget,taskId);
  f.restart();await f.agent.tick();await f.agent.control({id,command:'stop'});await f.agent.tick();
  assert.deepEqual(seen,[[f.b,taskId],[f.b,taskId]]);
  assert.equal(f.agent.plans()[0].state,'stopped');assert.equal(f.sent.length,1);
  assert.equal(f.agent.plans()[0].steps[0].receipts.length,1);
});

test('接管后同卡另启的任务需用户确认范围，停止计划不会直接取消它',async t=>{
  const f=await fixture(t,'auto');f.propose();await f.agent.tick();
  const id=f.turn.id,{taskId}=f.sent[0].prepared;
  await f.publish(0,{primary:true});await f.agent.tick();
  const {cardId,choice}=f.agent.takeOver({id,taskId,requirementId:f.b});
  const {task}=f.service.createTask({requirementId:f.b,operationId:randomUUID(),outputType:'text',selectedSkills:[],
    instruction:'独立修改',selectedCardIds:[],generation:{mode:'revise',cardId,baseVersionId:choice.versionId}});
  const stops=[];f.host.stop=async(_service,_canvas,target)=>stops.push(target);
  await assert.rejects(f.agent.control({id,command:'stop'}),/另一项任务/);
  assert.deepEqual(stops,[taskId]);
  assert.equal(f.agent.plans()[0].steps[0].stopTarget,task.id);
  f.service.tasks.cancelDraft(task.id);
  f.host.stopConfirmed=async()=>true;
  await f.agent.tick();
  assert.equal(f.agent.plans()[0].state,'stopped');
  assert.equal(f.sent.length,1);
});

test('失效成果可手动换同画布修订卡，过期或伪造选择无效，后续只采用已确认版本一次',async t=>{
  const f=await fixture(t,'auto');f.propose();await f.agent.tick();
  const id=f.turn.id,{taskId}=f.sent[0].prepared;
  await f.publish(0,{primary:true});await f.agent.tick();
  const original=f.agent.takeOver({id,taskId,requirementId:f.b});
  const source={id,stepId:original.stepId,cardId:original.cardId,taskId,requirementId:f.b};
  const file=f.service.store.db.prepare('SELECT path FROM task_files WHERE task_id=?').get(taskId);
  rmSync(path.resolve(f.root,file.path));
  await assert.rejects(f.agent.control({...source,command:'use-version',versionId:original.choice.versionId}),/丢失|变更|不存在/);
  const turn=f.agent.turn({sessionId:f.session,requirementId:f.b,mode:'auto',text:'独立制作新版'});
  f.agent.tool(f.session,'plan',turn.id,{title:'新版',steps:[{...f.plan.steps[0],title:'独立修订'}]});
  await f.agent.tick();await f.publish(1,{primary:true});await f.agent.tick();
  const select=()=>{
    const {cards,token}=f.agent.replacements(source);
    assert.equal(cards.length,1);
    const [card]=cards;
    return {...source,command:'replace-result',token,replacementId:card.cardId,versionId:card.versionId,hash:card.hash};
  };
  const old=select();
  const revised=await uploadRevision(f,f.sent[1].prepared.taskId,2);
  await assert.rejects(f.agent.control(old),/已变化/);
  const current=select();
  await assert.rejects(f.agent.control({...current,hash:'invalid'}),/变化/);
  await assert.rejects(f.agent.control({...current,replacementId:original.cardId}),/变化/);
  assert.equal(f.sent.length,2);
  await f.agent.control(current);
  await assert.rejects(f.agent.control(current),/变化/);
  f.restart();await f.agent.tick();await f.agent.tick();
  assert.equal(f.sent.length,3);
  const input=f.service.tasks.get(f.sent[2].prepared.taskId).input.sources[0];
  assert.equal(input.versionId,revised.version.id);assert.equal(input.hash,revised.node.sourceHash);
  assert.equal(f.service.cards.binding(taskId).outputCardId,original.cardId);
});

test('暂停仍同步成果，接管和交回保留版本与单次派发，原任务可准确打开',async t=>{
  const f=await fixture(t,'auto');f.propose();await f.agent.tick();
  const {taskId}=f.sent[0].prepared,id=f.turn.id;
  const cardId=f.service.cards.binding(taskId).outputCardId;
  const selection={requirementId:f.b,cardId,id,stepId:f.agent.steps(id)[0].id};
  await f.agent.control({id,command:'pause'});
  await f.publish(0,{primary:true});await f.agent.tick();
  const first=f.agent.cardHandoff(selection);
  assert.equal(first.receipt.number,1);
  assert.equal(f.agent.plans()[0].state,'paused');
  assert.equal(f.sent.length,1);

  const {sessionId,requestId}=f.service.tasks.get(taskId);
  f.agent.nativeInput(sessionId,[requestId]);
  assert.equal(f.agent.cardHandoff(selection).handoff,false);
  f.agent.nativeInput(sessionId,[randomUUID()]);
  assert.equal(f.agent.cardHandoff(selection).handoff,true);
  const revision=await uploadRevision(f,taskId,2);
  const original=f.service.cards.describePending({requirementId:f.b,cardId,taskId});
  assert.equal(original.task.sessionId,sessionId);
  assert.equal(original.node.outputCard.versionId,first.receipt.versionId);
  assert.throws(()=>f.service.cards.describePending({requirementId:f.a,cardId,taskId}),/不属于/);

  f.restart();await f.agent.control({id,command:'resume'});await f.agent.tick();
  assert.equal(f.sent.length,1);
  const choose={...selection,command:'use-version',versionId:revision.version.id};
  await assert.rejects(f.agent.control({...choose,versionId:randomUUID()}),/版本已变化/);
  await Promise.all([f.agent.control(choose),f.agent.control(choose)]);
  f.restart();await f.agent.tick();await f.agent.tick();
  assert.equal(f.sent.length,2);
  const source=f.service.tasks.get(f.sent[1].prepared.taskId).input.sources[0];
  assert.equal(source.versionId,revision.version.id);
  assert.equal(source.hash,revision.node.sourceHash);
  assert.equal(f.agent.cardHandoff(selection),null);
});

test('下游领取前出现同卡新版会暂停，保留旧版后只派发一次',async t=>{
  const f=await fixture(t,'auto');f.propose();await f.agent.tick();
  const {taskId}=f.sent[0].prepared,id=f.turn.id;
  await f.publish(0,{primary:true});await f.agent.tick();
  const {outputCardId,cardVersionId}=f.service.cards.binding(taskId);
  const input={requirementId:f.b,cardId:outputCardId,id,stepId:f.agent.steps(id)[0].id};
  const create=f.host.createTask;
  let release,started;
  const gate=new Promise(resolve=>{release=resolve;});
  const preparing=new Promise(resolve=>{started=resolve;});
  f.host.createTask=async(...args)=>{started();await gate;return create(...args);};
  const inFlight=f.agent.tick();
  await preparing;
  const revision=await uploadRevision(f,taskId,2);
  release();await inFlight;await f.agent.tick();
  assert.equal(f.sent.length,1);
  assert.equal(f.agent.cardHandoff(input).choice.versionId,revision.version.id);
  assert.equal(f.agent.plans()[0].steps[1].error,'请在上游步骤选择成果版本');
  await f.agent.control({...input,command:'keep-version',versionId:revision.version.id});
  f.restart();await f.agent.tick();await f.agent.tick();
  assert.equal(f.sent.length,2);
  assert.equal(f.service.tasks.get(f.sent[1].prepared.taskId).input.sources[0].versionId,cardVersionId);
});
test('设定读取外部原文、并发保护、局部覆盖、撤销和跨月检索',async t=>{
  const f=await fixture(t);const m=f.agent.memory;
  const general=m.save({name:'画幅',body:'竖屏'}).setting;
  const item=m.save({name:'画幅',scope:'第二集',body:'横屏'}).setting;
  const file=path.join(f.root,'.wtt-workbench/memory',item.relative);
  writeFileSync(file,'外部校正');assert.equal(m.effective(['第二集'])[0].body,'外部校正');
  const conflict=m.save({...item,body:'草稿',baseRevision:item.revision});assert.equal(conflict.current.body,'外部校正');
  m.save({...conflict.current,body:'',baseRevision:conflict.current.revision});m.project({rebuild:true});
  assert.equal(m.effective(['第二集'])[0].revision,general.revision);
  m.event('g08','修正','G08 视频可播放但无法引用','补登记为主产物',{cardId:'G08'},'2026-09-01');
  m.event('g06','修正','G06 视频不能拖动时间条','修复播放定位',{cardId:'G06'},'2026-11-01');
  for(let i=0;i<1000;i++)m.event('noise'+i,'记录','无关 '+i,'普通内容');
  m.project();assert.equal(m.search('之前 G08 视频无法引用')[0].id,'g08');assert.equal(m.search('拖动时间条')[0].id,'g06');
  assert.equal(m.search('能播但加不到引用',{cardId:'G08'})[0].id,'g08');
  assert.equal(m.search('视频',{cardId:'G06'}).length,1);assert.equal(m.search('2026-09 视频')[0].id,'g08');
  assert.equal(m.entry('g08').body,'补登记为主产物');
  assert.match(readFileSync(path.join(f.root,'.wtt-workbench/memory/log/2026-09.md'),'utf8'),/G08/);
  rmSync(path.join(f.root,'.wtt-workbench/memory/log/2026-09.md'));m.project({rebuild:true});
  assert.ok(readFileSync(path.join(f.root,'.wtt-workbench/memory/log/2026-09.md'),'utf8').includes('G08'));
  const other=await fixture(t);assert.equal(other.agent.memory.search('G08').length,0);
  rmSync(file,{force:true});symlinkSync(path.join(f.root,'.wtt-workbench/workbench.sqlite'),file);
  assert.throws(()=>m.effective(['第二集']),/普通文件/);
});
test('更改派发范围只审批变更，拒绝保留原授权，旧范围不能批准新版',async t=>{
  const f=await fixture(t);f.propose();
  const token=f.agent.approvalToken(f.turn.id);
  const extra=()=>f.agent.turn({sessionId:f.session,requirementId:f.a,mode:'plan',text:'追加一个文本成果'}).id;
  const amend=id=>f.agent.tool(f.session,'amend',id,{planId:f.turn.id,steps:[{title:'片尾',type:'text',instruction:'写片尾',dependsOn:[2]}]});
  const reject=extra();amend(reject);
  await f.agent.control({id:f.turn.id,command:'reject-change',changeId:reject});
  assert.equal(f.agent.steps(f.turn.id).length,2);
  const next=extra();amend(next);await f.agent.control({id:f.turn.id,command:'accept-change',changeId:next,scopeToken:f.agent.approvalToken(f.turn.id)});
  await assert.rejects(f.agent.control({id:f.turn.id,command:'approve-plan',scopeToken:token}),/范围已变化/);
  assert.equal(f.agent.steps(f.turn.id).length,3);
  await f.agent.control({id:f.turn.id,command:'approve-plan',scopeToken:f.agent.approvalToken(f.turn.id)});
  await f.agent.tick();assert.equal(f.sent.length,1);
  await f.agent.control({id:f.turn.id,command:'mode',mode:'step'});await f.publish(0,{primary:true});
  await f.agent.tick();await f.agent.tick();assert.equal(f.sent.length,1);
});
test('现有 Markdown 单一原文、范围变更复核与外部文件保留',async t=>{
  const f=await fixture(t,'auto'), m=f.agent.memory;
  const file=path.join(f.root,'画幅.md');writeFileSync(file,'横屏');
  const {setting}=m.bind({name:'画幅',scope:'项目',document:'画幅.md'});
  assert.equal(setting.body,'横屏');assert.throws(()=>m.bind({name:'别名',document:'画幅.md'}),/已绑定/);
  assert.throws(()=>m.bind({name:'危险路径',document:'../例.md'}),/项目内/);
  f.propose();writeFileSync(file,'竖屏');await f.agent.tick();
  const step=f.agent.steps(f.turn.id)[0];assert.equal(step.authorized,0);assert.match(step.error,/设定已更新/);
  await f.agent.control({id:f.turn.id,command:'approve-step',stepId:step.id,scopeToken:f.agent.approvalToken(f.turn.id)});await f.agent.tick();
  assert.match(f.sent[0].prepared.prompt,/竖屏/);
  const current=m.effective([])[0];m.save({...current,body:'',baseRevision:current.revision});
  assert.equal(readFileSync(file,'utf8'),'竖屏');assert.equal(m.effective([]).length,0);
});
test('原生待确认阻止下游，恢复确认后按冻结来源修改同一成果卡',async t=>{
  const f=await fixture(t,'auto');let settled=false;f.host.settled=async()=>settled;
  f.propose();await f.agent.tick();await f.publish(0,{primary:true});await f.agent.tick();
  assert.equal(f.agent.steps(f.turn.id)[0].state,'working');assert.equal(f.sent.length,1);
  settled=true;await f.agent.tick();await f.agent.tick();assert.equal(f.sent.length,2);
  const first=f.service.tasks.get(f.sent[0].prepared.taskId),ref=first.input.sources[0];
  const revised=f.service.createTask({requirementId:f.b,operationId:randomUUID(),outputType:'text',selectedSkills:[],instruction:'修订脚本',
    generation:{mode:'revise',cardId:first.outputCardId,baseVersionId:first.cardVersionId},selectedCardIds:[ref.cardId],sourceRefs:[{cardId:ref.cardId,hash:ref.hash}]});
  assert.equal(revised.task.input.sources[0].requirementId,f.a);
  assert.equal(revised.task.input.sources[0].content,ref.content);
});

test('提交标记已落盘但没有回执时，重启仅核对原任务',async t=>{
  const f=await fixture(t,'auto');
  f.propose();await f.agent.tick();
  const id=f.sent[0].prepared.taskId;
  f.agent.db.prepare("UPDATE course_tasks SET status='submitting' WHERE id=?").run(id);
  f.restart();await f.agent.tick();await f.agent.tick();
  assert.equal(f.sent.length,1);
  assert.match(f.agent.steps(f.turn.id)[0].error,/回执.*核对/);
  await f.publish(0,{primary:true});await f.agent.tick();await f.agent.tick();
  assert.equal(f.sent.length,2);
});
test('取消失败保留停止请求，重开后重试原任务，后续步骤始终不派发',async t=>{
  const f=await fixture(t,'auto'); f.propose(); await f.agent.tick();
  const id=f.turn.id, taskId=f.sent[0].prepared.taskId, attempts=[];
  f.host.stop=async(_service,_canvas,task)=>{
    attempts.push(task); if(attempts.length===1)throw Error('取消暂时失败');
  };
  await assert.rejects(f.agent.control({id,command:'stop'}),/取消暂时失败/);
  assert.equal(f.agent.plans()[0].state,'stopping');
  f.restart();
  await assert.rejects(f.agent.control({id,command:'mode',mode:'auto'}));
  await f.agent.tick();await f.agent.control({id,command:'stop'});await f.agent.tick();
  assert.deepEqual(attempts,[taskId,taskId]);assert.equal(f.sent.length,1);assert.equal(f.agent.plans()[0].state,'stopped');
});

test('交错指定跨画布引用按画布读取，重复卡去重且整步共享正文上限',async t=>{
  const f=await fixture(t), refs=[];
  for(let i=0;i<20;i++){
    const requirementId=i%2?f.a:f.b;
    const {material}=f.service.canvas.addMaterial({requirementId,title:'素材'+i,content:String(i%10).repeat(8192),operationId:randomUUID()});
    refs.push({requirementId,cardId:'material:'+material.id});
  }
  const getBoard=f.service.canvas.getBoard.bind(f.service.canvas),reads=[];
  f.service.canvas.getBoard=(id,...rest)=>{reads.push(id);return getBoard(id,...rest);};
  const plan={title:'跨画布',steps:[{...f.plan.steps[0],refs:[...refs,refs[0]],useSelection:false}]};
  f.agent.tool(f.session,'plan',f.turn.id,plan);const sources=f.agent.steps(f.turn.id)[0].data.sources;
  assert.deepEqual(reads,[f.b,f.a]);assert.deepEqual(sources.map(s=>s.cardId),refs.map(r=>r.cardId));
  assert.equal(sources.reduce((n,s)=>n+s.content.length,0),60000);
  assert.equal(sources[7].content.length,2656);assert.ok(sources[8].noteTruncated);
  const anchor=refs.at(-1);
  const next=f.agent.turn({sessionId:f.session,requirementId:anchor.requirementId,refs:[anchor],mode:'plan',text:'先读选中的卡'});
  f.agent.tool(f.session,'plan',next.id,{title:'按选区顺序取正文',steps:[{...f.plan.steps[0],refs}]});
  const combined=f.agent.steps(next.id)[0].data.sources;
  assert.equal(combined[0].cardId,anchor.cardId);
  assert.equal(combined[0].content.length,8192);
  assert.equal(combined.reduce((n,s)=>n+s.content.length,0),60000);
});

test('待办统计与分页包含最早的委托，百条完成记录不会挤走待确认',async t=>{
  const f=await fixture(t);const ids=[];
  for(let i=0;i<101;i++){
    const {id}=f.agent.turn({sessionId:f.session,requirementId:f.a,mode:'plan',text:'创建计划'});
    f.agent.tool(f.session,'plan',id,{...f.plan,steps:[f.plan.steps[0]]});ids.push(id);
  }
  const all=Array.from({length:6},(_,page)=>f.agent.plans(page)).flat();
  assert.equal(new Set(all.map(p=>p.id)).size,101);
  assert.equal(f.agent.attention().filter(n=>n.type==='pending').length,101);
  assert.equal(f.agent.progress().waiting,101);
  f.agent.db.prepare("UPDATE pa_steps SET state='done',task_id=id WHERE plan_id<>?").run(ids[0]);
  f.agent.db.prepare("UPDATE pa_plans SET state='done' WHERE id<>?").run(ids[0]);
  assert.ok(f.agent.attention().some(n=>n.key==='plan:'+ids[0]));
});
test('旧项目升级短词索引后可查跨月旧日志、过滤卡片并重建',async t=>{
  const f=await fixture(t),m=f.agent.memory;
  m.event('archived','验收','原文末尾霞','最后二字云海',{cardId:'A'},'2025-01-01');
  m.event('second','验收','云海','需排除',{cardId:'B'},'2025-01-01');
  f.agent.db.exec('DROP TRIGGER pa_index_short; DROP TABLE pa_short_vocab; DROP TABLE pa_short_fts');
  f.restart();
  for(let round=0;round<2;round++){
    assert.deepEqual(f.agent.memory.search('2025-01 云海',{cardId:'A'}).map(r=>r.id),['archived']);
    assert.equal(f.agent.memory.search('霞')[0].id,'archived');
    f.agent.memory.project({rebuild:true});
  }
  f.agent.memory.event('later','复核','雪','已归档');
  assert.equal(f.agent.memory.search('雪')[0].id,'later');
});

test('步骤设置使旧审批失效；人工关口在重启、暂停、换版与重复确认后仍只派发一次',async t=>{
  const f=await fixture(t);
  f.propose();
  const plan=f.agent.plans()[0],id=plan.id,stepId=plan.steps[0].id;
  const configure={command:'configure-step',id,stepId,scopeToken:plan.scopeToken,instruction:'按审片要求输出',selectedSkills:['wtt-example'],confirmVersion:true};
  await f.agent.control(configure);
  await assert.rejects(f.agent.control(configure),/计划已更新/);
  await assert.rejects(f.agent.control({id,command:'approve-plan',scopeToken:plan.scopeToken}),/批准范围已变化/);
  const draft=f.agent.plans()[0];
  assert.deepEqual(draft.steps[0].selectedSkills,['wtt-example']);
  await f.agent.control({id,command:'approve-plan',scopeToken:draft.scopeToken});
  await assert.rejects(f.agent.control({...configure,scopeToken:draft.scopeToken}),/已授权/);
  await f.agent.tick();await f.publish(0,{primary:true});await f.agent.tick();
  const versions=()=>f.agent.plans()[0].steps[0].receipts.map(({cardId,versionId,hash})=>({cardId,versionId,hash}));
  const taskId=f.sent[0].prepared.taskId;
  const confirm={id,stepId,taskId,command:'confirm-versions',scopeToken:draft.scopeToken,versions:versions()};
  assert.equal(f.agent.steps(id)[0].state,'awaiting-version');
  await f.agent.control({id,command:'pause'});
  await assert.rejects(f.agent.control(confirm),/待确认的成果已变化/);
  f.restart();await f.agent.control({id,command:'resume'});
  const v2=await uploadRevision(f,taskId,2);
  await assert.rejects(f.agent.control(confirm),/选择版本/);
  await f.agent.control({id,stepId,command:'use-version',requirementId:f.b,cardId:confirm.versions[0].cardId,versionId:v2.version.id});
  await f.agent.tick();assert.equal(f.sent.length,1);
  await assert.rejects(f.agent.control(confirm),/待确认的成果已变化/);
  const selected={...confirm,versions:versions()};
  await f.agent.control(selected);
  await assert.rejects(f.agent.control(selected),/待确认的成果已变化/);
  f.restart();await f.agent.tick();await f.agent.tick();
  assert.equal(f.sent.length,2);
  assert.equal(f.service.tasks.get(f.sent[1].prepared.taskId).input.sources[0].versionId,v2.version.id);
});

function requestRevision(f,index=0,instruction='压缩开头，保留时间和地点'){
  const {id,scopeToken,steps:[step]}=f.agent.plans()[0];
  return {id,scopeToken,command:'request-revision',stepId:step.id,taskId:step.taskId,resultReviewId:step.resultReviewId,
    cardId:step.receipts[index].cardId,instruction,versions:step.receipts.map(({cardId,versionId,hash})=>({cardId,versionId,hash}))};
}

async function autoSwitchFixture(t,{decision='accept',manual=false}={}){
  const f=await fixture(t);
  f.host.deliverReview=async(_service,session,id)=>{assert(f.agent.results.admit(session,id));return 'sent';};
  Object.assign(f.plan.steps[0],{confirmVersion:true,...(decision&&{acceptance:{criteria:['内容完整']}})});
  if(manual)Object.assign(f.plan.steps[1],{review:true,confirmVersion:true});
  f.propose();
  const {id,scopeToken}=f.agent.plans()[0];
  await f.agent.control({id,scopeToken,command:'approve-plan'});
  await f.agent.tick();
  await f.publish(0,{primary:true});await f.agent.tick();await f.agent.tick();
  if(decision){
    const reviewId=f.agent.plans()[0].steps[0].resultReviewId;
    f.agent.results.decide(f.session,{reviewId,decision,reason:'核对脚本'});
    f.agent.results.end(f.session);
  }
  const {stepId,taskId,resultReviewId,versions}=requestRevision(f);
  const change={id,scopeToken:f.agent.plans()[0].scopeToken,command:'mode',mode:'auto',adopt:{stepId,taskId,resultReviewId,versions}};
  return {f,change};
}

test('切到全自动仅采用快照中已验收的版本，冷启动后下游只派发一次',async t=>{
  const {f,change}=await autoSwitchFixture(t);
  assert.equal(f.agent.plans()[0].steps[0].canAdoptOnSwitch,true);
  await f.agent.control(change);
  await assert.rejects(f.agent.control(change),/计划已更新|验收结果已变化/);
  f.restart();await f.agent.tick();await f.agent.tick();
  assert.equal(f.sent.length,2);
  assert.equal(f.agent.plans()[0].steps[0].state,'done');
  assert.equal(f.service.tasks.get(f.sent[1].prepared.taskId).input.sources[0].versionId,change.adopt.versions[0].versionId);
});

test('切到全自动保留后续步骤的开工和成果确认，重复选择不批准新成果',async t=>{
  const {f,change}=await autoSwitchFixture(t,{manual:true});
  await f.agent.control(change);await f.agent.tick();
  const {id,scopeToken,steps:[,next]}=f.agent.plans()[0];
  assert.equal(f.sent.length,1);assert(next.review&&next.confirmVersion&&!next.authorized);
  await f.agent.control({id,scopeToken,command:'approve-step',stepId:next.id});
  await f.agent.tick();await f.publish(1,{primary:true});await f.agent.tick();
  await f.agent.control({id,command:'mode',mode:'auto'});await f.agent.tick();
  assert.equal(f.agent.plans()[0].steps[1].state,'awaiting-version');
});

test('切到全自动不代替未验收或待复核的人工决定，旧客户端只改执行方式',async t=>{
  for(const decision of [null,'ask','accept']){
    const {f,change}=await autoSwitchFixture(t,{decision});
    if(decision!=='accept'){
      assert(!f.agent.plans()[0].steps[0].canAdoptOnSwitch);
      await assert.rejects(f.agent.control(change),/验收结果已变化/);
    }
    await f.agent.control({...change,adopt:undefined});await f.agent.tick();
    assert.equal(f.sent.length,1);
    assert.equal(f.agent.plans()[0].steps[0].state,decision==='ask'?'review-waiting':'awaiting-version');
  }
});

test('切到全自动遇到过期、伪造或被替换的版本时整次撤销',async t=>{
  const {f,change}=await autoSwitchFixture(t);
  const {adopt}=change;
  for(const key of ['resultReviewId','taskId','stepId','versions']){
    await assert.rejects(f.agent.control({...change,adopt:{...adopt,[key]:key==='versions'?[]:randomUUID()}}),/验收结果已变化/);
  }
  await assert.rejects(f.agent.control({...change,scopeToken:randomUUID()}),/计划已更新/);
  await f.agent.control({id:change.id,command:'pause'});
  await assert.rejects(f.agent.control(change),/验收结果已变化/);
  await f.agent.control({id:change.id,command:'resume'});
  await uploadRevision(f,adopt.taskId,2);
  assert(!f.agent.plans()[0].steps[0].canAdoptOnSwitch);
  await assert.rejects(f.agent.control(change),/成果已有新版/);
  assert.equal(f.agent.plans()[0].mode,'plan');
  assert.equal(f.agent.plans()[0].steps[0].state,'awaiting-version');
  assert.equal(f.sent.length,1);
});

test('验收后文件被改动，不沿用旧哈希自动采用',async t=>{
  const {f,change}=await autoSwitchFixture(t);
  const file=f.agent.db.prepare('SELECT path FROM task_files WHERE task_id=?').get(change.adopt.taskId);
  writeFileSync(path.join(f.root,file.path),'已被其他程序改写');
  await assert.rejects(f.agent.control(change),/文件|变化|变更|不可用/);
  assert.equal(f.agent.plans()[0].mode,'plan');
  assert.equal(f.agent.plans()[0].steps[0].state,'awaiting-version');
  assert.equal(f.sent.length,1);
});

async function chatDelivery(t,options={},more=[],second=false){
  const f=await fixture(t);
  f.agent.setPreference({name:'autoAssign',enabled:true});
  f.host.selectModel=async()=>{};
  f.host.deliverReview=async()=>'unconfirmed';
  const base={sessionId:f.session,requirementId:f.b,mode:'smart',text:'把开场改成一句问话。'};
  const message=(overrides={},source={})=>{
    const fields={...base,...overrides};
    const {id}=f.agent.turn(fields,source);
    const context=JSON.parse(f.agent.promptContext(fields.sessionId,id).split('\n')[0].slice('[工作台发送现场] '.length));
    return {id,context,revise:(data={})=>f.agent.tool(fields.sessionId,'revise',id,data)};
  };
  const draft=message({text:'写一段开场白',mode:'auto'});
  const plan={title:'文案',steps:[{type:'text',title:'开场白',instruction:'写一段开场白',assistantId:'writer',...options},...more]};
  f.agent.tool(f.session,'plan',draft.id,plan);
  await f.agent.tick();await f.publish(0,{primary:true});
  if(second)await f.publish(0,{title:'副稿'});
  await f.agent.tick();await f.agent.tick();
  return {f,message,plan,initial:f.agent.plans()[0]};
}

test('原对话修订中断后修改当前步，沿用原卡和本次修订的确认要求',async t=>{
  const {f,message,initial}=await chatDelivery(t);
  const create=f.host.createTask;
  f.host.createTask=async()=>{throw Error('读取技能目录超时');};
  await message().revise();await f.agent.tick();
  const {id,scopeToken,steps:[step]}=f.agent.plans()[0];
  assert(step.canRepair&&step.confirmVersion);
  f.host.createTask=create;
  await f.agent.control({command:'repair-step',id,scopeToken,stepId:step.id,instruction:'写简短开场',selectedSkills:[],confirmVersion:step.confirmVersion});
  await f.agent.tick();await f.publish(1,{primary:true});await f.agent.tick();
  const revised=f.agent.plans()[0].steps[0];
  assert.equal(revised.state,'awaiting-version');
  assert.equal(revised.receipt.cardId,initial.steps[0].receipt.cardId);
  assert.equal(revised.receipt.number,2);
  assert.equal(f.sent.length,2);
});

test('原对话直接说修改意见，同卡连续出 V2 和 V3，重放不重派，问答与另写独立作品无隐式引用',async t=>{
  const {f,message,plan,initial}=await chatDelivery(t);
  const v1=initial.steps[0].receipt,turn=message();
  assert.deepEqual(turn.context.revisionTarget,{title:v1.title,number:1,state:'done'});
  assert.deepEqual(turn.context.sources,[]);
  await assert.rejects(turn.revise({instruction:'模型编造的修改要求',cardId:randomUUID()}),/只传/);
  const result=await turn.revise();
  assert.deepEqual(result,{saved:true,planId:turn.id,needsApproval:false});
  assert.deepEqual(await turn.revise(),result);
  assert.throws(()=>f.agent.tool(f.session,'plan',turn.id,plan),/已有交付/);
  assert.throws(()=>f.agent.tool(f.session,'amend',turn.id,plan),/已有交付/);
  f.restart();await f.agent.tick();await f.agent.tick();
  const task=f.service.tasks.get(f.sent[1].prepared.taskId);
  assert.equal(task.input.revision.versionId,v1.versionId);
  assert.match(task.input.instruction,/编剧[\s\S]*本次修订要求：把开场改成一句问话。/);
  assert.deepEqual(task.input.sources,[]);
  await f.publish(1,{primary:true});await f.agent.tick();
  const another=message({text:'再短一点。'});
  assert.equal(another.context.revisionTarget.state,'awaiting-version');
  assert.equal(another.context.revisionTarget.number,2);
  assert.deepEqual(await another.revise(),result);
  assert.deepEqual(await another.revise(),result);
  assert.throws(()=>f.agent.tool(f.session,'plan',another.id,plan),/已有交付/);
  await f.agent.tick();await f.publish(2,{primary:true});await f.agent.tick();
  const [revision,original]=f.agent.plans();
  assert.deepEqual(original,initial);
  assert.equal(revision.steps[0].state,'awaiting-version');
  assert.equal(revision.steps[0].receipt.cardId,v1.cardId);
  assert.equal(revision.steps[0].receipt.number,3);
  await f.agent.control({...requestRevision(f),command:'confirm-versions'});await f.agent.tick();
  assert.equal(f.agent.completedActivity(f.session).latestOutput.number,3);
  const question=message({text:'为什么用反问句？'});
  assert.equal(question.context.revisionTarget.number,3);
  await f.agent.tick();
  assert.equal(f.sent.length,3);
  const separate=message({text:'另外写一段，与刚才无关。'});
  assert.equal(separate.context.revisionTarget,undefined);
  await assert.rejects(question.revise(),/对话已变化/);
  f.agent.tool(f.session,'plan',separate.id,plan);
  await f.agent.tick();
  const fresh=f.service.tasks.get(f.sent[3].prepared.taskId);
  assert.notEqual(fresh.outputCardId,v1.cardId);
  assert.equal(fresh.input.revision,undefined);
  assert.deepEqual(fresh.input.sources,[]);
});

test('分步待审时只改当前成果，原计划在新版确认后按该版本继续',async t=>{
  const {f,message,initial}=await chatDelivery(t,{confirmVersion:true},[
    {title:'旁白',instruction:'用确认稿写旁白',type:'text',dependsOn:[1]},
  ]);
  const turn=message();
  assert.equal(turn.context.revisionTarget.state,'awaiting-version');
  assert.equal((await turn.revise()).planId,initial.id);
  await f.agent.tick();await f.publish(1,{primary:true});await f.agent.tick();await f.agent.tick();
  const revised=f.agent.plans()[0].steps[0];
  assert.equal(revised.state,'awaiting-version');
  assert.equal(f.sent.length,2);
  await f.agent.control({...requestRevision(f),command:'confirm-versions'});await f.agent.tick();
  assert.equal(f.service.tasks.get(f.sent[2].prepared.taskId).input.sources[0].versionId,revised.receipt.versionId);
});

test('单卡验收等待可直接提意见，修订后重新验收，多个并行计划不猜测目标',async t=>{
  const {f,message,initial,plan}=await chatDelivery(t,{acceptance:{criteria:['开场简洁']}});
  const turn=message();
  assert.equal(turn.context.revisionTarget.state,'review-waiting');
  await turn.revise();
  await f.agent.tick();await f.publish(1,{primary:true});await f.agent.tick();await f.agent.tick();
  const [step]=f.agent.plans()[0].steps;
  assert.equal(step.receipt.cardId,initial.steps[0].receipt.cardId);
  assert.equal(step.receipt.number,2);
  assert.notEqual(step.resultReviewId,initial.steps[0].resultReviewId);
  assert.equal(step.state,'review-waiting');
  const second=message({text:'另做一段独立的开场白',mode:'auto'});
  f.agent.tool(f.session,'plan',second.id,plan);
  await f.agent.tick();await f.publish(2,{primary:true});await f.agent.tick();await f.agent.tick();
  assert.equal(f.agent.plans().length,2);
  assert.equal(message().context.revisionTarget,undefined);
});

test('聊天修订保留先规划和逐项授权，不擅自派发指定模型或技能',async t=>{
  for(const [mode,options] of [['plan',{}],['step',{}],['smart',{selectedSkills:['copy-editor']}],
    ['smart',{modelSelection:{provider:'fixture',model:'pro'}}],['step',{confirmVersion:true}]]){
    const {f,message}=await chatDelivery(t,options);
    const result=await message({mode}).revise();
    assert.equal(result.needsApproval,true);
    await f.agent.tick();
    assert.equal(f.sent.length,1);
    const pending=f.agent.plans()[0];
    assert.equal(pending.steps[0].authorized,false);
    assert.equal(pending.state,mode==='plan'?'approval':'running');
    await f.agent.control({command:mode==='plan'?'approve-plan':'approve-step',id:pending.id,
      stepId:pending.steps[0].id,scopeToken:pending.scopeToken});
    await f.agent.tick();
    assert.equal(f.sent.length,2);
  }
});

test('附件、引用、技能、点名、模板、微信、跨画布、新对话和多份成果不暗选修订对象',async t=>{
  const {f,message}=await chatDelivery(t);
  for(const [fields,origin] of [[{hasAttachments:true}],[{text:'@编剧 重写'}],[{text:'/write-copy 重写'}],
    [{requirementId:f.a}],[{mode:'plan'},{origin:'wechat'}],[{mode:'plan'},{template:true}],
    [{refs:[{requirementId:f.a,cardId:f.service.canvas.getBoard(f.a).nodes.find(n=>n.title==='采访甲').id}]}]]){
    const turn=message(fields,origin);
    assert.equal(turn.context.revisionTarget,undefined);
    await assert.rejects(turn.revise(),/没有唯一/);
    f.agent.db.prepare('DELETE FROM pa_turns WHERE id=?').run(turn.id);
  }
  const {sessionId}=await f.agent.session(f.session);
  assert.equal(message({sessionId}).context.revisionTarget,undefined);
  assert.equal((await chatDelivery(t,{},[],true)).message().context.revisionTarget,undefined);
});

test('修订提交前再次核对同一轮和版本，不接受新创作与修订双投',async t=>{
  const {f,message,initial}=await chatDelivery(t),draft=message();
  const started=Promise.withResolvers(),finish=Promise.withResolvers();
  f.host.settled=async()=>{started.resolve();return finish.promise;};
  const response=draft.revise();
  await started.promise;
  await uploadRevision(f,initial.steps[0].taskId,2);
  finish.resolve(true);
  await assert.rejects(response,/成果或版本已变化/);
  assert.equal(f.agent.plans().length,1);
  const second=await chatDelivery(t),create=second.message({text:'另起一篇。'});
  second.f.agent.tool(second.f.session,'plan',create.id,second.plan);
  await assert.rejects(create.revise(),/已有交付/);
});

async function completedRequest(f,options={}){
  f.plan.steps=[{...f.plan.steps[0],...options}];
  f.propose();await f.agent.tick();await f.publish(0,{primary:true});
  await f.agent.tick();await f.agent.tick();
  const activity=f.agent.chatActivity(f.session,[]);
  const request={...requestRevision(f),command:'revise-completed',requestId:randomUUID(),
    requirementId:f.b,sessionId:f.session};
  assert.equal(activity.canReviseCompleted,true);
  assert.equal(activity.stepId,request.stepId);
  assert.equal(activity.taskId,request.taskId);
  return request;
}

test('原对话从唯一成果发起修订，保留已完成计划、助手和模型，重试只发一次，新版仍需确认',async t=>{
  const f=await fixture(t,'auto','writer'),modelSelection={provider:'fixture',model:'pro'};
  const models=[],created=[],create=f.host.createTask;
  f.host.selectModel=async(_service,_session,selection)=>models.push(selection);
  f.host.createTask=(svc,input,...args)=>{created.push(input);return create(svc,input,...args);};
  const change=await completedRequest(f,{modelSelection,assistantId:'writer',selectedSkills:['qa-layout']});
  const original=f.agent.plans()[0];
  const {requestId,cardId,versions}=change;
  const wakes=[];
  f.host.wake=(_service,id)=>wakes.push(id);
  const result=await f.agent.control(change);
  assert.deepEqual(result,{saved:true,planId:requestId});
  assert.deepEqual(wakes,[requestId]);
  assert.deepEqual(await f.agent.control(change),result);
  await assert.rejects(f.agent.control({...change,instruction:'另一稿'}),/请求已变化/);
  await assert.rejects(f.agent.control({...change,requestId:randomUUID()}),/原对话/);
  f.restart();await f.agent.tick();await f.agent.tick();
  assert.equal(f.sent.length,2);
  assert.deepEqual(models,[modelSelection,modelSelection]);
  assert.deepEqual(created[1].selectedSkills,['qa-layout']);
  assert.match(created[1].instruction,/编剧[\s\S]+压缩开头/);
  const task=f.service.tasks.get(f.sent[1].prepared.taskId);
  assert.equal(task.outputCardId,cardId);
  assert.equal(task.input.revision.versionId,versions[0].versionId);
  assert.equal(task.input.sources.length,1);
  assert.equal(task.input.sources[0].title,'采访甲');
  await f.publish(1,{primary:true});await f.agent.tick();await f.agent.tick();
  const [revision,history]=f.agent.plans();
  assert.deepEqual(history,original);
  assert.equal(revision.steps[0].state,'awaiting-version');
  assert.equal(revision.steps[0].receipts[0].cardId,cardId);
  assert.equal(revision.steps[0].receipts[0].number,2);
  await f.agent.control({...requestRevision(f),command:'confirm-versions'});await f.agent.tick();
  assert.equal(f.agent.completedActivity(f.session).latestOutput.number,2);
  assert.equal(f.agent.completedActivity(f.session).canReviseCompleted,true);
  assert.equal(f.agent.db.prepare('SELECT count(*) n FROM output_cards').get().n,1);
});

test('已完成成果修订拒绝伪造范围、技能、跨会话和跨画布，等待期间出现新版则回滚',async t=>{
  const f=await fixture(t,'auto'),request=await completedRequest(f);
  for(const invalid of [{sessionId:randomUUID()},{requirementId:f.a},{cardId:randomUUID()},
    {scopeToken:'旧范围'},{taskId:randomUUID()},{stepId:randomUUID()},
    {versions:[{...request.versions[0],hash:'旧文件'}]},{instruction:'/new-action 开始'}])
    await assert.rejects(f.agent.control({...request,...invalid}),/对话|原卡|新增 Skill/);
  const started=Promise.withResolvers(),finish=Promise.withResolvers();
  f.host.settled=async()=>{started.resolve();return finish.promise;};
  const pending=f.agent.control(request);
  await started.promise;
  await uploadRevision(f,request.taskId,2);
  finish.resolve(true);
  await assert.rejects(pending,/原对话|版本/);
  assert.equal(f.agent.plans().length,1);
  assert.equal(f.sent.length,1);
});

test('已完成成果修订永不自动跟入下一轮对话，多卡交付不推测要改哪张',async t=>{
  const f=await fixture(t,'auto'),request=await completedRequest(f);
  const next=f.agent.turn({sessionId:f.session,requirementId:f.b,mode:'smart',text:'另写一份'});
  assert.equal(f.agent.completedActivity(f.session),null);
  await assert.rejects(f.agent.control(request),/原对话/);
  f.agent.tool(f.session,'plan',next.id,{title:'新稿',steps:[f.plan.steps[0]]});
  await f.agent.tick();await f.publish(1,{primary:true});await f.publish(1,{title:'副稿'});
  await f.agent.tick();await f.agent.tick();
  assert.equal(f.agent.completedActivity(f.session).canReviseCompleted,undefined);
  const task=f.service.tasks.get(f.sent[1].prepared.taskId);
  assert.notEqual(task.outputCardId,request.cardId);
  assert.equal(task.input.revision,undefined);
  assert.deepEqual(task.input.sources,[]);
});

test('画布增量按正式卡去重，附件不提示，跨画布修订仅刷新目标并保留同批未改的卡',async t=>{
  const f=await fixture(t,'auto');
  f.plan.steps=[{...f.plan.steps[0],confirmVersion:true}];
  const progress=(canvas=f.b,afterOutput=0)=>f.agent.progress([],canvas,afterOutput);
  f.propose();await f.agent.tick();
  const dispatched=progress(),source=progress(f.a);
  await f.publish(0,{presentation:'attachment'});
  assert.deepEqual(progress().outputs,[]);
  assert.equal(progress().signature,dispatched.signature);
  await f.publish(0,{primary:true,title:'主稿'});
  await f.publish(0,{title:'副稿'});
  await f.agent.tick();
  const first=progress();
  assert.deepEqual(first.outputs.map(x=>[x.title,x.number,x.canvasTitle]),[['主稿',1,'制作'],['副稿',1,'制作']]);
  assert.notEqual(first.signature,dispatched.signature);
  assert.equal(progress(f.a).signature,source.signature);
  await f.agent.control(requestRevision(f,1));await f.agent.tick();
  const replacing=progress();
  assert.notEqual(replacing.signature,first.signature);
  assert.deepEqual(replacing.outputs,first.outputs);
  await f.publish(1,{primary:true,title:'修订稿'});await f.agent.tick();
  const revised=progress(),delta=progress(f.a,first.outputCursor);
  assert.notEqual(revised.signature,replacing.signature);
  assert.equal(delta.signature,source.signature);
  assert.deepEqual(revised.outputs.map(x=>[x.title,x.number]),[['主稿',1],['修订稿',2]]);
  assert.deepEqual(delta.outputs,[revised.outputs[1]]);
  assert.equal(delta.outputs[0].cardId,first.outputs[1].cardId);
  assert.equal(delta.outputs[0].versionId,f.agent.plans()[0].steps[0].receipts[1].versionId);
  const confirm=requestRevision(f,1);
  await f.agent.control({...confirm,command:'confirm-versions'});await f.agent.tick();
  const activity=f.agent.chatActivity(f.session,[]);
  assert.equal(activity.state,'done');
  assert.deepEqual(activity.latestOutput,{...delta.outputs[0]});
  f.restart();
  assert.deepEqual(progress(f.b,revised.outputCursor).outputs,[]);
  assert.deepEqual(f.agent.chatActivity(f.session,[]),activity);
});

test('待确认的多份成果按指定卡修改，保留同组成果、模型与技能，重开后采用最新版本才继续',async t=>{
  const f=await fixture(t,'auto'),modelSelection={provider:'fixture',model:'pro'};
  Object.assign(f.plan.steps[0],{confirmVersion:true,modelSelection,selectedSkills:['qa-layout']});
  const created=[],create=f.host.createTask,wake=[];
  f.host.selectModel=async()=>{};
  f.host.createTask=(svc,input,...args)=>{created.push(input);return create(svc,input,...args);};
  f.host.wake=(_service,id)=>wake.push(id);
  f.propose();await f.agent.tick();await f.publish(0,{primary:true});await f.publish(0,{title:'配套表'});await f.agent.tick();
  const pendingKey=()=>f.agent.attention().find(event=>event.type==='pending')?.key;
  const initialNotification=pendingKey();
  const change=requestRevision(f,1,'改为两栏'),{id,cardId,versions}=change;
  const [first,second]=f.agent.plans()[0].steps[0].receipts;
  assert.equal(second.cardId,cardId);
  await f.agent.control(change);
  assert.equal(wake.at(-1),id);
  await assert.rejects(f.agent.control(change),/成果已变化/);
  await assert.rejects(f.agent.control({...change,command:'confirm-versions'}),/成果已变化/);
  const turn=f.agent.turn({sessionId:f.session,requirementId:f.a,mode:'auto',text:'试图替换正在修改的步骤'});
  assert.throws(()=>f.agent.tool(f.session,'amend',turn.id,{planId:id,replaceFrom:1,steps:f.plan.steps}),/只能变更未派发/);
  f.restart();
  const pending=f.agent.plans()[0].steps[0];
  assert.equal(pending.revisionInstruction,change.instruction);
  assert.equal(pending.revisionCardId,cardId);
  assert.equal(pending.settingsEditable,false);
  await f.agent.tick();await f.agent.tick();
  assert.equal(f.sent.length,2);
  assert.deepEqual(created[1].modelSelection,modelSelection);
  assert.deepEqual(created[1].selectedSkills,['qa-layout']);
  assert.deepEqual(created[1].generation,{mode:'revise',cardId,baseVersionId:versions[1].versionId});
  assert.match(created[1].instruction,/本次修订要求：改为两栏/);
  await f.publish(1,{primary:true});await f.agent.tick();
  const revised=f.agent.plans()[0].steps[0];
  assert.deepEqual(revised.receipts[0],first);
  assert.equal(revised.receipts[1].number,2);
  assert.equal(revised.state,'awaiting-version');
  assert.equal(revised.revisionCount,0);
  const secondNotification=pendingKey();
  assert.ok(secondNotification&&secondNotification!==initialNotification);
  assert.equal(pendingKey(),secondNotification);
  await f.agent.control(requestRevision(f,1,'修改列名'));await f.agent.tick();
  assert.equal(created[2].generation.baseVersionId,revised.receipts[1].versionId);
  await f.publish(2,{primary:true});await f.agent.tick();await f.agent.tick();
  assert.equal(f.sent.length,3);
  const final=requestRevision(f,1);
  await f.agent.control({...final,command:'confirm-versions'});
  await assert.rejects(f.agent.control(final),/成果已变化/);
  f.restart();await f.agent.tick();await f.agent.tick();
  assert.equal(f.sent.length,4);
  assert.deepEqual(f.service.tasks.get(f.sent[3].prepared.taskId).input.sources.map(({versionId,hash})=>({versionId,hash})),
    final.versions.map(({versionId,hash})=>({versionId,hash})));
});

test('复核待处理时提意见，自动修订和复核通过仍需人工确认，模板保留原策略',async t=>{
  const f=await fixture(t,'auto');
  f.host.deliverReview=async(_service,session,id)=>{assert(f.agent.results.admit(session,id));return 'sent';};
  f.plan.steps[0].acceptance={criteria:['内容完整']};
  f.propose();await f.agent.tick();
  async function review(index,decision){
    await f.publish(index,{primary:true});await f.agent.tick();await f.agent.tick();
    const step=f.agent.plans()[0].steps[0];
    f.agent.results.decide(f.session,{reviewId:step.resultReviewId,decision,reason:'核对交付',cardId:step.receipt.cardId,
      versionId:step.receipt.versionId,instruction:'写明采访时间'});
    f.agent.results.end(f.session);
  }
  await review(0,'ask');
  const request=requestRevision(f);
  await assert.rejects(f.agent.control({...request,resultReviewId:randomUUID()}),/成果已变化/);
  await f.agent.control(request);await f.agent.tick();
  await review(1,'revise');
  f.restart();await f.agent.tick();
  await review(2,'accept');await f.agent.tick();
  const {id,scopeToken,steps:[step]}=f.agent.plans()[0];
  assert.equal(step.state,'awaiting-version');
  assert.equal(step.revisionCount,1);
  assert.equal(step.confirmVersion,true);
  assert.equal(step.receipt.number,3);
  assert.equal(f.sent.length,3);
  const {templateId}=await f.agent.control({id,scopeToken,command:'save-template',name:'保留原流程'});
  const template=f.agent.db.prepare('SELECT steps FROM pa_templates WHERE id=?').get(templateId);
  assert.equal(JSON.parse(template.steps)[0].confirmVersion,false);
  assert(!template.steps.includes(request.instruction));
  await f.agent.control({...requestRevision(f),command:'confirm-versions'});await f.agent.tick();
  assert.equal(f.sent.length,4);
});

test('修改意见校验执行权限、用户接管、正式版本、技能和当前范围，拒绝过期调用',async t=>{
  const f=await fixture(t,'auto');
  f.plan.steps[0].confirmVersion=true;
  f.propose();await f.agent.tick();await f.publish(0,{primary:true});await f.agent.tick();
  const change=requestRevision(f),{id,stepId,taskId,cardId,versions}=change;
  for(const invalid of [{instruction:'  '},{instruction:'长'.repeat(2801)},{instruction:'/wtt-new-skill 不在授权内'},
    {scopeToken:'旧范围'},{taskId:randomUUID()},{cardId:randomUUID()},{stepId:randomUUID()},
    {versions:[]},{versions:[{...versions[0],hash:'旧文件'}]}]){
    await assert.rejects(f.agent.control({...change,...invalid}),/修改意见|新增 Skill|成果已变化|请选择要修改/);
  }
  await f.agent.control({command:'pause',id});
  await assert.rejects(f.agent.control(change),/成果已变化/);
  await f.agent.control({command:'resume',id});
  await f.agent.control({command:'mode',mode:'step',id});
  await assert.rejects(f.agent.control(change),/成果已变化/);
  const current=requestRevision(f);
  const amendment=f.agent.turn({sessionId:f.session,requirementId:f.a,mode:'plan',text:'补一个片尾'});
  f.agent.tool(f.session,'amend',amendment.id,{planId:id,steps:[{title:'片尾',type:'text',instruction:'写片尾'}]});
  const withChange=requestRevision(f);
  await assert.rejects(f.agent.control(withChange),/处理计划变更/);
  await f.agent.control({id,command:'reject-change',changeId:amendment.id});
  await assert.rejects(f.agent.control(withChange),/成果已变化/);
  f.host.settled=async()=>false;
  await assert.rejects(f.agent.control(current),/仍在运行/);
  f.host.settled=async()=>true;
  f.host.pending=async()=>({callId:'待回答'});
  await assert.rejects(f.agent.control(current),/仍在运行/);
  f.host.pending=async()=>null;
  const uploaded=await uploadRevision(f,taskId,2);
  await assert.rejects(f.agent.control(current),/选择版本/);
  const select={id,stepId,cardId,requirementId:f.b};
  await f.agent.control({...select,command:'take-over'});
  await assert.rejects(f.agent.control(current),/成果已变化/);
  await f.agent.control({...select,command:'use-version',versionId:uploaded.version.id});
  await assert.rejects(f.agent.control(current),/成果已变化/);
  const valid=requestRevision(f);
  const {task}=f.service.createTask({requirementId:f.b,operationId:randomUUID(),outputType:'text',selectedSkills:[],
    instruction:'另一次手动修改',selectedCardIds:[],generation:{mode:'revise',cardId,baseVersionId:uploaded.version.id}});
  await assert.rejects(f.agent.control(valid),/已有修改任务/);
  f.service.tasks.cancelDraft(task.id);
  await f.agent.control(valid);
  await f.agent.control({id,command:'mode',mode:'step'});
  await f.agent.tick();assert.equal(f.sent.length,1);
  await f.agent.control({id,command:'stop'});
  await assert.rejects(f.agent.control(valid),/已结束/);
  f.restart();await f.agent.tick();assert.equal(f.sent.length,1);
});

test('保留旧版后按用户选定版本修改，原卡新版仍可查，结算检查期间的接管优先',async t=>{
  const f=await fixture(t,'auto');
  f.plan.steps[0].confirmVersion=true;
  f.propose();await f.agent.tick();await f.publish(0,{primary:true});await f.agent.tick();
  const {id,taskId,cardId,stepId,versions}=requestRevision(f);
  const uploaded=await uploadRevision(f,taskId,2);
  const ref={id,stepId,cardId,requirementId:f.b};
  await f.agent.control({...ref,command:'keep-version',versionId:uploaded.version.id});
  await f.agent.control(requestRevision(f));
  f.restart();await f.agent.tick();
  const task=f.service.tasks.get(f.sent[1].prepared.taskId);
  assert.equal(task.input.revision.versionId,versions[0].versionId);
  await f.publish(1,{primary:true});await f.agent.tick();
  const {card,version}=f.service.cards.describe({requirementId:f.b,cardId});
  assert.equal(version.number,3);
  assert.equal(version.baseVersionId,versions[0].versionId);
  assert(card.versions.some(v=>v.id===uploaded.version.id));
  const check=Promise.withResolvers(),ready=Promise.withResolvers();
  f.host.settled=async()=>{ready.resolve();return check.promise;};
  const late=f.agent.control(requestRevision(f));
  await ready.promise;
  await f.agent.control({...ref,command:'take-over'});
  check.resolve(true);
  await assert.rejects(late,/成果已变化/);
  await f.agent.tick();assert.equal(f.sent.length,2);
});

test('编辑和裁剪只影响后续实例，旧版本不能覆盖、生成或删除，删除后历史任务仍在',async t=>{
  const f=await fixture(t);
  f.plan.steps.push({title:'成片',type:'video',instruction:'按分镜渲染',dependsOn:[1,2]});
  f.propose();
  const source=f.agent.plans()[0];
  const save=name=>f.agent.control({command:'save-template',id:source.id,scopeToken:source.scopeToken,name});
  const {templateId}=await save('短片');
  await save('另一模板');
  const [initial,summary]=planTemplates(f.agent,true);
  assert.deepEqual({...summary},{id:templateId,name:'短片'});
  assert.deepEqual(initial.preview.map(s=>s.title),source.steps.map(s=>s.title));
  const selected=readTemplate(f.agent,{templateId,preview:true});
  assert.deepEqual(selected.preview[2].deps,[1,2]);
  assert(!selected.preview.some(step=>'instruction' in step||'selectedSkills' in step));
  assert.equal(selected.token,readTemplate(f.agent,{templateId}).token);
  const get=()=>readTemplate(f.agent,{templateId});
  const first=get();
  const apply=expectedToken=>f.agent.control({command:'use-template',templateId,expectedToken,requestId:randomUUID(),requirementId:f.b,sessionId:f.session,title:'试做',brief:'生成宣传片'});
  const before=await apply(first.token);
  const edit={command:'update-template',templateId,requirementId:f.b,expectedToken:first.token,steps:first.steps,name:'精简版'};
  await assert.rejects(f.agent.control({...edit,name:'另一模板'}),/同名/);
  await assert.rejects(f.agent.control({...edit,steps:[]}),/保留/);
  await assert.rejects(f.agent.control({...edit,steps:[{...first.steps[0],dependsOn:[2]}]}),/依赖/);
  await assert.rejects(f.agent.control({...edit,steps:[{...first.steps[0],selectedSkills:['bad skill']}]}),/技能/);
  assert.deepEqual(get(),first);
  const renamed=await f.agent.control(edit);
  assert.notEqual(first.token,renamed.token);
  const steps=splicePlanSteps(first.steps.map(s=>({...s,deps:s.dependsOn})),2,null).map(({deps,...s})=>({...s,dependsOn:deps}));
  const modelSelection={provider:'test',model:'writer'};
  Object.assign(steps[0],{title:'新脚本',instruction:'修改提示词',assistantId:'writer',modelSelection,selectedSkills:['qa-layout'],confirmVersion:true,review:true,
    refs:[{cardId:'不可继承'}],requirementId:f.a,sessionId:'不可继承',authorized:true});
  const updated=await f.agent.control({...edit,expectedToken:renamed.token,steps});
  f.restart();
  assert.deepEqual(get(),updated);
  assert(!JSON.stringify(updated).includes('不可继承'));
  await assert.rejects(f.agent.control(edit),/模板已更新/);
  await assert.rejects(apply(renamed.token),/模板已更新/);
  const remove=expectedToken=>f.agent.control({command:'delete-template',templateId,expectedToken});
  await assert.rejects(remove(first.token),/模板已更新/);
  await assert.rejects(remove(undefined),/核对/);
  const after=await apply(updated.token);
  const rows=f.agent.steps(after.planId);
  assert.equal(rows.length,2);
  assert(rows.every(s=>!s.authorized&&s.data.requirementId===f.b&&!s.data.sources.length));
  assert.deepEqual(rows[1].data.deps,[1]);
  assert.equal(rows[0].data.assistant.id,'writer');
  assert.deepEqual(rows[0].data.modelSelection,modelSelection);
  assert.deepEqual(rows[0].data.selectedSkills,['qa-layout']);
  assert(rows[0].data.review&&rows[0].data.confirmVersion);
  assert.equal(rows[0].data.instruction,'修改提示词');
  await remove(updated.token);
  await assert.rejects(apply(updated.token),/不存在/);
  assert.deepEqual(planTemplates(f.agent).map(t=>t.name),['另一模板']);
  assert.deepEqual(f.agent.steps(after.planId),rows);
  assert.deepEqual(f.agent.steps(before.planId).map(s=>s.data.title),['脚本','分镜','成片']);
  assert.equal(f.sent.length,0);
});

test('历史计划保存为项目模板，新要求和素材绑定新实例，关口及配置保留',async t=>{
  const f=await fixture(t);
  const model={provider:'fixture',model:'pro'};
  Object.assign(f.plan.steps[0],{modelSelection:model,selectedSkills:['qa-layout'],confirmVersion:true,acceptance:{minCards:1,criteria:['字迹清晰']}});
  f.propose();
  const src=f.agent.plans()[0];
  await f.agent.control({id:src.id,command:'stop'});
  const {templateId}=await f.agent.control({id:src.id,scopeToken:src.scopeToken,command:'save-template',name:'采访模板'});
  await assert.rejects(f.agent.control({id:src.id,scopeToken:src.scopeToken,command:'save-template',name:'采访模板'}),/同名/);
  f.restart();
  const material=f.service.canvas.addMaterial({requirementId:f.b,title:'新素材',content:'第二次采访',operationId:randomUUID()}).material;
  const input={command:'use-template',requestId:randomUUID(),templateId,requirementId:f.b,sessionId:f.session,
    refs:[{cardId:'material:'+material.id}],title:'新的采访',brief:'为周末活动写稿'};
  const {planId}=await f.agent.control(input);
  assert.equal((await f.agent.control(input)).planId,planId);
  const instance=f.agent.plans().find(p=>p.id===planId);
  assert.equal(instance.state,'approval');
  assert(instance.steps.every(s=>!s.authorized&&!s.taskId&&!s.receipt&&s.requirementId===f.b));
  assert.deepEqual(instance.steps[0].modelSelection,model);
  assert.deepEqual(instance.steps[0].selectedSkills,['qa-layout']);
  assert(instance.steps[0].confirmVersion);
  assert.deepEqual(instance.steps[0].acceptance,f.plan.steps[0].acceptance);
  assert.equal(instance.steps[0].refs[0].title,'新素材');assert.equal(instance.steps[1].refs.length,0);
  assert.deepEqual(instance.steps[1].deps,[1]);
  await f.agent.control({command:'configure-step',id:planId,stepId:instance.steps[0].id,scopeToken:instance.scopeToken,instruction:'换个写法',selectedSkills:[],confirmVersion:false});
  const second=await f.agent.control({...input,requestId:randomUUID(),brief:'另一场活动'});
  const secondPlan=f.agent.plans().find(p=>p.id===second.planId);
  assert.equal(secondPlan.steps[0].instruction,'写脚本');assert(secondPlan.steps[0].confirmVersion);
  assert.equal(f.agent.plans().find(p=>p.id===src.id).steps[0].refs[0].title,'采访甲');
  const newTurn=JSON.parse(f.agent.db.prepare('SELECT data FROM pa_turns WHERE id=?').get(planId).data);
  assert.equal(newTurn.brief,input.brief);
  await f.agent.control({command:'approve-plan',id:planId,scopeToken:f.agent.approvalToken(planId)});
  await f.agent.tick();const task=f.service.tasks.get(f.agent.steps(planId)[0].task_id);
  assert.match(JSON.stringify(task.input),/为周末活动写稿/);
  const oldToken=planTemplates(f.agent)[0].token;
  const update={command:'save-template',id:planId,scopeToken:f.agent.approvalToken(planId),replaceId:templateId,expectedToken:oldToken};
  await f.agent.control(update);
  await assert.rejects(f.agent.control(update),/模板已更新/);
  await assert.rejects(f.agent.control({...input,requestId:randomUUID(),expectedToken:oldToken}),/模板已更新/);
  const revised=await f.agent.control({...input,requestId:randomUUID(),expectedToken:planTemplates(f.agent)[0].token});
  assert.equal(f.agent.steps(revised.planId)[0].data.instruction,'换个写法');
  assert.equal(f.agent.steps(second.planId)[0].data.instruction,'写脚本');
});

test('调整计划中间步骤修正依赖，过期提交失效，执行中只变更未派发的后缀',async t=>{
  const f=await fixture(t);f.propose();const id=f.turn.id;
  const edit=(position,operation,token=f.agent.approvalToken(id))=>f.agent.control({command:'edit-order',id,position,operation,scopeToken:token,
    step:{title:'审片',instruction:'检查画面',type:'image'}});
  const original=f.agent.approvalToken(id);
  await edit(2,'insert');assert.deepEqual(f.agent.steps(id).map(s=>s.data.deps),[[],[1],[1,2]]);
  await assert.rejects(edit(2,'remove',original),/计划已变化/);
  await edit(2,'remove');assert.deepEqual(f.agent.steps(id).map(s=>s.data.deps),[[],[1]]);
  await f.agent.control({id,command:'approve-plan',scopeToken:f.agent.approvalToken(id)});
  await f.agent.tick();
  const first=f.agent.steps(id)[0];
  await assert.rejects(edit(1,'remove'),/未开始/);
  await edit(2,'insert');const change=f.agent.change(id);
  assert.equal(f.agent.steps(id).length,2);assert.equal(change.data[0].title,'审片');
  await f.agent.control({id,command:'accept-change',changeId:change.id,scopeToken:f.agent.approvalToken(id)});
  assert.equal(f.agent.steps(id)[0].task_id,first.task_id);assert.deepEqual(f.agent.steps(id).map(s=>s.data.deps),[[],[1],[1,2]]);
  await edit(3,'remove');const end=f.agent.change(id);
  assert.deepEqual(end.data,[]);
  await f.agent.control({id,command:'accept-change',changeId:end.id,scopeToken:f.agent.approvalToken(id)});
  assert.equal(f.agent.steps(id).length,2);
});
