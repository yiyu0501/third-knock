// 音效全部即時合成。
import { SET, onSet } from './settings.js';
import { CLIPS } from './voices.js';
let ac, out, amb, vox, all, noiseBuf;
onSet(() => { if (!ac) return; const n = ac.currentTime; for (const [g, v] of [[all, SET.master], [out, SET.sfx], [vox, SET.voice], [amb, SET.amb * 1.25]]) g.gain.setTargetAtTime(v, n, .04); });
/** 暫停、切到別的分頁：聲音一起停 */
export const hush = (on) => { try { on ? ac?.suspend() : ac?.resume(); } catch {} };
export const forget = () => { try { talking?.stop(); } catch {} };
export function start() {
  if (ac) return ac.resume();
  ac = new (window.AudioContext || window.webkitAudioContext)();
  [all, out, amb, vox] = [SET.master, SET.sfx, SET.amb * 1.25, SET.voice].map((v) => { const g = ac.createGain(); g.gain.value = v; return g; }); all.connect(ac.destination); for (const g of [out, amb, vox]) g.connect(all);
  noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
  const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  // 環境：低頻嗡鳴＋風
  for (const f of [41, 61.7]) { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f; g.gain.value = .05; o.connect(g).connect(amb); o.start(); }
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), l = ac.createOscillator(), lg = ac.createGain();
  s.buffer = noiseBuf; s.loop = true; f.type = 'bandpass'; f.frequency.value = 260; f.Q.value = 3; g.gain.value = .035; l.frequency.value = .07; lg.gain.value = 130;
  l.connect(lg).connect(f.frequency); s.connect(f).connect(g).connect(amb); s.start(); l.start(); loadVoices();
}
function noise({ t = 0, len = .2, f = 1000, to = f, q = 1, v = .3, type = 'bandpass', a = .004 }) {
  if (!ac) return; const n = ac.currentTime + t, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = noiseBuf; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, n); b.frequency.exponentialRampToValueAtTime(to, n + len);
  g.gain.setValueAtTime(.0001, n); g.gain.exponentialRampToValueAtTime(v, n + a); g.gain.exponentialRampToValueAtTime(.0001, n + len);
  s.connect(b).connect(g).connect(out); s.start(n, Math.random()); s.stop(n + len + .05);
}
function tone({ t = 0, len = .3, f = 440, to = f, v = .2, type = 'sine' }) {
  if (!ac) return; const n = ac.currentTime + t, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f, n); o.frequency.exponentialRampToValueAtTime(to, n + len);
  g.gain.setValueAtTime(.0001, n); g.gain.exponentialRampToValueAtTime(v, n + .006); g.gain.exponentialRampToValueAtTime(.0001, n + len);
  o.connect(g).connect(out); o.start(n); o.stop(n + len + .05);
}
const thud = (t, v) => { tone({ t, len: .22, f: 95, to: 42, v }); noise({ t, len: .09, f: 260, v: v * .7, type: 'lowpass' }); };
// 說話：每一句都有錄好的英文（tools/voice.py）。電話裡的人聲音悶在話筒裡；老人和樓上的房客是同一個聲音
const TEL = { man: 1, woman: 1 }, WHO = { tenant: 'old' }, bufs = new Map();
const fetchClip = (id) => { if (!bufs.has(id)) bufs.set(id, fetch(new URL(`../vendor/voice/${id}.mp3`, import.meta.url)).then((r) => r.arrayBuffer()).then((b) => ac.decodeAudioData(b)).catch(() => null)); return bufs.get(id); };
/** 先把聲音抓好，要講的時候才不會慢半拍 */
export const loadVoices = async () => { for (const [id] of Object.values(CLIPS)) await fetchClip(id); };
let talking = null;
export async function voice(who, text, { near, above } = {}) {
  const c = ac && CLIPS[`${WHO[who] ?? who}|${text}`]; if (!c) return; const b = await fetchClip(c[0]); if (!b) return; try { talking?.stop(); } catch {}
  const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; g.gain.value = .95; let n = s;
  if (TEL[who] && !near) { for (const [type, f] of [['highpass', 380], ['lowpass', 3100]]) { const q = ac.createBiquadFilter(); q.type = type; q.frequency.value = f; n.connect(q); n = q; } g.gain.value = 1.15; noise({ len: c[1] + .4, f: 2100, q: .7, v: .012, a: .1 }); } else if (TEL[who]) { const q = ac.createBiquadFilter(); q.type = 'lowpass'; q.frequency.value = 1500; n.connect(q); n = q; }
  if (above) {                                                           // 隔著天花板：悶悶的，有一點空房間的回音
    const q = ac.createBiquadFilter(); q.type = 'lowpass'; q.frequency.value = 1250; n.connect(q); n = q; g.gain.value = 1.25; for (const [t, v] of [[.09, .34], [.19, .2], [.33, .1]]) { const d = ac.createDelay(1), k = ac.createGain(); d.delayTime.value = t; k.gain.value = v; q.connect(d).connect(k).connect(g); }
  }
  n.connect(g).connect(vox); s.start(); talking = s;
}
export const sfx = {
  gasp: () => noise({ len: .34, f: 900, to: 2300, q: 1.2, v: .16, a: .12 }), beat: (n = 4) => { for (let i = 0; i < n; i++) { tone({ t: i * .82, len: .16, f: 58, to: 38, v: .34 }); tone({ t: i * .82 + .2, len: .14, f: 50, to: 34, v: .22 }); } }, sit: () => { thud(0, .34); noise({ t: .03, len: .3, f: 500, v: .07 }); },
  slide: () => noise({ len: .3, f: 420, to: 700, q: 2, v: .12 }),
  paper: () => { noise({ len: .16, f: 3800, v: .09 }); noise({ t: .09, len: .13, f: 5200, v: .06 }); },
  cloth: () => noise({ len: .4, f: 700, to: 300, v: .14 }),
  tap: () => { tone({ len: .07, f: 320, to: 180, v: .12 }); noise({ len: .04, f: 1800, v: .08 }); },
  cup: () => { tone({ len: .22, f: 2100, v: .05 }); tone({ t: .03, len: .3, f: 3350, v: .035 }); },
  click: () => { noise({ len: .03, f: 3200, q: 4, v: .3 }); tone({ len: .04, f: 900, to: 500, v: .06 }); },
  strike: () => { noise({ len: .22, f: 2600, to: 5200, v: .2 }); noise({ t: .2, len: .6, f: 900, to: 2600, v: .16, a: .05 }); },
  sizzle: () => noise({ len: .22, f: 5200, to: 3600, q: .8, v: .035, a: .06 }),
  tick: (n = 0) => tone({ len: .12, f: 880 + n * 220, to: 800 + n * 200, v: .09 }),
  smash: () => { noise({ len: .32, f: 3400, v: .5, type: 'highpass' }); for (let i = 0; i < 9; i++) tone({ t: .02 + Math.random() * .4, len: .16, f: 1700 + Math.random() * 3600, v: .06 }); },
  shards: () => { for (let i = 0; i < 12; i++) tone({ t: Math.random() * .8, len: .09, f: 2200 + Math.random() * 3200, v: .03 }); noise({ len: .8, f: 2600, v: .05 }); },
  rattle: () => { for (let i = 0; i < 2; i++) tone({ t: i * .05, len: .05, f: 1500 + i * 400, v: .04 }); },
  unlock: () => { noise({ len: .05, f: 2400, q: 3, v: .4 }); tone({ t: .12, len: .16, f: 210, to: 120, v: .3, type: 'triangle' }); },
  creak: () => tone({ len: 1.1, f: 130, to: 205, v: .06, type: 'sawtooth' }),
  shut: () => { thud(0, .5); noise({ len: .12, f: 700, v: .2 }); },
  knob: () => { for (let i = 0; i < 6; i++) noise({ t: i * .28, len: .07, f: 1900 + i * 80, q: 5, v: .1 }); },
  steps: (n = 4, v = .16, gap = .72) => { for (let i = 0; i < n; i++) thud(i * gap, v * (.7 + .3 * i / n)); },
  foot: () => { thud(0, .05); },
  slippers: (n) => { for (let i = 0; i < n; i++) { noise({ t: i * .6, len: .16, f: 900, to: 420, v: .09 }); tone({ t: i * .6 + .13, len: .06, f: 210, to: 120, v: .1 }); } },
  /** 叩叩、叩。dull：第三聲比較悶，因為那不是敲門 */
  knock: (dull = false) => { const k = (t) => { tone({ t, len: .1, f: 240, to: 130, v: .5 }); noise({ t, len: .05, f: 900, v: .4, type: 'lowpass' }); }; k(0); k(.27); if (dull) { thud(1.15, .95); tone({ t: 1.15, len: .4, f: 62, to: 36, v: .5 }); } else k(1.0); },
  ring: (k = 1) => { for (const o of [0, .55]) for (let i = 0; i < 11; i++) { tone({ t: o + i * .036, len: .07, f: 1420, v: .045 * k }); tone({ t: o + i * .036, len: .07, f: 1790, v: .035 * k }); } },
  lift: () => { noise({ len: .05, f: 1700, v: .25 }); tone({ t: .06, len: .05, f: 420, v: .08 }); }, hang: () => { noise({ len: .06, f: 1200, v: .3 }); tone({ t: .02, len: .3, f: 1420, v: .02 }); },
  chair: () => { noise({ len: .35, f: 340, to: 220, q: 3, v: .3 }); thud(.32, .7); thud(.5, .35); }, drag: () => { noise({ len: 1.5, f: 240, to: 170, q: 1.2, v: .45, a: .2, type: 'lowpass' }); noise({ len: 1.4, f: 700, v: .07, a: .3 }); },
  tear: () => { noise({ len: .45, f: 2500, to: 5400, v: .26, a: .02 }); }, power: () => { thud(0, .6); tone({ len: .7, f: 118, to: 40, v: .16, type: 'square' }); }, gate: () => { noise({ len: .6, f: 500, to: 260, q: 4, v: .22 }); thud(.6, .45); },
  buzz: () => { for (const t of [0, .28, .5, .95]) { tone({ t, len: .14, f: 120, to: 112, v: .13, type: 'square' }); noise({ t, len: .05, f: 4200, v: .14 }); } },
  /** 門把彈回去、有東西滾下樓梯、安靜 */
  spring: () => { tone({ len: .3, f: 520, to: 190, v: .16, type: 'triangle' }); noise({ len: .06, f: 2600, q: 5, v: .3 }); },
  /** 摺疊鐵門用力拉上：一路匡啷匡啷，最後一聲很重，再扣上鎖 */
  slam: () => { for (let i = 0; i < 8; i++) noise({ t: i * .07, len: .09, f: 1300 + (i % 3) * 460, q: 5, v: .1 + i * .02 }); thud(.62, 1); for (const [f, v] of [[176, .3], [263, .2], [418, .12], [702, .06]]) tone({ t: .62, len: 1.5, f, to: f * .97, v, type: 'triangle' }); noise({ t: .62, len: .3, f: 900, v: .45 }); noise({ t: 1.9, len: .05, f: 2400, q: 3, v: .3 }); tone({ t: 1.98, len: .12, f: 240, to: 150, v: .2, type: 'triangle' }); },
  /** 敲門的人嚇到叫了一聲 */
  yelp: () => { tone({ len: .32, f: 265, to: 178, v: .16, type: 'sawtooth' }); noise({ len: .34, f: 1100, to: 600, q: 1.5, v: .16, a: .03 }); },
  tumble: () => { for (const [t, v] of [[0, .8], [.34, .55], [.62, .7], [.86, .5], [1.08, .65], [1.3, .45], [1.62, .9]]) { thud(t, v); noise({ t: t + .03, len: .16, f: 480, to: 220, v: .12 }); } },
  /** 第三聲：背撞上門 */
  knock3: () => { thud(0, .95); tone({ len: .4, f: 62, to: 36, v: .5 }); },
  /** 開窗：木框卡一下、風灌進來 */
  sash: () => { noise({ len: .4, f: 420, to: 260, q: 3, v: .2 }); thud(.32, .25); noise({ t: .3, len: 3.4, f: 340, to: 620, q: 1.4, v: .13, a: 1 }); },
  bolt: (n = 0) => { noise({ len: .12, f: 1500, to: 900, q: 4, v: .32 }); thud(.1, .5); tone({ t: .1, len: .3, f: 190 + n * 24, to: 120, v: .16, type: 'triangle' }); },
  scratch: () => { for (let i = 0; i < 3; i++) noise({ t: i * .07, len: .07, f: 3400 + i * 500, q: 2, v: .1 }); },
  knock2: () => { for (const t of [0, .27]) { tone({ t, len: .1, f: 240, to: 130, v: .5 }); noise({ t, len: .05, f: 900, v: .4, type: 'lowpass' }); } }, knock1: () => { tone({ len: .12, f: 240, to: 130, v: .6 }); noise({ len: .06, f: 900, v: .45, type: 'lowpass' }); },
  breath: () => { noise({ len: .9, f: 520, to: 300, q: 1.2, v: .05, a: .4 }); },
  fold: () => { for (let i = 0; i < 9; i++) noise({ t: i * .09, len: .09, f: 1500 + (i % 3) * 420, q: 5, v: .13 }); thud(.85, .35); },
  grind: () => { noise({ len: 2.2, f: 190, to: 130, q: 1.4, v: .5, a: .3, type: 'lowpass' }); noise({ t: .1, len: 2, f: 760, v: .05, a: .4 }); thud(2.2, .5); },
  rub: () => { noise({ len: .32, f: 1700, to: 2300, q: 1.2, v: .08, a: .1 }); noise({ t: .38, len: .32, f: 2300, to: 1600, q: 1.2, v: .08, a: .1 }); },
  pour: () => { noise({ len: 1.7, f: 1300, to: 2500, q: 3, v: .08, a: .2 }); for (let i = 0; i < 9; i++) tone({ t: .2 + i * .16, len: .08, f: 600 + i * 50 + Math.random() * 120, v: .02 }); },
  tape: () => { noise({ len: .05, f: 1700, q: 4, v: .3 }); noise({ t: .1, len: 7, f: 5200, q: .6, v: .02, a: .3 }); },
  laugh: () => { for (let i = 0; i < 3; i++) tone({ t: i * .24, len: .16, f: 128 - i * 12, to: 96 - i * 8, v: .1, type: 'sawtooth' }); },
  siren: () => { for (let i = 0; i < 4; i++) { tone({ t: i * 1.3, len: .7, f: 520, to: 690, v: .02 }); tone({ t: i * 1.3 + .65, len: .7, f: 690, to: 520, v: .02 }); } },
  roll: () => noise({ len: 2.6, f: 900, to: 260, q: 3, v: .07, a: .2 }),
  stitch: () => { for (let i = 0; i < 5; i++) noise({ t: i * .09, len: .05, f: 3000 + i * 300, q: 4, v: .16 }); },
  press: (n = 0) => { noise({ len: .04, f: 1500, q: 4, v: .3 }); tone({ t: .02, len: .5, f: 620 + n * 130, v: .08 }); },
  pop: () => { for (let i = 0; i < 4; i++) noise({ t: i * .05, len: .05, f: 900 - i * 90, q: 4, v: .28 }); thud(.05, .3); },
  hum: () => tone({ len: 2.6, f: 55, to: 49, v: .3 }),
};
