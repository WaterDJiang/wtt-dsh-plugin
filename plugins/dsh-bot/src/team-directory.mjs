import { operationList } from './plugin-operations.mjs'

// 只用当前会话已有的任务元数据。群成员、机器人设置或目标工作区改变后不沿用旧统计。
export function teamDirectory(db, settings, services, sessions) {
  let recent
  return async (session, workspace, people, signal) => {
    const profiles = people.filter((b) => b.enabled && !b.deleted)
    const binding = settings.binding(session)
    const defaults = settings.defaults(workspace)
    const { items } = profiles.some((b) => (b.skills ?? defaults.skills)?.length)
      ? await services.skills.catalog(workspace, signal)
      : { items: [] }
    signal?.throwIfAborted()
    const current = settings.profiles(workspace)
    if (
      sessions.workspace(session) !== workspace ||
      settings.binding(session).revision !== binding.revision ||
      settings.defaults(workspace).revision !== defaults.revision ||
      profiles.some(
        (b) =>
          b.kind !== 'chief' &&
          !current.some((p) => p.id === b.id && p.enabled && b.revision === p.revision),
      )
    )
      throw Error('工作区或成员已变化，请刷新后重试')
    const available = new Map(items.map((s) => [s.id, s.name]))
    const plugins = operationList(
      services,
      profiles.filter((p) => p.kind !== 'chief'),
      binding,
    )
    recent ??= db.prepare(`SELECT phase,json_extract(summary,'$.botId') AS bot,
       json_extract(data,'$.botRevision') AS revision,json_extract(data,'$.team.binding') AS binding,
       json_extract(data,'$.team.roomRevision') AS roomRevision,
       json_extract(data,'$.execution.repairs') AS repairs
       FROM bot_job WHERE workspace=? AND session=? ORDER BY rowid DESC LIMIT 40`)
    const room = db.prepare('SELECT revision FROM bot_room WHERE session=?').get(session)
    const jobs = recent
      .all(workspace, session)
      .filter(
        (row) => row.binding === binding.revision && row.roomRevision === (room?.revision ?? null),
      )
    return profiles.map((b) => {
      const matches = jobs.filter((row) => row.bot === b.id && row.revision === b.revision)
      return {
        ...b,
        availableSkills: (b.skills ?? defaults.skills ?? [])
          .map((id) => available.get(id))
          .filter(Boolean),
        operations: plugins.flatMap((p) =>
          p.actions
            .filter((a) => a.actors.includes(b.id) && !a.actors.includes('xiaowa'))
            .map((a) => a.label),
        ),
        recent: {
          done: matches.filter((j) => j.phase === 'completed').length,
          reworked: matches.filter((j) => j.repairs && j.repairs !== '{}').length,
          busy: matches.some((j) => ['generating', 'publishing', 'running'].includes(j.phase)),
        },
      }
    })
  }
}
