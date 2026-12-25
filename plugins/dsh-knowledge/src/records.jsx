import React, { useState, useEffect } from 'react'
import { types } from './structured.mjs'

const names = {
  'wtt-bot': 'WTT Bot',
  'wtt-creation-workbench': '创作工作台',
  'wtt-course-exam': '题库',
  'wtt-wanalysis': '股票分析',
}
const empty = {
  title: '',
  type: '项目',
  body: '',
  fields: {},
  links: [],
  plugins: [],
}
export function Records({ call, Btn, Input }) {
  const [rows, set] = useState({ total: 0, items: [] }),
    [error, fail] = useState(''),
    [draft, edit] = useState(null),
    [query, search] = useState(''),
    [offset, page] = useState(0),
    [busy, wait] = useState(false),
    [round, reload] = useState(0)
  useEffect(() => {
    let current = true
    const timer = setTimeout(
      () =>
        call('records', { query, offset }).then(
          (r) => {
            if (!current) return
            if (offset && offset >= r.total) page(Math.max(0, offset - 50))
            set(r)
          },
          (e) => {
            if (current) fail(e.message)
          },
        ),
      120,
    )
    return () => {
      current = false
      clearTimeout(timer)
    }
  }, [query, offset, round])
  const start = (row) => {
    fail('')
    edit({
      ...row,
      attrs: Object.entries(row.fields)
        .map(([k, v]) => k + '=' + v)
        .join('\n'),
      targets: row.links.join(', '),
    })
  }
  const patch = (values) => edit({ ...draft, ...values })
  async function save(action, row, extra = {}) {
    if (busy) return
    wait(true)
    fail('')
    try {
      const data = {
        id: row.id,
        updated: row.updated,
        confirmed: true,
        ...extra,
      }
      if (action === 'recordSave') {
        const fields = Object.create(null)
        for (const line of draft.attrs.split('\n').filter((s) => s.trim())) {
          const pos = line.indexOf('='),
            key = line.slice(0, pos).trim()
          if (pos < 1 || !key || Object.hasOwn(fields, key))
            throw Error('每行填写一个不重复的属性，例如 行业=教育')
          fields[key] = line.slice(pos + 1).trim()
        }
        if (
          row.plugins.length &&
          !confirm('保存修改后会收回此条资料的所有共享授权，确定保存？')
        )
          return
        Object.assign(data, {
          title: row.title,
          type: row.type,
          body: row.body,
          fields,
          links: row.targets
            .split(/[,，、\s]+/)
            .filter(Boolean)
            .map(Number),
        })
      }
      await call(action, data)
      if (action === 'recordSave') {
        edit(null)
        page(0)
        search('')
      }
      reload((v) => v + 1)
    } catch (e) {
      fail(e.message)
    } finally {
      wait(false)
    }
  }
  function grant(row, plugin, enabled) {
    if (
      !confirm(
        (enabled ? '允许' : '停止允许') +
          '「' +
          (names[plugin] || plugin) +
          '」读取本工作区的「' +
          row.title +
          '」及其属性？',
      )
    )
      return
    save('recordGrant', row, { plugin, enabled })
  }
  return (
    <fieldset disabled={busy} className="kb-records">
      {error && <div role="alert">{error}</div>}
      {draft ? (
        <section>
          <h2>{draft.id ? '编辑资料' : '新建私有资料'}</h2>
          <label>
            类型
            <select
              value={draft.type}
              onChange={(e) => patch({ type: e.target.value })}
            >
              {types.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </label>
          <label>
            标题
            <Input
              value={draft.title}
              maxLength={100}
              onChange={(e) => patch({ title: e.target.value })}
            />
          </label>
          <label>
            内容
            <textarea
              rows={5}
              value={draft.body}
              maxLength={4000}
              onChange={(e) => patch({ body: e.target.value })}
            />
          </label>
          <label>
            属性
            <textarea
              rows={3}
              placeholder="每行一项，如 行业=教育"
              value={draft.attrs}
              onChange={(e) => patch({ attrs: e.target.value })}
            />
          </label>
          <label>
            关联资料编号
            <Input
              placeholder="同一工作区的编号，用逗号分开"
              value={draft.targets}
              onChange={(e) => patch({ targets: e.target.value })}
            />
          </label>
          <div className="kb-row">
            <Btn
              primary
              disabled={!draft.title.trim() || !draft.body.trim()}
              onClick={() => save('recordSave', draft)}
            >
              保存资料
            </Btn>
            <Btn onClick={() => edit(null)}>取消</Btn>
          </div>
        </section>
      ) : (
        <>
          <div className="kb-row">
            <Input
              aria-label="搜索结构化资料"
              value={query}
              placeholder="搜索标题、内容或属性"
              onChange={(e) => {
                search(e.target.value)
                page(0)
              }}
            />
            <Btn primary onClick={() => start(empty)}>
              新建资料
            </Btn>
            <Btn
              onClick={() => {
                fail('')
                reload((n) => n + 1)
              }}
            >
              刷新
            </Btn>
          </div>
          {!rows.total && (
            <p>
              {query
                ? '没有匹配的资料'
                : '可新建人物、项目或经验。新资料仅自己可见。'}
            </p>
          )}
          {rows.items.map((row) => (
            <section key={row.id}>
              <small>
                #{row.id} · {row.type} ·{' '}
                {row.source === 'panel' ? '手动创建' : '来自 WTT Bot'} ·{' '}
                {row.plugins.length
                  ? '已授权 ' + row.plugins.length + ' 个插件'
                  : '私有'}
              </small>
              <h2>{row.title}</h2>
              {row.title !== row.body && (
                <div style={{ whiteSpace: 'pre-wrap' }}>{row.body}</div>
              )}
              {Object.entries(row.fields).map(([k, v]) => (
                <div key={k}>
                  <b>{k}</b>　{v}
                </div>
              ))}
              {row.links.length > 0 && (
                <small>
                  关联资料　{row.links.map((n) => '#' + n).join('、')}
                </small>
              )}
              <div className="kb-row">
                <Btn onClick={() => start(row)}>编辑</Btn>
                <Btn
                  onClick={() => {
                    if (confirm('删除「' + row.title + '」并撤销所有共享？'))
                      save('recordDelete', row)
                  }}
                >
                  删除
                </Btn>
              </div>
              <details>
                <summary>插件授权</summary>
                {row.plugins.map((id) => (
                  <div className="kb-row" key={id}>
                    {names[id] || id}
                    <Btn onClick={() => grant(row, id, false)}>撤销授权</Btn>
                  </div>
                ))}
                <form
                  key={row.updated}
                  className="kb-row"
                  onSubmit={(e) => {
                    e.preventDefault()
                    const id = e.currentTarget.elements.recipient.value.trim()
                    if (row.plugins.includes(id)) fail('已授权该插件')
                    else if (id) grant(row, id, true)
                  }}
                >
                  <input
                    name="recipient"
                    list="kb-plugins"
                    required
                    aria-label="调用插件标识"
                    placeholder="选择或输入插件标识"
                  />
                  <Btn onClick={(e) => e.currentTarget.form.requestSubmit()}>
                    授权读取
                  </Btn>
                </form>
              </details>
            </section>
          ))}
          <datalist id="kb-plugins">
            {Object.entries(names).map(([id, name]) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </datalist>
          {rows.total > 50 && (
            <div className="kb-row">
              <Btn disabled={!offset} onClick={() => page(offset - 50)}>
                上一页
              </Btn>
              {offset + 1}–{offset + rows.items.length} / {rows.total}
              <Btn
                disabled={offset + 50 >= rows.total}
                onClick={() => page(offset + 50)}
              >
                下一页
              </Btn>
            </div>
          )}
        </>
      )}
    </fieldset>
  )
}
