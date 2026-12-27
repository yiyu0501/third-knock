// 第一關《恢復原狀》的規則：七幕、電話、昨晚的一秒鐘、結局。改關卡主要改這個檔案。
// 原則：線索用圖、數字、影子、聲音。台詞照日常講話，不解釋身分。
import * as THREE from 'three';
import { CODE, LAMP, ORDER } from './study.js';
import { SPOTS } from './textures.js';
import { chalk, loop } from './chalk.js';
import { sfx, voice } from './audio.js';
import { secs, ME } from './lang.js';
import { pullBooks } from './books.js';
import { peer, setupDoor } from './haunt.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), E = (x, y, z) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z));
export const HEAT_SECONDS = 3;

export function setupPuzzle({ W, scene, hands, ui, tween, later, focus, finish, body, look, views }) {
  const S = { t: 0, idle: 0, on: false, photo: false, chair: false, cup: false, book: false, rug: false, shards: false, clock: false, news: false, lamp: false, paper: false, dark: false, lit: false, seated: false, heat: 0, read: false, sawPainting: false, box: false, hasKey: false, closed: false, arrived: false, locked: false, over: false, button: false, visit: 0, shutN: 0, call: null, talking: false, lampOn: 1, done: 0 };
  const world = (o, v = V(0, 0, 0)) => (r) => { o.updateWorldMatrix(true, false); return r.copy(v).applyMatrix4(o.matrixWorld); }, up = new THREE.Quaternion();
  const proxy = (w, h, d, p, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ visible: false })); m.position.set(x, y, z); p.add(m); return m; };
  const mag = (id, item, o, v, r, off, when, quat) => hands.magnets.push({ id, item, at: world(o, v), r, off, when, quat });
  const moved = () => { S.idle = 0; };

  // ── 電話：會響、可以接；沒響的時候拿起來，他會催下一步 ──
  const talk = (lines, done) => { let t = .35; S.talking = true; for (const [who, text] of lines) { later(t, () => { ui.say(text, who); voice(who, text); }); t += secs(text); } later(t, () => { S.talking = false; done?.(); }); return t; };
  const ring = (lines, { done, max = 5 } = {}) => { S.call = { lines, done, max, n: 0, t: 0 }; };
  const lift = (on) => { const a = W.handset.position.y, b = on ? .26 : .142; tween(260, (t) => { W.handset.position.y = a + (b - a) * t; W.handset.rotation.z = (on ? t : 1 - t) * .5; }); (on ? sfx.lift : sfx.hang)(); };
  function answer() { if (S.news) { putNews(); return later(.42, answer); } if (S.talking) return; const c = S.call; S.call = null; moved(); lift(true); if (c) return talk(c.lines, () => { lift(false); c.done?.(true); }); talk([['man', nudge()]], () => { lift(false); S.idle = 99; }); }
  /** 催的話也是提示：說完會立刻用粉筆圈出下一樣東西 */
  const nudge = () => S.locked ? '…' : S.hasKey ? '…' : S.box ? 'What was that sound?' : S.read ? 'All done?' : S.lit && S.paper ? 'Are you burning something?' : S.dark ? (candle.where === 'drawer' ? "There's a candle in the drawer." : "Light it. It's not hard.") : !S.photo ? 'The photo. On the desk.' : !S.gloves && !S.asked ? (S.asked = true, 'The gloves. In the cabinet.') : !S.chair ? 'The chair.' : !S.cup ? 'One cup. Only one.' : !S.lamp ? "The lamp's on the wrong side." : !S.paper ? 'What shadow?' : 'The floor, too.';
  const phoneThing = hands.thing({ object: W.phone, name: 'phone', hits: [proxy(.26, .2, .24, W.phone, 0, .08, 0)], bias: .04, tap: answer, start: answer, drag() {} });

  // ── 昨晚的一秒鐘 ──
  const SIX = ['chair', 'cup', 'lamp', 'book', 'rug', 'shards', 'clock'];                 // 跟照片不一樣的七個地方
  const restored = (id) => { S[id] = true; S.done++; moved(); W.tick(id); ui.pocket(hands.items); const n = SIX.filter((k) => S[k]).length; later(.2, () => ui.steps(n, SIX.length)); if (n === SIX.length) praise(); };
  const praise = () => later(7, () => { if (S.hasKey || S.locked) return; if (S.call || S.talking) return praise(); ring([['man', 'Does it match the photo?'], ['man', 'Good.']]); });
  const memory = (id, sound, lines = []) => { if (S[id]) return; restored(id); later(.35, () => { ui.flash(); S.flash = 1; tween(1500, (t) => { S.flash = 1 - t; }, (t) => t); sound(); lines.forEach(([d, who, text]) => later(d, () => { ui.say(text, who, true); voice(who, text); })); }); };

  // ── 桌上的照片和信封 ──
  const lay = (it, x, y, z, a) => { it.object.position.set(x, y, z); it.object.rotation.set(-Math.PI / 2, 0, a); it.where = 'world'; it.rest = true; it.object.visible = true; };
  const photo = hands.item({ object: W.photo, id: 'photo', name: '照片', flat: true, r: .006, reach: .6, hits: [proxy(.26, .21, .03, W.photo)], onLift() { seen(photo); sfx.paper(); }, onTap() { read(photo); } }); lay(photo, -.74, .7655, -1.79, .16);
  const envelope = hands.item({ object: W.envelope, id: 'envelope', name: '信封', flat: true, r: .006, reach: .6, hits: [proxy(.24, .16, .03, W.envelope)], onLift() { seen(envelope); sfx.paper(); }, onTap() { read(envelope); } }); lay(envelope, -1.04, .7655, -1.8, -.12);
  function seen(o) { ui.note(o); if (o === photo && !S.photo) { S.photo = true; moved(); } }
  function read(o) { seen(o); sfx.paper(); if (o.parent) { o.parent = null; scene.attach(o.object); } hands.pocket(o); ui.pocket(hands.items); ui.read(o); }
  function keep(o) { if (o.parent) { o.parent = null; scene.attach(o.object); } hands.pocket(o); ui.pocket(hands.items); sfx.tap(); }

  // ── 椅子 ──
  const stand = () => { if (S.chair) return sfx.tap(); sfx.cloth(); tween(850, (t) => W.setChair(t)); later(.8, () => sfx.tap()); memory('chair', () => { later(1.3, sfx.chair); }, [[.1, 'old', 'Tomorrow I tell them everything!']]); W.solids.push([-1.16, -.68, -1.64, -1.18]); };
  hands.thing({ object: W.chair, name: 'chair', hits: [proxy(.5, .46, 1.05, W.chair, 0, .23, .1)], bias: -.1, when: () => !S.chair, tap: stand, start: stand, drag() {} });

  // ── 抽屜：微微開著，裡面有蠟燭和火柴 ──
  let grabZ = 0, from = 0, last = 0; const DZ = .42, planeZ = (p, y) => { const t = (y - p.ray.origin.y) / p.ray.direction.y; return t > 0 ? p.ray.origin.z + p.ray.direction.z * t : null; };
  W.drawer.position.z = .07; const drawerOpen = () => W.drawer.position.z > .2;
  hands.thing({ object: W.drawer, name: 'drawer', hits: [proxy(.68, .15, .05, W.drawer, 0, -.02, .33)], bias: .05,
    start(p) { grabZ = planeZ(p, .645) ?? 0; from = W.drawer.position.z; moved(); }, drag(p) { const z = planeZ(p, .645); if (z == null) return; const v = THREE.MathUtils.clamp(from + z - grabZ, 0, DZ); if (Math.abs(v - last) > .05) { sfx.slide(); last = v; } W.drawer.position.z = v; },
    tap() { const a = W.drawer.position.z, b = a > .2 ? 0 : DZ; sfx.slide(); moved(); tween(500, (t) => { W.drawer.position.z = a + (b - a) * t; }); } });
  const inDrawer = (it, x, y, z, q) => { W.drawer.attach(it.object); it.object.position.set(x, y, z); it.object.quaternion.copy(q); it.object.visible = true; it.parent = W.drawer; it.where = 'drawer'; it.when = () => it.where !== 'drawer' || drawerOpen(); }, outDrawer = (it) => { if (it.parent) { it.parent = null; scene.attach(it.object); } };

  const matches = hands.item({ object: W.matches, id: 'matches', name: '火柴', r: .011, upright: E(.9, 0, 0), lying: up, reach: .6, hits: [proxy(.12, .06, .09, W.matches)], onLift() { outDrawer(matches); ui.note(matches); sfx.rattle(); }, onTap() { outDrawer(matches); moved(); read(matches); }, onLand: sfx.tap, onMove(p, dt) { strike(matches.magnet?.id === 'wick', dt); } });
  const candle = hands.item({ object: W.candle, id: 'candle', name: '蠟燭', r: .075, upright: up, lying: up, reach: .7, hits: [proxy(.1, .22, .1, W.candle)],
    quick: true, onLift() { outDrawer(candle); S.seated = false; moved(); }, onTap: tapCandle,
    onRelease() { if (candle.magnet?.id === 'holder') { S.seated = true; hands.place(candle, V(.12, .975, -2.2), 'fixed'); W.candle.quaternion.identity(); sfx.tap(); return true; } },
    onLand() { const floor = W.candle.position.y < .5; if (floor) { W.candle.position.y = .02; W.candle.quaternion.copy(E(0, .5, Math.PI / 2)); if (S.lit) light(false); } sfx.tap(); }, onMove(p, dt) { strike(candle.magnet?.id === 'box', dt); } });
  function tapCandle() {
    moved(); if (S.busy) return;
    if (!S.seated) { outDrawer(candle); const a = W.candle.position.clone(), b = V(.12, .975, -2.2), q = W.candle.quaternion.clone(); candle.where = 'fixed'; W.candle.visible = true; S.busy = true; sfx.slide(); tween(620, (t) => { W.candle.position.lerpVectors(a, b, t); W.candle.position.y += Math.sin(t * Math.PI) * .22; W.candle.quaternion.slerpQuaternions(q, up, t); if (t === 1) { S.busy = false; S.seated = true; sfx.tap(); ui.pocket(hands.items); if (!S.lit && !S.own) { S.own = true; ui.pocket(hands.items); } } }); return; }
    if (!S.lit) { if (matches.where === 'drawer') { sfx.tap(); S.idle = 99; return; } S.busy = true; hands.place(matches, V(.26, 1.04, -2.02), 'fixed'); W.matches.quaternion.copy(E(.9, -.3, .2)); ui.pocket(hands.items); sfx.rattle(); const a = W.matches.position.clone(), b = V(.18, 1.075, -2.17); tween(480, (t) => { W.matches.position.lerpVectors(a, b, t); if (t === 1) { light(true); later(.9, () => { S.busy = false; hands.pocket(matches); ui.pocket(hands.items); }); } }); return; }
    if (S.paper && !S.read && paper.where !== 'hidden' && paper.held == null) { S.baking = true; hands.place(paper, V(.12, 1.2, -2.12), 'fixed'); W.paper.quaternion.copy(E(-.35, 0, 0)); ui.pocket(hands.items); ui.note(paper); sfx.paper(); }
  }
  // 點燭台也可以：口袋裡有蠟燭就插上去
  hands.thing({ object: W.holder, hits: [proxy(.17, .2, .17, W.holder, 0, .09, 0)], bias: -.06, tap: () => candle.where === 'drawer' ? (sfx.tap(), S.idle = 99) : tapCandle() });
  let st = 0; function strike(near, dt) { if (!near || S.lit) { if (!near) st = 0; return; } st += dt; if (st > .45) { light(true); st = 0; } }
  inDrawer(candle, -.12, -.026, .1, E(0, .35, Math.PI / 2)); hands.pocket(matches);
  mag('wick', matches, W.candle, V(0, .09, 0), .17, V(.055, .03, .03), () => !S.lit && candle.where !== 'pocket' && (candle.where !== 'drawer' || drawerOpen()), E(.9, -.3, .2)); mag('box', candle, W.matches, V(0, .05, 0), .15, V(0, .04, 0), () => !S.lit && matches.where === 'world', E(0, 0, .5));
  mag('holder', candle, W.holder, V(0, .2, 0), .2, V(0, .03, 0), () => true, up);
  function light(on) { S.lit = on; W.candleFlame.visible = on; moved(); if (on) { sfx.strike(); W.matchFlame.visible = true; later(.7, () => { W.matchFlame.visible = false; }); } W.wax.emissiveIntensity = on ? 1 : 0; source(); }
  /** 停電以後，會投影子的那盞主燈改掛在蠟燭上 */
  function source() { const c = S.dark && S.lit, l = W.lampLight; if (c && l.parent !== W.candle) { W.candle.add(l); l.position.set(0, .15, 0); } if (!c && l.parent !== W.lamp) { W.lamp.add(l); l.position.set(0, .225, .03); } }

  // ── 茶杯：照片裡只有一個。兩個都能拿，桌上剩一個就對 ──
  const onDesk = (p) => p.y > .7 && p.x < .25 && p.x > -1.35 && p.z < -1.6;
  const cups = W.cups.map((g, i) => { const q = g.quaternion.clone(), it = hands.item({ object: g, id: 'cup' + i, name: '茶杯', r: 0, upright: q, lying: q, where: 'world', rest: true, reach: .75, hits: [proxy(.17, .12, .17, g, 0, .05, 0)], onLift() { sfx.cup(); moved(); }, onTap() { sfx.cup(); const y = g.position.y; tween(260, (t) => { g.position.y = y + Math.sin(t * Math.PI) * .03; }); },
    onRelease() { if (it.magnet?.id === 'tray') { W.drawer.attach(g); g.position.set(.12 + i * .1, -.044, .08 - i * .12); g.quaternion.identity(); it.where = 'fixed'; it.when = () => false; sfx.cup(); cupGone(); return true; } },
    onLand(v) { if (g.position.y < .3 && v > 2) { shatter(g.position); it.where = 'hidden'; g.visible = false; sfx.smash(); } else sfx.cup(); if (!onDesk(g.position)) cupGone(); } });
    mag('tray', it, W.drawer, V(.1, .02, .12), .17, V(.06, .02, 0), drawerOpen, up); return it; });
  const cupGone = () => memory('cup', () => sfx.knock(), [[1.7, 'old', "It's open. Come in."]]);
  function shatter(at) { const m = new THREE.MeshStandardMaterial({ color: 0xe9e3d3, roughness: .2, side: THREE.DoubleSide }); for (let i = 0; i < 11; i++) { const r = .02 + (i % 4) * .009, g = new THREE.CylinderGeometry(r, r * .7, .02 + (i % 3) * .012, 5, 1, true, i, .9), o = new THREE.Mesh(g, m), a = i * 2.4, v = .1 + (i % 5) * .07, x = at.x, z = at.z; o.castShadow = true; scene.add(o); tween(420 + i * 18, (t) => { o.position.set(x + Math.cos(a) * v * t, .012 + Math.max(0, .5 * t * (1 - t)), z + Math.sin(a) * v * t); o.rotation.set(t * 5 + i, a, t * 4); }, (t) => t); } }

  // ── 桌上那塊沒灰塵的空白：用帳本蓋住 ──
  const ledger = hands.item({ object: W.ledger, id: 'ledger', name: '帳本', r: .016, upright: up, lying: E(0, .4, 0), where: 'world', rest: true, reach: .75, hits: [proxy(.19, .06, .26, W.ledger)], onLift: sfx.paper, onTap: sfx.tap, onLand: sfx.tap,
    onRelease() { if (ledger.magnet?.id === 'blank') { hands.place(ledger, V(-.52, .777, -2.08), 'fixed'); W.ledger.quaternion.copy(E(0, .06, 0)); sfx.tap(); memory('book', sfx.tear); return true; } } });
  hands.magnets.push({ id: 'blank', item: ledger, at: (r) => r.set(-.52, .78, -2.08), r: .11, off: V(0, .03, 0), quat: E(0, .06, 0) });

  // ── 地毯、碎花瓶、鈕扣：可以不收，遊戲會記住 ──
  const flatten = () => { if (S.rug) return; sfx.cloth(); tween(700, (t) => W.setRug(1 - t)); memory('rug', sfx.drag); }; hands.thing({ object: W.rug, name: 'rug', bias: -.05, when: () => !S.rug, tap: flatten, start: flatten, drag() {} });
  const sweep = () => { if (S.shards) return; sfx.shards(); const to = W.shards.worldToLocal(V(-1.55, .3, -2.12)); W.shards.children.forEach((o, i) => { const a = o.position.clone(), r = o.rotation.clone(); later(i * .018, () => tween(620, (t) => { o.position.lerpVectors(a, to, t); o.position.y += Math.sin(t * Math.PI) * .5; o.rotation.set(r.x + t * 5, r.y, r.z + t * 4); if (t === 1) o.visible = false; }, (t) => t)); }); if (button.where === 'world') { button.where = 'hidden'; W.button.visible = false; } memory('shards', () => { sfx.smash(); }); };
  hands.thing({ object: W.shards, name: 'shards', hits: [proxy(.75, .22, .55, W.shards, 0, .08, 0)], bias: -.1, when: () => !S.shards, tap: sweep, start: sweep, drag() {} });
  const button = hands.item({ object: W.button, id: 'button', name: '鈕扣', r: .006, upright: E(1.1, 0, 0), lying: up, where: 'world', rest: true, reach: .45, hits: [proxy(.09, .05, .09, W.button)], bias: .3, onLift() { S.button = true; }, onTap() { S.button = true; ui.note(button); keep(button); }, onLand: sfx.tap });

  // ── 檯燈：移回照片裡的位置，影子就會指向那本書 ──
  const lamp = hands.item({ object: W.lamp, id: 'lamp', name: '檯燈', r: 0, upright: up, lying: up, where: 'world', rest: true, reach: .95, when: () => true, hits: [proxy(.24, .46, .24, W.lamp, 0, .23, 0)], onLift() { sfx.tap(); moved(); }, onTap() { if (S.dark) return sfx.click(); sfx.click(); S.lampOn = S.lampOn ? 0 : 1; },
    onRelease() { if (lamp.magnet?.id === 'ring') { hands.place(lamp, V(...LAMP.right), 'fixed'); W.lamp.quaternion.identity(); sfx.tap(); if (!S.lamp) { restored('lamp'); if (!S.dark) later(.3, sfx.hum); } return true; } },
    onLand() { sfx.tap(); if (W.lamp.position.y < .5) { const a = W.lamp.position.clone(), b = V(...LAMP.wrong); tween(700, (t) => { W.lamp.position.lerpVectors(a, b, t); W.lamp.position.y += Math.sin(t * Math.PI) * .25; }); } } });
  hands.magnets.push({ id: 'ring', item: lamp, at: (r) => r.set(LAMP.right[0], .84, LAMP.right[2]), r: .15, off: V(0, -.07, 0), quat: up });

  // ── 影子指的那本書 → 白紙 → 停電 ──
  const pull = () => { if (S.paper) return sfx.tap(); S.paper = true; moved(); sfx.slide(); const b = W.book, z = b.position.z; tween(650, (t) => { b.position.z = z + .13 * t; b.rotation.x = .32 * t; }); later(.55, () => { const p = b.getWorldPosition(V(0, 0, 0)).add(V(.2, -.02, 0)); hands.place(paper, p); W.paper.quaternion.copy(E(-.4, Math.PI / 2, 0)); paper.vel.set(.55, .5, .05); sfx.paper(); }); if (!S.box) later(2.3, blackout); };
  hands.thing({ object: W.book, name: 'book', hits: [proxy(.09, .34, .26, W.book)], bias: .12, tap: pull, start: pull, drag() {} });
  function blackout() { if (S.dark || S.sputter) return; S.sputter = true; sfx.buzz(); later(1.25, trip); }
  function trip() { S.sputter = false; S.dark = true; sfx.power(); const h = W.hallLight.intensity; tween(200, (t) => { W.hallLight.intensity = h * (1 - .72 * t); }); W.bulb.material.color.set(0x2a2622); source(); later(2.6, () => ring([['man', 'Why did your light go out?']])); }

  // ── 白紙靠近燭火三秒 ──
  const paper = hands.item({ object: W.paper, id: 'paper', name: '白紙', flat: true, r: .008, reach: .62, where: 'hidden', hits: [proxy(.24, .32, .04, W.paper)], onLift() { sfx.paper(); moved(); ui.note(paper); }, onTap() { read(paper); }, onRelease() { if (S.read && !S.shown) { S.shown = true; read(paper); return true; } },
    onMove(p, dt) { bake(paper.magnet?.id === 'flame', dt); } });
  function bake(m, dt) {
    W.paper.userData.mat.emissiveIntensity = .1 + (m ? .26 : 0); if (S.read) return;
    const was = S.heat; S.heat = m ? Math.min(HEAT_SECONDS, S.heat + dt) : Math.max(0, S.heat - dt * .5);
    if (S.heat !== was) { if (Math.floor(S.heat) > Math.floor(was)) { sfx.tick(Math.floor(S.heat)); ui.tally(Math.floor(S.heat)); } if (m && Math.random() < dt * 7) sfx.sizzle(); if (Math.abs(S.heat - (S.drawn ?? 0)) > .05 || S.heat === HEAT_SECONDS) { S.drawn = S.heat; W.setPaper(S.heat / HEAT_SECONDS); } }
    if (S.heat >= HEAT_SECONDS) { S.read = true; moved(); ui.note(paper); if (S.baking) { S.baking = false; later(.7, () => { S.shown = true; read(paper); }); } }
  }
  mag('flame', paper, W.candle, V(0, .11, 0), .22, V(0, .14, .06), () => S.lit && candle.where !== 'pocket', E(-.45, 0, 0));

  // ── 油畫、鐘、日曆、密碼盒 ──
  const see = (o, d, dy, f) => () => { focus(o, d, dy); f?.(); };
  const lp = see(W.painting, 1.05, 0, () => { S.sawPainting = true; if (S.read) moved(); }), rings = { star: [], moon: [], tree: [], bird: [] }, ringTex = new THREE.CanvasTexture(chalk(96, 96, loop(48, 48, 40), { line: 5 })); ringTex.colorSpace = THREE.SRGBColorSpace;
  S.counts = () => ORDER.map((k) => rings[k].filter(Boolean).length);
  function circle(p) { if (!focus.on(W.painting)) return lp(); const q = W.painting.worldToLocal(p.h.point.clone()); let best = null; for (const k of ORDER) SPOTS[k].forEach(([u, v], i) => { const x = (u / 1024 - .5) * 1.1, y = (.5 - v / 720) * .78, d = Math.hypot(q.x - x, q.y - y); if (d < .075 && (!best || d < best.d)) best = { k, i, x, y, d }; }); if (!best) return; const { k, i, x, y } = best; moved();
    if (rings[k][i]) { W.painting.remove(rings[k][i]); rings[k][i] = null; sfx.cloth(); } else { const s = { star: .075, moon: .15, tree: .2, bird: .11 }[k], m = new THREE.Mesh(new THREE.PlaneGeometry(s, s), new THREE.MeshBasicMaterial({ map: ringTex, transparent: true, depthWrite: false, toneMapped: false })); m.position.set(x, y, .02); m.rotation.z = i * 1.3; W.painting.add(m); rings[k][i] = m; sfx.tick(rings[k].filter(Boolean).length - 1); } ui.order(S.counts()); }
  hands.thing({ object: W.painting, tap: circle, look: lp }); { const f = see(W.calendar, .62, 0, () => later(.8, () => ui.clue('cat'))); hands.thing({ object: W.calendar, tap: f, look: f }); }
  // 桌鐘：先湊近看停在幾點，再點一下就放回桌上
  const lk = see(W.clock, .36, 0, () => { moved(); later(.8, () => ui.clue('clock')); }), stood = () => { if (!focus.on(W.clock)) return lk(); if (S.clock) return sfx.tap(); focus(null); const a = W.clock.position.clone(), q = W.clock.quaternion.clone(); W.setClock(true); const b = W.clock.position.clone(), u = W.clock.quaternion.clone(); tween(800, (t) => { W.clock.position.lerpVectors(a, b, t); W.clock.position.y += Math.sin(t * Math.PI) * .16; W.clock.quaternion.slerpQuaternions(q, u, t); }); later(.8, () => sfx.tap()); memory('clock', () => { sfx.tick(0); later(.5, () => sfx.tick(0)); later(1, () => sfx.cup()); }); };
  hands.thing({ object: W.clock, name: 'clock', hits: [proxy(.24, .26, .12, W.clock, 0, -.01, 0)], bias: .1, tap: stood, look: lk });
  const readRules = () => { sfx.paper(); moved(); S.rules = true; ui.note(ui.rules); ui.read(ui.rules); }; hands.thing({ object: W.card, name: 'rules', tap: readRules, look: readRules });
  const lookUp = () => { moved(); if (S.hark) S.hark = 'seen'; if (!views.walls) focus(focus.on(W.hole.eye) ? null : W.hole.eye, .62); if (!W.hole.busy) peer(W, tween, later); later(1.4, () => ui.clue('hole')); }; hands.thing({ object: W.hole.object, name: 'hole', hits: [proxy(.42, .42, .06, W.hole.object)], noGlow: true, tap: lookUp, look: lookUp });
  const lc = see(W.chest, .56, .09); hands.thing({ object: W.chest, name: 'chest', bias: -.05, tap: lc, look: lc });
  W.dials.forEach((d) => {
    const turn = (n) => { if (S.box) return; moved(); d.value = (d.value + n + 10) % 10; const a = d.shown, b = a + n; sfx.click(); tween(160, (t) => { d.shown = a + (b - a) * t; W.showDial(d); if (t === 1) { d.shown = d.value; W.showDial(d); check(); } }); };
    let y0 = 0; hands.thing({ object: d.mesh, noGlow: true, bias: .06, when: () => !S.box && focus.on(W.chest), name: 'dial', hits: [proxy(.048, .1, .01, W.chest, d.mesh.position.x, .055, .134)], tap(p) { turn(d.mesh.worldToLocal(p.h.point.clone()).y > 0 ? 1 : -1); }, start(p) { y0 = p.ray.direction.y; }, drag(p) { const k = p.ray.direction.y - y0; if (Math.abs(k) > .055) { y0 = p.ray.direction.y; turn(k > 0 ? 1 : -1); } } });
  });
  function check() { if (S.box || !W.dials.every((d, i) => d.value === CODE[i])) return; S.box = true; moved(); sfx.unlock(); hands.place(key, V(0, 0, 0), 'fixed'); W.chest.updateWorldMatrix(true, false); W.key.position.copy(V(0, .15, -.02).applyMatrix4(W.chest.matrixWorld)); W.key.quaternion.copy(E(-.3, -Math.PI / 2 + .12, .9)); later(.35, () => { sfx.creak(); tween(1100, (t) => { W.lid.rotation.x = -1.75 * t; }); }); }

  // ── 門和鑰匙：別人是逃出去，這裡是把門鎖起來 ──
  const swing = (close) => { if (S.locked || S.swinging) return; S.swinging = true; moved(); if (!close) door.opened(); const a = W.door.rotation.y, b = close ? 0 : W.doorOpen; sfx.creak(); tween(1150, (t) => { W.door.rotation.y = a + (b - a) * t; W.hallLight.intensity = 2.1 - 1.75 * (close ? t : 1 - t); if (t === 1) { S.swinging = false; S.closed = close; if (close) sfx.shut(); } }, (t) => t * t * (3 - 2 * t)); if (close && !S.hasKey) later(1.8, () => { if (S.call || S.talking || !S.closed || S.hasKey) return; const say = ['Leave the door open.', 'I said, leave it open.', 'Why do you keep closing it?', '…Open the door.']; ring([['man', say[Math.min(S.shutN++, 3)]]]); }); };
  const knobTry = () => { sfx.rattle(); tween(300, (t) => { W.knob.rotation.z = Math.sin(t * Math.PI * 3) * .3; }); }, push = () => S.locked ? knobTry() : swing(!S.closed);
  hands.thing({ object: W.door, name: 'door', bias: -.03, tap: push, start: push, drag() {} });
  const key = hands.item({ object: W.key, id: 'key', name: '鑰匙', r: .008, upright: up, lying: E(-Math.PI / 2, 0, .6), reach: .55, bias: .2, hits: [proxy(.12, .16, .07, W.key, .01, .01, 0)], onLift() { sfx.rattle(); focus(null); got(); }, onTap() { focus(null); got(); keep(key); }, onLand: sfx.tap, onRelease() { if (key.magnet?.id === 'keyhole') { lock(); return true; } } });
  mag('keyhole', key, W.keyhole, V(0, 0, 0), .22, V(0, 0, .055), () => S.closed && !S.locked, E(Math.PI / 2, 0, 0));
  function got() { if (S.hasKey) return; S.hasKey = true; moved(); ui.note(key); later(2.2, () => { const go = () => { S.left = true; later(1.2, () => W.leaveBooth(tween)); later(12.5, () => { if (S.locked) return; sfx.slam(); later(3.2, () => { sfx.steps(10, .3, .95); later(9.6, () => { S.arrived = true; moved(); }); }); }); }; if (S.locked) return; ring(S.read ? [['man', 'All done?'], ['man', "Good. I'm coming over."]] : [['man', "…You've been here before."]], { done: go, max: 4 }); }); }

  const slit = new THREE.Mesh(new THREE.PlaneGeometry(.9, .026), new THREE.MeshBasicMaterial({ color: 0x9fc0e0, transparent: true, opacity: 0 })); slit.position.set(1.19, .042, -2.345); scene.add(slit); const feet = [-.12, .12].map((x) => { const f = new THREE.Mesh(new THREE.PlaneGeometry(.11, .03), new THREE.MeshBasicMaterial({ color: 0x040506 })); f.position.set(9, .042, -2.343); f.userData.x = x; scene.add(f); return f; });
  const door = setupDoor({ W, scene, S, feet, slit, tween, later, ui, hands, body, ring }); S.door = door;
  function lock() { S.locked = true; door.leave(); later(1.2, () => ui.broke('shut')); S.call = null; moved(); hands.place(key, world(W.keyhole)(V(0, 0, 0)).add(V(0, 0, .045)), 'fixed'); key.when = () => false; W.door.attach(W.key); const q = W.key.quaternion.clone(); later(.25, () => { sfx.unlock(); tween(450, (t) => W.key.quaternion.copy(q).multiply(E(0, t * Math.PI / 2, 0))); });
    let t = 2.2; if (!S.arrived) { if (!S.left) W.leaveBooth(tween); later(4.2, sfx.slam); later(7, () => sfx.steps(7, .34, .6)); t = 11.6; } S.arrived = true;
    later(t - .8, () => { feet.forEach((f) => { f.position.x = 1.19 + f.userData.x; }); }); later(t + 3, () => { sfx.knock(true); S.knocked = true; tween(1700, (k) => { W.door.position.z = -2.37 + (k > .66 && k < .8 ? .006 : 0); }, (k) => k); });
    later(t + 6.4, () => ring([['woman', "Dad? Finally. I've been calling since eight."], ['woman', "…You're not my father. Who is this?"], ['woman', 'The detective? But we said tomorrow.']], { done: end, max: 7 })); }
  function end() { if (S.over) return; S.over = true; hands.enabled = false; hands.cancel(); sfx.knob(); tween(1900, (t) => { W.knob.rotation.z = -t * 1.1 - Math.sin(t * 24) * .05; }, (t) => t); later(2.1, () => finish({ options: [S.button && button, S.read && paper, S.photo && photo].filter(Boolean), swept: { gloves: S.gloves, rug: S.rug, shards: S.shards, blank: S.book, clock: S.clock } })); }

  // ── 手套：電話裡叫你戴上。櫃子點一下打開，再點手套就戴起來；不戴也能過關 ──
  const openCab = (on) => { if (S.cabBusy) return; S.cabBusy = true; S.cab = on; moved(); sfx.creak(); const a = W.cabDoors[0].rotation.y, b = on ? -1.9 : 0; tween(700, (t) => { const r = a + (b - a) * t; W.cabDoors[0].rotation.y = r; W.cabDoors[1].rotation.y = -r; if (t === 1) S.cabBusy = false; }, (t) => t * t * (3 - 2 * t)); };
  W.cabDoors.forEach((d, i) => hands.thing({ object: d, name: 'cab' + i, bias: .04, hits: [proxy(.27, .7, .05, d, i ? -.131 : .131, 0, 0)], tap: () => openCab(!S.cab), look: () => openCab(!S.cab) }));
  const wear = () => { if (S.gloves || S.wearing) return; S.wearing = true; moved(); sfx.cloth(); const w = views.walls, eye = () => new THREE.Quaternion().setFromEuler(new THREE.Euler(w ? 0 : look.pitch, w ? views.base : look.yaw, 0, 'YXZ')), k = w ? 2 : 1, G = W.gloves, par = G.parent; const from = W.glove.map((o) => ({ p: o.getWorldPosition(V(0, 0, 0)), q: o.getWorldQuaternion(new THREE.Quaternion()) })); W.glove.forEach((o) => scene.add(o));
    const place = (a, down) => W.glove.forEach((o, i) => { const s = i ? 1 : -1, e = eye(), p = V(s * .115 * k, (-.05 - down * .42) * k, -.46 * k).applyQuaternion(e).add(look.pos), q = e.clone().multiply(E(-.25, 0, -s * .12)); o.position.lerpVectors(from[i].p, p, a); o.quaternion.slerpQuaternions(from[i].q, q, a); });
    tween(800, (t) => place(t, 0), (t) => t * t * (3 - 2 * t)); later(.8, () => tween(1500, () => place(1, 0), (t) => t)); later(1.2, sfx.cloth); later(1.7, sfx.cloth); later(2.3, () => tween(600, (t) => { place(1, t * t); if (t === 1) { W.glove.forEach((o) => { G.add(o); o.visible = false; }); S.gloves = true; S.wearing = false; ui.gloves(true); openCab(false); } }, (t) => t)); };
  hands.thing({ object: W.gloves, name: 'gloves', bias: .12, when: () => S.cab && !S.gloves && !S.wearing, hits: [proxy(.34, .12, .3, W.gloves, 0, .03, 0)], tap: wear, look: wear });

  // ── 書櫃：有幾本抽得動。有的空的，有的夾著東西 ──
  pullBooks({ W, hands, ui, tween, later, moved });
  // 花瓶的水還沒乾：他說是昨天弄亂的，可是水不會放一天
  { const p = W.puddle, hit = new THREE.Mesh(new THREE.BoxGeometry(.4, .03, .3), new THREE.MeshBasicMaterial({ visible: false })); p.add(hit); hands.thing({ object: p, name: 'water', noGlow: true, bias: -.02, hits: [hit], tap: () => { moved(); sfx.rub(); ui.say(ME.water, 'me'); later(.6, () => ui.clue('water')); } }); }

  // ── 天花板的洞：有人往下看，叫你回家。看不到人，只看得到帽簷和眼鏡 ──
  function upstairs() { if (S.visit || S.dark) return; const h = W.hole; if (h.busy) return; h.busy = true; S.visit = 1; sfx.slippers(5); later(2.4, () => { tween(1100, (t) => h.dark(t)); h.fall(tween); });
    later(4.2, () => { ui.say('You should go home.', 'tenant'); voice('tenant', 'You should go home.', { above: true }); S.hark = true; S.idle = 0; }); later(7.4, () => { if (!S.talking) ui.say(ME.above, 'me'); });
    later(15, () => { S.hark = false; if (focus.on(h.eye)) focus(null); tween(900, (t) => { h.dark(1 - t); if (t === 1) { h.busy = false; S.visit = 2; } }); sfx.slippers(4); });
    // 他會跟電話裡的人說；電話裡的人說樓上沒人。想上去問，走到門口也會被叫回來
    later(18, () => { if (!S.call && !S.talking && !S.hasKey && !S.locked) ring([['me', ME.told], ['man', '…Nobody lives upstairs.'], ['man', "You're not finished."]]); }); }
  S.upstairs = upstairs; S.atDoor = () => { if (S.news || S.hasKey || S.stopped || S.call || S.talking || !S.on) return; S.stopped = true; ring([['man', "You're not finished."]]); };

  S.onFocus = (o) => ui.order(o && S.read && (o === W.painting || o === W.chest) ? S.counts() : null);
  S.zone = (p) => { if (p.x > .55 && p.x < 1.7 && p.z < -1.95) S.atDoor(); };
  S.leave = () => { door.clear(); for (const o of [slit, ...feet]) scene.remove(o); };

  hands.onDrop = (o, p) => { if (p.overPocket && ['matches', 'candle', 'paper', 'photo', 'envelope', 'key', 'button'].includes(o.id) && !(o.id === 'candle' && S.lit)) { keep(o); return true; } };
  // ── 開場：手上還拿著樓下的晚報，電話就響了。要接電話，報紙得先放下 ──
  const first = () => ring([['man', 'You came.'], ['man', "I'm Mr. Gu. That's my study."], ['man', 'The photo is on the desk. Make the room match it.'], ['man', 'Put the gloves on first. They are in the cabinet.'], ['man', 'Ignore the paper on the wall. It is for children.']], { max: 99 }), rest = { p: W.news.position.clone(), q: W.news.quaternion.clone() };
  hands.thing({ object: W.news, bias: .02, when: () => !S.news, tap: () => sfx.paper() });
  function putNews() { if (!S.news) return; S.news = false; hands.only = null; moved(); const a = W.news.position.clone(), q = W.news.quaternion.clone(); sfx.paper(); tween(420, (t) => { W.news.position.lerpVectors(a, rest.p, t); W.news.position.y += Math.sin(t * Math.PI) * .08; W.news.quaternion.slerpQuaternions(q, rest.q, t); if (t === 1) sfx.tap(); }); }
  const carryNews = (dt) => { const w = views.walls, n = Math.min(1, views.aspect() / 1.5), eye = new THREE.Quaternion().setFromEuler(new THREE.Euler(w ? 0 : look.pitch, w ? views.base : look.yaw, 0, 'YXZ')), p = (w ? V(.62, -.5, -1.3) : V(.1 + .17 * n, -.27, -.62)).applyQuaternion(eye).add(look.pos); W.news.position.lerp(p, dt ? 1 - Math.exp(-dt * 13) : 1); W.news.quaternion.copy(eye).multiply(E(1.08, -.1, .1)).multiply(turn); }, turn = E(0, -Math.PI / 2, 0);
  S.hold = carryNews; S.start = (fast) => { S.on = true; if (fast) return first(); S.news = true; hands.only = [phoneThing]; carryNews(0); first(); };

  // ── 卡住的時候，用粉筆圈出下一樣東西（不用字）──
  S.target = () => {
    if (!S.on || S.over || S.talking) return null; if (focus.on(W.clock)) return S.clock ? null : { o: W.clock, icon: 'up', wait: 1.2, near: true, dy: .06 }; const pk = (it, ob, ic) => it.where === 'pocket' ? { pocket: it.id } : { o: ob, icon: ic };
    if (S.hark === true) return { o: W.hole.object, icon: 'look', wait: .8, dy: -.02 }; if (S.call) return { o: W.phone, icon: 'phone', wait: 0 }; if (!S.photo) return { o: W.photo, icon: 'hand', wait: 3 }; if (!S.gloves && !S.wearing && !S.dark && !S.chair && !S.cup) return S.cab ? { o: W.gloves, icon: 'hand', wait: 2 } : { o: W.cabDoors[0], icon: 'pull', wait: 4 }; if (door.hint()) return door.hint(); if (!S.rules && S.t > 40 && !S.dark) return { o: W.card, icon: 'look', wait: 6 }; if (!S.chair) return { o: W.chair, icon: 'up', wait: 5 };
    if (S.hasKey && !S.locked) return S.closed ? { ...pk(key, W.key, 'hand'), wait: 8 } : { o: W.door, icon: 'left', wait: S.arrived ? 0 : 12 }; if (S.locked) return null; if (S.box) return { o: W.key, icon: 'hand', wait: 4 };
    if (S.read) return S.sawPainting ? { o: W.chest, icon: 'look', wait: 20 } : { o: W.painting, icon: 'look', wait: 14 };
    if (!drawerOpen() && candle.where === 'drawer') return { o: W.drawer, icon: 'pull', wait: S.dark ? 3 : 12 }; if (!S.lamp && !S.paper) return { o: W.lamp, icon: 'left', wait: 14 }; if (!S.paper) return { o: W.book, icon: 'pull', wait: 14 };
const dw = S.dark ? 3 : 10, flameSpot = { o: W.holder, also: W.candle, icon: 'tap' };
    if (!S.lit) return candle.where === 'drawer' ? { o: W.candle, icon: 'tap', wait: dw } : !S.seated ? { ...flameSpot, wait: 2 } : matches.where === 'drawer' ? (drawerOpen() ? { o: W.matches, icon: 'tap', wait: 2 } : { o: W.drawer, icon: 'pull', wait: 2 }) : { ...flameSpot, wait: 2 };
    if (S.baking) return null; return paper.where === 'pocket' ? { ...flameSpot, wait: 3 } : { o: W.paper, icon: 'hand', wait: 4 };
  };
  S.step = (dt) => {
    if (S.baking) bake(true, dt);
    S.t += dt; if (!S.talking) S.idle += dt; if (S.news) carryNews(dt);
    const c = S.call; if (c && !S.talking) { c.t -= dt; if (c.t <= 0) { if (c.n++ >= c.max) { S.call = null; c.done?.(false); } else { sfx.ring(); c.t = 2.7; c.shake = 1.1; } } if (c.shake > 0) { c.shake -= dt; W.handset.rotation.y = Math.sin(S.t * 70) * .05; } else W.handset.rotation.y = 0; } else W.handset.rotation.y = 0;
    if (S.on && !S.visit && !S.call && !S.talking && (S.done >= 2 || (S.done >= 1 && S.t > 70))) { S.wait = (S.wait ?? 0) + dt; if (S.wait > 5) upstairs(); }
    door.step(dt); if (S.on && !S.call && !S.talking && !S.hasKey && !S.locked) { S.above = (S.above ?? 38) - dt; if (S.above < 0) { S.above = 55 + Math.random() * 40; peer(W, tween, later); } }
    slit.material.opacity += ((S.closed ? .8 : 0) - slit.material.opacity) * Math.min(1, dt * 5);
  };
  S.items = { photo, envelope, candle, matches, paper, key, button, lamp, cup: cups[1], cup0: cups[0], ledger }; S.answer = answer; return S;
}
