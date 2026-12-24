import React, { useEffect, useState, useRef } from 'react'
import { Button, Input, Modal } from '@deepseek-ai/dsh-client-ui-primitives'
import { Glyph } from './entry.jsx'
import { projectLabel } from './wechat.mjs'
import { taskPanel } from './routes.mjs'

function MissingPicker({ fallback }) {
  useEffect(() => {
    fallback()
  }, [])
  return null
}

export function SpacePicker({
  api,
  sessionId,
  open,
  groupOwner,
  request,
  clear,
  renderFactorySlot,
}) {
  const [state, set] = useState(null)
  const [page, view] = useState('')
  const [query, search] = useState('')
  const [chosen, pick] = useState('')
  const [error, fail] = useState('')
  const [pending, wait] = useState(false)
  const [native, setNative] = useState(null)
  const [parent, setParent] = useState('')
  const [folderFrom, setFolderFrom] = useState(null)
  const busy = pending || !!native
  const [folder, show] = useState(null)
  const [resources, load] = useState(null)
  const [options, edit] = useState({})
  const [defaulted, makeDefault] = useState(false)
  const ticket = useRef(0)
  const call = (action, data = {}) => api(action, { sessionId, ...data })
  const projects = state?.projects || []
  const active = projects.find((p) => p.id === chosen)
  const revision = state?.binding.revision
  const delegated = state?.binding.delegated === true
  useEffect(() => {
    if (revision === undefined) return
    window.dispatchEvent(new CustomEvent('wtt-delegation', { detail: { sessionId, delegated } }))
  }, [sessionId, revision, delegated])
  const once = request?.type === 'once'
  const close = () => {
    ticket.current++
    setNative(null)
    view('')
    fail('')
    clear()
    wait(false)
  }
  useEffect(() => {
    let live = true
    function refresh(e) {
      if (e && e.detail !== sessionId) return
      call('space.list', { initialize: !e })
        .then((r) => {
          if (live) set((old) => (old && old.binding.revision > r.binding.revision ? old : r))
        })
        .catch((e) => {
          if (live) fail(e.message)
        })
    }
    refresh()
    window.addEventListener('wtt-space-refresh', refresh)
    window.addEventListener('wtt-space-bound', refresh)
    return () => {
      live = false
      ticket.current++
      window.removeEventListener('wtt-space-bound', refresh)
      window.removeEventListener('wtt-space-refresh', refresh)
    }
  }, [sessionId])
  async function run(fn) {
    const id = ++ticket.current
    wait(true)
    fail('')
    try {
      const value = await fn()
      if (id === ticket.current) return value
    } catch (e) {
      if (id === ticket.current) fail(e.message)
    } finally {
      if (id === ticket.current) wait(false)
    }
  }
  async function save(data, action = 'space.select') {
    const result = await run(() => call(action, { revision, confirmed: true, ...data }))
    if (!result) return
    set(result)
    window.dispatchEvent(new CustomEvent('wtt-space-refresh', { detail: sessionId }))
    close()
    if (once) open(taskPanel, request.task)
  }
  async function manage(project) {
    pick(project.id)
    view('manage')
    load(null)
    makeDefault(false)
    const [context, boards] =
      (await run(() =>
        Promise.all([call('context'), call('canvases', { projectId: project.id })]),
      )) || []
    if (!context) return
    const b = context.binding
    const preset =
      project.id === state.projectId
        ? {
            canvasId: b.canvas?.canvasId ?? (b.spaceRevision ? '' : undefined),
            course: b.course,
            libraries: b.libraries,
          }
        : project.preset
    const validCourse = context.courses.find(
      (c) => c.id === preset.course?.id && c.epoch === preset.course?.epoch,
    )
    const validCanvas = boards.some((c) => c.id === preset.canvasId)
    const libraries = (preset.libraries || []).filter((id) =>
      context.libraries.some((l) => l.id === id && l.enabled),
    )
    if (
      (preset.course && !validCourse) ||
      (preset.canvasId && !validCanvas) ||
      libraries.length !== (preset.libraries || []).length
    )
      fail('原关联中有不可用的资源，请核对后再保存。')
    const namedCanvas =
      request?.type === 'canvas' ? boards.filter((b) => b.title === request.name) : []
    const namedCourse =
      request?.type === 'course' ? context.courses.filter((c) => c.name === request.name) : []
    edit({
      canvasId:
        namedCanvas.length === 1
          ? namedCanvas[0].id
          : validCanvas
            ? preset.canvasId
            : preset.canvasId == null && boards.length === 1
              ? boards[0].id
              : '',
      course: namedCourse.length === 1 ? namedCourse[0] : validCourse || null,
      libraries,
    })
    load({ ...context, boards })
  }
  function manual(from) {
    setFolderFrom(from)
    show(null)
    search('')
    browse(from.target === 'create' ? parent : '')
  }
  function chooseDirectory() {
    if (busy) return
    fail('')
    const from = { target: page, input: query, revision, id: ++ticket.current }
    if (!globalThis.dshDesktop || !renderFactorySlot) return manual(from)
    setNative(from)
  }
  function finish(from, path) {
    if (revision !== from.revision) {
      fail('工作区已更新，请重新选择')
      return
    }
    if (from.target === 'create') {
      setParent(path)
      search(from.input)
      view('create')
    } else save({ path })
  }
  function settle(path, unavailable = false) {
    if (!native || ticket.current !== native.id) return
    ticket.current++
    setNative(null)
    if (unavailable) manual(native)
    else if (path) finish(native, path)
  }
  const systemPicker =
    native &&
    renderFactorySlot(
      'directory.browser.native',
      {
        open: true,
        busy: false,
        onPicked: (path) => settle(path),
        onCancel: () => settle(null),
        onError: () => settle(null, true),
      },
      { fallback: <MissingPicker fallback={() => settle(null, true)} /> },
    )
  async function browse(path = '') {
    view('folder')
    const result = await run(async () => {
      const url = new URL('api/wtt-creation-workbench', document.baseURI)
      url.searchParams.set('directory', path)
      const r = await fetch(url, { mode: 'same-origin', cache: 'no-store' })
      const value = await r.json()
      if (!r.ok || !value.entries) throw Error('无法读取此文件夹')
      return value
    })
    if (result) {
      show(result)
      search(result.path)
    }
  }
  function begin(mode = 'list') {
    fail('')
    search('')
    setParent('')
    view(mode)
    makeDefault(false)
    run(() => call('space.list')).then((r) => {
      if (r) set(r)
    })
  }
  useEffect(() => {
    if (!request || !state) return
    if (request.type === 'locate') {
      run(async () => {
        const [job] = await call('jobs')
        if (!job) throw Error('当前对话没有可保存的预览')
        const detail = await call('job', { id: job.id })
        if (detail.target || !detail.draft || detail.phase !== 'review')
          throw Error('请先生成一份尚未指定画布的预览')
        const hits = projects.filter((p) => p.name === request.name)
        if (hits.length !== 1) throw Error('请手动选择工作区后，在任务记录中核对画布')
        const project = hits[0],
          boards = await call('canvases', { projectId: project.id })
        const canvasId = project.preset.canvasId ?? (boards.length === 1 ? boards[0].id : null)
        if (!canvasId) throw Error('请在工作区管理中选择画布')
        await call('locate', {
          id: job.id,
          revision: detail.revision,
          confirmed: true,
          once: { projectId: project.id, canvasId },
        })
        open(taskPanel, { view: 'history', jobId: job.id })
      }).finally(clear)
      return
    }
    if (request.type === 'create') {
      setParent('')
      view('create')
      search(request.name)
      return
    }
    if (request.type === 'default') {
      save({ projectId: state.fallback })
      return
    }
    let hits = projects.filter((p) => p.name === request.name)
    if (!hits.length && request.name)
      hits = projects.filter((p) => p.name === request.name.replace(/(项目|工作区)$/, ''))
    if (hits.length === 1 && request.type === 'switch') {
      save({ projectId: hits[0].id })
      return
    }
    if (hits.length === 1 && request.type === 'once') {
      manage(hits[0])
      return
    }
    if (['course', 'canvas'].includes(request.type)) {
      const current = projects.find((p) => p.id === state.projectId)
      if (current) {
        manage(current)
        return
      }
    }
    search(request.name || '')
    view('list')
  }, [request, !!state])
  const patch = (part) => edit((o) => ({ ...o, ...part }))
  const fallback = projects.find((p) => p.id === state?.fallback)
  const label = state?.projectId ? state.name : '选择项目'
  const modes = {
    list: '选择工作区',
    create: '新建工作区',
    manage: active?.name || '管理工作区',
    folder: '选择本地文件夹',
    permission: '交付方式',
  }
  const link = (title, fn, selected) => (
    <Button size="sm" variant="ghost" disabled={busy} onClick={fn} aria-pressed={selected}>
      {title}
    </Button>
  )
  const mode = state?.binding.readOnly
    ? '仅预览'
    : state?.binding.reviewTeam
      ? '交付前确认'
      : groupOwner
        ? '群主统筹'
        : delegated
          ? '全权委托'
          : '按已有授权执行'
  const permission = (title, options) => {
    const selected = title.startsWith(mode)
    return link(
      title,
      selected ? close : () => save({ readOnly: false, ...options }, 'space.permission'),
      selected,
    )
  }
  const boards = resources?.boards || []
  return (
    <>
      <div className="wb-space-controls">
        <Button
          size="sm"
          variant="ghost"
          aria-label={'工作区 · ' + label}
          title={label + (state?.binding.canvas ? ' / ' + state.binding.canvas.title : '')}
          onClick={() => begin()}
        >
          <Glyph name="folder" />
          <span>{label}</span>
          <Glyph name="down" size={12} />
        </Button>
        {link(mode, () => begin('permission'))}
      </div>
      {systemPicker}
      {!page && error && <span role="alert">{error}</span>}
      {page && (
        <Modal
          open
          title={modes[page]}
          className="wt-modal wb-space-modal"
          closeLabel="关闭"
          onClose={close}
        >
          <div className="wt-form">
            {page === 'list' && (
              <>
                <Input
                  autoFocus
                  aria-label="搜索工作区"
                  placeholder="搜索工作区"
                  value={query}
                  onChange={(e) => search(e.target.value)}
                />
                <div className="wb-spaces">
                  <button
                    disabled={busy || !state || (!!state?.fallback && !fallback)}
                    onClick={() => save({ projectId: state.fallback })}
                  >
                    <Glyph name="folder" />
                    <span>默认工作区{fallback ? ' · ' + fallback.name : ''}</span>
                    {state?.projectId === state?.fallback ? '✓' : ''}
                  </button>
                  {projects.some((p) => p.used) && <small>工作区 · 最近使用优先</small>}
                  {projects
                    .filter((p) => p.name.toLowerCase().includes(query.trim().toLowerCase()))
                    .map((p) => (
                      <div className="wb-space-row" key={p.id}>
                        <button
                          disabled={busy}
                          aria-pressed={p.id === state.projectId}
                          onClick={() => (once ? manage(p) : save({ projectId: p.id }))}
                        >
                          <Glyph name="folder" />
                          <span>{projectLabel(projects, p)}</span>
                          {p.id === state.projectId ? '✓' : ''}
                        </button>
                        {link('管理', () => manage(p))}
                      </div>
                    ))}
                  {query &&
                    !projects.some((p) =>
                      p.name.toLowerCase().includes(query.trim().toLowerCase()),
                    ) && <small>没有匹配的工作区</small>}
                </div>
                {state && !state.root && <small>新建或登记目录需要更新创作工作台。</small>}
                <div className="wb-space-actions">
                  {state?.root &&
                    link('＋ 新建工作区', () => {
                      setParent('')
                      view('create')
                    })}
                  {state?.root && link('选择本地文件夹', chooseDirectory)}
                  {state?.fallback &&
                    link('清除默认选择', () => save({ projectId: '', makeDefault: true }))}
                </div>
              </>
            )}
            {page === 'create' && (
              <>
                <Input
                  autoFocus
                  disabled={busy}
                  aria-label="工作区名称"
                  placeholder="工作区名称"
                  value={query}
                  onChange={(e) => search(e.target.value)}
                />
                <small>
                  创建于{' '}
                  {parent || projects.find((p) => p.id === state?.root)?.path || '工作台默认目录'}
                </small>
                {state?.canChooseParent && (
                  <div className="wb-space-actions">
                    {link('更改位置', chooseDirectory)}
                    {parent && link('恢复默认位置', () => setParent(''))}
                  </div>
                )}
                <Button
                  variant="primary"
                  disabled={busy || !query.trim()}
                  onClick={() => save({ create: query.trim(), parent: parent || undefined })}
                >
                  创建并切换
                </Button>
              </>
            )}
            {page === 'folder' && (
              <>
                <Input
                  disabled={busy}
                  aria-label="文件夹路径"
                  value={query}
                  onChange={(e) => search(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') browse(query)
                  }}
                />
                <div className="wb-spaces">
                  {folder?.crumbs.length > 1 &&
                    link('上一级', () => browse(folder.crumbs.at(-2).path))}
                  {folder?.entries
                    .filter((d) => !d.hidden)
                    .map((d) => (
                      <button key={d.path} disabled={busy} onClick={() => browse(d.path)}>
                        <Glyph name="folder" />
                        <span>{d.name}</span>
                      </button>
                    ))}
                </div>
                {folderFrom.target !== 'create' && <small>将在所选文件夹中登记工作台项目。</small>}
                <Button
                  variant="primary"
                  disabled={busy || !query.trim()}
                  onClick={() =>
                    query === folder?.path ? finish(folderFrom, query) : browse(query)
                  }
                >
                  {query !== folder?.path
                    ? '浏览'
                    : folderFrom.target === 'create'
                      ? '选择此位置'
                      : '使用此文件夹'}
                </Button>
              </>
            )}
            {page === 'permission' && (
              <>
                {groupOwner ? (
                  <>
                    {permission('群主统筹 · ' + groupOwner + '按已有授权交付')}
                    <small>新增费用、外发、覆盖删除和权限变更仍需确认。</small>
                    {permission('交付前确认 · 成品由你把关', { reviewTeam: true })}
                  </>
                ) : (
                  <>
                    <small>当前对话的文稿、课件和出题任务</small>
                    {state?.canDelegate && (
                      <>
                        {permission('全权委托 · 小瓦代你决策、分工和验收', { delegated: true })}
                        <small>仅本对话生效。新增费用、外发、覆盖删除和权限变更仍需确认。</small>
                      </>
                    )}
                    {permission('按已有授权执行 · 多步创作自动交付')}
                    {permission('交付前确认 · 多步创作只确认一次', { reviewTeam: true })}
                  </>
                )}
                {permission('仅预览 · 禁止交付', { readOnly: true })}
              </>
            )}
            {page === 'manage' && resources && (
              <>
                <small>{active?.path}</small>
                <label>
                  创作画布
                  <select
                    value={options.canvasId}
                    onChange={(e) => patch({ canvasId: e.target.value })}
                  >
                    <option value="">任务时选择</option>
                    {boards.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.title}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  题库项目
                  <select
                    value={options.course?.id || ''}
                    onChange={(e) =>
                      patch({
                        course: resources.courses.find((c) => c.id === e.target.value) || null,
                      })
                    }
                  >
                    <option value="">任务时选择</option>
                    {resources.courses.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </label>
                {!!resources.libraries.length && (
                  <fieldset>
                    <legend>可选知识库 · 仅在机器人授权内使用</legend>
                    {resources.libraries.map((l) => (
                      <label key={l.id}>
                        <input
                          type="checkbox"
                          disabled={!l.enabled && !options.libraries.includes(l.id)}
                          checked={options.libraries.includes(l.id)}
                          onChange={(e) =>
                            patch({
                              libraries: e.target.checked
                                ? [...options.libraries, l.id]
                                : options.libraries.filter((i) => i !== l.id),
                            })
                          }
                        />
                        {l.name}
                      </label>
                    ))}
                  </fieldset>
                )}
                <label className="wb-space-check">
                  <input
                    type="checkbox"
                    checked={defaulted}
                    onChange={(e) => makeDefault(e.target.checked)}
                  />
                  设为新对话默认工作区
                </label>
                {once && (
                  <Button
                    disabled={!options.canvasId || busy}
                    onClick={() => {
                      open(taskPanel, {
                        ...request.task,
                        once: { projectId: chosen, canvasId: options.canvasId },
                      })
                      close()
                    }}
                  >
                    仅本次使用
                  </Button>
                )}
                <Button
                  variant="primary"
                  disabled={busy}
                  onClick={() => save({ projectId: chosen, options, makeDefault: defaulted })}
                >
                  {once ? '切换并继续' : '保存并使用'}
                </Button>
              </>
            )}
            {pending && <small role="status">正在读取…</small>}
            {error && <div role="alert">{error}</div>}
            {page === 'folder' && folderFrom.target === 'create'
              ? link('返回新建工作区', () => {
                  fail('')
                  search(folderFrom.input)
                  view('create')
                })
              : page !== 'list' && page !== 'permission' && link('返回工作区列表', () => begin())}
          </div>
        </Modal>
      )}
    </>
  )
}
