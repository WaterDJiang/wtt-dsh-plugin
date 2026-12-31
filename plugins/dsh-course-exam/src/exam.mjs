import { equivalent, mathKey } from './math.mjs';
export const types = {
  single: '单选',
  multi: '多选',
  judge: '判断',
  essay: '解答 / 议论',
  fill: '填空',
};
export const RETRY_SIZE = 5;
export const RETRY_TITLE = '错题小练';
export const MAX_PAPER_SIZE = 60;
export const MODEL_BATCH_SIZE = 16;

export function validCounts(counts) {
  if (!counts || typeof counts !== 'object' ||
      Object.keys(counts).some(k=>!Object.hasOwn(types,k))) return false;
  const values = Object.keys(types).map((key) => key==='fill' && !Object.hasOwn(counts,key) ? 0 : counts[key]);
  const total = values.reduce((n, value) => n + value, 0);
  return values.every((n) => Number.isInteger(n) && n >= 0) &&
    total >= 1 && total <= MAX_PAPER_SIZE;
}

export const norm = (text) =>
  text
    .normalize('NFKC')
    .replace(/[\s\p{P}]/gu, '')
    .toLowerCase();
// 数学题的符号、大小写和配图参与去重，普通题沿用原规则。
export const stemKey = q => (/[\$^=+−×÷√²³]|\w-\w/.test(q.stem) ? mathKey(q.stem) : norm(q.stem)) + (q.figure||'');
const labels = {
  single: '单项选择|单选',
  multi: '多项选择|多选',
  judge: '判断|是非',
  essay: '议论|论述|简答|解答',
  fill: '填空',
};
export function* questionBatches(counts, sample) {
  const position = (type) => {
    const index = sample.search(new RegExp(labels[type]));
    return index < 0 ? Infinity : index;
  };
  const order = Object.keys(types).filter(t=>Object.hasOwn(counts,t)).sort((a, b) => position(a) - position(b));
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

const questionNumber = /^(?:第\s*\d+\s*题|\d+\s*[.、)])\s*/;
const answerLabel = /(?:【(?:参考答案|正确答案|答案)】\s*:?|(?:参考答案|正确答案|答案)\s*[:：])\s*/;

function unlabelledType(text) {
  const [stem, answer = ''] = text.split(answerLabel);
  if (/^(?:正确|错误|对|错|[√×✓✗])(?:[\s。.,，]|$)/.test(answer.trim())) return 'judge';
  if (/(?:^|\s)A[.、):\s]+(?:正确|对)\s+(?:B[.、):\s]+)(?:错误|错)(?:\s|$)/i.test(stem)) return 'judge';
  const letters = answer.trim().match(/^([A-J](?:[\s、,，和及]*[A-J])*)(?=[\s。.;；(（]|$)/i);
  if (letters) return new Set(letters[1].toUpperCase().match(/[A-J]/g)).size > 1 ? 'multi' : 'single';
  const options = [...stem.matchAll(/(?:^|\s)([A-J])(?:[.、):]\s*|\s+)/gim)];
  if (new Set(options.map(m => m[1].toUpperCase())).size >= 2) {
    return /多选|哪些|哪几|选出所有/.test(stem.split(/(?:^|\s)A[.、):\s]/i)[0]) ? 'multi' : 'single';
  }
  if (/简述|论述|请说明|请解释|说明理由/.test(stem)) return 'essay';
  return null;
}

export function inferCounts(sample = '') {
  const defaults = { single: 3, multi: 2, judge: 0, essay: 0 };
  const counts = { single: 0, multi: 0, judge: 0, essay: 0, ...(/填空/.test(sample)?{fill:0}:{}) };
  const typeName = '(单项选择|多项选择|单选|多选|判断|是非|议论|论述|简答|解答|填空)';
  const badge = new RegExp('^(?:第\\s*)?\\d+[\\s\\p{P}]*?' + typeName + '题?\\s*(?:\\d+\\s*/\\s*\\d+)?\\s*$', 'u');
  const heading = new RegExp('^(?:[一二三四五六七八九十0-9]+[、.）)]\\s*)?(?:【|\\[)?' + typeName + '题?(?=$|[\\s(【:，,\\]】])');
  let section = null, declared = 0, seen = 0, lines = [];
  let badgeItem = false, answerOnNextLine = false;
  function finishQuestion() {
    if (!lines.length) return;
    if (section) seen++;
    else {
      const type = unlabelledType(lines.join('\n'));
      if (type) counts[type]++;
    }
    lines = [];
  }
  function finishSection() {
    finishQuestion();
    if (section) counts[section] += Math.max(declared, seen, 1);
    seen = declared = 0;
    section = null;
  }
  for (const raw of sample.normalize('NFKC').split(/\r?\n/)) {
    const line = raw.trim().replace(/^#+\s*|\*\*/g, '');
    if (!line) continue;
    const item = line.match(badge);
    if (item) {
      const type = Object.keys(labels).find(key => new RegExp(labels[key]).test(item[1]));
      if (section !== type) finishSection();
      section = type;
      seen++;
      badgeItem = true;
      continue;
    }
    const match = line.match(heading);
    if (match) {
      answerOnNextLine = false;
      finishSection();
      badgeItem = false;
      section = Object.keys(labels).find(k => new RegExp(labels[k]).test(match[1]));
      declared = Number(line.match(/(\d+)\s*(?:道|题)(?![号目])/)?.[1] ?? 0);
    } else if (!badgeItem) {
      if (questionNumber.test(line)) {
        finishQuestion();
        answerOnNextLine = false;
      }
      lines.push(line);
      if (!section && (answerOnNextLine || answerLabel.test(line))) {
        answerOnNextLine = !answerOnNextLine && !line.split(answerLabel)[1]?.trim();
        if (!answerOnNextLine) finishQuestion();
      }
    }
  }
  finishSection();
  return Object.values(counts).some(Boolean) ? counts : defaults;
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
  const seen = new Set(existing.map(stemKey));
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
    const key=stemKey({stem:q.stem,figure:source.figure});
    if (seen.has(key)) fail('题干重复');
    seen.add(key);
    actual[q.type] = (actual[q.type] || 0) + 1;
    const options = ['essay','fill'].includes(q.type) ? [] : q.options;
    let answer = [];
    if (q.type === 'fill') {
      if (!textField(q.reference) || q.reference.length>300) fail('请填写标准答案');
      if (q.aliases && (!Array.isArray(q.aliases) || q.aliases.length>12 || q.aliases.some(x=>!textField(x)||x.length>300))) fail('等价答案无效');
    } else if (q.type === 'essay') {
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
        new Set(options.map(mathKey)).size !== options.length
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
      reference: ['essay','fill'].includes(q.type) ? q.reference.trim() : '',
      ...(q.type==='fill'?{aliases:q.aliases||[]}:{}),
      ...(source.figure ? {figure:source.figure} : {}),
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
export function validateResponse(q, value) {
  if(q.type==='fill'){
    if(typeof value!=='string'||!value.trim()||value.length>300)throw Error('请填写答案（最多 300 字）');
    return;
  }
  if (q.type === 'essay') {
    if (typeof value !== 'string' || !value.trim() || value.length > 20000)
      throw Error('请填写作答（最多 2 万字）');
    return;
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
}

export function grade(q, value) {
  validateResponse(q, value);
  if (q.type === 'fill') return [q.reference,...(q.aliases||[])].some(x => equivalent(value,x));
  if (q.type === 'essay') return null;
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
  for (const { id, correct, mode, seq, hints } of responses) {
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
        pending: !correct || (!!hints && !!prev?.pending),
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
