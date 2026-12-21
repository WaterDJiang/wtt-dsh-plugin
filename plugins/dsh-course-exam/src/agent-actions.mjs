// 只登记业务动作。调用目标由会话解析，模型不能传入授权或替换底层路由。
const actions = {
  list: { risk: 'scope', label: '项目目录', args: [] },
  models: { risk: 'read', label: '命题模型', args: [] },
  create: { risk: 'write', label: '新建题库', args: ['name'] },
  demo: { risk: 'write', label: '示例题库', args: [] },
  renameProject: { risk: 'overwrite', label: '重命名题库', args: ['name'] },
  deleteProject: { risk: 'delete', label: '删除项目', args: ['name', 'mode'] },
  restoreProject: { risk: 'write', label: '恢复归档', args: ['archivedId'] },
  state: { risk: 'read', label: '课程资料与练习进度', args: [] },
  saveProfile: { risk: 'overwrite', label: '保存学习档案', args: ['tier', 'note'] },
  generateMap: { risk: 'model', label: '生成知识图谱', args: ['force', 'selection'] },
  dialogue: {
    risk: 'model',
    label: '答题对话',
    args: ['after', 'message', 'q', 'round', 'selection'],
  },
  followUp: {
    risk: 'model',
    label: '逐题追问',
    args: ['after', 'message', 'q', 'round', 'selection'],
  },
  explainTopic: {
    risk: 'model',
    label: '讲解知识点',
    args: ['force', 'note', 'questionId', 'selection', 'sourceKeys', 'tier', 'topic'],
  },
  projectFiles: { risk: 'scope', label: '查看其他课程资料', args: ['from'] },
  copyFiles: { risk: 'write', label: '复制课程资料', args: ['from', 'versions'] },
  reusePaper: {
    risk: 'model',
    label: '复用试卷',
    args: ['counts', 'ids', 'mode', 'paper', 'selection', 'title'],
  },
  import: { risk: 'write', label: '导入材料', args: ['base64', 'name', 'role'] },
  recognizeImage: { risk: 'model', label: '识别图片', args: ['id', 'version'] },
  original: { risk: 'read', label: '查看原件', args: ['id'] },
  revise: { risk: 'overwrite', label: '修订材料', args: ['id', 'markdown', 'version'] },
  source: { risk: 'read', label: '定位原文', args: ['full', 'index', 'version'] },
  fillBank: {
    risk: 'model',
    label: '扩充题库',
    args: ['target', 'sampleVersion', 'counts', 'selection'],
  },
  bankVariant: { risk: 'model', label: '题目变式', args: ['q', 'selection', 'type'] },
  drawBank: { risk: 'write', label: '抽卷', args: ['counts', 'startNow'] },
  generate: { risk: 'model', label: '生成试卷', args: ['config', 'counts', 'selection', 'title'] },
  replace: { risk: 'model', label: '替换试题', args: ['paper', 'q', 'selection'] },
  start: { risk: 'write', label: '开始练习', args: ['paper'] },
  retry: { risk: 'write', label: '错题重练', args: ['paper'] },
  strengthen: { risk: 'model', label: '专项强化', args: ['paper', 'selection', 'topic'] },
  toggleBookmark: { risk: 'overwrite', label: '切换收藏', args: ['q'] },
  dueReview: { risk: 'write', label: '到期复习', args: [] },
  bookmarkRetry: { risk: 'write', label: '收藏重练', args: [] },
  submit: { risk: 'write', label: '提交作答', args: ['checks', 'q', 'round', 'value'] },
  self: { risk: 'write', label: '自评', args: ['checks', 'q', 'round', 'value'] },
}

export function examActions(store) {
  return {
    actions,
    async invoke(action, data, target, signal) {
      if (!Object.hasOwn(actions, action)) throw Error('题库操作不可用')
      if (action === 'restoreProject')
        return store.dispatch({ action, course: data.archivedId }, signal)
      if (['list', 'models', 'create', 'demo'].includes(action))
        return store.dispatch({ ...data, action }, signal)
      const { id } = store.bot.check(target)
      return store.dispatch({ ...data, action, course: id, archived: false }, signal)
    },
  }
}
