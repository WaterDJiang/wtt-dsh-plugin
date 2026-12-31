import { prompts } from './coaching.mjs';
import { types } from './exam.mjs';

import {mathHtml as esc} from './formula.mjs';
const letter = i => String.fromCharCode(65 + i);
export const solution = q => q.reference || q.answer.map(letter).join('、');

export function worksheet(topic, rows, guide = false, images = {}) {
  const title = guide ? '陪练指南' : '学员练习';
  return `<!doctype html><html lang="zh-CN"><meta charset="utf-8"><title>${title}</title>
<style>@page{size:A4;margin:17mm}body{font:11pt/1.65 system-ui;color:#182439;max-width:176mm;margin:auto;overflow-wrap:anywhere}header{border-bottom:2px solid #2759aa;padding-bottom:10px}h1{font-size:17pt;margin:0}section{break-inside:avoid;border-bottom:1px solid #bccada;padding:4mm 0}p{margin:4px 0;white-space:pre-wrap}b{color:#254f93}footer{margin-top:5mm;font-size:10pt}</style>
<header>WTT 题库　/　${title}<h1>${esc(topic)}</h1>${guide ? '先让学员复述题意，卡住时每次只问一句。最后一题留给学员独立完成。' : '姓名 __________　日期 __________'}</header>
${rows.map((q,i) => `<section><strong>${i+1}. [${types[q.type]}] ${esc(q.stem)}</strong>
${/^data:image\/(png|jpeg);base64,[a-zA-Z0-9+/]+=*$/.test(images[q.figure])?`<img src="${images[q.figure]}" style="display:block;max-width:100%;max-height:60mm" alt="题图">`:""}
${q.options.map((o,j)=>`<p>${letter(j)}. ${esc(o)}</p>`).join('')}
${guide ? `<p><b>参考答案　</b>${esc(solution(q))}</p><p>${esc(q.explanation)}</p>
${q.rubric.length ? '<p>自评要点　'+esc(q.rubric.join('、'))+'</p>' : ''}
<p><b>引导提问　</b>${esc(prompts(q).join(' '))}</p>
<p>提示 ____ 次　□ 独立答对　□ 提示后答对　□ 还需练习</p>` :
`<p style="height:${q.type === 'essay' ? 38 : 13}mm">作答　________________</p>`}</section>`).join('')}
<footer>${guide ? '下次练习重点' : '我还想问'}　__________________________________</footer></html>`;
}
