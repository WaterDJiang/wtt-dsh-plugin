import { createHash } from 'node:crypto'

// 日志只存动作和计数。正文、参考材料和工具回执仅活在这次执行的上下文中。
export function round(job, action) {
  const state = (job.execution ??= { steps: [], repairs: {} })
  if (state.steps.length >= 8) throw Error('本项已达 8 轮上限，未重复执行。请查看执行过程及缺项')
  state.steps.push(action)
  return state.steps.length
}
export function repair(job, issue, body, role = '成品') {
  const state = job.execution
  const key =
    role +
    '·' +
    (issue.startsWith('修改要求未落实') ? '指定条目修改' : issue.replace(/\d+/g, '#').slice(0, 32))
  const hash = createHash('sha256')
    .update(JSON.stringify([issue, body]))
    .digest('hex')
  if (state.last === hash || (state.repairs[key] || 0) >= 2) return false
  state.repairs[key] = (state.repairs[key] || 0) + 1
  state.last = hash
  return true
}

export function toolsFor(job, skills, plugins, profile, signal, check) {
  if (
    job.channel ||
    job.platform ||
    job.team?.guest ||
    !job.delegation ||
    job.route?.provider !== 'local'
  )
    return
  const refs = skills?.references || []
  const reads = {}
  // 只为明确要求读取已有插件内容的工作提供受限操作，结果不得扩展后续权限。
  if (plugins && !job.privateContext && job.team?.roomRevision == null && !job.groupOwner) {
    const allowed = { canvas: ['cards', 'canvases'], exam: ['state'], stock: ['quote', 'bars'] }
    const catalog = plugins.catalog()
    for (const [plugin, match] of Object.entries({
      canvas: /根据.*画布|读取.*画布|参考.*画布/,
      exam: /根据.*题库|读取.*题库/,
      stock: /根据.*行情|读取.*行情/,
    })) {
      if (!match.test(job.goal)) continue
      for (const name of allowed[plugin])
        if (catalog[plugin]?.includes(name)) (reads[plugin] ??= []).push(name)
    }
  }
  if (!refs.length && !Object.keys(reads).length) return
  const seen = new Set()
  return {
    menu: {
      references: refs.map(({ skill, relative }, i) => ({ id: i + 1, skill, relative })),
      reads,
    },
    async run(request) {
      signal.throwIfAborted()
      if (!request || typeof request !== 'object') throw Error('无效的读取请求')
      const sig = JSON.stringify(request)
      if (seen.has(sig) || seen.size >= 3) throw Error('停止重复读取，请核对技能和输入')
      seen.add(sig)
      check()
      let result, label
      if (Number.isSafeInteger(request.reference) && refs[request.reference - 1]) {
        const ref = refs[request.reference - 1]
        result = await ref.read().catch(() => {
          signal.throwIfAborted()
          throw Error('技能参考资料不可用，未交付')
        })
        label = '已读参考 · ' + ref.skill + ' / ' + ref.relative
      } else {
        const { plugin, action } = request
        if (!Object.hasOwn(reads, plugin) || !reads[plugin].includes(action))
          throw Error('超出本次只读范围，未调用插件')
        result = await plugins.run(
          {
            workspace: job.workspace,
            session: job.sessionId,
            bot: profile,
            signal,
            check,
            readOnly: true,
          },
          request,
        )
        if (JSON.stringify(result).length > 16000) throw Error('插件结果过长，请缩小资料范围')
        label = '已读取 · ' + plugin + ' / ' + action
      }
      signal.throwIfAborted()
      check()
      return { label, result }
    },
  }
}
