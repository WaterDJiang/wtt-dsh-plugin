import { randomUUID } from 'node:crypto'
import { groupScope, changesOriginal } from './group-work.mjs'
import { planTurn } from './team-routing.mjs'
import { forTask, taskKinds } from './profiles.mjs'

// 每个群只保留一份短期选择。客户端只回传选中的节点 ID，无权指定项目或文件路径。
export function canvasApprovals({ db, services, settings, current, start }) {
  const pending = new Map()
  const expired = () => Error('本次授权已失效，请重新核对画布')
  const lookup = (session, workspace, seq) => {
    const { room, roster, row, origin, scope } = current(session, workspace, seq)
    const binding = settings.binding(session)
    if (binding.readOnly) throw Error('当前为仅预览，请在下方更改本次会话权限')
    const api = services.get('canvas', 'cards')
    const projectId = binding.projectId
    if (!projectId) throw Error('请先在下方选择工作区和画布')
    const boards = binding.canvas ? [binding.canvas] : api.canvases(projectId)
    if (boards.length !== 1) throw Error('请先在下方指定一张工作画布')
    const target = api.check({ projectId, canvasId: binding.canvas?.canvasId || boards[0].id })
    const project = api.projects().find((item) => item.id === projectId)
    if (!project || target.projectId !== projectId) throw expired()
    const writers = roster.filter(
      (b) =>
        room.members.includes(b.id) &&
        b.enabled &&
        taskKinds(b).includes('writer') &&
        forTask(b, 'writer').rights.includes('write'),
    )
    if (!writers.length) throw Error('群内没有可写入的创作成员，请先检查机器人权限')
    const cards = api
      .cards(target)
      .filter((c) => c.type === 'text' && !c.cardId.startsWith('legacy:'))
      .map((c) => ({
        nodeId: c.nodeId,
        cardId: c.cardId,
        title: c.title,
        versionId: c.headVersionId,
        number: c.versions.find((v) => v.versionId === c.headVersionId)?.number,
      }))
    const stamp = JSON.stringify([workspace, scope, target, project.name, row.turn, seq])
    return { room, roster, row, origin, target, project: project.name, writers, cards, stamp, api }
  }
  function validate(ticket, removed = false) {
    if (pending.get(ticket.session) !== ticket || ticket.until < Date.now()) throw expired()
    const now = lookup(ticket.session, ticket.workspace, ticket.seq)
    if (now.stamp !== ticket.stamp) throw expired()
    for (const card of ticket.selected || []) {
      const item = now.cards.find((c) => c.nodeId === card.nodeId || c.cardId === card.cardId)
      if (removed ? item : JSON.stringify(item) !== JSON.stringify(card))
        throw Error(removed ? '尚未核实旧卡移除，请先检查画布' : '旧卡或版本已变化，请重新选择')
    }
    return now
  }
  function generation(ticket, now) {
    const { room, roster, target } = now
    const text = '@' + ticket.writer.name + ' ' + ticket.goal
    const plan = planTurn(room, roster, text, false)
    const input = { sessionId: ticket.session, turn: ticket.id, text, signature: plan.signature }
    const { work } = groupScope(room, roster, plan, null, settings, services, input)
    if (
      work?.kind !== 'writer' ||
      work.guest ||
      work.lead?.id !== ticket.writer.id ||
      work.chain?.questions != null ||
      (work.canvas && work.canvas.canvasId !== target.canvasId)
    )
      throw Error('请写明单独的新稿要求，例如“按之前的主题重新生成 10 条短剧剧本，交到画布”')
    if (work.project && !now.api.delegate) throw Error('请先更新工作台的创作委托能力')
    return input
  }
  async function run(p, workspace, signal) {
    const session = p.sessionId
    const ticket = pending.get(session)
    if (p.action === 'team.canvasOpen') {
      if (ticket?.busy && ticket.until > Date.now()) throw Error('上次授权正在执行，请稍后核对画布')
      for (const [key, item] of pending) if (item.until < Date.now()) pending.delete(key)
      const { stamp, target, project, writers, cards, origin } = lookup(session, workspace, p.seq)
      const id = randomUUID()
      pending.set(session, {
        session,
        workspace,
        seq: p.seq,
        id,
        target,
        stamp,
        cards,
        until: Date.now() + 300000,
      })
      return {
        id,
        target,
        project,
        cards,
        writers: writers.map(({ id, name }) => ({ id, name })),
        // 仅从本人当轮的明确新稿要求预填，模型回复不能成为执行指令。
        goal: changesOriginal(origin.text)
          ? origin.text.match(
              /[，,。；;\n]\s*(?:然后|之后|接着|再)\s*((?:请|帮我|按|重新|制作|生成|写|做|创作).{1,1850})$/su,
            )?.[1] || ''
          : '',
      }
    }
    if (!ticket || ticket.workspace !== workspace || ticket.id !== p.id) throw expired()
    if (p.action === 'team.canvasCancel' && !ticket.finishing) {
      pending.delete(session)
      return { cancelled: true }
    }
    if (p.action === 'team.canvasConfirm') {
      if (ticket.busy || p.confirmed !== true) throw Error('需要本人逐次确认，请勿重复提交')
      const { mode, nodes } = p
      if (
        !['write', 'remove', 'replace', 'generate'].includes(mode) ||
        !Array.isArray(nodes) ||
        nodes.length > 100 ||
        new Set(nodes).size !== nodes.length ||
        (mode === 'write' ? nodes.length !== 0 : !nodes.length || p.risk !== true)
      )
        throw Error('请逐项选择旧卡并确认移除风险')
      const selected = nodes.map((id) => ticket.cards.find((c) => c.nodeId === id))
      if (selected.some((c) => !c)) throw Error('请选择当前画布列出的卡片')
      ticket.selected = selected
      const now = validate(ticket)
      const writer = now.writers.find((b) => b.id === p.writer)
      if (!writer) throw Error('请选择有写入权限的群成员')
      const goal = typeof p.goal === 'string' ? p.goal.trim() : ''
      if (mode === 'generate' && (!goal || goal.length > 1900))
        throw Error('请填写 1 至 1900 字的新稿要求')
      const title = typeof p.title === 'string' ? p.title.trim() : ''
      if (mode === 'write' || mode === 'replace') {
        if (!title || title.length > 80 || /[\x00-\x1f]/.test(title))
          throw Error('请填写 1 至 80 字的卡片标题')
        if (typeof p.markdown !== 'string' || !p.markdown.trim() || p.markdown.length > 60000)
          throw Error('请核对正文，最多 60000 字')
      }
      Object.assign(ticket, { writer, selected, mode, goal, title, markdown: p.markdown })
      if (mode === 'generate') generation(ticket, now)
      ticket.busy = true
      return { target: now.target, selected }
    }
    if (!ticket.busy || ticket.finishing) throw expired()
    if (p.action === 'team.canvasCheck') {
      try {
        validate(ticket)
      } catch (error) {
        pending.delete(session)
        throw error
      }
      if (!ticket.selected.length || ticket.plan || typeof p.plan !== 'string' || !p.plan)
        throw expired()
      ticket.plan = p.plan
      return { ok: true }
    }
    if (p.action !== 'team.canvasFinish') throw expired()
    const count = ticket.selected.length
    if (count && (!ticket.plan || p.removed !== ticket.plan)) throw Error('缺少工作台移除回执')
    ticket.finishing = true
    let verified = false
    try {
      const now = validate(ticket, true)
      verified = true
      const receipt = {
        removed: count,
        canvas: now.target.title,
        plan: ticket.plan,
        writer: ticket.writer.name,
      }
      if (ticket.mode === 'generate') {
        const result = start(generation(ticket, now), workspace)
        if (!result.work) throw Error('未能登记创作，请检查任务记录')
        receipt.turn = result.turn
      } else if (ticket.mode !== 'remove') {
        const request = {
          operationId: ticket.id,
          target: now.target,
          draft: { kind: 'writer', title: ticket.title, markdown: ticket.markdown },
        }
        const check = () => validate(ticket, true)
        let result
        try {
          result = await now.api.publish(request, check, signal)
        } catch (e) {
          result = await now.api.receipt(request)
          if (!result) throw e
        }
        if (!result?.source?.versionId || result.validation?.operationId !== ticket.id)
          throw Error('未能核实新版本，请检查画布')
        receipt.version = result.source.versionId
        receipt.title = ticket.title
      }
      db.prepare(
        "UPDATE bot_post SET data=json_set(data,'$.canvasReceipt',json(?)) WHERE session=? AND seq=?",
      ).run(JSON.stringify(receipt), session, ticket.seq)
      return receipt
    } catch (error) {
      // 已经完成的回收与后续写入相互独立，保留恢复线索，不能把新稿误报为已交付。
      if (count && verified) {
        db.prepare(
          "UPDATE bot_post SET data=json_set(data,'$.canvasReceipt',json(?)) WHERE session=? AND seq=?",
        ).run(
          JSON.stringify({
            canvas: ticket.target.title,
            removed: count,
            plan: ticket.plan,
            incomplete: true,
          }),
          session,
          ticket.seq,
        )
      }
      throw error
    } finally {
      pending.delete(session)
    }
  }
  function busy(session) {
    const ticket = pending.get(session)
    return ticket?.finishing || (ticket?.busy && ticket.until > Date.now())
  }
  return { run, busy }
}
