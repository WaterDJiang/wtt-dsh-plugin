import React, { useEffect, useRef, useState } from 'react';
import { Btn } from './controls.jsx';
import { BankPanel, ExamStart } from './bank-panel.jsx';
import { Imports, Composer } from './materials.jsx';
import { CourseMarkdown } from './markdown.jsx';
import { DailyPanel, Example, LessonResult } from './coaching.jsx';
import { coaching } from './coaching.mjs';
import { AnswerSheet } from './study-desk.jsx';
import { Question, Source } from './practice.jsx';
import { ProfileBar, LearningMapPanel } from './learning-map.jsx';
import { MODEL_BATCH_SIZE, types, progress, roundScore } from './exam.mjs';
import { Projects, CopyMaterials, ReusePaper } from './projects.jsx';
import { ModelControl } from './model-control.jsx';
import manifest from '../package.json';
import logo from './wattter-agent.png';

const panel = 'wtt-course-exam';
const displayName = 'WTT 题库';
const tabs = ['学习', '考试', '题库', '知识库'];
const pct = (n, d) =>
  d ? Math.round((100 * n) / d) + '%（' + n + '/' + d + '）' : '尚未练习';
async function api(action, fields = {}, onProgress) {
  const r = await fetch(new URL('api/wtt-course-exam', document.baseURI), {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-wtt-exam': '1',
      accept: onProgress ? 'application/x-ndjson' : 'application/json' },
    body: JSON.stringify({ ...fields, action }),
  });
  if (onProgress && r.headers.get('content-type')?.includes('application/x-ndjson')) {
    const reader = r.body.pipeThrough(new TextDecoderStream()).getReader();
    let buffer = '';
    for (;;) {
      const { value, done } = await reader.read();
      if (done) throw Error('生成连接中断，请查看试卷列表后重试');
      const lines = (buffer + value).split('\n');
      buffer = lines.pop();
      for (const line of lines) {
        const event = JSON.parse(line);
        if (event.error) throw Error(event.error);
        if (event.result) return event.result;
        onProgress(`${action === 'fillBank' ? '正在扩充题库' : '正在生成试卷'}　${event.completed} / ${event.total} 题`);
      }
    }
  }
  const data = await r.json();
  if (!r.ok) throw Error(data.error || '请求失败');
  return data;
}
function Brand() {
  return <img src={logo} width={18} height={18} alt="" draggable={false} />;
}
function App({ ctx, useMobile, useDocumentPortal, botTarget }) {
  const [catalog, setCatalog] = useState({ courses: [], deleted: [], model: '' }),
    [course, setCourse] = useState(''),
    [state, S] = useState(null),
    [tab, T] = useState('考试'),
    [examView, setExamView] = useState('开始'),
    [reviewView, setReviewView] = useState('错题集'),
    [materialRole, setMaterialRole] = useState('course'),
    [page, P] = useState('home'),
    [paperId, F] = useState(''),
    [rid, R] = useState(''),
    [pos, I] = useState(0);
  const [error, E] = useState(''),
    [busy, B] = useState(false),
    [name, N] = useState(''),
    [creating, C] = useState(false),
    [filter, M] = useState('待复习');
  const [generationStatus, setGenerationStatus] = useState('');
  const [searchPaper, setSearchPaper] = useState('');
  const [selection, chooseModel] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('wtt-exam-model') || 'null');
    } catch {
      return null;
    }
  });
  const lock = useRef(false);
  const panelRef = useRef(null);
  const focused = ['quiz','example','result'].includes(page);
  const [reviewing, setReviewing] = useState(false);
  useEffect(() => {
    panelRef.current?.scrollTo(0, 0);
  }, [page, tab, examView, reviewView, rid, pos, course]);
  const run = async (fn) => {
    if (lock.current) return;
    lock.current = true;
    B(true);
    E('');
    try {
      await fn();
    } catch (e) {
      E(e.message);
    } finally {
      lock.current = false;
      B(false);
      setGenerationStatus('');
    }
  };
  const call = (action, fields = {}) => {
    const generating = ['generate', 'fillBank', 'bankVariant', 'practiceVariant'].includes(action) || (action === 'reusePaper' && fields.mode === 'fresh');
    if ((generating || ['dialogue', 'followUp', 'daily', 'weekly', 'hint', 'topicPractice'].includes(action) || (action === 'drawBank' && fields.startNow)) && state?.hostVersion !== manifest.version)
      throw Error('桌面出题服务仍在运行旧版。请完全退出 DSH 后重新打开，再生成试卷。');
    const large = generating && Object.values(fields.counts ?? {}).reduce((a, b) => a + b, 0) > MODEL_BATCH_SIZE;
    return api(action, { course, selection, ...fields }, large || action === 'fillBank' ? setGenerationStatus : undefined);
  };
  async function refresh(id = course) {
    const next = await api('state', { course: id });
    S(next);
    return next;
  }
  async function open(id) {
    await refresh(id);
    C(false);
    N('');
    setSearchPaper('');
    M('待复习');
    setExamView('开始');
    setReviewView('错题集');
    setMaterialRole('course');
    setCourse(id);
    localStorage.setItem('wtt-exam-last', id);
    T('考试');
    P('home');
    R('');
    F('');
  }
  async function load() {
    const data = await api('list');
    setCatalog(data);
    return data;
  }
  useEffect(() => {
    run(async () => {
      const data = await load();
      const id = localStorage.getItem('wtt-exam-last');
      if (data.courses.length)
        await open(
          data.courses.find((c) => c.id === id)?.id ?? data.courses[0].id,
        );
    });
  }, []);
  const visited = useRef(null);
  useEffect(() => {
    if (!botTarget?.paperId || lock.current || busy || botTarget.ticket === visited.current) return;
    visited.current = botTarget.ticket;
    if (creating || ['quiz','example','compose','copyFiles','reuse'].includes(page)) {
      E('请先完成当前操作，再从小瓦打开试卷。');
      return;
    }
    run(async () => {
      const data = await load();
      const id = botTarget.courseId;
      if (!data.courses.some(c => c.id === id)) throw Error('考试项目已移除。');
      const next = await api('state', { course:id });
      if (!next.papers.some(p => p.id === botTarget.paperId)) throw Error('试卷不可用，请核对题库。');
      S(next);
      setCourse(id);
      setSearchPaper('');
      T('考试');
      setExamView('试卷与记录');
      F(botTarget.paperId);
      P('preview');
    });
  }, [botTarget, busy]);
  const act = { call, run };
  const hasCourse = state?.docs.some((d) => d.role === 'course' && d.markdown.trim());
  const qs = new Map(state?.questions.map((q) => [q.id, q]));
  const round = state?.rounds.find((r) => r.id === rid),
    paper = state?.papers.find((p) => p.id === paperId);
  const sampleConfigs = paper?.config.filter((c) => (state.sampleVersions ?? []).includes(c.version));
  const sampleRules = state?.sampleRules?.[JSON.stringify(sampleConfigs?.map(c => c.version))];
  const scores = new Map();
  const lastPaperScore = new Map();
  for (const r of state?.rounds ?? []) {
    const score = roundScore(r, qs);
    scores.set(r.id, score);
    if (r.mode === 'start' && score.complete && !lastPaperScore.has(r.paper)) {
      lastPaperScore.set(r.paper, score.points);
    }
  }
  function nav(t) {
    T(t);
    P('home');
    E('');
  }
  const report = tab === '学习' && page === 'home' && state ? coaching(state) : null;
  function jump(index) {
    setReviewing(true);
    I(index);
    P('quiz');
  }
  function enter(r) {
    setReviewing(false);
    T(r.lesson ? '学习' : '考试');
    R(r.id);
    const idx = r.ids.findIndex(
      (id) => !r.answers[id] || r.answers[id].correct === null,
    );
    I(Math.max(0, idx));
    const showExample = r.lesson?.example && !Object.keys(r.answers).length && !r.help;
    P(idx < 0 ? 'result' : showExample ? 'example' : 'quiz');
  }
  async function start(action, paper, topic) {
    const { id } = await call(action, { paper, topic });
    const s = await refresh();
    enter(s.rounds.find((r) => r.id === id));
  }
  const attempt = (a, p, t) => run(() => start(a, p, t));
  const mutation = (action, fields) =>
    run(async () => {
      const { dueIds, ...answer } = await call(action, fields);
      S((prev) => {
        const rounds = prev.rounds.map((r) =>
          r.id === fields.round
            ? { ...r, answers: { ...r.answers, [fields.q]: answer } }
            : r,
        );
        return { ...prev, dueIds: dueIds ?? prev.dueIds, rounds, ...progress(prev.questions, rounds) };
      });
    });
  const review = round && !round.lesson && (
    <div className="ex-actions">
      <Btn
        onClick={() => jump(0)}
      >
        回看本轮
      </Btn>
      <Btn
        disabled={!state.mistakes.some((m) => m.pending)}
        onClick={() => attempt('retry', round.paper)}
      >
        重练错题
      </Btn>
      <Btn primary onClick={() => attempt('strengthen', round.paper)}>
        强化薄弱点
      </Btn>
    </div>
  );
  const modelControl = (
    <ModelControl
      ctx={ctx}
      useMobile={useMobile}
      useDocumentPortal={useDocumentPortal}
      selection={selection}
      defaultModel={catalog.model}
      load={() => api('models')}
      choose={(s) => {
        chooseModel(s);
        localStorage.setItem('wtt-exam-model', JSON.stringify(s));
      }}
    />
  );
  async function finishPaper(id) {
    T('考试');
    setExamView('试卷与记录');
    await refresh();
    F(id);
    P('preview');
  }
  const visiblePapers = (state?.papers || []).filter((p) =>
    p.title
      .toLocaleLowerCase()
      .includes(searchPaper.trim().toLocaleLowerCase()),
  );
  return (
    <main ref={panelRef} className={'wtt-exam' + (focused ? ' ex-focus' : '')}>
      {!focused && <header className="ex-head">
        <div className="ex-brand">
          <Brand />
          <h1 title={state && `界面 v${manifest.version} · 出题服务 ${state.hostVersion || "旧版"}`}>{displayName}</h1>
        </div>
        <div className="ex-actions">
          {catalog.courses.length > 0 && (
            <select
              aria-label="当前考试项目"
              disabled={busy}
              value={course}
              onChange={(e) => run(() => open(e.target.value))}
            >
              {catalog.courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          )}
          {(course || catalog.deleted?.length > 0) && (
            <Btn
              disabled={busy}
              onClick={() =>
                run(async () => {
                  await load();
                  C(false);
                  P('projects');
                })
              }
            >
              项目管理
            </Btn>
          )}
        </div>
      </header>}
      {error && (
        <div className="ex-error" role="alert">
          {error}{' '}
          <Btn
            onClick={() =>
              run(async () => {
                await load();
                if (course) await refresh();
              })
            }
          >
            刷新
          </Btn>
        </div>
      )}
      {busy && (
        <div role="status" className="ex-busy">
          {generationStatus || '正在处理…'}
        </div>
      )}
      <fieldset disabled={busy} className="ex-body">
        {(creating || (!course && !busy && page !== 'projects')) && (
          <section className="ex-box ex-stack">
            <h2>新建项目</h2>
            <label>
              项目名称
              <input
                value={name}
                onChange={(e) => N(e.target.value)}
                placeholder="例如：FDE 考试"
                maxLength={120}
              />
            </label>
            <div className="ex-actions">
              <Btn
                primary
                disabled={!name.trim()}
                onClick={() =>
                  run(async () => {
                    const { id } = await api('create', { name });
                    await load();
                    await open(id);
                    C(false);
                    N('');
                    nav('知识库');
                  })
                }
              >
                创建项目
              </Btn>
              <Btn
                onClick={() =>
                  run(async () => {
                    const { id } = await api('demo');
                    await load();
                    await open(id);
                    C(false);
                  })
                }
              >
                试做内置示例
              </Btn>
              {(course || page === 'projects') && <Btn onClick={() => C(false)}>取消</Btn>}
            </div>
          </section>
        )}
        {page === 'projects' && !creating && (
          <Projects
            projects={catalog.courses}
            deleted={catalog.deleted ?? []}
            current={course}
            onRestore={(id) => run(async () => {
              await api('restoreProject', { course: id });
              await load();
              await open(id);
            })}
            onRemove={(fields, done) => run(async () => {
              await api('deleteProject', fields);
              if (fields.mode === 'purge') localStorage.removeItem('wtt-exam-draw-' + fields.course);
              const next = await load();
              if (!next.courses.some((p) => p.id === course)) {
                if (next.courses.length) await open(next.courses[0].id);
                else {
                  localStorage.removeItem('wtt-exam-last');
                  setCourse(''); S(null); F(''); R('');
                }
              }
              P('projects');
              done();
            })}
            onCreate={() => C(true)}
            onOpen={(id) => run(() => open(id))}
            onRename={(id, name, done) =>
              run(async () => {
                await api('renameProject', { course: id, name });
                await load();
                done();
              })
            }
          />
        )}
        {state && !creating && page !== 'projects' && (
          <>
            {page === 'home' ? <nav aria-label="业务模块">
              {tabs.map((t) => (
                <button
                  type="button"
                  key={t}
                  aria-current={tab === t ? 'page' : undefined}
                  onClick={() => { if (t === '考试') setExamView('开始'); nav(t); }}
                >
                  {t}
                </button>
              ))}
            </nav> : <div className="ex-back">
              <button type="button" className="ex-link" onClick={() => reviewing && page === 'quiz' ? P('result') : nav(tab)}>
                ‹ 返回{reviewing && page === 'quiz' ? '答题卡' : tab}
              </button>
              {focused && <small>{catalog.courses.find(c => c.id === course)?.name}</small>}
            </div>}
            {tab === '考试' && page === 'home' && examView !== '开始' && <div className="ex-switch" role="group" aria-label="考试功能">
              {['开始', '试卷与记录', '复习'].map((v) => <button type="button" key={v} aria-pressed={examView === v} onClick={() => setExamView(v)}>{v}</button>)}
            </div>}
            {tab === '考试' && examView === '复习' && page === 'home' && <div className="ex-actions ex-review-links">
              {['错题集', '收藏夹', '知识点表现'].map((v) => <button type="button" className="ex-link" key={v} aria-pressed={reviewView === v} onClick={() => setReviewView(v)}>{v}{v === '收藏夹' && state.bookmarks?.length ? ` · ${state.bookmarks.length}` : ''}</button>)}
            </div>}
            {page === 'reuse' && paper ? (
              <ReusePaper
                key={paper.id}
                paper={paper}
                questions={qs}
                model={modelControl}
                act={act}
                finish={finishPaper}
                cancel={() => P('home')}
              />
            ) : page === 'copyFiles' ? (
              <CopyMaterials
                key={course}
                current={course}
                projects={catalog.courses}
                act={act}
                onDone={async (changed) => {
                  if (changed) await refresh();
                  P('home');
                }}
              />
            ) : page === 'compose' ? (
              <Composer
                refresh={refresh}
                key={course}
                docs={state.docs}
                act={act}
                model={modelControl}
                finish={finishPaper}
              />
            ) : page === 'preview' && paper ? (
              <section className="ex-box">
                <div className="ex-row">
                  <h2>{paper.title}</h2>
                  <div className="ex-actions">
                    <Btn onClick={() => P('reuse')}>复用试卷</Btn>
                    <Btn primary onClick={() => attempt('start', paper.id)}>
                      开始自测
                    </Btn>
                  </div>
                </div>
                <small>满分 100 分，每题等权。多选须全部选对。{paper.ids.some((id) => qs.get(id)?.type === 'essay') && '议论题按自评要点比例得分。'}</small>
                {!!sampleConfigs.length && (
                  <details>
                    <summary>对照样题格式</summary>
                    {sampleRules && <dl>
                      {Object.entries({ skills: '考查方式', difficulty: '难度', stemStyle: '设问结构', distractors: '干扰项设计' }).map(([key, label]) =>
                        <React.Fragment key={key}><dt>{label}</dt><dd>{sampleRules[key]}</dd></React.Fragment>)}
                    </dl>}
                    {sampleConfigs.map((c) => (
                      <Sample key={c.version} version={c.version} act={act} />
                    ))}
                  </details>
                )}
                {paper.ids.map((id, i) => {
                  const q = qs.get(id);
                  return (
                    <details key={id}>
                      <summary>
                        {i + 1}. {q.stem}
                      </summary>
                      <p>
                        {types[q.type]} · {q.topic}
                      </p>
                      {q.options.map((o, j) => (
                        <p key={j}>
                          {String.fromCharCode(65 + j)}. {o}
                        </p>
                      ))}
                      <b>
                        {q.reference ||
                          q.answer
                            .map((j) => String.fromCharCode(65 + j))
                            .join('、')}
                      </b>
                      <p>{q.explanation}</p>
                      <Source act={act} q={q} />
                      <Btn
                        onClick={() =>
                          run(async () => {
                            const replaced = await call('replace', {
                              paper: paper.id,
                              q: id,
                            });
                            await refresh();
                            F(replaced.id);
                          })
                        }
                      >
                        重出本题
                      </Btn>
                    </details>
                  );
                })}
              </section>
            ) : page === 'example' && round ? (
              <Example q={qs.get(round.lesson.example)} act={act} next={() => P('quiz')} />
            ) : page === 'quiz' && round ? (
              <Question
                key={rid + ':' + pos}
                round={rid}
                mode={round.mode}
                help={round.help?.[round.ids[pos]]}
                hint={(manual) => run(async () => {
                  const q = round.ids[pos];
                  const help = await call('hint', { round: rid, q, manual });
                  S(prev => ({ ...prev, rounds: prev.rounds.map(r => r.id === rid ?
                    { ...r, help: { ...r.help, [q]: help } } : r) }));
                })}
                q={qs.get(round.ids[pos])}
                saved={round.answers[round.ids[pos]]}
                act={act}
                profile={state.profile}
                bookmarked={state.bookmarks?.includes(round.ids[pos])}
                onToggleBookmark={() =>
                  run(async () => {
                    await call('toggleBookmark', { q: round.ids[pos] });
                    await refresh();
                  })
                }
                position={pos}
                total={round.ids.length}
                points={scores.get(rid).points}
                reviewing={reviewing}
                submit={(value) =>
                  mutation('submit', { round: rid, q: round.ids[pos], value })
                }
                self={(checks) =>
                  mutation('self', { round: rid, q: round.ids[pos], checks })
                }
                next={() =>
                  pos + 1 === round.ids.length ? P('result') : I(pos + 1)
                }
              />
            ) : page === 'result' && round ? (
              <section className="ex-box ex-stack ex-result">
                <AnswerSheet round={round} qs={qs} score={scores.get(rid)} jump={jump} />
                {round.lesson && <LessonResult round={round} qs={qs} act={act} refresh={refresh} enter={enter} back={() => nav('学习')} />}
                {review}
              </section>
            ) : report ? (
              <div className="ex-stack">
              {hasCourse || state.questions.length ? <DailyPanel report={report} qs={qs} state={state} attempt={attempt}
                act={act} refresh={refresh} bank={() => nav('题库')} /> : null}
              <section className="ex-box ex-stack">
                <LearningMapPanel topicStats={report.byTopic} topics={report.topics}
                  practiceLocal={topic => attempt('topicPractice', undefined, topic)}
                  key={course}
                  state={state}
                  act={act}
                  model={modelControl}
                  refresh={refresh}
                  onImport={() => nav('知识库')}
                  onPracticeTopic={(topic) => attempt('strengthen', undefined, topic)}
                />
              </section>
              </div>
            ) : tab === '题库' ? (
              <BankPanel key={course} state={state} act={act} model={modelControl} refresh={refresh}
                library={() => nav('知识库')} />
            ) : tab === '知识库' ? (
              <section className="ex-box ex-stack">
                <div className="ex-row"><h2>项目知识库</h2>
                  {catalog.courses.length > 1 && <Btn onClick={() => P('copyFiles')}>复用其他项目资料</Btn>}
                </div>
                <ProfileBar key={course + ':' + state.profile?.tier + ':' + state.profile?.note} profile={state.profile} act={act} refresh={refresh} />
                <div className="ex-switch" role="group" aria-label="资料分类">
                  {[
                    ['course', '课程资料 · ' + state.docs.filter((d) => d.role === 'course').length],
                    ['sample', '样题格式 · ' + state.docs.filter((d) => d.role === 'sample').length],
                  ].map(([role, label]) => <button key={role}
                    aria-pressed={materialRole === role} onClick={() => setMaterialRole(role)}>{label}</button>)}
                </div>
                <Imports key={course + materialRole} docs={state.docs} role={materialRole} act={act} refresh={refresh} />
              </section>
            ) : examView === '开始' ? (
              <ExamStart key={course} state={state} course={course} act={act} finish={finishPaper}
                scores={scores} enter={enter} attempt={attempt}
                records={() => setExamView('试卷与记录')}
                review={view => { M('待复习'); setReviewView(view); setExamView('复习'); }}
                setup={() => nav(hasCourse ? '题库' : '知识库')}
                enterRound={async (id) => { const updated = await refresh(); enter(updated.rounds.find((r) => r.id === id)); }} />
            ) : examView === '复习' && reviewView === '错题集' ? (
              <section className="ex-box ex-stack">
                {!!state.dueIds?.length && (
                  <div className="ex-mastery-summary">
                    <div className="ex-row">
                      <div>
                        <strong>今日待复习　<span className="ex-num">{state.dueIds.length} 题</span></strong>
                        <small>按间隔重复计划到期，及时巩固记忆最牢</small>
                      </div>
                      <Btn primary onClick={() => attempt('dueReview')}>开始到期复习</Btn>
                    </div>
                  </div>
                )}
                <div className="ex-row">
                  <h2>错题集</h2>
                  {filter === '待复习' && state.mistakes.some(m => m.pending) &&
                    <Btn primary onClick={() => attempt('retry')}>开始错题重练</Btn>}
                  <select
                    aria-label="订正状态"
                    value={filter}
                    onChange={(e) => M(e.target.value)}
                  >
                    <option>待复习</option>
                    <option>已订正</option>
                  </select>
                </div>
                {!state.mistakes.some(
                  (m) => m.pending === (filter === '待复习'),
                ) && <p>暂无{filter}的题目。</p>}
                {state.mistakes
                  .filter((m) => m.pending === (filter === '待复习'))
                  .map((m) => (
                    <div className="ex-file" key={m.id}>
                      <b>{qs.get(m.id).stem}</b>
                      <small>
                        {m.topic} · 错 {m.errors} 次
                      </small>
                    </div>
                  ))}
              </section>
            ) : examView === '复习' && reviewView === '收藏夹' ? (
              <section className="ex-box ex-stack">
                <div className="ex-row">
                  <h2>收藏夹</h2>
                  {!!state.bookmarks?.length && (
                    <Btn primary onClick={() => attempt('bookmarkRetry')}>重练收藏题</Btn>
                  )}
                </div>
                {!state.bookmarks?.length && <p>答题时点击「☆ 收藏」，可把蒙对或经典的题目集中到这里复习。</p>}
                {(state.bookmarks ?? []).map((id) => {
                  const q = qs.get(id);
                  if (!q) return null;
                  return (
                    <div className="ex-row" key={id}>
                      <div>
                        <b>{q.stem}</b>
                        <small>{q.topic || '未分类'} · {types[q.type]}题</small>
                      </div>
                      <Btn onClick={() => run(async () => { await call('toggleBookmark', { q: id }); await refresh(); })}>
                        取消收藏
                      </Btn>
                    </div>
                  );
                })}
              </section>
            ) : examView === '复习' ? (
              <section className="ex-box">
                <h2>知识点表现</h2>
                {!state.topics.length && (
                  <p>生成试卷后，这里会列出课程考点。</p>
                )}
                {state.topics.map((t) => (
                  <div className="ex-row" key={t.topic}>
                    <div>
                      <b>{t.topic}</b>
                      <small>
                        新题首答　{pct(t.right, t.first)}　·　错题重练　
                        {pct(t.corrected, t.retry)}
                      </small>
                    </div>
                    <Btn
                      onClick={() => attempt('strengthen', undefined, t.topic)}
                    >
                      练这个考点
                    </Btn>
                  </div>
                ))}
              </section>
            ) : (
              <section className="ex-box">
                <div className="ex-row">
                  <h2>我的试卷</h2>
                  <Btn onClick={() => hasCourse ? P('compose') : nav('知识库')}>{hasCourse ? '按材料命制试卷' : '导入课程资料'}</Btn>

                </div>
                {!state.papers.length && !hasCourse && <p>先导入课程资料，即可生成试卷。</p>}
                {state.papers.length > 1 && (
                  <input
                    aria-label="搜索试卷"
                    placeholder="搜索试卷名称"
                    type="search"
                    value={searchPaper}
                    onChange={(e) => setSearchPaper(e.target.value)}
                  />
                )}
                {!!state.papers.length && !visiblePapers.length && (
                  <p>没有匹配的试卷。</p>
                )}
                {visiblePapers.map((p) => (
                  <div className="ex-row" key={p.id}>
                    <div>
                      <b>{p.title}</b>
                      <small>
                        {p.ids.length} 题 · 满分 100 分
                        {lastPaperScore.has(p.id) && ` · 上次自测 ${lastPaperScore.get(p.id)} 分`}
                        {p.parent
                          ? ' · ' +
                            (p.reuseMode === 'existing'
                              ? '选题自'
                              : '沿用材料自') +
                            '《' +
                            (state.papers.find(
                              (parent) => parent.id === p.parent,
                            )?.title ?? '原卷') +
                            '》'
                          : ''}
                      </small>
                    </div>
                    <div className="ex-actions">
                      <Btn
                        onClick={() => {
                          F(p.id);
                          P('preview');
                        }}
                      >
                        核对试卷
                      </Btn>

                      <Btn onClick={() => attempt('start', p.id)}>开始自测</Btn>
                    </div>
                  </div>
                ))}
                {!!state.rounds.length && (
                  <>
                    <h3>练习记录</h3>
                    {state.rounds.map((r) => (
                      <div className="ex-row" key={r.id}>
                        <span>
                          {r.title} · {scores.get(r.id).complete
                            ? `得分 ${scores.get(r.id).points} / 100 分`
                            : `已评 ${scores.get(r.id).graded}/${r.ids.length} 题 · 已得 ${scores.get(r.id).points} 分`}
                        </span>
                        <Btn onClick={() => enter(r)}>
                          {scores.get(r.id).complete ? '查看结果' : '继续练习'}
                        </Btn>
                      </div>
                    ))}
                  </>
                )}
              </section>
            )}
          </>
        )}
      </fieldset>
    </main>
  );
}
function Sample({ version, act }) {
  const [text, setText] = useState('');
  return text ? (
    <CourseMarkdown text={text} />
  ) : (
    <Btn
      onClick={() =>
        act.run(async () =>
          setText((await act.call('source', { version, full: true })).markdown),
        )
      }
    >
      查看样题原文
    </Btn>
  );
}
export const name = 'wtt-course-exam-client',
  inject = ['slots', 'layout', 'locale'];
export function apply(ctx) {
  ctx.slots.inject('main', () =>
    ctx.slots.register({ name: 'main', key: panel }, ({ useMobile, useDocumentPortal, botTarget }) => (
      <App ctx={ctx} botTarget={botTarget} useMobile={useMobile} useDocumentPortal={useDocumentPortal} />
    )),
  );
  ctx.slots.inject('sidebar.panellist', () =>
    ctx.slots.register(
      { name: 'sidebar.panellist', id: panel, order: 13, label: displayName },
      Brand,
    ),
  );
}
