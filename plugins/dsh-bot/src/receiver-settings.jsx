import React, { useEffect, useRef, useState } from 'react'
import { useLoad } from './task-common.jsx'
import { projectLabel } from './wechat.mjs'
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
  projects,
  saved,
  onSaved,
}) {
  const [state, set] = useState(null)
  const [error, fail] = useState('')
  const [saving, lock] = useState(false)
  const [pick, choose] = useState('')
  const [course, assign] = useState('')
  const [move, change] = useState(null)
  const done = onSaved
  const [version, retry] = useState(0)
  const active = useRef(null)
  function fill(result) {
    set(result)
    choose(keyOf(result.selected))
    assign(result.course?.id || '')
    change(null)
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
  const selectedCourse = state?.courses.find((c) => c.id === course)
  const isChief = item?.kind === 'chief'
  const position = state?.position
  const projectId = move?.projectId || position?.projectId
  const { value: boards, error: readError } = useLoad(
    isChief && projectId && [projectId, version].join('/'),
    () => api('canvases', { sessionId, projectId }),
  )
  const boardId = move
    ? move.canvasId || (boards?.length === 1 ? boards[0].id : '')
    : position?.canvasId
  const moving =
    isChief && !!move && (projectId !== position?.projectId || boardId !== position?.canvasId)
  const changed =
    !!item &&
    (keyOf(state.selected) !== pick || (isChief && course !== (state.course?.id || '')) || moving)
  function location(projectId, canvasId) {
    done(false)
    fail('')
    change({ projectId, canvasId })
  }
  const busy = locked || saving
  const mismatch =
    isChief &&
    (state?.moved ||
      (course && selectedCourse?.epoch !== state.course?.epoch && course === state.course?.id))
  async function save() {
    if (busy || !item || (!changed && !mismatch)) return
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
          ...(isChief
            ? {
                projectId: position?.projectId,
                canvasId: position?.canvasId,
                ...(moving ? { move: { projectId, canvasId: boardId } } : {}),
                bindingRevision: state.bindingRevision,
                course: selectedCourse || null,
              }
            : {}),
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
      {isChief && (
        <>
          <div className="wt-channel-pair">
            <label>
              工作项目
              <select
                aria-label="工作项目"
                value={projectId || ''}
                disabled={busy}
                onChange={(e) => location(e.target.value, '')}
              >
                {!projectId && (
                  <option value="" disabled>
                    选择项目
                  </option>
                )}
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {projectLabel(projects, p)}
                  </option>
                ))}
              </select>
            </label>
            <label>
              工作画布
              <select
                aria-label="工作画布"
                value={boardId || ''}
                disabled={busy || !boards?.length}
                onChange={(e) => location(projectId, e.target.value)}
              >
                {!boardId && (
                  <option disabled value="">
                    {!projectId
                      ? '请先选项目'
                      : readError
                        ? '读取失败'
                        : boards?.length
                          ? '选择画布'
                          : boards
                            ? '暂无画布'
                            : '正在读取…'}
                  </option>
                )}
                {boards?.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>
            </label>
          </div>
          {readError && <div role="alert">{readError}</div>}
          {boards?.length === 0 && (
            <small>项目暂无画布，可先用总助手对话，创建画布后再安排创作。</small>
          )}
          <label>
            出题目标
            <select
              aria-label="出题目标"
              disabled={busy || !!state.courseError}
              value={course}
              onChange={(e) => {
                assign(e.target.value)
                done(false)
                fail('')
              }}
            >
              <option value="">暂不连接题库项目</option>
              {course && !selectedCourse && (
                <option value={course} disabled>
                  原项目不可用
                </option>
              )}
              {state.courses.map((c) => (
                <option value={c.id} key={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          {state.courseError && <div role="alert">{state.courseError}</div>}
          <small>小瓦可调度创作、行情、资料和题库。写入前在微信或桌面确认。</small>
          {mismatch && <small role="alert">目标已变化，请核对后重新保存。</small>}
        </>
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
      {changed || mismatch ? (
        <div className="wt-channel-commit">
          <small>
            后续消息进入「{item?.kind === 'chief' ? '小瓦 · 微信' : item?.name}
            」，普通回复发回本人微信。
          </small>
          <Button
            variant="primary"
            disabled={
              busy ||
              !item ||
              !!(isChief && course && !selectedCourse) ||
              (moving && !boards?.some((c) => c.id === boardId))
            }
            onClick={save}
          >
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
