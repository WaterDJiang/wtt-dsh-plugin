import {spawnSync} from 'node:child_process';
import { projectVideoPreview, projectStreamPreview } from '../src/project-video-preview.mjs';
import { reviewMediaPath } from '../src/review-image.mjs';
import test from 'node:test';import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,writeFileSync,readFileSync,statSync,existsSync,rmSync,symlinkSync} from 'node:fs';import path from 'node:path';import {tmpdir} from 'node:os';import {randomUUID,createHash} from 'node:crypto';import {WorkbenchService} from '../src/service.mjs';import {apply} from '../src/index.mjs';
function fixture(t){const root=mkdtempSync(path.join(tmpdir(),'cw37-')),service=new WorkbenchService({workspaceRoot:root}),req=service.store.createRequirement({background:'文件树验收',operationId:randomUUID()});t.after(()=>{service.close();rmSync(root,{recursive:true,force:true})});return {root,service,req,files:service.projectFiles}}
test('待审短路径只尝试当前任务，同名项目文件优先，变化和链接不回退', t => {
  const {root,service,req,files} = fixture(t)
  const task = service.createTask({requirementId:req.id, outputType:'text', selectedCardIds:[], selectedSkills:[],
    generation:{mode:'new'}, instruction:'检查预览路径', operationId:randomUUID()}).task
  const folder = `courses/${req.id}/tasks/${task.id}/working`
  mkdirSync(path.join(root,folder),{recursive:true})
  const hash = createHash('sha256').update('pinned').digest('hex')
  for(const name of ['a.jpg','b.mp4']) {
    const short = 'working/'+name
    writeFileSync(path.join(root,folder,name),'pinned')
    assert.equal(reviewMediaPath(service,short,hash,task.id),folder+'/'+name)
    assert.equal(reviewMediaPath(service,short,null,task.id),short)
    assert.equal(reviewMediaPath(service,short,hash,null),short)
    assert.throws(()=>reviewMediaPath(service,short,hash,randomUUID()),/审核任务/)
  }
  mkdirSync(path.join(root,'working'))
  writeFileSync(path.join(root,'working/a.jpg'),'changed')
  const selected=reviewMediaPath(service,'working/a.jpg',hash,task.id)
  assert.equal(selected,'working/a.jpg')
  assert.throws(()=>files.read(selected,hash))
  symlinkSync(path.join(root,folder,'b.mp4'),path.join(root,'working/b.mp4'))
  assert.throws(()=>reviewMediaPath(service,'working/b.mp4',hash,task.id),/链接/)
  assert.throws(()=>reviewMediaPath(service,'working/../a.jpg',hash,task.id))
})
test('project WebM ranges are bound to the checked file and exclude links and internal data', async t => {
  const { root, files } = fixture(t)
  const name = '候选.webm', file = path.join(root, name)
  const encoded = spawnSync('ffmpeg', [
    '-v', 'error', '-f', 'lavfi', '-i', 'color=s=32x32:r=10', '-t', '1', '-c:v', 'libvpx', file,
  ], { encoding: 'utf8' })
  assert.equal(encoded.status, 0, encoded.stderr)
  const bytes = readFileSync(file), hash = createHash('sha256').update(bytes).digest('hex')
  const info = await projectVideoPreview(files, name)
  assert.equal(info.hash, hash)
  assert.equal(info.videoError, undefined)
  const preview = { preview: true, range: 'bytes=16-63' }
  const response = await projectVideoPreview(files, name, { hash, response: preview })
  assert.equal(response.status, 206)
  assert.equal(response.headers.get('content-range'), `bytes 16-63/${bytes.length}`)
  assert.deepEqual(Buffer.from(await response.arrayBuffer()), bytes.subarray(16, 64))
  const head = await projectVideoPreview(files, name, { hash, response: { ...preview, method: 'HEAD' } })
  assert.equal(head.body, null)
  assert.equal(head.headers.get('content-length'), String(bytes.length))
  symlinkSync(file, path.join(root, '链接.webm'))
  await assert.rejects(projectVideoPreview(files, '链接.webm'), /链接/)
  writeFileSync(path.join(root, '.wtt-workbench', name), bytes)
  await assert.rejects(projectVideoPreview(files, './.wtt-workbench/' + name), /当前项目/)
  writeFileSync(file, 'altered')
  await assert.rejects(projectVideoPreview(files, name, { hash, response: preview }), /已变化/)
  await assert.rejects(projectVideoPreview(files, name, { response: preview }), /容器/)
})

test('project tree is lazy, directory-first and hides current control paths; visible links are not followed and create never overwrites',async t=>{
 const f=fixture(t);mkdirSync(path.join(f.root,'资料'));writeFileSync(path.join(f.root,'原件.md'),'原文');mkdirSync(path.join(f.root,'node_modules'));writeFileSync(path.join(f.root,'.secret'),'secret');symlinkSync(path.join(f.root,'资料'),path.join(f.root,'link'));
 mkdirSync(path.join(f.root,'courses','17f66d50','materials'),{recursive:true});writeFileSync(path.join(f.root,'courses','17f66d50','materials','素材.md'),'快照');
 assert.deepEqual(new Set(f.files.list().entries.map(x=>x.name)),new Set(['资料','node_modules','link','原件.md']));
 assert.equal(f.files.list().entries.some(x=>x.name==='courses'),false);
 assert.deepEqual(new Set(f.files.list('courses/17f66d50/materials').entries.map(x=>x.name)),new Set(['素材.md']));assert.equal(f.files.list().entries.find(x=>x.name==='link').symbolicLink,true);assert.deepEqual(f.files.list('node_modules').entries,[]);assert.deepEqual(f.files.list('资料').entries,[]);
 assert.equal(f.files.create({parent:'资料',name:'课纲'}).path,'资料/课纲');assert.equal(statSync(path.join(f.root,'资料/课纲')).size,0);
 assert.throws(()=>f.files.create({name:'原件.md'}),/已存在/);assert.equal(readFileSync(path.join(f.root,'原件.md'),'utf8'),'原文');assert.equal(f.files.create({name:'空课件.pptx'}).name,'空课件.pptx');assert.equal(statSync(path.join(f.root,'空课件.pptx')).size,0);
 for(const p of ['../escape','/etc/passwd','.wtt-workbench','link'])assert.throws(()=>f.files.list(p));
 for(const name of ['../a','.env','foo/bar'])assert.throws(()=>f.files.create({name}));
 assert.throws(()=>f.files.create({kind:'folder',name:'.git'}));assert.equal(existsSync(path.join(f.root,'.git')),false);
});
test('drag references keep original path and bytes; repeat is deduplicated and changed source creates separate frozen reference',async t=>{
 const f=fixture(t),p='资料.csv';writeFileSync(path.join(f.root,p),'环节,分钟\n案例,20\n');const before=readFileSync(path.join(f.root,p)),v=await f.files.preview(p);assert.equal(f.service.canvas.getBoard(f.req.id).nodes.length,1);
 const input={requirementId:f.req.id,path:p,hash:v.hash,position:{x:432,y:-123},operationId:randomUUID()};const r=await f.files.reference(input),again=await f.files.reference({...input,operationId:randomUUID()});assert.equal(r.material.id,again.material.id);assert.deepEqual(readFileSync(path.join(f.root,p)),before);
 let n=f.service.canvas.getBoard(f.req.id).nodes.find(n=>n.projectFile);assert.equal(n.projectFile.path,p);assert.equal(n.projectFile.status,'ready');assert.deepEqual(n.position,{x:432,y:-123});assert.equal(f.service.canvas.readImportedFile(n.refId).bytes.toString(),before.toString());
 writeFileSync(path.join(f.root,p),'环节,分钟\n案例,30\n');await assert.rejects(f.files.reference({...input,operationId:randomUUID()}),/已变化/);n=f.service.canvas.getBoard(f.req.id).nodes.find(n=>n.projectFile);assert.equal(n.projectFile.status,'changed');assert.equal(f.service.canvas.readImportedFile(n.refId).bytes.toString(),before.toString());
 const next=await f.files.preview(p),r2=await f.files.reference({...input,hash:next.hash,operationId:randomUUID()});assert.notEqual(r.material.id,r2.material.id);assert.equal(f.service.canvas.getBoard(f.req.id).nodes.filter(n=>n.projectFile).length,2);
 const foreign=fixture(t);await assert.rejects(foreign.files.reference({...input,hash:next.hash,operationId:randomUUID()}));
});

test('mention search distinguishes nested files and snapshots only a selected visible project file', async t => {
 const f=fixture(t);
 for(const folder of ['A','B','courses','.hidden','node_modules']){
  mkdirSync(path.join(f.root,folder),{recursive:true});
  writeFileSync(path.join(f.root,folder,'课纲.md'),folder);
 }
 symlinkSync(path.join(f.root,'B'),path.join(f.root,'link'));
 writeFileSync(path.join(f.root,'课纲.bin'),'unavailable');
 assert.deepEqual(f.files.searchReferences('课纲').entries.map(entry=>entry.path),['A/课纲.md','B/课纲.md']);
 assert.equal(f.service.canvas.getBoard(f.req.id).nodes.length,1);
 const input={requirementId:f.req.id,path:'B/课纲.md',operationId:randomUUID()};
 await assert.rejects(f.files.reference(input),/先读取/);
 const selected=await f.files.reference({...input,useCurrentFile:true});
 assert.equal(f.service.canvas.readImportedFile(selected.material.id).bytes.toString(),'B');
 for(const path of ['courses/课纲.md','.hidden/课纲.md','link/课纲.md','../课纲.md']){
  await assert.rejects(f.files.reference({...input,path,useCurrentFile:true,operationId:randomUUID()}));
 }
});

test('explorer search and pagination locate files beyond the old 1,000-entry limit without traversing hidden directories or links', async t => {
 const f=fixture(t);
 for(const dir of ['素材','分镜','node_modules','.hidden','courses']){
  mkdirSync(path.join(f.root,dir),{recursive:true});
  writeFileSync(path.join(f.root,dir,'镜头.md'),dir);
 }
 symlinkSync(path.join(f.root,'分镜'),path.join(f.root,'目录链接'));
 for(let n=1;n<=1001;n++)writeFileSync(path.join(f.root,'素材',`片段 ${n}.txt`),'素材');
 const page=await f.files.listPage('素材',{around:'素材/片段 1001.txt'});
 assert.equal(page.total,1002);
 assert.equal(page.offset,1000);
 assert(page.entries.some(entry=>entry.path==='素材/片段 1001.txt'));
 assert.equal(page.previousOffset,800);
 assert.equal(page.nextOffset,null);
 assert.deepEqual((await f.files.searchFiles('镜头.md')).entries.map(entry=>entry.path).sort(),['分镜/镜头.md','素材/镜头.md'].sort());
 assert.equal((await f.files.searchFiles('素材/片段 1001.txt')).entries[0].path,'素材/片段 1001.txt');
 await assert.rejects(f.files.listPage('目录链接'));
 f.files.create({parent:'素材',name:'新文件.txt'});
 assert.equal((await f.files.searchFiles('新文件')).entries[0].path,'素材/新文件.txt');
});

test('bounded file search preserves natural top matches and releases competing and expired project indexes', async t => {
 const a=fixture(t),b=fixture(t);
 for(let i=230;i>0;i--)writeFileSync(path.join(a.root,`镜头 ${i}.txt`),'样例');
 writeFileSync(path.join(a.root,'镜头'),'完全匹配');
 writeFileSync(path.join(b.root,'另一项目.md'),'隔离');
 t.mock.timers.enable({apis:['setTimeout']});
 const result=await a.files.searchFiles('镜头');
 assert.equal(result.entries.length,100);
 assert.equal(result.truncated,true);
 assert.deepEqual(result.entries.slice(0,4).map(entry=>entry.name),['镜头','镜头 1.txt','镜头 2.txt','镜头 3.txt']);
 assert.equal(result.entries.at(-1).name,'镜头 99.txt');
 assert(a.files.fileIndex);
 assert.equal((await b.files.searchFiles('另一项目')).entries[0].name,'另一项目.md');
 assert.equal(a.files.fileIndex,null);
 assert(b.files.fileIndex);
 t.mock.timers.tick(5000);
 assert.equal(b.files.fileIndex,null);
});

test('project file import batches isolate failures, reuse frozen snapshots and do not reload the board for each file', async t => {
 const f=fixture(t);
 writeFileSync(path.join(f.root,'A.txt'),'A');
 writeFileSync(path.join(f.root,'B.txt'),'B');
 const files=['A.txt','缺失.txt','B.txt'].map(file=>({path:file,operationId:randomUUID()}));
 const getBoard=f.service.canvas.getBoard.bind(f.service.canvas);
 let reads=0;
 f.service.canvas.getBoard=(...args)=>{reads++;return getBoard(...args)};
 const first=await f.files.referenceBatch({requirementId:f.req.id,files});
 const retry=await f.files.referenceBatch({requirementId:f.req.id,files});
 assert.deepEqual(retry,first);
 assert.deepEqual(first.added.map(entry=>entry.path),['A.txt','B.txt']);
 assert.deepEqual(first.failed.map(entry=>entry.path),['缺失.txt']);
 assert.equal(reads,0);
 assert.equal(getBoard(f.req.id).nodes.filter(node=>node.projectFile).length,2);
 await assert.rejects(f.files.referenceBatch({requirementId:f.req.id,files:[files[0],files[0]]}),/重复/);
});
test('file references reuse document working-copy versions and persist across restart',async t=>{
 const f=fixture(t);writeFileSync(path.join(f.root,'练习.csv'),'A,B\n1,2\n');const file=await f.files.preview('练习.csv'),r=await f.files.reference({requirementId:f.req.id,path:file.path,hash:file.hash,operationId:randomUUID()});const n=r.board.nodes.find(n=>n.refId===r.material.id),scope={requirementId:f.req.id,cardId:n.outputCard.id,versionId:n.outputCard.versionId,sourceRef:n.id,hash:n.importedFile.hash};let d=await f.service.documents.open(scope);d=await f.service.documents.saveDraft({draftId:d.id,revision:0,patch:{rows:[['A','B'],['修改','2']]}});const v=await f.service.externalDocuments.saveVersion({draftId:d.id,revision:d.revision,hash:(await f.service.documents.snapshot(d.id,d.revision)).hash,operationId:randomUUID()});assert.ok(v.artifactId);assert.equal(readFileSync(path.join(f.root,'练习.csv'),'utf8'),'A,B\n1,2\n');
 const second=new WorkbenchService({workspaceRoot:f.root});t.after(()=>second.close());assert.equal(second.canvas.getRawBoard(f.req.id).nodes.find(x=>x.refId===r.material.id).projectFile.path,'练习.csv');
});
test('project file HTTP requires explicit scope and denies script execution, altered downloads and current control paths',async t=>{
 const root=mkdtempSync(path.join(tmpdir(),'cw37-api-')),dispose=[];let endpoint;apply({effect(fn){const d=fn();if(typeof d==='function')dispose.push(d)},connection:{fetch:{register(x){endpoint=x;return()=>{}}}},tools:{register(){return()=>{}}},skills:{register(){return()=>{}}}},{workspaceRoot:root,registryFile:path.join(root,'.projects.json')});t.after(()=>{for(const d of dispose.reverse())d();rmSync(root,{recursive:true,force:true})});
 const request=(query={},body)=>endpoint.fetch(new Request('http://localhost/api/wtt-creation-workbench?'+new URLSearchParams(query),body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:undefined));const projectId=(await (await request({projects:'1'})).json()).activeProjectId;
 assert.equal((await request({projectFiles:''})).status,400);assert.equal((await request({projectId,projectFiles:''})).status,200);
 const made=await request({projectId},{action:'project-file-create',data:{name:'参考.md'}});assert.equal(made.status,200);const v=await (await request({projectId,projectFilePreview:'参考.md'})).json();assert.equal(v.content,'');assert.equal((await request({projectId,projectFileDownload:'参考.md',hash:v.hash})).status,200);
 writeFileSync(path.join(root,'参考.md'),'changed');assert.equal((await request({projectId,projectFileDownload:'参考.md',hash:v.hash})).status,400);assert.equal((await request({projectId,projectFiles:'.wtt-workbench'})).status,400);
 writeFileSync(path.join(root,'page.html'),'<script>alert(1)</script>');const code=await request({projectId,projectFileDownload:'page.html',preview:'1'});assert.equal(code.status,400);const download=await request({projectId,projectFileDownload:'page.html'});assert.match(download.headers.get('content-disposition'),/attachment/);
 const jpeg=spawnSync('python3',['-c','import io,sys; from PIL import Image; b=io.BytesIO(); Image.new("RGB",(8,6),(30,90,160)).save(b,format="JPEG");sys.stdout.buffer.write(b.getvalue())']);assert.equal(jpeg.status,0,jpeg.stderr.toString());
 const bytes=jpeg.stdout,hash=createHash('sha256').update(bytes).digest('hex');writeFileSync(path.join(root,'候选错名.png'),bytes);
 assert.equal((await request({projectId,projectFileDownload:'候选错名.png',hash,preview:'1'})).status,400,'ordinary import preview retains its format-match contract');
 const candidate=await request({projectId,reviewImage:'候选错名.png',hash});assert.equal(candidate.status,200);assert.equal(candidate.headers.get('content-type'),'image/jpeg');assert.equal(candidate.headers.get('x-content-type-options'),'nosniff');assert.match(candidate.headers.get('content-disposition'),/^inline/);assert.deepEqual(Buffer.from(await candidate.arrayBuffer()),bytes);assert.deepEqual(readFileSync(path.join(root,'候选错名.png')),bytes);
 for(const query of [{reviewImage:'候选错名.png',hash},{projectId,reviewImage:'候选错名.png'},{projectId,reviewImage:'../候选错名.png',hash},{projectId,reviewImage:'.wtt-workbench/a.png',hash},{projectId,reviewImage:'page.html',hash},{projectId,reviewImage:'候选错名.png',hash:'0'.repeat(64)}])assert.equal((await request(query)).status,400);
 writeFileSync(path.join(root,'损坏.png'),Buffer.from([137,80,78,71,13,10,26,10]));const damagedHash=createHash('sha256').update(readFileSync(path.join(root,'损坏.png'))).digest('hex');assert.equal((await request({projectId,reviewImage:'损坏.png',hash:damagedHash})).status,400,'valid signature alone cannot pass image decode validation');
 symlinkSync(path.join(root,'候选错名.png'),path.join(root,'链接.png'));assert.equal((await request({projectId,reviewImage:'链接.png',hash})).status,400);
 writeFileSync(path.join(root,'候选错名.png'),Buffer.from('changed'));assert.equal((await request({projectId,reviewImage:'候选错名.png',hash})).status,400);
});

test('file tree PDF pages reuse checked renderer without creating course cards',async t=>{
 const f=fixture(t),file=path.join(f.root,'预览.pdf');const made=spawnSync('python3',['-c',"import fitz,sys;d=fitz.open();d.new_page().insert_text((72,72),'File tree preview');d.save(sys.argv[1])",file],{encoding:'utf8'});assert.equal(made.status,0,made.stderr);
 const before=readFileSync(file),info=await f.files.preview('预览.pdf'),pages=await f.files.documentPreview.get('预览.pdf',info.hash);assert.equal(pages.pageCount,1);const image=await f.files.documentPreview.page('预览.pdf',info.hash,1);assert.equal(image.mime,'image/png');assert.deepEqual(image.bytes.subarray(0,8),Buffer.from([137,80,78,71,13,10,26,10]));assert.equal(f.service.canvas.getBoard(f.req.id).nodes.length,1);assert.deepEqual(readFileSync(file),before);
 await assert.rejects(f.files.documentPreview.page('预览.pdf',info.hash,2),/页码/);await assert.rejects(f.files.documentPreview.get('../预览.pdf',info.hash));
});
test('text and code references remain plain text and do not execute markup',async t=>{
 const f=fixture(t);writeFileSync(path.join(f.root,'示例.html'),'<script>not executed</script>');const v=await f.files.preview('示例.html'),r=await f.files.reference({requirementId:f.req.id,path:v.path,hash:v.hash,operationId:randomUUID()});assert.match(r.material.content,/<script>/);assert.equal(f.service.canvas.readImportedFile(r.material.id).mime,'text/plain');
});

test('IDE create preserves any suffix or no suffix, refuses content and keeps nested originals',async t=>{
 const f=fixture(t);f.files.create({name:'第一层',kind:'folder'});f.files.create({parent:'第一层',name:'第二层',kind:'folder'});
 for(const name of ['无后缀','课程.docx','演示.pptx','资料.pdf','图.png','片.mp4','数据.CSV','配置.custom-format']){
  const made=f.files.create({parent:'第一层/第二层',name});assert.equal(made.path,'第一层/第二层/'+name);assert.equal(statSync(path.join(f.root,made.path)).size,0);const preview=await f.files.preview(made.path);assert.equal(preview.empty,true);assert.equal(preview.extractionStatus,'empty');assert.equal(preview.error,undefined);
 }
 for(const content of ['正文',null,{},0]){assert.throws(()=>f.files.create({name:'不得写入.md',content}),/只创建空文件/);assert.equal(existsSync(path.join(f.root,'不得写入.md')),false)}
 writeFileSync(path.join(f.root,'第一层/第二层/课程.docx'),'original bytes');assert.throws(()=>f.files.create({parent:'第一层/第二层',name:'课程.docx'}),/已存在/);assert.equal(readFileSync(path.join(f.root,'第一层/第二层/课程.docx'),'utf8'),'original bytes');
 assert.throws(()=>f.files.create({parent:'第一层/../../',name:'越界.md'}));
});
test('project file cards expose reveal and default-app open with safe paths and text-only whitelist',async t=>{
 const root=mkdtempSync(path.join(tmpdir(),'cw37-open-'));const calls=[];
 const service=new WorkbenchService({workspaceRoot:root,projectFileLauncher:async(file,args)=>{calls.push([path.basename(file),...args])}});
 t.after(()=>{service.close();rmSync(root,{recursive:true,force:true})});
 const files=service.projectFiles;writeFileSync(path.join(root,'笔记.md'),'内容');writeFileSync(path.join(root,'报告.pdf'),'%PDF-fake');
 await files.reveal({path:'笔记.md'});await files.openExternal({path:'笔记.md'});
 assert.deepEqual(calls.map(call=>[path.basename(call[0]),...call.slice(1).map(arg=>arg.endsWith('笔记.md')?'笔记.md':arg)]),[['笔记.md','-R','笔记.md'],['笔记.md','笔记.md']]);
 await assert.rejects(files.openExternal({path:'报告.pdf'}),/右栏预览/);
 await assert.rejects(files.reveal({path:'../escape.md'}));
 await assert.rejects(files.openExternal({path:'缺失.md'}));
 assert.equal(calls.length,2);
});

test('音频流校验实际容器、选定版本和区间，拒绝伪装文件及链接', async t => {
  const {root,files} = fixture(t)
  const response = { preview:true, range:'bytes=16-63' }
  for (const [ext,mime] of Object.entries({mp3:'mpeg',wav:'wav',m4a:'mp4',aac:'aac',ogg:'ogg',opus:'ogg',flac:'flac'})) {
    const name = '试听.' + ext, file = path.join(root, name)
    const result = spawnSync('ffmpeg',['-v','error','-f','lavfi','-i','sine=duration=1',file])
    assert.equal(result.status,0,String(result.stderr))
    const bytes = readFileSync(file), hash = createHash('sha256').update(bytes).digest('hex')
    const audio = await projectStreamPreview(files,name,{hash,response})
    assert.equal(audio.status,206)
    assert.equal(audio.headers.get('content-type'),'audio/'+mime)
    assert.deepEqual(Buffer.from(await audio.arrayBuffer()),bytes.subarray(16,64))
    await assert.rejects(projectStreamPreview(files,name,{hash:'1'.repeat(64),response}),/已变化/)
  }
  writeFileSync(path.join(root,'bad.wav'),'<script>bad</script>')
  await assert.rejects(projectStreamPreview(files,'bad.wav',{response}))
  symlinkSync(path.join(root,'试听.mp3'),path.join(root,'link.mp3'))
  await assert.rejects(projectStreamPreview(files,'link.mp3',{response}),/链接/)
})
