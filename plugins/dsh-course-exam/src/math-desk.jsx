import { useState, useRef } from 'react';
import { Btn } from './controls.jsx';
import { types, isImageName } from './exam.mjs';
import { drawKinds, graphProblem } from './math.mjs';
import { Figure, MathText, CourseMarkdown } from './markdown.jsx';
import { photo, draw, crop } from './diagrams.mjs';

const blank = () => ({
  type: 'fill',
  stem: '',
  topic: '',
  options: [],
  answer: [],
  reference: '',
  explanation: '',
  aliases: [],
  rubric: [],
  image: '',
});
const lines = (s) =>
  s
    .split('\n')
    .map((v) => v.trim())
    .filter(Boolean);
function Cropper({ image, onCrop }) {
  const start = useRef();
  const [area, setArea] = useState(null);
  function bounds(e) {
    const rect = e.currentTarget.getBoundingClientRect();
    const limit = (v) => Math.min(1000, Math.max(0, Math.round(v * 1000)));
    const x = limit((e.clientX - rect.x) / rect.width),
      y = limit((e.clientY - rect.y) / rect.height);
    if (!start.current) return [x, y];
    const [a, b] = start.current;
    return [Math.min(x, a), Math.min(y, b), Math.max(x, a), Math.max(y, b)];
  }
  return (
    <div
      className="ex-crop"
      onPointerDown={(e) => {
        if (!e.isPrimary) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        start.current = bounds(e);
        setArea(null);
      }}
      onPointerMove={(e) => {
        if (start.current) setArea(bounds(e));
      }}
      onPointerCancel={() => {
        start.current = null;
        setArea(null);
      }}
      onPointerUp={(e) => {
        if (!start.current) return;
        const box = bounds(e);
        start.current = null;
        setArea(null);
        if (box[2] - box[0] > 5 && box[3] - box[1] > 5) onCrop(box);
      }}
    >
      <img alt="原件预览" draggable={false} src={image} />
      {area && (
        <i
          style={{
            left: area[0] / 10 + '%',
            top: area[1] / 10 + '%',
            width: (area[2] - area[0]) / 10 + '%',
            height: (area[3] - area[1]) / 10 + '%',
          }}
        />
      )}
    </div>
  );
}

function GraphForm({ add, act }) {
  const [kind, K] = useState(drawKinds[0]),
    [args, A] = useState([3, 4, 1]),
    [flip, F] = useState(false);
  return (
    <div className="ex-stack">
      <label>
        图形模板
        <select value={kind} onChange={(e) => K(e.target.value)}>
          {drawKinds.map((v) => (
            <option key={v}>{v}</option>
          ))}
        </select>
      </label>
      <div className="ex-actions">
        {(kind === drawKinds[0]
          ? ['AC', 'BC']
          : kind === drawKinds[1]
            ? ['斜率 a', '截距 b']
            : ['a', 'b', 'c']
        ).map((name, i) => (
          <label key={name}>
            {name}
            <input
              type="number"
              min={kind === drawKinds[0] ? 1 : -12}
              max="12"
              value={args[i]}
              onChange={(e) => A(args.map((v, j) => (i === j ? e.target.value : v)))}
            />
          </label>
        ))}
      </div>
      {kind === drawKinds[0] && (
        <label className="ex-check">
          <input type="checkbox" checked={flip} onChange={(e) => F(e.target.checked)} />
          左右翻转
        </label>
      )}
      <Btn
        primary
        onClick={() =>
          act.run(async () => {
            const q = graphProblem(kind, ...args.map(Number), flip);
            add([{ ...blank(), ...q, image: draw(q.drawing) }]);
          })
        }
      >
        生成图文题
      </Btn>
    </div>
  );
}

function Editor({ q, patch }) {
  const choice = !['essay', 'fill'].includes(q.type);
  const update = (k, v) => patch({ [k]: v });
  return (
    <>
      <div className="ex-fields">
        <label>
          题型
          <select
            value={q.type}
            onChange={(e) => {
              const type = e.target.value;
              patch({
                type,
                answer: [],
                options:
                  type === 'judge'
                    ? ['对', '错']
                    : ['single', 'multi'].includes(type)
                      ? ['', '', '', '']
                      : [],
              });
            }}
          >
            {Object.entries(types).map(([k, name]) => (
              <option value={k} key={k}>
                {name}
              </option>
            ))}
          </select>
        </label>
        <label>
          知识点
          <input value={q.topic} onChange={(e) => update('topic', e.target.value)} />
        </label>
      </div>
      <label>
        题干
        <textarea
          rows={3}
          value={q.stem}
          placeholder="可用 $x^2$ 输入公式"
          onChange={(e) => update('stem', e.target.value)}
        />
      </label>
      {q.stem && <MathText>{q.stem}</MathText>}
      {q.image && (
        <div>
          <Figure image={q.image} />
          <Btn onClick={() => update('image', '')}>移除配图</Btn>
        </div>
      )}
      {choice ? (
        <div className="ex-stack">
          <b>选项 · 勾选正确项</b>
          {q.options.map((v, i) => (
            <div className="ex-actions" key={i}>
              <label className="ex-check">
                <input
                  type={q.type === 'multi' ? 'checkbox' : 'radio'}
                  name="ex-key"
                  checked={q.answer.includes(i)}
                  onChange={(e) =>
                    update(
                      'answer',
                      q.type === 'multi'
                        ? e.target.checked
                          ? [...q.answer, i]
                          : q.answer.filter((n) => n !== i)
                        : [i],
                    )
                  }
                />
                {String.fromCharCode(65 + i)}
              </label>
              <input
                aria-label={'选项 ' + (i + 1)}
                readOnly={q.type === 'judge'}
                value={v}
                onChange={(e) =>
                  update(
                    'options',
                    q.options.map((s, j) => (j === i ? e.target.value : s)),
                  )
                }
              />
            </div>
          ))}
          {q.type !== 'judge' && (
            <div className="ex-actions">
              <Btn disabled={q.options.length >= 10} onClick={() => update('options', [...q.options, ''])}>
                增加选项
              </Btn>
              <Btn
                disabled={q.options.length <= 2}
                onClick={() =>
                  patch({
                    options: q.options.slice(0, -1),
                    answer: q.answer.filter((n) => n < q.options.length - 1),
                  })
                }
              >
                删末项
              </Btn>
            </div>
          )}
        </div>
      ) : (
        <>
          <label>
            标准答案
            <textarea rows={2} value={q.reference} onChange={(e) => update('reference', e.target.value)} />
          </label>
          {q.reference.includes('$') && <MathText>{q.reference}</MathText>}
          {q.type === 'essay' ? (
            <label>
              评分要点 · 每行一点
              <textarea
                value={q.rubric.join('\n')}
                onChange={(e) => update('rubric', e.target.value.split('\n'))}
              />
            </label>
          ) : (
            <details>
              <summary>其他可接受答案</summary>
              <textarea
                aria-label="其他可接受答案"
                placeholder="每行一个"
                value={q.aliases.join('\n')}
                onChange={(e) => update('aliases', e.target.value.split('\n'))}
              />
            </details>
          )}
        </>
      )}
      <label>
        分步解析
        <textarea rows={4} value={q.explanation} onChange={(e) => update('explanation', e.target.value)} />
      </label>
      {q.explanation && <MathText>{q.explanation}</MathText>}
    </>
  );
}

export function MathDesk({ state, act, model, refresh, finish, initial }) {
  const file = useRef(null);
  const [mode, M] = useState(initial ? '变式' : '原题'),
    [base, B] = useState(initial || state.questions[0]?.id || ''),
    [strategy, Strategy] = useState('换数值');
  const [src, S] = useState({}),
    [text, T] = useState(''),
    [rows, R] = useState([]),
    [idx, I] = useState(0),
    [title, N] = useState('数学练习');
  const [msg, Msg] = useState(''),
    [courseDraft, D] = useState(null);
  const editor = useRef(null);
  const q = rows[idx],
    image = src.image;
  const origin = state.docs.find((d) => d.id === src.id);
  function add(items) {
    if (!items.length) return;
    R((prev) => [...prev, ...items]);
    I(rows.length);
    requestAnimationFrame(() => editor.current?.scrollIntoView({ block: 'nearest' }));
  }
  function patch(fields) {
    R((prev) => prev.map((r, i) => (i === idx ? { ...r, ...fields, confirmed: false } : r)));
  }
  async function open(d, page = 1) {
    if (!d) {
      S({});
      T('');
      return;
    }
    let data = { id: d.id };
    if (/\.pdf$/i.test(d.name)) Object.assign(data, await act.call('pdfPage', { id: d.id, page }));
    else if (isImageName(d.name)) {
      const { base64 } = await act.call('original', { id: d.id });
      data.image = await photo(new Blob([Uint8Array.from(atob(base64), (v) => v.charCodeAt(0))]));
    }
    S(data);
    T(data.image ? '' : d.markdown);
    if (!rows.length) N(d.name.replace(/\.[^.]+$/, '').slice(0, 105) + ' · 练习');
  }
  async function upload(f) {
    if (!f) return;
    if (f.size > 12 * 1024 * 1024) throw Error('原件最大 12 MB');
    const base64 = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result.split(',')[1]);
      reader.onerror = () => reject(Error('读取失败'));
      reader.readAsDataURL(f);
    });
    const { id } = await act.call('import', { name: f.name, role: 'course', base64, examOriginal: true });
    const next = await refresh();
    await open(next.docs.find((d) => d.id === id));
  }
  async function prepare(result, page, original) {
    return Promise.all(
      result.questions.map(async (r) => {
        if (!r || typeof r.stem !== 'string') throw Error('未识别到完整题干，请重试或手动录题');
        const type = Object.hasOwn(types, r.type) ? r.type : 'fill';
        const strings = (v) => (Array.isArray(v) ? v.map(String) : []);
        const ref = result.figureOrder?.[r.imageNumber - 1];
        const attached = ref ? (await act.call('figure', { id: ref })).image : '';
        const img = await crop(page.image || attached, r.box);
        return {
          ...blank(),
          type,
          stem: r.stem,
          topic: String(r.topic || ''),
          reference: String(r.reference || ''),
          explanation: String(r.explanation || ''),
          options:
            type === 'judge' ? ['对', '错'] : ['single', 'multi'].includes(type) ? strings(r.options) : [],
          answer: Array.isArray(r.answer) ? r.answer.filter(Number.isInteger) : [],
          rubric: strings(r.rubric),
          origin: page.id,
          page: page.page,
          image: img || attached || original || '',
          uncertain: String(r.uncertain || ''),
        };
      }),
    );
  }
  async function read(all) {
    const first = all ? 1 : src.page || 1,
      last = all ? src.pages : first;
    let completed = 0;
    const controller = new AbortController();
    act.readingPages.current = controller;
    const { signal } = controller;
    try {
      for (let page = first; page <= last; page++) {
        signal.throwIfAborted();
        act.setGenerationStatus('正在识别第 ' + page + ' 页 · 已保留 ' + completed + ' 题');
        Msg('正在识别第 ' + page + ' 页');
        const data =
          src.pages && page !== src.page
            ? { ...(await act.call('pdfPage', { id: src.id, page }, signal)), id: src.id }
            : src;
        const result = await act.call(
          'readMath',
          {
            task: 'read',
            image: data.image,
            text: data.image ? '' : text,
          },
          signal,
        );
        signal.throwIfAborted();
        const items = await prepare(result, data);
        if (!completed) {
          I(rows.length);
          requestAnimationFrame(() => editor.current?.scrollIntoView({ block: 'nearest' }));
        }
        R((prev) => [...prev, ...items]);
        completed += items.length;
      }
      Msg('已识别 ' + completed + ' 题，请逐题核对');
    } catch (e) {
      Msg((signal.aborted ? '已停止，' : '') + '已保留 ' + completed + ' 道新草稿');
      if (!signal.aborted) throw e;
    } finally {
      act.readingPages.current = null;
    }
  }
  async function save() {
    const selected = rows.filter((r) => r.confirmed);
    const packed = selected.map((r) => ({
      ...r,
      aliases: lines(r.aliases.join('\n')),
      rubric: lines(r.rubric.join('\n')),
    }));
    if (JSON.stringify(packed).length > 17000000) throw Error('配图过大，请减少本批勾选题数');
    const { id } = await act.call('saveMath', { rows: packed, title });
    if (selected.length === rows.length) return finish(id);
    R(rows.filter((r) => !r.confirmed));
    I(0);
    Msg('已保存 ' + selected.length + ' 题');
    await refresh();
  }
  const count = rows.filter((v) => v.confirmed).length;
  return (
    <section className="ex-math-desk">
      <div className="ex-stack">
        <div className="ex-switch">
          {['原题', '画图出题', '变式'].map((v) => (
            <button key={v} aria-pressed={mode === v} onClick={() => M(v)}>
              {v}
            </button>
          ))}
        </div>
        {mode === '画图出题' ? (
          <GraphForm add={add} act={act} />
        ) : (
          <>
            {mode === '原题' ? (
              <>
                <div className="ex-actions">
                  <Btn onClick={() => file.current.click()}>导入试卷</Btn>
                  <input
                    ref={file}
                    hidden
                    type="file"
                    accept=".pdf,.png,.jpg,.jpeg,.webp,.md,.txt"
                    onChange={(e) => {
                      const f = e.target.files[0];
                      e.target.value = '';
                      act.run(() => upload(f));
                    }}
                  />
                  <select
                    aria-label="选择原件"
                    value={src.id || ''}
                    onChange={(e) => act.run(() => open(state.docs.find((d) => d.id === e.target.value)))}
                  >
                    <option value="">粘贴文本或图片</option>
                    {state.docs.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>
                {src.pages && (
                  <div className="ex-actions">
                    <Btn disabled={src.page === 1} onClick={() => act.run(() => open(origin, src.page - 1))}>
                      上一页
                    </Btn>
                    <span>
                      {src.page} / {src.pages}
                    </span>
                    <Btn
                      disabled={src.page === src.pages}
                      onClick={() => act.run(() => open(origin, src.page + 1))}
                    >
                      下一页
                    </Btn>
                  </div>
                )}
                {image ? (
                  <>
                    <small>在原图上拖动框选当前题的配图，避开答案。</small>
                    <Cropper
                      image={image}
                      onCrop={(box) =>
                        act.run(async () => {
                          const fields = { image: await crop(image, box), origin: src.id, page: src.page };
                          if (q) patch(fields);
                          else add([{ ...blank(), ...fields }]);
                        })
                      }
                    />
                    <div className="ex-actions">
                      <Btn
                        onClick={() =>
                          q
                            ? patch({ image, origin: src.id, page: src.page })
                            : add([{ ...blank(), image, origin: src.id, page: src.page }])
                        }
                      >
                        用整图配题
                      </Btn>
                      <Btn
                        disabled={!origin || !!courseDraft}
                        onClick={() => D({ name: origin.name, markdown: '', image })}
                      >
                        手动配文
                      </Btn>
                      <Btn
                        disabled={!origin || !!courseDraft}
                        onClick={() =>
                          act.run(async () => {
                            const { markdown } = await act.call('readMath', { task: 'transcribe', image });
                            D({ id: src.id, version: origin.version, markdown, image, name: origin.name });
                          })
                        }
                      >
                        转为图文课程
                      </Btn>
                    </div>
                  </>
                ) : (
                  <textarea
                    rows={7}
                    value={text}
                    placeholder="粘贴题目或截图，也可导入照片、PDF、Markdown"
                    aria-label="原题内容"
                    onChange={(e) => T(e.target.value)}
                    onPaste={(e) => {
                      const f = e.clipboardData.files[0];
                      if (f) {
                        e.preventDefault();
                        act.run(() => upload(f));
                      }
                    }}
                  />
                )}
                {!image && text.includes('](wtt:') && <CourseMarkdown text={text} />}
                <div className="ex-actions">
                  <Btn primary disabled={!image && !text.trim()} onClick={() => act.run(() => read(false))}>
                    {image ? '识别本页' : '识别题目'}
                  </Btn>
                  {src.pages > 1 && (
                    <Btn onClick={() => act.run(() => read(true))}>识别整卷 · {src.pages} 页</Btn>
                  )}
                  <Btn onClick={() => add([{ ...blank(), origin: src.id, page: src.page }])}>手动录题</Btn>
                </div>
              </>
            ) : (
              <>
                {base ? (
                  <>
                    <label>
                      原题
                      <select value={base} onChange={(e) => B(e.target.value)}>
                        {state.questions.map((r, i) => (
                          <option key={r.id} value={r.id}>
                            {i + 1}. {r.stem.slice(0, 50)}
                          </option>
                        ))}
                      </select>
                    </label>
                    <Figure id={state.questions.find((r) => r.id === base)?.figure} />
                    <label>
                      变式方向
                      <select value={strategy} onChange={(e) => Strategy(e.target.value)}>
                        {['换数值', '改变设问', '换应用情境', '综合运用', '降低难度', '提高难度'].map((v) => (
                          <option key={v}>{v}</option>
                        ))}
                      </select>
                    </label>
                    <Btn
                      primary
                      onClick={() =>
                        act.run(async () => {
                          const figure = state.questions.find((r) => r.id === base).figure;
                          const original = figure ? (await act.call('figure', { id: figure })).image : '';
                          add(
                            await prepare(await act.call('mathVariant', { q: base, strategy }), {}, original),
                          );
                        })
                      }
                    >
                      生成变式草稿
                    </Btn>
                  </>
                ) : (
                  <small>请先录入一道题。</small>
                )}
              </>
            )}
            {model}
            <small>AI 识别、转录和变式会发送所选图文给当前模型并消耗额度，图片可能保存在 DSH 附件中。</small>
          </>
        )}
        {courseDraft && (
          <div className="ex-stack">
            <b>课程转录 · {courseDraft.name}</b>
            <textarea
              rows={6}
              value={courseDraft.markdown}
              onChange={(e) => D({ ...courseDraft, markdown: e.target.value })}
            />
            <Figure image={courseDraft.image} alt="课程原页" />
            <CourseMarkdown text={courseDraft.markdown} />
            <div className="ex-actions">
              <Btn
                primary
                disabled={!courseDraft.markdown.trim()}
                onClick={() =>
                  act.run(async () => {
                    const { markdown, image, name } = courseDraft;
                    await act.call('import', {
                      role: 'course',
                      name: name + ' · 图文.md',
                      base64: btoa(
                        Array.from(new TextEncoder().encode('![原图](page.jpg)\n' + markdown), (v) =>
                          String.fromCharCode(v),
                        ).join(''),
                      ),
                      figures: { 'page.jpg': image },
                    });
                    D(null);
                    await refresh();
                    Msg('图文课程已保存');
                  })
                }
              >
                另存图文课程
              </Btn>
              <Btn onClick={() => D(null)}>取消</Btn>
            </div>
          </div>
        )}
      </div>
      <div className="ex-stack">
        <div ref={editor} className="ex-row">
          <h3>{rows.length ? '核对题目 · ' + (idx + 1) + ' / ' + rows.length : '待核对'}</h3>
          {q && (
            <Btn
              onClick={() => {
                R(rows.filter((_, i) => i !== idx));
                I(Math.max(0, idx - 1));
              }}
            >
              移除此题
            </Btn>
          )}
        </div>
        {msg && <small role="status">{msg}</small>}
        {!q ? (
          <div className="ex-inset">
            <p>
              {mode === '画图出题'
                ? '设置参数，预览图形和解题步骤。'
                : mode === '变式'
                  ? '选择原题和变式方向，生成后可修改题目。'
                  : '选择原件识别，或手动录题。'}
            </p>
            <small>核对后会同时生成试卷和课程笔记。</small>
          </div>
        ) : (
          <>
            <div className="ex-actions ex-math-index">
              {rows.map((r, i) => (
                <button
                  type="button"
                  aria-current={i === idx}
                  key={i}
                  onClick={() => {
                    I(i);
                    if (r.origin && r.page && (r.page !== src.page || r.origin !== src.id))
                      act.run(() =>
                        open(
                          state.docs.find((d) => d.id === r.origin),
                          r.page,
                        ),
                      );
                  }}
                >
                  {i + 1}
                  {r.confirmed ? ' ✓' : ''}
                </button>
              ))}
            </div>
            {(q.uncertain || q.page) && (
              <small>
                {q.page ? '原卷第 ' + q.page + ' 页　' : ''}
                {q.uncertain}
              </small>
            )}
            <Editor q={q} patch={patch} />
            <label className="ex-check">
              <input
                type="checkbox"
                checked={!!q.confirmed}
                onChange={(e) =>
                  R(rows.map((v, i) => (i === idx ? { ...v, confirmed: e.target.checked } : v)))
                }
              />
              已核对本题和配图
            </label>
            <div className="ex-actions">
              <input
                aria-label="试卷名称"
                maxLength={120}
                value={title}
                onChange={(e) => N(e.target.value)}
              />
              <Btn primary disabled={!count || count > 60} onClick={() => act.run(save)}>
                入库并组卷 · {count} 题
              </Btn>
            </div>
            <small>一次最多保存 60 题。未保存草稿仅在本页保留。</small>
          </>
        )}
      </div>
    </section>
  );
}
