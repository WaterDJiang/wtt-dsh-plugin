const week = 7 * 86400000;
const day = (time) => new Date(time).toDateString();

export function outcomes(answers) {
  const totals = { independent: 0, assisted: 0, missed: 0 };
  for (const a of answers) {
    if (a.correct == null) continue;
    totals[!a.correct ? 'missed' : a.hints ? 'assisted' : 'independent']++;
  }
  return totals;
}

// Keep the original first-attempt statistics separate from current mastery.
export function coaching(state, now = Date.now()) {
  const due = new Set(state.dueIds);
  const byTopic = new Map(), latest = new Map(), errors = new Map();
  const recent = [], examples = new Set();
  for (const r of state.rounds) {
    if (r.lesson?.example) examples.add(r.lesson.example);
    for (const [id, a] of Object.entries(r.answers)) {
      if (a.correct == null) continue;
      if (!latest.has(id) || latest.get(id).seq < a.seq) latest.set(id, a);
      if (!a.correct) errors.set(id, (errors.get(id) || 0) + 1);
      if (a.at != null && a.at > now - week && a.at <= now) recent.push({ id, ...a });
    }
  }
  const misses = new Map();
  for (const a of recent) if (!a.correct) misses.set(a.id, (misses.get(a.id) || 0) + 1);
  for (const q of state.questions) {
    if (!byTopic.has(q.topic)) byTopic.set(q.topic, {
      topic: q.topic, rows: [], practiced: 0, independent: 0, pending: 0, assisted: 0,
      missing: 0, extra: 0, recentErrors: 0, due: 0, unseen: 0, last: 0,
    });
    const t = byTopic.get(q.topic);
    t.rows.push(q);
    const a = latest.get(q.id);
    if (!a) t.unseen += Number(!examples.has(q.id));
    else {
      t.last = Math.max(t.last, a.seq);
      if (q.type !== 'essay') {
        t.practiced++;
        if (a.correct && !a.hints) t.independent++;
      }
      if (!a.correct) {
        t.pending += errors.get(q.id);
        if (q.type === 'multi' && Array.isArray(a.value)) {
          if (q.answer.some(i => !a.value.includes(i))) t.missing++;
          if (a.value.some(i => !q.answer.includes(i))) t.extra++;
        }
      }
      else if (a.hints) t.assisted++;
    }
    t.recentErrors += misses.get(q.id) || 0;
    if (due.has(q.id)) t.due++;
  }
  const priority = (t) => t.pending ? 4 : t.assisted ? 3 : t.due ? 2 : t.unseen ? 1 : 0;
  const topics = [...byTopic.values()].sort((a,b) => priority(b) - priority(a) ||
    b.pending - a.pending || b.assisted - a.assisted || a.last - b.last || b.rows.length - a.rows.length);
  const fresh = (q) => !latest.has(q.id) && !examples.has(q.id);
  function practiceOrder(q) {
    const a = latest.get(q.id);
    return fresh(q) ? 0 : a && !a.correct ? 1 : a?.hints ? 2 : due.has(q.id) ? 3 : 4;
  }
  for (const t of topics) t.rows.sort((a,b) => practiceOrder(a) - practiceOrder(b) ||
    (latest.get(a.id)?.seq ?? 0) - (latest.get(b.id)?.seq ?? 0));

  function previous(mode) {
    const round = state.rounds.find(r => r.mode === mode && r.lesson);
    if (!round) return;
    const complete = round.ids.every(id => round.answers[id]?.correct != null);
    const time = Math.max(round.lesson.started, ...Object.values(round.answers).map(a => a.at || 0));
    if (!complete || (mode === 'daily' ? day(now) === day(time) : time > now - week))
      return { ...round.lesson, ids: round.ids, round: round.id, complete };
  }
  function dailyPlan(t) {
    if (!t) return;
    const detail = [t.missing && '漏选 ' + t.missing + ' 题', t.extra && '误选 ' + t.extra + ' 题'].filter(Boolean);
    const reason = t.pending ? ['待巩固题目累计答错 ' + t.pending + ' 次', ...detail].join(' · ') :
      t.assisted ? t.assisted + ' 道题曾靠提示答对' : t.due ? t.due + ' 道题到期复习' :
      t.unseen ? '还有 ' + t.unseen + ' 道新题' : '间隔巩固';
    const problem = q => latest.get(q.id)?.correct === false || latest.get(q.id)?.hints;
    // An unresolved mistake can be the example once, then it needs an actual retry.
    const example = t.rows.length >= 3 ? (
      t.rows.find(q => latest.get(q.id)?.correct === false && !examples.has(q.id)) ||
      t.rows.find(q => latest.has(q.id) && !problem(q)) ||
      t.rows.find(q => !problem(q)) || t.rows.at(-1)
    ) : null;
    const pool = t.rows.filter(q => q !== example);
    const check = pool.shift();
    const retry = pool.find(problem);
    const rows = (retry ? [retry, ...pool.filter(q => q !== retry)] : pool).slice(0, 2);
    rows.push(check);
    return { topic: t.topic, reason, example: example?.id, ids: rows.map(q => q.id) };
  }
  const repeat = topics.filter(t => t.recentErrors >= 2).sort((a,b) => b.recentErrors - a.recentErrors).slice(0,5);
  const weekly = previous('weekly') || (repeat.length ? {
    topic: repeat.map(t => t.topic).join('、'), reason: '近 7 天同一考点答错至少 2 次',
    ids: repeat.flatMap(t => t.rows.slice(0, repeat.length > 2 ? 1 : 2).map(q => q.id)),
  } : null);
  return { daily: previous('daily') || dailyPlan(topics[0]), weekly, byTopic, topics, totals: outcomes(recent) };
}

export function prompts(q) {
  const key = q.stem.match(/不属于|不正确|不包括|不符合|除外|首先|第一步|优先|最适合|最可能|至少|至多|只有|必须|无须|一定|哪些|分别|为什么|如何/);
  return [
    key ? '题目里的「' + key[0] + '」限定了什么？换个说法复述一遍。' : q.figure?'先看图中标注。哪些是已知条件，哪些量需要推导？':'题目给了哪些条件，最后要求你判断什么？',
    '回想「' + q.topic + '」的规则。题干中的哪个条件决定了能否应用这条规则？',
    { multi: '逐项独立找依据。剩下的选项里，还有哪一项也满足条件？',
      single: '比较最难区分的两项。哪一项需要额外假设才能成立？',
      judge: '能不能找到一个满足已知条件、却不符合这句话的反例？',
      fill: '先列出等式，检查符号、单位和化简结果。',
      essay: '把结论、理由和题目中的事实连起来。每一步都能说出依据吗？' }[q.type],
  ];
}
