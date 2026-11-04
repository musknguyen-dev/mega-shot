// mega-shot · director kit for cartoon-in-3D stories (references/cartoon-3d-story.md): easing, camera keys with creeping
// holds and flip-kicks, look blending, word-timed cues from build/timeline.json, and flat 2D effect overlays projected
// from 3D anchors. Used by templates/cartoon3d/film.html; proven on videos/c1-limeys.
//   import * as D from '/ms/backends/three/direct3d.js';
//   D.times(TL); D.view(C.camera, W, H); const tw = D.W('hook', 'storms'); D.applyCam(C, D.creep(D.cam(p, l, 50), lt), t);
import { THREE } from '/ms/backends/three/ms3d.js';
import { INK } from '/ms/backends/three/toonchar.js';
import { LOOKS } from '/ms/backends/three/toonsets.js';
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k, P = (t, a, b) => clamp((t - a) / (b - a));
export const eio = k => k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2, eout = k => 1 - Math.pow(1 - k, 4), back = k => 1 + 2.7 * Math.pow(k - 1, 3) + 1.7 * Math.pow(k - 1, 2);
export const cam = (p, l, fov = 34, roll = 0) => ({ p, l, fov, roll });
export const mix = (A, B, k) => ({ p: A.p.map((v, i) => lerp(v, B.p[i], k)), l: A.l.map((v, i) => lerp(v, B.l[i], k)), fov: lerp(A.fov, B.fov, k), roll: lerp(A.roll || 0, B.roll || 0, k) });
export const creep = (c, s, rate = .0022) => { const k = Math.min(.3, s * 30 * rate); return { ...c, p: c.p.map((v, i) => lerp(v, c.l[i], k)) }; };   // every hold pushes in
export const mixLook = (a, b, k) => { const A = LOOKS[a], B = LOOKS[b], o = {}; const cm = (x, y) => '#' + new THREE.Color(x).lerp(new THREE.Color(y), k).getHexString();
  for (const key of Object.keys(A)) o[key] = typeof A[key] === 'string' ? cm(A[key], B[key]) : Array.isArray(A[key]) ? A[key].map((v, i) => typeof v === 'string' ? cm(v, B[key][i]) : lerp(v, B[key][i], k)) : lerp(A[key], B[key], k); return o; };

// ---------- word timings: W(scene, word, k) = start of the k-th matching word (fallback: data.txt spread over the scene) ----------
// ---------- word timings ----------
export const SC = {}, WD = {}; const norm = w => w.toLowerCase().replace(/[^a-z0-9']/g, '');
export function times(TL) {
  for (const s of TL.scenes) { SC[s.id] = { t0: s.t0, t1: s.t1, v0: s.voice ? s.voice.t0 : s.t0 + .15, vd: s.voice ? s.voice.dur : s.t1 - s.t0 - .4 }; WD[s.id] = []; }
  for (const sub of TL.subs || []) for (const w of sub.w || []) { const s = TL.scenes.find(s => w[1] >= s.t0 - .02 && w[1] < s.t1); if (s) WD[s.id].push([norm(w[0]), w[1]]); }
  for (const s of TL.scenes) if (!WD[s.id].length && s.data && s.data.txt) { const ws = s.data.txt.split(/\s+/), tot = ws.reduce((a, w) => a + w.length + 1, 0); let acc = 0; for (const w of ws) { WD[s.id].push([norm(w), SC[s.id].v0 + acc / tot * SC[s.id].vd]); acc += w.length + 1; } }
}
export const W = (id, word, k = 0) => { let n = 0; for (const w of WD[id] || []) if (w[0] === word || w[0].startsWith(word)) { if (n++ === k) return w[1] - .05; } console.warn('word not found', id, word); return SC[id].v0; };   // reactions land just before the word

export const blink = (t, seed) => (t * 1.3 + seed * .37) % 1.9 < .13;
// impact flip-kicks: kick(t0) registers, applyCam() shakes for 7 frames (sign flips every frame, decaying)
const KICKS = new Set(); export const kick = t0 => KICKS.add(Math.round(t0 * 1000) / 1000);
export function applyCam(C, cm, t) {
  let sh = 0; for (const k of KICKS) if (t >= k && t < k + .24) { const f = Math.round((t - k) * 30); sh = (f % 2 ? 1 : -1) * (1 - (t - k) / .24) * .05; }
  C.camera.position.set(cm.p[0] + sh, cm.p[1] + sh * .6, cm.p[2]); C.camera.up.set(0, 1, 0); C.camera.lookAt(...cm.l); C.camera.rotateZ((cm.roll || 0) * Math.PI / 180); C.camera.fov = cm.fov; C.camera.updateProjectionMatrix();
}
// toss: small objects (teeth, coins, hats) thrown from `origin` at t0, falling with a bounce onto y = floor
export function toss(meshes, t, t0, origin, floor = .03) { meshes.forEach((m, i) => { const d = t - t0 - i * .06; m.visible = d >= 0; if (d < 0) return; const vx = (i - (meshes.length - 1) / 2) * .35, vz = .5 + (i % 3) * .2, vy = 1.4 + (i % 2) * .5;
  let y = origin.y + vy * d - 4.9 * d * d; const tl = (vy + Math.sqrt(vy * vy + 19.6 * (origin.y - floor))) / 9.8; if (d > tl) { const e = d - tl, v2 = vy * .3; y = floor + Math.max(0, v2 * e - 4.9 * e * e); }
  const dd = Math.min(d, tl + .4); m.position.set(origin.x + vx * dd * .5, Math.max(floor, y), origin.z + vz * dd * .5); m.rotation.set(d * 9 + i, d * 5, d * 7); }); }

// ---------- 2D overlays (draw after C.draw(x)); view() must be called once per frame after the camera is placed ----------
let CAM = null, Wd = 1080, H = 1920; export const view = (camera, w, h) => { CAM = camera; Wd = w; H = h; };
const proj = v => { const p = v.clone().project(CAM); return [(p.x + 1) / 2 * Wd, (1 - p.y) / 2 * H]; };export function flash(x, k) { if (k <= 0) return; x.fillStyle = `rgba(235,240,255,${k})`; x.fillRect(0, 0, Wd, H); }
export function rain(x, t, k) { if (k <= 0) return; x.strokeStyle = `rgba(200,215,240,${.45 * k})`; x.lineWidth = 3; x.beginPath(); for (let i = 0; i < 140; i++) { const sx = (i * 137.5 + t * 900 * (1 + i % 3 * .2)) % (Wd + 300) - 150, sy = (i * 263.1 + t * 2400) % (H + 200) - 100; x.moveTo(sx, sy); x.lineTo(sx - 26, sy + 70); } x.stroke(); }
export function snow(x, t) { x.fillStyle = 'rgba(255,255,255,.85)'; for (let i = 0; i < 160; i++) { const r = 3 + (i % 5) * 1.6, sx = (i * 97.3 + Math.sin(t * .8 + i) * 40 + t * 60) % Wd, sy = (i * 211.7 + t * (90 + (i % 7) * 25)) % H; x.beginPath(); x.arc(sx, sy, r, 0, 7); x.fill(); } }
export function puff(x, at, k, s = 1) { if (k <= 0 || k >= 1) return; const [px, py] = proj(at); for (let i = 0; i < 7; i++) { const a = i * .9, r = (40 + i * 9) * s * eout(k); x.fillStyle = `rgba(238,234,226,${.9 * (1 - k)})`; x.strokeStyle = `rgba(36,23,38,${.8 * (1 - k)})`; x.lineWidth = 5; x.beginPath(); x.arc(px + Math.cos(a) * r * .9, py - Math.sin(a) * r * .5 - k * 40, (34 + i * 4) * s * (1 - k * .4), 0, 7); x.fill(); x.stroke(); } }
export function muzzle(x, at, k) { if (k <= 0 || k >= 1) return; const [px, py] = proj(at); x.save(); x.translate(px, py); x.scale(1 - k * .3, 1 - k * .3); x.fillStyle = '#ffd34a'; x.strokeStyle = INK; x.lineWidth = 7; x.beginPath(); for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, r = i % 2 ? 60 : 140; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.closePath(); x.fill(); x.stroke(); x.fillStyle = '#fff6c8'; x.beginPath(); x.arc(0, 0, 45, 0, 7); x.fill(); x.restore(); }
export function bubbleQ(x, at, k) { if (k <= 0) return; const [px, py] = proj(at), s = back(clamp(k)); x.save(); x.translate(px, py); x.scale(s, s); x.fillStyle = '#fffdf4'; x.strokeStyle = INK; x.lineWidth = 8; x.beginPath(); x.ellipse(0, 0, 80, 80, 0, 0, 7); x.fill(); x.stroke();
  x.beginPath(); x.moveTo(-20, 70); x.lineTo(-48, 120); x.lineTo(14, 76); x.fill(); x.fillStyle = INK; x.font = '900 110px Georgia'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('?', 0, 6); x.restore(); }
export function zzz(x, at, t) { const [px, py] = proj(at); x.save(); x.fillStyle = '#fffdf4'; x.strokeStyle = INK; x.lineWidth = 6; x.font = '900 64px Georgia'; for (let i = 0; i < 3; i++) { const k = (t * .7 + i / 3) % 1; x.globalAlpha = Math.sin(k * Math.PI); x.strokeText('z', px + k * 90 + i * 8, py - k * 140); x.fillText('z', px + k * 90 + i * 8, py - k * 140); } x.restore(); }
export function sparkle(x, at, t, k = 1, n = 5, R = 90) { if (k <= 0) return; const [px, py] = proj(at); x.save(); x.fillStyle = '#fff4b0'; x.strokeStyle = INK; x.lineWidth = 4; for (let i = 0; i < n; i++) { const ph = (t * 1.6 + i / n) % 1, a = i * 2.4, r = R * (.6 + ph * .5), sz = 26 * Math.sin(ph * Math.PI) * k; if (sz < 2) continue; const cx = px + Math.cos(a) * r, cy = py + Math.sin(a) * r * .8; x.beginPath(); for (let j = 0; j < 8; j++) { const b = j / 8 * Math.PI * 2, rr = j % 2 ? sz * .35 : sz; x.lineTo(cx + Math.cos(b) * rr, cy + Math.sin(b) * rr); } x.closePath(); x.fill(); x.stroke(); } x.restore(); }
export function glow(x, at, r, k, col = '255,224,102') { if (k <= 0) return; const [px, py] = proj(at); const g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, `rgba(${col},${.55 * k})`); g.addColorStop(1, `rgba(${col},0)`); x.fillStyle = g; x.fillRect(px - r, py - r, r * 2, r * 2); }
