import React, { useEffect, useState, useRef } from 'react'
import {
  Button,
  Input,
  Modal,
  Switch,
} from '@deepseek-ai/dsh-client-ui-primitives'
import { Records } from './records.jsx'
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
  next: 'M9 6l6 6-6 6',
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
function updatedAt(timestamp) {
  return new Date(timestamp).toLocaleString('zh-CN', {
    dateStyle: 'medium',
    timeStyle: 'short',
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
  const fallback = renderFactorySlot('directory.browser', props, { fallback: null })
  const picker = globalThis.dshDesktop
    ? renderFactorySlot('directory.browser.native', props, { fallback })
    : fallback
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
const formats = '.txt,.md,.mdx,.markdown,.pdf,.docx,.doc,.xlsx,.xls,.ppt,.pptx'
function Help({ title, children }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button
        type="button"
        className="kb-help"
        aria-label={title}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen(true)}
      >
        <span aria-hidden="true">?</span>
      </button>
      <Modal
        open={open}
        title={title}
        closeLabel="关闭说明"
        onClose={() => setOpen(false)}
        className="wtt-kb-popup"
        contentClassName="kb-scroll"
      >
        <div className="kb-guide">{children}</div>
      </Modal>
    </>
  )
}
function Entry({ icon, title, description, onClick }) {
  return (
    <button type="button" className="kb-entry" onClick={onClick}>
      <i>
        <Icon type={icon} />
      </i>
      <span>
        <strong>{title}</strong>
        <small>{description}</small>
      </span>
      <Icon type="next" />
    </button>
  )
}
function LibraryEditor({
  form,
  edit,
  save,
  scopeName,
  targets,
  busy,
  error,
  fail,
  renderFactorySlot,
}) {
  const { mode, target, files = [] } = form
  const move = mode === 'move',
    wiki = mode === 'wiki' || move,
    note = mode === 'note'
  const picker = useRef(null)
  const update = (patch) => {
    fail('')
    edit({ ...form, ...patch })
  }
  const close = () => {
    if (!busy) {
      fail('')
      edit(null)
    }
  }
  const heading = note
    ? form.id
      ? '编辑记忆'
      : '添加记忆'
    : move
      ? '更改 Wiki 文件夹'
      : wiki
        ? '连接已有 Wiki'
        : '导入本地文件'
  const submit = note
    ? '保存记忆'
    : move
      ? '核对并更新'
      : wiki
        ? '连接并同步'
        : !files.length
          ? target
            ? '导入文件'
            : '创建空资料库'
          : (target ? '导入' : '创建并导入') + ' ' + files.length + ' 份'
  const setRoot = (root, picked = false) => {
    const folder = (s) =>
      (s || '').split(/[\\/]/).filter(Boolean).at(-1)?.slice(0, 100) || ''
    const next = {
      ...form,
      root,
      name:
        !form.name || form.name === folder(form.root)
          ? folder(root)
          : form.name,
    }
    update(next)
    if (picked && !move && globalThis.dshDesktop) void save(null, next)
  }
  return (
    <Modal
      open
      title={heading}
      className="wtt-kb-popup"
      contentClassName="kb-scroll"
      closeLabel="关闭"
      onClose={close}
      description={'使用范围 · ' + scopeName}
      footer={
        <>
          <Btn disabled={!!busy} onClick={close}>
            取消
          </Btn>
          <Btn
            primary
            type="submit"
            form="wtt-kb-editor"
            disabled={!!busy || (!!target && !files.length)}
          >
            {submit}
          </Btn>
        </>
      }
    >
      <form id="wtt-kb-editor" onSubmit={save}>
        <fieldset disabled={!!busy} className="kb-fields">
          {note ? (
            <label>
              记忆内容
              <textarea
                data-modal-autofocus
                required
                maxLength={1200}
                placeholder="例如，写周报时先列结论，再写进展和风险。"
                value={form.body}
                onChange={(e) => update({ body: e.target.value })}
              />
              <small>请勿填写密码或密钥。{form.body.length} / 1200</small>
            </label>
          ) : (
            <>
              {wiki ? (
                <>
                  <div className="kb-field">
                    <label htmlFor="wtt-kb-path">Wiki 文件夹</label>
                    <div className="kb-folder">
                      <Input
                        id="wtt-kb-path"
                        data-modal-autofocus
                        required
                        placeholder="粘贴文件夹的完整路径"
                        value={form.root || ''}
                        onChange={(e) => setRoot(e.target.value)}
                      />
                      <DirectoryPicker
                        renderFactorySlot={renderFactorySlot}
                        onError={fail}
                        onPicked={(path) => setRoot(path, true)}
                      />
                    </div>
                    <small>
                      {move
                        ? '请选择移动后的文件夹，保留文档内容和相对路径。'
                        : '插件从 index.md 找到文档，每两分钟检查更新，不改动原文件。'}
                    </small>
                    <details className="kb-path-help">
                      <summary>该选哪个文件夹？</summary>
                      <small>
                        选择包含以下任一索引的文件夹。只有零散文件时，请用「导入本地文件」。
                      </small>
                      <code>
                        index.md
                        <br />
                        indexes/index.md
                        <br />
                        wiki/index.md
                        <br />
                        wiki/indexes/index.md
                      </code>
                    </details>
                  </div>
                </>
              ) : (
                <>
                  <div className="kb-field">
                    <input
                      ref={picker}
                      type="file"
                      multiple
                      hidden
                      accept={formats}
                      onChange={(e) => {
                        if (e.target.files.length)
                          update({ files: [...e.target.files] })
                        e.target.value = ''
                      }}
                    />
                    <button
                      data-modal-autofocus
                      type="button"
                      className="kb-pick-files"
                      onClick={() => picker.current.click()}
                    >
                      <Icon type="upload" />
                      {files.length ? '重新选择文件' : '选择文件（可多选）'}
                    </button>
                    {!!files.length && (
                      <small className="kb-selected">
                        {files.map((f) => f.name).join('、')}
                      </small>
                    )}
                    <small>
                      PDF、Word、Excel、PPT、Markdown、TXT，每份最多 20
                      MiB。扫描件请先识别文字。资料库会在本机保存副本。
                    </small>
                  </div>
                  {!!targets.length && (
                    <label>
                      导入到
                      <select
                        value={target || ''}
                        onChange={(e) => update({ target: e.target.value })}
                      >
                        <option value="">新建资料库</option>
                        {targets.map((l) => (
                          <option key={l.id} value={l.id}>
                            {l.name}
                            {!l.enabled ? '（已停用）' : ''}
                          </option>
                        ))}
                      </select>
                    </label>
                  )}
                </>
              )}
              {!move && !target && (
                <label>
                  资料库名称
                  <Input
                    required
                    maxLength={100}
                    placeholder={wiki ? '默认使用文件夹名称' : '例如，产品手册'}
                    value={form.name || ''}
                    onChange={(e) => update({ name: e.target.value })}
                  />
                </label>
              )}
            </>
          )}
          {busy && <small role="status">{busy}</small>}
          {error && <div role="alert">{error}</div>}
        </fieldset>
      </form>
    </Modal>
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
  const dialog = useRef(null)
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
  function start(next) {
    fail('')
    tell('')
    edit(next)
  }
  async function save(e, selected) {
    e?.preventDefault()
    const input = selected || form
    await run(
      async () => {
        if (input.mode === 'note') {
          if (!input.body.trim()) throw Error('请填写要保存的内容')
          if (
            scope === '*' &&
            !confirm('保存为全局记忆？所有项目都可以检索这条内容。')
          )
            return
          await call('remember', {
            id: input.id,
            body: input.body,
            previous: input.previous,
          })
          change('记忆')
          await refresh(null, 0, 0)
          tell('记忆已保存')
        } else if (input.mode === 'move') {
          await call('relocate', { lib: active, root: input.root })
          await refresh(active, 0)
          tell('已更新 Wiki 位置')
        } else {
          if (!input.target && !input.name?.trim())
            throw Error('请填写资料库名称')
          if (input.mode === 'wiki' && !input.root?.trim())
            throw Error('请选择 Wiki 文件夹')
          const key = input.target
            ? Number(input.target)
            : (
                await call('create', {
                  name: input.name,
                  root: input.root?.trim(),
                })
              ).id
          change('资料库')
          edit(null)
          if (input.files?.length) await upload(key, input.files)
          else {
            await refresh(key, 0)
            tell(input.mode === 'wiki' ? 'Wiki 已连接' : '资料库已创建')
          }
        }
        edit(null)
        answer(null)
        ask('')
      },
      input.mode === 'wiki'
        ? '正在读取目录、建立索引…'
        : input.mode === 'move'
          ? '核对索引和原件…'
          : '保存中…',
    )
  }
  async function upload(key, files) {
    const errors = []
    let added = 0,
      skipped = 0
    for (const [i, f] of files.entries()) {
      wait('导入 ' + (i + 1) + ' / ' + files.length + ' · ' + f.name)
      try {
        if (f.size > 20971520) throw Error('超过 20 MiB')
        const same = (await call('list', { lib: key, filter: f.name })).find(
          (d) => d.path === f.name,
        )
        if (same && !confirm('替换「' + f.name + '」在本库中的副本？')) {
          skipped++
          continue
        }
        const r = await call('upload', {
          lib: key,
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
    await refresh(key, 0)
    answer(null)
    tell('已导入 ' + added + ' 份，跳过 ' + skipped + ' 份')
    if (errors.length)
      fail(
        errors.length + ' 份导入失败，可重新选择文件。\n' + errors.join('\n'),
      )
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
        if (action === 'sync') tell('已检查 Wiki 更新')
        answer(null)
        await refresh(key, 0)
      },
      action === 'sync' ? '正在同步…' : '更新中…',
    )
  }
  const newNote = () => start({ mode: 'note', body: '' })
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
  const scopeName =
    scope === '*'
      ? '所有项目'
      : data.workspaces.find((w) => w.id === scope)?.title || '当前项目'
  const targets = data.libraries.filter((l) => !l.root && !l.shared)
  const memory = tab === '记忆'
  const home = !lib && !memory
  const clearSearch = () => {
    fail('')
    answer(null)
    ask('')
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
          {scope && (
            <div className="kb-row kb-scope">
              <label htmlFor="kb-scope">使用范围</label>
              <select
                id="kb-scope"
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
                <option value="*">全局 · 所有项目</option>
                {data.workspaces.map((w) => (
                  <option key={w.id} value={w.id} title={w.path}>
                    项目 · {w.title}
                  </option>
                ))}
              </select>
              <Help title="使用范围怎么选？">
                <p>
                  <b>全局</b>　所有项目的对话都能使用，适合个人偏好、通用手册。
                </p>
                <p>
                  <b>项目</b>
                  　适合项目要求和内部资料。可单独共享资料库，记忆只在本项目使用。
                </p>
                <p>
                  这里决定你在面板里查看和保存的内容。聊天时，DSH
                  根据工作目录识别项目，找不到项目时只查全局。
                </p>
              </Help>
            </div>
          )}
        </header>
        {!scope && error && <div role="alert">{error}</div>}
        {!scope && !error && readyScope === '' && (
          <>
            <h2 className="kb-pick">哪些项目可以使用这些内容？</h2>
            <div className="kb-grid">
              <button className="kb-card kb-item" onClick={() => select('*')}>
                <i>
                  <Icon type="book" />
                </i>
                <strong>全局 · 所有项目</strong>
                <small>通用手册、个人偏好</small>
              </button>
              {!data.workspaces.length && <Btn onClick={()=>run(async()=>{const status=await api('*','status');show(status)})}>在 DSH 创建工作区后刷新</Btn>}
              {data.workspaces.map((w) => (
                <button
                  className="kb-card kb-item"
                  key={w.id}
                  onClick={() => select(w.id)}
                >
                  <i>
                    <Icon type="folder" />
                  </i>
                  <strong>项目 · {w.title}</strong>
                  <small>{w.path}</small>
                </button>
              ))}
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
              {['资料库', '记忆', '结构化资料'].map((t) => (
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
                  {t!=='结构化资料' && <small>
                    {t === '资料库'
                      ? data.libraries.length
                      : data.noteCount || 0}
                  </small>}
                </button>
              ))}
              {tab!=='结构化资料'&&<div className="kb-setting">
                <div>
                  <div className="kb-setting-title">
                    对话时自动查资料和记忆
                    <Help title="对话时会查哪些内容？">
                      <p>
                        开启后，所有项目的 DSH
                        对话都会按问题查找全局、本项目和共享给本项目的内容。
                      </p>
                      <p>
                        最多将 4 份资料的片段和 3
                        条记忆发给当前模型。没有匹配或查找超时就跳过。这个开关只查找内容，不会把聊天写入记忆。
                      </p>
                      <p>
                        关闭后仍可在这里搜索，历史对话保留已有引用。在 DSH
                        原生对话里也可以输入 <code>/wtt-search 关键词</code>。
                      </p>
                    </Help>
                  </div>
                  <small>
                    所有项目 ·{' '}
                    {data.auto
                      ? '相关内容会发送给当前模型'
                      : '已关闭，可手动搜索'}
                  </small>
                </div>
                <Switch
                  label="对话时自动查资料和记忆"
                  checked={!!data.auto}
                  onChange={(enabled) => {
                    if (
                      !enabled ||
                      confirm(
                        '为所有项目开启自动查找？\n\n每次提问时，匹配的全局、本项目和共享资料片段及记忆会发送给当前对话模型。',
                      )
                    )
                      mutate('auto', { enabled })
                  }}
                />
              </div>}
            </nav>
            {tab==='结构化资料' ? (scope==='*'?<p>请选择具体工作区管理结构化资料。</p>:<Records key={scope} call={call} Btn={Btn} Input={Input}/>):<>
            {home && !result && (
              <div className="kb-entries">
                <Entry
                  icon="folder"
                  title="连接已有 Wiki"
                  description="选择含 index.md 的文件夹，原文件只读"
                  onClick={() => start({ mode: 'wiki' })}
                />
                <Entry
                  icon="upload"
                  title="导入本地文件"
                  description="把 PDF、Word、表格等存入新库或已有库"
                  onClick={() => start({ mode: 'new' })}
                />
              </div>
            )}
            {memory && !result && (
              <>
                <div className="kb-row kb-between">
                  <div>
                    <h2>{scope === '*' ? '通用偏好' : '项目要求与偏好'}</h2>
                    {scope === '*' && (
                      <small>
                        想在对话里保存记忆？先在「使用范围」选择具体项目。
                      </small>
                    )}
                  </div>
                  <Btn primary onClick={newNote}>
                    ＋ 添加记忆
                  </Btn>
                </div>
                {scope !== '*' && (
                  <div className="kb-setting kb-capture">
                    <div>
                      <div className="kb-setting-title">
                        用「记住：」保存项目记忆
                        <Help title="怎样从对话保存记忆？">
                          <p>
                            开启后，在本项目的 DSH
                            或小瓦对话里单独发一行，例如「记住：所有报价都用人民币」。
                          </p>
                          <p>
                            普通消息不会变成记忆。临时要求、跨项目要求和疑似密钥等会跳过。请在这里核对保存结果，关闭此项会保留已有记忆。
                          </p>
                          <p>
                            DSH 原生项目对话还可以直接使用{' '}
                            <code>/wtt-remember 内容</code>，无需开启此项。
                          </p>
                        </Help>
                      </div>
                      <small>
                        仅本项目 · 单独发送一行，如「记住：周报先写结论」
                      </small>
                    </div>
                    <Switch
                      checked={!!data.capture}
                      label="用「记住：」保存项目记忆"
                      onChange={(enabled) => mutate('capture', { enabled })}
                    />
                  </div>
                )}
              </>
            )}
            {lib && (
              <>
                <button className="kb-back" onClick={reset}>
                  ← 返回资料库
                </button>
                <div className="kb-row kb-between">
                  <div>
                    <h2>{lib.name}</h2>
                    <small>
                      {lib.root ? '本地 Wiki' : '导入文件'} · {lib.count} 份
                      {lib.shared ? ' · 来自其他项目，只读' : ''}
                      {!lib.enabled ? ' · 已暂停检索和共享' : ''}
                    </small>
                  </div>
                  {!lib.shared && (
                    <div className="kb-row">
                      {lib.root ? (
                        <Btn
                          primary
                          onClick={() => mutate('sync', { lib: active })}
                        >
                          立即同步
                        </Btn>
                      ) : (
                        <Btn
                          primary
                          onClick={() =>
                            start({ mode: 'new', target: String(active) })
                          }
                        >
                          导入文件
                        </Btn>
                      )}
                      <Btn
                        onClick={() => {
                          if (
                            !lib.enabled ||
                            confirm(
                              '暂停「' +
                                lib.name +
                                '」的检索和共享？保留库内资料，可随时恢复。',
                            )
                          )
                            mutate('enabled', {
                              lib: active,
                              enabled: !lib.enabled,
                            })
                        }}
                      >
                        {lib.enabled ? '暂停使用' : '恢复使用'}
                      </Btn>
                      <Btn
                        variant="ghost"
                        onClick={() => {
                          if (
                            confirm(
                              lib.root
                                ? '断开「' +
                                    lib.name +
                                    '」并清除本地索引？原文件会保留。'
                                : '删除「' +
                                    lib.name +
                                    '」及其中所有导入副本？原文件会保留，删除后无法恢复本库。',
                            )
                          )
                            mutate('remove', { lib: active }, null)
                        }}
                      >
                        {lib.root ? '断开连接' : '删除资料库'}
                      </Btn>
                    </div>
                  )}
                </div>
                {lib.offline && (
                  <p role="alert">
                    {lib.shared
                      ? '来源不可用，请联系共享方同步资料。'
                      : '找不到原索引或文件已变动。请先同步，目录已移动时请更改文件夹。'}
                  </p>
                )}
                {lib.root && !lib.shared && (
                  <details className="kb-meta" key={lib.id} open={lib.offline}>
                    <summary>
                      同步详情 ·{' '}
                      {lib.updated ? updatedAt(lib.updated) : '等待首次同步'}
                    </summary>
                    <div className="kb-row">
                      <span>
                        {lib.root}/{lib.summary.indexRel}
                      </span>
                      <Btn onClick={() => start({ mode: 'move', root: '' })}>
                        更改文件夹
                      </Btn>
                    </div>
                    <small>启用时每两分钟检查一次变化，不会改写原文件。</small>
                  </details>
                )}
                {lib.summary.missing?.length > 0 && (
                  <details>
                    <summary>
                      无法打开的链接 · {lib.summary.missing.length}
                    </summary>
                    {lib.summary.missing.join('、')}
                  </details>
                )}
                {lib.summary.failed > 0 && (
                  <details>
                    <summary>{lib.summary.failed} 份未导入</summary>
                    {lib.summary.errors.join('、')}
                  </details>
                )}
              </>
            )}
            {lib && scope !== '*' && !lib.shared && available.length > 0 && (
              <details className="kb-share" key={lib.id}>
                <summary>
                  共享给其他项目
                  {lib.recipients.length ? ' · ' + lib.recipients.length : ''}
                </summary>
                <small>
                  勾选后，对方可查看此库和后续更新。取消勾选即可撤销，记忆不会共享。
                </small>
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
                              '」检索和预览此库的全部资料及后续更新？开启对话自动查找后，相关内容会发送给当前模型。',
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
              <LibraryEditor
                {...{
                  form,
                  edit,
                  save,
                  scopeName,
                  targets,
                  busy,
                  error,
                  fail,
                  renderFactorySlot,
                }}
              />
            )}
            {((lib && lib.enabled && !lib.offline && lib.count > 0) ||
              (!lib &&
                ((home && data.libraries.length > 0) ||
                  data.noteCount > 0))) && (
              <form className="kb-find" onSubmit={search}>
                <Icon type="search" />
                <input
                  maxLength={2000}
                  type="search"
                  aria-label={memory ? '搜索记忆' : '搜索资料'}
                  placeholder={
                    lib
                      ? '在这个资料库中搜索标题或正文'
                      : memory
                        ? '搜索记忆中的关键词'
                        : '搜索' +
                          (scope === '*' ? '全局' : '本项目') +
                          '资料和记忆'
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
            {!form && (
              <>
                <div role="status">
                  {busy === '搜索中…' ? '' : busy || notice}
                </div>
                {error && !view && <div role="alert">{error}</div>}
              </>
            )}
            {result ? (
              <>
                <div className="kb-row kb-between">
                  <h3>
                    搜索结果 ·{' '}
                    {(!memory ? result.hits.length : 0) + result.notes.length}
                  </h3>
                  <Btn onClick={clearSearch}>清除搜索</Btn>
                </div>
                {(memory || !result.hits.length) && !result.notes.length && (
                  <p>
                    没有匹配的内容。试试原文里的关键词或编号，或切换使用范围。
                  </p>
                )}
                {!memory &&
                  result.hits.map((h) => (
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
            {home && !result && (
              <>
                {data.libraries.length > 0 ? (
                  <h3 className="kb-list-title">已添加的资料库</h3>
                ) : (
                  <div className="kb-empty">
                    <Icon type="book" />
                    <strong>还没有资料库</strong>
                    <small>添加资料后，可按关键词搜索并查看原文。</small>
                    <Btn variant="ghost" onClick={newNote}>
                      只想记下偏好？添加记忆
                    </Btn>
                  </div>
                )}
                <div className="kb-grid kb-libraries">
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
                        {l.root ? 'Wiki · 只读同步' : '文件副本'} · {l.count} 份
                        {l.shared && ' · 其他项目共享'}
                        {!!l.recipients.length &&
                          ' · 已共享给 ' + l.recipients.length + ' 个项目'}
                        {l.offline && ' · 待同步'}
                        {!l.enabled && ' · 已停用'}
                      </small>
                    </button>
                  ))}
                </div>
              </>
            )}
            {memory && !result && !notes.length && (
              <div className="kb-empty">
                <Icon type="note" />
                <strong>还没有保存记忆</strong>
                <small>
                  {scope === '*'
                    ? '试试添加「先给结论，再列依据」，所有项目都能使用。'
                    : '试试添加「本项目的报价统一用人民币」。'}
                </small>
              </div>
            )}
            {(memory || result) &&
              notes.map((n) => (
                <article key={n.id} className="kb-card">
                  <div className="kb-text">{n.body}</div>
                  <div className="kb-row kb-between">
                    <small>
                      {result && '记忆 · '}
                      {n.origin === 'chat'
                        ? '对话 · '
                        : n.origin === 'command'
                          ? '命令 · '
                          : '手动添加 · '}
                      {updatedAt(n.updated)}
                    </small>
                    <div className="kb-row">
                      <Btn
                        onClick={() =>
                          start({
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
                          if (
                            confirm(
                              '删除这条记忆？删除后无法恢复，历史对话中的内容会保留。',
                            )
                          )
                            mutate('forget', { id: n.id })
                        }}
                      >
                        删除
                      </Btn>
                    </div>
                  </div>
                </article>
              ))}
            {memory && !result && (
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
                      ? '尚无可预览的文档，请检查 Wiki 索引中的链接。'
                      : lib.shared
                        ? '共享方尚未导入文件。'
                        : '点击「导入文件」添加第一份资料。'}
                  </p>
                )}
                {docs.map((d) => (
                  <div className="kb-row kb-doc" key={d.id}>
                    <button onClick={() => open(d)}>
                      <strong>{d.title}</strong>
                      <small>
                        {d.path}
                        {lib.root && !d.linked && ' · 未列入索引'}
                      </small>
                    </button>
                    {!lib.root && !lib.shared && (
                      <Btn
                        onClick={() => {
                          if (
                            confirm(
                              '移除「' +
                                d.path +
                                '」的本库副本？原文件会保留。',
                            )
                          )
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
          </>}
          </fieldset>
        )}
        <dialog
          aria-label="资料原文"
          ref={dialog}
          onClose={() => {
            preview(null)
            fail('')
          }}
        >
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
                  <summary>关联文档 · {view.links.length}</summary>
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
