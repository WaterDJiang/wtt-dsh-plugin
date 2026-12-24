export function amount(value) {
  if (value === '半') return 0.5
  const digits = value
    .replace(/两/g, '二')
    .replace(/[零一二三四五六七八九]/g, (d) => '零一二三四五六七八九'.indexOf(d))
  for (const [unit, scale] of [
    ['百', 100],
    ['十', 10],
  ]) {
    if (digits.includes(unit)) {
      const [left, right] = digits.split(unit)
      return Number(left || 1) * scale + amount(right)
    }
  }
  return Number(digits)
}

export const pickNumbers =
  /(?:挑选?|筛选|选出?|选择).{0,22}(?:编号|序号|哪几条|[\d一二两三四五六七八九十]\s*条.{0,8}(?:发我|告诉我|给我|回复|我再))|(?:回复|发我|告诉我).{0,10}(?:编号|序号)/u

export function asksToPick(line) {
  return (
    /^(?:请|麻烦|你|您|只差|所以|现在|接下来|最后|挑好|选好|等你|等您|把|回复)/u.test(line) &&
    pickNumbers.test(line)
  )
}

// 行号指向原始 Markdown。仅用于识别标题与字段的副本可以做全半角与加粗归一化。
const labelPattern =
  /^(?:#{1,6}\s*)?【?(脚本|剧本|口播脚本|分镜(?:头|脚本)?|(?:视频(?:生成)?)?提示词)(?:\s*\([^)]{1,30}\))?\s*(?:】\s*:?\s*|:\s*|$)/u
const headingPattern =
  /^(#{1,6}\s*)?[【[(]?(?:(?:短视频|视频|短片)\s*)?(第\s*)?([0-9]{1,3}|[一二两三四五六七八九十百零]{1,4})\s*(条|则|篇|集|支)?(?=\s|[.、:《)】\]|—-]|$)/u
const fields = ['脚本', '分镜', '视频提示词']

function parseBatch(text, expected, promptsOnly = false) {
  const raw = text.split('\n')
  const lines = raw
    .map((value, index) => ({
      index,
      line: value
        .normalize('NFKC')
        .trim()
        .replace(/\*\*|__/g, '')
        .replace(/^[-*+•]\s+/, ''),
    }))
    .filter(({ line }) => line)
  const headings = []
  for (const [i, { line }] of lines.entries()) {
    // 原稿有一级标题，标题也可能以总条数开头。正文的一级编号则紧跟脚本。
    if (i === 0 && /^#\s+/u.test(line) && !labelPattern.test(lines[1]?.line)) continue
    const match = headingPattern.exec(line)
    if (
      match &&
      (match[1] ||
        match[2] ||
        match[4] ||
        (promptsOnly && labelPattern.test(lines[i + 1]?.line)) ||
        /^(?:【)?(?:脚本|剧本|口播脚本)/u.test(lines[i + 1]?.line))
    )
      headings.push({
        i,
        number: amount(match[3]),
        title: line.slice(match[0].length).replace(/[\s\p{P}｜|]/gu, ''),
      })
  }
  if (lines.slice(0, headings[0]?.i).some(({ line }) => asksToPick(line)))
    return { issue: '请按用户指定数量直接交稿，不让用户挑编号' }
  if (headings.length !== expected || headings.some((row, i) => row.number !== i + 1))
    return {
      issue: `需要从 1 连续编号至 ${expected}，共 ${expected} 条，当前识别到 ${headings.length} 条。每条用独立标题“## 1. 标题”`,
    }
  const rows = []
  for (const [i, { i: start }] of headings.entries()) {
    const row = { title: headings[i].title }
    let key
    for (const { index, line } of lines.slice(start + 1, headings[i + 1]?.i)) {
      const label = labelPattern.exec(line)
      if (label) {
        key = label[1].includes('提示词')
          ? '视频提示词'
          : label[1].startsWith('分镜')
            ? '分镜'
            : '脚本'
        if (row[key]) return { issue: `第 ${i + 1} 条重复标注${key}，请按编号各交一份` }
        row[key] = { start: index, value: '' }
      }
      if (key !== '脚本' && asksToPick(line)) return { issue: '请直接完成整批创作，不让用户挑编号' }
      if (key) {
        row[key].end = index
        row[key].value += (row[key].value ? '\n' : '') + line.slice(label?.[0].length || 0)
      }
    }
    for (const name of promptsOnly ? ['视频提示词'] : fields) {
      const value = row[name]?.value || ''
      if (
        !/[\p{L}\p{N}]/u.test(value) ||
        /^(?:同上|略|待补充?|待定|省略|暂无|无|见上文|未提供|TODO|TBD)[。.!]*$/iu.test(value)
      )
        return { issue: `第 ${i + 1} 条缺少${name}正文。请补齐后重新交付全部 ${expected} 条` }
    }
    rows.push(row)
  }
  return { raw, rows }
}

// 只核对能定位的直接引语。标题、字幕、道具上的文字不能强制变成角色对白。
const compact = (value) => value.replace(/[\s“”「」『』‘’"'，。!?！？、,；;：:…]/gu, '')
function* dialogue(script) {
  for (const match of script.matchAll(
    /“([^“”]+)”|「([^「」]+)」|『([^『』]+)』|"([^"]+)"|‘([^‘’]+)’/gu,
  )) {
    const prefix = script
      .slice(Math.max(0, match.index - 44), match.index)
      .split(/[，,。!！?？;；\n]/u)
      .at(-1)
      .trim()
    const voice =
      /(?:说|问|答|喊|念|讲|吐槽|抱怨|嘀咕|大笑|笑道|感叹|旁白|台词|对白|画外音|开口|补刀|低语|回怼|叹气|解释|反驳|回应|回复|强调|嘟囔|惊呼|反问|高呼|提醒|自言自语)(?:了?一句|道|着)?\s*:?$/u.test(
        prefix,
      )
    if (prefix && !voice) {
      if (!prefix.endsWith(':')) continue
      if (
        /字幕|文字|屏幕|投影|显示|标题|按钮|写着|印着|写下|弹出|输入|打出|贴着|标签|招牌|标语|上面|横幅|板书|标注|名为|读作|字样/u.test(
          prefix,
        )
      )
        continue
    }
    const line = compact(match.slice(1).find(Boolean))
    if (line) yield line
  }
}

// 主聊单独委托的提示词没有上游脚本，只核对条目本身。
export function promptIssue(markdown, count) {
  const { issue, rows } = parseBatch(markdown, count, true)
  if (issue) return issue
  const seen = new Set()
  for (const [i, row] of rows.entries()) {
    const value = compact(row.视频提示词.value)
    if (seen.has(value)) return `第 ${i + 1} 条视频提示词与前文重复，请逐条交付不同的内容`
    seen.add(value)
  }
}

export function videoIssue(markdown, count, field) {
  const body = typeof markdown === 'string' ? markdown : ''
  const { rows, issue } = parseBatch(body, count)
  if (issue) return issue
  if (field && field !== '视频提示词') return
  for (const [i, row] of rows.entries()) {
    const prompt = compact(row.视频提示词.value)
    let at = 0
    for (const line of dialogue(row.脚本.value)) {
      const found = prompt.indexOf(line, at)
      if (found < 0)
        return `第 ${i + 1} 条视频提示词未按原顺序保留脚本对白，请在对应镜头写出角色原句`
      at = found + line.length
    }
  }
}

// 重新编号后仍可能发生错配。仅以两版中都唯一的原题或原字段定位，重名或全新措辞不做推断。
function uniqueNumbers(rows, key) {
  const numbers = new Map()
  for (const [i, row] of rows.entries()) {
    const value = key === '标题' ? row.title : compact(row[key].value)
    if (value) numbers.set(value, numbers.has(value) ? null : i + 1)
  }
  return numbers
}

// 仅合并目标字段。索引由前后的连续编号核验，模型不能通过改动标题和其他字段冒充修订。
export function mergeVideoRevision(raw, { videoCount, videoField, previous }) {
  if (!fields.includes(videoField) || !previous?.markdown || !previous.title)
    return { issue: '缺少可核对的原稿或修订范围' }
  const body = (text, title) => {
    const [first, ...rest] = text.split('\n')
    return first.replace(/^#\s+/, '').trim() === title ? rest.join('\n').trim() : text
  }
  const prior = parseBatch(body(previous.markdown, previous.title), videoCount)
  if (prior.issue) return { issue: '原稿无法逐条对应。' + prior.issue }
  const next = parseBatch(
    body(typeof raw.markdown === 'string' ? raw.markdown : '', raw.title),
    videoCount,
  )
  if (next.issue) return { issue: next.issue }
  for (const key of ['标题', videoField]) {
    const numbers = uniqueNumbers(prior.rows, key)
    for (const [value, number] of uniqueNumbers(next.rows, key)) {
      const old = numbers.get(value)
      if (number && old && number !== old)
        return {
          issue: `第 ${number} 条的${key}与原稿第 ${old} 条错位，请按原编号和内容逐条对应后重交`,
        }
    }
  }
  let changed = false
  for (let i = videoCount - 1; i >= 0; i--) {
    const from = prior.rows[i][videoField]
    const to = next.rows[i][videoField]
    if (compact(from.value) === compact(to.value)) continue
    changed = true
    prior.raw.splice(
      from.start,
      from.end - from.start + 1,
      next.raw.slice(to.start, to.end + 1).join('\n'),
    )
  }
  if (!changed) return { issue: `本次未修改${videoField}正文，请按反馈修订指定部分` }
  return { title: previous.title, markdown: prior.raw.join('\n') }
}
