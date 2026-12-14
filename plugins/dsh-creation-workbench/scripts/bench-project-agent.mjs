import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {parseArgs} from 'node:util';
import {WorkbenchService} from '../src/service.mjs';

// 比较不同版本的项目助手时固定工作台存储、测试数据和序列化方式。
const {values}=parseArgs({options:{module:{type:'string',default:process.cwd()}}});
const {projectAgents}=await import(pathToFileURL(resolve(values.module,'src/project-agent-host.mjs')));

async function measure(read){
  const times=[];
  let body;
  await read();
  for(let i=0;i<12;i++){
    const start=performance.now();
    body=JSON.stringify(await read());
    times.push(performance.now()-start);
  }
  times.sort((a,b)=>a-b);
  return {p50:+((times[5]+times[6])/2).toFixed(4),p95:+times[11].toFixed(4),bytes:Buffer.byteLength(body)};
}

async function benchmark(plans,steps,chars){
  const workspaceRoot=mkdtempSync(join(tmpdir(),'wtt-agent-bench-'));
  const service=new WorkbenchService({workspaceRoot});
  const api=projectAgents({},{records:new Map()},{});
  try{
    const agent=api.get(service);
    const {db}=agent;
    const {id:requirementId}=service.store.createCanvas({title:'性能测试',operationId:randomUUID()});
    db.exec("INSERT INTO pa_session VALUES(1,'session')");
    const turn=db.prepare("INSERT INTO pa_turns VALUES(?, 'session', ?)");
    const plan=db.prepare("INSERT INTO pa_plans VALUES(?, ?, 'plan', 'approval')");
    const step=db.prepare('INSERT INTO pa_steps(id,plan_id,seq,data) VALUES(?,?,?,?)');
    const sources=Array.from({length:5},(_,i)=>({
      cardId:'card-'+i,requirementId,title:'参考资料'+i,hash:'abc',content:'文'.repeat(chars),
    }));
    db.exec('BEGIN');
    for(let i=0;i<plans;i++){
      turn.run('p'+i,JSON.stringify({sessionId:'session',mode:'plan',requirementId,sources:[],text:'编写短片'}));
      plan.run('p'+i,'计划'+i);
      for(let j=1;j<=steps;j++){
        const data={title:'步骤'+j,type:'text',instruction:'整理资料',sources,requirementId,executor:'dsh',deps:[],selectedSkills:[],confirmVersion:false};
        step.run('s'+i+'-'+j,'p'+i,j,JSON.stringify(data));
      }
    }
    db.exec('COMMIT');
    const read=data=>api.api(service,'state',data);
    const view={view:'plans',page:0,reviewPage:0};
    const start=performance.now();
    const first=await read(view);
    JSON.stringify(first);
    const firstMs=+(performance.now()-start).toFixed(4);
    assert.equal(first.plans.length,plans);
    assert(first.plans.every(plan=>plan.steps.length===steps&&plan.steps.every(s=>s.refs.length===5)));
    const repeat={...view,revision:first.revision};
    if(first.revision)assert.equal((await read(repeat)).unchanged,true);
    const context=()=>agent.tool('session','context','p0');
    assert.equal((await context()).plans.length,Math.min(8,plans));
    console.log(JSON.stringify({plans,steps,chars,firstMs,
      full:await measure(()=>read(view)),poll:await measure(()=>read(repeat)),
      context:await measure(context),chat:await measure(()=>read({...view,view:'chat'})),
    }));
    if(process.env.WTT_BENCH_TEMPLATES==='1'){
      const count=plans*5;
      const insert=db.prepare('INSERT INTO pa_templates(id,name,steps) VALUES(?,?,?)');
      const content=JSON.stringify(Array.from({length:steps},(_,i)=>({
        title:'分镜脚本 '+(i+1),instruction:'文'.repeat(Math.min(4000,chars)),
        dependsOn:i?[i]:[],executor:'dsh',confirmVersion:i%3===1,
      })));
      db.exec('BEGIN');
      for(let i=0;i<count;i++)insert.run('t'+i,'短片模板 '+i,content);
      db.exec('COMMIT');
      const list=compact=>api.api(service,'templates',{compact});
      const index=await list(true);
      assert.equal(index.length,count);
      assert.equal(index.filter(item=>item.preview).length,1);
      assert(!JSON.stringify(index).includes('instruction'));
      console.log(JSON.stringify({templates:count,steps,chars:Math.min(4000,chars),
        oldList:await measure(()=>list(false)),index:await measure(()=>list(true)),
        select:await measure(()=>api.api(service,'template',{templateId:'t0',preview:true})),
      }));
    }
  }finally{
    api.close();
    service.close();
    rmSync(workspaceRoot,{recursive:true,force:true});
  }
}

await benchmark(6,3,300);
await benchmark(20,20,12000);
