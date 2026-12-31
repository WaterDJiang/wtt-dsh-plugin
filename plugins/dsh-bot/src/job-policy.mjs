import { briefFor } from './delegated-review.mjs'
import { skillWork } from './skill-loop.mjs'
import { toolsFor } from './execution.mjs'
import { memoryOptOut } from './delegated-memory.mjs'
import { allowed, effective, forTask, examScope } from './profiles.mjs'
import { retrieve } from './catalog.mjs'
import { writes, targetLock, readTogether } from './work-graph.mjs'
import { snapshot, questionProof, checkReceipt } from './delivery-proof.mjs'
import { compose, evidenceFor, routeFor } from './generation.mjs'

const same = (a, b, keys) => keys.every((k) => a?.[k] === b?.[k])
const canvasKeys = ['projectId', 'canvasId']
const sourceKeys = [...canvasKeys, 'nodeId', 'cardId', 'versionId', 'hash']
const stockKeys = ['databaseId', 'symbol', 'period']

function bounded(value, lo, hi, name) {
  if (!Number.isInteger(value) || value < lo || value > hi)
    throw Error(name + '限定为 ' + lo + ' 到 ' + hi)
  return value
}
function line(value, max, name) {
  if (typeof value !== 'string' || !value.trim() || value.length > max)
    throw Error(name + '不能为空或超过 ' + max + ' 字')
  return value.trim()
}

export function requestFor(job) {
  const { id: operationId, source, target, course, revise, draft, count, options } = job
  return job.kind === 'exam'
    ? {
        operationId,
        target: course,
        source,
        count,
        singleOnly: options.singleOnly,
        questions: draft.questions,
      }
    : { target, source, revise, draft, operationId }
}

export function policy(ctx, sessions, services, settings, verifyTeam, matchesIM) {
  const canvas = () => services.get('canvas', 'read')
  const write = writes()
  const exam = () => services.get('exam', 'preview')

  // 审批绑定的是已登记的业务对象，不跟随任一业务页当前显示的项目。
  function check(job, signal, checkBinding = true) {
    signal?.throwIfAborted()
    const {
      workspace,
      sessionId,
      botId,
      botRevision,
      kind,
      target,
      source,
      course,
      stock,
      options,
    } = job
    if (sessions.workspace(sessionId) !== workspace) throw Error('原会话已归档或移出工作区')
    if (checkBinding)
      for (const [key, version] of Object.entries(job.versions || {})) {
        if (services.find(key)?.version !== version)
          throw Error('所需插件已变化，请更新选择并重新核对')
      }
    const p = forTask(settings.profile(workspace, botId, botRevision), kind)
    if (job.team) verifyTeam(job)
    if (examScope(p)) throw Error(examScope(p))
    allowed(p, kind === 'exam' ? 'publish' : 'write')
    effective(p, options)
    if (source) allowed(p, 'source')
    if (stock) allowed(p, 'quote')
    if (job.delegator) {
      allowed(p, 'receive')
      const parent = settings.profile(workspace, job.delegator.id, job.delegator.revision)
      allowed(parent, 'delegate')
    }
    if (checkBinding) {
      if (job.platform) {
        if (!matchesIM?.(job)) throw Error('第三方接待或本人配对已变化，请在桌面核对后另建任务')
      } else if (job.channel) {
        const wx = ctx.get('wttWeChatV1')?.current?.()
        if (
          wx?.target?.id !== job.channel ||
          wx.target.kind !== 'chief' ||
          wx.target.session !== sessionId ||
          wx.target.workspace !== workspace ||
          (!job.conversationSpace && !same(wx.position, target, canvasKeys))
        )
          throw Error('微信接待或工作位置已变化，请在「管理 → 第三方连接」核对后另建任务')
      }
      const live = settings.binding(sessionId)
      if (
        job.delegation &&
        (!job.draft || job.automatic || job.channel || job.platform) &&
        ((!job.team?.supervisor &&
          !job.chatOnly &&
          (live.delegated !== true || live.readOnly || live.reviewTeam)) ||
          (job.automatic && (live.readOnly || live.reviewTeam)) ||
          live.revision !== job.team?.binding ||
          job.platform ||
          job.channel)
      )
        throw Error('全权委托或工作区已变化，请核对后重新发起')
      if (
        job.chatOnly &&
        (target ||
          job.automatic ||
          job.platform ||
          job.channel ||
          job.kind !== 'writer' ||
          job.team?.roomRevision != null ||
          !sessions.native(sessionId) ||
          live.revision !== job.team.binding)
      )
        throw Error('主对话或工作区已变化，请核对后重新发起')
      if (job.automatic && job.phase === 'publishing' && live.revision !== job.team.binding)
        throw Error('自动交付前工作区权限发生变化，请核对')
      if (job.phase === 'publishing' && live.readOnly) throw Error('当前对话仅允许预览')
      if (
        (target && !job.once && !same(live.canvas, target, canvasKeys)) ||
        (source &&
          !same(
            live.source,
            Object.hasOwn(job, 'boundSource') ? job.boundSource : source,
            sourceKeys,
          )) ||
        (course && !same(live.course, course, ['id', 'epoch'])) ||
        (stock && !same(stock, live.stock, stockKeys))
      )
        throw Error('任务绑定的项目、版本或证券已更改，请恢复选择或另建任务')
    }
    if (target) canvas().check(target)
    if (course) exam().check(course)
    return p
  }

  async function plan(data, workspace, parent, signal, findOrigin) {
    if (data.confirmed !== true) throw Error('请先确认模型、输入和目标')
    const { sessionId, id, botId, botRevision, bindingRevision } = data
    if (!Number.isSafeInteger(botRevision)) throw Error('缺少机器人配置版本')
    const profile = forTask(settings.profile(workspace, botId, botRevision), data.kind)
    const { kind } = profile
    if (!['writer', 'exam', 'lesson'].includes(kind)) throw Error('请使用对应的只读查询')
    const options = effective(profile, data.options)
    const binding = settings.binding(sessionId)
    if (binding.revision !== bindingRevision) throw Error('选择已发生变化，请刷新')
    let target = data.chatOnly === true && kind === 'writer' ? null : binding.canvas
    if (data.once) {
      if (parent || data.revise || data.useSource || kind === 'exam')
        throw Error('请选择原稿所在工作区')
      const checked = canvas().check(data.once)
      const project = canvas()
        .projects()
        .find((p) => p.id === checked.projectId)
      if (!project) throw Error('未登记此创作项目')
      target = { ...checked, projectName: project.name }
    }
    if (
      !target &&
      (data.previewOnly !== true || kind === 'exam' || data.useSource || data.revise || parent)
    )
      throw Error('请先选择创作项目和画布')
    const question = kind === 'exam'
    if (question && (data.useStock || data.optional?.length))
      throw Error('命题仅支持读取选定的画布原稿')
    if (question && !binding.course) throw Error('请选择要写入的考试项目')
    if (
      parent &&
      (parent.phase !== 'completed' ||
        !['writer', 'lesson'].includes(parent.kind) ||
        (question ? parent.kind !== 'lesson' : kind !== parent.kind))
    )
      throw Error('请选择本会话已交付的对应成果')
    const revise = data.revise === true
    if (revise && question) throw Error('命题不能修订原稿')
    const source = parent
      ? parent.receipt.source
      : data.useSource === true || question || revise
        ? binding.source
        : null
    if ((question || data.useSource === true || revise) && !source)
      throw Error('请指定画布卡片和版本')
    if (source && !same(source, target, canvasKeys)) throw Error('该版本不属于所选画布')
    if (revise && source.type !== (kind === 'lesson' ? 'pptx' : 'text'))
      throw Error('追加版本时作品类型必须一致')
    const stock = data.useStock === true ? binding.stock : null
    if (data.useStock === true && (!stock || stock.period !== options.period))
      throw Error('请选择证券并核对行情周期')
    const goal = line(data.goal, 2000, '任务描述')
    const optional = data.optional ?? []
    if (
      !Array.isArray(optional) ||
      optional.some((id) => !profile.libraries.some((l) => l.id === id && l.mode === 'optional'))
    )
      throw Error('请选择已绑定的可选库')
    const query = line(data.query || goal.slice(0, 120), 180, '检索词')
    const origin = parent || (source && findOrigin(source))
    const inherited = new Map()
    if (origin) {
      for (const row of [...origin.inherited, ...origin.evidence]) {
        if (!row.lib) continue
        const { lib, path, hash } = row
        const ref = { lib, path, hash, botId: row.botId || origin.botId }
        inherited.set(JSON.stringify(ref), ref)
      }
    }
    const delegate = question && origin?.kind === 'lesson'
    const versions = {}
    for (const key of [
      target && 'canvas',
      stock && 'stock',
      question && 'exam',
      (optional.length || inherited.size || profile.libraries.some((l) => l.mode !== 'optional')) &&
        'knowledge',
    ].filter(Boolean)) {
      const version = services.find(key)?.version
      if (version) versions[key] = version
    }
    const job = {
      id,
      versions,
      proof: {
        exam: !!services.find('exam')?.actions?.publish,
        canvas: !!services.find('canvas')?.actions?.receipt,
      },
      sessionId,
      workspace,
      kind,
      botId,
      botRevision,
      botName: profile.name,
      options,
      goal,
      query,
      optional,
      pageCount: kind === 'lesson' ? bounded(data.pageCount ?? 5, 2, 16, '课件页数') : null,
      count: question ? bounded(data.count ?? 10, 1, 16, '题数') : null,
      target,
      conversationSpace: true,
      once: !!data.once,
      course: question ? binding.course : null,
      stock,
      source,
      revise,
      boundSource: source ? binding.source : null,
      parentId: origin?.id || null,
      ...(origin?.privateContext ? { privateContext: true } : {}),
      inherited: [...inherited.values()],
      delegator: delegate
        ? { id: origin.botId, revision: origin.botRevision, name: origin.botName }
        : null,
      created: Date.now(),
      attempt: 1,
      phase: 'generating',
      step: '检查输入',
      revision: 1,
      evidence: [],
    }
    check(job, signal)
    if (
      parent &&
      !same(
        parent.receipt.source,
        services.get('canvas', 'receipt').receipt(requestFor(parent))?.source,
        sourceKeys,
      )
    )
      throw Error('上一任务的工作台回执已失效')
    if (source) {
      const current = canvas()
        .cards(target)
        .find((c) => c.nodeId === source.nodeId && c.cardId === source.cardId)
      if (!current) throw Error('找不到所选原稿')
      if (revise && current.headVersionId !== source.versionId)
        throw Error('已有新版本，请核对后再追加')
      if (current.headVersionId !== source.versionId && current.headVersionId !== data.acceptedHead)
        throw Error('已有新版本，请明确确认继续使用 V' + source.number)
      job.seenHead = current.headVersionId
    }
    const route = await routeFor(ctx, profile)
    if (!data.model || !same(route, data.model, ['provider', 'model']))
      throw Error('模型已更改，请刷新并确认')
    job.route = route
    check(job, signal)
    return job
  }

  async function verifyEvidence(job, signal, checkBinding = true, expectedEpoch) {
    const profile = check(job, signal, checkBinding)
    const refs = [...job.inherited, ...job.evidence.filter((row) => row.lib)]
    if (!refs.length && expectedEpoch === undefined) return
    const kb = services.resources?.() ?? services.get('knowledge', 'preview')
    if (refs.length && !kb.preview) throw Error('请启用知识库核对原文')
    const epoch = expectedEpoch ?? kb.revision()
    const seen = new Set(),
      lookups = []
    for (const { lib, path, hash, botId } of refs) {
      const origin = botId ? settings.profile(job.workspace, botId) : profile
      allowed(origin, 'library')
      if (!origin.libraries.some((l) => l.id === lib)) throw Error('原机器人已解除资料库绑定')
      const key = JSON.stringify([lib, path, hash])
      if (!seen.has(key)) lookups.push({ workspace: job.workspace, lib, path, hash })
      seen.add(key)
    }
    await readTogether(lookups, (ref) => kb.preview(ref, signal), signal)
    if (kb !== (services.resources?.() ?? services.find('knowledge')) || epoch !== kb.revision())
      throw Error('资料或授权已变化，请重新核对')
    check(job, signal, checkBinding)
  }

  function currentHead(job) {
    if (!job.source) return null
    if (canvas().verify) return canvas().verify(job.source).headVersionId
    const card = canvas()
      .cards(job.target)
      .find((row) => row.cardId === job.source.cardId && row.nodeId === job.source.nodeId)
    if (!card?.versions.some((v) => v.versionId === job.source.versionId))
      throw Error('原稿或所选版本已移出画布')
    return card.headVersionId
  }
  async function inputs(job, signal, head) {
    const profile = check(job, signal)
    const [document, market] = await readTogether(
      [
        () => (job.source ? canvas().read(job.source, signal) : null),
        () => (job.stock ? services.get('stock', 'quote').quote(job.stock) : null),
      ],
      (read) => read(),
      signal,
    )
    if (
      document &&
      (!same(document.source, job.source, sourceKeys) ||
        document.source.headVersionId !== head ||
        (job.revise && head !== job.source.versionId))
    )
      throw Error('原稿或最新版本已改变，请重新核对')
    if (job.stock) snapshot(job.stock, market, job.goal)
    if (job.snapshotId && market?.snapshotId !== job.snapshotId)
      throw Error('本机行情已变化，请按新行情另建任务')
    await verifyEvidence(job, signal)
    return { profile, document, market }
  }

  async function generate(job, signal, progress, checkpoint) {
    const { profile, document, market } = await inputs(job, signal, job.seenHead)
    const route = await routeFor(ctx, profile)
    if (!same(route, job.route, ['provider', 'model', 'reasoningEffort']))
      throw Error('模型设置已更改，请重新发起任务')
    const { kind, workspace, options } = job
    if (kind === 'lesson' && job.target)
      await canvas().checkTemplate(job.target, options.template, signal)
    const omitMemory = job.chatOnly && memoryOptOut(job.goal)
    const memoryRevision = job.chatOnly && settings.defaults(workspace).revision
    const knowledge =
      kind === 'exam'
        ? { evidence: [], notes: [] }
        : await retrieve(
            services,
            workspace,
            job.team?.roomRevision != null || omitMemory ? { ...profile, memory: [] } : profile,
            job,
            signal,
          )
    if (
      !omitMemory &&
      job.delegation &&
      services.memory?.preferences &&
      (!job.team?.supervisor || settings.binding(job.sessionId).delegated)
    ) {
      // 当前对话的偏好只交给最终执笔人，不随成员分工跨模型传递。群内不再重复召回。
      if (
        job.assignment?.final &&
        !job.team?.guest &&
        !job.platform &&
        !job.channel &&
        profile.rights.includes('memory') &&
        (!profile.model ||
          same(ctx.get('agentDefaultModel')?.currentSelection(), route, ['provider', 'model']))
      ) {
        const shared = await services.memory.preferences(
          job.sessionId,
          job.goal,
          signal,
          profile.id,
          job.chatOnly === true,
        )
        const known = new Set(knowledge.notes.map((note) => note.body))
        for (const row of shared)
          if (!known.has(row.body)) {
            known.add(row.body)
            knowledge.notes.push(row)
          }
      }
    } else if (
      job.team?.roomRevision != null &&
      !job.team.guest &&
      !job.platform &&
      !job.channel &&
      services.memory
    ) {
      const shared = await services.memory.recall(job.sessionId, profile.id, job.goal, signal)
      if (shared.length) knowledge.notes.push(...shared)
    }
    if (
      job.chatOnly &&
      !omitMemory &&
      !job.platform &&
      !job.channel &&
      !job.team?.roomRevision &&
      settings.defaults(workspace).structured !== false &&
      sessions.native?.(job.sessionId) &&
      !knowledge.notes.some((n) => n.scope === 'structured')
    ) {
      const extra = await services.resources?.()?.shared?.(workspace, job.goal, signal)
      if (extra?.length) knowledge.notes.push(...extra)
    }
    if (job.requireLibrary && !knowledge.evidence.length)
      throw Error('所选资料库未命中原文，未生成成果。请核对检索词和资料范围')
    if (knowledge.notes.length || knowledge.evidence.length || job.inherited.length)
      job.privateContext = true
    const sources = evidenceFor({ document, knowledge, market })
    job.evidence = sources.map(({ text, ...locator }) => locator)
    if (market) {
      job.snapshotId = market.snapshotId
      job.market = snapshot(job.stock, market, job.goal)
    }
    const beforeSend = async () => {
      await checkpoint?.()
      await verifyEvidence(job, signal, true, knowledge.epoch)
      if (job.chatOnly && settings.defaults(workspace).revision !== memoryRevision)
        throw Error('小瓦记忆设置已变化，请重试')
      if (
        job.delegation &&
        !same(await routeFor(ctx, profile), route, ['provider', 'model', 'reasoningEffort'])
      )
        throw Error('委托的模型已更改，未继续发送')
      if (
        job.delegation?.requiresBackground &&
        !same(ctx.get('agentDefaultModel')?.currentSelection(), route, ['provider', 'model'])
      )
        throw Error('当前模型已改变，未发送项目背景')
      if (job.source && currentHead(job) !== job.seenHead) throw Error('原稿已有新版本，需重新核对')
      progress('正在生成')
    }
    const select =
      job.delegation &&
      job.assignment?.final &&
      kind === 'writer' &&
      !job.channel &&
      !job.platform &&
      !job.team?.guest &&
      !job.project &&
      ((initial) =>
        skillWork({
          ctx,
          directory: services.skills,
          workspace,
          route,
          signal,
          job,
          initial,
          check: beforeSend,
          progress,
          requiredId: job.delegation.requiredSkill,
          reserve: job.groupOwner && route.provider === 'local' ? 2 : 1,
          input: {
            goal: job.goal,
            assignment: job.assignment,
            delegation: briefFor(job),
            mission: profile.mission,
            preferences: knowledge.notes.map((n) => n.body),
            sources: sources.map(({ id, title, text }) => ({ id, title, text })),
          },
        }))
    const skills = await services.skills?.instructions(
      workspace,
      profile,
      signal,
      job.goal + ' ' + (job.assignment?.instruction || ''),
      job.delegation && {
        owner: job.groupOwner,
        stage: job.assignment?.step,
        outline: job.delegation.type === 'outline' || job.assignment?.step === '大纲',
        chatOnly: job.chatOnly,
        outputs: job.assignment?.final ? job.delegation.outputs : undefined,
        promptCount: job.delegation.promptCount,
        videoCount: job.delegation.videoCount,
        videoField: job.delegation.videoField,
        requiredSkill: job.delegation.requiredSkill,
      },
      select,
    )
    if (job.delegation?.requiredSkill && !skills?.used?.length)
      throw Error('指定技能未能加载，未交付。请检查技能设置或可用性。')
    const guidance = skills?.text || ''
    job.usedSkills = skills?.used
    job.skippedSkills = skills?.skipped
    if (kind === 'exam') {
      const mission = profile.mission.slice(0, 600) + '\n' + job.goal.slice(0, 600)
      const fits = mission.length + guidance.length + 1 <= 1200
      if (guidance && !fits) {
        job.skippedSkills = [...job.skippedSkills, ...job.usedSkills]
        job.usedSkills = []
        job.skillIssue = '题库附加指令超过 1200 字，已保留原命题要求'
      }
      const questions = await exam().preview(
        {
          target: job.course,
          document,
          count: job.count,
          singleOnly: options.singleOnly,
          selection: route,
          beforeSend,
          mission: fits && guidance ? mission + '\n' + guidance : mission,
        },
        signal,
      )
      questionProof(questions, job.count, document)
      return { kind, questions, title: job.source.title + ' · V' + job.source.number + ' 练习' }
    }
    if (job.project) {
      await verifyEvidence(job, signal, true, knowledge.epoch)
      job.project.epoch = knowledge.epoch
      return {
        mission: profile.mission,
        sources,
        guidance,
        preferences: knowledge.notes.map((n) => n.body),
      }
    }
    const draft = await compose(
      ctx,
      route,
      job,
      {
        sources,
        notes: knowledge.notes,
        profile,
        beforeSend,
        guidance,
        progress,
        skillArtifacts: skills?.artifacts,
        checks: skills?.checks,
        tools: toolsFor(job, skills, services.plugins, profile, signal, () => check(job, signal)),
      },
      signal,
    )
    if (draft.kind === 'writer' && market) {
      const s = job.market
      draft.markdown +=
        '\n\n数据来源 · 本机行情 ' +
        s.market +
        ' ' +
        s.symbol +
        ' · ' +
        (s.period === 'daily' ? '日线' : '周线') +
        ' · ' +
        s.first +
        ' 至 ' +
        s.last +
        ' · 截至 ' +
        s.asOf +
        ' · 快照 ' +
        s.snapshotId
    }
    if (kind === 'lesson' && job.target && canvas().prepareDeck) {
      await verifyEvidence(job, signal, true, knowledge.epoch)
      progress('检查版式、页数和可编辑性')
      job.preview = await canvas().prepareDeck(requestFor({ ...job, draft }), signal)
    }
    return draft
  }

  function receipt(job) {
    return services.get(job.kind === 'exam' ? 'exam' : 'canvas', 'receipt').receipt(requestFor(job))
  }
  async function publish(job, signal) {
    const api = job.kind === 'exam' ? exam() : canvas()
    return write(
      targetLock(job, api),
      async () => {
        if (api !== (job.kind === 'exam' ? exam() : canvas())) throw Error('插件已切换，请重新核对')
        check(job, signal)
        const existing = receipt(job)
        if (existing) return existing
        const result = await commit(job, signal)
        const verified = receipt(job)
        checkReceipt(job, verified)
        if (!verified || (result?.source && !same(verified.source, result.source, sourceKeys)))
          throw Error('写入后未能回读匹配版本，请核对原插件')
        return verified
      },
      signal,
    )
  }
  async function commit(job, signal) {
    if (!job.target || settings.binding(job.sessionId).readOnly)
      throw Error('请先选择目标并允许确认写入')
    const { document } = await inputs(job, signal, job.approvedHead)
    const request = requestFor(job)
    const guard = async () => {
      await verifyEvidence(job, signal)
      if (job.stock) {
        const latest = await services.get('stock', 'quote').quote(job.stock)
        if (snapshot(job.stock, latest, job.goal).snapshotId !== job.snapshotId)
          throw Error('行情已变化，请重新生成报告')
      }
      if (job.source && currentHead(job) !== job.approvedHead)
        throw Error('原稿已有新版本，请重新确认')
    }
    if (job.kind === 'exam') {
      await guard()
      return exam().publish(request, document)
    }
    return canvas().publish(request, guard, signal)
  }
  return { plan, check, generate, publish, receipt, verifyEvidence, currentHead }
}
