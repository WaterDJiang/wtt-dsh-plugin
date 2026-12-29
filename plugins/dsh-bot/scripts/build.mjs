import { build } from 'esbuild'
import { readFile, writeFile } from 'node:fs/promises'
import manifest from '../package.json' with { type: 'json' }
await build({
  entryPoints: ['src/host.mjs'],
  outdir: 'dist',
  outExtension: { '.js': '.mjs' },
  platform: 'node',
  banner: {
    js: "import { createRequire as wttRequire } from 'node:module'; const require=wttRequire(import.meta.url)",
  },
  format: 'esm',
  target: 'node24',
  bundle: true,
})
const panel = await build({
  entryPoints: ['src/client.jsx'],
  bundle: true,
  format: 'cjs',
  jsx: 'automatic',
  write: false,
  loader: { '.png': 'dataurl' },
  external: ['react', 'react-dom', 'react/jsx-runtime', '@deepseek-ai/dsh-client-ui-primitives'],
})
const css = (
  await Promise.all(['panel', 'team'].map((file) => readFile('src/' + file + '.css', 'utf8')))
).join('\n')
await writeFile(
  'dist/client.js',
  `window.__ModuleLoader__.load({id:${JSON.stringify(manifest.name)},factory:(require)=>{const module={exports:{}};const exports=module.exports;
${panel.outputFiles[0].text}
const plugin=module.exports;return {...plugin,apply(ctx){ctx.effect(()=>{const node=document.createElement('style');node.textContent=${JSON.stringify(css)};document.head.append(node);return ()=>node.remove()});return plugin.apply(ctx)}}}});`,
)

const notices = await Promise.all(
  ['src/vendor/ds-bot/LICENSE', 'src/vendor/ds-bot/NOTICE', 'node_modules/ws/LICENSE'].map((file) =>
    readFile(file, 'utf8'),
  ),
)
await writeFile(
  'dist/THIRD-PARTY.txt',
  [
    'WTT Bot IM uses DS Bot adapters from https://github.com/Fei-Craft/DS-Bot/tree/9f5c1ee38f2e6da145afeed8e3559384089d22b6/ds-bot/src/host/im',
    'Modified for WTT Bot text-only reception, WebSocket injection and mention handling. Bundled with esbuild.',
    notices[0],
    notices[1],
    'ws (MIT)',
    notices[2],
    ...(await Promise.all(
      [
        'pptxgenjs/LICENSE',
        'jszip/LICENSE.markdown',
        'pako/LICENSE',
        'immediate/LICENSE.txt',
        'lie/license.md',
        'setimmediate/LICENSE.txt',
        'readable-stream/LICENSE',
        'safe-buffer/LICENSE',
        'string_decoder/LICENSE',
        'util-deprecate/LICENSE',
        'core-util-is/LICENSE',
        'inherits/LICENSE',
        'isarray/README.md',
        'process-nextick-args/license.md',
      ].map(async (path) => {
        const body = await readFile('node_modules/' + path, 'utf8')
        return (
          path.split('/')[0] +
          '\n' +
          (path.startsWith('isarray')
            ? body.split('## License').at(-1)
            : body.split('GPL version 3')[0])
        )
      }),
    )),
  ].join('\n\n'),
)
