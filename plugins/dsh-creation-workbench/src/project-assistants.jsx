import { projectAgentName } from './project-agent-name.mjs';
import React,{useCallback,useEffect,useId,useLayoutEffect,useMemo,useRef,useState} from 'react';
import {DialogBody,DialogFooter,DialogHeader,UiButton,UiIcon} from './ui/controls.jsx';
import {ModelSelection} from './model-selection.jsx';
import {StepSkills} from './project-step-settings.jsx';
import {skillLabel} from './skill-presentation.mjs';
import {extractSkillNames,removeSkillCommand} from './skill-commands.mjs';
import './project-assistants.css';

const empty={defaults:[],assistants:[]};
const newAssistant={name:'',role:'',instruction:'',modelSelection:null,selectedSkills:[]};

// Keep the directory out of the task polling response. Superseded reads must not
// roll back a successful save or populate the next project's mention menu.
export function useProjectAssistants(call,projectId,active=true){
  const api=useRef(call),epoch=useRef(0);
  api.current=call;
  const [record,setRecord]=useState(null),[view,setView]=useState(null);
  const [loading,setLoading]=useState(false),[error,setError]=useState('');
  const data=record?.projectId===projectId?record.data:empty;
  const run=useCallback(async(action='assistants',payload)=>{
    const sequence=++epoch.current;
    setLoading(true);setError('');
    try{
      const result=await api.current(action,payload);
      if(epoch.current!==sequence)return false;
      setRecord({projectId,data:result});
      return true;
    }catch(e){if(sequence===epoch.current)setError(e.message);return false;}
    finally{if(sequence===epoch.current)setLoading(false);}
  },[projectId]);
  useEffect(()=>{
    if(active)void run();
    else setView(null);
    return ()=>{epoch.current++;};
  },[active,run]);
  return {...data,loading,error,run,open:!!active&&view===projectId,
    openManager(){setView(projectId);void run();},closeManager(){setView(null);setError('');}};
}

export function StepAssistantPicker({team,plan,step,act,busy,changeIndex}){
  if(!team)return null;
  const current=step.assistantId||'';
  const missing=current&&!team.assistants.some(item=>item.id===current);
  const change=assistantId=>act(plan,'select-step-assistant',{
    ...(changeIndex===undefined?{stepId:step.id}:{changeId:plan.change.id,changeIndex}),assistantId,
  });
  return <><select className="wtt-assistant-select" aria-label={step.title+'的助手'}
    disabled={busy||team.loading} value={current} onChange={event=>change(event.target.value)}
    title={step.assistantInstruction||'按助手的模型、技能和工作要求执行这一步'}>
    <option value="">{projectAgentName}自己做</option>
    {missing&&<option disabled value={current}>{step.assistantName||'原助手'} · 不可用</option>}
    {team.assistants.map(item=><option key={item.id} value={item.id}>{item.name}</option>)}
  </select>{team.error&&<UiButton size="compact" title={team.error} onClick={team.openManager}>重新读取助手</UiButton>}</>;
}

export function AssistantSkills({catalog,catalogLoading,catalogError,onRefreshSkills,assistant,update,busy}){
  const [expanded,setExpanded]=useState(false);
  const candidates=useMemo(()=>[...new Map((catalog?.skills||[]).map(item=>[item.name,item])).values()],[catalog]);
  const skills=assistant.selectedSkills||[];
  const selected=[...new Set([...skills,...extractSkillNames(assistant.instruction)])];
  const remove=name=>{
    update('selectedSkills')(skills.filter(value=>value!==name));
    update('instruction')(removeSkillCommand(assistant.instruction,name));
  };
  return <div className="wtt-field">
    <div className="wtt-team-skills">
      <UiButton size="compact" disabled={busy} aria-expanded={expanded} onClick={()=>setExpanded(!expanded)}>
        常用技能{selected.length?' · '+selected.length:''}<UiIcon name="chevronDown" size={14}/>
      </UiButton>
      <div className="wtt-selected-skills">{selected.map(name=>{
        const item=candidates.find(value=>value.name===name);
        return <UiButton size="compact" key={name} disabled={busy} aria-label={'移除技能 '+name} onClick={()=>remove(name)}>
          {item?skillLabel(item):name+(!catalogLoading&&catalog?' · 不可用':'')} ×
        </UiButton>;
      })}</div>
    </div>
    {expanded&&<>
      {catalogError&&<small role="alert">{catalogError}</small>}
      {catalogLoading?<small role="status">正在读取技能…</small>
        :candidates.length?<StepSkills candidates={candidates} selected={selected} busy={busy}
          onAdd={name=>update('selectedSkills')([...skills,name])} onRemove={remove}/>
        :<UiButton size="compact" onClick={()=>void onRefreshSkills().catch(()=>{})}>刷新技能列表</UiButton>}
    </>}
  </div>;
}

function AssistantDirectory({team,models,projectName,...skillProps}){
  const titleId=useId(),panel=useRef(null),pending=useRef(false),back=useRef(null);
  const [scope,setScope]=useState('workspace'),[editing,setEditing]=useState(null);
  const local=scope==='project', list=local?team.assistants:team.defaults;
  const busy=team.loading,assistant=editing?.assistant;
  const update=field=>value=>setEditing(old=>({...old,assistant:{...old.assistant,[field]:value}}));
  const edit=item=>setEditing({assistant:item,revision:team.revision});
  const cancel=()=>{if(assistant)setEditing(null);else team.closeManager();};
  const save=async reset=>{
    if(pending.current||busy)return;
    pending.current=true;
    try{
      const result=await team.run(reset?'reset-assistant':'save-assistant',{
        revision:editing.revision,...(reset?{id:assistant.id}:{scope,assistant}),
      });
      if(result)setEditing(null);
    }finally{pending.current=false;}
  };
  useLayoutEffect(()=>{
    const element=panel.current;
    const document=element.ownerDocument,previous=document.activeElement;
    // DSH portals its model menu to body. Keep the rest of this float inert
    // without blocking the host menu as a top-layer modal would.
    const covered=[...element.parentElement.children].filter(el=>el!==element&&!el.inert);
    covered.forEach(el=>{el.inert=true;});
    return ()=>{
      covered.forEach(el=>{el.inert=false;});
      if(previous?.isConnected)previous.focus({preventScroll:true});
    };
  },[]);
  useLayoutEffect(()=>{
    panel.current.querySelector('.wtt-ui-dialog-body').scrollTop=0;
    const field=assistant?panel.current.querySelector('input:not([readonly])'):back.current;
    (field||panel.current).focus({preventScroll:true});
  },[!!assistant,scope]);
  return <section ref={panel} role="dialog" aria-labelledby={titleId} tabIndex={-1}
    className="wtt-assistant-manager wtt-step-settings"
    onKeyDown={e=>{if(e.key==='Escape'&&!e.defaultPrevented&&!e.isComposing&&panel.current.contains(e.target)){
      e.preventDefault();e.stopPropagation();if(!pending.current)cancel();
    }}}>
    <form onSubmit={e=>{e.preventDefault();if(assistant)void save(false);}}>
      <DialogHeader titleId={titleId} title={assistant?(assistant.id?'编辑助手':'新建助手'):'管理助手'}
        description={local?'仅本项目 · '+projectName:'工作台默认'} onClose={team.closeManager} busy={busy&&!!assistant}/>
      <DialogBody>
        {team.error&&<p role="alert">{team.error}</p>}
        {assistant?<fieldset disabled={busy} className="wtt-team-fields">
          <label className="wtt-field">助手名称<input required aria-label="助手名称" maxLength={24} readOnly={local}
            placeholder="例如 编剧" pattern="[^\s@]+" title="请勿使用空格或 @" value={assistant.name} onChange={e=>update('name')(e.target.value)}/></label>
          <label className="wtt-field">负责什么<input required aria-label="负责什么" maxLength={120} value={assistant.role}
            placeholder="整理脚本和分镜" onChange={e=>update('role')(e.target.value)}/></label>
          <div className="wtt-team-model" role="group" aria-label="步骤默认模型">
            <span>步骤模型</span>
            <ModelSelection {...models} compact selection={assistant.modelSelection} onChange={busy?undefined:update('modelSelection')}/>
            {assistant.modelSelection&&<UiButton size="compact" variant="ghost" onClick={()=>update('modelSelection')(null)}>恢复默认模型</UiButton>}
          </div>
          <AssistantSkills {...skillProps} busy={busy} assistant={assistant} update={update}/>
          <label className="wtt-field">工作要求（提示词）<textarea required rows={4} maxLength={2000} aria-label="工作要求（提示词）"
            value={assistant.instruction} onChange={e=>update('instruction')(e.target.value)}/></label>
        </fieldset>:<>
          <div className="wtt-team-scopes" role="group" aria-label="助手配置范围">
            <UiButton ref={back} size="compact" variant="ghost" aria-pressed={!local} onClick={()=>setScope('workspace')}>工作台默认</UiButton>
            <UiButton size="compact" variant="ghost" aria-pressed={local} onClick={()=>setScope('project')}>仅本项目</UiButton>
          </div>
          {list.map(item=><UiButton className="wtt-team-row" key={item.id} variant="ghost" disabled={busy}
            aria-label={'编辑'+item.name} onClick={()=>edit(item)}>
            <span><strong>{item.name}</strong><small>{item.role}</small></span>
            {local&&<small>{item.overridden?'已调整':'跟随默认'}</small>}
            <UiIcon name="chevronRight" size={15}/>
          </UiButton>)}
          {busy&&!list.length&&<p role="status">正在读取助手…</p>}
          {!busy&&!team.error&&!list.length&&<p>还没有助手，在工作台默认里添加。</p>}
        </>}
      </DialogBody>
      <DialogFooter>
        {!assistant&&team.error&&<UiButton disabled={busy} onClick={()=>void team.run()}>重新读取</UiButton>}
        {assistant&&local&&assistant.overridden&&<UiButton size="compact" variant="ghost" disabled={busy} onClick={()=>void save(true)}>恢复工作台默认</UiButton>}
        <UiButton disabled={busy&&!!assistant} onClick={cancel}>{assistant?'取消':'关闭'}</UiButton>
        {assistant?<UiButton type="submit" variant="primary" disabled={busy||!assistant.name.trim()||!assistant.role.trim()||!assistant.instruction.trim()}>
          {local?'仅保存到本项目':'保存为工作台默认'}</UiButton>
          :!local&&<UiButton variant="primary" disabled={busy||!team.revision} onClick={()=>edit(newAssistant)}>新建助手</UiButton>}
      </DialogFooter>
    </form>
  </section>;
}

export function AssistantManager(props){
  return props.team?.open?<AssistantDirectory {...props}/>:null;
}
