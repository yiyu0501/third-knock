// 牆上那張規則：老人很久以前寫給女兒玩尋寶用的。六條，每一條都是真的，剛好對應一個機關。
// 打電話的人叫你不要管它，因為他從來看不懂。玩家用到哪一條，那一條就被粉筆打勾。
// 還有小細節：散在走得到的地方，不找也能過關，找到會記下來。
import { canvas } from './textures.js';
import { chalk, loop } from './chalk.js';

const P = (d) => (x) => x.stroke(new Path2D(d));
export const RULES = [
  { id: 'fire', zh: '白紙有話，要用火問。', draw: P('M8 6h20v22M8 6v32h12M30 44c-10 0-12-10-5-17 1 4 3 4 4-1 1-5 4-6 5-9 6 6 9 27-4 27M13 14h10M13 21h7') },
  { id: 'shut', zh: '天黑了，門要從裡面鎖。', draw: P('M8 43V6h24v37M6 43h29M26 24a1.500 1.500 0 1 1-.1 0M46 8a8 8 0 1 0 0 14A9 9 0 0 1 46 8') },
  { id: 'wall', zh: '畫照順序擺，牆就會開。', draw: P('M4 12h11v14H4zM18 12h11v14H18zM32 12h11v14H32zM9 34v8M22 34v8M26 34v8M34 34v8M38 34v8M42 34v8') },
  { id: 'film', zh: '底片上看到的，都是反的。', draw: P('M4 12h40v24H4zM4 18h40M4 30h40M18 18v12M31 18v12M9 15h.500M17 15h.500M25 15h.500M33 15h.500M9 33h.500M17 33h.500M25 33h.500M33 33h.500') },
  { id: 'moon', zh: '月亮只有一個。多的是假的。', draw: P('M19 8a14 14 0 1 0 6 26A15 15 0 0 1 19 8M39 6a9 9 0 1 0 5 16A10 10 0 0 1 39 6M30 4l18 22') },
  { id: 'knock', zh: '敲兩聲是自己人，第三聲裡面敲。自己敲滿三聲的，不要開。', draw: P('M7 10L4 38M15 10l-3 28M24 5v38M38 8c-5 10-1 20-6 32') },
];
/** 每一條到底在說什麼：結局時才給人看 */
export const TRUTH = { fire: '老人把盒子的號碼寫在白紙上，火一烤就看得到。', shut: '你鎖了門，畫商才進不來。', wall: '儲藏室的牆後面有樓梯。老人就是從那裡逃走的。', film: '底片拍的是那幅畫原本的樣子，只有一個月亮。', moon: '第二個月亮是後來加的，蓋住了老人的簽名。', knock: '女兒從小敲兩聲，老人在裡面敲第三聲。畫商不知道，所以他敲三聲。' };
export const CLUES = {
  clock: P('M24 5a19 19 0 1 1-.1 0M24 24L13 30M24 24l-10-9'), hole: P('M24 8c18 0 20 28 0 30C6 38 4 10 24 8M15 24c5-7 13-7 18 0-5 7-13 7-18 0M24 23a1.500 1.500 0 1 1-.1 0'), slip: P('M9 6h30v36H9zM15 18c0-6 18-6 18 0l-4 2-2-3h-6l-2 3zM18 22h12l3 12H15zM12 9l25 30'),
  prints: P('M12 40C8 30 9 12 16 10c7 1 7 18 5 30-2 4-7 4-9 0M29 38C25 28 27 10 33 8c7 1 7 18 5 30-2 4-7 4-9 0'), booth: P('M10 44V8h28v36zM15 13h18v22H15zM24 13v10M20 23c0 7 8 7 8 0'), cup: P('M9 17h23v11c0 9-23 9-23 0zM32 20c9-2 9 9 0 8M6 41h30M15 11c-3-4 3-5 0-9M24 11c-3-4 3-5 0-9'),
  draft: P('M16 44V26h10v18zM21 26v-4M21 21c-3-5 6-8 12-15 1 8-2 14-12 15M36 14h8M38 22h7M36 30h8'), cat: P('M10 24C8 16 9 10 11 5l8 6c4-1 7-1 11 0l8-6c2 6 3 12 1 19-3 9-26 9-29 0M18 18h.5M31 18h.5M23 23l2 2 2-2M21 11v5M25 10v6M29 11v5M14 30c-5 5-5 9-4 13h28c2-5 1-9-3-13'),
  life: P('M4 30c0 14 26 14 26 0zM2 30h30M17 44v-2M34 8L24 26M40 10L28 27M36 34h8'), rummage: P('M6 6h36v36H6zM6 18h36M6 30h36M12 6v12M18 6v12M24 8l5 10M14 18v12M30 18v12M20 30l-4 12M36 30v12'), water: P('M24 5c9 11 12 16 12 21a12 12 0 0 1-24 0c0-5 3-10 12-21M18 27a6 6 0 0 0 6 6M4 42c6-4 10 3 16 0s10-3 16 0 8 0 8 0'),
  mail: P('M6 14h36v24H6zM12 21h24M14 21V6l20 2v13M18 11l11 1M18 15l11 1'), scratch: P('M10 6L7 34M17 6l-3 28M24 6l-3 28M31 6l-3 28M4 26L36 12M40 8l-3 30'),
};
const store = (k) => { let s; try { s = new Set(JSON.parse(localStorage.getItem(k)) ?? []); } catch { s = new Set(); } return { has: (v) => s.has(v), size: () => s.size, add(v) { s.add(v); try { localStorage.setItem(k, JSON.stringify([...s])); } catch {} }, reset(a = []) { s = new Set(a); try { localStorage.setItem(k, JSON.stringify(a)); } catch {} } }; };
export const broken = store('third-knock-rules'), clues = store('third-knock-clues');
/** 直接從第 n 關開始玩：前面的規則當作都用過了 */
export const upTo = (n) => { const a = [[], ['fire', 'shut'], ['fire', 'shut', 'wall'], ['fire', 'shut', 'wall', 'film', 'knock']][n - 1]; if (n === 1) { broken.reset(); clues.reset(); } else for (const k of a) broken.has(k) || broken.add(k); };

/** 規則那張紙：老人的字，很舊了。now：正在打勾的那條 */
export const card = canvas(640, 860, () => {});
export function drawCard(now, k = 1) {
  const x = card.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.clearRect(0, 0, 640, 860); x.fillStyle = '#ddd0ac'; x.beginPath(); x.moveTo(8, 12); for (let i = 0; i <= 40; i++) x.lineTo(8 + i * 15.6, 8 + Math.sin(i * 2.3) * 3); for (let i = 0; i <= 40; i++) x.lineTo(632 + Math.sin(i * 1.9) * 3, 12 + i * 20.9); for (let i = 40; i >= 0; i--) x.lineTo(8 + i * 15.6, 850 + Math.sin(i * 1.7) * 4); x.closePath(); x.fill();
  x.save(); x.globalAlpha = .13; x.fillStyle = '#6b4a20'; for (const [a, b, r] of [[90, 760, 120], [590, 90, 90], [330, 420, 60]]) { const g = x.createRadialGradient(a, b, 0, a, b, r); g.addColorStop(0, '#6b4a20'); g.addColorStop(1, 'rgba(107,74,32,0)'); x.fillStyle = g; x.fillRect(0, 0, 640, 860); } x.restore();
  x.strokeStyle = x.fillStyle = '#23407c'; x.lineCap = x.lineJoin = 'round'; x.textBaseline = 'middle'; x.font = '52px Iansui, serif'; x.fillText('這個家的規則', 60, 66); x.lineWidth = 3; P('M58 100C180 96 320 104 380 99')(x);
  RULES.forEach((r, i) => { const y = 158 + i * 118; x.save(); x.translate(44, y - 38); x.scale(1.55, 1.55); x.lineWidth = 2.2; r.draw(x); x.restore(); x.font = '36px Iansui, serif'; const L = r.zh.match(/[^，。]+[，。]/g).reduce((o, t) => { if (o.length && x.measureText(o.at(-1) + t).width <= 440) o[o.length - 1] += t; else o.push(t); return o; }, []); L.forEach((t, j) => x.fillText(t, 146, y + (j - (L.length - 1) / 2) * 38)); });
  // 角落有一隻貓，是畫給小孩看的
  x.save(); x.translate(520, 34); x.scale(1.5, 1.5); x.lineWidth = 2; P('M10 24C8 16 9 10 11 5l8 6c4-1 7-1 11 0l8-6c2 6 3 12 1 19-3 9-26 9-29 0M18 18h.5M31 18h.5M23 23l2 2 2-2M21 11v5M25 10v6M29 11v5')(x); x.restore();
  RULES.forEach((r, i) => { if (!broken.has(r.id)) return; const y = 158 + i * 118, q = r.id === now ? k : 1; x.save(); x.strokeStyle = '#a8291c'; x.lineWidth = 9; x.globalAlpha = .88; tick(x, 26, y + 26, 1.25, q); x.restore(); });
  return card;
}
/** 打勾，q 從 0 到 1 */
const tick = (x, u, v, s, q) => { x.beginPath(); x.moveTo(u, v); const a = Math.min(1, q * 3), b = Math.max(0, (q - .33) / .67); x.lineTo(u + 13 * s * a, v + 16 * s * a); if (b) x.lineTo(u + 13 * s + 30 * s * b, v + 16 * s - 48 * s * b); if (q > 0) x.stroke(); };
/** 螢幕上方那一條：剛用到的規則，畫面上看得到它被打勾 */
export const strip = (r, k) => { const L = r.zh.length > 15 ? r.zh.split(/(?<=。)(?=.)/) : [r.zh]; return chalk(560, 74, (x) => { x.save(); x.translate(12, 13); r.draw(x); x.restore(); x.font = (L.length > 1 ? 23 : 27) + 'px Iansui, serif'; x.textBaseline = 'middle'; L.forEach((t, i) => x.fillText(t, 78, 40 + (i - (L.length - 1) / 2) * 30, 410)); x.lineWidth *= 2; tick(x, 498, 36, .95, k); }, { line: 2.4 }); };
export const badge = (id) => chalk(150, 64, (x) => { x.save(); x.translate(9, 8); CLUES[id](x); x.restore(); loop(33, 32, 29)(x); x.font = '30px Iansui, serif'; x.textBaseline = 'middle'; x.fillText(clues.size() + '/' + Object.keys(CLUES).length, 78, 35); }, { line: 2.4 });
export const clueRow = (s = 40) => { const all = Object.entries(CLUES), n = all.length; return chalk(n * (s + 8), s + 4, (x) => all.forEach(([k, d], i) => { x.save(); x.translate(i * (s + 8) + 4, 2); x.scale(s / 48, s / 48); x.lineWidth /= s / 48; if (!clues.has(k)) x.globalAlpha *= .2; d(x); x.restore(); }), { line: 2 }); };
