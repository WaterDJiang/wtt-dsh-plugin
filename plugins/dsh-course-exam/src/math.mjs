// Exact rational coefficients in ascending powers of one variable. No eval or sampling.
const clean = (s) =>
  s
    .replaceAll('²', '^2')
    .replaceAll('³', '^3')
    .normalize('NFC')
    .replace(/[！-～]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 65248))
    .trim()
    .replace(/^\$\$?|\$\$?$/g, '')
    .replace(/−/g, '-')
    .replace(/\\(?:left|right)/g, '')
    .replace(/×|\\(?:times|cdot)/g, '*')
    .replace(/÷|\\div/g, '/')
    .replace(/\\%/g, '%')
    .replace(/\s+/g, '');
function polynomial(input) {
  let s = clean(input);
  if (s.length > 120) throw Error();
  for (let i = 0; i < 5; i++) s = s.replace(/\\[dt]?frac\{([^{}]+)\}\{([^{}]+)\}/g, '(($1)/($2))');
  s = s.replaceAll('{', '(').replaceAll('}', ')');
  let pos = 0,
    variable = '';
  function rational(n, d = 1n) {
    if (!d || n.toString().length + d.toString().length > 500) throw Error();
    let a = n,
      b = d;
    while (b) [a, b] = [b, a % b];
    if ((d < 0n) !== (a < 0n)) a = -a;
    return [n / a, d / a];
  }
  const zero = [0n, 1n],
    one = [[1n, 1n]];
  const plus = ([a, b] = zero, [c, d] = zero) => rational(a * d + b * c, b * d);
  const times = ([a, b], [c, d]) => rational(a * c, b * d);
  const scale = (p, f) => p.map((x) => times(x, f));
  function multiply(p, q) {
    if (p.length + q.length > 18) throw Error();
    const r = [];
    p.forEach((x, i) => q.forEach((y, j) => (r[i + j] = plus(r[i + j], times(x, y)))));
    return r;
  }
  const take = (t) => s.startsWith(t, pos) && !!(pos += t.length);
  function power() {
    if (take('-')) return scale(power(), [-1n, 1n]);
    if (take('+')) return power();
    let p;
    if (take('(')) {
      p = add();
      if (!take(')')) throw Error();
    } else if (/^[a-z]$/.test(s[pos] || '')) {
      const v = s[pos++];
      if (variable && v !== variable) throw Error();
      variable = v;
      p = [zero, [1n, 1n]];
    } else {
      const num = s.slice(pos).match(/^(?:\d+(?:\.\d+)?|\.\d+)/)?.[0];
      if (!num) throw Error();
      pos += num.length;
      p = [rational(BigInt(num.replace('.', '')), 10n ** BigInt(num.split('.')[1]?.length || 0))];
    }
    if (take('^')) {
      const brace = take('(');
      const n = s.slice(pos).match(/^(?:1[0-2]|[0-9])(?!\d)/)?.[0];
      if (!n || (n === '0' && p.every(([v]) => !v))) throw Error();
      pos += n.length;
      if (brace && !take(')')) throw Error();
      const base = p;
      p = one;
      for (let i = 0; i < Number(n); i++) p = multiply(p, base);
    }
    return take('%') ? scale(p, [1n, 100n]) : p;
  }
  function product() {
    let p = power();
    for (;;) {
      if (take('/')) {
        const q = power();
        if (q.length !== 1) throw Error();
        p = scale(p, rational(q[0][1], q[0][0]));
      } else if (take('*') || /^[a-z(]$/.test(s[pos] || '')) p = multiply(p, power());
      else return p;
    }
  }
  function add() {
    let p = product();
    while (s[pos] === '+' || s[pos] === '-') {
      const minus = s[pos++] === '-';
      const q = scale(product(), [minus ? -1n : 1n, 1n]);
      p = Array.from({ length: Math.max(p.length, q.length) }, (_, i) => plus(p[i], q[i]));
    }
    return p;
  }
  const p = add();
  if (pos !== s.length) throw Error();
  while (p.length > 1 && !p.at(-1)[0]) p.pop();
  return (p.length > 1 ? variable : '') + p.map((pair) => pair.join('/')).join(',');
}
export function equivalent(actual, expected) {
  if (!actual.trim() || !expected.trim()) return false;
  if (/\d\s+\d/.test(actual) || /\d\s+\d/.test(expected)) return actual.trim() === expected.trim();
  if (clean(actual) === clean(expected)) return true;
  const root = (s) => {
    if (/^\d+$/.test(clean(s))&&s.length<=300) return BigInt(clean(s))**2n;
    const m = clean(s).match(/^(\d*)\*?(?:\\sqrt|√)(?:\{(\d+)\}|\((\d+)\)|(\d+))$/);
    if (!m || s.length > 300) return null;
    return BigInt(m[1] || 1) ** 2n * BigInt(m[2] || m[3] || m[4]);
  };
  const a = root(actual),
    b = root(expected);
  if (a !== null && b !== null) return a === b;
  try {
    return polynomial(actual) === polynomial(expected);
  } catch {
    return false;
  }
}
export const mathKey = (s) => s.normalize('NFC').replace(/\s+/g, '');
export const mediaPattern = /!\[([^\]\n]*)\]\(wtt:([a-f0-9]{64})\)/g;
export const causes = ['读题', '看图', '公式', '计算', '推理', '书写'];
export const drawKinds = ['直角三角形', '一次函数', '二次函数'];
export function graphProblem(kind, a, b, c = 0, flip = false) {
  if (![a, b, c].every((v) => Number.isInteger(v) && Math.abs(v) <= 12) || !a || !drawKinds.includes(kind))
    throw Error('参数需为 −12 到 12 的整数，a 不能为 0');
  const triangle = kind === drawKinds[0],
    quad = kind === drawKinds[2];
  if (triangle && (a < 1 || b < 1)) throw Error('直角边长度需为正数');
  const sign = (n) => (n < 0 ? String(n) : '+' + n);
  const term = (n, first = false) =>
    (n < 0 ? '-' : first ? '' : '+') + (Math.abs(n) === 1 ? '' : Math.abs(n)) + 'x';
  const expr = term(a, true) + (quad ? '^2' + (b ? term(b) : '') + (c ? sign(c) : '') : b ? sign(b) : '');
  const sq = a * a + b * b;
  let f = Math.floor(Math.sqrt(sq));
  while (sq % (f * f)) f--;
  const answer = triangle
    ? f * f === sq
      ? String(f)
      : (f === 1 ? '' : String(f)) + '\\sqrt{' + sq / (f * f) + '}'
    : String(quad ? 4 * a + 2 * b + c : 2 * a + b);
  return {
    type: 'fill',
    topic: triangle ? '勾股定理' : kind,
    stem: triangle
      ? '如图，$\\angle ACB=90^\\circ$，$AC=' + a + '$，$BC=' + b + '$，求斜边 $AB$ 的长（可用根式）。'
      : '如图，函数 $y=' + expr + '$。求 $x=2$ 时的函数值。',
    reference: answer.includes('sqrt') ? '$' + answer + '$' : answer,
    explanation: triangle
      ? '根据勾股定理，$AB^2=' + a + '^2+' + b + '^2=' + sq + '$。\n斜边长取正值，$AB=' + answer + '$。'
      : '把 $x=2$ 代入 $y=' + expr + '$。\n按先乘方后乘加的顺序算得 $y=' + answer + '$。',
    drawing: { kind, a, b, c, flip },
    options: [],
    answer: [],
    rubric: [],
  };
}
