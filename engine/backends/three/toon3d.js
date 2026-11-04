// mega-shot · "cartoon in 3D" look for the Three.js backend (adapted from claude-animated-shorts, MIT, mromidev; see
// references/cartoon-3d-story.md). Three parts, all optional:
//   toonPost(ctx, opts)   post chain  ink → depth of field → bloom → tone map → grade   (use instead of post())
//   InkPass / NOINK       thin ink outlines on the 3D world only (silhouettes + creases), width scales with output height
//   beanCard(ctx, opts)   a flat bean-head cartoon figure on a Canvas2D texture, camera-facing plane lit by nothing (starter)
// Everything that must never be outlined (sky domes, character cards, sprites, smoke) goes on layer NOINK:
//   obj.layers.set(NOINK)   — toonPost() enables NOINK on the camera for the main render.
import { THREE, post } from '/ms/backends/three/ms3d.js';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

export const NOINK = 3;

const VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const NORMAL_MAT = () => new THREE.ShaderMaterial({
  side: THREE.DoubleSide,
  vertexShader: '#include <common>\n#include <skinning_pars_vertex>\nvarying vec3 vN; varying vec3 vV; void main(){\n#include <skinbase_vertex>\n#include <beginnormal_vertex>\n#include <skinnormal_vertex>\n#include <defaultnormal_vertex>\nvN = normalize(transformedNormal);\n#include <begin_vertex>\n#include <skinning_vertex>\n#include <project_vertex>\nvV = mvPosition.xyz; }',   // skinned figures are outlined in their posed shape
  fragmentShader: 'varying vec3 vN; varying vec3 vV; void main(){ vec3 n = dot(vN, vN) < 1e-8 ? normalize(cross(dFdx(vV), dFdy(vV))) : normalize(vN) * (gl_FrontFacing ? 1. : -1.); gl_FragColor = vec4(n, 1.); }',
});
const MASK_FRAG = /* glsl */ `
#include <packing>
uniform sampler2D tColor, tNormal, tDepth; uniform vec2 texel; uniform float cNear, cFar, wNear, wFar, dNear, dFar, creaseScale, depthLo, cosLo, cosHi, farOpacity, fadeNear, fadeFar, pxScale, strength; uniform vec3 inkColor;
varying vec2 vUv;
const vec2 STEP[4] = vec2[4](vec2(1., 0.), vec2(0., 1.), vec2(1., 1.), vec2(1., -1.));
const float SLEN[4] = float[4](1., 1., 1.41421, 1.41421);
#define RMAX 9
float dist(vec2 uv){ return -perspectiveDepthToViewZ(texture2D(tDepth, uv).x, cNear, cFar); }
void main(){
  vec4 base = texture2D(tColor, vUv); vec4 nc = texture2D(tNormal, vUv);
  if (nc.a < .5) { gl_FragColor = base; return; }                          // sky / empty / character card (occluder, a = .3): ink lives on the near world object only
  float zc = dist(vUv), t = clamp(log(zc / dNear) / log(dFar / dNear), 0., 1.);
  float w = mix(wNear, wFar, t) * pxScale, hc = .5 * w * creaseScale, cov = 0.;
  for (int a = 0; a < 4; a++) for (int r = 1; r <= RMAX; r++) {
    vec2 o = STEP[a] * texel * float(r); float d = (float(r) - .5) * SLEN[a];
    float cw = clamp(w + .5 - d, 0., 1.), ch = clamp(hc + .5 - d, 0., 1.);
    if (cw <= 0. && ch <= 0.) break;
    vec4 n1 = texture2D(tNormal, vUv + o), n2 = texture2D(tNormal, vUv - o);
    if (n1.a < .1 || n2.a < .1) { cov = max(cov, cw); continue; }             // silhouette against sky / empty
    if (n1.a < .5 || n2.a < .5) {                                             // next to a character card: ink only if the card is behind us
      float zo = n1.a < .5 ? dist(vUv + o) : dist(vUv - o); if (zo > zc * (1. + depthLo * 3.)) cov = max(cov, cw); continue; }
    float z1 = dist(vUv + o), z2 = dist(vUv - o);
    // signed 2nd difference of 1/z is exactly 0 on any plane (no false lines on grazing ground), negative on the NEAR side of a depth jump
    if ((1. / z1 + 1. / z2 - 2. / zc) * zc < -depthLo) cov = max(cov, cw);
    else if (abs(z1 - zc) < zc * depthLo * 2.) cov = max(cov, ch * (1. - smoothstep(cosLo, cosHi, dot(nc.xyz, n1.xyz))));   // crease between faces at the same depth
    if (abs(z2 - zc) < zc * depthLo * 2.) cov = max(cov, ch * (1. - smoothstep(cosLo, cosHi, dot(nc.xyz, n2.xyz))));
  }
  float op = strength * mix(1., farOpacity, t) * (1. - smoothstep(fadeNear, fadeFar, zc));
  gl_FragColor = vec4(mix(base.rgb, inkColor, clamp(cov * op, 0., 1.)), base.a);
}`;

export class InkPass extends Pass {
  constructor(scene, camera, W, H, o = {}) {
    super(); this.scene = scene; this.camera = camera; this.mat = NORMAL_MAT();
    this.rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthTexture: new THREE.DepthTexture(W, H) });
    const D = { color: '#030303', strength: 1, widthNear: 5.1, widthFar: 3.3, distNear: 6, distFar: 90, creaseScale: .8, depthLo: .01, angleLo: 35, angleHi: 50, farOpacity: .95, fadeNear: 150, fadeFar: 450, ...o };
    this.quad = new FullScreenQuad(new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: MASK_FRAG, depthTest: false, depthWrite: false, uniforms: {
      tColor: { value: null }, tNormal: { value: this.rt.texture }, tDepth: { value: this.rt.depthTexture }, texel: { value: new THREE.Vector2(1 / W, 1 / H) }, cNear: { value: camera.near }, cFar: { value: camera.far },
      wNear: { value: D.widthNear }, wFar: { value: D.widthFar }, dNear: { value: D.distNear }, dFar: { value: D.distFar }, creaseScale: { value: D.creaseScale }, depthLo: { value: D.depthLo },
      cosLo: { value: Math.cos(D.angleHi * Math.PI / 180) }, cosHi: { value: Math.cos(D.angleLo * Math.PI / 180) }, farOpacity: { value: D.farOpacity }, fadeNear: { value: D.fadeNear }, fadeFar: { value: D.fadeFar },
      pxScale: { value: H / 1920 }, strength: { value: D.strength }, inkColor: { value: new THREE.Color(D.color) } } }));
    this.u = this.quad.material.uniforms;
  }
  occMat(m) {
    if (!this._occ) this._occ = new Map();
    let o = this._occ.get(m); if (o) return o;
    o = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { map: { value: m.map }, uvT: { value: m.map ? m.map.matrix : new THREE.Matrix3() } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: 'uniform sampler2D map; varying vec2 vUv; void main(){ if (texture2D(map, vUv).a < .5) discard; gl_FragColor = vec4(0., 0., 0., .3); }' });
    this._occ.set(m, o); return o;
  }
  setSize(W, H) { this.rt.setSize(W, H); this.u.texel.value.set(1 / W, 1 / H); this.u.pxScale.value = H / 1920; }
  render(renderer, writeBuffer, readBuffer) {
    const { scene, camera } = this, bg = scene.background, fog = scene.fog, ov = scene.overrideMaterial, mask = camera.layers.mask, clear = renderer.getClearColor(new THREE.Color()), ca = renderer.getClearAlpha(), tgt = renderer.getRenderTarget();
    scene.background = null; scene.fog = null; scene.overrideMaterial = this.mat; camera.layers.set(0);       // world only (layer 0), normals as colour
    renderer.setRenderTarget(this.rt); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(scene, camera);
    // character cards (userData.occlude) go in as occluders: alpha-tested, real depth, marker a = .3 → no world ink drawn over them
    scene.overrideMaterial = null; const occ = []; scene.traverse(o => { if (o.isMesh && o.userData.occlude && o.visible) occ.push(o); });
    if (occ.length) { const sw = occ.map(o => [o, o.material, o.layers.mask]);
      for (const [o, m] of sw) { o.material = this.occMat(m); o.layers.set(0); }
      const vis = []; scene.traverse(o => { if (o.isMesh && !o.userData.occlude && o.visible) { vis.push(o); o.visible = false; } });
      renderer.autoClear = false; renderer.render(scene, camera); renderer.autoClear = true;
      vis.forEach(o => o.visible = true); for (const [o, m, lm] of sw) { o.material = m; o.layers.mask = lm; } }
    scene.background = bg; scene.fog = fog; scene.overrideMaterial = ov; camera.layers.mask = mask; renderer.setClearColor(clear, ca);
    this.u.tColor.value = readBuffer.texture; this.u.cNear.value = camera.near; this.u.cFar.value = camera.far;
    renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer); this.quad.render(renderer); renderer.setRenderTarget(tgt);
  }
}

// lens blur from the ink pass's depth (world + alpha-tested character cards, so no sharp rectangles around characters).
// amount = blur radius in px (1080x1920) at infinity, focus = distance in metres; 0 = off. Gather blur, 32 taps on a spiral.
const LENS_FRAG = /* glsl */ `
#include <packing>
uniform sampler2D tColor, tDepth; uniform vec2 texel; uniform float cNear, cFar, focus, amount, maxPx; varying vec2 vUv;
float coc(vec2 uv){ float z = -perspectiveDepthToViewZ(texture2D(tDepth, uv).x, cNear, cFar); return clamp(amount * abs(1. - focus / max(z, .01)), 0., maxPx); }
void main(){
  vec4 base = texture2D(tColor, vUv); float c0 = coc(vUv);
  if (amount <= 0. || c0 < .6) { gl_FragColor = base; return; }
  vec3 acc = base.rgb; float wsum = 1.;
  for (int i = 1; i < 32; i++) {
    float r = sqrt(float(i) / 31.) * c0, a = float(i) * 2.39996; vec2 uv = vUv + vec2(cos(a), sin(a)) * r * texel;
    float cs = coc(uv), w = clamp(cs - r + 1., 0., 1.);                 // a sharp neighbour does not bleed into a blurred pixel
    acc += texture2D(tColor, uv).rgb * w; wsum += w;
  }
  gl_FragColor = vec4(acc / wsum, base.a);
}`;
export class LensPass extends Pass {
  constructor(ink, camera, W, H) { super(); this.ink = ink; this.camera = camera;
    this.quad = new FullScreenQuad(new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: LENS_FRAG, depthTest: false, depthWrite: false, uniforms: {
      tColor: { value: null }, tDepth: { value: ink.rt.depthTexture }, texel: { value: new THREE.Vector2(1 / W, 1 / H) }, cNear: { value: .1 }, cFar: { value: 1000 }, focus: { value: 5 }, amount: { value: 0 }, maxPx: { value: 24 * H / 1920 } } }));
    this.u = this.quad.material.uniforms; this.scale = H / 1920; }
  set(focus, amountPx) { this.u.focus.value = focus; this.u.amount.value = amountPx * this.scale; }
  render(renderer, writeBuffer, readBuffer) { this.u.tColor.value = readBuffer.texture; this.u.cNear.value = this.camera.near; this.u.cFar.value = this.camera.far; renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer); this.quad.render(renderer); }
}

// post chain: ink first (own pass, before the blur), then the normal mega-shot chain (AO off by default: it fights flat toon shading)
export function toonPost(ctx, { ink = {}, ao = false, dof = null, bloom = .12, grade = { contrast: 1.08, saturation: 1.12, warmth: .03, vignette: .12 } } = {}) {
  const { composer, scene, camera, W, H } = ctx; camera.layers.enable(NOINK);
  const n0 = composer.passes.length; const passes = post(ctx, { ao, dof, bloom, grade });
  passes.ink = new InkPass(scene, camera, W, H, ink);
  composer.insertPass(passes.ink, n0 + 1);                                  // after RenderPass + sanitize, before AO / DoF / bloom
  passes.lens = new LensPass(passes.ink, camera, W, H); composer.insertPass(passes.lens, n0 + 2);   // passes.lens.set(focusMetres, blurPx) per shot
  return passes;
}

// ---------- bean-head cartoon figure on a card (starter: head, torso, stick limbs, 5 faces) ----------
export const INK = '#241726';
export function drawBean(g, { x = 300, y = 975, scale = 1, skin = '#ffe2c2', shirt = '#f08a2c', pants = '#3b5b9a', hair = null, face = 'neutral', arm = [.4, -.4], walk = 0 } = {}) {
  const s = scale, hx = x, headW = 240 * s, headH = 240 * s * .94, legH = 1.4 * headH, torso = headH * .9, hipY = y - legH, shY = hipY - torso, headY = shY - headH * .55;
  g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = INK; const lw = Math.max(3, 9 * s); g.lineWidth = lw;
  const limb = (x0, y0, x1, y1, c) => { g.strokeStyle = INK; g.lineWidth = lw * 1.9; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); g.strokeStyle = c; g.lineWidth = lw * .9; g.stroke(); };
  const sw = Math.sin(walk) * headW * .35;
  limb(hx - headW * .12, hipY, hx - headW * .12 + sw, y, pants); limb(hx + headW * .12, hipY, hx + headW * .12 - sw, y, pants);
  for (const [k, side] of [[0, -1], [1, 1]]) { const a = arm[k] + (walk ? Math.sin(walk + k * Math.PI) * .5 : 0); limb(hx + side * headW * .38, shY + 6, hx + side * (headW * .38 + Math.sin(a) * torso * .8), shY + 6 + Math.cos(a) * torso * .8, shirt); }
  g.fillStyle = shirt; g.strokeStyle = INK; g.lineWidth = lw; g.beginPath(); g.roundRect(hx - headW * .42, shY, headW * .84, torso, headW * .22); g.fill(); g.stroke();
  g.fillStyle = skin; g.beginPath(); g.moveTo(hx, headY - headH * .62);                    // bean: pointier crown, narrower chin
  g.bezierCurveTo(hx + headW * .62, headY - headH * .5, hx + headW * .6, headY + headH * .5, hx + headW * .12, headY + headH * .52);
  g.bezierCurveTo(hx - headW * .05, headY + headH * .56, hx - headW * .05, headY + headH * .56, hx - headW * .12, headY + headH * .52);
  g.bezierCurveTo(hx - headW * .6, headY + headH * .5, hx - headW * .62, headY - headH * .5, hx, headY - headH * .62); g.fill(); g.stroke();
  if (hair) { g.fillStyle = hair; g.beginPath(); g.moveTo(hx - headW * .55, headY - headH * .12); g.bezierCurveTo(hx - headW * .5, headY - headH * .75, hx + headW * .5, headY - headH * .75, hx + headW * .55, headY - headH * .12); g.bezierCurveTo(hx + headW * .2, headY - headH * .3, hx - headW * .2, headY - headH * .3, hx - headW * .55, headY - headH * .12); g.fill(); g.stroke(); }
  const ex = headW * .13, ey = headY - headH * .02; g.fillStyle = INK; g.strokeStyle = INK; g.lineWidth = Math.max(2, 6 * s);
  const eye = (cx, kind) => { if (kind === 'closed') { g.beginPath(); g.moveTo(cx - ex * .5, ey); g.lineTo(cx + ex * .5, ey); g.stroke(); } else { g.beginPath(); g.ellipse(cx, ey, ex * .28, ex * (kind === 'wide' ? .62 : .42), 0, 0, 7); g.fill(); } };
  const kind = { neutral: 'dot', happy: 'dot', sad: 'dot', shock: 'wide', blink: 'closed' }[face] || 'dot'; eye(hx - ex, kind); eye(hx + ex, kind);
  const my = headY + headH * .24; g.beginPath();
  if (face === 'happy') g.arc(hx, my - 4 * s, ex * .9, .15, Math.PI - .15); else if (face === 'sad') g.arc(hx, my + 10 * s, ex * .8, Math.PI + .25, -.25); else if (face === 'shock') g.ellipse(hx, my, ex * .35, ex * .5, 0, 0, 7); else { g.moveTo(hx - ex * .6, my); g.lineTo(hx + ex * .6, my); } g.stroke();
}
// returns a plane (height `h` metres, camera-facing: call `card.lookAt(camera.position)` each frame or set card.userData.billboard = true) with its own canvas; card.draw(opts) redraws it
export function beanCard(ctx, { h = 1.8, ...fig } = {}) {
  const cv = document.createElement('canvas'); cv.width = 600; cv.height = 1000; const g = cv.getContext('2d'), tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(h * .6, h).translate(0, h / 2, 0), new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: .02, side: THREE.DoubleSide, toneMapped: false }));
  m.layers.set(NOINK); m.userData.billboard = true;
  m.draw = (o = {}) => { g.clearRect(0, 0, 600, 1000); drawBean(g, { ...fig, ...o }); tex.needsUpdate = true; }; m.draw();
  m.face = camera => { m.rotation.y = Math.atan2(camera.position.x - m.position.x, camera.position.z - m.position.z); };
  return m;
}
