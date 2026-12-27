// 粉筆：介面上的圖示、標題、框線都用同一種筆畫出來。先畫線，再敲掉一些粉粒。
export const CHALK = '#f1ede2', RED = '#e2553f';
let s = 11; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;

/** draw(ctx, wobble)；回傳 canvas。scale 越大越細緻 */
export function chalk(w, h, draw, { color = CHALK, scale = 2, line = 3, rough = .5, grit = 1 } = {}) {
  const c = document.createElement('canvas'); c.width = w * scale; c.height = h * scale; const x = c.getContext('2d'); x.scale(scale, scale);
  x.strokeStyle = x.fillStyle = color; x.lineCap = x.lineJoin = 'round';
  for (const [a, l] of [[.55, 1.25], [.95, .8]]) { x.save(); x.globalAlpha = a; x.lineWidth = line * l; x.translate((rnd() - .5) * rough, (rnd() - .5) * rough); draw(x); x.restore(); }
  x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'destination-out';
  for (let n = c.width * c.height * .05 * grit; n > 0; n--) { x.globalAlpha = .25 + rnd() * .75; const k = (.4 + rnd() * 1.1) * scale * .55; x.fillRect(rnd() * c.width, rnd() * c.height, k * 1.6, k * .7); }
  c.style.width = w + 'px'; c.style.height = h + 'px'; c.setAttribute('aria-hidden', 'true'); return c;
}
const P = (d, k = 1, ox = 0, oy = 0) => (x) => { x.save(); x.translate(ox, oy); x.scale(k, k); x.lineWidth /= k; x.stroke(new Path2D(d)); x.restore(); };
/** 不太圓的圓，像手畫的 */
export const loop = (cx, cy, r, turns = 1.06) => (x) => { x.beginPath(); for (let i = 0; i <= 44; i++) { const a = -1.2 + i / 44 * Math.PI * 2 * turns, k = r * (1 + Math.sin(a * 3 + r) * .012 + Math.cos(a * 2) * .012) + i * .03; x.lineTo(cx + Math.cos(a) * k, cy + Math.sin(a) * k); } x.stroke(); };
export const ICON = {
  glove: 'M14 34c-4-5-7-9-8-14 2-3 5-1 7 3V10c0-5 6-5 6 0v8V7c0-5 6-5 6 0v11V8c0-5 6-5 6 0v11-6c0-5 6-4 6 0v15c0 3-1 5-2 6M12 34h24M12 34l1 9h21l2-9M14 38h20',
  hand: 'M16 40c-5-5-8-11-9-16 2-2 4-1 6 3V11c0-4 5-4 5 0v10V8c0-4 5-4 5 0v13V10c0-4 5-4 5 0v13-9c0-4 5-3 5 0v16c0 5-2 8-4 10z',
  fist: 'M12 22c0-5 5-6 6-2 0-5 6-6 6-1 1-4 7-4 7 1 1-3 6-3 6 2v9c0 6-4 10-10 10h-5c-6 0-11-5-12-11l-2-5c0-4 3-5 4-3z',
  look: 'M31 20a11 11 0 1 1-22 0a11 11 0 1 1 22 0M28 28l12 12', crouch: 'M6 17c10-12 26-12 36 0-10 11-26 11-36 0M29 17a5 5 0 1 1-10 0a5 5 0 1 1 10 0M24 28v14M16 35l8 8 8-8',
  notes: 'M13 7h24v34H13zM13 14H9M13 21H9M13 28H9M13 35H9M19 16h12M19 23h9', phone: 'M8 20c0-9 32-9 32 0v4h-9v-4c-4-2-10-2-14 0v4H8zM16 26l-5 14h26l-5-14M29 33a5 5 0 1 1-10 0a5 5 0 1 1 10 0',
  door: 'M12 44V5h24v39zM17 11h14v12H17zM17 29h14v10H17zM32 26h.5', up: 'M6 42C28 38 38 24 35 7M28 15l7-9 7 8', pull: 'M24 6v30M14 27l10 12 10-12', left: 'M42 20C30 12 18 13 7 24M17 14L6 25l14 6', tap: 'M24 22v-10M12 16l5 6M36 16l-5 6M24 28a4 4 0 1 1-.1 0', turn: 'M9 26a15 15 0 1 1 5 11M9 26l-5-7M9 26l8-5', back: 'M40 24H9M20 12L8 24l12 12', again: 'M38 16A16 16 0 1 0 40 28M39 6v11H28',
};
export const icon = (name, size = 48, o = {}) => chalk(size, size, P(ICON[name], size / 48), { line: 2.4 * Math.max(1, size / 64), ...o });
export const ringed = (name, size, r = .42, k = .5, o = {}) => chalk(size, size, (x) => { x.save(); x.fillStyle = 'rgba(20,26,24,.42)'; x.globalAlpha = .5; x.beginPath(); x.arc(size / 2, size / 2, size * r, 0, 7); x.fill(); x.restore(); loop(size / 2, size / 2, size * r)(x); if (name) P(ICON[name], size * k / 48, size * (1 - k) / 2, size * (1 - k) / 2)(x); }, { line: 2.8, ...o });
export const lettering = (t, size, o = {}) => chalk(size * (t.length * 1.06) + 20, size * 1.3, (x) => { x.font = `${size}px Iansui, "Noto Sans TC", sans-serif`; x.textBaseline = 'middle'; [...t].forEach((c, i) => x.fillText(c, 10 + i * size * 1.06, size * .66)); }, { rough: 2.2, grit: 1.5, ...o });
