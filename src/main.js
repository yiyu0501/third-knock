import { showEnding, lastEnd } from './recap.js';
import * as THREE from 'three';
import { buildStudy, EYE, ROOM } from './study.js';
import { Hands } from './hands.js';
import { setupPuzzle } from './puzzle.js';
import { setupLevel2 } from './level2.js';
import { setupLevel3 } from './level3.js';
import { setupLevel4 } from './level4.js';
import { bake } from './bake.js';
import { createViews } from './views.js';
import { createOutline } from './outline.js';
import { connectSensors } from './sensors.js';
import { GLYPH } from './textures.js';
import { ORDER } from './study.js';
import { chalk, icon, ringed, lettering, loop } from './chalk.js';
import * as audio from './audio.js';
import { SET, onSet, patience } from './settings.js';
import { setupMenu, menuIcon } from './menu.js';
import { createCover } from './cover.js';
import { ZH, enOn, setEn, secs } from './lang.js';
import { RULES, CLUES, broken, clues, card, drawCard, strip, badge, clueRow, upTo } from './rules.js';
import { addHole } from './haunt.js';
import { buildHall } from './hall.js';
import { buildCellar } from './cellar.js';
import { addBooks } from './books.js';
import { createIntro } from './intro.js';

const $ = (id) => document.getElementById(id), Q = new URLSearchParams(location.search);
const mobile = matchMedia('(pointer: coarse)').matches, clamp = THREE.MathUtils.clamp, V = (x, y, z) => new THREE.Vector3(x, y, z);

let renderer; try { renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); } catch (e) { $('broken').hidden = false; throw e; }
renderer.domElement.addEventListener('webglcontextlost', () => { $('broken').hidden = false; });
let ratio = Math.min(devicePixelRatio, mobile ? 1.5 : 2); renderer.setPixelRatio(ratio); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
const lens = { on: false, k: 0 }, expose = () => { renderer.toneMappingExposure = 1.3 * SET.bright * (1 + .4 * lens.k); };
renderer.toneMapping = THREE.ACESFilmicToneMapping; onSet(() => { expose(); document.documentElement.style.setProperty('--ts', SET.text); document.body.classList.toggle('shade', SET.shade); document.body.classList.toggle('calm', SET.calm); }); $('stage').append(renderer.domElement);
const canvas = renderer.domElement, scene = new THREE.Scene(); scene.background = new THREE.Color(0x050302);
{ // 金屬需要有東西可以反射：用一個極簡的暖色小場景當環境
  const e = new THREE.Scene(), add = (c, i, x, y, z, s) => { const m = new THREE.Mesh(new THREE.SphereGeometry(s, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i) })); m.position.set(x, y, z); e.add(m); };
  e.background = new THREE.Color(0x0d0a07); add(0xffa24d, 9, -2, 1, -4, .8); add(0x7f93ab, 3, 5, 0, 0, 1.2); add(0xd08a4a, 2, 0, 5, 2, 1.5);
  const p = new THREE.PMREMGenerator(renderer); scene.environment = p.fromScene(e, .035).texture; scene.environmentIntensity = .5; p.dispose();
}
const root = new THREE.Group(); scene.add(root); const W = buildStudy(root, { mobile, stage: scene });
for (const o of [...root.children]) if (o.isLight || o === W.moon.target) scene.add(o);                 // 燈不跟著書房一起藏起來，數量固定才不用重編材質
W.takePhoto(renderer); addBooks(W); bake(root, W); addHole(W, root);
// 房子其他地方一開始就蓋好：開場從一樓走上來，書房門外就是真的走廊
W.landing.visible = false; { const H = W.hall = buildHall(scene, W); W.cellar = buildCellar(scene, W, H); H.lit.userData.stay = true; H.low.visible = H.well.visible = true; H.up.visible = H.loft.visible = H.small.visible = false; H.man.visible = H.hat.visible = false; W.cellar.keys.visible = false; H.gate.scale.x = .14; H.gate.position.z -= .38; H.lock.visible = false; H.beam.visible = H.shine.visible = H.spot.visible = false; for (const o of W.cellar.lint) if (o.parent === scene) o.visible = true; }
drawCard(); { const t = new THREE.CanvasTexture(card); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const m = W.card = new THREE.Mesh(new THREE.PlaneGeometry(.25, .336), new THREE.MeshStandardMaterial({ map: t, roughness: .95, transparent: true, alphaTest: .4, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .07 })); m.position.set(.4, 1.14, ROOM.front + .045); m.rotation.z = -.05; root.add(m); }
document.fonts?.load('30px Iansui', 'RULES').then(() => { drawCard(); W.card.material.map.needsUpdate = true; }).catch(() => {});
const hands = new Hands(W), views = createViews({ renderer, scene, room: ROOM, eye: EYE, walls: Q.get('view') === 'walls' }), outline = createOutline(renderer);
if (views.walls) hands.reach = 99;

// ── 補間和計時（都跟著遊戲時間走，測試時可以快轉）──
const tweens = [], timers = []; const ease = (t) => 1 - (1 - t) ** 3;
const tween = (ms, f, e = ease) => { tweens.push({ t: 0, ms, f, e }); }, later = (s, f) => { timers.push({ t: s, f }); };

// ── 視線、靠近看 ──
const look = { yaw: 0, pitch: -.2, pos: EYE.clone() }, body = { pos: EYE.clone(), vel: V(0, 0, 0), stand: EYE.y, crouch: false, bob: 0, foot: 0 }; let focused = null, gliding = false, focusDist = 1;
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
/** 現在站在哪裡：地板高度、哪裡走得過去、走到哪會換場景。第一關是書房，後面的關卡自己提供 */
const HOME = { floor: 0, yaw: 0 }; let place = HOME;
function setPlace(p, at) { place = p; route = null; views.base = p.yaw ?? 0; const [x, z, yaw, pitch] = at; goal = null; body.vel.set(0, 0, 0); if (views.walls) body.pos.set(...(p.eye ?? [0, 0, .95])); else body.pos.set(x, 0, z); look.yaw = views.walls ? views.base : yaw; look.pitch = pitch ?? -.15; look.pos.copy(body.pos).setY(eyeY()); }
const glide = (yaw, pitch, pos, done) => { yaw = look.yaw + wrap(yaw - look.yaw); const a = { yaw: look.yaw, pitch: look.pitch, pos: look.pos.clone() }; gliding = true; tween(620, (t) => { look.yaw = a.yaw + (yaw - a.yaw) * t; look.pitch = a.pitch + (pitch - a.pitch) * t; look.pos.lerpVectors(a.pos, pos, t); if (t === 1) { gliding = false; done?.(); } }); };
function focus(o, dist = 1, dy = 0) {
  if (o) setLens(false, true);
  if (o === focused) return; if (o) route = null; const was = focused; focused = o; state.onFocus?.(o, was); focusDist = o ? dist : 1; $('back').hidden = !o; document.body.classList.toggle('close', !!o);
  if (!o) { if (was) { views.base = place.yaw; const w = wrap(look.yaw - place.yaw); glide(place.face ?? place.yaw + (place.turn ? w : clamp(w, -1.75, 1.75)), -.12, body.pos.clone().setY(eyeY())); } return; }
  if (views.walls && o.userData.walls) { views.base = o.userData.yaw ?? place.yaw; return glide(views.base, 0, V(...o.userData.walls)); }        // 三面牆不能低頭，改成換站的位置
  const c = o.getWorldPosition(V(0, 0, 0)); c.y += dy; const n = V(0, 0, 1).applyQuaternion(o.getWorldQuaternion(new THREE.Quaternion())), need = o.userData.exact ? dist : o.userData.wide && !views.walls ? Math.max(dist, o.userData.wide / (2 * Math.tan(views.camera.fov * Math.PI / 360) * views.aspect())) : views.walls ? dist * 1.4 : dist * Math.max(1, .95 / views.aspect()), pos = c.clone().addScaledVector(n, need); pos.y += dy ? dist * .32 : 0;
  const d = c.clone().sub(pos).normalize(); glide(Math.atan2(-d.x, -d.z), Math.asin(d.y), pos);
}
focus.on = (o) => focused === o; $('back').append(icon('back', 48)); $('back').onclick = () => focus(null);
const eyeY = () => place.floor + (views.walls ? EYE.y : body.stand);

// ── 介面：全部用粉筆畫，盡量不用字 ──
const thumbs = new Map(), found = [];
function art(o) {                                              // 每樣東西的小圖
  if (thumbs.has(o.id)) return thumbs.get(o.id); let c;
  if (o.draw) c = chalk(48, 48, o.draw, { line: 2.4, scale: 4 });
  else if (o.id === 'candle') c = chalk(48, 48, (x) => { x.strokeRect(19, 20, 10, 22); x.stroke(new Path2D('M24 20v-4M24 15c-5-4 0-6 0-11 4 4 4 8 0 11z')); }, { line: 2.4 });
  else if (o.id === 'key') c = chalk(48, 48, (x) => { x.stroke(new Path2D('M21 24a7 7 0 1 1-14 0a7 7 0 1 1 14 0M21 24h21M36 24v7M42 24v6')); }, { line: 2.8 });
  else if (o.id === 'button') c = chalk(48, 48, (x) => { loop(24, 24, 15)(x); for (const a of [-5, 5]) for (const b of [-5, 5]) { x.beginPath(); x.arc(24 + a, 24 + b, 1.6, 0, 7); x.fill(); } x.stroke(new Path2D('M29 29c6 6 2 9 9 13')); }, { line: 2.6 });
  if (c) thumbs.set(o.id, c); return c;
}
const picture = (o) => o.id === 'key' ? W.key.userData.tag : o.object.userData.canvas; const src = (o) => (picture(o) ?? art(o)).toDataURL();
const slotBox = chalk(66, 66, (x) => x.stroke(new Path2D('M5 7l56-2-1 57-54 1z')), { line: 2.6 }).toDataURL(); document.documentElement.style.setProperty('--slot', `url(${slotBox})`);
let sayT = 0; const bubble = $('say');
const ui = {
  say(t, who, past) { bubble.textContent = ZH[t] ?? t; bubble.dataset.t = t; if (enOn() && ZH[t]) { const z = document.createElement('small'); z.textContent = t; z.lang = 'en'; bubble.append(z); } bubble.className = 'on ' + (past ? 'past' : who); sayT = secs(t) + .6; },
  /** 牆上那張規則。用到哪一條，那一條就打勾。recall：再拿出來提醒一次 */
  recall(id) { const r = RULES.find((q) => q.id === id), box = $('rule'); box.replaceChildren(strip(r, broken.has(id) ? 1 : 0)); box.classList.add('on'); later(5, () => box.classList.remove('on')); },
  rules: { id: 'rules', name: '規則', still: true, object: { userData: { canvas: card } } },
  broke(id) { if (broken.has(id)) return; broken.add(id); const r = RULES.find((q) => q.id === id), box = $('rule'); audio.sfx.scratch(); box.classList.add('on'); tween(1500, (t) => { const k = Math.max(0, (t - .3) / .7); box.replaceChildren(strip(r, k)); drawCard(id, k); if (t === 1) W.card.material.map.needsUpdate = W.card.material.emissiveMap.needsUpdate = true; }, (t) => t); later(.5, audio.sfx.scratch); later(4.6, () => box.classList.remove('on')); ui.note(ui.rules); $('notesBtn').classList.add('new'); },
  /** 戴上手套以後，畫面上的手也換成手套 */
  gloves(on) { $('grab').replaceChildren(ringed(on ? 'glove' : 'hand', 132, .42, .56)); },
  /** 小細節：找到就記一筆，不影響過關 */
  clue(id) { if (!CLUES[id] || clues.has(id)) return; clues.add(id); audio.sfx.tick(1); const box = $('rule'); box.replaceChildren(badge(id)); box.classList.add('on'); later(2.6, () => box.classList.remove('on')); $('notesBtn').classList.add('new'); },
  flash() { const f = $('flash'); f.classList.remove('go'); void f.offsetWidth; f.classList.add('go'); },
  /** dull：最後一劃又粗又糊，因為第三聲不是敲的 */
  tally(n, dull) { const t = $('tally'); t.replaceChildren(chalk(120, 70, (x) => { for (let i = 0; i < n; i++) { if (dull && i === n - 1) { x.save(); x.lineWidth *= 2.6; for (const k of [-3, 2, 6]) { x.globalAlpha *= .72; x.beginPath(); x.moveTo(28 + i * 32 + k, 8); x.lineTo(18 + i * 32 + k * 1.6, 63); x.stroke(); } x.restore(); continue; } x.beginPath(); x.moveTo(26 + i * 32, 10); x.lineTo(22 + i * 32, 60); x.stroke(); } }, { line: 6 })); t.classList.remove('go'); void t.offsetWidth; t.classList.add('go'); },
  /** 六劃粉筆：照片裡六個不一樣的地方，擺對幾個 */
  steps(n, all) { const t = $('tally'); t.replaceChildren(chalk(24 + all * 32, 64, (x) => { for (let i = 0; i < all; i++) { x.save(); if (i >= n) x.globalAlpha *= .22; x.beginPath(); x.moveTo(28 + i * 32, 10); x.lineTo(23 + i * 32, 54); x.stroke(); x.restore(); } }, { line: 5.5 })); t.classList.remove('go'); void t.offsetWidth; t.classList.add('go'); },
  /** 數畫的時候，上方有一排：圖案＋你圈了幾個 */
  order(counts) { const t = $('order'); t.hidden = !counts; if (!counts) return; t.replaceChildren(chalk(330, 116, (x) => ORDER.forEach((k, i) => { const u = 48 + i * 78; x.save(); x.translate(u, 30); x.lineWidth = 3; GLYPH[k](x, 21); x.restore(); x.strokeRect(u - 25, 60, 50, 48); if (counts[i]) { x.font = '38px Iansui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(counts[i], u, 86); } }), { line: 2.8 })); t.setAttribute('aria-label', '星、月、樹、鳥：' + counts.join('、')); },
  /** 上方那一條圖：底片 */
  strip(c) { const t = $('order'); t.hidden = !c; if (c) t.replaceChildren(c); },
  pocket(items) {
    $('pocket').replaceChildren(...items.filter((o) => o.where === 'pocket').map((o) => { const s = document.createElement('button'); s.className = 'slot'; s.setAttribute('aria-label', o.name); s.dataset.item = o.id; const c = art(o); if (c) { const k = new Image(); k.src = c.toDataURL(); k.alt = ''; s.append(k); } else { const im = new Image(); im.src = src(o); im.alt = ''; im.className = 'pic'; s.append(im); } s.onpointerdown = (e) => { e.preventDefault(); pending = { o, x: e.clientX, y: e.clientY, id: e.pointerId }; }; return s; }));
  },
  read(o) { reading = o; const im = new Image(); im.src = src(o); im.alt = o.name; $('readerImg').replaceChildren(im); $('reader').hidden = false; $('take').hidden = !!o.still; },
  note(o) { if (!found.includes(o)) { found.push(o); $('notesBtn').classList.add('new'); } },
};
let reading = null;
$('take').append(ringed('hand', 76)); $('take').onclick = () => { const o = reading; $('reader').hidden = true; if (o) hold(o); };
document.querySelectorAll('[data-close]').forEach((b) => { b.append(ringed('back', 76)); b.onclick = () => { b.closest('.sheet').hidden = true; }; });
$('notesBtn').append(icon('notes', 60)); $('notesBtn').onclick = () => { $('notesBtn').classList.remove('new'); $('noteList').replaceChildren(...found.map((o, i) => { const f = document.createElement('figure'), im = new Image(); im.src = src(o); im.alt = o.name; f.style.transform = `rotate(${[-3, 2, -1.5, 3][i % 4]}deg)`; f.append(im); return f; })); $('clueList').replaceChildren(clueRow(innerWidth < 500 ? 34 : 44)); $('notes').hidden = false; };
const showEn = () => { $('langBtn').setAttribute('aria-pressed', enOn()); if (bubble.classList.contains('on')) ui.say(bubble.dataset.t, bubble.className.replace('on ', ''), bubble.classList.contains('past')); }; $('langBtn').setAttribute('aria-pressed', enOn()); $('langBtn').onclick = () => { setEn(!enOn()); showEn(); };

// ── 準心：用搖桿、鍵盤或手指時，看畫面正中間；用滑鼠時，看游標 ──
let mode = mobile ? 'pad' : 'mouse', hover = null, aim = null, mouse = null; const center = () => views.ray(innerWidth / 2, innerHeight / 2);
const probe = (r) => hands.hit(r, true); const btn = () => hands.items.find((o) => o.held === 'btn');
function sight() { if (!hands.enabled || focused) { aim = null; return; } const w = innerWidth / 2, h = innerHeight / 2, k = Math.min(w, h) * .07; aim = null; for (const [x, y] of [[0, 0], [0, k], [-k, 0], [k, 0], [0, -k], [0, k * 2]]) { aim = probe(views.ray(w + x, h + y)); if (aim && !aim.o.quiet) break; } }
function hold(o) { if (btn()) hands.up('btn', center()); if (o.where === 'pocket') { o.object.position.copy(center().at(.5, V(0, 0, 0))); } mode = 'pad'; hands.down('btn', center(), o); hands.lift(hands.ptr.get('btn')); ui.pocket(hands.items); $('grab').classList.add('on'); }
function grab() { if (!hands.enabled) return; if (lens.on) { sight(); setLens(false); } mode = 'pad'; const h = btn(); if (h) { hands.up('btn', center()); $('grab').classList.remove('on'); return; } sight(); if (!aim) return; if (aim.point.distanceTo(look.pos) > hands.reach) return approach(aim); const o = aim.o; if (o.quick) return o.onTap(); if (o.flat) return o.onTap(); if (hands.items.includes(o)) hold(o); else o.tap?.({ h: aim, ray: center() }); }
/** 放大鏡：舉起來，畫面拉近、變亮，只能看，不會碰到東西。鏡片裡點一下，走得到的就湊近看。再按一次放下 */
const ZOOM = 2.6; function setLens(on, now) { if (views.walls || on === lens.on && !now) return; if (on !== lens.on) audio.sfx.tap(); lens.on = on; $('lens').classList.toggle('on', on); $('lookBtn').classList.toggle('on', on); $('lookBtn').setAttribute('aria-pressed', on); if (now && !on) { lens.k = 0; views.setZoom(1); expose(); } }
function lensStep(dt) { if (!lens.on && !lens.k) return; if (lens.on && !hands.enabled) setLens(false); lens.k += ((lens.on ? 1 : 0) - lens.k) * (1 - Math.exp(-dt * 11)); if (!lens.on && lens.k < .004) lens.k = 0; views.setZoom(1 + (ZOOM - 1) * lens.k); expose(); }
function peek(h) { if (!h) return; const o = h.o; if (h.point.distanceTo(look.pos) > hands.reach + .6 && !o.look) return; if (o.look || o.flat) { setLens(false, true); o.look ? o.look() : o.onTap(); } }
function inspect() { if (focused) return focus(null); if (hands.enabled) setLens(!lens.on); }
const squat = () => { body.crouch = !body.crouch; $('crouch').classList.toggle('on', body.crouch); };
for (const [id, name, f, size] of [['grab', 'hand', grab, 132], ['lookBtn', 'look', inspect, 84], ['crouch', 'crouch', squat, 84]]) { const b = $(id); b.append(ringed(name, size, .42, id === 'grab' ? .56 : .5)); b.addEventListener('pointerdown', (e) => { e.preventDefault(); f(); }); b.addEventListener('click', (e) => { if (!e.detail) f(); }); }

// ── 搖桿 ──
const stick = { x: 0, y: 0, id: null }, base = $('stick'), knob = $('knob'); let goal = null;
base.append(chalk(170, 170, (x) => { x.save(); x.globalAlpha = .4; x.fillStyle = 'rgba(20,26,24,.5)'; x.beginPath(); x.arc(85, 85, 72, 0, 7); x.fill(); x.restore(); loop(85, 85, 72)(x); x.stroke(new Path2D('M78 26l7-8 7 8M78 144l7 8 7-8M26 78l-8 7 8 7M144 78l8 7-8 7')); }, { line: 2.8 })); knob.append(chalk(72, 72, (x) => { x.save(); x.globalAlpha = .28; x.beginPath(); x.arc(36, 36, 30, 0, 7); x.fill(); x.restore(); loop(36, 36, 30)(x); x.stroke(new Path2D('M20 44l22-24M26 52l28-31M37 54l20-22')); }, { line: 2.8 }));
const tilt = (e) => { const r = base.getBoundingClientRect(), dx = (e.clientX - r.left - r.width / 2) / (r.width * .36), dy = (e.clientY - r.top - r.height / 2) / (r.height * .36), l = Math.max(1, Math.hypot(dx, dy)); stick.x = dx / l; stick.y = dy / l; knob.style.transform = `translate(${stick.x * 46}px,${stick.y * 46}px)`; };
const center0 = () => { stick.id = null; stick.x = stick.y = 0; knob.style.transform = ''; };
base.addEventListener('pointerdown', (e) => { e.preventDefault(); stick.id = e.pointerId; if (e.pointerType !== 'mouse') mode = 'pad'; try { base.setPointerCapture(e.pointerId); } catch {} tilt(e); }); base.addEventListener('pointermove', (e) => { if (stick.id === e.pointerId) tilt(e); }); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) base.addEventListener(t, (e) => { if (stick.id === e.pointerId) center0(); });
const keys = new Set(), MOVE = { KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };
addEventListener('keydown', (e) => { if (e.repeat || e.metaKey || e.ctrlKey) return; if (menu.on) { if (e.code === 'Escape') { e.preventDefault(); menu.back(); } return; } if (e.code === 'KeyP' && playing()) return pause(); if (MOVE[e.code]) { keys.add(e.code); e.preventDefault(); } if (!hands.enabled) return; if (e.code === 'KeyE' || e.code === 'Space') { e.preventDefault(); grab(); } if (e.code === 'KeyF') inspect(); if (e.code === 'KeyC') squat(); if (e.code === 'KeyN') $('notesBtn').click(); if (e.code === 'Escape') { const s = document.querySelector('.sheet:not([hidden])'); s ? s.hidden = true : focused ? focus(null) : playing() && pause(); } });
addEventListener('keyup', (e) => keys.delete(e.code)); addEventListener('blur', () => { keys.clear(); center0(); });

const R = .2, free = (x, z) => place.free ? place.free(x, z, R) : x > -ROOM.x + .3 && x < ROOM.x - .3 && z < ROOM.back - .25 && z > ROOM.front + .32 && !W.solids.some(([a, b, c, d]) => x > a - R && x < b + R && z > c - R && z < d + R);
/** 點樓梯或門口：自己沿著路線走過去，看得到整段路。推搖桿或按鍵就換回自己走；拖畫面可以邊走邊看 */
let route = null; const follow = (pts, o = {}) => { goal = null; route = { pts: pts.map((p) => [...p]), t: 0, look: true, ...o }; };
const turnTo = (x, y, z) => { const a = look.yaw, b = look.pitch, yaw = a + wrap(Math.atan2(-(x - look.pos.x), -(z - look.pos.z)) - a), pitch = Math.atan2(y - look.pos.y, Math.hypot(x - look.pos.x, z - look.pos.z)); let stop = false; turning = () => { stop = true; }; tween(700, (t) => { if (stop || focused) return; look.yaw = a + (yaw - a) * t; look.pitch = b + (pitch - b) * t; }); }; let turning = null;
const walkTo = (p, then) => { route = null; goal = { p: p.clone(), t: 2.4, then }; };
function walk(dt) {
  if (views.walls) return; let mx = stick.x, my = stick.y; for (const k of keys) { mx += MOVE[k][0]; my += MOVE[k][1]; } const l = Math.hypot(mx, my), sheet = document.querySelector('.sheet:not([hidden])'); if (l > 1) { mx /= l; my /= l; } if (!hands.enabled || sheet || gliding) mx = my = 0;
  if (l > .15) { goal = null; route = null; if (focused && !gliding) focus(null); }
  const s = Math.sin(look.yaw), c = Math.cos(look.yaw), sp = body.crouch ? 1.1 : 2.15; let tx = (mx * c + my * s) * sp, tz = (my * c - mx * s) * sp;
  if (goal && !focused) { const dx = goal.p.x - body.pos.x, dz = goal.p.z - body.pos.z, d = Math.hypot(dx, dz); goal.t -= dt; if (d < 1.15 || goal.t < 0) { const g = goal; goal = null; if (g.p.distanceTo(look.pos) < hands.reach) g.then?.(); } else { tx = dx / d * 1.9; tz = dz / d * 1.9; } }
  if (route && !focused && !gliding && hands.enabled && !sheet) { const [wx, wz] = route.pts[0], dx = wx - body.pos.x, dz = wz - body.pos.z, d = Math.hypot(dx, dz); route.t += dt; if (d < .2 || route.t > 6) { route.t = 0; route.pts.shift(); if (!route.pts.length) { const r = route; route = null; if (r.look && r.face) turnTo(...r.face); r.then?.(); } } else { tx = dx / d * 1.9; tz = dz / d * 1.9; if (route.look) { const q = 1 - Math.exp(-dt * 4.5); look.yaw += wrap(Math.atan2(-dx, -dz) - look.yaw) * q; look.pitch += ((place.slope?.() ?? 0) - .06 - look.pitch) * q; } } }
  const k = 1 - Math.exp(-dt * 9); body.vel.x += (tx - body.vel.x) * k; body.vel.z += (tz - body.vel.z) * k; const p = body.pos, nx = p.x + body.vel.x * dt, nz = p.z + body.vel.z * dt; if (free(nx, p.z)) p.x = nx; else body.vel.x = 0; if (free(p.x, nz)) p.z = nz; else body.vel.z = 0; if (!place.free && !free(p.x, p.z)) { for (const [a, b, u, v] of W.solids) if (p.x > a - R && p.x < b + R && p.z > u - R && p.z < v + R) p.z = Math.min(ROOM.back - .3, p.z + dt * 1.5); }
  if (hands.enabled && !focused) state.zone?.(p, body.vel);
  const v = Math.hypot(body.vel.x, body.vel.z); body.bob += v * dt * 5.4; if (v > .3 && Math.floor(body.bob / Math.PI) !== body.foot) { body.foot = Math.floor(body.bob / Math.PI); audio.sfx.foot(); }
  body.stand += ((body.crouch ? .82 : EYE.y) - body.stand) * (1 - Math.exp(-dt * 8)); if (!focused && !gliding) look.pos.set(p.x, place.floor + body.stand + Math.sin(body.bob * 2) * .011 * Math.min(1, v), p.z);
}

// ── 滑鼠與觸控 → 手 ──
let pending = null; const ptrs = new Map(), overPocket = (e) => { const r = $('pocket').getBoundingClientRect(); return e.clientY > r.top - 26 && e.clientX > r.left - 30 && e.clientX < Math.max(r.right, r.left + 90) + 30; }, rayOf = (e) => views.ray(e.clientX, e.clientY);
canvas.addEventListener('pointerdown', (e) => { if (!hands.enabled) return; e.preventDefault(); if (e.pointerType === 'mouse') mode = 'mouse'; ptrs.set(e.pointerId, [e.clientX, e.clientY]); const kind = views.walls ? undefined : e.pointerType === 'mouse' ? 'mouse' : 'touch'; if (kind === 'touch') mode = 'pad'; if (lens.on) { lens.tap = [e.pointerId, e.clientX, e.clientY]; return; } hands.down(e.pointerId, rayOf(e), null, kind); });
addEventListener('pointermove', (e) => {
  if (pending && pending.id === e.pointerId && Math.hypot(e.clientX - pending.x, e.clientY - pending.y) > 8) { const { o } = pending; pending = null; const r = rayOf(e); ptrs.set(e.pointerId, [e.clientX, e.clientY]); o.object.position.copy(r.at(.6, V(0, 0, 0))); hands.down(e.pointerId, r, o); hands.ptr.get(e.pointerId).travel = 9; ui.pocket(hands.items); }
  const l = ptrs.get(e.pointerId);
  if (l) { const dx = e.clientX - l[0], dy = e.clientY - l[1]; ptrs.set(e.pointerId, [e.clientX, e.clientY]); const p = hands.ptr.get(e.pointerId); if (p) { p.px = e.clientX; p.py = e.clientY; p.overPocket = overPocket(e); } if (!p && lens.on) { if (lens.tap?.[0] === e.pointerId && Math.hypot(e.clientX - lens.tap[1], e.clientY - lens.tap[2]) > 11) lens.tap = null; if (!lens.tap) hands.onLook(dx, dy); return; } hands.move(e.pointerId, rayOf(e), Math.hypot(dx, dy), dx, dy); }
  else if (e.pointerType === 'mouse' && hands.enabled) { mode = btn() ? mode : 'mouse'; mouse = e.target === canvas ? [e.clientX, e.clientY] : null; }
});
const release = (e) => { if (pending?.id === e.pointerId) { const { o } = pending; pending = null; if (o.quick) o.onTap(); else if (!o.flat && o.id !== 'matches') hold(o); else ui.read(o); } if (lens.tap?.[0] === e.pointerId) { lens.tap = null; ptrs.delete(e.pointerId); if (lens.on && hands.enabled && e.type === 'pointerup') peek(probe(rayOf(e))); return; } if (e.type === 'pointercancel') { const p = hands.ptr.get(e.pointerId); if (p) p.travel = 99; } if (ptrs.delete(e.pointerId)) hands.up(e.pointerId, rayOf(e)); };
addEventListener('pointerup', release); addEventListener('pointercancel', release); canvas.addEventListener('contextmenu', (e) => e.preventDefault());
hands.onLook = (dx, dy) => { if (views.walls || focused || gliding) return; if (route) route.look = false; turning?.(); const k = 1.6 * SET.sens / views.zoom / Math.min(innerWidth, innerHeight * 1.2); dy *= SET.invert ? -1 : 1; dx *= SET.invertX ? -1 : 1; look.yaw += dx * k; look.pitch = clamp(look.pitch + dy * k, -1.2, .75); };
hands.close = () => !!focused; hands.onKeep = (o) => hold(o); onSet(() => { hands.grip = SET.grip; });
/** 手指按住東西的時候，外面有一圈粉筆慢慢畫滿，滿了才拿起來 */
hands.onGrip = (p, s) => { const g = $('grip'); if (s === 'wait') { const v = p.ray.at(1, V(0, 0, 0)).project(views.camera); g.style.left = (v.x + 1) / 2 * innerWidth + 'px'; g.style.top = (1 - v.y) / 2 * innerHeight + 'px'; g.style.setProperty('--t', hands.grip + 's'); g.className = ''; void g.offsetWidth; g.className = 'wait'; } else { g.className = s === 'on' ? 'done' : ''; if (s === 'on') navigator.vibrate?.(18); } };
hands.onEmptyTap = () => focus(null); hands.onFar = (h) => { h.o.look ? h.o.look() : approach(h); };
function approach(h) { walkTo(h.point, () => { if (!hands.enabled || focused) return; hands.items.includes(h.o) ? ((h.o.flat || h.o.quick) && h.o.onTap?.()) : h.o.tap?.({ h, ray: center() }); }); }

// ── 開場：敲三下門 ──
let knocks = 0, level = 1; const saved = (n) => { try { return JSON.parse(localStorage.getItem('third-knock-' + n)); } catch { return null; } };
/** 每一關一扇門，門板上用正字記號標第幾關。還沒玩到的那扇比較淡，但也敲得開 */
const doorArt = (n, s = 1, dim) => { const c = chalk(190 * s, 250 * s, (x) => { x.scale(s, s); x.lineWidth /= s; if (dim) x.globalAlpha *= .42; x.stroke(new Path2D('M42 236V18h106v218M62 40h66v66H62zM62 128h66v84H62zM133 122h1.500M24 237h142')); for (let i = 0; i < n; i++) { x.beginPath(); x.moveTo(95 + (i - (n - 1) / 2) * (n > 3 ? 13 : 17) + 2, 56); x.lineTo(95 + (i - (n - 1) / 2) * (n > 3 ? 13 : 17) - 2, 90); x.stroke(); } }, { line: 4 }); return c; };
const ticks = (n) => chalk(150, 46, (x) => { for (let i = 0; i < 3; i++) { x.save(); if (i >= n) { x.globalAlpha *= .22; } x.beginPath(); x.moveTo(38 + i * 36, 6); x.lineTo(33 + i * 36, 40); x.stroke(); x.restore(); } }, { line: 5 });
/** 開頭畫面的按鈕，都用粉筆寫。n：敲了幾下 */
const goArt = (n) => chalk(262, 66, (x) => { x.save(); x.globalAlpha *= .72; x.stroke(new Path2D('M9 11C80 6 190 10 252 7M253 5C250 23 255 43 251 59M254 57C180 61 70 56 7 60M10 63C13 43 7 25 11 6')); x.restore(); x.font = '29px Iansui'; x.textBaseline = 'middle'; x.fillText('敲三下門', 30, 35); for (let i = 0; i < 3; i++) { x.save(); x.globalAlpha *= i < n ? 1 : .32; x.lineWidth *= i < n ? 1.7 : 1.2; x.beginPath(); x.moveTo(190 + i * 17, 20); x.lineTo(185 + i * 17, 48); x.stroke(); x.restore(); } }, { line: 2.4, grit: .7, scale: 3 });
const wordArt = (t) => { const w = t.length * 19 + 8; return chalk(w, 46, (x) => { x.font = '19px Iansui'; x.textBaseline = 'middle'; x.fillText(t, 4, 21); x.globalAlpha *= .4; x.beginPath(); x.moveTo(4, 36); x.quadraticCurveTo(w / 2, 34, w - 4, 36); x.stroke(); }, { line: 1.3, grit: .35, rough: .3, scale: 3 }); };
const cover = createCover($('title'), { calm: () => SET.calm || matchMedia('(prefers-reduced-motion:reduce)').matches, still: Q.has('still') });
async function titleScreen() { const draw = () => { $('start').replaceChildren(goArt(knocks)); for (const [b, t] of [['toLevels', '選關卡'], ['toHelp', '操作手冊'], ['toSet', '設定'], ['toMade', '關於遊戲']]) $(b).replaceChildren(wordArt(t)); }; draw(); try { await Promise.race([document.fonts.load('29px Iansui', '敲三下門'), new Promise((r) => setTimeout(r, 2500))]); } catch {} draw(); $('endLogo').replaceChildren(lettering('第三聲', Math.min(150, innerWidth * .24, innerHeight * .26))); $('again').append(ringed('again', 92)); document.body.dataset.title = 'ready'; }
titleScreen();
/** 敲第 n 關的門。敲一下燈就暗一下，第三下全暗，然後進去 */
function knock(n, d) {
  if (knocks >= 3) return; audio.start(); if (level !== n) knocks = 0; level = n; knocks++; audio.sfx.tap(); audio.sfx.steps(1, .5); cover.knock(); d.classList.remove('hit'); void d.offsetWidth; d.classList.add('hit');
  $('start').replaceChildren(goArt(n === 1 ? knocks : 0)); $('ticks')?.replaceChildren(ticks(knocks)); for (const o of document.querySelectorAll('#doors button')) o.classList.toggle('other', o !== d && d !== $('start'));
  if (knocks === 3) { cover.out(); setTimeout(() => { menu.close(); level > 1 ? enter(level, false) : begin(false); }, 700); }
}
$('start').onclick = () => knock(1, $('start'));
/** 選關卡那一頁的四扇門 */
const levelDoors = () => { if (knocks < 3) { knocks = 0; $('start').replaceChildren(goArt(0)); } const k = Math.min(1, innerWidth / (innerWidth > innerHeight ? 900 : 480), innerHeight / (innerWidth > innerHeight ? 560 : 860)), t = document.createElement('div'); t.id = 'ticks'; t.append(ticks(0)); return [...[1, 2, 3, 4].map((n) => { const b = document.createElement('button'), s = document.createElement('span'); b.id = 'door' + n; b.setAttribute('aria-label', `敲三下門，開始第${'一二三四'[n - 1]}關`); s.textContent = `第${'一二三四'[n - 1]}關`; b.append(doorArt(n, k, n > 1 && !saved(n - 1)), s); b.onclick = () => knock(n, b); return b; }), t]; };
const play = (fast) => { $('cover').classList.add('clear'); $('hud').hidden = false; document.body.classList.add('playing'); hands.enabled = true; state.start(fast); };
function begin(fast) {
  remember(1); upTo(1); drawCard(); W.card.material.map.needsUpdate = true; found.length = 0;
  $('title').hidden = true;
  if (fast) return play(true); const main = state; $('cover').classList.add('clear'); hands.enabled = false;
  const intro = createIntro({ W, scene, root, look, body, views, setPlace, fadeEl: $('fade'), H: W.hall, C: W.cellar, hold: (dt) => main.hold(dt) }, (cut) => { removeEventListener('pointerdown', skip); removeEventListener('keydown', skip); $('skip').hidden = true; intro.restore(); state = main; hallWays(); setPlace(HOME, [0, .95, 0, -.2]); root.visible = true; play(); if (cut) tween(900, (t) => { $('fade').style.opacity = 1 - t; }, (t) => t); }), skip = () => { if (intro.t > .8) intro.end(true); };
  state = intro; $('skip').hidden = false; addEventListener('pointerdown', skip); addEventListener('keydown', skip);
}
/** 第一關時，書房外面要畫哪些 */
function hallWays() { const H = W.hall, C = W.cellar; W.landing.visible = H.up.visible = H.loft.visible = C.g.visible = C.store.visible = C.shaft.visible = false; H.low.visible = H.well.visible = true; }
$('again').onclick = () => location.reload();
// ── 暫停、設定、從上次那一關開始 ──
const playing = () => document.body.classList.contains('playing') && !$('hud').hidden; let paused = false;
const remember = (n) => { try { localStorage.setItem('third-knock-at', n); } catch {} }, lastAt = () => { try { return clamp(+localStorage.getItem('third-knock-at') || 1, 1, 4); } catch { return 1; } };
const leave = (n) => { audio.forget(); try { n ? sessionStorage.setItem('third-knock-go', n) : sessionStorage.removeItem('third-knock-go'); } catch {} if (!Q.has('level') && !Q.has('skip')) return location.reload(); Q.delete('level'); Q.delete('skip'); location.search = Q; };
const menu = setupMenu($('menu'), { touch: mobile, doors: levelDoors, me: () => playing() ? [body.pos.x, place.floor, body.pos.z] : null, level: () => level, tap: () => { audio.start(); audio.hush(false); audio.sfx.tap(); }, en: showEn, sample: (k) => { if (['master', 'sfx'].includes(k)) audio.sfx.knock(); if (k === 'voice') audio.voice('man', 'You came.'); },
  closed() { paused = false; audio.hush(false); keys.clear(); center0(); prev = performance.now(); }, restart: () => leave(level), title: () => leave(0), wipe() { for (const k of ['1', '2', '3', '4', 'ends', 'clues', 'rules', 'at']) try { localStorage.removeItem('third-knock-' + k); } catch {} leave(0); } });
const pause = () => { if (paused || !playing()) return; paused = true; keys.clear(); center0(); audio.hush(true); menu.open('pause'); };
$('menuBtn').append(menuIcon()); $('menuBtn').onclick = pause; for (const [b, p] of [['toSet', 'set'], ['toHelp', 'help'], ['toMade', 'made'], ['toMap', 'map'], ['toLevels', 'levels']]) $(b).onclick = () => { audio.start(); menu.open(p); };
addEventListener('visibilitychange', () => { if (!document.hidden) return paused || audio.hush(false); if (playing() && hands.enabled) pause(); audio.hush(true); });
{ let go = 0; try { go = +sessionStorage.getItem('third-knock-go') || 0; sessionStorage.removeItem('third-knock-go'); } catch {} const n = clamp(go || lastAt(), 1, 4), b = $('resume'); if (go || n > 1) { b.hidden = false; b.textContent = (go ? '點一下，重新開始第' : '從第') + '一二三四'[n - 1] + (go ? '關' : '關開始'); b.onclick = () => { if (knocks >= 3) return; knocks = 3; level = n; audio.start(); audio.sfx.knock(); cover.out(); setTimeout(() => n > 1 ? enter(n, false) : begin(false), 600); }; } }
/** 手把：標準配置。左邊走、右邊看，A 拿、X 看、B 蹲下、Y 筆記、Start 暫停 */
const pad = { was: [], tick(dt) {
  const g = [...(navigator.getGamepads?.() ?? [])].find((v) => v?.connected && v.buttons.length > 9); if (!g) return; const dz = (v) => Math.abs(v) < .18 ? 0 : (v - Math.sign(v) * .18) / .82, hit = (i) => g.buttons[i]?.pressed && !this.was[i];
  if (menu.on) { if (hit(1) || hit(9)) menu.back(); else menu.nudge(hit(15) - hit(14) | 0, hit(13) - hit(12) | 0, hit(0)); }
  else if (playing()) { if (stick.id === null) { const x = dz(g.axes[0]), y = dz(g.axes[1]); if (x || y || this.go) { stick.x = x; stick.y = y; this.go = !!(x || y); if (this.go) mode = 'pad'; } } const a = dz(g.axes[2] ?? 0), b = dz(g.axes[3] ?? 0); if (a || b) { mode = 'pad'; if (!focused && !gliding) { if (route) route.look = false; turning?.(); look.yaw -= a * dt * 2.3 * SET.sens * (SET.invertX ? -1 : 1); look.pitch = clamp(look.pitch - b * dt * 1.7 * SET.sens * (SET.invert ? -1 : 1), -1.2, .75); } }
    const sheet = document.querySelector('.sheet:not([hidden])'); if (sheet) { if (hit(0) || hit(1) || hit(3)) sheet.hidden = true; } else { if (hit(0)) grab(); if (hit(2)) inspect(); if (hit(1)) focused ? focus(null) : hands.enabled && squat(); if (hit(3)) $('notesBtn').click(); } if (hit(9)) pause(); }
  this.was = g.buttons.map((v) => v.pressed);
} };
// 玩完過的人，標題右上角可以回去看結局
if (lastEnd()) { $('seen').hidden = false; $('seen').onclick = () => credits(lastEnd(), {}); }

// ── 換到後面的關卡：同一個場景接著演，不重新載入 ──
const SETUP = { 2: setupLevel2, 3: setupLevel3, 4: setupLevel4 };
function enter(n, fast) {
  $('title').hidden = $('end').hidden = true; tweens.length = timers.length = 0; if (focused) focus(null); tweens.length = 0; gliding = false; hands.cancel(); hands.things = []; hands.items = []; hands.magnets = []; body.crouch = false; body.stand = EYE.y; $('crouch').classList.remove('on'); $('grab').classList.remove('on'); bubble.classList.remove('on'); document.body.classList.remove('peek'); ui.strip(null); state.leave?.(); lampLevel = 1; level = n; scene.position.y = 0;
  for (const o of [...scene.children]) if (o !== root && !o.isLight && o !== W.moon.target && !o.userData.stay) root.add(o);
  { const H = W.hall, g = H.gate; if (g.scale.x < 1 && n === 2) { g.scale.x = 1; g.position.z += .38; H.lock.visible = true; } H.small.visible = true; }
  state = SETUP[n]({ W, scene, root, renderer, hands, ui, tween, later, focus, finish, finale, setPlace, look, body, views, walkTo, follow, turnTo, squat: (on) => { if (body.crouch !== on) squat(); }, one: saved(1) ?? {}, saved }); ui.gloves(!!saved(1)?.swept?.gloves); ui.pocket(hands.items);
  remember(n); upTo(n); drawCard(); W.card.material.map.needsUpdate = W.card.material.emissiveMap.needsUpdate = true; ui.note(ui.rules);
  if (fast) play(); else setTimeout(play, 500);
}
const enter2 = (fast) => enter(2, fast);

// ── 結尾：三樣東西，一個口袋 ──
function finish({ options, save, next }) {
  $('hud').hidden = true; document.body.classList.remove('playing'); $('cover').classList.remove('clear'); audio.sfx.power(); const over = () => { if (next) return enter(level + 1, false); $('pick').hidden = true; $('credits').hidden = false; };
  setTimeout(() => { $('end').hidden = $('pick').hidden = false; $('credits').hidden = true; $('choices').replaceChildren(...options.map((o, i) => { const b = document.createElement('button'), im = new Image(); im.src = src(o); im.alt = ''; b.setAttribute('aria-label', '帶走' + o.name); b.style.transform = `rotate(${[-4, 1, 4][i]}deg)`; b.append(im); b.onclick = () => { if (b.parentNode.dataset.done) return; b.parentNode.dataset.done = 1; try { localStorage.setItem('third-knock-' + level, JSON.stringify({ take: o.id, ...save })); } catch {} audio.sfx.cloth(); [...$('choices').children].forEach((c) => c.classList.toggle('gone', c !== b)); b.classList.add('taken'); setTimeout(over, 1500); }; return b; })); delete $('choices').dataset.done; $('pouch').replaceChildren(chalk(220, 120, (x) => x.stroke(new Path2D('M34 12h152v22H34zM38 34l2 50c0 16 26 28 70 28s70-12 70-28l2-50M50 44l1 36M170 44l-1 36M62 96c26 8 70 8 96 0')), { line: 4 })); if (!options.length) over(); }, 1700);
}

/** 全劇終：結局的畫面，加上三個結局的小框，看過的才會亮 */
function credits(id, o) { $('title').hidden = true; $('end').hidden = false; $('pick').hidden = true; $('credits').hidden = false; $('endLogo').hidden = true; showEnding($('ending'), id, { tap: () => { audio.start(); audio.sfx.paper(); }, ...o }); }
function finale(id, art, proof) {
  let seen = []; try { seen = JSON.parse(localStorage.getItem('third-knock-ends')) ?? []; if (!seen.includes(id)) seen.push(id); localStorage.setItem('third-knock-ends', JSON.stringify(seen)); localStorage.setItem('third-knock-4', JSON.stringify({ ending: id })); } catch { seen = [id]; }
  $('hud').hidden = true; document.body.classList.remove('playing'); $('cover').classList.remove('clear');
  setTimeout(() => credits(id, { art, seen, proof }), 1500);
}

let state = setupPuzzle({ W, scene, hands, ui, tween, later, focus, body, look, views, finish: ({ options, swept }) => finish({ options, save: { swept }, next: true }) });

// ── 每一格 ──
let prev = performance.now(), clock = 0, tick = 0, slow = 0, frames = 0, lampLevel = 1; const guide = $('guide'), arts = {}; const tmp = V(0, 0, 0);
function step(dt, now) {
  if (paused) return;
  clock += dt; for (let i = timers.length - 1; i >= 0; i--) if ((timers[i].t -= dt) <= 0) { const [m] = timers.splice(i, 1); m.f(); }
  for (let i = tweens.length - 1; i >= 0; i--) { const w = tweens[i]; w.t += dt * 1000; const k = Math.min(1, w.t / w.ms); w.f(w.e(k)); if (k >= 1) tweens.splice(tweens.indexOf(w), 1); }
  walk(dt); if (sayT > 0 && (sayT -= dt) <= 0) bubble.classList.remove('on');
  if (!views.walls && !focused) for (const p of hands.ptr.values()) if (p.o?.held === p.id && p.px !== undefined && !p.overPocket) {        // 拿著東西靠近畫面邊緣 → 轉頭
    const m = Math.min(80, innerWidth * .13), ex = p.px < m ? 1 : p.px > innerWidth - m ? -1 : 0, ey = p.py < m ? 1 : p.py > innerHeight - m * .6 ? -1 : 0;
    if (ex || ey) { look.yaw += ex * dt * 1.1; look.pitch = clamp(look.pitch + ey * dt * .8, -1.2, .75); } p.ray.copy(views.ray(p.px, p.py));
  }
  W.near.position.copy(look.pos).y += .12; const lit = state.dark ? (state.lit ? .85 : .16) : state.lampOn ? 1 : .4; W.near.intensity += ((focused ? 1.25 * focusDist * focusDist * (focused === W.painting ? 1.7 : focused === W.chest ? 2.6 : .55) : .2) * lit - W.near.intensity) * Math.min(1, dt * 6);
  const kick = state.kick; if (kick) { look.pos.y += kick.y; look.pitch += kick.p; look.yaw += kick.w ?? 0; } lensStep(dt); views.update(look); if (kick) { look.pos.y -= kick.y; look.pitch -= kick.p; look.yaw -= kick.w ?? 0; } if (btn()) hands.move('btn', center(), 0); hands.step(dt, views.camera, ROOM); state.step(dt);
  const f = (SET.calm ? .25 : 1) * (Math.sin(now * .011) * .05 + Math.sin(now * .027) * .04 + (Math.random() - .5) * .05), dip = SET.calm ? 1 : state.flash ? 1 - .8 * state.flash * (.6 + .4 * Math.sin(now * .05)) : 1, L = state.dark ? 0 : state.lampOn * lampLevel * (state.sputter && !SET.calm ? (Math.sin(now * .043) + Math.sin(now * .071) > .1 ? 1 : .12) : 1), cd = state.dark && state.lit;
  W.lampLight.intensity = cd ? 3.1 * (1 + f) * dip : 5.4 * L * dip; W.lampLight.color.set(cd ? 0xff9a48 : 0xffae5c); W.candleLight.intensity = state.lit && !cd ? 1.5 * (1 + f) : 0; if (!state.dark) W.bulb.material.color.set(L > .5 ? 0xffe2ae : 0x2a2622);
  W.fill.intensity = (state.dark ? (state.lit ? .7 : .22) : .5 + 2.6 * L) * dip; W.hemi.intensity = (state.dark ? .62 : .5 + .75 * L) * dip; scene.environmentIntensity = state.dark ? .22 : .5;
  for (const x of [W.candleFlame, W.matchFlame]) { x.userData.f.scale.y = x.userData.s * (1 + f * 1.6); x.userData.f.material.rotation = f * .5 - (state.lean ?? 0); }
  state.lights?.(f, now);
  W.dust.rotation.y = Math.sin(now * .00006) * .1; W.dust.position.y = Math.sin(now * .0002) * .05;
}
const pocketEl = $('pocket');
function glow(now) {                                          // 該圈哪一樣、箭頭放哪裡
  if (tick % 5 === 0) { if (mode === 'pad' && !views.walls) { sight(); hover = null; } else { aim = null; hover = mouse && !hands.ptr.size && hands.enabled ? probe(views.ray(...mouse)) : null; canvas.classList.toggle('over', !!hover); } $('grab').classList.toggle('none', mode === 'pad' && !aim && !btn()); }
  const h = (aim ?? hover)?.o, t = state.target(), hint = t && state.idle > (t.wait ?? 9) * patience() && (!focused || t.near) ? t : null; const list = [];
  if (h && !h.noGlow && h.held == null && !focused) list.push(h.object); if (hint?.o && hint.o !== h?.object) list.push(hint.o); if (hint?.also?.visible && hint.also !== h?.object) list.push(hint.also);
  $('crouch').classList.toggle('pulse', hint?.icon === 'crouch' && !body.crouch);
  for (const s of pocketEl.children) s.classList.toggle('pulse', hint?.pocket === s.dataset.item);
  if (hint?.o && hint.icon && !views.walls) { hint.o.getWorldPosition(tmp); tmp.y += hint.dy !== undefined ? hint.dy : hint.o === W.chair ? .75 : hint.o === W.door ? 1.25 : hint.o === W.drawer ? -.18 : .22; if (hint.o === W.door) tmp.x -= .35; tmp.project(views.camera); const on = tmp.z < 1, x = clamp((tmp.x + 1) / 2 * innerWidth, 60, innerWidth - 60), y = clamp((1 - tmp.y) / 2 * innerHeight, 70, innerHeight - 90); const off = !on || Math.abs(tmp.x) > 1; const name = off ? 'left' : hint.icon; arts[name] ??= icon(name, 58); if (guide.firstChild !== arts[name]) guide.replaceChildren(arts[name]); const right = on ? tmp.x > 0 : tmp.x < 0; guide.style.transform = `translate(${off ? (right ? innerWidth - 70 : 70) : x}px,${off ? innerHeight * .5 : y}px) scale(${off && right ? -1 : 1},1)`; guide.hidden = false; } else guide.hidden = true;
  outline.alpha = .6 + Math.sin(now * .004) * .12; return list;
}
const lampAt = V(0, 0, 0); let glowing = []; views.overlay = (cam, rect) => outline.draw(glowing, scene, cam, clock, rect);
function frame() {
  const now = performance.now(), raw = (now - prev) / 1000, dt = Math.min(.05, raw); prev = now; tick++; if (!$('title').hidden && tick > 30 && tick % 30 && !Q.has('still')) return pad.tick(dt);      // 標題蓋著的時候，後面的 3D 不用一直畫
  pad.tick(dt); step(dt, now); glowing = hands.enabled ? glow(now) : (guide.hidden = true, []);
  // 影子很貴：火光沒移動就不重算，手機最多隔兩格算一次
  W.lampLight.getWorldPosition(tmp); const shift = tmp.distanceToSquared(lampAt) > 2e-5; if ((tweens.length || hands.ptr.size || state.moving || shift || tick % 10 === 0) && (!mobile || tick % 3 === 0) || tick < 6) { renderer.shadowMap.needsUpdate = true; lampAt.copy(tmp); } views.render();
  frames++; slow += raw; if (frames === 90) { const a = slow / frames; if (a > .03 && ratio > .8) { ratio = Math.max(.8, ratio * .8); renderer.setPixelRatio(ratio); views.resize(); } frames = 0; slow = 0; }   // 跑不動就自動降解析度
}
document.body.classList.toggle('pad', mobile); addEventListener('resize', views.resize); views.resize(); views.update(look); if (!Q.has('still')) renderer.setAnimationLoop(frame);
if (Q.has('sensor')) connectSensors(Q.get('sensor') || 'ws://localhost:8765', hands, views, ui);

window.game = { renderer, step, frame, W, hands, look, body, views, get state() { return state; }, enter, enter2, scene, focus, begin, grab, inspect, walkTo, stick, THREE, get walking() { return !!route; } };
if (SETUP[Q.get('level')]) enter(+Q.get('level'), true); else if (Q.has('skip')) begin(true);
