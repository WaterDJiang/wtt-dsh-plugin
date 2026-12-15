import { extname, basename } from 'node:path'
const zh = new Intl.Segmenter('zh', { granularity: 'word' })
const stop = new Set(
  '请问 麻烦 可以 需要 什么 怎么 哪些 如何 能否 能不能 为什么 多少 哪个 哪家 什么时候 哪里 怎么样 能够 帮我 介绍 总结 这个 那个 有哪些 根据 以及 我们 大家 这样 什么样 一个 一种 使用 找到 有何 有什么 怎么办 有没有 关于 提供 可否 怎样 帮忙 之前 之后 还是 具体 等等 是什么 说明 有没有 想看 一下 几个 里面 哪儿 叫做 叫什 做什么 时候'.split(
    ' ',
  ),
)
const filler =
  /(?:能不能|什么时候|怎么样|什么样|为什么|有没有|有哪些|是什么|有什么|可不可以|如何|怎么|什么|多少|哪些|几个|什么|哪家|哪个|哪里|帮我|一下|请问|能否|怎样|有何|可否|能做|应该|需要|可以|能不能|[的了呢么吗请])/gu
// Only expand common vocabulary at query time. The stored words stay faithful to the document.
const equivalents = [
  ['人工智能', 'ai'],
  ['智能体', 'agent'],
  ['大语言模型', 'llm', '大模型'],
  ['检索增强生成', 'rag'],
  ['技能', 'skill'],
  ['提示词', 'prompt'],
  ['工作流', 'workflow'],
  ['知识库', 'wiki'],
  ['软件开发', '软件工程', 'sdlc'],
  ['编程人员', '程序员', '开发者'],
  ['演示文稿', '幻灯片', 'ppt'],
  ['原生', 'native'],
  ['辅助', 'assisted'],
  ['应用', '落地'],
  ['风控', '风险控制', '风险管理'],
  ['建行', '建设银行'],
  ['工行', '工商银行'],
  ['中行', '中国银行'],
  ['农行', '农业银行'],
  ['招行', '招商银行'],
  ['授权', '委派', '分配'],
  ['视频', '影片', '短片'],
  ['销售', '营销'],
  ['员工', '职员'],
  ['评估', '评价', '考量'],
  ['效率', '效能'],
  ['成果', '产出'],
  ['半小时', '30分钟'],
]
function tokens(text) {
  const out = []
  for (const { segment, isWordLike } of zh.segment(text)) {
    if (
      isWordLike &&
      !stop.has(segment) &&
      (segment.length > 1 || /^[a-z0-9]$/.test(segment))
    )
      out.push(segment)
  }
  return out
}
function pairs(text) {
  const out = []
  for (const m of text.matchAll(/[\p{Script=Han}]{2,}/gu)) {
    for (let i = 1; i < m[0].length; i++) out.push(m[0].slice(i - 1, i + 1))
  }
  return out
}
export const normalized = (s) =>
  s.normalize('NFKC').toLowerCase().replace(/\s/g, '')
export function words(text) {
  const s = text.normalize('NFKC').toLowerCase()
  return [...tokens(s), ...pairs(s)]
}
export function question(q) {
  const raw = q.normalize('NFKC').toLowerCase()
  const identifiers =
    raw.match(/(?=[\w-]*\d)[a-z][a-z0-9_\-]{4,}|\d{5,}/g) || []
  const stripped = raw.replace(filler, ' ')
  const primary = [...new Set(tokens(stripped))].slice(0, 16)
  const terms = [
    ...new Set([...primary, ...pairs(stripped).filter((w) => !stop.has(w))]),
  ].slice(0, 32)
  const extras = new Set()
  for (const group of equivalents)
    if (
      group.some((t) =>
        /^[a-z]/.test(t) ? primary.includes(t) : raw.includes(t),
      )
    ) {
      for (const term of group) if (!raw.includes(term)) extras.add(term)
    }
  const expanded = [...extras].slice(0, 12)
  const quote = (v) => '"' + v.replaceAll('"', '""') + '"'
  const items = [...new Set([...terms, ...expanded.flatMap(words)])].slice(
    0,
    44,
  )
  const match = identifiers.length
    ? identifiers.map((t) => quote(t.replace(/[_-]/g, ' '))).join(' AND ')
    : items.map(quote).join(' OR ')
  const strong = identifiers.length ? match : primary.map(quote).join(' AND ')
  return {
    terms,
    primary: new Set(primary),
    expanded,
    identifiers,
    match,
    strong,
  }
}
// PDF writers may paint runs in font order. Restore visually adjacent runs on each baseline.
export function pageText(items) {
  const lines = []
  let line = []
  function flush() {
    if (!line.length) return
    if (
      line.every(
        (t) =>
          t.dir !== 'rtl' && t.dir !== 'ttb' && Math.abs(t.transform[1]) < 0.05,
      )
    ) {
      line.sort((a, b) => a.transform[4] - b.transform[4])
      let end = null
      lines.push(
        line
          .map((t) => {
            const gap = end === null ? 0 : t.transform[4] - end
            end = t.transform[4] + t.width
            return (gap > Math.max(0.8, t.height * 0.18) ? ' ' : '') + t.str
          })
          .join(''),
      )
    } else lines.push(line.map((t) => t.str).join(''))
    line = []
  }
  for (const item of items) {
    if (!item.str?.trim()) continue
    if (
      line.length &&
      Math.abs(line[0].transform[5] - item.transform[5]) >
        Math.max(1, Math.min(line[0].height, item.height) * 0.25)
    )
      flush()
    line.push(item)
  }
  flush()
  return lines.join('\n')
}
export const isOffice = (name) => /\.(?:docx?|xlsx?|pptx?)$/i.test(name)
export async function parseFile(name, b) {
  if (!b.length || b.length > 20 * 1024 * 1024)
    throw Error('文件为空或超过 20 MiB')
  const ext = extname(name).toLowerCase()
  let pages
  if (ext === '.pdf') {
    const { getDocumentProxy } = await import('unpdf')
    const doc = await getDocumentProxy(new Uint8Array(b), {
      isEvalSupported: false,
    })
    try {
      if (doc.numPages > 300) throw Error('PDF 超过 300 页')
      pages = []
      let bytes = 0
      for (let i = 1; i <= doc.numPages; i++) {
        const page = await doc.getPage(i)
        const { items } = await page.getTextContent()
        const text = pageText(items)
        bytes += Buffer.byteLength(text)
        if (bytes > 4194304) throw Error('提取文本超过 4 MiB')
        pages.push(text)
        page.cleanup()
      }
    } finally {
      await doc.loadingTask.destroy()
    }
    if (!pages.some((p) => p.trim())) throw Error('未提取到文字，请先 OCR')
  } else {
    if (!['.md', '.markdown', '.txt', '.mdx'].includes(ext))
      throw Error('请选择 Markdown、TXT 或文本 PDF')
    pages = [
      new TextDecoder('utf8', { fatal: true })
        .decode(b)
        .replace(/\r\n?/g, '\n'),
    ]
  }
  const source = pages.join('\n')
  if (
    !source.trim() ||
    source.includes('\0') ||
    Buffer.byteLength(source) > 4194304
  )
    throw Error('文本为空、含二进制或超过 4 MiB')
  const yaml =
    ext === '.txt' || ext === '.pdf'
      ? ''
      : source.match(/^---\n[\s\S]{0,16384}?\n---(?:\n|$)/)?.[0] || ''
  const title = (
    yaml
      .match(
        /^(?:title|model|case_name|kp_name|note_name|concept_name|material_name):\s*([^\n]+)/m,
      )?.[1]
      ?.trim()
      .replace(/^['"]|['"]$/g, '') ||
    source.match(/^#\s+(.+)$/m)?.[1] ||
    basename(name, extname(name))
  ).slice(0, 160)
  const chunks = []
  let heading = ''
  for (const [pi, page] of pages.entries()) {
    const lines = page.split('\n')
    let start = 0,
      buf = []
    function flush() {
      const body = buf.join('\n'),
        pos = start + 1,
        end = start + buf.length
      if (body.trim())
        for (let i = 0; i < body.length; i += 760) {
          const part = body.slice(i, i + 900)
          if (part.trim())
            chunks.push({
              page: ext === '.pdf' ? pi + 1 : null,
              start: pos,
              end,
              heading,
              text: part,
            })
          if (chunks.length > 4000) throw Error('片段超过 4000 条')
          if (i + 900 >= body.length) break
        }
      buf = []
    }
    for (
      let i = yaml ? yaml.split('\n').length - 1 : 0;
      i < lines.length;
      i++
    ) {
      const line = lines[i],
        h = line.match(/^#{1,6}\s+(.+)/)
      if (h || buf.length >= 40 || buf.join('\n').length + line.length > 1350)
        flush()
      if (h) heading = h[1].slice(0, 150)
      if (!buf.length) start = i
      buf.push(line)
    }
    flush()
  }
  if (!chunks.length) throw Error('没有正文')
  return { title, chunks, meta: yaml.slice(0, 1500), source }
}
