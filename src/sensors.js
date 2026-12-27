// 場地感測器的入口。現場的橋接程式把動捕／雷達資料轉成 JSON，經 WebSocket 送進來即可，遊戲本身不用改。
// 每筆訊息是一隻手或一組手：
//   { "id": "p1-right", "wall": "front", "u": 0.42, "v": 0.63, "grab": true }        指到牆上的位置（0–1，左上為 0,0）
//   { "id": "p1-right", "origin": [0,1.4,0.5], "dir": [0,-0.2,-1], "grab": false }   或直接給射線（公尺）
//   { "id": "p1-right", "gone": true }                                               這隻手離開感測範圍
import * as THREE from 'three';

export function createReceiver(hands, views) {
  const seen = new Map();
  return function receive(msg) {
    for (const m of Array.isArray(msg) ? msg : [msg]) {
      const id = 's:' + m.id, was = seen.get(id);
      if (m.gone) { if (was?.grab) hands.up(id); seen.delete(id); continue; }
      const ok = (a) => Array.isArray(a) && a.length === 3 && a.every(Number.isFinite);
      let r; if (ok(m.origin) && ok(m.dir)) r = new THREE.Ray(new THREE.Vector3(...m.origin), new THREE.Vector3(...m.dir).normalize());
      else if (views.wallRay && Number.isFinite(m.u) && Number.isFinite(m.v)) r = views.wallRay(m.wall ?? 'front', m.u, m.v); else continue;
      if (m.grab && !was?.grab) hands.down(id, r); else if (m.grab) hands.move(id, r, was.ray.direction.angleTo(r.direction) * 600); else if (was?.grab) hands.up(id, r);
      seen.set(id, { grab: !!m.grab, ray: r });
    }
  };
}
export function connectSensors(url, hands, views, ui) {
  const receive = createReceiver(hands, views); let ws;
  const open = () => { ws = new WebSocket(url); ws.onopen = () => ui.say('感測器已連線。'); ws.onmessage = (e) => { try { receive(JSON.parse(e.data)); } catch (err) { console.warn('感測資料格式不對', err); } }; ws.onclose = () => { hands.cancel(); setTimeout(open, 2000); }; };
  open(); return receive;
}
