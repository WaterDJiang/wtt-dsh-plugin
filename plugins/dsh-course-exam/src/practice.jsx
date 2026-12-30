import { useEffect, useId, useRef, useState } from 'react';
import { prompts } from './coaching.mjs';
import { types } from './exam.mjs';
import { AnswerGrid } from './study-desk.jsx';
import { Btn } from './controls.jsx';
import { CourseMarkdown } from './markdown.jsx';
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

const letters = (items) => items.map((i) => String.fromCharCode(65 + i)).join('、');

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
      <strong>{question.stem}</strong>
      {question.type === 'essay' ? <p>{question.reference}</p> : <>
        <small>你的答案　{letters(round.answers[question.id].value)}</small>
        <p>正确答案　{question.answer.map(i => String.fromCharCode(65 + i) + ' · ' + question.options[i]).join('、')}</p>
      </>}
      <p>{question.explanation}</p>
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

export function Question({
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
  const [value, setValue] = useState(q.type === 'essay' ? '' : []),
    [checks, setChecks] = useState(q.rubric.map(() => false));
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
      if (e.target?.closest?.('.ex-follow, [contenteditable]')) return;
      if (e.key === 'Enter' && e.target?.closest?.('button, a, summary')) return;
      const tag = e.target?.tagName;
      if (tag === 'INPUT' && e.target.name === 'ex-answer' && e.key === 'Enter' && !saved && value.length) {
        e.preventDefault();
        submit(value);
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
          submit(value);
        }
      } else if (saved && saved.correct !== null && e.key === 'Enter') {
        e.preventDefault();
        next();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [q, saved, value, submit, next]);

  return (
    <section className="ex-box ex-question ex-solving">
      <div className="ex-task">
        <div className="ex-progress-track" role="progressbar" aria-label="答题进度" aria-valuemin={0} aria-valuemax={total}
          aria-valuenow={position + Number(saved?.correct != null)}>
          <div className="ex-progress-fill" style={{ width: (position + Number(saved?.correct != null)) * 100 / total + '%' }} />
        </div>
        <div className="ex-row">
          <div className="ex-actions">
            <b className="ex-kicker">{types[q.type]}题</b>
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
        <h2 tabIndex={-1} ref={heading}>{q.stem}</h2>
        {q.type === 'essay' ? (
          <textarea
            aria-label="你的作答"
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
                  ? '漏选'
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
                <span>{o}</span>
                {tag && <b>{tag}</b>}
              </label>
            );
          })
        )}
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
          <h3 className={saved.correct === false && q.type !== 'essay' ? 'ex-incorrect' : ''}>
            {q.type === 'essay'
              ? '参考答案'
              : saved.correct
                ? saved.hints ? '提示后答对' : mode === 'daily' ? '独立答对' : '答对了'
                : ['回答错误', ...differences].join(' · ')}
          </h3>
          {!!saved.hints && <p>本题使用 {saved.hints} 次提示，已安排独立复习。</p>}
          {saved.correct === false && q.type !== 'essay' && (
            <small>你的答案　{letters(selection)}　·　已加入错题集</small>
          )}
          {q.type === 'essay' ? <p>{q.reference}</p> : <strong>正确答案　{letters(q.answer)}</strong>}
          <p>{q.explanation}</p>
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
                  {s}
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
      <div className="ex-solve-bar">
        <small>{!saved && q.type === 'multi' ? '已选 ' + value.length + ' 项，全部选对才得分' :
          saved?.correct === null ? '请对照要点自评' : '已得 ' + points + ' / 100 分'}</small>
        {!saved ? (
          <Btn primary disabled={!value.length || (typeof value === 'string' && !value.trim())}
            onClick={() => submit(value)}>提交本题</Btn>
        ) : saved.correct === null ? (
          <Btn primary onClick={() => self(checks)}>保存自评</Btn>
        ) : (
          <Btn primary onClick={next}>
            {position + 1 === total ? '查看练习结果' : '下一题'}
          </Btn>
        )}
      </div>
      {!saved && <LiveSheet round={round} qs={qs} position={position} />}
    </section>
  );
}
