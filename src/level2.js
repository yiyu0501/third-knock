// 第二關《約的是明天》：門外 → 她幫忙報警 → 倒在樓梯上的人 → 鐵門 → 儲藏室 → 四張草稿。場景在 hall.js 和 cellar.js。
// 原則跟第一關一樣：線索用圖、顏色、影子、聲音；每一步都有「點一下」的做法；不突然嚇人。
import * as THREE from 'three';
import { buildHall, HAT, TURN, MAN } from './hall.js';
import { buildCellar, BASE, PHASES, EASEL, LAY } from './cellar.js';
import { BODY } from './outline-body.js';
import { createHouse, building, PATH, V, E, soft, clamp } from './house.js';
import { LAMP, EYE } from './study.js';
import { glow } from './textures.js';
import { chalk, loop } from './chalk.js';
import { ME } from './lang.js';
import { sfx, voice } from './audio.js';
import { SET } from './settings.js';

const smooth = THREE.MathUtils.smoothstep, PI = Math.PI;
/** 帶走的東西也會用到的小圖 */
export const ART = { hat: (x) => x.stroke(new Path2D('M5 32C14 27 34 27 43 32 40 39 8 39 5 32M13 29C12 17 15 11 23 14 31 10 36 16 35 29M13 25c7 3 15 3 22 0')), slippers: (x) => { x.stroke(new Path2D('M8 40C4 30 5 10 13 8 21 9 22 28 19 40 17 45 10 45 8 40M7 22c4-4 10-4 14 0M29 40C25 30 26 10 34 8 42 9 43 28 40 40 38 45 31 45 29 40M28 22c4-4 10-4 14 0')); x.save(); x.fillStyle = '#4c8dff'; for (const [u, v, r] of [[34, 15, 2.6], [38, 18, 1.5], [13, 16, 1.7]]) { x.beginPath(); x.arc(u, v, r, 0, 7); x.fill(); } x.restore(); } };

/** 書房左牆挖一個洞，洞口就藏在書櫃後面。第二到四關共用 */
export function openWall(W) {
  if (W.gap) return; W.leftWall.visible = false; const a = (z0, z1) => W.makeWall(z1 - z0, -1.9, (z0 + z1) / 2, Math.PI / 2); a(-2.4, -.65); a(.45, 1.4); const g = new THREE.Group(); g.position.set(-1.9, 0, -.1); g.rotation.y = Math.PI / 2; W.leftWall.parent.add(g); W.paperWall(g, 1.1, .68, 0, 2.7 - .34); W.gap = true;
}

export function setupLevel2(ctx) {
  const { W, scene, root, hands, ui, tween, later, focus, finish, look, body, views, walkTo, squat, one } = ctx, swept = one.swept ?? {}, take = one.take, walls = views.walls;
  const S = { unlocked: false, open: false, saw: false, low: 0, halfSeen: false, prints: false, keys: false, gate: false, store: false, placed: [null, null, null, null], miss: 0, panel: false, over: false }, H = W.hall ??= buildHall(scene, W), C = W.cellar ??= buildCellar(scene, W, H);
  restore(); openWall(W); W.bookcase.position.z = -.1;
  W.dust.material.map = new THREE.CanvasTexture(glow()); W.dust.material.size = .012; W.dust.material.needsUpdate = true;
  const rowOn = () => focus.on(rowLook) || focus.on(pairLook), plan = building(S, H, C, W, root, walls), base = plan.light;
  const light = (k, y, p) => { const l = base(k, y, p); if (k === 'S' && rowOn()) l.fillK = 2.5; if (focus.on(H.manLook) || focus.on(H.gapLook)) { l.fillK = 1.5; l.near = .5; } return l; };
  const h = createHouse(ctx, S, { ...plan, light }), { moved, mark, proxy, thing, walk, go, view, carry } = h, HOUSE = h.HOUSE; ctx.closeUp = () => focus.on(H.manLook) || focus.on(H.gapLook) || rowOn(); ctx.tight = () => false; ctx.candleTap = () => { if (S.at === 'B' && !S.prints) lower(true); };
  H.door.rotation.y = 0; H.small.rotation.y = 0; H.hat.visible = H.man.visible = true; C.keys.visible = true; if (walls) H.upWin.visible = false;
  S.carry = false; carry.position.set(.12, .76, -2.2);

  // ── 接著第一關的結尾：門鎖著、停電、蠟燭亮著 ──
  function restore() {
    W.setStreet(false); W.door.rotation.y = 0; W.setChair(1); if (!W.solids.some((s) => s[0] === -1.16)) W.solids.push([-1.16, -.68, -1.64, -1.18]); W.setRug(swept.rug ? 0 : 1); W.shards.visible = !swept.shards; W.setClock(swept.clock !== false); if (swept.blank) { W.ledger.position.set(-.52, .777, -2.08); W.ledger.rotation.y = .06; }
    W.lamp.position.set(...LAMP.right); W.lamp.quaternion.identity(); W.bulb.material.color.set(0x2a2622); W.lid.rotation.x = -1.75; for (const o of [W.button, W.paper, W.matches, W.cups[1]]) o.visible = false; if (take === 'photo') W.photo.visible = false;
    W.door.add(W.key); W.key.visible = true; W.key.position.copy(W.keyhole.position).add(V(0, 0, .045)); W.key.quaternion.copy(E(Math.PI / 2, 0, 0).multiply(E(0, Math.PI / 2, 0))); W.knob.rotation.z = -1.1;
    W.candle.visible = W.candleFlame.visible = true; W.matchFlame.visible = false; W.wax.emissiveIntensity = 1;
  }
  const flame = (r = V(0, 0, 0)) => r.copy(carry.position).setY(carry.position.y + .33);
  const tooDark = () => { if (S.nag) return; S.nag = true; later(5, () => { S.nag = false; }); sfx.tap(); S.idle = 99; };
  S.halt = (x) => !S.carry && x < .25;                                                   // 沒帶蠟燭，太暗了，不往樓梯走

  // ── 走來走去 ──
  const GOOUT = [[1.19, -1.95], [1.19, -2.95]], IN = [[1.19, -2.95], [1.19, -1.85], [.75, -1.0]], leave = () => walls ? go('B') : walk(GOOUT, { face: [.2, .4, -3.3] }), home = () => walls ? go('A') : walk(IN, { face: [-.1, 1.2, -2.4] });
  const steps = () => sfx.steps(5, .14, .26), toGate = (use) => walk([[-.2, -2.96], [-2.5, -2.96], [-2.5, -3.86], [-1.1, -3.86]], { y: -2.54, face: [-.3, -1.9, -3.9], then: () => { if (use && S.keys) gateTap(); } }), toMan = () => !S.carry ? tooDark() : !walls && S.keys ? toGate() : walls ? go('M', steps) : walk([[-.2, -2.96], [-1.5, -2.96]], { face: [-3.2, -1.4, -3.3], then: () => lookDown() }), toHall = () => walls ? go('B', steps) : walk([[-2.5, -2.96], [.4, -2.96]], { y: 0, face: [1.6, 1, -3.2] }), toLobby = () => walls ? go('G', steps) : walk(PATH.downAll, { y: -3, face: [1.19, -1.9, -2.4] }), toTop = () => !S.carry ? tooDark() : walls ? go('X', steps) : walk(PATH.up3, { y: 3, face: [1.2, 4.2, -2.4] });
  hands.thing({ object: mark(1.19, 1, -2.45), noGlow: true, bias: -.25, hits: [proxy(.9, 2, .05, scene, 1.19, 1.02, -2.47)], when: () => !S.moving && S.open && (S.at === 'A' || S.at === 'B'), tap: () => S.at === 'A' ? leave() : home() });
  thing('B', { object: mark(-.9, .1, -2.9), noGlow: true, bias: -.25, hits: [proxy(1.5, 1.5, .8, H.low, -1.15, -.35, -2.9)], tap: toMan });
  thing('B', { object: mark(-.9, .9, -3.9), noGlow: true, bias: -.25, when: () => walls || S.y < 1, hits: [proxy(1.5, 1.6, .8, H.low, -1.15, 1.0, -3.9)], tap: toTop });
  thing('X', { object: mark(-.6, 2.6, -2.9), noGlow: true, bias: -.25, hits: [proxy(1.2, 1.6, .8, H.up, -.95, -.5, -2.9)], tap: () => walls ? go('B', steps) : walk(PATH.from3, { y: 0, face: [1.6, .8, -3.3] }) });
  thing('M', { object: mark(-.6, .2, -2.9), noGlow: true, bias: -.6, when: () => !focus.on(H.manLook), hits: [proxy(.5, 1.6, .8, H.well, -.45, .3, -2.9)], tap: toHall });
  // 三樓的門：從裡面拴住了。敲門，裡面沒有聲音
  thing('X', { object: H.door, bias: -.04, hits: [proxy(.92, 2.05, .06, H.door, -.46, 1.03, 0)], tap: () => { moved(); sfx.tap(); sfx.foot(); tween(420, (t) => { H.door.rotation.y = -Math.sin(t * 20) * .006 * (1 - t); }, (t) => t); later(.8, () => { sfx.bolt(0); ui.say(ME.bolted, 'me'); }); } });
  H.pass.forEach((g, i) => thing(['G', 'B', 'X'][i], { object: g, bias: -.06, hits: [proxy(.84, 2.08, .06, g, 0, 1.05, 0)], tap: () => { moved(); sfx.rattle(); later(.4, () => ui.clue('life')); } }));

  // 往三樓的轉角：關燈的地方
  thing('B', { object: H.fuse, bias: .1, when: () => walls || S.y > .9, hits: [proxy(.44, .6, .14, H.fuse, 0, 0, .06)], tap: () => { moved(); sfx.rattle(); ui.say(ME.fuse, 'me'); } });

  // ── 電話：她還在線上。轉盤上了鎖，只能接，不能打 ──
  const lift = (on) => { const a = W.handset.position.y, b = on ? .26 : .142; tween(260, (t) => { W.handset.position.y = a + (b - a) * t; W.handset.rotation.z = (on ? t : 1 - t) * .5; }); (on ? sfx.lift : sfx.hang)(); };
  const answer = () => { if (S.talking) return; const c = S.call; S.call = null; moved(); lift(true); if (!c) { sfx.rattle(); ui.say(ME.locked, 'me'); return later(1.6, () => { lift(false); S.idle = 99; }); } h.talk(c.map((t) => ['woman', t]), () => { lift(false); S.told = true; }); };
  thing('A', { object: W.phone, hits: [proxy(.26, .2, .24, W.phone, 0, .08, 0)], bias: .04, tap: answer, start: answer, drag() {} });

  // ── 第一幕：門把彈回去，有東西滾下樓梯，然後安靜。鑰匙還插著 ──
  const slit = new THREE.Mesh(new THREE.PlaneGeometry(.9, .026), new THREE.MeshBasicMaterial({ color: 0x9fc0e0, transparent: true, opacity: .8 })); slit.position.set(1.19, .042, -2.345); root.add(slit);
  const feet = [-.12, .12].map((x) => { const f = new THREE.Mesh(new THREE.PlaneGeometry(.11, .03), new THREE.MeshBasicMaterial({ color: 0x040506 })); f.position.set(1.19 + x, .042, -2.343); root.add(f); return f; });
  S.start = () => { S.on = true; if (walls) body.pos.y = EYE.y;
    tween(1500, (t) => { W.knob.rotation.z = -1.1 - Math.sin(t * 22) * .05 * (1 - t); }, (t) => t); later(1.7, () => { sfx.spring(); tween(520, (t) => { W.knob.rotation.z = -1.1 * (1 - t) + Math.sin(t * 26) * .25 * (1 - t); }, (t) => t); });
    later(2.1, () => { feet.forEach((f, i) => { const x = f.position.x; tween(300 + i * 90, (t) => { f.position.x = x - t * .75; if (t === 1) f.visible = false; }, (t) => t * t); }); }); later(2.35, () => { sfx.tumble(); S.shake = 1; tween(1900, (t) => { S.shake = 1 - t; }, (t) => t); });
    later(5.6, () => { if (!S.unlocked) { S.call = ['What was that noise?', "I'll call the police.", 'The roads are flooded. It will take them a while.', 'Please. Find my father.']; S.callN = 0; S.callT = 0; } }); later(4.2, () => { S.ready = true; moved(); }); };
  const openDoor = () => { if (S.moving) return; moved(); if (!S.unlocked) { if (S.busy) return; S.busy = true; S.call = null; const q = W.key.quaternion.clone(); sfx.unlock(); tween(420, (t) => W.key.quaternion.copy(q).multiply(E(0, -t * Math.PI / 2, 0))); return later(.5, () => { S.unlocked = true; S.busy = false; swing(true); }); } swing(!S.open); };
  const swing = (on) => { if (S.swinging) return; S.swinging = true; sfx.creak(); if (on) { slit.visible = false; if (!S.spun) { spin(); void 0; } } const a = W.door.rotation.y, b = on ? W.doorOpen : 0; tween(1250, (t) => { W.door.rotation.y = a + (b - a) * t; if (t === 1) { S.swinging = false; S.open = on; } }, soft); };
  hands.thing({ object: W.key, bias: .3, hits: [proxy(.16, .2, .1, W.door, W.keyhole.position.x, W.keyhole.position.y - .02, .07)], when: () => S.at === 'A' && !S.unlocked, tap: openDoor, start: openDoor, drag() {} });
  thing('A', { object: W.door, bias: -.03, tap: openDoor, start: openDoor, drag() {} });
  /** 帽子像銅板一樣慢慢轉，越轉越平，停住 */
  function spin() { S.spun = true; later(.5, sfx.roll); const lay = (t) => { const k = (1 - t) ** 1.5, a = .85 * k, f = t * 30 - t * t * 11; H.hat.quaternion.setFromAxisAngle(V(Math.cos(f), 0, Math.sin(f)), a); H.hat.position.set(HAT[0], Math.sin(a) * .17, HAT[2]); }; lay(0); tween(5200, (t) => { lay(t); if (t === 1) sfx.tap(); }, (t) => t); }
  H.hat.quaternion.setFromAxisAngle(V(1, 0, 0), .85); H.hat.position.y = .13;


  // ── 帶著蠟燭 ──
  const grabCandle = () => { if (S.carry) return; S.carry = true; S.fresh = 0; moved(); sfx.slide(); };
  hands.thing({ object: W.holder, hits: [proxy(.17, .42, .17, carry, 0, .18, 0)], bias: .02, when: () => !S.moving && !S.carry, tap: grabCandle, start: grabCandle, drag() {} });

  // ── 倒在樓梯轉角的人 ──
  const lookDown = () => { if (focus.on(H.manLook) || focus.on(H.gapLook)) return match(); moved(); focus(H.manLook, walls ? 1 : 2.25); S.saw = true; later(.75, shock); };
  /** 第一次看到倒在下面的人：腳一軟，跌坐在地上，過一會兒才站起來。不是突然跳出來的東西 */
  function shock() { if (S.shocked) return; S.shocked = true; S.playing = true; hands.cancel(); hands.enabled = false; const k = S.kick = { y: 0, p: 0 }, m = walls || SET.calm ? .25 : 1, low = Math.min(.62, Math.max(.12, look.pos.y - h.HOUSE.floor + (focus.on(H.manLook) ? .9 : 0) - .62)); sfx.gasp(); S.gust = 1; tween(2600, (t) => { S.gust = 1 - t; }, (t) => t);
    tween(360, (t) => { k.y = -low * t * t * m; k.p = .2 * Math.sin(t * Math.PI * .5) * m; }, (t) => t); later(.36, () => { sfx.sit(); S.shake = 1; tween(500, (t) => { S.shake = 1 - t; k.y = (-low + .05 * Math.sin(t * Math.PI)) * m; k.p = (.2 - .16 * t) * m; }, (t) => t); }); later(.7, () => { sfx.beat(5); tween(2400, (t) => { k.y = (-low + Math.sin(t * 13) * .008) * m; k.p = .04 * m; }, (t) => t); });
    // 他還活著：手指先動，再往前抓一下
    later(2.3, () => { sfx.breath(); tween(1300, (t) => { S.awake = t; }, soft); later(3.2, () => h.talk([['man', '…My leg.', false, true], ['me', ME.voice], ['man', "I'm fine. I slipped.", false, true], ['me', ME.help], ['man', 'No. Go back up. Finish the room.', false, true]], () => { tween(1800, (t) => { S.awake = 1 - .85 * t; }, soft); hands.enabled = true; S.playing = false; moved(); if (!S.gate) later(.3, () => ui.say(ME.gate, 'me')); })); });
    later(5, () => { sfx.cloth(); tween(1500, (t) => { k.y = -low * (1 - t) * m; k.p = (.04 + Math.sin(t * Math.PI) * .07) * (1 - t * .4) * m * (t < 1 ? 1 : 0); if (t === 1) { S.kick = null; moved(); } }, soft); }); }
  thing(['B', 'M'], { object: H.man, bias: -.1, hits: [proxy(2, .6, .9, H.man, .1, .2, 0)], tap: lookDown, look: lookDown });
  /** 帶鈕扣來的人：缺的那顆，剛好就是這顆 */
  function match() { if (take !== 'button' || S.matched) return; S.matched = true; moved(); focus(H.gapLook, 1.0); const b = W.button; H.well.add(b); b.visible = true; const a = H.well.worldToLocal(look.pos.clone().add(V(.35, -.25, -.1))), c = H.gap.getWorldPosition(V(0, 0, 0)).add(V(0, .008, 0)), q = E(1, .4, 0); sfx.cloth(); tween(1300, (t) => { b.position.lerpVectors(a, c, t); b.position.y += Math.sin(t * Math.PI) * .12; b.quaternion.copy(q).slerp(new THREE.Quaternion(), t); if (t === 1) { sfx.tap(); sfx.tick(2); const o = circle(H.gap, .16, 0, .03, 0); o.rotation.x = -Math.PI / 2; } }, soft); }

  // 鑰匙掉在他旁邊。他伸手來搶，可是爬不起來
  const keyItem = { id: 'keys', name: '鑰匙圈', draw: (x) => x.stroke(new Path2D('M30 14a9 9 0 1 1-18 0a9 9 0 1 1 18 0M17 22l-7 20M10 42l5 2M12 36l5 2M25 22l7 20M32 42l-5 2M30 36l-5 2')), onTap: () => { moved(); if (S.moving || S.busy) return; if (!S.gate) return S.at === 'M' || S.at === 'N' ? gateTap() : S.at === 'B' ? toGate() : null; if (S.at === 'G' && !S.store) storeTap(); } };
  const keyTap = () => { moved(); if (!focus.on(H.manLook)) return lookDown(); if (S.keys || S.playing) return; S.keys = true; sfx.rattle(); later(.35, () => { sfx.breath(); tween(1100, (t) => { S.awake = t; }, soft); later(4.2, () => tween(1800, (t) => { S.awake = 1 - .75 * t; }, soft)); }); const k = C.keys, a = k.position.clone(), b = H.well.worldToLocal(h.front(.12, -.12, -.5)); tween(700, (t) => { k.position.lerpVectors(a, b, t); k.position.y += Math.sin(t * PI) * .08; if (t === 1) { k.visible = false; h.own(keyItem); ui.note(keyItem); later(.5, () => { ui.say("Not the keys. …Don't go down there.", 'man'); voice('man', "Not the keys. …Don't go down there.", { near: true }); }); later(3.6, () => { if (focus.on(H.manLook)) focus(null); }); } }, soft); };
  thing(['B', 'M'], { object: C.keys, bias: .35, when: () => !S.keys, hits: [proxy(.24, .2, .24, C.keys)], tap: keyTap });
  // 帽子：轉完就躺在那裡，拿起來看一眼
  thing('B', { object: H.hat, bias: .1, hits: [proxy(.42, .2, .46, H.hat, 0, .07, 0)], tap: () => { moved(); sfx.cloth(); const q = H.hat.quaternion.clone(); tween(900, (t) => { H.hat.position.y = Math.sin(t * PI) * .16; H.hat.quaternion.copy(q).multiply(E(Math.sin(t * PI) * .5, 0, 0)); if (t === 1) { H.hat.quaternion.copy(q); sfx.tap(); } }, soft); } });

  const openWin = (on) => { S.win = on; sfx.sash(); const a = H.leaves[0].rotation.y, b = on ? -1.75 : 0; tween(1300, (t) => { const r = a + (b - a) * t; H.leaves[0].rotation.y = r; H.leaves[1].rotation.y = -r; }, soft); if (on) { S.gust = 1; tween(4200, (t) => { S.gust = 1 - t; }, (t) => t); } };
const winTap = () => { moved(); const on = !S.win; openWin(on); if (!on) return focus.on(H.winLook) && focus(null); later(.5, () => { if (S.at === 'B' && !S.playing) { focus(H.winLook, 1.5); later(1.6, () => ui.clue('booth')); } }); };
  thing('B', { object: H.leaves[0], bias: -.12, when: () => S.y > -.3 && S.y < .5, hits: [proxy(.95, 1.5, .1, H.low, 1.25, 1.5, -4.3)], tap: winTap, look: winTap });

  // ── 鞋印：蠟燭放低才看得到。兩種鞋，在門口碰到 ──
  const lower = (on, at) => { moved(); if (walls) S.spot = on ? at ?? V(TURN[0] - .25, .12, TURN[1] - .75) : null; else { squat(on); if (at) walkTo(at); } };
  thing('B', { object: H.half, noGlow: true, bias: .02, when: () => S.y < .3 && S.y > -.2, hits: [proxy(.34, .06, .34, H.low, .62, .03, -3.02)], tap: () => lower(true) });
  thing('B', { object: mark(TURN[0], .05, TURN[1]), noGlow: true, bias: -.04, when: () => S.halfSeen && !S.prints, hits: [proxy(.75, .04, 1.1, H.low, TURN[0], .02, TURN[1] - .12)], tap: () => lower(true, V(TURN[0], 0, TURN[1])) });
  /** 皮鞋敲門 → 三樓的樓梯轉角探出一個頭 → 他抬頭看到，背撞上門。這就是第三聲 → 踩空滾下去。沒開聲音也看得懂 */
  function replay() {
    S.prints = true; S.playing = true; moved(); hands.cancel(); hands.enabled = false; ui.say(ME.prints, 'me'); focus(H.stageLook, h.fit(1.0, 1.9)); const ajar = W.door.rotation.y; W.door.rotation.y = 0;
    const F = H.foe, O = H.elder, X = TURN[0], glow = (m, a, ms = 600) => { const b = m.opacity; tween(ms, (t) => { m.opacity = b + (a - b) * t; }); }, go = (p, a, b, ms, beat = 330, f) => { const yaw = Math.atan2(b[0] - a[0], b[1] - a[1]); p.g.rotation.y = yaw; tween(ms, (t) => { p.g.position.set(a[0] + (b[0] - a[0]) * t, 0, a[1] + (b[1] - a[1]) * t); p.step(t * ms / beat * Math.PI, Math.min(1, (1 - t) * 6, t * 8 + .2) * .75); if (t === 1) f?.(); }, (t) => t); }, arm = (p, i, a, f, ms = 300) => { const b = p.arms[i], c = b.userData.fore, a0 = b.rotation.x, f0 = c.rotation.x; tween(ms, (t) => { b.rotation.x = a0 + (a - a0) * t; c.rotation.x = f0 + (f - f0) * t; }); };
    F.g.visible = O.g.visible = true; F.g.rotation.set(0, 0, 0); F.up.rotation.x = 0; O.g.position.set(-2.78, 1.5, -2.95); O.g.rotation.set(0, 1.3, 0); O.step(0, 0); const N = -2.92;
    // 他上樓，走到門口，敲兩下
    glow(H.knock.material, 1); go(F, [-.25, -2.95], [X, N], 2000, 330, () => { F.g.rotation.y = 0; arm(F, 0, -1.35, -1.25); }); later(2.1, () => arm(F, 0, -1.35, -1.25)); const rap = (n) => { ui.tally(n); sfx.tap(); sfx.foot(); arm(F, 0, -1.5, -.95, 70); later(.1, () => arm(F, 0, -1.35, -1.25, 130)); }; later(2.4, () => rap(1)); later(2.85, () => rap(2));
    // 三樓的樓梯轉角有聲音，慢慢探出一個頭
    later(3.3, () => { sfx.slippers(2); glow(H.old.material, .95, 700); tween(1300, (t) => { O.g.position.z = -2.95 - .44 * t; O.g.rotation.z = -.16 * t; O.head.rotation.y = -.25 * t; }, soft); });
    // 他抬頭，看到「死掉的人」，往後退，背撞上門
    later(4.7, () => { sfx.cloth(); arm(F, 0, -.3, -.3, 200); tween(480, (t) => { F.g.rotation.y = -1.95 * t; F.head.rotation.x = -.32 * t; }, soft); });
    later(5.6, () => { sfx.yelp(); arm(F, 0, -1.5, -1.0, 160); arm(F, 1, -1.35, -1.1, 160); tween(260, (t) => { F.g.position.z = N + .3 * t * t; F.g.rotation.y = -1.95 - .75 * t; F.up.rotation.x = -.16 * t; F.legs[0].rotation.x = .28 * t; F.legs[1].rotation.x = -.3 * t; }, (t) => t); }); later(5.85, () => { ui.tally(3, true); S.shake = .7; tween(700, (t) => { S.shake = .7 * (1 - t); }); sfx.knock3(); });
    // 想跑下樓，踩空
    later(6.9, () => { arm(F, 0, -.4, -.6, 200); arm(F, 1, -.4, -.6, 200); F.up.rotation.x = F.head.rotation.x = 0; go(F, [X, -2.66], [-.22, -2.94], 900, 260, () => { sfx.tumble(); tween(800, (t) => { F.g.position.x = -.22 - .7 * t; F.g.rotation.x = .9 * t * t; F.g.position.y = -.5 * t * t; }, (t) => t); }); later(.7, () => glow(H.knock.material, 0, 900)); }); later(8.6, () => { tween(900, (t) => { O.g.position.z = -3.39 + .44 * t; }); glow(H.old.material, 0, 900); });
    later(9.6, () => { F.g.visible = O.g.visible = false; F.g.position.y = 0; F.g.rotation.set(0, 0, 0); O.g.position.y = 0; O.g.rotation.z = O.head.rotation.y = 0; S.playing = false; ui.clue('prints'); W.door.rotation.y = ajar; hands.enabled = true; focus(null); lower(false); moved(); });
  }

  // ── 鐵門：畫商上來前拉上、鎖住的。鑰匙自己飛進鎖孔、轉一下，看得到是怎麼開的 ──
  const X0G = -.33, useKey = (lock, then) => { const k = C.keys, home = k.parent; scene.add(k); k.visible = true; const a = h.front(.14, -.22, -.42), b = lock.localToWorld(V(0, -.02, .15)), n = new THREE.Quaternion(), q0 = new THREE.Quaternion(), q1 = lock.getWorldQuaternion(new THREE.Quaternion()).multiply(E(PI / 2, 0, 0)); h.eyeQ(q0); void home; sfx.rattle(); tween(850, (t) => { k.position.lerpVectors(a, b, t); k.quaternion.slerpQuaternions(q0, q1, t); }, soft); later(.9, () => { sfx.click(); const p = k.position.clone(), c = lock.localToWorld(V(0, -.02, .1)); tween(260, (t) => k.position.lerpVectors(p, c, t)); later(.32, () => { const q = k.quaternion.clone(); tween(380, (t) => k.quaternion.copy(q).multiply(E(0, -t * PI / 2, 0))); later(.4, () => { k.visible = false; then(); }); }); }); };
  H.gateOpen(0); const gx = H.gate.position.x, shut = () => { sfx.rattle(); S.idle = 99; tween(420, (t) => { H.gate.position.x = gx + Math.sin(t * 34) * .008 * (1 - t); }); };
  const gateTap = () => { moved(); if (S.gate) return toLobby(); if (S.busy || S.moving) return; if (!S.keys) { shut(); return ui.say(ME.gate, 'me'); } if (!walls && !(S.y < -1.9 && body.pos.z < -3.5)) return toGate(true); S.busy = true; focus(null); if (!walls) ctx.turnTo(X0G, -1.9, -3.9); useKey(H.lock, () => { sfx.unlock(); tween(380, (t) => { H.lock.rotation.z = t * .7; H.lock.position.y = 1.02 - t * t * .25; }); later(.55, () => { H.lock.visible = false; sfx.fold(); const z = H.gate.position.z; tween(1100, (t) => { H.gateOpen(Math.max(.03, t)); void z; if (t === 1) { S.gate = true; S.busy = false; h.drop(keyItem); h.own(keyItem); if (walls) go('G', steps); } }, soft); }); }); };
  thing(['M', 'N'], { object: H.gate, bias: .2, hits: [proxy(.95, 2.3, .14, H.gate, 0, 1.15, 0)], tap: gateTap, look: gateTap });
  thing('M', { object: mark(-2.6, -1.4, -3.5), noGlow: true, bias: -.45, when: () => S.keys && !focus.on(H.manLook), hits: [proxy(.75, walls ? .9 : .3, 1.7, H.well, -2.62, walls ? -1.2 : -1.48, -3.4)], tap: () => walls ? go('N', steps) : S.gate ? toLobby() : toGate(true) });
  thing('M', { object: mark(-1.6, -2, -3.9), noGlow: true, bias: -.4, when: () => (walls || S.y > -1.65) && !focus.on(H.manLook), hits: [proxy(1.7, 1.5, .8, H.well, -1.5, -1.9, -3.9)], tap: () => walls ? S.keys ? go('N', steps) : gateTap() : S.gate ? toLobby() : toGate(true) });
  thing('G', { object: mark(-.6, -2.2, -3.9), noGlow: true, bias: -.4, hits: [proxy(.8, 2.0, .85, C.g, -.85, 1.1, -3.9)], tap: () => walls ? go('M', steps) : walk(PATH.up2, { y: 0, face: [1.4, 1, -3.2] }) });

  // ── 一樓 ──
  const inStore = () => walls ? go('S') : walk([[1.19, -2.95], [1.19, -1.9], [.75, -1.45]], { face: [-.1, BASE + .75, 1.1] });
  const storeTap = () => { moved(); if (S.store) return inStore(); if (S.busy) return; if (!S.keys) return sfx.rattle(); S.busy = true; sfx.unlock(); tween(380, (t) => { C.lock.rotation.z = t * .7; C.lock.position.y = 1.02 - t * t * .3; }); later(.6, () => { C.lock.visible = false; sfx.creak(); tween(1500, (t) => { C.door.rotation.y = -1.62 * t; if (t === 1) { S.store = true; S.busy = false; } }, soft); }); };
  // 信箱：三樓那格塞滿報紙，沒有人在收
  thing('G', { object: mark(2.4, BASE + 1.6, -4.9), noGlow: true, bias: -.02, hits: [proxy(.5, 1.1, .3, C.g, 2.4, 1.42, -4.25)], tap: () => { moved(); sfx.paper(); later(.3, () => ui.clue('mail')); } });
  // 牆上的抓痕和藍色手印：有人被關在這裡，醒過來了
  const claw = h.board(chalk(260, 220, (x) => { x.save(); x.strokeStyle = '#d9cfb8'; for (let i = 0; i < 4; i++) { x.beginPath(); x.moveTo(28 + i * 17, 26 + (i % 2) * 9); x.quadraticCurveTo(20 + i * 17, 90, 30 + i * 15, 150 + (i % 3) * 12); x.stroke(); } for (let i = 0; i < 3; i++) { x.beginPath(); x.moveTo(98 + i * 14, 50 + i * 6); x.lineTo(92 + i * 15, 128 + i * 9); x.stroke(); } x.restore(); x.fillStyle = '#3f78dc'; x.globalAlpha *= .9; x.beginPath(); x.ellipse(196, 128, 21, 25, .1, 0, 7); x.fill(); for (const [a, b, c, d] of [[170, 92, 6, 21], [185, 78, 6, 25], [201, 76, 6, 25], [217, 86, 6, 21], [229, 122, 6, 17]]) { x.beginPath(); x.ellipse(a, b, c, d, (a - 198) * .012, 0, 7); x.fill(); } x.globalAlpha *= .45; x.fillRect(182, 150, 8, 48); x.fillRect(200, 152, 7, 60); }, { line: 3.2 }), .62, .52); claw.position.set(-1.885, .95, -.32); claw.rotation.y = PI / 2; C.store.add(claw);
  thing('S', { object: claw, noGlow: true, bias: .02, hits: [proxy(.7, .7, .06, claw)], tap: () => { moved(); sfx.scratch(); later(.25, sfx.scratch); later(.5, () => ui.clue('scratch')); } });
  thing('G', { object: C.door, bias: -.04, when: () => !S.store, hits: [proxy(.92, 2.05, .08, C.door, -.46, 1.03, 0)], tap: storeTap }); thing('G', { object: mark(1.19, BASE + 1, -2.45), noGlow: true, bias: -.25, when: () => S.store, hits: [proxy(.9, 2, .05, C.g, 1.19, 1.02, -2.44)], tap: storeTap });
  thing('S', { object: mark(1.19, BASE + 1, -2.42), noGlow: true, bias: -.3, when: () => !walls, hits: [proxy(.9, 2, .05, C.store, 1.19, 1.02, -2.4)], tap: () => walk([[1.19, -1.9], [1.19, -3.2]], {}) });
  thing('G', { object: C.street, bias: -.1, when: () => !walls, hits: [proxy(1.4, 2.1, .1, C.street, 0, 1.05, 0)], tap: () => { moved(); sfx.rattle(); ui.say(ME.rain, 'me'); tween(300, (t) => { C.street.position.x = 1.2 + Math.sin(t * 30) * .004 * (1 - t); }); } });

  // ── 灰塵裡的人：偵探照著印子描一圈粉筆，擺上證物牌 ──
  const OUT = h.board(document.createElement('canvas'), 2.2, 1.6), body2 = [...BODY, BODY[0]], ow = 880, oh = 640; OUT.rotation.x = -PI / 2; OUT.position.set(LAY[0], .007, LAY[1]); OUT.renderOrder = 3; OUT.material.polygonOffset = true; OUT.material.polygonOffsetFactor = -4; C.store.add(OUT);
  const drawOut = (k) => { const c = chalk(ow, oh, (x) => { x.save(); x.translate(ow / 2, oh / 2); x.rotate(-PI / 2 + .12); x.scale(.96, .96); const n = Math.floor(body2.length * Math.min(1, k * 1.25)); for (const [dx, dy, a, l] of [[0, 0, 1, 7], [2.5, -2, .45, 5]]) { x.globalAlpha = a; x.lineWidth = l; x.lineJoin = 'round'; x.beginPath(); body2.slice(0, n).forEach(([u, v], i) => x[i ? 'lineTo' : 'moveTo'](u * 1.035 + dx, v * 1.02 + dy)); x.stroke(); } x.restore();
      if (k > .8) { x.globalAlpha = (k - .8) * 5; x.lineWidth = 3; const q = (d) => x.stroke(new Path2D(d)); q('M690 300l34 34M724 300l-34 34'); q('M150 596H742M150 584v24M742 584v24M166 588l-14 8 14 8M726 588l14 8-14 8'); x.setLineDash([16, 12]); q('M118 372C84 392 62 420 36 470'); x.setLineDash([]); q('M34 446l2 26 24-12'); q('M764 214c18-24 44-24 58-4s2 44-22 46-42-16-36-42'); } }, { line: 5 }); const t = OUT.material.map; t.image = c; t.dispose(); t.needsUpdate = true; };
  const sketch = () => { if (S.sketched) return; S.sketched = true; sfx.scratch(); let last = 0; tween(3000, (t) => { if (t < 1 && t - last < .07) return; last = t; drawOut(t); if (t < .9 && Math.floor(t * 14) % 3 === 0) sfx.scratch(); }, (t) => t); C.tents.forEach((o, i) => later(3.1 + i * .38, () => { o.visible = true; sfx.tap(); const y = o.position.y; tween(240, (t) => { o.position.y = y + .16 * (1 - t); }, soft); })); };
  drawOut(.01); OUT.material.opacity = .92;

  // ── 第三幕：同一幅畫的四張草稿，照畫的先後放上畫架。第三張有簽名，第四張被月亮蓋掉了 ──
  const rowLook = view([.03, BASE + .8, 1.0], [0, .1, -1], [.03, BASE + 1.0, -1.35], PI), pairLook = view([EASEL[2] - .33, BASE + 1.06, 1.0], [0, .06, -1], [EASEL[2] - .33, BASE + 1.06, -.5], PI);
  const nums = chalk(660, 90, (x) => { for (let n = 0; n < 4; n++) for (let i = 0; i <= n; i++) { x.beginPath(); x.moveTo(60 + n * 180 + (i - n / 2) * 17 + 3, 20); x.lineTo(60 + n * 180 + (i - n / 2) * 17 - 3, 72); x.stroke(); } }, { line: 4, scale: 2 }), nb = h.board(nums, 2.42, .33); nb.position.set(.03, 1.62, 1.392); nb.rotation.y = PI; C.store.add(nb);
  // 放錯過一次，記號底下才淡淡畫出：鉛筆、刷子、一個月亮、兩個月亮
  const HINT = ['M34 86L78 30l12 9-44 56-16 6zM72 38l12 9', 'M44 24h34v36H44zM40 60h42l-4 18H44zM52 78v18M61 78v20M70 78v18', 'M74 30a32 32 0 1 0 14 58A34 34 0 0 1 74 30', 'M50 40a24 24 0 1 0 10 44A26 26 0 0 1 50 40M92 26a18 18 0 1 0 8 33A19 19 0 0 1 92 26'], ghosts = PHASES.map((k, i) => { const o = h.board(chalk(120, 120, (x) => x.stroke(new Path2D(HINT[i])), { line: 3.4 }), .24, .24); o.position.set(EASEL[i], 1.4, 1.39); o.rotation.y = PI; o.material.opacity = 0; C.store.add(o); return o; });
  const atRow = rowOn, settle = (m, p, q, ms = 700, done) => { const a = m.position.clone(), b = m.quaternion.clone(); tween(ms, (t) => { m.position.lerpVectors(a, p, t); m.position.y += Math.sin(t * PI) * .16; m.position.z -= Math.sin(t * PI) * .1; m.quaternion.slerpQuaternions(b, q, t); if (t === 1) done?.(); }, soft); }, up = new THREE.Quaternion().setFromEuler(new THREE.Euler(-.12, PI, 0));
  const lookRow = () => { moved(); sketch(); focus(rowLook, Math.min(3.1, h.fit(1.55, 1.5))); };
  // 不管站多近，點任何一張都會先退到看得見四張的地方，再點就放上去
  const moonTap = (m) => { if (S.busy || S.panel) return; if (!rowOn()) return lookRow(); if (m.userData.done) return; moved(); const at = S.placed.indexOf(m); if (at >= 0) { S.placed[at] = null; sfx.tap(); return settle(m, m.userData.home, m.userData.rot); } const i = S.placed.indexOf(null); if (i < 0) return; S.placed[i] = m; sfx.paper(); settle(m, V(EASEL[i], 1.06, 1.03), up, 600, () => { sfx.tap(); if (!S.busy && S.placed.every(Boolean)) judge(); }); };
  C.moons.forEach((m) => thing('S', { object: m, bias: .12, when: () => !S.panel, hits: [proxy(.64, .5, .1, m)], tap: () => moonTap(m), look: () => moonTap(m) }));
  C.easels.forEach((e, i) => thing('S', { object: e, bias: -.15, when: () => !S.panel, noGlow: true, hits: [proxy(.62, 1.6, .3, e, 0, .8, 0)], tap: () => { const m = S.placed[i]; if (!rowOn()) return lookRow(); m ? moonTap(m) : sfx.tap(); }, look: lookRow }));
  function judge() { S.busy = true; later(.45, () => { let bad = 0; S.placed.forEach((m, i) => { if (m.userData.k === PHASES[i]) { if (!m.userData.done) { m.userData.done = true; sfx.tick(i); } } else { bad++; S.placed[i] = null; later(.7, () => settle(m, m.userData.home, m.userData.rot, 800)); } }); if (!bad) return later(.5, reveal); S.miss++; sfx.pop(); if (S.miss === 1) ghosts.forEach((o) => tween(1500, (t) => { o.material.opacity = .75 * t; })); later(1.7, () => { S.busy = false; }); }); }
  /** 湊近看最後兩張：同一個地方，一張是簽名，一張是月亮 */
  function reveal() { focus(pairLook, h.fit(.72, .62)); const spot = (m) => { const o = h.circle(m, .15, (790 / 1024 - .5) * .58, (.5 - 135 / 720) * .408, .03); o.material.opacity = 0; return o; }, [a, b] = [S.placed[2], S.placed[3]].map(spot); later(1.1, () => { sfx.scratch(); tween(500, (t) => { a.material.opacity = t; }); }); later(2.1, () => { sfx.scratch(); tween(500, (t) => { b.material.opacity = t; }); }); later(4.1, () => { focus(null); later(.5, openPanel); }); }
  function openPanel() { S.panel = true; later(1.2, () => ui.broke('wall')); sfx.grind(); S.quake = 1; tween(2300, (t) => { S.quake = 1 - t; C.panel.position.x = -1.935 - .07 * Math.min(1, t * 5); C.panel.rotation.y = soft(Math.max(0, t * 1.2 - .2)) * PI / 2; if (t === 1) S.busy = false; }, (t) => t); }
  const intoWall = () => { if (S.over) return; moved(); if (walls) return done(); walk([[-1.2, .9], [-2.36, .9]], { then: done }); };
  thing('S', { object: mark(-1.95, BASE + 1, .9), noGlow: true, bias: -.1, when: () => S.panel, hits: [proxy(.1, 1.95, .9, C.store, -1.92, .98, .9)], tap: intoWall });
  function done() { if (S.over) return; S.over = true; hands.enabled = false; hands.cancel(); sfx.steps(3, .1, .35); const it = (id, name, draw, canvas) => ({ id, name, draw, object: canvas ? h.pic(canvas) : new THREE.Object3D() }); h.fade(1, 700, () => { later(.4, () => { h.fade(0, 10); finish({ next: true, save: { sawPrints: S.prints }, options: [it('hat', '紳士帽', ART.hat), it('slippers', '拖鞋印', ART.slippers), it('moon', '有簽名的畫', null, C.moons.find((m) => m.userData.k === 'one').userData.canvas)] }); }); }); }
  S.onZone = (k) => { if (k === 'S') later(.6, sketch); if (k === 'M' && !S.saw) lookDown(); if (k === 'T') done(); if (k === 'A') S.call = null; };
  S.onFocus = () => {};

  // ── 卡住的時候，用粉筆圈出下一樣東西 ──
  const M = { land: mark(-2.6, walls ? -1.1 : -1.42, -3.6), out: mark(1.19, 1.1, -2.42), down: mark(-.7, .3, -2.95), in0: mark(1.19, .9, -2.5), back: mark(-.6, 2.7, -2.93), gate: mark(-.4, -1.8, -3.9), store: mark(1.19, BASE + 1.1, -2.45), wall: mark(-1.8, BASE + 1.1, .9) }, T = (o, icon, wait, x = {}) => ({ o, icon, wait, dy: 0, ...x });
  S.target = () => {
    if (!S.on || !S.ready || S.over || S.talking || S.moving || S.playing || S.busy) return null;
    if (S.at === 'A') { if (S.call) return T(W.phone, 'phone', 3, { dy: .22 }); if (!S.unlocked) return T(W.key, 'turn', 2, { dy: .16 }); if (!S.carry) return T(W.holder, 'tap', S.open ? 3 : 9, { dy: .42 }); return S.open ? T(M.out, 'door', 5) : T(W.door, 'door', 5, { dy: 1.2 }); }
    if (S.at === 'X') return T(M.back, 'left', 8); if (S.at === 'N') return T(H.gate, S.gate ? 'door' : 'tap', 3, { dy: 1.2 });
    if (S.at === 'B' || S.at === 'M') { if (!S.carry) return T(M.in0, 'door', 3); if (!S.keys && (S.saw || focus.on(H.manLook))) return T(focus.on(H.manLook) ? C.keys : H.man, focus.on(H.manLook) ? 'hand' : 'tap', 3, { near: true, dy: .2 }); if (S.keys) return S.at === 'M' ? walls || !(body.pos.z < -3.5 && S.y < -1.6) ? T(M.land, 'door', 3) : T(H.gate, S.gate ? 'door' : 'tap', 4, { dy: 1.2 }) : T(M.down, 'look', 4); if (S.y < -.3 || S.y > .6) return null; if (!S.prints && S.idle < 16 * 1) return T(S.halfSeen ? M.turn ??= mark(TURN[0], .12, TURN[1] - .1) : H.half, S.halfSeen && body.crouch ? 'tap' : 'crouch', 5, { dy: .16 }); return T(M.down, 'look', 5); }
    if (S.at === 'G') return T(M.store, S.store ? 'door' : 'tap', 5);
    if (S.at === 'S') { if (S.panel) return T(M.wall, 'door', 4); const i = S.placed.indexOf(null); if (S.miss >= 2) { const m = C.moons.find((q) => q.userData.k === PHASES[i]); return S.placed.includes(m) ? null : T(m, 'tap', 5, { near: true, dy: .3 }); } return S.placed.some(Boolean) ? null : T(C.moons[1], 'tap', rowOn() ? 9 : 5, { near: true, dy: .3 }); }
    return null;
  };

  // ── 每一格 ──
  const fp = V(0, 0, 0), pp = V(0, 0, 0), byMan = V(MAN[0] + .75, MAN[1] + .02, MAN[2] + .55);
  S.step = (dt) => {
    const onMan = focus.on(H.manLook) || focus.on(H.gapLook); S.fresh = Math.min(2, (S.fresh ?? 0) + dt * 1.4);
    h.step(dt, { hold: onMan ? byMan : rowOn() ? V(.03, BASE + .012, focus.on(pairLook) ? .3 : .5) : walls && S.spot ? S.spot : null, holdRate: onMan || rowOn() ? 5 : S.fresh > 1 ? 13 : 5, drafts: () => S.at === 'S' && !S.panel ? [[-1.88, BASE + 1, .9]] : S.at === 'A' ? [[-1.7, 1, -.1]] : [] });
    if (H.well.visible) H.alive(S.t, S.awake ?? 0);
    const c = S.call; if (c && !S.talking) { S.callT -= dt; if (S.callT <= 0) { if (S.callN++ >= 6 || S.at !== 'A') S.call = null; else { sfx.ring(); S.callT = 2.7; S.jig = 1.1; } } } if (S.jig > 0) { S.jig -= dt; W.handset.rotation.y = S.jig > 0 ? Math.sin(S.t * 70) * .05 : 0; }
    if (!S.carry && S.at === 'B' && body.pos.x < .4) tooDark();
    if (S.keys && !S.gate && !S.busy && !S.moving && !walls && S.at === 'M' && body.pos.x > -.98 && body.pos.z < -3.55) { S.atGate = (S.atGate ?? 0) + dt; if (S.atGate > .35) { S.atGate = 0; gateTap(); } }     // 拿著鑰匙走到鐵門前，自己就會開
    H.receiver.rotation.z = Math.sin(S.t * 2.1) * .26 * Math.exp(-S.t / 75);     // 掛了電話就跑上樓，話筒自己晃，越晃越小
    if (S.win && !S.playing && Math.random() < dt * .12) S.gust = Math.max(S.gust ?? 0, .5);
    // 鞋印：離燭火越近、火越低，越清楚
    flame(fp); const fl = walls ? S.y : HOUSE.floor, high = fp.y - fl; S.low = S.at === 'A' ? 0 : 1 - smooth(high, .6, 1.02);
    for (const o of H.prints) { const u = o.userData; o.getWorldPosition(pp); const d = Math.hypot(pp.x - fp.x, pp.z - fp.z) + (Math.abs(pp.y - fl) > .7 ? 9 : 0), k = S.low * (1 - smooth(d, .75, 1.55)); let a = k * .95; if (o === H.half) a = Math.max(a, .8 * (S.at === 'B' && S.carry ? 1 : 0)); if (u.kind === 'slip' && (S.prints || u.up)) a = Math.max(a, .62 * (1 - smooth(d, 1.3, 3))); if (S.playing) a = Math.max(a, .9); o.material.opacity += (a - o.material.opacity) * Math.min(1, dt * 5); }
    if (S.at === 'B' && S.low > .75 && !S.prints && !S.moving && !focus.on(H.manLook)) { S.halfSeen = true; const d = Math.hypot(fp.x - TURN[0], fp.z - (TURN[1] - .15)); if (d < 1.05) { S.lowT = (S.lowT ?? 0) + dt; if (S.lowT > 2.4 && !S.playing) replay(); } }
    if (S.shake) scene.position.y = Math.sin(S.t * 60) * .004 * S.shake; else scene.position.y = S.quake > 0 ? Math.sin(S.t * 60) * .003 * S.quake : 0;
  };
  S.lights = () => { h.lights(); if (S.gust > 0) { W.lampLight.intensity *= 1 - S.gust * (.3 + .3 * Math.sin(S.t * 23) * Math.sin(S.t * 9)); W.candleFlame.userData.f.material.rotation += S.gust * .7 * Math.sin(S.t * 11); } if (S.win && S.at === 'B') W.moon.intensity *= 1.5; };
  Object.assign(S, { H, C, answer, go, walk, moonTap, atRow: rowOn, house: h, ground: h.ground, carryObj: carry });
  h.arrive('A', [.5, -.25, -.31, -.12]); S.idle = 0; return S;
}
