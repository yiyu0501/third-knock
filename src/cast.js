// 人物：畫商、老人、女兒。身體由 tools/people.py 做好（底子是 MakeHuman，CC0），這裡裝上骨頭、眼鏡和帽子。
// 每根骨頭在站姿時都沒有旋轉，所以 rotation.x 往負的就是往前抬。arms[0]、legs[0] 是畫面座標 x 比較小的那一邊。
import * as THREE from 'three';
import dealer from '../vendor/people/dealer.js';
import old from '../vendor/people/old.js';
import girl from '../vendor/people/girl.js';

const DATA = { dealer, old, girl }, BONES = ['root', 'spine', 'chest', 'neck', 'head', 'armL', 'foreL', 'handL', 'armR', 'foreR', 'handR', 'legL', 'shinL', 'footL', 'legR', 'shinR', 'footR'], UP = [-1, 0, 1, 2, 3, 2, 5, 6, 2, 8, 9, 0, 11, 12, 0, 14, 15];
const bytes = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0)), cache = {};
function shape(kind) {
  if (cache[kind]) return cache[kind]; const d = DATA[kind], g = new THREE.BufferGeometry(), q = new Int16Array(bytes(d.p).buffer), p = new Float32Array(d.n * 3), c8 = bytes(d.c), c = new Float32Array(d.n * 3), b = bytes(d.b), w = bytes(d.w), si = new Uint16Array(d.n * 4), sw = new Float32Array(d.n * 4), uv = new Float32Array(d.n * 2), k = new THREE.Color();
  for (let i = 0; i < d.n; i++) { for (let j = 0; j < 3; j++) { p[i * 3 + j] = q[i * 3 + j] / 1e4; si[i * 4 + j] = b[i * 3 + j]; sw[i * 4 + j] = w[i * 3 + j] / 255; } k.setRGB(c8[i * 3] / 255, c8[i * 3 + 1] / 255, c8[i * 3 + 2] / 255, THREE.SRGBColorSpace).toArray(c, i * 3); uv[i * 2] = (p[i * 3] + p[i * 3 + 2] * .8) * 9; uv[i * 2 + 1] = p[i * 3 + 1] * 9; }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(bytes(d.i).buffer), 1));
  d.groups.forEach(([a, n], i) => g.addGroup(a, n, i)); g.computeVertexNormals(); return cache[kind] = g;
}
let weave; const cloth = () => { if (weave) return weave; const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), im = x.createImageData(256, 256); for (let i = 0; i < 65536; i++) { const s = 90 + Math.random() * 90; im.data.set([s, s, s, 255], i * 4); } x.putImageData(im, 0, 0); weave = new THREE.CanvasTexture(c); weave.wrapS = weave.wrapT = THREE.RepeatWrapping; return weave; };

/** o：kind 誰；hat 紳士帽、cap 鴨舌帽、glasses 眼鏡、pin 髮夾、seated 坐著、ghost 粉筆畫的人影、dark 只看得到輪廓 */
export function makePerson(kit, parent, o) {
  const d = DATA[o.kind], { lathe, cyl, group, tube, std } = kit, g = group(0, 0, 0, parent), mk = d.mark;
  const bones = BONES.map((n) => { const b = new THREE.Bone(); b.name = n; return b; }); bones.forEach((b, i) => { const p = d.joints[i], q = UP[i] < 0 ? [0, 0, 0] : d.joints[UP[i]]; b.position.set(p[0] - q[0], p[1] - q[1], p[2] - q[2]); if (UP[i] >= 0) bones[UP[i]].add(b); });
  const m = (r, x) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: r, ...x }), side = THREE.DoubleSide;
  const mats = o.ghost ? Array(5).fill(o.ghost) : [m(.58), m(.12), m(.95, { bumpMap: cloth(), bumpScale: .12, side }), m(.42, { side }), m(.6, { side })];
  if (o.dark) mats.forEach((t) => { t.color.setScalar(o.dark); });
  const body = new THREE.SkinnedMesh(shape(o.kind), mats); g.add(bones[0], body); g.updateMatrixWorld(true); body.bind(new THREE.Skeleton(bones)); body.castShadow = body.receiveShadow = !o.ghost; body.frustumCulled = false; if (o.ghost) { const z = new THREE.SkinnedMesh(body.geometry, new THREE.MeshBasicMaterial({ colorWrite: false, side })); g.add(z); z.bind(body.skeleton, body.bindMatrix); z.frustumCulled = false; z.renderOrder = 5; body.renderOrder = 6; }
  const B = Object.fromEntries(bones.map((b) => [b.name, b])), H = B.head, J = d.joints[4], at = (x, y, z) => [x - J[0], y - J[1], z - J[2]], [ex, ey, ez] = mk.eye, paint = (h, r = .9) => o.ghost ?? std({ color: new THREE.Color(h).multiplyScalar(o.dark ?? 1), roughness: r, side }), on = (geo) => { geo.castShadow = !o.ghost; return geo; };
  const crown = at(ex, mk.top, (ez + mk.back) / 2 - .004);
  if (o.glasses) { const wire = paint(0x15110d, .3), R = .0225, gx = mk.eyeGap / 2 + .001, z = ez + .0205; for (const s of [-1, 1]) { const r = on(new THREE.Mesh(new THREE.TorusGeometry(R, .0015, 8, 30), wire)); r.position.set(...at(ex + s * gx, ey - .002, z)); r.rotation.y = s * .1; H.add(r); tube([at(ex + s * (gx + R), ey + .003, z - .003), at(ex + s * (mk.ear - .006), ey + .006, z - .035), at(ex + s * (mk.ear - .01), ey + .002, ez - .085)], .0013, wire, H, 8); } tube([at(ex - gx + R, ey + .002, z), at(ex, ey + .006, z + .003), at(ex + gx - R, ey + .002, z)], .0013, wire, H, 6); }
  if (o.hat) { const f = paint(0x3a3129, .96), b = paint(0x120d0a, .7), c = lathe([[.148, .012], [.152, .005], [.143, .001], [.098, .010], [.094, .02], [.09, .075], [.08, .104], [.05, .108], [.028, .094], [0, .09]], f, H, 40); c.scale.set(.97, 1, 1.17); c.position.set(crown[0], crown[1] - .052, crown[2] + .004); c.rotation.x = -.07; const r = lathe([[.0965, .02], [.0945, .046]], b, H, 40); r.scale.copy(c.scale); r.position.copy(c.position); r.rotation.copy(c.rotation); }
  if (o.cap) { const f = paint(0x6a6258, .95), c = new THREE.Mesh(new THREE.SphereGeometry(.1, 28, 12, 0, 7, 0, 1.6), f); c.scale.set(.98, .62, 1.2); c.position.set(crown[0], crown[1] - .043, crown[2] - .002); c.rotation.x = .06; H.add(on(c)); const b = cyl(.082, .086, .009, f, crown[0], crown[1] - .046, crown[2] + .078, H, 28); b.scale.z = .82; b.rotation.x = .2; }
  if (o.pin) { const p = new THREE.Mesh(new THREE.CapsuleGeometry(.0035, .04, 4, 8), std({ color: 0x4c8dff, roughness: .3, emissive: 0x16386e, emissiveIntensity: .5 })); p.position.set(...at(ex + mk.ear * .86, ey + .05, ez - .062)); p.rotation.set(1.25, .3, 0); H.add(p); }
  const arms = [B.armR, B.armL], legs = [B.legR, B.legL], fores = [B.foreR, B.foreL], shins = [B.shinR, B.shinL], feet = [B.footR, B.footL]; arms.forEach((a, i) => { a.userData.fore = fores[i]; }); legs.forEach((l, i) => { l.userData.shin = shins[i]; }); const y0 = B.root.position.y;
  if (o.seated) { B.root.position.y = y0 - (d.joints[11][1] - .56); legs.forEach((l, i) => { l.rotation.x = -1.52; l.rotation.z = (i ? 1 : -1) * .07; shins[i].rotation.x = 1.5; }); }
  const me = { g, body, bones: B, up: B.spine, chest: B.chest, head: B.neck, arms, legs, hands: [B.handR, B.handL],
    /** 走路。p 是走到第幾步的相位，k 是步伐大小 */
    step(p, k = 1) { if (!p) k = 0; const s = Math.sin(p), c = Math.cos(p); [[0, s, c], [1, -s, -c]].forEach(([i, a, b]) => { legs[i].rotation.x = -a * .42 * k; shins[i].rotation.x = Math.max(0, b * .62 + .1) * k; feet[i].rotation.x = (a * .16 - Math.max(0, b) * .12) * k; arms[i].rotation.x = a * .3 * k; fores[i].rotation.x = (-.2 - Math.max(0, -a) * .22) * k; }); B.root.position.y = y0 - Math.abs(s) * .022 * k; B.chest.rotation.y = s * .07 * k; B.root.rotation.y = -s * .05 * k; } };
  return me;
}
/** 粉筆畫出來的人影：身體半透明，邊緣是一圈粉筆灰。偵探在腦子裡推想昨晚的事，就用這個畫 */
export function chalkGhost(tint = '#f1ead8') {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); const im = x.createImageData(256, 256), k = new THREE.Color(tint); for (let i = 0; i < 65536; i++) { const u = (i % 256 - 127.5) / 128, v = ((i >> 8) - 127.5) / 128, r = Math.min(1, Math.hypot(u, v)), e = Math.max(0, (r - .62) / .38) ** 1.3, hatch = Math.sin((u + v) * 46) > .55 ? .16 : 0, n = Math.random(), a = Math.min(1, e * (.55 + n * .75) + hatch * (1 - e) * n + .035); im.data.set([k.r * 255 * a, k.g * 255 * a, k.b * 255 * a, 255], i * 4); } x.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return new THREE.MeshMatcapMaterial({ matcap: t, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
}
