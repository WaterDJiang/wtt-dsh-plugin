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
const steps=[
  {title:'写剧本和分镜',type:'text',instruction:'为介绍短片写四个镜头'},
  {title:'生成四帧审片图',type:'image',instruction:'按分镜生成四帧拼图',dependsOn:[1],acceptance:{criteria:['画幅 16:9，片名清晰'],minCards:1}},
  {title:'渲染介绍短片',type:'video',instruction:'按采用的审片图逐镜输出 MP4',dependsOn:[2]},
];

function taskInput(workspace,id){
  const db=new DatabaseSync(path.join(workspace,'.wtt-workbench/workbench.sqlite'),{readOnly:true});
  try{return JSON.parse(db.prepare('SELECT input_json FROM course_tasks WHERE id=?').get(id).input_json);}
  finally{db.close();}
}

export async function filmReply({workspace,text,turn,task,canvas,ended}){
  if(ended)return {};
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
    await run('python3',['-c',sheetProgram,dest,JSON.stringify(titles),input.instruction.includes('本次修订要求')?'2':'1']);
  }else{
    const source=input.sources.find(item=>item.generatedFile||item.path?.endsWith('.png'));
    const sheet=path.join(workspace,source.generatedFile?.path||source.path);
    assert.equal(digest(await readFile(sheet)),source.hash);
    // Select the four quadrants from the frozen sheet. Each appears for exactly two seconds.
    await run('ffmpeg',['-nostdin','-y','-hide_banner','-loglevel','error','-loop','1','-framerate','24','-i',sheet,'-vf',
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
    ink="#FFE5AB" if sys.argv[3]=="2" else "#DFEBEF"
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

export async function checkFilm(page,canvas,api,workspace,model){
  const out=process.env.WTT_SMOKE_ARTIFACTS;
  if(out)await mkdir(out,{recursive:true});
  const read=async()=>{const r=await page.request.post(api.href,{data:{action:'project-agent-state',data:{}}});return (await r.json()).plans[0];};
  const wait=async predicate=>{
    const end=Date.now()+90000;let p;
    do{p=await read();if(p&&predicate(p))return p;await delay(250);}while(Date.now()<end);
    throw Error('短片等待超时 '+JSON.stringify(p?.steps.map(s=>[s.title,s.state,s.error])));
  };
  await canvas.getByRole('button',{name:'打开小瓦'}).click();
  const panel=canvas.locator('.wtt-agent-float.is-open'),input=panel.locator('[contenteditable=true]').last();
  await input.fill('请做一条四镜头介绍短片，先分镜，再审片，再渲染。');await input.press('Enter');
  const review=panel.getByRole('region',{name:'对话授权'});
  const storyboardModel=review.getByRole('group',{name:'写剧本和分镜的模型'});
  await storyboardModel.getByRole('button',{expanded:false}).first().click({timeout:25000});
  await page.getByRole('menuitem',{name:/^(模型|Model)\s/u}).click();
  await page.getByRole('menuitemradio').filter({has:page.locator('[data-model-id="deepseek-v4-pro"]')}).click();
  await wait(p=>p.steps[0].modelSelection?.model==='deepseek-v4-pro');
  await panel.getByRole('button',{name:'任务进度',exact:true}).click();
  const sheetRow=panel.getByRole('list',{name:'任务步骤'}).getByRole('listitem').filter({hasText:'生成四帧审片图'});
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
  await review.getByRole('button',{name:'步骤设置'}).nth(1).click({timeout:25000});
  const dialog=page.getByRole('dialog',{name:'步骤设置'});
  await dialog.getByLabel('这一步怎么做').fill('依分镜生成四帧横屏拼图，逐镜标号');
  await dialog.getByRole('button',{name:'移除技能 '+skillName}).waitFor();
  await dialog.getByLabel('成果完成后').selectOption('manual');
  if(out)await dialog.screenshot({path:path.join(out,'步骤设置.png')});
  await dialog.getByRole('button',{name:'保存步骤'}).click();
  await dialog.waitFor({state:'hidden'});
  await review.getByRole('button',{name:'确认并开始'}).click();
  await panel.getByRole('button',{name:'任务进度',exact:true}).click();
  const held=await wait(p=>p.steps[1].state==='awaiting-version');
  const second=held.steps[1],receipt=second.receipts[0],sheet=taskInput(workspace,second.taskId);
  assert.equal(receipt.number,2);
  assert.deepEqual(sheet.selectedSkills,[skillName]);
  assert(sheet.instruction.includes('逐镜标号'));
  await delay(3000);
  assert.equal((await read()).steps[2].taskId,null);
  const confirm=panel.getByRole('button',{name:'确认采用 V2'});
  await confirm.waitFor();
  await panel.getByRole('button',{name:'聊天',exact:true}).click();
  const activity=panel.getByRole('button',{name:/生成四帧审片图.*去处理/});
  await activity.waitFor();
  if(out)await panel.screenshot({path:path.join(out,'从聊天进入审片.png')});
  await activity.click();
  await confirm.waitFor();
  if(out)await panel.screenshot({path:path.join(out,'等待审片.png')});
  await confirm.click();
  const completed=await wait(p=>p.state==='done');
  const render=completed.steps[2],source=taskInput(workspace,render.taskId).sources.find(s=>s.versionId===receipt.versionId);
  assert(source&&source.hash===receipt.hash);
  const actualModel=model.calls.find(c=>c.id===completed.steps[0].taskId&&c.name==='course_register_artifacts')?.model;
  assert.equal(actualModel,'deepseek-v4-pro');
  assert(model.skillInvocations.includes('task'),'子任务应实际加载所选测试技能');
  assert.equal(model.calls.filter(c=>c.name==='course_register_artifacts'&&c.id===render.taskId).length,1);
  const video=path.join(workspace,'courses',render.requirementId,'tasks',render.taskId,'delivery','短片.mp4');
  const {stdout}=await run('ffprobe',['-v','error','-show_streams','-show_format','-of','json',video]);
  const {streams,format}=JSON.parse(stdout),stream=streams[0];
  assert.deepEqual([stream.codec_name,stream.width,stream.height,Number(format.duration)],['h264',640,360,8]);
  const evidence={steps:completed.steps.map(s=>({title:s.title,versions:s.receipts.map(r=>r.number)})),storyboardModel:actualModel,sheetSkills:sheet.selectedSkills,beforeApproval:0,renderDispatches:1,approvedVersionId:receipt.versionId,inputVersionId:source.versionId,approvedSha256:receipt.hash,inputSha256:source.hash,codec:stream.codec_name,width:stream.width,height:stream.height,duration:Number(format.duration)};
  if(out){
    await copyFile(video,path.join(out,'短片.mp4'));
    await copyFile(path.join(workspace,source.generatedFile?.path||source.path),path.join(out,'四帧审片图-V2.png'));
    await writeFile(path.join(out,'验收.json'),JSON.stringify(evidence,null,2));
  }
  console.log('PASS 采用 V2 前零次渲染，确认后自动渲染一次，成片 8 秒、640×360，输入版本与哈希一致');
}
