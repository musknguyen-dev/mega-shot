// mega-shot · 3D cartoon figures from the shared Blender kit (engine/backends/blender/figure_kit.py → figure.glb).
// Same shape grammar for every character: white sphere head + flat drawn face decal, pawn robe (body 'robe') or tunic +
// stick legs (body 'tunic'), sleeve-tube arms with ball hands, toggled 3D hats/extras. Lit by the scene (toon), cast
// shadows, outlined by the toon3d ink pass (world layer).
//   const cap = await figure(C, CAPTAIN3D({ moustache: '#3a2a20' }), { h: 1.7 });  scene.add(cap);
//   cap.set({ pose: 'point', face: 'proud', walk: t * 7, idle: t, seed: 2, lie: 0, yaw: .35, hold: 'lime' }, camera);
import { THREE } from '/ms/backends/three/ms3d.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { NOINK } from '/ms/backends/three/toon3d.js';
import { INK } from '/ms/backends/three/toonchar.js';

const GRAD = (() => { const d = new Uint8Array([90, 90, 90, 255, 175, 175, 175, 255, 255, 255, 255, 255]); const t = new THREE.DataTexture(d, 3, 1); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
let KIT = null; const kit = () => KIT ||= new GLTFLoader().loadAsync('/ms/backends/three/figure.glb');

// presets: body robe|tunic, hat, extras, colours by material role
const base = { skin: '#fffaf2', legs: '#1c1a20', shoes: '#1c1a20', collar: '#f6f2e8', hat2: '#d9a441', trim: '#e2b64a', belt: '#d9a441' };
export const SAILOR3D = (o = {}) => ({ ...base, body: 'tunic', hat: 'knit', hair: null, hairCol: '#3a2618', extras: ['kerchief', 'belt'], bodyCol: '#f4f1ea', stripes: '#2f4f86', sleeve: '#f4f1ea', hatCol: '#c8453a', hat2: '#a8352c', trim: '#1f2c52', belt: '#3a2618', ...o });
export const CAPTAIN3D = (o = {}) => ({ ...base, body: 'robe', hat: 'tricorn', hair: 'short', hairCol: '#4a3020', extras: ['buttons', 'epaulettes'], bodyCol: '#26375f', sleeve: '#26375f', hatCol: '#1d2440', ...o });
export const SURGEON3D = (o = {}) => ({ ...base, body: 'robe', hat: 'wig', extras: [], bodyCol: '#2c2b33', sleeve: '#2c2b33', hatCol: '#f2efe8', glasses: true, ...o });
export const ADMIRAL3D = (o = {}) => ({ ...base, body: 'robe', hat: 'bicorne', hair: 'short', hairCol: '#d8d8dc', extras: ['buttons', 'epaulettes', 'belt'], bodyCol: '#1f2c52', sleeve: '#1f2c52', hatCol: '#151a30', belt: '#c0353a', ...o });
export const SOLDIER3D = (o = {}) => ({ ...base, body: 'robe', hat: 'tricorn', hair: 'short', hairCol: '#b9b9c2', extras: ['buttons', 'belt'], bodyCol: '#b8342e', sleeve: '#b8342e', hatCol: '#1c1a20', trim: '#f4f1ea', belt: '#f4f1ea', ...o });
export const OFFICIAL3D = (o = {}) => ({ ...base, body: 'robe', hat: 'official', hair: 'short', hairCol: '#1c1a20', extras: ['collar', 'belt'], bodyCol: '#2f9a8a', sleeve: '#2f9a8a', hatCol: '#1c1a20', ...o });
export const GENERAL3D = (o = {}) => ({ ...base, body: 'robe', hat: 'helmet', hair: 'short', hairCol: '#1c1a20', extras: ['cape', 'belt'], bodyCol: '#2a2a30', sleeve: '#2a2a30', hatCol: '#2a2a30', hat2: '#8a4ab8', body2: '#6a3a9a', ...o });

// arm/leg angles (radians): ab = raise sideways, fw = raise forward, el = elbow bend; [left, right]
const POSES = {
  idle: [{ ab: .12, fw: .08, el: .2 }, { ab: .12, fw: .08, el: .2 }], walk: [{ ab: .1, fw: 0, el: .3 }, { ab: .1, fw: 0, el: .3 }],
  point: [{ ab: .12, fw: .08, el: .2 }, { ab: .35, fw: 1.35, el: .05 }], salute: [{ ab: .12, fw: .08, el: .2 }, { ab: 1.1, fw: .5, el: 2.3 }],
  armsUp: [{ ab: 2.5, fw: .2, el: .25 }, { ab: 2.5, fw: .2, el: .25 }], scratch: [{ ab: .12, fw: .1, el: .3 }, { ab: 1.15, fw: .45, el: 2.5 }],
  hold: [{ ab: .12, fw: .1, el: .25 }, { ab: .15, fw: .55, el: 1.1 }], cross: [{ ab: .05, fw: .5, el: 1.9 }, { ab: .05, fw: .5, el: 1.9 }],
  wave: [{ ab: .12, fw: .08, el: .2 }, { ab: 2.3, fw: .3, el: .6 }], shrug: [{ ab: .55, fw: .5, el: 1.5 }, { ab: .55, fw: .5, el: 1.5 }],
  sit: [{ ab: .15, fw: .5, el: .9 }, { ab: .15, fw: .5, el: .9 }], talk: [{ ab: .18, fw: .25, el: .6 }, { ab: .4, fw: .75, el: 1.2 }], lie: [{ ab: .4, fw: 0, el: .1 }, { ab: .4, fw: 0, el: .1 }],
};

const stripeTex = (base, col) => { const c = document.createElement('canvas'); c.width = 64; c.height = 256; const g = c.getContext('2d'); g.fillStyle = base; g.fillRect(0, 0, 64, 256); g.fillStyle = col; for (let y = 10; y < 230; y += 34) g.fillRect(0, y, 64, 13); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; return t; };
const toonM = (color, map = null) => new THREE.MeshToonMaterial({ color, map, gradientMap: GRAD });

// ---------- face painter for the sphere decal (512 px = head width; centre 256; hat band ends near y 150) ----------
// layout top→bottom: brows 214 · eyes 258 · moustache 318 · mouth 350 · goatee 392 · beard frames cheeks + chin, mouth stays visible
export function paintFace(g, f, kind = 'neutral', blink = false) {
  const X0 = 256, EY = 258, EX = 64, MY = 350; g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = INK; g.fillStyle = INK;
  const E = { happy: 'arc', grin: 'arc', proud: 'arc', toothless: 'arc', shock: 'wide', sick: 'droop', sleep: 'closed', smug: 'half', wince: 'closed', blink: 'closed' }[kind] || 'dot';
  const ek = blink ? 'closed' : E;
  if (f.beard) {   // full beard: cheeks → chin, with a hole for the mouth (even-odd)
    const b = new Path2D(); b.moveTo(X0 - 150, 268); b.bezierCurveTo(X0 - 160, 430, X0 - 90, 512, X0, 520); b.bezierCurveTo(X0 + 90, 512, X0 + 160, 430, X0 + 150, 268);
    b.bezierCurveTo(X0 + 120, 300, X0 + 80, 312, X0, 312); b.bezierCurveTo(X0 - 80, 312, X0 - 120, 300, X0 - 150, 268); b.closePath(); b.ellipse(X0, MY + 4, 50, 30, 0, 0, 7);
    g.fillStyle = f.beard; g.fill(b, 'evenodd'); g.lineWidth = 7; g.stroke(b);
    g.strokeStyle = 'rgba(36,23,38,.35)'; g.lineWidth = 4; for (const [x, y] of [[-100, 380], [-60, 440], [0, 470], [60, 440], [100, 380], [-120, 320], [120, 320]]) { g.beginPath(); g.moveTo(X0 + x - 10, y); g.quadraticCurveTo(X0 + x, y + 18, X0 + x + 8, y + 30); g.stroke(); }
    g.strokeStyle = INK; g.fillStyle = INK; }
  for (const s of [-1, 1]) { const x = X0 + s * EX;   // eyes
    g.lineWidth = 9;
    if (ek === 'closed') { g.beginPath(); g.moveTo(x - 20, EY + 2); g.quadraticCurveTo(x, EY + 16, x + 20, EY + 2); g.stroke(); }
    else if (ek === 'arc') { g.beginPath(); g.moveTo(x - 20, EY + 8); g.quadraticCurveTo(x, EY - 16, x + 20, EY + 8); g.stroke(); }
    else if (ek === 'droop') { g.beginPath(); g.ellipse(x, EY + 6, 12, 14, 0, 0, 7); g.fill(); g.lineWidth = 8; g.beginPath(); g.moveTo(x - 22, EY - 6); g.lineTo(x + 22, EY - 3); g.stroke(); }
    else if (ek === 'half') { g.beginPath(); g.ellipse(x, EY + 5, 12, 12, 0, 0, 7); g.fill(); g.lineWidth = 8; g.beginPath(); g.moveTo(x - 22, EY - 5); g.lineTo(x + 22, EY - 5); g.stroke(); }
    else { const w = ek === 'wide'; g.beginPath(); g.ellipse(x, EY, w ? 17 : 13, w ? 27 : 20, 0, 0, 7); g.fill(); } }
  const BR = { neutral: [0, 0], sad: [-12, 6], sick: [-9, 5], angry: [12, -10], shock: [-18, -18], wince: [10, -4], smug: [4, -6], proud: [-4, -4] }[kind] || [0, 0];   // brows [inner, outer] (+ = lower)
  g.lineWidth = 11; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(X0 + s * (EX - 24), 214 + BR[0]); g.lineTo(X0 + s * (EX + 26), 214 + BR[1]); g.stroke(); }
  // mouth
  g.lineWidth = 9; g.fillStyle = '#5a1f2a';
  const openM = (w, h, teeth, gaps) => { const p = new Path2D(); p.moveTo(X0 - w, MY - 6); p.quadraticCurveTo(X0, MY - 14, X0 + w, MY - 6); p.quadraticCurveTo(X0 + w * .8, MY + h, X0, MY + h); p.quadraticCurveTo(X0 - w * .8, MY + h, X0 - w, MY - 6); g.fill(p);
    if (teeth) { g.save(); g.clip(p); g.fillStyle = '#fffdf6'; const n = 5, tw = w * 2 / n; for (let i = 0; i < n; i++) { if (gaps && (i === 1 || i === 3)) continue; g.save(); g.translate(X0 - w + tw * (i + .5), MY - 2); g.rotate(kind === 'wobble' ? (i % 2 ? .25 : -.2) : 0); g.fillRect(-tw * .42, -10, tw * .84, 20); g.restore(); } g.restore(); }
    g.stroke(p); };
  if (kind === 'happy' || kind === 'proud') { g.beginPath(); g.arc(X0, MY - 22, 36, .35, Math.PI - .35); g.stroke(); }
  else if (kind === 'grin' || kind === 'toothless' || kind === 'wobble') openM(52, 40, true, kind === 'toothless');
  else if (kind === 'shock') { g.beginPath(); g.ellipse(X0, MY + 6, 22, 30, 0, 0, 7); g.fill(); g.stroke(); }
  else if (kind === 'angry') openM(40, 22, true, false);
  else if (kind === 'sad') { g.beginPath(); g.arc(X0, MY + 26, 30, Math.PI + .5, -.5); g.stroke(); }
  else if (kind === 'sick') { g.beginPath(); g.moveTo(X0 - 34, MY); for (let i = 1; i <= 6; i++) g.lineTo(X0 - 34 + i * 68 / 6, MY + (i % 2 ? -7 : 7)); g.stroke(); }
  else if (kind === 'sleep') { g.beginPath(); g.ellipse(X0, MY, 10, 8, 0, 0, 7); g.stroke(); }
  else if (kind === 'smug') { g.beginPath(); g.moveTo(X0 - 30, MY + 2); g.quadraticCurveTo(X0 + 4, MY + 14, X0 + 36, MY - 10); g.stroke(); }
  else if (kind === 'wince') { g.beginPath(); g.moveTo(X0 - 34, MY); for (let i = 1; i <= 4; i++) g.lineTo(X0 - 34 + i * 17, MY + (i % 2 ? -8 : 8)); g.stroke(); }
  else { g.beginPath(); g.moveTo(X0 - 24, MY); g.lineTo(X0 + 24, MY); g.stroke(); }
  if (f.moustache) { g.fillStyle = f.moustache; g.lineWidth = 5; for (const s of [-1, 1]) { const m = new Path2D(); m.moveTo(X0 + s * 4, MY - 30); m.bezierCurveTo(X0 + s * 30, MY - 46, X0 + s * 62, MY - 40, X0 + s * 80, MY - 18);
      m.bezierCurveTo(X0 + s * 60, MY - 26, X0 + s * 32, MY - 22, X0 + s * 4, MY - 16); m.closePath(); g.fill(m); g.stroke(m); } }
  if (f.goatee) { g.fillStyle = f.goatee; g.lineWidth = 5; const p = new Path2D(); p.moveTo(X0 - 20, MY + 34); p.quadraticCurveTo(X0, MY + 42, X0 + 20, MY + 34); p.lineTo(X0 + 4, MY + 96); p.lineTo(X0 - 4, MY + 96); p.closePath(); g.fill(p); g.stroke(p); }
  if (f.glasses) { g.lineWidth = 6; g.strokeStyle = INK; for (const s of [-1, 1]) { g.beginPath(); g.arc(X0 + s * EX, EY, 36, 0, 7); g.stroke(); } g.beginPath(); g.moveTo(X0 - EX + 36, EY - 4); g.quadraticCurveTo(X0, EY - 14, X0 + EX - 36, EY - 4); g.stroke(); }
}

export async function figure(C, spec, { h = 1.6 } = {}) {
  const src = (await kit()).scene, root = new THREE.Group(), fig = SkeletonUtils.clone(src); root.add(fig);
  const want = new Set(['head', 'face', 'upperarm_L', 'upperarm_R', 'forearm_L', 'forearm_R', 'hand_L', 'hand_R']);
  if (spec.body === 'tunic') ['body_tunic', 'thigh_L', 'thigh_R', 'shin_L', 'shin_R'].forEach(n => want.add(n)); else ['body_robe', 'feet_nubs'].forEach(n => want.add(n));
  if (spec.hat && spec.hat !== 'none') want.add('hat_' + spec.hat); if (spec.hair) want.add('hair_' + spec.hair); for (const e of spec.extras || []) want.add('extra_' + e);
  const mats = {}, M = (role, col, map) => mats[role] ||= Object.assign(toonM(col, map), role === 'body2' ? { side: THREE.DoubleSide } : {});
  const cv = document.createElement('canvas'); cv.width = cv.height = 512; const fg = cv.getContext('2d'), ftex = new THREE.CanvasTexture(cv); ftex.colorSpace = THREE.SRGBColorSpace; ftex.anisotropy = 8; ftex.flipY = false;   // glTF UVs are top-left based
  const bones = {};
  fig.traverse(o => {
    if (o.isBone) bones[o.name] = o;
    if (!o.isMesh) return; const n = o.name.replace(/_?\d+$/, ''); const mesh = [...want].find(w => o.name === w || o.name.startsWith(w)); o.visible = !!mesh;
    o.castShadow = o.receiveShadow = true; o.frustumCulled = false;
    const role = o.material.name;
    if (role === 'face') { o.material = new THREE.MeshBasicMaterial({ map: ftex, transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2 }); o.layers.set(NOINK); o.castShadow = false; o.renderOrder = 2; return; }
    const col = { skin: spec.skin, body: spec.bodyCol, body2: spec.body2 || spec.bodyCol, sleeve: spec.sleeve, legs: spec.legs, shoes: spec.shoes, hat: spec.hatCol, hat2: spec.hat2, trim: spec.trim, belt: spec.belt, collar: spec.collar, hair: spec.hairCol || '#2a1d18' }[role] || '#ff00ff';
    o.material = role === 'body' && spec.stripes ? M('bodyS', '#ffffff', stripeTex(spec.bodyCol, spec.stripes)) : role === 'sleeve' && spec.stripes ? M('sleeveS', '#ffffff', stripeTex(spec.sleeve, spec.stripes)) : M(role, col);
  });
  const sc = h / 1.33; fig.scale.setScalar(sc);
  // rest frames for posing: rotate bones about axes given in figure space
  fig.updateMatrixWorld(true); const rest = {}, inv = new THREE.Quaternion(), fq = fig.getWorldQuaternion(new THREE.Quaternion()).invert();
  for (const [n, b] of Object.entries(bones)) { const pq = b.parent ? b.parent.getWorldQuaternion(new THREE.Quaternion()) : new THREE.Quaternion(); rest[n] = { q: b.quaternion.clone(), pInv: fq.clone().multiply(pq).invert(), p: b.position.clone() }; }
  const B = n => bones[n] || bones[n.replace('.', '')];
  const rot = (n, list) => { const b = B(n); if (!b) return; const r = rest[b.name]; let q = new THREE.Quaternion(); for (const [ax, ang] of list) { const a = ax.clone().applyQuaternion(r.pInv).normalize(); q = new THREE.Quaternion().setFromAxisAngle(a, ang).multiply(q); } b.quaternion.copy(q.multiply(r.q)); };
  const X = new THREE.Vector3(1, 0, 0), Z = new THREE.Vector3(0, 0, 1);
  // held props in the right hand
  const props = { lime: new THREE.Mesh(new THREE.SphereGeometry(.07, 16, 10).scale(1.15, 1, 1), toonM('#86c64a')), lemon: new THREE.Mesh(new THREE.SphereGeometry(.075, 16, 10).scale(1.25, 1, 1), toonM('#ffd34a')),
    mug: new THREE.Mesh(new THREE.CylinderGeometry(.06, .055, .14, 14), toonM('#d9a24a')) };
  const hand = B('hand.R'); for (const p of Object.values(props)) { p.visible = false; p.castShadow = true; if (hand) { hand.add(p); p.position.set(0, .09 / sc, .03 / sc); p.scale.setScalar(1 / sc); } }
  let key = ''; root.lie = 0; root.spec = spec;
  root.set = (o = {}, camera) => {
    const f = { ...spec, ...(o.outfit || {}) }, pose = o.pose || 'idle', P = POSES[pose] || POSES.idle, t = o.idle || 0, sd = o.seed || 0;
    // face decal (redrawn only when it changes)
    const k = JSON.stringify([o.face, o.blink, o.sick, f.moustache, f.beard, f.goatee, f.glasses, o.fxKey]);
    if (k !== key) { key = k; fg.clearRect(0, 0, 512, 512); const ff = { ...f, glasses: f.glasses };
      paintFace(fg, ff, o.face || 'neutral', o.blink);
      if (o.fx) o.fx(fg, { hx: 256, headCy: 258, hw: 230, hh: 200, s: 1.6, shY: 512, hipY: 512, x: 256 });
      ftex.needsUpdate = true; mats.skin && mats.skin.color.set(o.sick ? '#d9ecc0' : spec.skin); }
    // arms: pose + idle sway + walk swing
    const swing = o.walk ? Math.sin(o.walk) : 0;
    P.forEach((a, i) => { const s = i ? -1 : 1, n = i ? 'R' : 'L', sway = t ? Math.sin(t * 1.7 + sd + i * 1.9) * .06 : 0;
      const wav = pose === 'wave' && i ? Math.sin(t * 9) * .35 : 0, tk = pose === 'talk' ? (i ? 1 : .4) : 0;   // talk: the hands gesture while speaking
      rot(`upper_arm.${n}`, [[Z, s * (a.ab + sway + wav + tk * Math.sin(t * 3.7 + i) * .22)], [X, -(a.fw + tk * Math.sin(t * 2.9 + i * 2) * .3 + (pose === 'walk' || o.walk ? swing * .6 * (i ? 1 : -1) : 0))]]);
      rot(`forearm.${n}`, [[X, -(a.el + tk * Math.sin(t * 4.3 + i) * .35 + (o.walk ? .25 : 0))]]); });
    // legs (tunic): walk / sit
    for (const [i, n] of [[0, 'L'], [1, 'R']]) { const ws = pose === 'walk' || o.walk ? swing * .6 * (i ? -1 : 1) : 0, sit = pose === 'sit';
      rot(`thigh.${n}`, [[X, -(sit ? 1.45 : ws)]]); rot(`shin.${n}`, [[X, sit ? 1.45 : Math.max(0, -ws) * .8]]); }
    const head = B('head'); if (head) rot('head', [[X, (t ? Math.sin(t * 2.1 + sd) * .03 : 0) + (pose === 'talk' ? Math.sin(t * 5.1) * .05 : 0) + (o.nod || 0)], [Z, (o.tilt || 0) + (t ? Math.sin(t * .9 + sd) * .04 : 0)]]);
    const hips = B('hips'); const bob = o.walk ? Math.abs(Math.cos(o.walk)) * .02 : t ? Math.sin(t * 2.1 + sd) * .004 : 0;
    fig.position.y = (pose === 'sit' ? -.2 : 0) + bob; fig.rotation.z = o.walk && f.body === 'robe' ? Math.sin(o.walk) * .07 : 0;   // robe figures waddle
    fig.rotation.x = o.walk ? .07 : 0;   // lean into the walk
    for (const [n, p] of Object.entries(props)) p.visible = o.hold === n;
    // facing: towards the camera + yaw (3/4 view by default), lying = fall on the back
    if (camera && o.face !== undefined) { const wp = root.getWorldPosition(new THREE.Vector3()); root.rotation.y = Math.atan2(camera.position.x - wp.x, camera.position.z - wp.z) + (o.yaw ?? .3); }
    root.rotation.x = -root.lie * Math.PI / 2 * .95; fig.position.z = root.lie * .05;
  };
  root.set({ face: 'neutral' }); return root;
}
