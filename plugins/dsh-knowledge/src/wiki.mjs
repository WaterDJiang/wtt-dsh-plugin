import { readdir, readFile, lstat, realpath } from 'node:fs/promises'
import {
  join,
  dirname,
  relative,
  isAbsolute,
  resolve,
  basename,
  extname,
  sep,
} from 'node:path'
export function inside(root, file) {
  const part = relative(root, file)
  return part !== '..' && !part.startsWith('..' + sep) && !isAbsolute(part)
}
export async function checked(root, file) {
  const path = resolve(root, file)
  if (!inside(root, path) || (await realpath(path)) !== path)
    throw Error('来源已移动或为链接')
  const s = await lstat(path)
  if (!s.isFile() || s.size > 20971520) throw Error('文件不可用或超过 20 MiB')
  return s
}
const ignored = new Set([
  'node_modules',
  'dist',
  'build',
  'vendor',
  'raw',
  'assets',
  'scripts',
  'reports',
  '__pycache__',
])
export const stampOf = (st) => st.size + ':' + st.mtimeMs + ':' + st.ctimeMs
export async function discover(root, cache = new Map()) {
  if (
    !isAbsolute(root) ||
    root === dirname(root) ||
    (await realpath(root)) !== root
  )
    throw Error('请使用真实的知识库目录')
  const found = new Set(),
    aliases = new Map(),
    linked = new Set(),
    missing = new Set()
  let count = 0
  async function walk(dir) {
    for (const e of await readdir(dir, { withFileTypes: true })) {
      if (++count > 50000) throw Error('目录超过五万项，请选择较小的子目录')
      if (
        e.name.startsWith('.') ||
        e.isSymbolicLink() ||
        ignored.has(e.name) ||
        /^(?:AGENTS|CLAUDE|log|lint-.*|_module-summary)\.md$/i.test(e.name)
      )
        continue
      const path = join(dir, e.name)
      if (e.isDirectory()) await walk(path)
      else if (e.isFile() && /\.(?:mdx?|markdown|txt)$/i.test(e.name)) {
        const key = basename(path, extname(path))
        aliases.set(key, aliases.has(key) ? null : path)
        found.add(path)
      }
    }
  }
  await walk(root)
  const entry = [
    'wiki/indexes/index.md',
    'wiki/index.md',
    'indexes/index.md',
    'index.md',
    'INDEX.md',
  ]
    .map((k) => join(root, k))
    .find((p) => found.has(p))
  if (!entry) throw Error('未找到 index.md，请选择 Wiki 根目录')
  const links = new Map()
  function resolveLink(target, file, wiki) {
    let t = target.split(/[|#]/)[0].trim()
    if (!t || isAbsolute(t) || /^\w+:/.test(t)) return
    try {
      t = decodeURIComponent(t)
    } catch {
      return
    }
    if (isAbsolute(t) || /^\w+:/.test(t)) return
    if (!wiki && !/\.(?:mdx?|markdown|txt)$/i.test(t)) return
    const ref = /\.(?:mdx?|markdown|txt)$/i.test(t) ? t : t + '.md'
    const paths = [
      ...new Set(
        [dirname(file), root, join(root, 'wiki')]
          .map((d) => resolve(d, ref))
          .filter((p) => found.has(p)),
      ),
    ]
    const hit =
      paths.length === 1
        ? paths[0]
        : paths.length === 0 && wiki && !/[\\/]/.test(t)
          ? aliases.get(basename(ref, extname(ref)))
          : null
    if (!hit) {
      missing.add(t)
      return
    }
    if (hit !== file && hit !== entry) {
      linked.add(hit)
      if (file !== entry) {
        if (!links.has(file)) links.set(file, new Set())
        links.get(file).add(hit)
      }
    }
  }
  function scan(file, s) {
    for (const m of s.matchAll(
      /\]\(([^)\n]+)\)|\[\[([^\]\n]+)\]\]|(?:→|->)\s*`?([^|\n`]+?\.md)\b/gu,
    ))
      resolveLink(m[1] || m[2] || m[3], file, !!m[2])
  }
  const indexStamp = stampOf(await checked(root, entry))
  scan(entry, await readFile(entry, 'utf8'))
  const direct = new Set(linked)
  for (const file of direct) {
    if (!/\.md$/i.test(file)) continue
    try {
      const st = await checked(root, file)
      const cached = cache.get(relative(root, file))
      if (cached?.stamp === stampOf(st) && cached.direct) {
        for (const key of JSON.parse(cached.links))
          resolveLink(key, file, false)
      } else if (st.size <= 524288) scan(file, await readFile(file, 'utf8'))
    } catch {
      missing.add(relative(root, file))
    }
  }
  const indexRel = relative(root, entry)
  const records = []
  for (const file of found) {
    const key = relative(root, file)
    if (
      file === entry ||
      /(^|[\\/])(indexes|views)[\\/]/i.test(key) ||
      /^index\.md$/i.test(basename(file))
    )
      continue
    if (
      !linked.has(file) &&
      !/^(?:wiki[\\/](?:cases|models|concepts|summaries|materials|notes|kps)|知识点分类库)[\\/]/i.test(
        key,
      )
    )
      continue
    records.push({
      key,
      direct: direct.has(file),
      linked: linked.has(file),
      links: [...(links.get(file) || [])]
        .slice(0, 50)
        .map((t) => relative(root, t)),
    })
  }
  return { records, indexRel, indexStamp, missing: [...missing].slice(0, 20) }
}
