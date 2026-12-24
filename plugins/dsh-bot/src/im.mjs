import { randomBytes, randomUUID } from 'node:crypto'
import { setTimeout as delay } from 'node:timers/promises'
import { platforms } from './im-platforms.mjs'
import { adapters } from './im-adapters.mjs'
import { operation } from './dispatch.mjs'
import { chief } from './team-routing.mjs'

const key = (id) => 'wtt-bot/im-' + id
function fieldsFor(id, raw) {
  const fields = {}
  for (const [field, label] of Object.entries(platforms[id].fields)) {
    const value = raw?.[field]
    if (
      typeof value !== 'string' ||
      !value.trim() ||
      value.length > 512 ||
      !/^[\x21-\x7e]+$/.test(value.trim())
    )
      throw Error('请填写有效的 ' + label)
    fields[field] = value.trim()
  }
  return fields
}
const origins = {
  feishu: ['open.feishu.cn'],
  dingtalk: ['api.dingtalk.com', 'oapi.dingtalk.com'],
  wecom: [],
  qq: ['api.sgroup.qq.com', 'bots.qq.com'],
  telegram: ['api.telegram.org'],
  discord: ['discord.com'],
  slack: ['slack.com'],
}
export function messaging(ctx, db, sessions, settings, chats, assistant, drivers = adapters) {
  db.exec(`CREATE TABLE IF NOT EXISTS bot_im(
    platform TEXT PRIMARY KEY,workspace TEXT NOT NULL,config TEXT NOT NULL,offset INTEGER DEFAULT 0);
    CREATE TABLE IF NOT EXISTS bot_im_seen(id TEXT PRIMARY KEY,created INTEGER NOT NULL);
    CREATE INDEX IF NOT EXISTS bot_im_seen_time ON bot_im_seen(created)`)
  const rows = db.prepare('SELECT * FROM bot_im')
  const get = db.prepare('SELECT * FROM bot_im WHERE platform=?')
  const store = db.prepare('UPDATE bot_im SET config=? WHERE platform=?')
  const active = new Map(),
    busy = new Set()
  let closed = false
  const credentials = () => ctx.get('credentials')
  const list = (workspace) => [
    { kind: 'chief', id: chief.id, name: '小瓦 · 总助手' },
    ...settings
      .profiles(workspace)
      .filter((b) => b.enabled)
      .map(({ id, name, revision }) => ({ id, name, kind: 'dm', revision })),
    ...chats
      .rooms(workspace)
      .filter((r) => r.type === 'group')
      .map((r) => ({
        id: r.session,
        kind: 'group',
        name: '群聊 · ' + r.title,
        revision: r.revision,
      })),
  ]
  function state(workspace) {
    const options = list(workspace)
    const connections = {}
    for (const row of rows.all()) {
      const id = row.platform
      if (row.workspace !== workspace) {
        connections[id] = { elsewhere: true }
        continue
      }
      const conf = JSON.parse(row.config)
      const link = active.get(id)
      const choice = options.find((o) => o.kind === conf.kind && o.id === conf.bot)
      const pin = link?.pin
      connections[id] = {
        version: conf.version,
        session: conf.session,
        kind: conf.kind,
        bot: conf.bot,
        phase: link?.phase || 'error',
        disabled: !!conf.disabled,
        error: conf.disabled
          ? '已停止接待，凭据清理失败，请再次断开'
          : link?.error || (!link ? '连接未启动，请重连' : null),
        unavailable: !choice,
        paired: !!conf.owner,
        group: !!conf.group,
        pin: pin?.expires > Date.now() ? pin : undefined,
      }
    }
    return { options, connections, writable: !!credentials()?.modifyRecord }
  }
  function stop(id) {
    const item = active.get(id)
    active.delete(id)
    item?.abort.abort()
    item?.client?.stop()
  }
  function environment(id, signal) {
    return {
      config: {},
      fetch: (url, options = {}) => {
        const u = new URL(url)
        if (u.protocol !== 'https:' || !origins[id].includes(u.host)) throw Error('无效的平台地址')
        const signals = [signal, AbortSignal.timeout(65000)]
        if (options.signal) signals.push(options.signal)
        return fetch(url, { ...options, redirect: 'error', signal: AbortSignal.any(signals) })
      },
      runtime: {
        get: () => ({ offset: get.get(id)?.offset || 0 }),
        set: ({ offset }) => {
          if (!signal.aborted && !closed && Number.isSafeInteger(offset))
            db.prepare('UPDATE bot_im SET offset=? WHERE platform=?').run(offset, id)
        },
      },
    }
  }
  function issue(link, group) {
    link.pin = {
      group,
      code: randomBytes(5).toString('hex').toUpperCase(),
      expires: Date.now() + 300000,
    }
  }
  function launch(row, fields) {
    const id = row.platform
    stop(id)
    const link = {
      phase: 'connecting',
      abort: new AbortController(),
      config: JSON.parse(row.config),
      pending: 0,
    }
    active.set(id, link)
    const current = () => !closed && active.get(id) === link
    const env = environment(id, link.abort.signal)
    try {
      link.client = drivers[id].connect(fields, env, {
        onAction: async () => {},
        onStatus(status) {
          if (!current()) return
          link.phase = status.state
          link.error = status.state === 'error' ? '平台拒绝连接，请检查权限、凭据和网络' : null
        },
        async onMessage(message) {
          if (!current() || link.pending >= 12) return
          link.pending++
          try {
            await receive(link, row, message, current)
          } catch {
            if (current()) link.error = '本轮收发失败，请检查接待对象、平台权限和回复时限'
          } finally {
            link.pending--
          }
        },
      })
    } catch {
      link.phase = 'error'
      link.error = '连接启动失败，请检查配置并重连'
    }
    return link
  }
  async function receive(link, row, message, current) {
    const { platform: id, workspace } = row
    const { chat, sender, mentioned } = message
    const group = chat?.kind === 'group'
    if (
      !chat?.key ||
      !sender?.id ||
      !message.messageId ||
      !['direct', 'group'].includes(chat.kind) ||
      (group && mentioned !== true) ||
      typeof message.text !== 'string'
    )
      return
    const text = message.text.trim()
    if (!text || text.length > 6000) return
    const cfg = link.config
    const peer = operation(cfg.account, [chat.kind, chat.key, sender.id])
    const person = operation(cfg.account, String(sender.id))
    const pin = link.pin
    const pairing = text.match(/^(?:配对|绑定)\s*([0-9A-F]{10})$/i)
    if (pairing) {
      if (
        busy.has(id) ||
        !pin ||
        pin.group !== group ||
        pin.expires < Date.now() ||
        pairing[1].toUpperCase() !== pin.code ||
        (group && (!cfg.owner || (id !== 'qq' && cfg.person !== person)))
      )
        return
      link.pin = null
      if (group) cfg.group = peer
      else {
        cfg.owner = peer
        cfg.person = person
      }
      cfg.version = randomUUID()
      store.run(JSON.stringify(cfg), id)
      await link.client.send(chat, {
        text: group
          ? '已接入当前群，仅响应配对成员的 @ 消息。'
          : '本人配对成功，可以直接发消息了。',
      })
      return
    }
    if (/^(?:配对|绑定)/.test(text) || (group ? cfg.group : cfg.owner) !== peer) return
    const version = cfg.version
    const valid = () =>
      current() && cfg.version === version && sessions.workspace(cfg.session) === workspace
    if (!valid()) return
    const target = {
      id: operation(cfg.route, peer),
      session: cfg.session,
      kind: cfg.kind,
      workspace,
      platform: id,
      group,
      label: platforms[id].name + (group ? '群' : ''),
    }
    chats.describe(target)
    const requestId = operation(peer, String(message.messageId))
    if (
      !db.prepare('INSERT OR IGNORE INTO bot_im_seen VALUES(?,?)').run(requestId, Date.now())
        .changes
    )
      return
    db.prepare('DELETE FROM bot_im_seen WHERE created<?').run(Date.now() - 7 * 86400000)
    const signal = AbortSignal.any([link.abort.signal, AbortSignal.timeout(420000)])
    const event = { target, requestId, text, signal, current: valid }
    while (valid()) {
      signal.throwIfAborted()
      let wake
      const done = new Promise((r) => (wake = r))
      const input = { ...event, wake }
      const task = !group && cfg.kind === 'chief' ? await assistant(input) : null
      if (!valid()) return
      const reply = task || chats.receive(input)
      if (!reply.pending) {
        if (!reply.text || reply.project || !valid()) return
        chats.describe(target)
        await link.client.send(chat, {
          text: reply.text.replace(/@(everyone|here|all|所有人)/giu, '＠$1'),
        })
        return
      }
      await Promise.race([done, delay(1200, null, { signal })])
    }
  }
  async function restore() {
    for (const row of rows.all()) {
      const id = row.platform
      if (
        !Object.hasOwn(platforms, id) ||
        busy.has(id) ||
        active.has(id) ||
        JSON.parse(row.config).disabled
      )
        continue
      try {
        const saved = await credentials()?.readRecord(key(id))
        if (closed) return
        if (
          saved?.payload?.account !== JSON.parse(row.config).account ||
          busy.has(id) ||
          active.has(id) ||
          get.get(id)?.config !== row.config
        )
          continue
        launch(row, fieldsFor(id, saved.payload.fields))
      } catch {
        /* 没有可用凭据时，面板显示未启动，等用户重连。 */
      }
    }
  }
  async function manage(p, workspace, signal) {
    if (p.action === 'im.list') return state(workspace)
    const id = p.platform
    if (!Object.hasOwn(platforms, id) || p.confirmed !== true || closed)
      throw Error('请从第三方连接确认设置')
    if (busy.has(id)) throw Error('连接设置处理中')
    busy.add(id)
    try {
      const row = get.get(id),
        conf = row && JSON.parse(row.config),
        link = active.get(id)
      if ((row && row.workspace !== workspace) || p.version !== conf?.version)
        throw Error('连接已变化，请刷新')
      const guard = () => {
        signal.throwIfAborted()
        if (
          closed ||
          sessions.workspace(p.sessionId) !== workspace ||
          get.get(id)?.config !== row?.config
        )
          throw Error('工作区或接待已变化，请刷新')
      }
      const vault = credentials()
      if (!vault?.modifyRecord && p.action !== 'im.disconnect')
        throw Error('请启用 DSH 本地凭据服务')
      if (conf?.disabled && p.action !== 'im.disconnect') throw Error('请先完成断开')
      if (p.action === 'im.disconnect' && row) {
        // 即使凭据服务暂时不可写，重新启动也不再接待。
        store.run(JSON.stringify({ ...conf, disabled: true }), id)
        stop(id)
        try {
          await vault.deleteRecord(key(id))
        } catch {
          throw Error('凭据清理失败，请再次断开')
        }
        db.prepare('DELETE FROM bot_im WHERE platform=?').run(id)
      } else if (p.action === 'im.retry' && row) {
        const record = await vault.readRecord(key(id)).catch(() => null)
        if (record?.payload?.account !== conf.account) throw Error('凭据已失效，请断开后重新连接')
        guard()
        launch(row, fieldsFor(id, record.payload.fields))
      } else if (p.action === 'im.pin' && link) {
        if (p.group && !conf.owner) throw Error('请先配对本人')
        if (p.group ? conf.group : conf.owner) throw Error('已经配对，请先解除原绑定')
        issue(link, !!p.group)
      } else if (p.action === 'im.ungroup' && link) {
        link.pin = null
        delete link.config.group
        link.config.version = randomUUID()
        store.run(JSON.stringify(link.config), id)
      } else if ((p.action === 'im.connect' && !row) || (p.action === 'im.route' && row)) {
        const option = list(workspace).find(
          (o) => o.id === p.bot && o.kind === p.kind && o.revision === p.revision,
        )
        if (!option) throw Error('接待对象已变化，请重新选择')
        const account = conf?.account || randomUUID()
        const fields = !row ? fieldsFor(id, p.fields) : null
        if (fields) {
          try {
            await drivers[id].check(
              fields,
              environment(id, AbortSignal.any([signal, AbortSignal.timeout(22000)])),
            )
          } catch {
            throw Error('平台校验失败，请检查应用凭据、权限和网络')
          }
          guard()
        }
        const session =
          option.kind === 'group'
            ? option.id
            : (await chats.direct(p.sessionId, workspace, option.id, signal, platforms[id].name))
                .sessionId
        guard()
        const config = {
          ...conf,
          account,
          version: randomUUID(),
          route: randomUUID(),
          session,
          kind: option.kind,
          bot: option.id,
        }
        chats.describe({ ...config, workspace })
        if (fields) {
          try {
            await vault.modifyRecord(key(id), () => ({
              kind: 'grant',
              payload: { account, fields },
            }))
          } catch {
            throw Error('无法保存至 DSH 凭据服务')
          }
          try {
            guard()
            if (option.kind === 'group') {
              chats.describe({ ...config, workspace })
              if (
                !list(workspace).some(
                  (o) => o.kind === 'group' && o.id === session && o.revision === option.revision,
                )
              )
                throw Error('群聊已变化，请重新选择接待对象')
            }
            db.prepare('INSERT INTO bot_im(platform,workspace,config) VALUES(?,?,?)').run(
              id,
              workspace,
              JSON.stringify(config),
            )
          } catch (e) {
            await vault.deleteRecord(key(id))
            throw e
          }
          issue(launch(get.get(id), fields), false)
        } else {
          store.run(JSON.stringify(config), id)
          if (link) {
            link.config.version = config.version
            link.config = config
          }
        }
      } else throw Error('请刷新连接状态后重试')
      return state(workspace)
    } finally {
      busy.delete(id)
    }
  }
  return {
    manage,
    restore,
    matches({ platform, workspace, sessionId, channel }) {
      const row = get.get(platform)
      if (!row || row.workspace !== workspace) return false
      const cfg = JSON.parse(row.config)
      return (
        !cfg.disabled &&
        cfg.kind === 'chief' &&
        !!cfg.owner &&
        cfg.session === sessionId &&
        channel === operation(cfg.route, cfg.owner)
      )
    },
    close() {
      closed = true
      for (const id of active.keys()) stop(id)
    },
  }
}
