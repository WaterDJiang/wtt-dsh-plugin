import { useEffect, useId, useRef, useState } from 'react';
import { ExamSession, ExamCard } from './exam-session.jsx';
import { prompts } from './coaching.mjs';
import { types } from './exam.mjs';
import { AnswerGrid } from './study-desk.jsx';
import { Btn } from './controls.jsx';
import {causes} from './math.mjs';
import {photo} from './diagrams.mjs';
import { MathText,Figure,CourseMarkdown } from './markdown.jsx';
import { TopicExplainer } from './learning-map.jsx';

export function Source({ q, source = q?.source, act }) {
  const regionId = useId();
  const [section, setSection] = useState(null);
  const [open, setOpen] = useState(false);
  function toggle() {
    if (section) {
      setOpen(!open);
      return;
    }
    act.run(async () => {
      const data = await act.call('source', { version: source.version, index: source.index });
      setSection(data.section ?? { title: source.title, text: q?.quote || '找不到该段原文' });
      setOpen(true);
    });
  }
  return (
    <div className="ex-source">
      <button className="ex-source-toggle" type="button" aria-expanded={open} aria-controls={regionId} onClick={toggle}>
        <span>{open ? '收起依据' : '查看课程依据'}</span>
        <span className="ex-source-location">{source.name} · §{source.index}</span>
      </button>
      <div id={regionId} hidden={!open}>
        {open && <div className="ex-source-reading">
          <h4>{section.title || source.title}</h4>
          <CourseMarkdown text={section.text || q?.quote} />
        </div>}
      </div>
    </div>
  );
}

export function FollowUp({ q, round, act }) {
  const id = useId();
  const input = useRef(null);
  const latest = useRef(null);
  const [open, setOpen] = useState(false);
  const [turns, setTurns] = useState(null);
  const [draft, setDraft] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    if (!open || !turns || pending || error) return;
    if (turns.length) latest.current?.scrollIntoView({ block: 'nearest' });
    else input.current?.focus();
  }, [open, turns, pending, error]);
  async function load() {
    setPending(true);
    setError('');
    try {
      setTurns(await act.call('dialogue', { q: q.id, round }));
    } catch (e) {
      setError(e.message);
    } finally {
      setPending(false);
    }
  }
  async function send(message = draft.trim()) {
    if (pending || !message || !turns) return;
    setPending(true);
    setError('');
    try {
      const answer = await act.call('followUp', {
        q: q.id, round, message, after: turns.at(-1)?.turn ?? 0,
      });
      setTurns([...turns, answer]);
      if (message === draft.trim()) setDraft('');
    } catch (e) {
      setError(e.message);
    } finally {
      setPending(false);
    }
  }
  return (
    <div className="ex-follow">
      <Btn aria-expanded={open} aria-controls={id} onClick={() => {
        if (!open && !pending) load();
        setOpen(!open);
      }}>{open ? '收起追问' : '追问 AI'}</Btn>
      <div id={id} hidden={!open}>
        {open && <div className="ex-follow-body ex-stack">
          {q.figure&&<small>追问会随题目发送配图，图片可能保存在 DSH 附件中。</small>}
          {turns?.map((item, index) => (
            <div className="ex-turn" key={item.turn} ref={index === turns.length - 1 ? latest : null}>
              <div className="ex-prompt">{item.message}</div>
              <CourseMarkdown text={item.content} />
              {item.citations.map((source) => (
                <Source key={source.version + '#' + source.index} source={source} act={act} />
              ))}
            </div>
          ))}
          {error && <div role="alert" className="ex-actions">
            <span>{error}</span><Btn onClick={load}>刷新对话</Btn>
          </div>}
          {turns && <Btn disabled={pending} onClick={() => send('请按读题、提取已知条件、逐步推理、检验结论四步拆解本题。指出最容易误读的限制词，结合我的作答解释卡点，最后给一句下次可用的自问。')}>AI 分步拆题</Btn>}
          {turns&&<Btn disabled={pending} onClick={()=>send('换一种解法，说明各步依据，并验证结果。如果没有其他适合的解法，请说明原因。')}>换种解法</Btn>}
          {turns && <textarea ref={input} aria-label="追问本题" placeholder={turns.length ? '继续追问…' : '对这道题还有什么疑问？'}
            rows={2} maxLength={1000} value={draft} readOnly={pending}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && (e.metaKey || e.ctrlKey) && !e.nativeEvent.isComposing) {
                e.preventDefault();
                send();
              }
            }} />}
          <div className="ex-actions" role="status">
            {pending && <small>{turns && draft.trim() ? '正在查阅课程并回答…' : '正在读取对话…'}</small>}
            {turns && <Btn primary disabled={pending || !draft.trim()} onClick={() => send()}>发送</Btn>}
          </div>
        </div>}
      </div>
    </div>
  );
}

const letters = (items) => typeof items==="string"?items:items.map((i) => String.fromCharCode(65 + i)).join('、');

function LiveSheet({ round, qs, position }) {
  const [preview, setPreview] = useState(null);
  const pane = useRef(null);
  const lastPreview = useRef(null);
  const question = preview == null ? null : qs.get(round.ids[preview]);
  useEffect(() => {
    const el = pane.current;
    if (preview != null) {
      lastPreview.current = preview;
      el.scrollTop = 0;
      el.querySelector('button')?.focus({ preventScroll: true });
      return;
    }
    const grid = el.querySelector('.ex-sheet');
    const previous = lastPreview.current;
    if (previous != null) grid.children[previous]?.focus({ preventScroll: true });
    const resize = new ResizeObserver(() => {
      const target = grid.contains(document.activeElement) ? document.activeElement : grid.querySelector('[aria-current]');
      if (target && grid.clientHeight && grid.scrollHeight > grid.clientHeight) {
        const offset = target.getBoundingClientRect().top - grid.getBoundingClientRect().top;
        if (offset < 0 || offset + target.offsetHeight > grid.clientHeight)
          grid.scrollTop += offset - (grid.clientHeight - target.offsetHeight) / 2;
      }
    });
    resize.observe(grid);
    return () => resize.disconnect();
  }, [preview]);
  return <aside ref={pane} className="ex-live-sheet ex-card-pane" aria-label="本轮答题卡">
    {question ? <>
      <div className="ex-desk-tools">
        <h3>回看第 {preview + 1} 题</h3>
        <button type="button" className="ex-link" onClick={() => setPreview(null)}>返回答题卡</button>
      </div>
      <strong><MathText>{question.stem}</MathText></strong><Figure id={question.figure}/>
      {question.reference ? <><small>你的答案　<MathText>{round.answers[question.id].value}</MathText></small><p>参考答案　<MathText>{question.reference}</MathText></p></> : <>
        <small>你的答案　{letters(round.answers[question.id].value)}</small>
        <p>正确答案　<MathText>{question.answer.map(i => String.fromCharCode(65 + i) + ' · ' + question.options[i]).join('、')}</MathText></p>
      </>}
      <p><MathText>{question.explanation}</MathText></p>
    </> : <>
      <div className="ex-desk-tools">
        <h3>答题卡</h3>
        <small>已完成 {position} / {round.ids.length}</small>
      </div>
      <AnswerGrid round={round} qs={qs} current={position} jump={setPreview} />
      {position > 0 && <small>点击已答题号回看解析</small>}
    </>}
  </aside>;
}

function PhotoInput({act,setImage,image}){
  const input=useRef(null);
  return <>
    <input type="file" hidden accept="image/png,image/jpeg,image/webp" ref={input} onChange={e=>{
      const f=e.target.files[0];e.target.value='';
      if(f)act.run(async()=>setImage(await photo(f)));
    }}/>
    <Btn onClick={()=>input.current.click()}>{image?'更换照片':'添加手写过程'}</Btn>
    {image&&<Btn onClick={()=>setImage('')}>移除照片</Btn>}
  </>;
}

export function Question(props) {
  return props.round.draft ? (
    <ExamSession {...props}>
      {exam => <QuestionBody key={props.position} {...props} exam={exam} />}
    </ExamSession>
  ) : <QuestionBody {...props} />;
}

function QuestionBody({
  exam,
  errorCause,model,refresh,
  qs,
  round,
  help,
  hint,
  act,
  profile,
  bookmarked,
  onToggleBookmark,
  submit,
  self,
  next,
  position,
  points,
  reviewing,
}) {
  const { ids, answers, mode } = round;
  const total = ids.length;
  const q = qs.get(ids[position]);
  const saved = answers[q.id];
  const [image,showImage]=useState(exam?.photos.current[q.id] || ''),[review,setReview]=useState(null);
  function setImage(url) {
    if (exam) exam.photos.current[q.id] = url;
    showImage(url);
  }
  const empty = ['essay','fill'].includes(q.type) ? '' : [];
  const [localValue, setLocalValue] = useState(empty);
  const value = exam ? exam.values[q.id] ?? empty : localValue;
  const setValue = exam ? change => exam.change(typeof change === 'function' ? change(value) : change) : setLocalValue;
  const [checks, setChecks] = useState(q.rubric.map(() => false));
  const count = exam ? exam.answered : position + Number(saved?.correct != null);
  const advance = () => position + 1 < total ? exam.jump(position + 1) : exam.check();
  const selection = saved?.value ?? value;
  const guided = mode === 'daily' && position < total - 1;
  const steps = help?.steps || 0;
  const manual = help?.manual || 0;
  const heading = useRef(null);
  const feedback = useRef(null);
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, []);
  useEffect(() => {
    if (!saved || reviewing) return;
    const el = feedback.current;
    const panel = el?.closest('.wtt-exam');
    if (panel && el.getBoundingClientRect().top > panel.getBoundingClientRect().bottom - 230)
      el.scrollIntoView({ block: 'start' });
  }, [saved, reviewing]);
  const differences = [];
  if (saved && q.type === 'multi' && !saved.correct) {
    const missing = q.answer.filter((i) => !selection.includes(i));
    const extra = selection.filter((i) => !q.answer.includes(i));
    if (missing.length) differences.push('漏选 ' + letters(missing));
    if (extra.length) differences.push('误选 ' + letters(extra));
  }

  useEffect(() => {
    function onKeyDown(e) {
      if (e.metaKey || e.ctrlKey || e.altKey || e.isComposing || e.repeat || e.defaultPrevented) return;
      if (e.target?.closest?.('.ex-follow, [contenteditable], dialog, .ex-exam-card, :disabled') || heading.current?.closest('fieldset')?.disabled) return;
      if (e.key === 'Enter' && e.target?.closest?.('button, a, summary')) return;
      const tag = e.target?.tagName;
      if (tag === 'INPUT' && e.target.name === 'ex-answer' && e.key === 'Enter' && !saved && value.length) {
        e.preventDefault();
        exam ? advance() : submit(value);
        return;
      }
      if (tag === 'TEXTAREA' || tag === 'INPUT' || tag === 'SELECT') return;
      if (!saved && q.type !== 'essay') {
        const key = e.key.toUpperCase();
        let idx = -1;
        if (/^[1-9]$/.test(key)) idx = Number(key) - 1;
        else if (/^[A-I]$/.test(key)) idx = key.charCodeAt(0) - 65;
        if (idx >= 0 && idx < q.options.length) {
          e.preventDefault();
          setValue((prev) =>
            q.type === 'multi'
              ? prev.includes(idx) ? prev.filter((v) => v !== idx) : [...prev, idx]
              : [idx],
          );
          return;
        }
        if (e.key === 'Enter' && value.length) {
          e.preventDefault();
          exam ? advance() : submit(value);
        }
      } else if (saved && saved.correct !== null && e.key === 'Enter') {
        e.preventDefault();
        next();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [q, saved, value, submit, next, exam]);

  return (
    <section className="ex-box ex-question ex-solving">
      <div className="ex-task">
        <div className="ex-progress-track" role="progressbar" aria-label="答题进度" aria-valuemin={0} aria-valuemax={total}
          aria-valuenow={count}>
          <div className="ex-progress-fill" style={{ width: count * 100 / total + '%' }} />
        </div>
        <div className="ex-row">
          <div className="ex-actions">
            <b className="ex-kicker">{exam ? '考试 · ' : mode === 'exam' && !reviewing ? '已交卷 · ' : ''}{types[q.type]}题</b>
            <small>第 {position + 1} / {total} 题{reviewing && '　回看'}</small>
          </div>
          {onToggleBookmark && (
            <Btn onClick={onToggleBookmark}>
              {bookmarked ? '★ 已收藏' : '☆ 收藏'}
            </Btn>
          )}
        </div>
        {mode === 'daily' && <b className="ex-kicker">{guided ? '引导练习 · 共 8 分钟' : '独立检验 · 4 分钟'}</b>}
        {mode === 'weekly' && <b className="ex-kicker">每周小测 · 独立作答</b>}
        <h2 tabIndex={-1} ref={heading}><MathText>{q.stem}</MathText></h2>
        <Figure id={q.figure}/>
        {q.type==='fill'?<label className="ex-fill">你的答案
          <input aria-label="填空答案" name="ex-answer" maxLength={300} value={selection} disabled={!!saved}
            onChange={e=>setValue(e.target.value)} autoComplete="off" placeholder="数值、分数或表达式，例如 1/2"/>
        </label>:
        q.type === 'essay' ? (
          <textarea
            aria-label="你的作答" maxLength={20000}
            value={selection}
            disabled={!!saved}
            onChange={(e) => setValue(e.target.value)}
          />
        ) : (
          q.options.map((o, i) => {
            const chosen = selection.includes(i),
              correct = q.answer.includes(i);
            const tag = saved
              ? chosen && !correct
                ? '误选'
                : !chosen && correct
                  ? q.type==='multi'?'漏选':'正确项'
                  : correct
                    ? '正确项'
                    : ''
              : '';
            return (
              <label
                key={i}
                className={
                  'ex-option ' +
                  (tag === '正确项' ? 'ex-right' : tag ? 'ex-wrong' : '')
                }
              >
                <input
                  type={q.type === 'multi' ? 'checkbox' : 'radio'}
                  name="ex-answer"
                  checked={chosen}
                  disabled={!!saved}
                  onChange={() =>
                    setValue(
                      q.type === 'multi'
                        ? chosen
                          ? value.filter((v) => v !== i)
                          : [...value, i]
                        : [i],
                    )
                  }
                />
                <span className="ex-letter">{String.fromCharCode(65 + i)}</span>
                <MathText>{o}</MathText>
                {tag && <b>{tag}</b>}
              </label>
            );
          })
        )}
        {!saved&&q.type==='essay'&&<div className="ex-stack">
          <div className="ex-actions"><PhotoInput act={act} image={image} setImage={setImage}/>
          {image&&<Btn onClick={()=>act.run(async()=>{
            const result=await act.call('readMath',{task:'handwriting',image});setValue(v=>(v+'\n'+result.markdown).trim());
          })}>识别并追加到作答</Btn>}</div>
          {image&&<><Figure image={image} alt="手写过程"/>{model}<small>识别会将照片发送给当前模型，可能保存在 DSH 附件中。提交前请核对文字。</small></>}
        </div>}
        {!saved && mode === 'daily' && <div className="ex-coach-note" aria-live="polite">
          {prompts(q).slice(0, steps).map((text,i) => <p key={i}>{i+1}. {text}</p>)}
          <div className="ex-actions">
            {guided && steps < prompts(q).length &&
              <Btn onClick={() => hint(false)}>{steps ? '下一条提示' : '给我一点提示'}</Btn>}
            <Btn onClick={() => hint(true)}>记录陪练提示 +1</Btn>
            <small>{steps + manual ? '已用 ' + (steps + manual) + ' 次提示' : '使用提示后答对仍需独立复习'}</small>
          </div>
        </div>}
      </div>
      {saved && (
        <aside ref={feedback} className="ex-feedback" aria-label="本题解析" aria-live="polite">
          <div className="ex-verdict">
            <h3 className={saved.correct === false && q.type !== 'essay' ? 'ex-incorrect' : ''}>
              {q.type === 'essay'
                ? '参考答案'
                : saved.correct
                  ? saved.hints ? '提示后答对' : mode === 'daily' ? '独立答对' : '答对了'
                  : ['回答错误', ...differences].join(' · ')}
            </h3>
            {q.type !== 'essay' && <strong>正确答案　<MathText>{q.reference||letters(q.answer)}</MathText></strong>}
            {saved.correct === false && q.type !== 'essay' && (
              <small>你的答案　<MathText>{letters(selection) || '未答'}</MathText>　·　已加入错题集</small>
            )}
          </div>
          {!!saved.hints && <p>本题使用 {saved.hints} 次提示，已安排独立复习。</p>}
          {q.type === 'essay' && <>{!selection && <small>未答 · 已加入错题集</small>}<p><MathText>{q.reference}</MathText></p></>}
          <p><MathText>{q.explanation}</MathText></p>
          {saved.correct===false&&<label className="ex-actions">错因
            <select aria-label="错因" value={errorCause||''} onChange={e=>act.run(async()=>{
              await act.call('errorCause',{q:q.id,cause:e.target.value});await refresh();
            })}>
              <option value="">未标记</option>{causes.map(c=><option key={c}>{c}</option>)}
            </select>
          </label>}
          {(q.figure||q.type==='essay'||q.type==='fill')&&<details className="ex-math-check">
            <summary>AI 核对解题过程</summary>
            <div className="ex-stack">
              <div className="ex-actions"><PhotoInput act={act} setImage={v=>{setImage(v);setReview(null)}} image={image}/></div>
              {image&&<Figure image={image} alt="手写过程"/>}
              {model}
              <small>当前模型将收到题图、已提交答案及所选照片，可能留存附件并消耗额度。建议不计入分数。</small>
              <Btn onClick={()=>act.run(async()=>setReview(await act.call('mathReview',{q:q.id,round:round.id,image})))}>逐步核对</Btn>
              {review&&<>
                {review.transcript&&<MathText>{review.transcript}</MathText>}
                <ol>{review.steps.map((step,i)=><li key={i}><MathText>{step}</MathText></li>)}</ol>
                {review.cause&&review.cause!=='无'&&<b>建议错因 · {review.cause}</b>}
                <MathText>{review.advice}</MathText>
                {!!review.checks?.length&&saved.correct===null&&<Btn onClick={()=>setChecks(review.checks)}>填入建议，核对后自评</Btn>}
              </>}
            </div>
          </details>}
          {q.type === 'essay' && (
            <div>
              <h4>自评已覆盖的要点</h4>
              {q.rubric.map((s, i) => (
                <label key={i} className="ex-check">
                  <input
                    type="checkbox"
                    disabled={saved.correct !== null}
                    checked={(saved.checks ?? checks)[i]}
                    onChange={() =>
                      setChecks(checks.map((x, j) => (i === j ? !x : x)))
                    }
                  />
                  <MathText>{s}</MathText>
                </label>
              ))}
              {saved.correct !== null && (
                <p>{saved.correct ? '要点已全部覆盖' : '未覆盖要点已列入复习'}</p>
              )}
            </div>
          )}
          <Source q={q} act={act} />
          <div className="ex-help-tools">
            <FollowUp q={q} round={round.id} act={act} />
            <TopicExplainer
              topic={q.topic || '本题知识点'}
              questionId={q.id}
              sourceKeys={q.source?.key ? [q.source.key] : []}
              profile={profile}
              act={act}
              compact
            />
          </div>
        </aside>
      )}
      {exam ? <>
        <ExamCard exam={exam} round={round} qs={qs} position={position}/>
        <div className="ex-solve-bar ex-exam-nav">
          <Btn disabled={!position} onClick={() => exam.jump(position - 1)}>上一题</Btn>
          <button type="button" className="ex-link" disabled={!value.length} onClick={() => setValue(empty)}>清空本题</button>
          <Btn onClick={advance}>{position + 1 < total ? '下一题' : '检查交卷'}</Btn>
        </div>
      </> : <div className="ex-solve-bar">
        <small>{!saved && q.type === 'multi' ? '已选 ' + value.length + ' 项，全部选对才得分' :
          saved?.correct === null ? '请对照要点自评' : '已得 ' + points + ' / 100 分'}</small>
        {!saved ? (
          <Btn primary disabled={!value.length || (typeof value === 'string' && !value.trim())}
            onClick={() => submit(value)}>提交本题</Btn>
        ) : saved.correct === null ? (
          <Btn primary onClick={() => self(checks)}>保存自评</Btn>
        ) : (
          <Btn primary onClick={next}>
            {mode === 'exam' && !reviewing
              ? ids.some(id => answers[id]?.correct === null) ? '下一道待自评' : '查看考试结果'
              : position + 1 === total ? '查看结果' : '下一题'}
          </Btn>
        )}
      </div>}
      {!exam && !saved && <LiveSheet round={round} qs={qs} position={position} />}
    </section>
  );
}
