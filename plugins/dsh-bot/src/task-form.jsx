import React, { useState, useEffect, useRef } from 'react'
import { WorkbenchTask } from './workbench-task.jsx'
import { Glyph, Face } from './entry.jsx'
import {
  effective,
  templates,
  memoryScopes,
  modes,
  taskKinds,
  forTask,
  actionNames,
  examScope,
} from './profiles.mjs'
import {
  Field,
  Input,
  Btn,
  Select,
  Toggle,
  Block,
  ErrorText,
  periodOptions,
  toggle,
  botArgs,
  useLoad,
  Source,
  DataPreview,
  Lookup,
  modelLabel,
} from './task-common.jsx'
const locked = (mode) => ['require', 'forbid'].includes(mode)
const choose = (items, id) => items?.find((row) => row.id === id)
const itemsOf = (rows, key = 'name') => rows?.map((r) => [r.id, r[key]]) || []

function Stock({ bot, call, initial, stock, select, jump, options, patch, quick, busy, perform }) {
  const [term, input] = useState(quick ? initial.goal || '' : '')
  const [query, search] = useState(term)
  const { value: results, error } = useLoad('query:' + query, () => call('stocks', { query }))
  const [snapshot, set] = useState(null)
  const symbol =
    results?.databaseId === stock?.databaseId
      ? results?.symbols.find((r) => r.symbol === stock?.symbol)
      : null
  const handled = useRef(null)
  useEffect(() => {
    if (!quick || !results || handled.current === results) return
    handled.current = results
    const term = query.trim().toLowerCase()
    const matches = results.symbols.filter(
      (r) =>
        r.name === term ||
        r.symbol.toLowerCase() === term ||
        r.symbol.replace(/^[a-z]+/i, '') === term,
    )
    if (term && matches.length === 1)
      select({ symbol: matches[0].symbol, databaseId: results.databaseId })
  }, [quick, results, query, select])
  async function view() {
    const quote = await call('quote', { ...botArgs(bot), ...stock, period: options.period })
    set(quote)
    jump('wtt-wanalysis', {
      symbol: quote.symbol,
      name: quote.name,
      period: quote.period,
      adjust: quote.adjust,
      databaseId: quote.databaseId,
    })
  }
  return (
    <Block
      title="本机行情"
      action={
        <Btn quiet run={() => jump('wtt-wanalysis')}>
          股票分析
        </Btn>
      }
    >
      <div className="wb-actions">
        <Input
          className="wb-grow"
          aria-label="证券名称或代码"
          maxLength={80}
          placeholder="证券名称或代码"
          value={term}
          onChange={(e) => input(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.nativeEvent.isComposing) search(term)
          }}
        />
        <Btn run={() => search(term)}>查找</Btn>
      </div>
      <ErrorText>{error}</ErrorText>
      <Select
        label="证券"
        value={symbol?.symbol}
        empty={results && !results.symbols.length ? '本机没有匹配的证券' : '选择证券'}
        items={
          results?.symbols.map((s) => [
            s.symbol,
            (s.favorite ? '★ ' : '') + s.name + ' · ' + s.symbol,
          ]) || []
        }
        on={(v) => {
          select(v ? { symbol: v, databaseId: results.databaseId } : null)
          set(null)
        }}
      />
      <Select
        label={bot.fixedPeriod ? '行情周期 · 固定' : '行情周期'}
        disabled={bot.fixedPeriod}
        value={options.period}
        items={periodOptions}
        on={(period) => {
          patch({ period })
          set(null)
        }}
      />
      {quick && (
        <Btn primary disabled={busy || !symbol} run={() => perform(view)}>
          查看{options.period === 'daily' ? '日线' : '周线'}
        </Btn>
      )}
      {snapshot && (
        <div className="wb-result">
          <strong>
            {snapshot.name} · {snapshot.symbol}
          </strong>
          <p>
            {snapshot.asOf} · 收 {snapshot.bars.at(-1)?.close} ·{' '}
            {snapshot.adjust === 'qfq' ? '前复权' : '不复权'}
          </p>
        </div>
      )}
    </Block>
  )
}
function Libraries({ data, bot, optional, setOptional, query, setQuery, reader }) {
  if (!bot.libraries.length) return reader ? <p>请先在「机器人」绑定资料库</p> : null
  return (
    <Block title="知识库">
      {bot.libraries.map(({ id, mode }) => {
        const lib = choose(data.libraries, id)
        const title = (lib ? lib.name + ' · ' + lib.origin : '资料库 #' + id) + ' · ' + modes[mode]
        return (
          <React.Fragment key={id}>
            <Toggle
              label={title}
              value={mode !== 'optional' || optional.includes(id)}
              lock={mode !== 'optional'}
              disabled={!lib?.enabled}
              on={() => setOptional(toggle(optional, id))}
            />
            {!lib?.enabled && <ErrorText>暂不可用，请检查授权或资料来源</ErrorText>}
          </React.Fragment>
        )
      })}
      {!reader && (
        <Field label="检索词">
          <Input
            placeholder="留空使用任务描述"
            maxLength={180}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </Field>
      )}
    </Block>
  )
}

function Form({
  data,
  call,
  bot,
  initial,
  token,
  local,
  perform,
  busy,
  jump,
  showJob,
  onBinding,
  manage,
}) {
  const { binding, projects, courses, capabilities } = data
  const { kind } = bot
  const exam = kind === 'exam',
    lesson = kind === 'lesson',
    reader = kind === 'reader',
    analyst = kind === 'analyst'
  const parent = initial.parent
  const key = formKey(bot, kind, parent)
  const cached = local.forms.get(key)
  const oldDraft = initial.goal != null && cached?.token !== token ? null : cached
  const prior =
    oldDraft && oldDraft.spaceRevision !== (binding.spaceRevision || 0)
      ? {
          goal: oldDraft.goal,
          query: oldDraft.query,
          options: oldDraft.options,
          count: oldDraft.count,
          pageCount: oldDraft.pageCount,
        }
      : oldDraft
  const [goal, setGoal] = useState(prior?.goal ?? initial.goal ?? '')
  const [count, setCount] = useState(prior?.count ?? initial.count ?? 10)
  const [pageCount, setPages] = useState(prior?.pageCount ?? initial.pageCount ?? 5)
  const [query, setQuery] = useState(prior?.query || '')
  const [optional, setOptional] = useState(
    () =>
      prior?.optional ??
      (initial.once
        ? []
        : bot.libraries
            .filter((l) => l.mode === 'optional' && binding.libraries?.includes(l.id))
            .map((l) => l.id)),
  )
  const [results, lookup] = useState(null)
  const [options, setOptions] = useState(
    () =>
      prior?.options ??
      effective(bot, initial.period && !bot.fixedPeriod ? { period: initial.period } : {}),
  )
  const patch = (o) => setOptions({ ...options, ...o })
  const [target, setTarget] = useState(
    () =>
      initial.once ||
      parent?.target ||
      prior?.target ||
      binding.canvas ||
      (binding.projectId ? { projectId: binding.projectId } : null) ||
      (projects.length === 1 ? { projectId: projects[0].id } : null),
  )
  const [source, setSource] = useState(
    parent?.receipt.source || (prior ? prior.source : exam ? binding.source : null),
  )
  const [course, setCourse] = useState(
    prior?.course || binding.course || (courses.length === 1 ? courses[0] : null),
  )
  const [read, setRead] = useState(null)
  const [revise, setRevise] = useState(initial.revise === true || prior?.revise === true)
  const [stock, setStock] = useState(analyst && initial.goal ? null : prior?.stock || binding.stock)
  const [useStock, takeStock] = useState(prior?.useStock === true)
  const [accepted, accept] = useState(null)
  const [operation, newOperation] = useState(null)
  useEffect(() => {
    if (goal || query || initial.goal != null)
      local.forms.set(key, {
        token,
        spaceRevision: binding.spaceRevision || 0,
        goal,
        query,
        count,
        pageCount,
        target,
        source,
        revise,
        course,
        optional,
        options,
        stock,
        useStock,
      })
    else local.forms.delete(key)
  }, [
    key,
    token,
    initial.goal,
    goal,
    query,
    count,
    pageCount,
    local,
    target,
    source,
    revise,
    course,
    optional,
    options,
    stock,
    useStock,
  ])
  const projectId = target?.projectId,
    canvasId = target?.canvasId
  const canEdit = !reader && !analyst
  const { value: canvases, error: projectError } = useLoad(
    canEdit && projectId && projectId + data.nonce,
    () => call('canvases', { projectId }),
  )
  useEffect(() => {
    if (
      canvases?.length === 1 &&
      projectId &&
      !canvasId &&
      (!binding.spaceRevision || binding.projectId !== projectId)
    )
      setTarget({ projectId, canvasId: canvases[0].id })
  }, [canvases, projectId, canvasId, binding.spaceRevision, binding.projectId])
  const canRead = !initial.once && bot.rights.includes('source')
  const { value: cards, error: cardError } = useLoad(
    canRead && canvasId && JSON.stringify([projectId, canvasId, data.nonce]),
    () => call('cards', { target }),
  )
  const card = cards?.find((c) => c.nodeId === source?.nodeId && c.cardId === source?.cardId)
  const version = card?.versions.find((v) => v.versionId === source?.versionId)
  const newer = version && card.headVersionId !== version.versionId
  const model = bot.model || data.defaultModel
  const missing = (keys) =>
    keys
      .filter((k) => !capabilities.find((c) => c.key === k)?.version)
      .map((key) => capabilities.find((c) => c.key === key)?.name)
  const absent = missing(
    analyst
      ? ['stock']
      : reader
        ? ['knowledge']
        : exam
          ? ['canvas', 'exam']
          : ['canvas', ...(useStock ? ['stock'] : [])],
  )
  const lastSpace = useRef(binding.spaceRevision || 0)
  useEffect(() => {
    if (lastSpace.current === (binding.spaceRevision || 0) || initial.once || parent) return
    lastSpace.current = binding.spaceRevision || 0
    setTarget(binding.canvas || (binding.projectId ? { projectId: binding.projectId } : null))
    setCourse(binding.course)
    setSource(null)
    setStock(null)
    takeStock(false)
    lookup(null)
    setRead(null)
    setRevise(false)
    setOptional(
      bot.libraries
        .filter((l) => l.mode === 'optional' && binding.libraries?.includes(l.id))
        .map((l) => l.id),
    )
  }, [binding, initial.once, parent, bot])
  const needSource = exam || revise || !!source
  const issue =
    examScope(bot) ||
    (exam && !canRead
      ? '未获得读取画布卡片的权限'
      : exam && (!Number.isInteger(count) || count < 1 || count > 16)
        ? '每次可出 1 至 16 题'
        : lesson && (!Number.isInteger(pageCount) || pageCount < 2 || pageCount > 16)
          ? '每份课件可做 2 至 16 页'
          : '')
  const deferred = !needSource && !canvasId && !initial.once
  const reason =
    issue ||
    (!goal.trim()
      ? exam
        ? '填写命题要求'
        : '填写任务描述'
      : !model?.model
        ? '请配置 DSH 文本模型'
        : !deferred && !choose(projects, projectId)
          ? '选择创作项目'
          : !deferred && !choose(canvases, canvasId)
            ? '选择画布'
            : exam && !choose(courses, course?.id)
              ? '选择考试项目'
              : needSource && !version
                ? '选择原稿和版本'
                : newer && revise
                  ? '不能在旧版本上追加'
                  : newer && accepted !== card.headVersionId
                    ? '确认是否沿用旧稿'
                    : useStock && !stock
                      ? '选择引用的证券'
                      : !bot.rights.includes(exam ? 'publish' : 'write')
                        ? '机器人未获得交付权限'
                        : parent && exam && !bot.rights.includes('receive')
                          ? '未允许接收委托'
                          : bot.libraries.some(
                                (l) =>
                                  (l.mode !== 'optional' || optional.includes(l.id)) &&
                                  !choose(data.libraries, l.id)?.enabled,
                              )
                            ? '检查资料库权限'
                            : '')
  const ready = !reason && !absent.length
  const args = botArgs(bot)
  const resetSource = (ref) => {
    setSource(ref)
    accept(null)
    setRead(null)
    if (!ref) setRevise(false)
  }
  const selectTarget = (t) => {
    setTarget(t)
    resetSource(null)
  }
  async function bind() {
    const selection = {
      revision: binding.revision,
      canvas: canvasId ? target : null,
      source,
      ...(exam ? { course } : {}),
      ...(useStock ? { stock: { ...stock, period: options.period } } : {}),
    }
    const bound = await call('bind', { selection })
    onBinding(bound)
    return bound
  }
  async function inspect() {
    const current = await bind()
    setRead(await call('read', { ...args, bindingRevision: current.revision }))
  }
  async function start() {
    const bound = initial.once ? binding : await bind()
    const id = operation || crypto.randomUUID()
    newOperation(id)
    const row = await call('start', {
      id,
      ...args,
      kind,
      confirmed: true,
      model,
      goal,
      query,
      optional,
      options,
      revise,
      pageCount,
      count,
      parentId: parent?.id,
      useSource: !!source,
      useStock,
      bindingRevision: bound.revision,
      previewOnly: deferred,
      once: initial.once ? target : undefined,
      acceptedHead: accepted,
    })
    local.forms.delete(key)
    newOperation(null)
    showJob(row.id)
  }
  if (absent.length)
    return <ErrorText>{absent.join('、')} 未提供所需能力，请先启用或更新</ErrorText>
  if (analyst)
    return bot.rights.includes('quote') ? (
      <Stock
        {...{ bot, call, initial, stock, select: setStock, jump, options, patch, busy, perform }}
        quick
      />
    ) : (
      <p>未授予行情权限</p>
    )
  const libraries = <Libraries {...{ bot, data, optional, setOptional, query, setQuery, reader }} />
  if (reader)
    return (
      <>
        <Field label="检索原文">
          <Input
            maxLength={180}
            placeholder="知识库关键词"
            value={goal}
            onChange={(e) => setGoal(e.target.value)}
          />
        </Field>
        {libraries}
        <Btn
          primary
          disabled={
            busy ||
            !goal.trim() ||
            !bot.libraries.some((l) => l.mode !== 'optional' || optional.includes(l.id))
          }
          run={() =>
            perform(async () => {
              lookup(null)
              lookup(await call('lookup', { ...args, query: goal, optional }))
            })
          }
        >
          检索资料库
        </Btn>
        <Lookup {...{ bot, jump, call, perform, workspace: data.workspace, items: results }} />
      </>
    )
  return (
    <>
      <Field label={exam ? '命题要求' : '任务描述'}>
        <textarea
          value={goal}
          maxLength={2000}
          rows={3}
          onChange={(e) => setGoal(e.target.value)}
          placeholder={
            lesson
              ? '课程主题、学员和教学目标'
              : exam
                ? '如：检验学员能否在场景中做出判断'
                : '写什么，写给谁看'
          }
        />
      </Field>
      <Block
        title={exam ? '采用版本' : initial.once ? '创作位置 · 仅本次使用' : '创作位置'}
        action={
          <Btn quiet run={() => jump('wtt-creation-workbench', target?.canvasId ? target : null)}>
            创作工作台
          </Btn>
        }
      >
        {parent ? (
          <>
            <p>
              {parent.botName} · {parent.target.projectName} / {parent.target.title}
            </p>
            <Source source={source} jump={jump} />
          </>
        ) : (
          <>
            <Select
              label="创作项目"
              value={choose(projects, projectId)?.id}
              on={(projectId) => selectTarget({ projectId })}
              empty={projects.length ? '选择项目' : '请在工作台创建项目'}
              items={projects.map((p) => [
                p.id,
                projects.some((x) => x.id !== p.id && x.name === p.name)
                  ? p.name + ' · ' + p.path
                  : p.name,
              ])}
            />
            {projectId && (
              <Select
                label="画布"
                value={choose(canvases, canvasId)?.id}
                on={(canvasId) => selectTarget({ projectId, canvasId })}
                empty={canvases?.length === 0 ? '请先在工作台建画布' : '选择画布'}
                items={itemsOf(canvases, 'title')}
              />
            )}
            {canvasId && canRead && (
              <>
                <Select
                  label={exam ? '命题原稿' : '参考卡片'}
                  empty={exam ? '指定原稿' : '不用卡片'}
                  value={card?.nodeId}
                  items={cards?.map((c) => [c.nodeId, c.title + ' · ' + c.type]) || []}
                  on={(nodeId) => {
                    const c = cards.find((x) => x.nodeId === nodeId)
                    resetSource(
                      c
                        ? {
                            projectId,
                            canvasId,
                            nodeId,
                            cardId: c.cardId,
                            versionId: c.headVersionId,
                          }
                        : null,
                    )
                  }}
                />
                {card && (
                  <Select
                    label="采用版本"
                    value={version?.versionId}
                    empty={!version ? '版本已失效' : ''}
                    items={card.versions.map((v) => [
                      v.versionId,
                      'V' + v.number + (v.versionId === card.headVersionId ? ' · 最新' : ''),
                    ])}
                    on={(versionId) =>
                      resetSource({ ...source, versionId, hash: undefined, sourceRef: undefined })
                    }
                  />
                )}
              </>
            )}
          </>
        )}
        <ErrorText>
          {projectError ||
            cardError ||
            (source && cards && !version ? '当前原稿不可用，请重新选择' : '')}
        </ErrorText>
        {version && (
          <>
            <div className="wb-actions">
              <Btn disabled={busy} run={() => perform(inspect)}>
                读取 V{version.number} 原稿
              </Btn>
            </div>
            <DataPreview value={read} />
            {newer && (
              <Toggle
                label={'已有更新，仍采用 V' + version.number}
                value={accepted === card.headVersionId}
                on={(ok) => accept(ok ? card.headVersionId : null)}
              />
            )}
            {!exam && card.type === (lesson ? 'pptx' : 'text') && (
              <Toggle label="在原卡追加新版本" value={revise} on={setRevise} disabled={!!newer} />
            )}
            {newer && revise && <ErrorText>原稿已有更新，请从最新版本修订</ErrorText>}
          </>
        )}
      </Block>
      {exam ? (
        <Block
          title="写入题库"
          action={
            <Btn quiet run={() => jump('wtt-course-exam')}>
              打开题库
            </Btn>
          }
        >
          <Select
            label="考试项目"
            items={itemsOf(courses)}
            empty={courses.length ? '选择考试项目' : '请先在题库建考试项目'}
            value={choose(courses, course?.id)?.id}
            on={(id) => setCourse(choose(courses, id))}
          />
          <Field label="题数">
            <Input
              type="number"
              min={1}
              max={16}
              value={count || ''}
              onChange={(e) => setCount(Number(e.target.value))}
            />
          </Field>
          <Toggle
            label="仅出单选题"
            lock={locked(bot.singleOnly)}
            value={options.singleOnly}
            on={(singleOnly) => patch({ singleOnly })}
          />
        </Block>
      ) : (
        <>
          {libraries}
          {bot.rights.includes('quote') && (
            <>
              <Toggle label="引用本机行情" value={useStock} on={takeStock} />
              {useStock && (
                <Stock
                  {...{
                    bot,
                    call,
                    initial,
                    stock,
                    select: setStock,
                    jump,
                    options,
                    patch,
                    busy,
                    perform,
                  }}
                />
              )}
            </>
          )}
          <Block title="交付设置">
            {lesson && (
              <>
                <Select
                  label={bot.fixedTemplate ? '模板 · 固定' : '模板'}
                  items={itemsOf(templates)}
                  value={options.template}
                  disabled={bot.fixedTemplate}
                  on={(template) => patch({ template })}
                />
                <Field label="页数">
                  <Input
                    type="number"
                    min={2}
                    max={16}
                    value={pageCount || ''}
                    onChange={(e) => setPages(Number(e.target.value))}
                  />
                </Field>
                <Toggle label="可编辑 PPTX" value lock />
                <Toggle
                  label="讲师备注"
                  value={options.notes}
                  lock={locked(bot.notes)}
                  on={(notes) => patch({ notes })}
                />
              </>
            )}
            <Toggle
              label={lesson ? '逐页标明出处' : '标明出处'}
              value={options.cite}
              lock={locked(bot.cite) || bot.libraries.some((l) => l.mode === 'cite')}
              on={(cite) => patch({ cite })}
            />
          </Block>
        </>
      )}
      <div className="wb-summary">
        <ErrorText>{issue}</ErrorText>
        {bot.rights.includes('memory') && bot.memory.length > 0 && (
          <small>偏好 · {bot.memory.map((k) => memoryScopes[k]).join('、')}</small>
        )}
        <small>模型 · {modelLabel(model)}</small>
        {!bot.rights.includes(exam ? 'publish' : 'write') && (
          <ErrorText>机器人未获得交付权限</ErrorText>
        )}
        {parent && exam && !bot.rights.includes('receive') && <ErrorText>未允许接收委托</ErrorText>}
      </div>
      <div className="wb-actions wb-foot">
        <Btn primary disabled={busy || !ready} run={() => perform(start)}>
          {exam ? '生成 ' + count + ' 题预览' : '生成预览'}
        </Btn>
        {reason && !issue && <small role="status">{reason}</small>}
        <Btn className="wb-right" quiet run={() => manage(bot.id)}>
          管理机器人
        </Btn>
      </div>
    </>
  )
}

const formKey = (bot, kind, parent) => [bot.id, bot.revision, kind, parent?.id || ''].join('#')
export function NewTask(props) {
  const { data, initial, manage } = props
  // 同一次对话代填时，切换任务后保留对各个草稿的修改。
  const [token] = useState(() => Symbol())
  const active = data.profiles.filter(
    (p) =>
      p.enabled && taskKinds(p).length && (!initial.parent || taskKinds(p).includes(initial.kind)),
  )
  const [id, select] = useState(
    () =>
      initial.botId ||
      (initial.kind ? active.find((p) => taskKinds(p).includes(initial.kind))?.id : null),
  )
  useEffect(() => {
    if (id) props.local.botId = id
  }, [id, props.local])
  const bot = choose(active, id)
  const choices = taskKinds(bot)
  const [action, changeAction] = useState(initial.kind)
  const kind = choices.includes(action) ? action : choices[0]
  if (initial.workbench) return <WorkbenchTask key={data.binding.spaceRevision || 0} {...props} />
  if (!id && !initial.kind)
    return (
      <Block
        title="新建任务"
        action={
          <Btn quiet run={() => manage()}>
            管理机器人
          </Btn>
        }
      >
        <div className="wb-launch">
          {active.map((p) => {
            const icon = {
              writer: 'wtt-creation-workbench',
              lesson: 'slides',
              exam: 'wtt-course-exam',
              reader: 'wtt-knowledge',
              analyst: 'wtt-wanalysis',
            }[p.kind]
            const draftKind = taskKinds(p).find((k) => {
              const row = props.local.forms.get(formKey(p, k))
              return row?.goal || row?.query
            })
            const draft = draftKind && props.local.forms.get(formKey(p, draftKind))
            const action =
              p.kind === 'custom'
                ? taskKinds(p)
                    .map((k) => actionNames[k])
                    .join(' · ')
                : {
                    writer: '写文章或讲稿',
                    lesson: '制作课件',
                    exam: '从原稿出题',
                    reader: '查找原文',
                    analyst: '查看本机行情',
                  }[p.kind]
            return (
              <button
                type="button"
                key={p.id}
                onClick={() => {
                  changeAction(draftKind)
                  select(p.id)
                }}
              >
                {p.kind === 'custom' ? (
                  <Face bot={p} size={34} />
                ) : (
                  <span className="wb-icon">
                    <Glyph name={icon} size={19} />
                  </span>
                )}
                <span>
                  <strong>{p.name}</strong>
                  <small>{draft ? '草稿 · ' + (draft.goal || draft.query) : action}</small>
                </span>
                <Glyph name="next" />
              </button>
            )
          })}
          {data.capabilities.some(
            (c) => c.key === 'canvas' && c.view?.includes('assistantDraft'),
          ) && (
            <button type="button" onClick={() => props.onNew({ workbench: true })}>
              <span className="wb-icon">
                <Glyph name="wtt-creation-workbench" size={19} />
              </span>
              <span>
                <strong>在画布起草</strong>
                <small>
                  {props.local.workbench?.goal
                    ? '草稿 · ' + props.local.workbench.goal
                    : '海报、视频和项目任务'}
                </small>
              </span>
              <Glyph name="next" />
            </button>
          )}
        </div>
        {!active.length && <p>请先启用一个机器人</p>}
      </Block>
    )
  return (
    <>
      <Block title={initial.parent ? '交接任务' : undefined}>
        <Select
          label="执行机器人"
          items={active.map((p) => [p.id, p.name])}
          value={bot?.id}
          empty={!bot ? '选择机器人' : ''}
          on={(next) => {
            select(next)
            changeAction(initial.kind)
          }}
        />
        {bot?.kind === 'custom' && (
          <Select
            label="任务类型"
            items={choices.map((k) => [k, actionNames[k]])}
            value={kind}
            disabled={!!initial.parent || choices.length === 1}
            on={changeAction}
          />
        )}
      </Block>
      {bot ? (
        <Form
          key={formKey(bot, kind, initial.parent)}
          {...props}
          token={token}
          bot={forTask(bot, kind)}
        />
      ) : (
        <div className="wb-actions">
          {id && choose(data.profiles, id)?.kind === 'custom'
            ? '此机器人尚未获得任务权限'
            : '请启用对应机器人'}
          <Btn run={() => manage(id)}>管理机器人</Btn>
        </div>
      )}
    </>
  )
}
