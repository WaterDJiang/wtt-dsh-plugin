import React,{useEffect,useRef,useState} from 'react';
import {UiButton} from './ui/controls.jsx';

const blank={name:'',scope:'项目',body:'',revision:null};
export function ProjectMemoryPanel({call,suggestions,onChanged,onLocate,section='all',onEditing}){
  const [query,setQuery]=useState(''),[data,setData]=useState(null),[draft,setDraft]=useState(null),[conflict,setConflict]=useState(null),[error,setError]=useState(''),[revision,refresh]=useState(0),[saving,setSaving]=useState(false);
  const [removing,setRemoving]=useState(false);
  const records=section!=='requirements',requirements=section!=='records';
  const scopeName=scope=>data?.canvases?.find(c=>c.id===scope)?.title||scope;
  const latest=useRef(0);
  useEffect(()=>{
    let live=true; const id=++latest.current;
    const t=setTimeout(()=>{call(section==='all'?'memory':section,{query}).then(r=>{if(live&&id===latest.current){setData(r);setError('');}}).catch(e=>{if(live)setError(e.message);});},query?170:0);
    return ()=>{live=false;clearTimeout(t);};
  },[query,revision,call,section]);
  function edit(item){
    setRemoving(false);onEditing?.(true);
    setDraft({...blank,...item,baseBody:item.body||''});setConflict(null);setError('');
  }
  function finish(){
    setDraft(null);setConflict(null);setError('');onEditing?.(false);
  }
  function changed(){refresh(v=>v+1);onChanged();}
  async function save(remove=false){
    setSaving(true);
    try{
      const r=draft.binding?await call('bind-document',draft):await call('save',{name:draft.name,scope:draft.scope,body:remove?'':draft.body,baseRevision:draft.revision,suggestionId:draft.suggestionId});
      if(r.conflict){setRemoving(false);setConflict(r.current);return;}
      finish();changed();
    }catch(e){setError(e.message);}finally{setSaving(false);}
  }
  if(draft)return <div className="wtt-agent-memory wtt-ui-form">
    <label>要求名称<input value={draft.name} disabled={!!draft.id} maxLength={80} onChange={e=>setDraft({...draft,name:e.target.value})}/></label>
    <label>适用范围{data?.canvases?<select disabled={!!draft.id} value={draft.scope} onChange={e=>setDraft({...draft,scope:e.target.value})}>
      <option value="项目">整个项目</option>
      {data.canvases.map(c=><option key={c.id} value={c.id}>画布 · {c.title}</option>)}
      {draft.scope!=='项目'&&!data.canvases.some(c=>c.id===draft.scope)&&<option>{draft.scope}</option>}
    </select>:<input value={draft.scope} disabled={!!draft.id} maxLength={120} onChange={e=>setDraft({...draft,scope:e.target.value})}/>}</label>
    {draft.relative&&<small>原文 · {draft.document||'.wtt-workbench/memory/'+draft.relative}</small>}
    {draft.binding?<label>项目里的 Markdown 文件路径<input placeholder="资料/画幅.md" value={draft.document||''} onChange={e=>setDraft({...draft,document:e.target.value})}/></label>:<label>具体要求<textarea autoFocus value={draft.body} maxLength={4000} rows={6} onChange={e=>setDraft({...draft,body:e.target.value})}/></label>}
    {conflict&&<div role="alert"><strong>原文已被修改</strong><details><summary>打开编辑时的原文</summary><pre>{draft.baseBody}</pre></details><pre>{conflict.body||'原文已移除'}</pre>
      <UiButton onClick={()=>edit(conflict)}>载入当前原文</UiButton><UiButton onClick={()=>{setDraft({...draft,revision:conflict.revision,baseBody:conflict.body});setConflict(null);}}>保留草稿继续编辑</UiButton></div>}
    {error&&<p role="alert">{error}</p>}
    {removing?<div role="alert">
      <p>{draft.document?'解除引用后，原文件仍保留在项目中。':'移除这条要求及其记忆文件？'}</p>
      <div className="wtt-memory-actions">
        <UiButton disabled={saving} onClick={()=>setRemoving(false)}>返回</UiButton>
        <UiButton variant="danger" disabled={saving} onClick={()=>save(true)}>{draft.document?'确认解除引用':'确认移除'}</UiButton>
      </div>
    </div>:<div className="wtt-memory-actions">
      {(draft.revision||draft.id)&&<UiButton variant="danger-ghost" disabled={saving||!!conflict} onClick={()=>setRemoving(true)}>{draft.document?'解除引用':'移除要求'}</UiButton>}
      <UiButton disabled={saving} onClick={finish}>取消</UiButton>
      <UiButton variant="primary" disabled={saving||!!conflict||!draft.name.trim()||!(draft.binding?draft.document?.trim():draft.body.trim())} onClick={()=>save()}>{draft.binding?'引用项目文件':draft.document?'保存到原文件':'保存要求'}</UiButton>
    </div>}
  </div>;
  return <div className="wtt-agent-memory wtt-ui-form">
    {error&&<p role="alert">{error}</p>}
    {requirements&&<>
    <div className="wtt-agent-section"><strong>项目要求</strong><UiButton size="compact" onClick={()=>edit(blank)}>添加要求</UiButton><UiButton size="compact" onClick={()=>edit({...blank,binding:true})}>引用项目文件</UiButton></div>
    {section==='requirements'&&data?.settings.length===0&&<small>还没有项目要求</small>}
    {data?.settings.map(item=><UiButton key={item.id} className="wtt-pref-entry" onClick={()=>edit(item)}>
      {item.name} · {scopeName(item.scope)}
      {section==='requirements'&&<small>{item.missing?'找不到原文件':item.body.slice(0,120)}</small>}
    </UiButton>)}
    {(suggestions||data?.suggestions)?.map(s=><div key={s.id}><strong>{s.name}</strong><pre>{s.body}</pre><UiButton onClick={()=>edit({...s,id:undefined,...data?.settings.find(x=>x.name===s.name&&x.scope===s.scope),body:s.body,suggestionId:s.id})}>查看建议</UiButton>
    <UiButton onClick={()=>call('dismiss',{id:s.id}).then(changed).catch(e=>setError(e.message))}>忽略</UiButton></div>)}
    </>}
    {records&&<>
    <label>搜索工作记录<input type="search" value={query} placeholder="关键词、卡片或版本" onChange={e=>setQuery(e.target.value)}/></label>
    {data&&!data.hits.length&&<p>{query?'没有找到相关记录':'还没有工作记录'}</p>}
    {data?.hits.map(h=><details key={h.id}><summary>{h.day} · {h.title}
      {section==='records'&&<small>{h.kind} · {h.body.slice(0,80)}</small>}</summary><pre>{h.body}</pre><small>{h.relative}</small>
      {h.evidence.cardId&&h.evidence.versionId&&<UiButton onClick={()=>onLocate(h.evidence)}>定位成果</UiButton>}</details>)}
    <UiButton size="compact" onClick={()=>call('memory',{query,rebuild:true}).then(setData).catch(e=>setError(e.message))}>重新整理搜索记录</UiButton>
    </>}
  </div>;
}
