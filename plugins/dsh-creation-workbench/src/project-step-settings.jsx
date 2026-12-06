import React,{useEffect,useId,useRef,useState} from 'react';
import {DialogBody,DialogFooter,DialogHeader,UiButton} from './ui/controls.jsx';
import {extractSkillNames,removeSkillCommand} from './skill-commands.mjs';
import {skillLabel} from './skill-presentation.mjs';

export function StepSettings({step,plan,act,changeIndex,catalog,catalogError,busy,onClose}){
  const ref=useRef(null),titleId=useId();
  const [scopeToken]=useState(plan.scopeToken);
  const [instruction,setInstruction]=useState(step.instruction);
  const [skills,setSkills]=useState(step.selectedSkills||[]);
  const [manual,setManual]=useState(step.confirmVersion);
  const [error,setError]=useState('');
  useEffect(()=>{ref.current?.showModal();},[]);
  async function save(event){
    event.preventDefault();
    const result=await act(plan,'configure-step',{scopeToken,instruction,selectedSkills:skills,confirmVersion:manual,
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
  return <dialog ref={ref} aria-labelledby={titleId} className="wtt-dialog wtt-step-settings" onCancel={event=>{event.preventDefault();if(!busy)onClose();}}>
    <form onSubmit={save}>
      <DialogHeader title="步骤设置" titleId={titleId} description={step.title} onClose={onClose} busy={busy}/>
      <DialogBody>
        <label className="wtt-field"><span>这一步怎么做</span><textarea autoFocus required maxLength={4000} rows={4} value={instruction} onChange={e=>setInstruction(e.target.value)}/></label>
        {step.executor!=='codex'&&<div className="wtt-field"><label>使用技能<select value="" onChange={e=>{if(e.target.value)setSkills([...skills,e.target.value]);}}>
          <option value="">{candidates.length?'选择技能…':'暂无可选技能'}</option>
          {candidates.filter(item=>!selected.includes(item.name)).map(item=><option key={item.name} value={item.name}>{skillLabel(item)}</option>)}
        </select></label>
          {selected.map(name=><UiButton size="compact" key={name} aria-label={'移除技能 '+name} onClick={()=>remove(name)}>{name} ×</UiButton>)}
          {catalogError&&<small role="alert">{catalogError}</small>}
        </div>}
        <label>成果完成后<select value={manual?'manual':'auto'} onChange={e=>setManual(e.target.value==='manual')}>
          <option value="auto">检查通过后自动继续</option><option value="manual">等我确认成果版本</option>
        </select></label>
        {error&&<p role="alert">{error}</p>}
      </DialogBody>
      <DialogFooter><UiButton disabled={busy} onClick={onClose}>取消</UiButton><UiButton variant="primary" type="submit" disabled={busy||!instruction.trim()}>保存步骤</UiButton></DialogFooter>
    </form>
  </dialog>;
}
