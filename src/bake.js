// 把不會動的小零件合併成大塊：同一種材質只畫一次。手機最吃的是「畫幾次」，不是面數。
import * as THREE from 'three';

/** group：要合併的群組；refs：會被程式拿來動或拿來點的東西，一律保留 */
export function bake(group, refs = {}) {
  const keep = new Set(), add = (v, d = 0) => { if (!v || d > 2) return; if (v.isObject3D) { if (v !== group) keep.add(v); } else if (Array.isArray(v)) v.forEach((o) => add(o, d + 1)); else if (typeof v === 'object' && v.constructor === Object) Object.values(v).forEach((o) => add(o, d + 1)); };
  for (const [k, v] of Object.entries(refs)) if (k !== 'kit' && k !== 'tools') add(v);
  group.updateMatrixWorld(true); const inv = group.matrixWorld.clone().invert(), bins = new Map(), gone = [];
  (function walk(o) {
    for (const c of o.children) {
      if (keep.has(c) || !c.visible || c.isLight || c.isSprite || c.isPoints) continue;
      if (c.isMesh && !c.isInstancedMesh && !Array.isArray(c.material) && !c.material.transparent && c.material.visible !== false && !c.renderOrder && !c.children.length && c.matrixWorld.determinant() > 0 && c.geometry.attributes.uv && c.geometry.attributes.normal) { const k = c.material.uuid + (c.castShadow ? 1 : 0) + (c.receiveShadow ? 1 : 0); (bins.get(k) ?? bins.set(k, []).get(k)).push(c); }
      walk(c);
    }
  })(group);
  const v = new THREE.Vector3(), m = new THREE.Matrix4(), nm = new THREE.Matrix3();
  for (const list of bins.values()) {
    if (list.length < 2) continue; let nv = 0, ni = 0; for (const o of list) { const g = o.geometry; nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
    const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), U = new Float32Array(nv * 2), I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni); let a = 0, b = 0;
    for (const o of list) { const g = o.geometry, p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv; m.multiplyMatrices(inv, o.matrixWorld); nm.getNormalMatrix(m);
      for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m).toArray(P, (a + i) * 3); v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize().toArray(N, (a + i) * 3); U[(a + i) * 2] = u.getX(i); U[(a + i) * 2 + 1] = u.getY(i); }
      if (g.index) for (let i = 0; i < g.index.count; i++) I[b++] = g.index.getX(i) + a; else for (let i = 0; i < p.count; i++) I[b++] = a + i; a += p.count; gone.push(o); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setIndex(new THREE.BufferAttribute(I, 1));
    const o = new THREE.Mesh(g, list[0].material); o.castShadow = list[0].castShadow; o.receiveShadow = list[0].receiveShadow; group.add(o);
  }
  for (const o of gone) o.removeFromParent(); return gone.length;
}
