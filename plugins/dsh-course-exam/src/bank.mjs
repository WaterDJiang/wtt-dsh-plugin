import { types, validCounts } from './exam.mjs';

export const defaultDraw = { single: 10, multi: 5, judge: 0, essay: 0 };

export function inventory(questions) {
  const counts = { single: 0, multi: 0, judge: 0, essay: 0 };
  for (const q of questions) counts[q.type]=(counts[q.type]??0)+1;
  return counts;
}

export function validPattern(pattern) {
  if (!pattern || Object.keys(pattern).some(k=>!Object.hasOwn(types,k))) return false;
  const weights = Object.keys(types).map(type => type==='fill' && !Object.hasOwn(pattern,type)?0:pattern[type]);
  return weights.every(n => Number.isSafeInteger(n) && n >= 0)
    && Number.isSafeInteger(weights.reduce((a, b) => a + b, 0)) && weights.some(n => n > 0);
}

// Keep overrepresented stock. Divide the remaining places among eligible types.
export function expansionPlan(questions, pattern, amount) {
  const stock = {fill:0,...inventory(questions)};
  const added = inventory([]);
  if(pattern?.fill!=null) added.fill=0;
  if (!Number.isSafeInteger(amount) || amount <= 0 || !validPattern(pattern)) return added;
  let eligible = Object.keys(types).filter(t => pattern[t] > 0);
  let places = amount + eligible.reduce((n, t) => n + stock[t], 0);
  while (eligible.length) {
    const weight = eligible.reduce((n, t) => n + pattern[t], 0);
    const divisor = BigInt(weight);
    const shares = Object.fromEntries(eligible.map(t => [t, BigInt(places) * BigInt(pattern[t])]));
    const fixed = eligible.filter(t => BigInt(stock[t]) * divisor > shares[t]);
    if (fixed.length) {
      places -= fixed.reduce((n, t) => n + stock[t], 0);
      eligible = eligible.filter(t => !fixed.includes(t));
      continue;
    }
    for (const t of eligible) added[t] = Number(shares[t] / divisor) - stock[t];
    const extra = amount - Object.values(added).reduce((a, b) => a + b, 0);
    eligible.sort((a, b) => Number(shares[b] % divisor - shares[a] % divisor));
    for (const t of eligible.slice(0, extra)) added[t]++;
    break;
  }
  return added;
}

// Add the types furthest below the desired proportions in the whole bank.
export function expansionCounts(questions, pattern, amount) {
  const current = {fill:0,...inventory(questions)};
  const added = inventory([]);
  if(pattern?.fill!=null) added.fill=0;
  const eligible = Object.keys(types).filter((k) => pattern[k] > 0);
  const total = eligible.reduce((sum, k) => sum + pattern[k], 0);
  for (let i = 1; i <= amount; i++) {
    const deficit = (k) => (questions.length + i) * pattern[k] / total - current[k] - added[k];
    const type = eligible.reduce((best, k) => deficit(k) > deficit(best) ? k : best);
    added[type]++;
  }
  return added;
}

export function selectFromBank(questions, papers, rounds, counts) {
  if (!validCounts(counts)) throw Error('每套抽取 1–60 题，题数须为非负整数');
  const draws = new Map();
  for (const paper of papers.filter((p) => p.fromBank)) {
    for (const id of paper.ids) draws.set(id, (draws.get(id) || 0) + 1);
  }
  const answered = new Set(rounds.flatMap((r) => Object.keys(r.answers)));
  const topics = new Map();
  const selected = [];
  for (const type of Object.keys(types)) {
    const pool = questions.filter((q) => q.type === type)
      .map((q) => ({ q, tie: Math.random() }));
    if (pool.length < counts[type]) throw Error(`${types[type]}需要 ${counts[type]} 题，题库现有 ${pool.length} 题`);
    for (let i = 0; i < counts[type]; i++) {
      pool.sort((a, b) => (draws.get(a.q.id) || 0) - (draws.get(b.q.id) || 0) ||
        Number(answered.has(a.q.id)) - Number(answered.has(b.q.id)) ||
        (topics.get(a.q.topic) || 0) - (topics.get(b.q.topic) || 0) || a.tie - b.tie);
      const { q } = pool.shift();
      topics.set(q.topic, (topics.get(q.topic) || 0) + 1);
      selected.push(q);
    }
  }
  return selected;
}

export function sourceConfig(questions) {
  const versions = new Map();
  for (const { source } of questions) {
    if (!versions.has(source.version)) versions.set(source.version, new Set());
    versions.get(source.version).add(source.index);
  }
  return [...versions].map(([version, sections]) => ({ version, sections: [...sections] }));
}
