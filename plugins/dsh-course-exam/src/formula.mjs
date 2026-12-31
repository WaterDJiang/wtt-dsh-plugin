import katex from 'katex';
export const escapeText = (s) =>
  String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const math = /\$\$([\s\S]+?)\$\$|\$([^\n$]+?)\$|\\\((.+?)\\\)|\\\[([\s\S]+?)\\\]/g;
export function mathHtml(text) {
  const s = String(text);
  let html = '',
    offset = 0;
  for (const m of s.matchAll(math)) {
    html += escapeText(s.slice(offset, m.index));
    const formula = m[1] || m[2] || m[3] || m[4];
    try {
      if (formula.length > 3000) throw Error();
      html += katex.renderToString(formula, {
        displayMode: !!(m[1] || m[4]),
        output: 'mathml',
        trust: false,
        throwOnError: true,
        maxExpand: 300,
        maxSize: 12,
        strict: 'error',
      });
    } catch {
      html += escapeText(m[0]);
    }
    offset = m.index + m[0].length;
  }
  return html + escapeText(s.slice(offset));
}
