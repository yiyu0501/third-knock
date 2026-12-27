// 第三關的場景：鐵門後面的樓梯、一樓、儲藏室、牆後面的窄樓梯。規則在 level3.js。
// 儲藏室就在書房正下方，窄樓梯貼著書房左牆往上，出口真的在書櫃後面。高度以一樓地板為 0（世界座標 -3）。
import * as THREE from 'three';
import * as T from './textures.js';
import { plaster, news, sole, MAN, XL } from './hall.js';
import { bake } from './bake.js';
import { BODY } from './outline-body.js';

export const BASE = -3;
export const PHASES = ['line', 'under', 'one', 'two'];                       // 這幅畫是怎麼畫出來的：鉛筆線、底色、一個月亮加簽名、第二個月亮蓋住簽名
export const EASEL = [1.02, .36, -.3, -.96];                                  // 畫架的 x；面向畫架時由左到右
const V = (x, y, z) => new THREE.Vector3(x, y, z);

/** 老人躺過的地方。人形的輪廓在 outline-body.js */
export const LAY = [.34, -.46];
/** 儲藏室地板：厚灰塵，一個人躺過的形狀，還有拖鞋印走到牆邊 */
const dusty = (planks) => T.canvas(1024, 1024, (x, w, h) => {
  x.drawImage(planks, 0, 0, w, h); const P = (u, v) => [(u + 1.9) / 3.8 * w, (v + 2.4) / 3.8 * h], slip = sole('slip');
  const d = T.canvas(w, h, (y) => { y.fillStyle = 'rgba(170,164,148,.9)'; y.fillRect(0, 0, w, h); for (let i = 0; i < 15000; i++) { y.fillStyle = `rgba(${T.rnd() < .5 ? '200,194,176' : '92,86,72'},${T.rnd(.04, .22)})`; const s = T.rnd(1, 7); y.fillRect(T.rnd(w), T.rnd(h), s, s * .7); }
    y.globalCompositeOperation = 'destination-out'; const [cx, cy] = P(...LAY); y.save(); y.translate(cx, cy); y.rotate(-Math.PI / 2 + .12); y.scale(.6467, .6467); y.fillStyle = 'rgba(0,0,0,.9)'; y.filter = 'blur(4px)'; y.beginPath(); BODY.forEach(([u, v]) => y.lineTo(u, v)); y.fill(); y.restore();
    y.filter = 'none'; for (let i = 0; i < 26; i++) { const [u, v] = P(1.19 - i * .012, -2.4 + i * .055), g = y.createRadialGradient(u, v, 4, u, v, 40); g.addColorStop(0, 'rgba(0,0,0,.3)'); g.addColorStop(1, 'rgba(0,0,0,0)'); y.fillStyle = g; y.fillRect(u - 40, v - 40, 80, 80); } }); x.drawImage(d, 0, 0);
  // 站起來 → 走到左邊那面牆，最後一步只剩後跟
  [[-.5, -.2, .5], [-.66, .02, .7], [-.92, .1, .95], [-1.08, .36, .95], [-1.32, .46, 1.1], [-1.5, .74, 1.35], [-1.72, .78, 1.5], [-1.84, .98, 1.55]].forEach(([u, v, a], i) => { const [p, q] = P(u, v); x.save(); x.translate(p, q); x.rotate(Math.PI + a); x.scale(i % 2 ? -1 : 1, 1); x.drawImage(slip, -15, -40, 30, 80); x.restore(); });
});
const lint = () => T.canvas(64, 64, (x) => { x.lineWidth = 2.2; for (let i = 0; i < 26; i++) { x.strokeStyle = ['#b23a2c', '#d8604a', '#7a2018'][i % 3]; x.beginPath(); const u = T.rnd(16, 48), v = T.rnd(16, 48); x.moveTo(u, v); x.quadraticCurveTo(u + T.rnd(-14, 14), v + T.rnd(-14, 14), u + T.rnd(-18, 18), v + T.rnd(-18, 18)); x.stroke(); } });

export function buildCellar(scene, W, H) {
  const { box, lathe, cyl, ball, tube, caps, plane, group, std, fl, m } = W.kit, { quad, zwall, xwall, floor, flat, paint, step, iron, solidTorus, Z0, Z1, ZM, X0, X1, doorM } = H.tools, C = {};
  const g = C.g = group(0, BASE, 0, scene), st = C.store = group(0, BASE, 0, scene), sh = C.shaft = group(0, BASE, 0, scene), hh = 2.7;
  // ── 一樓：大門、信箱、儲藏室的門 ──
  floor(g, X0, X1, Z0, Z1, 0); flat(g, X0, X1, Z0, Z1, hh); xwall(g, Z0, Z1, 0, hh, X1, -1); zwall(g, X0, X1, 0, hh, Z0, 1); for (const [a, b, y] of [[X0, .66, 0], [1.72, X1, 0], [.66, 1.72, 2.16]]) zwall(g, a, b, y, hh, Z1, -1);
  { const gt = T.tex(T.frosted()), fg = std({ map: gt, roughness: .4, emissive: 0xffffff, emissiveMap: gt, emissiveIntensity: .55 }), im = std({ color: 0x3a2a22, metalness: .5, roughness: .5 }), d = C.street = group(1.2, 0, Z0 + .03, g); for (const s of [-1, 1]) { box(.66, 2.1, .05, im, s * .335, 1.05, 0, d); plane(.44, .9, fg, s * .335, 1.45, .027, d); for (let i = 0; i < 4; i++) box(.014, .9, .02, im, s * .335 - .165 + i * .11, 1.45, .04, d); box(.44, .5, .02, im, s * .335, .55, .03, d); } ball(.03, m.brass, .06, 1.0, .06, d); box(1.5, .08, .1, im, 0, 2.14, 0, d); }
  // 信箱：一樓一格。二樓那格的門開場時會打開
  { const im = std({ map: T.tex(T.enamel()), color: 0xc4ccc4, metalness: .25, roughness: .6 }), np = std({ map: T.tex(news()), roughness: .95, side: THREE.DoubleSide }); for (let i = 0; i < 3; i++) { const b = group(2.4, 1.75 - i * .34, Z0 + .07, g); box(.34, .28, .012, im, 0, 0, -.063, b); for (const s of [-1, 1]) { box(.012, .28, .14, im, s * .164, 0, 0, b); box(.34, .012, .15, im, 0, s * .134, .003, b); } plane(.316, .256, m.black, 0, 0, -.054, b);
      const d = group(-.156, 0, .066, b); box(.312, .252, .008, im, .156, 0, 0, d); box(.33, .02, .03, im, .156, .134, .012, b).position.x = 0; box(.2, .017, .004, m.black, .156, .07, .004, d); box(.214, .006, .012, im, .156, .083, .008, d); plane(.074, .046, std({ map: T.tex(T.plate(3 - i)), roughness: .5 }), .156, .012, .0052, d); for (const y of [-.085, .085]) cyl(.006, .006, .045, m.brass, .002, y, .005, d, 10); const kn = cyl(.011, .013, .014, m.brass, .284, -.02, .01, d, 16); kn.rotation.x = Math.PI / 2; box(.003, .009, .001, m.black, .284, -.02, .0176, d); if (i === 1) C.mailDoor = d;
      if (i === 0) for (let k = 0; k < 4; k++) { const n = plane(.2, .26, np, -.03 + k * .02, .165 + k * .006, .03 + k * .012, b); n.rotation.set(-1.36 + k * .09, 0, .1 * k - .15); } } }
  C.lint = []; { const t = T.tex(lint()), lm = new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, color: 0xb0a090, polygonOffset: true, polygonOffsetFactor: -3 }); const tuft = (p, x, y, z, s = .09) => { const o = plane(s, s, lm, x, y, z, p); o.rotation.set(-Math.PI / 2, 0, T.rnd(6)); o.renderOrder = 2; o.receiveShadow = false; C.lint.push(o); }; for (const [x, z] of [[1.15, -2.62], [.8, -2.8], [.3, -2.86], [-.15, -2.9]]) tuft(scene, x, .012, z, .11); for (let i = 0; i < 8; i++) { tuft(scene, -.5 - i * .27, -(i + 1) / 6 + .014, -2.9 + (i % 3) * .1, .1); tuft(scene, XL + .14 + i * .27, -1.5 - i / 6 + .014, -3.95 + (i % 3) * .1, .1); } for (const [x, z] of [[-2.7, -3.0], [-2.65, -3.5], [-2.7, -3.9]]) tuft(scene, x, -1.488, z, .11); for (const [x, z] of [[-.1, -3.85], [.3, -3.6], [.7, -3.2], [1.0, -2.85], [1.18, -2.58]]) tuft(g, x, .008, z, .11); for (const [x, z] of [[1.15, -2.2], [1.05, -1.8], [.85, -1.3], [.65, -.95]]) tuft(st, x, .008, z, .1); for (const o of C.lint) if (o.parent === scene) o.userData.stay = true; }
  for (const x of [.69, 1.69]) box(.08, 2.14, .12, m.darkM, x, 1.07, -2.41, g); box(1.06, .08, .12, m.darkM, 1.19, 2.14, -2.41, g);
  { const d = C.door = group(1.65, .02, -2.41, g); box(.92, 2.07, .042, doorM, -.46, 1.035, 0, d); for (const y of [.3, 1.86]) { box(.88, .13, .02, doorM, -.46, y, -.03, d); box(.3, .035, .012, iron, -.16, y, -.045, d); } box(.2, .05, .012, iron, -.84, 1.08, -.03, d); const lk = C.lock = group(-.88, 1.02, -.055, d); box(.075, .062, .028, m.brass, 0, 0, 0, lk); const s2 = solidTorus(.026, .006, m.brass); s2.position.y = .034; lk.add(s2); box(.008, .018, .002, m.black, 0, -.004, -.016, lk); }

  // ── 儲藏室 ──
  const pt = std({ map: T.tex(plaster()), roughness: .95, color: 0xcfc6b4 }), h = 2.6, L = { z0: .45, z1: 1.35, y: 1.95 }; for (const [a, b, y] of [[-1.9, .73, 0], [1.65, 1.9, 0], [.73, 1.65, 2.16]]) zwall(st, a, b, y, h, -2.395, 1, pt); zwall(st, -1.9, 1.9, 0, h, 1.4, -1, pt); xwall(st, -2.4, 1.4, 0, h, 1.9, -1, pt); xwall(st, -2.4, L.z0, 0, h, -1.9, 1, pt); xwall(st, L.z1, 1.4, 0, h, -1.9, 1, pt); xwall(st, L.z0, L.z1, L.y, h, -1.9, 1, pt); flat(st, -1.9, 1.9, -2.4, 1.4, h);
  for (let i = 0; i < 5; i++) box(3.8, .12, .1, m.darkM, 0, h - .06, -2 + i * .8, st);
  { const f = plane(3.8, 3.8, std({ map: T.tex(dusty(fl)), roughness: .95 }), 0, 0, -.5, st); f.rotation.x = -Math.PI / 2; }
  // 架子、顏料罐、蓋著布的畫：只有這些，都是畫家的東西
  { const s = group(1.72, 0, -.55, st); for (const z of [-.75, .75]) box(.3, 1.9, .035, m.darkM, 0, .95, z, s); for (const y of [.15, .65, 1.15, 1.65]) { box(.3, .03, 1.5, m.woodM, 0, y, 0, s); for (let i = 0; i < 6; i++) { if (T.rnd() < .28) continue; const z = -.6 + i * .24, r = T.rnd(.035, .06), k = T.rnd(.09, .18); cyl(r, r, k, std({ color: [0x7a7468, 0x5a4a34, 0x34506e, 0x6e3428, 0x4c6048][i % 5], roughness: .5, metalness: .25 }), T.rnd(-.05, .03), y + .015 + k / 2, z, s, 14); } } }
  { const cl = std({ color: 0x9a9280, roughness: 1 }); for (let i = 0; i < 4; i++) { const f = box(.04, .9 - i * .12, .7, i % 2 ? m.woodM : m.darkM, 1.78 - i * .07, .45, .75, st); f.rotation.z = .1 + i * .03; } const s = lathe([[.34, 0], [.33, .3], [.27, .9], [.2, 1.1], [0, 1.14]], cl, st, 9); s.position.set(-1.5, 0, -1.5); s.scale.z = .7; }
  // 四個空畫架、四幅練習稿
  C.easels = EASEL.map((x) => { const e = group(x, 0, 1.1, st); for (const s of [-1, 1]) { const l = box(.03, 1.75, .025, m.woodM, s * .16, .86, .04, e); l.rotation.set(-.12, 0, s * .1); } const b = box(.03, 1.6, .025, m.woodM, 0, .78, .2, e); b.rotation.x = .16; box(.46, .03, .07, m.woodM, 0, .86, -.02, e); box(.07, .03, .05, m.woodM, 0, 1.38, .06, e); return e; });
  C.moons = ['one', 'line', 'two', 'under'].map((k, i) => { const c = T.draft(k, W.canvas), o = group(EASEL[i], .22, .78, st), t = T.tex(c); plane(.58, .408, std({ map: t, roughness: .6, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .3 }), 0, 0, .013, o); box(.61, .438, .022, m.woodM, 0, 0, 0, o); o.rotation.set(-.3, Math.PI, [.03, -.04, .02, -.02][i]); o.userData = { k, home: o.position.clone(), rot: o.quaternion.clone(), canvas: c }; return o; });
  // 偵探放的證物牌：折起來的黃色塑膠牌
  C.tents = [[1.34, -.72, .3], [-1.45, -.5, -.6], [-1.2, .3, -.2], [1.38, -1.62, .2]].map(([x, z, r], i) => { const o = group(x, 0, z, st), t = T.tex(T.canvas(160, 200, (y, w, h) => { y.fillStyle = '#f2c21c'; y.fillRect(0, 0, w, h); y.strokeStyle = 'rgba(90,60,0,.35)'; y.lineWidth = 8; y.strokeRect(4, 4, w - 8, h - 8); y.fillStyle = '#17120a'; y.font = 'bold 150px Georgia,serif'; y.textAlign = 'center'; y.textBaseline = 'middle'; y.fillText(i + 1, w / 2, h / 2 + 8); })), mt = std({ map: t, roughness: .45, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .1, side: THREE.DoubleSide }); for (const s of [-1, 1]) { const p = plane(.12, .15, mt, 0, .069, s * .032, o); p.rotation.order = 'YXZ'; p.rotation.set(-.43, s < 0 ? Math.PI : 0, 0); p.castShadow = true; } o.rotation.y = r; o.visible = false; o.userData.stay = true; return o; });
  // 會往後退的那面牆
  { const p = C.panel = group(-1.935, 0, L.z1, st), b = quad(p, .9, L.y, pt, .037, L.y / 2, -.45, 0, Math.PI / 2, 0, 0); box(.05, L.y, .9, m.darkM, .008, L.y / 2, -.45, p); void b; }

  // ── 牆後面的窄樓梯 ──
  const wd = std({ map: T.tex(plaster()), roughness: 1, color: 0x8f8472 }), top = 8.7, xa = -1.95, xb = -2.85, xc = -2.95, xd = -3.85, zf = -2.35, zb = 1.38;
  for (const [a, b, y0, y1] of [[zf, -.65, 0, top], [-.65, .45, 0, 3], [-.65, .45, 5.02, top], [.45, 1.35, L.y, 6], [.45, .49, 6, top], [.49, 1.19, 7.3, top], [1.19, 1.35, 6, top], [1.35, zb, 0, top]]) xwall(sh, a, b, y0, y1, xa, -1, wd); xwall(sh, zf, zb, 0, top, xd, 1, wd); zwall(sh, xd, xa, 0, top, zf, 1, wd); zwall(sh, xd, xa, 0, top, zb, -1, wd); flat(sh, xd, xa, zf, zb, top); xwall(sh, -1.88, .42, 0, top, xb, 1, wd); xwall(sh, -1.88, .42, 1.4, top, xc, -1, wd); xwall(sh, .42, zb, 0, 2.95, xb, 1, wd); box(.1, top, .02, m.darkM, -2.9, top / 2, -1.88, sh); box(.1, top, .02, m.darkM, -2.9, top / 2, .42, sh);
  floor(sh, xb, xa, .42, zb, .002, m.woodM, 1); floor(sh, xd, xa, zf, -1.88, 1.5, m.woodM, 1); floor(sh, xd, xa, .42, zb, 3, m.woodM, 1); box(xa - xb, .06, 1.16, m.woodM, (xa + xb) / 2, 2.97, -.14, sh); box(xd - xa, .02, .96, m.darkM, (xd + xa) / 2, 2.93, .9, sh); zwall(sh, xb, xa, 3, top, -.7, 1, wd); zwall(sh, xb, xa, 2.9, top, -.72, -1, wd);
  for (let i = 0; i < 10; i++) { const y = (i + 1) * .15; box(.9, .035, .25, m.woodM, (xa + xb) / 2, y - .018, .42 - .23 * (i + .5), sh); box(.9, .13, .02, m.darkM, (xa + xb) / 2, y - .09, .42 - .23 * i - .02, sh); box(.9, .035, .25, m.woodM, (xc + xd) / 2, 1.5 + y - .018, -1.88 + .23 * (i + .5), sh); box(.9, .13, .02, m.darkM, (xc + xd) / 2, 1.5 + y - .09, -1.88 + .23 * i + .02, sh); }
  // 最上面的小平台：三樓小門的另一邊
  floor(sh, xb, xa, -.7, zb, 6, m.woodM, 1); box(xa - xb, .08, zb + .7, m.darkM, (xa + xb) / 2, 5.95, (zb - .7) / 2, sh); tube([[xb, 6.9, .42], [xb, 6.9, zb]], .02, H.tools.rail, sh, 4); for (const z of [.46, .9, 1.34]) cyl(.01, .01, .9, iron, xb, 6.45, z, sh, 6);
  // 往三樓的梯子：他就是從這裡上下樓的
  for (const x of [-3.62, -3.24]) box(.04, 3.9, .04, m.woodM, x, 4.9, zb - .09, sh); for (let i = 0; i < 14; i++) cyl(.014, .014, .38, m.woodM, -3.43, 3.2 + i * .27, zb - .09, sh, 8).rotation.z = Math.PI / 2;
  // 轉角：一張相片、一頂鴨舌帽、一面鏡子
  { const f = C.portrait = group(-2.52, 2.92, zf + .02, sh), t = new THREE.TextureLoader().load(new URL('../vendor/people/portrait.jpg', import.meta.url).href); t.colorSpace = THREE.SRGBColorSpace; plane(.42, .52, std({ map: t, roughness: .8, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .1 }), 0, 0, .012, f); for (const [a, b, x, y] of [[.5, .04, 0, .28], [.5, .04, 0, -.28], [.04, .6, -.23, 0], [.04, .6, .23, 0]]) box(a, b, .03, m.darkM, x, y, .01, f);
    const felt = std({ color: 0x6a6258, roughness: .95 }), c = C.cap = group(-2.12, 2.99, zf + .1, sh), dome = new THREE.Mesh(new THREE.SphereGeometry(.112, 24, 10, 0, 7, 0, 1.45), felt); dome.scale.set(.95, .72, 1.08); dome.castShadow = true; c.add(dome); const br = cyl(.1, .1, .012, felt, 0, .016, .07, c, 24); br.scale.z = .9; br.rotation.x = .16; c.rotation.set(.1, .35, .14); C.capHome = { p: c.position.clone(), q: c.quaternion.clone() }; const hk = cyl(.006, .006, .09, m.brass, -2.12, 3.09, zf + .045, sh, 8); hk.rotation.x = Math.PI / 2;
    const mr = C.mirror = group(xd + .02, 2.9, -2.1, sh); mr.rotation.y = Math.PI / 2; for (const [a, b, x, y] of [[.44, .04, 0, .36], [.44, .04, 0, -.36], [.04, .76, -.2, 0], [.04, .76, .2, 0]]) box(a, b, .03, m.brass, x, y, .01, mr); plane(.38, .7, std({ color: 0x1a2226, roughness: .08, metalness: 1 }), 0, 0, .006, mr); }
  // ── 大衣口袋裡的鑰匙：一個圈，兩把 ──
  { const k = C.keys = group(MAN[0] + .5, MAN[1] + .03, MAN[2] - .3, H.well), r = new THREE.Mesh(new THREE.TorusGeometry(.03, .004, 8, 24), m.brass); k.add(r); for (const a of [-.35, .3]) { const o = group(0, -.03, 0, k); o.rotation.z = a; cyl(.005, .005, .08, m.brass, 0, -.055, 0, o, 8); const rr = new THREE.Mesh(new THREE.TorusGeometry(.014, .004, 8, 18), m.brass); rr.position.y = -.008; o.add(rr); box(.018, .008, .005, m.brass, .01, -.088, 0, o); box(.013, .008, .005, m.brass, .008, -.073, 0, o); } k.rotation.set(-1.5, .1, .7); }
  for (const o of [g, st, sh]) { bake(o, C); o.userData.stay = true; o.visible = false; } C.L = L; return C;
}
