import React,{useCallback,useEffect,useId,useImperativeHandle,useLayoutEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {LazyDetails,UiButton,UiIcon} from './ui/controls.jsx';
import {ToolButton} from './canvas-chrome.jsx';
import {CanvasPopover} from './ui/canvas-popover.jsx';
import {ProjectInputContext} from './conversation-references.jsx';
import {ProjectMemoryPanel} from './project-agent-memory.jsx';
import {WorkbenchSettings} from './workbench-settings.jsx';
import {PlanActions,PlanDialog,StepList} from './project-plan-dialog.jsx';
import {extractSkillNames} from './skill-commands.mjs';
import {skillLabel} from './skill-presentation.mjs';
import {StepSettings} from './project-step-settings.jsx';
import {canReview,reviewTarget,ResultDecision,ResultLinks,RevisionDialog,OutputNotice} from './project-result-actions.jsx';
import {StepHandoff,ReplacementDialog} from './project-agent-handoff.jsx';
import {TaskControlDialog} from './task-control.jsx';
import {creationSource} from './creation-context.mjs';
import {EFFORT_LABELS} from './model-selection.mjs';
import {ModelSelection} from './model-selection.jsx';
import {projectAgentName as assistantName} from './project-agent-name.mjs';
import { XiaowaLogo } from './ui/xiaowa-logo.jsx';
import {AgentHeader} from './project-agent-header.jsx';
import {useProjectAssistants,AssistantManager,StepAssistantPicker} from './project-assistants.jsx';
import './project-agent.css';

const labels={auto:'全自动',plan:'先规划后执行',step:'逐项确认'};
const statuses={done:'已完成',running:'执行中',paused:'已暂停',approval:'等你确认计划',stopped:'已停止',stopping:'停止待核对',blocked:'待核对',working:'执行中',ready:'待执行',checking:'待验收','review-waiting':'等你验收','awaiting-version':'等你确认成果'};
const chatModes={smart:assistantName+'安排',...labels};
const reviewLabel='确认并开始';
function stored(storage,key,fallback){try{return JSON.parse(storage.getItem(key))??fallback;}catch{return fallback;}}
function persist(storage,key,value){try{storage.setItem(key,JSON.stringify(value));}catch{/* Position is optional in read-only browser storage. */}}
function ModeMenu({plan,act,busy}){
  const anchor=useRef(null),[snapshot,setSnapshot]=useState(null),hint=useId();
  const step=snapshot?.steps.find(s=>s.canAdoptOnSwitch);
  const version=step&&(step.receipts.length===1?'V'+step.receipts[0].number:step.receipts.length+' 份成果');
  const close=()=>setSnapshot(null);
  function select(mode){
    close();
    if(mode!==snapshot.mode)act(snapshot,'mode',{mode,...(mode==='auto'&&step&&{adopt:reviewTarget(step)})});
  }
  return <><UiButton ref={anchor} size="compact" disabled={busy} aria-label={'委托执行方式 · '+labels[plan.mode]} aria-expanded={!!snapshot}
    onClick={()=>setSnapshot(snapshot?null:plan)}>{labels[plan.mode]} ⌄</UiButton>
    {snapshot&&<CanvasPopover className="wtt-agent-mode wtt-agent-mode-options" anchorRef={anchor} onDismiss={close} onKeyDown={e=>{if(e.key==='Escape'){close();anchor.current?.focus();}}} role="menu">
      {Object.entries(labels).map(([id,name])=><UiButton key={id} variant="ghost" role="menuitemradio" aria-label={name} aria-checked={snapshot.mode===id}
        aria-describedby={id==='auto'?hint:undefined} disabled={busy} onClick={()=>select(id)}>
        <span>{name}{id==='auto'&&<small id={hint}>{step&&<>同时采用已验收的 {version}<br/></>}保留{step?'后续':''}手动确认和系统授权</small>}</span>
        {snapshot.mode===id&&<UiIcon name="check"/>}
      </UiButton>)}</CanvasPopover>}</>;
}
function SkippedSkills({steps}){
  const names=[...new Set(steps.flatMap(step=>step.skippedSkills||[]))];
  if(!names.length)return null;
  const message='未找到技能，已跳过 '+names.join('、');
  return <div role="status" className="wtt-agent-step-note wtt-skipped-skills">
    {names.length>2?<details><summary>已跳过 {names.length} 个缺失技能</summary>{names.join('、')}</details>:message}
  </div>;
}
function PlanStepDetails({step,locate,plan,act,models,busy,changeIndex,stepNumber,showCanvas=false,onPlanDialog}){
  const edit=skillsOnly=>onPlanDialog('step',plan,{step,changeIndex,skillsOnly});
  const names=[...new Set([...(step.selectedSkills||[]),...extractSkillNames(step.instruction||'')])]
    .filter(name=>!step.skippedSkills?.includes(name));
  const labels=names.map(name=>skillLabel(models.skills?.skills?.find(item=>item.name===name)||{name}));
  const model=step.modelSelection;
  const executor=step.executor==='codex'?'Codex CLI':model?[model.model,model.provider,EFFORT_LABELS[model.reasoningEffort]||model.reasoningEffort].filter(Boolean).join(' · '):'DSH 默认模型';
  const selectModel=modelSelection=>act(plan,'select-step-model',{
    ...(changeIndex===undefined?{stepId:step.id}:{changeId:plan.change.id,changeIndex}),modelSelection,
  });
  return <>
    <div className="wtt-agent-step-main">
      <details className="wtt-agent-step-details"><summary title={step.title+' · '+step.target} aria-label={stepNumber ? '第 '+stepNumber+' 步 '+step.title : undefined}>{stepNumber
        ?<><span className="wtt-agent-step-number" aria-hidden="true">{stepNumber}</span><span className="wtt-agent-step-title">{step.title}</span></>
        :step.title+' · '+step.target+(step.executor==='codex'?' · Codex':'')}</summary>
        {showCanvas&&<div className="wtt-agent-step-note">画布 · {step.target}</div>}
        {step.assistantInstruction&&<p className="wtt-agent-step-note">{step.assistantInstruction}</p>}
        <p>{step.instruction}</p>
        {!!labels.length&&<div className="wtt-agent-step-note">使用技能 · {labels.join('、')}</div>}
        <div className="wtt-agent-step-note">{step.executor==='codex'?'开工前授权 Codex · ':step.review?'开工前手动确认 · ':''}{step.confirmVersion?'等你确认成果版本':'检查通过后自动继续'}</div>
        {(!stepNumber||step.modelEditable||model)&&<div className="wtt-agent-step-note">执行者 · {executor}</div>}
        {step.modelEditable&&model&&<UiButton variant="ghost" size="compact" disabled={busy} onClick={()=>selectModel(null)}>恢复默认模型</UiButton>}
        {!!step.deps.length&&<small>依赖步骤 {step.deps.join('、')}</small>}
        {step.acceptance&&<div className="wtt-agent-step-note">验收 · 至少 {step.acceptance.minCards} 张正式成果
          <ul>{step.acceptance.criteria.map((criterion,index)=><li key={index}>{criterion}</li>)}</ul>
        </div>}
        {step.resultReview?.reason&&step.resultReview.reason!==step.error&&<div className="wtt-agent-step-note">{step.resultReview.reason}</div>}
        {!!step.refs?.length&&<details><summary>{step.refs.length} 份参考资料</summary>{step.refs.map(ref=><div key={ref.cardId}>
          {ref.title}{ref.versionId&&<UiButton size="compact" onClick={()=>locate({...ref,cardId:ref.outputCardId})}>查看引用版本</UiButton>}
        </div>)}</details>}
      </details>
    </div>
    {!step.settingsEditable&&step.executor!=='codex'&&<span className="wtt-step-worker">{step.assistantName||assistantName}</span>}
    {!step.modelEditable&&stepNumber&&(step.executor==='codex'||model||step.state==='working')&&<span className="wtt-step-worker" title={executor}>
      {step.executor==='codex'?'Codex CLI':model?.model||'DSH 默认模型'}
    </span>}
    {step.settingsEditable&&<div className="wtt-step-controls">
      {step.executor!=='codex'&&<StepAssistantPicker team={models.team} {...{step,plan,act,busy,changeIndex}}/>}
      {step.modelEditable&&<div className="wtt-agent-step-model" role="group" aria-label={step.title+'的模型'}>
        {!model&&<small className="wtt-agent-step-note">默认</small>}
        <ModelSelection {...models} compact selection={model} onChange={busy?undefined:selectModel}/>
      </div>}
      {step.executor!=='codex'&&<UiButton size="compact" disabled={busy} title={labels.join('、')||undefined} onClick={()=>edit(true)}>
        {labels.length?'技能 · '+labels[0]+(labels.length>1?' +'+(labels.length-1):''):'选择技能'}
      </UiButton>}
      <UiButton size="compact" disabled={busy} onClick={()=>edit(false)}>步骤设置</UiButton>
    </div>}
  </>;
}
function ReviewActions({kind,plan,stepId,act,busy,baseVersion}){
  if(kind==='change')return <>
    <UiButton variant="primary" size="compact" disabled={busy} onClick={()=>act(plan,'accept-change',{changeId:plan.change.id})}>批准变更</UiButton>
    <UiButton size="compact" disabled={busy} onClick={()=>act(plan,'reject-change',{changeId:plan.change.id})}>保留原计划</UiButton>
  </>;
  return <UiButton variant="primary" size="compact" disabled={busy} onClick={()=>act(plan,kind==='plan'?'approve-plan':'approve-step',kind==='step'?{stepId}:undefined)}>
    {baseVersion?'确认修改 V'+baseVersion:kind==='plan'?reviewLabel:plan.steps.find(s=>s.id===stepId)?.executor==='codex'?'授权 Codex 执行':'执行此项'}
  </UiButton>;
}
function useWorkViewport(expanded,delivery){
  const ref=useRef(null);
  useLayoutEffect(()=>{
    if(!ref.current)return;
    // Keep the expanded controls above the host's sticky composer, inside this chat only.
    const node=ref.current,chat=node.closest('.wtt-agent-chat');
    const tools=chat?.querySelector('.wtt-agent-input-tools');
    if(!tools)return;
    function reveal(){
      const rect=node.getBoundingClientRect(),bottom=tools.getBoundingClientRect().top;
      // Don't chase the thread when the user has scrolled away from the reply.
      if(!expanded&&rect.top>=bottom)return;
      for(let parent=node.parentElement;parent&&parent!==chat;parent=parent.parentElement){
        if(parent.scrollHeight<=parent.clientHeight||!['auto','scroll'].includes(getComputedStyle(parent).overflowY))continue;
        const delta=Math.min(rect.top-parent.getBoundingClientRect().top,rect.bottom-bottom+8);
        if(delta>0)parent.scrollTop+=delta;
        break;
      }
    }
    reveal();
    const observer=new ResizeObserver(reveal);
    observer.observe(node);
    return ()=>observer.disconnect();
  },[expanded,delivery]);
  return ref;
}
function ChatReview({review,act,locate,busy,onPage,models,onPlanDialog}){
  const [editing,setEditing]=useState(false);
  const section=useWorkViewport(editing,review.item?.plan.id);
  if(!review?.item)return null;
  const {plan,kind,stepId}=review.item;
  const steps=kind==='change'?plan.change.steps:kind==='plan'?plan.steps:plan.steps.filter(step=>step.id===stepId);
  const revision=steps.length===1&&steps[0].revising&&steps[0].revisionInstruction?steps[0]:null;
  const base=revision?.receipts.find(item=>item.cardId===revision.revisionCardId);
  const canAdjust=steps.some(step=>step.settingsEditable);
  return <section ref={section} className="wtt-agent-review" aria-label="对话授权">
    <div className="wtt-agent-review-heading">
      <strong title={plan.title}>{plan.title}</strong>
      <small role="status">{base?'在原卡上生成新版':kind==='change'?(plan.change.summary||'范围变更 · 从第 '+plan.change.start+' 项起'):kind==='step'?waitReason(plan,steps[0])||'待确认步骤':'计划已写好，等你确认'}</small>
    </div>
    <SkippedSkills steps={plan.steps}/>
    {plan.brief&&<p className="wtt-agent-step-note">本次要求 · {plan.brief}</p>}
    {!editing?<StepList label="计划分工" steps={steps} team={models.team}
      start={kind==='step'?plan.steps.indexOf(steps[0])+1:1}/>:<div className="wtt-agent-review-steps">
      {base&&<p>修改要求 · {revision.revisionInstruction}</p>}
      {steps.map((step,index)=><div key={step.id||index}>
        <PlanStepDetails step={step} locate={ref=>locate(ref,plan.id)} plan={plan} act={act} models={models} busy={busy} onPlanDialog={onPlanDialog}
          changeIndex={kind==='change'?index:undefined}/>
        {kind==='step'&&step.error&&<small>{step.error}</small>}
      </div>)}
    </div>}
    <div className="wtt-agent-actions">
      <ReviewActions kind={kind} plan={plan} stepId={stepId} act={act} busy={busy} baseVersion={base?.number}/>
      <UiButton size="compact" aria-expanded={editing} onClick={()=>setEditing(!editing)}>
        {editing?'收起设置':canAdjust?'调整分工':'查看设置'}
      </UiButton>
      {editing&&kind==='plan'&&<PlanActions plan={plan} onOpen={onPlanDialog} busy={busy}/>}
      <UiButton size="compact" className="wtt-task-stop" variant="danger-ghost" disabled={busy} onClick={()=>act(plan,'stop')}>停止任务</UiButton>
      {review.total>1&&<div className="wtt-agent-review-pager" aria-label="对话待授权分页">
        <UiButton size="compact" disabled={busy||review.page===0} onClick={()=>onPage(review.page-1)}>上一项</UiButton>
        <small>{review.page+1} / {review.total}</small>
        <UiButton size="compact" disabled={busy||review.page+1===review.total} onClick={()=>onPage(review.page+1)}>下一项</UiButton>
      </div>}
    </div>
  </section>;
}
function ChatActivity({activity:a,showTasks,locate,inlineDecision,editOutput}){
  const output=a.latestOutput;
  if(output)return <div className="wtt-chat-activity">
    <UiButton variant="ghost" size="compact" onClick={()=>locate(output,a.id)} title="查看成果">
      <span className="wtt-chat-task">
        <small>已完成 · {output.canvasTitle}</small>
        <span>{output.title||a.stepTitle} · V{output.number}</span>
      </span>
      <UiIcon name="chevronRight" size={14}/>
    </UiButton>
    {editOutput&&<UiButton variant="ghost" size="compact" onClick={editOutput}>继续修改</UiButton>}
    <UiButton variant="ghost" size="compact" onClick={()=>locate({...output,focusOnly:true},a.id)}><strong>定位卡片</strong></UiButton>
  </div>;
  const result=['review-waiting','awaiting-version'].includes(a.stepState)&&!a.handoff&&a.state==='running';
  const action=a.state==='stopping'?'核对停止':a.handoff?'选择成果':a.question?'查看任务'
    :a.state==='paused'?'查看暂停任务':a.choice?'选择版本':a.changing?'查看变更':result?'查看并确认':a.needsAction?'查看待办':a.revising?'正在修改':statuses[a.stepState]||statuses[a.state];
  const version=result&&(a.resultCount>1?a.resultCount+' 份成果':a.version?'V'+a.version:'');
  return <div className="wtt-chat-activity" data-waiting={!!a.needsAction||undefined}>
    <UiButton variant="ghost" size="compact" onClick={()=>showTasks(a.id)}>
      <span className="wtt-chat-task" title={a.title}>
        {a.seq&&<small>第 {a.seq}/{a.total} 步{version&&' · '+version}<span> · {a.title}</span></small>}
        <span>{a.stepTitle||a.title}</span>
      </span>
      <strong>{action}</strong>
      <UiIcon name="chevronRight" size={14}/>
    </UiButton>
    {!inlineDecision&&a.canModify&&<UiButton variant="ghost" size="compact" aria-haspopup="dialog"
      onClick={()=>showTasks(a.id,a)}>提修改意见</UiButton>}
  </div>;
}
function ChatPreview({kind,href,open}){
  const [text,setText]=useState('');
  const [failed,setFailed]=useState(false);
  useEffect(()=>{
    if(kind!=='text')return;
    const controller=new AbortController();
    fetch(href,{credentials:'same-origin',signal:controller.signal}).then(async response=>{
      if(!response.ok)throw Error('无法读取版本');
      const raw=(await response.text()).trim();
      const body=raw.replace(/^#\s+[^\n]+\n+/,'').trim()||raw;
      if(!controller.signal.aborted)setText(body.length>240?body.slice(0,240)+'…':body);
    }).catch(()=>{if(!controller.signal.aborted)setFailed(true);});
    return ()=>controller.abort();
  },[kind,href]);
  if(failed||kind==='text'&&!text)return null;
  return <button type="button" className="wtt-chat-preview" aria-label="打开成果预览" onClick={open}>
    {kind==='image'?<img src={href} alt="本版审片预览" decoding="async" onError={()=>setFailed(true)}/>:<span>{text}</span>}
  </button>;
}
function ConversationWork({activity,plan,act,showTasks,locate,busy,onPlanDialog,onRevise,canvasId,preview}){
  const [expanded,setExpanded]=useState(false);
  const section=useWorkViewport(expanded,activity.stepState);
  const step=plan?.steps.find(item=>item.id===activity.stepId);
  const decision=plan&&canReview(plan,step);
  const target=ref=>locate(ref,activity.id);
  const result=activity.latestOutput||(decision&&step.receipts[0]);
  return <div className="wtt-conversation-work" ref={section}>
    {preview&&result&&<ChatPreview key={preview.href} {...preview} open={()=>target(result)}/>}
    <ChatActivity activity={activity} inlineDecision={decision} showTasks={showTasks} locate={locate}
      editOutput={!busy&&activity.canReviseCompleted&&activity.latestOutput?.requirementId===canvasId&&step
        ?()=>onRevise(plan,step):null}/>
    {plan&&<SkippedSkills steps={plan.steps}/>}
    {plan&&!endedPlan(plan)&&<TaskControls plan={plan} step={step} act={act} busy={busy} onOpen={onPlanDialog} locate={target} compact/>}
    {plan&&<div className="wtt-work-detail">
      <UiButton className="wtt-work-toggle" size="compact" variant="ghost" onClick={()=>setExpanded(v=>!v)} aria-expanded={expanded}>
        <UiIcon name={expanded?'chevronDown':'chevronRight'} size={14}/>
        {expanded?'收起分工':'查看分工'}<small>{plan.steps.filter(item=>item.state==='done').length} / {plan.steps.length} 步</small>
      </UiButton>
      {expanded&&<ol aria-label="本次分工">{plan.steps.map((item,index)=><li key={item.id}>
        <span>{index+1}</span>
        <details><summary><b>{item.title}</b><small>{item.assistantName||(item.executor==='codex'?'Codex CLI':assistantName)} · {stepStatus(item)}</small></summary>
          <p>{[item.modelSelection?.model,...(item.selectedSkills||[])].filter(Boolean).join(' · ')}</p>
          {item.assistantInstruction&&<p>{item.assistantInstruction}</p>}
          <p>{item.instruction}</p>
          {!!item.receipts?.length&&<ResultLinks receipts={item.receipts} locate={target}/>}
        </details>
      </li>)}</ol>}
    </div>}
    {decision&&<ResultDecision inline plan={plan} step={step} act={act} locate={target} busy={busy}
      onRevise={step.receipts.length===1?onRevise:null} onPlanDialog={onPlanDialog}/>}
  </div>;
}
function endedPlan(plan){return plan.state==='done'||plan.state==='stopped';}
function nativeWait(step){
  if(!step?.interaction&&step?.error!=='原任务待确认'&&!step?.phase?.startsWith('awaiting'))return;
  if(step.interactionKind==='cost')return ['生成可能扣费，等你确认','核对费用'];
  if(step.interactionKind==='approval'||step.phase==='awaiting-approval')return ['工具执行需要系统授权','去授权'];
  if(step.interactionKind==='plan-review')return ['原任务需要你确认方案','查看方案'];
  return ['原任务有问题等你回答','去卡片回复'];
}
function waitReason(plan,step){
  if(plan.state!=='running'||!step||step.handoff||step.choice||plan.change)return;
  if(step.state==='ready'&&!step.authorized){
    if(step.executor==='codex')return '交给外部工具 Codex 前需要你授权';
    if(step.review)return '这一步设为开工前手动确认';
    if(plan.mode==='step')return '逐项确认，等你同意开工';
    return '等你确认开工';
  }
  if(step.state==='review-waiting')return '验收还没通过，需要你核对';
  if(step.state==='awaiting-version')return step.resultReview?.decision==='accept'?'验收已通过，按设置等你确认版本':
    step.revisionInstruction?'修改完成，等你确认新版':'这一步设为手动确认成果版本';
}
function TaskControls({plan,step,act,busy,onOpen,locate,compact=false}){
  const stopping=plan.state==='stopping';
  const target=stopping?plan.steps.find(s=>s.stopTarget):step;
  const waiting=!stopping&&nativeWait(target);
  const failed=target?.state==='blocked'&&!waiting&&!stopping&&!target.handoff;
  const retry=failed&&target.canRecheck&&plan.state==='running'&&target.authorized;
  const status=stopping?'后续步骤已拦截，等待卡片停止':waiting?waiting[0]:target?.budgetStopped?'已达到这项任务的预算上限':
    failed&&target.error?target.error:target?.phase==='generating'?'卡片正在生成':target?.handoff?'等待你交回成果，后续步骤未启动':
    plan.state==='paused'?'已暂停后续步骤':waitReason(plan,target)||(target?.phase==='unknown'?'卡片状态待核对':taskStatus(plan,target));
  const start=!compact&&plan.state==='running'&&!plan.change&&target?.state==='ready'&&!target.authorized&&!target.handoff;
  return <div className="wtt-task-controls" data-waiting={!!waiting||start||failed||undefined} data-blocked={failed||undefined}>
    <span role="status">{target&&`第 ${plan.steps.indexOf(target)+1} 步 · ${target.target} · `}{status}</span>
    {start&&<ReviewActions kind="step" plan={plan} stepId={target.id} act={act} busy={busy}/>}
    {retry&&<UiButton size="compact" variant="primary" disabled={busy} onClick={()=>act(plan,'recheck',{stepId:target.id})}>重试这一步</UiButton>}
    {retry&&target.canRepair&&<UiButton size="compact" disabled={busy} onClick={()=>onOpen('step',plan,{step:target})}>修改这一步</UiButton>}
    {failed&&!retry&&target.taskId&&target.outputCardId&&target.executor!=='codex'&&<UiButton size="compact" onClick={()=>locate({
      requirementId:target.requirementId,cardId:target.outputCardId,taskId:target.taskId,openChat:true,
    })}>核对原任务</UiButton>}
    {waiting&&target.taskId&&target.outputCardId&&<UiButton variant="primary" size="compact" onClick={()=>locate({
      requirementId:target.requirementId,cardId:target.outputCardId,taskId:target.taskId,openChat:true,
    })}>{waiting[1]}</UiButton>}
    {target?.taskId&&target.executor!=='codex'&&<UiButton variant="ghost" size="compact"
      onClick={()=>onOpen('control',plan,{step:target})}>{stopping?'核对停止范围':target.budgetStopped?'查看预算':'查看执行状态'}</UiButton>}
    {!compact&&['running','paused'].includes(plan.state)&&<UiButton size="compact" disabled={busy}
      title="暂停后续派发，已开始的卡片继续执行" onClick={()=>act(plan,plan.state==='paused'?'resume':'pause')}>
      {plan.state==='paused'?'继续剩余步骤':'暂停'}</UiButton>}
    <UiButton className="wtt-task-stop" variant="danger-ghost" size="compact" disabled={busy}
      title="停止此任务及关联的卡片执行，保留已有成果" onClick={()=>act(plan,'stop')}>{stopping?'重试停止':'停止任务'}</UiButton>
  </div>;
}
function stepStatus(step){
  if(step.stopTarget)return '等待停止确认';
  if(step.handoff)return step.phase==='generating'?'卡片执行中':'待交回成果';
  if(step.choice)return '待选择版本';
  if(step.state==='done'&&step.confirmVersion&&step.receipts.length)return step.receipts.length===1?'已采用 V'+step.receipts[0].number:'已采用 '+step.receipts.length+' 份成果';
  if(step.interaction||step.error==='原任务待确认')return '等你回复';
  if(step.revisionInstruction&&step.revising&&(step.state==='working'||step.state==='ready'&&step.authorized))return '正在修改';
  if(step.revising&&step.state==='working')return '修订中';
  if(step.revising&&step.state==='ready'&&step.authorized)return '待修订';
  return statuses[step.state];
}
function taskStatus(plan,next){
  if(plan.state==='stopping')return statuses.stopping;
  if(plan.change)return '等你确认变更';
  if(endedPlan(plan)||plan.state==='approval')return statuses[plan.state];
  if(next?.interaction||next?.error==='原任务待确认'||next?.handoff)return stepStatus(next);
  if(plan.state==='paused')return statuses.paused;
  if(plan.steps.some(s=>s.choice&&!s.handoff))return '待选择版本';
  if(next?.state==='ready'&&!next.authorized)return '等你确认开工';
  if(next?.error&&next.state==='working')return '待核对';
  return next?stepStatus(next):statuses[plan.state];
}
function Plans({plans,act,locate,busy,focusPlan,models,onPlanDialog}){
  // Default to the first live plan only on entry. Incoming work must not collapse the user's selection.
  const [initialPlan]=useState(plans[0].id);
  return <div className="wtt-agent-plans">{plans.map((p,index)=>{
    const next=p.steps.find(s=>s.stopTarget)||p.steps.find(s=>s.state!=='done'||s.handoff),ended=endedPlan(p);
    const targets=new Set(p.steps.map(step=>step.requirementId));
    const canvasLabel=targets.size===1?'画布 · '+p.steps[0].target:'涉及 '+targets.size+' 个画布';
    const nextIndex=next?p.steps.indexOf(next)+1:0;
    const completed=p.steps.filter(step=>step.state==='done'&&!step.handoff).length;
    const worker=next?.executor==='codex'?'Codex CLI':next?.modelSelection?.model;
    const summary=<summary>
      <span className="wtt-task-heading">
        <UiIcon name="chevronRight" size={15}/>
        <strong>{p.title}</strong>
        <small>{taskStatus(p,next)}{p.state==='done'&&' · 共 '+p.steps.length+' 步'}</small>
      </span>
      <span className="wtt-task-meta">
        <span className="wtt-agent-plan-context" title={canvasLabel}>{canvasLabel}</span>
        {!ended&&<span className="wtt-agent-plan-progress"><progress value={completed} max={p.steps.length||1} aria-label={p.title+'进度'}/><span>{completed}/{p.steps.length} 步</span></span>}
      </span>
      {!ended&&next&&(next.title!==p.title||worker)&&<span className="wtt-agent-plan-next" data-track={p.state==='running'&&!canReview(p,next)||undefined}>第 {nextIndex} 步 · {next.title}{worker&&' · '+worker}</span>}
    </summary>;
    return <React.Fragment key={p.id}>
      {(index===0||endedPlan(plans[index-1])!==ended)&&<h3 className="wtt-agent-list-heading">{ended?'历史任务':'当前任务'}</h3>}
      <LazyDetails className="wtt-agent-plan" data-focused={focusPlan===p.id||undefined}
        data-state={p.needsAction?'waiting':p.state} summary={summary}
        open={focusPlan===p.id||!focusPlan&&!ended&&p.id===initialPlan||undefined}>
        <PlanBody plan={p} next={next} showCanvas={targets.size>1} act={act} locate={locate}
          busy={busy} models={models} onPlanDialog={onPlanDialog}/>
      </LazyDetails>
    </React.Fragment>;
  })}</div>;
}
function PlanBody({plan:p,next,showCanvas,act,locate,busy,models,onPlanDialog}){
  const target=ref=>locate(ref,p.id);
  const ended=endedPlan(p);
  const decision=canReview(p,next);
  const reviewPanel=useRef(null);
  return <>
      {!ended&&<TaskControls plan={p} step={next} act={act} busy={busy} onOpen={onPlanDialog} locate={target}/>}
      {decision&&<ResultDecision panelRef={reviewPanel} plan={p} step={next} act={act} locate={target} busy={busy} onPlanDialog={onPlanDialog}/>}
      {next?.revisionInstruction&&!ended&&<details className="wtt-revision-note">
        <summary>本次修改意见</summary>
        <p>{next.revisionInstruction}</p>
      </details>}
      {p.brief&&<p className="wtt-agent-step-note">本次要求 · {p.brief}</p>}
      <ol className="wtt-agent-plan-steps" aria-label="任务步骤">{p.steps.map((s,i)=>{
        const receipts=s.receipts||[s.receipt].filter(Boolean);
        const currentTarget=s.choice?.cardId||s.outputCardId;
        const context=s.choice?{...s,receipt:receipts.find(card=>card.cardId===s.choice.cardId)||s.receipt}:s;
        const here=decision&&s===next;
        return <li key={s.id} className="wtt-agent-step" data-current={s===next&&!ended||undefined} data-state={s.state} data-choice={!!s.choice||undefined}>
          <PlanStepDetails step={s} stepNumber={i+1} showCanvas={showCanvas} locate={target} plan={p} act={act} models={models} busy={busy} onPlanDialog={onPlanDialog}/>
          {here?<UiButton className="wtt-agent-step-status" size="compact" variant="ghost" onClick={()=>{
            reviewPanel.current?.focus({preventScroll:true});
            reviewPanel.current?.scrollIntoView({block:'nearest'});
          }}>去确认<UiIcon name="chevronRight" size={14}/></UiButton>
          :<small className="wtt-agent-step-status" role={s.id===next?.id?'status':undefined}>{s===next&&p.state==='running'&&s.state==='ready'&&!s.authorized?'等你确认开工':stepStatus(s)}</small>}
          {s.skippedSkills&&<SkippedSkills steps={[s]}/>}
          {s.error&&!here&&s.error!=='原任务待确认'&&!(s===next&&s.state==='blocked'&&!s.handoff&&!ended)&&(s.handoff&&s.error.length>100
            ?<details className="wtt-agent-step-note"><summary>查看上次处理详情</summary>{s.error}</details>
            :<div className="wtt-agent-step-note">{s.error}</div>)}
          {!!receipts.length&&!here&&<div className="wtt-agent-step-results" aria-label={s.title+'成果'}>
            <ResultLinks receipts={receipts} locate={target}/>
          </div>}
          {s.taskId&&s.outputCardId&&!(s===next&&!ended&&p.state!=='stopping'&&nativeWait(s))&&(!receipts.length||s.handoff||s.choice||s.interaction||s.error||s.state==='review-waiting')&&
            <UiButton size="compact" onClick={()=>target({requirementId:s.requirementId,taskId:s.taskId,cardId:s.outputCardId,openChat:s.executor!=='codex'})}>{s.executor==='codex'?'查看执行卡':s.interaction||s.error==='原任务待确认'?'去卡片回复':'打开卡片对话'}</UiButton>}
          {!ended&&p.state!=='stopping'&&<StepHandoff step={context} busy={busy} call={models.call}
            onReplace={()=>onPlanDialog('replacement',p,{step:s})}
            act={command=>act(p,command,{stepId:s.id,cardId:currentTarget,requirementId:s.choice?.requirementId||s.requirementId,versionId:s.choice?.versionId})}/>}
          {here&&receipts.length>0&&<UiButton size="compact" disabled={busy} onClick={()=>onPlanDialog('replacement',p,{step:s})}>换一张成果卡</UiButton>}
        </li>;
      })}</ol>
      {!ended&&p.state!=='stopping'&&p.change&&<div className="wtt-plan-change"><strong>{p.change.summary||'范围变更 · 从第 '+p.change.start+' 项起'}</strong>
        {!p.change.summary&&!p.change.steps.length&&<p>移除第 {p.change.start} 步及之后的步骤</p>}
        {p.change.steps.map((s,i)=><PlanStepDetails key={p.change.id+':'+i} step={s} locate={target} plan={p} act={act} models={models} busy={busy} changeIndex={i} onPlanDialog={onPlanDialog}/>)}
        <ReviewActions kind="change" plan={p} act={act} busy={busy}/></div>}
      <div className="wtt-agent-actions wtt-task-footer">
        <PlanActions plan={p} onOpen={onPlanDialog} busy={busy}/>
        {!ended&&<>{p.state==='approval'&&<ReviewActions kind="plan" plan={p} act={act} busy={busy}/>}
        {p.state!=='stopping'&&<ModeMenu plan={p} act={act} busy={busy}/>}
        </>}
      </div>
  </>;
}
export const ProjectAgentFloat=React.memo(function ProjectAgentFloat({skillCatalog,skillCatalogError,skillCatalogLoading,onRefreshSkills,onOpenWeChat,notices,project,requirement,request,apiEndpoint,renderConversation,renderFactorySlot,canvasActions,picking,cardId,chatRef,
  initialPlanId,cardSide,onEndCardChat,settingsRef,
  nativeModelSeat,modelCatalog,modelLoading,modelError,onRefreshModels,onOpenModelSettings}){
  const key='wtt-project-agent:'+project.id;
  const [tracking,setTracking]=useState(()=>stored(sessionStorage,key+':tracking',false));
  const [open,setOpen]=useState(()=>stored(sessionStorage,key+':open',false)),[tab,setTab]=useState(initialPlanId?'plans':'chat');
  const [pinned,setPinned]=useState(()=>stored(sessionStorage,key+':references',null));
  const [mode,setMode]=useState(()=>stored(localStorage,key+':mode','smart'));
  const [settingsOpen,setSettingsOpen]=useState(false);
  const changeMode=v=>{setMode(v);persist(localStorage,key+':mode',v);};
  useImperativeHandle(settingsRef,()=>()=>setSettingsOpen(true),[]);
  const [position,setPosition]=useState(()=>stored(localStorage,key+':pos',{x:.98,y:.66}));
  const [windowSize,setWindowSize]=useState(()=>stored(localStorage,key+':size',{w:540,h:680}));
  const [size,setSize]=useState({w:0,h:0}),[session,setSession]=useState(null),[state,setState]=useState(null),[error,setError]=useState(''),[busy,setBusy]=useState(false);
  const launcher=useRef(null),drag=useRef(null),resizeStart=useRef(null),lastProgress=useRef(null),alive=useRef(true);
  const panelId=useId();
  const [canvas,setCanvas]=useState(null);
  const call=useCallback((action,data={})=>request('project-agent-'+action,data),[request]);
  const team=useProjectAssistants(call,project.id,open);
  const [expanded,setExpanded]=useState(false);
  const [page,setPage]=useState(0),[reviewPage,setReviewPage]=useState(0),[waiting,setWaiting]=useState(0);
  const [returnPlan,setReturnPlan]=useState(()=>stored(sessionStorage,key+':return-plan',null));
  const [focusPlan,setFocusPlan]=useState(initialPlanId||null);
  const [filter,setFilter]=useState('all'),[query,setQuery]=useState('');
  const [search,setSearch]=useState('');
  const revision=useRef(null);
  const lastTasks=useRef(null);
  const [savedCursor]=useState(()=>stored(sessionStorage,key+':output',null));
  const outputCursor=useRef(savedCursor);
  const [delivery,setDelivery]=useState(null);
  const queue=useRef(null);
  useEffect(()=>{
    if(search.trim()===query)return;
    const timer=setTimeout(()=>{setQuery(search.trim());setFocusPlan(null);setPage(0);},180);
    return ()=>clearTimeout(timer);
  },[search,query]);
  const revisionIntent=useRef(null);
  const [followup,setFollowup]=useState(0);
  function showTasks(id=null,modify=null){
    revisionIntent.current=modify;
    setFilter('all');setSearch('');setQuery('');setPage(0);setFocusPlan(id);setTab('plans');
  }
  const [planDialog,setPlanDialog]=useState(null);
  const [edit,setEdit]=useState(null);
  const postingEdit=useRef(false);
  const openPlanDialog=(kind,plan,options)=>setPlanDialog({kind,plan,...options});
  const [starting,setStarting]=useState(false),startPending=useRef(false);
  const readEpoch=useRef(0),sendEpoch=useRef(0),sending=useRef(0);
  const view=useRef(null);
  view.current={tab,page,reviewPage,focusPlan,filter,query};
  const refresh=useCallback(async(full=true,conditional=false)=>{
    const epoch=++readEpoch.current, sent=sendEpoch.current;
    const {tab,page,reviewPage,focusPlan,filter,query}=view.current;
    const cardRead=cardId?canvasActions.current.cardRead():null;
    const data=full?{page,view:tab,reviewPage,...(tab==='plans'?{planId:focusPlan,filter,query}:{})}:{};
    data.canvasId=requirement.id;
    if(Number.isSafeInteger(outputCursor.current))data.afterOutput=outputCursor.current;
    // 只保留最近一页。由宿主核对会话、数据库、筛选、页码和成果游标后才能复用。
    const previous=full&&tab==='plans'&&!cardId?lastTasks.current:null;
    if(cardId)Object.assign(data,{cardId,requirementId:requirement.id});
    else if(previous)data.revision=previous.revision;
    else if(full&&conditional&&revision.current)data.revision=revision.current;
    const v=await call(full?'state':'progress',data);
    if(!alive.current||epoch!==readEpoch.current)return;
    if(full&&(view.current.tab!==tab||view.current.page!==page||view.current.reviewPage!==reviewPage||view.current.focusPlan!==focusPlan||view.current.query!==query||view.current.filter!==filter))return;
    if(v.unchanged){
      if(previous&&previous.revision===v.revision){
        revision.current=v.revision;
        setState(previous);
      }
      return;
    }
    if(full){
      revision.current=v.revision;
      const snapshot={...v,view:tab,query,filter,focusPlan};
      if(tab==='plans')lastTasks.current=!cardId&&v.revision?snapshot:null;
      setState(snapshot);if(v.page!==page)setPage(v.page);
      if(v.review&&v.review.page!==reviewPage)setReviewPage(v.review.page);
      if(v.sessionId&&!startPending.current)setSession(v.sessionId);
    }
    if(cardId)canvasActions.current.showCardStep(cardId,v.card,cardRead);
    setWaiting(v.waiting);
    const outputs=v.outputs||[];
    if(Number.isSafeInteger(v.outputCursor)&&v.outputCursor!==outputCursor.current){
      outputCursor.current=v.outputCursor;
      persist(sessionStorage,key+':output',v.outputCursor);
      if(outputs.length)setDelivery({seq:v.outputCursor,outputs});
    }
    if((lastProgress.current?.canvasId===requirement.id&&lastProgress.current.signature!=null&&v.signature!==lastProgress.current.signature)
      ||outputs.some(item=>item.requirementId===requirement.id))canvasActions.current.refresh();
    lastProgress.current={canvasId:requirement.id,signature:v.signature};
    if(sent===sendEpoch.current&&!sending.current){
      const follow=Boolean(v.active||v.running);
      setTracking(follow);
    }
  },[call,key,cardId,requirement.id,canvasActions]);
  useEffect(()=>persist(sessionStorage,key+':tracking',tracking),[key,tracking]);
  useEffect(()=>{alive.current=true;return ()=>{alive.current=false;};},[]);
  useEffect(()=>{
    if(!open){lastTasks.current=null;return;}
    let live=true;
    call('session').then(v=>{if(live){notices?.watchProject(project);setSession(v.sessionId);setError('');}}).catch(e=>{if(live)setError(e.message);});
    return ()=>{live=false;};
  },[open,call]);
  useEffect(()=>{
    let live=true,timer;
    let polling=false;
    async function poll(conditional){
      if(polling||!live||document.hidden)return;
      polling=true;
      try {await refresh(open,conditional);}catch(e){if(live)setError(e.message);}
      finally {polling=false;}
      // A task can also start in another window or WeChat while this panel is closed.
      if(live&&!document.hidden)timer=setTimeout(()=>poll(true),open||tracking?2200:15000);
    }
    const visibility=()=>{clearTimeout(timer);if(!document.hidden)void poll(false);};
    document.addEventListener('visibilitychange',visibility);
    void poll(false);
    return ()=>{live=false;readEpoch.current++;clearTimeout(timer);document.removeEventListener('visibilitychange',visibility);};
  },[open,tracking,cardId,refresh,call,requirement.id,canvasActions,key,tab,page,reviewPage,focusPlan,filter,query]);
  useLayoutEffect(()=>{
    if(!open)return;
    const el=launcher.current?.closest('.wtt-course-canvas');
    if(!el)return;
    const resize=()=>{
      const w=Math.max(0,el.clientWidth-16),h=Math.max(0,el.clientHeight-16);
      setSize(prev=>prev.w===w&&prev.h===h?prev:{w,h});
    };
    setCanvas(el);resize();
    const observer=new ResizeObserver(resize);observer.observe(el);
    return ()=>observer.disconnect();
  },[open]);
  const stacked=cardSide==='below';
  const available=cardSide&&!stacked?size.w/2-8:size.w;
  const width=expanded?available:Math.min(windowSize.w,available),height=expanded?size.h:Math.min(windowSize.h,size.h);
  const dx=Math.max(0,size.w-width),dy=Math.max(0,size.h-height);
  const clamp=n=>Math.min(1,Math.max(0,n));
  const preferredLeft=clamp(position.x)*dx;
  const left=cardSide==='left'?Math.max(size.w-available,preferredLeft)
    :cardSide==='right'?Math.min(available-width,preferredLeft):stacked?dx/2:preferredLeft;
  const top=stacked?0:clamp(position.y)*dy;
  const releaseLayout=()=>{if(cardSide)onEndCardChat(null);};
  const resolveSize=(w,h)=>({w:Math.min(size.w,Math.max(340,w)),h:Math.min(size.h,Math.max(350,h))});
  function resizeTo(w,h,right,top){
    releaseLayout();
    const next=resolveSize(w,h);
    const newDx=size.w-next.w,newDy=size.h-next.h;
    const pos={x:newDx?clamp((right-next.w)/newDx):0,y:newDy?clamp(top/newDy):0};
    setPosition(pos);setWindowSize(next);
    return {pos,next};
  }
  function saveResize({pos,next}){
    persist(localStorage,key+':pos',pos);persist(localStorage,key+':size',next);
  }
  const resizeGrip={
    onPointerDown(event){
      if(event.button!==0||resizeStart.current)return;
      event.preventDefault();event.currentTarget.setPointerCapture(event.pointerId);
      resizeStart.current={pointerId:event.pointerId,x:event.clientX,y:event.clientY,w:width,h:height,right:left+width,top};
    },
    onPointerMove(event){
      const start=resizeStart.current;
      if(start?.pointerId===event.pointerId)start.result=resizeTo(start.w+start.x-event.clientX,start.h+event.clientY-start.y,start.right,start.top);
    },
    onLostPointerCapture(event){
      if(resizeStart.current?.pointerId!==event.pointerId)return;
      if(resizeStart.current?.result)saveResize(resizeStart.current.result);
      resizeStart.current=null;
    },
    onKeyDown(event){
      const delta={ArrowLeft:[20,0],ArrowRight:[-20,0],ArrowUp:[0,-20],ArrowDown:[0,20]}[event.key];
      if(!delta)return;
      event.preventDefault();event.stopPropagation();
      saveResize(resizeTo(width+delta[0],height+delta[1],left+width,top));
    },
  };
  // 拖动只移动宿主外壳，松手时再提交 React 状态，不重建 DSH 输入区。
  function endDrag(event){
    const d=drag.current;
    if(!d||d.pointerId!==event.pointerId)return;
    drag.current=null;
    if(d.last){
      d.panel.style.transform='';
      releaseLayout();
      setPosition(d.last);persist(localStorage,key+':pos',d.last);
    }
  }
  const grip={
    onPointerDown:e=>{
      if(expanded||drag.current||e.button!==0||e.target.closest('button,[popover]'))return;
      const panel=e.currentTarget.parentElement;
      drag.current={x:e.clientX,y:e.clientY,left,top,panel,pointerId:e.pointerId};
      e.currentTarget.setPointerCapture(e.pointerId);
    },
    onPointerMove:e=>{
      const d=drag.current;
      if(!d||e.pointerId!==d.pointerId)return;
      const mx=e.clientX-d.x,my=e.clientY-d.y;
      if(!d.last&&Math.hypot(mx,my)<4)return;
      const x=dx?clamp((d.left+mx)/dx):0,y=dy?clamp((d.top+my)/dy):0;
      d.panel.style.transform='translate('+Math.round(x*dx-d.left)+'px,'+Math.round(y*dy-d.top)+'px)';
      d.last={x,y};
    },
    onPointerUp:endDrag,onLostPointerCapture:endDrag,onPointerCancel:endDrag,
  };
  const toggle=v=>{if(!v)releaseLayout();setOpen(v);persist(sessionStorage,key+':open',v);};
  const act=async(p,command,extra)=>{
    if(busy)return;
    setBusy(true);
    try{
      await call('control',{id:p.id,scopeToken:p.scopeToken,command,ackOnly:true,...extra});
      setError('');
      // The current item can leave the pending filter or move across pages on confirmation.
      const follow=view.current.tab==='plans'&&(extra?.adopt||['replace-result','use-version','request-revision','confirm-versions','accept-result','review-again'].includes(command));
      if(follow&&(view.current.filter!=='all'||view.current.focusPlan!==p.id))showTasks(p.id);
      else{
        await refresh().catch(e=>setError('操作已提交，进度读取失败。'+e.message));
        if(follow&&view.current.focusPlan===p.id)setFollowup(n=>n+1);
      }
      return true;
    }catch(e){
      if(command!=='request-revision')setError(e.message);
      await refresh().catch(()=>{});
      return e.message;
    }finally{setBusy(false);}
  };
  async function newConversation(restore){
    if(!session||startPending.current||sending.current||busy||state?.running||edit)return;
    startPending.current=true;setStarting(true);setError('');
    try{
      const result=await call('session',{replace:session,restore});
      readEpoch.current++;
      persist(sessionStorage,key+':references',null);
      if(alive.current){
        revision.current=null;lastTasks.current=null;setPinned(null);setSession(result.sessionId);setReviewPage(0);setTab('chat');
        if(tab==='chat'&&!reviewPage)await refresh();
      }
    }catch(e){if(alive.current)setError(e.message);}
    finally{startPending.current=false;if(alive.current)setStarting(false);}
  }
  const toReference=card=>({
    cardId:card.outputCard?.id||card.nodeId||card.id,
    sourceId:creationSource(card).id,
    versionId:card.outputCard?.versionId,hash:card.sourceHash,title:card.title,
    requirementId:requirement.id,canvasTitle:requirement.title,
  });
  // 画布定位也会选中卡片。只有在当前会话确认过的画布引用才能作为输入。
  const references=session&&pinned?.sessionId===session&&Array.isArray(pinned.refs)?pinned.refs:[];
  function updateReferences(next){
    const value={sessionId:session,refs:next};
    setPinned(value);
    persist(sessionStorage,key+':references',value);
  }
  async function submitPlanDialog(kind,plan,data){
    if(kind==='use'){
      const result=await call('control',{command:'use-template',...data,sessionId:session,requirementId:requirement.id,
        refs:references.map(({cardId,requirementId,versionId,hash})=>({cardId,requirementId,versionId,hash}))});
      showTasks(result.planId);
    }else{
      await call('control',{command:kind==='save'?'save-template':'edit-order',id:plan.id,scopeToken:plan.scopeToken,...data});
    }
    await refresh();
  }
  const models={call,team,skills:skillCatalog,nativeSeat:nativeModelSeat,catalog:modelCatalog,loading:modelLoading,error:modelError,onRefresh:onRefreshModels,onOpenSettings:onOpenModelSettings};
  const chat=tab==='chat'&&state?.view==='chat'&&state.sessionId===session?state:null;
  const activity=chat?.activity;
  const item=chat?.review?.item;
  const beginEdit=(plan,step)=>{
    if(!session||busy||starting||edit||!step.receipts?.[0])return;
    if(references.length){setError('修改沿用原素材。请先移除这条草稿里的画布引用。');return;}
    setError('');
    setEdit({plan,step,session,requestId:crypto.randomUUID(),requirementId:requirement.id});
  };
  const card=edit?.step.receipts[0];
  const editingHere=!!session&&edit?.session===session;
  const updateReturn=planId=>{setReturnPlan(planId);persist(sessionStorage,key+':return-plan',planId);};
  const locate=(ref,planId)=>{
    if(ref.openChat){
      canvasActions.current.locate({...ref,cardChat:{planId,side:position.x<.5?'right':'left'}});
      return;
    }
    if(delivery?.outputs.some(o=>o.versionId===ref.versionId))setDelivery(null);
    updateReturn(tab==='chat'?null:planId||null);toggle(false);canvasActions.current.locate(ref);
  };
  const [handoff,setHandoff]=useState(null);
  const owner={
    handoff,finishHandoff(message){
      setHandoff(null);
      if(message)setError(message);
    },
    team,emptyChat:!!chat?.emptyChat&&!chat.running,revising:editingHere,
    revisionBanner:editingHere&&<div className="wtt-chat-edit" role="group" aria-label="正在修改">
      <span>修改 · {edit.step.title} · V{card.number}</span>
      <UiButton variant="ghost" size="compact" disabled={busy} onClick={()=>{setEdit(null);setError('');}}>取消修改</UiButton>
    </div>,
    submitRevision:async(text,attachments)=>{
      if(!editingHere||edit.requirementId!==requirement.id)throw Error('画布或对话已切换，请返回原画布或取消修改。');
      if(attachments?.length||references.length)throw Error('修改沿用原素材，请先移除本次附件或画布引用。');
      if(!text?.trim()||text.trim().length>2800)throw Error('请写 1 至 2800 字的修改意见。');
      if(postingEdit.current||busy||starting)throw Error('正在提交，请稍候。');
      postingEdit.current=true;
      try{
        const {plan,step,requestId,requirementId}=edit;
        const extra={...reviewTarget(step),cardId:card.cardId,instruction:text.trim()};
        const ok=plan.state==='done'
          ?await act(plan,'revise-completed',{...extra,sessionId:session,requestId,requirementId})
          :await act(plan,'request-revision',extra);
        if(ok!==true)throw Error(ok||'请等待'+assistantName+'更新后再发送。');
        setTracking(true);persist(sessionStorage,key+':tracking',true);
        setEdit(null);
      }finally{postingEdit.current=false;}
    },
    work:!editingHere&&(item||activity)?<>
      {item&&<ChatReview key={[item.plan.id,item.kind,item.stepId,item.plan.change?.id].join(':')}
        onPlanDialog={openPlanDialog} review={chat.review} act={act} locate={locate} models={models} busy={busy||starting} onPage={setReviewPage}/>}
      {activity&&<ConversationWork key={activity.id} activity={activity} plan={chat.workPlan} act={act}
        preview={chat.preview&&apiEndpoint&&{kind:chat.preview.kind,href:apiEndpoint({downloadArtifact:chat.preview.id},project.id).href}}
        busy={busy||starting} onPlanDialog={openPlanDialog} showTasks={showTasks} locate={locate} onRevise={beginEdit} canvasId={requirement.id}/>}
    </>:null,
    references,requirementId:requirement.id,showError:setError,chatActive:tab==='chat'&&!picking&&!starting&&!team.open,switching:starting,
    addReferences(cards){
      const next=[...new Map([...references,...cards.map(toReference)].map(ref=>[ref.requirementId+':'+ref.sourceId,ref])).values()];
      if(next.length>24)throw Error('一次最多引用 24 张卡片，请先移除部分引用。');
      updateReferences(next);
    },
    removeReference(ref){updateReferences(references.filter(item=>item!==ref));},
    freeze:async(id,text,hasAttachments)=>{
      if(startPending.current)throw Error('正在新建对话，请稍后发送');
      return {...await call('turn',{sessionId:id,requirementId:requirement.id,hasAttachments,
        refs:references.map(({cardId,requirementId,versionId,hash})=>({cardId,requirementId,versionId,hash})),mode,text}),text};
    },
    submitting:()=>{
      sendEpoch.current++;sending.current++;
      setTracking(true);persist(sessionStorage,key+':tracking',true);
      return ()=>{sending.current--;sendEpoch.current++;};
    }
  };
  const openAssistant=()=>{
    const target=returnPlan||stored(sessionStorage,key+':return-plan',null);
    if(!open&&target){showTasks(target);updateReturn(null);}
    else if(!open)setTab('chat');
    toggle(!open);
  };
  useImperativeHandle(chatRef, () => text => {
    setTab('chat'); toggle(true);
    if(typeof text==='string'&&text.trim()){
      if(editingHere||busy||starting||state?.running||team.open||picking){
        setError('项目助手正忙。已保留原输入，请稍后从小瓦重试。');
        return;
      }
      setHandoff({text:text.trim(),session});
    }
  }, [key,editingHere,busy,starting,state?.running,team.open,picking,session]);
  const pageTo=value=>{revisionIntent.current=null;setFocusPlan(null);setPage(value);};
  const list=state?.view==='plans'&&state.focusPlan===focusPlan&&state.query===query&&state.filter===filter&&state.page===page?state:null;
  const matched=list?.matched??list?.total??0;
  const emptyText={all:'还没有任务。去聊天，告诉'+assistantName+'你想做什么。',waiting:'没有需要你处理的任务',history:'还没有历史任务',running:'没有正在执行的任务'};
  const focused=list?.plans.find(p=>p.id===focusPlan);
  useLayoutEffect(()=>{
    const root=queue.current;
    if(!open||tab!=='plans'||!root||!list)return;
    root.scrollTop=0;
    if(!focusPlan)return;
    const detail=root.querySelector('details[data-focused]');
    if(!detail)return;
    const anchor=detail.querySelector('[data-choice]')||detail.querySelector('.wtt-plan-change')||
      detail.querySelector('.wtt-result-decision')||detail.querySelector('[data-current]');
    const top=detail.getBoundingClientRect().top-root.getBoundingClientRect().top;
    if(top<0||top+detail.offsetHeight>root.clientHeight)root.scrollTop=top;
    if(anchor&&anchor.getBoundingClientRect().bottom>root.getBoundingClientRect().bottom){
      root.scrollTop+=anchor.getBoundingClientRect().top-root.getBoundingClientRect().top;
    }
  },[open,tab,filter,query,page,focusPlan,Boolean(list),followup]);
  useEffect(()=>{
    const intent=revisionIntent.current;
    if(!list||!intent||intent.id!==focusPlan||tab!=='plans'||!open)return;
    revisionIntent.current=null;
    const step=focused?.steps.find(s=>s.state!=='done'||s.handoff);
    if(step?.id===intent.stepId&&canReview(focused,step)&&!focused.change&&step.authorized&&step.taskId===intent.taskId&&
      step.receipts.length===intent.resultCount&&step.receipts.every((card,i)=>card.versionId===intent.versionIds[i])){
      setPlanDialog({kind:'revision',plan:focused,step});
    }else setError('任务已变化，请先核对当前成果和版本。');
  },[open,tab,list,focusPlan,focused]);
  return <>
    {delivery&&!picking&&!stacked&&planDialog?.kind!=='use'&&<OutputNotice key={delivery.seq} delivery={delivery} renderFactorySlot={renderFactorySlot}
      locate={locate} dismiss={()=>setDelivery(current=>current===delivery?null:current)}/>}
    <ToolButton label={'打开'+assistantName} buttonRef={launcher} className={`wtt-agent-launch${open?' is-active':''}`}
      expanded={open} controlsId={open?panelId:undefined} description={[!open&&returnPlan?'返回刚才的任务':'',waiting>0?waiting+' 项待确认':''].filter(Boolean).join('。')||undefined}
      hint={!open&&returnPlan?'返回任务':undefined} onClick={openAssistant}>
      <XiaowaLogo />
      {!open&&returnPlan&&<span className="wtt-agent-return" aria-hidden="true">↩</span>}
      {waiting>0&&<span className="wtt-agent-badge" aria-hidden="true">{waiting}</span>}
    </ToolButton>
    {settingsOpen&&launcher.current?.closest('.wtt-course-canvas')&&createPortal(
      <WorkbenchSettings key={project.id} call={call} project={project} mode={mode} modeLabels={chatModes} onMode={changeMode}
        onClose={()=>setSettingsOpen(false)} onChanged={()=>{if(open)void refresh().catch(e=>setError(e.message));}}
        onTeam={()=>{toggle(true);team.openManager();}} onLocate={locate} onModels={onOpenModelSettings} onWeChat={onOpenWeChat}/>,
      launcher.current.closest('.wtt-course-canvas'))}
    {open&&canvas&&createPortal(<div className="wtt-agent-layer" data-stacked={stacked||undefined} onClick={stacked?releaseLayout:undefined}><div id={panelId} className="wtt-agent-float is-open" data-picking={picking||undefined} style={{width,height,left:Math.round(left),top:Math.round(top)}}
      onPointerDown={e=>e.stopPropagation()} onMouseDown={e=>e.stopPropagation()} onDoubleClick={e=>e.stopPropagation()} onWheel={e=>e.stopPropagation()} onKeyDown={e=>e.stopPropagation()}>
    <AgentHeader {...{grip,tab,session,call,waiting,expanded}} suggestions={state?.suggestions?.length}
      mode={mode} modeLabels={chatModes} onMode={changeMode} onSettings={()=>setSettingsOpen(true)}
      blocked={!session||starting||busy||state?.running||editingHere} subtitle={tab==='chat'?(chat?.topic||'新对话'):tab==='plans'?'任务进度 · '+project.name:'项目笔记 · '+project.name}
      onExpand={()=>{releaseLayout();setExpanded(v=>!v);}} onClose={()=>{toggle(false);launcher.current?.focus({preventScroll:true});}}
      onPlans={()=>waiting&&(filter!=='all'||query||page||focusPlan)?showTasks():setTab('plans')}
      onChat={()=>setTab('chat')} onNotes={()=>setTab('memory')} onWeChat={onOpenWeChat}
      onTeam={()=>team.openManager()} onTemplate={()=>openPlanDialog('use')} onSession={newConversation}/>
    {error&&<div className="wtt-agent-feedback" role="alert"><span>{error}</span><UiButton size="compact" onClick={()=>setError('')}>关闭提示</UiButton></div>}
    <section className="wtt-agent-chat" aria-label={assistantName+'对话'} hidden={tab!=='chat'}>
      {session?<ProjectInputContext.Provider key={session} value={owner}>{renderConversation({identity:'project-agent:'+session,sessionId:session,label:assistantName,editing:false,onSettled:()=>refresh().catch(e=>setError(e.message))})}</ProjectInputContext.Provider>
        :!error&&<p className="wtt-agent-empty" role="status">正在打开对话…</p>}
    </section>
    {tab==='plans'&&<section className="wtt-agent-queue" aria-label="项目任务进度">
      <div className="wtt-task-tools">
        <div className="wtt-task-search"><UiIcon name="search"/>
          <input type="search" aria-label="搜索任务名称" placeholder="搜索任务名称" value={search} maxLength={160}
            onChange={e=>setSearch(e.target.value)}/>
        </div>
        <UiButton size="compact" disabled={!session} onClick={()=>openPlanDialog('use')}>从模板新建任务</UiButton>
      </div>
      <div className="wtt-task-filter" role="group" aria-label="筛选任务">
        {Object.entries({all:'全部',waiting:'待处理',running:'执行中',history:'历史'}).map(([value,label])=>
          <UiButton variant="ghost" size="compact" key={value} aria-label={label} aria-pressed={filter===value}
            onClick={()=>{setFilter(value);pageTo(0);}}>
            {label}{value==='waiting'&&!query&&waiting>0&&<span>{waiting}</span>}
          </UiButton>)}
      </div>
      <div className="wtt-task-list" ref={queue} aria-busy={!list}>
      {!matched&&<p className="wtt-agent-empty" role="status">{!list?'正在读取任务…':query?'没有找到匹配的任务':emptyText[filter]}</p>}
      {!!list?.plans.length&&<Plans key={page} onPlanDialog={openPlanDialog} plans={list.plans} act={act} locate={locate} models={models} busy={busy} focusPlan={focusPlan}/>}
      {matched>20&&<div className="wtt-agent-actions" aria-label="任务分页">
        <UiButton size="compact" disabled={page===0} onClick={()=>pageTo(page-1)}>上一页</UiButton>
        <span>{page+1} / {Math.ceil(matched/20)}</span>
        <UiButton size="compact" disabled={(page+1)*20>=matched} onClick={()=>pageTo(page+1)}>下一页</UiButton></div>}
      </div>
    </section>}
    {tab==='memory'&&<><ProjectMemoryPanel call={call} onChanged={()=>refresh().catch(e=>setError(e.message))} suggestions={state?.suggestions} onLocate={locate}/>
      {session&&<div className="wtt-agent-footer"><UiButton size="compact" disabled={starting||busy||state?.running} onClick={()=>newConversation()}>带上项目笔记开始聊天</UiButton></div>}</>}
    {planDialog?.kind==='control'
      ? <TaskControlDialog taskId={planDialog.step.stopTarget||planDialog.step.taskId} requirementId={planDialog.step.requirementId}
          onStopPlan={planDialog.plan.state==='stopping'?undefined:()=>{setPlanDialog(null);return act(planDialog.plan,'stop');}}
          request={request} onClose={()=>setPlanDialog(null)} onChanged={()=>refresh()}/>
      : planDialog?.kind==='replacement'
      ? <ReplacementDialog {...planDialog} call={call} act={act} busy={busy} onClose={()=>setPlanDialog(null)}/>
      : planDialog?.kind==='revision'
      ? <RevisionDialog {...planDialog} act={act} busy={busy} onClose={()=>setPlanDialog(null)}/>
      : planDialog?.kind==='step'
      ? <StepSettings {...planDialog} act={act} catalog={skillCatalog} catalogLoading={skillCatalogLoading}
          catalogError={skillCatalogError} onRefreshSkills={onRefreshSkills} busy={busy} onClose={()=>setPlanDialog(null)}/>
      : planDialog&&<PlanDialog {...planDialog} call={call} onSubmit={submitPlanDialog} canvasTitle={requirement.title} requirementId={requirement.id}
          models={models} skillProps={{catalog:skillCatalog,catalogLoading:skillCatalogLoading,catalogError:skillCatalogError,onRefreshSkills}}
          onClose={()=>setPlanDialog(null)}/>}
    <AssistantManager team={team} models={models} projectName={project.name} catalog={skillCatalog} catalogLoading={skillCatalogLoading} catalogError={skillCatalogError} onRefreshSkills={onRefreshSkills}/>
    {!expanded&&<UiButton variant="custom" className="wtt-agent-resize"  aria-label="调整浮窗大小" title="拖动调整浮窗大小" {...resizeGrip}/>}
  </div></div>,canvas)}
  </>;
});
