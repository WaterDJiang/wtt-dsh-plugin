import { useState } from 'react';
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

export function TopicExplainer({ topic, questionId, sourceKeys, profile, act, compact = false }) {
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
      setContent(res.content);
      setCached(!!res.cached);
      setOpen(true);
    });
  }

  return (
    <div className="ex-explainer">
      <div className="ex-actions">
        <Btn onClick={() => (open && content ? setOpen(false) : request(tier, false))}>
          {open && content ? '收起讲解' : compact ? '换个方式讲' : 'AI 通俗讲解'}
        </Btn>
        {open && (
          <>
            <select
              aria-label="切换讲解风格"
              value={tier}
              onChange={(e) => {
                const next = e.target.value;
                setTier(next);
                request(next, false);
              }}
            >
              {TIERS.map(([key, label]) => (
                <option key={key} value={key}>{label}</option>
              ))}
            </select>
            <Btn onClick={() => request(tier, true)}>重新生成</Btn>
          </>
        )}
      </div>
      {open && content && (
        <div className="ex-explainer-body">
          <small>{cached ? '来自本地缓存' : '刚刚生成'}</small>
          <CourseMarkdown text={content} />
        </div>
      )}
    </div>
  );
}

function masteryBadge(stat) {
  if (!stat || !stat.practiced) return { status: 'idle', label: '○ 未开始', cls: 'ex-badge-idle' };
  const rate = stat.independent / stat.practiced;
  if (rate >= 0.8) return { status: 'good', label: `✓ 已掌握 · ${Math.round(rate * 100)}%`, cls: 'ex-badge-good' };
  return { status: 'warn', label: `● 待巩固 · ${Math.round(rate * 100)}%`, cls: 'ex-badge-warn' };
}

function LocalTopics({ topics, state, practice }) {
  const [search, setSearch] = useState('');
  const [limit, setLimit] = useState(5);
  const pending = new Set(state.rounds.filter(r => r.mode === 'topicPractice' &&
    r.ids.some(id => r.answers[id]?.correct == null)).map(r => r.lesson?.topic));
  const rows = topics.filter(t => t.topic.toLowerCase().includes(search.trim().toLowerCase()));
  return <div className="ex-topic-list">
    {topics.length > 5 && <input aria-label="搜索考点" type="search" placeholder="搜索考点" value={search}
      onChange={e => { setLimit(5); setSearch(e.target.value); }} />}
    {!rows.length && <small>没找到匹配的考点，换个关键词试试。</small>}
    {rows.slice(0, limit).map(t => <div className="ex-history" key={t.topic}>
      <div>
        <b>{t.topic}</b>
        <small>{t.rows.length} 道题　{t.pending ? '待订正' : t.assisted ? '需独立复习' :
          t.practiced ? '独立答对 ' + t.independent + ' / ' + t.practiced + ' 道客观题' : '未练客观题'}</small>
      </div>
      <Btn aria-label={'练习考点 ' + t.topic} onClick={() => practice(t.topic)}>
        {pending.has(t.topic) ? '继续练习' : '练 ' + Math.min(t.rows.length, 3) + ' 题'}
      </Btn>
    </div>)}
    {rows.length > limit && <button className="ex-link" type="button" onClick={() => setLimit(limit + 10)}>查看更多考点（剩余 {rows.length-limit}）</button>}
  </div>;
}

export function LearningMapPanel({ topicStats, topics, practiceLocal, state, act, model, refresh, onImport, onPracticeTopic }) {
  const hasCourse = state.docs.some((d) => d.role === 'course' && d.markdown.trim());
  const map = state.knowledgeMap;
  const questionCountByTopic = new Map();
  for (const q of state.questions) {
    if (q.topic) questionCountByTopic.set(q.topic, (questionCountByTopic.get(q.topic) || 0) + 1);
  }

  const allPoints = map?.units?.flatMap((u) => u.points) ?? [];
  const counts = { good: 0, warn: 0, idle: 0 };
  for (const pt of allPoints) counts[masteryBadge(topicStats.get(pt.topic)).status]++;
  const masteredPct = allPoints.length ? Math.round((counts.good / allPoints.length) * 100) : 0;

  return (
    <div className="ex-stack">
      <div className="ex-row">
        <div>
          <h2>{!map && topics.length ? '按考点练习' : '学习地图'}</h2>
          <small>{map ? '按已练客观题最近一次独立答对的比例计算掌握度' : topics.length ? '共 ' + topics.length + ' 个考点，薄弱项优先' : '按课程梳理考点，逐个讲解和练习'}</small>
        </div>
        {hasCourse && <div className="ex-actions">
          {model}
          <Btn
            disabled={!hasCourse}
            onClick={() =>
              act.run(async () => {
                await act.call('generateMap', { force: !!map });
                await refresh();
              })
            }
          >
            {map ? '重新生成地图' : 'AI 生成学习地图'}
          </Btn>
        </div>}
      </div>
      {!hasCourse && (
        <div className="ex-empty">
          <p>还没有可用的课程资料。先导入讲义或课本内容，即可自动拆解学习地图。</p>
          {onImport && <Btn primary onClick={onImport}>去导入课程资料</Btn>}
        </div>
      )}
      {!map && topics.length > 0 && <LocalTopics topics={topics} state={state} practice={practiceLocal} />}
      {!!allPoints.length && (
        <div className="ex-mastery-summary" aria-label="课程掌握进度">
          <div className="ex-row">
            <strong>整体掌握度　<span className="ex-num">{masteredPct}%</span></strong>
            <small className="ex-num">
              ✓ 已掌握 {counts.good}　·　● 待巩固 {counts.warn}　·　○ 未开始 {counts.idle}
            </small>
          </div>
          <div className="ex-progress-track" role="progressbar" aria-valuenow={masteredPct} aria-valuemin={0} aria-valuemax={100}>
            <div className="ex-progress-fill" style={{ width: `${masteredPct}%` }} />
          </div>
        </div>
      )}
      {map?.units?.map((unit, ui) => (
        <details className="ex-unit" key={ui} open={ui === 0}>
          <summary className="ex-unit-head">
            <div>
              <strong>{unit.title}</strong>
              {unit.summary && <small>{unit.summary}</small>}
            </div>
            <small className="ex-num">{unit.points.length} 个知识点</small>
          </summary>
          <div className="ex-unit-points">
            {unit.points.map((pt, pi) => {
              const stat = topicStats.get(pt.topic);
              const badge = masteryBadge(stat);
              const qCount = questionCountByTopic.get(pt.topic) || 0;
              return (
                <div className="ex-point" key={pi}>
                  <div className="ex-row">
                    <div>
                      <b>{pt.topic}</b>
                      <span className={'ex-badge ' + badge.cls}>{badge.label}</span>
                      <small className="ex-num">题库 {qCount} 题</small>
                    </div>
                    {onPracticeTopic && qCount > 0 && (
                      <Btn onClick={() => onPracticeTopic(pt.topic)}>随堂微练</Btn>
                    )}
                  </div>
                  {pt.summary && <p className="ex-point-summary">{pt.summary}</p>}
                  <TopicExplainer
                    topic={pt.topic}
                    sourceKeys={pt.sourceKeys}
                    profile={state.profile}
                    act={act}
                  />
                </div>
              );
            })}
          </div>
        </details>
      ))}
    </div>
  );
}
