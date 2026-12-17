import React, { useEffect, useState } from 'react'
import {
  baseProfile,
  avatars,
  rights,
  taskKinds,
  templatesForBots,
  templates,
  modes,
  memoryScopes,
  switches,
  validateProfile,
} from './profiles.mjs'
import {
  Input,
  Field,
  Toggle,
  Block,
  Btn,
  Select,
  botArgs,
  periodOptions,
  toggle,
  useLoad,
  ErrorText,
} from './task-common.jsx'
import { ModelControl } from './model-control.jsx'
import { Glyph, Face } from './entry.jsx'
import { suggestedMission } from './routes.mjs'

function Notes({ bot, call, perform, busy }) {
  const [draft, set] = useState({ body: '' })
  const [number, refresh] = useState(0)
  const [confirm, ask] = useState('')
  const { value, error } = useLoad(bot.id + ':' + bot.revision + ':' + number, () =>
    call('botMemories', botArgs(bot)),
  )
  const update = async (action, id) => {
    await call(action, { ...botArgs(bot), ...(id ? { id } : draft) })
    set({ body: '' })
    ask('')
    refresh((n) => n + 1)
  }
  return (
    <Block title="本机器人记忆">
      <ErrorText>{error}</ErrorText>
      {value?.map((n) => (
        <div key={n.id} className="wb-row">
          <span>{n.body}</span>
          <div className="wb-actions">
            {confirm === n.id ? (
              <>
                <Btn disabled={busy} run={() => perform(() => update('forget', n.id))}>
                  确认遗忘
                </Btn>
                <Btn quiet run={() => ask('')}>
                  取消
                </Btn>
              </>
            ) : (
              <>
                <Btn quiet run={() => set({ id: n.id, body: n.body, previous: n.body })}>
                  编辑
                </Btn>
                <Btn quiet run={() => ask(n.id)}>
                  遗忘
                </Btn>
              </>
            )}
          </div>
        </div>
      ))}
      <Field label={draft.id ? '修改偏好' : '添加偏好'}>
        <Input
          value={draft.body}
          maxLength={500}
          placeholder="例：讨论前先给学员一分钟思考"
          onChange={(e) => set({ ...draft, body: e.target.value })}
        />
      </Field>
      <div className="wb-actions">
        <Btn disabled={busy || !draft.body.trim()} run={() => perform(() => update('remember'))}>
          {draft.id ? '保存修改' : '记住偏好'}
        </Btn>
        {draft.id && (
          <Btn quiet run={() => set({ body: '' })}>
            取消
          </Btn>
        )}
      </div>
    </Block>
  )
}
function Roster({ data, local, open, create, chat, busy, perform }) {
  const [query, search] = useState('')
  const term = query.trim().toLowerCase()
  const matches = (b) => !term || (b.name + ' ' + b.mission).toLowerCase().includes(term)
  const list = data.profiles.filter(matches)
  const drafts = [...local.profiles].filter(([id, b]) => id.startsWith('+') && matches(b))
  const rows = (enabled) =>
    list
      .filter((b) => b.enabled === enabled)
      .map((b) => {
        const changed = local.profiles.has(b.id)
        return (
          <div className="wb-person-line" key={b.id}>
            <button
              type="button"
              className="wb-person-open"
              onClick={() => open(b)}
              aria-label={'设置' + b.name}
            >
              <Face bot={b} size={36} />
              <span>
                <strong>{b.name}</strong>
                {changed && <small> · 未保存</small>}
                <small className="wb-ellip">{b.mission}</small>
              </span>
            </button>
            {enabled && (
              <Btn
                quiet
                disabled={busy}
                aria-label={'私聊' + b.name}
                run={() => perform(() => chat(b.id))}
              >
                私聊
              </Btn>
            )}
            <Btn quiet run={() => open(b)} aria-label={'编辑' + b.name}>
              {enabled ? '编辑' : '查看设置'}
            </Btn>
          </div>
        )
      })
  const active = rows(true),
    paused = rows(false)
  return (
    <div className="wb-roster">
      <div className="wb-row">
        <h3>管理机器人</h3>
        <Btn primary run={() => create()}>
          <Glyph name="add" />
          新建机器人
        </Btn>
      </div>
      <Input
        aria-label="搜索机器人"
        placeholder="搜索名称或职责"
        value={query}
        onChange={(e) => search(e.target.value)}
      />
      {drafts.length > 0 && (
        <>
          <h4>未创建</h4>
          {drafts.map(([key, b]) => (
            <button type="button" className="wb-person-open" key={key} onClick={() => open(b, key)}>
              <Face bot={b} size={32} />
              <span>
                <strong>{b.name || '未命名'}</strong>
                <small className="wb-ellip">继续编辑</small>
              </span>
              <Glyph name="next" />
            </button>
          ))}
        </>
      )}
      {active.length > 0 && (
        <>
          <h4>已启用 · {active.length}</h4>
          {active}
        </>
      )}
      {paused.length > 0 && (
        <>
          <h4>已停用 · {paused.length}</h4>
          {paused}
        </>
      )}
      {!active.length && !paused.length && !drafts.length && <p>没有找到匹配的机器人</p>}
    </div>
  )
}

const newKey = () => '+' + crypto.randomUUID()
const blank = (seed = {}) => ({
  ...baseProfile('custom'),
  name: seed.name || '',
  mission: seed.mission || '',
})
export function Manage(props) {
  const {
    data,
    call,
    ctx,
    local,
    useMobile,
    useDocumentPortal,
    busy,
    perform,
    reload,
    onNew,
    addons,
    initial,
    create,
    chat,
    onMove,
  } = props
  const { profiles, libraries, capabilities } = data
  const [key, choose] = useState(() => (create ? newKey() : initial))
  const [bot, set] = useState(() =>
    create ? blank(create) : local.profiles.get(initial) || profiles.find((b) => b.id === initial),
  )
  const [saved, setSaved] = useState('')
  const [picking, pick] = useState(false)
  const [changed, dirty] = useState(() =>
    initial ? local.profiles.has(initial) : !!create?.name || !!create?.mission,
  )
  const [templatesCache] = useState(() => new Map())
  useEffect(() => {
    if (changed && bot) local.profiles.set(key, bot)
  }, [key, bot, changed, local])
  useEffect(() => {
    if (!bot?.id || changed) return
    const current = profiles.find((x) => x.id === bot.id)
    if (current && current.revision > bot.revision) set(current)
  }, [profiles, bot, changed])
  function show(next, id = next?.id, edit = false) {
    onMove()
    pick(false)
    templatesCache.clear()
    setSaved('')
    choose(id)
    dirty(edit || local.profiles.has(id))
    set(local.profiles.get(id) || next)
  }
  const start = (seed) => show(seed || blank(), newKey(), !!seed)
  if (!bot) return <Roster {...{ data, local, busy, perform, chat }} create={start} open={show} />
  function patch(changes) {
    dirty(true)
    setSaved('')
    set({ ...bot, ...changes })
  }
  function applyTemplate(kind) {
    if (kind === bot.kind) return
    templatesCache.set(bot.kind, bot)
    const next = templatesCache.get(kind) || baseProfile(kind, null)
    const mission = bot.mission !== templatesForBots[bot.kind][1] ? bot.mission : next.mission
    const avatar = bot.avatar === bot.kind ? kind : bot.avatar
    patch({
      ...next,
      name: bot.name,
      mission: mission || next.mission,
      avatar,
      model: bot.model,
      enabled: bot.enabled,
    })
    pick(false)
  }
  const custom = bot.kind === 'custom'
  const actions = taskKinds(bot)
  const lesson = actions.includes('lesson')
  const writer = actions.includes('writer')
  const exam = actions.includes('exam')
  const enabled = (k) => bot.rights.includes(k)
  function flip(k) {
    let updated = toggle(bot.rights, k)
    if (custom && !updated.includes('writeDeck')) updated = updated.filter((a) => a !== 'delegate')
    if (custom && !updated.includes('publish')) updated = updated.filter((a) => a !== 'receive')
    patch({ rights: updated })
  }
  function setMode(id, mode) {
    const others = bot.libraries.filter((row) => row.id !== id)
    patch({ libraries: mode ? [...others, { id, mode }] : others })
  }
  const unavailable = bot.libraries
    .filter((b) => !libraries.some((l) => l.id === b.id))
    .map((b) => ({ id: b.id, name: '不可用的库 #' + b.id }))
  const save = () =>
    perform(async () => {
      const next = await call('saveProfile', { profile: bot })
      local.profiles.delete(key)
      show(next)
      setSaved(bot.id ? '已保存' : '已创建')
      await reload()
    })
  function undo() {
    local.profiles.delete(key)
    show(profiles.find((p) => p.id === bot.id))
  }
  function copy() {
    start({
      ...bot,
      id: null,
      revision: 0,
      enabled: true,
      name: bot.name.slice(0, 31) + ' 副本',
      libraries: [],
      memory: [],
      rights: bot.rights.filter((k) => k !== 'memory' && k !== 'library'),
    })
  }
  const duplicate = profiles.some((b) => b.id !== bot.id && b.name === bot.name.trim())
  let error = duplicate ? '已有同名机器人，请换一个名称' : ''
  if (!error && (bot.name.trim() === '小瓦' || /[@＠\p{Cc}]/u.test(bot.name)))
    error = '名称不能使用小瓦、@ 或控制字符'
  if (!error && bot.name.trim() && bot.mission.trim()) {
    try {
      validateProfile(bot)
    } catch (e) {
      error = e.message
    }
  }
  const permissions = custom
    ? [
        'writeText',
        'writeDeck',
        'source',
        'publish',
        'quote',
        'library',
        'memory',
        ...(lesson ? ['delegate'] : []),
        ...(exam ? ['receive'] : []),
      ]
    : Object.keys(rights).filter((k) => rights[k][1].includes(bot.kind))
  return (
    <>
      <div className="wb-row wb-profile-title">
        <Btn quiet disabled={busy} run={() => show(null)}>
          <span className="wb-back">
            <Glyph name="next" />
          </span>
          机器人列表
        </Btn>
        <h3>{bot.id ? '机器人设置' : '新建机器人'}</h3>
        {bot.id ? (
          <Btn quiet disabled={busy} run={copy}>
            复制为新机器人
          </Btn>
        ) : (
          <Btn quiet disabled={busy} run={undo}>
            取消
          </Btn>
        )}
      </div>
      {!bot.id && (
        <div className="wb-template-grid" role="group" aria-label="创建方式">
          {Object.entries(templatesForBots).map(([kind, [title]]) => (
            <button
              key={kind}
              type="button"
              aria-pressed={kind === bot.kind}
              disabled={busy}
              onClick={() => applyTemplate(kind)}
            >
              <Face bot={{ kind }} size={25} />
              <span>{title}</span>
            </button>
          ))}
        </div>
      )}
      <Block>
        <div className="wb-identity">
          <button
            type="button"
            className="wb-avatar"
            aria-label="选择头像"
            title="选择头像"
            aria-expanded={picking}
            onClick={() => pick(!picking)}
          >
            <Face bot={bot} size={44} />
            <Glyph name="down" size={13} />
          </button>
          <Field label="名称">
            <Input
              aria-label="名称"
              value={bot.name}
              placeholder="例如，课程评审员"
              maxLength={36}
              onChange={(e) => patch({ name: e.target.value })}
            />
          </Field>
        </div>
        {picking && (
          <div className="wb-actions wb-avatars" role="group" aria-label="可选头像">
            {Object.entries(avatars).map(([avatar, title]) => (
              <button
                key={avatar}
                type="button"
                aria-label={title}
                title={title}
                aria-pressed={(bot.avatar || bot.kind) === avatar}
                onClick={() => {
                  patch({ avatar })
                  pick(false)
                }}
              >
                <Face bot={{ ...bot, avatar }} size={32} />
              </button>
            ))}
          </div>
        )}
        <div className="wb-row">
          <label className="wb-mission-label" htmlFor={'mission-' + key}>
            职责
          </label>
          {!bot.mission.trim() && bot.name.trim() && (
            <Btn quiet run={() => patch({ mission: suggestedMission(bot.name.trim()) })}>
              按名称起草
            </Btn>
          )}
        </div>
        <textarea
          id={'mission-' + key}
          aria-label="职责"
          rows={3}
          placeholder="希望它怎么协助你？可以写下分工、工作方式和输出要求。"
          maxLength={1200}
          value={bot.mission}
          onChange={(e) => patch({ mission: e.target.value })}
        />
        <div className="wb-row">
          <span>生成模型</span>
          <ModelControl
            ctx={ctx}
            useMobile={useMobile}
            useDocumentPortal={useDocumentPortal}
            selection={bot.model}
            defaultModel={data.defaultModel?.model}
            load={() => call('models')}
            choose={(model) => patch({ model })}
          />
        </div>
        <Toggle label="启用机器人" value={bot.enabled} on={(enabled) => patch({ enabled })} />
      </Block>
      <Block title="能力权限" action={custom && !bot.rights.length ? <small>仅对话</small> : null}>
        <div className="wb-permissions">
          {permissions.map((k) => (
            <Toggle
              key={k}
              label={custom && k === 'publish' ? '从原稿出题' : rights[k][0]}
              value={enabled(k)}
              on={() => flip(k)}
            />
          ))}
        </div>
        {custom && (lesson || writer || exam) && (
          <small>写入画布或题库前会先显示预览，等待你确认。</small>
        )}
      </Block>
      {(lesson || writer || exam || enabled('quote')) && (
        <Block title="任务设置">
          {lesson && (
            <>
              <Select
                label="课件模板"
                items={templates.map((t) => [t.id, t.name])}
                value={bot.template}
                on={(template) => patch({ template })}
              />
              <Toggle
                label="固定课件模板"
                value={bot.fixedTemplate}
                on={(fixedTemplate) => patch({ fixedTemplate })}
              />
              <Toggle label="可编辑 PPTX" value lock />
              <Select
                label="讲师备注"
                value={bot.notes}
                on={(notes) => patch({ notes })}
                items={Object.entries(switches)}
              />
            </>
          )}
          {(lesson || writer) && (
            <Select
              label="标明出处"
              value={bot.cite}
              on={(cite) => patch({ cite })}
              items={Object.entries(switches)}
            />
          )}
          {exam && (
            <Select
              label="仅出单选题"
              value={bot.singleOnly}
              on={(singleOnly) => patch({ singleOnly })}
              items={Object.entries(switches)}
            />
          )}
          {enabled('quote') && (
            <>
              <Select
                label="行情周期"
                items={periodOptions}
                value={bot.period}
                on={(period) => patch({ period })}
              />
              <Toggle
                label="固定行情周期"
                value={bot.fixedPeriod}
                on={(fixedPeriod) => patch({ fixedPeriod })}
              />
            </>
          )}
        </Block>
      )}
      {(enabled('library') || bot.libraries.length > 0) && (
        <Block title="知识库 · 事实来源">
          {libraries.length + unavailable.length === 0 && <p>当前工作区没有可用的资料库</p>}
          {[...libraries, ...unavailable].map((l) => (
            <Select
              key={l.id}
              label={l.name + ' · ' + (l.origin || '已撤权') + (l.enabled ? '' : ' · 不可用')}
              empty="不使用"
              items={Object.entries(modes).map(([v, n]) => [v, n, !l.enabled])}
              value={bot.libraries.find((b) => b.id === l.id)?.mode}
              on={(m) => setMode(l.id, m)}
            />
          ))}
        </Block>
      )}
      {enabled('memory') && (
        <Block title="记忆 · 表达偏好">
          {Object.entries(memoryScopes).map(([k, name]) => (
            <Toggle
              key={k}
              label={name}
              value={bot.memory.includes(k)}
              on={() => patch({ memory: toggle(bot.memory, k) })}
            />
          ))}
        </Block>
      )}
      <div className="wb-actions wb-foot">
        {(!bot.id || changed) && (
          <Btn primary disabled={busy || !bot.name.trim() || !bot.mission.trim() || !!error} run={save}>
            {bot.id ? '保存配置' : '创建机器人'}
          </Btn>
        )}
        {bot.id && changed && (
          <Btn quiet disabled={busy} run={undo}>
            撤销修改
          </Btn>
        )}
        {bot.id && !changed && bot.enabled && (
          <>
            <Btn primary disabled={busy} run={() => perform(() => chat(bot.id))}>
              开始私聊
            </Btn>
            {!!actions.length && (
              <Btn disabled={busy} run={() => onNew({ botId: bot.id })}>
                新建任务
              </Btn>
            )}
          </>
        )}
        {saved && <span role="status">{saved}</span>}
        {error ? (
          <span role="alert">{error}</span>
        ) : !bot.name.trim() ? (
          <small>填写名称和职责</small>
        ) : !bot.mission.trim() ? (
          <small>请填写职责</small>
        ) : changed && !bot.enabled ? (
          <small>停用后保留已有对话和设置</small>
        ) : null}
      </div>
      {bot.id &&
        bot.enabled &&
        !changed &&
        enabled('memory') &&
        capabilities.some((c) => c.key === 'knowledge' && c.version) && (
          <Notes key={bot.id} {...{ bot, call, perform, busy }} />
        )}
      <details className="wb-status">
        <summary>插件状态</summary>
        {capabilities.map((c) => (
          <div key={c.id} className="wb-row">
            <span>{c.name}</span>
            <small>
              {!addons.includes(c.id)
                ? '未启用'
                : c.version
                  ? c.version + ' · ' + Object.keys(c.actions).length + ' 项能力'
                  : '仅视图'}
            </small>
          </div>
        ))}
      </details>
    </>
  )
}
