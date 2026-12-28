// 房子的模型：整棟和一、二、三樓，拖著轉。圖是 tools/map.py 拍的，窄樓梯和倒下的人這些謎底都藏起來了。
import { ROOMS, F } from './building.js';
const N = 24, D = Math.PI / 180, HIDE = ['窄樓梯'];
/** 跟 tools/map.py 同一台相機：把房子裡的一點換成圖上的位置（0 到 1） */
function spot(f, k, x, y, z) {
  const a = k / N * Math.PI * 2 + .62, el = f ? .92 : .5, d = f ? 31 : 35, t = f ? [-.35, F[f - 1] + .4, .95] : [-.35, .9, .95], q = [x - t[0], y - t[1], z - t[2]], dot = (u) => u[0] * q[0] + u[1] * q[1] + u[2] * q[2];
  const right = [Math.cos(a), 0, -Math.sin(a)], up = [-Math.sin(a) * Math.sin(el), Math.cos(el), -Math.cos(a) * Math.sin(el)], out = [Math.sin(a) * Math.cos(el), Math.sin(el), Math.cos(a) * Math.cos(el)], w = (d - dot(out)) * Math.tan(13 * D) * 2; return [.5 + dot(right) / w, .5 - dot(up) / w];
}
/** me：玩家現在的 [x, 腳的高度, z]，在標題就沒有。tap：按鍵聲 */
export function houseMap({ me, tap }) {
  const el = (t, c, s) => { const o = document.createElement(t); if (c) o.className = c; if (s) o.textContent = s; return o; }, box = el('div', 'house'), view = el('div', 'model'), cv = el('canvas'), tags = el('div', 'tags'), bar = el('div', 'pick'), pics = {}; cv.width = cv.height = 600; const x = cv.getContext('2d');
  const mine = me ? (me[1] < -1.5 ? 1 : me[1] < 1.5 ? 2 : 3) : 0; let f = mine, turn = 0, down = null;
  view.tabIndex = 0; view.setAttribute('role', 'img'); view.append(cv, tags); view.setAttribute('aria-label', '房子的模型，左右拖可以轉');
  const get = (n, k) => { const id = `${n}-${String(k).padStart(2, '0')}`; if (!pics[id]) { const m = pics[id] = new Image(); m.onload = () => { if (n === f) draw(); }; m.src = `vendor/map/${id}.webp`; } return pics[id]; };
  const at = () => ((Math.round(turn) % N) + N) % N;
  function draw() {
    const k = at(), m = get(f, k); if (m.complete && m.naturalWidth) { x.clearRect(0, 0, 600, 600); x.drawImage(m, 0, 0); view.classList.add('on'); }
    const list = f ? ROOMS.filter((r) => r.f === f && !HIDE.includes(r.n)).map((r) => [r.n, (r.x[0] + r.x[1]) / 2, F[f - 1] + .3, (r.z[0] + r.z[1]) / 2]) : ['一樓', '二樓', '三樓'].map((n, i) => [n, 3, F[i] + 1.4, -.5]); if (mine && (!f || f === mine)) list.push(['你在這裡', me[0], me[1] + .5, me[2]]);
    tags.replaceChildren(...list.map(([n, a, b, c]) => { const s = el('span', n === '你在這裡' ? 'me' : '', n), [u, v] = spot(f, k, a, b, c); s.style.left = u * 100 + '%'; s.style.top = v * 100 + '%'; return s; }));
  }
  const show = (n) => { f = n; for (const b of bar.children) { const on = +b.dataset.f === f; b.className = on ? 'on' : ''; b.setAttribute('aria-pressed', on); } draw(); for (let k = 0; k < N; k++) get(f, k); };
  for (const [t, n] of [['整棟', 0], ['三樓', 3], ['二樓', 2], ['一樓', 1]]) { const b = el('button', '', t); b.dataset.f = n; b.onclick = () => { tap(); show(n); }; bar.append(b); }
  view.onpointerdown = (e) => { down = [e.clientX, turn]; view.setPointerCapture(e.pointerId); }; view.onpointermove = (e) => { if (!down) return; const k = at(); turn = down[1] - (e.clientX - down[0]) / view.clientWidth * N * .7; if (at() !== k) draw(); }; view.onpointerup = view.onpointercancel = () => { down = null; };
  view.onkeydown = (e) => { const s = { ArrowLeft: 1, ArrowRight: -1 }[e.key]; if (s) { e.preventDefault(); turn += s; draw(); } };
  box.append(view, bar); show(f); return box;
}
