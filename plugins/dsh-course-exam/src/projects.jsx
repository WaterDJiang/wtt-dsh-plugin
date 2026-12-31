import {MathText} from './markdown.jsx';
import { useState } from 'react';
import { Btn } from './controls.jsx';
import { MAX_PAPER_SIZE, validCounts, types } from './exam.mjs';

export function Projects({ projects, deleted, current, onOpen, onRename, onCreate, onRemove, onRestore }) {
  const [query, setQuery] = useState(''),
    [editing, setEditing] = useState(''),
    [name, setName] = useState('');
  const [archived, showArchived] = useState(false);
  const [removing, setRemoving] = useState(null);
  const [purge, setPurge] = useState(false);
  function confirmRemoval(project) {
    setEditing('');
    setRemoving(project);
    setPurge(archived);
  }
  const rows = (archived ? deleted : projects).filter((p) =>
    p.name.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()),
  );
  return (
    <section className="ex-box ex-stack">
      <div className="ex-row">
        <h2>考试项目</h2>
        <Btn primary onClick={onCreate}>
          新建项目
        </Btn>
      </div>
      {!!(deleted.length || archived) && <div className="ex-switch" role="group" aria-label="项目状态">
        {[[false, '使用中'], [true, '已删除项目']].map(([value, label]) => <button key={label}
          aria-pressed={archived === value} onClick={() => { showArchived(value); setRemoving(null); setEditing(''); setQuery(''); }}>
          {label} · {value ? deleted.length : projects.length}
        </button>)}
      </div>}
      <input
        type="search"
        aria-label="搜索项目"
        placeholder="搜索项目"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      {rows.map((p) => (
        <div key={p.id} className="ex-row">
          <div>
            {editing === p.id ? (
              <label>
                新项目名称
                <input
                  maxLength={120}
                  autoFocus
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </label>
            ) : (
              <b>{p.name}</b>
            )}
            <small>
              {p.files} 份材料 · {p.papers} 套试卷
              {p.id === current ? ' · 当前项目' : ''}
            </small>
          </div>
          <div className="ex-actions">
            {removing?.id === p.id ? null : archived ? (
              <>
                <Btn onClick={() => onRestore(p.id)}>恢复项目</Btn>
                <Btn onClick={() => confirmRemoval(p)}>彻底删除</Btn>
              </>
            ) : editing === p.id ? (
              <>
                <Btn onClick={() => setEditing('')}>取消</Btn>
                <Btn
                  primary
                  disabled={!name.trim()}
                  onClick={() => onRename(p.id, name, () => setEditing(''))}
                >
                  保存名称
                </Btn>
              </>
            ) : (
              <>
                <Btn
                  onClick={() => {
                    setEditing(p.id);
                    setName(p.name);
                  }}
                >
                  重命名
                </Btn>
                <Btn onClick={() => onOpen(p.id)}>打开项目</Btn>
                <Btn onClick={() => confirmRemoval(p)}>删除项目</Btn>
              </>
            )}
          </div>
          {removing?.id === p.id && <section className="ex-inset ex-stack ex-delete" aria-label="确认删除项目">
            <h3>删除「{p.name}」？</h3>
            <small>{p.files} 份材料 · {p.questions} 道题 · {p.papers} 套试卷</small>
            {!archived && <label className="ex-check"><input type="checkbox" checked={purge}
              onChange={(e) => setPurge(e.target.checked)} />同时永久清空插件内全部数据</label>}
            <p>{purge
              ? '插件内的原件副本、全部 Markdown 版本、题库、试卷和作答记录将永久删除，无法恢复。'
              : '项目将移入「已删除项目」，可恢复全部内容。'} 磁盘上的源文件保留在原位置。</p>
            <div className="ex-actions"><Btn autoFocus onClick={() => setRemoving(null)}>取消</Btn>
              <Btn className={purge ? 'ex-danger' : undefined} onClick={() => onRemove({
                course: p.id, name: removing.name, archived, mode: purge ? 'purge' : 'keep',
              }, () => setRemoving(null))}>{purge ? '确认永久删除' : '移入已删除项目'}</Btn></div>
          </section>}
        </div>
      ))}
      {!rows.length && <p>没有匹配的项目。</p>}
    </section>
  );
}

export function CopyMaterials({ projects, current, act, onDone }) {
  const [from, setFrom] = useState(''),
    [files, setFiles] = useState([]),
    [selected, setSelected] = useState([]);
  async function read(id) {
    setFrom(id);
    setFiles([]);
    setSelected([]);
    if (id) setFiles((await act.call('projectFiles', { from: id })).files);
  }
  return (
    <section className="ex-box ex-stack">
      <h2>从其他项目复用材料</h2>
      <label>
        来源项目
        <select
          value={from}
          onChange={(e) => act.run(() => read(e.target.value))}
        >
          <option value="">选择项目</option>
          {projects
            .filter((p) => p.id !== current)
            .map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
        </select>
      </label>
      {from && !files.length && <small>这个项目还没有可复制的材料。</small>}
      {files.map((f) => (
        <label key={f.version} className="ex-check">
          <input
            type="checkbox"
            checked={selected.includes(f.version)}
            onChange={(e) =>
              setSelected(
                e.target.checked
                  ? [...selected, f.version]
                  : selected.filter((v) => v !== f.version),
              )
            }
          />
          {f.name} · {f.role === 'course' ? '课程资料' : '样题格式'}
        </label>
      ))}
      <div className="ex-actions">
        <Btn onClick={() => onDone(false)}>取消</Btn>
        <Btn
          primary
          disabled={!selected.length}
          onClick={() =>
            act.run(async () => {
              await act.call('copyFiles', { from, versions: selected });
              await onDone(true);
            })
          }
        >
          复制到当前项目
        </Btn>
      </div>
    </section>
  );
}

export function ReusePaper({ paper, questions, act, finish, cancel, model }) {
  const [mode, setMode] = useState('existing'),
    [title, setTitle] = useState(paper.title.slice(0, 110) + ' · B卷'),
    [ids, setIds] = useState(paper.ids);
  const [counts, setCounts] = useState(() =>
    Object.fromEntries(
      Object.keys(types).map((t) => [
        t,
        paper.ids.filter((id) => questions.get(id)?.type === t).length,
      ]),
    ),
  );
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  return (
    <section className="ex-box ex-stack">
      <h2>复用试卷</h2>
      <small>来源卷 · {paper.title}</small>
      <label>
        新卷名称
        <input
          value={title}
          maxLength={120}
          onChange={(e) => setTitle(e.target.value)}
        />
      </label>
      <div className="ex-actions">
        {[
          ['existing', '选原题另存'],
          ['fresh', '同材料出新题'],
        ].map(([id, label]) => (
          <label className="ex-check" key={id}>
            <input
              type="radio"
              name="reuse-mode"
              checked={mode === id}
              onChange={() => setMode(id)}
            />
            {label}
          </label>
        ))}
      </div>
      {mode === 'existing' ? (
        <div>
          {paper.ids.map((id, i) => (
            <label className="ex-check" key={id}>
              <input
                type="checkbox"
                checked={ids.includes(id)}
                onChange={(e) =>
                  setIds(
                    e.target.checked
                      ? [...ids, id]
                      : ids.filter((x) => x !== id),
                  )
                }
              />
              {i + 1}. <MathText>{questions.get(id)?.stem}</MathText>
            </label>
          ))}
        </div>
      ) : (
        <>
          <small>沿用原卷选用的材料版本与段落。</small>
          <div className="ex-counts">
            {Object.entries(types).map(([type, label]) => (
              <label key={type}>
                {label}
                <input
                  type="number"
                  min="0"
                  max={MAX_PAPER_SIZE}
                  aria-label={label + '题数'}
                  value={counts[type]}
                  onChange={(e) =>
                    setCounts({ ...counts, [type]: Number(e.target.value) })
                  }
                />
              </label>
            ))}
          </div>
          <small>{total} / {MAX_PAPER_SIZE} 题</small>
          {model}
        </>
      )}
      <div className="ex-actions">
        <Btn onClick={cancel}>返回试卷</Btn>
        <Btn
          primary
          disabled={
            !title.trim() ||
            (mode === 'existing'
              ? !ids.length
              : !validCounts(counts))
          }
          onClick={() =>
            act.run(async () =>
              finish(
                (
                  await act.call('reusePaper', {
                    paper: paper.id,
                    title,
                    mode,
                    ids,
                    counts,
                  })
                ).id,
              ),
            )
          }
        >
          {mode === 'existing' ? '另存选中题目' : '生成新卷'}
        </Btn>
      </div>
    </section>
  );
}
