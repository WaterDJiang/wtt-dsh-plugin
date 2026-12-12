import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {mkdir,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';
import {checkBlankChat} from './project-agent-loop-smoke.mjs';

const prompt='给星空摄影展写一句开场白。';
const feedback='改成一个问句，保留星空。';
const title='星空摄影展开场白';
const separate='另写一份独立的星空摄影展闭幕词。';

// Only the model transport is controlled. The host runs the actual tools, task
// dispatch, file registration and same-card version checks.
export async function smartReply({fixture,text,turn,task,canvas,ended,canRegister,newContexts}){
  if(ended)return {};
  if(turn&&!task&&text.includes(prompt)){
    const raw=[...text.matchAll(/\[工作台发送现场\] (\{[^\n]+\})/gu)].at(-1);
    assert(raw,'小瓦缺少本轮发送现场');
    const snapshot=JSON.parse(raw[1]);
    const writer=snapshot.assistants?.find(item=>item.name==='编剧');
    assert(writer?.role,'自动分工缺少编剧职责');
    newContexts.push({snapshot});
    const next=text.includes(separate);
    if(!next&&text.includes(feedback))return {name:'workbench_project',input:{turnId:snapshot.turnId,action:'revise',data:'{}'}};
    const label=next?'摄影展闭幕词':title;
    const steps=[{title:label,type:'text',instruction:next?separate:prompt,assistantId:writer.id}];
    return {name:'workbench_project',input:{turnId:snapshot.turnId,action:'plan',data:JSON.stringify({title:label,steps})}};
  }
  if(!task||!canvas||!canRegister)return {};
  assert.equal(canvas[1],fixture.id);
  const next=text.includes(separate);
  assert(text.includes('本步由编剧负责')&&(next||text.includes(prompt)),'子任务没有实际收到编剧分工与原始要求');
  const revised=text.includes('本次修订要求：'+feedback);
  const file=path.join('courses',fixture.id,'tasks',task[1],'delivery','开场白.md');
  const line=next?'感谢你和我们一起仰望星空。':revised?'你上一次认真仰望星空，是什么时候？':'欢迎走进这片由镜头珍藏的星空。';
  await writeFile(path.join(fixture.workspace,file),'# '+title+'\n\n'+line+'\n');
  return {name:'course_register_artifacts',input:{taskId:task[1],files:[
    {kind:'text',title:next?'摄影展闭幕词':title,path:file,primary:true,operationId:randomUUID()},
  ]}};
}

export async function checkSmart(page,canvas,api,fixture,agentModel){
  const out=process.env.WTT_SMOKE_ARTIFACTS;
  if(out)await mkdir(out,{recursive:true});
  const panel=canvas.locator('.wtt-agent-float.is-open');
  const input=panel.locator('[contenteditable=true]').last();
  const activity=panel.locator('.wtt-chat-activity');
  const shot=async name=>{if(out)await panel.screenshot({animations:'disabled',path:path.join(out,name+'.png')});};
  const send=async text=>{
    await input.click();
    await page.keyboard.insertText(text);
    await input.press('Enter');
  };
  const wait=async predicate=>{
    const deadline=Date.now()+40000;
    let state;
    do{
      const response=await page.request.post(api.href,{data:{action:'project-agent-state',data:{}}});
      assert(response.ok(),await response.text());
      state=await response.json();
      if(predicate(state))return state;
      if(state.plans.some(p=>p.state==='approval'||p.steps.some(s=>s.state==='blocked')))break;
      await delay(200);
    }while(Date.now()<deadline);
    throw Error('智能创作未到达预期状态 '+JSON.stringify({plans:state.plans,calls:agentModel.calls,chat:await panel.innerText()}));
  };
  const read=async(key,value)=>{
    const url=new URL(api);
    url.searchParams.set(key,value);
    const response=await page.request.get(url.href);
    assert(response.ok(),await response.text());
    return response.json();
  };
  const viewport=()=>canvas.locator('.react-flow__viewport').evaluate(el=>el.style.transform);
  const checkCard=async receipt=>{
    const board=await read('canvas',fixture.id);
    const cards=board.nodes.filter(node=>node.outputCard&&!node.outputCard.legacy);
    assert.equal(cards.length,1,'修订必须沿用原卡');
    const [card]=cards;
    assert.equal(card.outputCard.id,receipt.cardId);
    assert.equal(card.outputCard.latestVersionId,receipt.versionId);
    assert.equal(card.outputCard.versions.length,receipt.number);
    assert.equal(card.sourceHash,receipt.hash);
    assert(!board.edges.some(edge=>edge.target===card.id),'不主动引用时不应连接素材');
    await canvas.locator(`article[data-card-id="${card.id}"] option[value="${receipt.versionId}"]`).waitFor({state:'attached'});
    return card;
  };
  await canvas.getByRole('button',{name:'打开小瓦',exact:true}).click();
  await input.waitFor();
  await checkBlankChat(panel);
  const before=await viewport();
  await send(prompt);
  const first=await wait(state=>!state.running&&state.plans[0]?.state==='done');
  const [{snapshot}]=agentModel.newContexts;
  assert.equal(snapshot.mode,'smart');
  assert.equal(snapshot.assistant,undefined);
  assert.deepEqual(snapshot.sources,[]);
  const initial=first.plans[0];
  assert.equal(initial.id,snapshot.turnId);
  assert.equal(initial.mode,'auto');
  assert.equal(initial.steps.length,1);
  const [step]=initial.steps;
  assert.equal(step.assistantName,'编剧');
  assert.equal(step.modelSelection??null,null);
  assert.deepEqual(step.selectedSkills,[]);
  assert.equal(step.receipts.length,1);
  const [v1]=step.receipts;
  assert.equal(v1.number,1);
  const original=await checkCard(v1);
  const edit=activity.getByRole('button',{name:'继续修改',exact:true});
  await edit.waitFor();
  await panel.locator('.wtt-chat-preview').getByText(/欢迎走进这片/).waitFor();
  await shot('智能分工交付');
  assert.equal(await panel.getByRole('group',{name:'正在修改'}).count(),0);
  await send(feedback);
  const revised=await wait(state=>state.plans.length===2&&state.plans[0].steps[0].state==='awaiting-version');
  assert.equal(agentModel.newContexts[1].snapshot.revisionTarget?.number,1);
  assert.deepEqual(agentModel.newContexts[1].snapshot.sources,[]);
  assert.equal(agentModel.calls.filter(call=>call.action==='revise').length,1);
  assert.equal(revised.sessionId,first.sessionId);
  assert.equal(revised.plans[1].id,initial.id);
  assert.equal(revised.plans[1].state,'done');
  const [next]=revised.plans[0].steps;
  assert.equal(next.assistantId,step.assistantId);
  const task=await read('task',next.taskId);
  assert.equal(task.input.revision.versionId,v1.versionId);
  assert(task.input.instruction.includes(feedback));
  assert.deepEqual(task.input.sources,[]);
  const [v2]=next.receipts;
  assert.equal(v2.number,2);
  assert.equal(v2.cardId,v1.cardId);
  assert.notEqual(v2.hash,v1.hash);
  const updated=await checkCard(v2);
  assert(updated.outputCard.versions.some(v=>v.id===v1.versionId),'修订后应保留 V1');
  assert.deepEqual(updated.position,original.position);
  const confirm=panel.getByRole('button',{name:'确认采用 V2',exact:true});
  await confirm.waitFor();
  await panel.locator('.wtt-chat-preview').getByText(/你上一次认真仰望星空/).waitFor();
  await page.waitForFunction(()=>{
    const panel=document.querySelector('.wtt-agent-float.is-open');
    const decision=panel?.querySelector('.wtt-result-decision'),tools=panel?.querySelector('.wtt-agent-input-tools');
    return decision&&tools&&decision.getBoundingClientRect().bottom<=tools.getBoundingClientRect().top+1;
  },null,{timeout:3000});
  await shot('聊天确认新版');
  await confirm.click();
  await wait(state=>state.plans.length===2&&state.plans.every(p=>p.state==='done'));
  await activity.getByText(/开场白 · V2/u).waitFor();
  assert.equal(await viewport(),before,'交付与修改不能抢走画布视口');
  assert.equal(agentModel.calls.filter(call=>call.action==='plan').length,1);
  assert.deepEqual(agentModel.calls.filter(call=>call.name==='course_register_artifacts').map(call=>call.id),[step.taskId,next.taskId]);
  console.log('PASS 小瓦智能安排编剧，文字单步直接交付，主输入框修改同卡 V2，聊天确认采用，原版本和视口保留');
  await send(separate);
  const fresh=await wait(state=>state.plans.length===3&&state.plans[0].state==='done');
  const [own]=fresh.plans[0].steps[0].receipts;
  assert.notEqual(own.cardId,v1.cardId);
  assert.equal(own.number,1);
  const board=await read('canvas',fixture.id);
  const cards=board.nodes.filter(node=>node.outputCard&&!node.outputCard.legacy);
  assert.equal(cards.length,2);
  assert.equal(cards.find(n=>n.outputCard.id===v1.cardId).outputCard.latestVersionId,v2.versionId);
  assert(!board.edges.some(edge=>cards.some(n=>n.id===edge.target)));
  await panel.locator('.wtt-chat-preview').getByText(/感谢你和我们一起/).waitFor();
  assert.equal(await viewport(),before);
  await shot('同对话独立创作');
  console.log('PASS 同一对话另起创作，前卡 V2 不变，新卡 V1 独立交付，无自动连线');
}
