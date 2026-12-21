import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { spawnSync } from 'node:child_process'
import { DatabaseSync } from 'node:sqlite'

test('A21 真实子进程退出、文件库恢复，四处中断各十轮，业务插件回执固定且不可重写', () => {
  const script = join(import.meta.dirname, 'crash-runner.mjs')
  for (let round = 1; round <= 10; round++) {
    const cwd = mkdtempSync(join(tmpdir(), 'bot-recovery-'))
    for (const [point, state] of Object.entries({
      registered: 'registered',
      submitted: 'submitted',
      written: 'submitted',
      received: 'delivered',
    })) {
      for (const stage of ['crash', 'restore']) {
        const run = spawnSync(process.execPath, [script, point, stage], {
          cwd,
          encoding: 'utf8',
          timeout: 7000,
        })
        assert.equal(
          run.status,
          stage === 'crash' ? 73 : 0,
          point + ' ' + stage + ' ' + (run.error || run.stderr),
        )
        const db = new DatabaseSync(join(cwd, point + '.sqlite'), { readOnly: true })
        assert.equal(
          db.prepare('SELECT state FROM bot_outbox').get()?.state,
          stage === 'crash' ? state : 'delivered',
          point,
        )
        db.close()
      }
    }
    console.log('A21', round, 'registered submitted written received')
  }
})
