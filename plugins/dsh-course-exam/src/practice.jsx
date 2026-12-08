import { useEffect, useId, useState } from 'react';
import { types } from './exam.mjs';
import { Btn } from './controls.jsx';
import { CourseMarkdown } from './markdown.jsx';
import { TopicExplainer } from './learning-map.jsx';

export function Source({ q, act }) {
  const regionId = useId();
  const [section, setSection] = useState(null);
  const [open, setOpen] = useState(false);
  function toggle() {
    if (section) {
      setOpen(!open);
      return;
    }
    act.run(async () => {
      const data = await act.call('source', { version: q.source.version, index: q.source.index });
      setSection(data.section ?? { title: q.source.title, text: q.quote });
      setOpen(true);
    });
  }
  return (
    <div className="ex-source">
      <button className="ex-source-toggle" type="button" aria-expanded={open} aria-controls={regionId} onClick={toggle}>
        <span>{open ? '收起依据' : '查看课程依据'}</span>
        <span className="ex-source-location">{q.source.name} · §{q.source.index}</span>
      </button>
      <div id={regionId} hidden={!open}>
        {open && <div className="ex-source-reading">
          <h4>{section.title || q.source.title}</h4>
          <CourseMarkdown text={section.text || q.quote} />
        </div>}
      </div>
    </div>
  );
}
export function Question({
  q,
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

  useEffect(() => {
    function onKeyDown(e) {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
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
                (tag === '误选' ? 'ex-wrong' : tag ? 'ex-right' : '')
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
          <h3>
            {q.type === 'essay'
              ? '参考答案'
              : saved.correct
                ? '答对了'
                : '已加入错题集'}
          </h3>
          <p>
            {q.type === 'essay'
              ? q.reference
              : '正确答案　' +
                q.answer.map((i) => String.fromCharCode(65 + i)).join('、')}
          </p>
          <p>{q.explanation}</p>
          <Source q={q} act={act} />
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
