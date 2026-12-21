import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { openStore } from '../src/store.mjs';

test('V3 课件预览无写入，10 题逐字校验，重开不重复登记', async t=>{
  const dir=mkdtempSync(join(tmpdir(),'wtt-exam-handoff-'));
  let invalid=false;
  const ctx={get:key=>({
    agentDefaultModel:{currentSelection:()=>({provider:'fixture',model:'lesson'})},
    llm:{prepareCall:async()=>({config:{},async *stream({messages}){
      const {course,counts}=JSON.parse(messages[0].content[0].text);
      assert.ok(course.every(s=>!Object.hasOwn(s,'original') && !Object.hasOwn(s,'hash')));
      assert.equal(counts.single,10);
      yield {type:'text-delta',text:JSON.stringify(Array.from({length:10},(_,i)=>{
        const row=course[i%course.length];
        return {source:row.key,quote:invalid==='cross'?row.text.replace(/\n/g,' '):invalid?'无依据的引文':row.text,type:'single',stem:'哪项符合要求 '+i,
          topic:'课件',answer:[0],options:['采用','放弃'],explanation:'与课程材料一致'};
      }))};
    }})},
  })[key]};
  let store=openStore(dir,ctx);
  t.after(()=>{store.close();rmSync(dir,{recursive:true,force:true})});
  const {id}=await store.dispatch({action:'create',name:'课程练习'});
  const target=store.bot.projects()[0];
  const state=()=>store.dispatch({action:'state',course:id});
  const source={hash:'b'.repeat(64),versionId:'v3',number:3,title:'课程',projectId:'p',canvasId:'c',cardId:'k'};
  const document={source,pages:[{page:1,title:'项目',text:'目标与边界'},{page:2,title:'交付',text:'范围及权责'}]};
  const args={target,count:10,singleOnly:true,document};
  const signal=new AbortController().signal;
  invalid=true;
  await assert.rejects(store.bot.preview(args,signal),/引文无法定位/);
  invalid=false;
  const questions=await store.bot.preview(args,signal);
  assert.equal((await state()).questions.length,0);
  assert.equal((await state()).docs.length,0);
  invalid='cross';
  const pages=[{page:1,title:'原稿',text:'核对合同原文\n再安排审核'}];
  await assert.rejects(store.bot.preview({...args,document:{source,pages}},signal),/引文无法定位/);
  invalid=false;
  const req={operationId:randomUUID(),source,count:10,singleOnly:true,target,questions};
  assert.throws(()=>store.bot.publish(req,{...document,source:{...source,number:4}}),/版本/);
  assert.throws(()=>store.bot.publish({...req,questions:questions.slice(1)},document),/题数/);
  assert.equal((await state()).docs.length,0);
  const result=store.bot.publish(req,document);
  const loaded=await state();
  assert.equal(loaded.questions.length,10);
  assert.equal(loaded.docs.length,1);
  assert.equal(loaded.papers.length,1);
  for (const q of loaded.questions) {
    assert.equal(q.source.workbench.versionId,'v3');
    const {section}=await store.dispatch({action:'source',course:id,version:q.source.version,index:q.source.index});
    assert.ok(section.text.includes(q.quote));
    assert.match(section.title,/第 [12] 页/);
  }
  store.close();store=openStore(dir,ctx);
  assert.deepEqual(store.bot.receipt(req),result);
  assert.deepEqual(store.bot.publish(req,document),result);
  assert.throws(()=>store.bot.publish({...req,operationId:randomUUID()},document),/重复/);
  await store.dispatch({action:'deleteProject',course:id,name:target.name,archived:false,mode:'keep'});
  await store.dispatch({action:'restoreProject',course:id});
  assert.throws(()=>store.bot.publish(req,document),/已变化/);
  assert.equal((await state()).questions.length,10);
});

test('Agent 新建、改名、归档恢复与旧课程版本失效',async t=>{
 const {examActions}=await import('../src/agent-actions.mjs')
 const dir=mkdtempSync(join(tmpdir(),'wtt-exam-actions-'))
 const store=openStore(dir,{get:()=>null})
 t.after(()=>{store.close();rmSync(dir,{recursive:true,force:true})})
 const api=examActions(store)
 const {id}=await api.invoke('create',{name:'练习'}, {})
 const target=store.bot.projects().find(p=>p.id===id)
 await api.invoke('renameProject',{name:'练习二'},target)
 assert.equal((await api.invoke('state',{},target)).docs.length,0)
 await api.invoke('deleteProject',{name:'练习二',mode:'keep'},target)
 await api.invoke('restoreProject',{archivedId:id},{})
 await assert.rejects(api.invoke('state',{},target),/变化/)
})
