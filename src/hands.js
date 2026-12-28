// 「手」：滑鼠、觸控、動捕都變成同一種東西——一條射線，加上有沒有握住。
// 每個 pointer id 是一隻手，所以多點觸控和多人都用同一套邏輯。
import * as THREE from 'three';

const ray = new THREE.Raycaster(), tmp = new THREE.Vector3();
const HAND = .95, G = 6.5, SLOP = { touch: 11, mouse: 7 };      // 手指會抖，動超過這麼多點才算滑
/** 真的能拖的東西（抽屜、密碼盤）。寫 drag() {} 的只是點一下就會動，不能拖 */
const drags = (o) => !!o.drag?.length;

export class Hands {
  constructor(world) { Object.assign(this, { reach: 2.7, back: 1.1, eye: null, world, only: null, things: [], items: [], magnets: [], ptr: new Map(), enabled: false, grip: .35, close: () => false, onLook() {}, onGrip() {}, onEmptyTap() {}, onDrop() {} }); }
  /** 固定物件：{ object, tap, start, drag, end, when } */
  thing(o) { this.things.push(o); return o; }
  /** 可拿起的物件：{ object, r 半高, flat 是否為紙, onTap, onLand(speed), onMove } */
  item(o) { for (const [k, v] of Object.entries({ vel: new THREE.Vector3(), held: null, where: 'hidden', bias: .12 })) o[k] ??= v; o.object.visible = o.where !== 'hidden' && o.where !== 'under'; this.items.push(o); return o; }
  place(o, pos, where = 'world') { o.object.position.copy(pos); o.vel.set(0, 0, 0); o.where = where; o.object.visible = true; o.rest = where !== 'world'; }
  pocket(o) { o.where = 'pocket'; o.held = null; o.object.visible = false; }

  hit(r, far = false) {
    let best = null;
    for (const o of [...this.items, ...this.things]) {
      if (this.only && !this.only.includes(o)) continue; if (o.held != null || o.where === 'hidden' || o.where === 'pocket' || (o.when && !o.when())) continue;
      for (const h of o.hits ?? [o.object]) {
        ray.ray.copy(r); const i = ray.intersectObject(h, true)[0];
        if (i && !(far && i.distance > this.reach) && (!best || i.distance - (o.bias ?? 0) < best.d)) best = { o, d: i.distance - (o.bias ?? 0), point: i.point, object: i.object };
      }
    }
    return best;
  }

  /** kind：touch 手指、mouse 滑鼠，沒寫就是動捕或觸控牆。
   *  手指滑過去永遠是轉頭；點一下是使用；按住不動 grip 秒才拿得起來。湊近看的時候不用轉頭，可以直接拖 */
  down(id, r, forced, kind) {
    if (!this.enabled) return;
    const h = forced ? { o: forced } : this.hit(r); if (h && h.point && h.point.distanceTo(r.origin) > this.reach) { this.ptr.set(id, { id, ray: r.clone(), t: performance.now(), travel: 0, kind, mx: 0, my: 0, o: null, far: h, vel: new THREE.Vector3() }); return; } const p = { id, ray: r.clone(), t: performance.now(), travel: 0, kind, mx: 0, my: 0, o: h?.o ?? null, h, vel: new THREE.Vector3() };
    if (kind === 'touch' && p.o && !forced && !this.close() && (this.items.includes(p.o) || drags(p.o))) { p.wait = 0; this.onGrip(p, 'wait'); }
    this.ptr.set(id, p);
    if (forced) this.lift(p);
  }
  lift(p) { const o = p.o; if (o.held != null) return; o.held = p.id; o.where = 'world'; o.rest = false; o.object.visible = true; o.onLift?.(p); if (p.forcedPos) o.object.position.copy(p.forcedPos); }
  move(id, r, px = 0, dx = 0, dy = 0) {
    const p = this.ptr.get(id); if (!p) return;
    p.ray.copy(r); if (p.kind) { p.mx += dx; p.my += dy; p.far2 = Math.max(p.far2 ?? 0, Math.hypot(p.mx, p.my)); p.travel = Math.max(p.travel, Math.hypot(p.mx, p.my)); } else p.travel += px;
    if (p.travel < (SLOP[p.kind] ?? 7)) return;
    if (p.kind && p.o && p.o.held !== id && !p.on && (p.kind === 'touch' && !this.close() || !this.items.includes(p.o) && !drags(p.o))) { p.o = null; if (p.wait != null) { p.wait = null; this.onGrip(p, 'off'); } }      // 滑了就是要轉頭，不碰東西
    if (!p.o) return this.onLook(dx, dy);
    if (this.items.includes(p.o)) this.lift(p);
    else { if (!p.on) { p.on = true; p.o.start?.(p); } p.o.drag ? p.o.drag(p) : this.onLook(dx, dy); }
  }
  up(id, r) {
    const p = this.ptr.get(id); if (!p) return; this.ptr.delete(id); if (r) p.ray.copy(r);
    if (p.wait != null) this.onGrip(p, 'off');
    const still = p.travel < (SLOP[p.kind] ?? 7), tap = still && !p.on && performance.now() - p.t < (p.kind === 'touch' ? 900 : 600) && !(p.o && p.o.held === id);
    if (p.o?.held === id && p.grip && p.far2 < 14 && this.onKeep) { p.o.held = null; return this.onKeep(p.o); }      // 按到拿起來就放手：留在手上，不會掉
    if (p.o?.held === id) { const o = p.o; o.held = null; o.vel.copy(p.vel).clampLength(0, 5); if (o.onRelease?.(p) || this.onDrop(o, p)) return; }
    else if (p.far && still) this.onFar?.(p.far);
    else if (tap) p.o ? (p.o.onTap ?? p.o.tap)?.(p) : this.onEmptyTap();
    else p.o?.end?.(p);
  }
  cancel() { for (const id of [...this.ptr.keys()]) this.up(id); }

  target(o, r) {                                                   // 握著的東西該在哪裡
    let best = null;
    for (const m of this.magnets) {                                // 吸附：靠近火焰、燭台、鑰匙孔
      if (m.item !== o || (m.when && !m.when())) continue;
      m.at(tmp); if (tmp.distanceTo(r.origin) > this.reach + .3) continue; const d = r.distanceToPoint(tmp); if (d < m.r && (!best || d < best.d)) best = { d, m, pos: tmp.clone().add(m.off) };
    }
    o.magnet = best?.m ?? null;
    if (best) return best.pos;
    if (r.direction.y < -.05) for (const s of this.world.tops) {   // 指著桌面：輕輕放在桌上
      const t = (s.y - r.origin.y) / r.direction.y, x = r.origin.x + r.direction.x * t, z = r.origin.z + r.direction.z * t;
      if (t > 0 && t < 3.2 && x > s.x0 && x < s.x1 && z > s.z0 && z < s.z1) return new THREE.Vector3(x, s.y + o.r + .015, z);
    }
    return r.at(o.reach ?? HAND, new THREE.Vector3());
  }
  floorAt(p) { let y = 0; for (const s of this.world.tops) if (p.x > s.x0 && p.x < s.x1 && p.z > s.z0 && p.z < s.z1 && p.y > s.y - .06) y = Math.max(y, s.y); return y; }

  step(dt, camera, bounds) {
    for (const p of this.ptr.values()) if (p.wait != null && (p.wait += dt) >= this.grip) { p.wait = null; if (!this.enabled || p.o.held != null || (p.o.when && !p.o.when())) { this.onGrip(p, 'off'); continue; } p.travel = 99; p.mx = p.my = p.far2 = 0; p.grip = true; this.onGrip(p, 'on'); if (this.items.includes(p.o)) this.lift(p); else { p.on = true; p.o.start?.(p); } }
    const q = new THREE.Quaternion();
    for (const o of this.items) {
      const b = o.object, pos = b.position;
      if (o.held != null) {
        const p = this.ptr.get(o.held); if (!p) { o.held = null; continue; }
        const old = pos.clone(), k = 1 - Math.exp(-14 * dt); pos.lerp(this.target(o, p.ray), k);
        p.vel.lerp(pos.clone().sub(old).divideScalar(Math.max(dt, .008)), .35);
        if (o.magnet?.quat) b.quaternion.slerp(o.magnet.quat, k); else { q.copy(o.flat ? camera.quaternion : o.upright); if (!o.flat) q.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(THREE.MathUtils.clamp(-p.vel.y * .08, -.5, .5), 0, THREE.MathUtils.clamp(-p.vel.x * .22, -.9, .9)))); b.quaternion.slerp(q, k); }
        o.onMove?.(p, dt);
      } else if (o.where === 'world' && !o.rest) {
        o.vel.y -= G * dt * (o.flat ? .35 : 1); if (o.flat) { o.vel.multiplyScalar(Math.exp(-3 * dt)); b.rotation.z += Math.sin(performance.now() * .006) * .012; }
        const f = this.floorAt(pos) + o.r; pos.addScaledVector(o.vel, dt);
        pos.x = THREE.MathUtils.clamp(pos.x, -bounds.x + .12, bounds.x - .12); pos.z = THREE.MathUtils.clamp(pos.z, bounds.front + .1, this.back);
        if (o.flat) b.quaternion.slerp(q.setFromEuler(new THREE.Euler(-Math.PI / 2, 0, .3)), 1 - Math.exp(-4 * dt)); else b.quaternion.slerp(o.lying ?? o.upright, 1 - Math.exp(-9 * dt));
        if (pos.y <= f) { const s = o.vel.length(); pos.y = f; o.rest = true; o.vel.set(0, 0, 0); if (o.flat) b.rotation.set(-Math.PI / 2, 0, .3); else b.quaternion.copy(o.lying ?? o.upright); o.onLand?.(s); }
      }
    }
  }
}
