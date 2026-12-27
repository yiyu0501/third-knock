// 第三關《牆裡面》：鴨舌帽和相片 → 帽子裡的底片 → 書櫃後面有人在聽 → 梯子 → 敲門的暗號 → 黑暗裡有人倒茶 → 洞底下。場景在 hall.js 和 cellar.js。
import * as THREE from 'three';
import { buildHall, makeFilm, HOLE, UP } from './hall.js';
import { buildCellar, BASE } from './cellar.js';
import { makePerson } from './cast.js';
import { createHouse, building, V, E, soft, clamp } from './house.js';
import { openWall } from './level2.js';
import { LAMP } from './study.js';
import { chalk } from './chalk.js';
import { ME, secs } from './lang.js';
import { sfx, voice } from './audio.js';

const smooth = THREE.MathUtils.smoothstep, PI = Math.PI;
/** 跟第一次走進來時一模一樣的亂 */
export function messUp(W, root) {
  W.setClock(false); W.setChair(0); W.setRug(1); W.solids = W.solids.filter((s) => s[0] !== -1.16); W.shards.visible = true; W.shardHome.forEach((p, i) => { const o = W.shards.children[i]; o.visible = true; o.position.copy(p); }); W.vase.visible = false; W.mess.visible = true; W.button.visible = false;
  W.cups.forEach((c, i) => { root.add(c); c.visible = true; c.position.set([-.5, -.27][i], .76, [-1.82, -1.79][i]); c.rotation.set(0, [.4, 2.2][i], 0); }); root.add(W.lamp); W.lamp.position.set(...LAMP.wrong); W.lamp.quaternion.identity(); W.ledger.position.set(-.27, .776, -2.13); W.ledger.rotation.set(0, .7, 0); W.lid.rotation.x = 0; W.drawer.position.z = .07;
}

export function setupLevel3(ctx) {
  const { W, scene, root, renderer, hands, ui, tween, later, focus, finish, look, body, views, turnTo, squat } = ctx, walls = views.walls;
  root.visible = true; const film = W.film ??= makeFilm(W, !walls && innerWidth < innerHeight);
  const S = { panel: true, open: false, small: false, cap: false, film: false, filmSeen: false, raps: 0, rapT: 0, miss: 0, ear: 0, cover: 0, met: false, peek: 0, over: false }, H = W.hall ??= buildHall(scene, W), C = W.cellar ??= buildCellar(scene, W, H);
  openWall(W); W.bookcase.position.z = -.1; W.door.rotation.y = W.doorOpen; W.door.add(W.key); W.key.visible = false; W.knob.rotation.z = 0; H.man.visible = false; H.hat.visible = false; C.keys.visible = false;
  C.panel.position.x = -2.005; C.panel.rotation.y = PI / 2; H.door.rotation.y = 0; H.small.rotation.y = 0; if (walls) H.upWin.visible = false;
  const plan = building(S, H, C, W, root, walls), base = plan.light, h = createHouse(ctx, S, { ...plan, light: (k, y, p) => { const l = base(k, y, p); if (S.met && k === 'U') l.fillK = 1.35; return l; } }), { moved, mark, proxy, thing, walk, go, view, carry, HOUSE } = h; ctx.closeUp = () => focus.on(shown); ctx.tight = () => 'TKL'.includes(S.at); ctx.candleTap = () => { if (S.ear === 1) hide(); else if (S.film) viewFilm(); };
  // 儲藏室那邊的牆又關上了：只能往上走
  S.halt = null; later(1.2, () => { sfx.grind(); tween(1800, (t) => { C.panel.position.x = -2.005 + .07 * t; C.panel.rotation.y = PI / 2 * (1 - soft(t)); if (t === 1) S.panel = false; }, (t) => t); });

  // ── 第一幕：把帽子蓋到相片上 ──
  const capLook = view([-2.38, BASE + 2.95, -2.32], [.02, .02, 1], [-2.62, 0, -1.2]);
  const capTap = () => { moved(); if (!focus.on(capLook)) return focus(capLook, h.fit(.42, .95)); if (S.cap || S.busy) return; S.busy = true; sfx.cloth(); const c = C.cap, a = c.position.clone(), b = c.quaternion.clone(), p = V(-2.52, 3.036, -2.262), q = new THREE.Quaternion().setFromEuler(new THREE.Euler(.2, 0, 0)), s = 1.02;
    tween(1000, (t) => { c.position.lerpVectors(a, p, t); c.position.y += Math.sin(t * PI) * .1; c.quaternion.slerpQuaternions(b, q, t); c.scale.setScalar(1 + (s - 1) * t); }, soft);
    // 戴上帽子就認出來了：帽簷加圓眼鏡，就是從天花板的洞往下看的人。帽子放歪了一下，內襯裡的底片滑出來
    later(1.3, () => { S.cap = true; h.circle(C.portrait, .66, 0, .05, .16); later(.5, () => { ui.say('You should go home.', 'tenant', true); voice('tenant', 'You should go home.', { above: true }); }); later(3.0, () => ui.say(ME.owner, 'me')); later(6.2, () => { sfx.stitch(); const y = c.rotation.z; tween(500, (t) => { c.rotation.z = y - Math.sin(t * PI) * .16; }); tip.visible = true; const e = tip.position.clone(), z = e.clone().add(V(-.04, .07, -.05)); tween(900, (t) => { tip.position.lerpVectors(z, e, t); if (t === 1) { S.busy = false; sfx.paper(); } }, soft); }); }); };
  thing('T', { object: C.cap, bias: .14, hits: [proxy(.28, .24, .24, C.cap)], when: () => !S.cap, tap: capTap, look: capTap }); thing('T', { object: C.portrait, bias: .05, hits: [proxy(.5, .62, .06, C.portrait)], tap: capTap, look: capTap });
  // 鏡子裡的你：只有輪廓，沒有臉
  const you = h.board(chalk(150, 280, (x) => x.stroke(new Path2D('M75 22c30 0 36 26 32 50-4 24-16 36-32 36s-28-12-32-36c-4-24 2-50 32-50M52 112c-28 8-36 30-38 60l-4 100M98 112c28 8 36 30 38 60l4 100M112 176l14-6v-34M126 128c-4-6 0-8 0-14 5 5 5 9 0 14'))), .34, .64); you.position.set(0, -.02, .012); C.mirror.add(you);
  thing('T', { object: C.mirror, bias: 0, hits: [proxy(.44, .76, .05, C.mirror)], tap: () => { moved(); sfx.tap(); S.wave = 1; } });
  // 帽子內襯脫了線，露出一截底片
  const tip = new THREE.Group(); { const f = new THREE.Mesh(new THREE.PlaneGeometry(.11, .034), new THREE.MeshStandardMaterial({ color: 0x1a100a, roughness: .2, side: THREE.DoubleSide })); tip.add(f); for (let i = 0; i < 6; i++) for (const y of [-.012, .012]) { const q = new THREE.Mesh(new THREE.PlaneGeometry(.007, .005), new THREE.MeshBasicMaterial({ color: 0xcaa27a, side: THREE.DoubleSide })); q.position.set(-.045 + i * .018, y, .001); tip.add(q); } } tip.rotation.set(0, 0, -.5); tip.position.set(-2.43, BASE + 2.985, -2.17); tip.visible = false; scene.add(tip);
  const takeFilm = () => { if (S.film || S.busy) return; S.film = true; S.busy = true; moved(); sfx.stitch(); const a = tip.position.clone(), b = h.front(.05, -.08, -.35); tween(700, (t) => { tip.position.lerpVectors(a, b, t); if (t === 1) { tip.visible = false; S.busy = false; h.own(filmItem); ui.note(filmItem); viewFilm(true); } }, soft); };
  thing('T', { object: tip, bias: .3, when: () => tip.visible, hits: [proxy(.2, .14, .14, tip)], tap: takeFilm });

  /** 拿到眼前看：底片。點旁邊或退後鈕就放回去 */
  const shown = new THREE.Object3D(); scene.add(shown); shown.userData = { exact: true };
  function showOff(d) { if (focus.on(shown)) return; shown.position.copy(h.front(0, 0, -d)); h.eyeQ(shown.quaternion); shown.updateMatrixWorld(true); S.hold = d; focus(shown, d); }
  ctx.tight = () => 'TKL'.includes(S.at) && !focus.on(shown);
  // 底片：平常是黑的，火在後面才透光
  const filmTex = new THREE.CanvasTexture(film.neg); filmTex.colorSpace = THREE.SRGBColorSpace; filmTex.anisotropy = 8; const posTex = new THREE.CanvasTexture(film.pos); posTex.colorSpace = THREE.SRGBColorSpace; film.ready = () => { filmTex.needsUpdate = posTex.needsUpdate = true; }; const TALL = film.neg.height > film.neg.width, FW = TALL ? .2 : .36, strip = new THREE.Mesh(new THREE.PlaneGeometry(FW, FW * film.neg.height / film.neg.width, 24, 1), new THREE.MeshBasicMaterial({ map: filmTex, side: THREE.DoubleSide, toneMapped: false, color: 0x0c0907 })); { const p = strip.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, (p.getX(i) / FW) ** 2 * .05); } strip.visible = false; strip.userData.k = 0; scene.add(strip); const print = new THREE.Mesh(strip.geometry, new THREE.MeshBasicMaterial({ map: posTex, transparent: true, opacity: 0, toneMapped: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4 })); strip.add(print);
    const filmItem = { id: 'film', name: '底片', object: h.pic(film.neg), draw: (x) => { x.stroke(new Path2D('M5 14h38v20H5zM5 18.500h38M5 29.500h38M17 19v10M30 19v10')); for (let i = 0; i < 6; i++) { x.fillRect(8 + i * 6, 15.6, 2, 1.6); x.fillRect(8 + i * 6, 31, 2, 1.6); } }, onTap: () => viewFilm() };
  function viewFilm(again) { if (S.moving || S.playing) return; moved(); if (focus.on(shown) && S.view === 'film' && !again) return focus(null); sfx.paper(); S.view = 'film'; S.shine = true; strip.visible = true; if (!again) strip.userData.k = 0; print.material.opacity = 0; S.turn = 0; showOff(TALL ? h.fit(.23, .5) : h.fit(.2, .26)); }


  // ── 往上走 ──
  thing('T', { object: mark(-3.4, -.9, -1), noGlow: true, bias: -.3, hits: [proxy(.85, 2.2, 2, scene, -3.4, -.6, -.9)], tap: () => walls ? go('K', () => sfx.steps(4, .14, .3)) : walk([[-2.42, -1.98], [-3.4, -1.98], [-3.4, .72], [-2.6, .78]], { face: [-1.95, 1.2, -.1] }) });
  // 書櫃的背面：推不開，裡面有人在翻東西
  const slit = new THREE.Mesh(new THREE.PlaneGeometry(.9, .02), new THREE.MeshBasicMaterial({ color: 0xffb35e, transparent: true })); slit.position.set(-1.962, .05, -.1); slit.rotation.y = -PI / 2; scene.add(slit); slit.userData.stay = false;
  const rummage = () => { if (S.t < (S.rumT ?? 0) || S.met || S.ear === 1 || S.ear === 2) return; S.rumT = S.t + 7; sfx.drag(); later(1.1, sfx.paper); later(1.9, sfx.tap); later(2.6, sfx.chair); later(4.1, sfx.paper); };
  // 他停下來聽。火光從縫裡透過去了：點一下蠟燭，用手遮住，等他走開
  const listen = () => { if (S.ear || S.met) return; S.ear = 1; S.earT = 0; moved(); sfx.foot(); later(.5, sfx.foot); later(1.0, sfx.foot); later(1.6, () => { ui.say("…Who's there?", 'man'); voice('man', "…Who's there?", { near: true }); }); later(4.1, () => { if (S.ear === 1) ui.say(ME.hush, 'me'); }); };
  function hide() { if (S.ear !== 1) return; S.ear = 2; moved(); sfx.cloth(); tween(500, (t) => { S.cover = t; }); sfx.beat(4); later(3.4, () => { sfx.foot(); later(.5, sfx.foot); later(1, sfx.foot); }); later(4.8, () => { S.rumT = 0; S.ear = 3; S.heard = true; rummage(); ui.clue('rummage'); sfx.cloth(); tween(900, (t) => { S.cover = 1 - t; }); moved(); }); }
  thing('K', { object: W.bookcase, noGlow: true, bias: .1, hits: [proxy(.1, 2, 1.05, scene, -1.93, 1, -.1)], tap: () => { moved(); if (S.ear === 1) return hide(); sfx.rattle(); tween(320, (t) => { W.bookcase.position.z = -.1 + Math.sin(t * 24) * .006 * (1 - t); }); if (S.ear === 3) { ui.say(ME.shelf, 'me'); return later(1, rummage); } later(.5, listen); } });
  const climb = () => { if (S.moving) return; moved(); if (S.ear < 3) { sfx.tap(); if (S.ear === 1) ui.say(ME.hush, 'me'); else listen(); return; } go('L', () => { for (let i = 0; i < 5; i++) later(i * .26, sfx.tap); }); };
  thing('K', { object: mark(-3.43, 1.6, 1.2), noGlow: true, bias: -.1, hits: [proxy(.55, 2.9, .35, scene, -3.43, 1.45, 1.2)], tap: climb });
  thing('L', { object: mark(-3.4, UP + .1, .95), noGlow: true, bias: -.3, when: () => !walls, hits: [proxy(.8, .2, .8, scene, -3.4, UP - .1, .9)], tap: () => go('K', () => { for (let i = 0; i < 4; i++) later(i * .26, sfx.tap); }) });

  // ── 小門：老人和女兒的暗號。外面敲兩下，停住，裡面的人會敲第三下。敲太多，他就不出聲 ──
  const jolt = (a = .012) => tween(420, (t) => { if (!S.small) H.small.rotation.y = Math.sin(t * 20) * a * (1 - t); }, (t) => t);
  function rap() { if (S.busy || S.small) return; moved(); S.raps++; S.rapT = 2; sfx.knock1(); jolt(.006); ui.tally(S.raps); if (S.raps > 3) judge(); }
  function judge() { const n = S.raps; S.raps = 0; S.rapT = 0; S.busy = true;
    if (n === 2) { later(.5, () => { sfx.knock1(); jolt(.012); ui.tally(3); }); later(1.7, () => { [0, 1, 2].forEach((i) => later(i * .5, () => sfx.bolt(i))); }); later(3.4, () => { S.busy = false; opened(); }); return later(4.6, () => ui.broke('knock')); }
    S.miss++; later(.5, () => { if (n > 2) sfx.slippers(2); S.gust = 1; tween(1200, (t) => { S.gust = 1 - t; }); }); later(1.6, () => { S.busy = false; if (S.miss > 1) ui.recall('knock'); }); }
  S.rap = rap;
  thing('L', { object: H.small, bias: .1, when: () => !S.small, hits: [proxy(.06, 1.28, .68, H.small, 0, .65, -.35)], tap: rap });
  function opened() { S.small = true; sfx.creak(); tween(1700, (t) => { H.small.rotation.y = 1.7 * t; }, soft); }
  const enter = () => { if (!S.small) return; walls ? go('U') : (squat(true), ctx.follow([[-2.3, .84], [-1.35, .84], [-1.0, .3]], { face: [.02, UP + .7, .74] })); };
  thing('L', { object: mark(-1.93, UP + .6, .84), noGlow: true, bias: -.1, when: () => S.small, hits: [proxy(.1, 1.3, .7, scene, -1.93, UP + .65, .84)], tap: enter });

  // ── 三樓：蠟燭被吹滅，黑暗裡有人在倒茶 ──
  const elder = makePerson(W.kit, scene, { kind: 'old', glasses: true, cap: true, seated: true }); elder.g.position.set(.02, UP, .74); elder.g.rotation.y = PI + .1; elder.g.visible = false; elder.arms[0].rotation.x = -.75; elder.arms[0].userData.fore.rotation.x = -.8; elder.arms[1].rotation.x = -.6; elder.arms[1].userData.fore.rotation.x = -.85;
  H.chair.position.set(.02, 0, .74); H.cup.position.set(.34, .02, .5); H.slippers.visible = false;
  function meet() {
    if (S.met || S.meeting) return; S.meeting = S.playing = true; hands.cancel(); hands.enabled = false; ui.strip(null); focus(null); squat(false); H.beam.visible = H.shine.visible = H.spot.visible = false; sfx.cloth(); W.candleFlame.visible = false; S.lit = false;
    h.fade(1, 700, () => { elder.g.visible = true; later(.9, sfx.pour); later(3.4, () => { sfx.strike(); S.lit = true; W.candleFlame.visible = true; S.met = true; if (!walls) turnTo(.02, UP + 1.05, .74); h.fade(0, 2200); });
      later(6.2, () => h.talk([['old', 'Who sent you?'], ['me', ME.sent2], ['old', '…My daughter?'], ['old', 'You cleaned for him all night. I thought you were his man.'], ['old', 'The phone is locked. He has the key.'], ['old', 'Look down there.']], () => { S.playing = false; hands.enabled = true; S.asked = true; H.beam.visible = H.shine.visible = H.spot.visible = true; moved(); })); });
  }
  thing('U', { object: elder.g, noGlow: true, bias: -.3, when: () => S.asked, hits: [proxy(.55, 1.3, .6, elder.g, 0, .65, .15)], tap: () => { moved(); tween(700, (t) => { elder.head.rotation.x = Math.sin(t * PI) * .28; }); } });
  thing('U', { object: H.shaft, noGlow: true, bias: .05, hits: [proxy(.46, .1, .46, H.up, HOLE[0], .02, HOLE[1]), proxy(.3, 1.0, .3, H.up, HOLE[0], .5, HOLE[1])], when: () => S.asked && !S.peek, tap: peek });
  const under = mark(-.18, 0, -1.2); under.userData = { exact: true, walls: [0, 2.35, 1.05], yaw: 0 };
  /** 洞底下就是書房。在裡面翻東西的，是那個應該躺在樓梯上的人 */
  const foe = makePerson(W.kit, scene, { kind: 'dealer' }); foe.g.visible = false;
  function peek() {
    S.peek = 1; S.playing = true; moved(); hands.cancel(); hands.enabled = false; squat(true); document.body.classList.add('peek'); const eye = V(HOLE[0], UP - .24, HOLE[1] + .02), g = H.lit; focus(H.holeTop, .62);
    later(1.3, () => { S.peek = 2; messUp(W, root); root.visible = true; H.shine.visible = H.beam.visible = false; g.visible = true; g.position.set(-.62, .76, -1.72); g.add(W.lampLight); W.lampLight.position.set(0, .42, 0); W.hallLight.position.y = 2.2; W.fill.position.set(0, 2.1, .1); const n = eye.clone().sub(under.position).normalize(); under.quaternion.setFromUnitVectors(V(0, 0, 1), n); under.updateMatrixWorld(); focus(under, eye.distanceTo(under.position)); if (walls) H.up.visible = false; });
    later(2.6, () => { const P = foe.g; P.visible = true; const pts = [V(.95, 0, -1.5), V(.4, 0, -1.25), V(-.35, 0, -1.2)], c = new THREE.CatmullRomCurve3(pts); sfx.drag(); let last = pts[0].clone(); P.position.copy(last); P.rotation.y = -PI / 2;
      tween(3600, (t) => { c.getPoint(t, P.position); const d = P.position.clone().sub(last); if (d.lengthSq() > 1e-7) P.rotation.y = Math.atan2(d.x, d.z); last = P.position.clone(); foe.step(t * 3600 / 520 * PI, .5); P.rotation.z = Math.sin(t * 3600 / 520 * PI) * .07; }, (t) => t);
      later(3.7, () => { tween(500, (t) => { P.rotation.y = -PI / 2 - (PI / 2) * t; foe.up.rotation.x = .42 * t; foe.arms.forEach((a, i) => { a.rotation.x = -1.1 * t; a.userData.fore.rotation.x = -.5 * t; void i; }); }, soft); tween(3800, (t) => { foe.arms.forEach((a, i) => { a.rotation.x = -1.1 + Math.sin(t * 26 + i * PI) * .22; }); }, (t) => t); sfx.paper(); later(.8, sfx.drag); later(1.7, sfx.paper); later(2.6, sfx.tap); }); });
    later(11.2, () => { ui.say('There is a recording in there. He must not find it.', 'old'); voice('old', 'There is a recording in there. He must not find it.', { near: true }); });
    later(11.6 + secs('There is a recording in there. He must not find it.'), () => { S.over = true; foe.g.visible = false; g.visible = false; const it = (id, name, draw) => ({ id, name, draw, object: new THREE.Object3D() });
      later(.6, () => finish({ next: true, save: { cap: S.cap }, options: [it('gloves', '畫商的手套', (x) => { x.stroke(new Path2D('M14 42V26l-6-8c-2-4 3-6 5-3l4 5V9c0-4 5-4 5 0v9-11c0-4 5-4 5 0v11-9c0-4 5-4 5 0v11-6c0-4 5-4 5 0v14l-4 13zM14 37h20')); x.save(); x.fillStyle = '#4c8dff'; for (const [u, v, r] of [[20, 9, 2.4], [25, 12, 1.6], [31, 12, 1.8]]) { x.beginPath(); x.arc(u, v, r, 0, 7); x.fill(); } x.restore(); }), it('cap', '鴨舌帽', (x) => x.stroke(new Path2D('M8 29c0-16 28-20 31-3M6 30c10-4 24-5 33-3M39 27c5 1 6 5 3 7-10-3-24-2-34 0-3 0-4-3-2-4M20 14c4-2 8-2 11 0'))), S.film ? filmItem : it('film', '底片', filmItem.draw)] })); });
  }
  const nod = (o, a, f) => () => { moved(); f(); const r = o.rotation.z; tween(420, (t) => { o.rotation.z = r + Math.sin(t * Math.PI * 2) * a * (1 - t); if (t === 1) o.rotation.z = r; }, (t) => t); };
  thing('U', { object: H.cup, bias: .12, when: () => S.asked, hits: [proxy(.18, .2, .18, H.cup, 0, .08, 0)], tap: nod(H.cup, .05, () => { sfx.cup(); ui.clue('cup'); }) });

  // ── 提示 ──
  const T = (o, icon, wait, x = {}) => ({ o, icon, wait, dy: 0, ...x }), M = { up: mark(-3.4, -.5, -1.2), board: mark(-1.95, 1.3, -.1), ladder: mark(-3.43, 1.4, 1.2), door: mark(-1.95, UP + .7, .84), hole: mark(HOLE[0], UP + .05, HOLE[1]) };
  S.target = () => {
    if (!S.on || S.over || S.talking || S.moving || S.busy || S.playing || S.peek) return null; const filmHint = walls ? T(W.holder, 'tap', 5, { dy: .42 }) : { pocket: 'film', wait: 5 }; if (focus.on(shown)) return null;
    if (S.at === 'T') return !S.cap ? T(C.cap, 'tap', focus.on(capLook) ? 2 : 5, { near: true, dy: .2 }) : !S.film ? T(tip, 'hand', 2, { near: true, dy: .1 }) : !S.filmSeen ? filmHint : T(M.up, 'up', 3);
    if (S.at === 'K') return S.ear === 1 ? T(M.board, 'hand', 1) : S.ear === 2 ? null : S.ear === 3 ? T(M.ladder, 'up', 4) : T(M.board, 'tap', 4);
    if (S.at === 'L') return S.small ? T(M.door, 'door', 3) : S.raps === 2 ? null : T(M.door, 'tap', S.miss ? 3 : 5);
    return S.asked ? T(M.hole, 'look', 3, { dy: .3 }) : null;
  };
  S.onZone = (k) => { if (k === 'K') { later(.6, rummage); if (!S.ear) later(5.2, () => { if (S.at === 'K') listen(); }); } if (k === 'U') later(.9, meet); };
  S.start = () => { S.on = true; };
  const target = V(0, 0, 0), fp = V(0, 0, 0), dark = new THREE.Color(0x0c0907), bright = new THREE.Color(0xfff6e6);
  S.step = (dt) => {
    const viewing = focus.on(shown), lit = viewing && S.view === 'film' && !S.pull;
    if (S.peek < 2) h.step(dt, { hold: lit ? target.copy(h.front(0, walls ? -.345 : 0, -S.hold - .17)).setY(target.y - (walls ? 0 : .33)) : null, drafts: () => S.at === 'L' && !S.small ? [[-1.95, UP + .7, .84]] : S.at === 'K' ? [[-1.95, .9, -.1]] : [] }); else S.t += dt;
    fp.copy(carry.position).setY(carry.position.y + .33); if (walls && S.at === 'U' && !S.met && !S.meeting) meet();
    // 底片
    if (strip.visible) { if (!viewing || S.view !== 'film') { strip.visible = false; S.shine = false; } else { const out = 1 - (S.pull || 0); strip.quaternion.copy(shown.quaternion); target.set(0, S.pull ? -.02 - .06 * out : .012, S.pull ? .02 + .05 * out : 0).applyQuaternion(shown.quaternion).add(shown.position); strip.position.copy(target); strip.scale.setScalar(S.pull ? .25 + .4 * out : 1); if (S.shine && !S.pull) { const d = Math.hypot(fp.x - strip.position.x, fp.z - strip.position.z); strip.userData.k += ((d < .3 ? 1 : 0) - strip.userData.k) * Math.min(1, dt * 4.5); if (strip.userData.k > .8 && !S.filmSeen) { S.filmSeen = true; moved(); sfx.tick(1); later(1.4, () => ui.broke('film')); } if (strip.userData.k > .8) { S.turn += dt; print.material.opacity = clamp((S.turn - 2) / 1.4, 0, 1); } } strip.material.color.lerpColors(dark, bright, strip.userData.k * (.94 + .06 * Math.sin(S.t * 9))); } }
    if (S.raps && S.rapT > 0) { S.rapT -= dt; if (S.rapT <= 0) judge(); }
    if (S.ear === 1) { S.earT += dt; if (S.earT > 16) hide(); }                                             // 一直沒遮，偵探自己會反應過來
    if (S.at === 'L' && !S.small) { const on = S.idle > 4 || S.miss; H.code.scale.setScalar(on ? 1 + Math.max(0, Math.sin(S.t * 2.4)) * .05 : 1); }
    if (S.at === 'K' && !S.met) rummage(); slit.visible = S.at === 'K' && !S.met; slit.material.opacity = (S.ear === 1 || S.ear === 2 ? .22 : .7) + (S.ear === 1 ? .05 : .3) * Math.sin(S.t * 5) * Math.sin(S.t * 1.7);
    if (S.at === 'T' || S.at === 'K') { you.position.x = clamp(-(body.pos.z + 2.0) * .5, -.12, .12); if (S.wave > 0) S.wave -= dt; you.rotation.z = Math.sin(S.t * 1.2) * .02 + (S.wave > 0 ? Math.sin(S.t * 18) * .05 * S.wave : 0); }
    if (H.up.visible) { H.steam.forEach((o) => { const t = (S.t * .16 + o.userData.p) % 1; o.position.set(Math.sin(t * 5 + o.userData.p * 9) * .016, .07 + t * .26, 0); o.scale.setScalar(.035 + t * .1); o.material.opacity = Math.sin(t * Math.PI) * .42; }); const f = .94 + .06 * Math.sin(S.t * 5) * Math.sin(S.t * 2.3); H.beam.material.opacity = f; H.spot.material.opacity = .32 * f; }
    if (elder.g.visible) { elder.up.scale.y = 1 + Math.sin(S.t * 1.5) * .006; const q = Math.atan2(look.pos.x - .02, look.pos.z - .74) - elder.g.rotation.y, w = Math.atan2(Math.sin(q), Math.cos(q)); elder.head.rotation.y += (clamp(w, -.9, .9) - elder.head.rotation.y) * Math.min(1, dt * 1.5); }
    scene.position.y = 0;
  };
  S.lights = () => { if (S.peek === 2) { W.lampLight.intensity = 3.4 * (1 + Math.sin(S.t * 13) * .05); W.fill.intensity = .9; W.hemi.intensity = .6; W.near.intensity = 0; W.hallLight.intensity = .3; return; } h.lights(); if (S.cover) { const k = 1 - .9 * S.cover; W.lampLight.intensity *= k; W.fill.intensity *= 1 - .7 * S.cover; W.near.intensity *= k; W.candleFlame.userData.f.material.opacity = 1 - .75 * S.cover; } else W.candleFlame.userData.f.material.opacity = 1; };
  S.leave = () => { elder.g.visible = foe.g.visible = false; for (const o of [strip, tip, slit]) scene.remove(o); };
  Object.assign(S, { H, C, go, walk, rap, hide, listen, takeFilm, viewFilm, capTap, meet, hole: peek, enter, shown, strip, house: h, ground: h.ground, items: { film: filmItem } }); h.arrive('T', [-2.38, .2, .02, .05, BASE + .15]); void smooth; void E; void HOUSE; return S;
}
