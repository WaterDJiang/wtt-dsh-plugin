import { nativeRequest } from './routes.mjs'
// 使用宿主为本轮过滤后的技能目录，不读取技能正文、磁盘目录或其他会话。
function currentSkills(agent, messages) {
  for (const m of [...messages].reverse())
    if (m.source?.kind === 'skill-catalog') return m.source.entries || []
  const session = agent.session
  if (!session?.surface?.nodes || !session.eventAt) return []
  const visible = session.surface.nodes
  for (let i = visible.length - 1; i >= 0; i--) {
    const event = session.eventAt(visible[i])
    if (event?.type === 'user/message' && event.data?.source?.kind === 'skill-catalog')
      return event.data.source.entries || []
  }
  return []
}

export function discover(ctx, agent, messages, goal) {
  const names = (items) => [
    ...new Set(
      items.map((x) => x.name).filter((x) => typeof x === 'string' && /^[\w.:/-]{1,100}$/.test(x)),
    ),
  ]
  const tools = names((agent.ctx || ctx).get('tools')?.getAll(agent) || [])
  const skills = tools.includes('skill') ? names(currentSkills(agent, messages)) : []
  const special = nativeRequest(goal)
  const words = new Set(goal.toLowerCase().match(/[a-z0-9_:/.-]+/g) || [])
  const explicit = [...skills, ...tools].find((n) => n.length >= 3 && words.has(n.toLowerCase()))
  const native = !!(special || explicit) && !/[@＠]/.test(goal)
  return {
    tools,
    skills,
    explicit,
    native,
    text: [
      native && tools.length ? '本轮工具名：' + tools.slice(0, 80).join('、') : '',
      skills.length && '可按需加载的技能：' + skills.slice(0, 80).join('、'),
      skills.length &&
        '交付时按当前目标和相关的流程偏好决定需要的技能。用 skill 按需逐项加载，先形成实际产物，再根据产物选择后续方法。只改一处就复用其余成果。目录、加载记录和计划不能充当执行结果。',
      explicit ? '用户提到本轮可用能力 ' + explicit + '。' : '',
      native
        ? '根据用户所需格式与本轮工具和技能说明选择。只有实际返回并核对过的产物可以传给下一步。无法取得逐页原文或真实版本时需明确说明，不能声称已交接到题库。'
        : '',
    ]
      .filter(Boolean)
      .join('\n'),
  }
}

export async function inventory(ctx) {
  const service = ctx.get('pluginInventory')
  if (!service?.list) return { available: false, entries: [] }
  const { entries } = await service.list()
  return {
    available: true,
    entries: entries
      .filter(
        (e) =>
          typeof e.moduleName === 'string' &&
          /^(?:@[\w.-]+\/)?[\w.-]+$/.test(e.moduleName) &&
          !e.moduleName.startsWith('@deepseek-ai/'),
      )
      .map((e) => ({
        name: e.moduleName,
        ...(typeof e.version === 'string' &&
          /^\d+\.\d+\.\d+[-.\w+]*$/.test(e.version) && { version: e.version }),
        status: !e.enabled
          ? '未启用'
          : e.fiberPhase === 'active'
            ? '已启用'
            : e.fiberPhase === 'failed'
              ? '启动失败'
              : '未就绪',
      })),
  }
}
