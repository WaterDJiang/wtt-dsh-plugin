import { useEffect, useImperativeHandle, useRef, useState } from 'react';
import { Btn } from './controls.jsx';

export function ExamSession({ round, position, move, act, exitRef, finishExam, children }) {
  const [draft, setDraft] = useState(round.draft);
  const [status, setStatus] = useState('');
  const latest = useRef(draft);
  const saved = useRef(draft);
  const revision = useRef(draft.revision);
  const pending = useRef(null);
  const dialog = useRef(null);
  const photos = useRef({});
  const scroll = useRef(0);
  const id = round.ids[position];
  const missing = round.ids.filter(q => !Object.hasOwn(draft.values, q));
  const answered = round.ids.length - missing.length;

  // Keep at most one request in flight. Edits during a write are included in the next snapshot.
  async function flush() {
    if (!pending.current && saved.current !== latest.current) {
      pending.current = (async () => {
        while (saved.current !== latest.current) {
          const snapshot = latest.current;
          const result = await act.call('saveExam', { ...snapshot, round: round.id, revision: revision.current });
          revision.current = result.revision;
          saved.current = snapshot;
        }
        setStatus('');
      })().finally(() => { pending.current = null; });
    }
    await pending.current;
    return revision.current;
  }
  useImperativeHandle(exitRef, () => flush);
  function update(values, index) {
    latest.current = { values, position: index };
    setDraft(latest.current);
    setStatus('保存中…');
    flush().catch(e => setStatus('未保存 · ' + e.message));
  }
  function change(value) {
    const values = { ...latest.current.values };
    if (typeof value === 'string' ? value.trim() : value.length) values[id] = value;
    else delete values[id];
    update(values, position);
  }
  function jump(index) {
    if (index === position) return;
    update(latest.current.values, index);
    move(index);
  }
  function confirm() {
    dialog.current.close();
    act.run(async () => {
      const rev = await flush();
      await act.call('handIn', { round: round.id, revision: rev, allowBlanks: missing.length > 0 });
      await finishExam();
    });
  }
  return <>
    {children({ answered, values: draft.values, change, jump, missing, photos, status,
      scroll, check: () => dialog.current.showModal() })}
    <dialog className="ex-hand-in" ref={dialog} aria-label="交卷确认">
      <h3>确认交卷？</h3>
      <p>已答 {answered} 题{missing.length ? '，还有 ' + missing.length + ' 题未答，未答按 0 分计入错题集。' : '，全部完成。'}交卷后无法改答。</p>
      <div className="ex-actions">
        <Btn onClick={() => dialog.current.close()}>继续检查</Btn>
        {missing.length > 0 && <Btn onClick={() => {
          dialog.current.close();
          jump(round.ids.indexOf(missing[0]));
        }}>去补答</Btn>}
        <Btn primary onClick={confirm}>确认交卷</Btn>
      </div>
    </dialog>
  </>;
}

export function ExamCard({ exam, round, position, qs }) {
  const grid = useRef(null);
  useEffect(() => {
    const el = grid.current;
    el.scrollTop = exam.scroll.current;
    function reveal() {
      const item = el.children[position];
      const y = item.getBoundingClientRect().top - el.getBoundingClientRect().top;
      if (y < 0 || y + item.offsetHeight > el.clientHeight)
        el.scrollTop += y - (el.clientHeight - item.offsetHeight) / 2;
    }
    const observer = new ResizeObserver(reveal);
    observer.observe(el);
    reveal();
    return () => observer.disconnect();
  }, [position]);
  return <aside className="ex-live-sheet ex-card-pane ex-exam-card" aria-label="考试答题卡">
    <div className="ex-desk-tools">
      <h3>答题卡</h3>
      <small aria-live="polite">已答 {exam.answered}　未答 {exam.missing.length}</small>
    </div>
    <div className="ex-sheet" ref={grid} onScroll={e => { exam.scroll.current = e.currentTarget.scrollTop; }} role="group" aria-label="选择题号">
      {round.ids.map((id,i) => {
        const value = exam.values[id];
        const q = qs.get(id);
        const label = !value ? '未答' : !Array.isArray(value) ? '已答' :
          q.type === 'judge' ? q.options[value[0]] : [...value].sort((a,b) => a-b).map(j => String.fromCharCode(65+j)).join('');
        return <button key={id} type="button" aria-current={i === position ? 'step' : undefined}
          aria-label={'第 ' + (i+1) + ' 题，' + (Array.isArray(value) ? '已选 ' : '') + label}
          title={q.stem + (value ? ' · ' + label : ' · 未答')} data-filled={!!value}
          onClick={() => exam.jump(i)}>
          {i+1}<span>{label}</span>
        </button>;
      })}
    </div>
    <div className="ex-desk-tools">
      <small role="status">{exam.status || '交卷后查看答案与解析'}</small>
      <Btn primary onClick={exam.check}>交卷</Btn>
    </div>
  </aside>;
}
