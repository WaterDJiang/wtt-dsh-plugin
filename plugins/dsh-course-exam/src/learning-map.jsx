import { useEffect, useMemo, useRef, useState } from 'react';
import { sections } from './exam.mjs';
import { Btn } from './controls.jsx';
import { CourseMarkdown } from './markdown.jsx';

export const TIERS = [
  ['primary', '小学 / 启蒙（故事与拟人）'],
  ['secondary', '初高中 / 应试（类比与口诀）'],
  ['adult', '大学 / 职场 / 考证（案例与原理）'],
];

export function ProfileBar({ profile, act, refresh }) {
  const [tier, setTier] = useState(profile?.tier || 'adult');
  const [note, setNote] = useState(profile?.note || '');
  const [savedHint, setSavedHint] = useState(false);

  const dirty = tier !== (profile?.tier || 'adult') || note.trim() !== (profile?.note || '');

  return (
    <div className="ex-profile-bar">
      <div className="ex-row">
        <strong>学员画像与讲解风格</strong>
        {savedHint && <small>已保存</small>}
      </div>
      <div className="ex-profile-fields">
        <select
          aria-label="学员档位"
          value={tier}
          onChange={(e) => { setTier(e.target.value); setSavedHint(false); }}
        >
          {TIERS.map(([key, label]) => (
            <option key={key} value={key}>{label}</option>
          ))}
        </select>
        <input
          aria-label="自定义需求补充"
          placeholder="选填：年级、教材版本、常错点或学习目标"
          value={note}
          maxLength={300}
          onChange={(e) => { setNote(e.target.value); setSavedHint(false); }}
        />
        <Btn
          primary={dirty}
          disabled={!dirty}
          onClick={() =>
            act.run(async () => {
              await act.call('saveProfile', { tier, note });
              await refresh();
              setSavedHint(true);
            })
          }
        >
          保存画像
        </Btn>
      </div>
    </div>
  );
}

export function TopicExplainer({ topic, questionId, sourceKeys, profile, act, compact = false, practice, children }) {
  const [open, setOpen] = useState(false);
  const [tier, setTier] = useState(profile?.tier || 'adult');
  const [content, setContent] = useState('');
  const [cached, setCached] = useState(false);

  function request(targetTier = tier, force = false) {
    act.run(async () => {
      const res = await act.call('explainTopic', {
        topic,
        questionId,
        sourceKeys,
        tier: targetTier,
        force,
      });
      setTier(targetTier);
      setContent(res.content);
      setCached(!!res.cached);
      setOpen(true);
    });
  }

  const actions = useRef(null);
  useEffect(() => {
    if (compact || !content) return;
    const panel = actions.current?.closest('.ex-reader');
    if (panel && panel.scrollTop) panel.scrollTop = 0;
  }, [compact, open, content]);
  return (
    <div className="ex-explainer" ref={actions}>
      <div className="ex-actions">
        <Btn aria-expanded={open} onClick={() => content ? setOpen(!open) : request()}>
          {compact ? (open ? '收起讲解' : '换个方式讲') : (open ? '看课程原文' : 'AI 通俗讲解')}
        </Btn>
        {practice}
      </div>
      {open && content ? (
        <div className="ex-explainer-body">
          <div className="ex-actions">
            <small>{cached ? '来自本地缓存' : '刚刚生成'}</small>
            <select
              aria-label="切换讲解风格"
              value={tier}
              onChange={(e) => {
                const next = e.target.value;
                request(next, false);
              }}
            >
              {TIERS.map(([key, label]) => (
                <option key={key} value={key}>{label}</option>
              ))}
            </select>
            <Btn onClick={() => request(tier, true)}>重新生成</Btn>
          </div>
          <CourseMarkdown text={content} />
        </div>
      ) : children}
    </div>
  );
}

function mastery(stat) {
  if (!stat?.practiced) return { state: 'idle', icon: '○', label: '未练客观题' };
  return stat.independent / stat.practiced >= 0.8
    ? { state: 'good', icon: '✓', label: '已掌握' }
    : { state: 'warn', icon: '◐', label: '待巩固' };
}

function Reading({ docs, keys, quote }) {
  const sources = useMemo(() => {
    const pages = new Map();
    return keys.flatMap(key => {
      const [version, index] = key.split('#').map(Number);
      const doc = docs.find(d => d.version === version && d.role === 'course');
      if (!doc) return [];
      if (!pages.has(version)) pages.set(version, sections(doc.markdown));
      const section = pages.get(version)[index-1];
      return section ? [{ ...section, name: doc.name, key }] : [];
    });
  }, [docs, keys]);
  if (!sources.length) return quote ? <div className="ex-reading"><h3>出题依据</h3><CourseMarkdown text={quote} /></div> : null;
  return <div className="ex-reading">
    <h3>课程原文</h3>
    {sources.map(s => <div key={s.key}>
      <CourseMarkdown text={s.text} />
      <small>{s.name}　§{s.index} {s.title}</small>
    </div>)}
  </div>;
}

function StudyBook({ units, state, course, act, practice, bank, mapped }) {
  const memory = 'wtt-exam-point-' + course;
  const points = units.flatMap(u => u.points);
  const [selected, select] = useState(() => localStorage.getItem(memory));
  const current = points.find(p => p.key === selected) ?? points[0];
  const unit = units[current.unit];
  const [expanded, expand] = useState(current.unit);
  const [directory, showDirectory] = useState(false);
  const [search, setSearch] = useState('');
  const tree = useRef(null);
  const reader = useRef(null);
  const query = search.trim().toLowerCase();
  const position = points.indexOf(current);
  const mastered = units.reduce((n, u) => n + u.mastered, 0);
  const ratio = Math.round(100 * mastered / points.length);
  const { topic, stat, badge } = current;
  const unfinished = state.rounds.find(r => r.mode === 'topicPractice' && r.lesson?.topic === topic &&
    r.ids.some(id => r.answers[id]?.correct == null));
  const count = stat?.rows.length ?? 0;

  useEffect(() => {
    if (reader.current) reader.current.scrollTop = 0;
  }, [current.key]);
  useEffect(() => {
    const active = tree.current?.querySelector('[aria-current]');
    if (active) {
      const box = active.getBoundingClientRect(), panel = tree.current.getBoundingClientRect();
      if (box.top < panel.top || box.bottom > panel.bottom)
        tree.current.scrollTop += box.top - panel.top - panel.height / 3;
    }
  }, [current.key, directory, query, expanded]);

  function choose(point) {
    select(point.key);
    localStorage.setItem(memory, point.key);
    expand(point.unit);
    setSearch('');
    showDirectory(false);
    requestAnimationFrame(() => reader.current?.focus({ preventScroll: true }));
  }
  const exercise = count ? <Btn primary onClick={() => {
    localStorage.setItem(memory, current.key);
    practice(topic);
  }}>{unfinished ? '继续微练' : '随堂微练 · ' + Math.min(count, 3) + ' 题'}</Btn>
    : <Btn onClick={bank}>去题库补题</Btn>;
  const matches = units.map(u => !query || u.title.toLowerCase().includes(query)
    ? u.points : u.points.filter(p => p.topic.toLowerCase().includes(query)));
  const reading = <Reading docs={state.docs} keys={current.sourceKeys} quote={stat?.rows[0]?.quote} />;
  return <div className="ex-atlas" data-directory={directory}>
    <aside className="ex-course-index" aria-label="知识点目录">
      <div className="ex-index-head">
        <div className="ex-row"><strong>{mapped ? '课程目录' : '题库考点'}</strong>
          <button type="button" className="ex-link ex-mobile-directory" onClick={() => {
            showDirectory(false);
            requestAnimationFrame(() => reader.current?.focus({ preventScroll: true }));
          }}>返回阅读</button>
        </div>
        <div className="ex-row" title="已练客观题中至少 80% 最近一次独立答对，记为已掌握"><small>已掌握 {mastered} / {points.length}</small><small>{ratio}%</small></div>
        <div className="ex-progress-track" role="progressbar" aria-label="课程掌握进度" aria-valuenow={ratio} aria-valuemin={0} aria-valuemax={100}>
          <div className="ex-progress-fill" style={{width: ratio + '%'}} />
        </div>
        {points.length > 5 && <input type="search" aria-label="搜索知识点" placeholder="搜索知识点"
          value={search} onChange={e => setSearch(e.target.value)} />}
      </div>
      <div className="ex-index-scroll" ref={tree}>
        {units.map((u,i) => {
          if (!matches[i].length) return null;
          const open = !mapped || !!query || expanded === i;
          return <div key={i}>
            {mapped && <button type="button" className="ex-chapter" title={u.summary} aria-expanded={open} disabled={!!query}
              onClick={() => expand(open ? -1 : i)}>
              <span aria-hidden="true">{open ? '⌄' : '›'}</span>{u.title}
              <small aria-label={'已掌握 ' + u.mastered + ' 个，共 ' + u.points.length + ' 个'}>{u.mastered} / {u.points.length}</small>
            </button>}
            {open && matches[i].map(point =>
              <button type="button" className="ex-node" key={point.key}
                aria-current={point === current ? 'step' : undefined}
                onClick={() => choose(point)}>
                <span className="ex-node-dot" data-level={point.badge.state} aria-label={point.badge.label}>{point.badge.icon}</span>
                {point.topic}
              </button>)}
          </div>;
        })}
        {!matches.some(rows => rows.length) && <small role="status">没有匹配的知识点</small>}
      </div>
    </aside>
    <section className="ex-reader" ref={reader} aria-label="知识点阅读" tabIndex={-1}>
      <div className="ex-route">
        <button type="button" className="ex-link ex-mobile-directory" onClick={() => {
          expand(current.unit);
          setSearch('');
          showDirectory(true);
          requestAnimationFrame(() => tree.current?.querySelector('[aria-current]')?.focus({ preventScroll: true }));
        }}>☰ 目录</button>
        <small title={unit.summary}>{unit.title}</small>
        <div className="ex-actions">
          <Btn disabled={!position} aria-label="上一个知识点" onClick={() => choose(points[position-1])}>‹</Btn>
          <small>{position+1} / {points.length}</small>
          <Btn disabled={position+1 === points.length} aria-label="下一个知识点" onClick={() => choose(points[position+1])}>›</Btn>
        </div>
      </div>
      <div className="ex-reading-title" aria-live="polite">
        <h2>{topic}</h2>
        <small>
          <span data-level={badge.state}>{badge.icon} {badge.label}</span>
          {!!stat?.practiced && <span>独立答对 {stat.independent} / {stat.practiced} 道客观题</span>}
          <span>{count ? '题库 ' + count + ' 题' : '暂无对应题目'}</span>
        </small>
      </div>
      {current.summary && <p className="ex-synopsis">{current.summary}</p>}
      {state.docs.some(d => d.role === 'course' && d.markdown.trim()) ?
        <TopicExplainer key={current.key} topic={topic} sourceKeys={current.sourceKeys} profile={state.profile}
          act={act} practice={exercise}>{reading}</TopicExplainer> : <>{exercise}{reading}</>}
    </section>
  </div>;
}

export function LearningMapPanel({ course, report, view, setView, state, act, model, refresh, onImport, practice, bank, children }) {
  const map = state.knowledgeMap;
  const hasCourse = state.docs.some(d => d.role === 'course' && d.markdown.trim());
  const [settings, toggle] = useState(false);
  const units = useMemo(() => {
    const data = map?.units ?? [{ title: '按薄弱程度排序', points: report.topics.map(t => ({ topic: t.topic })) }];
    return data.map((u,i) => {
      const points = u.points.map((p, j) => {
        const stat = report.byTopic.get(p.topic);
        const keys = p.sourceKeys ?? [...new Set((stat?.rows || []).map(q => q.source?.key).filter(Boolean))].slice(0, 4);
        const key = JSON.stringify([u.title, p.topic, ...(map ? [i, j] : [])]);
        return { ...p, unit:i, key, stat, badge:mastery(stat), sourceKeys:keys };
      });
      return { ...u, points, mastered:points.filter(p => p.badge.state === 'good').length };
    });
  }, [map, report]);
  const ready = !!units[0]?.points.length;
  const generate = <Btn primary={!ready} onClick={() => act.run(async () => {
    await act.call('generateMap', { force: !!map });
    await refresh();
    toggle(false);
  })}>{map ? '重新生成地图' : 'AI 生成学习地图'}</Btn>;
  return <>
    <div className="ex-study-top">
      <div className="ex-switch" role="group" aria-label="学习方式">
        {['学习地图','今日专项'].map(name => <button key={name} type="button" aria-pressed={view===name}
          onClick={() => { setView(name); toggle(false); }}>{name}</button>)}
      </div>
      {hasCourse && ready && view === '学习地图' &&
        <button type="button" className="ex-link" aria-expanded={settings} onClick={() => toggle(!settings)}>
          {settings ? '收起设置' : map ? '地图设置' : '生成学习地图'} {settings ? '⌃' : '⌄'}
        </button>}
    </div>
    {view === '今日专项' ? children : <>
      {settings && <div className="ex-map-settings ex-actions">{model}{generate}</div>}
      {ready ? <StudyBook key={map ? 'map' : 'topics'} units={units} course={course} state={state}
        act={act} practice={practice} bank={bank} mapped={!!map} /> :
        <section className="ex-box ex-stack">
          <h2>{hasCourse ? '整理课程知识点' : '先导入课程资料'}</h2>
          {hasCourse ? <div className="ex-actions">{model}{generate}</div> :
            <Btn primary onClick={onImport}>去导入课程资料</Btn>}
        </section>}
    </>}
  </>;
}
