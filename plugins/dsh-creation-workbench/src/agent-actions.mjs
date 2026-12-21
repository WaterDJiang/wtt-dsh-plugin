// 只登记业务动作。调用目标由会话解析，模型不能传入授权或替换底层路由。
const actions = {
  projects: { risk: 'scope', label: '项目目录', args: [] },
  canvases: { risk: 'read', label: '画布目录', args: [] },
  board: { risk: 'read', label: '画布节点与修订号', args: [] },
  cards: { risk: 'read', label: '画布卡片及版本', args: [] },
  assistants: { risk: 'read', label: '项目助手', args: [] },
  read: { risk: 'read', label: '指定版本正文', args: ['nodeId', 'cardId', 'versionId', 'hash'] },
  publish: { risk: 'write', label: '新建文本成果卡', args: ['title', 'markdown'] },
  revise: { risk: 'overwrite', label: '基于原版本追加新稿', args: ['title', 'markdown', 'source'] },
  prepareDeck: { risk: 'write', label: '课件预览', args: ['template', 'title', 'pages'] },
  publishDeck: { risk: 'write', label: '交付可编辑课件', args: ['template', 'title', 'pages'] },
  'create-canvas': { risk: 'write', label: '新建画布', args: ['title'] },
  'rename-canvas': { risk: 'overwrite', label: '重命名画布', args: ['title'] },
  'save-canvas-background': {
    risk: 'overwrite',
    label: '更新画布背景',
    args: ['background', 'expectedBackground'],
  },
  'save-outline': {
    risk: 'write',
    label: '保存大纲',
    args: ['markdown', 'primary', 'sourceCardIds'],
  },
  'export-word': { risk: 'write', label: '导出Word', args: ['versionId'] },
  'prepare-course': { risk: 'write', label: '准备课程', args: [] },
  'prepare-canvas': { risk: 'write', label: '准备画布', args: ['instruction', 'selectedCardIds'] },
  'create-task': {
    risk: 'write',
    label: '新建创作任务',
    args: [
      'instruction',
      'outputType',
      'generation',
      'selectedCardIds',
      'sourceRefs',
      'selectedSkills',
      'modelSelection',
    ],
  },
  'prepare-task': { risk: 'write', label: '准备任务', args: ['taskId'] },
  'inspect-task-control': { risk: 'scope', label: '检查任务', args: ['taskId'] },
  'stop-task-control': { risk: 'overwrite', label: '停止任务', args: ['taskId', 'controlId'] },
  'raise-task-budget': {
    risk: 'permission',
    label: '提高预算',
    args: ['taskId', 'controlId', 'limits'],
  },
  'generate-media': {
    risk: 'model',
    label: '创建媒体任务',
    args: ['instruction', 'outputType', 'generation', 'selectedCardIds', 'sourceRefs', 'media'],
  },
  'resume-media': { risk: 'model', label: '恢复媒体任务', args: ['taskId'] },
  'save-checkpoint': {
    risk: 'write',
    label: '记录检查点',
    args: ['taskId', 'title', 'decisions', 'pending'],
  },
  business: { risk: 'scope', label: '项目业务记录', args: [] },
  'save-business': {
    risk: 'overwrite',
    label: '更新业务记录',
    args: [
      'stage',
      'currency',
      'revision',
      'customer',
      'nextAction',
      'waitingFor',
      'followUpDate',
      'receivable',
      'dueDate',
      'note',
    ],
  },
  'record-receipt': {
    risk: 'write',
    label: '确认已人工收款并登记',
    args: ['amount', 'currency', 'paidOn', 'note'],
  },
  'reverse-receipt': { risk: 'overwrite', label: '冲销收款记录', args: ['receiptId', 'note'] },
  'save-production-policy': {
    risk: 'permission',
    label: '修改生产预算',
    args: ['contextMode', 'maxSteps', 'maxInputTokens', 'maxOutputTokens'],
  },
  'save-task-budget': {
    risk: 'permission',
    label: '修改单任务预算',
    args: ['taskId', 'contextMode', 'maxSteps', 'maxInputTokens', 'maxOutputTokens'],
  },
  'review-output': {
    risk: 'write',
    label: '审核成果',
    args: ['cardId', 'versionId', 'state', 'note'],
  },
  'select-delivery': {
    risk: 'write',
    label: '选定交付版本',
    args: ['cardId', 'versionId', 'selected'],
  },
  'sync-deliverables': { risk: 'overwrite', label: '同步交付物', args: [] },
  'create-output-draft': {
    risk: 'write',
    label: '新建成果草稿',
    args: ['outputType', 'selectedCardIds', 'sourceRefs', 'position'],
  },
  'save-output-draft': {
    risk: 'overwrite',
    label: '保存成果草稿',
    args: ['cardId', 'instruction', 'selectedCardIds', 'sourceRefs', 'expectedRevision'],
  },
  'save-card-text': {
    risk: 'overwrite',
    label: '保存卡片正文',
    args: ['cardId', 'versionId', 'sourceHash', 'content'],
  },
  'rename-card': {
    risk: 'overwrite',
    label: '修改卡片标题',
    args: ['nodeId', 'headVersionId', 'versionId', 'sourceHash', 'title', 'expectedTitle'],
  },
  'add-material': { risk: 'write', label: '添加文本素材', args: ['title', 'content', 'position'] },
  'add-excerpt': {
    risk: 'write',
    label: '添加摘录',
    args: [
      'title',
      'annotation',
      'sourceCardId',
      'sourceHash',
      'start',
      'end',
      'quote',
      'position',
    ],
  },
  'snapshot-whiteboard': { risk: 'write', label: '保存白板快照', args: ['title'] },
  'material-version': { risk: 'scope', label: '查看素材版本', args: ['materialId', 'versionId'] },
  'material-restore-project-file': {
    risk: 'write',
    label: '恢复项目素材',
    args: ['materialId', 'versionId'],
  },
  'save-canvas': {
    risk: 'overwrite',
    label: '保存画布布局',
    args: [
      'expectedRevision',
      'positions',
      'edges',
      'groups',
      'viewport',
      'elements',
      'sizes',
      'layoutToken',
    ],
  },
  'save-canvas-viewport': {
    risk: 'overwrite',
    label: '调整画布视口',
    args: ['expectedRevision', 'viewport'],
  },
  'canvas-recycle-plan': { risk: 'write', label: '预览移除卡片', args: ['selections'] },
  'canvas-recycle-remove': { risk: 'delete', label: '移入回收站', args: ['planId', 'deleteFiles'] },
  'canvas-recycle-restore': { risk: 'write', label: '还原回收站', args: ['entryId'] },
  'project-file-create': {
    risk: 'write',
    label: '新建项目文件',
    args: ['parent', 'name', 'kind', 'content'],
  },
  'project-file-reference': {
    risk: 'write',
    label: '引用项目文件',
    args: ['path', 'hash', 'position', 'useCurrentFile'],
  },
  'project-file-reference-batch': { risk: 'write', label: '批量引用项目文件', args: ['files'] },
  'project-file-delete-plan': { risk: 'write', label: '预览移除项目文件', args: ['path'] },
  'project-file-delete': { risk: 'delete', label: '移除项目文件', args: ['planId'] },
  'project-file-organize-plan': {
    risk: 'write',
    label: '预览整理项目文件',
    args: ['mode', 'sources', 'target', 'name', 'conflict'],
  },
  'project-file-organize': {
    risk: 'overwrite',
    label: '整理项目文件',
    args: ['mode', 'sources', 'target', 'name', 'conflict'],
  },
  'project-file-undo': { risk: 'overwrite', label: '撤销文件整理', args: ['priorId'] },
  'project-file-recover': { risk: 'write', label: '恢复文件整理', args: ['id'] },
  'document-open': {
    risk: 'write',
    label: '打开文稿草稿',
    args: ['cardId', 'versionId', 'sourceRef', 'hash', 'fileHash'],
  },
  'document-save-draft': {
    risk: 'overwrite',
    label: '保存文稿草稿',
    args: ['draftId', 'revision', 'patch'],
  },
  'document-preview': { risk: 'write', label: '生成文稿预览', args: ['draftId', 'revision'] },
  'document-save-version': {
    risk: 'write',
    label: '保存文稿新版本',
    args: ['draftId', 'revision'],
  },
  'document-create-rewrite': {
    risk: 'write',
    label: '创建文稿改写任务',
    args: ['draftId', 'revision', 'selection', 'instruction'],
  },
  'ppt-open': {
    risk: 'write',
    label: '打开课件草稿',
    args: ['cardId', 'versionId', 'artifactId', 'hash', 'outcome', 'svgSourceId'],
  },
  'ppt-save-draft': {
    risk: 'overwrite',
    label: '保存课件草稿',
    args: ['draftId', 'revision', 'pages'],
  },
  'ppt-preview': { risk: 'write', label: '预览课件草稿', args: ['draftId', 'revision'] },
  'ppt-save-version': { risk: 'write', label: '保存课件版本', args: ['draftId', 'revision'] },
  'ppt-create-ai': {
    risk: 'model',
    label: '创建课件编辑任务',
    args: ['draftId', 'revision', 'slideId', 'elementIds', 'instruction', 'modelSelection'],
  },
  'ppt-confirm': { risk: 'overwrite', label: '确认课件编辑', args: ['taskId', 'proposalId'] },
  'ppt-discard': { risk: 'delete', label: '丢弃课件草稿', args: ['taskId', 'proposalId'] },
  'ppt-svg-discover': {
    risk: 'scope',
    label: '查找SVG源文件',
    args: ['cardId', 'versionId', 'artifactId', 'hash', 'outcome'],
  },
  'ppt-open-svg': { risk: 'write', label: '打开SVG源文件', args: ['scope', 'candidateId'] },
  'svg-editor-open': { risk: 'write', label: '打开矢量编辑器', args: ['scope', 'candidateId'] },
  'svg-editor-state': { risk: 'scope', label: '读取矢量编辑状态', args: ['draftId'] },
  'svg-editor-text': {
    risk: 'overwrite',
    label: '修改矢量文字',
    args: ['draftId', 'revision', 'pages'],
  },
  'svg-editor-task': {
    risk: 'model',
    label: '创建矢量编辑任务',
    args: [
      'draftId',
      'revision',
      'pageId',
      'elementId',
      'objects',
      'range',
      'instruction',
      'referenceIds',
      'modelSelection',
    ],
  },
  'svg-editor-apply': {
    risk: 'overwrite',
    label: '应用矢量修改',
    args: ['draftId', 'revision', 'proposalId'],
  },
  'svg-editor-undo': { risk: 'overwrite', label: '撤销矢量修改', args: ['draftId', 'revision'] },
  'svg-editor-discard': { risk: 'delete', label: '丢弃矢量草稿', args: ['draftId', 'proposalId'] },
  'svg-editor-save': { risk: 'write', label: '保存矢量版本', args: ['draftId', 'revision'] },
  'slides-status': { risk: 'scope', label: '幻灯片状态', args: ['slideProjectId'] },
  'slides-prepare-publish': { risk: 'write', label: '准备发布幻灯片', args: ['slideProjectId'] },
  'slides-publish': { risk: 'external', label: '发布幻灯片', args: ['slideProjectId', 'intentId'] },
  'slides-retry-comments': { risk: 'external', label: '重试幻灯片批注', args: ['slideProjectId'] },
}

import { randomUUID } from 'node:crypto'
export function canvasActions(projects, provider, handle) {
  return {
    actions,
    async invoke(action, data, target, signal, verify) {
      if (!Object.hasOwn(actions, action)) throw Error('创作操作不可用')
      if (action === 'projects') return provider.projects().map(({ id, name }) => ({ id, name }))
      const { projectId, canvasId } = target
      if (!projectId) throw Error('请先选择项目')
      if (action === 'canvases') return provider.canvases(projectId)
      if (action !== 'create-canvas') provider.check(target)
      if (action === 'assistants')
        return provider.assistants(target).assistants.map(({ id, name }) => ({ id, name }))
      if (action === 'cards') return provider.cards(target)
      if (action === 'read') return provider.read({ ...data, projectId, canvasId }, signal)
      const operationId = randomUUID()
      if (action === 'board') {
        const board = projects.get(projectId).canvas.getBoard(canvasId)
        return {
          revision: board.revision,
          nodes: board.nodes.map(({ id, title, sourceHash, sourceRef, outputCard }) => ({
            id,
            title,
            sourceHash,
            sourceRef,
            cardId: outputCard?.id,
            headVersionId: outputCard?.latestVersionId,
          })),
        }
      }
      if (['publish', 'revise', 'prepareDeck', 'publishDeck'].includes(action)) {
        const { title, markdown, template, pages } = data
        const draft = ['publish', 'revise'].includes(action)
          ? { kind: 'writer', title, markdown }
          : { kind: 'lesson', title, template, pages, editable: true }
        const request = { target, operationId, draft }
        if (action === 'revise') {
          if (!data.source?.versionId) throw Error('需指定原卡片和版本')
          request.source = { ...data.source, projectId, canvasId }
          request.revise = true
        }
        return action === 'prepareDeck'
          ? provider.prepareDeck(request, signal)
          : provider.publish(request, verify, signal)
      }
      const service = projects.get(projectId)
      if (action === 'canvas-recycle-remove' || action === 'canvas-recycle-restore') {
        const row = service.recycle.entry(data.planId || data.entryId)
        if (row.plan.kind === 'project-files' || row.plan.requirementId !== canvasId)
          throw Error('回收项不在当前画布')
      }
      // 复用工作台本地分发，不开放 URL、宿主会话、应用启动或凭据设置。
      const url = new URL('http://localhost/api/wtt-creation-workbench')
      url.searchParams.set('projectId', projectId)
      if (action === 'business') return service.assets.business(canvasId)
      const params = { ...data, requirementId: canvasId }
      if (action === 'record-receipt' || action === 'reverse-receipt') {
        await verify()
        params.confirmed = true
      }
      if (action !== 'ppt-open' && action !== 'ppt-svg-discover') params.operationId = operationId
      if (action === 'rename-canvas' || action === 'save-canvas-background')
        params.canvasId = canvasId
      if (action === 'project-file-undo') params.operationId = data.priorId
      if (action.startsWith('slides-')) params.projectId = data.slideProjectId
      if (action === 'ppt-open-svg' || action === 'svg-editor-open')
        params.scope = { ...data.scope, requirementId: canvasId }
      if (action === 'stop-task-control' || action === 'raise-task-budget')
        params.token = data.controlId
      if (action === 'create-task' || action === 'generate-media' || action === 'prepare-canvas')
        params.selectedCardIds ??= []
      if (
        action === 'export-word' &&
        service.store.getVersion(data.versionId)?.requirementId !== canvasId
      )
        throw Error('大纲版本不在当前画布')
      if (data.taskId && service.tasks.get(data.taskId)?.requirementId !== canvasId)
        throw Error('任务不在当前画布')
      const body = JSON.stringify({ action, data: params })
      const response = await handle(new Request(url, { method: 'POST', body, signal }))
      const value = await response.json()
      if (!response.ok) throw Error(value.error || '工作台操作失败')
      if (action === 'inspect-task-control')
        return { ...value, controlId: value.token, token: undefined }
      return value
    },
  }
}
