import React, { useEffect, useState } from 'react'
import { baseProfile, rights, roles, templates, modes, memoryScopes, switches } from './profiles.mjs'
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
export function Manage({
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
}) {
  const { profiles, libraries, capabilities } = data
  const restore = (p) => local.profiles.get(p.id || '+' + p.kind) ?? p
  const [bot, set] = useState(() => {
    const id = initial || local.managing
    return restore(profiles.find((p) => p.id === id) || local.profiles.get(id) || profiles[0])
  })
  const [saved, setSaved] = useState(false)
  useEffect(() => {
    if (!bot.id || local.profiles.has(bot.id)) return
    const current = profiles.find((x) => x.id === bot.id)
    if (current && current.revision > bot.revision) set(current)
  }, [profiles, bot, local])
  const patch = (changes) => {
    const next = { ...bot, ...changes }
    local.profiles.set(bot.id || '+' + bot.kind, next)
    setSaved(false)
    set(next)
  }
  const supports = (k) => rights[k][1].includes(bot.kind)
  const enabled = (k) => bot.rights.includes(k)
  const select = (value) => {
    setSaved(false)
    local.managing = value
    if (value.startsWith('+')) {
      const p = baseProfile(value.slice(1), null)
      set(restore({ ...p, name: '' }))
    } else set(restore(profiles.find((p) => p.id === value)))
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
      local.profiles.delete(bot.id || '+' + bot.kind)
      local.managing = next.id
      set(next)
      setSaved(true)
      await reload()
    })
  return (
    <>
      <Block title="管理机器人">
        <Select
          label="选择或新建"
          value={bot.id || '+' + bot.kind}
          on={select}
          items={[
            ...profiles.map((p) => [p.id, p.name + (p.enabled ? '' : ' · 已停用')]),
            ...Object.entries(roles).map(([id, [name]]) => ['+' + id, '＋ 新建' + name]),
          ]}
        />
        <Field label="名称">
          <Input value={bot.name} maxLength={36} onChange={(e) => patch({ name: e.target.value })} />
        </Field>
        <Toggle label="启用机器人" value={bot.enabled} on={(enabled) => patch({ enabled })} />
        {['writer', 'lesson', 'exam'].includes(bot.kind) && (
          <>
            <Field label="职责">
              <textarea
                rows={3}
                maxLength={1200}
                value={bot.mission}
                onChange={(e) => patch({ mission: e.target.value })}
              />
            </Field>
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
          </>
        )}
      </Block>
      <Block title="能力权限">
        {Object.entries(rights)
          .filter(([key]) => supports(key))
          .map(([key, [name]]) => (
            <Toggle
              key={key}
              label={name}
              value={enabled(key)}
              on={() => patch({ rights: toggle(bot.rights, key) })}
            />
          ))}
      </Block>
      {bot.kind !== 'reader' && (
        <Block title="任务设置">
          {bot.kind === 'lesson' && (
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
          {['lesson', 'writer'].includes(bot.kind) && (
            <Select
              label="标明出处"
              value={bot.cite}
              on={(cite) => patch({ cite })}
              items={Object.entries(switches)}
            />
          )}
          {bot.kind === 'exam' && (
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
        <Btn primary disabled={busy || !bot.name.trim()} run={save}>
          {bot.id ? '保存配置' : '创建机器人'}
        </Btn>
        {saved && <span role="status">已保存</span>}
        {local.profiles.has(bot.id || '+' + bot.kind) && (
          <Btn
            quiet
            run={() => {
              local.profiles.delete(bot.id || '+' + bot.kind)
              select(bot.id || '+' + bot.kind)
            }}
          >
            撤销修改
          </Btn>
        )}
        {bot.id && bot.enabled && (
          <Btn disabled={busy} run={() => onNew({ botId: bot.id })}>
            新建任务
          </Btn>
        )}
      </div>
      {bot.id && enabled('memory') && capabilities.some((c) => c.key === 'knowledge' && c.version) && (
        <Notes key={bot.id} {...{ bot, call, perform, busy }} />
      )}
      <Block title="插件状态">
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
      </Block>
    </>
  )
}
