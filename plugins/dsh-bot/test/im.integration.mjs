import { test } from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { setTimeout as wait } from 'node:timers/promises'
import { WebSocket, WebSocketServer } from 'ws'
import { adapters } from '../src/im-adapters.mjs'
import { encodeFrame } from '../src/vendor/ds-bot/im/platforms/feishu.js'

const fields = {
  appId: 'app',
  appSecret: 'example',
  clientId: 'client',
  clientSecret: 'example',
  token: 'test',
  botId: 'bot',
  secret: 'test',
  appToken: 'xapp-test',
  botToken: 'xoxb-test',
}
function packet(id, group = false) {
  const mid = group ? 'M2' : 'M1'
  const text = '你好'
  const data = {
    id: mid,
    content: text,
    channel_id: 'D1',
    author: { id: 'U1', user_openid: 'U1', username: 'me' },
  }
  if (id === 'feishu')
    return encodeFrame({
      SeqID: 1,
      LogID: 2,
      service: 1,
      method: 1,
      headers: [
        { key: 'type', value: 'event' },
        { key: 'message_id', value: 'EV' + mid },
      ],
      payload: Buffer.from(
        JSON.stringify({
          header: { event_type: 'im.message.receive_v1' },
          event: {
            sender: { sender_id: { open_id: 'U1' }, sender_type: 'user' },
            message: {
              chat_type: group ? 'group' : 'p2p',
              mentions: group ? [{ key: '@_user_1', id: { open_id: 'bot' } }] : [],
              chat_id: group ? 'G1' : 'D1',
              message_id: mid,
              message_type: 'text',
              content: JSON.stringify({ text: group ? '@_user_1 ' + text : text }),
            },
          },
        }),
      ),
    })
  return JSON.stringify(
    {
      wecom: {
        cmd: 'aibot_msg_callback',
        headers: { req_id: mid },
        body: {
          msgtype: 'text',
          chattype: group ? 'group' : 'single',
          chatid: 'G1',
          mention_robot: group,
          msgid: mid,
          from: { userid: 'U1' },
          text: { content: group ? '@机器人 ' + text : text },
        },
      },
      qq: {
        op: 0,
        s: group ? 3 : 2,
        t: group ? 'GROUP_AT_MESSAGE_CREATE' : 'C2C_MESSAGE_CREATE',
        d: group ? { ...data, group_openid: 'G1' } : data,
      },
      discord: {
        op: 0,
        s: group ? 3 : 2,
        t: 'MESSAGE_CREATE',
        d: group
          ? {
              ...data,
              channel_id: 'G1',
              guild_id: 'guild',
              mentions: [{ id: '11' }],
              content: '<@11> ' + text,
            }
          : data,
      },
      slack: {
        envelope_id: mid,
        type: 'events_api',
        payload: {
          type: 'event_callback',
          event: {
            type: group ? 'app_mention' : 'message',
            channel_type: group ? 'channel' : 'im',
            channel: group ? 'G1' : 'D1',
            user: 'U1',
            text: group ? '<@11> ' + text : text,
            ts: group ? '2.0' : '1.0',
          },
        },
      },
      dingtalk: {
        type: 'CALLBACK',
        headers: { topic: '/v1.0/im/bot/messages/get', messageId: mid },
        data: JSON.stringify({
          conversationType: group ? '2' : '1',
          conversationId: 'G1',
          isInAtList: group,
          senderStaffId: 'U1',
          text: { content: text },
          msgtype: 'text',
          msgId: mid,
        }),
      },
    }[id],
  )
}

for (const id of ['feishu', 'dingtalk', 'wecom', 'qq', 'discord', 'slack'])
  test(id + ' 连接、接收私聊与群点名、向原会话回复、断开', { timeout: 8000 }, async (t) => {
    const server = new WebSocketServer({ host: '127.0.0.1', port: 0 })
    await once(server, 'listening')
    const local = 'ws://127.0.0.1:' + server.address().port
    let socket, handle, received, status
    const sends = []
    t.after(() => {
      handle?.stop()
      for (const s of server.clients) s.terminate()
      server.close()
    })
    server.on('connection', (client) => {
      socket = client
      const send = (packet) => client.send(JSON.stringify(packet))
      if (id === 'qq' || id === 'discord') send({ op: 10, d: { heartbeat_interval: 30000 } })
      if (id === 'slack') send({ type: 'hello' })
      client.on('message', (raw) => {
        if (id === 'feishu') return
        const msg = JSON.parse(raw)
        if (msg.op === 2)
          send({
            op: 0,
            t: 'READY',
            s: 1,
            d: { session_id: 'sid', user: { id: '11', username: 'bot' } },
          })
        if (msg.op === 1) send({ op: 11, d: null })
        if (id === 'wecom') {
          if (msg.cmd !== 'aibot_subscribe') sends.push(raw.toString())
          send({ headers: msg.headers, errcode: 0, body: { msgid: 'M2' } })
        }
      })
    })
    const env = {
      config: {},
      WebSocket: class extends WebSocket {
        constructor() {
          super(local)
        }
      },
      fetch: async (url, options = {}) => {
        const { pathname } = new URL(url)
        if (String(options.body).includes('收到')) sends.push(String(options.body))
        const ws = 'wss://fixture.invalid/'
        const json = {
          feishu: pathname.includes('endpoint')
            ? { code: 0, data: { URL: ws + '?service_id=1' } }
            : pathname.includes('tenant_access_token')
              ? { code: 0, tenant_access_token: 'fake', expire: 7200 }
              : pathname.includes('/bot/')
                ? { code: 0, bot: { open_id: 'bot' } }
                : { code: 0, data: { message_id: 'M2' } },
          dingtalk: pathname.includes('/connections/open')
            ? { endpoint: ws, ticket: 'tk' }
            : { errcode: 0, access_token: 'fake', expires_in: 7200, processQueryKey: 'q' },
          qq: pathname.includes('getAppAccessToken')
            ? { access_token: 'fake', expires_in: 7200 }
            : { id: '11', url: ws },
          discord: { id: '11', username: 'bot', bot: true, url: ws },
          slack: { ok: true, user_id: '11', user: 'bot', url: ws, ts: '22' },
        }[id]
        return Response.json(json)
      },
    }
    const driver = adapters[id]
    assert.ok((await driver.check(fields, env)).account.id)
    handle = driver.connect(fields, env, {
      onStatus: (value) => (status = value),
      onMessage: async (message) => {
        received = message
      },
    })
    for (let i = 0; i < 100 && status?.state !== 'ready'; i++) await wait(15)
    assert.equal(status?.state, 'ready', JSON.stringify(status))
    socket.send(packet(id))
    for (let i = 0; i < 100 && !received; i++) await wait(15)
    assert.equal(received?.text, '你好')
    assert.equal(received.chat.kind, 'direct')
    assert.equal(received.sender.id, 'U1')
    await handle.send(received.chat, { text: '收到' })
    assert.ok(sends.length > 0)
    received = undefined
    socket.send(packet(id, true))
    for (let i = 0; i < 100 && !received; i++) await wait(15)
    assert.equal(received?.chat.kind, 'group')
    assert.equal(received.chat.key, 'G1')
    assert.equal(received.mentioned, true)
    assert.equal(received.text.trim(), '你好')
  })
