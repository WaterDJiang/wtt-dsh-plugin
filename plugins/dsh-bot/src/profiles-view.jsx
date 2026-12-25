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
import { Generation, SkillPicker, DeleteProfile } from './profile-tools.jsx'
import { ChiefSettings, Promote } from './chief-settings.jsx'
import { Glyph, Face } from './entry.jsx'
import { suggestedMission } from './routes.mjs'

function Notes({ bot, call, perform, busy, structured }) {
  const [draft, set] = useState({ body: '' })
  const [number, refresh] = useState(0)
  const [notice, notify] = useState('')
  const [confirm, ask] = useState('')
  const { value, error } = useLoad(bot.id + ':' + bot.revision + ':' + number, () =>
    call('manageMemories', botArgs(bot)),
  )
  const update = async (action, id) => {
    await call(action, { ...botArgs(bot), confirmed: true, ...(id ? { id } : draft) })
    notify(id ? '已遗忘' : draft.id ? '记忆已更新' : '已记住')
    set({ body: '' })
    ask('')
    refresh((n) => n + 1)
  }
  return (
    <Block>
      <small>保存在本机 WTT Bot，仅属于当前工作区的{bot.name}。群聊不自动读取。</small>
      {value?.length === 0 && <small>还没有专属记忆</small>}
      <ErrorText>{error}</ErrorText>
      {value?.map((n) => (
        <div key={n.id} className="wb-row">
          <span>{n.body}</span>
          <div className="wb-actions">
            {confirm === n.id ? (
              <>
                <Btn disabled={busy} run={() => perform(() => update('forgetMemory', n.id))}>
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
                {structured && (
                  <Promote key={n.updated} note={n} {...{ bot, call, perform, busy }} />
                )}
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
          onChange={(e) => {
            notify('')
            set({ ...draft, body: e.target.value })
          }}
        />
      </Field>
      <div className="wb-actions">
        <Btn disabled={busy || !draft.body.trim()} run={() => perform(() => update('saveMemory'))}>
          {draft.id ? '保存修改' : '记住偏好'}
        </Btn>
        {notice && <small role="status">{notice}</small>}
        {draft.id && (
          <Btn quiet run={() => set({ body: '' })}>
            取消
          </Btn>
        )}
      </div>
    </Block>
  )
}
function Roster({ data, local, open, create, chat, busy, perform, restore }) {
  const [query, search] = useState('')
  const term = query.trim().toLowerCase()
  const { alias, avatar, intro } = data.defaults.persona || {}
  const chiefMatches = ['小瓦 总助手', alias, intro].join(' ').toLowerCase().includes(term)
  const matches = (b) => !term || (b.name + ' ' + (b.mission || '')).toLowerCase().includes(term)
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
      {chiefMatches && (
        <button
          type="button"
          className="wb-person-open"
          aria-label="设置小瓦"
          onClick={() => open({ id: 'xiaowa', name: '小瓦', ...data.defaults })}
        >
          <Face bot={{ id: 'xiaowa', name: '小瓦', alias, avatar }} size={36} />
          <span>
            <strong>{alias ? '小瓦 · ' + alias : '小瓦'}</strong>
            <small className="wb-ellip">{intro || '总助手 · 人格、技能与专属记忆'}</small>
          </span>
          <Glyph name="next" />
        </button>
      )}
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
      {data.deleted?.length > 0 && (
        <details className="wb-status">
          <summary>已删除 · {data.deleted.length}</summary>
          {data.deleted.filter(matches).map((bot) => (
            <div className="wb-row" key={bot.id}>
              <span>{bot.name}</span>
              <Btn disabled={busy} run={() => restore(bot)} aria-label={'恢复' + bot.name}>
                恢复
              </Btn>
            </div>
          ))}
        </details>
      )}
      {term &&
        !chiefMatches &&
        !active.length &&
        !paused.length &&
        !drafts.length &&
        !data.deleted?.some(matches) && <p>没有找到匹配的机器人</p>}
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
  const chief = { id: 'xiaowa', name: '小瓦', ...data.defaults }
  const find = (id) => (id === chief.id ? chief : profiles.find((p) => p.id === id))
  const [key, choose] = useState(() => (create ? newKey() : initial))
  const [bot, set] = useState(() =>
    create ? blank(create) : local.profiles.get(initial) || find(initial),
  )
  const [saved, setSaved] = useState('')
  const [picking, pick] = useState(false)
  const [reading, readNotes] = useState(false)
  const [changed, dirty] = useState(() =>
    initial ? local.profiles.has(initial) : !!create?.name || !!create?.mission,
  )
  const [templatesCache] = useState(() => new Map())
  useEffect(() => {
    if (changed && bot) local.profiles.set(key, bot)
  }, [key, bot, changed, local])
  useEffect(() => {
    if (!bot?.id || changed) return
    const current = find(bot.id)
    if (current && current.revision > bot.revision) set(current)
  }, [profiles, bot, changed])
  function show(next, id = next?.id, edit = false) {
    onMove()
    pick(false)
    if (id !== key) readNotes(false)
    templatesCache.clear()
    setSaved('')
    choose(id)
    dirty(edit || local.profiles.has(id))
    set(local.profiles.get(id) || next)
  }
  const start = (seed) => show(seed || blank(), newKey(), !!seed)
  function archive(target, restore = false) {
    return perform(async () => {
      const next = await call(restore ? 'restoreProfile' : 'deleteProfile', {
        ...botArgs(target),
        confirmed: true,
      })
      local.profiles.delete(target.id)
      await reload()
      show(restore ? next : null)
      if (restore) setSaved('已恢复，启用后可继续使用')
    })
  }
  if (!bot)
    return (
      <Roster
        restore={(target) => archive(target, true)}
        {...{ data, local, busy, perform, chat }}
        create={start}
        open={show}
      />
    )
  function patch(changes) {
    dirty(true)
    setSaved('')
    set({ ...bot, ...changes })
  }
  const skills = (
    <SkillPicker
      key={'skills-' + key}
      selected={bot.skills}
      defaults={data.defaults.skills}
      chief={bot.id === chief.id}
      change={(skills) => patch({ skills })}
      {...{ call, busy }}
    />
  )
  const notes = (
    <details
      className="wb-notes"
      key={'memory-' + key}
      onToggle={(e) => {
        if (e.currentTarget.open) readNotes(true)
      }}
    >
      <summary>管理专属记忆</summary>
      {!bot.id ? (
        <small>创建机器人后可添加记忆</small>
      ) : (
        reading && (
          <Notes
            key={bot.id}
            structured={capabilities.some((c) => c.structured)}
            {...{ bot, call, perform, busy }}
          />
        )
      )}
    </details>
  )
  if (bot.id === chief.id)
    return (
      <>
        <div className="wb-row">
          <Btn quiet disabled={busy} run={() => show(null)}>
            机器人列表
          </Btn>
          <h3>小瓦 · 总助手</h3>
        </div>
        <ChiefSettings
          {...{ bot, patch, skills, data, call, perform, busy }}
          openLearning={props.openLearning}
        />
        <div className="wb-foot">
          {changed && (
            <Btn
              primary
              disabled={busy}
              run={() =>
                perform(async () => {
                  const next = await call('saveDefaults', {
                    revision: bot.revision,
                    skills: bot.skills,
                    recall: bot.recall,
                    structured: bot.structured !== false,
                    persona: bot.persona || {},
                    ...(!bot.recall &&
                      bot.inheritDelegated === false && { disableTaskRecall: true }),
                  })
                  local.profiles.delete(key)
                  show({ id: chief.id, name: chief.name, ...next })
                  setSaved('已保存')
                  await reload()
                })
              }
            >
              保存配置
            </Btn>
          )}
          {changed && (
            <Btn quiet disabled={busy} run={undo}>
              撤销修改
            </Btn>
          )}
          {saved && <span role="status">{saved}</span>}
        </div>
      </>
    )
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
      skills: bot.skills,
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
    show(find(bot.id))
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
        ...(lesson ? ['delegate'] : []),
        ...(exam ? ['receive'] : []),
      ]
    : Object.keys(rights).filter((k) => k !== 'memory' && rights[k][1].includes(bot.kind))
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
        <Toggle label="启用机器人" value={bot.enabled} on={(enabled) => patch({ enabled })} />
      </Block>
      <Generation
        key={'model-' + key}
        {...{ bot, patch, data, ctx, call, busy, useMobile, useDocumentPortal }}
      />
      {skills}
      <Block title="记忆">
        <Toggle label="自动读取记忆" value={enabled('memory')} on={() => flip('memory')} />
        {enabled('memory') &&
          Object.entries(memoryScopes).map(([k, name]) => (
            <Toggle
              key={k}
              label={name}
              value={bot.memory.includes(k)}
              on={() => patch({ memory: toggle(bot.memory, k) })}
            />
          ))}
        {notes}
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
      {bot.id && (
        <DeleteProfile key={'delete-' + bot.id} bot={bot} busy={busy} remove={() => archive(bot)} />
      )}
      <div className="wb-actions wb-foot">
        {(!bot.id || changed) && (
          <Btn
            primary
            disabled={busy || !bot.name.trim() || !bot.mission.trim() || !!error}
            run={save}
          >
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
