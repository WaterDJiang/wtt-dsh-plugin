// 进程崩溃夹具。独立 SQLite 文件，业务侧单独留存不可覆盖的回执。
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { setTimeout as delay } from 'node:timers/promises'
import { fixture, fakePlanner } from './jobs-fixture.mjs'
const [point, stage] = process.argv.slice(2)
const restore = stage === 'restore'
assert.match(process.cwd(), /[/\\]bot-recovery-[\w-]{6}$/)
assert.match(point, /^(registered|submitted|written|received)$/)
const file = point + '.sqlite'
const external = point + '.json'
const crash = () => process.exit(73)
let close
const s = await fixture(
  {
    after(fn) {
      close = fn
    },
  },
  {
    file,
    restore,
    configure(state) {
      fakePlanner(state)
      const delegate = state.host.wttCanvasV1.delegate
      const original = delegate.submit
      delegate.submit = async (...args) => {
        const { id } = await original(...args)
        const result = {
          id,
          title: '脚本',
          state: 'done',
          steps: [
            {
              title: '剧本',
              state: 'done',
              outputs: [{ cardId: 'one', versionId: 'v1', number: 1 }],
            },
          ],
        }
        fs.writeFileSync(external, JSON.stringify(result), { flag: 'wx', flush: true })
        if (!restore && point === 'submitted') crash()
        return result
      }
      delegate.status = () =>
        fs.existsSync(external) ? JSON.parse(fs.readFileSync(external)) : null
      state.afterWrite = () => {
        fs.writeFileSync(external, JSON.stringify([...state.deliveries]), {
          flag: 'wx',
          flush: true,
        })
        if (!restore && point === 'written') crash()
      }
      if (restore && point === 'written') {
        for (const [key, value] of JSON.parse(fs.readFileSync(external)))
          state.deliveries.set(key, value)
      }
    },
  },
)
const row = () => s.db.prepare('SELECT * FROM bot_outbox').get()
if (!restore) {
  if (point === 'registered') {
    // 首次提交已持久化，后续领取的事务尚未提交就退出。SQLite 在重开时回滚未完成事务。
    s.db.function('fixture_exit', crash)
    s.db.exec(
      "CREATE TEMP TRIGGER fixture BEFORE UPDATE ON bot_outbox WHEN OLD.state='registered' BEGIN SELECT fixture_exit(); END",
    )
  }
  if (point === 'written') await s.approve(await s.until(await s.start()))
  else await s.send('写一份橘猫短剧剧本，放到画布', 'commission-id', 'user', 'a', 1)
  for (let i = 0; i < 100; i++) {
    if (point === 'received' && row()?.state === 'delivered') crash()
    await delay(10)
  }
  throw Error('未达预期的中断点 ' + point)
}
for (let i = 0; i < 120 && row()?.state !== 'delivered'; i++) await delay(10)
const receipt = row()
assert.equal(receipt?.state, 'delivered', point)
assert.equal(receipt.job, receipt.operation)
assert.equal(
  s.db.prepare("SELECT COUNT(*) n FROM bot_transition WHERE state='delivered'").get().n,
  1,
)
assert.equal(s.db.prepare('SELECT COUNT(*) n FROM bot_job').get().n, 1)
assert.equal(s.db.prepare('PRAGMA integrity_check').get().integrity_check, 'ok')
assert.equal(s.submitted, point === 'registered' ? 1 : 0)
assert.equal(s.count, 0)
assert.equal(s.calls.length, 0)
assert.ok(fs.existsSync(external))
close()
