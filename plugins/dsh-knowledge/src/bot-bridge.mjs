import manifest from '../package.json' with { type: 'json' }

// 资料和偏好走不同的查询。调用方只能选择一个登记过的工作区。
export function knowledgeProvider(ctx, api) {
  function requireWorkspace(id) {
    if (!id || id === '*' || !ctx.get('workspaceRegistry')?.get(id)) throw Error('请重新选择工作区')
  }
  function memoryScope(workspace, scope, botId) {
    requireWorkspace(workspace)
    if (scope === 'personal') return '*'
    if (scope === 'project') return workspace
    if (scope !== 'bot' || !/^[a-z0-9-]{1,64}$/.test(botId || '')) throw Error('请选择机器人')
    return 'wtt-bot/' + workspace + '/' + botId
  }
  async function libraries(workspace, signal) {
    requireWorkspace(workspace)
    const [local, global] = await Promise.all([workspace, '*'].map(scope => api.call({ action:'catalog', scope }, signal)))
    signal?.throwIfAborted()
    const rows = new Map()
    for (const row of [...local.libraries, ...global.libraries]) {
      rows.set(row.id, { id: row.id, name: row.name, count: row.count, enabled: !!row.enabled && !row.offline,
        origin: row.scope === '*' ? '全局' : row.shared ? '共享' : '项目' })
    }
    return [...rows.values()]
  }
  async function authorize(workspace, lib, signal) {
    const library = (await libraries(workspace, signal)).find(row => row.id === lib)
    if (!library?.enabled) throw Error('资料库未启用、已撤权或来源离线，请检查绑定')
    return library.origin === '全局' ? '*' : workspace
  }
  return {
    id: 'wtt-knowledge', version: manifest.version, api: 1, view: ['workspace', 'lib', 'path', 'hash'],
    actions: {
      libraries: { access: 'read', args: ['workspace'], returns: 'libraries' },
      search: { access: 'read', args: ['workspace','lib','query'], returns: 'citations' },
      preview: { access: 'read', args: ['workspace','lib','path','hash'], returns: 'source' },
      memories: { access: 'read', args: ['workspace','scope','botId'], returns: 'preferences' },
      remember: { access: 'confirm', args: ['workspace','botId','body'], returns: 'saved' },
      forget: { access: 'confirm', args: ['workspace','botId','id'], returns: 'removed' },
    },
    libraries,
    revision: () => api.epoch,
    async search({workspace,lib,query},signal) {
      const epoch = api.epoch
      const scope = await authorize(workspace,lib,signal)
      const { hits } = await api.call({action:'search',scope,lib,q:query}, signal)
      if (epoch !== api.epoch) throw Error('检索期间授权已变化，请重试')
      return hits.filter(row => row.lib === lib).map(({lib,library,title,path,hash,heading,body,page,first,last}) =>
        ({lib,library,title,path,hash,heading,body,page,first,last}))
    },
    async preview({workspace,lib,path,hash},signal) {
      if (!hash || !path) throw Error('需指定资料和版本')
      const epoch = api.epoch
      const scope = await authorize(workspace,lib,signal)
      const file = await api.call({ action:'preview', scope, lib, path, hash },signal)
      if (epoch !== api.epoch || file.hash !== hash) throw Error('资料或授权已变化，请重新检索')
      return file
    },
    async dialogue({workspace,botId,groupId,op,key,source,items,query},signal) {
      requireWorkspace(workspace)
      if(groupId!==undefined && (botId || !/^[a-z0-9-]{12,72}$/i.test(groupId))) throw Error('群记忆目标无效')
      const scope = groupId ? 'wtt-group/' + workspace + '/' + groupId : memoryScope(workspace,'bot',botId)
      return api.call({action:'dialogue',scope,op,key,source,items,query},signal)
    },
    async memories({workspace,scope,botId,query},signal) {
      const target = memoryScope(workspace,scope,botId)
      const { notes } = await api.call(query
        ? {action:'search', scope:target, q:query, notesOnly:true}
        : {action:'status', scope:target}, signal)
      return notes.map(({id,body,updated})=>({id,body,updated,scope}))
    },
    async remember({workspace,botId,body,id,previous}, signal) {
      return api.call({action:'remember', origin:'wtt-bot',scope:memoryScope(workspace,'bot',botId),body,id,previous},signal)
    },
    async forget({workspace,botId,id}, signal) {
      return api.call({action:'forget',scope:memoryScope(workspace,'bot',botId),id},signal)
    },
  }
}
