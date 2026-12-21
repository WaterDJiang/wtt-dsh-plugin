import { examActions } from './agent-actions.mjs';
import { join } from 'node:path';
import { homedir } from 'node:os';
import { openStore } from './store.mjs';
export const name = 'wtt-course-exam';
export const inject = ['connection'];
function generationResponse(store, payload, requestSignal) {
  const cancel = new AbortController();
  const signal = AbortSignal.any([requestSignal, cancel.signal]);
  const encoder = new TextEncoder();
  const body = new ReadableStream({
    async start(controller) {
      const send = (event) => {
        if (!cancel.signal.aborted) controller.enqueue(encoder.encode(JSON.stringify(event) + '\n'));
      };
      try {
        const result = await store.dispatch(payload, signal, (completed, total) => send({ completed, total }));
        send({ result });
      } catch (error) {
        send({ error: error.message });
      } finally {
        if (!cancel.signal.aborted) controller.close();
      }
    },
    cancel(reason) { cancel.abort(reason); },
  });
  return new Response(body, {
    headers: { 'content-type': 'application/x-ndjson', 'cache-control': 'no-store' },
  });
}

export function apply(ctx) {
  const store = openStore(
    join(process.env.DSH_HOME || join(homedir(), '.dsh'), name),
    ctx,
  );
  ctx.effect(() => () => store.close());
  ctx.provide?.('wttExamV1', {...store.bot,agent:examActions(store)});
  ctx.effect(() =>
    ctx.connection.fetch.register({
      path: '/api/wtt-course-exam',
      methods: ['POST'],
      requestBody: 'buffered',
      async fetch(req) {
        try {
          if (req.headers.get('x-wtt-exam') !== '1')
            throw Error('无效的插件请求');
          const body = await req.text();
          if (body.length > 18000000) throw Error('材料过大');
          const payload = JSON.parse(body);
          if (req.headers.get('accept') === 'application/x-ndjson' &&
              (['generate', 'fillBank'].includes(payload.action) || (payload.action === 'reusePaper' && payload.mode === 'fresh'))) {
            return generationResponse(store, payload, req.signal);
          }
          return Response.json(
            await store.dispatch(payload, req.signal),
            { headers: { 'cache-control': 'no-store' } },
          );
        } catch (e) {
          return Response.json({ error: e.message }, { status: 400 });
        }
      },
    }),
  );
}
