import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import path from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';

export async function checkProjectAgentIdle(page, canvas, api, model) {
  const calls = [];
  const record = request => {
    if (request.method() !== 'POST' || new URL(request.url()).pathname !== api.pathname) return;
    const action = request.postDataJSON()?.action;
    if (action === 'project-agent-state') calls.push(Date.now());
  };
  page.on('request', record);
  const observe = async () => {
    const start = Date.now();
    await sleep(10000);
    return calls.filter(t => t >= start).map(t => t - start);
  };
  try {
    const closedBeforeUse = await observe();
    const launcher = canvas.getByRole('button', { name: '打开小小瓦' });
    const panel = canvas.locator('.wtt-agent-float.is-open');
    const times = [];
    for (let i = 0; i < 8; i++) {
      const start = performance.now();
      await launcher.click();
      const input = panel.locator('[contenteditable=true]').last();
      await input.waitFor();
      times.push(Math.round(performance.now() - start));
      if (i === 7) {
        await input.click(); await input.press('End');
        await page.keyboard.insertText('回忆验收，只查项目记忆'); await input.press('Enter');
        const deadline = Date.now() + 20000;
        while (!model.evidence.length && Date.now() < deadline) await sleep(150);
        assert.ok(model.evidence.length, '只读工具应已返回记忆');
        assert.ok(!model.calls.some(c => c.name === 'course_save_outline'), '只读请求不应派发创作');
      }
      await panel.getByRole('button', { name: '收起小小瓦' }).click();
    }
    const result = await page.evaluate(async url => (await fetch(url, { method: 'POST',
      body: JSON.stringify({ action: 'project-agent-state', data: {} }) })).json(), api.href);
    assert.equal(result.plans.length, 0);
    await sleep(300);
    const closedAfterQuery = await observe();
    assert.equal(closedAfterQuery.length,0,'只读对话结束并收起后不能持续轮询完整状态');
    console.log('AGENT_IDLE ' + JSON.stringify({ closedBeforeUse, closedAfterQuery, openUntilInputVisibleMs: times, plans: result.plans.length }));
  } finally {
    page.off('request', record);
  }
}
export async function checkProjectAgentStop(page,canvas,api,model){
  await canvas.getByRole('button',{name:'打开小小瓦'}).click();
  const panel=canvas.locator('.wtt-agent-float.is-open');
  const input=panel.locator('[contenteditable=true]').last();
  await input.click();await input.press('End');await page.keyboard.insertText('从采访写脚本和分镜');await input.press('Enter');
  await panel.getByRole('button',{name:'任务进度',exact:true}).click();
  await panel.getByRole('button',{name:'确认并开始',exact:true}).click({timeout:26000});
  await panel.getByRole('button',{name:'去卡片回复',exact:true}).waitFor({timeout:20000});
  await panel.getByRole('button',{name:'停止任务',exact:true}).click();
  await panel.locator('.wtt-agent-plan').filter({hasText:'浏览器跨画布委托'})
    .locator(':scope > summary').getByText('已停止',{exact:true}).waitFor({timeout:20000});
  await sleep(2400);
  const live=await page.evaluate(async url=>(await fetch(url,{method:'POST',body:JSON.stringify({action:'project-agent-state',data:{}})})).json(),api.href);
  assert.equal(live.plans[0].state,'stopped');
  assert.equal(live.plans[0].steps[0].state,'stopped');
  assert.equal(live.plans[0].steps[1].taskId,null);
  assert.equal(model.calls.filter(c=>c.name==='course_save_outline').length,0);
  console.log('PASS 原生提问中停止委托，确认原任务已退，后续步骤零派发');
}

export async function checkProjectAgentPages(canvas,api){
  const launcher=canvas.getByRole('button',{name:'打开小小瓦'});
  await launcher.click();
  const panel=canvas.locator('.wtt-agent-float.is-open');
  await panel.getByRole('button',{name:'任务进度',exact:true}).click();
  const search=panel.getByRole('searchbox',{name:'搜索任务名称'});
  const filters=panel.getByRole('group',{name:'筛选任务'});
  const planRows=panel.locator('.wtt-agent-plan');
  await panel.getByText('1 / 6',{exact:true}).waitFor();
  assert.equal(await planRows.count(),20);
  await panel.getByRole('list',{name:'任务步骤'}).waitFor();
  assert.equal(await panel.locator('.wtt-agent-plan-steps').count(),1,'折叠任务应延后挂载');
  await panel.page().waitForResponse(async response=>{
    if(response.request().method()!=='POST'||new URL(response.url()).pathname!==api.pathname)return false;
    const {action,data}=response.request().postDataJSON()??{};
    return action==='project-agent-state'&&data?.view==='plans'&&data.revision&&(await response.json()).unchanged===true;
  },{timeout:12000});
  console.log('PASS 任务未变化时宿主仅返回版本标识');
  const page=panel.page(),measurements=[];
  const switched=view=>page.waitForResponse(response=>{
    const req=response.request();
    if(req.method()!=='POST'||new URL(req.url()).pathname!==api.pathname)return false;
    const {action,data}=req.postDataJSON()??{};
    return action==='project-agent-state'&&data?.view===view;
  });
  for(let i=0;i<8;i++){
    await Promise.all([switched('chat'),panel.getByRole('button',{name:'聊天',exact:true}).click()]);
    const start=performance.now();
    const [response]=await Promise.all([switched('plans'),panel.getByRole('button',{name:'任务进度',exact:true}).click()]);
    await planRows.nth(19).waitFor();
    if(i)measurements.push({ms:Math.round(performance.now()-start),bytes:(await response.body()).length});
  }
  console.log('PLAN_SWITCH '+JSON.stringify(measurements));
  assert(measurements.every(sample=>sample.bytes<256),'任务页未变化时，切回只返回版本标识');
  if(process.env.WTT_SMOKE_ARTIFACTS)await panel.screenshot({path:path.join(process.env.WTT_SMOKE_ARTIFACTS,'任务列表.png')});
  await filters.getByRole('button',{name:'历史'}).click();
  await panel.getByText('还没有历史任务',{exact:true}).waitFor();
  await filters.getByRole('button',{name:'待处理'}).click();
  await search.fill('新增测试文本卡片');
  await panel.getByRole('button',{name:'停止任务'}).waitFor();
  await planRows.filter({hasText:'新增测试文本卡片'}).waitFor();
  assert.equal(await planRows.count(),1);
  if(process.env.WTT_SMOKE_ARTIFACTS)await panel.screenshot({path:path.join(process.env.WTT_SMOKE_ARTIFACTS,'跨页搜索.png')});
  await search.clear();
  await filters.getByRole('button',{name:'全部'}).click();
  for(let page=1;page<6;page++){
    await panel.getByText(page+' / 6',{exact:true}).waitFor();
    await panel.getByRole('button',{name:'下一页'}).click();
  }
  const oldest=panel.locator('.wtt-agent-plan').filter({has:panel.page().locator('summary strong').filter({hasText:'新增测试文本卡片'})});
  await oldest.getByRole('button',{name:'停止任务'}).click();
  await oldest.locator(':scope > summary').getByText('已停止',{exact:true}).waitFor();
  await filters.getByRole('button',{name:'历史'}).click();
  await panel.getByText('历史任务',{exact:true}).waitFor();
  assert.equal(await planRows.count(),1);
  if(!await oldest.evaluate(el=>el.open))await oldest.locator(':scope > summary').press('Enter');
  const step=oldest.getByRole('listitem');
  await step.waitFor();
  assert.equal(await step.count(),1);
  const disclosure=step.locator('.wtt-agent-step-details > summary');
  const title=await oldest.locator(':scope > summary strong').innerText();
  assert.equal(await disclosure.getAttribute('aria-label'),'第 1 步 '+title);
  assert.equal(await step.locator('.wtt-agent-step-status').innerText(),'已停止');
  const viewport=page.viewportSize();
  await page.setViewportSize({width:390,height:844});
  await page.evaluate(()=>{
    document.documentElement.dataset.dsThemeSource='dark';
    document.documentElement.style.colorScheme='dark';
    document.body.setAttribute('data-ds-dark-theme','');
  });
  assert.equal(await panel.evaluate(el=>getComputedStyle(el).colorScheme),'dark');
  assert(await oldest.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
  await disclosure.press('Enter');
  await step.getByText('制作脚本',{exact:true}).waitFor();
  if(process.env.WTT_SMOKE_ARTIFACTS)await oldest.screenshot({path:path.join(process.env.WTT_SMOKE_ARTIFACTS,'同名任务和步骤.png')});
  await page.setViewportSize(viewport);
  await panel.getByRole('button',{name:'收起小小瓦'}).click();
  const badge=launcher.getByText('100',{exact:true});
  await badge.waitFor();
  assert.equal(await launcher.getAttribute('aria-description'),'100 项待确认');
  const box=await launcher.boundingBox(), count=await badge.boundingBox();
  const tools=await canvas.getByRole('toolbar',{name:'白板工具'}).boundingBox();
  assert(box.x>tools.x&&box.x+box.width<tools.x+tools.width&&box.y+box.height<=tools.y+tools.height);
  assert(count.x>box.x&&count.x+count.width>=box.x+box.width&&count.y<box.y);
  console.log('PASS 分页定位并处理第 101 份待办，工具栏 W 按钮显示其余 100 份');
  await launcher.click();
  await panel.locator('[contenteditable=true]').last().waitFor();
  assert.equal(await filters.count(),0,'重新打开小小瓦时默认显示聊天');
  await panel.getByRole('button',{name:'任务进度',exact:true}).click();
  await filters.getByRole('button',{name:'全部'}).click();
  await planRows.first().getByRole('button',{name:'步骤设置'}).click();
  const dialog=page.getByRole('dialog',{name:'步骤设置'});
  const draft=dialog.getByLabel('这一步怎么做');
  await draft.fill('保留尚未保存的提示词');
  const post=async(action,data)=>{
    const response=await page.request.post(api.href,{data:{action:'project-agent-'+action,data}});
    assert(response.ok(),await response.text());
    return response.json();
  };
  const {sessionId,plans:[current]}=await post('state',{view:'plans'});
  const {templateId}=await post('control',{command:'save-template',id:current.id,scopeToken:current.scopeToken,name:'测试并行编辑'});
  await post('control',{command:'use-template',sessionId,templateId,requestId:randomUUID(),
    requirementId:current.steps[0].requirementId,title:'另一入口的新任务',brief:'制作分镜'});
  await planRows.first().locator('summary strong').filter({hasText:'另一入口的新任务'}).waitFor();
  assert.equal(await draft.inputValue(),'保留尚未保存的提示词');
  await dialog.getByRole('button',{name:'取消'}).click();
  assert(await planRows.nth(1).evaluate(el=>el.open),'队首变化不能收起正在查看的计划');
  console.log('PASS 另一入口新增计划后，原任务保持展开且步骤编辑草稿不丢失');
}
