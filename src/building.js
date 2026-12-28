// 整棟房子的改版提案（還沒接進遊戲）。看模型：house.html；檢查：tools/house.py。
// 格局照老街屋：前面一棟、中間天井、後面一棟住人。書房、儲藏室、窄樓梯照遊戲現有的，位置都不動。
// 座標跟遊戲一樣：x 往右、z 負的那邊是馬路，一樓地板 -3、二樓 0、三樓 3。單位公尺。
import * as THREE from 'three';
import * as T from './textures.js';
import { plaster, news, HOLE } from './hall.js';

export const L = -3.85, R = 3.0, Z0 = -4.35, Z1 = -2.445, X0 = -.35, WELL = [1.52, 3.02], REAR = [3.14, 6.3], F = [-3, 0, 3], RISE = 3 / 18, TREAD = .27, XL = X0 - TREAD * 8;
/** 房間：給標籤、算面積、檢查用。day＝有窗的面積（平方公尺） */
export const ROOMS = [
  { f: 1, n: '門廳', x: [X0, R], z: [Z0, Z1], k: 'hall' }, { f: 1, n: '儲藏室', x: [-1.9, 1.9], z: [-2.4, 1.4], k: 'store' }, { f: 1, n: '通道', x: [2.02, R], z: [-2.4, 1.4], k: 'hall' }, { f: 1, n: '天井', x: [L, 1.9], z: WELL, k: 'out' }, { f: 1, n: '廚房', x: [L, .4], z: REAR, k: 'kitchen', day: 2.4 }, { f: 1, n: '廁所', x: [.52, 1.9], z: [3.14, 5.1], k: 'bathroom' },
  { f: 2, n: '走廊', x: [X0, R], z: [Z0, Z1], k: 'hall' }, { f: 2, n: '書房', x: [-1.9, 1.9], z: [-2.4, 1.4], k: 'living', day: 1.875 }, { f: 2, n: '通道', x: [2.02, R], z: [-2.4, 1.4], k: 'hall' }, { f: 2, n: '臥室', x: [L, .4], z: REAR, k: 'bedroom', day: 3.6 }, { f: 2, n: '浴室', x: [.52, 1.9], z: [3.14, 5.1], k: 'bathroom' },
  { f: 3, n: '走廊', x: [X0, R], z: [Z0, Z1], k: 'hall' }, { f: 3, n: '空房間', x: [-1.9, 1.9], z: [-2.4, 1.4], k: 'bedroom', day: 1.875 }, { f: 3, n: '天台', x: [L, R], z: REAR, k: 'out' },
];
const D = { x0: .73, x1: 1.65, h: 2.1 }, WIN = { x0: .72, x1: 1.78, y0: .5, y1: 2.3 }, BACK = { x0: -1.65, x1: -.15, y0: .95, y1: 2.2 }, PASS = [2.1, 2.92];
/** 每層的牆：[方向, 位置, 起, 迄, 開口]。開口 [起, 迄, 下緣, 上緣, 種類] */
const front = (f) => [
  ['z', Z0, L, R, f === 1 ? [[.53, 1.87, 0, 2.2, 'gate']] : [[WIN.x0, WIN.x1, WIN.y0, WIN.y1, 'win']]], ['x', R, Z0, 1.4, []],
  ['z', -2.42, X0, 1.96, [[f === 2 ? .72 : D.x0, f === 2 ? 1.66 : D.x1, 0, D.h, 'door']]], ['z', -2.42, 1.96, R, [[...PASS, 0, D.h, 'pass']]], ['z', -2.4, L, X0, []],
  ['x', 1.96, -2.42, 1.4, []], ['x', L, Z0, 1.4, []], ['x', -1.92, -2.4, 1.4, f === 1 ? [[.45, 1.35, 0, 1.95, 'secret']] : f === 2 ? [[.45, 1.35, 0, 2.0, 'secret']] : [[.49, 1.19, 0, 1.3, 'secret']]],
  ['z', 1.46, L, 1.96, f === 1 ? [] : [[BACK.x0, BACK.x1, BACK.y0, BACK.y1, 'win']]], ['z', 1.46, 1.96, R, [[...PASS, 0, D.h, f === 3 ? 'door' : 'pass']]],
];
const rear = (f) => [
  ['x', R, 1.4, 6.3, []], ['x', L, 1.4, 6.3, []], ['z', 6.36, L, R, f === 1 ? [[-2.9, -1.3, .95, 2.2, 'win']] : [[-3.0, -1.2, .95, 2.2, 'win']]],
  ['z', 3.08, L, 1.96, [[-2.6, -1.2, .95, 2.2, 'win'], [.9, 1.5, 1.5, 2.1, 'win']]], ['z', 3.08, 1.96, R, [[...PASS, 0, D.h, 'pass']]], ['x', .46, 3.08, 5.16, []], ['z', 5.16, .46, 1.96, []], ['x', 1.96, 3.08, 6.36, [[3.6, 4.35, 0, D.h, 'door'], [5.35, 6.15, 0, D.h, 'door']]], ['x', 1.96, 1.4, 3.08, [[1.75, 2.75, .95, 2.2, 'win']]],
];
export const WALLS = { 1: [...front(1), ...rear(1)], 2: [...front(2), ...rear(2)], 3: front(3) };
/** 現在的遊戲：只留牆的平面，拿來跟改版比 */
export const NOW = {
  1: [['z', -4.35, -.35, 2.75, [[.53, 1.87, 0, 2.1, 'gate']]], ['x', -.35, -4.35, -2.42, []], ['z', -2.42, -.35, 6.02, [[.73, 1.65, 0, 2.1, 'door']]], ['x', 2.75, -4.35, -3.35, []], ['z', -3.4, 2.75, 6.02, [[4.62, 5.92, 0, 2.1, 'gate']]], ['x', 6.02, -3.4, -2.42, []], ['x', -1.92, -2.4, 1.4, [[.45, 1.35, 0, 1.95, 'secret']]], ['x', 1.9, -2.4, 1.4, []], ['z', 1.4, -3.85, 1.9, []], ['z', -2.4, -3.85, -.35, []], ['x', -3.85, -2.4, 1.4, []]],
  2: [['z', -4.35, -3.4, 6.18, [[.78, 1.72, 1.02, 2.28, 'win']]], ['x', -3.4, -4.35, -2.42, []], ['x', 6.18, -4.35, -3.45, []], ['z', -3.45, 2.75, 6.18, [[4.62, 5.92, 0, 2.1, 'gate']]], ['x', 2.75, -3.45, -2.42, []], ['z', -3.4, -2.24, -.35, []], ['x', -.35, -3.4, -2.42, []], ['z', -2.42, -3.85, 2.75, [[.72, 1.66, 0, 2.1, 'door']]], ['x', -1.92, -2.4, 1.4, [[.45, 1.35, 0, 2, 'secret']]], ['x', 1.9, -2.4, 1.4, []], ['z', 1.4, -3.85, 1.9, []], ['x', -3.85, -2.4, 1.4, []]],
  3: [['z', -4.35, -3.4, 2.75, [[.78, 1.72, 1.02, 2.28, 'win']]], ['x', -3.4, -4.35, -2.42, []], ['x', 2.75, -4.35, -2.42, []], ['z', -2.42, -3.4, 2.75, [[.73, 1.65, 0, 2.1, 'door']]], ['x', -1.9, -2.4, 1.4, [[.49, 1.19, 0, 1.3, 'secret']]], ['x', 1.9, -2.4, 1.4, []], ['z', 1.4, -1.9, 1.9, [[-1.42, -.42, .8, 2.05, 'win']]]],
};
/** 牆的實心段（門窗挖掉）。sight＝算視線：窗看得過去，密道的門關著 */
export const solids = (list, open = ['door', 'pass', 'gate', 'win']) => list.flatMap(([d, at, a, b, ops]) => { const s = []; let p = a; for (const o of [...ops].filter((o) => open.includes(o[4])).sort((u, v) => u[0] - v[0])) { if (o[0] > p) s.push([d, at, p, o[0]]); p = Math.max(p, o[1]); } if (b > p) s.push([d, at, p, b]); return s; });
/** 剖開的牆頭，塗黑，看起來才像剖面 */
export function caps(parent, plan, W) { const mt = new THREE.MeshBasicMaterial({ color: 0x0d100f }), out = {}; for (const f of [1, 2, 3]) { const g = out[f] = new THREE.Group(); parent.add(g); g.visible = false; for (const [d, at, a, b] of solids(plan[f])) { const o = new THREE.Mesh(new THREE.BoxGeometry(d === 'z' ? b - a + .06 : .12, .01, d === 'z' ? .12 : b - a + .06), mt); o.position.set(d === 'z' ? (a + b) / 2 : at, F[f - 1] + 1.99, d === 'z' ? at : (a + b) / 2); g.add(o); } } return out; }

export function buildNew(scene, W, H) {
  const { box, cyl, ball, tube, plane, group, std, m, lathe } = W.kit, { quad, floor, flat, paint, step, iron, rail, stone, doorM } = H.tools;
  const N = { g: group(0, 0, 0, scene), out: group(0, 0, 0, scene) }, g = N.g;
  const pl = std({ map: T.tex(plaster()), roughness: .95, color: 0xd9d0bd }), tile = std({ color: 0x8f9f99, roughness: .45 }), slab = std({ color: 0x57584f, roughness: 1 }), wood = std({ map: T.tex(T.planks()), roughness: .7 }), frame = std({ color: 0x39463f, roughness: .6 }), glass = std({ color: 0x9fc0d8, transparent: true, opacity: .22, roughness: .1, depthWrite: false, side: THREE.DoubleSide }), red = std({ map: brick(), roughness: .95 });
  const H3 = { 1: 2.7, 2: 2.7, 3: 2.7 }, leaf = (o) => { o.userData.leaf = true; return o; };
  /** 一面有厚度的牆：兩面各貼一層，看得到房間裡面那一層 */
  const wall = (f, d, at, a, b, ops, ma, mb) => { const y = F[f - 1], h = ma === red || mb === red ? 3 : H3[f], t = .06, parts = []; let p = a; for (const o of [...ops].sort((u, v) => u[0] - v[0])) { parts.push([p, o[0], 0, h], [o[0], o[1], o[3], h]); if (o[2] > 0) parts.push([o[0], o[1], 0, o[2]]); p = o[1]; } parts.push([p, b, 0, h]);
    for (const [u, v, y0, y1] of parts) { if (v - u < .01 || y1 - y0 < .01) continue; for (const [s, mt] of [[-1, ma], [1, mb]]) { if (!mt) continue; const o = quad(g, v - u, y1 - y0, mt, d === 'z' ? (u + v) / 2 : at + s * t, y + (y0 + y1) / 2, d === 'z' ? at + s * t : (u + v) / 2, 0, d === 'z' ? (s > 0 ? 0 : Math.PI) : s * Math.PI / 2, u, y0); void o; } }
    for (const [u, v, y0, y1, k] of ops) opening(f, d, at, u, v, y + y0, y + y1, k); };
  const at3 = (d, at, u, y, off = 0) => d === 'z' ? [u, y, at + off] : [at + off, y, u], bx = (d, len, hh, dep, mt, at, u, y, off = 0) => box(d === 'z' ? len : dep, hh, d === 'z' ? dep : len, mt, ...at3(d, at, u, y, off), g);
  function opening(f, d, at, u, v, y0, y1, k) { const c = (u + v) / 2, w = v - u, fr = k === 'win' ? frame : m.darkM; for (const e of [u, v]) bx(d, .06, y1 - y0, .16, fr, at, e, (y0 + y1) / 2); bx(d, w + .12, .06, .16, fr, at, c, y1); if (k === 'win') { bx(d, w + .16, .05, .22, fr, at, c, y0); bx(d, .035, y1 - y0, .05, fr, at, c, (y0 + y1) / 2); const q = plane(w, y1 - y0, glass, ...at3(d, at, c, (y0 + y1) / 2), g); if (d === 'x') q.rotation.y = Math.PI / 2; q.receiveShadow = false; }
    if (k === 'door' && !(f === 2 && at === -2.42)) { leaf(bx(d, w - .06, y1 - y0 - .04, .045, doorM, at, c, (y0 + y1) / 2 - .02)); ball(.03, m.brass, ...at3(d, at, v - .12, y0 + 1, d === 'z' ? -.05 : .05), g); }
    if (k === 'gate') for (const s of [-1, 1]) { leaf(bx(d, w / 2 - .04, y1 - y0 - .06, .05, m.darkM, at, c + s * w / 4, (y0 + y1) / 2)); bx(d, w / 2 - .26, .8, .06, std({ color: 0x5c7ea6, roughness: .4 }), at, c + s * w / 4, y0 + 1.45); } }
  for (const f of [1, 2, 3]) for (const [d, at, a, b, ops] of WALLS[f]) {
    const back = at === 3.08 || at === 6.36 || (d === 'x' && a >= 3), core = d === 'z' && at === -2.4;
    let ma = paint, mb = paint; if (d === 'z' && at === Z0) ma = null; if (d === 'z' && at === -2.42) mb = a < 0 ? null : paint; if (core) mb = null;
    if (d === 'z' && at === 1.46) { ma = a > 1.5 ? paint : f === 3 ? pl : null; mb = red; if (f === 1 && a < 0) ma = null; } if (d === 'x' && at === 1.96) { ma = b < 1.5 ? (f === 3 ? pl : null) : a === 1.4 ? red : pl; mb = paint; } if (d === 'x' && at === -1.92) { ma = null; mb = f === 3 ? pl : null; } if (d === 'x' && at === L) { ma = null; mb = a > 1 ? red : paint; } if (d === 'x' && at === R) { mb = null; ma = paint; }
    if (at === 3.08) { ma = red; mb = f === 1 ? tile : pl; } if (at === 6.36) { ma = f === 1 ? tile : pl; mb = null; } if (at === .46 && d === 'x') { ma = f === 1 ? tile : pl; mb = tile; } if (at === 5.16) { ma = tile; mb = f === 1 ? tile : pl; } void back;
    // 書房、儲藏室、窄樓梯的牆遊戲裡已經有了，左邊外牆只補樓梯間和後面那棟
    if (d === 'x' && at === L && a < 0) { wall(f, d, at - .06, Z0, Z1, [], ma, mb); continue; } if (d === 'x' && at === L) { wall(f, d, at - .06, WELL[0], WELL[1], [], null, red); wall(f, d, at - .06, REAR[0], REAR[1], [], null, f === 1 ? tile : pl); continue; }
    wall(f, d, at, a, b, ops, ma, mb); }
  // ── 樓板 ──
  const deck = (y, x0, x1, z0, z1, mt, s = 1.1, thick = .26) => { floor(g, x0, x1, z0, z1, y, mt, s); if (thick) box(x1 - x0, thick, z1 - z0, slab, (x0 + x1) / 2, y - thick / 2 - .012, (z0 + z1) / 2, g).castShadow = false; };
  for (const y of F) { deck(y, X0, R, Z0, Z1, stone); deck(y, 2.02, R, -2.42, WELL[1] + .12, stone); }
  deck(-3, L, X0, Z0, Z1, stone); deck(-3, L, 1.9, ...WELL, std({ color: 0x6d766c, roughness: .95 })); deck(-3, L, 2.0, ...REAR, tile); deck(-3, 2.0, R, ...REAR, stone); deck(0, L, 2.0, ...REAR, wood, 3.8); deck(0, 2.0, R, ...REAR, stone); deck(.004, .52, 1.9, 3.14, 5.1, tile, 1.1, 0); deck(3, L, R, ...REAR, std({ color: 0x7c7a70, roughness: 1 })); box(3.8, .26, 3.8, slab, 0, -.15, -.5, g).castShadow = false;
  // ── 一座樓梯，三層都在同一個位置：靠馬路那段往上，靠書房那段轉回來 ──
  const run = (y, z0, z1, up) => { const zc = (z0 + z1) / 2, d = z1 - z0; for (let i = 0; i < 8; i++) { const h = y + (i + 1) * RISE, x = up ? X0 - TREAD * (i + .5) : XL + TREAD * (i + .5); box(TREAD + .02, .2, d, step, x, h - .1, zc, g); box(.03, .012, d, iron, x + (up ? 1 : -1) * (TREAD / 2 - .015), h + .004, zc, g).castShadow = false; }
    const zr = up ? z1 + .02 : z0 - .02, a = up ? X0 : XL, b = up ? XL : X0; tube([[a, y + 1, zr], [b, y + 2.5, zr]], .022, rail, g, 8); for (let i = 0; i <= 8; i++) { const t = i / 8, x = a + (b - a) * t; cyl(.009, .009, .9, iron, x, y + .55 + 1.45 * t, zr, g, 6); } };
  for (const y of [-3, 0]) { run(y, Z0, -3.45, true); run(y + 1.5, -3.35, Z1, false); deck(y + 1.5, L, XL, Z0, Z1, stone, 1.1, .2); const w = group(-3.18, y + 2.75, Z0 + .03, g); for (const s of [-1, 1]) box(.05, .8, .06, frame, s * .4, 0, 0, w); for (const s of [-1, 1]) box(.85, .05, .06, frame, 0, s * .4, 0, w); plane(.76, .76, std({ color: 0x6f93b8, roughness: .3 }), 0, 0, .012, w); }
  { const p = group(0, 3, 0, g); tube([[X0, 1, Z0 + .02], [X0, 1, -3.45]], .022, rail, p, 6); for (let i = 0; i < 8; i++) cyl(.009, .009, 1, iron, X0, .5, Z0 + .06 + i * .12, p, 6); }
  { const p = leaf(group(X0, -3, -3.9, g)); for (const y of [.03, 2.1]) box(.04, .035, .9, iron, 0, y, 0, p); for (let i = 0; i <= 6; i++) box(.022, 2.1, .018, iron, 0, 1.05, -.45 + i * .15, p); for (let i = 0; i < 6; i++) for (let j = 0; j < 5; j++) for (const s of [-1, 1]) { const o = box(.008, .45, .01, iron, s * .012, .21 + j * .42, -.375 + i * .15, p); o.rotation.x = s * .34; } box(.045, .07, .08, m.brass, .03, 1.02, .3, p); }
  // ── 樓井：以前吊貨用的開口，後來用木板蓋住。三樓少了一塊板，就是那個洞 ──
  { const hx = HOLE[0], hz = -.42, s = 1.2; for (const [y, k] of [[3.012, 1], [2.69, -1]]) { const p = group(hx, y, hz, g); for (const a of [-1, 1]) { box(s + .12, .03, .07, m.darkM, 0, 0, a * s / 2, p); box(.07, .03, s, m.darkM, a * s / 2, 0, 0, p); } for (let i = 0; i < 6; i++) { if (i === 2) { box(.17, .02, .56, m.woodM, -.1, k * -.004, -.3, p); box(.17, .02, .1, m.woodM, -.1, k * -.004, .54, p); continue; } box(.185, .02, s - .07, m.woodM, -.5 + i * .2, k * -.004, 0, p); } } }
  // ── 三樓：前面一間空房間，後面是天台 ──
  { const y = 3, fl = std({ color: 0xb3ab98, map: T.tex(T.planks()), roughness: .95 }); for (const [a, b, c, d] of [[-1.9, 1.9, -2.4, -1.02], [-1.9, -.6, -1.02, .18], [.6, 1.9, -1.02, .18], [-1.9, 1.9, .18, 1.4]]) floor(g, a, b, c, d, y + .002, fl, 3.8);
    for (const [a, b, c, d] of [[-1.9, 1.9, -2.4, -1.02], [-1.9, -.6, -1.02, .18], [.6, 1.9, -1.02, .18], [-1.9, 1.9, .18, 1.4]]) box(b - a, .26, d - c, slab, (a + b) / 2, y - .15, (c + d) / 2, g).castShadow = false;
    for (const k of ['chair', 'cup', 'slippers', 'beam']) { const o = H[k].clone(); o.traverse((q) => { q.visible = !q.isSprite; }); o.position.y += y; o.position.z += k === 'beam' ? 0 : .1; g.add(o); }
    const np = std({ map: T.tex(news('#8f8568')), roughness: .95, side: THREE.DoubleSide }); for (const [x, yy] of [[-1.28, 1.3], [-.9, 1.32], [-.5, 1.28], [-1.27, 1.86], [-.88, 1.88], [-.52, 1.84]]) plane(.42, .6, np, x, y + yy, 1.385, g).rotation.y = Math.PI;
    const tk = lathe([[0, 0], [.55, 0], [.55, 1.05], [.5, 1.15], [0, 1.2]], std({ color: 0xa8b2ae, metalness: .6, roughness: .4 }), g, 24); tk.position.set(-2.9, y + .5, 5.3); for (const [a, b] of [[-3.3, 4.9], [-2.5, 4.9], [-3.3, 5.7], [-2.5, 5.7]]) box(.06, .5, .06, iron, a, y + .25, b, g); for (const z of [3.8, 5.6]) cyl(.025, .025, 1.7, iron, z === 3.8 ? .2 : .2, y + .85, z, g); tube([[.2, y + 1.65, 3.8], [.2, y + 1.6, 4.7], [.2, y + 1.65, 5.6]], .006, m.cream, g, 10); for (const [z, c] of [[4.1, 0xd8d2c0], [4.65, 0x5d7488], [5.2, 0x8a4a3c]]) { const o = plane(.4, .6, std({ color: c, roughness: 1, side: THREE.DoubleSide }), .2, y + 1.3, z, g); o.rotation.y = Math.PI / 2; }
    for (const [d, at, a, b] of [['z', 6.36, L, R], ['x', L - .06, REAR[0], 6.36], ['x', R + .06, REAR[0], 6.36], ['z', 3.08, L, 2.0]]) bx(d, b - a, .95, .12, slab, at, (a + b) / 2, y + .47); }
  // ── 天井：一口水缸、幾盆花、排水孔 ──
  { const p = group(0, -3, 0, g), clay = std({ color: 0x5a3a26, roughness: .6 }), leaf = std({ color: 0x4c7048, roughness: .9 }); const v = lathe([[.2, 0], [.36, .3], [.38, .55], [.32, .7], [.29, .7], [.3, .5]], clay, p, 24); v.position.set(-2.8, 0, 2.3); for (const [x, z, r] of [[-.9, 2.7, .13], [-.4, 2.72, .11], [.2, 2.68, .14], [1.4, 1.85, .12]]) { const q = lathe([[r * .7, 0], [r, r * 1.6], [r * .85, r * 1.6]], clay, p, 16); q.position.set(x, 0, z); for (let i = 0; i < 6; i++) { const b = ball(r * .75, leaf, x + Math.sin(i * 2) * r * .7, r * 2.2 + (i % 3) * r * .6, z + Math.cos(i * 2) * r * .6, p); b.scale.y = .7; } } box(.3, .01, .3, iron, .9, .006, 2.3, p); }
  // ── 後面那一棟：一樓廚房和廁所，二樓臥室和浴室，管線上下對齊 ──
  const porc = std({ color: 0xe9e6dc, roughness: .2 }), dark = m.darkM, wd = m.woodM;
  { const p = group(0, -3, 0, g); box(2.6, .8, .55, tile, -2.4, .4, 6.02, p); box(2.6, .04, .6, stone, -2.4, .82, 6.0, p); box(.6, .1, .4, iron, -1.55, .89, 6.0, p); for (const x of [-1.7, -1.4]) cyl(.08, .08, .02, m.black, x, .95, 6.0, p); lathe([[0, 0], [.1, 0], [.12, .08], [.07, .15], [0, .16]], std({ color: 0xb8bcb4, metalness: .8, roughness: .3 }), p, 20).position.set(-1.4, .96, 6.0); box(.5, .08, .36, m.black, -3.0, .84, 6.0, p); box(.62, 1.55, .6, std({ color: 0xc9d2c4, roughness: .4 }), -3.5, .775, 3.5, p); box(1.2, .05, .8, wd, -1.4, .74, 4.35, p); for (const [x, z] of [[-1.9, 4.05], [-.9, 4.05], [-1.9, 4.65], [-.9, 4.65]]) box(.06, .72, .06, dark, x, .36, z, p); for (const x of [-1.75, -1.05]) { cyl(.17, .17, .04, wd, x, .45, 5.05, p); cyl(.03, .1, .43, dark, x, .215, 5.05, p); } }
  for (const y of [-3, 0]) { const p = group(0, y, 0, g); box(.38, .38, .55, porc, .95, .2, 3.55, p); box(.42, .4, .18, porc, .95, .6, 3.28, p); const b = cyl(.2, .2, .04, porc, .95, .41, 3.62, p, 24); b.scale.z = 1.25; box(.45, .14, .38, porc, 1.62, .8, 4.75, p); box(.06, .75, .06, porc, 1.62, .4, 4.75, p); if (y === 0) { box(.7, .55, 1.3, tile, .88, .28, 4.4, p); box(.58, .02, 1.16, std({ color: 0x7fa3ad, roughness: .1 }), .88, .52, 4.4, p); } }
  { const p = group(0, 0, 0, g), sheet = std({ color: 0xd6cdb6, roughness: 1 }), quilt = std({ color: 0x6b3a34, roughness: 1 }); box(1.1, .35, 2.0, wd, -3.25, .175, 4.6, p); box(1.02, .16, 1.94, sheet, -3.25, .43, 4.6, p); box(1.06, .1, 1.2, quilt, -3.25, .52, 4.95, p); box(.6, .1, .34, std({ color: 0xe8e2d2, roughness: 1 }), -3.25, .55, 3.85, p); box(1.3, 1.9, .55, dark, -.4, .95, 3.45, p); for (const s of [-1, 1]) box(.6, 1.75, .02, wd, -.4 + s * .32, .95, 3.735, p); box(.42, .5, .4, wd, -2.42, .25, 3.45, p); cyl(.09, .12, .16, std({ color: 0xe0b25a, roughness: .7, emissive: 0x6b4310 }), -2.42, .66, 3.45, p); box(.95, .74, .45, wd, -1.9, .37, 6.02, p); }
  // 信箱、招牌留下的痕跡
  { const im = std({ color: 0x55685c, metalness: .4, roughness: .55 }); for (let i = 0; i < 3; i++) { box(.34, .28, .14, im, 2.35, -1.25 - i * .34, Z0 + .13, g); box(.24, .02, .01, m.black, 2.35, -1.18 - i * .34, Z0 + .205, g); } }
  facade(N.out); N.out.visible = false; return N;

  // ── 外觀：只有切到「外觀」才看得到 ──
  function facade(o) { const zf = Z0 - .12, w = R - L + .24, cx = (L + R) / 2, st = std({ color: 0xb9ad96, roughness: .95 }), dk = std({ color: 0x3b3a34, roughness: 1 }), off = std({ color: 0x24333f, roughness: .3 });
    for (const [a, b, c, e] of [[L - .12, WIN.x0, -3.15, 5.85], [WIN.x1, R + .12, -3.15, 5.85], [WIN.x0, WIN.x1, -3.15, WIN.y0], [WIN.x0, WIN.x1, WIN.y1, 3 + WIN.y0], [WIN.x0, WIN.x1, 3 + WIN.y1, 5.85]]) quad(o, b - a, e - c, red, (a + b) / 2, (c + e) / 2, zf - .02, 0, Math.PI, -b, c, 2); for (const y of [-.2, 2.8, 5.75]) box(w + .1, .22, .3, st, cx, y, zf - .1, o); for (const x of [L - .02, X0 - .1, R + .02]) box(.3, 9.2, .22, st, x, 1.45, zf - .08, o); box(w + .1, .7, .16, st, cx, 6.15, zf - .05, o); box(1.8, .5, .12, st, cx, 6.7, zf - .05, o);
    for (const [y, l] of [[0, 1], [3, 0]]) { for (const e of [-1, 1]) { box(.08, 1.96, .1, st, 1.25 + e * .57, y + 1.4, zf - .08, o); box(1.22, .08, .12, st, 1.25, y + 1.4 + e * .94, zf - .08, o); } if (!l) box(1.06, 1.8, .03, off, 1.25, y + 1.4, zf - .03, o); for (let i = 0; i < 6; i++) cyl(.008, .008, 1.8, m.black, .82 + i * .172, y + 1.4, zf - .19, o, 6); }
    for (const y of [-.25, 2.75]) { box(.96, .96, .08, st, -3.18 + .9, y, zf - .08, o); box(.8, .8, .06, off, -3.18 + .9, y, zf - .12, o); } box(1.5, 2.3, .1, st, 1.2, -1.87, zf - .08, o); for (const s of [-1, 1]) box(.64, 2.15, .08, m.darkM, 1.2 + s * .335, -1.92, zf - .12, o); box(2.3, .08, .9, dk, 1.2, -.55, zf - .5, o); box(1.7, 1.7, .06, std({ color: 0x5b655e, metalness: .3, roughness: .6 }), -2.2, -2.1, zf - .1, o); for (let i = 0; i < 9; i++) box(1.7, .02, .02, dk, -2.2, -2.85 + i * .18, zf - .14, o);
    for (const [x, s] of [[L - .12, -1], [R + .12, 1]]) { quad(o, 5.95, 9, red, x, 1.35, -1.45, 0, s * Math.PI / 2, 0, 0, 2); quad(o, 4.95, 6.2, red, x, -.05, 3.94, 0, s * Math.PI / 2, 0, 0, 2); } quad(o, w, 6.2, red, cx, -.05, 6.44, 0, 0, 0, 0, 2); for (const [x, y] of [[-2.1, -1.4], [-2.1, 1.6]]) { box(1.7, 1.3, .06, st, x, y, 6.5, o); box(1.56, 1.16, .06, off, x, y, 6.53, o); } box(w, .12, 5.9, dk, cx, 5.8, -1.45, o); }
}
/** 紅磚 */
function brick() { const t = T.tex(T.canvas(512, 512, (x, w, h) => { x.fillStyle = '#7d7466'; x.fillRect(0, 0, w, h); for (let r = 0; r < 32; r++) for (let c = -1; c < 9; c++) { const k = T.rnd(-14, 14); x.fillStyle = `rgb(${128 + k},${66 + k * .7},${50 + k * .6})`; x.fillRect(c * 64 + (r % 2) * 32 + 2, r * 16 + 1.5, 60, 13); } })); return t; }

/** 馬路、電話亭、雜貨店：路寬 8 公尺，站在電話亭裡看得到書房 */
export const BOOTH = [1.35, -3, -12.6];
export function buildStreet(scene, W, at = BOOTH) {
  const { box, cyl, group, std, m, plane } = W.kit, g = group(0, 0, 0, scene), rd = std({ color: 0x3a4146, roughness: .95 }), pav = std({ color: 0x77786f, roughness: 1 }), redM = std({ color: 0xa63c30, roughness: .5 }), gl = std({ color: 0xbfd3c8, transparent: true, opacity: .3, side: THREE.DoubleSide, depthWrite: false });
  const far = at[2] + 1.0, near = Z0 - .2; box(13, .06, near - far, rd, -.2, -3.06, (near + far) / 2, g); box(13, .14, 2.4, pav, -.2, -3.07, far - 1.2, g); { const n = Math.max(1, Math.floor((near - far) / 3)); if (near - far > 4) for (let i = 0; i < 7; i++) box(1, .005, .1, m.cream, -5.6 + i * 1.8, -3.027, (near + far) / 2, g); void n; }
  const b = group(at[0], at[1], at[2], g); for (const [x, z] of [[-.42, -.42], [.42, -.42], [-.42, .42], [.42, .42]]) box(.08, 2.2, .08, redM, x, 1.1, z, b); box(.98, .22, .98, redM, 0, 2.3, 0, b); box(.92, .08, .92, redM, 0, .04, 0, b); for (const [x, z, r] of [[0, -.42, 0], [-.42, 0, 1], [.42, 0, 1]]) { const p = plane(.78, 2, gl, x, 1.15, z, b); p.rotation.y = r * Math.PI / 2; } box(.3, .42, .14, m.black, 0, 1.4, -.34, b);
  return g;
}

/** 現在的遊戲有哪些房間（標籤用） */
export const NOW_ROOMS = [{ f: 1, n: '大門口', x: [-.35, 2.75], z: [Z0, Z1] }, { f: 1, n: '樓梯底', x: [2.75, 6.02], z: [-3.35, -2.44] }, { f: 1, n: '儲藏室', x: [-1.9, 1.9], z: [-2.4, 1.4] }, { f: 1, n: '窄樓梯', x: [L, -1.95], z: [-2.35, 1.38] }, { f: 2, n: '走廊', x: [-.35, 2.75], z: [Z0, Z1] }, { f: 2, n: '往一樓', x: [2.75, 6.18], z: [Z0, -3.45] }, { f: 2, n: '往三樓', x: [-3.4, -.35], z: [Z0, Z1] }, { f: 2, n: '書房', x: [-1.9, 1.9], z: [-2.4, 1.4] }, { f: 2, n: '窄樓梯', x: [L, -1.95], z: [-2.35, 1.38] }, { f: 3, n: '走廊', x: [-.35, 2.75], z: [Z0, Z1] }, { f: 3, n: '空房間', x: [-1.9, 1.9], z: [-2.4, 1.4] }];
ROOMS.push({ f: 1, n: '樓梯', x: [L, X0], z: [Z0, Z1] }, { f: 2, n: '樓梯', x: [L, X0], z: [Z0, Z1] }, { f: 3, n: '樓梯', x: [L, X0], z: [Z0, Z1] }, { f: 1, n: '窄樓梯', x: [L, -1.95], z: [-2.35, 1.38] }, { f: 2, n: '窄樓梯', x: [L, -1.95], z: [-2.35, 1.38] });
/** 路線：drag 是昨晚老人被拖走的路，flee 是他醒來後逃走的路 */
const flee = [[-.3, -3, -.3], [-1.4, -3, .85], [-2.4, -3, .85], [-2.4, -1.5, -2.1], [-3.4, -1.5, -2.1], [-3.4, 0, .6], [-2.3, 0, .9], [-2.3, 3, .84], [-1.5, 3, .84], [.8, 3, .8], [1.19, 3, -2.4], [1.1, 3, -2.9]];
export const ROUTES = { now: { drag: [[.6, 0, -.4], [1.19, 0, -2.4], [1.5, 0, -3.8], [2, 0, -3.9], [4.8, -1.7, -3.9], [5.3, -1.7, -3.9], [5.3, -1.7, -2.9], [4.6, -1.7, -2.9], [2.7, -3, -2.9], [1.3, -3, -2.9], [1.15, -3, -2.3], [.75, -3, -.62]], flee }, next: { drag: [[.6, 0, -.4], [1.19, 0, -2.4], [1.1, 0, -2.9], [X0, 0, -2.9], [XL, -1.5, -2.9], [-3.18, -1.5, -2.9], [-3.18, -1.5, -3.9], [XL, -1.5, -3.9], [X0, -3, -3.9], [.9, -3, -3.6], [1.19, -3, -2.4], [.75, -3, -.62]], flee } };
