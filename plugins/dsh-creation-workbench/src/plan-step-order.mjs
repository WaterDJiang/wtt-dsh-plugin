// 列表预览不传提示词、模型配置和技能内容。
export function templateSummary({id,name,token,steps}){
  return {id,name,token,preview:steps.map(({title,dependsOn,assistantId,executor,confirmVersion})=>
    ({title,deps:dependsOn,assistantId,executor,confirmVersion}))};
}

// Both the editor preview and the persisted plan use one-based dependency numbers.
export function splicePlanSteps(steps,position,addition){
  const insert=Boolean(addition);
  if(!Number.isInteger(position)||position<1||position>steps.length+Number(insert))throw Error('步骤位置已变化');
  if(insert&&steps.length>=20)throw Error('每个计划最多 20 步');
  if(!insert&&steps.length===1)throw Error('计划至少要保留一步');
  const before=steps.slice(0,position-1);
  const after=steps.slice(insert?position-1:position);
  if(insert)before.push({...addition,deps:position>1?[position-1]:[]});
  for(const [i,step] of after.entries()){
    let deps;
    if(insert){
      deps=step.deps.map(n=>n>=position?n+1:n);
      if(i===0)deps.push(position);
    }else{
      deps=step.deps.flatMap(n=>n===position?steps[position-1].deps:[n>position?n-1:n]);
    }
    before.push({...step,deps:[...new Set(deps)].sort((a,b)=>a-b)});
  }
  return before;
}
