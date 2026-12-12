import {createHash,randomUUID} from 'node:crypto';
import {splicePlanSteps} from './plan-step-order.mjs';

function transaction(db,write){
  db.exec('BEGIN IMMEDIATE');
  try{const result=write();db.exec('COMMIT');return result;}
  catch(error){db.exec('ROLLBACK');throw error;}
}

const templateToken=steps=>createHash('sha256').update(steps).digest('hex');

export function planTemplates(agent){
  return agent.db.prepare('SELECT id,name,steps FROM pa_templates ORDER BY rowid DESC').all().map(({id,name,steps})=>({
    id,name,token:templateToken(steps),titles:JSON.parse(steps).map(step=>step.title),
  }));
}

export function saveTemplate(agent,{id,scopeToken,name,replaceId,expectedToken}){
  if(!replaceId&&(typeof name!=='string'||!name.trim()||name.trim().length>120))throw Error('模板名称需要 1–120 个字');
  return transaction(agent.db,()=>{
    const rows=agent.steps(id);
    if(!rows.length||agent.approvalToken(id,rows)!==scopeToken||agent.change(id))throw Error('请先核对最新计划后再存为模板');
    const steps=rows.map(({data},i)=>({
      title:data.title,type:data.type,instruction:data.instruction,executor:data.executor||'dsh',
      ...(data.assistant&&{assistantId:data.assistant.id}),
      ...(!data.assistant||JSON.stringify(data.modelSelection)!==JSON.stringify(data.assistant.modelSelection)
        ?{modelSelection:data.modelSelection}:{}),
      ...(!data.assistant||JSON.stringify(data.selectedSkills)!==JSON.stringify(data.assistant.selectedSkills)
        ?{selectedSkills:data.selectedSkills||[]}:{}),
      confirmVersion:!!data.confirmVersion,
      review:!!data.review,dependsOn:data.deps,scope:data.scope||'',...(data.acceptance&&{acceptance:data.acceptance}),
      useSelection:data.useSelection??(data.sources.length>0||i===0),
    }));
    if(replaceId){
      const current=agent.db.prepare('SELECT steps FROM pa_templates WHERE id=?').get(replaceId);
      if(!current||templateToken(current.steps)!==expectedToken)throw Error('模板已更新，请重新打开后核对');
      agent.db.prepare('UPDATE pa_templates SET steps=? WHERE id=?').run(JSON.stringify(steps),replaceId);
      return {templateId:replaceId};
    }
    if(agent.db.prepare('SELECT 1 FROM pa_templates WHERE name=?').get(name.trim()))throw Error('已有同名模板，请换个名称');
    const templateId=randomUUID();
    agent.db.prepare('INSERT INTO pa_templates VALUES(?,?,?)').run(templateId,name.trim(),JSON.stringify(steps));
    return {templateId};
  });
}

export function useTemplate(agent,{templateId,expectedToken,requestId,sessionId,requirementId,refs=[],title,brief}){
  if(typeof requestId!=='string'||!/^[-a-f0-9]{36}$/i.test(requestId))throw Error('新任务标识无效');
  if(typeof title!=='string'||!title.trim()||title.length>120||typeof brief!=='string'||!brief.trim()||brief.length>2000)throw Error('请填写任务名称和本次要求（最多 2000 字）');
  return transaction(agent.db,()=>{
    agent.requireSession(sessionId);
    const key=JSON.stringify([templateId,sessionId,requirementId,title,brief,refs]);
    const previous=agent.db.prepare('SELECT data FROM pa_turns WHERE id=?').get(requestId);
    if(previous){
      if(JSON.parse(previous.data).templateRequest!==key)throw Error('任务标识已使用，请重新打开模板');
      return {planId:requestId};
    }
    const template=agent.db.prepare('SELECT steps FROM pa_templates WHERE id=?').get(templateId);
    if(!template)throw Error('该模板已不存在');
    if(expectedToken&&templateToken(template.steps)!==expectedToken)throw Error('模板已更新，请重新打开后核对');
    agent.turn({sessionId,requirementId,refs,text:brief,mode:'plan'},{id:requestId,template:true});
    const turn=JSON.parse(agent.db.prepare('SELECT data FROM pa_turns WHERE id=?').get(requestId).data);
    turn.templateRequest=key;
    turn.brief=brief.trim();
    agent.db.prepare('UPDATE pa_turns SET data=? WHERE id=?').run(JSON.stringify(turn),requestId);
    const steps=agent.normalizeSteps({steps:JSON.parse(template.steps)},turn);
    agent.recordPlan(requestId,title.trim(),turn.mode,steps);
    return {planId:requestId};
  });
}

export function editPlanOrder(agent,{id,scopeToken,position,operation,step}){
  return transaction(agent.db,()=>{
    const plan=agent.db.prepare('SELECT * FROM pa_plans WHERE id=?').get(id);
    const rows=agent.steps(id);
    if(!plan||!['approval','paused','running'].includes(plan.state)||agent.change(id)||agent.approvalToken(id,rows)!==scopeToken)
      throw Error('计划已变化，请刷新后再调整');
    if(!['insert','remove'].includes(operation)||!Number.isInteger(position)||position<1||position>rows.length+Number(operation==='insert'))throw Error('请选择有效的步骤和位置');
    const affected=rows.slice(position-1);
    if(affected.some(s=>s.state!=='ready'||s.handoff||s.revision_task||agent.started(s)))throw Error('只能调整尚未开始的后续步骤');
    const turn=JSON.parse(agent.db.prepare('SELECT data FROM pa_turns WHERE id=?').get(id).data);
    const addition=operation==='insert'?agent.normalizeSteps({steps:[{title:step?.title,instruction:step?.instruction,type:step?.type,assistantId:step?.assistantId,
      requirementId:rows[position-1]?.data.requirementId||rows.at(-1).data.requirementId}]},turn,position-1)[0]:null;
    const suffix=splicePlanSteps(rows.map(s=>s.data),position,addition).slice(position-1);
    if(suffix.some(s=>s.sources.length+s.deps.length>24))throw Error('调整后有步骤超过 24 项引用与依赖');
    if(plan.state==='approval'&&affected.every(s=>!s.authorized)){
      agent.db.prepare('DELETE FROM pa_steps WHERE plan_id=? AND seq>=?').run(id,position);
      for(const [i,data] of suffix.entries())agent.db.prepare('INSERT INTO pa_steps(id,plan_id,seq,data) VALUES(?,?,?,?)')
        .run(randomUUID(),id,position+i,JSON.stringify(data));
    }else{
      const changeId=randomUUID(), sessionId=agent.sessionId();
      agent.requireSession(sessionId);
      agent.db.prepare('INSERT INTO pa_turns VALUES(?,?,?)').run(changeId,sessionId,JSON.stringify({...turn,sessionId,orderSummary:(addition?'插入':'移除')+'第 '+position+' 步 · '+(addition?.title||rows[position-1].data.title)}));
      agent.db.prepare("INSERT INTO pa_changes VALUES(?,?,?,?, 'pending')").run(changeId,id,position,JSON.stringify(suffix));
    }
    agent.memory.event(randomUUID(),'调整计划',plan.title,(addition?'插入':'移除')+'第 '+position+' 步',{planId:id});
    return {saved:true};
  });
}
