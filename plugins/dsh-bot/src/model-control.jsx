import React, { useState, useEffect, useCallback, useMemo, useSyncExternalStore } from 'react'
const slot = 'conversation.input.model'
const noop = () => () => {}
// DSH 0.4 的原生菜单会读取会话的 agentTeam。机器人和复盘配置是独立草稿。
const useDraftProjection = (_key, select) => select(undefined)

export function ModelControl({ ctx, useMobile, useDocumentPortal, selection, choose, load }) {
  const Menu = useSyncExternalStore(
    (fn) => ctx.slots.subscribe(slot, fn),
    () => ctx.slots.entriesOfSlot(slot)[0]?.component ?? null,
  )
  useSyncExternalStore(
    (fn) => ctx.locale.subscribe(fn),
    () => ctx.locale.getSnapshot(),
  )
  const t = useMemo(() => ctx.locale.bind('model'), [ctx])
  const [catalog, setCatalog] = useState(null),
    [error, setError] = useState('')
  const reload = useCallback(async () => {
    try {
      setCatalog(await load())
      setError('')
    } catch (e) {
      setError(e.message)
    }
  }, [])
  useEffect(() => {
    reload()
  }, [reload])
  const current = selection?.model ? selection : null
  const directory = useMemo(() => {
    const groups = catalog?.groups ?? []
    const snap = {
      current,
      routable: catalog
        ? !!groups
            .find((g) => g.id === current?.provider)
            ?.models.some((m) => m.id === current?.model)
        : null,
      groups,
      failures: catalog?.failures ?? [],
      status: error ? 'error' : catalog ? 'ready' : 'loading',
      error: error || null,
      pending: null,
    }
    return { subscribe: noop, getSnapshot: () => snap }
  }, [current, catalog, error])
  return (
    <div className="wb-actions wb-model-picker">
      {Menu ? (
        <Menu
          available
          locked={false}
          directory={directory}
          useProjection={useDraftProjection}
          useMobile={useMobile}
          useDocumentPortal={useDocumentPortal}
          load={reload}
          select={async (value) => {
            choose(value)
            return { ok: true }
          }}
          t={t}
          resolveText={(x) => ctx.locale.resolveText(x)}
          renderSlot={(_, __, opts) => opts?.fallback ?? null}
        />
      ) : (
        <select
          aria-label="固定生成模型"
          value={JSON.stringify([current?.provider, current?.model])}
          onChange={(event) => {
            const [provider, model] = JSON.parse(event.target.value)
            choose({ provider, model })
          }}
        >
          {!directory.getSnapshot().routable && (
            <option disabled value={JSON.stringify([current?.provider, current?.model])}>
              {current?.model || '选择生成模型'}
            </option>
          )}
          {catalog?.groups.flatMap((g) =>
            g.models.map((m) => {
              const value = JSON.stringify([g.id, m.id])
              return (
                <option key={value} value={value}>
                  {g.id} / {m.name || m.id}
                </option>
              )
            }),
          )}
        </select>
      )}
      {current && <small>{current.provider} · 已固定</small>}
      {current && catalog && !directory.getSnapshot().routable && (
        <small role="alert">指定模型不可用，请重新选择</small>
      )}
      {error && <small>{error}</small>}
    </div>
  )
}
