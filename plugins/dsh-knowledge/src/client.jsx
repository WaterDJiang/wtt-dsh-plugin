import React, { useEffect, useState, useRef } from 'react'
import { Button, Input } from '@deepseek-ai/dsh-client-ui-primitives'
import logo from './assets/wattter-agent.png'
const id = 'wtt-knowledge',
  title = 'WTT 记忆知识库'
export const name = id + '-client',
  inject = ['slots', 'layout', 'locale']
const Brand = () => (
  <img
    src={logo}
    width={18}
    height={18}
    alt=""
    style={{ width: 18, height: 18, flex: 'none' }}
  />
)
const Btn = ({ primary, children, ...p }) => (
  <Button
    type="button"
    size="sm"
    variant={primary ? 'primary' : 'outline'}
    {...p}
  >
    {children}
  </Button>
)
const icons = {
  folder:
    'M3 7V5a1 1 0 011-1h5l2 3h9a1 1 0 011 1v10a2 2 0 01-2 2H5a2 2 0 01-2-2V7z M3 10h18',
  book: 'M5 19V5a2 2 0 012-2h12v14H7a2 2 0 000 4h12 M17 17v4 M9 8h6',
  note: 'M9 18h6m-5 3h4M8 15c0-3-3-3-3-7a7 7 0 0114 0c0 4-3 4-3 7H8z M12 15V9',
  search: 'M18 10a7.5 7.5 0 11-15 0 7.5 7.5 0 0115 0z M16 16l5 5',
  upload: 'M12 16V3m-5 5 5-5 5 5M4 14v5a1 1 0 001 1h14a1 1 0 001-1v-5',
}
function Icon({ type }) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinejoin="round"
      strokeLinecap="round"
      aria-hidden
    >
      <path d={icons[type]} />
    </svg>
  )
}
async function api(scope, action, fields = {}, signal) {
  const res = await fetch(new URL('api/wtt-knowledge', document.baseURI), {
    method: 'POST',
    signal,
    headers: { 'content-type': 'application/json', 'x-wtt-knowledge': '1' },
    body: JSON.stringify({ ...fields, scope, action }),
  })
  const value = await res.json()
  if (!res.ok) throw Error(value.error || '请求失败')
  return value
}
function file64(file) {
  return new Promise((resolve, reject) => {
    const r = new FileReader()
    r.onload = () => resolve(r.result.split(',')[1])
    r.onerror = () => reject(Error('读取文件失败'))
    r.readAsDataURL(file)
  })
}
function sourceLine(h) {
  return h.page
    ? '第 ' + h.page + ' 页'
    : '第 ' + h.first + (h.first === h.last ? '' : '–' + h.last) + ' 行'
}
function DirectoryPicker({ renderFactorySlot, onPicked, onError }) {
  const [open, setOpen] = useState(false)
  if (!renderFactorySlot) return null
  const props = {
    open,
    busy: false,
    onPicked: (path) => {
      setOpen(false)
      onPicked(path)
    },
    onCancel: () => setOpen(false),
    onError: (message) => {
      setOpen(false)
      onError(message)
    },
  }
  const picker = renderFactorySlot('directory.browser', props, {
    fallback: null,
  })
  if (!picker) return null
  return (
    <>
      <Btn onClick={() => setOpen(true)}>选择文件夹</Btn>
      {open && picker}
    </>
  )
}
function Pagination({ offset, count, onPage }) {
  if (count <= 100) return null
  return (
    <div className="kb-row kb-pages">
      <Btn disabled={!offset} onClick={() => onPage(offset - 100)}>
        上一页
      </Btn>
      <small>
        {offset / 100 + 1} / {Math.ceil(count / 100)}
      </small>
      <Btn
        disabled={offset + 100 >= count}
        onClick={() => onPage(offset + 100)}
      >
        下一页
      </Btn>
    </div>
  )
}
function App({ renderFactorySlot, botTarget }) {
  const [readyScope, loaded] = useState(null),
    [scope, select] = useState(''),
    [data, show] = useState({ libraries: [], notes: [], workspaces: [] })
  const [tab, change] = useState('资料库'),
    [form, edit] = useState(null),
    [busy, wait] = useState(''),
    [error, fail] = useState(''),
    [notice, tell] = useState('')
  const [active, choose] = useState(null),
    [docs, list] = useState([]),
    [offset, page] = useState(0),
    [query, ask] = useState(''),
    [result, answer] = useState(null),
    [view, preview] = useState(null)
  const searching = useRef(null)
  const file = useRef(null),
    dialog = useRef(null)
  const lib = data.libraries.find((l) => l.id === active)
  const call = (action, fields, signal) => api(scope, action, fields, signal)
  const options = data.workspaces.filter((w) => w.id !== scope)
  const available = lib
    ? [
        ...options,
        ...lib.recipients
          .filter((id) => !options.some((w) => w.id === id))
          .map((id) => ({ id, title: '已移除的项目 ' + id.slice(0, 6) })),
      ]
    : []
  function cancelSearch() {
    const current = searching.current
    if (!current) return
    current.controller.abort()
    call('cancel', { requestId: current.requestId }).catch(() => {})
  }
  useEffect(() => () => cancelSearch(), [scope])
  async function run(fn, label = '处理中…') {
    if (busy) return
    wait(label)
    fail('')
    tell('')
    try {
      await fn()
    } catch (e) {
      if (e.name === 'AbortError') tell('已取消搜索')
      else fail(e.message)
    } finally {
      wait('')
    }
  }
  async function refresh(
    key = active,
    at = offset,
    noteOffset = tab === '记忆' ? data.noteOffset : 0,
  ) {
    const catalog = await call('status', { noteOffset })
    const selected = catalog.libraries.find((l) => l.id === key)
    show(catalog)
    choose(selected?.id ?? null)
    const pos = selected
      ? Math.max(0, Math.min(Math.floor((selected.count - 1) / 100) * 100, at))
      : 0
    page(pos)
    list(selected ? await call('list', { lib: key, offset: pos }) : [])
  }
  function reset() {
    answer(null)
    ask('')
    edit(null)
    choose(null)
    preview(null)
    page(0)
    fail('')
    tell('')
  }
  useEffect(() => {
    let live = true
    api(scope || '*', 'status')
      .then((x) => {
        if (!live) return
        if (!scope && x.workspaces.length === 1) {
          select(x.workspaces[0].id)
          return
        }
        loaded(scope)
        show(scope ? x : { ...x, libraries: [], notes: [], noteCount: 0 })
      })
      .catch((e) => {
        if (live) fail(e.message)
      })
    return () => {
      live = false
    }
  }, [scope])
  useEffect(() => {
    if (view) dialog.current?.showModal()
  }, [view])
  const visit = useRef(null)
  useEffect(() => {
    if (!botTarget?.lib || visit.current === botTarget.ticket || readyScope === null || busy) return
    visit.current = botTarget.ticket
    if (form) { fail('请先保存当前编辑，再查看资料。'); return }
    run(async () => {
      const {workspace,lib,path,hash}=botTarget
      const local=await api(workspace,'status')
      const target=local.libraries.some(l=>l.id===lib)?workspace:'*'
      const catalog=target===workspace?local:await api('*','status')
      const library=catalog.libraries.find(l=>l.id===lib)
      if(!library?.enabled || library.offline) throw Error('此资料库已撤权、停用或离线。')
      const doc=path?await api(target,'preview',{lib,path,hash}):null
      if(doc && doc.hash!==hash) throw Error('原文版本已改变，请重新检索。')
      const rows=await api(target,'list',{lib,offset:0})
      if(visit.current!==botTarget.ticket)return
      reset()
      change('资料库')
      select(target)
      loaded(target)
      show(catalog)
      choose(lib)
      list(rows)
      if(doc)preview({...doc,lib,hit:botTarget})
    })
  },[botTarget,readyScope,busy])
  async function save(e) {
    e.preventDefault()
    await run(
      async () => {
        if (form.mode === 'note') {
          if (
            scope === '*' &&
            !confirm('保存为全局记忆？所有项目都可以检索这条内容。')
          )
            return
          await call('remember', {
            id: form.id,
            body: form.body,
            previous: form.previous,
          })
          change('记忆')
          await refresh(null, 0, 0)
        } else if (form.mode === 'move') {
          await call('relocate', { lib: active, root: form.root })
          await refresh(active, 0)
          tell('已更新 Wiki 位置')
        } else {
          const newLib = await call('create', {
            name: form.name,
            root: form.root,
          })
          change('资料库')
          await refresh(newLib.id, 0)
        }
        edit(null)
        answer(null)
        ask('')
      },
      form.mode === 'wiki'
        ? '正在读取目录、建立索引…'
        : form.mode === 'move'
          ? '核对索引和原件…'
          : '保存中…',
    )
  }
  async function upload(files) {
    if (!files.length) return
    await run(async () => {
      const errors = []
      let added = 0,
        skipped = 0
      for (const [i, f] of files.entries()) {
        wait('导入 ' + (i + 1) + ' / ' + files.length + ' · ' + f.name)
        try {
          if (f.size > 20971520) throw Error('超过 20 MiB')
          const same = (
            await call('list', { lib: active, filter: f.name })
          ).find((d) => d.path === f.name)
          if (same && !confirm('替换「' + f.name + '」在本库中的副本？')) {
            skipped++
            continue
          }
          const r = await call('upload', {
            lib: active,
            filename: f.name,
            content: await file64(f),
            replace: same?.hash,
          })
          if (r.unchanged) skipped++
          else added++
        } catch (e) {
          errors.push(f.name + ' · ' + e.message)
        }
      }
      await refresh(active, 0)
      answer(null)
      tell('导入 ' + added + ' 份，跳过 ' + skipped + ' 份')
      if (errors.length) fail(errors.join('\n'))
    })
  }
  function open(h) {
    return run(async () => {
      const doc = await call('preview', {
        lib: h.lib ?? active,
        path: h.path,
        hash: h.hash,
      })
      preview({ ...doc, lib: h.lib ?? active, hit: h })
    })
  }
  function mutate(action, fields, key = active) {
    run(
      async () => {
        await call(action, fields)
        if (action === 'forget' && form?.id === fields.id) edit(null)
        answer(null)
        await refresh(key, 0)
      },
      action === 'sync' ? '正在同步…' : '更新中…',
    )
  }
  const newNote = () => edit({ mode: 'note', body: '' })
  function search(e) {
    e.preventDefault()
    if (!query.trim()) {
      answer(null)
      return
    }
    run(async () => {
      const requestId = crypto.randomUUID(),
        controller = new AbortController()
      searching.current = { requestId, controller }
      try {
        const r = await call(
          'search',
          { q: query, requestId, ...(lib ? { lib: active } : {}) },
          controller.signal,
        )
        if (!controller.signal.aborted) answer(r)
      } finally {
        searching.current = null
      }
    }, '搜索中…')
  }
  const modes = {
    new: '新建资料库',
    move: '重新定位 Wiki',
    wiki: '连接 Wiki',
    note: form?.id ? '编辑记忆' : '新增记忆',
  }
  const notes = result?.notes ?? data.notes
  return (
    <main className="wtt-kb">
      <div className="kb-inner">
        <header>
          <div className="kb-row">
            <img src={logo} width="32" height="32" alt="" />
            <h1>{title}</h1>
          </div>
          <select
            aria-label="资料与记忆范围"
            value={scope}
            disabled={!!busy}
            onChange={(e) => {
              if (e.target.value === scope) return
              loaded(null)
              reset()
              change('资料库')
              select(e.target.value)
              show({
                ...data,
                libraries: [],
                notes: [],
                noteCount: 0,
                noteOffset: 0,
                capture: false,
              })
            }}
          >
            {!scope && (
              <option value="" disabled>
                选择范围
              </option>
            )}
            <option value="*">全局 · 所有项目</option>
            {data.workspaces.map((w) => (
              <option key={w.id} value={w.id} title={w.path}>
                项目 · {w.title}
              </option>
            ))}
          </select>
        </header>
        {!scope && error && <div role="alert">{error}</div>}
        {!scope && !error && readyScope === '' && (
          <>
            <h2 className="kb-pick">选择资料和记忆的使用范围</h2>
            <div className="kb-grid">
              {data.workspaces.map((w) => (
                <button
                  className="kb-card kb-item"
                  key={w.id}
                  onClick={() => select(w.id)}
                >
                  <i>
                    <Icon type="folder" />
                  </i>
                  <strong>{w.title}</strong>
                  <small>{w.path}</small>
                </button>
              ))}
              <button className="kb-card kb-item" onClick={() => select('*')}>
                <i>
                  <Icon type="book" />
                </i>
                <strong>全局</strong>
                <small>所有项目均可使用</small>
              </button>
            </div>
          </>
        )}
        {busy === '搜索中…' && (
          <div className="kb-row kb-between" role="status">
            正在搜索<Btn onClick={cancelSearch}>取消搜索</Btn>
          </div>
        )}
        {scope && (
          <fieldset disabled={!!busy || readyScope !== scope}>
            <nav>
              {['资料库', '记忆'].map((t) => (
                <button
                  key={t}
                  aria-pressed={tab === t}
                  onClick={() => {
                    reset()
                    change(t)
                    run(() => refresh(null, 0, 0))
                  }}
                >
                  {t}
                  <small>
                    {t === '资料库'
                      ? data.libraries.length
                      : data.noteCount || 0}
                  </small>
                </button>
              ))}
              <label className="kb-auto">
                <input
                  type="checkbox"
                  checked={!!data.auto}
                  onChange={(e) => {
                    const enabled = e.target.checked
                    if (
                      !enabled ||
                      confirm(
                        '对全部项目开启自动引用？相关全局和当前项目资料会加入新请求，发送给当前对话模型。',
                      )
                    )
                      mutate('auto', { enabled })
                  }}
                />
                对话自动引用
              </label>
            </nav>
            {lib && (
              <button className="kb-back" onClick={reset}>
                ← 全部资料库
              </button>
            )}
            <div className="kb-row kb-between">
              <h2>
                {lib?.name ?? (tab === '资料库' ? '我的资料库' : '我的记忆')}
              </h2>
              <div className="kb-row">
                {lib ? (
                  lib.shared ? (
                    <small>只读共享</small>
                  ) : (
                    <>
                      {lib.root ? (
                        <Btn
                          primary
                          onClick={() => mutate('sync', { lib: active })}
                        >
                          同步
                        </Btn>
                      ) : (
                        <Btn primary onClick={() => file.current.click()}>
                          导入文件
                        </Btn>
                      )}
                      <input
                        ref={file}
                        type="file"
                        hidden
                        multiple
                        accept=".txt,.md,.mdx,.markdown,.pdf,.docx,.doc,.xlsx,.xls,.ppt,.pptx"
                        onChange={(e) => {
                          upload([...e.target.files])
                          e.target.value = ''
                        }}
                      />
                      <Btn
                        onClick={() =>
                          mutate('enabled', {
                            lib: active,
                            enabled: !lib.enabled,
                          })
                        }
                      >
                        {lib.enabled ? '停用' : '启用'}
                      </Btn>
                      <Btn
                        onClick={() => {
                          if (
                            confirm(
                              lib.root
                                ? '解除连接并清除索引？保留原始文件。'
                                : '删除此库及其中所有导入副本？此操作不可撤销。',
                            )
                          )
                            mutate('remove', { lib: active }, null)
                        }}
                      >
                        {lib.root ? '解除连接' : '删除库'}
                      </Btn>
                    </>
                  )
                ) : tab === '记忆' ? (
                  <Btn primary onClick={newNote}>
                    ＋ 新增记忆
                  </Btn>
                ) : (
                  data.libraries.length > 0 && (
                    <>
                      <Btn onClick={() => edit({ mode: 'wiki' })}>
                        连接 Wiki
                      </Btn>
                      <Btn primary onClick={() => edit({ mode: 'new' })}>
                        ＋ 新建资料库
                      </Btn>
                    </>
                  )
                )}
              </div>
            </div>
            {lib?.shared && lib.offline && (
              <div className="kb-meta">来源离线或索引已变更，已暂停引用。</div>
            )}
            {lib && !lib.shared && lib.root && (
              <div className="kb-row kb-meta">
                <span>
                  {lib.offline
                    ? '索引已变更或来源离线，已暂停引用。请同步或重新定位。'
                    : lib.root}
                </span>
                <Btn onClick={() => edit({ mode: 'move', root: '' })}>
                  重新定位
                </Btn>
              </div>
            )}
            {lib && scope !== '*' && !lib.shared && available.length > 0 && (
              <details className="kb-share" key={lib.id}>
                <summary>
                  共享给其他项目
                  {lib.recipients.length ? ' · ' + lib.recipients.length : ''}
                </summary>
                {available.map((w) => (
                  <label key={w.id} title={w.path}>
                    <input
                      type="checkbox"
                      checked={lib.recipients.includes(w.id)}
                      onChange={(e) => {
                        const enabled = e.target.checked
                        if (
                          !enabled ||
                          confirm(
                            '允许「' +
                              w.title +
                              '」检索和预览此库的全部资料及后续更新？开启自动引用后，相关内容会发送给对话模型。',
                          )
                        )
                          mutate('share', {
                            lib: active,
                            target: w.id,
                            enabled,
                          })
                      }}
                    />
                    {w.title}
                    <small>{w.path}</small>
                  </label>
                ))}
              </details>
            )}
            {form && (
              <form className="kb-card kb-form" onSubmit={save}>
                <h3>{modes[form.mode]}</h3>
                {form.mode === 'note' ? (
                  <textarea
                    autoFocus
                    required
                    maxLength="1200"
                    placeholder="输入希望记住的内容"
                    aria-label="记忆内容"
                    value={form.body}
                    onChange={(e) => edit({ ...form, body: e.target.value })}
                  />
                ) : (
                  <>
                    {form.mode !== 'move' && (
                      <Input
                        autoFocus
                        required
                        maxLength={100}
                        placeholder="资料库名称"
                        aria-label="资料库名称"
                        value={form.name || ''}
                        onChange={(e) =>
                          edit({ ...form, name: e.target.value })
                        }
                      />
                    )}
                    {(form.mode === 'wiki' || form.mode === 'move') && (
                      <>
                        <div className="kb-folder">
                          <Input
                            required
                            placeholder="粘贴 Wiki 根目录的绝对路径"
                            aria-label="Wiki 根目录"
                            value={form.root || ''}
                            onChange={(e) =>
                              edit({ ...form, root: e.target.value })
                            }
                          />
                          <DirectoryPicker
                            renderFactorySlot={renderFactorySlot}
                            onError={fail}
                            onPicked={(path) => {
                              const name =
                                path.split(/[\\/]/).filter(Boolean).at(-1) || ''
                              edit({
                                ...form,
                                root: path,
                                name: form.name || name.slice(0, 100),
                              })
                            }}
                          />
                        </div>
                        <small>
                          {form.mode === 'move'
                            ? '请输入移动后的完整目录，卡片相对路径和内容须保持一致。'
                            : '只读连接。请选择包含 index.md 或 wiki 索引的目录。'}
                        </small>
                      </>
                    )}
                  </>
                )}
                <div className="kb-row kb-between">
                  <small>{scope === '*' ? '全局可用' : '当前项目'}</small>
                  <div className="kb-row">
                    <Btn
                      onClick={() => {
                        edit(null)
                        fail('')
                      }}
                    >
                      取消
                    </Btn>
                    <Btn primary type="submit">
                      保存
                    </Btn>
                  </div>
                </div>
              </form>
            )}
            {lib && (
              <div className="kb-meta">
                {lib.count} 份 ·{' '}
                {lib.root
                  ? '本地 Wiki'
                  : 'Markdown、TXT、文本 PDF、Word、Excel、PPT · 单份 ≤ 20 MiB'}
                {!lib.enabled && ' · 已停用'}
                {lib.root && !lib.shared && (
                  <>
                    {' '}
                    · {lib.summary.indexRel} ·{' '}
                    {lib.updated
                      ? new Date(lib.updated).toLocaleString()
                      : '同步中'}
                  </>
                )}
                {lib.summary.missing?.length > 0 && (
                  <details>
                    <summary>待核对链接</summary>
                    {lib.summary.missing.join('、')}
                  </details>
                )}
                {lib.summary.failed > 0 && (
                  <details>
                    <summary>{lib.summary.failed} 份未导入</summary>
                    {lib.summary.errors.join('、')}
                  </details>
                )}
              </div>
            )}
            {tab === '资料库' &&
              (lib || data.libraries.length > 0 || data.notes.length > 0) && (
                <form className="kb-find" onSubmit={search}>
                  <Icon type="search" />
                  <input
                    maxLength={2000}
                    type="search"
                    aria-label="搜索资料"
                    placeholder={
                      lib ? '搜索本库正文和标题' : '搜索当前范围的资料和记忆'
                    }
                    value={query}
                    onChange={(e) => {
                      ask(e.target.value)
                      answer(null)
                    }}
                  />
                  <Btn type="submit">搜索</Btn>
                </form>
              )}
            <div role="status">{busy === '搜索中…' ? '' : busy || notice}</div>
            {error && <div role="alert">{error}</div>}
            {result ? (
              <>
                <div className="kb-row kb-between">
                  <h3>搜索结果</h3>
                  <Btn
                    onClick={() => {
                      answer(null)
                      ask('')
                    }}
                  >
                    返回
                  </Btn>
                </div>
                {!result.hits.length && !result.notes.length && (
                  <p>未找到相关内容</p>
                )}
                {result.hits.map((h) => (
                  <button
                    key={h.doc}
                    className="kb-item kb-card"
                    onClick={() => open(h)}
                  >
                    <strong>{h.title}</strong>
                    <small>
                      {h.library} · {h.path} · {sourceLine(h)}
                    </small>
                    <span>{h.body.slice(0, 260)}</span>
                  </button>
                ))}
              </>
            ) : null}
            {tab === '资料库' && !result && !lib && (
              <div className="kb-grid">
                {data.libraries.map((l) => (
                  <button
                    key={l.id}
                    className="kb-card kb-item"
                    onClick={() => run(() => refresh(l.id, 0))}
                  >
                    <i>
                      <Icon type={l.root ? 'folder' : 'book'} />
                    </i>
                    <strong>{l.name}</strong>
                    <small>
                      {l.root ? '本地 Wiki' : '导入资料'} · {l.count} 份
                      {l.shared && ' · 只读共享'}
                      {l.offline && ' · 待同步'}
                      {!l.enabled && ' · 已停用'}
                    </small>
                  </button>
                ))}
                {!data.libraries.length &&
                  !form &&
                  [
                    ['wiki', 'folder', '连接 Wiki', '只读使用已有目录和索引'],
                    [
                      'new',
                      'upload',
                      '新建资料库',
                      '导入 Word、PDF、表格等文件',
                    ],
                    ['note', 'note', '新增记忆', '保存项目要求或个人偏好'],
                  ].map(([mode, type, label, desc]) => (
                    <button
                      key={mode}
                      className="kb-card kb-item"
                      onClick={() => edit({ mode, body: '' })}
                    >
                      <i>
                        <Icon type={type} />
                      </i>
                      <strong>{label}</strong>
                      <small>{desc}</small>
                    </button>
                  ))}
              </div>
            )}
            {tab === '记忆' && scope !== '*' && (
              <>
                <p>
                  DSH 原生对话可用 <code>/wtt-remember 内容</code>
                  。小瓦可开启下方选项。
                </p>
                <label className="kb-auto">
                  <input
                    type="checkbox"
                    checked={!!data.capture}
                    onChange={(e) =>
                      mutate('capture', { enabled: e.target.checked })
                    }
                  />
                  同时保存以「记住：」开头的单行项目要求
                </label>
              </>
            )}
            {(tab === '记忆' || result) &&
              notes.map((n) => (
                <article key={n.id} className="kb-card">
                  <div className="kb-text">{n.body}</div>
                  <div className="kb-row kb-between">
                    <small>
                      {n.origin === 'chat'
                        ? '对话 · '
                        : n.origin === 'command'
                          ? '命令 · '
                          : ''}
                      {new Date(n.updated).toLocaleString()}
                    </small>
                    <div className="kb-row">
                      <Btn
                        onClick={() =>
                          edit({
                            mode: 'note',
                            id: n.id,
                            previous: n.body,
                            body: n.body,
                          })
                        }
                      >
                        编辑
                      </Btn>
                      <Btn
                        onClick={() => {
                          if (confirm('删除这条记忆？'))
                            mutate('forget', { id: n.id })
                        }}
                      >
                        删除
                      </Btn>
                    </div>
                  </div>
                </article>
              ))}
            {tab === '记忆' && !result && (
              <Pagination
                offset={data.noteOffset}
                count={data.noteCount || 0}
                onPage={(at) => run(() => refresh(null, 0, at))}
              />
            )}
            {lib && !result && (
              <>
                {!lib.count && (
                  <p>
                    {lib.root
                      ? '尚无可用卡片'
                      : '选择「导入文件」添加第一份资料。'}
                  </p>
                )}
                {docs.map((d) => (
                  <div className="kb-row kb-doc" key={d.id}>
                    <button onClick={() => open(d)}>
                      <strong>{d.title}</strong>
                      <small>
                        {d.path}
                        {!d.linked && ' · 目录补查'}
                      </small>
                    </button>
                    {!lib.root && !lib.shared && (
                      <Btn
                        onClick={() => {
                          if (confirm('移除「' + d.path + '」的导入副本？'))
                            mutate('forgetFile', {
                              lib: active,
                              doc: d.id,
                              hash: d.hash,
                            })
                        }}
                      >
                        移除
                      </Btn>
                    )}
                  </div>
                ))}
                <Pagination
                  offset={offset}
                  count={lib.count}
                  onPage={(at) => run(() => refresh(active, at))}
                />
              </>
            )}
          </fieldset>
        )}
        <dialog ref={dialog} onClose={() => preview(null)}>
          {view && (
            <>
              <header>
                <h2>{view.title}</h2>
                <Btn onClick={() => dialog.current.close()}>关闭</Btn>
              </header>
              <small>
                {view.path}
                {/\.(?:docx?|xlsx?|pptx?)$/i.test(view.path) &&
                  ' · 按 Office 转换后的 PDF 标页'}
              </small>
              {view.hit.first && (
                <blockquote>
                  {sourceLine(view.hit)} · {view.hit.body}
                </blockquote>
              )}
              {!!view.links.length && (
                <details>
                  <summary>关联卡片 · {view.links.length}</summary>
                  {view.links.map((path) => (
                    <button
                      key={path}
                      onClick={() => open({ path, lib: view.lib })}
                    >
                      {path}
                    </button>
                  ))}
                </details>
              )}
              {error && <div role="alert">{error}</div>}
              <pre>{view.source}</pre>
            </>
          )}
        </dialog>
      </div>
    </main>
  )
}
export function apply(ctx) {
  ctx.slots.inject('main', () =>
    ctx.slots.register({ name: 'main', key: id }, App),
  )
  ctx.slots.inject('sidebar.panellist', () =>
    ctx.slots.register(
      { name: 'sidebar.panellist', id, order: 14, label: title },
      Brand,
    ),
  )
}
