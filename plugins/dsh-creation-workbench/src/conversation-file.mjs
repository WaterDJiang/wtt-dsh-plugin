export function nativeConversationFilePath(button) {
  if (!button) return ''
  const classes = [...button.classList]
  if (classes.some(name => /(?:^|_)fileMention(?:_|$)/.test(name))) return button.title
  // DSH's read/write/edit buttons display the full workspace-relative path.
  if (classes.some(name => /(?:^|_)fileLink(?:_|$)/.test(name))) return button.textContent
  return ''
}

export function conversationFileSelection(root, file) {
  const path = file.replaceAll('\\', '/')
  const prefix = root.replaceAll('\\', '/').replace(/\/+$/, '') + '/'
  const relative = path.startsWith(prefix) ? path.slice(prefix.length) : path
  const segments = relative.split('/').filter(part => part && part !== '.')
  if (relative.startsWith('/') || relative.startsWith('~/') || /^[a-z][a-z0-9+.-]*:/i.test(relative) || /[\x00-\x1f\x7f]/.test(relative)
    || segments.length === 0 || segments.includes('..') || segments[0] === '.wtt-workbench') {
    throw new Error('请选择当前项目内的文件。')
  }
  return { path: segments.join('/'), name: segments.at(-1), fromConversation: true }
}

export function reviewDraftFromQuestion(root, question) {
  if (!root || !question) return null
  const spans = [...question.matchAll(/`([^`\r\n]+)`/gu)]
  const drafts = new Map()
  for (let index = 0; index + 1 < spans.length; index += 1) {
    const [file, checksum] = spans.slice(index, index + 2)
    if (!/[\\/]/.test(file[1]) || !/\.(md|markdown|txt|docx|pdf|pptx|csv|html?)$/i.test(file[1])) continue
    const label = question.slice(file.index + file[0].length, checksum.index)
    if (!/(?:sha[- ]?256|哈希|校验值)\s*[:：]?\s*$/i.test(label) || !/^[a-f\d]{64}$/i.test(checksum[1])) continue
    try {
      const selection = conversationFileSelection(root, file[1])
      const hash = checksum[1].toLowerCase()
      drafts.set(`${selection.path}:${hash}`, { ...selection, hash, reviewDraft: true })
    } catch {
      // Ignore references outside the current project.
    }
  }
  return drafts.size === 1 ? drafts.values().next().value : null
}

// DSH's Markdown renderer eagerly requests image URLs. Give only the embedded
// renderer a link, including while streaming. Keep the stored text and attachments intact.
export function conversationDisplayNode(node) {
  if (node?.kind !== 'assistant-step' || !node.data?.blocks) return node
  let updated
  node.data.blocks.forEach((block, index) => {
    if (!['text', 'reasoning'].includes(block.kind) || !block.text?.includes('![')) return
    const text = block.text.replace(/`{3}[\s\S]*?(?:`{3}|$)|`[^`\n]*`|!\[([^\]\r\n]*)\](?=\(\s*<?(?:https?:|\/\/|[^\r\n)]{1,4096}\.(?:png|jpe?g|gif|webp)(?=[>\s)]))|\[)/gi,
      (match, alt) => alt === undefined ? match : '[' + (alt || '图片') + ']')
    if (text === block.text) return
    updated ??= node.data.blocks.slice()
    updated[index] = { ...block, text }
  })
  return updated ? { ...node, data: { ...node.data, blocks: updated } } : node
}

const mediaKind = file => /\.(mp4|webm)$/i.test(file) ? 'video'
  : /\.(png|jpe?g|webp|gif)$/i.test(file) ? 'image'
  : /\.(mp3|wav|m4a|aac|ogg|oga|opus|flac)$/i.test(file) ? 'audio' : null

function remoteMedia(file, label) {
  try {
    const url = new URL(file)
    if (!/^https?:$/.test(url.protocol) || url.username || url.password) return
    const name = decodeURIComponent(url.pathname.split('/').pop())
    const filename = [name, url.searchParams.get('filename'), label].find(mediaKind)
    // Signed download endpoints sometimes expose the media type only in their link text.
    const kind = mediaKind(filename) || (/试听|音频|语音|配音/.test(label) ? 'audio'
      : /视频|样片/.test(label) ? 'video' : /图片|封面|海报/.test(label) ? 'image' : null)
    if (kind) return { name: filename || label, path: url.href, external: true, kind }
  } catch { /* Leave malformed URLs in the native message. */ }
}

// An ordinary chat link can show the current file, but is never a verified review version.
export function reviewMediaFromQuestion(root, question, showLinks = false) {
  if (!root || !question) return []
  const text = String(question).slice(0, 65536), references = []
  if (!/\.(?:mp4|webm|png|jpe?g|webp|gif|mp3|wav|m4a|aac|ogg|oga|opus|flac)\b|https?:\/\/|%2e/i.test(text)) return []
  const pattern = /!?\[([^\[\]\r\n]*)\]\((?:<([^<>\r\n]+)>|((?:[^()\r\n]|\([^()\r\n]*\))+))\)|`([^`\r\n]+)`/gu
  for (const match of text.matchAll(pattern)) {
    let file = (match[2] || match[3] || match[4]).trim()
    if (match[3]) file = file.replace(/\s+"[^"]*"$/, '')
    if (match[4] && !mediaKind(file) && !/^https?:/i.test(file)) continue
    references.push({ file, label: match[1] || (match[0].startsWith('![') ? '图片' : ''), encoded: !match[4], start: match.index, end: match.index + match[0].length })
    if (references.length >= 200) break
  }
  // Native review questions may list a plain path and its checksum as a text row.
  const plain = /^[ \t]*(?:(?:[-*+]|\d+[.)])[ \t]+)?(?:([\p{L}\p{N}][\p{L}\p{N} _-]{0,39})(?:：[ \t]*|:[ \t]+))?(?=\S)([^\x00-\x1f\u2028\u2029`<>\[\]|:：;；]+?\.(?:mp4|webm|png|jpe?g|webp|gif|mp3|wav|m4a|aac|ogg|oga|opus|flac))(?=[ \t—–;；,:：-]*(?:\r?\n[ \t]*)?(?:sha[- ]?256|哈希|校验值)(?=[\s:：=]))/gimu
  // A caption before a task path is not part of the filename. Only accept explicit
  // path starts, never a suffix of another directory, a URL or a Markdown link.
  const inline = /(?:^|[\t ：，。！？；）】])((?:courses\/[\w-]+\/tasks\/[\w-]+\/|working\/)[^\s`<>\[\]|:：;；，（）]{1,1024}?\.(?:mp4|webm|png|jpe?g|webp|gif|mp3|wav|m4a|aac|ogg|oga|opus|flac))(?=[ \t—–;；,:：-]*(?:\r?\n[ \t]*)?(?:[（(][^\/\\\r\n()（）.，,]{0,36}[，,]\s*)?(?:sha[- ]?256|哈希|校验值)(?=[\s:：=]))/gimu
  const inlineEnds = new Set()
  for (const match of text.matchAll(inline)) {
    const end = match.index + match[0].length
    const start = end - match[1].length
    if (references.some(ref => ref.start <= start && ref.end > start)) continue
    references.push({ file: match[1], start, end })
    inlineEnds.add(end)
    if (inlineEnds.size >= 200) break
  }
  let plainCount = 0
  for (const match of text.matchAll(plain)) {
    if (inlineEnds.has(match.index + match[0].length)) continue
    const file = match[2].trim()
    if (match[1] || /[\\/]/.test(file) || !/\s/.test(file)) {
      references.push({ file, start: match.index, end: match.index + match[0].length })
      if (++plainCount >= 200) break
    }
  }
  if (showLinks) {
    // Keep spaces within explicit directory paths; never infer a different file from a trailing word.
    const spaced = /(?:^|[ \t：，(（])((?:working\/|courses\/|\.{0,2}\/|[\w.-]+\/)[^\r\n\t<>`|?*：，；]{1,1024}?\.(?:mp4|webm|png|jpe?g|webp|gif|mp3|wav|m4a|aac|ogg|oga|opus|flac))(?=$|[ \t，。；、：)）])/gimu
    for (const match of text.matchAll(spaced)) {
      if (references.length >= 400) break
      const file = match[1], end = match.index + match[0].length, start = end - file.length
      if (!file.includes(' ') || references.some(ref => ref.start < end && ref.end > start)) continue
      references.push({ file, start, end, encoded: true })
    }
    // Consume the entire URL, including its signed query, before considering local paths.
    const links = /(?:^|[\s<（(，：、【"'「])((?:https?:\/\/|file:\/\/\/)[^\s<>`"'，。；（）】」]+|[^\s<>`"'，。；：、（）【】|?*,]+?\.(?:mp4|webm|png|jpe?g|webp|gif|mp3|wav|m4a|aac|ogg|oga|opus|flac))(?=$|[\s>,，。；、：（）)】」|"'!?])/gimu
    for (const match of text.matchAll(links)) {
      if (references.length >= 400) break
      const end = match.index + match[0].length, start = end - match[1].length
      if (references.some(ref => ref.start < end && ref.end > start)) continue
      const file = match[1].replace(/[.,;)]+$/, '')
      references.push({ file, start, end, encoded: true })
    }
  }
  references.sort((a, b) => a.start - b.start)
  const media = new Map(), pinned = new Set()
  for (let index = 0; index < Math.min(references.length, 200) && (showLinks || media.size < 24); index++) {
    const reference = references[index]
    let file = reference.file
    if (/^https?:\/\//i.test(file)) {
      const remote = showLinks && remoteMedia(file, reference.label)
      if (remote) media.set(remote.path, remote)
      continue
    }
    try {
      if (showLinks && /^file:\/\/\//i.test(file)) file = decodeURIComponent(file.slice(7))
      else if (reference.encoded) file = decodeURIComponent(file)
    } catch { continue }
    const kind = mediaKind(file)
    if (!kind) continue
    const tail = text.slice(reference.end, references[index + 1]?.start ?? text.length)
    const checksum = tail.match(/^[\s—–:：;；,-]*(?:[（(][^\/\\\r\n()（）.，,]{0,36}[，,]\s*(?=sha[- ]?256|哈希|校验值))?(?:(?:草稿\s*)?(?:sha[- ]?256|哈希|校验值)\s*[:：=]?\s*)?(?:`([a-f\d]{64})`|([a-f\d]{64})(?![a-f\d]))/iu)
    if (!checksum && (!showLinks || /^[\s—–:：;；,-]*(?:[（(][^\n()（）]{0,40}?[，,]\s*)?(?:sha[- ]?256|哈希|校验值|`?[a-f\d]{32})/iu.test(tail))) continue
    try {
      const selection = conversationFileSelection(root, file)
      if (!checksum) {
        if (!pinned.has(selection.path)) media.set(selection.path, { ...selection, kind })
        continue
      }
      pinned.add(selection.path)
      media.delete(selection.path)
      const hash = (checksum[1] || checksum[2]).toLowerCase()
      media.set(`${selection.path}:${hash}`, { ...selection, hash, kind })
    } catch { /* Ignore files outside the selected project. */ }
  }
  return [...media.values()]
}

export function reviewMediaFromInteraction(root, interaction, showLinks = false) {
  const media = new Map(), pinned = new Set()
  for (const question of interaction?.questions || []) {
    const parts = [question.question, question.detail, ...(question.options || []).flatMap(option => [option.label, option.description])]
    for (const part of parts) for (const candidate of reviewMediaFromQuestion(root, part, showLinks)) {
      if (candidate.hash) {
        pinned.add(candidate.path)
        media.delete(candidate.path)
        media.set(`${candidate.path}:${candidate.hash}`, candidate)
      } else if (!pinned.has(candidate.path)) media.set(candidate.path, candidate)
    }
  }
  return [...media.values()]
}

export function reviewMediaForActiveQuestion(root, active, interaction) {
  if (!active?.questionId) return []
  // Use the live request only when it matches the native question currently shown.
  if (active.callKey && active.callKey === interaction?.key) {
    const prefix = `question-${active.callKey}-`
    if (active.questionId.startsWith(prefix)) {
      const index = active.questionId.slice(prefix.length)
      const question = /^\d+$/.test(index) && interaction.questions?.[Number(index)]
      if (question?.question === active.text) return reviewMediaFromInteraction(root, { questions: [question] }, true)
    }
  }
  return reviewMediaFromQuestion(root, active.text, true)
}
