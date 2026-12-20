import React,{useEffect,useRef,useState} from 'react';
import {PanelHeader,UiButton,UiIcon} from './ui/controls.jsx';
import {CanvasPopover} from './ui/canvas-popover.jsx';
import {XiaowaLogo} from './ui/xiaowa-logo.jsx';
import {projectAgentName} from './project-agent-name.mjs';

function RecentChats({call,session,blocked,choose}){
  const [result,setResult]=useState({});
  useEffect(()=>{
    let live=true;
    call('history').then(data=>{if(live)setResult(data);},e=>{if(live)setResult({error:e.message});});
    return ()=>{live=false;};
  },[call,session]);
  if(result.error)return <div role="alert">{result.error}</div>;
  if(!result.sessions)return <div role="status">正在读取对话…</div>;
  if(!result.sessions.length)return <div role="status">还没有对话</div>;
  return result.sessions.map(item=><UiButton key={item.id} variant="ghost" aria-current={session===item.id||undefined}
    disabled={blocked&&session!==item.id} onClick={()=>choose(item.id)}>
    <span><strong>{item.title}</strong>{item.canvasTitle&&<small>{item.canvasTitle}</small>}</span>
    {item.id===session&&<UiIcon name="check"/>}
  </UiButton>);
}

export function AgentHeader({grip,tab,subtitle,call,session,blocked,waiting,suggestions,expanded,onExpand,onClose,
  onChat,onPlans,onNotes,onTeam,onWeChat,onTemplate,onSession,onSettings,mode,modeLabels,onMode}){
  const more=useRef(null),recent=useRef(null);
  const [menu,setMenu]=useState('');
  const history=menu==='history',anchor=history?recent:more;
  const close=()=>setMenu('');
  const toggle=key=>setMenu(v=>v===key?'':key);
  const invoke=fn=>()=>{close();fn();};
  const icon={iconOnly:true,variant:'ghost',size:'compact'};
  return <nav className="wtt-agent-grip wtt-agent-nav" aria-label={projectAgentName+'视图'} {...grip}>
    <UiButton {...icon} className="wtt-agent-home" aria-label="聊天" title={tab==='chat'?'聊天':'返回聊天'}
      aria-pressed={tab==='chat'} onClick={onChat}>
      {tab!=='chat'&&<UiIcon name="back"/>}
      <XiaowaLogo/>
    </UiButton>
    <PanelHeader title={projectAgentName} subtitle={subtitle} onClose={onClose} closeLabel={'收起'+projectAgentName}
      expanded={expanded} onToggleWidth={onExpand} expandLabel="放大对话" restoreLabel="还原浮窗">
      <UiButton {...icon} aria-label="任务进度" title={waiting?waiting+' 项待确认':'任务进度'} aria-pressed={tab==='plans'}
        className="wtt-agent-inbox" onClick={onPlans}><UiIcon name="document"/>
        {waiting>0&&<span className="wtt-agent-badge">{waiting}</span>}</UiButton>
      <UiButton {...icon} ref={recent} title="最近对话" aria-label="最近对话" aria-expanded={history} onClick={()=>toggle('history')}>
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 5v5h5M3.5 10A9 9 0 1 1 4 16M12 7v5l3 2"/></svg>
      </UiButton>
      {tab==='chat'&&<UiButton className="wtt-new-from-template" size="compact" variant="ghost" aria-haspopup="dialog"
        title="从模板新建任务" aria-label="从模板新建任务" disabled={!session} onClick={onTemplate}>
        <UiIcon name="table" size={15}/>模板
      </UiButton>}
      {tab==='chat'&&<UiButton {...icon} title="新建对话" aria-label="新建对话" disabled={blocked} onClick={()=>onSession()}>
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" aria-hidden="true"><path d="M12 4H5a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h13a2 2 0 0 0 2-2v-7M10 11l8-8 3 3-8 8-4 1z"/></svg>
      </UiButton>}
      <UiButton {...icon} ref={more} aria-label="更多" title="更多" aria-expanded={menu==='more'||menu==='mode'} onClick={()=>toggle('more')}><UiIcon name="more"/></UiButton>
    </PanelHeader>
    {menu&&<CanvasPopover key={menu} className={'wtt-agent-mode wtt-agent-links'+(history?' wtt-agent-recent':'')} anchorRef={anchor}
      placement="bottom-end" role="region" aria-label={history?'最近对话':'更多操作'} onDismiss={close}
      onKeyDown={e=>{if(e.key==='Escape'){e.stopPropagation();close();anchor.current?.focus();}}}>
      {history?<RecentChats call={call} session={session} blocked={blocked} choose={id=>{close();if(id===session)onChat();else onSession(id);}}/>:menu==='mode'?<div role="menu" aria-label="执行方式" className="wtt-agent-mode-options">
        {Object.entries(modeLabels).map(([id,name])=><UiButton key={id} variant="ghost" role="menuitemradio" aria-label={name} aria-checked={mode===id}
          onClick={invoke(()=>onMode(id))}><span>{name}{id==='auto'&&<small>新任务保留手动确认和系统授权</small>}</span>{mode===id&&<UiIcon name="check"/>}</UiButton>)}
      </div>:<>
        <UiButton variant="ghost" aria-haspopup="dialog" onClick={invoke(onSettings)}>工作台设置</UiButton>
        <UiButton variant="ghost" onClick={invoke(onTeam)}>管理助手</UiButton>
        {tab==='chat'&&<UiButton variant="ghost" aria-haspopup="menu" aria-label={'执行方式 · '+modeLabels[mode]} onClick={()=>setMenu('mode')}>
          执行方式 <small>{modeLabels[mode]}</small><UiIcon name="chevronRight" size={14}/>
        </UiButton>}
        <UiButton variant="ghost" aria-label="项目笔记" onClick={invoke(onNotes)}>项目笔记{suggestions>0&&<small>{suggestions} 条待确认</small>}</UiButton>
        <UiButton variant="ghost" aria-haspopup="dialog" onClick={invoke(onWeChat)}>用微信找{projectAgentName}</UiButton>
      </>}
    </CanvasPopover>}
  </nav>;
}
