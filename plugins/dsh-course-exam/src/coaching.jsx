import { Figure,MathText } from './markdown.jsx';
import { Cover } from './study-desk.jsx';
import { Btn } from './controls.jsx';
import { outcomes, prompts } from './coaching.mjs';
import { worksheet, solution } from './worksheet.mjs';
import { CourseMarkdown } from './markdown.jsx';
import { FollowUp, Source } from './practice.jsx';

async function download(plan, qs, guide, act) {
  const images={};
  for(const id of plan.ids){
    const figure=qs.get(id).figure;
    if(figure&&!images[figure])images[figure]=(await act.call('figure',{id:figure})).image;
  }
  const html = worksheet(plan.topic, plan.ids.map(id => qs.get(id)), guide, images);
  const url = URL.createObjectURL(new Blob([html], { type: 'text/html;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = guide ? 'WTT-陪练指南.html' : 'WTT-学员练习.html';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

function Summary({ totals }) {
  return <span>独立答对 {totals.independent}　·　提示后答对 {totals.assisted}　·　待巩固 {totals.missed}</span>;
}

export function DailyPanel({ report, qs, state, attempt, act, refresh, bank }) {
  const { daily, weekly, totals } = report;
  if (!daily) return <section className="ex-box ex-row"><strong>先建题库，再按薄弱点安排每日专项</strong><Btn onClick={bank}>去建题库</Btn></section>;
  const count = daily.ids.length;
  const guided = count > 1;
  const base = qs.get(daily.ids.at(-1));
  const current = state.rounds.find(r => r.id === daily.round);
  const steps = [
    ...(daily.example ? [['拆解例题', 3]] : []),
    ...(guided ? [['引导练习', 8]] : []),
    ['独立检验', 4],
  ];
  const done = current ? Object.values(current.answers).filter(a => a.correct != null).length : 0;
  const phase = daily.complete ? steps.length : done >= count - 1 ? steps.length - 1 :
    daily.example && !done && !current?.help && !Object.keys(current?.answers || {}).length ? 0 : steps.length - 2;
  const activity = totals.independent + totals.assisted + totals.missed;
  return <div className="ex-stack">
    <section className="ex-desk">
      <Cover study>
        <small>{daily.complete ? '今日已完成' : daily.round ? '继续上次专项' : '今日专项'}　{daily.complete ? '' : '约 ' + steps.reduce((n,s) => n + s[1], 0) + ' 分钟'}</small>
        <h2>{daily.topic}</h2>
        <p>{current ? '已完成 ' + done + ' / ' + count + ' 题' : daily.reason}</p>
        <div className="ex-actions">
          <Btn primary onClick={() => attempt('daily')}>{daily.complete ? '查看今日结果' : daily.round ? '继续专项' : '开始专项'}</Btn>
          {!current && !daily.example && <button type="button" className="ex-cover-link" onClick={() => act.run(async () => {
            await act.call('bankVariant', { q: base.id, type: base.type });
            await refresh();
          })}>AI 补一道同考点题</button>}
        </div>
      </Cover>
      <aside className="ex-rail">
        <div className="ex-row"><strong>练习安排</strong><small>{count} 道练习</small></div>
        <ol className="ex-path">
          {steps.map(([label, minutes], i) => <li key={label} aria-current={phase === i ? 'step' : undefined} className={i < phase ? 'is-done' : ''}>
            <i aria-hidden="true">{i < phase ? '✓' : ''}</i>{label}<small>{minutes} 分钟</small></li>)}
        </ol>
        {!daily.example && <small>同考点题量有限，已缩短本次练习。</small>}
      </aside>
    </section>
    <div className="ex-desk-tools">
      {activity > 0 && <div className="ex-actions ex-totals">
        <b>近 7 天</b><Summary totals={totals} />
      </div>}
      <details className="ex-print">
        <summary>导出 A4 练习</summary>
        <div className="ex-actions">
          <Btn onClick={() => act.run(()=>download(daily, qs, false, act))}>学员卷</Btn>
          <Btn onClick={() => act.run(()=>download(daily, qs, true, act))}>陪练指南</Btn>
          <small>下载后用浏览器打开并打印</small>
        </div>
      </details>
    </div>
    {weekly && <div className="ex-history ex-week">
      <div><b>{weekly.topic}</b><small>{weekly.reason}</small></div>
      <Btn onClick={() => attempt('weekly')}>{weekly.complete ? '查看每周小测' : weekly.round ? '继续每周小测' : '每周小测 · ' + weekly.ids.length + ' 题'}</Btn>
    </div>}
  </div>;
}

export function Example({ q, act, next }) {
  return <section className="ex-box ex-question">
    <strong className="ex-kicker">拆解例题　·　3 分钟　·　不计分</strong>
    <h2><MathText>{q.stem}</MathText></h2><Figure id={q.figure}/>
    <div>{q.options.map((o,i) => <p key={i}>{String.fromCharCode(65+i)}. <MathText>{o}</MathText></p>)}</div>
    <div className="ex-coach-note"><b>先读题</b><p>{prompts(q)[0]}</p></div>
    <details className="ex-example">
      <summary>看解题思路</summary>
      <div className="ex-stack">
        <b>找条件 · {q.topic}</b>
        <CourseMarkdown text={q.quote} />
        <b>推导答案</b>
        <CourseMarkdown text={q.explanation} />
        <p>核对答案　<MathText>{solution(q)}</MathText></p>
        <Source q={q} act={act} />
        <FollowUp q={q} act={act} />
      </div>
    </details>
    <Btn primary onClick={next}>开始引导练习</Btn>
  </section>;
}

export function LessonResult({ round, qs, act, refresh, enter, back }) {
  const totals = outcomes(Object.values(round.answers));
  const weak = round.ids.filter(id => !round.answers[id].correct || round.answers[id].hints);
  const target = qs.get(weak[0] || round.ids.at(-1));
  const answer = round.answers[target.id];
  const nextStep = target.type === 'multi' && !answer.correct ?
    (target.answer.some(i => !answer.value.includes(i)) ? '逐项核对，选完后再检查有没有漏选。' : '给每个选项找依据，排除没有支持的选项。') :
    '试着不看提示说出理由。';
  return <div className="ex-stack">
    <Summary totals={totals} />
    <div className="ex-coach-note">{weak.length ?
      '下次重点练「' + target.topic + '」，' + nextStep :
      '本轮全部独立答对，下次到期再复习。'}</div>
    <div className="ex-actions">
      <Btn primary onClick={back}>返回学习</Btn>
      <Btn onClick={() => act.run(async () => {
        const result = await act.call('practiceVariant', { q: target.id, type: target.type });
        const s = await refresh();
        enter(s.rounds.find(r => r.id === result.round));
      })}>AI 换一道同考点题</Btn>
    </div>
  </div>;
}
