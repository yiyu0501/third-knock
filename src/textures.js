// 所有材質都用程式畫出來：不需要外部圖檔，離線也能跑。
import * as THREE from 'three';

let seed = 7;
export const rnd = (a = 1, b) => { seed = (seed * 16807) % 2147483647; const r = seed / 2147483647; return b === undefined ? r * a : a + r * (b - a); };
export const canvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; };
export function tex(c, rx = 1, ry = 1, srgb = true) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8;
  return t;
}
function speckle(x, w, h, n, col, max = 2) {
  x.fillStyle = col;
  for (let i = 0; i < n; i++) { const s = rnd(.4, max); x.globalAlpha = rnd(.03, .16); x.fillRect(rnd(w), rnd(h), s, s); }
  x.globalAlpha = 1;
}
function grain(x, x0, y0, w, h, n) {           // 沿 x 方向的木紋
  x.save(); x.beginPath(); x.rect(x0, y0, w, h); x.clip();
  for (let i = 0; i < n; i++) {
    const y = y0 + rnd(h), a = rnd(1, 5), f = rnd(.004, .014), p = rnd(6);
    x.strokeStyle = rnd() < .75 ? '#000' : '#d8a468'; x.globalAlpha = rnd(.04, .2); x.lineWidth = rnd(.5, 2);
    x.beginPath(); for (let k = 0; k <= w; k += 16) x.lineTo(x0 + k, y + Math.sin(k * f + p) * a); x.stroke();
  }
  x.restore(); x.globalAlpha = 1;
}
/** 把一張圖重畫成油畫筆觸。sizes 由粗到細；回傳筆觸的起伏，給 bumpMap 用 */
export function oil(c, sizes = [8], { density = 1.5, jitter = 9, alpha = .85, bump = null } = {}) {
  const x = c.getContext('2d'), w = c.width, h = c.height, B = bump ?? canvas(w, h, (b) => { b.fillStyle = '#808080'; b.fillRect(0, 0, w, h); }), b = B.getContext('2d');
  x.lineCap = b.lineCap = 'round';
  for (const s of sizes) {
    const d = x.getImageData(0, 0, w, h).data, lum = (u, v) => { const i = ((Math.max(0, Math.min(h - 1, v | 0)) * w) + Math.max(0, Math.min(w - 1, u | 0))) * 4; return d[i] * .3 + d[i + 1] * .6 + d[i + 2] * .1; };
    for (let n = w * h / (s * s) * density; n > 0; n--) {
      const u = rnd(w), v = rnd(h), i = ((v | 0) * w + (u | 0)) * 4, gx = lum(u + s * .5, v) - lum(u - s * .5, v), gy = lum(u, v + s * .5) - lum(u, v - s * .5);
      const a = Math.hypot(gx, gy) > 7 ? Math.atan2(gy, gx) + Math.PI / 2 : Math.sin(u * .007) * .7 + Math.cos(v * .011) * .6 + rnd(-.3, .3), l = s * rnd(.5, 1.1), k = rnd(-jitter, jitter), X = Math.cos(a) * l, Y = Math.sin(a) * l;
      x.globalAlpha = alpha; x.strokeStyle = `rgb(${d[i] + k | 0},${d[i + 1] + k | 0},${d[i + 2] + k * .8 | 0})`; x.lineWidth = s * rnd(.35, .62); x.beginPath(); x.moveTo(u - X, v - Y); x.quadraticCurveTo(u + Y * .15, v - X * .15, u + X, v + Y); x.stroke();
      b.globalAlpha = .5; b.lineWidth = s * .16; for (const [o, col] of [[-.2, '#d8d8d8'], [.2, '#303030']]) { b.strokeStyle = col; b.beginPath(); b.moveTo(u - X - Y * o, v - Y + X * o); b.lineTo(u + X - Y * o, v + Y + X * o); b.stroke(); }
    }
  }
  x.globalAlpha = 1; return B;
}
export const wood = (base = '#4a2d18', n = 170) => canvas(512, 512, (x, w, h) => {
  x.fillStyle = base; x.fillRect(0, 0, w, h); grain(x, 0, 0, w, h, n); speckle(x, w, h, 900, '#000');
});
export const planks = () => canvas(1024, 1024, (x, w, h) => {
  const N = 8, ph = h / N;
  for (let i = 0; i < N; i++) {
    const off = rnd(w);
    for (const [a, b] of [[0, off], [off, w]]) {
      const l = rnd(17, 25); x.fillStyle = `hsl(${rnd(22, 29)} 40% ${l}%)`; x.fillRect(a, i * ph, b - a, ph); grain(x, a, i * ph, b - a, ph, 34);
    }
    x.fillStyle = '#080402'; x.fillRect(0, i * ph, w, 4); x.fillRect(off, i * ph, 4, ph);
  }
  oil(x.canvas, [10], { density: .8, jitter: 8 }); speckle(x, w, h, 2500, '#000', 3);
});
export const wallpaper = () => canvas(512, 512, (x, w, h) => {
  x.fillStyle = '#2d3a30'; x.fillRect(0, 0, w, h);
  const leaf = (x, r, l) => { x.save(); x.rotate(r); x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(l * .34, -l * .3, l * .2, -l * .8, 0, -l); x.bezierCurveTo(-l * .2, -l * .8, -l * .34, -l * .3, 0, 0); x.fill(); x.restore(); };
  const motif = (cx, cy, s) => {
    x.save(); x.translate(cx, cy); x.scale(s, s); x.fillStyle = '#48583f'; x.strokeStyle = '#48583f'; x.lineWidth = 3;
    x.save(); x.translate(0, 40); for (const [r, l] of [[0, 110], [.42, 92], [-.42, 92], [.9, 70], [-.9, 70], [1.45, 46], [-1.45, 46]]) leaf(x, r, l); x.restore();
    for (const m of [1, -1]) { x.beginPath(); x.moveTo(0, 104); x.bezierCurveTo(m * 60, 96, m * 74, 60, m * 104, 8); x.stroke(); }
    x.save(); x.translate(0, 44); x.rotate(Math.PI); leaf(x, 0, 52); x.restore(); x.restore();
  };
  for (const [a, b] of [[128, 128], [384, 128], [0, 384], [256, 384], [512, 384]]) motif(a, b, 1.05);
  oil(x.canvas, [9], { density: 1.1, jitter: 7 }); speckle(x, w, h, 2500, '#0b0d08', 3);
});
export const grime = () => canvas(256, 256, (x, w, h) => {     // 牆面髒污（乘在壁紙上）
  const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#6f675a'); g.addColorStop(.3, '#fff'); g.addColorStop(1, '#a79d8c');
  x.fillStyle = g; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 26; i++) { const a = rnd(w), l = rnd(30, 170), k = x.createLinearGradient(0, 0, 0, l); k.addColorStop(0, 'rgba(40,30,18,.3)'); k.addColorStop(1, 'rgba(40,30,18,0)'); x.fillStyle = k; x.fillRect(a, 0, rnd(3, 16), l); }
});
export const rug = () => canvas(1024, 768, (x, w, h) => {
  x.fillStyle = '#5a1c1a'; x.fillRect(0, 0, w, h);
  [[0, '#201611'], [22, '#a37c46'], [32, '#1d2b38'], [96, '#a37c46'], [106, '#6a2320']].forEach(([m, c]) => { x.fillStyle = c; x.fillRect(m, m, w - 2 * m, h - 2 * m); });
  x.fillStyle = '#b08a52';
  const dia = (cx, cy, r, c) => { x.fillStyle = c; x.beginPath(); x.moveTo(cx, cy - r); x.lineTo(cx + r, cy); x.lineTo(cx, cy + r); x.lineTo(cx - r, cy); x.fill(); };
  for (let i = 0; i < 17; i++) for (const y of [64, h - 64]) { dia(64 + i * 56, y, 19, '#b08a52'); dia(64 + i * 56, y, 10, '#6a2320'); }
  for (let i = 1; i < 12; i++) for (const a of [64, w - 64]) { dia(a, 64 + i * 58.2, 19, '#b08a52'); dia(a, 64 + i * 58.2, 10, '#6a2320'); }
  for (let j = 0; j < 7; j++) for (let i = 0; i < 11; i++) dia(152 + i * 72 + (j % 2) * 36, 160 + j * 75, 12, j % 2 ? '#8c6a3c' : '#38495a');
  x.save(); x.translate(w / 2, h / 2); x.scale(1.4, 1); [[190, '#1d2b38'], [172, '#b08a52'], [160, '#4c1615'], [104, '#b08a52'], [94, '#1d2b38'], [44, '#a37c46']].forEach(([r, c]) => dia(0, 0, r, c)); x.restore();
  x.globalAlpha = .13; x.fillStyle = '#000'; for (let y = 0; y < h; y += 3) x.fillRect(0, y, w, 1); for (let k = 0; k < w; k += 3) x.fillRect(k, 0, 1, h); x.globalAlpha = 1;
  oil(x.canvas, [7], { density: 1, jitter: 10 }); speckle(x, w, h, 4000, '#120a06', 3);
});
export const vase = () => canvas(512, 512, (x, w, h) => {
  x.fillStyle = '#cfd3cc'; x.fillRect(0, 0, w, h); x.strokeStyle = x.fillStyle = '#23406b';
  for (const y of [30, 44, 400, 470]) x.fillRect(0, y, w, y === 470 ? 12 : 5);
  for (let i = 0; i < 4; i++) {
    x.save(); x.translate(i * 128 + 64, 225); x.lineWidth = 5; x.beginPath(); x.moveTo(-34, 130); x.bezierCurveTo(30, 60, -40, 0, 14, -100); x.stroke();
    for (let k = 0; k < 7; k++) { x.save(); x.translate(Math.sin(k * 1.4) * 16, 110 - k * 32); x.rotate(k % 2 ? .9 : -.9); x.beginPath(); x.ellipse(0, -20, 7, 22, 0, 0, 7); x.fill(); x.restore(); }
    for (let k = 0; k < 6; k++) { x.beginPath(); x.arc(16 + Math.cos(k * 1.05) * 15, -108 + Math.sin(k * 1.05) * 15, 9, 0, 7); x.fill(); }
    x.restore();
  }
  speckle(x, w, h, 700, '#3c3a30', 2);
});

// ── 圖形語言：畫、紙、提示卡共用，玩家才對得起來 ──────────────────────────
export const GLYPH = {
  star(x, s) { x.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? s * .42 : s, a = i * Math.PI / 5 - Math.PI / 2; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.closePath(); x.fill(); },
  moon(x, s) { x.beginPath(); x.arc(0, 0, s, .6, Math.PI * 2 - .6); x.arc(s * .5, 0, s * .72, Math.PI * 2 - .85, .85, true); x.closePath(); x.fill(); },
  tree(x, s) { x.fillRect(-s * .1, s * .5, s * .2, s * .5); for (let i = 0; i < 3; i++) { const y = -s + i * s * .5, r = s * (.42 + i * .17); x.beginPath(); x.moveTo(0, y); x.lineTo(r, y + s * .68); x.lineTo(-r, y + s * .68); x.fill(); } },
  bird(x, s) { x.lineWidth = s * .2; x.lineCap = 'round'; x.beginPath(); x.moveTo(-s, -s * .15); x.quadraticCurveTo(-s * .45, -s * .75, 0, s * .1); x.quadraticCurveTo(s * .45, -s * .75, s, -s * .15); x.stroke(); },
};
const at = (x, px, py, f) => { x.save(); x.translate(px, py); f(); x.restore(); };

/** 畫裡每樣東西的位置（1024×720）。數的時候可以用粉筆圈 */
export const SPOTS = { star: [[90, 90], [235, 205], [395, 80], [520, 235], [655, 105], [800, 250], [935, 95], [400, 215], [675, 230]], moon: [[310, 330, 40], [790, 135, 54]], tree: [[140, 550], [385, 575], [640, 565], [890, 540]], bird: [[150, 340], [470, 360], [630, 325], [900, 360], [560, 430], [770, 415]] };
export const painting = (counts, P = {}) => canvas(1024, 720, (x, w, h) => {
  const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#142237'); g.addColorStop(.55, '#38506a'); g.addColorStop(.75, '#8c8468'); x.fillStyle = g; x.fillRect(0, 0, w, h);
  x.globalAlpha = .1; for (let i = 0; i < 260; i++) { x.fillStyle = rnd() < .5 ? '#0c1626' : '#a8b0a0'; x.fillRect(rnd(w), rnd(h * .7), rnd(40, 200), rnd(2, 7)); } x.globalAlpha = 1;
  const hill = (y, a, c, p) => { x.fillStyle = c; x.beginPath(); x.moveTo(0, h); for (let i = 0; i <= w; i += 16) x.lineTo(i, y + Math.sin(i * .006 + p) * a + Math.sin(i * .017 + p) * a * .3); x.lineTo(w, h); x.fill(); };
  hill(470, 44, '#3a4a4c', 1); hill(545, 36, '#26342f', 3); hill(630, 22, '#141d17', 5);
  P.bump = oil(x.canvas, [30, 16], { density: 1.7, jitter: 14 });
  x.fillStyle = '#f3e3ae'; SPOTS.star.slice(0, counts.star).forEach(([a, b]) => at(x, a, b, () => GLYPH.star(x, 20)));
  x.fillStyle = '#efe6c8'; SPOTS.moon.slice(0, counts.moon).forEach(([a, b, s]) => at(x, a, b, () => GLYPH.moon(x, s)));
  x.fillStyle = '#060c08'; SPOTS.tree.slice(0, counts.tree).forEach(([a, b]) => at(x, a, b, () => GLYPH.tree(x, 78)));
  x.strokeStyle = '#e8dcb8'; SPOTS.bird.slice(0, counts.bird).forEach(([a, b]) => at(x, a, b, () => GLYPH.bird(x, 34)));
  oil(x.canvas, [6], { density: .9, jitter: 12, bump: P.bump });
  x.globalAlpha = .16; x.strokeStyle = '#000'; x.lineWidth = 1; for (let i = 0; i < 90; i++) { let a = rnd(w), b = rnd(h); x.beginPath(); x.moveTo(a, b); for (let k = 0; k < 6; k++) x.lineTo(a += rnd(-22, 22), b += rnd(-22, 22)); x.stroke(); } x.globalAlpha = 1;
  const v = x.createRadialGradient(w / 2, h / 2, 260, w / 2, h / 2, 660); v.addColorStop(0, 'rgba(30,16,0,.1)'); v.addColorStop(1, 'rgba(20,10,0,.4)'); x.fillStyle = v; x.fillRect(0, 0, w, h);
});
function sheet(x, w, h, base = '#d8c69c') {
  x.clearRect(0, 0, w, h); x.fillStyle = base; x.fillRect(0, 0, w, h);
  const v = x.createRadialGradient(w / 2, h / 2, w * .3, w / 2, h / 2, w * .95); v.addColorStop(0, 'rgba(120,80,30,0)'); v.addColorStop(1, 'rgba(90,52,14,.55)'); x.fillStyle = v; x.fillRect(0, 0, w, h);
  x.fillStyle = 'rgba(80,50,20,.16)'; x.fillRect(0, h / 2 - 1, w, 2); x.fillRect(w / 2 - 1, 0, 2, h);
}
Object.assign(GLYPH, {
  hat(x, s) { x.beginPath(); x.ellipse(0, s * .42, s * 1.05, s * .2, 0, 0, 7); x.fill(); x.beginPath(); x.moveTo(-s * .62, s * .42); x.bezierCurveTo(-s * .6, -s * .5, -s * .45, -s * .72, -s * .1, -s * .5); x.bezierCurveTo(s * .1, -s * .74, s * .55, -s * .7, s * .62, s * .42); x.fill(); x.save(); x.strokeStyle = '#d8c69c'; x.lineWidth = s * .1; x.beginPath(); x.moveTo(-s * .6, s * .2); x.quadraticCurveTo(0, s * .34, s * .6, s * .2); x.stroke(); x.restore(); },
  broom(x, s) { x.save(); x.rotate(.5); x.lineWidth = s * .12; x.beginPath(); x.moveTo(0, -s); x.lineTo(0, s * .2); x.stroke(); x.beginPath(); x.moveTo(-s * .16, s * .15); x.lineTo(s * .16, s * .15); x.lineTo(s * .42, s); x.lineTo(-s * .42, s); x.fill(); x.restore(); x.save(); x.lineWidth = s * .16; x.lineCap = 'round'; x.beginPath(); x.moveTo(-s, -s * .8); x.lineTo(s, s * .85); x.moveTo(s, -s * .8); x.lineTo(-s, s * .85); x.stroke(); x.restore(); },
});
/** 白紙。p：0 空白 → 1 完全顯影。角落的焦痕和半顆星是提示：這張紙被火烤過 */
export function drawPaper(x, w, h, order, p) {
  seed = 991; sheet(x, w, h); speckle(x, w, h, 900, '#4b300f', 3);
  x.save(); x.translate(w, 0); x.scale(-1, 1); x.globalAlpha = .1 + p * .1; x.fillStyle = '#a3241a'; x.font = `bold ${h * .4}px Georgia,serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('22', w / 2, h * .58); x.restore();
  const b = x.createRadialGradient(w * .02, h * .03, 0, w * .02, h * .03, w * .42); b.addColorStop(0, 'rgba(48,24,6,.95)'); b.addColorStop(.35, 'rgba(110,62,20,.55)'); b.addColorStop(1, 'rgba(140,90,40,0)'); x.fillStyle = b; x.fillRect(0, 0, w, h);
  const ink = (k, i, u, v, s) => { const a = Math.max(k === 'star' ? .16 : 0, Math.min(1, p * 1.9 - i * .22)); if (!a) return; x.save(); x.fillStyle = x.strokeStyle = '#5a2c0c'; at(x, w * u, h * v, () => { x.globalAlpha = a * .95; GLYPH[k](x, w * s); }); x.restore(); };
  order.forEach((k, i) => ink(k, i, .155 + i * .23, .2, .085));
  const a = Math.max(0, Math.min(1, p * 1.9 - .8)); if (a) { x.save(); x.globalAlpha = a * .95; x.strokeStyle = '#5a2c0c'; x.lineWidth = 5; x.lineJoin = 'round'; for (let i = 0; i < 4; i++) x.strokeRect(w * (.155 + i * .23) - w * .085, h * .3, w * .17, h * .13); x.restore(); }   // 四個空格＝密碼盒的四個轉輪
  if (p > .55) { ink('hat', 3.6, .32, .82, .14); ink('broom', 3.6, .7, .82, .115); }
}
/** 隨手畫的狸花貓：額頭三條紋、身上的紋、一頂生日帽 */
const cat = (x) => { pen(x, '#2c5aa8', 4); x.lineJoin = 'round'; for (const d of ['M-22-8C-24-22-23-32-20-40L-9-31C-3-33 4-33 10-31L21-40C24-30 25-20 22-8C16 4-16 4-22-8', 'M-15 2C-26 18-27 36-22 48H20C27 34 24 16 14 2M20 46C40 46 42 26 32 20', 'M-10-14h.5M9-14h.5M-2-6l2 2 2-2M-27-9l10 2M-26-1l9-3M28-9l-10 2M27-1l-9-3', 'M-6-30v7M0-31v9M6-30v7M-23 20l9 2M-24 30l10 1M22 20l-9 2M23 30l-10 1', 'M-9-33L2-60 11-33M-4-44l10 4']) x.stroke(new Path2D(d)); x.beginPath(); x.arc(2, -62, 3.5, 0, 7); x.stroke(); };
/** 折起來的晚報 */
export const newspaper = () => canvas(300, 420, (x, w, h) => { sheet(x, w, h, '#cfc5a8'); x.fillStyle = 'rgba(24,20,16,.88)'; x.fillRect(18, 20, 176, 44); x.font = '40px Georgia,serif'; x.textAlign = 'right'; x.textBaseline = 'middle'; x.font = 'bold 28px Georgia,serif'; x.fillText('MAY 8', w - 16, 34); x.font = '19px Georgia,serif'; x.fillText('1979', w - 17, 59); x.fillStyle = '#cfc5a8'; for (let i = 0; i < 5; i++) x.fillRect(32 + i * 32, 30, 6, 24); for (let c = 0; c < 4; c++) for (let q = 0; q < 42; q++) { if (c > 1 && q < 18) continue; x.fillStyle = `rgba(28,24,18,${rnd(.35, .7)})`; x.fillRect(20 + c * 67, 84 + q * 7.6, rnd(42, 60), 2.8); } x.fillStyle = 'rgba(40,34,26,.7)'; x.fillRect(154, 84, 128, 126); });
export const clock = () => canvas(256, 256, (x) => {
  x.fillStyle = '#d9cda9'; x.beginPath(); x.arc(128, 128, 126, 0, 7); x.fill(); x.fillStyle = x.strokeStyle = '#1d150c'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '24px serif';
  ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((t, i) => { const a = i * Math.PI / 6 - Math.PI / 2; x.fillText(t, 128 + Math.cos(a) * 98, 128 + Math.sin(a) * 98); });
  const hand = (a, l, t) => { x.lineWidth = t; x.beginPath(); x.moveTo(128, 128); x.lineTo(128 + Math.sin(a) * l, 128 - Math.cos(a) * l); x.stroke(); }; x.lineCap = 'round'; hand((7 + 46 / 60) * Math.PI / 6, 54, 8); hand(46 * Math.PI / 30, 80, 5);   // 停在 7:46，也就是 19:46，兩人拉扯的那一刻
});
export const digits = () => canvas(96, 960, (x, w, h) => {
  x.fillStyle = '#cbb27a'; x.fillRect(0, 0, w, h); x.fillStyle = '#1b130a'; x.font = 'bold 70px Georgia,serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  for (let i = 0; i < 10; i++) { x.fillText(i, w / 2, i * 96 + 51); x.fillRect(0, i * 96, w, 2); }
});
export const glow = () => canvas(128, 128, (x) => { const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,214,140,1)'); g.addColorStop(.25, 'rgba(255,160,60,.45)'); g.addColorStop(1, 'rgba(255,120,20,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); });
export const flame = () => canvas(64, 128, (x) => {
  const g = x.createRadialGradient(32, 92, 2, 32, 74, 58); g.addColorStop(0, '#fffbe6'); g.addColorStop(.35, '#ffd470'); g.addColorStop(.75, '#ff8a1e'); g.addColorStop(1, 'rgba(255,80,0,0)');
  x.fillStyle = g; x.beginPath(); x.moveTo(32, 4); x.bezierCurveTo(38, 46, 58, 66, 52, 98); x.bezierCurveTo(48, 124, 16, 124, 12, 98); x.bezierCurveTo(6, 66, 26, 46, 32, 4); x.fill();
});


// ── 圖像線索 ─────────────────────────────────────────────────────────────
const pen = (x, c = '#2b1a0c', l = 6) => { x.strokeStyle = x.fillStyle = c; x.lineWidth = l; x.lineCap = x.lineJoin = 'round'; };
const flameShape = (x, s) => { x.beginPath(); x.moveTo(0, -s); x.bezierCurveTo(s * .2, -s * .3, s * .6, 0, s * .36, s * .5); x.bezierCurveTo(s * .2, s * .8, -s * .2, s * .8, -s * .36, s * .5); x.bezierCurveTo(-s * .6, 0, -s * .1, -s * .3, 0, -s); x.closePath(); };
/** 火柴盒：紙、火焰、三根火柴。不用字就說完「烤三秒」 */
export const matchbox = () => canvas(512, 320, (x, w, h) => {
  x.fillStyle = '#c8452b'; x.fillRect(0, 0, w, h); x.fillStyle = '#ecd9a4'; x.fillRect(22, 22, w - 44, h - 44); pen(x, '#23323a', 9);
  x.save(); x.translate(158, 92); x.rotate(-.06); x.fillStyle = '#fbf3da'; x.fillRect(-62, -44, 124, 78); x.strokeRect(-62, -44, 124, 78); x.restore();
  at(x, 158, 205, () => { flameShape(x, 56); x.fillStyle = '#c8452b'; x.fill(); x.stroke(); });
  for (let i = 0; i < 3; i++) { const u = 308 + i * 58; pen(x, '#23323a', 11); x.beginPath(); x.moveTo(u, 112); x.lineTo(u - 6, 244); x.stroke(); x.fillStyle = '#c8452b'; x.beginPath(); x.ellipse(u + 1, 98, 15, 21, .1, 0, 7); x.fill(); x.lineWidth = 6; x.stroke(); }
  speckle(x, w, h, 900, '#2a1408', 3);
});
export const striker = () => canvas(256, 40, (x, w, h) => { x.fillStyle = '#3a2620'; x.fillRect(0, 0, w, h); speckle(x, w, h, 900, '#a08070', 2); });
/** 日曆：撕到 5 月 8 號。老人在角落畫了一隻戴生日帽的狸花貓 */
export const calendar = () => canvas(320, 440, (x, w, h) => {
  sheet(x, w, h, '#e4d9bd'); x.fillStyle = '#8f2a1e'; x.fillRect(0, 0, w, 74); x.fillStyle = '#efe4c6'; x.font = 'bold 50px Georgia,serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('1979', w / 2, 42); x.fillStyle = '#e9ddbd'; for (const u of [34, 286]) { x.beginPath(); x.arc(u, 26, 11, 0, 7); x.fill(); }
  x.fillStyle = '#9c2618'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = 'bold 210px Georgia,serif'; x.fillText('8', w / 2 - 26, 226); pen(x, '#4c3a24', 3); x.beginPath(); x.moveTo(40, 352); x.lineTo(280, 352); x.stroke(); x.font = 'bold 62px Georgia,serif'; x.fillStyle = '#4c3a24'; x.fillText('MAY', w / 2, 394); at(x, 246, 296, () => cat(x));
  x.fillStyle = '#efe6cd'; x.beginPath(); x.moveTo(0, 74); for (let u = 0; u <= w; u += 14) x.lineTo(u, 82 + rnd(9)); x.lineTo(w, 74); x.fill();
});
/** 把第二個月亮蓋掉，露出底下的簽名和 1946。第三關的草稿、第四關擦月亮都用這塊 */
export const signature = (src) => canvas(170, 170, (x) => { x.drawImage(src, 870 - 85, 250 - 85, 170, 170, 0, 0, 170, 170); x.globalCompositeOperation = 'destination-in'; const q = x.createRadialGradient(85, 85, 56, 85, 85, 68); q.addColorStop(0, '#000'); q.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = q; x.fillRect(0, 0, 170, 170); x.globalCompositeOperation = 'source-over'; x.strokeStyle = x.fillStyle = '#e8b25a'; x.lineWidth = 5; x.lineCap = 'round'; x.stroke(new Path2D('M66 78L106 38M106 38l9-9M102 34l8 8M66 78c-8 1-10 7-16 12 8 2 15 0 19-8')); x.font = 'bold 32px Georgia,serif'; x.textAlign = 'center'; x.fillText('1946', 88, 120); });
/** 同一幅畫的四張草稿：line 鉛筆線、under 只有底色、one 一個月亮加簽名、two 簽名被第二個月亮蓋掉。src 是牆上那幅 */
export const draft = (k, src) => canvas(768, 540, (x, w, h) => {
  x.scale(.75, .75); if (k === 'one' || k === 'two') { x.drawImage(src, 0, 0); if (k === 'one') x.drawImage(signature(src), 790 - 85, 135 - 85); return; }
  const hill = (y, a, p) => { x.beginPath(); for (let i = 0; i <= 1024; i += 16) x.lineTo(i, y + Math.sin(i * .006 + p) * a + Math.sin(i * .017 + p) * a * .3); };
  if (k === 'line') { x.fillStyle = '#d9ccaa'; x.fillRect(0, 0, 1024, 720); speckle(x, 1024, 720, 2600, '#5a4426', 3); x.strokeStyle = 'rgba(38,32,28,.82)'; x.lineCap = x.lineJoin = 'round'; for (let n = 0; n < 2; n++) { x.save(); x.translate(rnd(-3, 3), rnd(-3, 3)); x.lineWidth = n ? 2 : 4; for (const q of [[470, 44, 1], [545, 36, 3], [630, 22, 5]]) { hill(...q); x.stroke(); } const old = [x.fill, x.fillRect]; x.fill = x.stroke; x.fillRect = x.strokeRect; SPOTS.tree.forEach(([a, b]) => at(x, a, b, () => GLYPH.tree(x, 78))); at(x, ...SPOTS.moon[0].slice(0, 2), () => GLYPH.moon(x, 40)); x.fill = old[0]; x.fillRect = old[1]; x.restore(); } x.lineWidth = 2; x.strokeStyle = 'rgba(38,32,28,.3)'; for (let i = 1; i < 4; i++) { x.beginPath(); x.moveTo(i * 256, 0); x.lineTo(i * 256, 720); x.moveTo(0, i * 180); x.lineTo(1024, i * 180); x.stroke(); } return; }
  const g = x.createLinearGradient(0, 0, 0, 720); g.addColorStop(0, '#22364f'); g.addColorStop(.6, '#5b7486'); g.addColorStop(.8, '#a79c7c'); x.fillStyle = g; x.fillRect(0, 0, 1024, 720); [['#4e6163', 470, 44, 1], ['#364840', 545, 36, 3], ['#1f2c24', 630, 22, 5]].forEach(([c, ...q]) => { hill(...q); x.lineTo(1024, 720); x.lineTo(0, 720); x.fillStyle = c; x.fill(); }); x.setTransform(1, 0, 0, 1, 0, 0); oil(x.canvas, [34, 20], { density: 1.6, jitter: 18 }); x.fillStyle = 'rgba(217,204,170,.9)'; for (let i = 0; i < 26; i++) { x.beginPath(); x.ellipse(rnd() < .5 ? rnd(14) : w - rnd(14), rnd(h), rnd(6, 20), rnd(3, 9), 0, 0, 7); x.fill(); }
});
/** 訂金信封：女用髮夾、角落圈了 9，約好的那天 */
export const envelope = () => canvas(600, 380, (x, w, h) => {
  sheet(x, w, h, '#d9c08c'); pen(x, '#8a6a3c', 4); x.beginPath(); x.moveTo(6, 6); x.lineTo(w / 2, 200); x.lineTo(w - 6, 6); x.stroke();
  x.save(); x.translate(300, 96); x.rotate(-.12); pen(x, '#16100c', 9); x.beginPath(); x.moveTo(-10, -92); x.lineTo(-10, 78); x.quadraticCurveTo(0, 104, 10, 78); x.bezierCurveTo(4, 50, 22, 40, 10, 18); x.bezierCurveTo(2, -4, 22, -20, 10, -92); x.stroke();
  x.fillStyle = '#b63a4a'; for (let i = 0; i < 5; i++) { x.beginPath(); x.ellipse(Math.cos(i * 1.257) * 17, -104 + Math.sin(i * 1.257) * 17, 14, 14, 0, 0, 7); x.fill(); } x.fillStyle = '#f0d58a'; x.beginPath(); x.arc(0, -104, 9, 0, 7); x.fill(); x.restore();
  x.fillStyle = '#2b1a0c'; x.font = 'italic 84px Georgia,serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('9', 494, 300); pen(x, '#b02a1c', 7); x.beginPath(); x.ellipse(494, 298, 76, 52, -.1, .3, 6.9); x.stroke();
});
/** 密碼盒的銘牌：一個畫框 → 去看牆上那幅畫 */
export const framePlate = () => canvas(420, 160, (x, w, h) => {
  x.fillStyle = '#a5823f'; x.fillRect(0, 0, w, h); speckle(x, w, h, 900, '#1a1004', 3); pen(x, '#2a1c08', 9); x.strokeRect(118, 22, 184, 116); x.lineWidth = 5; x.strokeRect(134, 38, 152, 84);
  x.beginPath(); x.moveTo(138, 112); x.quadraticCurveTo(180, 78, 214, 100); x.quadraticCurveTo(250, 76, 282, 110); x.stroke(); at(x, 246, 64, () => GLYPH.moon(x, 14)); at(x, 176, 62, () => GLYPH.star(x, 10));
});
/** 鑰匙吊牌：一扇關起來的門 */
export const keytag = () => canvas(200, 300, (x, w, h) => {
  sheet(x, w, h, '#d8c08a'); pen(x, '#2b1a0c', 8); x.beginPath(); x.arc(100, 30, 11, 0, 7); x.stroke(); x.strokeRect(46, 70, 108, 196); x.lineWidth = 5; x.strokeRect(64, 90, 72, 62); x.strokeRect(64, 176, 72, 70); x.beginPath(); x.arc(138, 166, 8, 0, 7); x.fill();
});
export const ringMark = () => canvas(256, 256, (x) => { x.strokeStyle = 'rgba(214,190,150,.5)'; x.lineWidth = 9; x.beginPath(); x.arc(128, 128, 100, 0, 7); x.stroke(); x.strokeStyle = 'rgba(20,10,4,.5)'; x.lineWidth = 4; x.beginPath(); x.arc(128, 128, 108, 0, 7); x.stroke(); });
/** 桌面的灰塵，中間有一塊乾淨的長方形 */
export const deskDust = () => canvas(900, 410, (x, w, h) => { for (let i = 0; i < 9000; i++) { x.fillStyle = `rgba(206,190,160,${rnd(.02, .13)})`; const s = rnd(1, 7); x.fillRect(rnd(w), rnd(h), s, s * .7); } x.save(); x.translate(w * .52, h * .43); x.rotate(-.06); x.clearRect(-74, -96, 148, 192); x.strokeStyle = 'rgba(220,205,175,.34)'; x.lineWidth = 3; x.strokeRect(-74, -96, 148, 192); x.restore(); });
export const letter = () => canvas(200, 283, (x, w, h) => { sheet(x, w, h, '#d9cba6'); x.strokeStyle = 'rgba(50,40,30,.5)'; for (let i = 0; i < 19; i++) { x.beginPath(); x.moveTo(20, 24 + i * 13); x.lineTo(110 + rnd(70), 24 + i * 13 + rnd(2)); x.stroke(); } });

/** 從三樓看出去：看得到對面的屋頂，馬路和電話亭在很下面 */
export const streetHigh = () => canvas(768, 960, (x, w, h) => {
  seed = 777; const R = (c, a, b, u, v) => { x.fillStyle = c; x.fillRect(a, b, u, v); }, G = (b, d, ...st) => { const g = x.createLinearGradient(0, b, 0, d); st.forEach(([k, q]) => g.addColorStop(k, q)); return g; }, poly = (c, ...p) => { x.fillStyle = c; x.beginPath(); p.forEach(([a, b]) => x.lineTo(a, b)); x.fill(); }, glow = (a, b, r, c) => { const g = x.createRadialGradient(a, b, 0, a, b, r); g.addColorStop(0, c); g.addColorStop(1, 'rgba(0,0,0,0)'); x.save(); x.globalCompositeOperation = 'lighter'; x.fillStyle = g; x.fillRect(a - r, b - r, r * 2, r * 2); x.restore(); };
  R(G(0, 470, [0, '#070d19'], [1, '#22324a']), 0, 0, w, h); x.fillStyle = 'rgba(226,232,240,.5)'; for (let i = 0; i < 26; i++) x.fillRect(rnd(w), rnd(300), 2.4, 2.4);
  // 遠處的山和一整片矮房子的燈
  x.fillStyle = '#101a2a'; x.beginPath(); x.moveTo(0, 470); x.quadraticCurveTo(130, 330, 300, 404); x.quadraticCurveTo(470, 318, 620, 392); x.quadraticCurveTo(710, 356, w, 410); x.lineTo(w, 560); x.lineTo(0, 560); x.fill(); for (let i = 0; i < 15; i++) R(['#151f2f', '#182436', '#121b29'][i % 3], i * 56 - 20, 436 + rnd(36), 60, 130); for (let i = 0; i < 44; i++) R(rnd() < .7 ? 'rgba(236,184,104,.75)' : 'rgba(170,200,230,.6)', rnd(w), 458 + rnd(62), 5, 6);
  // 對面三棟的屋頂：從上面往下看
  for (const [a, u, t, c] of [[-20, 256, 520, '#2a3644'], [236, 262, 508, '#303d4c'], [498, 290, 530, '#28333f']]) { poly(c, [a + 14, t], [a + u - 14, t], [a + u, t + 92], [a, t + 92]); R('#3d4b5a', a, t + 90, u, 8); R('#1b2532', a, t + 98, u, 108); for (let q = 0; q < 3; q++) { const X = a + 24 + q * (u - 40) / 3, on = a === 236 && q === 2; R(on ? '#d8ae62' : '#0b121b', X, t + 118, 42, 40); if (on) glow(X + 21, t + 138, 60, 'rgba(255,190,95,.4)'); } }
  { x.fillStyle = '#49565f'; x.beginPath(); x.ellipse(96, 540, 30, 9, 0, 0, 7); x.fill(); R('#3a4650', 66, 540, 60, 40); x.beginPath(); x.ellipse(96, 580, 30, 9, 0, 0, 7); x.fill(); x.strokeStyle = '#4a5866'; x.lineWidth = 3; for (const [a, b] of [[330, 556], [596, 572]]) { x.beginPath(); x.moveTo(a, b); x.lineTo(a, b - 74); x.moveTo(a - 24, b - 62); x.lineTo(a + 24, b - 62); x.moveTo(a - 17, b - 50); x.lineTo(a + 17, b - 50); x.stroke(); } x.beginPath(); x.moveTo(410, 548); x.quadraticCurveTo(450, 562, 486, 546); x.stroke(); for (const [a, c] of [[424, '#76818a'], [444, '#5d3a36'], [463, '#8b8a7c']]) R(c, a, 553, 14, 24); }
  // 馬路在很下面。電話亭看得到頂蓋，話筒還垂著
  R(G(706, h, [0, '#1b2632'], [1, '#0c131b']), 0, 706, w, h - 706); R('#33414e', 0, 736, w, 9); poly('#6b2a1c', [262, 690], [470, 690], [484, 734], [250, 734]); for (let k = 0; k < 9; k += 2) poly('#cdb88c', [262 + k * 23.1, 690], [285 + k * 23.1, 690], [276 + k * 26, 734], [250 + k * 26, 734]); R(G(738, 900, [0, 'rgba(255,184,96,.5)'], [1, 'rgba(255,184,96,0)']), 262, 738, 214, 160); glow(368, 756, 170, 'rgba(255,176,84,.3)');
  { const X = 572, Y = 712; R(G(Y, Y + 84, [0, '#bfd3c8'], [1, '#4f665d']), X + 4, Y + 20, 50, 74); for (const a of [X + 2, X + 28, X + 53]) R('#7d2a22', a, Y + 18, 4, 78); for (const b of [Y + 44, Y + 68, Y + 92]) R('#7d2a22', X + 2, b, 55, 3); poly('#a63c30', [X + 6, Y - 12], [X + 53, Y - 12], [X + 60, Y + 20], [X - 1, Y + 20]); poly('#c25645', [X + 12, Y - 7], [X + 47, Y - 7], [X + 51, Y + 12], [X + 8, Y + 12]); x.strokeStyle = '#120c0a'; x.lineWidth = 2; x.beginPath(); x.moveTo(X + 40, Y + 34); x.quadraticCurveTo(X + 46, Y + 46, X + 42, Y + 58); x.stroke(); R('#120c0a', X + 38, Y + 56, 8, 14); glow(X + 28, Y + 60, 90, 'rgba(200,232,220,.34)'); R(G(Y + 96, Y + 190, [0, 'rgba(190,222,210,.3)'], [1, 'rgba(190,222,210,0)']), X + 2, Y + 96, 54, 96); }
  // 路燈的燈頭跟眼睛差不多高
  R('#0b1118', 708, 566, 8, 330); x.strokeStyle = '#0b1118'; x.lineWidth = 7; x.beginPath(); x.moveTo(712, 570); x.quadraticCurveTo(708, 544, 672, 546); x.stroke(); R('#eaf2ff', 650, 544, 30, 8); glow(664, 560, 200, 'rgba(160,196,240,.42)'); oil(x.canvas, [6], { density: .55, jitter: 6, alpha: .42 });
});

// ── 門外：老公寓樓梯間 ───────────────────────────────────────────────────
export const terrazzo = () => canvas(512, 512, (x, w, h) => {
  x.fillStyle = '#6f7a78'; x.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { x.fillStyle = ['#a9b0aa', '#3e4646', '#8f7a62', '#c9c8bd'][rnd(3.99) | 0]; x.globalAlpha = rnd(.4, .9); x.save(); x.translate(rnd(w), rnd(h)); x.rotate(rnd(6)); const s = rnd(2, 8); x.fillRect(0, 0, s, s * rnd(.4, 1)); x.restore(); }
  x.globalAlpha = 1; x.fillStyle = '#b08a4a'; x.fillRect(0, 0, w, 4); x.fillRect(0, 0, 4, h);
});
/** 油漆剝落的一小塊：邊緣碎碎的，底下露出灰泥，下緣有一點翹起來的亮邊 */
const flake = (x, a, b, r) => { const p = [rnd(6), rnd(6), rnd(6)], pt = (k, m) => { const q = k / 46 * Math.PI * 2, d = r * m * (.72 + .2 * Math.sin(q * 2 + p[0]) + .14 * Math.sin(q * 5 + p[1]) + .09 * Math.sin(q * 13 + p[2])); return [a + Math.cos(q) * d * 1.15, b + Math.sin(q) * d]; }, path = (m) => { x.beginPath(); for (let k = 0; k < 46; k++) x.lineTo(...pt(k, m)); x.closePath(); }; x.save(); x.translate(0, 1.6); x.strokeStyle = 'rgba(226,222,202,.34)'; x.lineWidth = 1.5; path(1.03); x.stroke(); x.restore(); x.fillStyle = 'rgba(104,96,78,.5)'; path(1); x.fill(); x.fillStyle = 'rgba(60,52,38,.2)'; path(.66); x.fill(); };
export const stairwell = () => canvas(512, 512, (x, w, h) => {      // 上白下綠的油漆牆
  x.fillStyle = '#a7a594'; x.fillRect(0, 0, w, h); x.fillStyle = '#4c6b5e'; x.fillRect(0, h * .55, w, h * .45); x.fillStyle = '#2c4038'; x.fillRect(0, h * .55, w, 6);
  oil(x.canvas, [16], { density: 1, jitter: 7 });
  for (let i = 0; i < 11; i++) { const a = rnd(w), b = rnd(h), r = rnd(30, 95), g = x.createRadialGradient(a, b, 0, a, b, r); g.addColorStop(0, `rgba(66,56,38,${rnd(.08, .2)})`); g.addColorStop(1, 'rgba(66,56,38,0)'); x.fillStyle = g; x.fillRect(a - r, b - r, r * 2, r * 2); }
  for (let i = 0; i < 9; i++) flake(x, rnd(w), rnd(h), rnd(5, 17));
});
/** 門外的斜影子：戴鴨舌帽的人，從門縫斜斜地拖進來。下緣是門口 */
const shape = (x) => { x.beginPath(); x.moveTo(92, 512); x.lineTo(100, 330); x.quadraticCurveTo(74, 300, 80, 236); x.quadraticCurveTo(84, 176, 112, 164); x.lineTo(144, 164); x.quadraticCurveTo(172, 176, 176, 236); x.quadraticCurveTo(182, 300, 156, 330); x.lineTo(164, 512); x.lineTo(136, 512); x.lineTo(130, 360); x.lineTo(126, 360); x.lineTo(120, 512); x.fill(); x.beginPath(); x.ellipse(128, 126, 25, 33, 0, 0, 7); x.fill(); x.beginPath(); x.moveTo(96, 112); x.quadraticCurveTo(100, 78, 132, 80); x.quadraticCurveTo(160, 82, 160, 106); x.quadraticCurveTo(184, 108, 188, 118); x.quadraticCurveTo(150, 124, 96, 112); x.fill(); };
export const slant = () => canvas(256, 512, (x, w, h) => { x.fillStyle = '#04050a'; x.filter = 'blur(5px)'; shape(x); x.filter = 'none'; x.globalCompositeOperation = 'destination-in'; const g = x.createLinearGradient(0, h, 0, 40); g.addColorStop(0, 'rgba(0,0,0,.95)'); g.addColorStop(1, 'rgba(0,0,0,.62)'); x.fillStyle = g; x.fillRect(0, 0, w, h); });
/** 氣窗上的影子：頭和肩膀，歪歪的 */
export const headShade = () => canvas(512, 180, (x) => { x.fillStyle = '#05070c'; x.filter = 'blur(6px)'; x.translate(256, 214); x.rotate(-.2); x.scale(1.5, 1.5); x.translate(-128, -170); shape(x); });
/** 天花板的洞裡：有人趴著往下看。背著光，看得到帽簷，還有兩片圓眼鏡在反光 */
export const peeper = () => canvas(256, 256, (x) => { x.beginPath(); x.arc(128, 128, 92, 0, 7); x.clip(); x.fillStyle = 'rgba(12,7,4,.12)'; x.fillRect(0, 0, 256, 256); x.filter = 'blur(2px)'; x.fillStyle = '#060403'; x.beginPath(); x.ellipse(128, 214, 104, 62, 0, 0, 7); x.fill(); x.beginPath(); x.ellipse(128, 138, 46, 58, 0, 0, 7); x.fill(); x.beginPath(); x.moveTo(66, 112); x.quadraticCurveTo(72, 46, 134, 48); x.quadraticCurveTo(190, 52, 190, 106); x.quadraticCurveTo(128, 130, 66, 112); x.fill(); x.filter = 'none'; for (const [u, k] of [[109, 1], [147, .8]]) { x.strokeStyle = `rgba(196,150,96,${.55 * k})`; x.lineWidth = 2.4; x.beginPath(); x.arc(u, 136, 15, 0, 7); x.stroke(); x.fillStyle = `rgba(255,206,140,${.5 * k})`; x.beginPath(); x.ellipse(u - 4, 131, 6, 3.4, -.6, 0, 7); x.fill(); } });
/** 大門的毛玻璃：外面在下雨，只看得到糊糊的路燈 */
export const frosted = () => canvas(200, 400, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#16243a'); g.addColorStop(.6, '#33506f'); g.addColorStop(1, '#1a2839'); x.fillStyle = g; x.fillRect(0, 0, w, h); for (const [a, b, r, c] of [[128, 150, 96, 'rgba(255,196,112,.75)'], [52, 262, 70, 'rgba(190,214,240,.35)']]) { const q = x.createRadialGradient(a, b, 0, a, b, r); q.addColorStop(0, c); q.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = q; x.fillRect(0, 0, w, h); } for (let i = 0; i < 900; i++) { x.fillStyle = rnd() < .5 ? 'rgba(210,226,244,.07)' : 'rgba(8,14,24,.1)'; x.beginPath(); x.arc(rnd(w), rnd(h), rnd(1, 5), 0, 7); x.fill(); } x.lineCap = 'round'; for (let i = 0; i < 22; i++) { let a = rnd(w), b = rnd(h * .7); const l = rnd(50, 220); x.strokeStyle = 'rgba(206,224,246,.2)'; x.lineWidth = rnd(1, 3); x.beginPath(); x.moveTo(a, b); for (let k = 0; k < 8; k++) x.lineTo(a += rnd(-2, 2), b += l / 8); x.stroke(); } });
/** 信箱的鐵皮：漆掉了，邊緣生鏽 */
export const enamel = () => canvas(256, 220, (x, w, h) => { x.fillStyle = '#4a6154'; x.fillRect(0, 0, w, h); oil(x.canvas, [14], { density: 1, jitter: 6 }); for (let i = 0; i < 40; i++) { const e = i % 4, a = e < 2 ? rnd(w) : e === 2 ? rnd(8) : w - rnd(8), b = e === 0 ? rnd(8) : e === 1 ? h - rnd(8) : rnd(h), r = rnd(6, 26), g = x.createRadialGradient(a, b, 0, a, b, r); g.addColorStop(0, `rgba(110,58,28,${rnd(.3, .75)})`); g.addColorStop(1, 'rgba(110,58,28,0)'); x.fillStyle = g; x.fillRect(a - r, b - r, r * 2, r * 2); } x.strokeStyle = 'rgba(178,190,170,.35)'; for (let i = 0; i < 16; i++) { const a = rnd(w), b = rnd(h); x.lineWidth = rnd(.5, 1.4); x.beginPath(); x.moveTo(a, b); x.lineTo(a + rnd(-26, 26), b + rnd(-9, 9)); x.stroke(); } });
export const plate = (n) => canvas(128, 80, (x, w, h) => { x.fillStyle = '#d9cfb2'; x.beginPath(); x.roundRect(3, 3, w - 6, h - 6, 8); x.fill(); x.strokeStyle = '#5a3a22'; x.lineWidth = 3; x.stroke(); x.fillStyle = '#3a2a1c'; x.font = 'bold 56px Georgia,serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(n, w / 2, h / 2 + 3); speckle(x, w, h, 120, '#7a4a24', 2); });
/** 牛皮紙信封的紙。seam 是背面的摺線 */
export const kraft = (seam) => canvas(600, 417, (x, w, h) => { x.fillStyle = seam ? '#b8945f' : '#8f6f43'; x.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { x.strokeStyle = rnd() < .5 ? `rgba(84,54,22,${rnd(.04, .16)})` : `rgba(232,204,150,${rnd(.04, .16)})`; x.lineWidth = rnd(.5, 1.3); const a = rnd(w), b = rnd(h), q = rnd(6); x.beginPath(); x.moveTo(a, b); x.lineTo(a + Math.cos(q) * 9, b + Math.sin(q) * 5); x.stroke(); } const g = x.createRadialGradient(w / 2, h / 2, h * .3, w / 2, h / 2, w * .62); g.addColorStop(0, 'rgba(60,34,10,0)'); g.addColorStop(1, 'rgba(60,34,10,.42)'); x.fillStyle = g; x.fillRect(0, 0, w, h); if (seam) for (const [c, o] of [['rgba(62,36,12,.55)', 0], ['rgba(244,220,170,.4)', 2.5]]) { x.strokeStyle = c; x.lineWidth = 2.4; x.beginPath(); x.moveTo(0, h + o); x.lineTo(w * .44, h * .5 + o); x.quadraticCurveTo(w / 2, h * .42 + o, w * .56, h * .5 + o); x.lineTo(w, h + o); x.stroke(); } });
/** 電話亭裡的人影：隔著雨和起霧的玻璃，只看得出有個人，看不出是誰 */
export const figure = () => canvas(180, 460, (x) => { const body = () => { x.beginPath(); x.ellipse(90, 62, 21, 26, 0, 0, 7); x.fill(); x.beginPath(); x.moveTo(74, 82); x.quadraticCurveTo(44, 96, 40, 140); x.lineTo(46, 300); x.lineTo(134, 300); x.lineTo(140, 138); x.quadraticCurveTo(136, 96, 106, 82); x.fill(); x.fillRect(56, 290, 28, 150); x.fillRect(96, 290, 28, 150); }; x.filter = 'blur(6px)'; x.fillStyle = 'rgba(150,176,196,.55)'; x.save(); x.translate(4, -3); body(); x.restore(); x.filter = 'blur(4px)'; x.fillStyle = '#0a0e12'; body(); });
/** 窗外：對面的雜貨店和公用電話。man＝電話亭裡有沒有人；'who' 是結局才看得清楚的樣子 */
export const street = (man) => canvas(768, 960, (x, w, h) => {
  seed = 4242; const R = (c, a, b, u, v) => { x.fillStyle = c; x.fillRect(a, b, u, v); }, G = (a, b, c, d, ...st) => { const g = x.createLinearGradient(a, b, c, d); st.forEach(([k, q]) => g.addColorStop(k, q)); return g; }, glow = (a, b, r, c) => { const g = x.createRadialGradient(a, b, 0, a, b, r); g.addColorStop(0, c); g.addColorStop(1, 'rgba(0,0,0,0)'); x.save(); x.globalCompositeOperation = 'lighter'; x.fillStyle = g; x.fillRect(a - r, b - r, r * 2, r * 2); x.restore(); };
  R(G(0, 0, 0, 520, [0, '#0a1220'], [1, '#1d2c42']), 0, 0, w, h);
  // 對面一排老房子，前後兩層
  for (const [a, t, u] of [[-10, 300, 150], [150, 250, 170], [330, 285, 150], [600, 240, 190]]) R('#121b29', a, t, u, 420);
  for (const [a, t, u, c] of [[0, 380, 236, '#1a2432'], [236, 356, 262, '#1e2937'], [498, 392, 280, '#192230']]) { R(c, a, t, u, 330); R('#0f1722', a, t, u, 7); for (let r = 0; r < 2; r++) for (let q = 0; q < 3; q++) { const X = a + 22 + q * (u - 34) / 3, Y = t + 28 + r * 82, on = (a === 236 && r === 0 && q === 2) || (a === 498 && r === 1 && q === 0); R(on ? '#d8ae62' : '#0b121b', X, Y, 46, 50); if (on) glow(X + 23, Y + 25, 70, 'rgba(255,190,95,.35)'); R(c, X + 21, Y, 4, 50); x.strokeStyle = 'rgba(70,88,108,.55)'; x.lineWidth = 2; for (let k = 0; k < 5; k++) { x.beginPath(); x.moveTo(X + 3 + k * 10, Y - 3); x.lineTo(X + 3 + k * 10, Y + 53); x.stroke(); } } }
  // 雜貨店：遮雨棚、貨架、拉下一半的鐵門
  R(G(0, 604, 0, 716, [0, '#f0bb62'], [1, '#9a5a26']), 262, 604, 212, 112); for (let r = 0; r < 3; r++) for (let q = 0; q < 14; q++) R(['#5a2a1a', '#2d4a4a', '#7a5a22', '#8a2a22', '#d0b070'][rnd(4.99) | 0], 270 + q * 14.4, 636 + r * 26, 9, 18); R('#4a5560', 262, 590, 212, 34); x.strokeStyle = '#2f3942'; x.lineWidth = 2; for (let k = 0; k < 6; k++) { x.beginPath(); x.moveTo(262, 594 + k * 5.6); x.lineTo(474, 594 + k * 5.6); x.stroke(); }
  x.fillStyle = '#6b2a1c'; x.beginPath(); x.moveTo(252, 568); x.lineTo(484, 568); x.lineTo(500, 598); x.lineTo(236, 598); x.fill(); for (let k = 0; k < 9; k++) if (k % 2) { x.fillStyle = '#cdb88c'; x.beginPath(); x.moveTo(252 + k * 25.8, 568); x.lineTo(278 + k * 25.8, 568); x.lineTo(265 + k * 29.4, 598); x.lineTo(236 + k * 29.4, 598); x.fill(); } glow(368, 680, 190, 'rgba(255,176,84,.32)');
  // 濕的路面，光倒映在上面
  R(G(0, 716, 0, h, [0, '#1a2430'], [.4, '#141d28'], [1, '#0d141d']), 0, 716, w, h - 716); R('#2b3743', 0, 716, w, 8); R(G(0, 724, 0, 900, [0, 'rgba(255,180,90,.42)'], [1, 'rgba(255,180,90,0)']), 280, 724, 176, 176);
  // 公用電話亭：四根柱子、一片一片的玻璃、頂上一盞燈
  { const X = 566, W = 106, T0 = 520, B = 782; R(G(0, T0, 0, B, [0, '#cfe0d6'], [.5, '#93ab9f'], [1, '#5d746b']), X, T0, W, B - T0); R('#3a4a46', X + 58, 596, 40, 74); R('#20292a', X + 63, 604, 30, 40); R('#c9b26a', X + 66, 608, 24, 10); R('#151b1c', X + 68, 624, 5, 18);
    if (man === 'who') at(x, X + 40, 0, () => { x.fillStyle = '#0a0c0f'; x.beginPath(); x.ellipse(0, 575, 21, 4.6, -.05, 0, 7); x.fill(); x.beginPath(); x.moveTo(-12, 575); x.quadraticCurveTo(-11, 559, 0, 560); x.quadraticCurveTo(11, 558, 12, 574); x.fill(); x.beginPath(); x.ellipse(1, 585, 9, 11.5, 0, 0, 7); x.fill(); x.beginPath(); x.moveTo(-6, 594); x.quadraticCurveTo(-22, 602, -23, 622); x.lineTo(-25, 716); x.lineTo(22, 716); x.lineTo(21, 620); x.quadraticCurveTo(20, 602, 7, 594); x.fill(); x.fillRect(-16, 714, 12, 58); x.fillRect(4, 714, 12, 58); x.lineWidth = 9; x.lineCap = 'round'; x.strokeStyle = '#0a0c0f'; x.beginPath(); x.moveTo(17, 614); x.lineTo(27, 634); x.lineTo(13, 596); x.stroke(); });
    else if (man) { x.save(); x.globalAlpha = .5; x.drawImage(figure(), X + 40 - 45, 556, 90, 230); x.restore(); }
    x.fillStyle = 'rgba(214,234,226,.10)'; x.fillRect(X, T0, W, B - T0); for (let k = 0; k <= 2; k++) R('#7d2a22', X - 4 + k * (W + 2) / 2, T0 - 4, 7, B - T0 + 6); for (const y of [T0, 582, 646, 710, B - 8]) R('#7d2a22', X - 3, y, W + 7, 5); R('#8f3227', X - 12, T0 - 34, W + 25, 34); R('#5f1f19', X - 12, T0 - 6, W + 25, 6); R('#f3ead0', X + 6, T0 - 28, W - 11, 19); x.strokeStyle = '#7d2a22'; x.lineWidth = 4; x.lineCap = 'round'; x.beginPath(); x.moveTo(X + 34, T0 - 15); x.quadraticCurveTo(X + 53, T0 - 27, X + 72, T0 - 15); x.stroke(); R('#7d2a22', X + 45, T0 - 17, 17, 6); glow(X + 53, T0 + 40, 120, 'rgba(200,232,220,.30)'); R(G(0, 790, 0, 930, [0, 'rgba(190,222,210,.34)'], [1, 'rgba(190,222,210,0)']), X + 4, 790, W - 8, 140); }
  // 路燈
  R('#0a0f16', 716, 330, 7, 452); x.strokeStyle = '#0a0f16'; x.lineWidth = 6; x.beginPath(); x.moveTo(719, 334); x.quadraticCurveTo(716, 306, 686, 306); x.stroke(); R('#eaf2ff', 670, 303, 24, 7); glow(682, 312, 230, 'rgba(160,196,240,.42)');
  oil(x.canvas, [6], { density: .55, jitter: 6, alpha: .42 });
});
