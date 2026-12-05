import { useState } from 'react';
import { types } from './exam.mjs';
import { Btn } from './controls.jsx';
export function Source({ q, act }) {
  const [data, setData] = useState(null);
  return (
    <div>
      <button
        className="ex-link"
        type="button"
        onClick={() =>
          data
            ? setData(null)
            : act.run(async () =>
                setData(
                  await act.call('source', {
                    version: q.source.version,
                    index: q.source.index,
                  }),
                ),
              )
        }
      >
        {data ? '收起依据' : '查看课程依据'} · {q.source.name} §{q.source.index}
      </button>
      {data && (
        <blockquote>
          <b>{q.source.title}</b>
          <p>{data.section?.text || q.quote}</p>
        </blockquote>
      )}
    </div>
  );
}
export function Question({
  q,
  saved,
  act,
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
  return (
    <section className="ex-box ex-question">
      <small>
        第 {position + 1} / {total} 题　·　{types[q.type]}题　·　已得 {points} / 100 分
      </small>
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
