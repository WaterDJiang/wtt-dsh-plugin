import {Figure,MathText} from './markdown.jsx';
import { useId, useMemo, useState } from 'react';
import { defaultDraw, expansionCounts, expansionPlan, validPattern, inventory } from './bank.mjs';
import { inferCounts, types, validCounts } from './exam.mjs';
import { Btn } from './controls.jsx';
import { Cover, Recent, ReviewLinks } from './study-desk.jsx';
import { FollowUp, Source } from './practice.jsx';

function pattern(sample) {
  return sample ? expansionCounts([], inferCounts(sample.markdown), 15) : { ...defaultDraw };
}

function CountFields({ counts, setCounts, stock }) {
  const id = useId();
  return <div className="ex-counts">{Object.entries(types).map(([t, label]) =>
    <label key={t}>{label}
      <input aria-label={label} aria-describedby={stock ? id + t : undefined} type="number" min="0" max={stock ? 60 : undefined} value={counts[t]??0}
        onChange={(e) => setCounts({ ...counts, [t]: Number(e.target.value) })} />
      {stock && <small id={id + t}>可用 {stock[t]??0} 题</small>}
    </label>)}</div>;
}

function initialDraw(course, state, stock) {
  try {
    const saved = JSON.parse(localStorage.getItem('wtt-exam-draw-' + course));
    if (saved && validCounts(saved)) return saved;
  } catch {}
  const counts = pattern(state.docs.find((d) => d.role === 'sample' && d.markdown.trim()));
  if (!state.questions.length) return counts;
  for (const t of Object.keys(types)) counts[t] = Math.min(stock[t]??0, counts[t]??0);
  let remaining = Math.min(15, state.questions.length) - Object.values(counts).reduce((a, b) => a + b, 0);
  for (const t of Object.keys(types)) {
    const extra = Math.min(remaining, (stock[t]??0) - counts[t]);
    counts[t] += extra;
    remaining -= extra;
  }
  return counts;
}

export function ExamStart({ course, state, act, enterRound, finish, setup, scores, enter, records, review, attempt }) {
  const stock = inventory(state.questions);
  const [counts, setCounts] = useState(() => initialDraw(course, state, stock));
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  const missing = Object.keys(types).filter((t) => counts[t] > (stock[t]??0));
  const ready = validCounts(counts) && !missing.length;
  const [customize, setCustomize] = useState(!ready);
  const draw = (startNow, exam = false) => act.run(async () => {
    const result = await act.call('drawBank', { counts, startNow, exam });
    localStorage.setItem('wtt-exam-draw-' + course, JSON.stringify(counts));
    if (startNow) await enterRound(result.round);
    else await finish(result.id);
  });
  const unfinished = state.rounds.find(r => ['exam', 'start'].includes(r.mode) && !scores.get(r.id).complete);
  const resume = unfinished && !customize;
  const breakdown = Object.keys(types).filter(t => counts[t] > 0).map(t => types[t] + ' ' + counts[t]).join('　');
  if (!state.questions.length) return <Cover>
    <h2>准备第一场考试</h2>
    <Btn primary onClick={setup}>{state.docs.some(d => d.role === 'course' && d.markdown.trim()) ? '去题库生成题目' : '去知识库导入课程'}</Btn>
    <button type="button" className="ex-cover-link" onClick={records}>试卷与记录</button>
  </Cover>;
  return <div className="ex-stack">
    <div className="ex-desk">
      <Cover>
        <small>{resume ? '上次未完成' : '考试交卷后看答案 · 练习逐题看解析'}</small>
        <h2>{resume ? unfinished.title : total + ' 题自测'}</h2>
        <p>{resume ? (unfinished.draft ? '已答 ' + Object.keys(unfinished.draft.values).length : '已评 ' + scores.get(unfinished.id).graded) + ' / ' + unfinished.ids.length + ' 题' : breakdown || '请选择题型和数量'}</p>
        <div className="ex-actions">
          {resume ? <Btn primary onClick={() => enter(unfinished)}>
            {unfinished.draft ? '继续考试' : unfinished.mode === 'exam' ? '继续自评' : '继续练习'}
          </Btn> : <>
            <Btn primary disabled={!ready} onClick={() => draw(true, true)}>开始考试</Btn>
            <button type="button" className="ex-cover-link ex-practice-link" disabled={!ready} onClick={() => draw(true)}>开始练习</button>
          </>}
          <button type="button" aria-expanded={customize} className="ex-cover-link" onClick={() => setCustomize(!customize)}>
            {customize ? '收起设置' : resume ? '另开一卷' : '自定义组卷'}
          </button>
        </div>
      </Cover>
      <ReviewLinks state={state} go={review} due={() => attempt('dueReview')} />
    </div>
    {customize && <section className="ex-box ex-stack">
      <CountFields counts={counts} setCounts={setCounts} stock={stock} />
      <div className="ex-row">
        <small aria-live="polite">{!validCounts(counts) ? '每卷限 1–60 题，题数须为非负整数。' : missing.length ? missing.map(t => types[t] + '缺 ' + (counts[t] - (stock[t]??0)) + ' 题').join(' · ') : '共 ' + total + ' 题，优先抽取较少练过的题目。'}</small>
        <Btn disabled={!ready} onClick={() => draw(false)}>只生成试卷</Btn>
      </div>
    </section>}
    <Recent state={state} scores={scores} enter={enter} records={records} start={attempt} />
  </div>;
}

export function BankPanel({ math,state, act, model, refresh, library }) {
  const samples = state.docs.filter((d) => d.role === 'sample' && d.markdown.trim());
  const courses = state.docs.filter((d) => d.role === 'course' && d.markdown.trim());
  const [sampleVersion, setSample] = useState(samples[0]?.version ?? '');
  const [mode, setMode] = useState(samples.length ? 'sample' : 'choice');
  const [custom, setCustom] = useState({ single: 2, multi: 1, judge: 0, essay: 0 });
  const selectedText = samples.find(d => d.version === sampleVersion)?.markdown;
  const sampleCounts = useMemo(() => inferCounts(selectedText), [selectedText]);
  const counts = mode === 'custom' ? custom
    : mode === 'sample' ? sampleCounts
    : { single: 2, multi: mode === 'single' ? 0 : 1, judge: 0, essay: 0 };
  const [target, setTarget] = useState(() => (Math.floor(state.questions.length / 100) + 1) * 100);
  const [search, setSearch] = useState('');
  const [opened, setOpened] = useState(null);
  const [variantType, setVariantType] = useState('multi');
  const [expand, setExpand] = useState(false);
  const [notice, setNotice] = useState('');
  const { questions } = state;
  const amount = Number.isSafeInteger(target) ? Math.max(0, target - questions.length) : 0;
  const valid = validPattern(counts);
  const plan = expansionPlan(questions, counts, amount);
  const preview = Object.keys(types).filter(t => plan[t]).map(t => types[t] + ' ' + plan[t] + ' 道').join('、');
  const cited = new Set(questions.map((q) => q.source.version));
  const query = search.trim().toLocaleLowerCase();
  const visible = questions.filter((q) => [q.stem, q.topic, types[q.type]].some((s) => s.toLocaleLowerCase().includes(query)));
  return <section className="ex-box ex-stack">
    <div className="ex-row"><div><h2>项目题库</h2>
      <small>{questions.length} 道题 · 已覆盖 {courses.filter((d) => cited.has(d.version)).length} / {courses.length} 份课程</small></div>
      <div className="ex-actions"><Btn onClick={()=>math()}>录入原题</Btn><Btn primary aria-expanded={expand} onClick={() => setExpand(!expand)}>{expand ? '收起扩充设置' : '扩充题库'}</Btn></div>
    </div>
    {expand && <div className="ex-inset ex-stack">
      {courses.length ? <>
        {courses.some(d=>d.markdown.includes('](wtt:'))&&<small>含图课程会将对应配图发送至所选模型，图片可能保存在 DSH 附件中。</small>}
        <label>目标总题数<input type="number" min="1" value={target} onChange={(e) => setTarget(Number(e.target.value))} /></label>
        <label>整库题型比例<select value={mode} onChange={(e) => {
          if (e.target.value === 'custom') setCustom({ ...counts });
          setMode(e.target.value);
        }}>
          {!!sampleVersion && <option value="sample">按所选样题</option>}
          <option value="choice">单选和多选（2∶1）</option>
          <option value="single">仅单选</option>
          <option value="custom">自定义比例</option>
        </select></label>
        {mode === 'custom' && <div><CountFields counts={custom} setCounts={setCustom} />
          <small>填相对份数，例如单选 4、多选 2 表示 2∶1。填 0 的题型不新增。</small></div>}
        <small aria-live="polite">{!valid ? '各项填写非负整数，至少一项大于 0。'
          : !amount ? '目标总题数须为大于现有 ' + questions.length + ' 的整数。'
          : '预计新增 ' + amount + ' 道：' + preview}</small>
        <details><summary>命题设置</summary><div className="ex-stack">
          {!!samples.length && <label>样题格式<select value={sampleVersion} onChange={(e) => {
            const version = Number(e.target.value) || '';
            setSample(version);
            if (!version && mode === 'sample') setMode('choice');
            if (version && !sampleVersion && mode === 'choice') setMode('sample');
          }}><option value="">内置选择题格式</option>{samples.map((d) => <option key={d.version} value={d.version}>{d.name}</option>)}</select></label>}
          {model}
        </div></details>
        <div><Btn primary disabled={!valid || !amount}
          onClick={() => act.run(async () => {
            setNotice('');
            try {
              const result = await act.call('fillBank', { target, counts, sampleVersion: sampleVersion || null });
              setNotice('题库已有 ' + result.count + ' 题'); setExpand(false);
            } finally { await refresh(); }
          })}>生成并补入 {amount} 题</Btn></div>
      </> : <div><Btn onClick={library}>去知识库导入课程</Btn></div>}
    </div>}
    {notice && <small role="status">{notice}</small>}
    {!!questions.length && <input type="search" aria-label="搜索题目" placeholder="搜索题干、知识点或题型" value={search} onChange={(e) => setSearch(e.target.value)} />}
    <div>{visible.map((q) => <div className="ex-file" key={q.id}>
      <button className="ex-stem" aria-expanded={opened === q.id} onClick={() => setOpened(opened === q.id ? null : q.id)}><MathText>{q.stem}</MathText></button>
      <small>{types[q.type]} · {q.topic} · {q.source.name}</small>
      {opened === q.id && <div className="ex-inset ex-stack">
        <Figure id={q.figure}/>
        {q.options.map((o, i) => <span key={i}>{String.fromCharCode(65 + i)}. <MathText>{o}</MathText></span>)}
        <b>参考答案　{q.reference ? <MathText>{q.reference}</MathText> : q.answer.map((i) => String.fromCharCode(65 + i)).join('、')}</b>
        <p><MathText>{q.explanation}</MathText></p><Btn onClick={()=>math(q.id)}>图文变式 · 核对后入库</Btn><Source q={q} act={act} />
        <FollowUp q={q} act={act} />
        <details><summary>出同考点变式</summary><div className="ex-actions"><label>题型 <select value={variantType} onChange={(e) => setVariantType(e.target.value)}>
          {Object.entries(types).map(([t, label]) => <option value={t} key={t}>{label}</option>)}</select></label>{model}
          <Btn onClick={() => act.run(async () => {
            await act.call('bankVariant', { q: q.id, type: variantType }); await refresh();
            setNotice('已新增「' + q.topic + '」' + types[variantType] + '变式');
          })}>生成变式</Btn></div></details>
      </div>}
    </div>)}{!visible.length && <p>{query ? '没有匹配的题目。' : '暂无题目，可从课程资料扩充题库。'}</p>}</div>
  </section>;
}
