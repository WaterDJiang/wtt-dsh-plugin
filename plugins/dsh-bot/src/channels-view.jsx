import { platforms, publicField } from './im-platforms.mjs'
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  Button,
  Input,
  Modal,
  StateDot,
  IconRefreshOutlineRegular as Refresh,
  IconLinkOutlineRegular as Link,
} from '@deepseek-ai/dsh-client-ui-primitives'
import { isPairing, projectLabel, states, unavailable, wechat } from './wechat.mjs'
import { ReceiverSettings } from './receiver-settings.jsx'

function ProjectOptions({ projects }) {
  return projects.map((p) => (
    <option key={p.id} value={p.id}>
      {projectLabel(projects, p)}
    </option>
  ))
}

function Start({ state, busy, change }) {
  const expired = state.phase === 'expired'
  return (
    <Button
      variant="primary"
      disabled={busy}
      onClick={() => change(expired ? 'pair' : 'connect', {})}
    >
      {busy ? '正在获取二维码…' : expired ? '重新扫码' : '连接微信'}
    </Button>
  )
}

function Pair({ state, busy, change }) {
  const [pin, input] = useState('')
  const qr = useMemo(() => {
    if (state.phase !== 'scan' || !state.qr) return null
    try {
      /*!
       * QR Code Generator for JavaScript
       * Copyright (c) 2009 Kazuhiko Arase
       * Permission is hereby granted, free of charge, to any person obtaining a copy
       * of this software and associated documentation files (the "Software"), to deal
       * in the Software without restriction, including without limitation the rights
       * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
       * copies of the Software, and to permit persons to whom the Software is
       * furnished to do so, subject to the following conditions:
       * The above copyright notice and this permission notice shall be included in all
       * copies or substantial portions of the Software.
       * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
       * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
       * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
       * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
       * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
       * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
       * SOFTWARE.
       */
      const code = require('qrcode-generator')(0, 'M')
      code.addData(state.qr)
      code.make()
      return code.createDataURL(5, 20)
    } catch {
      return null
    }
  }, [state.phase, state.qr])
  const focus = useRef(null)
  useEffect(() => {
    if (state.phase === 'pin') focus.current?.focus()
  }, [state.phase])
  return (
    <>
      {state.phase === 'scan' &&
        (qr ? (
          <div className="wt-qr">
            <img src={qr} alt="微信扫码绑定二维码" />
            <span>用本人微信扫一扫</span>
          </div>
        ) : (
          <div role="alert">二维码无法显示，请取消本次扫码后重试。</div>
        ))}
      {state.phase === 'scanned' && <small>请在微信中确认连接，完成后会自动更新。</small>}
      {state.phase === 'pin' && (
        <form
          className="wt-pin"
          onSubmit={(e) => {
            e.preventDefault()
            if (!pin || busy) return
            change('pin', { pin, pairingId: state.pairingId })
            input('')
          }}
        >
          <label>
            手机微信校验码
            <Input
              ref={focus}
              type="password"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={10}
              value={pin}
              disabled={busy}
              onChange={(e) => input(e.target.value.replace(/\D/g, ''))}
            />
          </label>
          <Button type="submit" variant="primary" disabled={busy || !pin}>
            提交校验码
          </Button>
        </form>
      )}
      {state.pairingId && (
        <Button
          disabled={busy}
          variant="outline"
          onClick={() => change('cancel', { pairingId: state.pairingId })}
        >
          取消扫码
        </Button>
      )}
    </>
  )
}

function Settings({ state, busy, change, confirm }) {
  const [folder, choose] = useState('')
  useEffect(() => choose(''), [state.parentProjectId])
  const id = folder || state.parentProjectId
  const project = state.projects.find((p) => p.id === id)
  return (
    <details className="wt-channel-settings">
      <summary>连接设置</summary>
      <div className="wt-receiver">
        <label>
          工作台新建微信项目的存放目录
          <select
            aria-label="微信新建项目的存放目录"
            value={id}
            disabled={busy}
            onChange={(e) => choose(e.target.value)}
          >
            <ProjectOptions projects={state.projects} />
          </select>
        </label>
        {project && <small className="wt-channel-path">{project.path}</small>}
        <div className="wt-row">
          <Button size="sm" className="wt-channel-danger" disabled={busy} onClick={confirm}>
            断开微信
          </Button>
          {project && id !== state.parentProjectId && (
            <Button
              size="sm"
              variant="outline"
              disabled={busy}
              onClick={() => change('parent', { parentProjectId: id })}
            >
              保存目录
            </Button>
          )}
        </div>
      </div>
    </details>
  )
}

function WechatDialog({ tabs, api, sessionId, enabled, close, updated, visit }) {
  const [state, set] = useState(null)
  const [error, fail] = useState('')
  const [busy, lock] = useState(false)
  const [saved, onSaved] = useState(false)
  const [revision, bump] = useState(0)
  const [confirm, ask] = useState(null)
  const op = useRef(null)
  const request = useCallback(
    async (action = 'status', input = {}) => {
      if (!enabled || op.current?.writing) return
      const writing = action !== 'status'
      op.current?.ctl.abort()
      const ctl = new AbortController()
      op.current = { writing, ctl }
      if (writing) lock(true)
      try {
        const next = await wechat(
          action,
          input,
          AbortSignal.any([ctl.signal, AbortSignal.timeout(18000)]),
        )
        if (ctl.signal.aborted) return
        set(next)
        fail('')
        if (writing) updated()
      } catch (e) {
        if (!ctl.signal.aborted)
          fail(
            e.name === 'TimeoutError'
              ? '连接超时，请刷新状态后再试。'
              : e.message === 'Failed to fetch'
                ? '无法连接工作台，请刷新重试。'
                : e.message,
          )
      } finally {
        if (!ctl.signal.aborted) {
          op.current = null
          lock(false)
        }
      }
    },
    [enabled, updated],
  )
  const latest = useRef(request)
  latest.current = request
  useEffect(() => {
    if (enabled) latest.current()
    else {
      set(null)
      fail('')
      lock(false)
    }
    return () => {
      op.current?.ctl.abort()
      op.current = null
    }
  }, [enabled])
  const phase = state?.phase
  const pairing = isPairing(phase)
  useEffect(() => {
    if (!enabled || !state || busy || error) return
    const check = () => {
      if (!document.hidden && !op.current) latest.current()
    }
    const timer = setInterval(check, pairing || phase === 'connecting' ? 1250 : 4000)
    document.addEventListener('visibilitychange', check)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', check)
    }
  }, [enabled, pairing, phase, busy, error, !!state])
  const change = (key, input) => request(key, { ...input, routeVersion: state?.routeVersion })
  const [label, dot] = !enabled
    ? ['需启用工作台', 'idle']
    : error
      ? ['状态待核对', 'error']
      : states[phase] || ['正在读取', 'ongoing']
  const isBound = state?.bound && !pairing
  const usable = isBound && phase !== 'expired'
  const position = state?.target
  const refresh = () => request()
  const message = error || state?.error || (!state?.routed && state?.targetError)
  if (isBound && confirm && confirm === (state.routeVersion || 'legacy') && !error)
    return (
      <Modal
        open
        title="断开微信？"
        tone="warning"
        className="wt-modal"
        closeLabel="取消断开"
        onClose={() => ask(null)}
        description="WTT Bot 和创作工作台将同时停止收发微信消息。重新连接需要扫码。"
        footer={
          <>
            <Button variant="outline" data-modal-autofocus="" onClick={() => ask(null)}>
              取消
            </Button>
            <Button
              variant="primary"
              disabled={busy}
              onClick={() => {
                ask(null)
                change('disconnect')
              }}
            >
              确认断开
            </Button>
          </>
        }
      />
    )
  return (
    <Modal
      open
      title="第三方连接"
      closeLabel="关闭"
      className="wt-modal wt-channels"
      onClose={close}
    >
      <div className="wt-form">
        {tabs}
        <div className="wt-channel-title">
          <span className="wt-channel-icon">
            <Link size={21} />
          </span>
          <div>
            <strong>微信</strong>
            <small>本人文字私聊 · 需保持 DSH 运行</small>
          </div>
          <span className="wt-channel-phase" role="status">
            <StateDot state={dot} />
            {label}
          </span>
          {enabled && (
            <Button
              aria-label="刷新微信状态"
              title="刷新微信状态"
              size="sm"
              disabled={busy}
              onClick={() => {
                bump((n) => n + 1)
                refresh()
              }}
            >
              <Refresh size={16} />
            </Button>
          )}
        </div>
        {!enabled ? (
          <p>{unavailable}</p>
        ) : (
          <>
            {message && (
              <div role="alert">
                {message}
                {error && (
                  <Button size="sm" onClick={refresh}>
                    重试
                  </Button>
                )}
              </div>
            )}
            {state && !error && (
              <>
                {(phase === 'unbound' || phase === 'expired') && (
                  <Start {...{ state, busy, change }} />
                )}
                {pairing && <Pair key={state.pairingId} {...{ state, busy, change }} />}
                {usable &&
                  (state.routeVersion ? (
                    <ReceiverSettings
                      key={JSON.stringify([
                        state.routeVersion,
                        position?.projectId,
                        position?.canvasId,
                        revision,
                      ])}
                      {...{
                        saved,
                        onSaved,
                        api,
                        sessionId,
                        visit,
                        updated,
                        refresh,
                        routeVersion: state.routeVersion,
                        locked: busy,
                      }}
                    />
                  ) : (
                    <small>
                      当前由工作台的「小小瓦」接待。更新 WTT 创作工作台至 0.69.0 后可选择机器人或群聊。
                    </small>
                  ))}
                {position && usable && !state.routeVersion && (
                  <div className="wt-channel-location">
                    <small>微信工作位置</small>
                    <span>
                      {position.projectName} / {position.canvasTitle || '暂无画布'}
                    </span>
                  </div>
                )}
                {isBound && (
                  <Settings
                    key={'settings-' + state.routeVersion}
                    {...{ state, busy, change }}
                    confirm={() => ask(state.routeVersion || 'legacy')}
                  />
                )}
              </>
            )}
          </>
        )}
      </div>
    </Modal>
  )
}

export function ChannelDialog(props) {
  const [platform, choose] = useState('wechat')
  const [data, set] = useState(null)
  const [error, fail] = useState('')
  const [busy, lock] = useState(false)
  const request = useRef(null)
  const { api, sessionId, updated } = props
  const perform = useCallback(
    async (action = 'list', fields = {}) => {
      if (request.current?.writing) return
      request.current?.controller.abort()
      const controller = new AbortController()
      const writing = action !== 'list'
      request.current = { controller, writing }
      if (writing) lock(true)
      try {
        const next = await api('im.' + action, { sessionId, ...fields }, controller.signal)
        if (controller.signal.aborted) return
        set(next)
        fail('')
        if (writing) updated()
        return next
      } catch (e) {
        if (!controller.signal.aborted) fail(e.message || '无法读取连接状态')
      } finally {
        if (!controller.signal.aborted) {
          request.current = null
          lock(false)
        }
      }
    },
    [sessionId, api, updated],
  )
  const latest = useRef(perform)
  latest.current = perform
  useEffect(() => {
    latest.current()
    return () => {
      request.current?.controller.abort()
      request.current = null
    }
  }, [sessionId])
  const connected = data?.connections[platform]
  useEffect(() => {
    if (!connected || connected.elsewhere || busy) return
    const timer = setInterval(() => {
      if (!document.hidden && !request.current) latest.current()
    }, 2500)
    return () => clearInterval(timer)
  }, [connected, busy])
  const tabs = (
    <div className="wt-platforms" role="group" aria-label="消息平台">
      {Object.entries({ wechat: { name: '微信' }, ...platforms }).map(([id, info]) => {
        const row = data?.connections[id]
        return (
          <Button
            key={id}
            size="sm"
            variant="ghost"
            disabled={busy}
            aria-pressed={id === platform}
            onClick={() => {
              choose(id)
              fail('')
            }}
          >
            {row?.phase === 'ready' && <StateDot state={row.paired ? 'success' : 'ongoing'} />}
            {info.name}
          </Button>
        )
      })}
    </div>
  )
  if (platform === 'wechat') return <WechatDialog {...props} tabs={tabs} />
  return (
    <Modal
      open
      title="第三方连接"
      closeLabel="关闭"
      className="wt-modal wt-channels"
      onClose={props.close}
    >
      <div className="wt-form">
        {tabs}
        {error && (
          <div role="alert">
            {error}{' '}
            <Button size="sm" onClick={() => perform()}>
              刷新
            </Button>
          </div>
        )}
        {!data ? (
          !error && <span role="status">正在读取…</span>
        ) : (
          <External
            key={platform}
            {...{ platform, connected, data, busy, perform }}
            visit={props.visit}
          />
        )}
      </div>
    </Modal>
  )
}

function External({ platform, connected: row, data, busy, perform, visit }) {
  const info = platforms[platform]
  const [values, fill] = useState({})
  const [confirm, ask] = useState(null)
  const [pick, choose] = useState('')
  const selected = pick || (row ? row.bot : 'xiaowa')
  const option = data.options.find((o) => o.id === selected)
  const phase = row?.phase
  const status = row?.elsewhere
    ? '其他工作区'
    : !row
      ? '未连接'
      : phase === 'ready'
        ? row.paired
          ? '已连接'
          : '待本人配对'
        : phase === 'retrying'
          ? '正在重连'
          : phase === 'connecting'
            ? '正在连接'
            : '连接异常'
  const submit = async (action, extra = {}) => {
    const next = await perform(action, {
      platform,
      version: row?.version,
      confirmed: true,
      ...extra,
    })
    if (next) {
      choose('')
      ask(null)
      fill({})
    }
  }
  const receiver = (
    <label>
      接待对象
      <select value={option?.id || ''} disabled={busy} onChange={(e) => choose(e.target.value)}>
        {!option && (
          <option value="" disabled>
            请重新选择接待对象
          </option>
        )}
        {data.options.map((o) => (
          <option key={o.id} value={o.id}>
            {o.name}
          </option>
        ))}
      </select>
    </label>
  )
  const ready = Object.keys(info.fields).every((k) => values[k]?.trim())
  return (
    <>
      <div className="wt-channel-title">
        <span className="wt-channel-icon">
          <Link size={21} />
        </span>
        <div>
          <strong>{info.name}</strong>
          <small>文字消息 · 需保持 DSH 运行</small>
        </div>
        <span className="wt-channel-phase" role="status">
          <StateDot
            state={
              phase === 'ready' && row.paired
                ? 'success'
                : phase === 'error'
                  ? 'error'
                  : row
                    ? 'ongoing'
                    : 'idle'
            }
          />
          {status}
        </span>
      </div>
      {row?.elsewhere ? (
        <small>请在原工作区管理此平台的连接。</small>
      ) : !data.writable && !row ? (
        <div role="alert">请启用 DSH 凭据服务后重试。</div>
      ) : !row ? (
        <>
          <small>
            {info.help}{' '}
            <a href={info.url} target="_blank" rel="noreferrer">
              打开平台 ↗
            </a>
          </small>
          {Object.entries(info.fields).map(([k, label]) => (
            <label key={k}>
              {label}
              <Input
                type={publicField(k) ? 'text' : 'password'}
                autoComplete="off"
                spellCheck={false}
                maxLength={512}
                disabled={busy}
                value={values[k] || ''}
                onChange={(e) => fill({ ...values, [k]: e.target.value })}
              />
            </label>
          ))}
          {receiver}
          <div className="wt-channel-commit">
            <small>凭据保存在本机 DSH。验证后需本人配对。</small>
            <Button
              variant="primary"
              disabled={!ready || busy || !option}
              onClick={() => submit('connect', { ...option, bot: option.id, fields: values })}
            >
              {busy ? '正在验证…' : '连接' + info.name}
            </Button>
          </div>
        </>
      ) : (
        <>
          {row.error && <div role="alert">{row.error}</div>}
          {phase !== 'ready' && !row.disabled && (
            <Button disabled={busy} onClick={() => submit('retry')}>
              重新连接
            </Button>
          )}
          {row.pin && (
            <div className="wt-im-pin">
              <small>
                {row.pin.group
                  ? platform === 'qq'
                    ? 'QQ 单聊和群聊身份不同，请本人在指定群 @ 机器人并发送'
                    : '用已配对的账号在指定群 @ 机器人并发送'
                  : '本人私聊机器人，发送以下内容'}
              </small>
              <code>配对 {row.pin.code}</code>
              <small>五分钟内有效，限本人使用。</small>
            </div>
          )}
          {!row.disabled && !row.pin && !row.paired && (
            <Button disabled={busy} onClick={() => submit('pin')}>
              获取本人配对码
            </Button>
          )}
          {!row.disabled && receiver}
          {!row.disabled && option && option.id !== row.bot && (
            <Button
              disabled={busy}
              variant="primary"
              onClick={() =>
                submit('route', { kind: option.kind, bot: option.id, revision: option.revision })
              }
            >
              保存接待
            </Button>
          )}
          {!row.disabled && row.paired && (
            <div className="wt-channel-commit">
              <small>
                {row.group ? '已指定群聊，仅响应配对成员的 @ 消息。' : '默认仅本人私聊。'}
              </small>
              <Button
                disabled={busy}
                size="sm"
                onClick={() => (row.group ? ask('ungroup') : submit('pin', { group: true }))}
              >
                {row.group ? '解除群聊' : row.pin ? '更新群配对码' : '指定群聊'}
              </Button>
            </div>
          )}
          <small>总助手可在本人私聊生成预览。写入和授权请在桌面确认。群内仅文字对话。</small>
          {confirm ? (
            <div className="wt-channel-commit">
              <small>
                {confirm === 'ungroup'
                  ? '解除当前群聊？'
                  : '断开后将删除凭据和配对，保留对话记录。'}
              </small>
              <Button size="sm" disabled={busy} onClick={() => ask(null)}>
                取消
              </Button>
              <Button size="sm" disabled={busy} onClick={() => submit(confirm)}>
                确认{confirm === 'ungroup' ? '解除' : '断开'}
              </Button>
            </div>
          ) : (
            <div className="wt-channel-commit">
              <Button size="sm" variant="ghost" disabled={busy} onClick={() => ask('disconnect')}>
                断开{info.name}
              </Button>
              {!row.unavailable && (
                <Button size="sm" disabled={busy} onClick={() => visit(row.session)}>
                  打开接待会话
                </Button>
              )}
            </div>
          )}
        </>
      )}
    </>
  )
}
