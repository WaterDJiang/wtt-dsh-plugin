import { build } from 'esbuild'
import { readFile, writeFile } from 'node:fs/promises'
import manifest from '../package.json' with { type: 'json' }
await build({
  entryPoints: ['src/host.mjs'],
  outdir: 'dist',
  outExtension: { '.js': '.mjs' },
  platform: 'node',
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
  external: ['react', 'react/jsx-runtime', '@deepseek-ai/dsh-client-ui-primitives'],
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
