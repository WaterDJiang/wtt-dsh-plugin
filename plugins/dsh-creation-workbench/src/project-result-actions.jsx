import React,{useEffect,useId,useRef,useState} from 'react';
import {DialogBody,DialogFooter,DialogHeader,UiButton,UiIcon} from './ui/controls.jsx';
import {projectAgentName} from './project-agent-name.mjs';

export function reviewTarget(step){
  return {
    stepId:step.id,taskId:step.taskId,resultReviewId:step.resultReviewId,
    versions:step.receipts.map(({cardId,versionId,hash})=>({cardId,versionId,hash})),
  };
}

export function OutputNotice({delivery:{seq,outputs},renderFactorySlot,locate,dismiss}){
  const last=outputs.at(-1);
  const label=outputs.length>1?'已生成 '+outputs.length+' 张成果卡':last.number>1?'卡片已更新至 V'+last.number:'已生成卡片';
  const short=text=>text.length>18?text.slice(0,17)+'…':text;
  const text=label+' · '+short(last.title)+' · '+short(last.canvasTitle);
  const focus=()=>locate({...last,focusOnly:true},last.planId);
  const fallback=<div role="status" className="wcc-message wtt-agent-output-notice">
    <span>{text}</span>
    <UiButton size="compact" onClick={focus}>定位卡片</UiButton>
    <UiButton size="compact" iconOnly variant="ghost" aria-label="关闭成果提示" onClick={dismiss}><UiIcon name="close"/></UiButton>
  </div>;
  return renderFactorySlot?.('workspace.toast.content',{
    seq,text,tone:'success',holdMs:12000,onDone:dismiss,actions:[{label:'定位卡片',onClick:focus}],
  },{fallback})??fallback;
}

export function ResultLinks({receipts,locate}){
  return receipts.map(({cardId,requirementId,versionId,title,number})=>
    <span key={cardId} className="wtt-agent-result-link">
      <UiButton size="compact" title={title} onClick={()=>locate({cardId,requirementId,versionId})}>
        <UiIcon name="file" size={14}/>
        {receipts.length>1?'查看'+title+' · V'+number:'查看成果 V'+number}
      </UiButton>
      <UiButton size="compact" variant="ghost" aria-label={receipts.length>1?'定位卡片 · '+title:undefined}
        onClick={()=>locate({cardId,requirementId,versionId,focusOnly:true})}>定位卡片</UiButton>
    </span>);
}

export function canReview(plan,step){
  return plan.state==='running'&&!!step&&!step.handoff&&!step.choice&&
    (step.state==='awaiting-version'||(step.state==='review-waiting'&&!!step.resultReviewId));
}

function afterApproval(plan,step){
  if(step.state==='review-waiting'&&step.confirmVersion)return '验收通过后，还需确认采用的版本';
  const index=plan.steps.indexOf(step);
  const next=plan.steps.findIndex((s,i)=>i>index&&(s.state!=='done'||s.handoff));
  if(plan.change&&(next<0||next+1>=plan.change.start))return '通过后，等你确认计划变更';
  if(next<0)return '这是最后一步，确认后任务完成';
  const following=plan.steps[next];
  const title='第 '+(next+1)+' 步「'+following.title+'」';
  if(following.handoff)return '接下来由你处理'+title;
  if(following.deps.some(n=>plan.steps[n-1]?.choice))return '继续前，需先选择上一步的成果版本';
  return following.authorized?'通过后自动继续 · '+title:'下一步需你确认开工 · '+title;
}

export function ResultDecision({panelRef,inline=false,plan,step,act,locate,busy,onPlanDialog,onRevise}){
  const receipts=step.receipts;
  const reviewing=step.state==='review-waiting';
  const minCards=step.acceptance?.minCards??1;
  const enough=receipts.length>=minCards;
  const label=reviewing&&step.confirmVersion?'验收通过，去确认版本'
    :receipts.length===1?'确认采用 V'+receipts[0].number:'确认采用这 '+receipts.length+' 份成果';
  const modify=receipts.length>0&&step.authorized&&step.taskId&&!plan.change;
  return <section ref={panelRef} tabIndex={-1} className="wtt-result-decision" aria-label="待确认成果">
    {!inline&&<div className="wtt-result-title">
      <span>第 {plan.steps.indexOf(step)+1} 步</span>
      <strong>{step.title}</strong>
    </div>}
    {step.error&&<div className="wtt-result-reason">{step.error}</div>}
    <div className="wtt-agent-step-results" aria-label={step.title+'成果'}>
      <ResultLinks receipts={receipts} locate={locate}/>
      {modify&&<UiButton size="compact" aria-haspopup={onRevise?undefined:'dialog'} disabled={busy}
        onClick={()=>onRevise?onRevise(plan,step):onPlanDialog('revision',plan,{step})}>提修改意见</UiButton>}
      {reviewing&&<UiButton size="compact" disabled={busy} title="只重新检查当前成果"
        onClick={()=>act(plan,'review-again',{stepId:step.id,resultReviewId:step.resultReviewId})}>重新验收</UiButton>}
      {enough&&<UiButton variant="primary" size="compact" disabled={busy}
        onClick={()=>act(plan,reviewing?'accept-result':'confirm-versions',reviewTarget(step))}>{label}</UiButton>}
    </div>
    <div className="wtt-result-next" role="status">
      <UiIcon name="chevronRight" size={14}/><span>{enough?afterApproval(plan,step):'还缺 '+(minCards-receipts.length)+' 份成果，请在卡片对话中补齐'}</span>
    </div>
  </section>;
}

// Keep the viewed version and approval token frozen while other tabs update the project.
export function RevisionDialog({plan,step,act,busy,onClose}){
  const dialog=useRef(null),titleId=useId(),hintId=useId(),pending=useRef(false);
  const [cardId,setCardId]=useState(step.receipts.length===1?step.receipts[0].cardId:'');
  const [text,setText]=useState(''),[error,setError]=useState('');
  useEffect(()=>{dialog.current?.showModal();},[]);
  const only=step.receipts.length===1?step.receipts[0]:null;
  async function send(event){
    event.preventDefault();
    if(pending.current||!cardId||!text.trim())return;
    pending.current=true;
    setError('');
    try{
      const result=await act(plan,'request-revision',{...reviewTarget(step),cardId,instruction:text.trim()});
      if(result===true)onClose();
      else setError(result||'任务正在更新，请稍后重试');
    }finally{pending.current=false;}
  }
  return <dialog ref={dialog} aria-labelledby={titleId} className="wtt-dialog wtt-step-settings wtt-revision-dialog"
    onCancel={event=>{event.preventDefault();if(!busy)onClose();}}>
    <form onSubmit={send}>
      <DialogHeader title="提修改意见" titleId={titleId} onClose={onClose} busy={busy}
        description={'第 '+(plan.steps.indexOf(step)+1)+' 步 · '+step.title+(only?' · V'+only.number:'')}/>
      <DialogBody>
        {!only&&<label>要修改的成果<select required autoFocus disabled={busy} value={cardId} onChange={e=>setCardId(e.target.value)}>
          <option disabled value="">选择一份成果</option>
          {step.receipts.map((r,i)=><option key={r.cardId} value={r.cardId}>{i+1}. {r.title} · V{r.number}</option>)}
        </select></label>}
        <label className="wtt-field">修改意见
          <textarea required autoFocus={!!only} aria-label="修改意见" aria-describedby={hintId} disabled={busy}
            value={text} rows={4} maxLength={2800} onChange={e=>setText(e.target.value)}
            placeholder="想保留什么，哪里需要改？"/>
        </label>
        <div className="wtt-agent-step-note" id={hintId}>原版会保留，新版仍需你确认。<span>{text.length} / 2800</span></div>
        {error&&<div role="alert">{error}</div>}
      </DialogBody>
      <DialogFooter>
        <UiButton disabled={busy} onClick={onClose}>取消</UiButton>
        <UiButton type="submit" variant="primary" disabled={busy||!cardId||!text.trim()}>{busy?'发送中…':'发送给'+projectAgentName}</UiButton>
      </DialogFooter>
    </form>
  </dialog>;
}
