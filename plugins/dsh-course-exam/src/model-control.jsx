import React, {
  useState,
  useEffect,
  useCallback,
  useMemo,
  useSyncExternalStore,
} from 'react';
const slot = 'conversation.input.model';
const noop = () => () => {};
// DSH 0.4 的原生菜单读取 agentTeam，独立草稿不绑定聊天会话。
const useDraftProjection = (_key, select) => select(undefined);
export function ModelControl({ ctx, useMobile, useDocumentPortal, selection, defaultModel, choose, load }) {
  const Menu = useSyncExternalStore(
    (fn) => ctx.slots.subscribe(slot, fn),
    () => ctx.slots.entriesOfSlot(slot)[0]?.component ?? null,
  );
  useSyncExternalStore(
    (fn) => ctx.locale.subscribe(fn),
    () => ctx.locale.getSnapshot(),
  );
  const t = useMemo(() => ctx.locale.bind('model'), [ctx]);
  const [catalog, setCatalog] = useState(null),
    [error, setError] = useState('');
  const reload = useCallback(async () => {
    try {
      setCatalog(await load());
      setError('');
    } catch (e) {
      setError(e.message);
    }
  }, []);
  useEffect(() => {
    reload();
  }, [reload]);
  const current = selection ?? catalog?.default ?? null;
  const directory = useMemo(() => {
    const groups = catalog?.groups ?? [];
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
    };
    return { subscribe: noop, getSnapshot: () => snap };
  }, [current, catalog, error]);
  return (
    <div className="ex-actions">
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
            choose(value);
            return { ok: true };
          }}
          t={t}
          resolveText={(x) => ctx.locale.resolveText(x)}
          renderSlot={(_, __, opts) => opts?.fallback ?? null}
        />
      ) : (
        <small>
          {selection?.model || defaultModel || '需配置 DSH 默认文本模型'}
        </small>
      )}
      {selection && (
        <button type="button" className="ex-link" onClick={() => choose(null)}>
          跟随默认模型
        </button>
      )}
      {error && <small>{error}</small>}
    </div>
  );
}
