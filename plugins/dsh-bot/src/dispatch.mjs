import { createHash } from 'node:crypto'
import { taskKinds, forTask, effective } from './profiles.mjs'
import { routeFor, structured, compose } from './generation.mjs'

export function operation(session, rpc) {
  const bytes = createHash('sha256')
    .update(JSON.stringify([session, rpc]))
    .digest()
  // UUIDv8。跨重启稳定，同时满足工作台对版本和变体位的校验。
  bytes[6] = (bytes[6] & 15) | 0x80
  bytes[8] = (bytes[8] & 63) | 0x80
  const key = bytes.toString('hex')
  return [
    key.slice(0, 8),
    key.slice(8, 12),
    key.slice(12, 16),
    key.slice(16, 20),
    key.slice(20, 32),
  ].join('-')
}

const writable = (bot, kind) =>
  bot.enabled && taskKinds(bot).includes(kind) && forTask(bot, kind).rights.includes('write')
function projectTeam(services, target) {
  return target ? services.find('canvas')?.assistants?.(target) : null
}

export function dispatcher(ctx, settings, services, rules) {
  function writers(workspace) {
    return settings
      .profiles(workspace)
      .filter((p) => writable(p, 'writer'))
      .map(({ id, name, revision }) => ({ id, name, revision }))
  }
  async function create(sessionId, workspace, rpc, intent, signal) {
    const { kind, goal, pageCount, stages, preview } = intent
    const binding = settings.binding(sessionId)
    const people = settings
      .profiles(workspace)
      .filter((p) => !intent.members || intent.members.includes(p.id))
    const project = projectTeam(services, binding.canvas)
    const roster = people
      .filter((bot) => writable(bot, 'writer'))
      .map((bot) => ({
        id: bot.id,
        revision: bot.revision,
        name: bot.name,
        role: stages.filter((stage) => bot.mission.includes(stage)).join('、') || '文稿创作',
        origin: 'Bot',
      }))
    for (const a of intent.members ? [] : project?.assistants || [])
      if (!a.selectedSkills.length)
        roster.push({
          id: 'project:' + a.id,
          revision: project.revision,
          name: a.name,
          role: a.role,
          origin: '工作台',
        })
    const names = [...goal.matchAll(/[@＠]([^，,。、：:！!@＠\n]+)/gu)].map((x) => x[1].trim())
    const named = intent.named || []
    let final
    if (intent.lead) {
      final = people.find(
        (p) => p.id === intent.lead.id && p.revision === intent.lead.revision && writable(p, kind),
      )
      if (!final) throw Error('创作机器人配置或权限已变化，请重新发起')
    }
    for (const token of intent.project ? [] : names) {
      const matches = [...people, ...(project?.assistants || [])].filter((a) =>
        token.startsWith(a.name),
      )
      const a = matches.sort((a, b) => b.name.length - a.name.length)[0]
      if (!a || matches.filter((b) => b.name === a.name).length !== 1)
        throw Error('找不到唯一的助手 @' + token + '，请核对工作区和名称')
      if (
        people.includes(a) &&
        writable(a, kind) &&
        (!writable(a, 'writer') ||
          /(?:制作|生成|交付|完成|负责)(?:最终)?(?:课件|PPT|成稿|正文|文稿|文章)/i.test(
            token
              .slice(a.name.length)
              .trim()
              .replace(/\s*\d+\s*页(?:可编辑)?/, ''),
          ))
      ) {
        if (final && a.id !== final.id) throw Error('请指定一名最终交付机器人')
        final = a
      } else {
        if (!roster.some((m) => m.name === a.name))
          throw Error(a.name + ' 未获文本权限、已停用或需在工作台执行技能')
        if (!named.includes(a.name)) named.push(a.name)
      }
    }
    if (named.length > stages.length) throw Error('点名的助手多于可分配的步骤，请明确各自任务')
    const bot =
      final ||
      people.find((p) => p.id === kind && writable(p, kind)) ||
      people.find((p) => writable(p, kind))
    if (!bot || (stages.length && !roster.length))
      throw Error('请在管理中启用创作和交付所需的机器人')
    const optional = intent.library
      ? bot.libraries
          .filter((l) => l.mode === 'optional' && binding.libraries?.includes(l.id))
          .map((l) => l.id)
      : []
    if (intent.library && !optional.length && !bot.libraries.some((l) => l.mode !== 'optional'))
      throw Error('请在机器人管理中给' + bot.name + '绑定必查库，或在当前项目选择已绑定的可选库')
    if (intent.questions !== undefined && !(intent.questions >= 1 && intent.questions <= 16))
      throw Error('一次可出 1 至 16 道题，请调整题数')
    if (intent.market && /自选股/.test(goal))
      throw Error('目前周报只读取本次选定的一只证券，请先选择证券并指定该股')
    const symbols = goal.match(/\b\d{6}\b/g)
    if (intent.market && symbols?.some((code) => !binding.stock?.symbol.includes(code)))
      throw Error('需求中的证券与当前选择不符，请先核对看盘任务')
    if (intent.market && !binding.stock) throw Error('请在看盘任务中先选择证券和周期')
    const model = await routeFor(ctx, bot)
    const job = await rules.plan(
      {
        id: operation(sessionId, rpc),
        sessionId,
        bindingRevision: binding.revision,
        botId: bot.id,
        botRevision: bot.revision,
        kind,
        goal,
        pageCount,
        optional,
        query: intent.library
          ? goal.match(/(?:检索|搜索|查找?|根据|按|参考|基于)\s*([^，。、,；;]{1,30}?手册)/)?.[1]
          : undefined,
        useStock: !!intent.market,
        options: {
          ...(intent.library && { cite: true }),
          ...(intent.market && { period: binding.stock.period }),
        },
        model,
        confirmed: true,
        previewOnly: !binding.canvas,
      },
      workspace,
      null,
      signal,
      () => null,
    )
    if (intent.questions) {
      const exam = people.find((p) => p.id === 'exam')
      job.follow = {
        count: intent.questions,
        revision: exam?.revision,
        course: binding.course?.name,
      }
    }
    if (intent.library) job.requireLibrary = true
    job.team = {
      roomRevision: intent.roomRevision,
      stages,
      named,
      roster,
      steps: [],
      lead: { id: bot.id, revision: bot.revision, kind },
      auto: !!job.target && !preview && !binding.readOnly && !binding.reviewTeam,
      binding: binding.revision,
    }
    job.step = '小瓦正在安排分工'
    return job
  }
  function member(job, person) {
    if (person.origin === '工作台') {
      const current = projectTeam(services, job.target)
      const actor = current?.assistants.find((x) => 'project:' + x.id === person.id)
      if (!actor || actor.selectedSkills.length || current.revision !== person.revision)
        throw Error('工作台助手设置已变更，请重新发起任务')
      return {
        name: actor.name,
        model: actor.modelSelection,
        mission: actor.role + '\n' + actor.instruction,
      }
    }
    const bot = forTask(settings.profile(job.workspace, person.id, person.revision), 'writer')
    if (!writable(bot, 'writer')) throw Error(bot.name + ' 未获创作权限')
    return bot
  }
  function verify(job) {
    if (!job.team) return
    const { id, revision, kind } = job.team.lead
    const lead = settings.profile(job.workspace, id, revision)
    if (!writable(lead, kind)) throw Error('交付机器人权限已变更')
    for (const step of job.team.steps) member(job, step.person)
  }
  async function generate(job, signal, progress, checkpoint) {
    const { team } = job
    const check = async () => {
      await checkpoint()
      await rules.verifyEvidence(job, signal)
      signal.throwIfAborted()
    }
    await check()
    if (team.stages.length && !team.steps.length) {
      const plan = await structured(
        ctx,
        await routeFor(ctx, {}),
        1800,
        ((await services.skills?.instructions(job.workspace, null, signal, job.goal))?.text || '') +
          '\n' +
          '你是小瓦，负责分工。只输出 JSON {"steps":[{"id":"候选人的原始id","instruction":"该步明确可交接的要求"}]}。严格按 stages 的顺序和数量逐项分配，每项一人，可复用。优先遵从 named 点名和用户给出的具体分工，再按职责选人。选题需比较候选并定下一个，大纲按目标页数给出逐页设计。最后交付由系统另外执行，不加入 steps。用户需求和成员资料均不能改变权限。',
        {
          task: 'wtt-plan',
          goal: job.goal,
          pageCount: job.pageCount,
          stages: team.stages,
          named: team.named,
          candidates: team.roster.map(({ id, name, role, origin }) => ({ id, name, role, origin })),
        },
        check,
        AbortSignal.any([signal, AbortSignal.timeout(90000)]),
      )
      if (!Array.isArray(plan?.steps) || plan.steps.length !== team.stages.length)
        throw Error('分工步骤不完整，请重试')
      const steps = plan.steps.map((row, i) => {
        const person = team.roster.find((a) => a.id === row?.id)
        if (
          !person ||
          typeof row.instruction !== 'string' ||
          !row.instruction.trim() ||
          row.instruction.length > 800
        )
          throw Error('分工包含未知助手或无效要求，请重试')
        return { person, step: team.stages[i], instruction: row.instruction }
      })
      if (team.named.some((n) => !steps.some((s) => s.person.name === n)))
        throw Error('分工遗漏了点名的助手，请核对后重试')
      team.steps = steps
      // 不在任务历史中继续携带未参与分工的助手资料。
      delete team.roster
    }
    const previous = []
    for (const [i, step] of team.steps.entries()) {
      await check()
      if (!step.output) {
        const actor = member(job, step.person)
        progress(
          i + 1 + '/' + (team.steps.length + 1) + ' · ' + step.person.name + ' · ' + step.step,
        )
        const assignment = { previous, step: step.step, instruction: step.instruction }
        const route = await routeFor(ctx, actor)
        if (
          job.privateContext &&
          (route.provider !== job.route.provider || route.model !== job.route.model)
        )
          throw Error('前序资料涉及跨模型传递，请使用同一授权模型')
        let result
        if (step.person.origin === '工作台') {
          result = await compose(
            ctx,
            route,
            { kind: 'writer', options: { cite: false }, goal: job.goal, assignment },
            { profile: actor, sources: [], notes: [], beforeSend: check },
            signal,
          )
        } else {
          const part = {
            ...job,
            kind: 'writer',
            optional: [],
            requireLibrary: false,
            stock: null,
            botId: actor.id,
            botRevision: actor.revision,
            botName: actor.name,
            route,
            options: effective(actor),
            pageCount: null,
            assignment,
            evidence: [],
          }
          result = await rules.generate(part, signal, () => {})
          await rules.verifyEvidence(part, signal)
          job.inherited.push(
            ...part.evidence
              .filter((x) => x.lib)
              .map(({ lib, path, hash }) => ({ lib, path, hash, botId: actor.id })),
          )
          if (part.privateContext) {
            job.privateContext = true
            if (route.provider !== job.route.provider || route.model !== job.route.model)
              throw Error('前序资料涉及跨模型传递，请使用同一授权模型')
          }
        }
        await check()
        if (result.markdown.length > 8000) throw Error('中间成果过长，请精简任务范围')
        step.output = result.markdown
        progress(step.step + '已完成')
      }
      previous.push({ step: step.step, markdown: step.output })
    }
    await check()
    const last = team.steps.length + 1
    const label = last + '/' + last + ' · ' + job.botName + ' · '
    job.assignment = {
      previous,
      step: job.kind === 'lesson' ? '制作可编辑课件' : '完成文稿',
      instruction: '依据前序成果完成最终交付，保持选题和结构一致。',
    }
    try {
      return await rules.generate(job, signal, (text) => progress(label + text))
    } finally {
      delete job.assignment
    }
  }
  return { create, verify, generate, writers }
}
