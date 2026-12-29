// 本地可重入的附件步骤。文件名来自用户目标的固定清单，不接受模型提供的路径或外部资源。
import Zip from 'jszip'
import Presentation from 'pptxgenjs'
import { createHash } from 'node:crypto'
import { validateGraph, readTogether } from './work-graph.mjs'
import { deliveryIssue } from './delivery-plan.mjs'

const xml = (text) =>
  text
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/gu, '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
const plain = (s) =>
  s
    .replace(/!\[[^\]]*\]\([^)]*\)/gu, '')
    .replace(/^#+\s*|\*\*|__|\x60/gu, '')
    .trim()
const lines = (s) =>
  s
    .split(/\n+/)
    .map((s) => s.trim())
    .filter((s) => plain(s))
const chunks = (s, n) =>
  Array.from(s).reduce((all, c, i) => {
    if (i % n === 0) all.push('')
    all[all.length - 1] += c
    return all
  }, [])
const pack = (zip) => zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' })
async function unpack(bytes) {
  return Zip.loadAsync(bytes, { checkCRC32: true })
}
async function word(title, text) {
  const doc = new Zip()
  doc.file(
    '[Content_Types].xml',
    '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>',
  )
  doc.file(
    '_rels/.rels',
    '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>',
  )
  const paras = [title, ...lines(text)].map((s, i) => {
    const h = !i || /^#/.test(s)
    return (
      '<w:p><w:pPr><w:spacing w:before="' +
      (h ? 320 : 60) +
      '" w:after="120" w:line="400" w:lineRule="auto"/>' +
      (h ? '<w:outlineLvl w:val="' + (i ? 1 : 0) + '"/>' : '') +
      '</w:pPr><w:r><w:rPr><w:rFonts w:ascii="Calibri" w:eastAsia="Microsoft YaHei"/>' +
      (h ? '<w:b/>' : '') +
      '<w:color w:val="' +
      (h ? '155375' : '203543') +
      '"/><w:sz w:val="' +
      (!i ? 42 : h ? 30 : 23) +
      '"/></w:rPr><w:t xml:space="preserve">' +
      xml(plain(s)) +
      '</w:t></w:r></w:p>'
    )
  })
  doc.file(
    'word/document.xml',
    '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>' +
      paras.join('') +
      '<w:sectPr><w:pgSz w:w="11906" w:h="16838"/></w:sectPr></w:body></w:document>',
  )
  const bytes = await pack(doc)
  const content = await (await unpack(bytes)).file('word/document.xml').async('text')
  if (!content.includes(xml(plain(lines(text).at(-1))))) throw Error('文档正文不完整')
  return bytes
}
async function slides(title, text, expected) {
  const ppt = new Presentation()
  ppt.layout = 'LAYOUT_WIDE'
  ppt.author = 'WTT Bot'
  const pages = [{ heading: title, body: [] }]
  for (const s of lines(text)) {
    if ((expected ? /^##\s/ : /^#/).test(s)) pages.push({ heading: plain(s), body: [] })
    else
      for (const line of chunks(plain(s), 29)) {
        if (pages.length === 1 || pages.at(-1).body.length === 7)
          pages.push({ heading: pages.at(-1).heading, body: [] })
        pages.at(-1).body.push(line)
      }
  }
  if (expected && (pages.length !== expected || pages.slice(1).some((p) => !p.body.length)))
    throw Error('未达到要求的 ' + expected + ' 页，未交付')
  if (pages.length > 80 || !pages.some((p) => p.body.length)) throw Error('请核对课件正文和篇幅')
  pages.forEach(({ heading, body }, i) => {
    const slide = ppt.addSlide()
    slide.background = { color: i ? 'F5F8FC' : '142F48' }
    const write = (s, y, h, size, color) =>
      slide.addText(s, {
        x: 0.9,
        y,
        w: 11.5,
        h,
        fontFace: 'Microsoft YaHei',
        fontSize: size,
        fit: 'shrink',
        color,
        margin: 0,
        valign: 'middle',
        bold: size >= 30,
      })
    write(
      String(i + 1).padStart(2, '0') + '   /   ' + pages.length,
      0.45,
      0.4,
      14,
      i ? '186967' : '67DBCA',
    )
    write(heading, i ? 1 : 2, 1.6, i ? 30 : 40, i ? '142F48' : 'FFFFFF')
    if (body.length) write(body.join('\n'), 2.65, 4.2, 23, '26445D')
  })
  const bytes = Buffer.from(await ppt.write({ outputType: 'nodebuffer', compression: true }))
  const archive = await unpack(bytes)
  for (let i = 1; i <= pages.length; i++) {
    const slide = await archive.file('ppt/slides/slide' + i + '.xml')?.async('text')
    if (!slide?.includes('<a:t>')) throw Error('未生成可编辑的第 ' + i + ' 页')
  }
  return bytes
}

function illustration(id, title, text) {
  const poster = id === 'poster',
    cover = id === 'cover',
    n = Number(id.slice(6)) || 1
  const all = lines(text),
    sections = all.filter((s) => s.startsWith('#')).map(plain)
  const copy = all.filter((s) => !s.startsWith('#')).map(plain)
  const h = poster ? 1440 : cover ? 564 : 800
  const ink = poster || cover ? '#ffffff' : '#102e44'
  const accent = poster || cover ? '#76ebc1' : n % 2 ? '#007967' : '#375eb4'
  const label = poster ? '亮点速览' : cover ? 'FEATURE' : String(n).padStart(2, '0')
  function write(s, y, size, width, max, color = ink) {
    const a = chunks(s, width)
    return a
      .slice(0, max)
      .map(
        (line, i) =>
          '<text x="78" y="' +
          (y + i * size * 1.35) +
          '" font-size="' +
          size +
          '" fill="' +
          color +
          '">' +
          xml(
            i === max - 1 && a.length > max ? Array.from(line).slice(0, -1).join('') + '…' : line,
          ) +
          '</text>',
      )
      .join('')
  }
  const focus = sections[(n - 1) % sections.length] || title
  const key = copy[(n - 1) % copy.length] || title
  const geometry =
    poster || cover
      ? ''
      : Array.from({ length: 4 }, (_, i) => {
          const x = 780 + i * 90,
            y = 330 - (n % 2 ? i : 3 - i) * 40
          return (
            '<rect x="' +
            x +
            '" y="' +
            y +
            '" width="64" height="' +
            (385 - y) +
            '" rx="12" fill="' +
            accent +
            '" opacity="' +
            (0.3 + i * 0.18) +
            '"/>'
          )
        }).join('')
  const parts = poster
    ? (sections.length ? sections : copy)
        .slice(0, 4)
        .map((s, i) => write('0' + (i + 1) + '   ' + s, 690 + i * 175, 42, 21, 2))
        .join('')
    : cover
      ? ''
      : write(key, 470, 42, 23, 5)
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 ' +
    h +
    '" width="1200" height="' +
    h +
    '"><rect width="100%" height="100%" fill="' +
    (poster || cover ? '#102e44' : n % 2 ? '#e2f6ee' : '#edf1ff') +
    '"/><g stroke="' +
    accent +
    '" fill="none" stroke-width="12" opacity=".35">' +
    [0, 1, 2, 3].map((k) => '<circle cx="1168" cy="60" r="' + (70 + 58 * k) + '"/>').join('') +
    '</g><g font-family="PingFang SC,Microsoft YaHei,sans-serif">' +
    write(label, 88, 32, 20, 1, accent) +
    geometry +
    '<g font-weight="bold">' +
    write(
      cover || poster ? title : focus,
      210,
      64,
      poster || cover ? 14 : 10,
      poster || cover ? 4 : 2,
    ) +
    '</g><path d="M78 ' +
    (poster ? 572 : cover ? 505 : 385) +
    'h155" stroke="' +
    accent +
    '" stroke-width="10"/>' +
    parts +
    '</g></svg>'
  )
}

const digest = (bytes) => createHash('sha256').update(bytes).digest('hex')
function verified(step, file) {
  if (!file || file.name !== step.name || !file.data || step.state !== 'done') return false
  const bytes = Buffer.from(file.data, 'base64')
  return bytes.length > 0 && bytes.length === file.size && step.sha256 === digest(bytes)
}
export function verifyFiles(plan, files) {
  if (
    !plan?.length ||
    files?.length !== plan.length ||
    !plan.every((s, i) => verified(s, files[i]))
  )
    throw Error('附件缺失或内容发生变化，请重新核对')
}
export async function deliverFiles(job, save, signal) {
  const plan = job.delegation.outputs,
    draft = job.deliverySource
  validateGraph(plan)
  const missing = deliveryIssue(plan, { ...draft, ...draft.manuals })
  if (missing) throw Error(missing)
  const { title } = draft
  const markdown = draft.markdown.startsWith('# ' + title + '\n')
    ? draft.markdown.slice(title.length + 3).trim()
    : draft.markdown
  const files = (job.deliveryFiles ??= [])
  async function render(step) {
    const { id } = step
    if (id === 'bundle') {
      const zip = new Zip()
      for (const i of step.dependsOn)
        zip.file(files[i - 1].name, Buffer.from(files[i - 1].data, 'base64'))
      const bytes = await pack(zip),
        actual = await unpack(bytes)
      const markdown = await actual.file(plan[0].name).async('text')
      for (const image of plan.filter((s) => s.id === 'cover' || s.id.startsWith('figure'))) {
        if (!markdown.includes('](' + image.name + ')') || !actual.file(image.name))
          throw Error('正文缺少插图引用')
      }
      for (const i of step.dependsOn) {
        const f = files[i - 1]
        if (digest(await actual.file(f.name).async('nodebuffer')) !== plan[i - 1].sha256)
          throw Error('附件打包核对失败')
      }
      return bytes
    }
    if (id === 'body') {
      const body = markdown
        .replace(/!\[[^\]]*\]\([^)]*\)/gu, '')
        .replace(/<[^>]+>/gu, '')
        .replace(/!\[/gu, '[')
        .split(/\n{2,}|(?=^## )/gm)
        .filter((s) => s.trim())
      const imgs = plan.filter((s) => s.id.startsWith('figure'))
      const count = body.length
      for (const [i, s] of [...imgs.entries()].reverse())
        body.splice(
          Math.ceil(((i + 1) * count) / (imgs.length + 1)),
          0,
          '![' + s.label + '](' + s.name + ')',
        )
      if (plan.some((s) => s.id === 'cover')) body.unshift('![封面](封面.svg)')
      return Buffer.from('# ' + title + '\n\n' + body.join('\n\n'))
    }
    if (id === 'slides')
      return slides(
        title,
        markdown.replace(/\n+> ⚠️ 自动模式产出，未经用户逐步确认$/u, ''),
        step.pages,
      )
    if (id === 'word') return word(title, markdown)
    if (id.endsWith('手册')) return word(title + ' · ' + id, draft.manuals[id])
    if (!/^(?:poster|cover|figure\d+)$/.test(id)) throw Error('不能制作该类附件')
    return Buffer.from(illustration(id, title, markdown))
  }
  for (const [i, step] of plan.entries()) {
    if (!verified(step, files[i]) || step.dependsOn.some((n) => plan[n - 1].state !== 'done')) {
      step.state = 'pending'
      delete step.sha256
      files[i] = null
    }
  }
  while (plan.some((s) => s.state !== 'done')) {
    const ready = plan
      .filter((s) => s.state !== 'done' && s.dependsOn.every((n) => plan[n - 1].state === 'done'))
      .slice(0, 2)
    if (!ready.length) throw Error('缺少前序附件')
    await save('正在制作 · ' + ready.map((s) => s.label).join('、'))
    const results = await readTogether(
      ready,
      async (step) => {
        try {
          return await render(step)
        } catch (e) {
          return { error: e }
        }
      },
      signal,
    )
    for (const [i, bytes] of results.entries()) {
      if (bytes.error) continue
      const step = ready[i]
      if (!bytes.length || bytes.length > 4 * 1024 * 1024) throw Error('附件为空或超过 4 MB')
      files[plan.indexOf(step)] = {
        name: step.name,
        data: bytes.toString('base64'),
        size: bytes.length,
      }
      Object.assign(step, { state: 'done', sha256: digest(bytes) })
    }
    await save('正在核对附件')
    const failed = results.findIndex((b) => b.error)
    if (failed >= 0) throw Error(ready[failed].label + '制作失败：' + results[failed].error.message)
  }
  verifyFiles(plan, files)
}
