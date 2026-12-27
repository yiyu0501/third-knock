// 結局之後：講清楚這是哪個結局、為什麼，再用十張粉筆畫把今晚的事從頭講一遍。
import { chalk, loop } from './chalk.js';
import { sfx } from './audio.js';
import { RULES, TRUTH, CLUES, clueRow, clues } from './rules.js';

const P = (d) => (x) => x.stroke(new Path2D(d));
/** 十張回顧圖在 vendor/recap，用遊戲裡的場景和人物擺出來再畫成粉筆畫（tools/recap.py） */
export const STORY = [
  '牆上那幅畫是假的。是老人在 1946 年仿的。畫商一直拿它騙人。',
  '老人不想再騙人，說明天就要講出去。今天晚上，畫商來搶他的報告。老人把錄音機藏在書裡，錄了下來。',
  '兩個人拉扯，老人倒下。畫商以為他死了，把他拖進儲藏室，鎖起來。',
  '老人醒了，從牆後面的樓梯爬到三樓。電話鎖著，鑰匙在畫商身上，他打不出去。',
  '畫商回書房收拾，看到門底下有腳。儲藏室的鎖沒有動過，他以為是鬼，不敢再進來。',
  '他手上有你的名片，就打電話叫你今晚先來，替他收好。他要你戴的手套，是他自己戴過的。',
  '牆上那張規則，是老人以前寫給女兒玩尋寶的。畫商看不懂，叫你不要管。',
  '天花板的聲音、門外的影子，都是老人。他以為你跟畫商是一夥的，叫你回家，又關了燈，都是不想讓你把證據收掉。',
  '畫商鎖上鐵門，上來敲門。敲到第二下，三樓的樓梯轉角探出一個頭，是「死掉」的老人。他嚇得背撞上門，這就是第三聲。然後踩空，滾了下去。',
  '你找到三樓，說是他女兒叫你來的，老人才相信你。女兒報的警，也剛好到了。',
];
const F = { photo: 'M8 10h32v26H8zM24 22a3.500 3.500 0 1 1-.1 0M17 34c0-9 14-9 14 0', chair: 'M15 6v36M15 25h18M33 25v17M15 11h3', third: 'M14 10l-3 28M25 10l-3 28M37 8c-6 10-2 20-7 32M39 10c-5 9-2 20-6 30' };
export const ENDS = {
  photo: ['照片', '他敲滿三聲，你還是開了門。', '房間跟照片一樣整齊。照片裡，現在有你。'],
  chair: ['空椅子', '你沒有開門。可是你放進信封的，全都指著老人。', '他不見了。女兒只看到一張空椅子，畫商沒事。'],
  third: ['第三聲', '你照著老人的規則，敲了第三聲，也留下了證據。', '畫商被帶走。老人也跟著去，把畫的事講清楚。'],
};
const el = (tag, cls, text) => { const o = document.createElement(tag); if (cls) o.className = cls; if (text) o.textContent = tag === 'p' ? text.replace(/。(?=.)/g, '。\n') : text; return o; };
const frame = (k, on, s = 62) => chalk(s, s, (x) => { x.scale(s / 62, s / 62); x.lineWidth /= s / 62; if (!on) x.globalAlpha *= .22; P('M4 5l54-2-1 55-52 1z')(x); x.translate(7, 7); x.stroke(new Path2D(F[k])); }, { line: 2.4 });
export const seenEnds = () => { try { return (JSON.parse(localStorage.getItem('third-knock-ends')) ?? []).filter((k) => ENDS[k]); } catch { return []; } };
export const lastEnd = () => { try { const k = JSON.parse(localStorage.getItem('third-knock-4'))?.ending; return ENDS[k] ? k : seenEnds().at(-1); } catch { return null; } };

/** 畫在 box 裡。art 是剛演完的最後一個畫面；從標題回來看就沒有，改用大圖案。proof 是信封裡的三樣 */
export function showEnding(box, id, { art, proof = [], seen = seenEnds(), tap = () => {} }) {
  const [name, why, what] = ENDS[id], left = el('div', 'art'), right = el('div', 'text'), list = el('div', 'row ends'); left.append(art ?? frame(id, true, 220));
  if (proof.length) { const p = el('div', 'row proof'); proof.forEach(([n, , draw]) => { const f = el('figure'); f.append(chalk(52, 52, (x) => { x.translate(2, 2); draw(x); }, { line: 2.4 }), el('figcaption', '', n)); p.append(f); }); right.append(el('h2', '', '結局：' + name), p, el('p', '', why), el('p', '', what)); } else right.append(el('h2', '', '結局：' + name), el('p', '', why), el('p', '', what));
  const story = el('button', 'word', '今晚到底怎麼了'); story.id = 'story'; story.onclick = () => { tap(); tell(box, () => showEnding(box, id, { art, proof, seen, tap }), tap); }; const law = el('button', 'word', '那些規則在說什麼'); law.id = 'law'; law.onclick = () => { tap(); laws(box, () => showEnding(box, id, { art, proof, seen, tap }), tap); }; const two = el('div', 'row two'); two.append(story, law); right.append(two); const found = el('div', 'found'); found.append(clueRow(30), el('span', '', '細節 ' + clues.size() + '/' + Object.keys(CLUES).length)); right.append(found);
  for (const k of Object.keys(ENDS)) { const on = seen.includes(k), b = el('button', k === id ? 'now' : ''); b.append(frame(k, on), el('span', '', on ? ENDS[k][0] : '？')); b.disabled = !on || k === id; b.setAttribute('aria-label', on ? '結局：' + ENDS[k][0] : '還沒看過的結局'); b.onclick = () => { tap(); showEnding(box, k, { seen, tap }); }; list.append(b); }
  right.append(list); box.className = ''; box.replaceChildren(left, right);
}
/** 六條規則，和它真正的意思 */
function laws(box, done, tap) { const b = el('button', 'panel laws'), t = el('div', 'table'); b.id = 'laws'; for (const r of RULES) { const row = el('div', 'law'), w = el('span'); row.append(chalk(48, 48, r.draw, { line: 2.4 })); w.append(el('i', '', r.zh), el('b', '', TRUTH[r.id])); row.append(w); t.append(row); } b.append(t); b.onclick = () => { tap(); done(); }; box.className = 'telling'; box.replaceChildren(b); }
/** 十張畫，點一下翻一張 */
function tell(box, done, tap) {
  const pics = STORY.map((t, n) => { const m = new Image(); m.src = new URL(`../vendor/recap/${n + 1}.jpg`, import.meta.url); m.alt = ''; m.className = 'plate'; return m; });
  let i = 0; const draw = () => { if (i === 8) { sfx.knock2(); setTimeout(() => i === 8 && sfx.knock3(), 1150); setTimeout(() => i === 8 && sfx.tumble(), 1900); } const text = STORY[i], b = el('button', 'panel'), c = pics[i]; b.id = 'panel'; b.setAttribute('aria-label', text + '（點一下看下一張）'); const dots = chalk(26 + STORY.length * 18, 22, (x) => STORY.forEach((_, n) => { x.save(); if (n > i) x.globalAlpha *= .22; x.beginPath(); x.moveTo(14 + n * 18, 4); x.lineTo(11 + n * 18, 18); x.stroke(); x.restore(); }), { line: 3 }); b.append(c, el('p', '', text), dots); b.onclick = () => { tap(); ++i < STORY.length ? draw() : done(); }; box.className = 'telling'; box.replaceChildren(b); b.focus({ preventScroll: true }); }; draw();
}
