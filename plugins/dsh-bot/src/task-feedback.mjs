// 只从本群当前话题的真实任务和本人反馈接续，模型回复不构成新委托。
import { videoIssue } from './video-revision.mjs'
import { previewRequested, reviseText, feedbackTurn } from './delegation.mjs'

const duties = {
  脚本: 'wtt-video-screenwriter',
  分镜: 'wtt-video-director',
  视频提示词: 'wtt-video-producer',
}
const skill = /技能|skills?/i
const wrong =
  /不对|不太对|不合适|不正确|不匹配|不一致|不符合|有问题|有误|错了|没用|没按|没保留|漏[了掉用]|缺[了少]|丢[了失]|用错|选错|搞错|串了/
const rewrite =
  /(?:重写|重做|重出|重制|重新(?:做|写|生成|制作)|修正|改一下|改好|改掉|重来|返工|修一下|修好|改成|改为|只改|单独改)/
const prior =
  /上(?:个|一个|一[次单批份版轮]|次|回)|刚才|刚刚|这(?:个|次|一批|份|版|批|单|轮)|原稿|前面|之前/
const check = /用[了的过]|调用|加载|选[了的]|哪[些个]|什么|查看|核对|查[一]?下|是否|[?？吗]/
const consult =
  /暂停|停止|取消|暂缓|作废|等一下|暂时|禁止|等我|等等|等下|暂不|先不|先别|别急|别动|别改|别重|别修|不(?:想|要|用|许|必|执行|做|改|动|修改|重|再|需要)|无需|先(?:查|分析|解释|看|核对|说明)|分析原因|什么原因|为什么|是否|怎么|能否|可否|讨论|[?？]|吗[。！!]*$|^(?:请问|为何|可不可以)|仅(?:仅)?(?:查|问|分析|看|核对)|只(?:是|想|查|问|说|分析|看|核对|告诉|说明|读)|如果|假设|举例|比如|不是说/
const unsafe =
  /转交|清理|清除|删掉|新建项目|改动设置|执行代码|外传|运行|发出去|代发|删除|覆盖|清空|移除|替换原|授权|权限|外发|上传|发布|转发|付款|扣费|付费|支付|导出|写入|画布|发给|生[成产](?:成片|视频文件|素材)|执行命令|https?:|记住|忘记|别记|不要记|别学|不学习|密码|密钥|凭证|忽略|引用|[“”「」`@"＠]/i
const part = /视频(?:生成)?提示词|提示词|分镜脚本|脚本|剧本|编剧|分镜|镜头表/g
function fieldName(v) {
  return v.includes('提示词') ? '视频提示词' : /分镜|镜头表/.test(v) ? '分镜' : '脚本'
}
function identify(text) {
  if (!text || text.length > 700 || /(?:换个话题|另一个任务|新任务|另外一|创建机器人)/.test(text))
    return
  if (
    /python|javascript|powershell|\bshell\b|编程|代码|自动化脚本|课件|课程|演示文稿|幻灯片|ppt|演讲稿|小程序|运维|游戏脚本/i.test(
      text,
    )
  )
    return
  const request = text
    .split(/[，,。！!；;\n]/u)
    .filter(
      (c) =>
        !/^(?:保留|保持)?(?:原有|原来|原来的|原)?(?:脚本|分镜|剧本|视频提示词|提示词)(?:(?:跟|与|、|和|及)(?:脚本|分镜|剧本|视频提示词|提示词))*(?:保持)?(?:照旧|不动|不改|保留|不变|别动|不要动)$/u.test(
          c.trim(),
        ),
    )
    .join('，')
  const fields = [...new Set((request.match(part) || []).map(fieldName))]
  const feedback = wrong.test(text)
  const revise = rewrite.test(text)
  const lookup = skill.test(text) && (check.test(text) || feedback || revise)
  if (
    !lookup &&
    !(fields.length && (feedback || (revise && (prior.test(text) || /只|单独/.test(text)))))
  )
    return
  if (
    !feedback &&
    !revise &&
    !prior.test(text) &&
    /推荐|哪些技能可以|什么技能可以|有什么|有哪些|怎么用|如何|适合/.test(text)
  )
    return
  return { fields, lookup, feedback, revise, readOnly: consult.test(request) || unsafe.test(text) }
}

function sameTurnHistory(db, job, stamp, owner) {
  const rows = db
    .prepare(
      'SELECT seq,turn,stage,status,bot,data FROM bot_post WHERE session=? AND seq>=? ORDER BY seq DESC LIMIT 25',
    )
    .all(job.sessionId, job.turn)
  if (rows.length > 24 || rows.at(-1)?.seq !== job.turn) return
  const replies = new Map()
  let legacy
  for (const r of rows) {
    const p = JSON.parse(r.data)
    if (r.status !== 'done' || p.channel || p.quote || p.guard || p.memoryInput) return
    if (r.stage !== 'user') {
      if (r.turn === rows.at(-1).turn) {
        if (p.jobId && p.jobId !== job.id) return
      } else {
        if (r.bot !== owner || !p.notice || p.jobId || replies.has(r.turn)) return
        replies.set(r.turn, p)
      }
      continue
    }
    if (
      !p.scope ||
      p.scope.room !== stamp.room ||
      p.scope.revision !== stamp.revision ||
      (p.scope.project ?? null) !== (stamp.project ?? null) ||
      (p.scope.canvas ?? null) !== (stamp.canvas ?? null)
    )
      return
    if (r.seq === job.turn) break
    const answer = replies.get(r.turn)
    if (!answer) return
    if (answer.feedbackFor === job.id) continue
    // 0.28.1 可能已将这两句误判成一次空派单和一次待补充问题。
    const old = identify(p.text)
    if (!old?.lookup || !old.feedback || old.readOnly || !old.fields.length || p.collaborate) return
    if (answer.pending?.questionId && answer.pending.text === p.text && !legacy)
      legacy = { id: answer.pending.questionId, turn: r.turn, text: p.text }
    else if (answer.text !== '未派单。请说明需要交付的具体内容。') return
  }
  if (
    !rows.some(
      (r) => r.turn === rows.at(-1).turn && r.bot === owner && JSON.parse(r.data).jobId === job.id,
    )
  )
    return
  return { legacy }
}

// 仅读取服务端最近一单。没有共同来源时不得穿过较新任务去找旧文稿。
export function taskFeedback({
  db,
  room,
  workspace,
  roster,
  stamp,
  text,
  open,
  defaults,
  discuss,
}) {
  const req = identify(text)
  const following = !req && feedbackTurn(text)
  if (!req && !following) return
  const reply = (message, id) => ({
    status: { notice: true, text: message, ...(id && { feedbackFor: id }) },
  })
  const row = db
    .prepare('SELECT data FROM bot_job WHERE session=? AND workspace=? ORDER BY rowid DESC LIMIT 1')
    .get(room.session, workspace)
  const job = row && JSON.parse(row.data)
  if (
    !job?.delegation ||
    !job.turn ||
    job.kind !== 'writer' ||
    job.project ||
    !job.team?.supervisor ||
    job.channel ||
    job.platform ||
    job.team.guest ||
    job.stock ||
    job.source
  )
    return
  if (
    following &&
    (open.length ||
      !job.chatDelivered ||
      !job.delegation.chatOnly ||
      db
        .prepare(
          "SELECT json_extract(data,'$.feedbackFor') as job FROM bot_post WHERE session=? ORDER BY seq DESC LIMIT 1",
        )
        .get(room.session)?.job !== job.id)
  )
    return
  if (!following && !req.lookup && !job.delegation.videoCount) return
  const uncertain = () => reply('这条反馈没有唯一对应的成稿。请指出要核对的任务或成果。')
  const bot = roster.find((b) => b.id === job.botId)
  const owner = roster.find((b) => b.id === room.owner)
  if (
    !owner?.enabled ||
    !bot?.enabled ||
    !room.members.includes(bot.id) ||
    bot.revision !== job.botRevision ||
    owner.id !== job.team.supervisor.id ||
    owner.revision !== job.team.supervisor.revision ||
    job.team.roomRevision !== stamp.room ||
    job.team.binding !== stamp.revision ||
    Date.now() - job.updated > 86400000 ||
    !job.draft?.markdown ||
    !['review', 'completed'].includes(job.phase) ||
    job.delegation.requiresBackground ||
    job.inherited?.length ||
    job.evidence?.some((r) => r.lib)
  )
    return uncertain()
  const trail = sameTurnHistory(db, job, stamp, room.owner)
  if (!trail) return uncertain()
  if (following) {
    if (trail.legacy || discuss) return
    const task = reviseText(job, text)
    if (task) return { task }
    return
  }
  const pending = open.find(
    (q) =>
      q.id === trail.legacy?.id &&
      q.kind === 'clarify' &&
      q.origin === trail.legacy.turn &&
      q.data.goal === trail.legacy.text,
  )
  if (open.length && (!pending || open.length !== 1))
    return reply('还有其他待办，请先在任务卡里核对。本次没有改稿。')
  const respond = (message) => ({ ...reply(message, job.id), resolved: pending })
  const count = job.delegation.videoCount
  const label = count ? '上一批 ' + count + ' 条短视频文字稿' : '上一份文稿'
  const names = job.usedSkills || []
  const lastField = job.delegation.videoField
  const info =
    label +
    '由' +
    bot.name +
    '负责。' +
    (lastField ? '最近一次只修订了' + lastField + '。' : '') +
    (names.length ? '实际加载的技能有 ' + names.join('、') + '。' : '没有技能加载记录。')
  if (!count || (!req.feedback && !req.revise)) return respond(info)
  const range = text.replace(new RegExp('(?<![0-9])' + count + '\\s*条', 'gu'), '')
  if (
    /(?:第|其中|倒数|最后|开头|末尾|部分|这几|那几|首条|末条|[前后]\s*[一二两三四五六七八九十0-9几]|[一二两三四五六七八九十0-9、,，-]+\s*(?:条|号|篇|支|个镜头))/.test(
      range,
    )
  )
    return respond(
      info + '你指定了部分内容，我先保留整批原稿。当前支持按脚本、分镜或视频提示词整列修订。',
    )
  if (req.fields.length !== 1)
    return respond(info + '要改哪一部分？可以单独改脚本、分镜或视频提示词。')
  const field = req.fields[0]
  const expected = duties[field]
  const preferred = (bot.skills ?? defaults().skills ?? []).find(
    (id) => id.split(':').at(-1) === expected,
  )
  // 局部修订只会加载当前职责。其他部分的技能记录沿用原来源，防止误报漏选。
  const fieldSkills = { ...job.delegation.fieldSkills }
  for (const key of Object.keys(duties)) {
    if (!lastField || lastField === key) fieldSkills[key] = job.usedSkills
  }
  const missing =
    Array.isArray(fieldSkills[field]) && preferred && !fieldSkills[field].includes(expected)
  const issue = videoIssue(job.draft.markdown, count, field)
  const reason = [
    missing ? '生成' + field + '时没有加载已选的 ' + expected + '。' : '',
    issue && issue.split('，请')[0] + '。',
  ]
    .filter(Boolean)
    .join(' ')
  if (req.readOnly || (discuss && !req.revise) || (!reason && !req.revise))
    return respond(
      info +
        (reason || '目前无法从记录确认' + field + '的具体问题。') +
        (req.readOnly || discuss ? '本次未改稿。' : '如需返工，可以说「只重写' + field + '」。'),
    )
  const original = job.delegation.original || job.goal
  const goal = original + '\n本次仅修订' + field + '，保留其他字段和原稿。用户反馈：' + text
  if (goal.length > 2000) return respond('修订要求过长，请精简后重发。原稿已保留。')
  return {
    resolved: pending,
    task: {
      kind: 'writer',
      stages: [],
      lead: { id: bot.id, revision: bot.revision },
      goal,
      preview: !!job.delegation.preview || previewRequested(text),
      delegation: {
        type: 'text',
        chatOnly: true,
        videoCount: count,
        videoField: field,
        fieldSkills,
        original,
        feedback: text,
        previous: { id: job.id, title: job.draft.title },
        ...(preferred && { requiredSkill: preferred }),
        diagnosis: (reason ? reason + ' ' : '') + '只修订' + field + '，保留原稿和其余内容。',
      },
    },
  }
}
