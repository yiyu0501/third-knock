// 第一關裡的怪事，都是老人：從三樓地板的洞往下看、出聲叫你回家；門關著的時候來門外，留下一個斜斜的影子。
// 玩家在第一關從頭到尾看不到他本人。
// 一定先有聲音、再慢慢出現，不突然跳出來。
import * as THREE from 'three';
import { HOLE } from './hall.js';
import { canvas, slant, headShade, peeper } from './textures.js';
import { chalk } from './chalk.js';
import { sfx } from './audio.js';
import { ME } from './lang.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
/** 天花板的洞。樓上有光；有人在看的時候會暗下來。四關都在 */
export function addHole(W, root) {
  const g = new THREE.Group(); g.position.set(HOLE[0], 2.694, HOLE[1]); g.rotation.x = Math.PI / 2; root.add(g); g.userData.stay = true;
  const c = canvas(128, 128, (x) => { x.fillStyle = '#120c07'; x.beginPath(); for (let i = 0; i < 22; i++) { const a = i / 22 * Math.PI * 2, r = 52 + Math.sin(i * 4.1) * 6; x.lineTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r); } x.fill(); const q = x.createRadialGradient(64, 64, 4, 64, 64, 44); q.addColorStop(0, '#ffc77a'); q.addColorStop(.7, '#a8652c'); q.addColorStop(1, 'rgba(60,30,10,0)'); x.fillStyle = q; x.beginPath(); x.arc(64, 64, 44, 0, 7); x.fill(); }), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const rim = new THREE.Mesh(new THREE.PlaneGeometry(.26, .26), new THREE.MeshBasicMaterial({ map: t, transparent: true })); g.add(rim);
  const pt = new THREE.CanvasTexture(peeper()); pt.colorSpace = THREE.SRGBColorSpace; const face = new THREE.Mesh(new THREE.PlaneGeometry(.26, .26), new THREE.MeshBasicMaterial({ map: pt, transparent: true, opacity: 0, depthWrite: false })); face.position.z = .002; face.renderOrder = 2; g.add(face); const eye = new THREE.Object3D(); eye.position.set(HOLE[0], 2.69, HOLE[1]); eye.rotation.x = 1.12; root.add(eye);
  const dust = Array.from({ length: 12 }, (_, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(.012, .012), new THREE.MeshBasicMaterial({ color: 0xd8c39a, transparent: true, opacity: 0, side: THREE.DoubleSide })); m.userData = { a: i * 2.4, r: .02 + (i % 5) * .018, d: (i % 4) * .13 }; m.visible = false; root.add(m); return m; });
  W.hole = { object: g, eye, rim, dust, dark(v) { rim.material.color.setScalar(1 - .3 * v); face.material.opacity = v; },
    fall(tween) { dust.forEach((m) => { m.visible = true; tween(2600, (k) => { const q = Math.max(0, k - m.userData.d), y = 2.68 - q * q * 2.2 - q * .3; m.position.set(HOLE[0] + Math.cos(m.userData.a) * m.userData.r * (1 + q * 3), Math.max(.02, y), HOLE[1] + Math.sin(m.userData.a) * m.userData.r * (1 + q * 3)); m.material.opacity = k < m.userData.d ? 0 : .85 * (1 - k); m.rotation.y = q * 9; if (k === 1) m.visible = false; }, (k) => k); }); } };
  return W.hole;
}
/** 點洞、或樓上有腳步聲的時候：光被擋住一下，再回來 */
export const peer = (W, tween, later) => { const h = W.hole; if (h.busy) return false; h.busy = true; sfx.foot(); later(.5, () => tween(700, (t) => h.dark(t))); later(2.6, () => { tween(260, (t) => h.dark(1 - t)); sfx.slippers(2); h.fall(tween); }); later(4, () => { h.busy = false; }); return true; };

/** 門關著的時候，外面慢慢出現一個斜斜的影子。打開門，什麼都沒有。站著不動，他會塞一張紙進來。門開著就不會有影子 */
export function setupDoor({ W, scene, S, feet, slit, tween, later, ui, hands, body, ring }) {
  const D = { on: false, wait: 5, still: 0, n: 0, at: null, last: body.pos.clone() }, X = 1.19;
  const pc = canvas(360, 460, (x) => { x.fillStyle = '#d3c69f'; x.beginPath(); x.moveTo(10, 8); x.lineTo(348, 14); x.lineTo(352, 440); for (let i = 0; i <= 17; i++) x.lineTo(352 - i * 20, 446 + (i % 2) * 9); x.closePath(); x.fill(); x.drawImage(chalk(300, 380, (y) => { y.scale(6, 6); y.lineWidth /= 6; y.stroke(new Path2D('M9 20c0-11 32-11 32 0l-7 3-3-5H19l-3 5zM15 26h20l6 21H9zM25 33a5 5 0 1 1-.1 0')); y.lineWidth *= 1.7; y.stroke(new Path2D('M5 9l40 43M46 8L6 54')); }, { line: 9, color: '#1f3f86', scale: 1 }), 34, 38); x.globalAlpha = .55; x.fillStyle = '#2f6bd0'; for (const [a, b, r] of [[300, 400, 22], [318, 372, 9], [280, 424, 7]]) { x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); } }), tex = new THREE.CanvasTexture(pc); tex.colorSpace = THREE.SRGBColorSpace;
  const slip = new THREE.Mesh(new THREE.PlaneGeometry(.17, .217), new THREE.MeshStandardMaterial({ map: tex, roughness: .95, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: .16, side: THREE.DoubleSide, transparent: true, alphaTest: .4 })); slip.rotation.set(-Math.PI / 2, 0, .25); slip.position.set(X - .1, .014, -2.5); slip.visible = false; scene.add(slip);
  const item = { id: 'slip', name: '門縫塞進來的紙', still: true, object: new THREE.Object3D() }; item.object.userData.canvas = pc;
  const pick = () => { sfx.paper(); slip.visible = false; D.taken = true; S.idle = 0; ui.note(item); ui.clue('slip'); ui.read(item); }, hit = new THREE.Mesh(new THREE.BoxGeometry(.32, .36, .1), new THREE.MeshBasicMaterial({ visible: false })); slip.add(hit);
  hands.thing({ object: slip, name: 'slip', bias: .4, hits: [hit], when: () => slip.visible && !D.sliding, tap: pick, look: pick });
  // 走廊的光從門縫斜斜照進來，影子在光裡：遠遠就看得到。門上的氣窗也有
  const tx = (c) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
  const lean = (c, o) => { const g = new THREE.PlaneGeometry(1, 1, 10, 24), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i), v = p.getY(i) + .5; p.setXYZ(i, X + u * (.92 + v * .5) - v * 1.15, 0, -2.335 + v * 2.05); } g.computeBoundingSphere(); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: tx(c), transparent: true, depthWrite: false, opacity: 0, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); m.position.y = o; m.renderOrder = o > .045 ? 3 : 2; scene.add(m); return m; };
  const spill = lean(canvas(128, 256, (x) => { x.filter = 'blur(7px)'; const g = x.createLinearGradient(0, 256, 0, 0); g.addColorStop(0, 'rgba(150,190,230,.62)'); g.addColorStop(.5, 'rgba(140,180,222,.34)'); g.addColorStop(.85, 'rgba(140,180,222,.2)'); g.addColorStop(1, 'rgba(140,180,222,0)'); x.fillStyle = g; x.fillRect(12, 0, 104, 256); }), .042), shade = lean(slant(), .048);
  const pane = new THREE.Mesh(new THREE.PlaneGeometry(1.04, .366), new THREE.MeshBasicMaterial({ map: tx(headShade()), transparent: true, depthWrite: false, opacity: 0 })); W.transom.getWorldPosition(pane.position); pane.position.z += .006; pane.renderOrder = 2; scene.add(pane); D.shade = D.seen = 0;
  const place = (k) => { D.shade = k; }, _ = (k) => feet.forEach((f) => { f.position.x = X + f.userData.x - (1 - k) * .5; });
  D.come = () => { D.on = true; D.still = 0; D.n++; sfx.slippers(4); later(1.6, () => { if (D.on && S.closed) tween(1500, (t) => { if (D.on) place(t); }); }); };
  D.leave = () => { D.on = false; D.shade = 0; feet.forEach((f) => { f.position.x = 9; }); };
  /** 門一打開：影子馬上不見，走廊是空的 */
  D.opened = () => { D.wait = 6 + Math.random() * 5; if (!D.on) return; D.leave(); D.seen = 0; D.met = (D.met ?? 0) + 1; if (D.met === 1) later(4.2, () => { if (!S.call && !S.talking && !S.closed && !S.hasKey) ring([['man', 'Who was at the door?'], ['me', ME.nobody], ['man', "You're not finished."]]); }); };
  D.step = (dt) => {
    spill.material.opacity = slit.material.opacity * .85; D.seen += ((D.on ? D.shade : 0) - D.seen) * Math.min(1, dt * 5); shade.material.opacity = D.seen * .92; shade.position.x = Math.sin(S.t * .55) * .022; pane.material.opacity = D.seen * .8; pane.position.x = X + Math.sin(S.t * .55) * .03; if (D.on) _(D.shade);
    const moving = D.last.distanceTo(body.pos) > dt * .12; D.last.copy(body.pos);
    if (S.closed && !S.locked && !S.hasKey && !S.swinging) {
      if (!D.on) { D.wait -= dt; if (D.wait <= 0) D.come(); return; }
      const near = Math.hypot(body.pos.x - X, body.pos.z + 2.4) < 3.6; D.still = near && !moving && !S.talking ? D.still + dt : 0;
      if (D.still > 5 && !D.slid) { D.slid = D.sliding = true; slip.visible = true; sfx.paper(); tween(1300, (t) => { slip.position.z = -2.5 + .62 * t; if (t === 1) { D.sliding = false; S.idle = 99; } }); later(2.4, () => { if (D.on) { sfx.slippers(4); tween(1100, (t) => { if (D.on) place(1 - t); if (t === 1 && D.on) D.leave(); D.wait = 14; }); } }); }
    } else if (D.on && (S.locked || S.hasKey)) D.leave();
  };
  D.hint = () => slip.visible && !D.sliding ? { o: slip, icon: 'hand', wait: 3 } : null; D.item = item; D.slip = slip; D.clear = () => { for (const o of [spill, shade, pane, slip]) scene.remove(o); }; return D;
}
