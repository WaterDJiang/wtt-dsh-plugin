import React, { useState, useEffect } from 'react'
import { Block, Select, Btn, Field, ErrorText, useLoad } from './task-common.jsx'
import { projectLabel } from './wechat.mjs'

export function WorkbenchTask({ data, initial, local, call, jump, onNew, perform, busy }) {
  const { projects, binding, capabilities, nonce } = data
  const service = capabilities.find((c) => c.key === 'canvas')
  const enabled = service?.view?.includes('assistantDraft')
  const target =
    local.workbench?.spaceRevision === (binding.spaceRevision || 0)
      ? local.workbench
      : binding.canvas
  const [selected, choose] = useState(
    target?.projectId || binding.projectId || (projects.length === 1 ? projects[0].id : ''),
  )
  const [canvas, pick] = useState(target?.canvasId || '')
  const [goal, edit] = useState(local.workbench?.goal || initial.goal || '')
  const [incoming, offer] = useState(initial.goal && goal !== initial.goal ? initial.goal : null)
  const projectId = projects.find((p) => p.id === selected)?.id
  const { value: boards, error } = useLoad(
    enabled && projectId && [projectId, nonce].join('/'),
    () => call('canvases', { projectId }),
  )
  const canvasId =
    boards?.find((c) => c.id === canvas)?.id ||
    (!canvas && boards?.length === 1 ? boards[0].id : '')
  useEffect(() => {
    local.workbench = {
      projectId: selected,
      canvasId: canvas,
      goal,
      spaceRevision: binding.spaceRevision || 0,
    }
  }, [local, selected, canvas, goal])
  function transfer() {
    if (!projectId || !canvasId || !enabled || busy) return
    jump('wtt-creation-workbench', { projectId, canvasId, assistantDraft: goal.trim() })
    local.workbench = { projectId, canvasId, goal, spaceRevision: binding.spaceRevision || 0 }
  }
  return (
    <Block
      title="交给工作台"
      action={
        <Btn quiet run={() => onNew({})}>
          返回任务
        </Btn>
      }
    >
      {!enabled ? (
        <ErrorText>请启用 WTT 创作工作台 0.69.0 或更高版本。</ErrorText>
      ) : (
        <>
          <Select
            label="创作项目"
            empty={projects.length ? '选择项目' : '暂无项目'}
            items={projects.map((p) => [p.id, projectLabel(projects, p)])}
            value={projectId}
            on={(id) => {
              choose(id)
              pick('')
            }}
          />
          <Select
            label="画布"
            disabled={!boards?.length}
            empty={
              !projectId
                ? '请先选项目'
                : boards?.length
                  ? '选择画布'
                  : boards
                    ? '暂无画布'
                    : error
                      ? '读取失败'
                      : '正在读取…'
            }
            items={boards?.map((c) => [c.id, c.title]) || []}
            value={canvasId}
            on={pick}
          />
          <ErrorText>{error}</ErrorText>
          <Field label="任务要求">
            <textarea
              value={goal}
              maxLength={2000}
              rows={4}
              placeholder="如，设计一张课程海报"
              onChange={(e) => edit(e.target.value)}
            />
          </Field>
          {incoming && (
            <div className="wb-row">
              <small>已保留原草稿</small>
              <Btn
                run={() => {
                  edit(incoming)
                  offer(null)
                }}
              >
                改用刚才的要求
              </Btn>
            </div>
          )}
          <small>带入画布的小瓦对话，确认发送后再执行。</small>
          <div className="wb-row">
            <Btn primary disabled={busy || !canvasId} run={() => perform(transfer)}>
              在画布中继续
            </Btn>
            <Btn quiet run={() => jump('wtt-creation-workbench')}>
              打开工作台
            </Btn>
          </div>
        </>
      )}
    </Block>
  )
}
