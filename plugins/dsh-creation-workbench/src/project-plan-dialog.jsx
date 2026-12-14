import React,{useEffect,useId,useRef,useState} from 'react';
import {DialogBody,DialogFooter,DialogHeader,UiButton} from './ui/controls.jsx';
import {splicePlanSteps,templateSummary} from './plan-step-order.mjs';
import {projectAgentName} from './project-agent-name.mjs';
import {TemplateEditor} from './project-template-editor.jsx';

const labels={save:'存为模板',use:'从模板新建任务',order:'调整步骤'};

export function StepList({steps,label,start=1,team}){
  return <ol className="wtt-brief-steps" aria-label={label}>
    {steps.map((step,index)=>{
      const worker=step.assistantName||(step.executor==='codex'?'Codex CLI':step.assistantId
        ?team?.assistants.find(a=>a.id===step.assistantId)?.name||(team?.loading?'读取中…':'助手不可用'):projectAgentName);
      const notes=[step.deps?.length&&'使用第 '+step.deps.join('、')+' 步成果',step.confirmVersion&&'完成后等你确认'].filter(Boolean);
      return <li key={step.id||index}>
        <span className="wtt-brief-index">{start+index}</span>
        <span><span>{step.title}</span>{notes.length>0&&<small>{notes.join(' · ')}</small>}
          {step.error&&<small role="alert">{step.error}</small>}
        </span>
        <span className="wtt-brief-who">{worker}</span>
      </li>;
    })}
  </ol>;
}

export function PlanActions({plan,onOpen,busy}){
  return <>
    {plan.editableFrom&&<UiButton size="compact" disabled={busy} onClick={()=>onOpen('order',plan)}>调整步骤</UiButton>}
    {!plan.change&&<UiButton size="compact" disabled={busy} onClick={()=>onOpen('save',plan)}>存为模板</UiButton>}
  </>;
}

export function PlanDialog({kind,plan,call,onSubmit,onClose,canvasTitle,requirementId,models,skillProps}){
  const dialog=useRef(null),pending=useRef(false),titleId=useId();
  const [name,setName]=useState(plan?.title||''),[brief,setBrief]=useState('');
  const [templates,setTemplates]=useState(null),[templateId,setTemplateId]=useState('');
  const [replace,setReplace]=useState(false);
  const [editor,setEditor]=useState(null),[deleting,setDeleting]=useState(false);
  const [operation,setOperation]=useState('insert'),[position,setPosition]=useState((plan?.steps.length||0)+1);
  const [title,setTitle]=useState(''),[instruction,setInstruction]=useState(''),[type,setType]=useState('text');
  const [error,setError]=useState(''),[busy,setBusy]=useState(false);
  const [requestId]=useState(()=>crypto.randomUUID());
  useEffect(()=>{dialog.current?.showModal();},[editor]);
  useEffect(()=>{
    if(kind==='order')return;
    let live=true;
    call('templates',{compact:true}).then(items=>{
      if(!live)return;
      setTemplates(items);
      if(items.length){setTemplateId(items[0].id);if(kind==='use')setName(items[0].name);}
    }).catch(e=>{if(live)setError(e.message);});
    return ()=>{live=false;};
  },[call,kind]);
  const rows=plan?.steps||[];
  const canInsert=rows.length<20,canRemove=rows.length>1&&plan?.editableFrom<=rows.length;
  const op=canInsert?operation:'remove';
  const upper=rows.length+Number(op==='insert'),pos=Math.min(position,upper);
  const validOrder=kind==='order'&&pos>=plan.editableFrom&&(op==='insert'?canInsert:canRemove);
  const preview=validOrder?splicePlanSteps(rows,pos,op==='insert'?{title:title.trim()||'新步骤'}:null):[];
  const template=templates?.find(item=>item.id===templateId);
  useEffect(()=>{
    if(!template||template.token)return;
    let live=true;
    call('template',{templateId,preview:true}).then(item=>{
      if(!live)return;
      setTemplates(list=>list.map(t=>t.id===templateId?item:t));
      if(kind==='use')setName(current=>current===template.name?item.name:current);
    }).catch(e=>{if(live)setError(e.message);});
    return ()=>{live=false;};
  },[template,templateId,call,kind]);
  function selectTemplate(item){
    setTemplateId(item?.id||'');setError('');
    if(kind==='use')setName(item?.name||'');
  }
  async function manage(command,data={}){
    if(pending.current)return;
    pending.current=true;setBusy(true);setError('');
    try{
      const input={templateId,expectedToken:template.token};
      if(command==='edit'){
        setEditor(await call('template',input));
        return;
      }
      const result=await call('control',{...input,...data,command,requirementId});
      if(command==='delete-template'){
        const remaining=templates.filter(t=>t.id!==templateId);
        setTemplates(remaining);selectTemplate(remaining[0]);setDeleting(false);
      }else{
        const updated=templateSummary(result);
        setTemplates(templates.map(t=>t.id===templateId?updated:t));
        if(name===template.name)setName(updated.name);
        setEditor(null);
      }
    }catch(e){setError(e.message);}finally{pending.current=false;setBusy(false);}
  }
  function cancel(){
    if(busy)return;
    if(editor||deleting){setEditor(null);setDeleting(false);setError('');}
    else onClose();
  }
  async function submit(event){
    event.preventDefault();
    if(pending.current||((kind==='use'||replace)&&!template?.token))return;
    pending.current=true;setBusy(true);setError('');
    try{
      const data=kind==='save'?(replace?{replaceId:templateId,expectedToken:template.token}:{name}):kind==='use'?{templateId,expectedToken:template.token,requestId,title:name,brief}:
        {position:pos,operation:op,step:op==='insert'?{title,instruction,type}:undefined};
      await onSubmit(kind,plan,data);
      onClose();
    }catch(e){setError(e.message);}finally{pending.current=false;setBusy(false);}
  }
  // DSH 的原生模型菜单挂在 document.body。编辑时沿用助手管理面板，避免 showModal 使菜单失去交互。
  if(editor)return <section role="dialog" className="wtt-assistant-manager wtt-step-settings wtt-plan-dialog"
    aria-labelledby={titleId} onKeyDown={e=>{
      if(e.key==='Escape'&&!e.isComposing&&!e.defaultPrevented&&e.currentTarget.contains(e.target)
        &&!e.currentTarget.querySelector('.wcc-native-model-selection [aria-expanded=true]')){
        e.preventDefault();cancel();
      }
    }}>
    <TemplateEditor {...{titleId,models,skillProps,busy,error}} template={editor} onCancel={cancel} onSave={data=>manage('update-template',data)}/>
  </section>;
  return <dialog ref={dialog} aria-labelledby={titleId} className="wtt-dialog wtt-step-settings wtt-plan-dialog"
    onCancel={event=>{event.preventDefault();cancel();}}>
    {deleting?<div>
      <DialogHeader title="删除模板" titleId={titleId} onClose={cancel} busy={busy}/>
      <DialogBody>
        <div>确定删除「{template.name}」？删除后无法恢复，已有任务和成果会保留。</div>
        {error&&<p role="alert">{error}</p>}
      </DialogBody>
      <DialogFooter><UiButton autoFocus disabled={busy} onClick={cancel}>取消</UiButton>
        <UiButton variant="danger" disabled={busy} onClick={()=>manage('delete-template')}>确认删除</UiButton></DialogFooter>
    </div>:<form onSubmit={submit}>
      <DialogHeader title={labels[kind]} titleId={titleId} description={kind==='use'?'目标画布 · '+canvasTitle:plan.title} onClose={onClose} busy={busy}/>
      <DialogBody>
        {kind==='save'&&templates?.length>0&&<label>保存方式<select value={replace?'replace':'new'} onChange={e=>setReplace(e.target.value==='replace')}>
          <option value="new">保存为新模板</option><option value="replace">更新已有模板</option>
        </select></label>}
        {(kind==='use'||replace)&&<>
          {templates?.length>0&&<div className="wtt-template-picker">
            <label>选择模板<select value={templateId} disabled={busy} onChange={e=>selectTemplate(templates.find(t=>t.id===e.target.value))}>
              {templates.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}</select></label>
            {kind==='use'&&template?.token&&<>
              <UiButton disabled={busy} onClick={()=>manage('edit')}>编辑模板</UiButton>
              <UiButton disabled={busy} variant="danger-ghost" onClick={()=>{setError('');setDeleting(true);}}>删除模板</UiButton>
            </>}
          </div>}
          {templates?.length===0&&<p>还没有模板。展开一项任务，点「存为模板」。</p>}
          {(!templates||template&&!template.token)&&!error&&<p role="status">正在读取模板…</p>}
          {replace&&template&&<p>将用本计划的 {rows.length} 步更新「{template.name}」，下次套用时生效。</p>}
          {kind==='use'&&template?.preview&&(template.preview.length>4
            ?<details key={template.id} className="wtt-template-preview">
              <summary>查看全部 {template.preview.length} 步 · {template.preview.filter(s=>s.confirmVersion).length} 步需确认成果</summary>
              <StepList label="模板步骤" steps={template.preview} team={models.team}/>
            </details>
            :<StepList label="模板步骤" steps={template.preview} team={models.team}/>)}
        </>}
        {((kind==='save'&&!replace)||(kind==='use'&&template))&&<label>{kind==='save'?'模板名称':'任务名称'}<input required maxLength={120} value={name} onChange={e=>setName(e.target.value)}/></label>}
        {kind==='use'&&template&&<label>本次要求<textarea required rows={3} maxLength={2000} value={brief} onChange={e=>setBrief(e.target.value)}/></label>}
        {kind==='order'&&<>
          <label>怎么调整<select value={op} onChange={e=>setOperation(e.target.value)}>
            <option value="insert" disabled={!canInsert}>插入一步</option><option value="remove" disabled={!canRemove}>移除一步</option>
          </select></label>
          <label>{op==='insert'?'插入位置':'要移除的步骤'}<select value={pos} onChange={e=>setPosition(Number(e.target.value))}>
            {rows.map((s,i)=>i+1>=plan.editableFrom&&<option key={s.id} value={i+1}>第 {i+1} 步 · {s.title}{op==='insert'?' 之前':''}</option>)}
            {op==='insert'&&<option value={rows.length+1}>最后一步之后</option>}
          </select></label>
          {op==='insert'&&<>
            <label>步骤名称<input required maxLength={160} value={title} onChange={e=>setTitle(e.target.value)}/></label>
            <label>成果类型<select value={type} onChange={e=>setType(e.target.value)}>
              {Object.entries({text:'文本',pptx:'演示文稿',image:'图片',video:'视频'}).map(([key,label])=><option key={key} value={key}>{label}</option>)}
            </select></label>
            <label>这一步怎么做<textarea required rows={2} maxLength={4000} value={instruction} onChange={e=>setInstruction(e.target.value)}/></label>
          </>}
          <div>调整后的顺序<StepList label="调整后的顺序" steps={preview} team={models.team}/></div>
        </>}
        {error&&<p role="alert">{error}</p>}
      </DialogBody>
      <DialogFooter><UiButton disabled={busy} onClick={onClose}>取消</UiButton>
        <UiButton type="submit" variant="primary" disabled={busy||((kind==='use'||replace)&&!template?.token)||(kind==='order'&&!validOrder)}>
          {kind==='save'?(replace?'更新模板':'保存模板'):kind==='use'?'生成待确认计划':plan.state==='approval'?'保存调整':'提交变更'}
        </UiButton>
      </DialogFooter>
    </form>}
  </dialog>;
}
