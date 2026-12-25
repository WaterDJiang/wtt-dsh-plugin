export const types = [
  '人物',
  '客户',
  '组织',
  '项目',
  '事件',
  '事实',
  '经验',
  '偏好',
]
export const schema = `
 CREATE TABLE IF NOT EXISTS records(
 id INTEGER PRIMARY KEY AUTOINCREMENT,scope TEXT NOT NULL,type TEXT NOT NULL,title TEXT NOT NULL,
 body TEXT NOT NULL,fields TEXT NOT NULL,source TEXT NOT NULL,updated INTEGER NOT NULL);
 CREATE INDEX IF NOT EXISTS record_scope ON records(scope,updated DESC);
 CREATE TABLE IF NOT EXISTS record_grants(
 record INTEGER REFERENCES records ON DELETE CASCADE,plugin TEXT NOT NULL,PRIMARY KEY(record,plugin));
 CREATE TABLE IF NOT EXISTS record_links(
 record INTEGER REFERENCES records ON DELETE CASCADE,target INTEGER REFERENCES records ON DELETE CASCADE,PRIMARY KEY(record,target));
`
export function records({ get, all, run, clean, tx }) {
  const find = (scope, id) =>
    get('SELECT * FROM records WHERE scope=? AND id=?', scope, id)
  const allowed = (id, plugin) =>
    get('SELECT 1 FROM record_grants WHERE record=? AND plugin=?', id, plugin)
  function view(row, plugin) {
    const links = all('SELECT target FROM record_links WHERE record=?', row.id)
      .map((r) => r.target)
      .filter((id) => !plugin || allowed(id, plugin))
    const grants = plugin
      ? {}
      : {
          plugins: all(
            'SELECT plugin FROM record_grants WHERE record=? ORDER BY plugin',
            row.id,
          ).map((r) => r.plugin),
        }
    return { ...row, ...grants, fields: JSON.parse(row.fields), links }
  }
  function read(scope, p, plugin) {
    const query = String(p.query || '')
      .slice(0, 1600)
      .normalize('NFKC')
      .toLowerCase()
      .trim()
    const terms = [
      ...new Set(
        query
          .match(/[a-z0-9_-]{2,}|[\p{Script=Han}]{2,}/gu)
          ?.flatMap((s) =>
            s.length < 3 || /^[a-z0-9_-]/.test(s)
              ? [s]
              : Array.from({ length: s.length - 1 }, (_, i) =>
                  s.slice(i, i + 2),
                ),
          ) || [],
      ),
    ].slice(0, 120)
    const rows = plugin
      ? all(
          'SELECT r.* FROM records r JOIN record_grants g ON g.record=r.id WHERE r.scope=? AND g.plugin=? ORDER BY r.updated DESC,r.id DESC',
          scope,
          plugin,
        )
      : all(
          'SELECT * FROM records WHERE scope=? ORDER BY updated DESC,id DESC',
          scope,
        )
    const matches = []
    for (const row of rows) {
      if (p.id !== undefined && p.id !== row.id) continue
      const text = [row.title, row.type, row.body, row.fields]
        .join(' ')
        .normalize('NFKC')
        .toLowerCase()
      const score = !query
        ? 1
        : text.includes(query)
          ? 1000
          : plugin
            ? terms.filter((t) => text.includes(t)).length
            : 0
      if (score) matches.push({ score, row })
    }
    const offset =
      !plugin && Number.isSafeInteger(p.offset) && p.offset > 0 ? p.offset : 0
    return {
      total: matches.length,
      items: matches
        .sort((a, b) => b.score - a.score)
        .slice(offset, offset + (plugin ? 12 : 50))
        .map((m) => view(m.row, plugin)),
    }
  }
  return (scope, p) => {
    if (scope === '*' || /^wtt-(bot|group)\//.test(scope))
      throw Error('请选择具体工作区')
    if (p.action === 'recordSearch') return read(scope, p, clean(p.plugin))
    if (p.action === 'records') return read(scope, p)
    if (p.confirmed !== true) throw Error('请先确认本次操作')
    return tx(() => {
      const old = p.id == null ? null : find(scope, p.id)
      if (
        (p.id != null || p.action !== 'recordSave') &&
        (!old || old.updated !== p.updated)
      )
        throw Error('资料已变化，请刷新后核对')
      const updated = Math.max(Date.now(), (old?.updated || 0) + 1)
      if (p.action === 'recordDelete') {
        run('DELETE FROM records WHERE scope=? AND id=?', scope, old.id)
        return { removed: true }
      }
      if (p.action === 'recordGrant') {
        const plugin = clean(p.plugin, 100)
        if (
          !/^(?:@[\w.-]+\/)?[a-z0-9][a-z0-9._-]*$/.test(plugin) ||
          typeof p.enabled !== 'boolean' ||
          plugin === 'root'
        )
          throw Error('请填写有效插件标识')
        run(
          p.enabled
            ? 'INSERT OR IGNORE INTO record_grants VALUES(?,?)'
            : 'DELETE FROM record_grants WHERE record=? AND plugin=?',
          old.id,
          plugin,
        )
        run('UPDATE records SET updated=? WHERE id=?', updated, old.id)
        return view(find(scope, old.id))
      }
      if (p.action !== 'recordSave' || !types.includes(p.type))
        throw Error('资料类型无效')
      const fields = p.fields ?? {},
        links = p.links ?? []
      if (
        typeof fields !== 'object' ||
        Array.isArray(fields) ||
        Object.keys(fields).length > 24 ||
        Object.entries(fields).some(
          ([k, v]) =>
            clean(k, 60) !== k || typeof v !== 'string' || v.length > 400,
        )
      )
        throw Error('属性需为键值文本，最多 24 项，每项 400 字')
      if (
        !Array.isArray(links) ||
        links.length > 24 ||
        links.some(
          (id) =>
            !Number.isSafeInteger(id) || id === old?.id || !find(scope, id),
        )
      )
        throw Error('关联资料须属于同一工作区，不能关联自身')
      const values = [
        p.type,
        clean(p.title),
        clean(p.body, 4000),
        JSON.stringify(fields),
        updated,
      ]
      let id = old?.id
      if (old) {
        run(
          'UPDATE records SET type=?,title=?,body=?,fields=?,updated=? WHERE id=?',
          ...values,
          id,
        )
        run('DELETE FROM record_links WHERE record=?', id)
        run('DELETE FROM record_grants WHERE record=?', id)
      } else {
        const source = p.origin === 'wtt-bot' ? 'wtt-bot' : 'panel'
        if (source === 'wtt-bot') {
          const previous = get(
            "SELECT id FROM records WHERE scope=? AND source='wtt-bot' AND body=?",
            scope,
            values[2],
          )
          if (previous) return { id: previous.id, existing: true }
        }
        id = run(
          'INSERT INTO records(type,title,body,fields,updated,scope,source) VALUES(?,?,?,?,?,?,?)',
          ...values,
          scope,
          source,
        ).lastInsertRowid
      }
      for (const target of new Set(links))
        run('INSERT INTO record_links VALUES(?,?)', id, target)
      return { id, updated }
    })
  }
}

// Cordis supplies the consuming fiber. Neither HTTP fields nor model arguments choose the caller.
export function structuredService(ctx, api) {
  const caller = Symbol.for('cordis.caller')
  function identity(self, workspace) {
    const name = self?.[caller]?.fiber?.name
    if (
      !name ||
      name === 'root' ||
      !workspace ||
      workspace === '*' ||
      !ctx.get('workspaceRegistry')?.get(workspace)
    )
      throw Error('无法核实调用插件或工作区')
    return name
  }
  return {
    [Symbol.for('cordis.tracker')]: { noShadow: true },
    api: 1,
    revision: () => api.epoch,
    async search({ workspace, query, id }, signal) {
      const plugin = identity(this, workspace)
      const before = api.epoch
      const result = await api.call(
        { action: 'recordSearch', scope: workspace, plugin, query, id },
        signal,
      )
      signal?.throwIfAborted()
      if (before !== api.epoch || plugin !== identity(this, workspace))
        throw Error('资料授权已变化，请重试')
      return result.items
    },
    async deposit({ workspace, title, body, confirmed }, signal) {
      if (identity(this, workspace) !== 'wtt-bot' || confirmed !== true)
        throw Error('仅支持从 Bot 设置手动沉淀')
      return api.call(
        {
          action: 'recordSave',
          origin: 'wtt-bot',
          scope: workspace,
          confirmed,
          type: '偏好',
          title,
          body,
        },
        signal,
      )
    },
  }
}
