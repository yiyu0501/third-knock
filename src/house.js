// 整棟房子共用的底：手上的蠟燭、腳下的高度、走路、換樓層的燈光、三面牆的站位、拿到眼前看。第三、四關用。
import * as THREE from 'three';
import { UP, HOLE, rise, back } from './hall.js';
import { LAMP } from './study.js';
import { chalk, loop } from './chalk.js';
import { secs } from './lang.js';
import { sfx, voice } from './audio.js';

export const V = (x, y, z) => new THREE.Vector3(x, y, z), E = (x, y, z, o = 'XYZ') => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, o)), soft = (t) => t * t * (3 - 2 * t), clamp = THREE.MathUtils.clamp, smooth = THREE.MathUtils.smoothstep;
export const inBox = (x, z, r, [a, b, c, d]) => x > a - r && x < b + r && z > c - r && z < d + r;

/** 拿在前面的蠟燭不要插進牆裡：靠近牆就往身上收 */
export function hold(floors, eye, at, y) { const ok = (x, z) => floors.some(([a, b, c, d, h, when]) => x > a - .2 && x < b + .2 && z > c - .2 && z < d + .2 && (!when || when()) && Math.abs((typeof h === 'function' ? h(x, z) : h) - y) < .6); for (let t = 1; t > .3; t -= .1) if (ok(eye.x + (at.x - eye.x) * t, eye.z + (at.z - eye.z) * t) || t < .41) { at.x = eye.x + (at.x - eye.x) * t; at.z = eye.z + (at.z - eye.z) * t; return; } }
/** 牆縫漏風：蠟燭靠近時，火會往旁邊倒。from 是漏風的地方。這是蠟燭的用處之一：看得到眼睛看不到的東西 */
export function draft(S, f, look, from, dt, found) { let k = 0; for (const [x, y, z] of from) { const d = Math.hypot(f.x - x, (f.y - y) * .6, f.z - z), n = Math.max(0, 1 - d / 1.25); if (n > 0) { const dx = f.x - x, dz = f.z - z, l = Math.hypot(dx, dz) || 1, side = (dx * Math.cos(look.yaw) - dz * Math.sin(look.yaw)) / l; k = (side >= 0 ? 1 : -1) * (.35 + .65 * Math.abs(side)) * n; if (n > .42 && !S.draft) { S.draft = true; found(); } } } S.lean = (S.lean ?? 0) + (k * (.95 + Math.sin(S.t * 9) * .16) - (S.lean ?? 0)) * Math.min(1, dt * 4); }
/** floors：[x0,x1,z0,z1,高度或(x,z)=>高度,什麼時候能走,其他條件]；stations：三面牆的站位；zone(p,y)：現在算哪裡；show(k,y,p)：哪些群組要畫 */
export function createHouse(ctx, S, { floors, stations, zone, show, light }) {
  const { W, scene, root, hands, ui, tween, later, focus, setPlace, look, body, views, follow, squat } = ctx, walls = views.walls, H = W.hall; if (walls) hands.reach = 5.5;   // 三面牆不能往前走，手指得到就算
  Object.assign(S, { t: 0, idle: 0, y: 0, dark: true, lit: true, lampOn: 0, moving: false, talking: false, busy: false, call: null });
  const moved = () => { S.idle = 0; }, mark = (x, y, z, p = scene) => { const o = new THREE.Object3D(); o.position.set(x, y, z); p.add(o); return o; };
  const proxy = (w, h, d, p, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ visible: false })); m.position.set(x, y, z); p.add(m); return m; };
  const thing = (at, o) => { const keys = [].concat(at); return hands.thing({ ...o, when: () => keys.includes(S.at) && !S.moving && (!o.when || !!o.when()) }); };

  // ── 蠟燭 ──
  const carry = new THREE.Group(); carry.position.copy(look.pos); scene.add(carry); carry.add(W.holder, W.candle); W.holder.traverse((m) => { m.castShadow = false; }); W.holder.position.set(0, 0, 0); W.holder.quaternion.identity(); W.candle.position.set(0, .215, 0); W.candle.quaternion.identity(); W.candle.visible = W.candleFlame.visible = true; W.matchFlame.visible = false; W.wax.emissiveIntensity = 1; W.candle.add(W.lampLight); W.lampLight.position.set(0, .15, 0); S.carry = true;
  hands.thing({ object: W.holder, hits: [proxy(.17, .42, .17, carry, 0, .18, 0)], bias: -4, noGlow: true, when: () => S.carry && !S.moving, tap: () => { moved(); ctx.candleTap?.(); } });

  // ── 書房停電後的樣子 ──
  W.bulb.material.color.set(0x2a2622); W.landing.visible = false; W.setStreet(false); for (const o of [W.button, W.paper, W.matches]) o.visible = false; if (H.lit) H.lit.visible = false; H.beam.visible = H.shine.visible = H.spot.visible = false; for (const o of H.prints) o.material.opacity = 0; for (const o of [H.knock, H.scare, H.old, H.shadow]) o.material.opacity = 0; H.receiver.rotation.z = 0; for (const r of H.rails) r.visible = true;

  // ── 走路 ──
  const ground = (x, z, y, r = .2) => { let best = null; for (const [a, b, c, d, h, when, ok] of floors) { if (x < a || x > b || z < c || z > d || (when && !when()) || (ok && !ok(x, z, r))) continue; const v = typeof h === 'function' ? h(x, z) : h; if (Math.abs(v - y) < .42 && (best == null || Math.abs(v - y) < Math.abs(best - y))) best = v; } return best; };
  const HOUSE = { floor: 0, yaw: 0, turn: true, free: (x, z) => ground(x, z, S.y) != null, slope: () => clamp((S.vy ?? 0) * .22, -.42, .2) };
  function arrive(k, at = stations[k].at) { const p = stations[k]; S.at = k; S.y = walls ? p.floor : at?.[4] ?? p.floor; HOUSE.floor = S.y; setPlace(walls ? { turn: true, ...p } : HOUSE, at ?? [0, 0, 0, 0]); show(k, S.y, body.pos); S.snap = S.jump = true; }
  const fadeEl = document.getElementById('fade'), fade = (to, ms = 520, done) => { const a = +fadeEl.style.opacity || 0; tween(ms, (t) => { fadeEl.style.opacity = a + (to - a) * t; if (t === 1) done?.(); }, (t) => t); };
  function go(k, sound) { if (S.moving) return; S.moving = true; moved(); hands.cancel(); hands.enabled = false; focus(null); sound?.(); fade(1, 520, () => later(sound ? .9 : .12, () => { arrive(k); later(.08, () => { S.moving = false; S.onZone?.(k); if (!S.over) hands.enabled = true; fade(0, 650); }); })); }
  /** 從現在的位置直接走得到哪裡，就從那裡開始走，不繞回起點。o.y 是要到的高度：樓梯上下疊在一起，不能只看平面 */
  const clear = (pts, end) => { let y = S.y, a = [body.pos.x, body.pos.z]; for (const [x, z] of pts) { const n = Math.ceil(Math.hypot(x - a[0], z - a[1]) / .12); for (let i = 1; i <= n; i++) { y = ground(a[0] + (x - a[0]) * i / n, a[1] + (z - a[1]) * i / n, y); if (y == null) return false; } a = [x, z]; } return end == null || Math.abs(y - end) < .4; };
  const walk = (pts, o = {}) => { moved(); squat(false); focus(null); let i = pts.length - 1; while (i > 0 && !clear(pts.slice(i), o.y)) i--; follow(pts.slice(i), o); };

  // ── 拿到眼前看 ──
  const eyeQ = (r = new THREE.Quaternion()) => r.setFromEuler(new THREE.Euler(walls ? 0 : look.pitch, walls ? views.base : look.yaw, 0, 'YXZ')), front = (x, y, z) => V(x, y, z).applyQuaternion(eyeQ()).add(look.pos);
  const fit = (w, min) => walls ? min * 1.5 : Math.max(min, w / (Math.tan(views.camera.fov * Math.PI / 360) * views.aspect()));
  /** 一個看的角度：目標點、從哪個方向看、三面牆要站哪 */
  const view = (p, dir, wallEye, yaw) => { const o = mark(...p); o.quaternion.setFromUnitVectors(V(0, 0, 1), V(...dir).normalize()); o.userData = { exact: true, walls: wallEye, yaw }; return o; };
  const ringT = new THREE.CanvasTexture(chalk(96, 96, loop(48, 48, 38), { line: 5 })); ringT.colorSpace = THREE.SRGBColorSpace;
  const circle = (p, s, x, y, z) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(s, s), new THREE.MeshBasicMaterial({ map: ringT, transparent: true, depthWrite: false, toneMapped: false })); o.position.set(x, y, z); o.renderOrder = 6; p.add(o); return o; };
  const board = (c, w, h) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide })); o.renderOrder = 4; return o; };
  const pic = (canvas) => { const o = new THREE.Object3D(); o.userData.canvas = canvas; return o; };
  const own = (o) => { if (hands.items.includes(o)) return; o.object ??= new THREE.Object3D(); o.quick = true; o.onTap ??= () => sfx.tap(); hands.item(o); o.where = 'pocket'; ui.pocket(hands.items); }, drop = (o) => { const i = hands.items.indexOf(o); if (i >= 0) hands.items.splice(i, 1); ui.pocket(hands.items); };
  hands.onDrop = (o) => { if (hands.items.includes(o)) { o.where = 'pocket'; o.held = null; ui.pocket(hands.items); return true; } };
  const talk = (lines, done) => { let t = .35; S.talking = true; for (const [who, text, past, near] of lines) { later(t, () => { ui.say(text, who, past); voice(who, text, { near }); }); t += secs(text); } later(t, () => { S.talking = false; done?.(); }); return t; };

  const goal = V(0, 0, 0), fillAt = V(0, 0, 0), litAt = V(0, 0, 0);
  /** 每一格：高度、在哪裡、蠟燭 */
  function step(dt, { hold: spot, holdRate, drafts } = {}) {
    S.t += dt; if (!S.talking && !S.moving && !S.playing) S.idle += dt;
    if (!walls && !S.fixed) { const p = body.pos, g = ground(p.x, p.z, S.y); if (g != null) { S.vy = (S.vy ?? 0) + ((g - S.y) / Math.max(dt, .001) - (S.vy ?? 0)) * Math.min(1, dt * 5); S.y = g; } HOUSE.floor += (S.y - HOUSE.floor) * (1 - Math.exp(-dt * 11)); const k = zone(p, S.y); if (k !== S.at) { const was = S.at; S.at = k; S.idle = Math.min(S.idle, 0); S.onZone?.(k, was); } }
    show(S.at, S.y, body.pos);
    if (S.carry) { const n = Math.min(1, views.aspect() / 1.5), pitch = look.pitch; if (spot) goal.copy(spot); else { look.pitch = pitch * .3; goal.copy(walls ? front(.62, -.62, -1.3) : ctx.tight?.() ? front(.12 + .1 * n, -.47, -.36) : front(.15 + .17 * n, -.56 - (body.crouch ? .04 : 0), -.62)); look.pitch = pitch; if (!ctx.closeUp?.()) goal.y = Math.max(HOUSE.floor + .02, goal.y); if (!walls && !ctx.closeUp?.() && !ctx.tight?.()) hold(floors, look.pos, goal, S.y); } if (S.snap) carry.position.copy(goal); else carry.position.lerp(goal, 1 - Math.exp(-dt * (holdRate ?? 13))); S.snap = false; draft(S, fillAt.copy(carry.position).setY(carry.position.y + .33), look, drafts?.() ?? [], dt, () => later(.6, () => ui.clue('draft'))); }
  }
  /** 燈：補光跟著人走，月光只在看得到窗戶的地方 */
  function lights() {
    const y = S.y, L = light(S.at, y, body.pos); W.near.intensity *= L.near ?? 1; litAt.set(...L.fill); W.fill.position.lerp(litAt, S.jump ? 1 : .06); S.jump = false; W.fill.intensity *= L.fillK ?? 1; const top = y > 1.5, m = L.moon ? smooth(Math.abs(y - 1.5), .1, 1.2) : 0; W.moon.position.y = (top ? UP : 0) + 2.55; W.moon.target.position.y = top ? UP : 0; W.moon.intensity = 26 * m; W.hallLight.position.set(...L.hall ?? [1.5, (top ? UP : 0) + 2.2, -3.5]); W.hallLight.intensity = L.hallK ?? .5 * m;
  }
  return { H, walls, moved, mark, proxy, thing, carry, ground, HOUSE, arrive, go, walk, fade, front, eyeQ, fit, view, circle, board, pic, own, drop, talk, step, lights };
}

/** 書房地板。solids 是走不過去的東西 */
export const studyFloor = (W, when) => [-1.6, 1.6, -2.08, 1.15, 0, when, (x, z, r) => !W.solids.some((b) => inBox(x, z, r, b))];
export const lampRight = LAMP.right;

/** 整棟房子：哪裡走得到、現在算哪裡、要畫哪些、三面牆站哪。第二、三關共用。
 *  S 的旗標：open 書房門、gate 鐵門、store 儲藏室、panel 會轉的牆、small 三樓小門、door3 三樓大門
 *  地方：A 書房、B 二樓走廊、M 往一樓的樓梯、G 一樓、S 儲藏室、T 窄樓梯、K 書櫃後面、L 小門外、U 三樓房間、X 三樓走廊 */
export function building(S, H, C, W, root, walls) {
  const B = -3, PI = Math.PI, on = (k) => () => S[k], floors = [
    studyFloor(W, () => true), [.95, 1.43, -2.95, -1.9, 0, on('open')], [-.2, 2.7, -4.08, -2.72, 0, null, (x, z) => !(S.halt?.(x, z))],
    [-2.72, -.05, -4.1, -3.62, rise], [-3.55, -2.35, -4.1, -2.72, 1.5], [-2.72, -.05, -3.2, -2.72, (x) => 1.5 + back(x)], [-.2, 2.7, -4.08, -2.72, UP], [.95, 1.43, -2.95, -1.9, UP, on('door3')],
    [-1.6, 1.6, -2.1, 1.1, UP, () => S.small || S.door3, (x, z, r) => !inBox(x, z, r, [-.2, .24, .5, .98]) && Math.hypot(x - HOLE[0], z - HOLE[1]) > .24], [-2.4, -1.4, .74, .94, UP, on('small')], [-2.65, -2.15, -.5, 1.15, UP],
    [-2.72, -.05, -3.2, -2.72, (x) => -1.5 + back(x)], [-2.76, -2.3, -4.1, -2.72, -1.5], [-2.72, -.62, -4.1, -3.62, (x) => B + rise(x)], [-.85, -.05, -4.1, -3.62, (x) => B + rise(x), on('gate')], [-.2, 2.6, -4.05, -2.72, B], [.95, 1.43, -2.95, -1.9, B, on('store')], [-1.62, 1.5, -2.1, .78, B, on('store'), (x, z) => !(x < -1.05 && z < -1.05)],
    [-2.6, -1.4, .68, 1.12, B, on('panel')], [-2.6, -2.18, .3, 1.12, B, on('panel')], [-2.6, -2.18, -1.95, .45, (x, z) => B + clamp((.42 - z) / .23 * .15, 0, 1.5)], [-3.62, -2.18, -2.14, -1.82, -1.5], [-3.62, -3.18, -1.95, .5, (x, z) => -1.5 + clamp((z + 1.88) / .23 * .15, 0, 1.5)], [-3.62, -2.18, .4, 1.15, 0], [-2.6, -2.18, -.42, .6, 0]];
  const stations = { A: { floor: 0, yaw: 0, eye: [0, 0, .95] }, B: { floor: 0, yaw: 0, eye: [1.2, 0, -.6] }, M: { floor: -1.4, yaw: PI / 2, eye: [-.5, 0, -3.1] }, N: { floor: -2.75, yaw: -PI / 2, eye: [-2.4, 0, -3.9] }, G: { floor: B, yaw: PI, eye: [1.2, 0, -5.1] }, S: { floor: B, yaw: PI, eye: [.2, 0, -2.25] }, T: { floor: -1.5, yaw: 0, eye: [-2.62, 0, -.62] }, K: { floor: 0, yaw: -PI / 2, eye: [-2.75, 0, -.1], at: [-2.7, .8, -1.2, -.05] }, L: { floor: UP, yaw: -PI / 2, eye: [-4.6, 0, .3], at: [-2.6, .5, -1.62, -.42] }, U: { floor: UP, yaw: PI, eye: [.2, 0, -2.25] }, X: { floor: UP, yaw: PI, eye: [1.2, 0, -5.1] } };
  const zone = (p, y) => p.x < -1.93 && p.z > -2.42 ? (y > 2.2 ? 'L' : y < -.25 ? 'T' : 'K') : p.z > -2.42 ? (y > 2.2 ? 'U' : y < -2.2 ? 'S' : 'A') : y > 1.6 ? 'X' : y < -2.55 && (S.gate || p.x > -.4) ? 'G' : y < -.12 ? 'M' : 'B';
  const show = (k, y, p) => { if (k === 'N') k = 'M'; const is = (q) => q.includes(k); root.visible = is('AK') || (k === 'B' && y < 1); H.low.visible = is('BM') || (k === 'A' && !!S.open) || (k === 'X' && y < 2.4); H.well.visible = is('BMGX'); H.up.visible = is('XUL') || (k === 'B' && y > .5); H.loft.visible = is('LK') || (k === 'U' && !!S.small); H.small.visible = is('LUK'); C.g.visible = is('GM') || (k === 'S' && p.z < -1); C.store.visible = k === 'S' || (k === 'G' && !!S.store) || (k === 'T' && y < -2); C.shaft.visible = is('TKL') || (k === 'S' && !!S.panel) || (k === 'U' && !!S.small); C.street.visible = !(walls && k === 'G'); for (const o of C.lint) if (o.parent !== C.g && o.parent !== C.store) o.visible = is('BMG'); };
  const tight = (k) => 'TKL'.includes(k), light = (k, y, p) => k === 'N' ? light('M', y, p) : ({ fill: walls ? [stations[k].eye[0], y + 2.1, stations[k].eye[2] * .6] : [p.x, y + (tight(k) ? 1.7 : 2.1), p.z], fillK: tight(k) ? (walls ? 2.2 : k === 'L' ? .8 : .45) : k === 'S' ? 1.9 : 1, moon: k === 'B' || k === 'X', hall: k === 'G' || k === 'S' ? [1.2, -.75, -3.7] : k === 'M' ? [-1.4, .6, -3.4] : null, hallK: k === 'G' ? .55 : k === 'S' ? .3 : k === 'M' ? .45 : tight(k) || k === 'A' ? 0 : k === 'U' ? .3 : undefined });
  return { floors, stations, zone, show, light };
}
/** 一整段樓梯怎麼走 */
export const PATH = { down: [[-.2, -2.96], [-2.5, -2.96], [-2.5, -3.86], [-.7, -3.86]], downAll: [[-.2, -2.96], [-2.5, -2.96], [-2.5, -3.86], [.5, -3.86], [1.05, -3.6]], up2: [[.2, -3.86], [-2.5, -3.86], [-2.5, -2.96], [.5, -2.96]], up3: [[.2, -3.86], [-2.75, -3.86], [-2.75, -2.96], [.6, -2.96]], from3: [[.1, -2.96], [-2.75, -2.96], [-2.75, -3.86], [.5, -3.86]] };
