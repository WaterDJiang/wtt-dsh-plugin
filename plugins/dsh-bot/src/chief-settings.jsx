import React, { useEffect, useId, useState } from 'react'
import { SegmentedControl } from '@deepseek-ai/dsh-client-ui-primitives'
import { Block, Btn, ErrorText, Field, Input, Toggle, botArgs, useLoad } from './task-common.jsx'
import { Face, Glyph } from './entry.jsx'
import { avatars } from './profiles.mjs'
import { personaLimits, personaPresets } from './persona.mjs'

const sections = [
  { value: 'persona', label: '人格与技能' },
  { value: 'portrait', label: '小瓦眼中的我' },
]

function Persona({ bot, patch, busy }) {
  const [picking, pick] = useState(false)
  const persona = bot.persona || {}
  const change = (values) => patch({ persona: { ...persona, ...values } })
  const face = { id: bot.id, name: bot.name, alias: persona.alias, avatar: persona.avatar }
  const field = (key, label, placeholder, rows) => {
    const props = {
      'aria-label': label,
      disabled: busy,
      maxLength: personaLimits[key],
      placeholder,
      value: persona[key] || '',
      onChange: (e) => change({ [key]: e.target.value }),
    }
    return (
      <Field label={label}>
        {rows ? <textarea {...props} rows={rows} /> : <Input {...props} />}
        {props.value.length >= props.maxLength * 0.9 && (
          <small role="status">
            {props.value.length} / {props.maxLength}
          </small>
        )}
      </Field>
    )
  }
  return (
    <Block>
      <div className="wb-identity">
        <button
          type="button"
          className="wb-avatar"
          aria-label="选择头像"
          title="选择头像"
          disabled={busy}
          aria-expanded={picking}
          onClick={() => pick(!picking)}
        >
          <Face bot={face} size={40} />
          <Glyph name="down" size={13} />
        </button>
        {field('alias', '小瓦昵称', '小瓦')}
      </div>
      {picking && (
        <div className="wb-actions wb-avatars" role="group" aria-label="可选头像">
          {Object.entries({ '': '默认头像', ...avatars }).map(([avatar, label]) => (
            <button
              key={avatar}
              type="button"
              aria-label={label}
              title={label}
              disabled={busy}
              aria-pressed={(persona.avatar || '') === avatar}
              onClick={() => {
                change({ avatar })
                pick(false)
              }}
            >
              <Face bot={{ ...face, avatar }} size={30} />
            </button>
          ))}
        </div>
      )}
      {field('address', '主聊中怎么称呼我', '留空时自然称呼')}
      {field('intro', '角色介绍', '你是我的私人助理，负责组织团队并检查交付成果。', 2)}
      <small>工作区内的小瓦共用角色和人格。群聊仍用 @小瓦，私人称呼只在主聊使用。</small>
      <div className="wb-row">
        <h3>人格预设</h3>
        <Btn
          quiet
          disabled={busy || !Object.values(persona).some(Boolean)}
          title="重置昵称、头像、称呼和人格，保留技能与记忆"
          run={() => patch({ persona: {} })}
        >
          恢复默认人格
        </Btn>
      </div>
      <div className="wb-actions wb-chief-presets" role="group" aria-label="人格预设">
        {personaPresets.map(({ name, values }) => (
          <Btn
            key={name}
            disabled={busy}
            aria-pressed={Object.entries(values).every(([k, v]) => v === persona[k])}
            run={() => change(values)}
          >
            {name}
          </Btn>
        ))}
      </div>
      {field(
        'personality',
        '性格特点',
        '独立思考，遇到有问题的假设直接指出，并给出更好的选择。',
        3,
      )}
      {field('style', '沟通风格', '先说结论，日常回复简短，复杂问题给出判断依据。', 2)}
      {field('principles', '做事原则', '先交付可用的成品，明确标出未核实的信息。', 2)}
      {field('teamwork', '团队管理', '按专长分工，重要文稿请另一位成员复核。', 2)}
    </Block>
  )
}

export function Promote({ bot, note, call, perform, busy }) {
  const [status, set] = useState('')
  if (status) return <small role="status">{status}</small>
  return (
    <Btn
      quiet
      disabled={busy}
      run={() => {
        if (
          window.confirm(
            '把这条记忆复制到当前工作区的知识库？默认不共享，之后两边分别管理。\n\n' + note.body,
          )
        )
          perform(async () => {
            const r = await call('promoteMemory', {
              ...botArgs(bot),
              confirmed: true,
              id: note.id,
              updated: note.updated,
            })
            set(r.existing ? '知识库已有此条' : '已沉淀到知识库')
          })
      }}
    >
      沉淀到知识库
    </Btn>
  )
}
function Portrait({ bot, call, busy, structured, perform, nonce, draft, edit }) {
  const [round, refresh] = useState(0)
  const [notice, tell] = useState('')
  const [confirm, ask] = useState(null)
  const args = { ...botArgs(bot), portrait: true }
  const { value, error } = useLoad([bot.revision, nonce, round].join(':'), () =>
    call('manageMemories', args),
  )
  useEffect(() => {
    const reload = () => refresh((n) => n + 1)
    window.addEventListener('wtt-memory-refresh', reload)
    return () => window.removeEventListener('wtt-memory-refresh', reload)
  }, [])
  const groups = new Map()
  for (const note of value || []) {
    const category = note.category || '其他偏好'
    if (!groups.has(category)) groups.set(category, [])
    groups.get(category).push(note)
  }
  const update = (forget) =>
    perform(async () => {
      tell('')
      await call(forget ? 'forgetMemory' : 'saveMemory', {
        ...args,
        confirmed: true,
        ...(forget ? { id: confirm.id, updated: confirm.updated } : draft),
      })
      tell(forget ? '已遗忘' : draft.id ? '记忆已更新' : '已记住')
      if (!forget) edit({ body: '' })
      ask(null)
    })
  const editor = (
    <div className="wb-stack">
      <Field label={draft.id ? '修改偏好' : '添加偏好'}>
        <textarea
          rows={2}
          value={draft.body}
          aria-label={draft.id ? '修改偏好' : '添加偏好'}
          maxLength={1200}
          disabled={busy}
          placeholder="例如，写课程大纲时先给案例，再讲原理"
          onChange={(e) => {
            tell('')
            edit({ ...draft, body: e.target.value })
          }}
        />
      </Field>
      <div className="wb-actions">
        <Btn
          disabled={busy || !draft.body.trim() || draft.body.trim() === draft.previous}
          run={() => update(false)}
        >
          {draft.id ? '保存修改' : '记住偏好'}
        </Btn>
        {draft.id && (
          <Btn quiet disabled={busy} run={() => edit({ body: '' })}>
            取消
          </Btn>
        )}
      </div>
    </div>
  )
  return (
    <>
      <ErrorText>{error}</ErrorText>
      {!value && !error && <small role="status">正在读取专属记忆…</small>}
      {value && !draft.id && editor}
      {notice && <small role="status">{notice}</small>}
      {value?.length === 0 && <small>还没有专属记忆</small>}
      {value && draft.id && !value.some((n) => n.id === draft.id) && (
        <div className="wb-actions">
          这条记忆已移除。
          <Btn quiet run={() => edit({ body: '' })}>
            关闭编辑
          </Btn>
        </div>
      )}
      {Array.from(groups, ([category, notes]) => (
        <Block key={category} title={category}>
          {notes.map((note) => (
            <article key={note.id} className="wb-chief-note">
              {draft.id === note.id ? editor : <p>{note.body}</p>}
              <div className="wb-row">
                <small>
                  {note.sourceLabel || '来源未知'}
                  {note.updated > 0 &&
                    ' · ' + new Date(note.updated).toLocaleString('zh-CN', { hour12: false })}
                </small>
                {confirm?.id === note.id && confirm.updated === note.updated ? (
                  <div className="wb-actions">
                    <span>同时移除原记忆？</span>
                    <Btn disabled={busy} run={() => update(true)}>
                      确认遗忘
                    </Btn>
                    <Btn quiet disabled={busy} run={() => ask(null)}>
                      取消
                    </Btn>
                  </div>
                ) : (
                  draft.id !== note.id && (
                    <div className="wb-actions">
                      <Btn
                        quiet
                        disabled={busy || !!draft.body || !!draft.id}
                        run={() => {
                          ask(null)
                          tell('')
                          edit({
                            id: note.id,
                            updated: note.updated,
                            body: note.body,
                            previous: note.body,
                          })
                        }}
                      >
                        编辑
                      </Btn>
                      {structured && (
                        <Promote key={note.updated} {...{ bot, note, call, perform, busy }} />
                      )}
                      <Btn quiet disabled={busy || !!draft.id} run={() => ask(note)}>
                        遗忘
                      </Btn>
                    </div>
                  )
                )}
              </div>
            </article>
          ))}
        </Block>
      ))}
    </>
  )
}

export function ChiefSettings({ bot, patch, skills, data, call, perform, busy, openLearning }) {
  const id = useId()
  const [section, select] = useState('persona')
  const [draft, edit] = useState({ body: '' })
  return (
    <>
      <SegmentedControl
        id={id}
        label="小瓦设置"
        options={sections}
        value={section}
        disabled={busy}
        onChange={select}
      />
      <div
        className="wb-stack"
        role="tabpanel"
        id={id + '-' + section + '-panel'}
        aria-labelledby={id + '-' + section}
      >
        {section === 'persona' ? (
          <>
            <Persona {...{ bot, patch, busy }} />
            {skills}
            <Block title="模型与权限">
              <small>
                主聊模型和交付权限在对话输入框中选择。规划和自检跟随任务模型，评审成员可在其机器人设置中单独选模型。
              </small>
              <small>新增费用、外发、覆盖删除和权限变更仍需确认。</small>
            </Block>
          </>
        ) : (
          <>
            <Block
              title="专属记忆"
              action={
                <Btn quiet run={openLearning} disabled={busy}>
                  记忆与学习
                </Btn>
              }
            >
              <Toggle
                label="主对话自动读取专属记忆"
                value={bot.recall}
                disabled={busy}
                on={(recall) => patch({ recall })}
              />
              {data.capabilities.some((c) => c.structured) && (
                <Toggle
                  label="主对话引用知识库授权的结构化资料"
                  value={bot.structured !== false}
                  disabled={busy}
                  on={(structured) => patch({ structured })}
                />
              )}
              {!bot.recall &&
                bot.inheritDelegated !== false &&
                (!bot.revision || bot.inheritDelegated) && (
                  <div className="wb-row">
                    <small>全权委托仍按当次授权使用任务偏好</small>
                    <Btn disabled={busy} run={() => patch({ inheritDelegated: false })}>
                      委托时也不读取
                    </Btn>
                  </div>
                )}
              <small>
                按小瓦已保存的专属记忆归类。添加、修改和遗忘直接更新原记忆，不会开启自动读取。
              </small>
            </Block>
            <Portrait
              {...{ bot, call, perform, busy, draft, edit }}
              structured={data.capabilities.some((c) => c.structured)}
              nonce={data.nonce}
            />
          </>
        )}
      </div>
    </>
  )
}
