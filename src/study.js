// 第一關「書房」：場景、道具和位置都在這裡。規則在 puzzle.js，操作在 hands.js。
// 座標單位是公尺，玩家從 (0, 1.5, .95) 面向 -z 開始。重點只放前、左、右三面，給三面牆投影用。
// 布局跟著劇情走：昨晚的事從書桌開始，經過椅子、地毯，到正面右側的門。只有這條線是亂的。
import * as THREE from 'three';
import * as T from './textures.js';

export const ROOM = { x: 1.9, front: -2.4, back: 1.4, h: 2.7 };
export const EYE = new THREE.Vector3(0, 1.5, .95);
export const COUNTS = { moon: 2, star: 9, tree: 4, bird: 6 };
export const ORDER = ['moon', 'star', 'tree', 'bird'];      // 紙上顯影的順序
export const CODE = ORDER.map((k) => COUNTS[k]);             // 2 9 4 6。擦掉假的月亮就是 1946
export const LAMP = { right: [-.72, .76, -2.2], wrong: [-.2, .76, -2.2] };   // 檯燈：照片裡的位置、現在的位置

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const std = (o) => new THREE.MeshStandardMaterial(o);

/** scene 是書房自己的群組，stage 是整個場景（拍照要用） */
export function buildStudy(scene, { mobile, stage = scene }) {
  const W = {};
  const solid = (o, p, x = 0, y = 0, z = 0) => { o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; p.add(o); return o; };
  const box = (w, h, d, m, x, y, z, p = scene) => solid(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m), p, x, y, z);
  const lathe = (pts, m, p, seg = 32) => solid(new THREE.Mesh(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg), m), p);
  const cyl = (a, b, h, m, x, y, z, p, seg = 20) => solid(new THREE.Mesh(new THREE.CylinderGeometry(a, b, h, seg), m), p, x, y, z);
  const ball = (r, m, x, y, z, p) => solid(new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), m), p, x, y, z);
  const tube = (pts, r, m, p, n = 24) => solid(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((a) => V(...a))), n, r, 10), m), p);
  const caps = (r, l, m, x, y, z, rx, rz, p) => { const o = solid(new THREE.Mesh(new THREE.CapsuleGeometry(r, l, 6, 14), m), p, x, y, z); o.rotation.set(rx, 0, rz); return o; };
  const plane = (w, h, m, x, y, z, p = scene) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); o.position.set(x, y, z); o.receiveShadow = true; p.add(o); return o; };
  const group = (x, y, z, p = scene) => { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); return g; };
  const decal = (c, w, h, x, y, z, p = scene) => { const o = plane(w, h, std({ map: T.tex(c), transparent: true, depthWrite: false, roughness: .9, polygonOffset: true, polygonOffsetFactor: -2 }), x, y, z, p); o.rotation.x = -Math.PI / 2; return o; };

  const woodMat = (base, up, rough = .5) => { const c = T.wood(base), a = T.tex(c), b = T.tex(c, 1, 1, false); if (up) for (const t of [a, b]) { t.center.set(.5, .5); t.rotation = Math.PI / 2; } return std({ map: a, bumpMap: b, bumpScale: .6, roughness: rough }); };
  const woodM = woodMat('#4a2d18'), darkM = woodMat('#2e1a0e', false, .55), chairM = woodMat('#5a3418', false, .42), stileM = woodMat('#5b3a20', true), railM = woodMat('#5b3a20'), panelM = woodMat('#5f4026', true, .5);
  const brass = std({ color: 0xb98a3e, metalness: 1, roughness: .32 }), porc = std({ color: 0xe9e3d3, roughness: .2 }), black = std({ color: 0x0d0c0c, roughness: .22, metalness: .1 }), cream = std({ color: 0xe0d8c2, roughness: .5 }), tea = std({ color: 0x3a1a08, roughness: .1 });

  // ── 房間外殼 ──
  const fl = T.planks(), floor = plane(3.8, 3.8, std({ map: T.tex(fl), bumpMap: T.tex(fl, 1, 1, false), bumpScale: 1.6, roughness: .62 }), 0, 0, -.5); floor.rotation.x = -Math.PI / 2;
  const ceil = plane(3.8, 3.8, std({ color: 0x4d463b, roughness: 1 }), 0, ROOM.h, -.5); ceil.rotation.x = Math.PI / 2;
  const wp = T.wallpaper(), gr = T.grime();
  const paperWall = (g, w, h, x, y) => {
    const m = plane(w, h, std({ map: T.tex(wp, w / .62, h / .62), roughness: .92 }), x, y, 0, g); m.material.map.offset.set((x - w / 2) / .62, (y - h / 2) / .62);
    const s = plane(w, h, new THREE.MeshBasicMaterial({ map: T.tex(gr, 1, h / ROOM.h), blending: THREE.MultiplyBlending, premultipliedAlpha: true, transparent: true, depthWrite: false }), x, y, .002, g); s.material.map.offset.y = (y - h / 2) / ROOM.h; s.receiveShadow = false;
  };
  const wall = (w, x, z, ry, off = 0) => {
    const g = group(x, 0, z); g.rotation.y = ry; paperWall(g, w, ROOM.h, off, ROOM.h / 2);
    box(w, .82, .03, darkM, off, .41, .015, g); box(w, .05, .06, darkM, off, .84, .03, g); box(w, .13, .05, darkM, off, .065, .035, g); box(w, .09, .09, darkM, off, ROOM.h - .045, .045, g);
    const n = Math.max(1, Math.round(w / .48)); if (w > .4) for (let i = 0; i < n; i++) box(w / n - .12, .5, .015, woodM, off - w / 2 + (i + .5) * w / n, .46, .035, g).castShadow = false;
    return g;
  };
  const D = { x0: .72, x1: 1.66, h: 2.06 };                                       // 門洞
  wall(D.x0 - .06 + ROOM.x, 0, ROOM.front, 0, (D.x0 - .06 - ROOM.x) / 2); wall(ROOM.x - D.x1 - .06, 0, ROOM.front, 0, (ROOM.x + D.x1 + .06) / 2);
  { const g = group(0, 0, ROOM.front); paperWall(g, D.x1 - D.x0 + .12, .2, (D.x0 + D.x1) / 2, ROOM.h - .1); box(D.x1 - D.x0 + .2, .09, .09, darkM, (D.x0 + D.x1) / 2, ROOM.h - .045, .045, g); }
  W.leftWall = wall(3.8, -ROOM.x, -.5, Math.PI / 2); W.makeWall = wall; W.paperWall = paperWall; wall(3.8, ROOM.x, -.5, -Math.PI / 2); wall(3.8, 0, ROOM.back, Math.PI);

  // ── 書桌：昨晚的起點 ──
  const desk = group(-.55, 0, -2.02);
  box(1.5, .045, .68, woodM, 0, .7375, 0, desk);
  for (const s of [-1, 1]) { box(.4, .66, .6, woodM, s * .53, .385, 0, desk); for (let i = 0; i < 3; i++) { box(.34, .19, .015, darkM, s * .53, .17 + i * .21, .305, desk); ball(.016, brass, s * .53, .17 + i * .21, .325, desk); } }
  box(.66, .02, .6, woodM, 0, .575, -.01, desk); box(.66, .15, .02, darkM, 0, .645, -.29, desk);
  const drawer = W.drawer = group(0, .645, 0, desk);
  box(.64, .125, .02, darkM, 0, 0, .31, drawer); box(.6, .012, .5, woodM, 0, -.05, .05, drawer); for (const s of [-1, 1]) box(.012, .09, .5, woodM, s * .3, -.01, .05, drawer);
  const handle = solid(new THREE.Mesh(new THREE.TorusGeometry(.05, .008, 10, 24, Math.PI), brass), drawer, 0, .008, .322); handle.rotation.x = Math.PI / 2 + .5;
  W.dust2 = decal(T.deskDust(), 1.46, .66, -.55, .7612, -2.02);
  const mark = decal(T.ringMark(), .21, .21, LAMP.right[0], .7616, LAMP.right[2]); mark.renderOrder = 1; W.ringMark = mark;

  // ── 火焰 ──
  const flameT = T.tex(T.flame()), glowT = T.tex(T.glow());
  const makeFlame = (p, y, s) => {
    const g = group(0, y, 0, p), f = new THREE.Sprite(new THREE.SpriteMaterial({ map: flameT, depthWrite: false, blending: THREE.AdditiveBlending })), h = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .55 }));
    f.scale.set(s * .5, s, 1); f.center.set(.5, .06); h.scale.setScalar(s * 6); h.position.y = s * .4; g.add(f, h); g.userData = { f, h, s }; return g;
  };

  // ── 檯燈：光跟著燈走，影子也跟著走 ──
  const lamp = W.lamp = group(...LAMP.wrong);
  lathe([[0, 0], [.075, 0], [.078, .01], [.05, .022], [.014, .03], [.011, .05]], brass, lamp); tube([[0, .04, 0], [.01, .2, -.02], [.02, .36, -.03], [0, .43, 0], [-.03, .43, .03]], .008, brass, lamp, 30);
  const shade = group(-.03, .33, .03, lamp); lathe([[.012, .105], [.03, .1], [.07, .075], [.1, .03], [.112, 0]], new THREE.MeshPhysicalMaterial({ color: 0x1d4a36, roughness: .18, clearcoat: 1, side: THREE.DoubleSide }), shade);
  W.bulb = new THREE.Mesh(new THREE.SphereGeometry(.026, 20, 14), new THREE.MeshBasicMaterial({ color: 0xffe2ae })); W.bulb.position.set(-.03, .32, .03); lamp.add(W.bulb); lamp.traverse((m) => { m.castShadow = false; });
  W.lampLight = new THREE.PointLight(0xffae5c, 5.4, 9, 1.55); W.lampLight.position.set(0, .225, .03); lamp.add(W.lampLight); W.lampLight.castShadow = true;
  Object.assign(W.lampLight.shadow, { bias: -.002, normalBias: .012, radius: 3 }); W.lampLight.shadow.mapSize.setScalar(mobile ? 1024 : 2048); W.lampLight.shadow.camera.near = .05;

  // ── 畫家的木手模型：影子會指路 ──
  { const cols = [0x5b1f1a, 0x23392f, 0x6b5528, 0x2a2f45, 0x4a2418]; cols.forEach((c, i) => { box(.2 - .01 * i, .034, .15, std({ color: c, roughness: .7 }), -.945, .777 + i * .035, -2.03).rotation.y = .1 * i - .1; });
    const m = std({ color: 0xc59a62, roughness: .5 }), g = W.woodHand = group(-.93, .928, -2.03); g.scale.setScalar(1.12);
    cyl(.035, .042, .014, m, 0, .007, -.05, g, 24); caps(.016, .05, m, 0, .05, -.05, 0, 0, g); const pm = ball(.036, m, 0, .108, -.035, g); pm.scale.set(.5, 1, 1.05);
    caps(.0085, .032, m, 0, .128, .018, Math.PI / 2, 0, g); caps(.008, .03, m, 0, .129, .06, Math.PI / 2, 0, g); caps(.0072, .022, m, 0, .129, .096, Math.PI / 2, 0, g);
    for (let i = 0; i < 3; i++) { const y = .112 - i * .017; caps(.008, .02, m, 0, y, .012 - i * .003, Math.PI / 2, 0, g); caps(.0078, .012, m, 0, y - .009, .03 - i * .004, .3, 0, g); }
    caps(.009, .026, m, 0, .147, -.02, .55, 0, g); caps(.008, .018, m, 0, .168, -.002, .75, 0, g); }

  // ── 兩個茶杯：照片裡只有一個 ──
  W.cups = [[-.5, -1.82, .4], [-.27, -1.79, 2.2]].map(([x, z, a]) => {
    const g = group(x, .76, z), c = group(0, .012, 0, g); lathe([[0, .006], [.05, .006], [.072, .016], [.075, .019], [.05, .012], [0, .012]], porc, g); lathe([[0, 0], [.022, 0], [.024, .008], [.04, .03], [.045, .062], [.043, .062], [.037, .03], [.02, .012], [0, .012]], porc, c);
    const t = solid(new THREE.Mesh(new THREE.CircleGeometry(.041, 24), tea), c, 0, .048, 0); t.rotation.x = -Math.PI / 2; solid(new THREE.Mesh(new THREE.TorusGeometry(.016, .004, 8, 18), porc), c, .052, .034, 0);
    const b = solid(new THREE.Mesh(new THREE.TorusGeometry(.0452, .0016, 6, 40), std({ color: 0x274b8c, roughness: .3 })), c, 0, .057, 0); b.rotation.x = Math.PI / 2; g.rotation.y = a; return g;
  });

  // ── 老電話 ──
  { const g = W.phone = group(.03, .76, -1.89), s = new THREE.Shape(); s.moveTo(-.1, 0); s.lineTo(.1, 0); s.lineTo(.1, .025); s.quadraticCurveTo(.03, .05, -.03, .1); s.lineTo(-.085, .1); s.quadraticCurveTo(-.1, .05, -.1, 0);
    const e = new THREE.ExtrudeGeometry(s, { depth: .17, bevelEnabled: true, bevelSize: .01, bevelThickness: .01, bevelSegments: 5, curveSegments: 16 }); e.translate(0, .01, -.085); e.rotateY(-Math.PI / 2); solid(new THREE.Mesh(e, black), g);
    const d = group(0, .062, .045, g); d.rotation.x = .62; cyl(.058, .062, .012, black, 0, 0, 0, d, 40); cyl(.05, .05, .004, cream, 0, .008, 0, d, 40); const r = solid(new THREE.Mesh(new THREE.TorusGeometry(.042, .0085, 10, 40), black), d, 0, .011, 0); r.rotation.x = Math.PI / 2;
    for (let i = 0; i < 10; i++) cyl(.007, .007, .003, cream, Math.cos(.5 + i * .5) * .042, .019, Math.sin(.5 + i * .5) * .042, d, 14); cyl(.02, .02, .006, brass, 0, .013, 0, d, 24);
    const h = W.handset = group(0, .142, -.055, g); tube([[-.09, -.006, 0], [-.05, .02, 0], [0, .026, 0], [.05, .02, 0], [.09, -.006, 0]], .015, black, h); for (const x of [-.092, .092]) cyl(.03, .026, .03, black, x, -.014, 0, h, 24);
    g.rotation.y = -.28; }

  // ── 桌上和地上的紙 ──
  const lt = T.letter(), lm = std({ map: T.tex(lt), roughness: .95, side: THREE.DoubleSide }); W.mess = group(0, 0, 0);
  [[-.34, -1.95, .3], [-.14, -1.95, -.5], [-.68, -1.96, 1.2], [-.36, -2.24, .9], [.0, -2.24, .2]].forEach(([x, z, a], i) => { const o = plane(.15, .21, lm, x, .7626 + i * .0008, z, W.mess); o.rotation.set(-Math.PI / 2, 0, a); });
  [[-.95, -1.25, .6], [.5, -1.45, 1.1], [1.12, -1.7, .2]].forEach(([x, z, a]) => { const o = plane(.15, .21, lm, x, .014, z, W.mess), g = o.geometry = new THREE.PlaneGeometry(.15, .21, 4, 8), p = g.attributes.position; for (let k = 0; k < p.count; k++) p.setZ(k, p.getY(k) ** 2 * 1.6); g.computeVertexNormals(); o.rotation.set(-Math.PI / 2, 0, a); o.castShadow = true; });
  const ledger = W.ledger = group(-.27, .776, -2.13); box(.17, .03, .235, std({ color: 0x6e2219, roughness: .65 }), 0, 0, 0, ledger); box(.164, .022, .229, cream, .005, 0, 0, ledger); box(.12, .001, .05, brass, 0, .0156, .05, ledger); ledger.rotation.y = .7;

  // ── 椅子：往後倒 ──
  { const g = W.chair = group(-.42, 0, -1.02), c = W.chairBody = group(0, 0, 0, g);
    for (const [x, z] of [[-.19, -.18], [.19, -.18], [-.18, .18], [.18, .18]]) lathe([[.012, 0], [.018, .03], [.014, .08], [.021, .2], [.016, .3], [.022, .44]], chairM, c).position.set(x, 0, z);
    const s = new THREE.Shape(); s.moveTo(-.2, -.2); s.quadraticCurveTo(0, -.25, .2, -.2); s.quadraticCurveTo(.235, 0, .19, .2); s.lineTo(-.19, .2); s.quadraticCurveTo(-.235, 0, -.2, -.2); const e = new THREE.ExtrudeGeometry(s, { depth: .03, bevelEnabled: true, bevelSize: .012, bevelThickness: .012, bevelSegments: 4 }); e.rotateX(Math.PI / 2); solid(new THREE.Mesh(e, chairM), c, 0, .475, 0);
    for (const x of [-.18, .18]) tube([[x, .45, .18], [x * 1.02, .7, .2], [x * 1.05, .98, .27]], .017, chairM, c); for (let i = -2; i < 3; i++) tube([[i * .062, .47, .185], [i * .066, .7, .205], [i * .07, .94, .255]], .008, chairM, c, 16); tube([[-.23, .95, .255], [-.1, 1, .28], [0, 1.02, .285], [.1, 1, .28], [.23, .95, .255]], .03, chairM, c, 30);
    for (const [a, b, u, v] of [[-.19, -.18, .19, -.18], [-.19, -.18, -.18, .18], [.19, -.18, .18, .18]]) { const o = cyl(.009, .009, Math.hypot(u - a, v - b), chairM, (a + u) / 2, .17, (b + v) / 2, c, 10); o.rotation.order = 'YXZ'; o.rotation.set(0, -Math.atan2(v - b, u - a), Math.PI / 2); }
    const from = { p: V(0, .22, -.42), r: Math.PI / 2 - .13, g: V(-.42, 0, -1.02), y: -.3 }, to = { g: V(-.92, 0, -1.4), y: -.32 };
    W.setChair = (t) => { const k = Math.min(1, t * 1.25); c.rotation.x = from.r * (1 - k); c.position.copy(from.p).multiplyScalar(1 - k); c.position.y += Math.sin(k * Math.PI) * .05; g.position.lerpVectors(from.g, to.g, t); g.rotation.y = from.y + (to.y - from.y) * t; }; W.setChair(0); }

  // ── 地毯：往門的方向皺起來 ──
  const rg = new THREE.PlaneGeometry(1.9, 1.3, 90, 40); rg.rotateX(-Math.PI / 2); const rug = W.rug = solid(new THREE.Mesh(rg, std({ map: T.tex(T.rug()), roughness: .97, side: THREE.DoubleSide })), scene, .12, .008, -.82);
  const base = rg.attributes.position.array.slice();
  W.setRug = (k) => { const a = rg.attributes.position; for (let i = 0; i < a.count; i++) { const x = base[i * 3], z = base[i * 3 + 2], q = (c, s, w, h) => Math.exp(-((x - c + z * s) ** 2) / w) * h; a.setXYZ(i, x * (1 - .04 * k) + (x > .2 ? .06 * k : 0), k * (q(.42, -.3, .006, .06) + q(.62, -.36, .004, .045) + q(.2, -.24, .005, .03)) * (.6 + .4 * Math.sin(z * 5)), z - k * .05 * Math.max(0, x)); } a.needsUpdate = true; rg.computeVertexNormals(); W.rugFold = k; }; W.setRug(1);

  // ── 可以拿起來看的紙類 ──
  const doc = (c, w, h) => { const g = group(0, 0, 0), t = T.tex(c), m = solid(new THREE.Mesh(new THREE.PlaneGeometry(w, h, 6, 8), std({ map: t, roughness: .95, side: THREE.DoubleSide, transparent: true, alphaTest: .4, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .1 })), g); const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) / w * 3 + 1) * .003 + Math.cos(p.getY(i) / h * 4) * .003); m.geometry.computeVertexNormals(); g.userData = { canvas: c, tex: t, mat: m.material }; return g; };
  const pc = T.canvas(420, 594, (x, w, h) => T.drawPaper(x, w, h, ORDER, 0)); W.paper = doc(pc, .2, .283); W.setPaper = (p) => { T.drawPaper(pc.getContext('2d'), pc.width, pc.height, ORDER, p); W.paper.userData.tex.needsUpdate = true; };
  const phc = T.canvas(1024, 800, (x, w, h) => { x.fillStyle = '#d9cdb0'; x.fillRect(0, 0, w, h); }); W.photo = doc(phc, .23, .18); W.envelope = doc(T.envelope(), .22, .139);

  // ── 蠟燭、燭台、火柴 ──
  const holder = W.holder = group(.12, .76, -2.2); lathe([[0, 0], [.07, 0], [.075, .012], [.03, .025], [.014, .045], [.02, .07], [.012, .09], [.014, .11], [.034, .118], [.034, .124], [.019, .126], [.019, .14], [0, .14]], brass, holder);
  const candle = W.candle = group(0, 0, 0), wax = W.wax = std({ color: 0xe6d8b4, roughness: .55, emissive: 0x3a1c06, emissiveIntensity: 0 });
  lathe([[0, -.075], [.0165, -.075], [.0165, .055], [.019, .062], [.017, .072], [.009, .068], [0, .066]], wax, candle); for (const [a, l] of [[.4, .05], [2.3, .075], [4.2, .035]]) cyl(.0045, .003, l, wax, Math.cos(a) * .0165, .062 - l / 2, Math.sin(a) * .0165, candle, 8); cyl(.0015, .0015, .018, std({ color: 0x120c08 }), 0, .076, 0, candle, 6); candle.traverse((m) => { m.castShadow = false; }); candle.position.set(0, -5, 0);
  W.candleFlame = makeFlame(candle, .083, .06); W.candleFlame.visible = false; W.candleLight = new THREE.PointLight(0xffb060, 0, 5, 1.8); W.candleLight.position.y = .15; candle.add(W.candleLight);
  const mb = std({ map: T.tex(T.matchbox()), roughness: .8 }), ms = std({ map: T.tex(T.striker()), roughness: .95 }), matches = W.matches = group(0, 0, 0); solid(new THREE.Mesh(new THREE.BoxGeometry(.09, .022, .056), [ms, ms, mb, mb, ms, ms]), matches); matches.userData.canvas = mb.map.image; W.matchFlame = makeFlame(matches, .05, .04); W.matchFlame.visible = false;

  // ── 門邊的碎花瓶、鈕扣；照片裡的完整花瓶 ──
  const vm = std({ map: T.tex(T.vase()), roughness: .18, metalness: .05, side: THREE.DoubleSide }), prof = [[0, -.14], [.05, -.14], [.056, -.13], [.085, -.06], [.092, 0], [.076, .06], [.04, .1], [.034, .12], [.046, .14]];
  W.vase = group(.42, .24, -2.18); W.vase.scale.setScalar(1.7); lathe(prof, vm, W.vase, 40); W.vase.visible = false;
  { const g = W.shards = group(.4, .012, -1.92); for (let i = 0; i < 30; i++) { const a = T.rnd(6.28), h = T.rnd(.05, .13), r = T.rnd(.08, .13), e = new THREE.CylinderGeometry(r, r * .8, h, 8, 1, true, a, T.rnd(.5, 1.3)); e.translate(-Math.sin(a + .4) * r, 0, -Math.cos(a + .4) * r); const o = solid(new THREE.Mesh(e, vm), g), d = Math.sqrt(T.rnd()) * .3, b = T.rnd(6.28); o.position.set(Math.cos(b) * d, .018, Math.sin(b) * d * .8); o.rotation.set(T.rnd(3), T.rnd(6), T.rnd(1.3, 1.8)); }
    const b = lathe(prof.slice(0, 4), vm, g); b.scale.setScalar(1.7); b.position.set(-.05, .12, -.02); b.rotation.z = 1.25; W.shardHome = g.children.map((o) => o.position.clone()); }
  W.button = group(.62, .008, -1.72); { const m = std({ color: 0x2a1c12, roughness: .35 }); cyl(.019, .019, .006, m, 0, 0, 0, W.button, 24); const r = solid(new THREE.Mesh(new THREE.TorusGeometry(.0165, .003, 8, 28), m), W.button, 0, .003, 0); r.rotation.x = Math.PI / 2; for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) cyl(.0022, .0022, .0068, std({ color: 0xcbb489 }), x * .0045, .0004, z * .0045, W.button, 8); tube([[0, .004, 0], [.014, .006, .012], [.03, .001, .008], [.04, .001, .02]], .0011, std({ color: 0x8a7a5a }), W.button, 12); }
  W.bin = group(-1.55, 0, -2.12); lathe([[.09, 0], [.12, .28], [.126, .28], [.095, -.0]], std({ color: 0x4a5148, metalness: .6, roughness: .5, side: THREE.DoubleSide }), W.bin);

  // ── 畫、鐘、日曆 ──
  const pic = W.painting = group(-.55, 1.62, ROOM.front + .03), brushed = {}, pcv = T.painting(COUNTS, brushed);
  for (const [w, h, x, y] of [[1.22, .07, 0, .425], [1.22, .07, 0, -.425], [.07, .8, -.575, 0], [.07, .8, .575, 0]]) { box(w, h, .05, brass, x, y, .02, pic); box(w * (w > h ? .95 : .5), h * (h > w ? .97 : .5), .02, darkM, x, y, .045, pic); }
  plane(1.1, .78, std({ map: T.tex(pcv), bumpMap: T.tex(brushed.bump, 1, 1, false), bumpScale: .5, roughness: .62 }), 0, 0, .012, pic);
  // 桌鐘：昨晚摔到地上，停在 7:46。原點在鐘面中心，要湊近看也對著這裡
  const ck = W.clock = group(0, 0, 0); { const s = new THREE.Shape(); s.moveTo(-.085, -.105); s.lineTo(.085, -.105); s.lineTo(.085, .01); s.absarc(0, .01, .085, 0, Math.PI); const e = new THREE.ExtrudeGeometry(s, { depth: .055, bevelEnabled: true, bevelSize: .006, bevelThickness: .006, bevelSegments: 3, curveSegments: 24 }); e.translate(0, 0, -.06); solid(new THREE.Mesh(e, woodM), ck); box(.2, .018, .085, darkM, 0, -.112, -.03, ck); }
  /** desk：好好站在桌上；不然就躺在書桌前的地上 */
  W.setClock = (desk) => { W.clockUp = desk; ck.position.set(...(desk ? [-1.2, .888, -2.24] : [.02, .075, -1.56])); ck.rotation.set(desk ? 0 : -1.22, desk ? .3 : 0, desk ? 0 : .16); ck.userData.walls = desk ? [-.95, 1.05, -1.5] : [0, .38, -1.05]; };
  W.setClock(false);
  { solid(new THREE.Mesh(new THREE.TorusGeometry(.068, .007, 12, 40), brass), ck); const face = new THREE.Mesh(new THREE.CircleGeometry(.066, 40), std({ map: T.tex(T.clock()), roughness: .5 })); face.position.z = .004; ck.add(face); }
  const cal = W.calendar = group(.38, 1.58, ROOM.front + .02); plane(.27, .37, std({ map: T.tex(T.calendar()), roughness: .95 }), 0, 0, .012, cal); box(.27, .37, .012, cream, 0, 0, .004, cal);

  // ── 今天的晚報：開場拿在手上，放到桌上，電話才響 ──
  W.news = group(-1.17, .77, -1.99); { const nm = std({ map: T.tex(T.newspaper()), roughness: .95 }), sd = std({ color: 0xb9ae90, roughness: 1 }), o = solid(new THREE.Mesh(new THREE.BoxGeometry(.17, .014, .235), [sd, sd, nm, sd, sd, sd]), W.news); o.rotation.y = Math.PI / 2; }
  // ── 右牆後段：洗筆的水槽、畫架。不是線索，是畫家每天在用的東西 ──
  { const g = group(1.66, 0, .42), wet = std({ color: 0x31424a, roughness: .15 }); box(.42, .72, .5, woodM, 0, .36, 0, g); for (const z of [-.12, .12]) { box(.015, .56, .2, darkM, -.215, .36, z, g); ball(.012, brass, -.228, .42, z * .3, g); }
    for (const z of [-.25, .25]) box(.46, .14, .04, porc, 0, .79, z, g); for (const x of [-.21, .21]) box(.04, .14, .46, porc, x, .79, 0, g); box(.4, .02, .46, wet, 0, .75, 0, g); tube([[.22, 1.02, 0], [.1, 1.04, 0], [.04, 1.02, 0], [.03, .95, 0]], .011, brass, g, 16); for (const z of [-.07, .07]) cyl(.018, .018, .03, brass, .2, 1.0, z, g, 10);
    cyl(.035, .03, .09, cream, .17, .905, -.25, g, 18); for (const [x, z, r, c] of [[.16, -.26, .14, 0x2f5fae], [.18, -.24, -.12, 0x7a3a24], [.17, -.265, .02, 0xd8c79a]]) { const b = cyl(.004, .004, .2, woodM, x, 1.0, z, g, 6); b.rotation.x = r; const t = cyl(.007, .004, .03, std({ color: c, roughness: .8 }), x, 1.1, z + Math.sin(r) * .1, g, 8); t.rotation.x = r; } }
  { const g = group(1.4, 0, 1.05); g.rotation.y = -2.25; for (const s of [-1, 1]) { const l = box(.03, 1.7, .025, woodM, s * .19, .84, 0, g); l.rotation.set(-.12, 0, s * .1); } const b = box(.03, 1.6, .025, woodM, 0, .78, -.24, g); b.rotation.x = .16; box(.56, .03, .07, woodM, 0, .8, .05, g);
    const c = T.canvas(420, 330, (x, w, h) => { x.fillStyle = '#d6c8a4'; x.fillRect(0, 0, w, h); x.strokeStyle = 'rgba(40,34,28,.55)'; x.lineWidth = 3; x.lineCap = 'round'; for (const d of ['M0 236C110 200 210 222 420 190', 'M92 216v-34M92 108l-20 30h12l-20 26h58l-20-26h12zM300 202v-30M300 92l-20 32h12l-22 30h62l-22-30h12z', 'M196 84a30 30 0 1 1-.1 0']) x.stroke(new Path2D(d)); }), p = plane(.52, .41, std({ map: T.tex(c), roughness: .9 }), 0, 1.03, .062, g); p.rotation.x = -.12; const k = box(.54, .43, .02, darkM, 0, 1.03, .048, g); k.rotation.x = -.12; }

  // ── 密碼盒：在右牆的矮櫃上，離亂的那條線遠遠的 ──
  const cab = group(1.6, 0, -.45); cab.rotation.y = -Math.PI / 2; box(.62, .035, .5, woodM, 0, .8425, 0, cab); for (const x of [-.27, .27]) box(.02, .72, .44, woodM, x, .465, 0, cab); box(.54, .72, .02, darkM, 0, .465, -.21, cab); for (const y of [.115, .47]) box(.54, .02, .42, woodM, 0, y, 0, cab);
  // 門打得開。左邊那格放著一副皮手套：他昨天晚上戴的，指尖沾了藍色顏料
  W.cabDoors = [-1, 1].map((s) => { const d = group(s * .268, .47, .222, cab); box(.262, .7, .016, darkM, -s * .131, 0, 0, d); box(.19, .56, .008, woodM, -s * .131, 0, .01, d); ball(.013, brass, -s * .232, 0, .02, d); d.userData.stay = true; return d; });
  { const g = W.gloves = group(0, .485, .09, cab), sh = new THREE.Shape(), le = std({ color: 0x8a5a34, roughness: .5, emissive: 0x4a2a12, emissiveIntensity: .55 }), cu = std({ color: 0x5e3c20, roughness: .7, emissive: 0x2c180a, emissiveIntensity: .5 }), bl = std({ color: 0x2f6fd8, roughness: .5 }); sh.moveTo(-.036, -.085); sh.lineTo(-.044, 0); for (const [x, y] of [[-.033, .082], [-.011, .1], [.012, .096], [.034, .074]]) { sh.lineTo(x - .0115, .02); sh.lineTo(x - .0105, y - .01); sh.quadraticCurveTo(x, y + .008, x + .0105, y - .01); sh.lineTo(x + .0115, .02); } sh.lineTo(.047, -.012); sh.lineTo(.07, .022); sh.quadraticCurveTo(.084, .028, .083, .012); sh.lineTo(.056, -.042); sh.lineTo(.036, -.085); sh.closePath();
    const e = new THREE.ExtrudeGeometry(sh, { depth: .008, bevelEnabled: true, bevelSize: .0045, bevelThickness: .006, bevelSegments: 3, curveSegments: 8 }); W.glove = [-1, 1].map((s) => { const o = group(s * .075, .012, s * .02, g), m = solid(new THREE.Mesh(e, le), o); m.scale.x = -s; m.material.side = THREE.DoubleSide; box(.082, .034, .024, cu, 0, -.1, .004, o); if (s > 0) for (const [x, y, r] of [[.011, .088, .007], [-.012, .09, .005], [.02, .045, .008]]) { const p = new THREE.Mesh(new THREE.CircleGeometry(r, 12), bl); p.position.set(-x, y, .0162); o.add(p); } o.rotation.set(-Math.PI / 2, 0, s * .25); return o; }); g.userData.stay = true; }
  const chest = W.chest = group(1.56, .86, -.45); chest.userData.wide = .44; chest.rotation.y = -Math.PI / 2 + .12;
  box(.36, .16, .02, darkM, 0, .08, .11, chest); box(.36, .16, .02, darkM, 0, .08, -.11, chest); for (const s of [-1, 1]) { box(.02, .16, .2, darkM, s * .17, .08, 0, chest); box(.02, .165, .245, brass, s * .155, .083, 0, chest); } box(.34, .015, .2, darkM, 0, .008, 0, chest);
  const lid = W.lid = group(0, .16, -.12, chest); box(.37, .035, .245, darkM, 0, .018, .12, lid); for (const s of [-1, 1]) box(.022, .04, .25, brass, s * .155, .019, .12, lid);
  plane(.15, .057, std({ map: T.tex(T.framePlate()), metalness: .5, roughness: .45 }), 0, .127, .1215, chest); box(.21, .07, .012, brass, 0, .055, .122, chest);
  const dc = T.digits(); W.dials = [0, 1, 2, 3].map((i) => { const t = T.tex(dc, 1, 1.35 / 10), m = plane(.04, .054, std({ map: t, metalness: .25, roughness: .5, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .1 }), -.0735 + i * .049, .055, .129, chest); return { mesh: m, tex: t, value: 0, shown: 0 }; });
  W.showDial = (d) => { d.tex.offset.y = 1 - (d.shown + .5) / 10 - 1.35 / 20; }; W.dials.forEach(W.showDial);

  // ── 鑰匙和吊牌 ──
  const key = W.key = group(0, 0, 0); solid(new THREE.Mesh(new THREE.TorusGeometry(.02, .005, 10, 24), brass), key, 0, .055, 0); cyl(.0045, .0045, .085, brass, 0, -.006, 0, key, 10); box(.02, .009, .005, brass, .012, -.042, 0, key); box(.014, .009, .005, brass, .009, -.027, 0, key);
  { const c = T.keytag(), t = plane(.05, .075, std({ map: T.tex(c), side: THREE.DoubleSide, roughness: .9 }), .045, .03, .006, key); t.rotation.z = -.5; tube([[0, .072, 0], [.014, .078, .004], [.026, .062, .006]], .0012, cream, key, 10); key.userData.tag = c; }

  // ── 書櫃：最前面那本突出來的書，就是影子指的地方 ──
  const bs = W.bookcase = group(-ROOM.x + .17, 0, -.1); bs.rotation.y = Math.PI / 2; for (const s of [-1, 1]) box(.035, 2.05, .3, darkM, s * .55, 1.025, 0, bs); box(1.13, .035, .3, darkM, 0, 2.05, 0, bs); box(1.1, 2.05, .015, darkM, 0, 1.025, -.14, bs);
  const N = 130, books = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), std({ roughness: .8 }), N), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), C = new THREE.Color(); let n = 0;
  for (let r = 0; r < 5; r++) { const y = .08 + r * .39; box(1.08, .028, .28, darkM, 0, y, 0, bs); let x = -.52; while (x < (r === 3 ? .4 : .47) && n < N) { const w = T.rnd(.02, .05), h = T.rnd(.2, .31); if (T.rnd() < .07) { x += T.rnd(.05, .13); continue; } Q.setFromAxisAngle(V(0, 0, 1), T.rnd() < .1 ? .13 : 0); M.compose(V(x + w / 2, y + .014 + h / 2, T.rnd(-.01, .03)), Q, V(w - .002, h, .19)); books.setMatrixAt(n, M); books.setColorAt(n++, C.setHSL([.02, .07, .1, .3, .58][Math.floor(T.rnd(4.99))], T.rnd(.2, .5), T.rnd(.07, .19))); x += w; } }
  books.count = n; books.castShadow = books.receiveShadow = true; bs.add(books);
  const book = W.book = group(.485, 1.264 + .15, .045, bs), bm = std({ color: 0xd9c795, roughness: .6 }); box(.046, .3, .2, bm, 0, 0, 0, book); box(.036, .286, .194, cream, 0, 0, -.006, book); for (const y of [-.11, .11]) box(.048, .008, .012, brass, 0, y, .096, book); plane(.036, .036, std({ map: T.tex(T.canvas(64, 64, (x) => { x.fillStyle = '#5a2c0c'; x.translate(32, 34); T.GLYPH.star(x, 26); })), transparent: true, roughness: .7 }), 0, .03, .1012, book);

  // ── 門：往內開，貼著右牆 ──
  const frame = group(0, 0, ROOM.front); for (const x of [D.x0 - .03, D.x1 + .03]) { box(.1, D.h + .5, .1, darkM, x, (D.h + .5) / 2, .02, frame); box(.05, D.h + .5, .13, woodM, x, (D.h + .5) / 2, .02, frame); } box(D.x1 - D.x0, .07, .1, darkM, (D.x0 + D.x1) / 2, D.h + .035, .02, frame); box(D.x1 - D.x0 + .16, .08, .1, darkM, (D.x0 + D.x1) / 2, D.h + .48, .02, frame);
  box(D.x1 - D.x0, .03, .16, darkM, (D.x0 + D.x1) / 2, .012, -.02, frame); for (const x of [.32, .64]) box(.03, .36, .04, darkM, D.x0 + x, D.h + .26, .02, frame);
  W.transom = plane(D.x1 - D.x0, .37, new THREE.MeshStandardMaterial({ color: 0x5f7484, roughness: .35, emissive: 0x3d5a78, emissiveIntensity: .55 }), (D.x0 + D.x1) / 2, D.h + .255, .01, frame);
  const door = W.door = group(D.x1, .03, ROOM.front + .03), dw = .93, dh = D.h - .04, th = .042; W.doorOpen = 1.7;
  { const sx = .11, X = (a) => -a; box(sx, dh, th, stileM, X(sx / 2), dh / 2, 0, door); box(sx, dh, th, stileM, X(dw - sx / 2), dh / 2, 0, door); box(.1, dh, th * .96, stileM, X(dw / 2), dh / 2, 0, door);
    const rails = [[.1, .2], [.86, .16], [1.45, .1], [dh - .06, .12]]; for (const [y, h] of rails) box(dw - sx * 2, h, th * .98, railM, X(dw / 2), y, 0, door);
    const cells = [[.2, .78], [.94, 1.4], [1.5, dh - .12]], pw = (dw - sx * 2 - .1) / 2;
    for (const [a, b] of cells) for (const k of [0, 1]) { const cx = X(sx + pw / 2 + k * (pw + .1)), cy = (a + b) / 2, h = b - a; box(pw, h, .016, panelM, cx, cy, 0, door); const u = pw / 2 - .05, v = h / 2 - .05, sh = new THREE.Shape([new THREE.Vector2(-u, -v), new THREE.Vector2(u, -v), new THREE.Vector2(u, v), new THREE.Vector2(-u, v)]), e = new THREE.ExtrudeGeometry(sh, { depth: .001, bevelEnabled: true, bevelSize: .028, bevelThickness: .009, bevelSegments: 1 }); for (const f of [-1, 1]) { const o = solid(new THREE.Mesh(e, panelM), door, cx, cy, f * .008); if (f < 0) o.rotation.y = Math.PI; } }
    for (const y of [.25, 1.0, 1.75]) cyl(.011, .011, .09, brass, 0, y, .024, door, 12);
    for (const f of [-1, 1]) box(.055, .21, .006, brass, X(dw - .055), 1.0, f * (th / 2 + .003), door);
    const kn = W.knob = group(X(dw - .055), 1.045, 0, door); for (const f of [-1, 1]) { const s = cyl(.011, .011, .05, brass, 0, 0, f * .042, kn, 12); s.rotation.x = Math.PI / 2; const b = ball(.03, brass, 0, 0, f * .078, kn); b.scale.z = .8; box(.034, .005, .004, darkM, 0, 0, f * .1025, kn); }
    W.keyhole = new THREE.Mesh(new THREE.CircleGeometry(.008, 14), new THREE.MeshBasicMaterial({ color: 0x050302 })); W.keyhole.position.set(X(dw - .055), .945, th / 2 + .0075); door.add(W.keyhole); box(.006, .02, .001, black, X(dw - .055), .934, th / 2 + .007, door).castShadow = false; }
  door.rotation.y = W.doorOpen;

  // ── 門外：樓梯間、窗、對面的雜貨店 ──
  const before = new Set(scene.children);
  const L = { x0: -.35, x1: 2.75, z: -4.35 }, sw = T.stairwell(), tz = T.terrazzo(), swm = (w) => std({ map: T.tex(sw, w / 2.7, 1), roughness: .8 });
  { const lf = plane(L.x1 - L.x0, ROOM.front - L.z, std({ map: T.tex(tz, 3, 2), roughness: .35 }), (L.x0 + L.x1) / 2, -.002, (ROOM.front + L.z) / 2); lf.rotation.x = -Math.PI / 2; const lc = plane(L.x1 - L.x0, ROOM.front - L.z, std({ color: 0x55574e, roughness: 1 }), (L.x0 + L.x1) / 2, ROOM.h, (ROOM.front + L.z) / 2); lc.rotation.x = Math.PI / 2;
    const w = { x0: .78, x1: 1.72, y0: 1.02, y1: 2.28 }, seg = (a, b, y0, y1) => { const m = plane(b - a, y1 - y0, std({ map: T.tex(sw, (b - a) / 2.7, (y1 - y0) / ROOM.h), roughness: .8 }), (a + b) / 2, (y0 + y1) / 2, L.z); m.material.map.offset.set(a / 2.7, y0 / ROOM.h); };
    seg(L.x0, w.x0, 0, ROOM.h); seg(w.x1, L.x1, 0, ROOM.h); seg(w.x0, w.x1, 0, w.y0); seg(w.x0, w.x1, w.y1, ROOM.h);
    for (const [x, r] of [[L.x0, 1], [L.x1, -1]]) plane(ROOM.front - L.z, ROOM.h, swm(2), x, ROOM.h / 2, (ROOM.front + L.z) / 2).rotation.y = r * Math.PI / 2;
    const fm = std({ color: 0x39463f, roughness: .6 }), cx = (w.x0 + w.x1) / 2, cy = (w.y0 + w.y1) / 2; for (const x of [w.x0, cx, w.x1]) box(.045, w.y1 - w.y0 + .04, .07, fm, x, cy, L.z); for (const y of [w.y0, w.y0 + .82, w.y1]) box(w.x1 - w.x0 + .04, .045, .07, fm, cx, y, L.z); box(w.x1 - w.x0 + .2, .04, .16, std({ color: 0x8b8a7c, roughness: .8 }), cx, w.y0 - .03, L.z + .05); for (let i = 1; i < 8; i++) cyl(.006, .006, w.y1 - w.y0, black, w.x0 + i * (w.x1 - w.x0) / 8, cy, L.z - .06, scene, 8).castShadow = false;
    const st = [T.street(true), T.street(false)].map((c) => T.tex(c)), sm = new THREE.MeshBasicMaterial({ map: st[0] }); plane(2.1, 2.6, sm, 1.22, 1.5, L.z - 1.1).receiveShadow = false; W.setStreet = (man) => { sm.map = st[man ? 0 : 1]; };
    // 掛了電話，人影慢慢走出電話亭，離開燈光就看不見了
    const wt = T.tex(T.figure()), wk = plane(90 / 768 * 2.1, 230 / 960 * 2.6, new THREE.MeshBasicMaterial({ map: wt, transparent: true, depthWrite: false, opacity: .5 }), 0, 0, L.z - 1.098); wk.visible = false; wk.receiveShadow = false; wk.renderOrder = 1; W.walker = wk; W.leaveBooth = (tween) => { W.setStreet(false); wk.visible = true; const at = (u, v) => [1.22 - 1.05 + u / 768 * 2.1, 1.5 + 1.3 - v / 960 * 2.6]; tween(8600, (t) => { const a = Math.min(1, t / .5), b = Math.max(0, (t - .42) / .58), k = 1 + b * .75, u = 606 - 196 * a - 60 * b, v = 676 + 40 * a + 250 * b + Math.abs(Math.sin(t * 34)) * 3 * k, [x, y] = at(u, v); wk.position.x = x; wk.position.y = y; wk.scale.setScalar(k); wk.material.opacity = .5 + .35 * Math.min(1, t * 5); if (t === 1) { wk.visible = false; wk.scale.setScalar(1); } }, (t) => t); };
    const step = std({ map: T.tex(tz), roughness: .5 }), iron = std({ color: 0x2c3a34, metalness: .5, roughness: .5 }), hr = std({ color: 0x5a2f1a, roughness: .4 });
    for (let i = 0; i < 7; i++) box(.28, .17 * (i + 1), .85, step, .32 - i * .27 + .1, .085 * (i + 1), L.z + .45);             // 往樓上
    const rail = (pts) => { tube(pts, .022, hr, scene, 20); }; rail([[.6, .95, L.z + .9], [.3, 1.12, L.z + .9], [-.3, 1.52, L.z + .9]]); for (let i = 0; i < 5; i++) cyl(.009, .009, .86, iron, .58 - i * .2, .52 + i * .12, L.z + .9, scene, 8);
    rail([[1.98, .95, L.z + .9], [2.35, .95, L.z + .9], [2.75, .7, L.z + .9]]); for (let i = 0; i < 5; i++) cyl(.009, .009, .9, iron, 2.0 + i * .17, .47, L.z + .9, scene, 8); cyl(.03, .035, 1.05, hr, 1.96, .52, L.z + .9, scene, 14); ball(.045, hr, 1.96, 1.07, L.z + .9, scene); cyl(.03, .035, 1.05, hr, .62, .52, L.z + .9, scene, 14); ball(.045, hr, .62, 1.07, L.z + .9, scene); }
  // 花瓶的水，灑在門邊
  { const s = new THREE.Shape(); for (let i = 0; i <= 26; i++) { const a = i / 26 * Math.PI * 2, r = 1 + Math.sin(a * 3 + 1) * .14 + Math.sin(a * 5) * .09; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r * .24, Math.sin(a) * r * .15); } const p = W.puddle = group(.98, .007, -1.86); const o = new THREE.Mesh(new THREE.ShapeGeometry(s, 6), new THREE.MeshStandardMaterial({ color: 0x20140c, roughness: .04, metalness: .25, transparent: true, opacity: .62, depthWrite: false })); o.rotation.x = -Math.PI / 2; o.receiveShadow = true; o.renderOrder = 1; p.add(o); for (const [x, z, r] of [[.3, .1, .035], [-.28, .14, .025], [.18, .2, .02]]) { const q = new THREE.Mesh(new THREE.CircleGeometry(r, 14), o.material); q.rotation.x = -Math.PI / 2; q.position.set(x, 0, z); p.add(q); } }
  // 轉盤上的小鎖：只能接，不能打
  { const d = group(0, .062, .045, W.phone); d.rotation.x = .62; const k = group(.03, .021, .026, d); box(.024, .009, .02, brass, 0, 0, 0, k); const a = new THREE.Mesh(new THREE.TorusGeometry(.0075, .0018, 6, 14, Math.PI), stileM); a.rotation.x = -Math.PI / 2; a.position.z = -.01; k.add(a); box(.002, .001, .006, black, 0, .005, 0, k); }
  W.landing = group(0, 0, 0); for (const o of [...scene.children]) if (!before.has(o) && o !== W.landing) W.landing.add(o);     // 第二關會換成走得出去的樓梯間
  W.kit = { solid, box, lathe, cyl, ball, tube, caps, plane, group, decal, std, makeFlame, woodMat, sw, tz, fl, street: W.landing.children.find((o) => o.material?.isMeshBasicMaterial), m: { woodM, darkM, chairM, stileM, railM, panelM, brass, porc, black, cream, tea } };
  W.moon = new THREE.SpotLight(0x8fb4e6, 26, 9, .62, .55, 1.5); W.moon.position.set(1.5, 2.55, -5.6); W.moon.target.position.set(.95, 0, -1.7); scene.add(W.moon, W.moon.target); W.moon.castShadow = true; W.moon.shadow.mapSize.setScalar(1024); Object.assign(W.moon.shadow, { bias: -.0006, normalBias: .02, radius: 4 }); W.moon.shadow.camera.near = .4;
  W.hallLight = new THREE.PointLight(0x9cc0e0, 2.1, 4.2, 1.6); W.hallLight.position.set(1.5, 2.2, -3.5); scene.add(W.hallLight);

  // ── 光 ──
  W.hemi = new THREE.HemisphereLight(0x6b7684, 0x3c2716, .85); scene.add(W.hemi); W.fill = new THREE.PointLight(0xd9995c, 2.2, 7, 1.4); W.fill.position.set(0, 2.1, .1); scene.add(W.fill); W.near = new THREE.PointLight(0xffc78a, 0, 2.2, 1.6); scene.add(W.near);
  const dp = new Float32Array(180 * 3); for (let i = 0; i < 180; i++) dp.set([T.rnd(-1.8, 1.8), T.rnd(.2, 2.5), T.rnd(-2.3, .8)], i * 3);
  const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(dp, 3)); W.dust = new THREE.Points(dg, new THREE.PointsMaterial({ size: .006, color: 0xffcf90, transparent: true, opacity: .35, depthWrite: false })); scene.add(W.dust);

  // ── 給手和腳用的資料：可以放東西的平面、走不過去的東西 ──
  W.tops = [[-1.3, .2, -2.36, -1.68, .76], [1.36, 1.84, -.76, -.14, .86]].map(([x0, x1, z0, z1, y]) => ({ x0, x1, z0, z1, y }));
  W.solids = [[-1.3, .2, -2.4, -1.68], [-1.9, -1.58, -.68, .48], [1.34, 1.9, -.78, -.12], [1.55, 1.9, -2.4, -1.45], [1.4, 1.9, .14, .7], [1.12, 1.9, .84, 1.4]];

  /** 照片：把房間擺成「對」的樣子，真的拍一張。所以照片永遠跟場景一致 */
  W.takePhoto = (renderer) => {
    const show = [[W.cups[1], false], [W.mess, false], [W.shards, false], [W.button, false], [W.vase, true], [W.photo, false], [W.envelope, false], [W.dust, false], [W.ringMark, false], [W.candle, false], [W.matches, false], [W.key, false], [W.paper, false], [W.news, false]], was = show.map(([o]) => o.visible), dz = drawer.position.z, dr = door.rotation.y, lp = ledger.position.clone(), lr = ledger.rotation.y, up = W.clockUp;
    show.forEach(([o, v]) => { o.visible = v; }); lamp.position.set(...LAMP.right); W.setChair(1); W.setRug(0); W.setClock(true); drawer.position.z = 0; door.rotation.y = 0; ledger.position.set(-.52, .776, -2.08); ledger.rotation.y = .06; W.hemi.intensity = 2.2; W.fill.intensity = 5;
    const cam = new THREE.PerspectiveCamera(64, 1.28, .05, 20); cam.position.set(.12, 1.52, 1.25); cam.lookAt(-.25, 1.08, -2.4); cam.updateMatrixWorld();
    const size = renderer.getSize(new THREE.Vector2()), pr = renderer.getPixelRatio(), auto = renderer.shadowMap.autoUpdate; renderer.setPixelRatio(1); renderer.setSize(1024, 800, false); renderer.shadowMap.autoUpdate = true; renderer.setScissorTest(false); renderer.setViewport(0, 0, 1024, 800); renderer.render(stage, cam);
    const x = phc.getContext('2d'); x.filter = 'none'; x.fillStyle = '#ddd2b8'; x.fillRect(0, 0, 1024, 800); x.drawImage(renderer.domElement, 0, 0, 1024, 800, 36, 32, 952, 736);
    const im = x.getImageData(36, 32, 952, 736), d = im.data; for (let i = 0; i < d.length; i += 4) { let v = (d[i] * .4 + d[i + 1] * .45 + d[i + 2] * .15) / 255; v = Math.min(1, v ** .62 * 1.06) * 228 + 14 + (Math.random() - .5) * 20; d[i] = v; d[i + 1] = v * .955; d[i + 2] = v * .86; } x.putImageData(im, 36, 32);
    const v = W.vase.getWorldPosition(V(0, 0, 0)).project(cam), vx = 36 + (v.x + 1) / 2 * 952, vy = 32 + (1 - v.y) / 2 * 736; x.save(); x.translate(vx - 4, vy - 2); x.fillStyle = 'rgba(22,16,10,.72)'; x.beginPath(); x.ellipse(0, -9.5, 7, 1.7, 0, 0, 7); x.fill(); x.fillRect(-3.6, -14.5, 7.2, 5); x.beginPath(); x.ellipse(0, -7, 2.8, 3.4, 0, 0, 7); x.fill(); x.beginPath(); x.ellipse(0, 5, 6.4, 9, 0, 0, 7); x.fill(); x.fillStyle = 'rgba(255,248,226,.95)'; x.beginPath(); x.arc(3.5, -2, 1.7, 0, 7); x.fill(); x.restore();   // 花瓶上的倒影：戴帽子、拿相機的人
    const spot = (x0, y0, z0) => { const q = V(x0, y0, z0).project(cam); return [36 + (q.x + 1) / 2 * 952, 32 + (1 - q.y) / 2 * 736]; }; W.photoSpots = { chair: spot(-.92, .75, -1.3), cup: spot(-.27, .86, -1.79), lamp: spot(-.74, 1.12, -2.17), book: spot(-.45, .8, -2.0), rug: spot(.12, .02, -.7), shards: spot(.42, .3, -2.18), clock: spot(-1.2, 1.02, -2.24) };
    W.photo.userData.tex.needsUpdate = true;
    show.forEach(([o], i) => { o.visible = was[i]; }); lamp.position.set(...LAMP.wrong); W.setChair(0); W.setRug(1); W.setClock(up); drawer.position.z = dz; door.rotation.y = dr; ledger.position.copy(lp); ledger.rotation.y = lr; W.hemi.intensity = .85; W.fill.intensity = 2.2;
    renderer.setPixelRatio(pr); renderer.setSize(size.x, size.y); renderer.shadowMap.autoUpdate = auto;
  };
  /** 擺對一樣，照片上就多一個紅筆勾 */
  W.tick = (id) => { const p = W.photoSpots?.[id]; if (!p) return; const x = phc.getContext('2d'); x.save(); x.translate(p[0], p[1]); x.strokeStyle = '#d8402c'; x.lineWidth = 11; x.lineCap = x.lineJoin = 'round'; x.globalAlpha = .92; x.beginPath(); x.moveTo(-24, 0); x.lineTo(-6, 20); x.lineTo(30, -28); x.stroke(); x.restore(); W.photo.userData.tex.needsUpdate = true; };
  /** 畫家擦掉以後看得到的那塊畫布 */
  W.canvas = pcv; W.canvasTex = pic.children.find((o) => o.material?.map?.image === pcv).material; W.canvasBump = brushed.bump;
  return W;
}
