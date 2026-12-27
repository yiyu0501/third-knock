// 開場：從一樓大門走進來，打開二樓的信箱，聽到樓上電話在響，走上去，一路走進書房。三十秒，點一下可以跳過。
// 會經過空的樓梯轉角：後來有人倒在那裡，玩家就知道是後來才發生的。中間不切畫面，走到書房就直接開始。
import * as THREE from 'three';
import { rise, back } from './hall.js';
import { canvas, kraft } from './textures.js';
import { sfx } from './audio.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), E = (x, y, z) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, 'YXZ')), PI = Math.PI, clamp = THREE.MathUtils.clamp, soft = (t) => t * t * (3 - 2 * t), span = (t, a, b) => soft(clamp((t - a) / (b - a), 0, 1));
/** 一小疊鈔票：舊紙、細線花紋、綁一條紙帶 */
const notes = () => canvas(540, 330, (x) => {
  for (let i = 7; i >= 0; i--) { x.save(); x.translate(270 + (i % 3 - 1) * 5, 150 + i * 5); x.rotate((i % 3 - 1) * .02); x.fillStyle = i ? ['#a89a7c', '#97896c', '#b0a284'][i % 3] : '#bdb091'; x.fillRect(-240, -118, 480, 236); x.strokeStyle = 'rgba(50,38,24,.5)'; x.lineWidth = 1.4; x.strokeRect(-240, -118, 480, 236);
    if (!i) { x.strokeStyle = 'rgba(112,44,34,.75)'; x.lineWidth = 5; x.strokeRect(-222, -100, 444, 200); x.lineWidth = 1; x.strokeRect(-212, -90, 424, 180); for (let k = 0; k < 34; k++) { x.strokeStyle = `rgba(112,44,34,${.16 + (k % 3) * .07})`; x.beginPath(); for (let u = -208; u <= 208; u += 6) x.lineTo(u, Math.sin(u * .045 + k * .37) * (16 + k * 1.9)); x.stroke(); } for (const u of [-150, 150]) for (let k = 0; k < 18; k++) { x.strokeStyle = 'rgba(112,44,34,.4)'; x.beginPath(); x.ellipse(u, 0, 44, 15, k * PI / 18, 0, 7); x.stroke(); } x.fillStyle = 'rgba(112,44,34,.85)'; x.font = 'bold 34px Georgia,serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; for (const [u, v] of [[-178, -66], [178, 66]]) x.fillText('100', u, v); }
    x.restore(); }
  const g = x.createLinearGradient(222, 0, 322, 0); g.addColorStop(0, '#b9ad90'); g.addColorStop(.5, '#e2d8bd'); g.addColorStop(1, '#a89b7e'); x.fillStyle = g; x.fillRect(222, 30, 96, 272); x.strokeStyle = 'rgba(60,44,26,.4)'; x.lineWidth = 1.5; x.strokeRect(222, 30, 96, 272);
});
const EW = .2, EH = .139;
/** 信封：後面一片、前面一片（上面開口）、會翻開的封口。東西夾在兩片中間，真的從裡面抽出來 */
function makeEnvelope(photoCanvas) {
  const tex = (c) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }, mat = (c, e = .1) => { const map = tex(c); return new THREE.MeshStandardMaterial({ map, roughness: .92, side: THREE.DoubleSide, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: e }); };
  const poly = (pts, m) => { const g = new THREE.ShapeGeometry(new THREE.Shape(pts.map(([a, b]) => new THREE.Vector2(a, b))), 12), p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / EW + .5, p.getY(i) / EH + .5); const o = new THREE.Mesh(g, m); o.castShadow = true; return o; };
  const g = new THREE.Group(), w = EW / 2, h = EH / 2, paper = mat(kraft(true)), inner = mat(kraft(false), .04), curve = [[-.012, .004], [-.006, -.001], [0, -.003], [.006, -.001], [.012, .004]];
  const bk = poly([[-w, -h], [w, -h], [w, h], [-w, h]], inner); bk.position.z = -.003; const ft = poly([[-w, -h], [w, -h], [w, h], ...curve.toReversed(), [-w, h]], paper); ft.position.z = .003;
  const flap = new THREE.Group(); flap.position.set(0, h, .0036); const f = poly([[-w, h], ...curve.map(([a, b]) => [a, b - .012]), [w, h]], paper); f.position.y = -h; flap.add(f); g.add(bk, ft, flap);
  const thing = (c, a, b) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(a, b), mat(c, .2)); o.castShadow = true; g.add(o); return o; }, photo = thing(photoCanvas, .168, .131), cash = thing(notes(), .15, .0917); photo.position.z = -.0005; cash.position.z = -.0018; g.visible = false; return { g, flap, photo, cash };
}
export function createIntro({ W, scene, root, look, body, views, setPlace, fadeEl, H, C, hold }, done) {
  const walls = views.walls, S = { idle: 0, t: 0, dark: false, lit: false, lampOn: 1, target: () => null, moving: true }, place = { floor: -3, yaw: 0, turn: true, free: () => true }, keep = { hall: W.hallLight.position.clone(), k: W.hallLight.intensity, fill: W.fill.position.clone() };
  const env = makeEnvelope(W.photo.userData.canvas), BOX = V(2.4, -3 + 1.41, -4.28); scene.add(env.g); W.news.visible = false;
  H.gateOpen(1);                                                                          // 走上來的時候，鐵門是開著的
  const bars = walls ? [] : ['top', 'bottom'].map((k) => { const o = document.createElement('div'); o.className = 'bar ' + k; document.body.append(o); return o; });
  /** [秒, x, z, 看的方向, 上下] 路上的每一個點。鏡頭會慢半拍跟上去，所以不會一頓一頓 */
  const K = [[0, 1.75, -3.98, 1.72, .1], [2.6, 1.35, -3.82, 1.62, .13], [4.6, 2.32, -3.5, -.06, -.07], [12.6, 2.34, -3.52, -.08, -.1], [14.2, 1.3, -3.72, 1.5, .1], [15.7, -.25, -3.88, PI / 2, .22], [18.4, -2.35, -3.9, PI * .42, .04], [19.5, -2.9, -3.42, .06, -.02], [20.7, -2.95, -3.3, -.06, -.02], [21.8, -2.68, -2.98, PI * -.55, .2], [24.4, -.35, -2.94, PI * -.54, .06], [25.8, .85, -3.12, PI * -.76, -.02], [26.8, 1.17, -2.75, PI * -1.02, -.05], [28.2, 1.08, -1.3, PI * -1.34, -.1], [29.6, .45, .35, PI * -1.62, -.12], [31.2, 0, .95, PI * -1.99, -.2], [32, 0, .95, PI * -2, -.2]];
  const END = walls ? 23 : K.at(-1)[0], STILL = [[0, [2.0, 0, -2.6], 0, -3], [12.8, [-.9, 0, -3.1], PI / 2, -1.05], [18.2, [1.2, 0, -5.1], PI, 0]];
  const floorAt = (x, z, up) => x > -.36 ? (up ? 0 : -3) : z < -3.45 ? -3 + rise(x) : -1.5 + back(x);
  const heard = new Set(), cue = (t, f) => { if (S.t >= t && !heard.has(t)) { heard.add(t); f(); } };
  const at = { x: K[0][1], z: K[0][2], yaw: K[0][3], pitch: K[0][4] }; let over = false;
  S.show = () => { root.visible = walls ? S.t > 13 : place.floor > -1.7; H.low.visible = H.well.visible = C.g.visible = true; for (const o of C.lint) o.visible = true; C.store.visible = C.shaft.visible = H.up.visible = H.loft.visible = false; W.landing.visible = false; };
  S.end = (cut) => { if (over) return; over = true; scene.remove(env.g); C.mailDoor.rotation.y = 0; W.news.visible = true; for (const o of bars) { o.classList.add('off'); setTimeout(() => o.remove(), 900); } if (cut || walls) fadeEl.style.opacity = 1; done(cut || walls); };
  S.step = (dt) => {
    if (over) return; S.t += dt; const t = S.t; S.show(); cue(.05, sfx.creak); cue(1.2, sfx.shut); cue(4.9, sfx.rattle); cue(5.2, sfx.creak); cue(6.0, sfx.paper); cue(7.1, sfx.paper); cue(7.8, sfx.paper); cue(9.9, sfx.paper); cue(12.2, sfx.shut); for (let i = 0; i < 9; i++) cue(2.2 + i * 3.1, () => sfx.ring(clamp(.3 + (place.floor + 3) * .2 + (t > 26 ? .15 : 0), .3, 1)));
    if (walls) { fadeEl.style.opacity = Math.max(clamp(1 - t / 1.2, 0, 1), clamp((t - END + .7) / .6, 0, 1)); const i = STILL.findLastIndex((s) => t >= s[0]), [a, eye, yw, fl] = STILL[i], n = STILL[i + 1]?.[0] ?? END; if (S.i !== i) { S.i = i; place.floor = fl; place.yaw = yw; setPlace({ ...place, eye }, [0, 0, 0, 0]); if (i) cue(a, () => sfx.steps(5, .14, .3)); } fadeEl.style.opacity = Math.max(clamp(1 - (t - a) / .8, 0, 1), clamp((t - n + .7) / .6, 0, 1)); }
    else {
      fadeEl.style.opacity = clamp(1 - t / 1.8, 0, 1); let i = 0; while (i < K.length - 2 && t > K[i + 1][0]) i++; const A = K[i], B = K[i + 1], k = clamp((t - A[0]) / (B[0] - A[0]), 0, 1), l = (n) => A[n] + (B[n] - A[n]) * k, e = 1 - Math.exp(-dt * 4.2), r = 1 - Math.exp(-dt * 3.6), px = at.x, pz = at.z;
      at.x += (l(1) - at.x) * e; at.z += (l(2) - at.z) * e; at.yaw += (l(3) - at.yaw) * r; at.pitch += (l(4) - at.pitch) * r; if (END - t < .7) { const f = 1 - Math.exp(-dt * 9); at.x += (0 - at.x) * f; at.z += (.95 - at.z) * f; at.yaw += (PI * -2 - at.yaw) * f; at.pitch += (-.2 - at.pitch) * f; }
      body.pos.set(at.x, 0, at.z); place.floor += (floorAt(at.x, at.z, t > 22) - place.floor) * (1 - Math.exp(-dt * 9)); const sp = Math.hypot(at.x - px, at.z - pz) / Math.max(dt, .001); look.yaw = at.yaw + Math.sin(t * .7) * .006; look.pitch = at.pitch + Math.sin(t * .9) * .005; body.bob += sp * dt * 5.4; if (sp > .3 && Math.floor(body.bob / PI) !== body.foot) { body.foot = Math.floor(body.bob / PI); sfx.foot(); }
    }
    letter(t); if (!walls && t > END - 2.6) { W.news.visible = true; hold(0); W.news.position.y -= (1 - span(t, END - 2.6, END - 1)) * .5; }
    if (t >= END) S.end();
  };
  /** 信箱門打開 → 信封拿到眼前 → 翻開封口 → 抽出照片看一下、放回去 → 露出一疊錢 → 收進口袋 */
  function letter(t) {
    C.mailDoor.rotation.y = -1.95 * (span(t, 5.0, 5.9) - span(t, 11.6, 12.3)); const m = walls ? 1.9 : 1, q = E(walls ? 0 : look.pitch, walls ? views.base : look.yaw, 0), eye = (x, y, z) => V(x, y, z).multiplyScalar(m).applyQuaternion(q).add(look.pos), n = clamp(views.aspect() / .9, .62, 1), g = env.g, a = span(t, 5.7, 7.0), z = span(t, 11.2, 12.1), sway = Math.sin(t * 1.1) * .012;
    g.visible = t > 5.7 && z < 1; g.scale.setScalar(m); g.position.lerpVectors(BOX, eye(0, -.085 - z * .5, -.5 / Math.sqrt(n)), a); g.position.y += Math.sin(a * PI) * .05; g.quaternion.slerpQuaternions(E(0, 0, 0), q.clone().multiply(E(-.2 + sway, .1 + sway, .035 - z * .3)), a);
    { const w = span(t, 7.0, 7.7); env.flap.rotation.x = -3.19 * w; env.flap.position.z = .0036 - .009 * w; } const o = span(t, 7.7, 8.5), f = span(t, 8.3, 9.1), d = span(t, 10.0, 10.8), p = env.photo; p.position.set(-.012 * f - .035 * d, .137 * o - .062 * f + .066 * d, -.0005 + .18 * f - .15 * d); p.rotation.set(.16 * f, -.08 * f, .05 * f + .09 * d); env.cash.position.set(.02 * d, .068 * d, -.0018); env.cash.rotation.z = -.05 * d;
  }
  // 一樓暗、樓上亮：燈固定在天花板，不跟著人跑。看信的時候手邊亮一點，進書房以後慢慢換成書房的光
  S.lights = () => { const t = S.t, k = walls ? 0 : span(t, 26, 30), up = walls ? (t > 18 ? 1 : 0) : span(t, 17.5, 23.5), a = W.hallLight.position, near = span(t, 5.6, 7) - span(t, 11.4, 12.4), fk = W.fill.intensity; a.set(1.5 - .2 * up, -.5 + 2.7 * up, -3.35).lerp(keep.hall, k); W.hallLight.intensity = (1.15 + .5 * up) * (1 - k) + keep.k * k; W.fill.position.set(-.1 + .7 * up, .1 + 2 * up, -3.3).lerp(keep.fill, k); W.fill.intensity = (2.6 - .7 * up) * (1 - k) + fk * k; W.moon.intensity = 14; W.moon.position.y = 2.55; W.near.intensity = .22 + near * .38; };
  S.restore = () => { W.hallLight.position.copy(keep.hall); W.hallLight.intensity = keep.k; W.fill.position.copy(keep.fill); };
  setPlace(place, [at.x, at.z, at.yaw, at.pitch]); return S;
}
