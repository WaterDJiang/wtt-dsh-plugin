import {Figure,MathText} from './markdown.jsx';
import {causes} from './math.mjs';
import { useState, useRef } from 'react';
import { RETRY_SIZE, RETRY_TITLE, types } from './exam.mjs';
import { Btn } from './controls.jsx';
import { Source, FollowUp } from './practice.jsx';

const letters = values => values.map(i => String.fromCharCode(65 + i)).join('、');

function LastError({ q, rounds, act }) {
  let last;
  for (const r of rounds) {
    const answer = r.answers[q.id];
    if (answer?.correct === false && answer.seq > (last?.seq ?? -1))
      last = { ...answer, round: r.id };
  }
  if (!last) return null;
  const essay = ['essay','fill'].includes(q.type);
  return <div className="ex-correction">
    <Figure id={q.figure}/>{!essay && q.options.map((text, i) => <div key={i}>{letters([i])}．<MathText>{text}</MathText></div>)}
    <div className="ex-comparison">
      <div><small>上次错答</small><MathText>{essay ? last.value : letters(last.value)}</MathText></div>
      <div><small>{essay ? '参考答案' : '正确答案'}</small><MathText>{essay ? q.reference : letters(q.answer)}</MathText></div>
    </div>
    <p><MathText>{q.explanation}</MathText></p>
    <Source q={q} act={act} />
    <FollowUp q={q} round={last.round} act={act} />
  </div>;
}

export function Mistakes({ state, qs, act, start, enter, back }) {
  const [cause,setCause]=useState('');
  const all = state.mistakes;
  const pendingIds = new Set(all.filter(m => m.pending).map(m => m.id));
  const pending = pendingIds.size;
  const solved = all.length - pending;
  const [todo, setTodo] = useState(pending > 0);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const [open, setOpen] = useState(null);
  const list = useRef(null);
  const query = search.trim().toLowerCase();
  const matches = all.filter(m => m.pending === todo && (!cause||state.errorCauses?.[m.id]===cause) && qs.has(m.id) &&
    (!query || (qs.get(m.id).stem + ' ' + m.topic).toLowerCase().includes(query)));
  const pages = Math.ceil(matches.length / RETRY_SIZE);
  const offset = page * RETRY_SIZE;
  const group = state.rounds.find(r => r.mode === 'retry' && r.title === RETRY_TITLE &&
    r.ids.some(id => r.answers[id]?.correct == null) &&
    r.ids.every(id => r.answers[id]?.correct != null || pendingIds.has(id)));
  const remaining = group?.ids.filter(id => group.answers[id]?.correct == null).length;
  function show(n) {
    setOpen(null);
    setPage(n);
  }
  function turn(n) {
    show(n);
    requestAnimationFrame(() => {
      list.current?.focus({ preventScroll: true });
      list.current?.scrollIntoView({ block: 'start' });
    });
  }
  return <section className="ex-mistakes">
    <div className="ex-retry-banner">
      <svg viewBox="0 0 112 96" fill="none" aria-hidden="true">
        <g transform="rotate(-13 50 53)">
          <rect x="13" y="15" width="64" height="69" rx="8" fill="#89b4ff"/>
          <path d="M24 28l9 9m0-9-9 9" stroke="#254da4" strokeWidth="4" strokeLinecap="round"/>
        </g>
        <g transform="rotate(9 62 48)">
          <rect x="34" y="11" width="61" height="75" rx="7" fill="#e5efff"/>
          <rect x="34" y="7" width="61" height="75" rx="7" fill="#fff"/>
          <path d="M46 24h26" stroke="#2455ca" strokeWidth="5" strokeLinecap="round"/>
          <path d="M46 37h37M46 47h21M46 57h14" stroke="#b6ccef" strokeWidth="4" strokeLinecap="round"/>
          <path d="M78 7v21l5-4 5 4V7" fill="#f7bc58"/>
        </g>
        <circle cx="84" cy="68" r="21" fill="#137965" stroke="#d5ffef" strokeWidth="3"/>
        <path d="M74 68l7 7 13-15" stroke="#fff" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"/>
      </svg>
      <div>
        <h2>{group ? '继续上次的错题练习' : pending ? pending + ' 道错题待订正' : solved ? '错题已全部订正' : '还没有错题'}</h2>
        <p>{group ? '已完成 ' + (group.ids.length - remaining) + ' / ' + group.ids.length + ' 题' :
          pending > RETRY_SIZE ? '优先练习出错次数最多的题目' : pending ? '独立答对后移入「已订正」' :
          solved ? '可以回看上次的作答和解析' : '答错的题目会自动收录到这里'}</p>
      </div>
      <Btn primary onClick={() => group ? enter(group) : pending ? start(true) : back()}>
        {group ? '继续练习' : pending ? '重练 ' + Math.min(pending, RETRY_SIZE) + ' 题' : '返回考试首页'}
      </Btn>
    </div>
    {!!all.length && <div ref={list} tabIndex={-1} className="ex-error-list" aria-label="错题列表" role="region">
      {Object.values(state.errorCauses||{}).some(Boolean)&&<div className="ex-actions">
        <select aria-label="按错因筛选" value={cause} onChange={e=>{setCause(e.target.value);setPage(0);setOpen(null)}}>
          <option value="">全部错因</option>{causes.map(c=><option key={c}>{c}</option>)}
        </select>
        {cause&&todo&&<Btn disabled={!all.some(m=>m.pending&&state.errorCauses[m.id]===cause)} onClick={()=>start(false,cause)}>重练「{cause}」错题</Btn>}
      </div>}
      <div className="ex-error-tools">
        <div role="group" aria-label="订正状态">
          {[true,false].map(v => <button type="button" key={String(v)} aria-pressed={todo === v}
            onClick={() => { setTodo(v); setSearch(''); show(0); }}>
            {v ? '待订正' : '已订正'} <span>{v ? pending : solved}</span>
          </button>)}
        </div>
        <input type="search" aria-label="搜索题干或知识点" placeholder="搜索题干或知识点" value={search}
          onChange={e => { setSearch(e.target.value); show(0); }} />
      </div>
      {!matches.length && <p role="status">{query ? '没有匹配的题目' : todo ? '暂无待订正的题目' : '还没有已订正的题目'}</p>}
      {matches.slice(offset, offset + RETRY_SIZE).map(m => {
        const q = qs.get(m.id);
        const expanded = m.id === open;
        return <article key={m.id}>
          <button type="button" className="ex-error-item" aria-expanded={expanded}
            onClick={e => {
              setOpen(expanded ? null : m.id);
              const el = e.currentTarget;
              if (!expanded) requestAnimationFrame(() => {
                const article = el.closest('article');
                const panel = el.closest('.wtt-exam');
                if (article && panel && article.getBoundingClientRect().bottom > panel.getBoundingClientRect().bottom)
                  el.scrollIntoView({ block: 'start' });
                else el.scrollIntoView({ block: 'nearest' });
              });
            }}>
            <span>
              <strong><MathText>{q.stem}</MathText></strong>
              <small>{types[q.type]}题<span>{m.topic || '未分类'}</span>错 {m.errors} 次 {state.errorCauses?.[m.id]}</small>
            </span>
            <span className="ex-see-error">{expanded ? '收起' : '看解析'}</span>
            <svg aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" fill="none">
              <path d="M5 8l5 5 5-5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </button>
          {expanded && <LastError q={q} rounds={state.rounds} act={act} />}
        </article>;
      })}
      {pages > 1 && <div className="ex-error-pager">
        <Btn disabled={!page} onClick={() => turn(page-1)}>上一页</Btn>
        <small role="status">第 {page+1} / {pages} 页</small>
        <Btn disabled={page+1 >= pages} onClick={() => turn(page+1)}>下一页</Btn>
      </div>}
      {todo && !query && pending > RETRY_SIZE &&
        <button className="ex-link ex-all-retry" type="button" onClick={() => start(false)}>重练全部 {pending} 题</button>}
    </div>}
  </section>;
}
