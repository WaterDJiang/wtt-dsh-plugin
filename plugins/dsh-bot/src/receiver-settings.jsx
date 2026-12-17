import React, { useEffect, useRef, useState } from 'react'
import { Button } from '@deepseek-ai/dsh-client-ui-primitives'

const keyOf = (item) => (item ? item.kind + '/' + item.id : '')
const nameOf = (item) =>
  item.kind === 'group'
    ? '群聊 · ' + item.name
    : item.kind === 'dm'
      ? '机器人 · ' + item.name
      : item.name

export function ReceiverSettings({
  api,
  sessionId,
  routeVersion,
  visit,
  updated,
  refresh,
  locked,
  saved,
  onSaved,
}) {
  const [state, set] = useState(null)
  const [error, fail] = useState('')
  const [saving, lock] = useState(false)
  const [pick, choose] = useState('')
  const done = onSaved
  const [version, retry] = useState(0)
  const active = useRef(null)
  function fill(result) {
    set(result)
    choose(keyOf(result.selected))
  }
  useEffect(() => {
    const abort = (active.current = new AbortController())
    fail('')
    api('channel.info', { sessionId }, abort.signal)
      .then((result) => {
        if (!abort.signal.aborted) fill(result)
      })
      .catch((e) => {
        if (!abort.signal.aborted) fail(e.message)
      })
    return () => abort.abort()
  }, [api, sessionId, version])

  const item = state?.options.find((o) => keyOf(o) === pick)
  const position = state?.position
  const changed = !!item && keyOf(state.selected) !== pick
  const busy = locked || saving
  async function save() {
    if (busy || !item || !changed) return
    lock(true)
    fail('')
    done(false)
    const signal = active.current.signal
    try {
      if (state.version !== routeVersion) throw Error('连接已变化，请刷新')
      const result = await api(
        'channel.save',
        {
          sessionId,
          confirmed: true,
          version: state.version,
          kind: item.kind,
          id: item.id,
          revision: item.revision,
        },
        signal,
      )
      if (!signal.aborted) {
        fill(result)
        done(result.version)
        updated()
        refresh()
      }
    } catch (e) {
      if (!signal.aborted) fail(e.message)
    } finally {
      if (!signal.aborted) lock(false)
    }
  }
  if (!state)
    return error ? (
      <div role="alert">
        {error}{' '}
        <Button size="sm" onClick={() => retry((v) => v + 1)}>
          重试
        </Button>
      </div>
    ) : (
      <small role="status">正在读取接待设置…</small>
    )
  const choice = (o) => (
    <option key={keyOf(o)} value={keyOf(o)}>
      {nameOf(o)}
    </option>
  )
  const bots = state.options.filter((o) => o.kind === 'dm')
  const groups = state.options.filter((o) => o.kind === 'group')
  return (
    <div className="wt-receiver">
      <label>
        接待对象
        <select
          aria-label="接待对象"
          disabled={busy}
          value={pick}
          onChange={(e) => {
            choose(e.target.value)
            done(false)
            fail('')
          }}
        >
          {!state.selected && (
            <option value="" disabled>
              {state.elsewhere ? '已在其他工作区设置' : '原接待对象不可用'}
            </option>
          )}
          {state.options.filter((o) => o.kind === 'workbench' || o.kind === 'chief').map(choice)}
          {!!bots.length && <optgroup label="机器人">{bots.map(choice)}</optgroup>}
          {!!groups.length && <optgroup label="群聊">{groups.map(choice)}</optgroup>}
        </select>
      </label>
      {item?.kind === 'chief' && (
        <small>在「小瓦 · 微信」对话下方选择工作区，或在微信发送「工作区」。</small>
      )}
      {item?.kind === 'workbench' && (
        <>
          <small>在微信发送「菜单」切换项目或画布。</small>
          {position && (
            <div className="wt-channel-location">
              <small>微信工作位置</small>
              <span>
                {position.projectName} / {position.canvasTitle || '暂无画布'}
              </span>
            </div>
          )}
          {saved === state.version && <small role="status">已恢复工作台接待</small>}
        </>
      )}
      {(item?.kind === 'dm' || item?.kind === 'group') && (
        <small>
          {item.kind === 'group'
            ? '群主先接话，可 @ 成员或要求团队协作。'
            : '这位机器人将处理后续微信私聊。'}
          专属资料和记忆仅在桌面查看。
        </small>
      )}
      {state.elsewhere && <div role="alert">保存后将替换其他工作区的接待设置。</div>}
      {error && <div role="alert">{error}</div>}
      {changed ? (
        <div className="wt-channel-commit">
          <small>
            后续消息进入「{item?.kind === 'chief' ? '小瓦 · 微信' : item?.name}
            」，普通回复发回本人微信。
          </small>
          <Button variant="primary" disabled={busy || !item} onClick={save}>
            {saving ? '正在保存…' : '保存接待'}
          </Button>
        </div>
      ) : (
        state.sessionId && (
          <div className="wt-channel-visit">
            {saved === state.version && <small role="status">已保存</small>}
            <Button
              size="sm"
              variant="outline"
              disabled={busy}
              onClick={() => visit(state.sessionId).catch((e) => fail(e.message))}
            >
              打开接待会话
            </Button>
          </div>
        )
      )}
    </div>
  )
}
