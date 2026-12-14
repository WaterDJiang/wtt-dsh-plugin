import { useEffect, useId, useRef, useState } from 'react';
import { types } from './exam.mjs';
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
  async function send() {
    if (pending || !draft.trim() || !turns) return;
    setPending(true);
    setError('');
    try {
      const answer = await act.call('followUp', {
        q: q.id, round, message: draft.trim(), after: turns.at(-1)?.turn ?? 0,
      });
      setTurns([...turns, answer]);
      setDraft('');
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
            {turns && <Btn primary disabled={pending || !draft.trim()} onClick={send}>发送</Btn>}
          </div>
        </div>}
      </div>
    </div>
  );
}

const letters = (items) => items.map((i) => String.fromCharCode(65 + i)).join('、');

export function Question({
  q,
  round,
  saved,
  act,
  profile,
  bookmarked,
  onToggleBookmark,
  submit,
  self,
  next,
  position,
  total,
  points,
}) {
  const [value, setValue] = useState(q.type === 'essay' ? '' : []),
    [checks, setChecks] = useState(q.rubric.map(() => false));
  const selection = saved?.value ?? value;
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
    <section className="ex-box ex-question">
      <div className="ex-row">
        <small className="ex-num">
          第 {position + 1} / {total} 题　·　{types[q.type]}题　·　已得 {points} / 100 分
        </small>
        {onToggleBookmark && (
          <Btn onClick={onToggleBookmark}>
            {bookmarked ? '★ 已收藏' : '☆ 收藏'}
          </Btn>
        )}
      </div>
      <h2>{q.stem}</h2>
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
              <span>
                {String.fromCharCode(65 + i)}. {o}
              </span>
              {tag && <b>{tag}</b>}
            </label>
          );
        })
      )}
      {!saved ? (
        <Btn
          primary
          disabled={
            !value.length || (typeof value === 'string' && !value.trim())
          }
          onClick={() => submit(value)}
        >
          提交本题
        </Btn>
      ) : (
        <div className="ex-feedback" aria-live="polite">
          <h3 className={saved.correct === false && q.type !== 'essay' ? 'ex-incorrect' : ''}>
            {q.type === 'essay'
              ? '参考答案'
              : saved.correct
                ? '答对了'
                : ['回答错误', ...differences].join(' · ')}
          </h3>
          {saved.correct === false && q.type !== 'essay' && (
            <p>你的答案　{letters(selection)}　·　已加入错题集</p>
          )}
          <p>
            {q.type === 'essay'
              ? q.reference
              : '正确答案　' + letters(q.answer)}
          </p>
          <p>{q.explanation}</p>
          <Source q={q} act={act} />
          <FollowUp q={q} round={round} act={act} />
          <TopicExplainer
            topic={q.topic || '本题知识点'}
            questionId={q.id}
            sourceKeys={q.source?.key ? [q.source.key] : []}
            profile={profile}
            act={act}
            compact
          />
          {q.type === 'essay' && (
            <>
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
              {saved.correct === null ? (
                <Btn primary onClick={() => self(checks)}>
                  保存自评
                </Btn>
              ) : (
                <p>
                  {saved.correct ? '要点已全部覆盖' : '未覆盖要点已列入复习'}
                </p>
              )}
            </>
          )}
          {saved.correct !== null && (
            <Btn primary onClick={next}>
              {position + 1 === total ? '查看练习结果' : '下一题'}
            </Btn>
          )}
        </div>
      )}
    </section>
  );
}
