// 開頭畫面：走廊地上一支沒掛好的電話，後面的門開了一條縫。
// 圖是離線算好的（tools/cover），每盞燈一張，這裡照亮度加起來，所以燈怎麼閃影子都對。
// 0 月光　1 門縫的燈　2 走廊的燈泡　3 門縫的燈，但是裡面站著人
const LEVEL = /*LEVEL*/{"p": [0.3635, 11.0355, 0.0639, 1.5458], "l": [0.1122, 5.6201, 0.1255, 1.347]}/*END*/, DIR = 'vendor/cover/';
const FS = `precision highp float;varying vec2 u;uniform sampler2D a,b,c,d;uniform vec4 s,i;uniform float t,e;
vec3 L(sampler2D q,float k){return pow(texture2D(q,u).rgb,vec3(2.2))*k;}
float r(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
void main(){vec3 x=(L(a,s.x)*i.x+mix(L(b,s.y),L(d,s.w),i.w)*i.y+L(c,s.z)*i.z)*e;
float l=dot(x,vec3(.3,.6,.1));x=mix(x,l*vec3(.62,.98,1.12),.34*(1.-smoothstep(0.,.10,l)));
x=clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);x=pow(x,vec3(1./2.2));vec2 v=u-.5;x*=1.-.82*dot(v,v);
x+=(r(floor(gl_FragCoord.xy/1.5)+fract(t)*61.)-.5)*(.026+.014*(1.-l));gl_FragColor=vec4(x,1);}`;
const sm = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const flick = (t, at, seq) => { let v; for (const [d, l] of seq) if (t >= at + d) v = l; return v; };
/** 燈光的劇本，二十四秒一輪。人影只在全暗的時候換 */
function script(t) {
  t %= 24; let m = 1, b = 0, f = 0; m = flick(t, 6.5, [[0, .4], [.16, .95], [.6, .3], [.78, .75], [1.3, 0]]) ?? 1;
  if (t > 9.4 && t < 10.6) b = flick(t, 9.4, [[0, .35], [.12, .08], [.5, .5], [.66, .15], [1.05, 0]]);
  if (t > 11.4) { f = 1; m = sm(11.4, 11.5, t); } if (t > 17) m = flick(t, 17, [[0, .5], [.2, .9], [.7, 0]]);
  if (t > 18.4 && t < 20.2) b = .42 * (flick(t, 18.4, [[0, .8], [.18, .2], [.5, 1]]) || 0); if (t > 20.2) { f = 0; m = sm(20.2, 20.32, t); }
  return [1, m * (1 + .035 * Math.sin(t * 2.1) + .02 * Math.sin(t * 5.3)), b, f];
}
/** box：開頭畫面的外框。calm()：要不要少閃一點。回傳 { knock, out, at } */
export function createCover(box, { calm, still }) {
  const cv = box.querySelector('canvas'), lit = box.querySelector('#logo .lit'), I = [1, 1, 0, 0], T0 = performance.now(); let dip = -9e9, off = 0, kind = '', gl, U, last = T0, ready = false, dead = false, at;
  const fit = () => { const w = box.clientWidth, h = box.clientHeight; if (!w || !gl) return; const k = w / h < .9 ? 'p' : 'l', [iw, ih] = k === 'p' ? [780, 1688] : [1760, 990], s = Math.max(w / iw, h / ih), fy = k === 'p' ? (w / h > .6 ? .34 : .12) : .62; cv.style.cssText = `width:${iw * s}px;height:${ih * s}px;left:${(w - iw * s) * (k === 'p' ? .5 : .62)}px;top:${(h - ih * s) * fy}px`; const q = Math.min(1, s * Math.min(devicePixelRatio, 2)); cv.width = iw * q; cv.height = ih * q; gl.viewport(0, 0, cv.width, cv.height); if (k !== kind) load(k); else ready && draw(performance.now()); };
  const load = async (k) => { kind = k; ready = false; const P = await Promise.all([0, 1, 2, 3].map((n) => { const m = new Image(); m.src = `${DIR}${k}${n}.webp`; return m.decode().then(() => m); })).catch(() => null); if (!P || kind !== k || dead) return; gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); P.forEach((m, n) => { gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, tex[n]); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, m); for (const [a, b] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, a, b); }); gl.uniform4fv(U('s'), LEVEL[k]); ready = true; draw(performance.now()); cv.classList.add('on'); };
  const draw = (now) => {
    const dt = Math.min(.1, Math.max(0, (now - last) / 1000)), slow = calm(); last = now; const w = script(at ?? (now - T0) / 1000), r = at !== undefined ? 1 : 1 - Math.exp(-dt * (slow ? 1.3 : 38)), swap = w[3] !== I[3];
    for (let n = 1; n < 3; n++) I[n] += ((swap && n === 1 && at === undefined ? 0 : w[n]) - I[n]) * r; if (swap && (I[1] < .03 || at !== undefined)) I[3] = w[3];      // 少閃一點：慢慢暗、慢慢亮
    const k = (1 - (slow ? .3 : .75) * Math.exp(-(now - dip) / 130)) * (off ? Math.max(0, 1 - (now - off) / 600) : 1); lit.style.opacity = Math.min(1, I[1] * (I[3] ? .6 : 1) + I[2] * .5) * k;
    if (ready) { gl.uniform4f(U('i'), 1, I[1] * k, I[2] * k, I[3]); gl.uniform1f(U('t'), now / 1000); gl.uniform1f(U('e'), 1); gl.drawArrays(gl.TRIANGLES, 0, 3); }
  };
  const tex = []; gl = cv.getContext('webgl', { antialias: false, powerPreference: 'low-power', preserveDrawingBuffer: !!still });
  if (gl) { const p = gl.createProgram(), sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); gl.attachShader(p, o); }; sh(gl.VERTEX_SHADER, 'attribute vec2 p;varying vec2 u;void main(){u=p*.5+.5;gl_Position=vec4(p,0,1);}'); sh(gl.FRAGMENT_SHADER, FS); gl.linkProgram(p); gl.useProgram(p); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const l = gl.getAttribLocation(p, 'p'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0); const M = {}; U = (n) => M[n] ??= gl.getUniformLocation(p, n); 'abcd'.split('').forEach((n, i) => { tex.push(gl.createTexture()); gl.uniform1i(U(n), i); }); }
  addEventListener('resize', fit); fit();
  /** 進到遊戲就把圖從顯示卡拿掉 */
  const loop = (now) => { if (box.hidden || !box.clientWidth) { dead = true; removeEventListener('resize', fit); gl?.getExtension('WEBGL_lose_context')?.loseContext(); return; } draw(now); requestAnimationFrame(loop); }; requestAnimationFrame(loop);
  return { knock() { dip = performance.now(); }, out() { off = performance.now(); }, set at(v) { at = v; }, get ready() { return ready; } };
}
