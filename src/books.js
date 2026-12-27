// 書櫃：有幾本書凸出來一點，抽得動。一本夾著白紙（第一關的線索），一本夾著貓的畫，兩本是空的，一本是假書，裡面藏著錄音機。
import * as THREE from 'three';
import * as T from './textures.js';
import { chalk } from './chalk.js';
import { ME } from './lang.js';
import { sfx } from './audio.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), MOON = 'M13 -20a22 22 0 1 0 9 38A23 23 0 0 1 13 -20';
/** 在書櫃上加書。W.book 是原來那本星星的 */
export function addBooks(W) {
  const { box, cyl, plane, group, std, m } = W.kit, bs = W.bookcase, L = [];
  const make = (id, x, row, c, glyph, w = .05, h = .29) => { const g = group(x, .094 + row * .39 + h / 2, .055, bs), cm = std({ color: c, roughness: .6 }); box(w, h, .014, cm, 0, 0, .1, g); if (id !== 'moon') box(w, h, .2, cm, 0, 0, 0, g); for (const y of [-h * .37, h * .37]) box(w + .002, .008, .012, m.brass, 0, y, .102, g); if (glyph) plane(w * .8, w * .8, std({ map: T.tex(T.canvas(64, 64, (k) => { k.fillStyle = '#e8d9a8'; k.strokeStyle = '#e8d9a8'; k.lineWidth = 5; k.lineCap = 'round'; k.translate(32, 32); glyph(k); })), transparent: true, roughness: .6 }), 0, .02, .1078, g); g.userData = { id, home: g.position.clone(), stay: true }; L.push(g); return g; };
  make('cat', -.3, 3, 0x4a5a3a, (k) => k.stroke(new Path2D('M-16 -4l-2 -18 11 7c5-2 9-2 14 0l11-7-2 18c3 16-6 24-16 24s-19-8-16-24M-7 0v1M7 0v1M-3 8l3 2 3-2')));
  make('empty1', .12, 2, 0x5c2a22, null); make('empty2', -.18, 1, 0x32425a, null, .06);
  const b = W.moonBook = make('moon', -.02, 3, 0x2b2430, (k) => k.fill(new Path2D(MOON)), .064, .3);
  // 假書：書皮裡面是空的，放得下一台小錄音機
  const cm = std({ color: 0x2b2430, roughness: .6 }), pg = m.cream; box(.006, .3, .2, cm, -.029, 0, 0, b); for (const y of [-.143, .143]) box(.05, .008, .19, pg, 0, y, 0, b); box(.05, .286, .008, pg, 0, 0, -.093, b); const lid = b.userData.lid = group(.032, 0, .1, b); box(.006, .3, .2, cm, 0, 0, -.1, lid); box(.012, .02, .06, std({ color: 0x6a4a26, roughness: .7 }), .004, 0, -.19, lid);
  const r = b.userData.rec = group(-.004, 0, 0, b); r.rotation.y = Math.PI / 2; const dk = std({ color: 0x1a1c1e, roughness: .45, metalness: .3 }), al = std({ color: 0xa9adaf, metalness: .8, roughness: .35 }); box(.15, .24, .036, dk, 0, 0, 0, r); plane(.13, .1, std({ color: 0x2c2f31, roughness: .2 }), 0, .045, .0185, r); b.userData.reels = [-.033, .033].map((x) => { const q = group(x, .045, .02, r); cyl(.026, .026, .004, std({ color: 0x3a2014, roughness: .4 }), 0, 0, 0, q, 22).rotation.x = Math.PI / 2; cyl(.01, .01, .006, al, 0, 0, .001, q, 6).rotation.x = Math.PI / 2; for (let i = 0; i < 3; i++) box(.004, .012, .003, al, Math.cos(i * 2.1) * .014, Math.sin(i * 2.1) * .014, .003, q).rotation.z = i * 2.1; return q; }); for (let i = 0; i < 4; i++) box(.024, .016, .012, i === 1 ? std({ color: 0xa8291c, roughness: .4 }) : al, -.045 + i * .03, -.035, .02, r); for (let i = 0; i < 5; i++) box(.1, .004, .003, al, 0, -.065 - i * .011, .019, r);
  W.books = L; bs.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); return L;
}
const catArt = () => T.canvas(420, 540, (x) => { x.fillStyle = '#e6dcc0'; x.fillRect(0, 0, 420, 540); x.save(); x.translate(18, 26); x.drawImage(chalk(380, 480, (y) => { y.scale(7.6, 7.6); y.lineWidth /= 7.6; y.stroke(new Path2D('M10 24C8 16 9 10 11 5l8 6c4-1 7-1 11 0l8-6c2 6 3 12 1 19-3 9-26 9-29 0M18 18h.5M31 18h.5M23 23l2 2 2-2M21 11v5M25 10v6M29 11v5M14 30c-6 6-7 16-6 26h34c3-10 1-20-5-26M16 40l6 2M15 46l6 2M36 40l-6 2M37 46l-6 2M42 54c8 0 8-10 3-12')); }, { line: 7, color: '#2b3f74', scale: 1 }), 0, 0); x.restore(); });
/** 抽書。each：這一關抽到特別的書要做什麼，沒寫就用預設 */
export function pullBooks({ W, hands, ui, tween, later, when, moved, each = {} }) {
  const cat = { id: 'catart', name: '書裡夾的畫', still: true, object: new THREE.Object3D() }; cat.object.userData.canvas = catArt();
  const pull = (b, back = 1.1) => { if (b.userData.busy) return; b.userData.busy = true; sfx.slide(); const h = b.userData.home; tween(520, (t) => { b.position.z = h.z + .12 * t; b.rotation.x = .16 * t; }); later(back, () => { sfx.tap(); tween(420, (t) => { b.position.z = h.z + .12 * (1 - t); b.rotation.x = .16 * (1 - t); if (t === 1) b.userData.busy = false; }); }); };
  for (const b of W.books) { const id = b.userData.id, tap = () => { moved?.(); if (each[id]) return each[id](b); if (id === 'moon') { sfx.rattle(); tween(300, (t) => { b.position.z = b.userData.home.z + Math.sin(t * Math.PI * 3) * .008; }); return ui.say(ME.strap, 'me'); } pull(b); if (id === 'cat') later(.7, () => { sfx.paper(); ui.note(cat); ui.read(cat); }); };
    const p = new THREE.Mesh(new THREE.BoxGeometry(.09, .32, .26), new THREE.MeshBasicMaterial({ visible: false })); b.add(p); hands.thing({ object: b, name: 'book-' + id, hits: [p], bias: .1, when, tap, start: tap, drag() {} }); }
  return { pull, V };
}
