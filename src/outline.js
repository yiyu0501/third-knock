// 粉筆描邊：把眼前能動的東西圈起來，代替文字提示。先把物件畫成剪影，再沿著邊緣畫粉筆線。
import * as THREE from 'three';
export function createOutline(renderer) {
  const rt = new THREE.WebGLRenderTarget(2, 2, { depthBuffer: false }), white = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, toneMapped: false }), scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), sz = new THREE.Vector2(), vp = new THREE.Vector4(), sc = new THREE.Vector4();
  const mat = new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, toneMapped: false, uniforms: { t: { value: rt.texture }, px: { value: new THREE.Vector2() }, time: { value: 0 }, a: { value: 1 }, res: { value: new THREE.Vector2() } },
    vertexShader: 'varying vec2 u; void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `varying vec2 u; uniform sampler2D t; uniform vec2 px,res; uniform float time,a;
      float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      void main(){ float k=floor(time*5.)*7.3; vec2 q=u*res; vec2 w=(vec2(n(q*.035+k),n(q*.035+k+9.))-.5)*4.5; vec2 v=u+w*px; float c=texture2D(t,v).r,o=0.,f=0.;
        for(int i=0;i<14;i++){float g=float(i)*.4488; vec2 d=vec2(cos(g),sin(g)); o=max(o,texture2D(t,v+d*px*3.4).r); f=max(f,texture2D(t,v+d*px*1.6).r);}
        float e=max(0.,o-f); float grit=n(q*vec2(.55,1.)+k)*.6+h(floor(q*.7)+k)*.55; float m=e*smoothstep(.28,.62,grit); if(m<.02)discard; gl_FragColor=vec4(.945,.93,.885,m*a); }` });
  scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat));
  return { alpha: 1,
    draw(objects, view, camera, time, rect) {                    // rect：這一面在畫布上的位置（畫面像素）
      const list = objects.filter(Boolean); if (!list.length || this.alpha < .02) return;
      renderer.getDrawingBufferSize(sz); const pr = renderer.getPixelRatio(), w = Math.max(2, Math.round((rect ? rect[2] * pr : sz.x) / 2)), h = Math.max(2, Math.round((rect ? rect[3] * pr : sz.y) / 2)); if (rt.width !== w || rt.height !== h) rt.setSize(w, h);
      const on = []; for (const o of list) o.traverse((m) => { if (m.isMesh && m.visible) { m.layers.enable(2); on.push(m); } });
      const bg = view.background, env = view.environment, mask = camera.layers.mask, auto = renderer.autoClear, sh = renderer.shadowMap.autoUpdate, st = renderer.getScissorTest(); renderer.getViewport(vp); renderer.getScissor(sc);
      view.background = null; view.environment = null; view.overrideMaterial = white; camera.layers.set(2); renderer.shadowMap.autoUpdate = false; renderer.setScissorTest(false); renderer.setRenderTarget(rt); renderer.setClearColor(0, 1); renderer.clear(); renderer.render(view, camera); renderer.setRenderTarget(null);
      view.background = bg; view.environment = env; view.overrideMaterial = null; camera.layers.mask = mask; on.forEach((m) => m.layers.disable(2)); renderer.setScissorTest(st); renderer.setViewport(vp); renderer.setScissor(sc);
      const u = mat.uniforms; u.px.value.set(1 / w, 1 / h); u.res.value.set(w, h); u.time.value = time; u.a.value = this.alpha; renderer.autoClear = false; renderer.render(scene, cam); renderer.autoClear = auto; renderer.shadowMap.autoUpdate = sh;
    } };
}
