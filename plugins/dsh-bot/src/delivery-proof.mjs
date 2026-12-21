const same = (a, b, keys) => keys.every((k) => a?.[k] === b?.[k])
const location = ['projectId', 'canvasId', 'cardId', 'versionId', 'number', 'hash']

export function snapshot(stock, market, goal, now = new Date()) {
  if (
    !market?.snapshotId ||
    !same(stock, market, ['databaseId', 'symbol', 'period']) ||
    !market.asOf ||
    !market.bars?.length ||
    market.expired ||
    market.stale
  )
    throw Error('缺少匹配的有效行情快照，请在股票插件更新')
  const day = now.toLocaleDateString('sv-SE', { timeZone: 'Asia/Shanghai' })
  if (/今日|今天|最新|实时/.test(goal) && market.asOf.slice(0, 10) !== day)
    throw Error('本机行情截至 ' + market.asOf + '，无法满足本次时效要求，请先更新')
  if (
    (/日线/.test(goal) && stock.period !== 'daily') ||
    (/周线/.test(goal) && stock.period !== 'weekly')
  )
    throw Error('所选行情周期与本次要求不一致')
  const symbol = stock.symbol.toLowerCase()
  const requested = goal.toLowerCase().match(/(?:hk\d{5}|(?:sz|sh|bj)\d{6}|(?<!\d)\d{5,6}(?!\d))/g)
  if (
    requested?.some((code) => code !== symbol && code !== symbol.replace(/^(?:hk|sz|bj|sh)/, '')) ||
    (/港股/.test(goal) && !symbol.startsWith('hk')) ||
    (/[Aa]股/.test(goal) && symbol.startsWith('hk'))
  )
    throw Error('证券代码或市场与当前绑定不一致')
  const dates = market.bars.map((b, i) => {
    if (
      !b.date ||
      (i && b.date <= market.bars[i - 1].date) ||
      ![b.open, b.high, b.low, b.close].every(Number.isFinite) ||
      b.low > Math.min(b.close, b.open) ||
      b.high < Math.max(b.close, b.open)
    )
      throw Error('行情存在缺少或异常的价格或日期')
    return b.date
  })
  const requestedDates = goal.match(/\d{4}-\d{2}-\d{2}/g)
  if (requestedDates?.some((d) => d < dates[0] || d > dates.at(-1)))
    throw Error('指定的时间区间超出本次行情快照')
  return {
    databaseId: stock.databaseId,
    symbol: stock.symbol,
    market: symbol.startsWith('hk') ? '港股' : 'A股',
    period: stock.period,
    asOf: market.asOf,
    first: dates[0],
    last: dates.at(-1),
    adjust: market.adjust,
    fetchedAt: market.fetchedAt,
    snapshotId: market.snapshotId,
  }
}

export function questionProof(questions, count, document) {
  if (!Array.isArray(questions) || questions.length !== count)
    throw Error('题数不符，要求 ' + count + ' 道，收到 ' + (questions?.length || 0) + ' 道，未入库')
  const failures = []
  for (const [i, item] of questions.entries()) {
    const n = Number(item?.source?.title?.match(/^第 (\d+) 页/)?.[1])
    const page = document.pages?.find((p) => p.page === n)
    if (!item?.stem?.trim()) failures.push('第 ' + (i + 1) + ' 题缺少题干')
    else if (document.pages?.length && (!page || !item.quote || !page.text.includes(item.quote)))
      failures.push('第 ' + (i + 1) + ' 题原页或引文不匹配')
  }
  if (failures.length) throw Error(failures.join('，') + '，未入库')
}

export function checkReceipt(job, receipt) {
  if (!receipt || (receipt.operationId ?? receipt.validation?.operationId) !== job.id)
    throw Error('未收到匹配的交付回执')
  if (job.kind === 'exam') {
    if (!receipt.paperId || !same(receipt.source, job.source, location))
      throw Error('题库返回的试卷或课件版本不匹配')
    if (receipt.questionIds || job.proof?.exam) {
      const ids = receipt.questionIds || []
      const missing = Array.from({ length: job.count }, (_, i) => i + 1).filter(
        (i) => !ids[i - 1] || ids.indexOf(ids[i - 1]) !== i - 1,
      )
      if (
        missing.length ||
        ids.length !== job.count ||
        receipt.count !== job.count ||
        receipt.courseId !== job.course.id
      )
        throw Error(
          '题库回执不完整' +
            (missing.length ? '，第 ' + missing.join('、') + ' 题待核对' : '') +
            '，请在原试卷核对，勿重复入库',
        )
    }
  } else if (job.proof?.canvas || receipt.validation?.hash) {
    const { validation, source } = receipt
    if (
      !source?.versionId ||
      !source.cardId ||
      !source.hash ||
      validation?.hash !== source.hash ||
      !same(source, job.target, ['projectId', 'canvasId'])
    )
      throw Error('画布回执与目标或文件不匹配')
    if (
      job.kind === 'lesson' &&
      (!validation.editable || validation.pages !== job.pageCount || source.type !== 'pptx')
    )
      throw Error('课件文件的页数或可编辑性未通过核验')
  }
}
