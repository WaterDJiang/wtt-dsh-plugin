import { projectAgentName } from './project-agent-name.mjs';
import React,{useLayoutEffect,useRef,useState} from 'react';
import {DialogBody,DialogFooter,DialogHeader,UiButton,UiIcon} from './ui/controls.jsx';
import {ModelSelection} from './model-selection.jsx';
import {AssistantSkills} from './project-assistants.jsx';
import {splicePlanSteps} from './plan-step-order.mjs';
import './project-template-editor.css';

const types={text:'文本',image:'图片',video:'视频',pptx:'演示文稿'};
const owner=(step,team)=>team.assistants.find(a=>a.id===step.assistantId);

function TemplateStep({step,patch,models,skillProps,busy}){
  const {team}=models,assistant=owner(step,team),external=step.executor==='codex';
  const missing=step.assistantId&&!assistant;
  const update=key=>value=>patch({[key]:value});
  const follow=assistant?'跟随助手':'恢复默认';
  return <div className="wtt-template-fields">
    <label>步骤名称<input maxLength={160} value={step.title} placeholder="例如，生成审片图" onChange={e=>patch({title:e.target.value})}/></label>
    <div className="wtt-template-pair">
      <label>成果类型<select disabled={external} value={step.type} onChange={e=>patch({type:e.target.value})}>
        {Object.entries(types).map(([id,label])=><option key={id} value={id}>{label}</option>)}
      </select></label>
      <label>负责人<select disabled={external||team.loading} value={step.assistantId||''}
        onChange={e=>patch({assistantId:e.target.value||undefined,modelSelection:undefined,selectedSkills:undefined})}>
        <option value="">{external?'Codex CLI':projectAgentName+'自己做'}</option>
        {missing&&<option disabled value={step.assistantId}>原助手不可用</option>}
        {team.assistants.map(a=><option key={a.id} value={a.id}>{a.name}</option>)}
      </select></label>
    </div>
    {!external&&<>
      {team.error&&<div role="alert">{team.error} <UiButton size="compact" onClick={()=>team.run()}>重试</UiButton></div>}
      <div className="wtt-template-model" role="group" aria-label="步骤模型">
        <span>模型</span>
        <ModelSelection {...models} compact selection={step.modelSelection===undefined?assistant?.modelSelection:step.modelSelection}
          onChange={busy?undefined:update('modelSelection')}/>
        {step.modelSelection!==undefined&&(step.modelSelection||assistant)&&<UiButton size="compact" variant="ghost"
          onClick={()=>patch({modelSelection:undefined})}>{follow}模型</UiButton>}
      </div>
      <AssistantSkills {...skillProps} busy={busy} assistant={{instruction:step.instruction,selectedSkills:step.selectedSkills??assistant?.selectedSkills}} update={update}/>
      {assistant&&step.selectedSkills!==undefined&&<UiButton size="compact" variant="ghost" onClick={()=>patch({selectedSkills:undefined})}>跟随助手技能</UiButton>}
    </>}
    <label>提示词<textarea rows={3} maxLength={4000} value={step.instruction} onChange={e=>patch({instruction:e.target.value})}/></label>
    <div className="wtt-template-pair">
      <label>开始前<select value={step.review?'manual':'auto'} onChange={e=>patch({review:e.target.value==='manual'})}>
        <option value="auto">按计划开始</option><option value="manual">等我确认</option></select></label>
      <label>成果完成后<select value={step.confirmVersion?'manual':'auto'} onChange={e=>patch({confirmVersion:e.target.value==='manual'})}>
        <option value="auto">检查通过后自动继续</option><option value="manual">等我确认成果版本</option></select></label>
    </div>
    {step.acceptance&&<small>验收要求 · {step.acceptance.criteria.join('、')}</small>}
  </div>;
}

export function TemplateEditor({template,titleId,models,skillProps,onSave,onCancel,error,busy}){
  const [name,setName]=useState(template.name);
  const [steps,setSteps]=useState(()=>template.steps.map(({dependsOn,...s},i)=>({...s,key:i,deps:dependsOn})));
  const [opened,expand]=useState(null),[issue,setIssue]=useState('');
  const next=useRef(steps.length),activeRow=useRef(null);
  useLayoutEffect(()=>{
    const row=activeRow.current,body=row?.closest('.wtt-ui-dialog-body');
    if(body)body.scrollTop+=row.getBoundingClientRect().top-body.getBoundingClientRect().top;
  },[opened]);
  function change(position,insert){
    const addition=insert?{key:next.current++,title:'',instruction:'',type:'text',executor:'dsh',useSelection:true}:null;
    setSteps(splicePlanSteps(steps,position,addition));
    setIssue('');
    expand(addition?.key??null);
  }
  function submit(event){
    event.preventDefault();
    if(busy)return;
    const index=steps.findIndex(s=>!s.title.trim()||!s.instruction.trim());
    if(index>=0){expand(steps[index].key);setIssue('请填写第 '+(index+1)+' 步的名称和提示词');return;}
    setIssue('');
    onSave({name,steps:steps.map(({key,deps,...s})=>({...s,dependsOn:deps}))});
  }
  return <form className="wtt-template-editor" onSubmit={submit}>
    <DialogHeader title="编辑模板" titleId={titleId} description="保存后用于新任务，已有任务不变" onClose={onCancel} busy={busy}/>
    <DialogBody>
      <fieldset disabled={busy}>
        <label>模板名称<input autoFocus required value={name} maxLength={120} onChange={e=>setName(e.target.value)}/></label>
        <div className="wtt-template-count"><strong>工作步骤 · {steps.length}</strong>
          <UiButton size="compact" disabled={steps.length>=20} onClick={()=>change(1,true)}>在开头插入</UiButton>
        </div>
        <ol aria-label="模板步骤">
          {steps.map((step,i)=>{
            const active=opened===step.key;
            const title=step.title||'新步骤';
            const worker=step.executor==='codex'?'Codex CLI':step.assistantId?owner(step,models.team)?.name||'助手不可用':projectAgentName;
            return <li key={step.key} ref={active?activeRow:null}>
              <div className="wtt-template-row">
                <UiButton className="wtt-template-summary" variant="ghost" aria-expanded={active} aria-label={'编辑第 '+(i+1)+' 步 · '+title}
                  onClick={()=>expand(active?null:step.key)}>
                  <UiIcon name={active?'chevronDown':'chevronRight'} size={14}/>
                  <span className="wtt-brief-index">{i+1}</span>
                  <span>{title}<small>{worker} · {types[step.type]}{step.confirmVersion?' · 确认成果':''}
                    {step.deps.length>0&&' · 使用第 '+step.deps.join('、')+' 步成果'}</small></span>
                </UiButton>
                <UiButton size="compact" disabled={steps.length>=20} aria-label={'在第 '+(i+1)+' 步后插入'} onClick={()=>change(i+2,true)}>插入</UiButton>
                <UiButton size="compact" variant="danger-ghost" disabled={steps.length===1} aria-label={'移除第 '+(i+1)+' 步'} onClick={()=>change(i+1,false)}>移除</UiButton>
              </div>
              {active&&<TemplateStep {...{models,skillProps,step,busy}}
                patch={values=>setSteps(current=>current.map(s=>s.key===step.key?{...s,...values}:s))}/>}
            </li>;
          })}
        </ol>
      </fieldset>
    </DialogBody>
    <DialogFooter>
      {(issue||error)&&<span role="alert">{issue||error}</span>}
      <UiButton disabled={busy} onClick={onCancel}>取消</UiButton>
      <UiButton type="submit" variant="primary" disabled={busy||!name.trim()}>保存模板</UiButton>
    </DialogFooter>
  </form>;
}
