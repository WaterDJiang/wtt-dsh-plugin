import React, { useEffect, useState } from 'react'
import { Button, Input, Switch } from '@deepseek-ai/dsh-client-ui-primitives'
export { Input }
export const periodOptions = [
  ['daily', '日线'],
  ['weekly', '周线'],
]
export const modelLabel = (m) => (m?.model ? m.provider + ' / ' + m.model : '请先配置 DSH 文本模型')
export const labelFor = (items, key) => items.find((x) => x.id === key)?.name || '不可用'
export const toggle = (list, key) =>
  list.includes(key) ? list.filter((k) => k !== key) : [...list, key]
export const botArgs = (bot) => ({ botId: bot.id, botRevision: bot.revision })
export function Btn({ children, primary = false, quiet = false, run, ...props }) {
  return (
    <Button
      type="button"
      size="sm"
      variant={primary ? 'primary' : quiet ? 'ghost' : 'outline'}
      onClick={run}
      {...props}
    >
      {children}
    </Button>
  )
}
export function Field({ label, children }) {
  return (
    <label className="wb-field">
      <span>{label}</span>
      {children}
    </label>
  )
}
export function Select({ label, value, on, items, empty, disabled = false }) {
  return (
    <Field label={label}>
      <select disabled={disabled} value={value ?? ''} onChange={(e) => on(e.target.value)}>
        {empty && <option value="">{empty}</option>}
        {items.map(([key, title, unavailable]) => (
          <option key={key} value={key} disabled={!!unavailable}>
            {title}
          </option>
        ))}
      </select>
    </Field>
  )
}
export function Toggle({ label, on, value, disabled, lock }) {
  return (
    <div className="wb-row">
      <span>
        {label}
        {lock && <small> · 固定</small>}
      </span>
      <Switch label={label} disabled={disabled || lock} checked={!!value} onChange={on} />
    </div>
  )
}
export function Block({ title, children, action }) {
  return (
    <section className="wb-block">
      {title && (
        <div className="wb-row">
          <h3>{title}</h3>
          {action}
        </div>
      )}
      {children}
    </section>
  )
}
export function ErrorText({ children }) {
  return children ? (
    <div role="alert" className="wb-error">
      {children}
    </div>
  ) : null
}
export function useLoad(key, fetcher) {
  const [state, setState] = useState({})
  useEffect(() => {
    if (!key) {
      setState({})
      return
    }
    let live = true
    Promise.resolve()
      .then(fetcher)
      .then((value) => {
        if (live) setState({ value, key })
      })
      .catch((e) => {
        if (live) setState({ key, error: e.message })
      })
    return () => {
      live = false
    }
  }, [key])
  return state.key === key ? state : {}
}
export function Source({ source, jump, examJobId }) {
  if (!source) return null
  return (
    <div className="wb-row">
      <strong>
        {source.title} · V{source.number}
      </strong>
      <Btn quiet run={() => jump('wtt-creation-workbench', { ...source, examJobId })}>
        定位原稿
      </Btn>
    </div>
  )
}
export function DataPreview({ value }) {
  if (!value) return null
  return (
    <div className="wb-paper">
      {value.text}
      {value.truncated && '…'}
    </div>
  )
}
export function Lookup({ items, workspace, bot, jump, perform, call }) {
  const [current, show] = useState(null)
  if (!items) return null
  return (
    <Block title={'资料检索 · ' + items.length + ' 条'}>
      {!items.length && <p>没有找到对应原文</p>}
      {items.map((r) => (
        <article key={r.id} className="wb-result">
          <strong>{r.title}</strong>
          <small>
            {[r.library, r.heading, r.page && '第 ' + r.page + ' 页', r.first && '第 ' + r.first + ' 行']
              .filter(Boolean)
              .join(' · ')}
          </small>
          <p>{r.text}</p>
          <div className="wb-actions">
            <Btn
              run={() =>
                perform(async () => {
                  const file = await call('preview', {
                    ...botArgs(bot),
                    lib: r.lib,
                    path: r.path,
                    hash: r.hash,
                  })
                  show({ id: r.id, file })
                })
              }
            >
              查看原文
            </Btn>
            <Btn
              quiet
              run={() => jump('wtt-knowledge', { workspace, lib: r.lib, path: r.path, hash: r.hash })}
            >
              打开资料库
            </Btn>
          </div>
          {current?.id === r.id && (
            <div className="wb-paper">{current.file.source || current.file.text}</div>
          )}
        </article>
      ))}
    </Block>
  )
}
