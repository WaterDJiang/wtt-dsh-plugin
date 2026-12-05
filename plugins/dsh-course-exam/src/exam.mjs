export const types = {
  single: '单选',
  multi: '多选',
  judge: '判断',
  essay: '议论',
};
export const MAX_PAPER_SIZE = 60;
export const MODEL_BATCH_SIZE = 16;

export function validCounts(counts) {
  if (!counts || typeof counts !== 'object' ||
      Object.keys(counts).length !== Object.keys(types).length) return false;
  const values = Object.keys(types).map((key) => counts[key]);
  const total = values.reduce((n, value) => n + value, 0);
  return values.every((n) => Number.isInteger(n) && n >= 0) &&
    total >= 1 && total <= MAX_PAPER_SIZE;
}

export const norm = (text) =>
  text
    .normalize('NFKC')
    .replace(/[\s\p{P}]/gu, '')
    .toLowerCase();
const labels = {
  single: '单项选择|单选',
  multi: '多项选择|多选',
  judge: '判断|是非',
  essay: '议论|论述|简答',
};
export function* questionBatches(counts, sample) {
  const position = (type) => {
    const index = sample.search(new RegExp(labels[type]));
    return index < 0 ? Infinity : index;
  };
  const order = Object.keys(types).sort((a, b) => position(a) - position(b));
  const remaining = { ...counts };
  while (order.some((type) => remaining[type] > 0)) {
    const batch = {};
    let space = MODEL_BATCH_SIZE;
    for (const type of order) {
      batch[type] = Math.min(space, remaining[type]);
      remaining[type] -= batch[type];
      space -= batch[type];
    }
    yield batch;
  }
}

export const isImageName = (name) => /\.(?:png|jpe?g|webp|tiff?|bmp)$/i.test(name);

export function inferCounts(sample = '') {
  if (!sample.trim()) return { single: 3, multi: 2, judge: 0, essay: 0 };
  const result = {};
  const itemCounts = {};
  // A screenshot may repeat a numbered type badge on every question.
  const badge = /^#*\s*(?:第\s*)?\d+[\s\p{P}]*?(单项选择|多项选择|单选|多选|判断|是非|议论|论述|简答)题?\s*(?:\d+\s*[/／]\s*\d+)?\s*$/u;
  let inItem = false;
  let section = '',
    numbered = 0;
  for (const raw of sample.split(/\n/)) {
    const line = raw.trim();
    const item = line.match(badge);
    if (item) {
      const type = Object.keys(labels).find((key) => new RegExp(labels[key]).test(item[1]));
      itemCounts[type] = (itemCounts[type] || 0) + 1;
      inItem = true;
      section = '';
      continue;
    }
    if (inItem && !/^(?:#{1,6}\s*|[一二三四五六七八九十]+[、.．]\s*)?(?:单项选择|多项选择|单选|多选|判断|是非|议论|论述|简答)题?(?:$|[（(：:\s])/.test(line)) continue;
    if (line) inItem = false;
    const type = Object.keys(labels).find((key) =>
      new RegExp(labels[key]).test(line.slice(0, 24)),
    );
    if (type) {
      section = type;
      const amount = line.match(/(?:共\s*)?(\d+)\s*(?:道|题)(?![号目])/);
      if (amount) result[type] = Number(amount[1]);
      else result[type] ??= 0;
      numbered = 0;
    }
    if (
      section &&
      /^(?:#{1,6}\s*)?(?:第\s*\d+\s*题|\d+\s*[.、．)）])/.test(line)
    ) {
      result[section] = Math.max(result[section], ++numbered);
    }
  }
  for (const [type, count] of Object.entries(itemCounts)) {
    result[type] = Math.max(result[type] || 0, count);
  }
  return Object.fromEntries(
    Object.keys(types).map((k) => [
      k,
      Object.hasOwn(result, k)
        ? result[k] || 1
        : Object.keys(result).length
          ? 0
          : 1,
    ]),
  );
}
export function sections(markdown) {
  const out = [];
  let title = '正文',
    lines = [];
  function flush() {
    const text = lines.join('\n').trim();
    if (text) out.push({ index: out.length + 1, title, text });
    lines = [];
  }
  for (const line of markdown.split('\n')) {
    if (/^#{1,6}\s+/.test(line)) {
      flush();
      title = line.replace(/^#{1,6}\s+/, '').trim();
    } else if (!line.trim() || lines.join('\n').length > 1200) flush();
    else lines.push(line);
  }
  flush();
  return out;
}
export function validateQuestions(
  rows,
  counts,
  sources,
  existing = [],
  focus = '',
) {
  if (
    !Array.isArray(rows) ||
    rows.length !== Object.values(counts).reduce((a, b) => a + b, 0)
  )
    throw Error('生成题数与设置不符，请重试');
  const seen = new Set(existing.map((q) => norm(q.stem)));
  const actual = {};
  const textField = (value) => typeof value === 'string' && !!value.trim();
  const questions = rows.map((q, i) => {
    const fail = (message) => {
      throw Error('第 ' + (i + 1) + ' 题' + message + '，请重新生成');
    };
    if (
      !q ||
      !Object.hasOwn(types, q.type) ||
      ![q.stem, q.topic, q.explanation, q.quote].every(textField)
    )
      fail('缺少题干、考点、解析或引文');
    const source = sources.find((s) => s.key === q.source && s.text.includes(q.quote.trim()));
    if (!source)
      fail('的引文无法定位');
    if (focus && q.topic.trim() !== focus) fail('偏离指定知识点');
    if (seen.has(norm(q.stem))) fail('题干重复');
    seen.add(norm(q.stem));
    actual[q.type] = (actual[q.type] || 0) + 1;
    const options = q.type === 'essay' ? [] : q.options;
    let answer = [];
    if (q.type === 'essay') {
      if (
        !textField(q.reference) ||
        !Array.isArray(q.rubric) ||
        !q.rubric.length ||
        !q.rubric.every(textField)
      )
        fail('缺少参考答案或评分要点');
    } else {
      if (
        !Array.isArray(options) ||
        options.length < 2 ||
        options.length > 10 ||
        !options.every(textField) ||
        new Set(options.map(norm)).size !== options.length
      )
        fail('选项不完整或重复');
      if (
        q.type === 'judge' &&
        (options.length !== 2 || options.join('|') !== '对|错')
      )
        fail('判断选项格式错误');
      answer = q.answer;
      if (
        !Array.isArray(answer) ||
        !answer.length ||
        new Set(answer).size !== answer.length ||
        !answer.every(
          (n) => Number.isInteger(n) && n >= 0 && n < options.length,
        )
      )
        fail('答案不在选项内');
      if (q.type === 'multi' ? answer.length < 2 : answer.length !== 1)
        fail('正确项数量不符');
    }
    return {
      type: q.type,
      topic: q.topic.trim(),
      stem: q.stem.trim(),
      options,
      answer,
      explanation: q.explanation,
      reference: q.type === 'essay' ? q.reference : '',
      rubric: q.type === 'essay' ? q.rubric : [],
      quote: q.quote.trim(),
      source: {
        key: source.key,
        name: source.name,
        title: source.title,
        index: source.index,
        version: source.version,
      },
    };
  });
  for (const key of Object.keys(types))
    if ((actual[key] || 0) !== (counts[key] || 0))
      throw Error('生成题型分布与设置不符，请重试');
  return questions;
}
export function grade(q, value) {
  if (q.type === 'essay') {
    if (typeof value !== 'string' || !value.trim() || value.length > 20000)
      throw Error('请填写作答（最多 2 万字）');
    return null;
  }
  if (
    !Array.isArray(value) ||
    !value.length ||
    !value.every(
      (i) => Number.isInteger(i) && i >= 0 && i < q.options.length,
    ) ||
    new Set(value).size !== value.length ||
    (q.type !== 'multi' && value.length !== 1)
  )
    throw Error('请选择有效选项');
  return (
    q.answer.length === value.length && q.answer.every((i) => value.includes(i))
  );
}
export function roundScore(round, questions) {
  let earned = 0;
  let graded = 0;
  for (const id of round.ids) {
    const answer = round.answers[id];
    if (answer?.correct == null) continue;
    graded++;
    const checks = answer.checks;
    if (questions.get(id)?.type === 'essay' && checks?.length) {
      earned += checks.filter(Boolean).length / checks.length;
    } else if (answer.correct) {
      earned++;
    }
  }
  const total = round.ids.length;
  return {
    points: total ? Math.round(1000 * earned / total) / 10 : 0,
    graded,
    complete: total > 0 && graded === total,
  };
}

export function progress(questions, rounds) {
  const byId = new Map(questions.map((q) => [q.id, q]));
  const topics = new Map(),
    mistakes = new Map(),
    seen = new Set();
  const responses = rounds
    .flatMap((r) =>
      Object.entries(r.answers).map(([id, a]) => ({ id, mode: r.mode, ...a })),
    )
    .sort((a, b) => a.seq - b.seq);
  for (const q of questions)
    if (!topics.has(q.topic))
      topics.set(q.topic, {
        topic: q.topic,
        first: 0,
        right: 0,
        retry: 0,
        corrected: 0,
      });
  for (const { id, correct, mode, seq } of responses) {
    const q = byId.get(id);
    if (!q || correct === null) continue;
    const t = topics.get(q.topic);
    if (q.type !== 'essay') {
      if (!seen.has(id)) {
        t.first++;
        if (correct) t.right++;
      } else if (mode === 'retry') {
        t.retry++;
        if (correct) t.corrected++;
      }
      seen.add(id);
    }
    if (!correct || mistakes.has(id)) {
      const prev = mistakes.get(id);
      mistakes.set(id, {
        id,
        topic: q.topic,
        errors: (prev?.errors || 0) + Number(!correct),
        pending: !correct,
        seq,
      });
    }
  }
  return {
    topics: [...topics.values()].sort(
      (a, b) =>
        (a.first ? a.right / a.first : 2) - (b.first ? b.right / b.first : 2),
    ),
    mistakes: [...mistakes.values()].sort(
      (a, b) =>
        Number(b.pending) - Number(a.pending) ||
        b.errors - a.errors ||
        b.seq - a.seq,
    ),
  };
}
