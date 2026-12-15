import { parentPort, workerData } from 'node:worker_threads'
import { openStore } from './store.mjs'
const store = openStore(workerData.home, workerData.reader)
let queue = workerData.reader ? Promise.resolve() : store.recover()
parentPort.on('message', ({ id, p }) => {
  queue = queue.then(async () => {
    try {
      if (p.until && Date.now() >= p.until) throw Error('已跳过过期查询')
      const value = await store.execute(p)
      parentPort.postMessage({ id, value })
    } catch (e) {
      parentPort.postMessage({ id, error: e.message })
    }
  })
})
await queue
parentPort.postMessage({ ready: true })
