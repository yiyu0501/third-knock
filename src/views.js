// 畫面輸出：一般螢幕用一台攝影機；?view=walls 時同時輸出左、前、右三面牆。
// 三面牆用「離軸投影」：把牆當成窗戶，從玩家眼睛的位置看出去，轉角處才接得起來。
import * as THREE from 'three';

export function createViews({ renderer, scene, room, eye, walls }) {
  const near = .06, far = 20, dir = new THREE.Vector3();
  if (!walls) {
    const camera = new THREE.PerspectiveCamera(58, 1, near, far); camera.rotation.order = 'YXZ'; const rc = new THREE.Raycaster();
    let fov = 58, zoom = 1; const lens = (z) => { zoom = z; camera.fov = z === 1 ? fov : 2 * Math.atan(Math.tan(fov * Math.PI / 360) / z) * 180 / Math.PI; camera.updateProjectionMatrix(); };
    return { walls, base: 0, camera, get zoom() { return zoom; }, setZoom: lens, aspect: () => camera.aspect,
      resize() { camera.aspect = innerWidth / innerHeight; fov = camera.aspect > 1 ? 60 : Math.min(84, 2 * Math.atan(Math.tan(27 * Math.PI / 180) / camera.aspect) * 180 / Math.PI); lens(zoom);      /* resize 會被當成事件呼叫，不能用 this */ renderer.setSize(innerWidth, innerHeight); },
      update(l) { camera.position.copy(l.pos); camera.rotation.set(l.pitch, l.yaw, 0); camera.updateMatrixWorld(); },
      ray(x, y) { rc.setFromCamera({ x: x / innerWidth * 2 - 1, y: 1 - y / innerHeight * 2 }, camera); return rc.ray.clone(); },
      render() { renderer.render(scene, camera); this.overlay?.(camera, null); } };
  }
  document.body.classList.add('walls');
  // 實體牆的寬高（公尺）與玩家眼睛的高度。到場地量完改這裡，或用網址 ?wall=寬,深,高,眼高
  const [w, d, h, e] = (new URLSearchParams(location.search).get('wall') ?? '4,4,2.25,1.5').split(',').map(Number);
  const spec = [{ id: 'left', yaw: Math.PI / 2, W: d, dist: w / 2 }, { id: 'front', yaw: 0, W: w, dist: d / 2 }, { id: 'right', yaw: -Math.PI / 2, W: d, dist: w / 2 }];
  const cams = spec.map(() => { const c = new THREE.PerspectiveCamera(); c.rotation.order = 'YXZ'; return c; }), total = 2 * d + w; let rect = { x: 0, y: 0, w: 1, h: 1 };
  const setProj = (c, s, fx = 0) => { const k = near / s.dist; c.projectionMatrix.makePerspective((-s.W / 2 - fx) * k, (s.W / 2 - fx) * k, (h - e) * k, -e * k, near, far); c.projectionMatrixInverse.copy(c.projectionMatrix).invert(); };
  spec.forEach((s, i) => setProj(cams[i], s));
  const V = { walls, base: 0, camera: cams[1], aspect: () => w / h,
    resize() { renderer.setSize(innerWidth, innerHeight); const k = Math.min(innerWidth / total, innerHeight / h); rect = { w: total * k, h: h * k, x: (innerWidth - total * k) / 2, y: (innerHeight - h * k) / 2, k }; },
    update(l) { cams.forEach((c, i) => { c.position.copy(l.pos); c.rotation.set(0, spec[i].yaw + V.base, 0); c.updateMatrixWorld(); }); },
    /** 牆上的位置（u,v 都是 0–1，左上角是 0,0）→ 射線。給雷達、觸控牆用 */
    wallRay(id, u, v) { const i = Math.max(0, spec.findIndex((s) => s.id === id)), s = spec[i], c = cams[i]; dir.set((u - .5) * s.W, (h - e) - v * h, -s.dist).normalize().applyQuaternion(c.quaternion); return new THREE.Ray(c.position.clone(), dir.clone()); },
    ray(x, y) { let m = (x - rect.x) / rect.k, i = 0; const v = (y - rect.y) / rect.h; while (i < 2 && m > spec[i].W) m -= spec[i++].W; return V.wallRay(spec[i].id, m / spec[i].W, v); },
    render() { renderer.setScissorTest(true); let x = rect.x; renderer.setClearColor(0); spec.forEach((s, i) => { const ww = s.W * rect.k; renderer.setViewport(x, rect.y, ww, rect.h); renderer.setScissor(x, rect.y, ww, rect.h); renderer.render(scene, cams[i]); V.overlay?.(cams[i], [x, rect.y, ww, rect.h]); x += ww; }); } };
  return V;
}
