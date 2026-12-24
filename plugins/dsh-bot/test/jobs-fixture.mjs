import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { randomUUID } from 'node:crypto'
import { controller } from '../src/controller.mjs'

const model = { provider: 'local', model: 'scripted' }
const sleep = () => new Promise((resolve) => setImmediate(resolve))
export async function fixture(t, { file = ':memory:', restore = false, configure } = {}) {
  const db = new DatabaseSync(file)
  if (!restore)
    db.exec(
      "CREATE TABLE bot_session(id TEXT PRIMARY KEY);INSERT INTO bot_session VALUES ('a'),('b')",
    )
  const calls = [],
    deliveries = new Map()
  const target = { projectId: 'P', canvasId: 'C', title: '课程' }
  const course = { id: 'E', name: '入门', epoch: null }
  const state = {
    db,
    calls,
    deliveries,
    epoch: 0,
    head: 'V3',
    count: 0,
    body: '开会前用一句话说明目标。',
  }
  const source = {
    ...target,
    cardId: 'card',
    nodeId: 'node',
    versionId: 'V3',
    number: 3,
    hash: 'b'.repeat(64),
    type: 'pptx',
    title: '会议',
  }
  const host = (state.host = {
    agentDefaultModel: { currentSelection: () => model },
    llm: {
      async prepareCall() {
        await state.onPrepare?.()
        return {
          config: {},
          async *stream({ messages }) {
            const data = JSON.parse(messages[0].content[0].text)
            calls.push(data)
            await state.wait?.promise
            if (data.task === 'wtt-chat') {
              yield { type: 'text-delta', text: state.reply || '收到' }
              return
            }
            if (data.task === 'wtt-orchestrate') {
              yield {
                type: 'text-delta',
                text: JSON.stringify({
                  action: state.routing || 'delegate',
                  writerId: state.writerId,
                  question: state.question || '补充主题',
                  outputs: ['剧本'],
                }),
              }
              return
            }
            if (data.task === 'wtt-revision-check') {
              yield { type: 'text-delta', text: JSON.stringify(state.result(data)) }
              return
            }
            if (data.task === 'wtt-owner-review') {
              yield {
                type: 'text-delta',
                text: JSON.stringify(
                  state.ownerReview?.(data) || { action: 'accept', reason: '核对完整' },
                ),
              }
              return
            }
            if (data.task === 'wtt-plan') {
              const steps = data.stages.map((stage, i) => ({
                instruction: '只做' + stage,
                id: state.illegal
                  ? 'nobody'
                  : data.candidates.find((p) => p.name === data.named[i])?.id || 'writer',
              }))
              yield { type: 'text-delta', text: JSON.stringify({ steps }) }
              return
            }
            const refs = data.options.cite
              ? [{ id: 'K1', quote: state.forge ? '虚构的来源不应通过' : state.body }]
              : []
            const pages = Array.from({ length: data.pageCount }, () => ({
              title: '准备',
              lead: '对齐目标',
              layout: 'steps',
              points: ['确认参会范围', '明确分工'],
              refs,
              notes: '现场提问',
            }))
            yield {
              type: 'text-delta',
              text: JSON.stringify({
                title: '会议',
                markdown: data.assignment?.step || '示例',
                ...(data.assignment?.final &&
                  data.delegation?.owner && {
                    review: { action: 'accept', reason: '核对任务要求' },
                  }),
                ...state.result?.(data),
                refs,
                pages,
              }),
            }
          },
        }
      },
    },
    wttCanvasV1: {
      api: 1,
      id: 'wtt-creation-workbench',
      projects: () => [{ id: 'P', name: '项目' }],
      check: (o) => ({ ...target, canvasId: o.canvasId }),
      checkTemplate() {},
      cards: () => [{ ...source, headVersionId: state.head, versions: [{ versionId: 'V3' }] }],
      async read() {
        return { source: { ...source, headVersionId: state.head }, text: '已采用的第三版' }
      },
      receipt: (r) => deliveries.get(r.operationId),
      async publish(r, guard) {
        await guard()
        state.count++
        const result = {
          source: { ...source, headVersionId: state.head },
          validation: { operationId: r.operationId },
        }
        deliveries.set(r.operationId, result)
        await state.afterWrite?.()
        if (state.lost) throw Error('响应丢失')
        return result
      },
    },
    wttExamV1: {
      api: 1,
      id: 'wtt-course-exam',
      projects: () => [course],
      check: () => course,
      async preview({ document, count, beforeSend }) {
        await beforeSend()
        calls.push({ document })
        return Array(count).fill({ stem: '题目' })
      },
      receipt: (r) => deliveries.get(r.operationId),
      publish(r) {
        state.count++
        const result = { operationId: r.operationId, paperId: 'paper', source: r.source }
        deliveries.set(r.operationId, result)
        return result
      },
    },
    wttKnowledgeV1: {
      api: 1,
      id: 'wtt-knowledge',
      libraries: () => [{ id: 1, enabled: true }],
      revision: () => state.epoch,
      memories: () => [{ body: '只作语言偏好' }],
      preview: async () => {
        if (state.revoked) throw Error('已撤权')
      },
      search: async () => [
        {
          lib: 1,
          library: '手册',
          title: '会议准备',
          path: '会议.md',
          hash: '9',
          body: state.body,
        },
      ],
    },
  })
  configure?.(state)
  const sessions = {
    native: (id) => id === 'a',
    conversationIds: () => ['a', 'b'],
    workspace: (id) => (['a', 'b'].includes(id) ? 'workspace' : null),
  }
  const open = () => controller({ get: (key) => host[key] }, db, sessions, null)
  let hub = open()
  state.allowed = (...a) => hub.allowsStep(...a)
  state.restart = () => {
    hub.close()
    hub = open()
  }
  t.after(() => {
    hub.close()
    db.close()
  })
  const api = (state.api = (action, fields = {}, signal = new AbortController().signal) =>
    hub.run({ action, sessionId: 'a', ...fields }, signal))
  if (!restore) {
    await api('bind', { selection: { canvas: target, course, revision: 0 } })
    const profile = (await api('context')).profiles[0]
    state.profile = await api('saveProfile', {
      profile: { ...profile, libraries: [{ id: 1, mode: 'cite' }] },
    })
  }
  state.start = (extra) =>
    api('start', {
      id: randomUUID(),
      confirmed: true,
      botId: 'lesson',
      botRevision: 1,
      goal: '会议流程',
      model,
      bindingRevision: 1,
      ...extra,
    })
  state.until = async ({ id }, phase = 'review') => {
    for (let i = 0; i < 50; i++) {
      await sleep()
      const j = await api('job', { id })
      if (j.phase === phase) return j
      if (!['generating', 'publishing'].includes(j.phase))
        throw Error(j.phase + ' ' + j.error + ' ' + j.blocked)
    }
    throw Error('timeout ' + phase)
  }
  state.approve = ({ id, revision }, opts) =>
    api('approve', { id, revision, confirmed: true, ...opts })
  state.send = (text, rpcId = randomUUID(), kind = 'user', sid = 'a', turn) =>
    hub.dispatch(
      sid,
      { source: { kind, rpcId }, content: [{ type: 'text', text }] },
      new AbortController().signal,
      turn,
    )
  state.dispatch = (...args) => hub.dispatch(...args)
  state.report = () => hub.report('a')
  return state
}

export function fakePlanner(s) {
  const steps = [{ title: '剧本', instruction: '写剧本', state: 'ready', outputs: [] }]
  s.submitted = 0
  s.host.wttCanvasV1.delegate = {
    async prepare({ goal }) {
      s.planned = goal
      return { title: '短剧', steps }
    },
    async submit({ id, target }, plan, check) {
      await check()
      assert.equal(s.allowed(id, target.canvasId), true)
      s.submitted++
      return (s.live = { id, title: plan.title, state: 'running', steps })
    },
    status: () => s.live,
    async control({ id }, cmd) {
      assert.equal(id, s.live.id)
      s.live.state = { pause: 'paused', resume: 'running', stop: 'stopped' }[cmd]
      return s.live
    },
  }
}
