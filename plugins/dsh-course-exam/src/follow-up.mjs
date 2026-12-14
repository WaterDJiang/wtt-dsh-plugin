// Course text is already split into versioned Markdown sections. Rank those
// sections on demand so edits and project changes never leave a stale index.
function terms(text) {
  const words = new Set();
  for (const token of text.toLowerCase().match(/[a-z0-9]+|[\p{Script=Han}]+/gu) ?? []) {
    if (/^[a-z0-9]/.test(token)) words.add(token);
    else for (let i = 1; i < token.length; i++) words.add(token.slice(i - 1, i + 1));
  }
  return words;
}

export function selectEvidence({ message, previous, question, questions, original, sources }) {
  const weights = new Map();
  for (const [text, weight] of [[question.topic, 1], [previous ?? '', 2], [message, 5]]) {
    for (const term of terms(text)) weights.set(term, weight);
  }
  function score(text) {
    let total = 0;
    for (const token of terms(text)) total += weights.get(token) ?? 0;
    return total;
  }
  const related = new Map();
  for (const q of questions) {
    if (q.id === question.id) continue;
    const relevance = score([q.topic, q.stem, ...q.options].join(' '));
    related.set(q.source.key, Math.max(relevance, related.get(q.source.key) ?? 0));
  }
  const matches = sources.filter((s) => s.key !== original.key)
    .map((source) => ({
      source,
      score: score(source.title) + score(source.text) + (related.get(source.key) ?? 0) / 2,
    }))
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score);
  return [original, ...matches.slice(0, 3).map((item) => item.source)];
}
