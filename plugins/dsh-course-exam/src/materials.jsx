import {photo} from './diagrams.mjs';
import { useRef, useState } from 'react';
import { MAX_PAPER_SIZE, validCounts, types, sections, inferCounts, isImageName } from './exam.mjs';
import { Btn } from './controls.jsx';
import { CourseMarkdown } from './markdown.jsx';

function SamplePreview({ markdown }) {
  const [open, setOpen] = useState(false);
  return <details onToggle={(event) => setOpen(event.currentTarget.open)}>
    <summary>查看样题原文</summary>
    {open && <CourseMarkdown text={markdown} />}
  </details>;
}

function encode(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result.split(',')[1]);
    reader.onerror = () => reject(Error('无法读取文件'));
    reader.readAsDataURL(file);
  });
}
function download({ base64, name }) {
  const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
  const url = URL.createObjectURL(new Blob([bytes]));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
export function Imports({ docs, role, act, refresh }) {
  const [text, setText] = useState(''),
    [paste, setPaste] = useState(false),
    [view, setView] = useState(''),
    [draft, setDraft] = useState('');
  const file = useRef(null);
  const rows = docs.filter((d) => d.role === role),
    d = rows.find((d) => d.id === view);
  async function upload(files) {
    try {
      for (const f of files) {
        if (f.size > 12 * 1024 * 1024) throw Error(f.name + ' 超过 12 MB');
        const figures={};
        if(/\.(md|markdown|mdx)$/i.test(f.name)){
          const text=await f.text();
          for(const other of files)if(isImageName(other.name)&&text.includes(other.name))figures[other.name]=await photo(other);
        }
        await act.call('import', {
          figures,
          image:role==='course'&&/\.(png|jpe?g|webp)$/i.test(f.name)?await photo(f):undefined,
          role,
          name: f.name,
          base64: await encode(f),
        });
      }
    } finally {
      await refresh();
    }
  }
  return (
    <section className="ex-library" aria-label={role === 'course' ? '课程资料文件' : '样题文件'}>
      <div className="ex-actions">
        <Btn onClick={() => file.current.click()}>导入文件</Btn>
        <Btn onClick={() => setPaste(!paste)}>粘贴文本</Btn><small>带图 Markdown 请同时选择本地配图</small>
      </div>
      <input
        type="file"
        multiple
        hidden
        ref={file}
        onChange={(e) => {
          const files = [...e.target.files];
          e.target.value = '';
          act.run(() => upload(files));
        }}
      />
      {paste && (
        <div className="ex-stack">
          <textarea
            aria-label={role === 'course' ? '课程文本' : '样题文本'}
            value={text}
            onChange={(e) => setText(e.target.value)}
            autoFocus
          />
          <Btn
            disabled={!text.trim()}
            onClick={() =>
              act.run(async () => {
                await upload([
                  new File(
                    [text],
                    role === 'course' ? '课程文本.txt' : '样题文本.txt',
                  ),
                ]);
                setText('');
                setPaste(false);
              })
            }
          >
            保存文本
          </Btn>
        </div>
      )}
      {!rows.length && !paste && <p>{role === 'course' ? '导入课程文件或粘贴正文，原件和 Markdown 会一并保存。' : '可导入旧题、截图或粘贴题目。首次使用这份样题出题时，模型会分析命题规则并存入当前项目。'}</p>}
      {rows.map((item) => (
        <div className="ex-file" key={item.id}>
          <button
            type="button"
            onClick={() => {
              setView(item.id === view ? '' : item.id);
              setDraft(item.markdown);
            }}
          >
            {item.name}
          </button>
          <small>
            {item.warning || 'Markdown · ' + item.markdown.length + ' 字'}
          </small>
      {d?.id === item.id && (
        <div className="ex-stack">
          <CourseMarkdown text={draft}/><label>
            Markdown 正文
            <textarea
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
            />
          </label>
          <div className="ex-actions">
            <Btn
              onClick={() =>
                act.run(async () =>
                  download(await act.call('original', { id: d.id })),
                )
              }
            >
              下载原件
            </Btn>
            {isImageName(d.name) && !d.markdown.trim() && !draft.trim() && (
              <Btn onClick={() => act.run(async () => {
                const result = await act.call('recognizeImage', { id: d.id, version: d.version });
                await refresh();
                setDraft(result.markdown);
              })}>识别图片文字</Btn>
            )}
            <Btn
              disabled={!draft.trim() || draft === d.markdown}
              onClick={() =>
                act.run(async () => {
                  await act.call('revise', {
                    id: d.id,
                    version: d.version,
                    markdown: draft,
                  });
                  await refresh();
                })
              }
            >
              保存新版本
            </Btn>
          </div>
        </div>
      )}
        </div>
      ))}
    </section>
  );
}
export function Composer({ docs, act, finish, model, refresh }) {
  const readable = docs.filter((d) => d.markdown.trim());
  const [chosen, setChosen] = useState(() => readable.map((d) => d.id)),
    [title, setTitle] = useState('课程随堂测验'),
    [omit, setOmit] = useState([]);
  const picked = readable.filter((d) => chosen.includes(d.id));
  const sample = picked
    .filter((d) => d.role === 'sample')
    .map((d) => d.markdown)
    .join('\n');
  const [counts, setCounts] = useState(() => inferCounts(sample));
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  function toggle(d) {
    const next = chosen.includes(d.id)
      ? chosen.filter((i) => i !== d.id)
      : [...chosen, d.id];
    setChosen(next);
    if (d.role === 'sample')
      setCounts(
        inferCounts(
          readable
            .filter((s) => s.role === 'sample' && next.includes(s.id))
            .map((s) => s.markdown)
            .join('\n'),
        ),
      );
  }
  const config = picked.map((d) => ({
    version: d.version,
    ...(d.role === 'course'
      ? {
          sections: sections(d.markdown)
            .filter((s) => !omit.includes(d.id + '#' + s.index))
            .map((s) => s.index),
        }
      : {}),
  }));
  return (
    <section className="ex-box ex-stack">
      <h2>新建试卷</h2>
      <label>
        试卷名称
        <input
          value={title}
          maxLength={120}
          onChange={(e) => setTitle(e.target.value)}
        />
      </label>
      <details><summary>课程与样题范围 · {picked.filter((d) => d.role === 'course').length} 份课程 · {picked.filter((d) => d.role === 'sample').length} 份样题</summary>
      <div className="ex-columns">
        {['course', 'sample'].map((role) => (
          <div key={role}>
            <h3>{role === 'course' ? '课程范围' : '考试样题（选填）'}</h3>
            {role === 'sample' && !sample && <small>使用内置选择题格式</small>}
            {role === 'sample' && docs.filter((d) => d.role === role && !d.markdown.trim()).map((d) => (
              <div className="ex-file" key={d.id}>
                <span>{d.name}</span>
                {isImageName(d.name) ? (
                  <Btn onClick={() => act.run(async () => {
                    const result = await act.call('recognizeImage', { id: d.id, version: d.version });
                    await refresh();
                    setChosen([...chosen, d.id]);
                    setCounts(inferCounts([sample, result.markdown].filter(Boolean).join('\n')));
                  })}>识别并选用</Btn>
                ) : <small>请在「知识库」补录 Markdown</small>}
              </div>
            ))}
            {readable
              .filter((d) => d.role === role)
              .map((d) => (
                <div key={d.id}>
                  <label className="ex-check">
                    <input
                      type="checkbox"
                      checked={chosen.includes(d.id)}
                      onChange={() => toggle(d)}
                    />
                    {d.name}
                  </label>
                  {chosen.includes(d.id) && (role === 'sample' ? <SamplePreview markdown={d.markdown} /> : (
                    <details>
                      <summary>选择段落</summary>
                      <div className="ex-sections">
                        {sections(d.markdown).map((s) => {
                          const id = d.id + '#' + s.index;
                          return (
                            <label className="ex-check" key={id}>
                              <input
                                type="checkbox"
                                checked={!omit.includes(id)}
                                onChange={() =>
                                  setOmit(
                                    omit.includes(id)
                                      ? omit.filter((i) => i !== id)
                                      : [...omit, id],
                                  )
                                }
                              />
                              {s.title} · §{s.index}　{s.text.slice(0, 48)}
                            </label>
                          );
                        })}
                      </div>
                    </details>
                  ))}
                </div>
              ))}
          </div>
        ))}
      </div>
      </details>
      {picked.some(d=>d.markdown.includes('](wtt:'))&&<small>命题会向所选模型发送相关课程图文，图片可能保存在 DSH 附件中。</small>}
      <div className="ex-counts">
        {Object.entries(types).map(([key, label]) => (
          <label key={key}>
            {label}
            <input
              aria-label={label + '题数'}
              type="number"
              min="0"
              max={MAX_PAPER_SIZE}
              value={counts[key]??0}
              onChange={(e) =>
                setCounts({ ...counts, [key]: Number(e.target.value) })
              }
            />
          </label>
        ))}
      </div>
      <div className="ex-actions">
        <Btn
          primary
          disabled={
            !title.trim() ||
            !config.some((c) => c.sections?.length) ||
            !validCounts(counts)
          }
          onClick={() =>
            act.run(async () =>
              finish(
                (await act.call('generate', { config, counts, title })).id,
              ),
            )
          }
        >
          生成试卷
        </Btn>
        <small>{total} / {MAX_PAPER_SIZE} 题</small>
        {model}
      </div>
    </section>
  );
}
