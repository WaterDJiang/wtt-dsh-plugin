import assert from 'node:assert/strict';
import {execFile} from 'node:child_process';
import {createHash,randomUUID} from 'node:crypto';
import {copyFile,mkdir,readFile,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {setTimeout as delay} from 'node:timers/promises';
import {promisify} from 'node:util';

const run=promisify(execFile);
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
const shots=['写下一个想法','把故事拆成四个镜头','选定这一版画面','把想法，直接做成作品'];
const skillName='wtt-qa-layout';
const inChat=process.env.WTT_AGENT_CHAT_ONLY==='1';
const natural=inChat&&process.env.WTT_AGENT_NATURAL==='1';
const feedback='把镜头编号和装饰色改成薄荷绿，保留四帧顺序。';
const revisionGate=Promise.withResolvers();
const renderGate=Promise.withResolvers();
const renders=[];
const steps=[
  {title:'写剧本和分镜',type:'text',instruction:'为介绍短片写四个镜头'},
  {title:'生成四帧审片图',assistantId:'art',type:'image',instruction:'按分镜生成四帧拼图',dependsOn:[1],acceptance:{criteria:['画幅 16:9，片名清晰'],minCards:1}},
  {title:'渲染介绍短片',assistantId:'editor',type:'video',instruction:'按采用的审片图逐镜输出 MP4',dependsOn:[2]},
];

function taskInput(workspace,id){
  const db=new DatabaseSync(path.join(workspace,'.wtt-workbench/workbench.sqlite'),{readOnly:true});
  try{return JSON.parse(db.prepare('SELECT input_json FROM course_tasks WHERE id=?').get(id).input_json);}
  finally{db.close();}
}

function renderTasks(workspace){
  const db=new DatabaseSync(path.join(workspace,'.wtt-workbench/workbench.sqlite'),{readOnly:true});
  try{return db.prepare("SELECT id FROM course_tasks WHERE json_extract(input_json,'$.outputType')='video'").all().map(row=>row.id);}
  finally{db.close();}
}

export async function filmReply({workspace,text,turn,task,canvas,ended}){
  if(ended)return {};
  if(natural&&!task&&text.includes(feedback)&&text.lastIndexOf('[工作台发送现场]')>text.lastIndexOf('[工作台成果验收]')){
    const raw=[...text.matchAll(/\[工作台发送现场\] (\{[^\n]+\})/gu)].at(-1);
    const snapshot=JSON.parse(raw[1]);
    assert.equal(snapshot.revisionTarget?.number,2);
    assert.deepEqual(snapshot.sources,[]);
    return {name:'workbench_project',input:{action:'revise',turnId:snapshot.turnId}};
  }
  const review=text.match(/\[工作台成果验收\] (\{[^\n]+\})/gu)?.at(-1);
  if(review){
    const details=JSON.parse(review.slice(review.indexOf('{'))),card=details.artifacts[0];
    const revise=card.number===1;
    return {name:'workbench_project_review',input:{reviewId:details.reviewId,decision:revise?'revise':'accept',
      reason:revise?'在第二版调整主色并统一镜头编号':'四帧已齐，提交给用户审片',
      ...(revise?{data:JSON.stringify({cardId:card.cardId,versionId:card.versionId,instruction:'统一镜头编号和主色'})}:{})}};
  }
  if(!task&&turn)return {name:'workbench_project',input:{action:'plan',turnId:turn[1],data:JSON.stringify({title:'把想法，直接做成作品',steps})}};
  if(!task||!canvas)return {};
  const id=task[1],input=taskInput(workspace,id),kind=input.outputType;
  const directory=path.join('courses',canvas[1],'tasks',id,'delivery');
  const file=path.join(directory,{text:'分镜.md',image:'审片图.png',video:'短片.mp4'}[kind]);
  const dest=path.join(workspace,file);
  if(kind==='text')await writeFile(dest,'# 把想法，直接做成作品\n\n'+shots.map((shot,i)=>(i+1)+'. '+shot).join('\n'));
  else if(kind==='image'){
    const script=input.sources.find(source=>source.content?.includes(shots[3]));
    assert(script,'审片步骤应使用上游分镜');
    const titles=script.content.split('\n').filter(line=>/^\d+\. /.test(line)).map(line=>line.slice(3));
    assert.equal(titles.length,4);
    const userRevision=input.instruction.includes(feedback);
    if(userRevision)await revisionGate.promise;
    const color=userRevision?'#8DF8CE':input.instruction.includes('本次修订要求')?'#FFE5AB':'#DFEBEF';
    await run('python3',['-c',sheetProgram,dest,JSON.stringify(titles),color]);
  }else{
    renders.push(id);
    assert.equal(renders.length,1,'渲染模型只应执行一次');
    await renderGate.promise;
    const source=input.sources.find(item=>item.generatedFile||item.path?.endsWith('.png'));
    const sheet=path.join(workspace,source.generatedFile?.path||source.path);
    assert.equal(digest(await readFile(sheet)),source.hash);
    // Select the four quadrants from the frozen sheet. Each appears for exactly two seconds.
    await run('ffmpeg',['-nostdin','-n','-hide_banner','-loglevel','error','-loop','1','-framerate','24','-i',sheet,'-vf',
      'crop=iw/2:ih/2:if(eq(mod(trunc(t/2)\\,2)\\,1)\\,iw/2\\,0):if(gte(t\\,4)\\,ih/2\\,0),format=yuv420p',
      '-t','8','-c:v','libx264','-threads','2','-movflags','+faststart',dest]);
  }
  return {name:'course_register_artifacts',input:{taskId:id,files:[{kind,title:steps.find(step=>step.type===kind).title,path:file,primary:true,operationId:randomUUID()}]}};
}

const sheetProgram=`
from PIL import Image, ImageDraw, ImageFont
import sys,json
w,h=640,360
sheet=Image.new("RGB",(2*w,2*h))
font="/System/Library/Fonts/STHeiti Medium.ttc"
def style(size): return ImageFont.truetype(font,size)
for i,title in enumerate(json.loads(sys.argv[2])):
    bg=["#111D39","#244C71","#166B69","#243D78"][i]
    ink=sys.argv[3]
    frame=Image.new("RGB",(w,h),bg)
    d=ImageDraw.Draw(frame)
    d.text((36,28),"WTT   /   创作工作台",font=style(18),fill=ink)
    d.text((532,28),f"0{i+1} / 04",font=style(16),fill=ink)
    for n in range(i+1):
        x=38+n*44
        d.rounded_rectangle((x,117,x+31,149),radius=6,fill=ink)
    d.text((34,195),title,font=style(36),fill="white")
    d.line((36,294,604,294),fill=ink,width=1)
    d.text((36,308),["想法","分镜","审片","成片"][i],font=style(16),fill=ink)
    sheet.paste(frame,((i%2)*w,(i//2)*h))
sheet.save(sys.argv[1])
`;

async function filmCards(page,canvas,api,receipts){
  const url=new URL(api);
  url.searchParams.set('canvas',receipts[0].requirementId);
  const response=await page.request.get(url.href);
  assert(response.ok(),await response.text());
  const board=await response.json();
  const outputs=board.nodes.filter(n=>n.outputCard&&!n.outputCard.legacy);
  assert.deepEqual(outputs.map(n=>n.outputCard.id).sort(),receipts.map(r=>r.cardId).sort(),'每份独立成果只有一张正式卡');
  const cards=[];
  for(const receipt of receipts){
    const node=outputs.find(n=>n.outputCard.id===receipt.cardId);
    assert.equal(node.outputCard.latestVersionId,receipt.versionId);
    assert.equal(node.sourceHash,receipt.hash);
    assert.equal(node.outputCard.versions.length,receipt.number);
    const {x,y}=node.position;
    assert(Number.isFinite(x)&&Number.isFinite(y)&&node.width>0&&node.height>0);
    for(const other of cards){
      assert(x+node.width<=other.x||other.x+other.width<=x||y+node.height<=other.y||other.y+other.height<=y,'新成果不能遮住上一步成果');
    }
    const previous=cards.at(-1);
    if(previous)assert(board.edges.some(e=>e.provenance&&e.source===previous.id&&e.target===node.id),'缺少来源连线 '+receipt.title);
    const card=canvas.locator(`article[data-card-id="${node.id}"]`);
    await card.locator(`select.wtt-version-select option[value="${receipt.versionId}"]`).waitFor({state:'attached'});
    assert.equal(await card.locator('select.wtt-version-select').inputValue(),receipt.versionId,'查看上一份交付后仍显示新交付版本');
    cards.push({id:node.id,x,y,width:node.width,height:node.height});
  }
  assert.equal(await canvas.locator('article[data-card-id^="output:"]').count(),cards.length);
  return cards;
}

async function checkLocated(page,canvas,panel,card,versionId){
  await panel.waitFor({state:'hidden'});
  await page.waitForFunction(({id,versionId})=>{
    const node=document.querySelector(`article.is-selected[data-card-id="${id}"]`);
    if(node?.querySelector('.wtt-version-select')?.value!==versionId)return false;
    const box=node.getBoundingClientRect(),view=node.closest('.react-flow').getBoundingClientRect();
    return box.width>0&&box.left>=view.left-1&&box.right<=view.right+1&&box.top>=view.top-1&&box.bottom<=view.bottom+1;
  },{id:card.id,versionId});
  assert.equal(await canvas.locator('.wcc-card-composer:visible').count(),0,'定位时不打开卡片对话');
  assert.equal(await canvas.getByRole('complementary',{name:'成果文件预览'}).count(),0,'定位时不打开预览');
}

async function requestRevision(page,canvas,panel,second,read,wait,workspace,out){
  const original=second.receipts[0],edit=panel.getByRole('button',{name:'提修改意见'});
  const preview=canvas.getByRole('complementary',{name:'成果文件预览'});
  const [response]=await Promise.all([
    page.waitForResponse(r=>{
      const query=new URL(r.url()).searchParams;
      return query.get('outputCard')===original.cardId&&query.get('cardVersion')===original.versionId;
    }),
    panel.getByRole('button',{name:'查看成果 V2',exact:true}).click(),
  ]);
  assert.equal((await response.json()).version.id,original.versionId);
  const image=preview.locator('img').first();
  await image.waitFor();
  await image.evaluate(img=>img.decode());
  if(out)await preview.screenshot({path:path.join(out,'查看成果-V2.png')});
  await preview.getByRole('button',{name:'关闭成果预览'}).click();
  await canvas.getByRole('button',{name:'打开小小瓦'}).click();
  if(!natural)await edit.click();
  if(inChat){
    const caption=panel.getByRole('group',{name:'正在修改'});
    if(!natural)await caption.getByText(/生成四帧审片图 · V2/).waitFor();
    const composer=panel.locator('[contenteditable=true]').last();
    await composer.fill(feedback);
    if(out)await panel.screenshot({path:path.join(out,'聊天直接修改.png')});
    try{
      await composer.press('Enter');
      await caption.waitFor({state:'hidden'});
      if(natural){
        const approval=panel.getByRole('region',{name:'对话授权'});
        await approval.getByText('生成四帧审片图',{exact:false}).first().waitFor();
        const held=await read();
        assert.equal(held.steps[1].id,second.id);
        assert.equal(held.steps[1].revisionCardId,original.cardId);
        assert.equal(held.steps[1].authorized,false);
        assert.equal(held.steps[1].revisionInstruction,feedback);
        assert.equal(held.steps[2].taskId,null);
        if(out)await panel.screenshot({path:path.join(out,'原对话修订待确认.png')});
        await approval.getByRole('button',{name:'确认修改 V2'}).click();
        console.log('PASS 原对话直接提出审片修改，原卡 V2 与修改意见锁定，额外技能开工前保持确认');
      }
      await panel.getByText('正在修改',{exact:true}).first().waitFor();
      assert.equal((await read()).steps[2].taskId,null);
      assert.equal(await panel.getByRole('button',{name:'确认采用 V2'}).count(),0);
      assert.equal(await panel.locator('.wtt-agent-queue').count(),0);
    }finally{revisionGate.resolve();}
  }else{
    const dialog=page.getByRole('dialog',{name:'提修改意见'});
    const field=dialog.getByRole('textbox',{name:'修改意见'});
    const send=dialog.getByRole('button',{name:'发送给小小瓦'});
    await field.fill('取消这条意见');
    await dialog.getByRole('button',{name:'取消'}).click();
    await dialog.waitFor({state:'hidden'});
    assert.equal((await read()).steps[1].taskId,second.taskId);
    await panel.getByRole('group',{name:'筛选任务'}).getByRole('button',{name:'待处理'}).click();
    await edit.click();
    assert.equal(await field.inputValue(),'');
    await field.fill(feedback);
    if(out)await dialog.screenshot({path:path.join(out,'提修改意见.png')});
    try{
      await send.click();
      await dialog.waitFor({state:'hidden'});
      await panel.getByText(/正在修改/).first().waitFor();
      assert.equal((await read()).steps[2].taskId,null);
      assert.equal(await panel.getByRole('button',{name:'确认采用 V2'}).count(),0);
      assert.equal(await panel.getByRole('button',{name:'全部',exact:true}).getAttribute('aria-pressed'),'true');
      if(out)await panel.screenshot({path:path.join(out,'正在修改.png')});
    }finally{revisionGate.resolve();}
  }
  const revised=await wait(p=>p.steps[1].state==='awaiting-version'&&p.steps[1].taskId!==second.taskId);
  const step=revised.steps[1],version=step.receipts[0],input=taskInput(workspace,step.taskId);
  assert.equal(step.revisionCount,second.revisionCount);
  assert.equal(version.cardId,original.cardId);
  assert.equal(version.number,3);
  assert.notEqual(version.hash,original.hash);
  assert(input.instruction.includes(feedback));
  assert.deepEqual(input.selectedSkills,[skillName]);
  assert.equal(revised.steps[2].taskId,null);
  const db=new DatabaseSync(path.join(workspace,'.wtt-workbench/workbench.sqlite'),{readOnly:true});
  try{
    const history=db.prepare('SELECT id,number,base_version_id FROM output_card_versions WHERE card_id=? ORDER BY number').all(version.cardId);
    assert.deepEqual(history.map(v=>v.number),[1,2,3]);
    assert.equal(history[1].id,original.versionId);
    assert.equal(history[2].base_version_id,original.versionId);
    assert.equal(history[2].id,version.versionId);
  }finally{db.close();}
  await panel.getByRole('button',{name:'确认采用 V3'}).waitFor();
  const viewport=page.viewportSize();
  const sidebar=page.getByRole('button',{name:/^(收起侧边栏|Collapse sidebar)$/u});
  if(await sidebar.isVisible())await sidebar.click();
  await page.setViewportSize({width:390,height:844});
  await page.waitForFunction(()=>document.querySelector('.wtt-agent-float.is-open')?.clientWidth<=390);
  assert(await panel.locator(inChat?'.wtt-agent-thread-work':'.wtt-task-list').evaluate(el=>el.scrollWidth<=el.clientWidth+1),'窄屏任务列表横向溢出');
  await panel.getByRole('button',{name:'确认采用 V3'}).click({trial:true});
  await panel.getByRole('button',{name:'提修改意见',exact:true}).first().click({trial:true});
  if(out)await panel.screenshot({path:path.join(out,'窄屏确认-V3.png')});
  await page.setViewportSize(viewport);
  await page.waitForFunction(()=>document.querySelector('.wtt-agent-float.is-open')?.clientWidth>390);
  if(out){
    await panel.screenshot({path:path.join(out,'等待采用新版.png')});
    await page.evaluate(()=>{
      document.documentElement.dataset.dsThemeSource='dark';
      document.documentElement.style.colorScheme='dark';
      document.body.setAttribute('data-ds-dark-theme','');
    });
    assert.equal(await panel.evaluate(el=>getComputedStyle(el).colorScheme),'dark');
    await panel.screenshot({animations:'disabled',path:path.join(out,'深色确认新版.png')});
  }
  return version;
}

export async function checkFilm(page,canvas,api,workspace,model){
  const out=process.env.WTT_SMOKE_ARTIFACTS;
  if(out)await mkdir(out,{recursive:true});
  const read=async()=>{const r=await page.request.post(api.href,{data:{action:'project-agent-state',data:{}}});return (await r.json()).plans[0];};
  const wait=async predicate=>{
    const end=Date.now()+90000;let p;
    do{p=await read();if(p&&predicate(p))return p;await delay(250);}while(Date.now()<end);
    throw Error('短片等待超时 '+JSON.stringify(p?.steps.map(s=>[s.title,s.state,s.error])));
  };
  await canvas.getByRole('button',{name:'打开小小瓦'}).click();
  const panel=canvas.locator('.wtt-agent-float.is-open'),input=panel.locator('[contenteditable=true]').last();
  await input.fill('请做一条四镜头介绍短片，先分镜，再审片，再渲染。');await input.press('Enter');
  const review=panel.getByRole('region',{name:'对话授权'});
  await review.getByRole('list',{name:'计划分工'}).waitFor();
  assert.equal(await review.locator('select').count(),0);
  if(out)await panel.screenshot({path:path.join(out,'简版分工.png')});
  await review.getByRole('button',{name:'调整分工'}).click();
  for(const name of ['写剧本和分镜','生成四帧审片图','渲染介绍短片']){
    assert.equal(await review.getByLabel(name+'的助手').inputValue(),'','默认应由小小瓦负责 '+name);
  }
  assert((await read()).steps.every(s=>!s.assistantId));
  await review.getByLabel('写剧本和分镜的助手').selectOption('writer');
  await wait(p=>p.steps[0].assistantId==='writer');
  const storyboardModel=review.getByRole('group',{name:'写剧本和分镜的模型'});
  await storyboardModel.getByRole('button',{expanded:false}).first().click({timeout:25000});
  await page.getByRole('menuitem',{name:/^(模型|Model)\s/u}).click();
  await page.getByRole('menuitemradio').filter({has:page.locator('[data-model-id="deepseek-v4-pro"]')}).click();
  await wait(p=>p.steps[0].modelSelection?.model==='deepseek-v4-pro');
  if(!inChat)await panel.getByRole('button',{name:'任务进度',exact:true}).click();
  const sheetRow=inChat?review.locator('.wtt-agent-review-steps > div').nth(1):panel.getByRole('list',{name:'任务步骤'}).getByRole('listitem').filter({hasText:'生成四帧审片图'});
  await sheetRow.getByRole('button',{name:'选择技能',exact:true}).click();
  const picker=page.getByRole('dialog',{name:'选择技能'});
  await picker.getByRole('searchbox',{name:'搜索技能'}).fill('Isolated browser fixture');
  await picker.getByRole('checkbox',{name:skillName}).check();
  if(out)await picker.screenshot({path:path.join(out,'按用途选技能.png')});
  await picker.getByRole('button',{name:'保存技能'}).click();
  await picker.waitFor({state:'hidden'});
  await sheetRow.getByRole('button',{name:/技能 · /}).click();
  await picker.getByRole('button',{name:'移除技能 '+skillName}).click();
  await picker.getByRole('button',{name:'取消'}).click();
  await panel.getByRole('button',{name:'聊天',exact:true}).click();
  if(!inChat)await review.getByRole('button',{name:'调整分工'}).click();
  await review.getByRole('button',{name:'步骤设置'}).nth(1).click({timeout:25000});
  const dialog=page.getByRole('dialog',{name:'步骤设置'});
  await dialog.getByLabel('这一步怎么做').fill('依分镜生成四帧横屏拼图，逐镜标号');
  await dialog.getByRole('button',{name:'移除技能 '+skillName}).waitFor();
  await dialog.getByLabel('成果完成后').selectOption('manual');
  if(out)await dialog.screenshot({path:path.join(out,'步骤设置.png')});
  await dialog.getByRole('button',{name:'保存步骤'}).click();
  await dialog.waitFor({state:'hidden'});
  const view=()=>canvas.locator('.react-flow__viewport').evaluate(el=>el.style.transform);
  const initialView=await view();
  assert.equal(await canvas.locator('article[data-card-id^="output:"]').count(),0,'未批准计划不出卡');
  await review.getByRole('button',{name:'确认并开始'}).click();
  if(!inChat)await panel.getByRole('button',{name:'任务进度',exact:true}).click();
  const held=await wait(p=>p.steps[1].state==='awaiting-version');
  const second=held.steps[1],original=second.receipts[0],sheet=taskInput(workspace,second.taskId);
  assert.equal(original.number,2);
  assert.deepEqual(sheet.selectedSkills,[skillName]);
  assert(sheet.instruction.includes('逐镜标号'));
  await delay(3000);
  assert.equal((await read()).steps[2].taskId,null);
  const confirm=panel.getByRole('button',{name:'确认采用 V2'});
  await confirm.waitFor();
  const storyboard=held.steps[0].receipts[0];
  const firstCards=await filmCards(page,canvas,api,[storyboard,original]);
  assert.equal(await view(),initialView,'生成分镜和审片卡不能平移或缩放画布');
  await panel.getByRole('button',{name:'聊天',exact:true}).click();
  const activity=panel.getByRole('button',{name:/(?=.*生成四帧审片图)(?=.*查看并确认)/});
  await activity.waitFor();
  await confirm.waitFor();
  const thumbnail=panel.locator('.wtt-chat-preview img');
  await thumbnail.waitFor();
  await thumbnail.evaluate(img=>img.decode());
  await panel.getByRole('button',{name:/查看分工/}).click();
  const division=panel.getByRole('list',{name:'本次分工'});
  assert.equal(await division.getByRole('listitem').count(),3);
  await division.getByText(/编剧 · /).first().waitFor();
  await page.waitForFunction(()=>{
    const panel=document.querySelector('.wtt-agent-float.is-open');
    const list=panel?.querySelector('ol[aria-label="本次分工"]'),tools=panel?.querySelector('.wtt-agent-input-tools');
    return tools&&list&&list.getBoundingClientRect().bottom<=tools.getBoundingClientRect().top+1;
  },null,{timeout:3000});
  if(out)await panel.screenshot({path:path.join(out,'聊天查看分工.png')});
  await panel.getByRole('button',{name:/收起分工/}).click();
  if(out)await panel.screenshot({path:path.join(out,'从聊天进入审片.png')});
  const revise=process.env.WTT_AGENT_REVISION==='1';
  if(revise){
    const originalSize=page.viewportSize();
    await page.setViewportSize({width:390,height:844});
    await page.waitForFunction(()=>document.querySelector('.wtt-agent-float.is-open')?.clientWidth<=390);
    assert(await panel.locator('.wtt-agent-nav').evaluate(nav=>nav.scrollWidth<=nav.clientWidth),'窄屏标题按钮被截断');
    if(out)await panel.screenshot({path:path.join(out,'窄屏聊天入口.png')});
    await panel.getByRole('button',{name:'提修改意见'}).click();
    const direct=panel.getByRole('group',{name:'正在修改'});
    await direct.getByText(/生成四帧审片图 · V2/).waitFor();
    await direct.getByRole('button',{name:'取消修改'}).click();
    await page.setViewportSize(originalSize);
    await panel.getByRole('button',{name:'聊天',exact:true}).click();
  }
  if(!inChat)await activity.click();
  await confirm.waitFor();
  await panel.getByRole('button',{name:'提修改意见'}).waitFor();
  await panel.getByText(/渲染介绍短片/).first().waitFor();
  if(out)await panel.screenshot({path:path.join(out,'等待审片.png')});
  const receipt=revise?await requestRevision(page,canvas,panel,second,read,wait,workspace,out):original;
  if(natural){
    assert.equal(model.calls.filter(call=>call.name==='workbench_project'&&call.action==='revise').length,1);
    assert.equal(model.calls.filter(call=>call.name==='workbench_project_review'&&call.action==='revise').length,1);
  }
  if(revise)assert.deepEqual(await filmCards(page,canvas,api,[storyboard,receipt]),firstCards,'修改后保留原卡和位置');
  assert.equal((await read()).steps[2].taskId,null);
  assert.deepEqual(renderTasks(workspace),[]);
  if(revise&&!inChat)await panel.getByRole('group',{name:'筛选任务'}).getByRole('button',{name:'待处理'}).click();
  await panel.getByText('通过后自动继续 · 第 3 步「渲染介绍短片」',{exact:true}).waitFor();
  const beforeRender=await view();
  try{
    if(!inChat&&process.env.WTT_AGENT_AUTO_SWITCH==='1'){
      await panel.getByText(/验收已通过，按设置等你确认版本/).waitFor();
      await panel.getByRole('button',{name:/委托执行方式/}).click();
      const option=page.getByRole('menuitemradio',{name:'全自动',exact:true});
      await option.getByText('同时采用已验收的 V'+receipt.number,{exact:false}).waitFor();
      if(out)await page.screenshot({path:path.join(out,'切换全自动.png')});
      await option.click();
      await wait(p=>p.mode==='auto'&&p.steps[2].state==='working');
      await panel.getByText('已采用 V'+receipt.number,{exact:true}).waitFor();
      if(out)await panel.screenshot({path:path.join(out,'全自动接续渲染.png')});
    }else await panel.getByRole('button',{name:'确认采用 V'+receipt.number}).click();
    if(inChat){
      await panel.locator('.wtt-chat-activity').getByText('渲染介绍短片',{exact:true}).waitFor();
      await wait(p=>p.steps[2].state==='working');
      assert.equal(await panel.locator('.wtt-agent-queue').count(),0);
      if(out)await panel.screenshot({path:path.join(out,'采用V3后继续渲染.png')});
    }else if(revise){
      await panel.getByText('已采用 V3',{exact:true}).waitFor();
      await panel.getByText('第 3 步 · 渲染介绍短片',{exact:true}).waitFor();
      await panel.locator('.wtt-agent-step[data-current]').getByText('执行中',{exact:true}).waitFor();
      if(out)await panel.screenshot({path:path.join(out,'采用V3后继续渲染.png')});
    }
    await panel.getByRole('button',{name:'收起小小瓦'}).click();
    await panel.waitFor({state:'hidden'});
  }finally{renderGate.resolve();}
  const completed=await wait(p=>p.state==='done');
  const render=completed.steps[2],source=taskInput(workspace,render.taskId).sources.find(s=>s.versionId===receipt.versionId);
  const cards=await filmCards(page,canvas,api,[storyboard,receipt,render.receipts[0]]);
  assert.deepEqual(cards.slice(0,2),firstCards,'渲染后原有卡片位置不变');
  const jump=page.getByText('定位卡片',{exact:true}).filter({visible:true});
  await jump.waitFor();
  assert.equal(await view(),beforeRender,'小小瓦收起后出卡、提示都不打断当前视口');
  if(out)await page.screenshot({path:path.join(out,'成片已上画布.png')});
  await jump.click({trial:!revise});
  if(revise)await checkLocated(page,canvas,panel,cards[2],render.receipts[0].versionId);
  await canvas.getByRole('button',{name:'打开小小瓦'}).click();
  await panel.getByRole('button',{name:'聊天',exact:true}).click();
  const chatJump=panel.locator('.wtt-chat-activity').getByRole('button',{name:/定位卡片/});
  await chatJump.waitFor();
  if(out)await panel.screenshot({path:path.join(out,'聊天定位成片.png')});
  await chatJump.click();
  await checkLocated(page,canvas,panel,cards[2],render.receipts[0].versionId);
  const afterLocate=await view();
  if(out){
    await page.waitForFunction(()=>document.querySelector('article.is-selected video')?.readyState>=2);
    await canvas.screenshot({path:path.join(out,'画布选中成片.png')});
    await canvas.getByRole('button',{name:'查看全部卡片',exact:true}).click();
    await page.waitForFunction(()=>[...document.querySelectorAll('article[data-card-id^="output:"]')].every(card=>{
      const box=card.getBoundingClientRect(),view=card.closest('.react-flow').getBoundingClientRect();
      return box.left>=view.left&&box.right<=view.right;
    }));
    await page.mouse.move(0,0);
    await canvas.screenshot({path:path.join(out,'短片三步成果卡.png')});
  }
  assert.deepEqual(await filmCards(page,canvas,api,[storyboard,receipt,render.receipts[0]]),cards,'重复进入不能追加或移动成果卡');
  console.log('PASS 分镜、审片、成片三张卡及来源连线，修改沿用原卡，后台出卡不移动视口，聊天定位选中成片');
  assert.deepEqual(renderTasks(workspace),[render.taskId]);
  assert.deepEqual(renders,[render.taskId]);
  assert(source&&source.hash===receipt.hash);
  const actualModel=model.calls.find(c=>c.id===completed.steps[0].taskId&&c.name==='course_register_artifacts')?.model;
  assert.equal(actualModel,'deepseek-v4-pro');
  assert(model.skillInvocations.includes('task'),'子任务应实际加载所选测试技能');
  assert.equal(model.calls.filter(c=>c.name==='course_register_artifacts'&&c.id===render.taskId).length,1);
  const video=path.join(workspace,'courses',render.requirementId,'tasks',render.taskId,'delivery','短片.mp4');
  const {stdout}=await run('ffprobe',['-v','error','-show_streams','-show_format','-of','json',video]);
  const {streams,format}=JSON.parse(stdout),stream=streams[0];
  assert.deepEqual([stream.codec_name,stream.width,stream.height,Number(format.duration)],['h264',640,360,8]);
  const evidence={steps:completed.steps.map(s=>({title:s.title,versions:s.receipts.map(r=>r.number)})),storyboardModel:actualModel,sheetSkills:sheet.selectedSkills,beforeApproval:0,renderDispatches:renders.length,approvedVersionId:receipt.versionId,inputVersionId:source.versionId,approvedSha256:receipt.hash,inputSha256:source.hash,codec:stream.codec_name,width:stream.width,height:stream.height,duration:Number(format.duration)};
  if(revise)evidence.revision={feedback,originalVersionId:original.versionId,originalSha256:original.hash,retainedVersions:[1,2,3],automaticRevisions:completed.steps[1].revisionCount};
  evidence.canvas={cards,beforeRender,afterLocate,selected:cards[2].id};
  if(out){
    await copyFile(video,path.join(out,'短片.mp4'));
    await copyFile(path.join(workspace,source.generatedFile?.path||source.path),path.join(out,'四帧审片图-V'+receipt.number+'.png'));
    await writeFile(path.join(out,'验收.json'),JSON.stringify(evidence,null,2));
  }
  console.log('PASS 采用 V'+receipt.number+' 前零次渲染，确认后自动渲染一次，成片 8 秒、640×360，输入版本与哈希一致');
}
