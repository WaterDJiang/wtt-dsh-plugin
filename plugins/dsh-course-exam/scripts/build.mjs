import { build } from 'esbuild';
import { mkdir, readFile, writeFile, copyFile } from 'node:fs/promises';

await mkdir('dist', { recursive: true });
await build({
  entryPoints: ['src/host.mjs'],
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node24',
  outfile: 'dist/host.mjs',
});
await copyFile('node_modules/katex/LICENSE','dist/katex-LICENSE.txt');
await copyFile('src/convert.py', 'dist/convert.py');
const css = await readFile('src/panel.css', 'utf8');
const client = await build({
  entryPoints: ['src/client.jsx'],
  bundle: true,
  write: false,
  format: 'cjs',
  target: 'es2022',
  jsx: 'automatic',
  loader: { '.png': 'dataurl' },
  external: [
    'react',
    'react/jsx-runtime',
    '@deepseek-ai/dsh-client-ui-primitives',
  ],
});
await writeFile(
  'dist/client.js',
  `window.__ModuleLoader__.load({id:"@wtt/dsh-course-exam",factory:(require)=>{const module={exports:{}};const exports=module.exports;\n${client.outputFiles[0].text}\nconst plugin=module.exports;return {...plugin,apply(ctx){ctx.effect(()=>{const style=document.createElement('style');style.textContent=${JSON.stringify(css)};document.head.append(style);return ()=>style.remove()});return plugin.apply(ctx)}}}});`,
);
