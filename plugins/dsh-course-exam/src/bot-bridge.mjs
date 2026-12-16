import { createHash } from 'node:crypto';
import { sections, validateQuestions } from './exam.mjs';
import { generate } from './model.mjs';
import manifest from '../package.json' with { type:'json' };

const hash = input => createHash('sha256').update(JSON.stringify(input)).digest('hex');

function blueprint({count,singleOnly}) {
  if (!Number.isInteger(count) || count<1 || count>16 || typeof singleOnly!=='boolean') throw Error('一次交接限 1 至 16 题，请确认题数与题型');
  const multi=singleOnly ? 0 : Math.floor(count/3);
  return {single:count-multi,multi,judge:0,essay:0};
}

function material({source,pages,text}) {
  if (!source?.versionId || !source.cardId || !source.projectId || !/^[0-9a-f]{64}$/.test(source.hash))
    throw Error('缺少工作台原稿版本和指纹');
  const name=source.title.slice(0,100)+' · V'+source.number+'.md';
  const markdown = (pages?.length ? pages.map(({page,title,text}) =>
    '## 第 '+page+' 页 · '+title.replace(/[\r\n]+/g,' ')+'\n'+text.replace(/^(#{1,6}\s+)/gm,' $1')
  ).join('\n\n') : text).trim();
  if (!markdown || markdown.length>500000) throw Error('指定版本无正文或过长，请按章命题');
  const sources=sections(markdown).map(s=>({...s,key:'v'+source.number+'#'+s.index,name,version:source.versionId}));
  if(!sources.length) throw Error('指定版本没有可命题的正文');
  for(const section of sources) {
    if(pages?.length) {
      const index=Number(section.title.match(/^第 (\d+) 页/)?.[1])
      section.original=pages.find(p=>p.page===index)?.text
      if(!section.original) throw Error('未能定位到原课件页面')
    } else section.original=text
  }
  return {name,markdown,sources};
}

function validated(questions,counts,sources,existing) {
  const input = questions.map(q=>({...q,source:q.source?.key}));
  const rows=validateQuestions(input,counts,sources,existing);
  for(const row of rows){
    const section=sources.find(s=>s.key===row.source.key);
    if(!section.original.includes(row.quote)||row.quote.length<Math.min(4,section.text.length))
      throw Error('引文须是同一页内可逐字定位的原文片段');
  }
  return rows;
}

// 预览只请求命题，不建材料或试卷。确认后由题库在同一事务中重新校验并保存。
export function examProvider(ctx,{db,course,transaction,putOriginal,version,contents,saveQuestions,savePaper}) {
  db.exec('CREATE TABLE IF NOT EXISTS bot_imports(operation TEXT PRIMARY KEY, course TEXT NOT NULL, fingerprint TEXT NOT NULL, receipt TEXT NOT NULL)');
  const check = ({id,epoch}) => {
    const row=course(id);
    if(row.epoch!==epoch) throw Error('考试项目已变化，请重新绑定');
    return {id:row.id,name:row.name,epoch:row.epoch};
  };
  const stems = id=> db.prepare('SELECT json_extract(data,\'$.stem\') stem FROM questions WHERE course=?').all(id);
  function receipt({operationId,target,source,count,singleOnly,questions}) {
    if(!/^[0-9a-f-]{36}$/i.test(operationId)) throw Error('交接编号无效');
    const old=db.prepare('SELECT * FROM bot_imports WHERE operation=?').get(operationId);
    if(!old) return null;
    if(old.course!==target.id || old.fingerprint!==hash({target,source,count,singleOnly,questions}))
      throw Error('该编号已用于另一份试题');
    check(target);
    const result=JSON.parse(old.receipt);
    const row=db.prepare('SELECT ids FROM papers WHERE id=? AND course=?').get(result.paperId,target.id);
    if(!row || row.ids!==JSON.stringify(result.questionIds)) throw Error('原试卷已变化，请核对题库');
    return result;
  }
  return {
    id:'wtt-course-exam', version:manifest.version, api:1, view:['courseId','paperId'],
    actions:{
      projects:{access:'read',args:[],returns:'courses'},
      preview:{access:'model',args:['target','source','count','singleOnly'],returns:'questions, citations'},
      publish:{access:'confirm',args:['operationId','target','source','questions'],returns:'courseId, paperId, questionIds'},
      receipt:{access:'read',args:['operationId','target'],returns:'verified paper'},
    },
    settings:{count:[1,16],singleOnly:[true,false]},
    projects:()=>db.prepare('SELECT id,name,epoch FROM active_courses ORDER BY name,id').all(),
    check,receipt,
    async preview({target,document,count,singleOnly,selection,mission,beforeSend},signal) {
      const {id}=check(target);
      const {sources}=material(document);
      const counts=blueprint({count,singleOnly});
      // 历史题干不发送给委托模型，返回后只在本地比对重复。
      const questions=await generate(ctx,{sources,counts,selection,existing:[],strictEvidence:true,mission,beforeSend},signal);
      signal.throwIfAborted();
      check(target);
      return validated(questions,counts,sources,stems(id));
    },
    publish(request,document) {
      const {operationId,target,source,count,singleOnly,questions}=request;
      const {id}=check(target);
      return transaction(()=>{
        const old=receipt(request);
        if(old) return old;
        for(const key of ['projectId','canvasId','cardId','versionId','number','hash'])
          if(document.source[key]!==source[key]) throw Error('采用的课件版本已发生变化');
        const {name,markdown,sources}=material(document);
        const counts=blueprint(request);
        const rows=validated(questions,counts,sources,stems(id));
        const doc=putOriginal(id,'course',name,Buffer.from(markdown));
        const versionId=version(doc,markdown,'');
        const config=[{version:versionId,workbench:source}];
        const imported=contents(id,config).sources;
        const canonical=rows.map(q=>({...q,source:versionId+'#'+q.source.index}));
        const checked=validateQuestions(canonical,counts,imported).map(q=>({...q,source:{...q.source,workbench:source}}));
        const questionIds=saveQuestions(id,checked);
        const title=source.title.slice(0,92)+' · V'+source.number+' 练习';
        const paperId=savePaper(id,title,questionIds,config);
        const result={operationId,courseId:id,paperId,questionIds,documentId:doc,versionId,title,source,count};
        db.prepare('INSERT INTO bot_imports VALUES(?,?,?,?)').run(operationId,id,hash({target,source,count,singleOnly,questions}),JSON.stringify(result));
        return result;
      });
    },
  };
}
