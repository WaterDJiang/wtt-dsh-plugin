import {createHash,randomUUID} from 'node:crypto';
import {splicePlanSteps,templateSummary} from './plan-step-order.mjs';

function transaction(db,write){
  db.exec('BEGIN IMMEDIATE');
  try{const result=write();db.exec('COMMIT');return result;}
  catch(error){db.exec('ROLLBACK');throw error;}
}

const templateToken=({name,steps})=>createHash('sha256').update(JSON.stringify(name)).update(steps).digest('hex');

export function readTemplate(agent,{templateId,expectedToken,preview}){
  const row=agent.db.prepare('SELECT id,name,steps FROM pa_templates WHERE id=?').get(templateId);
  if(!row)throw Error('该模板已不存在，请重新打开模板列表');
  const token=templateToken(row);
  if(expectedToken!==undefined&&token!==expectedToken)throw Error('模板已更新，请重新打开后核对');
  const result={...row,token,steps:JSON.parse(row.steps)};
  return preview===true?templateSummary(result):result;
}

export function planTemplates(agent,compact=false){
  if(compact){
    const items=agent.db.prepare('SELECT id,name FROM pa_templates ORDER BY rowid DESC').all();
    if(items.length)items[0]=readTemplate(agent,{templateId:items[0].id,preview:true});
    return items;
  }
  return agent.db.prepare('SELECT id,name,steps FROM pa_templates ORDER BY rowid DESC').all().map(({id,name,steps})=>({
    id,name,token:templateToken({name,steps}),titles:JSON.parse(steps).map(step=>step.title),
  }));
}

// 只允许编辑流程配置。画布、素材、会话、实际助手配置和授权在生成时重新取得。
function draftSteps(steps){
  if(!Array.isArray(steps)||!steps.length||steps.length>20)throw Error('模板需保留 1–20 步');
  return steps.map(step=>{
    if(!step||typeof step!=='object')throw Error('步骤配置无效');
    const {title,type,instruction,executor,assistantId,modelSelection,selectedSkills,confirmVersion,review,dependsOn,scope,acceptance,useSelection}=step;
    if(assistantId!==undefined&&typeof assistantId!=='string')throw Error('请选择有效的助手');
    return {title,type,instruction,executor,assistantId,modelSelection,selectedSkills,confirmVersion,review,dependsOn,scope,acceptance,useSelection};
  });
}

export function manageTemplate(agent,{command,templateId,expectedToken,name,steps,requirementId}){
  return transaction(agent.db,()=>{
    if(!expectedToken)throw Error('请先核对模板版本');
    readTemplate(agent,{templateId,expectedToken});
    if(command==='delete-template'){
      agent.db.prepare('DELETE FROM pa_templates WHERE id=?').run(templateId);
      return {removed:true};
    }
    if(typeof name!=='string'||!name.trim()||name.trim().length>120)throw Error('模板名称需要 1–120 个字');
    name=name.trim();
    if(agent.db.prepare('SELECT 1 FROM pa_templates WHERE name=? AND id<>?').get(name,templateId))throw Error('已有同名模板，请换个名称');
    const input=draftSteps(steps);
    const checked=agent.normalizeSteps({steps:input},{requirementId,sources:[],preferences:{useRequirements:false}},0,true);
    const stored=checked.map((s,i)=>({
      title:s.title,type:s.type,instruction:s.instruction,executor:s.executor,
      assistantId:s.assistant?.id,modelSelection:input[i].modelSelection===undefined?undefined:s.modelSelection,
      selectedSkills:input[i].selectedSkills===undefined?undefined:s.selectedSkills,
      confirmVersion:s.confirmVersion,review:s.review,dependsOn:s.deps,scope:s.scope,
      acceptance:s.acceptance||undefined,useSelection:s.useSelection,
    }));
    agent.db.prepare('UPDATE pa_templates SET name=?,steps=? WHERE id=?')
      .run(name,JSON.stringify(stored),templateId);
    return readTemplate(agent,{templateId});
  });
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
      if(!expectedToken)throw Error('请先核对模板版本');
      readTemplate(agent,{templateId:replaceId,expectedToken});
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
    const template=readTemplate(agent,{templateId,expectedToken});
    agent.turn({sessionId,requirementId,refs,text:brief,mode:'plan'},{id:requestId,template:true});
    const turn=JSON.parse(agent.db.prepare('SELECT data FROM pa_turns WHERE id=?').get(requestId).data);
    turn.templateRequest=key;
    turn.brief=brief.trim();
    agent.db.prepare('UPDATE pa_turns SET data=? WHERE id=?').run(JSON.stringify(turn),requestId);
    const steps=agent.normalizeSteps({steps:template.steps},turn,0,true);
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
      requirementId:rows[position-1]?.data.requirementId||rows.at(-1).data.requirementId}]},{...turn,assistant:undefined},position-1,true)[0]:null;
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
