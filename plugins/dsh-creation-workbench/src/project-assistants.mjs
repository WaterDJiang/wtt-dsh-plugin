import { createHash, randomUUID } from 'node:crypto';
import { existsSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { normalizeModelSelection } from './model-selection.mjs';
import { extractSkillNames } from './skill-commands.mjs';

const initial=[
  ['writer','编剧','故事、文案和分镜脚本','先梳理主题和受众。写分镜时给出可拍的画面和每个镜头的时长。'],
  ['art','美术指导','视觉风格、画面和审片图','统一画面风格与构图，按要求交付可供核对的画面。'],
  ['editor','剪辑师','视频剪辑与成片','依照脚本、时长和已采用的素材版本合成，交付前核对画面、音频和时长。'],
].map(([id,name,role,instruction])=>({id,name,role,instruction,modelSelection:null,selectedSkills:[]}));

function field(value,length,label){
  if(typeof value!=='string'||!value.trim()||value.trim().length>length)throw Error(label+'需要 1–'+length+' 个字');
  return value.trim();
}

function normalize(id,raw){
  const name=field(raw.name,24,'助手名称');
  if(/[\s@\u0000-\u001f\u007f]/u.test(name))throw Error('助手名称不能包含空格或 @');
  const role=field(raw.role,120,'助手职责'),instruction=field(raw.instruction,2000,'助手工作要求');
  const skills=raw.selectedSkills??[];
  if(!Array.isArray(skills)||skills.some(s=>typeof s!=='string'||s.length>128||!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(s)))
    throw Error('请选择有效的技能');
  const selectedSkills=[...new Set([...skills,...extractSkillNames(instruction)])];
  if(selectedSkills.length>24)throw Error('每位助手最多选择 24 个技能');
  return {id,name,role,instruction,modelSelection:normalizeModelSelection(raw.modelSelection),selectedSkills};
}

// Keep settings beside the DSH registry. Opening a chat with the built-in team creates no files.
// Project rows contain only overridden fields. Check and write the revision in the same transaction.
export function projectAssistants(agent,action='assistants',input={}){
  const {assistantFile}=agent.host;
  const write=action!=='assistants';
  const project=createHash('sha256').update(agent.service.workspaceRoot).digest('hex');
  const open=assistantFile&&(write||existsSync(assistantFile));
  if(assistantFile&&write)mkdirSync(path.dirname(assistantFile),{recursive:true});
  const db=open?new DatabaseSync(assistantFile,{readOnly:!write}):assistantFile?null:agent.db;
  let transaction=false;
  try{
    if(write){
      db.exec('BEGIN IMMEDIATE');
      transaction=true;
      db.exec('CREATE TABLE IF NOT EXISTS pa_assistants(scope TEXT PRIMARY KEY, data TEXT NOT NULL)');
    }
    const read=db?.prepare("SELECT 1 FROM sqlite_schema WHERE name='pa_assistants'").get()
      ?db.prepare('SELECT data FROM pa_assistants WHERE scope=?'):null;
    const defaults=JSON.parse(read?.get('workspace')?.data||JSON.stringify(initial));
    const overrides=JSON.parse(read?.get(project)?.data||'{}');
    const revision=()=>createHash('sha256').update(JSON.stringify([defaults,overrides])).digest('hex');
    if(write){
      if(input.revision!==revision())throw Error('助手设置已更新，请重新打开后核对');
      const reset=action==='reset-assistant';
      const scope=reset?'project':input.scope;
      if(!['workspace','project'].includes(scope))throw Error('请选择要保存的范围');
      const raw=input.assistant;
      const id=reset?input.id:raw?.id;
      const index=defaults.findIndex(item=>item.id===id);
      if(index<0&&(scope==='project'||id))throw Error('助手已不存在，请重新选择');
      if(reset)delete overrides[id];
      else{
        if(!raw||typeof raw!=='object')throw Error('请填写助手资料');
        const item=normalize(id||randomUUID(),raw);
        if(scope==='workspace'){
          if(defaults.some(other=>item.name===other.name&&item.id!==other.id))throw Error('助手名称不能重复');
          if(index<0){
            if(defaults.length>=24)throw Error('工作台最多保存 24 位助手');
            defaults.push(item);
          }else defaults[index]=item;
        }else{
          const base=defaults[index];
          if(item.name!==base.name)throw Error('请在工作台默认设置中修改助手名称');
          const patch=Object.fromEntries(Object.entries(item).filter(([k,v])=>JSON.stringify(base[k])!==JSON.stringify(v)));
          if(Object.keys(patch).length)overrides[id]=patch;else delete overrides[id];
        }
      }
      const global=scope==='workspace';
      db.prepare('INSERT INTO pa_assistants VALUES(?,?) ON CONFLICT(scope) DO UPDATE SET data=excluded.data')
        .run(global?'workspace':project,JSON.stringify(global?defaults:overrides));
      db.exec('COMMIT');transaction=false;
    }
    const assistants=defaults.map(a=>({...a,...overrides[a.id],overridden:Boolean(overrides[a.id])}));
    return {defaults,assistants,revision:revision()};
  }catch(error){
    if(transaction)db.exec('ROLLBACK');
    throw error;
  }finally{if(open)db.close();}
}

export function findAssistant(assistants,id){
  const member=assistants.find(a=>a.id===id);
  if(!member)throw Error('指定的助手不可用，请重新选择');
  return member;
}

export function forMessage(assistants,text,assistantId){
  const name=text.trimStart().match(/^@([^\s@]+)(?=\s|$)/u)?.[1];
  const mentioned=name&&assistants.find(a=>a.name===name);
  if(!assistantId)return mentioned;
  if(mentioned&&mentioned.id!==assistantId)throw Error('一次只能指定一位助手');
  return findAssistant(assistants,assistantId);
}

export function roster(assistants){
  return assistants.map(({id,name,role})=>({id,name,role}));
}
