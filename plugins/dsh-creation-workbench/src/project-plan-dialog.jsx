import React,{useEffect,useId,useRef,useState} from 'react';
import {DialogBody,DialogFooter,DialogHeader,UiButton} from './ui/controls.jsx';
import {splicePlanSteps} from './plan-step-order.mjs';

const labels={save:'存为模板',use:'从模板新建任务',order:'调整步骤'};

export function PlanActions({plan,onOpen,busy}){
  return <>
    {plan.editableFrom&&<UiButton size="compact" disabled={busy} onClick={()=>onOpen('order',plan)}>调整步骤</UiButton>}
    {!plan.change&&<UiButton size="compact" disabled={busy} onClick={()=>onOpen('save',plan)}>存为模板</UiButton>}
  </>;
}

export function PlanDialog({kind,plan,call,onSubmit,onClose,canvasTitle}){
  const dialog=useRef(null),pending=useRef(false),titleId=useId();
  const [name,setName]=useState(plan?.title||''),[brief,setBrief]=useState('');
  const [templates,setTemplates]=useState(null),[templateId,setTemplateId]=useState('');
  const [replace,setReplace]=useState(false);
  const [operation,setOperation]=useState('insert'),[position,setPosition]=useState((plan?.steps.length||0)+1);
  const [title,setTitle]=useState(''),[instruction,setInstruction]=useState(''),[type,setType]=useState('text');
  const [error,setError]=useState(''),[busy,setBusy]=useState(false);
  const [requestId]=useState(()=>crypto.randomUUID());
  useEffect(()=>{dialog.current?.showModal();},[]);
  useEffect(()=>{
    if(kind==='order')return;
    let live=true;
    call('templates').then(items=>{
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
  async function submit(event){
    event.preventDefault();
    if(pending.current)return;
    pending.current=true;setBusy(true);setError('');
    try{
      const data=kind==='save'?(replace?{replaceId:templateId,expectedToken:template.token}:{name}):kind==='use'?{templateId,expectedToken:template.token,requestId,title:name,brief}:
        {position:pos,operation:op,step:op==='insert'?{title,instruction,type}:undefined};
      await onSubmit(kind,plan,data);
      onClose();
    }catch(e){setError(e.message);}finally{pending.current=false;setBusy(false);}
  }
  return <dialog ref={dialog} aria-labelledby={titleId} className="wtt-dialog wtt-step-settings wtt-plan-dialog"
    onCancel={event=>{event.preventDefault();if(!busy)onClose();}}>
    <form onSubmit={submit}>
      <DialogHeader title={labels[kind]} titleId={titleId} description={kind==='use'?'目标画布 · '+canvasTitle:plan.title} onClose={onClose} busy={busy}/>
      <DialogBody>
        {kind==='save'&&templates?.length>0&&<label>保存方式<select value={replace?'replace':'new'} onChange={e=>setReplace(e.target.value==='replace')}>
          <option value="new">保存为新模板</option><option value="replace">更新已有模板</option>
        </select></label>}
        {(kind==='use'||replace)&&<>
          {templates?.length>0&&<label>选择模板<select value={templateId} onChange={e=>{
            setTemplateId(e.target.value);if(kind==='use')setName(templates.find(t=>t.id===e.target.value).name);
          }}>{templates.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}</select></label>}
          {templates?.length===0&&<p>还没有模板。展开一项任务，点「存为模板」。</p>}
          {!templates&&!error&&<p role="status">正在读取模板…</p>}
          {replace&&template&&<p>将用本计划的 {rows.length} 步更新「{template.name}」，下次套用时生效。</p>}
          {kind==='use'&&template&&<ol aria-label="模板步骤">{template.titles.map((t,i)=><li key={i}>{t}</li>)}</ol>}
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
          <div>调整后的顺序<ol aria-label="调整后的顺序">{preview.map((s,i)=><li key={i}>{s.title}{s.deps.length>0&&<small>使用第 {s.deps.join('、')} 步成果</small>}</li>)}</ol></div>
        </>}
        {error&&<p role="alert">{error}</p>}
      </DialogBody>
      <DialogFooter><UiButton disabled={busy} onClick={onClose}>取消</UiButton>
        <UiButton type="submit" variant="primary" disabled={busy||(kind==='use'&&!template)||(kind==='order'&&!validOrder)}>
          {kind==='save'?(replace?'更新模板':'保存模板'):kind==='use'?'生成待确认计划':plan.state==='approval'?'保存调整':'提交变更'}
        </UiButton>
      </DialogFooter>
    </form>
  </dialog>;
}
