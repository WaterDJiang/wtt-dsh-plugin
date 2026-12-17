import React,{useCallback,useContext,useLayoutEffect,useRef,useState,useSyncExternalStore} from 'react';
import {CanvasConversationReferenceContext,ProjectInputContext} from './conversation-references.jsx';
import {UiButton, UiIcon} from './ui/controls.jsx';
import {XiaowaLogo} from './ui/xiaowa-logo.jsx';
import {CanvasPopover} from './ui/canvas-popover.jsx';
import {skillSearchText} from './skill-presentation.mjs';
import {projectAgentName} from './project-agent-name.mjs';

const TOKEN='/项目';
const MENTION='wtt-project-assistant';
const noop=()=>{};

function nativeSkillsOpen(controller){
  const menu=controller?.menu?.getSnapshot();
  return menu?.open&&menu.hit?.trigger==='/'&&menu.groups.some(group=>group.source==='skill');
}

function assistantSource(owners){
  return {name:MENTION,trigger:'@',order:-1,showGroupTitle:false,
    async candidates({sessionId},{query,quoted,drilled,position}){
      const owner=owners.get(sessionId)?.current;
      if(!owner?.chatActive||owner.revising||!owner.team||quoted||drilled)return [];
      // The /项目 chip makes a leading mention appear inline to DSH.
      if(position!=='leading'&&!owner.mentionAtStart?.())return [];
      const term=query.toLowerCase();
      return owner.team.assistants.filter(a=>(a.name+' '+a.role).toLowerCase().includes(term))
        .map(a=>({section:'助手 · 仅本次',name:a.name,description:a.role,value:a.id}));
    },
    onPick({session,candidate}){
      const owner=owners.get(session.sessionId)?.current;
      const assistant=owner?.team?.assistants.find(a=>a.id===candidate.value&&a.name===candidate.name);
      if(!assistant){owner?.showError('助手配置已更新，请重新选择。');return;}
      return {text:'@'+assistant.name+' '};
    },
  };
}

function assistantSpan(projected,assistants,draftRev){
  // Use the host's detect coordinates. Do not rewrite the draft or its chips.
  const start=1+(projected.slice(1).match(/^\s*/u)?.[0].length||0);
  const text=projected.slice(start);
  const current=assistants.find(a=>text.startsWith('@'+a.name+' ')||text==='@'+a.name);
  const replace=current?current.name.length+1+Number(text.length>current.name.length+1):/^@[^\s@]*$/u.test(text)?text.length:0;
  return {current,span:{start,end:start+replace,draftRev}};
}

// The host caret counts each command or reference chip as one character.
function triggerDraft(draft,occurrences){
  let offset=TOKEN.length;
  let projected='\uFFFC';
  for(const {offset:start,length} of occurrences){
    projected+=draft.slice(offset,start)+'\uFFFC';
    offset=start+length;
  }
  return projected+draft.slice(offset);
}

export function ProjectWelcome({owner,useInput,inputActions}){
  const {draft,draftRev,phase,claim,occurrences}=useInput(value=>value);
  const assistants=owner.team?.assistants||[];
  const disabled=owner.switching||owner.team?.loading||phase!=='claimed'||claim?.token!==TOKEN+' ';
  const prefix=!disabled&&draft.includes('@')?assistantSpan(triggerDraft(draft,occurrences??[]),assistants,draftRev):null;
  function mention(assistant){
    const {span}=prefix||assistantSpan(triggerDraft(draft,occurrences??[]),assistants,draftRev);
    if(!inputActions.insertText('@'+assistant.name+' ',span))owner.showError('草稿已变化，请重新选择助手。');
  }
  return <section className="wtt-agent-welcome" aria-label="开始创作">
    <XiaowaLogo/>
    <h3>今天想创作什么？</h3>
    {!!assistants.length&&<div role="group" aria-label="指定本次助手">
      {assistants.slice(0,3).map(item=><UiButton key={item.id} size="compact" variant="ghost"
        disabled={disabled} aria-pressed={prefix?.current?.id===item.id} title={item.role}
        onMouseDown={e=>e.preventDefault()} onClick={()=>mention(item)}><span>@{item.name}</span></UiButton>)}
    </div>}
  </section>;
}

function typedSkillHit(draft,end,draftRev){
  const before=draft.slice(0,end);
  const match=/(?:^|[^\p{L}\p{N}_/])\/([^/\s]*)$/u.exec(before);
  if(!match)return;
  const query=match[1],start=end-query.length-1;
  if(before[start-1]===':'&&start>1&&/\S/u.test(before[start-2]))return;
  return {trigger:'/',query,quoted:false,position:'inline',span:{start,end,draftRev}};
}

function fitNativeMenu(tools){
  const chat=tools?.closest('.wtt-agent-chat');
  const anchor=chat?.querySelector('[data-composer-overlay]');
  if(!anchor)return;
  const composer=anchor.closest('[data-composer-card]');
  function place(){
    const top=tools.getBoundingClientRect().top;
    const bounds=chat.getBoundingClientRect();
    chat.style.setProperty('--wtt-agent-trigger-offset',`${anchor.getBoundingClientRect().top-top}px`);
    chat.style.setProperty('--wtt-agent-trigger-space',`${Math.max(0,top-Math.max(0,bounds.top))}px`);
  }
  place();
  const observer=new ResizeObserver(place);
  for(const element of [chat,tools,composer])if(element)observer.observe(element);
  return ()=>{
    observer.disconnect();
    chat.style.removeProperty('--wtt-agent-trigger-offset');
    chat.style.removeProperty('--wtt-agent-trigger-space');
  };
}

function waitForSkillCandidates(menu,signal){
  return new Promise(resolve=>{
    const finish=visible=>{
      stop();signal.removeEventListener('abort',abort);resolve(visible);
    };
    const abort=()=>finish(false);
    const read=()=>{
      const current=menu.getSnapshot();
      const skills=current.groups.find(group=>group.source==='skill');
      if(!current.open||skills?.status==='ready')finish(Boolean(current.open&&skills?.items.length));
    };
    const stop=menu.subscribe(read);
    if(signal.aborted)abort();
    else {signal.addEventListener('abort',abort,{once:true});read();}
  });
}

export function projectInputBridge(ctx){
  const owners=new Map();
  const claim=(id,frozen)=>({name:'项目',token:TOKEN+' ',hint:'说说想做什么，或告诉我怎么改',attachments:true,
    async submit(text,_actx,attachments){
      const owner=owners.get(id);
      if(!owner&&!frozen)throw Error('请重新打开'+projectAgentName+'后发送');
      if(!frozen&&owner.current.revising){
        await owner.current.submitRevision(text,attachments);
        return {kind:'success'};
      }
      const done=owner?.current.submitting?.();
      try {
        const turn=frozen||await owner.current.freeze(id,text,!!attachments?.length);
        const response=await ctx.remote.session.prompt({sessionId:id,requestId:turn.id,mode:'queue',
          content:[...attachments,{type:'text',text:turn.text}],clientTimeZone:Intl.DateTimeFormat().resolvedOptions().timeZone});
        if(!response.ok || response.value?.accepted!==true)throw Error(response.error?.message||'DSH 未返回受理回执，请核对原对话');
        return {kind:'success'};
      } finally {done?.();}
    }});
  return {owners,claim,assistantSource:assistantSource(owners),begin(id,span){
    const scope=ctx.sessions.binding(id)?.ctx;
    return scope?.bail(scope,'slash/input-begin-command',{claim:claim(id),span});
  },focus(id){
    const scope=ctx.sessions.binding(id)?.ctx;
    if(scope)ctx.conversation.input.for(scope).focus();
  },skillController(id){
    const scope=ctx.sessions.binding(id)?.ctx;
    return scope&&ctx.inputTriggers?.sessionOf(scope);
  },async openSkills(controller,span,draft,signal){
    if(!controller?.toggleSource||!controller.menu)return false;
    controller.toggleSource('skill',{
      trigger:'/',query:'',quoted:false,position:draft.slice(0,span.start).trim()?'inline':'leading',span,
    });
    const found=await waitForSkillCandidates(controller.menu,signal);
    if(!found&&!signal.aborted&&nativeSkillsOpen(controller))controller.dismiss();
    return found;
  },async listSkills(id,signal){
    const result=await ctx.remote.skills.list({sessionId:id},signal);
    if(!result.ok)throw Error(result.error?.message||'技能目录暂时无法读取');
    return result.value.skills;
  },source:{trigger:'/',name:'wtt-project-agent',order:3,showGroupTitle:false,
    async candidates({sessionId},{query,position}){return owners.has(sessionId)&&position==='leading'&&'项目'.includes(query)?[{name:'项目',label:projectAgentName}]:[];},
    onPick(){return {text:TOKEN+' ',continue:true};},lexicon:()=>['项目'],
    matchSpace({sessionId},token){if(owners.has(sessionId)&&token===TOKEN)return {claim:claim(sessionId)};},
    async matchClaim({sessionId},token){if(owners.has(sessionId)&&token===TOKEN)return claim(sessionId);},
    async matchEnter({sessionId},line,signal){
      if(!owners.has(sessionId)||!/^\/项目(?:\s|$)/u.test(line))return;
      if(owners.get(sessionId).current.revising)return {claim:claim(sessionId)};
      const frozen=await owners.get(sessionId).current.freeze(sessionId,line.slice(TOKEN.length).trim());
      signal.throwIfAborted();return {claim:claim(sessionId,frozen)};
    }}};
}

export function ProjectInputDock({sessionId,useInput,inputActions,bridge}){
  const owner=useContext(ProjectInputContext),latest=useRef(owner);
  const picker=useContext(CanvasConversationReferenceContext),pickButton=useRef(null),cancelPick=useRef(null),live=useRef(false);
  const tools=useRef(null),skillButton=useRef(null),skillQuery=useRef(null),skillAttempt=useRef(null);
  const typedSkillFrame=useRef(0);
  const pressedOpen=useRef(false);
  const assistantButton=useRef(null),pressedAssistant=useRef(false);
  const [fallback,setFallback]=useState(null);
  const [skillMenu,setSkillMenu]=useState(null),[query,setQuery]=useState('');
  const draft=useInput(v=>v.draft),phase=useInput(v=>v.phase),draftRev=useInput(v=>v.draftRev);
  const projectClaim=useInput(v=>v.claim?.token===TOKEN+' ');
  const attached=useInput(v=>!!v.attachmentIds?.length);
  const occurrences=useInput(v=>v.occurrences);
  const controller=owner&&bridge.skillController(sessionId);
  const revising=!!owner?.revising;
  latest.current=owner&&{...owner,mentionAtStart:()=>{
    const start=controller?.menu?.getSnapshot()?.hit?.span?.start;
    return start!=null&&!triggerDraft(draft,occurrences??[]).slice(1,start).trim();
  }};
  const subscribe=useCallback(notify=>controller?.menu?.subscribe(notify)??noop,[controller]);
  const nativeOpen=useSyncExternalStore(subscribe,()=>controller?.menu?.getSnapshot().open?controller.launcher?.getSnapshot()||true:false);
  useLayoutEffect(()=>{
    if(nativeOpen&&owner?.chatActive&&!revising)return fitNativeMenu(tools.current);
  },[nativeOpen,owner?.chatActive,sessionId,revising]);
  useLayoutEffect(()=>{
    if(!owner||revising)return;
    const window=skillButton.current?.ownerDocument.defaultView;
    const chat=tools.current?.closest('.wtt-agent-chat');
    if(!window||!chat)return;
    function onPointerDown(event){
      window.cancelAnimationFrame(typedSkillFrame.current);
      const onSkillButton=skillButton.current?.contains(event.target);
      const open=nativeSkillsOpen(controller);
      // DSH dismisses dock clicks at document capture, before React receives click.
      pressedOpen.current=onSkillButton&&open;
      pressedAssistant.current=assistantButton.current?.contains(event.target)&&controller?.launcher?.getSnapshot()===MENTION;
      if(onSkillButton||(!open&&!skillAttempt.current)||chat.querySelector('[data-trigger-menu]')?.contains(event.target))return;
      skillAttempt.current?.abort();
      if(open)controller.dismiss();
    }
    function onKeyDown(event){
      if(event.key!=='Escape'||!chat.contains(event.target))return;
      window.cancelAnimationFrame(typedSkillFrame.current);
      skillAttempt.current?.abort();
      if(!nativeSkillsOpen(controller))return;
      event.preventDefault();
      event.stopPropagation();
      controller.dismiss();
    }
    window.addEventListener('pointerdown',onPointerDown,true);
    window.addEventListener('keydown',onKeyDown,true);
    return ()=>{
      window.removeEventListener('pointerdown',onPointerDown,true);
      window.removeEventListener('keydown',onKeyDown,true);
      if(nativeSkillsOpen(controller))controller.dismiss();
    };
  },[controller,!!owner,revising]);
  useLayoutEffect(()=>{
    if(owner?.chatActive!==false&&!revising)return;
    skillAttempt.current?.abort();
    if(nativeSkillsOpen(controller)||controller?.launcher?.getSnapshot()===MENTION)controller.dismiss();
    setSkillMenu(null);
    setFallback(null);
  },[controller,owner?.chatActive,revising]);
  useLayoutEffect(()=>{
    if(!revising||!owner?.chatActive||!projectClaim)return;
    if(inputActions.focus)inputActions.focus();
    else bridge.focus(sessionId);
  },[revising,owner?.chatActive,projectClaim,inputActions,bridge,sessionId]);
  useLayoutEffect(()=>{
    if(!owner)return;
    live.current=true;
    bridge.owners.set(sessionId,latest);
    return ()=>{live.current=false;cancelPick.current?.();skillAttempt.current?.abort();if(bridge.owners.get(sessionId)===latest)bridge.owners.delete(sessionId);};
  },[sessionId,!!owner]);
  useLayoutEffect(()=>{
    if(!owner||phase!=='plain')return;
    const hasToken=/^\/项目(?:\s|$)/u.test(draft);
    if(!bridge.begin(sessionId,{start:0,end:hasToken?TOKEN.length:0,draftRev})&&!hasToken)
      inputActions.setDraft(TOKEN+' '+draft);
  },[!!owner,phase,draft,draftRev,inputActions,bridge,sessionId]);
  // 仅在原生项目输入框可用时按草稿版本插入。绝不清空草稿或自动发送。
  const handled=useRef(null);
  useLayoutEffect(()=>{
    const item=owner?.handoff;
    if(!item||!owner.chatActive||handled.current===item||phase==='plain')return;
    handled.current=item;
    if((item.session&&item.session!==sessionId)||revising||phase!=='claimed'||!projectClaim||
       attached||owner.references.length||occurrences?.length||draft.trim()!==TOKEN){
      owner.finishHandoff('已有草稿、引用或正在编辑，未带入新内容。请保留或完成原输入后从小瓦重试。');
      return;
    }
    const caret=triggerDraft(draft,[]).length;
    if(!inputActions.insertText(item.text,{start:caret,end:caret,draftRev})){
      owner.finishHandoff('输入已变化，请核对草稿后从小瓦重试。');
      return;
    }
    owner.finishHandoff();
    inputActions.focus?.();
  },[owner,revising,sessionId,phase,projectClaim,attached,occurrences,draft,draftRev,inputActions]);
  useLayoutEffect(()=>{
    if(!owner?.chatActive||revising||phase!=='claimed'||!projectClaim||!controller?.toggleSource||!draft.includes('/',TOKEN.length))return;
    // Let DSH finish its editor selection updates before launching the skill list.
    const frame=requestAnimationFrame(()=>{
      if(controller.menu?.getSnapshot().hit?.trigger==='@')return;
      const chat=tools.current?.closest('.wtt-agent-chat');
      const focused=chat?.ownerDocument.activeElement;
      if(!focused?.isContentEditable||!chat.contains(focused))return;
      const {start,end,draftRev:revision}=inputActions.captureInsertion();
      if(start!==end||revision!==draftRev)return;
      const hit=typedSkillHit(triggerDraft(draft,occurrences??[]),end,revision);
      if(!hit)return;
      // A launched source survives the host's next claimed-input caret update.
      if(controller.launcher?.getSnapshot()==='skill'&&nativeSkillsOpen(controller))controller.dismiss();
      controller.toggleSource('skill',hit);
    });
    typedSkillFrame.current=frame;
    return ()=>cancelAnimationFrame(frame);
  },[owner?.chatActive,revising,phase,projectClaim,draft,draftRev,occurrences,controller,inputActions]);
  if(!owner)return null;
  if(revising)return owner.revisionBanner;
  const locked=owner.switching||['adjudicating','submitting'].includes(phase);
  const team=owner.team;
  const prefix=team&&projectClaim&&draft.includes('@')?assistantSpan(triggerDraft(draft,occurrences??[]),team.assistants,draftRev):null;
  function openAssistants(event){
    const wasOpen=event.detail>0&&pressedAssistant.current;
    pressedAssistant.current=false;
    if(fallback||wasOpen||nativeOpen===MENTION){
      if(controller?.launcher?.getSnapshot()===MENTION)controller.dismiss();
      setFallback(null);return;
    }
    if(!team.assistants.length){team.openManager();return;}
    inputActions.focus?.();
    const {span}=prefix||assistantSpan(triggerDraft(draft,occurrences??[]),team.assistants,draftRev);
    if(controller?.toggleSource)controller.toggleSource(MENTION,{trigger:'@',position:'leading',query:'',span});
    else setFallback(span);
  }
  async function openSkillMenu(event){
    const wasOpen=event.detail>0&&pressedOpen.current;
    pressedOpen.current=false;
    if(visibleSkillMenu||wasOpen||nativeSkillsOpen(controller)||skillAttempt.current){
      setSkillMenu(null);
      skillAttempt.current?.abort();
      if(nativeSkillsOpen(controller))controller.dismiss();
      return;
    }
    const attempt=new AbortController(),{signal}=attempt;
    skillAttempt.current=attempt;
    try{
      inputActions.focus?.();
      const span=inputActions.captureInsertion();
      if(await bridge.openSkills(controller,span,draft,signal)||signal.aborted)return;
      const skills=await bridge.listSkills(sessionId,signal);
      if(!signal.aborted){setQuery('');setSkillMenu({sessionId,span,skills});}
    }catch(error){if(!signal.aborted)owner.showError(error.message);}
    finally{if(skillAttempt.current===attempt)skillAttempt.current=null;attempt.abort();}
  }
  function insertSkill(name){
    const {span}=skillMenu;
    const separator=span.start&&!/\s/u.test(draft[span.start-1]||' ')?' ':'';
    setSkillMenu(null);
    if(!inputActions.insertText(separator+'/'+name+' ',span))owner.showError('草稿已变化，请重新选择技能。');
    inputActions.focus?.();
  }
  const visibleSkillMenu=skillMenu?.sessionId===sessionId?skillMenu:null;
  const matchingSkills=visibleSkillMenu?.skills.filter(skill=>skillSearchText(skill).includes(query.trim().toLowerCase()))||[];
  function selectCards(){
    try {
      cancelPick.current=picker.start({
        sessionId,projectAssistant:true,maxReferences:Math.max(0,24-owner.references.length),
        excludedReferenceIds:owner.references.map(ref=>ref.sourceId),
        isCurrent:()=>live.current,
        restoreFocus:()=>pickButton.current?.focus({preventScroll:true}),
        stageCards:cards=>latest.current.addReferences(cards),
      });
    }catch(error){owner.showError(error.message);}
  }
  const expanded=Boolean(visibleSkillMenu||nativeSkillsOpen(controller));
  return <div ref={tools} className="wtt-agent-input-tools" aria-label={projectAgentName+'输入工具'}>
    <div className="wtt-agent-input-actions">
      <UiButton ref={skillButton} size="compact" variant="ghost" disabled={locked} aria-label="技能" aria-expanded={expanded}
        onMouseDown={event=>event.preventDefault()} onClick={openSkillMenu}>
        技能 <span aria-hidden="true">{expanded?'⌃':'⌄'}</span>
      </UiButton>
      {visibleSkillMenu&&<CanvasPopover className="wtt-agent-skill-menu" anchorRef={skillButton} initialFocusRef={skillQuery}
        boundary={tools.current?.closest('.wtt-agent-chat')} placement="top-start" role="region" aria-label="选择技能" onDismiss={()=>setSkillMenu(null)}
        onKeyDown={event=>{if(event.key==='Escape'){event.stopPropagation();setSkillMenu(null);skillButton.current?.focus();}}}>
        {!!visibleSkillMenu.skills.length&&<input ref={skillQuery} value={query} aria-label="搜索技能" placeholder="搜索技能" onChange={event=>setQuery(event.target.value)}/>}
        {matchingSkills.map(skill=><UiButton key={skill.name} variant="ghost" disabled={locked} onClick={()=>insertSkill(skill.name)}>{skill.name}</UiButton>)}
        {!matchingSkills.length&&<span ref={visibleSkillMenu.skills.length?undefined:skillQuery} tabIndex={visibleSkillMenu.skills.length?undefined:-1} role="status">
          {visibleSkillMenu.skills.length?'没有匹配的技能':'当前会话没有可选技能'}
        </span>}
      </CanvasPopover>}
      <UiButton ref={pickButton} size="compact" variant="ghost" disabled={!picker||picker.busy||locked||owner.references.length>=24}
        onClick={selectCards}><UiIcon name="folder" size={14}/>画布引用</UiButton>
      {team&&<>
        <UiButton ref={assistantButton} className="wtt-mention-control" variant="ghost" size="compact"
          aria-label="指定助手" aria-expanded={nativeOpen===MENTION||!!fallback} title="只指定本次对话的助手"
          disabled={locked||!projectClaim||team.loading} onMouseDown={e=>e.preventDefault()} onClick={openAssistants}>
          <span>@{prefix?.current?.name||'助手'}</span>
        </UiButton>
        {fallback&&<CanvasPopover anchorRef={assistantButton} placement="top-start" className="wtt-agent-skill-menu"
          role="region" aria-label="指定助手" onDismiss={()=>setFallback(null)} onKeyDown={e=>{if(e.key==='Escape'){e.stopPropagation();setFallback(null);inputActions.focus?.();}}}>
          {team.assistants.map(a=><UiButton key={a.id} variant="ghost" onClick={()=>{
            if(!inputActions.insertText('@'+a.name+' ',fallback))owner.showError('草稿已变化，请重新选择助手。');
            setFallback(null);inputActions.focus?.();
          }}>{a.name} · {a.role}</UiButton>)}
        </CanvasPopover>}
      </>}
    </div>
    {!!owner.references.length&&<details className="wtt-agent-selected">
      <summary>已选 {owner.references.length} 张</summary>
      <ul>{owner.references.map(ref=><li key={ref.requirementId+':'+ref.sourceId}>
        <span title={ref.canvasTitle+' · '+ref.title}>{ref.title}{ref.requirementId!==owner.requirementId&&<small> · {ref.canvasTitle}</small>}</span>
        <UiButton size="compact" variant="ghost" disabled={locked} aria-label={'移除引用 '+ref.title}
          onClick={()=>owner.removeReference(ref)}><UiIcon name="close" size={14}/></UiButton>
      </li>)}</ul>
    </details>}
  </div>;
}
