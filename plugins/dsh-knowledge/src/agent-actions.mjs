// 只登记业务动作。调用目标由会话解析，模型不能传入授权或替换底层路由。
const actions = {
  libraries: { risk: 'read', label: '可用资料库', args: [] },
  list: { risk: 'read', label: '资料目录', args: ['lib'] },
  search: { risk: 'read', label: '检索原文', args: ['lib', 'query'] },
  preview: { risk: 'read', label: '核对来源', args: ['lib', 'path', 'hash'] },
  memories: { risk: 'read', label: '本机器人记忆', args: ['query'] },
  remember: { risk: 'overwrite', label: '新增或修订记忆', args: ['body', 'id', 'previous'] },
  forget: { risk: 'delete', label: '忘记指定记忆', args: ['id'] },
  create: { risk: 'write', label: '新建本项目资料库', args: ['name'] },
  sync: { risk: 'write', label: '同步资料库', args: ['lib'] },
  upload: { risk: 'write', label: '添加文本资料', args: ['lib', 'filename', 'text'] },
  enabled: { risk: 'permission', label: '调整资料库启用状态', args: ['lib', 'enabled'] },
  share: { risk: 'permission', label: '更改项目共享', args: ['lib', 'target', 'enabled'] },
  forgetFile: { risk: 'delete', label: '移除指定资料', args: ['lib', 'doc', 'hash'] },
  remove: { risk: 'delete', label: '移除项目资料库', args: ['lib'] },
}

export function knowledgeActions(ctx, api, provider) {
  return {
    actions,
    async invoke(action, data, target, signal) {
      if (!Object.hasOwn(actions, action)) throw Error('知识库操作不可用')
      const { workspace, botId, ids } = target
      if (!workspace || workspace === '*' || !ctx.get('workspaceRegistry')?.get(workspace))
        throw Error('工作区不可用')
      if (['memories', 'remember', 'forget'].includes(action)) {
        if (!botId) throw Error('仅在机器人本人私聊管理记忆')
        return provider[action]({ ...data, workspace, botId, scope: 'bot' }, signal)
      }
      const libs = await provider.libraries(workspace, signal)
      if (action === 'libraries') return libs.filter((l) => target.all || ids.includes(l.id))
      if (action === 'create')
        return api.call({ action, scope: workspace, name: data.name }, signal)
      const library = libs.find((l) => l.id === data.lib)
      if (!library || !ids.includes(library.id)) throw Error('请先在当前工作区绑定资料库')
      if (action === 'preview' || action === 'search')
        return provider[action]({ ...data, workspace }, signal)
      if (action === 'list') {
        if (!library.enabled) throw Error('资料库已停用')
        return api.call(
          { action, lib: data.lib, scope: library.origin === '全局' ? '*' : workspace },
          signal,
        )
      }
      if (library.origin !== '项目') throw Error('仅允许管理当前项目拥有的资料库')
      if (action === 'share' && !ctx.get('workspaceRegistry')?.get(data.target))
        throw Error('共享目标不可用')
      if (action === 'upload')
        return api.call(
          {
            action,
            scope: workspace,
            lib: data.lib,
            filename: data.filename,
            content: Buffer.from(data.text, 'utf8').toString('base64'),
          },
          signal,
        )
      return api.call({ ...data, action, scope: workspace }, signal)
    },
  }
}
