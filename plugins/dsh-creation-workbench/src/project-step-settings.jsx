import React,{useEffect,useId,useRef,useState} from 'react';
import {DialogBody,DialogFooter,DialogHeader,UiButton} from './ui/controls.jsx';
import {extractSkillNames,removeSkillCommand} from './skill-commands.mjs';
import {skillLabel,skillSearchText} from './skill-presentation.mjs';

export function StepSkills({candidates,selected,onAdd,onRemove,busy}){
  const [query,setQuery]=useState('');
  const term=query.trim().toLowerCase();
  const matching=candidates.filter(item=>skillSearchText(item).includes(term))
    .sort((a,b)=>Number(!!b.favorite)-Number(!!a.favorite));
  return <>
    <input type="search" autoFocus aria-label="搜索技能" placeholder="搜索技能名称或用途"
      value={query} onChange={e=>setQuery(e.target.value)}
      onKeyDown={e=>{if(e.key==='Enter')e.preventDefault();}}/>
    <div className="wtt-step-skill-list" role="group" aria-label="使用技能">
      {matching.map(item=>{
        const checked=selected.includes(item.name);
        return <label key={item.name}>
          <input type="checkbox" checked={checked} disabled={busy||(!checked&&selected.length>=24)}
            aria-label={skillLabel(item)} onChange={()=>checked?onRemove(item.name):onAdd(item.name)}/>
          <span><strong>{skillLabel(item)}</strong>{item.label&&<small> /{item.name}</small>}
            {item.description&&<small title={item.description}>{item.description}</small>}
          </span>
        </label>;
      })}
      {!matching.length&&<small role="status">没有匹配的技能</small>}
    </div>
    {selected.length>=24&&<small role="status">最多选择 24 个技能</small>}
  </>;
}

export function StepSettings({step,plan,act,changeIndex,skillsOnly,catalog,catalogError,catalogLoading,onRefreshSkills,busy,onClose}){
  const ref=useRef(null),titleId=useId();
  const [scopeToken]=useState(plan.scopeToken);
  const [instruction,setInstruction]=useState(step.instruction);
  const [skills,setSkills]=useState(step.selectedSkills||[]);
  const [manual,setManual]=useState(step.confirmVersion);
  const [error,setError]=useState('');
  useEffect(()=>{ref.current?.showModal();},[]);
  async function save(event){
    event.preventDefault();
    const result=await act(plan,step.canRepair?'repair-step':'configure-step',{scopeToken,instruction,selectedSkills:skills,confirmVersion:manual,
      ...(changeIndex===undefined?{stepId:step.id}:{changeId:plan.change.id,changeIndex})});
    if(result===true)onClose();
    else setError(typeof result==='string'?result:'步骤正在更新，请稍后重试');
  }
  const selected=[...new Set([...skills,...extractSkillNames(instruction)])];
  function remove(name){
    setSkills(skills.filter(value=>value!==name));
    setInstruction(removeSkillCommand(instruction,name));
  }
  const candidates=[...new Map((catalog?.skills||[]).map(item=>[item.name,item])).values()];
  const available=candidates.filter(item=>!selected.includes(item.name));
  let placeholder='选择技能…';
  if(catalogLoading)placeholder='正在读取技能…';
  else if(!candidates.length)placeholder=catalogError?'技能读取失败':'暂无可选技能';
  else if(!available.length)placeholder='已全部选中';
  return <dialog ref={ref} aria-labelledby={titleId} className="wtt-dialog wtt-step-settings" onCancel={event=>{event.preventDefault();if(!busy)onClose();}}>
    <form onSubmit={save}>
      <DialogHeader title={skillsOnly?'选择技能':'步骤设置'} titleId={titleId} description={step.title} onClose={onClose} busy={busy}/>
      <DialogBody>
        {!skillsOnly&&<label className="wtt-field"><span>这一步怎么做</span><textarea autoFocus required maxLength={4000} rows={4} value={instruction} onChange={e=>setInstruction(e.target.value)}/></label>}
        {step.executor!=='codex'&&<div className="wtt-field">
          {!!selected.length&&<div className="wtt-selected-skills">
            {selected.map(name=><UiButton size="compact" key={name} disabled={busy} aria-label={'移除技能 '+name} onClick={()=>remove(name)}>{skillLabel(candidates.find(item=>item.name===name)||{name})} ×</UiButton>)}
          </div>}
          {skillsOnly&&candidates.length>0
            ? <StepSkills candidates={candidates} selected={selected} busy={busy||catalogLoading}
                onAdd={name=>setSkills([...skills,name])} onRemove={remove}/>
            : <label>使用技能<select disabled={catalogLoading||!available.length||selected.length>=24} value="" onChange={e=>{if(e.target.value)setSkills([...skills,e.target.value]);}}>
                <option value="">{selected.length>=24?'每步最多选择 24 个技能':placeholder}</option>
                {available.map(item=><option key={item.name} value={item.name}>{skillLabel(item)}</option>)}
              </select></label>}
          {catalogError&&<small role="alert">{catalogError}</small>}
          {!catalogLoading&&(catalogError||!candidates.length)&&<UiButton size="compact" onClick={()=>void onRefreshSkills().catch(()=>{})}>刷新技能列表</UiButton>}
        </div>}
        {skillsOnly&&!instruction.trim()&&<p role="alert">移除后提示词为空，请在「步骤设置」里补充这一步的要求。</p>}
        {!skillsOnly&&<label>成果完成后<select disabled={step.canRepair} value={manual?'manual':'auto'} onChange={e=>setManual(e.target.value==='manual')}>
          <option value="auto">检查通过后自动继续</option><option value="manual">等我确认成果版本</option>
        </select></label>}
        {error&&<p role="alert">{error}</p>}
      </DialogBody>
      <DialogFooter><UiButton disabled={busy} onClick={onClose}>取消</UiButton><UiButton variant="primary" type="submit" disabled={busy||!instruction.trim()}>{step.canRepair?'保存并重试':skillsOnly?'保存技能':'保存步骤'}</UiButton></DialogFooter>
    </form>
  </dialog>;
}
