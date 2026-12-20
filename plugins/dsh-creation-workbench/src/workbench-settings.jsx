import { projectAgentName } from './project-agent-name.mjs';
import React,{useEffect,useId,useRef,useState} from 'react';
import {DialogHeader,UiButton,UiIcon} from './ui/controls.jsx';
import {ProjectMemoryPanel} from './project-agent-memory.jsx';
import './workbench-settings.css';

const sections={tasks:'任务与分工',requirements:'项目记忆',records:'工作记录',connections:'模型与连接'};
const stop=e=>e.stopPropagation();

export function WorkbenchSettings({project,call,mode,modeLabels,onMode,onChanged,onClose,onTeam,onModels,onWeChat,onLocate}){
  const dialog=useRef(null),title=useId();
  const [page,setPage]=useState('tasks'),[prefs,setPrefs]=useState(null),[error,setError]=useState('');
  const [saving,setSaving]=useState(false),[editing,setEditing]=useState(false),[attempt,retry]=useState(0);
  const busy=saving||editing;
  useEffect(()=>{
    const node=dialog.current;
    node.showModal();
    return ()=>node.close();
  },[]);
  useEffect(()=>{
    let live=true;
    setError('');
    call('preferences').then(value=>{if(live)setPrefs(value);},e=>{if(live)setError(e.message);});
    return ()=>{live=false;};
  },[call,attempt]);
  async function change(name,enabled){
    setSaving(true);setError('');
    try{setPrefs(await call('set-preference',{name,enabled}));}
    catch(e){setError(e.message);}
    finally{setSaving(false);}
  }
  const leave=action=>()=>{onClose();action();};
  const toggle=(name,label,description)=><label className="wtt-pref-row">
    <span>{label}<small>{description}</small></span>
    <input className="wtt-pref-switch" type="checkbox" role="switch" aria-label={label} disabled={busy}
      checked={prefs[name]} onChange={e=>change(name,e.target.checked)}/>
  </label>;
  const link=(label,action)=><UiButton variant="ghost" className="wtt-pref-link" onClick={leave(action)} disabled={!action}>
    {label}<UiIcon name="chevronRight" size={16}/>
  </UiButton>;
  const memory=page==='requirements';
  return <dialog ref={dialog} aria-labelledby={title} className="wtt-dialog wtt-workbench-settings"
    onCancel={e=>{e.preventDefault();if(!busy)onClose();}} onKeyDown={stop} onPointerDown={stop} onMouseDown={stop} onWheel={stop} onDoubleClick={stop}>
    <DialogHeader title="工作台设置" titleId={title} description={'当前项目 · '+project.name} onClose={onClose} closeLabel="关闭设置" busy={busy}/>
    <div className="wtt-pref-layout">
      <nav aria-label="设置分类">{Object.entries(sections).map(([key,label])=>
        <UiButton key={key} variant="ghost" aria-pressed={key===page} disabled={busy} onClick={()=>{setPage(key);if(prefs)setError('');}}>{label}</UiButton>)}</nav>
      <section key={page} className="wtt-pref-body" aria-label={sections[page]}>
        {error&&<div role="alert">{error} {!prefs&&<UiButton onClick={()=>retry(v=>v+1)}>重试</UiButton>}</div>}
        {!prefs&&!error&&<div role="status">正在读取设置…</div>}
        {prefs&&page==='tasks'&&<>
          <h3>新任务</h3>
          <label className="wtt-pref-row"><span>默认负责人<small>可以在聊天里 @ 助手，或在计划中逐步指定。</small></span>
            <select className="wtt-assistant-select" aria-label="默认负责人" value={prefs.autoAssign?'auto':'self'} disabled={busy} onChange={e=>change('autoAssign',e.target.value==='auto')}>
              <option value="self">{projectAgentName}自己做</option><option value="auto">{projectAgentName}自动分工</option>
            </select>
          </label>
          <label className="wtt-pref-row"><span>执行方式<small>{mode==='smart'?'简单任务直接做，复杂任务先确认计划。':'用于本机的'+projectAgentName+'对话。'}</small></span>
            <select className="wtt-assistant-select" aria-label="执行方式" value={mode} onChange={e=>onMode(e.target.value)}>
              {Object.entries(modeLabels).map(([key,label])=><option key={key} value={key}>{label}</option>)}
            </select>
          </label>
          <h3>专业助手</h3>
          {link('管理工作台助手和项目分工',onTeam)}
        </>}
        {prefs&&(memory||page==='records')&&<>
          {!editing&&<><h3>{memory?'新任务如何使用记忆':'查找历史'}</h3>
            {memory?<>{toggle('useRequirements','参考项目要求','按本项目和画布的适用范围带入要求。')}
              {toggle('suggestMemory','允许'+projectAgentName+'提出记忆建议','你确认后才会保存为项目要求。')}</>
              :toggle('recallHistory','自动查找工作记录','关闭后仍会记录进度，你可以主动查找。')}</>}
          <ProjectMemoryPanel key={page} section={page} call={call} onChanged={onChanged} onEditing={setEditing}
            onLocate={ref=>{onClose();onLocate(ref);}}/>
          {!editing&&<details className="wtt-pref-path"><summary>查看保存位置</summary>
            <div>{project.path}/.wtt-workbench/memory/{memory?'spec/':'log/'}</div>
            {memory?<small>引用的文件保留在原位置。</small>:<div>{project.path}/.wtt-workbench/memory/plan/</div>}
          </details>}
        </>}
        {page==='connections'&&<><h3>模型与连接</h3>
          {link('模型设置',onModels)}
          {link('用微信找'+projectAgentName,onWeChat)}
        </>}
      </section>
    </div>
  </dialog>;
}
