import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

export async function checkBlankChat(panel) {
  const welcome=panel.locator('.wtt-agent-welcome');
  await welcome.getByRole('heading',{name:'今天想创作什么？',exact:true}).waitFor();
  await welcome.getByRole('button',{name:'@编剧',exact:true}).waitFor();
  const dock=panel.locator('.wtt-agent-input-actions');
  for(const name of ['画布引用','指定助手','技能'])await dock.getByRole('button',{name,exact:true}).waitFor();
  assert.equal(await panel.getByRole('button',{name:/^(管理助手|执行方式 · |调整分工|确认并开始)/u}).count(),0);
  assert.equal(await panel.locator('.wtt-agent-selected,.wtt-conversation-work,.wtt-agent-review,.wtt-agent-queue').count(),0,
    '空白话题不沿用引用、分工、授权或任务列表');
  assert.equal(await panel.getByRole('button',{name:'聊天',exact:true}).getAttribute('aria-pressed'),'true');
}

export async function chooseExecutionMode(panel,from,to) {
  const labels={smart:'小小瓦安排',plan:'先规划后执行',step:'逐项确认',auto:'全自动'};
  assert(Object.hasOwn(labels,to),'未知 WTT_AGENT_SMOKE_MODE '+to);
  const more=panel.getByRole('region',{name:'更多操作',exact:true});
  await panel.getByRole('button',{name:'更多',exact:true}).click();
  const choose=more.getByRole('button',{name:'执行方式 · '+labels[from],exact:true});
  await choose.waitFor();
  if(from===to){
    await choose.press('Escape');
  }else{
    await choose.click();
    const option=label=>more.getByRole('menuitemradio',{name:label,exact:true});
    for(const label of Object.values(labels))await option(label).waitFor();
    assert.equal(await option(labels[from]).getAttribute('aria-checked'),'true');
    await option(labels[to]).click();
    await option(labels[to]).waitFor({state:'hidden'});
  }
  await more.waitFor({state:'hidden'});
}

export async function adjustChatPlan(review,stepTitles) {
  const adjust=review.getByRole('button',{name:'调整分工',exact:true});
  await adjust.waitFor({timeout:25000});
  assert.equal(await adjust.getAttribute('aria-expanded'),'false');
  const steps=review.getByRole('list',{name:'计划分工',exact:true}).getByRole('listitem');
  assert.equal(await steps.count(),stepTitles.length);
  for(const [index,title] of stepTitles.entries()){
    const row=steps.nth(index);
    assert((await row.innerText()).includes(title),'简版分工缺少步骤 '+title);
    assert((await row.locator('.wtt-brief-who').innerText()).trim(),'简版分工缺少负责人 '+title);
  }
  assert.equal(await review.getByRole('group',{name:/的模型$/u}).count(),0);
  assert.equal(await review.getByRole('button',{name:/^(步骤设置|选择技能|技能 · |存为模板|调整步骤)/u}).count(),0);
  await review.getByRole('button',{name:'确认并开始',exact:true}).waitFor();
  await adjust.click();
  await review.getByRole('group',{name:stepTitles[0]+'的模型',exact:true}).waitFor();
  await review.getByRole('button',{name:/^(选择技能|技能 · )/u}).first().waitFor();
  for(const name of ['调整步骤','存为模板'])await review.getByRole('button',{name,exact:true}).waitFor();
}

export async function prepareCodexFixture(root) {
  const bin = path.join(root,'bin');
  await mkdir(bin);
  await writeFile(path.join(bin,'codex'),`#!/usr/bin/env node
const assert = require('node:assert/strict');
const args=process.argv.slice(2);
for(const arg of ['shell_tool','never','--ignore-user-config','--ephemeral','read-only','--json','-']) assert(args.includes(arg));
assert(process.cwd().includes('wtt-codex-'));
let input='';
process.stdin.setEncoding('utf8');
process.stdin.on('data',chunk=>input+=chunk);
process.stdin.on('end',()=>{
  const data=JSON.parse(input.split('\\n\\n').at(-1));
  assert.equal(data.sources.length,2);
  assert(data.sources[0].text.includes('评分标准：总分 10'));
  assert(data.sources[1].text.includes('项目与备注'));
  for(const source of data.sources) assert(source.versionId && source.hash && !source.path);
  console.log(JSON.stringify({type:'item.completed',item:{type:'agent_message',text:'# CLI 核验报告\\n\\n已复核 V2 评分标准及 V1 配套表。'}}));
  console.log(JSON.stringify({type:'turn.completed'}));
});
`,{mode:0o700});
  return bin;
}

export async function checkProjectAgentLoop(page,canvas,api,fixture,model) {
  assert.match(await page.title(),/DeepSeek Harness/);
  assert.equal(new URL(page.url()).origin,api.origin);
  const call=async()=>{
    const response=await page.request.post(api.href,{data:{action:'project-agent-state',data:{}}});
    assert(response.ok(),await response.text());
    return response.json();
  };
  const state=async predicate=>{
    const deadline=Date.now()+40000;
    let latest;
    do {
      latest=await call();
      if(predicate(latest))return latest;
      if(latest.plans[0]?.steps.some(step=>['blocked','review-waiting'].includes(step.state)))break;
      await new Promise(resolve=>setTimeout(resolve,250));
    }while(Date.now()<deadline);
    throw Error('成果验收冒烟未到达目标状态：'+JSON.stringify({latest,calls:model.calls,reviews:model.reviews,routes:model.routes}));
  };
  const launcher=canvas.getByRole('button',{name:'打开小小瓦'});
  const material=canvas.locator(`article[data-card-id="${fixture.nodeId}"] .wcc-card-body`);
  const materialComposer=canvas.locator('.wcc-card-composer:visible');
  const materialModel=materialComposer.locator('.wcc-native-model-selection button[aria-haspopup="menu"]');
  const readCardModel=async()=>{
    await material.click({position:{x:30,y:24}});
    await materialModel.locator('[data-model-id]').waitFor();
    assert.equal(await materialComposer.locator('.wtt-agent-input-actions,.wtt-agent-welcome,.wtt-agent-review').count(),0,
      '卡旁创作框不能挂载小小瓦的聊天、助手或计划控件');
    const current=await materialModel.getAttribute('title');
    await materialComposer.getByRole('button',{name:'关闭卡片创作框'}).click();
    return current;
  };
  const originalCardModel=await readCardModel();
  await launcher.click();
  const panel=canvas.locator('.wtt-agent-float.is-open');
  const input=panel.locator('[contenteditable=true]').last();
  await input.waitFor();
  await checkBlankChat(panel);
  await chooseExecutionMode(panel,'smart','smart');
  await input.click();
  await page.keyboard.insertText('请制作两张成果卡，复核评分标准，再由本机 Codex 核对并写出归档摘要。');
  await input.press('Enter');
  const files=process.env.WTT_SMOKE_ARTIFACTS;
  if(files)await mkdir(files,{recursive:true});
  const approval=panel.getByRole('region',{name:'对话授权'});
  await adjustChatPlan(approval,['脚本与配套表','本地 CLI 核验','归档摘要']);
  assert.equal(await panel.locator('.wtt-agent-welcome').count(),0);
  await approval.getByText(/本地 CLI 核验 · .* · Codex/u).click();
  await approval.getByText('执行者 · Codex CLI',{exact:true}).waitFor();
  const pendingPlan=(await call()).plans[0];
  assert.equal(pendingPlan.mode,'plan','默认安排下，跨画布多步骤任务须先确认计划');
  assert(pendingPlan.steps.every(step=>!step.taskId));
  assert.equal(await approval.getByRole('group',{name:'本地 CLI 核验的模型'}).count(),0);
  if(files)await panel.screenshot({path:path.join(files,'cw127-plan.png')});

  const firstModel={provider:'deepseek-official',model:model.routes[0].pro,reasoningEffort:'max'};
  const lastModel={provider:'deepseek-official',model:model.routes[0].flash,reasoningEffort:'off'};
  const nativeTrigger=(surface,step)=>surface.getByRole('group',{name:step+'的模型'})
    .locator('.wcc-native-model-selection button[aria-haspopup="menu"]');
  const nativeMenu=page.getByRole('menu',{name:/^(模型与推理等级|Model and reasoning effort)$/u});
  async function pickModel(trigger,selection,effortLabel,screenshot) {
    await trigger.click();
    await nativeMenu.getByRole('menuitem',{name:/^(模型|Model)\s/u}).click();
    const option=page.getByRole('menuitemradio').filter({has:page.locator(`[data-model-id="${selection.model}"]`)});
    if(screenshot&&files) {
      const box=await option.boundingBox(), viewport=page.viewportSize();
      assert(box&&box.x>=0&&box.x+box.width<=viewport.width&&box.y>=0&&box.y+box.height<=viewport.height);
      await page.screenshot({path:path.join(files,screenshot)});
    }
    await option.click();
    await trigger.locator(`[data-model-id="${selection.model}"]`).waitFor();
    await trigger.click();
    await nativeMenu.getByRole('menuitem',{name:/^(推理等级|Reasoning effort)\s/u}).click();
    await nativeMenu.getByRole('menuitemradio',{name:effortLabel}).click();
    await nativeMenu.waitFor({state:'hidden'});
  }
  const collapse=panel.getByRole('button',{name:'收起小小瓦'});
  const chatTab=panel.getByRole('button',{name:'聊天',exact:true});
  const plansTab=panel.getByRole('button',{name:'任务进度',exact:true});
  await pickModel(nativeTrigger(approval,'脚本与配套表'),firstModel,/^(Max|最高|最大)$/iu,'cw132-model-menu.png');
  await state(value=>value.plans[0]?.steps[0].modelSelection?.reasoningEffort===firstModel.reasoningEffort);
  await plansTab.click();
  const plans=panel.getByRole('region',{name:'项目任务进度'});
  const viewport=page.viewportSize();
  const nativeSidebar=page.getByRole('button',{name:/^(收起侧边栏|Collapse sidebar)$/u});
  if(await nativeSidebar.isVisible())await nativeSidebar.click();
  await page.setViewportSize({width:390,height:750});
  await plans.locator('.wtt-agent-step-details > summary').filter({hasText:'归档摘要'}).click();
  await plans.getByRole('button',{name:'恢复默认模型',exact:true}).click();
  await state(value=>value.plans[0]?.steps[2].modelSelection===null);
  await plans.locator('.wtt-agent-step-details > summary').filter({hasText:'归档摘要'}).click();
  const lastTrigger=nativeTrigger(plans,'归档摘要');
  const modelBounds=await lastTrigger.evaluate(button=>{
    const list=button.closest('.wtt-agent-queue'), row=button.closest('.wtt-agent-step');
    return {width:list.clientWidth,scrollWidth:list.scrollWidth,modelRight:button.getBoundingClientRect().right,rowRight:row.getBoundingClientRect().right};
  });
  assert(modelBounds.scrollWidth<=modelBounds.width+1&&modelBounds.modelRight<=modelBounds.rowRight+1,
    '窄窗口的每个模型按钮须留在当前节点内：'+JSON.stringify(modelBounds));
  await lastTrigger.click();
  await nativeMenu.waitFor();
  await page.keyboard.press('Escape');
  await nativeMenu.waitFor({state:'hidden'});
  assert(await lastTrigger.evaluate(button=>document.activeElement===button),'Esc 后焦点应回到当前节点的模型按钮');
  await pickModel(lastTrigger,lastModel,/^(Off|关闭)$/iu,'cw132-model-menu-narrow.png');
  await state(value=>value.plans[0]?.steps[2].modelSelection?.reasoningEffort===lastModel.reasoningEffort);
  await page.setViewportSize(viewport);
  await chatTab.click();
  await collapse.click();
  assert.equal(await readCardModel(),originalCardModel);
  await launcher.click();
  await adjustChatPlan(approval,['脚本与配套表','本地 CLI 核验','归档摘要']);
  await nativeTrigger(approval,'脚本与配套表').locator(`[data-model-id="${firstModel.model}"]`).waitFor();
  await nativeTrigger(approval,'归档摘要').locator(`[data-model-id="${lastModel.model}"]`).waitFor();
  const saved=(await call()).plans[0];
  assert.deepEqual(saved.steps.filter(step=>step.executor==='dsh').map(step=>step.modelSelection),[firstModel,lastModel]);
  assert(saved.steps.every(step=>!step.taskId));
  if(files)await panel.screenshot({path:path.join(files,'cw132-plan-selected.png')});
  await approval.getByRole('button',{name:'确认并开始'}).click();
  await collapse.click();
  await panel.waitFor({state:'hidden'});
  const pending=await state(value=>value.plans[0]?.steps[0].state==='checking'&&model.reviews.length===1);
  const [initial,unchanged]=pending.plans[0].steps[0].receipts;
  assert.equal(initial.number,1);
  assert.equal(unchanged.number,1);
  assert.equal(pending.plans[0].steps[1].taskId,null);
  await launcher.click();
  await panel.getByRole('button',{name:'任务进度',exact:true}).click();
  await panel.getByText('待验收',{exact:true}).first().waitFor();
  await panel.getByRole('button',{name:'查看'+unchanged.title+' · V1',exact:true}).waitFor();
  if(files)await panel.screenshot({path:path.join(files,'cw127-review.png')});
  await collapse.click();
  model.releaseReview();
  const completed=await state(value=>value.plans[0]?.state==='done');
  assert.equal(completed.sessionId,pending.sessionId);
  const [first,report,archive]=completed.plans[0].steps;
  assert.equal(first.revisionCount,1);
  assert.equal(first.receipts[0].number,2);
  assert.equal(first.receipts[0].cardId,initial.cardId);
  assert.deepEqual(first.receipts[1],unchanged);
  assert.equal(model.reviews.length,2);
  assert.deepEqual(model.reviews.map(result=>result.model),[model.routes[0].default,model.routes[0].default]);
  assert.deepEqual(model.calls.filter(call=>call.name==='course_register_artifacts').map(({model,effort})=>[model,effort]),
    [firstModel,firstModel,lastModel].map(selection=>[selection.model,selection.reasoningEffort]));
  const taskUrl=new URL(api.href);
  for(const [step,selection] of [[first,firstModel],[archive,lastModel]]) {
    taskUrl.searchParams.set('task',step.taskId);
    const task=await (await page.request.get(taskUrl.href)).json();
    assert.deepEqual(task.input.modelSelection,selection);
  }
  taskUrl.searchParams.set('task',report.taskId);
  const task=await (await page.request.get(taskUrl.href)).json();
  assert.deepEqual(task.input.sources.map(({versionId,hash})=>({versionId,hash})),first.receipts.map(({versionId,hash})=>({versionId,hash})));
  assert.equal(report.receipt.number,1);
  assert.equal(archive.receipt.number,1);
  const checkCards=async()=>{
    for(const [id,expected] of [[fixture.id,[report.receipt]],[fixture.other,[...first.receipts,archive.receipt]]]){
      const url=new URL(api);
      url.searchParams.set('canvas',id);
      const result=await page.request.get(url.href);
      assert(result.ok(),await result.text());
      const board=await result.json();
      const outputs=board.nodes.filter(n=>n.outputCard&&!n.outputCard.legacy);
      assert.deepEqual(outputs.map(n=>n.outputCard.id).sort(),expected.map(r=>r.cardId).sort(),'每张成果卡只在其指定画布出现一次');
      for(const receipt of expected){
        const node=outputs.find(n=>n.outputCard.id===receipt.cardId);
        assert.equal(node.outputCard.latestVersionId,receipt.versionId);
        assert.equal(node.sourceHash,receipt.hash);
      }
    }
  };
  await checkCards();
  assert.equal(await page.getByRole('combobox',{name:'当前画布',exact:true}).inputValue(),fixture.id,'后台出卡不自动切换画布');
  await launcher.click();
  await panel.getByRole('button',{name:'任务进度',exact:true}).click();
  const summary=panel.getByText('成果验收委托',{exact:true});
  const link=panel.getByRole('button',{name:'查看'+first.receipts[0].title+' · V2',exact:true});
  await summary.waitFor();
  if(!await link.isVisible())await summary.click();
  await link.waitFor();
  if(files)await panel.screenshot({path:path.join(files,'cw127-completed.png')});
  const receipt=first.receipts[0];
  const [preview]=await Promise.all([page.waitForResponse(response=>{
    const {pathname,searchParams}=new URL(response.url());
    return pathname===api.pathname&&searchParams.get('requirementId')===fixture.other&&
      (searchParams.get('outputCard')===receipt.cardId||searchParams.get('outputPending')===receipt.cardId);
  }),link.click()]);
  assert.equal(new URL(preview.url()).searchParams.get('cardVersion'),receipt.versionId,'查看成果要打开指定版本');
  assert(preview.ok(),await preview.text());
  const {card,version}=await preview.json();
  assert.equal(version.id,receipt.versionId);
  const selected=canvas.locator(`article.is-selected[data-card-id="${card.nodeId}"] select.wtt-version-select`);
  assert.equal(await selected.inputValue(),receipt.versionId);
  await panel.waitFor({state:'hidden'});
  const selector=page.getByRole('combobox',{name:'当前画布',exact:true});
  await page.waitForFunction(id=>document.querySelector('select[aria-label="当前画布"]')?.value===id,fixture.other);
  assert.equal(await selector.inputValue(),fixture.other);
  assert.match(await launcher.getAttribute('title'),/返回任务/u);
  assert(await launcher.locator('.wtt-agent-return').isVisible());
  await launcher.click();
  await link.waitFor();
  assert.equal(await panel.getByRole('button',{name:'任务进度',exact:true}).getAttribute('aria-pressed'),'true');
  if(await nativeSidebar.isVisible())await nativeSidebar.click();
  await page.setViewportSize({width:440,height:680});
  await page.waitForFunction(()=>{
    const assistant=document.querySelector('.wtt-agent-float.is-open');
    const heading=assistant?.querySelector('h2,h3');
    if(!heading)return false;
    const box=assistant.getBoundingClientRect(),label=heading.getBoundingClientRect();
    return box.width>280&&box.width<440&&box.left>=0&&box.right<=440&&assistant.contains(document.elementFromPoint(label.left+8,label.top+6));
  });
  if(files)await page.screenshot({path:path.join(files,'cw127-return-narrow.png')});
  const reportStep=panel.locator('.wtt-agent-step').filter({hasText:'本地 CLI 核验'});
  await reportStep.getByRole('button',{name:'定位卡片',exact:true}).click();
  await panel.waitFor({state:'hidden'});
  await page.waitForFunction(({id,version})=>{
    const target=document.querySelector('article.is-selected select.wtt-version-select');
    if(!target||target.value!==version||document.querySelector('select[aria-label="当前画布"]')?.value!==id)return false;
    const rect=target.closest('article').getBoundingClientRect(),area=target.closest('.react-flow').getBoundingClientRect();
    const tools=target.closest('.wtt-course-canvas').querySelector('.wcc-studio-tools').getBoundingClientRect();
    return rect.left>=Math.max(area.left,tools.right)-1&&rect.right<=area.right+1&&rect.top>=area.top-1&&rect.bottom<=area.bottom+1;
  },{id:fixture.id,version:report.receipt.versionId});
  assert.equal(await canvas.locator('.wcc-card-composer:visible').count(),0);
  if(files)await page.screenshot({path:path.join(files,'窄屏跨画布定位.png')});
  await launcher.click();
  await chatTab.click();
  await panel.getByRole('button',{name:'新建对话',exact:true}).click();
  const fresh=await state(value=>value.sessionId!==completed.sessionId);
  assert(fresh.sessionId);
  await input.waitFor();
  await panel.getByRole('button',{name:'画布引用',exact:true}).waitFor();
  await checkBlankChat(panel);
  const selectedRefs=panel.locator('.wtt-agent-selected');
  if(files)await panel.screenshot({path:path.join(files,'定位后新建对话.png')});
  assert.equal(await selectedRefs.count(),0,'定位过的成果不能自动成为新对话引用');
  await collapse.click();
  await launcher.click();
  await panel.getByRole('button',{name:'画布引用',exact:true}).waitFor();
  assert.equal(await selectedRefs.count(),0,'重开不能从画布选区恢复旧引用');
  await input.click();
  await page.keyboard.insertText('默认模型探针');
  const sent=page.waitForRequest(r=>r.url()===api.href&&r.method()==='POST'&&r.postDataJSON()?.action==='project-agent-turn');
  await input.press('Enter');
  const turn=(await sent).postDataJSON().data;
  assert.equal(turn.sessionId,fresh.sessionId);
  assert.deepEqual(turn.refs,[]);
  await panel.getByText('已核对工作台回执。',{exact:true}).waitFor();
  assert.deepEqual(model.defaultProbes,[model.routes[0].default]);
  await checkCards();
  assert.equal(await panel.locator('.wtt-chat-activity').getByRole('button',{name:/定位卡片/}).count(),0,'新会话不能带入旧会话的成果定位');
  console.log('PASS 两个画布合计四份成果，单步两卡独立、修订不重复，普通问答不增加卡片');
  console.log('PASS 原生菜单逐节点保存模型及推理等级，窄窗选择、恢复默认和焦点通过');
  console.log('PASS 精确派发两种模型、同卡修订沿用、Codex 报告、跨画布返回及普通卡片与新对话模型独立');

  // 主动选回旧成果，再从项目笔记开始另一段创作。旧画布仍保留选择。
  await panel.getByRole('button',{name:'画布引用',exact:true}).click();
  await canvas.locator('article.is-selected .wcc-reference-pick-card').click();
  await canvas.getByRole('region',{name:'选择画布引用'}).getByRole('button',{name:'完成',exact:true}).click();
  await selectedRefs.getByText('已选 1 张',{exact:true}).waitFor();
  await panel.getByRole('button',{name:'更多',exact:true}).click();
  await panel.getByRole('button',{name:'项目笔记',exact:true}).click();
  await panel.getByRole('button',{name:'带上项目笔记开始聊天'}).click();
  await state(value=>value.sessionId!==fresh.sessionId);
  await panel.getByRole('button',{name:'画布引用',exact:true}).waitFor();
  await checkBlankChat(panel);
  assert.equal(await selectedRefs.count(),0);
  await input.click();
  await page.keyboard.insertText('写一张独立的春日贺卡');
  const offset=model.newContexts.length;
  await input.press('Enter');
  const done=await state(v=>{
    const id=model.newContexts[offset]?.snapshot.turnId;
    const greeting=v.plans.find(plan=>plan.id===id);
    if(!greeting)return false;
    assert.equal(greeting.mode,'auto','没有技能、付费操作或审核要求的单步文字应直接执行');
    return greeting.state==='done';
  });
  const {snapshot}=model.newContexts[offset];
  assert.equal(snapshot.canvas.id,fixture.id);
  assert.deepEqual(snapshot.sources,[]);
  const greeting=done.plans.find(p=>p.id===snapshot.turnId);
  assert.equal(greeting.steps.length,1);
  const [step]=greeting.steps;
  assert.deepEqual(step.refs,[]);
  taskUrl.searchParams.set('task',step.taskId);
  const independent=await (await page.request.get(taskUrl.href)).json();
  assert.deepEqual(independent.input.sources,[]);
  const url=new URL(api);
  url.searchParams.set('canvas',fixture.id);
  const board=await (await page.request.get(url.href)).json();
  const cardNode=board.nodes.find(n=>n.outputCard?.id===step.receipt.cardId);
  assert(cardNode&&cardNode.outputCard.id!==report.receipt.cardId);
  assert.equal(cardNode.outputCard.versions.length,1);
  assert.deepEqual(cardNode.sourceCardIds??[],[]);
  assert(!board.edges.some(e=>e.target===cardNode.id),'独立成果不应和之前的卡片连线');
  assert(board.nodes.some(n=>n.outputCard?.id===report.receipt.cardId&&n.outputCard.latestVersionId===report.receipt.versionId));
  console.log('PASS 小小瓦安排下多步先确认，安全的单步文字无需再次确认即可交付');
  console.log('PASS 定位旧卡、新建对话、收起重开均无隐式引用，显式选卡后从笔记新建，独立成果无来源、无连线');
}
