// 第二關的場景：二樓樓梯間、樓上那扇門、樓上的空房間。規則在 level2.js。
// 樓上就蓋在書房正上方（高 3 公尺），所以地板的洞往下看，看到的是真的書房。
import * as THREE from 'three';
import * as T from './textures.js';
import { chalk } from './chalk.js';
import { bake } from './bake.js';
import { makePerson, chalkGhost } from './cast.js';

export const UP = 3;                                                       // 樓上的地板高度
export const HAT = [.42, 0, -3.62], TURN = [1.19, -2.92], HOLE = [0, -.02], MAN = [-3.2, -1.5, -3.36];
/** 樓梯：靠馬路那一段往上，轉個彎，靠書房那一段轉回來。每層都在同一個位置 */
export const XL = -.35 - .27 * 8, XW = -3.85, rise = (x) => Math.max(0, Math.min(1.5, (-.35 - x) / .27 / 6)), back = (x) => Math.max(0, Math.min(1.5, (x - XL) / .27 / 6));
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// ── 材質 ──
const smear = (x, w, h, n, col, a, b) => { for (let i = 0; i < n; i++) { const g = T.rnd(a, b), u = T.rnd(w), v = T.rnd(h), r = x.createRadialGradient(u, v, 0, u, v, g); r.addColorStop(0, col); r.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = r; x.fillRect(u - g, v - g, g * 2, g * 2); } };
export const plaster = () => T.canvas(512, 512, (x, w, h) => {
  x.fillStyle = '#8f8a78'; x.fillRect(0, 0, w, h); T.oil(x.canvas, [18], { density: 1, jitter: 8 }); smear(x, w, h, 26, 'rgba(58,48,32,.34)', 30, 130); smear(x, w, h, 14, 'rgba(196,190,166,.25)', 20, 90);
  x.strokeStyle = 'rgba(34,28,20,.6)'; for (let i = 0; i < 7; i++) { let u = T.rnd(w), v = T.rnd(h); x.lineWidth = T.rnd(.6, 1.8); x.beginPath(); x.moveTo(u, v); for (let k = 0; k < 9; k++) x.lineTo(u += T.rnd(-16, 24), v += T.rnd(4, 26)); x.stroke(); }
});
export const news = (tone = '#b9ae90') => T.canvas(300, 420, (x, w, h) => {
  x.fillStyle = tone; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(28,24,18,.85)'; x.fillRect(18, 18, w - 36, 34); x.fillStyle = tone; for (let i = 0; i < 7; i++) x.fillRect(30 + i * 36, 25, 5, 20);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 44; r++) { if (c > 1 && r < 17) continue; x.fillStyle = `rgba(30,26,20,${T.rnd(.3, .65)})`; x.fillRect(20 + c * 67, 66 + r * 7.6, T.rnd(42, 60), 2.6); }
  x.fillStyle = 'rgba(40,34,26,.75)'; x.fillRect(154, 66, 126, 122); smear(x, w, h, 6, 'rgba(120,80,30,.3)', 40, 140);
});
/** 灰塵很厚的木地板：只有門口到椅子這條路被拖鞋踩乾淨 */
const dustyFloor = (planks) => T.canvas(1024, 1024, (x, w, h) => {
  x.drawImage(planks, 0, 0, w, h); const d = T.canvas(w, h, (y) => { y.fillStyle = 'rgba(176,170,154,.86)'; y.fillRect(0, 0, w, h); for (let i = 0; i < 15000; i++) { y.fillStyle = `rgba(${T.rnd() < .5 ? '196,188,168' : '96,88,74'},${T.rnd(.04, .2)})`; const s = T.rnd(1, 7); y.fillRect(T.rnd(w), T.rnd(h), s, s * .7); }
    y.globalCompositeOperation = 'destination-out'; const path = [[832, 0], [806, 130], [716, 330], [610, 500], [545, 640], [530, 800]]; for (let i = 0; i < path.length - 1; i++) for (let k = 0; k < 24; k++) { const t = k / 24, u = path[i][0] + (path[i + 1][0] - path[i][0]) * t, v = path[i][1] + (path[i + 1][1] - path[i][1]) * t, g = y.createRadialGradient(u, v, 6, u, v, 62); g.addColorStop(0, 'rgba(0,0,0,.26)'); g.addColorStop(1, 'rgba(0,0,0,0)'); y.fillStyle = g; y.fillRect(u - 62, v - 62, 124, 124); }
    const g = y.createRadialGradient(515, 770, 30, 515, 770, 150); g.addColorStop(0, 'rgba(0,0,0,.85)'); g.addColorStop(1, 'rgba(0,0,0,0)'); y.fillStyle = g; y.fillRect(365, 620, 300, 300); }); x.drawImage(d, 0, 0);
});
/** 一隻鞋印，鞋尖朝上。kind：皮鞋有跟，拖鞋是整片的，還沾了藍 */
export const sole = (kind) => T.canvas(128, 320, (x, w, h) => {
  x.fillStyle = '#efe3c6'; x.beginPath();
  if (kind === 'shoe') { x.ellipse(64, 98, 42, 84, .04, 0, 7); x.fill(); x.fillRect(38, 214, 54, 54); x.beginPath(); x.arc(65, 268, 27, 0, 7); x.fill(); x.globalCompositeOperation = 'destination-out'; x.lineWidth = 3; for (let i = 0; i < 9; i++) { x.beginPath(); x.moveTo(20, 40 + i * 15); x.lineTo(108, 36 + i * 15); x.globalAlpha = .4; x.stroke(); } }
  else { x.moveTo(64, 12); x.bezierCurveTo(118, 14, 116, 96, 100, 156); x.bezierCurveTo(94, 204, 108, 250, 94, 288); x.bezierCurveTo(82, 314, 46, 314, 36, 288); x.bezierCurveTo(24, 250, 36, 204, 28, 156); x.bezierCurveTo(10, 96, 12, 14, 64, 12); x.fill(); }
  x.globalAlpha = 1; x.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 900; i++) { x.globalAlpha = T.rnd(.1, .6); const s = T.rnd(1, 6); x.fillRect(T.rnd(w), T.rnd(h), s, s); }
  if (kind !== 'shoe') { x.globalCompositeOperation = 'source-over'; x.fillStyle = '#3f86ff'; for (const [u, v, r] of [[84, 58, 15], [70, 84, 8], [94, 92, 6], [52, 48, 5]]) { x.globalAlpha = .95; x.beginPath(); x.ellipse(u, v, r, r * 1.3, .4, 0, 7); x.fill(); } }
});
/** 底片三格：只有一個月亮的畫 → 戴紳士帽的人正在加第二個月亮 → 兩個月亮。neg 是底片，pos 是正的。中間那格由 tools/recap.py 拍 */
export function makeFilm(W, tall) {                                      // tall：直的手機，三格由上往下排才看得清楚
  const w = tall ? 440 : 1180, h = tall ? 800 : 330, F = [T.draft('one', W.canvas), null, T.draft('two', W.canvas)], out = {};
  const row = (neg, man) => T.canvas(w, h, (x) => {
    x.fillStyle = '#17100b'; x.fillRect(0, 0, w, h); F.forEach((c, i) => { const u = tall ? 48 : 26 + i * 380, v = tall ? 22 + i * 256 : 48, fw = tall ? 344 : 364, fh = tall ? 242 : 234; x.save(); x.beginPath(); x.rect(u, v, fw, fh); x.clip(); x.filter = 'grayscale(1) contrast(1.35)' + (neg ? ' invert(1) sepia(.5)' : ' sepia(.35) brightness(1.15)'); if (c) x.drawImage(c, 0, 24, 768, 494, u, v, fw, fh); else if (man) x.drawImage(man, u, v, fw, fh); x.restore(); });
    x.fillStyle = '#d9b48a'; for (let i = 0; i < (tall ? 27 : 40); i++) for (const y of tall ? [14, 408] : [14, 298]) { x.beginPath(); tall ? x.roundRect(y, 10 + i * 29.4, 18, 15, 4) : x.roundRect(10 + i * 29.4, y, 15, 18, 4); x.fill(); }
  });
  out.neg = row(true); out.pos = row(false); const im = new Image(); im.onload = () => { for (const [k, n] of [['neg', true], ['pos', false]]) out[k].getContext('2d').drawImage(row(n, im), 0, 0); out.ready?.(); }; im.src = new URL('../vendor/view/film.jpg', import.meta.url).href; return out;
}

const shadowArt = () => T.canvas(256, 512, (x) => { x.filter = 'blur(9px)'; x.fillStyle = '#000'; x.beginPath(); x.ellipse(128, 92, 34, 42, 0, 0, 7); x.fill(); x.fillRect(88, 62, 88, 14); x.beginPath(); x.moveTo(70, 470); x.lineTo(62, 200); x.quadraticCurveTo(70, 142, 128, 136); x.quadraticCurveTo(186, 142, 194, 200); x.lineTo(186, 470); x.fill(); });
/** 隔著玻璃看到的房間：tools/views.py 用整棟房子的模型拍的 */
const seen = (k) => { const t = new THREE.TextureLoader().load(new URL(`../vendor/view/${k}.jpg`, import.meta.url).href); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
/** 樓梯轉角的小窗：同一條街，只看得到對面的房子和雨 */
const across = (from, y) => T.canvas(420, 420, (x, w, h) => { x.filter = 'blur(3.2px) saturate(.72) brightness(.82)'; x.drawImage(from, 60, y, 420, 420, 0, 0, w, h); x.filter = 'none'; x.globalCompositeOperation = 'lighter'; x.filter = 'blur(26px)'; x.globalAlpha = .38; x.drawImage(from, 60, y, 420, 420, 0, 0, w, h); x.filter = 'none'; x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; { const g = x.createLinearGradient(0, h * .55, 0, h); g.addColorStop(0, 'rgba(120,140,160,0)'); g.addColorStop(1, 'rgba(120,140,160,.2)'); x.fillStyle = g; x.fillRect(0, 0, w, h); } x.lineCap = 'round'; for (let i = 0; i < 90; i++) { const a = T.rnd(w + 40), b = T.rnd(-30, h), l = T.rnd(16, 44); x.strokeStyle = `rgba(176,200,232,${T.rnd(.08, .3)})`; x.lineWidth = T.rnd(.8, 1.8); x.beginPath(); x.moveTo(a, b); x.lineTo(a - l * .2, b + l); x.stroke(); } for (let i = 0; i < 16; i++) { let a = T.rnd(w), b = T.rnd(h * .6); const l = T.rnd(60, 240); x.strokeStyle = 'rgba(200,220,245,.17)'; x.lineWidth = 2.4; x.beginPath(); x.moveTo(a, b); for (let k = 0; k < 8; k++) x.lineTo(a += T.rnd(-3, 3), b += l / 8); x.stroke(); x.fillStyle = 'rgba(214,230,250,.4)'; x.beginPath(); x.ellipse(a, b, 2.6, 4, 0, 0, 7); x.fill(); } });

export function buildHall(scene, W) {
  const { box, lathe, cyl, ball, tube, caps, plane, group, decal, std, makeFlame, sw, tz, fl, street, m } = W.kit, H = { rails: [] };
  const low = H.low = group(0, 0, 0, scene), up = H.up = group(0, UP, 0, scene);
  const X0 = -.35, X1 = 3.0, Z0 = -4.35, Z1 = -2.445, ZM = -3.45, D = { x0: .66, x1: 1.72, h: 2.6 };
  const paint = std({ map: T.tex(sw), roughness: .8 }), stone = std({ map: T.tex(tz), roughness: .36 }), step = std({ map: T.tex(tz), roughness: .55 }), dark = std({ color: 0x55574e, roughness: 1 }), iron = std({ color: 0x2c3a34, metalness: .5, roughness: .5 }), rail = std({ color: 0x5a2f1a, roughness: .4 });
  const solidTorus = (r, t, mt) => new THREE.Mesh(new THREE.TorusGeometry(r, t, 8, 20, Math.PI), mt);
  /** 一塊牆或地板。圖案照公尺算，相鄰的幾塊才接得起來 */
  const quad = (p, w, h, mat, x, y, z, rx, ry, u = 0, v = 0, s = 2.7) => { const o = plane(w, h, mat, x, y, z, p), a = o.geometry.attributes.uv; for (let i = 0; i < a.count; i++) a.setXY(i, (u + a.getX(i) * w) / s, (v + a.getY(i) * h) / s); o.rotation.set(rx, ry, 0); return o; };
  const zwall = (p, x0, x1, y0, y1, z, face, mat = paint, base = 0, s) => x1 - x0 > .01 && quad(p, x1 - x0, y1 - y0, mat, (x0 + x1) / 2, (y0 + y1) / 2, z, 0, face > 0 ? 0 : Math.PI, x0, y0 - base, s);
  const xwall = (p, z0, z1, y0, y1, x, face, mat = paint, base = 0, s) => quad(p, z1 - z0, y1 - y0, mat, x, (y0 + y1) / 2, (z0 + z1) / 2, 0, face * Math.PI / 2, z0, y0 - base, s);
  const floor = (p, x0, x1, z0, z1, y, mat = stone, s = 1.1) => quad(p, x1 - x0, z1 - z0, mat, (x0 + x1) / 2, y, (z0 + z1) / 2, -Math.PI / 2, 0, x0, z0, s);
  const flat = (p, x0, x1, z0, z1, y) => quad(p, x1 - x0, z1 - z0, dark, (x0 + x1) / 2, y, (z0 + z1) / 2, Math.PI / 2, 0);

  // ── 樓梯間：一樓到三樓同一座 ──
  { const p = H.well = group(0, 0, 0, scene), B0 = -3, T2 = UP + 2.7, zS = ZM + .1, ty = 1 / 6, tr = .27; zwall(p, XW, X0, B0, T2, Z0, 1); xwall(p, Z0, Z1, B0, T2, XW, 1); zwall(p, XW, X0, B0, T2, Z1, -1); flat(p, XW, X0, Z0, Z1, T2); floor(p, XW, X0, Z0, Z1, B0 + .001);
    for (const y of [-.3, 2.7]) { xwall(p, Z0, Z1, y, y + .3, X0 - .012, -1, dark); xwall(p, Z0, Z1, y, y + .3, X0 + .012, 1, dark); } xwall(p, ZM, Z1, B0, -.1, X0 + .004, 1, paint, B0);
    const rg = [];
    const run = (y, z0, z1, up) => { const zc = (z0 + z1) / 2, d = z1 - z0; for (let i = 0; i < 9; i++) { const h = y + (i + 1) * ty, x = up ? X0 - tr * (i + .5) : XL + tr * (i + .5); if (i < 8) box(tr + .02, .2, d, step, x, h - .1, zc, p); box(.03, .012, d, iron, i < 8 ? x + (up ? 1 : -1) * (tr / 2 - .015) : up ? XL - .015 : X0 - .02, h + .004, zc, p).castShadow = false; if (!up && y < -1 && i < 8) quad(p, tr, h - .18 - B0, dark, x, (h - .18 + B0) / 2, z0 - .002, 0, Math.PI); }
      const zr = up ? z1 + .02 : z0 - .02, a = up ? X0 : XL, b = up ? XL : X0, q = group(0, 0, 0, p); rg.push(q); tube([[a, y + 1, zr], [(a + b) / 2, y + 1.75, zr], [b, y + 2.5, zr]], .022, rail, q, 12); for (let i = 0; i < 9; i++) { const t = (i + .35) / 9; cyl(.009, .009, .92, iron, a + (b - a) * t, y + .54 + 1.5 * t, zr, q, 6); } cyl(.03, .034, 1.05, rail, a, y + .525, zr, q, 12); ball(.042, rail, a, y + 1.09, zr, q); };
    for (const y of [0, B0]) { run(y, Z0, ZM, true); run(y + 1.5, zS, Z1, false); floor(p, XW, XL + .001, Z0, Z1, y + 1.5); box(XL - XW, .2, Z1 - Z0, dark, (XL + XW) / 2, y + 1.38, (Z0 + Z1) / 2, p).castShadow = false; box(.06, .2, Z1 - Z0, step, XL - .03, y + 1.395, (Z0 + Z1) / 2, p);
      const v = group(-3.15, y + 2.72, Z0 + .012, p), fm = std({ color: 0x39463f, roughness: .6 }); plane(.72, .72, new THREE.MeshBasicMaterial({ map: T.tex(across(street.material.map.image, y ? 330 : 210)) }), 0, 0, 0, v); for (const [a, b, c, d] of [[.8, .05, 0, .37], [.8, .05, 0, -.37], [.05, .74, .37, 0], [.05, .74, -.37, 0], [.03, .74, 0, 0]]) box(a, b, .05, fm, c, d, .01, v); }
    H.rails.push(...rg); const q = group(0, UP, 0, p); tube([[X0, 1, Z0 + .02], [X0, 1, ZM + .06]], .022, rail, q, 4); for (let i = 0; i < 8; i++) cyl(.009, .009, 1, iron, X0, .5, Z0 + .07 + i * .12, q, 6);
    // 保險絲盒，在往三樓的轉角
    // 木板上兩組瓷座閘刀，一組被拉下來：老人就是在這裡關燈的
    const fb = H.fuse = group(XW + .03, 2.95, -2.9, p), porc = std({ color: 0xe6e0d0, roughness: .25 }), cop = std({ color: 0xb87440, metalness: .8, roughness: .35 }), wire = std({ color: 0x1c1a18, roughness: .7 }); fb.rotation.y = Math.PI / 2; box(.4, .5, .025, m.woodM, 0, 0, 0, fb);
    for (const [x, off] of [[-.095, 0], [.095, 1]]) { const k = group(x, 0, .02, fb); box(.13, .3, .03, porc, 0, 0, .008, k); for (const u of [-.035, .035]) { for (const y of [-.1, .1]) box(.02, .04, .026, cop, u, y, .034, k); tube([[u, .14, .02], [u * 1.1, .25, .01], [u * .6 + (x > 0 ? -.04 : .04), .42, .006], [x > 0 ? -.095 : .095, 1.0, .004]], .0055, wire, k, 14); } const lv = group(0, -.1, .045, k); lv.rotation.x = off ? 2.35 : 0; for (const u of [-.035, .035]) box(.012, .2, .008, cop, u, .1, 0, lv); box(.1, .03, .03, m.black, 0, .2, .008, lv); cyl(.012, .015, .05, m.black, 0, .2, .04, lv, 10).rotation.x = Math.PI / 2; } }
  const w = { x0: .78, x1: 1.72, y0: .72, y1: 2.28 }, cx = (w.x0 + w.x1) / 2, cy = (w.y0 + w.y1) / 2;
  const shell = (p, h, open) => {
    for (const [a, b, c, d] of [[X0, w.x0, 0, h], [w.x1, X1, 0, h], [w.x0, w.x1, 0, w.y0], [w.x0, w.x1, w.y1, h]]) zwall(p, a, b, c, d, Z0, 1);
    for (const [a, b, c, d] of [[X0, D.x0, 0, h], [D.x1, X1, 0, h], [D.x0, D.x1, D.h, h]]) if (d - c > .01) zwall(p, a, b, c, d, Z1, -1); xwall(p, Z0, Z1, 0, h, X1, -1);
    flat(p, X0, X1, Z0, Z1, h);
    const q = group(0, 0, 0, p); if (!open) H.upWin = q; const fm = std({ color: 0x39463f, roughness: .6 }), W2 = (w.x1 - w.x0) / 2, HH = w.y1 - w.y0; for (const x of [w.x0, w.x1]) box(.045, HH + .04, .08, fm, x, cy, Z0, q); for (const y of [w.y0, w.y1]) box(W2 * 2 + .04, .045, .08, fm, cx, y, Z0, q);
    // 兩扇窗，往裡面開
    const gl = new THREE.MeshStandardMaterial({ color: 0x9fc0d8, transparent: true, opacity: .1, roughness: .08, metalness: .2, depthWrite: false, side: THREE.DoubleSide }), leaf = [-1, 1].map((s) => { const g = group(cx + s * (W2 - .02), cy, Z0 + .045, q), c = -s * (W2 - .03) / 2, lw = W2 - .03, bar = (a, b, x, y) => box(a, b, .034, fm, x, y, 0, g); bar(.045, HH - .05, c - lw / 2 + .022, 0); bar(.045, HH - .05, c + lw / 2 - .022, 0); for (const y of [-HH / 2 + .05, HH * .16, HH / 2 - .05]) bar(lw, .045, c, y); plane(lw - .05, HH - .1, gl, c, 0, 0, g).receiveShadow = false; ball(.013, m.brass, c * 1.88, -.06, .03, g); return g; }); if (open) H.leaves = leaf; else H.leaves2 = leaf; box(w.x1 - w.x0 + .2, .04, .16, std({ color: 0x8b8a7c, roughness: .8 }), cx, w.y0 - .03, Z0 + .05, q); for (let i = 1; i < 8; i++) cyl(.006, .006, w.y1 - w.y0, m.black, w.x0 + i * (w.x1 - w.x0) / 8, cy, Z0 - .06, q, 8).castShadow = false;
    plane(2.1, 2.6, open ? street.material : new THREE.MeshBasicMaterial({ map: T.tex(T.streetHigh()) }), 1.22, 1.5, Z0 - 1.1, q).receiveShadow = false;
  };

  shell(low, 2.7, true); floor(low, X0, X1, Z0, Z1, 0);

  // ── 窗外：公用電話的話筒沒掛回去，垂著晃 ──
  { const g = H.receiver = group(1.913, 1.085, Z0 - 1.09, low), bm = new THREE.MeshBasicMaterial({ color: 0x0a0807 }); const c = new THREE.Mesh(new THREE.PlaneGeometry(.006, .15), new THREE.MeshBasicMaterial({ color: 0x1a120c })); c.position.y = -.075; const b = new THREE.Mesh(new THREE.PlaneGeometry(.02, .07), bm); b.position.y = -.18; g.add(c, b); for (const y of [-.15, -.21]) { const e = new THREE.Mesh(new THREE.CircleGeometry(.017, 14), bm); e.position.set(.008, y, .001); g.add(e); } g.scale.setScalar(.48);
    H.winLook = group(1.5, 1.2, Z0 - 1.0, low); H.winLook.quaternion.setFromUnitVectors(V(0, 0, 1), V(-.22, .32, 1).normalize()); H.winLook.userData = { exact: true, walls: [1.3, 1.5, -3.2] }; }

  // ── 一樓樓梯口的摺疊鐵門：畫商上來前拉上，掛了鎖 ──
  { const g = H.gate = group(X0 + .02, -3, (Z0 + ZM) / 2, H.well), gw = ZM - Z0, gh = 2.3, im = std({ color: 0x4d5a55, metalness: .65, roughness: .45 }); g.rotation.y = -Math.PI / 2; for (const y of [.03, gh - .03]) box(gw, .035, .04, im, 0, y, 0, g); for (let i = 0; i <= 6; i++) box(.018, gh, .022, im, -gw / 2 + i * gw / 6, gh / 2, 0, g); for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) for (const s of [-1, 1]) { const o = box(.01, Math.hypot(gw / 6, gh / 6), .008, im, -gw / 2 + (i + .5) * gw / 6, (j + .5) * gh / 6, s * .012, g); o.rotation.z = s * Math.atan2(gw / 6, gh / 6); o.castShadow = false; }
    // 大銅鎖和鐵鍊，掛在正中間，火一照就看得到
    const lk = group(0, 1.12, .07, g), brs = std({ color: 0xd8a848, metalness: .75, roughness: .28 }), chn = std({ color: 0x8d9490, metalness: .8, roughness: .35 }); box(.15, .125, .05, brs, 0, 0, 0, lk); box(.13, .012, .056, m.brass, 0, .04, 0, lk); const sh2 = solidTorus(.05, .012, m.stileM); sh2.position.set(0, .066, 0); lk.add(sh2); cyl(.017, .017, .004, m.black, 0, .004, .026, lk, 16).rotation.x = Math.PI / 2; box(.013, .042, .004, m.black, 0, -.02, .026, lk); for (let i = -4; i <= 4; i++) { const c = new THREE.Mesh(new THREE.TorusGeometry(.024, .006, 6, 14), chn); c.position.set(i * .038, .112 - Math.abs(i) * .004 + (i % 2) * .004, -.012 - Math.abs(i) * .006); c.rotation.set(i % 2 ? 0 : 1.3, 0, 1.57); lk.add(c); }
    H.gateHome = { x: g.position.x, z: g.position.z }; H.gateOpen = (k) => { g.scale.x = 1 - .86 * k; g.position.z = H.gateHome.z - .38 * k; lk.visible = k < .02; };
    H.lock = lk; xwall(H.well, Z0, ZM, -3 + gh, -.3, X0 + .004, 1, paint, -3); }

  // ── 樓梯底下的人：側躺著，臉朝外。氣氛是「糟了」，不是可怕 ──
  { const g = H.man = group(...MAN, H.well), coat = std({ color: 0xa8946c, roughness: .95 }), p = H.lying = makePerson(W.kit, g, { kind: 'dealer' }), b = p.bones, set = (n, x, y = 0, z = 0) => b[n].rotation.set(x, y, z);
    p.g.quaternion.setFromEuler(new THREE.Euler(0, 0, -Math.PI / 2)).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), .32)); p.g.position.set(-.8, .2, 0); g.rotation.y = Math.PI / 2; set('legL', -.95, 0, -.04); set('shinL', 1.25); set('legR', -.42, 0, .02); set('shinR', .8); set('armR', -1.35, 0, .3); set('foreR', -.7); set('armL', -.75, 0, -.34); set('foreL', -.95); set('neck', .3, .15, -.16); set('chest', .1); set('footL', .35); set('footR', .35);
    // 他還活著：胸口會動；k 是他清醒多少，手會慢慢往前抓
    const rest = Object.fromEntries(['chest', 'neck', 'armR', 'foreR', 'handR', 'handL', 'shinR'].map((n) => [n, b[n].rotation.clone()])); H.alive = (t, k = 0) => { const s = Math.sin(t * 1.9), q = Math.sin(t * 7) * .06 * k; const add = (n, x, y = 0, z = 0) => b[n].rotation.set(rest[n].x + x, rest[n].y + y, rest[n].z + z); add('chest', s * .035 - k * .08); add('neck', s * .012 - k * .16, k * .22 + q * .4); add('armR', -.16 * k); add('foreR', .42 * k + q); add('handR', -.55 * k + q * 3); add('handL', -.3 * k); add('shinR', -.12 * k); };
    // 大衣前襟攤在地上：一排鈕扣，少一顆，線頭還在
    const sh = new THREE.Shape(); sh.moveTo(-.34, 0); sh.quadraticCurveTo(0, .05, .46, .02); sh.lineTo(.42, .27); sh.quadraticCurveTo(.05, .36, -.36, .3); const f = new THREE.Mesh(new THREE.ShapeGeometry(sh, 12), std({ color: 0x9c8963, roughness: .95, side: THREE.DoubleSide })); f.rotation.x = -Math.PI / 2; f.position.set(0, .02, .16); f.scale.y = -1; f.receiveShadow = true; g.add(f);
    const bm = std({ color: 0x14100c, roughness: .25 }); H.gap = group(.02, .034, .385, g); [.32, .17, .02, -.13, -.28].forEach((x, i) => { if (i === 2) { for (const [a, l] of [[.4, .05], [2, .035], [3.6, .045]]) tube([[0, 0, 0], [Math.cos(a) * l * .5, .014, Math.sin(a) * l * .5], [Math.cos(a) * l, .004, Math.sin(a) * l]], .0022, m.cream, H.gap, 8); return; } const b = cyl(.026, .026, .01, bm, x, .03, .385, g, 20); const r = new THREE.Mesh(new THREE.TorusGeometry(.021, .0035, 6, 20), bm); r.rotation.x = Math.PI / 2; r.position.y = .005; b.add(r); });
    const lookAt = (x, y, z, d, eye) => { const o = group(x, y, z, H.well); o.quaternion.setFromUnitVectors(V(0, 0, 1), V(...d).normalize()); o.userData = { exact: true, walls: eye, yaw: Math.PI / 2 }; return o; };
    H.gapLook = lookAt(MAN[0] + .34, MAN[1] + .05, MAN[2] - .04, [.75, 1, .05], [-2.35, -.75, -3.35]); H.manLook = lookAt(MAN[0] + .1, MAN[1] + .12, MAN[2] - .05, [1.4, 1.5, .72], [-.75, -.4, -3.2]); }

  // ── 帽子：外面好好的，裡面的內襯脫了線、鼓鼓的，露出一角底片 ──
  { const g = H.hat = group(...HAT, low), felt = std({ color: 0x3a3129, roughness: .96, side: THREE.DoubleSide }), rib = std({ color: 0x120f0d, roughness: .6, side: THREE.DoubleSide }), sat = std({ map: T.tex(T.canvas(512, 256, (x, w, h) => { x.fillStyle = '#6a2430'; x.fillRect(0, 0, w, h); for (let i = 0; i < 60; i++) { x.fillStyle = `rgba(${i % 2 ? '30,6,10' : '210,120,120'},.1)`; x.fillRect(i * 9, 0, 4, h); } x.strokeStyle = '#d8b9a0'; x.lineWidth = 3; x.setLineDash([12, 9]); for (const y of [40, 214]) { x.beginPath(); x.moveTo(0, y); x.lineTo(w, y); x.stroke(); } })), roughness: .45, side: THREE.DoubleSide });
    const s = group(0, 0, 0, g); s.scale.set(.92, 1, 1.12); lathe([[.17, .012], [.176, .006], [.165, .002], [.105, .012], [.1, .024], [.097, .085], [.087, .118], [.055, .128], [.03, .112], [0, .108]], felt, s, 44); lathe([[.1015, .02], [.1005, .05]], rib, s, 44);
    lathe([[.096, .012], [.093, .082], [.08, .108], [.05, .114], [0, .1]], sat, s, 44);
    const u = H.lump = group(0, .07, .082, g), l = ball(.036, sat, 0, 0, 0, u); l.scale.set(1.25, .85, .5); const slit = ball(.03, m.black, 0, -.03, -.012, u); slit.scale.set(1.3, .22, .3); for (const x of [-.026, 0, .024]) tube([[x, -.03, -.014], [x + .012, -.046, -.03], [x + .004, -.062, -.024]], .0014, m.cream, u, 8);
    H.tip = plane(.03, .026, std({ color: 0x100b08, roughness: .2, side: THREE.DoubleSide }), .004, -.038, -.022, u); for (let i = 0; i < 3; i++) plane(.004, .004, new THREE.MeshBasicMaterial({ color: 0xcaa27a, side: THREE.DoubleSide }), -.009 + i * .009, -.008, -.0006, H.tip).rotation.y = Math.PI; }

  // ── 鞋印：蠟燭放低才看得見 ──
  const soles = { shoe: T.tex(sole('shoe')), slip: T.tex(sole('slip')) }; H.prints = [];
  const print = (p, kind, x, z, a, left, y = .006, w = .1, lift = true) => { const o = plane(w * (left ? -1 : 1), w * 2.75, new THREE.MeshBasicMaterial({ map: soles[kind], transparent: true, depthWrite: false, opacity: 0, side: THREE.DoubleSide, polygonOffset: lift, polygonOffsetFactor: -3 }), x, y, z, p); o.rotation.set(-Math.PI / 2, 0, a); o.receiveShadow = false; o.renderOrder = 2; o.userData = { kind, up: p === up }; H.prints.push(o); return o; };
  const trail = (p, kind, pts, y) => pts.forEach(([x, z, a], i) => print(p, kind, x, z, a, i % 2, y));
  H.half = print(low, 'shoe', .62, -3.02, -1.75, 0, .004, .1, false);
  trail(low, 'shoe', [[-.12, -2.92, -1.6], [.24, -2.82, -1.6], [.94, -2.92, -1.9], [1.09, -2.74, Math.PI], [1.29, -2.74, Math.PI], [1.12, -2.6, .08], [1.27, -2.58, -.1]]);
  trail(low, 'slip', [[-.1, -3.86, -1.6], [.22, -3.74, -1.75], [.56, -3.72, -1.9], [.86, -3.5, -2.3], [1.08, -3.24, Math.PI], [1.28, -3.24, Math.PI], [.8, -3.86, 1.4], [.34, -3.98, 1.5]]);
  for (let i = 0; i < 8; i++) print(H.well, 'slip', X0 - .27 * i - .14, -3.78 - (i % 2) * .2, Math.PI / 2, i % 2, (i + 1) / 6 + .012, .092);
  for (let i = 0; i < 8; i++) print(H.well, 'slip', XL + .27 * i + .14, -2.98 + (i % 2) * .18, -Math.PI / 2, i % 2, 1.5 + (i + 1) / 6 + .012, .092);
  trail(up, 'slip', [[-.1, -2.95, -1.6], [.26, -2.82, -1.6], [.62, -2.95, -1.7], [.94, -2.86, -2.2], [1.12, -2.72, Math.PI]]);
  trail(up, 'slip', [[-1.5, .84, -1.57], [-1.1, .82, -1.6], [-.72, .78, -1.5], [-.35, .72, -1.4]]);
  trail(up, 'slip', [[1.1, -2.1, Math.PI], [1.02, -1.75, 2.7], [.72, -1.3, 2.6], [.6, -.9, 2.5], [.3, -.5, 2.6]]);

  // ── 昨晚的人影 ──
  // 用粉筆畫出來的兩個人，會動。是偵探照腳印推想的，不是真的看得到過去
  { const a = chalkGhost(), b = chalkGhost('#a9ccff'); H.foe = makePerson(W.kit, low, { kind: 'dealer', hat: true, ghost: a }); H.elder = makePerson(W.kit, low, { kind: 'old', glasses: true, ghost: b }); H.foe.g.visible = H.elder.g.visible = false; H.knock = H.scare = { material: a }; H.old = { material: b }; }
  H.stageLook = group(TURN[0], .88, -3.27, low); H.stageLook.quaternion.setFromUnitVectors(V(0, 0, 1), V(1.5, .06, -.04).normalize()); H.stageLook.userData = { exact: true, walls: [2.95, 1.05, -3.25] };
  H.shadow = plane(.95, 1.9, new THREE.MeshBasicMaterial({ map: T.tex(shadowArt()), transparent: true, depthWrite: false, opacity: 0 }), .4, 1, Z0 + .012, low); H.shadow.receiveShadow = false;

  // ── 樓上：門口、沒人收的報紙、沒有把手的門 ──
  shell(up, 2.7); floor(up, X0, X1, Z0, Z1, 0);
  { const np = ['#b9ae90', '#c4b48a', '#a99c7c'].map((c) => std({ map: T.tex(news(c)), roughness: .95 })), side = std({ color: 0x9c9070, roughness: 1 }), g = group(1.86, 0, -2.6, up); for (let i = 0; i < 16; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(.3, .016, .22), [side, side, np[i % 3], side, side, side]); b.position.set(T.rnd(-.015, .015), .009 + i * .017, T.rnd(-.012, .012)); b.rotation.y = T.rnd(-.09, .09); b.castShadow = b.receiveShadow = true; g.add(b); } }
  for (const x of [D.x0 + .03, D.x1 - .03]) box(.08, 2.14, .12, m.darkM, x, 1.07, -2.41, up); box(D.x1 - D.x0, .08, .12, m.darkM, (D.x0 + D.x1) / 2, 2.14, -2.41, up); zwall(up, D.x0, D.x1, 2.16, 2.7, Z1, -1); zwall(up, D.x0, D.x1, 2.16, 2.7, -2.4, 1);
  const old = T.canvas(512, 512, (x, a, b) => { x.fillStyle = '#4b5a52'; x.fillRect(0, 0, a, b); T.oil(x.canvas, [20], { density: 1, jitter: 6 }); x.strokeStyle = 'rgba(12,14,12,.8)'; x.lineWidth = 5; for (let i = 0; i <= 5; i++) { x.beginPath(); x.moveTo(i * a / 5, 0); x.lineTo(i * a / 5, b); x.stroke(); } for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(${i % 3 ? '96,66,38' : '22,24,20'},${T.rnd(.25, .7)})`; const u = T.rnd(a), v = T.rnd(b), r = T.rnd(3, 15); x.beginPath(); for (let k = 0; k < 8; k++) x.lineTo(u + Math.cos(k * .8) * r * T.rnd(.5, 1.2), v + Math.sin(k * .8) * r * T.rnd(.8, 2.4)); x.fill(); } });
  const doorM = std({ map: T.tex(old), bumpMap: T.tex(old, 1, 1, false), bumpScale: 1.2, roughness: .78 });
  { const g = H.door = group(D.x1 - .07, .02, -2.41, up), dw = D.x1 - D.x0 - .14; box(dw, 2.07, .042, doorM, -dw / 2, 1.035, 0, g); for (const y of [.3, 1.86]) box(dw - .04, .13, .02, doorM, -dw / 2, y, -.03, g); for (const y of [.3, 1.86]) box(.3, .035, .012, iron, -.16, y, -.045, g);
    // 沒有鑰匙孔、沒有把手：門閂在裡面
    }
  // ── 往後面住家的門：鎖著，隔著玻璃看得到老人的生活，都停在今天晚上 ──
  H.pass = [[-3, seen('meal')], [0, seen('bed')], [UP, seen('wash')]].map(([y, t]) => { const g = group(2.51, y, -2.43, y ? y > 0 ? up : low : H.well); if (y > 0) g.position.y = 0; box(.84, 2.08, .04, doorM, 0, 1.05, 0, g); plane(.5, .78, new THREE.MeshBasicMaterial({ map: t }), 0, 1.45, -.024, g).rotation.y = Math.PI; for (const [a, b, u, v] of [[.58, .05, 0, 1.86], [.58, .05, 0, 1.04], [.05, .84, .27, 1.45], [.05, .84, -.27, 1.45], [.02, .78, 0, 1.45]]) box(a, b, .03, m.darkM, u, v, -.03, g); for (const x of [-.46, .46]) box(.07, 2.14, .1, m.darkM, x, 1.07, 0, g); box(.99, .07, .1, m.darkM, 0, 2.14, 0, g); ball(.024, m.brass, -.33, 1, -.05, g); g.userData.stay = true; return g; });
  // ── 小門：老人和女兒的暗號畫在門上。門的外面敲兩下，裡面敲第三下 ──
  H.loft = group(0, UP, 0, scene); H.small = group(-1.93, 0, 1.19, scene); H.small.position.y = UP;
  { const t = T.tex(T.canvas(420, 300, (x) => { x.drawImage(chalk(420, 300, (y) => { const q = (d) => y.stroke(new Path2D(d)); q('M176 40V262h84V40z'); q('M190 150h.5'); y.lineWidth *= 1.9; q('M58 96l-9 112'); q('M112 96l-9 112'); q('M344 96l-9 112'); y.lineWidth /= 1.9; q('M36 58c-18 6-22 26-14 40M400 58c12 8 14 26 6 40'); }, { line: 7, scale: 1 }), 0, 0); })), o = H.code = plane(.5, .357, std({ map: t, transparent: true, depthWrite: false, roughness: 1, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .5, polygonOffset: true, polygonOffsetFactor: -4 }), -.034, .98, -.35, H.small); o.rotation.y = -Math.PI / 2; o.renderOrder = 3; }

  // ── 樓上的空房間：沒有床、沒有家具 ──
  { const pt = std({ map: T.tex(plaster()), roughness: .95 }), h = 2.7; for (const [a, b, c, d] of [[-1.9, D.x0, 0, h], [D.x1, 1.9, 0, h]]) zwall(up, a, b, c, d, -2.395, 1, pt); zwall(up, -1.9, 1.9, 0, h, 1.4, -1, pt); for (const [a, b, c, d] of [[-2.4, .49, 0, h], [1.19, 1.4, 0, h], [.49, 1.19, 1.3, h]]) xwall(up, a, b, c, d, -1.9, 1, pt); xwall(up, -2.4, 1.4, 0, h, 1.9, -1, pt); flat(up, -1.9, 1.9, -2.4, 1.4, h);
    for (const [ww, d, x, z] of [[2.54, .02, -.63, -2.385], [.2, .02, 1.8, -2.385], [3.8, .02, 0, 1.39], [.02, 2.89, -1.89, -.955], [.02, 3.8, 1.89, -.5]]) box(ww, .1, d, m.darkM, x, .05, z, up);
    // 左牆的小門：後面是梯子，通到書櫃後面。閂在另一邊，這裡打不開
    { const g = H.small; box(.036, 1.28, .68, doorM, 0, .645, -.35, g); for (const s of [-1, 1]) for (const y of [.28, 1.04]) box(.02, .09, .64, doorM, s * .024, y, -.35, g); for (const z of [.47, 1.21]) box(.09, 1.36, .06, m.darkM, -1.925, .68, z, up); box(.09, .06, .8, m.darkM, -1.925, 1.33, .84, up); g.userData.stay = true; }
    // 地板真的挖了一個洞
    const s = new THREE.Shape(); s.moveTo(-1.9, -1.4); s.lineTo(1.9, -1.4); s.lineTo(1.9, 2.4); s.lineTo(-1.9, 2.4); const hp = new THREE.Path(), R = Array.from({ length: 18 }, () => .125 * T.rnd(.86, 1.12)); R.forEach((r, i) => { const a = i / 18 * Math.PI * 2; hp[i ? 'lineTo' : 'moveTo'](HOLE[0] + Math.cos(a) * r, -HOLE[1] + Math.sin(a) * r); }); s.holes.push(hp);
    const fg = new THREE.ShapeGeometry(s), uv = fg.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) + 1.9) / 3.8, (uv.getY(i) + 1.4) / 3.8); const fm = new THREE.Mesh(fg, std({ map: T.tex(dustyFloor(fl)), roughness: .95 })); fm.rotation.x = -Math.PI / 2; fm.receiveShadow = true; up.add(fm);
    const ed = new THREE.CylinderGeometry(.128, .15, .26, 18, 1, true), em = new THREE.Mesh(ed, std({ color: 0x3a2818, roughness: 1, side: THREE.BackSide })); em.position.set(HOLE[0], -.13, HOLE[1]); up.add(em); H.shaft = em; for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28 + T.rnd(-.3, .3), sp = box(T.rnd(.012, .03), .012, T.rnd(.03, .07), m.woodM, HOLE[0] + Math.sin(a) * .128, .003, HOLE[1] + Math.cos(a) * .128, up); sp.rotation.set(T.rnd(-.3, .1), a, 0); }
    H.shine = new THREE.Mesh(new THREE.CircleGeometry(.15, 24), new THREE.MeshBasicMaterial({ color: 0xffb35e })); H.shine.rotation.x = -Math.PI / 2; H.shine.position.set(HOLE[0], -.25, HOLE[1]); up.add(H.shine);
    const ct = T.tex(T.canvas(8, 256, (x) => { const g = x.createLinearGradient(0, 256, 0, 0); g.addColorStop(0, 'rgba(255,186,104,.5)'); g.addColorStop(.35, 'rgba(255,170,90,.12)'); g.addColorStop(1, 'rgba(255,160,80,0)'); x.fillStyle = g; x.fillRect(0, 0, 8, 256); })); H.beam = new THREE.Mesh(new THREE.CylinderGeometry(.42, .12, 2.3, 28, 1, true), new THREE.MeshBasicMaterial({ map: ct, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })); H.beam.position.set(HOLE[0], 1.15, HOLE[1]); up.add(H.beam);
    const sp = new THREE.Mesh(new THREE.CircleGeometry(.75, 28), new THREE.MeshBasicMaterial({ map: T.tex(T.glow()), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .32 })); sp.rotation.x = Math.PI / 2; sp.position.set(HOLE[0], 2.69, HOLE[1]); up.add(sp); H.spot = sp;
    // 椅子和茶杯跟書房是同一套；茶還在冒煙
    H.chair = W.chairBody.clone(); H.chair.position.set(.02, 0, .74); H.chair.rotation.set(0, .1, 0); up.add(H.chair); H.cup = W.cups[0].clone(); H.cup.position.set(.05, .488, .7); up.add(H.cup); H.cup.visible = true;
    const st = T.tex(T.canvas(64, 64, (x) => { const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(232,232,226,.5)'); g.addColorStop(1, 'rgba(232,232,226,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); })); H.steam = Array.from({ length: 7 }, (_, i) => { const o = new THREE.Sprite(new THREE.SpriteMaterial({ map: st, transparent: true, depthWrite: false, opacity: 0 })); o.userData.p = i / 7; H.cup.add(o); return o; });
    const slip = std({ color: 0x7a5238, roughness: .85 }), blue = std({ color: 0x2f74ee, roughness: .35, emissive: 0x1b4596, emissiveIntensity: .7 }); H.slippers = group(-.02, 0, .33, up); for (const s of [-1, 1]) { const g = group(s * .068, 0, 0, H.slippers); g.rotation.y = s * .1 + .04; const b = caps(.046, .15, slip, 0, .014, 0, Math.PI / 2, 0, g); b.scale.set(1, 1, .3); const t = new THREE.Mesh(new THREE.SphereGeometry(.052, 18, 10, 0, 7, 0, 1.5), slip); t.scale.set(1, .85, 1.35); t.position.set(0, .018, -.05); t.castShadow = true; g.add(t); for (const [x, y, z, r] of s > 0 ? [[.012, .058, -.07, .014], [-.018, .055, -.05, .008], [.03, .045, -.03, .007]] : [[-.01, .06, -.06, .01], [.02, .054, -.08, .006]]) { const d = ball(r, blue, x, y, z, g); d.scale.y = .35; } }
    // 窗戶用報紙糊起來：不讓對街看見這裡有人
    const nw = std({ map: T.tex(news('#8f8568')), roughness: .95, emissive: 0x7f9cc4, emissiveIntensity: .13 }), wn = group(-.92, 1.42, 1.385, up); wn.rotation.y = Math.PI; for (const [x, y, r] of [[-.24, .3, .02], [.2, .28, -.04], [-.21, -.29, -.03], [.23, -.3, .02]]) { const o = plane(.47, .64, nw, x, y, .006 + Math.abs(r) * .1, wn); o.rotation.z = r; } const fw = std({ color: 0x39463f, roughness: .6 }); for (const x of [-.48, .48]) box(.06, 1.28, .05, fw, x, 0, .02, wn); for (const y of [-.63, .63]) box(1.02, .06, .05, fw, 0, y, .02, wn); box(1.14, .04, .1, fw, 0, -.67, .05, wn); const tp = std({ color: 0xb9a878, roughness: .5 }); for (const [x, y, r] of [[-.44, .52, .7], [.42, .5, -.6], [0, .02, .1], [-.43, -.5, -.7], [.44, -.52, .8], [.02, .56, 1.5]]) { const o = plane(.13, .032, tp, x, y, .018, wn); o.rotation.z = r; }
    H.holeTop = group(HOLE[0], 0, HOLE[1], up); H.holeTop.rotation.x = -1.25; H.holeTop.userData = { exact: true, walls: [0, UP + 1.5, -2.2] }; }

  // ── 洞底下：有人又點了一根蠟燭 ──
  { const g = H.lit = group(-.3, .76, -1.75, scene); lathe([[0, 0], [.07, 0], [.075, .012], [.03, .025], [.014, .045], [.014, .12], [0, .12]], m.brass, g); cyl(.016, .016, .14, W.wax, 0, .19, 0, g, 12); makeFlame(g, .27, .07); g.visible = false; }
  for (const o of [low, up, H.well, H.loft]) { bake(o, H); o.userData.stay = true; }                       // 換關時不要被收進書房那一組
  low.add(W.walker); W.walker.position.z = Z0 - 1.085;                                               // 掛了電話走出來的人影，在走廊的窗外
  H.tools = { quad, zwall, xwall, floor, flat, paint, stone, step, dark, iron, rail, solidTorus, Z0, Z1, ZM, X0, X1, D, doorM }; return H;
}
