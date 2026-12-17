import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  Button,
  Input,
  Modal,
  StateDot,
  IconRefreshOutlineRegular as Refresh,
  IconLinkOutlineRegular as Link,
} from '@deepseek-ai/dsh-client-ui-primitives'
import { isPairing, pickProject, projectLabel, states, unavailable, wechat } from './wechat.mjs'
import { ReceiverSettings } from './receiver-settings.jsx'

function ProjectOptions({ projects }) {
  return projects.map((p) => (
    <option key={p.id} value={p.id}>
      {projectLabel(projects, p)}
    </option>
  ))
}

function Start({ api, sessionId, state, busy, change }) {
  const [chosen, pick] = useState('')
  const [list, set] = useState(null)
  const [canvas, select] = useState('')
  const [error, fail] = useState('')
  const [attempt, reload] = useState(0)
  const projectId = pickProject(state.projects, chosen, state.parentProjectId)
  useEffect(() => {
    if (!projectId) return
    const ctl = new AbortController()
    set(null)
    fail('')
    api('canvases', { sessionId, projectId }, ctl.signal)
      .then((rows) => {
        if (!ctl.signal.aborted) {
          const preferred = rows.find((c) => c.id === state.target?.canvasId)
          select(preferred?.id || rows[0]?.id || '')
          set({ projectId, rows })
        }
      })
      .catch((e) => {
        if (!ctl.signal.aborted) fail(e.message)
      })
    return () => ctl.abort()
  }, [projectId, sessionId, api, attempt, state.target?.canvasId])
  const boards = list?.projectId === projectId ? list.rows : null
  const expired = state.phase === 'expired'
  return (
    <>
      <div className="wt-channel-pair">
        <label>
          起始项目
          <select
            aria-label="起始项目"
            value={projectId}
            disabled={busy || !state.projects.length}
            onChange={(e) => pick(e.target.value)}
          >
            {!projectId && (
              <option value="" disabled>
                请选择项目
              </option>
            )}
            <ProjectOptions projects={state.projects} />
          </select>
        </label>
        <label>
          起始画布
          <select
            aria-label="起始画布"
            value={canvas}
            disabled={busy || !boards?.length}
            onChange={(e) => select(e.target.value)}
          >
            {boards?.length ? (
              boards.map((c) => (
                <option value={c.id} key={c.id}>
                  {c.title}
                </option>
              ))
            ) : (
              <option value="">
                {!projectId ? '请先选项目' : boards ? '暂无画布' : error ? '读取失败' : '正在读取…'}
              </option>
            )}
          </select>
        </label>
      </div>
      {!state.projects.length && <div role="alert">请先在创作工作台登记项目。</div>}
      {error && (
        <div role="alert">
          {error}{' '}
          <Button size="sm" onClick={() => reload((n) => n + 1)}>
            重试
          </Button>
        </div>
      )}
      <small>
        {expired
          ? '同一账号续连会沿用原有接待设置。'
          : '默认由工作台小瓦接待。扫码后可切换到总助手、机器人或群聊。'}
      </small>
      <Button
        variant="primary"
        className="wt-channel-connect"
        disabled={busy || !projectId || !boards}
        onClick={() =>
          change(expired ? 'pair' : 'connect', { projectId, canvasId: canvas || undefined })
        }
      >
        {busy ? '正在获取二维码…' : expired ? '重新扫码' : '连接微信'}
      </Button>
    </>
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
          微信新建项目的存放目录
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

export function ChannelDialog({ api, sessionId, enabled, close, updated, visit }) {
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
  const message = error || state?.error || state?.targetError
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
                  <Start {...{ api, sessionId, state, busy, change }} />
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
                        projects: state.projects,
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
                      当前由工作台小瓦接待。更新 WTT 创作工作台至 0.69.0 后可选择机器人或群聊。
                    </small>
                  ))}
                {position && (pairing || (usable && !state.routeVersion)) && (
                  <div className="wt-channel-location">
                    <small>{pairing ? '起始位置' : '微信工作位置'}</small>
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
