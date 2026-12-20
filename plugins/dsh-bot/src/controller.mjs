import { inventory } from './capabilities.mjs'
import { messaging } from './im.mjs'
import { spaces } from './spaces.mjs'
import { channels } from './channels.mjs'
import { team } from './team.mjs'
import { models } from './generation.mjs'
import { jobs } from './jobs.mjs'
import { directory, preferences, retrieve } from './catalog.mjs'
import { allowed, effective } from './profiles.mjs'

export function controller(ctx, db, sessions) {
  const services = directory(ctx)
  const settings = preferences(db, services)
  const places = spaces(db, services, settings, sessions)
  const tasks = jobs(ctx, db, sessions, services, settings, (job) => im.matches(job))
  const chats = team(ctx, db, sessions, services, settings, tasks)
  const channel = channels(ctx, db, sessions, services, settings, tasks, chats, places)
  const im = messaging(ctx, db, sessions, settings, chats, channel.assistant)
  async function run(p, signal) {
    const { sessionId, action } = p
    const workspace = sessions.workspace(sessionId)
    if (!workspace) throw Error('请在当前工作区的小瓦专属会话中操作')
    if (action?.startsWith('im.')) return im.manage(p, workspace, signal)
    if (action === 'capabilities') return inventory(ctx)
    if (action === 'space.list') {
      if (p.initialize) await places.initialize(workspace, sessionId, signal)
      return places.list(workspace, sessionId)
    }
    if (action === 'space.select') return places.select(workspace, sessionId, p, signal)
    if (action === 'space.permission') {
      if (typeof p.readOnly !== 'boolean' || p.confirmed !== true)
        throw Error('请先确认本次权限选择')
      await settings.bind(sessionId, { revision: p.revision }, signal, {
        readOnly: p.readOnly,
        reviewTeam: p.reviewTeam === true,
      })
      return places.list(workspace, sessionId)
    }
    if (action === 'channel.info' || action === 'channel.save')
      return channel.manage(p, workspace, signal)
    if (action?.startsWith('team.')) return chats.run(p, workspace, signal)
    const getProfile = () => settings.profile(workspace, p.botId, p.botRevision)
    const kb = () => services.get('knowledge')
    const memoryBot = () => {
      const bot = getProfile()
      allowed(bot, 'memory')
      return bot.id
    }
    if (
      [
        'dispatch.lookup',
        'pause',
        'resume',
        'start',
        'jobs',
        'approve',
        'locate',
        'cancel',
        'retry',
        'job',
      ].includes(action)
    )
      return tasks.run(p, workspace, signal)
    switch (action) {
      case 'models':
        return models(ctx)
      case 'read': {
        const profile = getProfile()
        allowed(profile, 'source')
        const binding = settings.binding(sessionId)
        if (!binding.source || binding.revision !== p.bindingRevision)
          throw Error('请先确认原稿和版本')
        const { source, text } = await services.get('canvas', 'read').read(binding.source, signal)
        return { source, text: text.slice(0, 10000), truncated: text.length > 10000 }
      }
      case 'preview': {
        const bot = getProfile()
        allowed(bot, 'library')
        if (!bot.libraries.some((l) => l.id === p.lib)) throw Error('未绑定这个资料库')
        const result = await kb().preview(
          { workspace, lib: p.lib, path: p.path, hash: p.hash },
          signal,
        )
        getProfile()
        return result
      }
      case 'context': {
        const issues = []
        async function optional(key, read) {
          const service = services.find(key)
          if (!service) return []
          try {
            return await read(service)
          } catch (e) {
            issues.push(e.message)
            return []
          }
        }
        return {
          workspace,
          defaultModel: ctx.get('agentDefaultModel')?.currentSelection(),
          profiles: settings.profiles(workspace),
          capabilities: services.catalog(),
          binding: settings.binding(sessionId),
          projects: await optional('canvas', (s) => s.projects()),
          courses: await optional('exam', (s) => s.projects()),
          libraries: await optional('knowledge', (s) => s.libraries(workspace, signal)),
          issues,
        }
      }
      case 'canvases':
        return services.get('canvas').canvases(p.projectId)
      case 'cards':
        return services.get('canvas').cards(p.target)
      case 'stocks':
        return services.get('stock').search(p.query)
      case 'bind':
        return settings.bind(sessionId, p.selection, signal)
      case 'saveProfile': {
        if (p.profile?.model) {
          const { groups } = await models(ctx)
          if (
            !groups.some(
              (g) =>
                g.id === p.profile.model.provider &&
                g.models.some((m) => m.id === p.profile.model.model),
            )
          )
            throw Error('请从宿主可用模型中选择')
        }
        const saved = await settings.save(workspace, p.profile, signal)
        await chats.syncTitle(workspace, saved)
        return saved
      }
      case 'botMemories':
        return kb().memories({ workspace, scope: 'bot', botId: memoryBot() }, signal)
      case 'remember':
        return kb().remember(
          { workspace, botId: memoryBot(), id: p.id, body: p.body, previous: p.previous },
          signal,
        )
      case 'forget':
        return kb().forget({ workspace, botId: memoryBot(), id: p.id }, signal)
      case 'lookup': {
        const bot = getProfile()
        allowed(bot, 'library')
        const { evidence } = await retrieve(services, workspace, bot, p, signal)
        getProfile()
        return evidence
      }
      case 'quote': {
        const bot = getProfile()
        allowed(bot, 'quote')
        const { period } = effective(bot, { period: p.period })
        return services.get('stock').quote({ databaseId: p.databaseId, symbol: p.symbol, period })
      }
      default:
        throw Error('无法识别此操作')
    }
  }
  return {
    run,
    services,
    settings,
    report: (id, turn) => [tasks.report(id), chats.discussion(id, turn)].filter(Boolean).join('\n'),
    dispatch: tasks.dispatch,
    allowsStep: tasks.allowsStep,
    invite: chats.invite,
    receiver: channel.bridge,
    restore: im.restore,
    close() {
      im.close()
      chats.close()
      tasks.close()
    },
  }
}
