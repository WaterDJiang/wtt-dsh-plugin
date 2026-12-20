import React,{useEffect,useId,useRef,useState} from 'react';
import { UiButton,DialogHeader,DialogBody,DialogFooter } from './ui/controls.jsx';
import { projectAgentName } from './project-agent-name.mjs';

export function StepHandoff({step,act,busy,offerTakeover=false,call,onReplace}){
  const {handoff,choice,receipt,consumers}=step;
  const [check,setCheck]=useState(null);
  const versionId=handoff&&choice?.versionId;
  const stepId=step.stepId||step.id;
  const [retry,setRetry]=useState(0);
  useEffect(()=>{
    if(!versionId||!call)return;
    let live=true;
    setCheck(null);
    call('check-handoff',{stepId,cardId:choice.cardId,requirementId:choice.requirementId,versionId})
      .then(({available,error})=>{if(live)setCheck({versionId,available,error});})
      .catch(e=>{if(live)setCheck({versionId,error:e.message});});
    return ()=>{live=false;};
  },[call,versionId,stepId,choice?.cardId,choice?.requirementId,retry]);
  const checked=check?.versionId===versionId&&check;
  const invalid=checked&&!checked.available;
  if(!handoff&&!choice&&!offerTakeover)return null;
  return <div className="wtt-agent-handoff">
    {(!handoff||offerTakeover)&&<span role="status">{handoff?'你正在处理':choice?`已有 V${choice.number} · 当前使用 V${receipt.number}`:projectAgentName+'在跟进'}</span>}
    {invalid&&<><span role="alert">{checked.error||`V${choice.number} 文件已丢失或变更。请保存新版，或在${projectAgentName}「任务进度」换一张成果卡。`}</span>
      <UiButton size="compact" variant="ghost" onClick={()=>setRetry(v=>v+1)}>重新核对</UiButton></>}
    {choice&&!invalid&&<UiButton size="compact" variant="primary" disabled={busy||!!(versionId&&call&&!checked)} onClick={()=>act('use-version')}>
      {handoff?`交回助手 · V${choice.number}`:`采用 V${choice.number}`}
    </UiButton>}
    {handoff&&onReplace&&<UiButton size="compact" variant={invalid?'primary':'quiet'} disabled={busy} onClick={onReplace}>换一张成果卡</UiButton>}
    {choice&&!handoff&&<UiButton size="compact" disabled={busy} onClick={()=>act('keep-version')}>保留 V{receipt.number}</UiButton>}
    {!handoff&&!choice&&offerTakeover&&<UiButton size="compact" disabled={busy} onClick={()=>act('take-over')}>接管这一步</UiButton>}
    {handoff&&choice&&consumers?.length>0&&<small>下一步 · {consumers[0]}</small>}
  </div>;
}

export function ReplacementDialog({plan,step,call,act,busy,onClose}){
  const dialog=useRef(null),titleId=useId();
  const [from,setFrom]=useState(step.choice?.cardId||step.receipts[0]?.cardId||step.outputCardId);
  const [options,setOptions]=useState(null),[selected,setSelected]=useState(''),[error,setError]=useState('');
  const [retry,setRetry]=useState(0);
  const scope={id:plan.id,stepId:step.id,taskId:step.taskId,cardId:from};
  useEffect(()=>{dialog.current?.showModal();},[]);
  useEffect(()=>{
    let live=true;
    setSelected('');setOptions(null);setError('');
    call('replacements',scope).then(result=>{if(live)setOptions(result);}).catch(e=>{if(live)setError(e.message);});
    return ()=>{live=false;};
  },[call,plan.id,step.id,step.taskId,from,retry]);
  const card=options?.cards.find(c=>c.versionId===selected);
  const next=plan.steps.slice(plan.steps.indexOf(step)+1).find(s=>s.state!=='done');
  async function confirm(){
    if(!card||busy)return;
    const saved=await act(plan,'replace-result',{...scope,token:options.token,replacementId:card.cardId,versionId:card.versionId,hash:card.hash});
    if(saved===true)onClose();else setError(saved||'请重新核对任务。');
  }
  return <dialog ref={dialog} className="wtt-dialog wtt-step-settings" aria-labelledby={titleId}
    onCancel={e=>{e.preventDefault();if(!busy)onClose();}}>
    <DialogHeader title="换一张成果卡" titleId={titleId} description={step.title} onClose={onClose} busy={busy}/>
    <DialogBody>
      {step.receipts.length>1&&<label className="wtt-field">替换哪份成果
        <select disabled={busy} value={from} onChange={e=>{setOptions(null);setFrom(e.target.value);}}>
          {step.receipts.map(c=><option key={c.cardId} value={c.cardId}>{c.title} · V{c.number}</option>)}
        </select></label>}
      <label className="wtt-field">从「{step.target}」选择同类型成果
        <select value={selected} disabled={busy||!options?.cards.length} onChange={e=>setSelected(e.target.value)}>
          <option value="">{!options?'正在核对…':options.cards.length?'选择成果卡和版本':'没有其他可用成果，请在画布保存新版'}</option>
          {options?.cards.map(c=><option key={c.versionId} value={c.versionId}>{c.title} · V{c.number}</option>)}
        </select>
      </label>
      {card&&<p>采用「{card.title}」V{card.number}，原卡保留。{plan.state==='paused'?'任务仍会暂停。':next?'下一步 · '+next.title:'这是最后一步。'}</p>}
      {error&&<p role="alert">{error}</p>}
    </DialogBody>
    <DialogFooter>
      <UiButton disabled={busy} onClick={()=>setRetry(v=>v+1)}>刷新</UiButton>
      <UiButton disabled={busy} onClick={onClose}>取消</UiButton>
      <UiButton variant="primary" disabled={busy||!card} onClick={confirm}>{card?'确认采用 V'+card.number:'确认采用'}</UiButton>
    </DialogFooter>
  </dialog>;
}
