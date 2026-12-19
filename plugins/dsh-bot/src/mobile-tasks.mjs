import { randomBytes } from 'node:crypto'
import { spaceCommand, taskCommand, workbenchCommand } from './routes.mjs'
import { allowed, effective } from './profiles.mjs'
import { retrieve } from './catalog.mjs'
import { routeFor } from './generation.mjs'

const desktop = '在 WTT Bot 打开「小瓦 · 微信 → 任务 → 任务记录」核对。'
const menu = [
  '我是小瓦，当前由 WTT Bot 接待。',
  '可以发「做一份 5 页的入职培训课件」「起草一份会议通知稿」「采用这一版出 5 道题」「查看任务」。',
  '也可以发「看 000001」「查询知识库 报销」或「工作台 菜单」。',
  '发「工作区」查看，发「切换到 工作区名」「选择画布 名称」「选择题库 名称」或「回到默认工作区」。',
  '写入画布或题库前，请核对预览并按提示确认。',
].join('\n')

function targetOf(job) {
  if (!job.target) return '预览 · 尚未指定画布'
  return job.kind === 'exam'
    ? '题库 · ' + job.course.name
    : '画布 · ' +
        job.target.projectName +
        ' / ' +
        job.target.title +
        (job.revise ? ' · 追加新版本' : ' · 新卡片')
}
function content(draft) {
  if (draft.kind === 'writer') return draft.markdown
  if (draft.kind === 'lesson')
    return draft.pages
      .map((p, i) =>
        [i + 1 + '. ' + p.title, p.lead, ...p.points, p.notes ? '讲师备注 · ' + p.notes : '']
          .filter(Boolean)
          .join('\n'),
      )
      .join('\n\n')
  return draft.questions
    .map((q, i) =>
      [
        i + 1 + '. ' + q.stem,
        ...q.options.map((v, k) => String.fromCharCode(65 + k) + '. ' + v),
        '答案 ' + q.answer.map((k) => String.fromCharCode(65 + k)).join('、'),
        q.explanation,
        '原文 · ' + q.quote,
      ].join('\n'),
    )
    .join('\n\n')
}

export function mobilePreview(job, channel) {
  if (job.blocked) return { text: '来源、权限或目标已变化。' + desktop }
  if (job.phase === 'completed')
    return {
      text:
        '已交付到' +
        targetOf(job) +
        (job.receipt?.source?.number ? ' · V' + job.receipt.source.number : '') +
        '。',
    }
  if (job.phase !== 'review' || !job.draft)
    return { text: '当前任务' + (job.step || '尚未生成可用预览') + '。' + desktop }
  if (job.privateContext || job.evidence?.some((row) => row.lib))
    return { text: '预览含专属资料或记忆，只能' + desktop }
  if (job.source && job.headVersionId !== job.source.versionId)
    return { text: '原稿已有新版本，请' + desktop }
  const code = randomBytes(4).toString('hex').toUpperCase()
  const contents = [
    job.botName + ' · 待确认',
    targetOf(job),
    job.source ? '采用「' + job.source.title + '」V' + job.source.number : '',
    job.draft.title,
    content(job.draft),
  ]
    .filter(Boolean)
    .join('\n\n')
  const text =
    contents + '\n\n核对后，在 15 分钟内直接回复「确认写入 ' + code + '」。也可以在桌面确认。'
  if (text.length > 3500) return { text: '完整预览较长，请' + desktop }
  if (job.readOnly) return { text: contents + '\n\n当前对话仅允许预览。' }
  if (!job.target)
    return { text: contents + '\n\n回复「保存到 工作区名」核对画布，或到桌面选定后确认。' }
  return {
    text,
    dialog: { kind: 'bot-review', channel, job: job.id, revision: job.revision, code },
  }
}

async function queryPlugin(command, workspace, services, settings, signal, libraries) {
  const profile = settings.profile(workspace, command.kind)
  if (command.kind === 'analyst') {
    allowed(profile, 'quote')
    const stock = services.get('stock', 'quote')
    const { databaseId, symbols } = await stock.search(command.goal)
    const matching = symbols.filter(
      (s) => s.symbol.toLowerCase() === command.goal.toLowerCase() || s.name === command.goal,
    )
    const list = matching.length === 1 ? matching : symbols
    if (!list.length) return '本机行情库没有匹配的证券。'
    if (list.length !== 1)
      return (
        '请用证券代码指定一只。\n' +
        list
          .slice(0, 8)
          .map((s) => s.symbol + ' ' + s.name)
          .join('\n')
      )
    const { period } = effective(profile, { period: command.period })
    const q = await stock.quote({ databaseId, symbol: list[0].symbol, period })
    const bar = q.bars.at(-1)
    if (!bar) return '本机暂无该证券的行情记录。'
    return [
      q.name + ' ' + q.symbol,
      '本机行情 · ' + q.asOf + ' · ' + (q.period === 'weekly' ? '周线' : '日线'),
      '开 ' + bar.open + '  高 ' + bar.high + '  低 ' + bar.low + '  收 ' + bar.close,
    ].join('\n')
  }
  allowed(profile, 'library')
  if (!profile.libraries.length) return '请在「管理 → 机器人管理」给资料助手绑定资料库。'
  const { evidence } = await retrieve(
    services,
    workspace,
    { ...profile, memory: [] },
    {
      query: command.goal,
      optional: profile.libraries
        .filter((l) => !libraries?.length || libraries.includes(l.id))
        .map((l) => l.id),
    },
    signal,
  )
  return evidence.length
    ? '已在授权资料库找到 ' + evidence.length + ' 处匹配。请在桌面点「查看来源」核对原文。'
    : '授权资料库没有匹配的内容。'
}

export function mobileTasks(ctx, db, services, settings, tasks, chats, places) {
  const find = db.prepare(
    "SELECT id,kind,phase,revision FROM (SELECT *,json_extract(data,'$.kind') kind FROM bot_job) WHERE session=? AND json_extract(data,'$.channel')=? AND id=?",
  )
  const latest = db.prepare(
    "SELECT id FROM bot_job WHERE session=? AND json_extract(data,'$.channel')=? AND (? IS NULL OR (phase='completed' AND json_extract(data,'$.kind')=?)) ORDER BY updated DESC,rowid DESC LIMIT 1",
  )
  return async function dispatch({ target, requestId, text, dialog, current, signal, wake }) {
    const { workspace, session: sessionId, id: channel } = target
    const external = !!target.platform
    const guard = () => {
      signal.throwIfAborted()
      if (!current()) throw Error('接待已切换')
      chats.describe(target)
    }
    const call = (action, id, other = {}) =>
      tasks.run({ action, id, sessionId, ...other }, workspace, signal, channel, target.platform)
    const phrase = text.trim().replace(/^小瓦[，, ]*/, '')
    const space = spaceCommand(phrase)
    const command = space?.task || taskCommand(phrase)
    let once
    const confirm = phrase.match(/^确认写入\s*([a-f0-9]{8})$/i)
    function reply(value, jobId) {
      guard()
      const result = typeof value === 'string' ? { text: value } : value
      // 仅登记提示，任务正文在任务服务按当前权限和版本再次打开。
      const label = result.dialog ? '已生成预览，核对目标后再确认写入。' : result.text
      chats.notice(
        target,
        requestId,
        confirm ? '确认本次预览' : text,
        label,
        jobId,
        command?.kind === 'reader' ? command.goal : undefined,
      )
      return result
    }
    async function review(id, wait = false) {
      guard()
      const item = find.get(sessionId, channel, id)
      if (!item) return reply('此接待会话还没有可查看的任务。')
      if (['publishing', 'generating'].includes(item.phase) && wait) {
        tasks.notifyWhenReady(id, wake)
        return { pending: true }
      }
      const job = await call('job', id)
      if (external) {
        const preview = mobilePreview({ ...job, readOnly: true }, channel)
        return reply(
          preview.text
            .replaceAll('小瓦 · 微信', '小瓦 · ' + target.label)
            .replace('当前对话仅允许预览。', '请在桌面 WTT Bot 的任务记录确认写入。'),
          id,
        )
      }
      return reply(mobilePreview(job, channel), id)
    }
    try {
      if (external) {
        if (/^(菜单|帮助|你能做什么)[？?。]?$/.test(phrase))
          return reply(
            '发「做一份 5 页的入职培训课件」「起草一份会议通知稿」或「查看任务」。请在桌面选择工作区、授权和确认写入。',
          )
        if (
          space ||
          /^(确认|同意|批准|授权|写入|发布|保存到|切换|选择画布|选择题库|创建项目|新建项目)/.test(
            phrase,
          ) ||
          workbenchCommand(phrase)?.goal
        )
          return reply('请在桌面 WTT Bot 核对工作区、权限并确认操作。')
        if (
          !['writer', 'lesson', 'exam'].includes(command?.kind) &&
          command?.view !== 'history' &&
          !/^(任务进度|查看预览|我的任务|最近任务|查看任务记录)$/.test(phrase)
        )
          return null
      }
      if (/^(菜单|帮助|你能做什么)[？?。]?$/.test(phrase)) return reply(menu)
      if (
        dialog?.kind === 'bot-review' &&
        /^(?:好|好的|可以|行|同意|确认|没问题|按这个做|开始|收到)[。！!]*$/.test(phrase)
      )
        return reply('这条消息不会写入。发送「查看任务」重新核对预览和确认码。')
      if (confirm || /^(确认写入|确认入库|同意写入|批准写入|确认发布)/.test(phrase)) {
        if (
          !confirm ||
          dialog?.kind !== 'bot-review' ||
          dialog.channel !== channel ||
          !Number.isFinite(dialog.expiresAt) ||
          dialog.expiresAt <= Date.now() ||
          confirm[1].toUpperCase() !== dialog.code
        )
          return reply('请回复当前预览末尾的完整确认指令。也可以发送「查看任务」重新核对。')
        const item = find.get(sessionId, channel, dialog.job)
        if (!item) return reply('这份预览已失效。' + desktop)
        if (['completed', 'publishing'].includes(item.phase)) return await review(item.id, true)
        if (item.phase !== 'review' || item.revision !== dialog.revision)
          return reply('预览已变化，请重新核对。' + desktop)
        const previous = await call('job', item.id)
        guard()
        if (previous.revision !== dialog.revision || !mobilePreview(previous, channel).dialog)
          return reply('当前版本不再允许从微信确认。' + desktop, item.id)
        await call('approve', item.id, { revision: item.revision, confirmed: true })
        return await review(item.id, true)
      }
      if (
        command?.view === 'history' ||
        /^(任务进度|查看预览|我的任务|最近任务|查看任务记录)$/.test(phrase)
      ) {
        const job = latest.get(sessionId, channel, null, null)
        return job ? await review(job.id) : reply('还没有从此接待会话发起的任务。')
      }
      if (
        (space && !['switch', 'default', 'create'].includes(space.type)) ||
        ['writer', 'lesson', 'exam'].includes(command?.kind)
      ) {
        guard()
        await places.initialize(workspace, sessionId, signal, guard)
        guard()
      }
      if (space) {
        const state = places.list(workspace, sessionId)
        const { binding, projects } = state
        const describe = (s) =>
          '当前工作区 · ' +
          s.name +
          (s.binding.canvas ? ' / ' + s.binding.canvas.title : '') +
          (s.binding.course ? ' · 题库 ' + s.binding.course.name : '')
        const select = (p) =>
          places.select(workspace, sessionId, { revision: binding.revision, ...p }, signal, guard)
        if (space.type === 'list')
          return reply(
            [
              describe(state),
              ...projects.slice(0, 16).map((p) => p.name),
              '可发「切换到 工作区名」或「新建工作区，叫名称」。',
            ].join('\n'),
          )
        if (space.type === 'create') {
          if (!space.name.trim() || /[。！？]/.test(space.name)) return reply('请指定工作区名称')
          return reply(describe(await select({ create: space.name, confirmed: true })))
        }
        if (space.type === 'course' || space.type === 'canvas') {
          if (!state.projectId) return reply('请先切换到一个工作区。')
          const board = space.type === 'canvas'
          const rows = board
            ? services
                .get('canvas')
                .canvases(state.projectId)
                .map((b) => ({ ...b, name: b.title }))
            : services.get('exam').projects()
          const row = places.choose(rows, space.name)
          const options = {
            canvasId: binding.canvas?.canvasId,
            course: binding.course,
            libraries: binding.libraries || [],
          }
          if (board) options.canvasId = row.id
          else options.course = row
          return reply(describe(await select({ projectId: state.projectId, options })))
        }
        const projectId =
          space.type === 'default' ? state.fallback : places.choose(projects, space.name).id
        if (space.type === 'once') {
          once = places.candidate(workspace, sessionId, projectId).canvas
          if (!once || !['writer', 'lesson'].includes(command.kind))
            return reply('请先切换工作区并选择画布。')
        } else if (space.type === 'locate') {
          const job = latest.get(sessionId, channel, null, null)
          if (!job) return reply('还没有可保存的预览。')
          const draft = await call('job', job.id)
          if (draft.target || !draft.draft || draft.phase !== 'review')
            return reply('当前任务没有待选位置的预览。已选定的目标不能直接更改。')
          const candidate =
            projectId === state.projectId
              ? binding
              : places.candidate(workspace, sessionId, projectId)
          if (!candidate.canvas) return reply('请先切换工作区并选择画布，再发送保存指令。')
          guard()
          await call('locate', job.id, {
            revision: draft.revision,
            confirmed: true,
            once: candidate.canvas,
          })
          return review(job.id)
        } else {
          const updated = await select({ projectId })
          const boards =
            projectId && !updated.binding.canvas ? services.get('canvas').canvases(projectId) : []
          return reply(
            describe(updated) +
              (boards.length
                ? '\n发送「选择画布 名称」 · ' +
                  boards
                    .slice(0, 10)
                    .map((b) => b.title)
                    .join('、')
                : ''),
          )
        }
      }
      if (command?.kind === 'analyst' || command?.kind === 'reader') {
        const answer = await queryPlugin(
          command,
          workspace,
          services,
          settings,
          signal,
          settings.binding(sessionId).libraries,
        )
        return reply(answer)
      }
      const explicit = phrase.match(/^(?:交给|请|让|用)?(?:创作)?工作台[，,：:\s]+(.+)$/s)
      if (explicit)
        return external ? reply('请在桌面打开工作台。') : { project: true, text: explicit[1] }
      const media = workbenchCommand(phrase)
      if (media?.goal) {
        const picked = settings.binding(sessionId)
        if (picked.readOnly) return reply('当前对话仅允许预览。')
        const position = ctx.get('wttWeChatV1')?.current?.()?.position
        if (
          picked.projectId &&
          (position?.projectId !== picked.projectId ||
            !picked.canvas ||
            position?.canvasId !== picked.canvas.canvasId)
        )
          return reply(
            '工作台与本次对话的位置不同。请发送「工作台 菜单」核对画布，再安排媒体任务。',
          )
        return { project: true, text: media.goal }
      }
      const revise =
        /^(?:请|帮我|请帮我)?(?:修改|调整|改写|润色|修订|改稿|修改一下|改一下)(?:上(?:一)?版|刚才|这份|原稿|稿件|课件|文章|稿子|文案|讲稿|[，,：:\s]|$)/.test(
          phrase,
        )
      let kind = command?.kind
      if (revise) kind = /(课件|PPT|幻灯片)/i.test(phrase) ? 'lesson' : 'writer'
      if (['writer', 'lesson', 'exam'].includes(kind)) {
        if (find.get(sessionId, channel, requestId)) return await review(requestId, true)
        const binding = settings.binding(sessionId)
        if (!services.find('canvas')) return reply('请启用创作工作台的画布能力。')
        if (kind === 'exam' && !binding.course)
          return reply(
            external ? '请在桌面选择题库项目。' : '请发送「选择题库 名称」指定出题目标。',
          )
        const from = kind === 'exam' ? 'lesson' : revise ? kind : null
        const parentId = from ? latest.get(sessionId, channel, from, from)?.id : null
        if (from && !parentId)
          return reply(
            '请先在本次' +
              (target.label || '微信') +
              '接待中确认一份' +
              (from === 'lesson' ? '课件' : '原稿') +
              '，或在桌面选定已有版本。',
          )
        const bot = settings.profile(workspace, kind)
        const model = await routeFor(ctx, bot)
        guard()
        await call('start', requestId, {
          botId: bot.id,
          kind,
          botRevision: bot.revision,
          confirmed: true,
          bindingRevision: binding.revision,
          once,
          previewOnly: !once && !binding.canvas,
          optional:
            once || kind === 'exam'
              ? []
              : bot.libraries
                  .filter((l) => l.mode === 'optional' && binding.libraries?.includes(l.id))
                  .map((l) => l.id),
          model,
          goal: command?.goal || phrase,
          pageCount: command?.pageCount,
          count: command?.count,
          parentId,
          revise,
        })
        return await review(requestId, true)
      }
      if (
        /^(?:请|帮我|给我|请帮我)?(?:打开|新建|切换|切到|列出|查看|创建).*(?:画布|项目)|^(?:画布|项目|刚才的计划发我看看|做好了吗|工作台进度)[？?。]?$/.test(
          phrase,
        )
      )
        return { project: true, text: phrase === '工作台进度' ? '进度' : phrase }
      if (
        dialog &&
        dialog.kind !== 'bot-review' &&
        dialog.channel === channel &&
        dialog.expiresAt > Date.now()
      ) {
        if (
          dialog.kind === 'approve' &&
          /^(?:按这个做|确认执行|同意|按计划执行|确认\s+[a-zA-Z0-9]+)[。！!]*$/.test(phrase)
        )
          return { project: true, text: phrase }
        if (dialog.kind === 'approve' && /^(?:好|好的|可以|行|没问题)[。！!]*$/.test(phrase))
          return reply('尚未执行，请发送「工作台 进度」核对计划。')
        if (
          ['choice', 'name'].includes(dialog.kind) ||
          (dialog.kind === 'menu' && /^(?:选|第)?[一二三123](个|项)?$/.test(phrase))
        )
          return { project: true, text: phrase }
      }
      return null
    } catch (e) {
      guard()
      const message =
        /^(请先|找不到指定|同名工作区|当前对话仅|工作区已|未绑定|此机器人|资料库|必查库|机器人已停用|请从|仅支持|课件页数|题数|请选择|任务状态|微信接待|任务描述|该版本不属于|原稿已有新版本)/.test(
          e.message,
        ) &&
        e.message.length < 90 &&
        !/[\\/]/.test(e.message)
          ? e.message
          : '任务未完成，请在桌面核对插件、原稿及授权。'
      return reply(message)
    }
  }
}
