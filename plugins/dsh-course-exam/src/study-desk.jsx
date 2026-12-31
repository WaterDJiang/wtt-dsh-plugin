import { Btn } from './controls.jsx';

// A paper workbook, with the topic and controls kept in the actual HTML.
export function Cover({ children, study = false }) {
  return <div className="ex-cover">
    <svg className="ex-workbook" aria-hidden="true" viewBox="0 0 245 244" fill="none">
      <g stroke="#92b8ff" opacity=".38">
        <circle cx="140" cy="130" r="108" strokeDasharray="3 6" />
        <circle cx="140" cy="130" r="85"/>
        <path d="M13 153h16m-8-8v16M178 23h12m-6-6v12M199 202h18m-9-9v18" strokeWidth="2"/>
      </g>
      <circle cx="39" cy="72" r="4" fill="#68dcdb"/>
      <path fill="#ffcb72" d="m60 24 3 9 9 3-9 3-3 9-3-9-9-3 9-3z"/>
      <g transform="rotate(12 133 125)">
        <rect x="74" y="53" width="126" height="161" rx="11" fill="#0d224c"/>
        <rect x="68" y="46" width="126" height="161" rx="10" fill="#769dff"/>
        <rect x="68" y="42" width="122" height="159" rx="10" fill="#c3d7ff"/>
        <rect x="64" y="37" width="124" height="159" rx="9" fill="#f9fbff"/>
        <path d="M79 38v157" stroke="#c4d5f6"/>
        {[60,85,110,135,160,180].map(y => <g key={y}>
          <circle cx="71" cy={y} r="4" fill="#6f90ce"/>
          <path d={'M58 '+y+'h13'} stroke="#bcd9ff" strokeWidth="4" strokeLinecap="round"/>
        </g>)}
        {study ? <>
          <path d="M91 65h53m-53 9h36" stroke="#254da4" strokeWidth="5" strokeLinecap="round"/>
          <path d="M155 37v33l9-7 9 7V37" fill="#ffb645"/>
          <path d="M92 160c-10-30 74-17 74-36 0-21-60 6-60-23" stroke="#446bc3" strokeWidth="2.5" strokeDasharray="4 3"/>
          <circle cx="92" cy="160" r="8" fill="#43c5ac"/>
          <circle cx="166" cy="124" r="6" fill="#3866d3"/>
          <path d="M106 106V83" stroke="#19407e" strokeWidth="2.5"/>
          <path d="M106 83v14l22-8z" fill="#ef8856"/>
        </> : <>
          <path d="M95 59h68m-68 10h38" stroke="#254da4" strokeWidth="5" strokeLinecap="round"/>
          {[93,121,149].map((y,i)=><g key={y} transform={'translate(93 '+y+')'}>
            <rect width="15" height="15" rx="4" stroke="#8ca7d9" strokeWidth="2"/>
            {i < 2 && <path d="m3 6 5 5L19-3" stroke="#15937e" strokeWidth="3.3" strokeLinecap="round" strokeLinejoin="round"/>}
            <path d="M25 3h43m-43 9h31" stroke="#aec5ed" strokeWidth="4" strokeLinecap="round"/>
          </g>)}
        </>}
      </g>
      <g transform="translate(209 94) rotate(34)">
        <rect width="19" height="103" rx="5" fill="#f9b349"/>
        <path d="M4 15v86" stroke="#ffda82" strokeWidth="6"/>
        <path d="M16 15v86" stroke="#dd8029" strokeWidth="5"/>
        <path d="M0 102h19l-9.5 24z" fill="#ffe7c1"/>
        <path d="M6 117h7l-3.5 9z" fill="#192d52"/>
        <rect width="19" height="14" rx="5" fill="#ff937b"/>
        <path d="M0 13h19" stroke="#f9fbff" strokeWidth="6"/>
      </g>
    </svg>
    <div className="ex-cover-copy">{children}</div>
  </div>;
}

export function ReviewLinks({ state, go, due }) {
  const links = [
    ['到期复习', state.dueIds.length, state.dueIds.length ? due : () => go('错题集'), 'M12 7v5l3 2M4 5v5h5M4 10a8.5 8.5 0 1 1 1 7'],
    ['错题集', state.mistakes.filter(m => m.pending).length, () => go('错题集'), 'M6 3h12v18H6zM10 9l4 5m0-5-4 5'],
    ['收藏夹', state.bookmarks.length, () => go('收藏夹'), 'M6 4h12v17l-6-4-6 4z'],
  ];
  return <aside className="ex-rail">
    <div className="ex-row"><strong>复习</strong><button className="ex-link" type="button" onClick={() => go('知识点表现')}>知识点表现</button></div>
    {links.map(([name,count,open,path]) => <button type="button" key={name} className="ex-rail-link"
      disabled={name === '到期复习' && !count} onClick={open}>
      <svg aria-hidden="true" viewBox="0 0 24 24" width="21" height="21" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" fill="none"><path d={path}/></svg>
      {name}<span>{count} 题</span><i aria-hidden="true">›</i>
    </button>)}
  </aside>;
}

export function Recent({ state, enter, scores, records, start }) {
  const rows = state.rounds.slice(0,3);
  return <section className="ex-recent">
    <div className="ex-row"><h2>{rows.length ? '最近练习' : '我的试卷'}</h2>
      <button type="button" className="ex-link" onClick={records}>试卷与记录</button></div>
    {rows.length ? rows.map(r => {
      const score = scores.get(r.id);
      return <div className="ex-history" key={r.id}>
        <div><b>{r.title}</b><small>{r.draft ? '已答 ' + Object.keys(r.draft.values).length + ' / ' + r.ids.length + ' 题' : score.complete ? r.ids.length + ' 题' : '已完成 ' + score.graded + ' / ' + r.ids.length + ' 题'}</small></div>
        {score.complete && <strong>{score.points} 分</strong>}
        <Btn onClick={() => enter(r)}>{score.complete ? '查看结果' : r.draft ? '继续考试' : r.mode === 'exam' ? '继续自评' : '继续练习'}</Btn>
      </div>;
    }) : state.papers.slice(0,3).map(p => <div className="ex-history" key={p.id}>
      <div><b>{p.title}</b><small>{p.ids.length} 题</small></div>
      <div className="ex-actions">
        <Btn onClick={() => start('start', p.id)}>练习</Btn>
        <Btn onClick={() => start('exam', p.id)}>考试</Btn>
      </div>
    </div>)}
    {!rows.length && !state.papers.length && <small>开考后，试卷会自动保存在这里。</small>}
  </section>;
}

export function AnswerGrid({ round, qs, current, jump }) {
  const live = current != null;
  return <div className="ex-sheet" role="group" aria-label={live ? '回看已答题' : '按题号回看解析'}>
    {round.ids.map((id, i) => {
      const answer = round.answers[id];
      const number = '第 ' + (i + 1) + ' 题';
      if (i === current || answer?.correct == null) {
        return <span key={id} aria-current={i === current ? 'step' : undefined}
          aria-label={number + (i === current ? '，当前题' : '，未答')}>{i+1}</span>;
      }
      const [mark, label, icon] = !answer.correct ? ['miss', '待订正', '×']
        : answer.hints ? ['help', '用过提示', '提示'] : ['right', '答对', '✓'];
      return <button type="button" key={id} title={qs.get(id).stem}
        aria-label={number + '，' + label + '，查看解析'} data-mark={mark}
        onClick={() => jump(i)}>{i+1}<span aria-hidden="true">{icon}</span></button>;
    })}
  </div>;
}

export function AnswerSheet({ round, qs, score, jump, children }) {
  const weak = round.ids.filter(id => !round.answers[id].correct || round.answers[id].hints);
  const objective = round.ids.filter(id => qs.get(id).type !== 'essay');
  return <div className="ex-result-columns">
    <div className="ex-stack">
      <div className="ex-row">
        <div><small>{round.title}</small><h2>{['exam','start'].includes(round.mode) ? '整卷得分' : '本轮得分'}</h2>
          {!round.lesson && <small>{objective.length > 0 && '客观题答对 ' + objective.filter(id => round.answers[id].correct).length + ' / ' + objective.length}
            {objective.length < round.ids.length && '　自评题 ' + (round.ids.length - objective.length) + ' 道'}</small>}
        </div>
        <div className="ex-grade"><b>{score.points}</b> / 100 分</div>
      </div>
      <div className="ex-row">
        <strong>{weak.length ? weak.length + ' 题值得回看' : '全部独立答对'}</strong>
        {weak.length > 0 && <Btn onClick={() => jump(round.ids.indexOf(weak[0]))}>回看薄弱题</Btn>}
      </div>
      {children}
    </div>
    <section className="ex-card-pane">
      <h3>答题卡</h3>
      <AnswerGrid round={round} qs={qs} jump={jump} />
    </section>
  </div>;
}
