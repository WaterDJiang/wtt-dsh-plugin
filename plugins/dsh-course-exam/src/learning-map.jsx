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
          placeholder="选填：如“三年级孩子，喜欢恐龙”或“非技术财务人员”"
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
  if (!stat || !stat.first) return { label: '未练习', cls: 'ex-badge-idle' };
  const rate = stat.right / stat.first;
  if (rate >= 0.8) return { label: `已掌握 · ${Math.round(rate * 100)}%`, cls: 'ex-badge-good' };
  return { label: `待巩固 · ${Math.round(rate * 100)}%`, cls: 'ex-badge-warn' };
}

export function LearningMapPanel({ state, act, model, refresh, onPracticeTopic }) {
  const hasCourse = state.docs.some((d) => d.role === 'course' && d.markdown.trim());
  const map = state.knowledgeMap;
  const topicStats = new Map(state.topics.map((t) => [t.topic, t]));
  const questionCountByTopic = new Map();
  for (const q of state.questions) {
    if (q.topic) questionCountByTopic.set(q.topic, (questionCountByTopic.get(q.topic) || 0) + 1);
  }

  return (
    <div className="ex-stack">
      <div className="ex-row">
        <div>
          <h3>AI 学习地图</h3>
          <small>基于当前课程资料梳理单元与知识点，并联动题库掌握度</small>
        </div>
        <div className="ex-actions">
          {model}
          <Btn
            primary
            disabled={!hasCourse}
            onClick={() =>
              act.run(async () => {
                await act.call('generateMap', { force: !!map });
                await refresh();
              })
            }
          >
            {map ? '重新生成地图' : '生成学习地图'}
          </Btn>
        </div>
      </div>
      {!hasCourse && <p>请先在「课程资料」导入带正文的文件，再生成学习地图。</p>}
      {hasCourse && !map && <p>点击「生成学习地图」，由模型将课程拆解为单元与知识点，并自动关联已有练习记录。</p>}
      {map?.units?.map((unit, ui) => (
        <div className="ex-unit" key={ui}>
          <div className="ex-unit-head">
            <strong>{unit.title}</strong>
            {unit.summary && <small>{unit.summary}</small>}
          </div>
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
                      <small>题库 {qCount} 题</small>
                    </div>
                    {onPracticeTopic && qCount > 0 && (
                      <Btn onClick={() => onPracticeTopic(pt.topic)}>练这个考点</Btn>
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
        </div>
      ))}
    </div>
  );
}
