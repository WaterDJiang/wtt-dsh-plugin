import React, { useId, useState } from 'react'
import { SegmentedControl } from '@deepseek-ai/dsh-client-ui-primitives'
import { Btn, Block, Input, useLoad, toggle, ErrorText, modelLabel } from './task-common.jsx'
import { ModelControl } from './model-control.jsx'

const modes = [
  { value: 'follow', label: '跟随小瓦' },
  { value: 'fixed', label: '单独设置' },
]
function Mode({ id, label, fixed, change, busy }) {
  return (
    <SegmentedControl
      id={id}
      label={label}
      value={fixed ? 'fixed' : 'follow'}
      options={modes}
      disabled={busy}
      onChange={(value) => change(value === 'fixed')}
    />
  )
}

export function Generation({ bot, patch, data, ctx, call, busy, useMobile, useDocumentPortal }) {
  const id = useId()
  const mode = bot.model ? 'fixed' : 'follow'
  const [last, remember] = useState(bot.model)
  const { value, error } = useLoad('model:' + data.nonce, () => call('models'))
  const main = value?.default || data.defaultModel
  const change = (fixed) => {
    if (bot.model?.model) remember(bot.model)
    patch({ model: fixed ? last || main || {} : null })
  }
  return (
    <Block
      title="生成模型"
      action={<Mode id={id} label="生成模型来源" fixed={!!bot.model} change={change} busy={busy} />}
    >
      <div role="tabpanel" id={id + '-' + mode + '-panel'} aria-labelledby={id + '-' + mode}>
        {bot.model ? (
          <ModelControl
            {...{ ctx, useMobile, useDocumentPortal }}
            selection={bot.model}
            load={() => call('models')}
            choose={(model) => patch({ model })}
          />
        ) : (
          <small>{modelLabel(main)}</small>
        )}
        <ErrorText>{error}</ErrorText>
      </div>
    </Block>
  )
}

export function SkillPicker({ selected, defaults, change, call, busy, chief = false }) {
  const id = useId()
  const mode = selected != null ? 'fixed' : 'follow'
  const [query, search] = useState('')
  const [last, remember] = useState(selected)
  const [round, refresh] = useState(1)
  const { value, error } = useLoad('skills:' + round, () => call('skills', { refresh: round > 1 }))
  const ids = selected ?? defaults
  const items = value?.items || []
  const term = query.toLowerCase().trim()
  const rows = items.filter(
    (s) => !term || [s.name, s.description, s.source].join(' ').toLowerCase().includes(term),
  )
  const fixed = selected != null
  const act = chief ? null : (
    <Mode
      id={id}
      label="优先技能来源"
      fixed={fixed}
      busy={busy}
      change={(on) => {
        if (fixed) remember(selected)
        change(on ? last || defaults : null)
      }}
    />
  )
  return (
    <Block title="优先技能" action={act}>
      <div
        className="wb-stack"
        {...(!chief && {
          role: 'tabpanel',
          id: id + '-' + mode + '-panel',
          'aria-labelledby': id + '-' + mode,
        })}
      >
        {ids.length > 0 && (
          <div className="wb-actions">
            {ids.map((id) => {
              const skill = items.find((x) => x.id === id)
              const name = skill?.name || id.split(':').at(-1)
              const label = name + (value && !skill ? ' · 不可用' : '')
              return fixed ? (
                <button
                  key={id}
                  type="button"
                  className="wb-skill-tag"
                  disabled={busy}
                  aria-label={'移除优先技能 ' + name}
                  onClick={() => change(toggle(ids, id))}
                >
                  {label} ×
                </button>
              ) : (
                <span className="wb-skill-tag" key={id}>
                  {label}
                </span>
              )
            })}
          </div>
        )}
        <small>所有技能均可匹配，优先使用选中的技能。相关指令会随请求发送给模型。</small>
        <ErrorText>{error || value?.issues?.join('、')}</ErrorText>
        {fixed && (
          <details className="wb-skill-picker">
            <summary>选择本机技能 · {ids.length}/12</summary>
            <div className="wb-row">
              <Input
                type="search"
                aria-label="搜索本机技能"
                placeholder="名称、用途或来源"
                value={query}
                onChange={(e) => search(e.target.value)}
              />
              <Btn quiet run={() => refresh(round + 1)}>
                重新扫描
              </Btn>
            </div>
            <div className="wb-skill-list">
              {rows.map((s) => (
                <label key={s.id}>
                  <input
                    type="checkbox"
                    aria-label={s.name + ' · ' + s.source}
                    checked={ids.includes(s.id)}
                    disabled={busy || (ids.length >= 12 && !ids.includes(s.id))}
                    onChange={() => change(toggle(ids, s.id))}
                  />
                  <span>
                    {s.name} <small>{s.source}</small>
                    {s.description && (
                      <small className="wb-ellip" title={s.description}>
                        {s.description}
                      </small>
                    )}
                  </span>
                </label>
              ))}
              {!rows.length && (
                <small>
                  {!value && !error ? '正在读取…' : term ? '没有匹配的技能' : '未发现本机技能'}
                </small>
              )}
            </div>
          </details>
        )}
      </div>
    </Block>
  )
}

export function DeleteProfile({ bot, busy, remove }) {
  const [confirm, ask] = useState(false)
  return (
    <div className="wb-actions">
      {confirm ? (
        <>
          <span>删除「{bot.name}」？对话和记忆保留，可在「已删除」恢复。</span>
          <Btn quiet disabled={busy} run={() => ask(false)}>
            取消
          </Btn>
          <Btn className="wb-delete" disabled={busy} run={remove}>
            确认删除
          </Btn>
        </>
      ) : (
        <Btn quiet className="wb-delete" disabled={busy} run={() => ask(true)}>
          删除机器人
        </Btn>
      )}
    </div>
  )
}
