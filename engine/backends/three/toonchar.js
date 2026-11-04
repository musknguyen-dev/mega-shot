// mega-shot · cartoon characters for the "2D characters in a 3D world" look (references/cartoon-3d-story.md).
// Flat bean-head figures drawn in Canvas 2D (600x1000 design canvas, soles at y = 975), shown as camera-facing cards.
//   const tom = cast(C, SAILOR({ shirt: '#d8e4f0' }), { h: 1.75 });  scene.add(tom);
//   tom.set({ face: 'shock', pose: 'armsUp', walk: t * 7 }, camera)   — redraws only when the look changes
// Outfit keys: skin, hat (tricorn|bicorne|knit|bandana|wig|none), hatCol, trim, coat (colour or null), coatLong, shirt,
//   stripes, pants, boots, beard, moustache, hair, glasses, bandage, scale (body size), belly.
// Faces: neutral happy grin toothless wobble shock sad sick sleep smug proud angry wince blink.
// Poses: idle walk point salute armsUp scratch hold scrub cross wave lie (use card.lie = 1 to lay the card flat).
import { THREE } from '/ms/backends/three/ms3d.js';
import { NOINK } from '/ms/backends/three/toon3d.js';

export const INK = '#241726';
const shade = (hex, k) => { const n = parseInt(hex.slice(1), 16), f = v => Math.max(0, Math.min(255, Math.round(v * k))); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; };

export const SAILOR = (o = {}) => ({ skin: '#fff3e6', hat: 'knit', hatCol: '#c8453a', shirt: '#f4f1ea', stripes: '#2f4f86', pants: '#e9dfc6', boots: '#5a3b2a', kerchief: '#1f2c52', belt: '#3a2618', ...o });
export const CAPTAIN = (o = {}) => ({ skin: '#fff3e6', hat: 'tricorn', hatCol: '#22304f', trim: '#e8c45a', coat: '#26375f', coatLong: true, shirt: '#f4f1ea', pants: '#f0ead8', boots: '#1d1a1f', buttons: '#e8c45a', epaulettes: '#e8c45a', ...o });
export const SURGEON = (o = {}) => ({ skin: '#fff3e6', hat: 'wig', hatCol: '#f2efe8', coat: '#2c2b33', coatLong: true, shirt: '#f4f1ea', pants: '#2c2b33', boots: '#1d1a1f', glasses: true, ...o });
export const ADMIRAL = (o = {}) => ({ skin: '#fff3e6', hat: 'bicorne', hatCol: '#1d2440', trim: '#e8c45a', coat: '#1f2c52', coatLong: true, shirt: '#f4f1ea', pants: '#f0ead8', boots: '#1d1a1f', buttons: '#e8c45a', belly: 1.25, sash: '#c0353a', epaulettes: '#e8c45a', ...o });
export const SOLDIER = (o = {}) => ({ skin: '#fff3e6', hat: 'tricorn', hatCol: '#1d1a1f', trim: '#f4f1ea', coat: '#b8342e', coatLong: true, shirt: '#f4f1ea', pants: '#f0ead8', boots: '#1d1a1f', buttons: '#f4f1ea', beard: '#e9e6e0', ...o });

const POSE = {   // shoulder angles (0 = down, + = forward/up, radians) and elbow bends for [left, right] arm (screen left/right)
  idle: { a: [.18, .18], e: [.15, .15] }, walk: { a: [0, 0], e: [.25, .25] }, point: { a: [.2, 1.45], e: [.1, 0] },
  salute: { a: [.15, 2.45], e: [.1, 2.1] }, armsUp: { a: [2.7, 2.7], e: [.2, .2] }, scratch: { a: [.15, 2.6], e: [.1, 2.4] },
  hold: { a: [.9, .9], e: [.9, .9] }, scrub: { a: [.7, .9], e: [.4, .5] }, cross: { a: [.6, .6], e: [2.2, 2.2] },
  wave: { a: [.18, 2.6], e: [.15, .5] }, sit: { a: [.45, .45], e: [.9, .9] }, lie: { a: [.25, .25], e: [.1, .1] }, shrug: { a: [.6, .6], e: [1.9, 1.9] },
};

function hatDraw(g, f, cx, top, hw, s) {
  g.lineWidth = 9 * s; g.strokeStyle = INK; const c = f.hatCol || '#333';
  if (f.hat === 'tricorn') {
    g.fillStyle = c; g.beginPath(); g.moveTo(cx - hw * 1.05, top + 18 * s); g.quadraticCurveTo(cx - hw * .7, top - 70 * s, cx, top - 52 * s);
    g.quadraticCurveTo(cx + hw * .7, top - 70 * s, cx + hw * 1.05, top + 18 * s); g.quadraticCurveTo(cx, top - 6 * s, cx - hw * 1.05, top + 18 * s); g.fill(); g.stroke();
    if (f.trim) { g.strokeStyle = f.trim; g.lineWidth = 7 * s; g.beginPath(); g.moveTo(cx - hw * .98, top + 12 * s); g.quadraticCurveTo(cx, top - 14 * s, cx + hw * .98, top + 12 * s); g.stroke(); }
  } else if (f.hat === 'bicorne') {
    g.fillStyle = c; g.beginPath(); g.moveTo(cx - hw * 1.35, top + 8 * s); g.quadraticCurveTo(cx, top - 120 * s, cx + hw * 1.35, top + 8 * s); g.quadraticCurveTo(cx, top - 10 * s, cx - hw * 1.35, top + 8 * s); g.fill(); g.stroke();
    if (f.trim) { g.strokeStyle = f.trim; g.lineWidth = 7 * s; g.beginPath(); g.moveTo(cx - hw * 1.25, top + 2 * s); g.quadraticCurveTo(cx, top - 98 * s, cx + hw * 1.25, top + 2 * s); g.stroke();
      g.fillStyle = '#c0353a'; g.strokeStyle = INK; g.lineWidth = 5 * s; g.beginPath(); g.arc(cx, top - 38 * s, 15 * s, 0, 7); g.fill(); g.stroke(); }
  } else if (f.hat === 'knit') {
    g.fillStyle = c; g.beginPath(); g.moveTo(cx - hw * .86, top + 30 * s); g.quadraticCurveTo(cx - hw * .8, top - 60 * s, cx + hw * .1, top - 58 * s); g.quadraticCurveTo(cx + hw * .9, top - 50 * s, cx + hw * .86, top + 30 * s); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = shade(c, .78); g.beginPath(); g.roundRect(cx - hw * .95, top + 10 * s, hw * 1.9, 34 * s, 14 * s); g.fill(); g.stroke();
  } else if (f.hat === 'bandana') {
    g.fillStyle = c; g.beginPath(); g.moveTo(cx - hw * .9, top + 34 * s); g.quadraticCurveTo(cx, top - 70 * s, cx + hw * .9, top + 34 * s); g.closePath(); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(cx + hw * .85, top + 20 * s); g.lineTo(cx + hw * 1.25, top + 60 * s); g.lineTo(cx + hw * 1.05, top + 70 * s); g.closePath(); g.fill(); g.stroke();
  } else if (f.hat === 'wig') {
    g.fillStyle = c; for (const [dx, dy, r] of [[-.82, .55, .3], [.82, .55, .3], [-.86, .25, .28], [.86, .25, .28], [-.6, -.25, .4], [.6, -.25, .4], [0, -.42, .5]]) { g.beginPath(); g.arc(cx + dx * hw, top + 40 * s + dy * hw, r * hw, 0, 7); g.fill(); g.stroke(); }
    g.beginPath(); g.ellipse(cx, top + 20 * s, hw * .72, hw * .42, 0, Math.PI, 0); g.fill();
  }
}

export function face(g, f, kind, cx, cy, hw, hh, s, blink) {
  const ex = hw * .27, ey = cy - hh * .04; g.fillStyle = INK; g.strokeStyle = INK; g.lineCap = 'round';
  const eye = (x, k) => {
    g.lineWidth = 7 * s;
    if (k === 'closed') { g.beginPath(); g.moveTo(x - 15 * s, ey + 2 * s); g.quadraticCurveTo(x, ey + 12 * s, x + 15 * s, ey + 2 * s); g.stroke(); }
    else if (k === 'happy') { g.beginPath(); g.moveTo(x - 15 * s, ey + 6 * s); g.quadraticCurveTo(x, ey - 12 * s, x + 15 * s, ey + 6 * s); g.stroke(); }
    else if (k === 'droop') { g.beginPath(); g.ellipse(x, ey + 4 * s, 9 * s, 10 * s, 0, 0, 7); g.fill(); g.lineWidth = 6 * s; g.beginPath(); g.moveTo(x - 16 * s, ey - 4 * s); g.lineTo(x + 16 * s, ey - 2 * s); g.stroke(); }
    else if (k === 'half') { g.beginPath(); g.ellipse(x, ey + 3 * s, 9 * s, 9 * s, 0, 0, 7); g.fill(); g.lineWidth = 6 * s; g.beginPath(); g.moveTo(x - 16 * s, ey - 3 * s); g.lineTo(x + 16 * s, ey - 3 * s); g.stroke(); }
    else { const big = k === 'wide'; g.beginPath(); g.ellipse(x, ey, (big ? 13 : 9.5) * s, (big ? 19 : 14) * s, 0, 0, 7); g.fill(); }
  };
  const E = { neutral: 'dot', happy: 'happy', grin: 'happy', toothless: 'happy', wobble: 'dot', shock: 'wide', sad: 'dot', sick: 'droop', sleep: 'closed', smug: 'half', proud: 'happy', angry: 'dot', wince: 'closed', blink: 'closed' }[kind] || 'dot';
  const ek = blink ? 'closed' : E; eye(cx - ex, ek); eye(cx + ex, ek);
  g.lineWidth = 6 * s;   // brows
  const brow = { sad: [-9, 5], sick: [-7, 4], angry: [9, -7], shock: [-12, -12], wince: [7, -3] }[kind];   // [inner, outer] offsets (+ = lower)
  if (brow) for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(cx + sd * (ex - 17 * s), ey - 32 * s + brow[0] * s); g.lineTo(cx + sd * (ex + 17 * s), ey - 32 * s + brow[1] * s); g.stroke(); }
  const my = cy + hh * .23, mw = hw * .36; g.lineWidth = 7 * s;
  if (kind === 'happy' || kind === 'proud') { g.beginPath(); g.arc(cx, my - 14 * s, mw * .7, .25, Math.PI - .25); g.stroke(); }
  else if (kind === 'grin' || kind === 'toothless' || kind === 'wobble') {
    g.fillStyle = '#5a1f2a'; g.beginPath(); g.moveTo(cx - mw, my - 10 * s); g.quadraticCurveTo(cx, my + 50 * s, cx + mw, my - 10 * s); g.closePath(); g.fill(); g.stroke();
    g.save(); g.clip(); g.fillStyle = kind === 'wobble' ? '#e8f0c8' : '#fffdf6'; const n = 5, tw = mw * 2 / n, wob = kind === 'wobble';
    for (let i = 0; i < n; i++) { if (kind === 'toothless' && (i === 1 || i === 3)) continue; const r = wob ? Math.sin(i * 2.1 + performance.now() * 0) * .3 : 0; g.save(); g.translate(cx - mw + tw * (i + .5), my - 6 * s); g.rotate(wob ? (i % 2 ? .22 : -.18) : 0); g.fillRect(-tw * .42, -8 * s, tw * .84, 22 * s); g.restore(); }
    g.restore(); g.strokeStyle = INK; g.beginPath(); g.moveTo(cx - mw, my - 10 * s); g.quadraticCurveTo(cx, my + 50 * s, cx + mw, my - 10 * s); g.closePath(); g.stroke();
  }
  else if (kind === 'shock') { g.fillStyle = '#5a1f2a'; g.beginPath(); g.ellipse(cx, my + 4 * s, 18 * s, 25 * s, 0, 0, 7); g.fill(); g.stroke(); }
  else if (kind === 'sad' || kind === 'sick') { g.beginPath(); if (kind === 'sick') { g.moveTo(cx - mw * .7, my); for (let i = 1; i <= 6; i++) g.lineTo(cx - mw * .7 + i * mw * .7 / 3, my + (i % 2 ? -6 : 6) * s); } else g.arc(cx, my + 22 * s, mw * .6, Math.PI + .35, -.35); g.stroke(); }
  else if (kind === 'sleep') { g.beginPath(); g.ellipse(cx, my, 9 * s, 7 * s, 0, 0, 7); g.stroke(); }
  else if (kind === 'smug') { g.beginPath(); g.moveTo(cx - mw * .6, my); g.quadraticCurveTo(cx + mw * .1, my + 12 * s, cx + mw * .7, my - 10 * s); g.stroke(); }
  else if (kind === 'angry' || kind === 'wince') { g.beginPath(); g.moveTo(cx - mw * .6, my + 4 * s); g.lineTo(cx + mw * .6, my + 4 * s); g.stroke(); }
  else { g.beginPath(); g.moveTo(cx - mw * .45, my); g.lineTo(cx + mw * .45, my); g.stroke(); }
  if (f.moustache) { g.fillStyle = f.moustache; g.lineWidth = 5 * s; g.beginPath(); g.ellipse(cx - 20 * s, my - 22 * s, 24 * s, 11 * s, -.25, 0, 7); g.ellipse(cx + 20 * s, my - 22 * s, 24 * s, 11 * s, .25, 0, 7); g.fill(); g.stroke(); }
  if (f.glasses) { g.lineWidth = 5 * s; g.strokeStyle = INK; for (const sd of [-1, 1]) { g.beginPath(); g.arc(cx + sd * ex, ey, 24 * s, 0, 7); g.stroke(); } g.beginPath(); g.moveTo(cx - ex + 24 * s, ey); g.lineTo(cx + ex - 24 * s, ey); g.stroke(); }
}

export function drawCharacter(g, f, { pose = 'idle', face: fk = 'neutral', walk = 0, blink = false, look = 0, tint = null, hold = null, scale = 1, idle = 0, seed = 0 } = {}) {
  // 1.45: the figure (hat to soles) fills the card height, so card h = character height
  const s = (f.scale || 1) * scale * 1.45, x = 300, y = 975, hw = 118 * s, hh = 112 * s, legH = 205 * s, torsoH = 175 * s, sit = pose === 'sit';
  const hb = idle ? Math.sin(idle * 2.1 + seed) * 3.5 * s : 0;   // idle: breathing head bob + arm sway (seconds), seed de-syncs characters
  const hipY = y - legH + (sit ? legH * .42 : 0), shY = hipY - torsoH, headCy = shY - hh * .82 + hb;
  const P = POSE[pose] || POSE.idle, lw = 9 * s; g.lineCap = 'round'; g.lineJoin = 'round';
  const tube = (pts, col, w) => { g.strokeStyle = INK; g.lineWidth = w + lw * 1.8; g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (const p of pts.slice(1)) g.lineTo(p[0], p[1]); g.stroke(); g.strokeStyle = col; g.lineWidth = w; g.stroke(); };
  const swing = walk ? Math.sin(walk) : 0, bob = walk ? Math.abs(Math.cos(walk)) * 8 * s : 0;
  g.save(); g.translate(0, -bob);
  // legs
  for (const sd of [-1, 1]) { const st = sd * swing * 46 * s, hx = x + sd * 32 * s; tube(sit ? [[hx, hipY], [hx + sd * 26 * s, hipY + 18 * s], [hx + sd * 30 * s, y - 18 * s]] : [[hx, hipY], [hx + st * .5, hipY + legH * .52], [hx + st, y - 18 * s]], f.pants || '#555', (sit ? 36 : 30) * s);
    g.fillStyle = f.boots || INK; g.strokeStyle = INK; g.lineWidth = lw * .8; g.beginPath(); g.ellipse(hx + st + sd * 10 * s, y - 12 * s, 30 * s, 16 * s, 0, 0, 7); g.fill(); g.stroke(); }
  // arms (drawn behind the torso when hanging, in front when raised)
  const arm = (k, front) => { const sd = k === 0 ? -1 : 1, a = P.a[k] + (walk && pose === 'walk' ? -sd * swing * .5 : 0) + (idle ? Math.sin(idle * 1.7 + seed + k * 1.9) * .07 : 0), e = P.e[k], sx = x + sd * 62 * s, sy = shY + 22 * s, L = 98 * s;
    const ex = sx + sd * Math.sin(a) * L * .55 + sd * 10 * s, ey = sy + Math.cos(a) * L, hx = ex + sd * Math.sin(a + e) * L * .5, hy = ey + Math.cos(a + e) * L * .95;
    const raised = a > 1.2; if (raised !== front) return; tube([[sx, sy], [ex, ey], [hx, hy]], f.coat || f.shirt || '#888', 28 * s);
    g.fillStyle = f.skin; g.strokeStyle = INK; g.lineWidth = lw * .8; g.beginPath(); g.arc(hx, hy, 17 * s, 0, 7); g.fill(); g.stroke(); return [hx, hy]; };
  arm(0, false); arm(1, false);
  // torso
  const bw = 66 * s * (f.belly || 1), body = new Path2D(); body.moveTo(x - bw, shY + 10 * s); body.quadraticCurveTo(x - bw * 1.12, hipY - torsoH * .4, x - bw * .92, hipY + (f.coatLong ? 40 * s : 8 * s));
  body.lineTo(x + bw * .92, hipY + (f.coatLong ? 40 * s : 8 * s)); body.quadraticCurveTo(x + bw * 1.12, hipY - torsoH * .4, x + bw, shY + 10 * s); body.quadraticCurveTo(x, shY - 14 * s, x - bw, shY + 10 * s);
  g.fillStyle = f.coat || f.shirt; g.fill(body);
  if (!f.coat && f.stripes) { g.save(); g.clip(body); g.fillStyle = f.stripes; for (let yy = shY + 24 * s; yy < hipY + 10 * s; yy += 34 * s) g.fillRect(x - bw * 1.3, yy, bw * 2.6, 13 * s); g.restore(); }
  if (f.coat) { g.save(); g.clip(body); g.fillStyle = f.shirt; g.beginPath(); g.moveTo(x - 26 * s, shY); g.lineTo(x + 26 * s, shY); g.lineTo(x + 14 * s, hipY + 40 * s); g.lineTo(x - 14 * s, hipY + 40 * s); g.fill();
    if (f.buttons) { g.fillStyle = f.buttons; for (let i = 0; i < 4; i++) for (const sd of [-1, 1]) { g.beginPath(); g.arc(x + sd * 36 * s, shY + 40 * s + i * 34 * s, 7 * s, 0, 7); g.fill(); } }
    if (f.sash) { g.strokeStyle = f.sash; g.lineWidth = 22 * s; g.beginPath(); g.moveTo(x - bw, shY + 30 * s); g.lineTo(x + bw, hipY - 10 * s); g.stroke(); }
    g.restore(); }
  g.save(); g.clip(body); g.fillStyle = 'rgba(40,20,60,.16)'; g.fillRect(x + bw * .35, shY - 20 * s, bw, torsoH + 80 * s); g.restore();   // shadow side
  g.strokeStyle = INK; g.lineWidth = lw; g.stroke(body);
  if (!f.coat && f.belt) { g.save(); g.clip(body); g.fillStyle = f.belt; g.fillRect(x - bw * 1.2, hipY - 16 * s, bw * 2.4, 22 * s); g.restore(); g.fillStyle = '#e8c45a'; g.strokeStyle = INK; g.lineWidth = 4 * s; g.beginPath(); g.roundRect(x - 13 * s, hipY - 19 * s, 26 * s, 28 * s, 4 * s); g.fill(); g.stroke(); }
  if (f.kerchief) { g.fillStyle = f.kerchief; g.strokeStyle = INK; g.lineWidth = 5 * s; g.beginPath(); g.moveTo(x - 46 * s, shY + 4 * s); g.lineTo(x + 46 * s, shY + 4 * s); g.lineTo(x, shY + 52 * s); g.closePath(); g.fill(); g.stroke(); g.beginPath(); g.arc(x, shY + 26 * s, 11 * s, 0, 7); g.fill(); g.stroke(); }
  if (f.epaulettes) for (const sd of [-1, 1]) { g.fillStyle = f.epaulettes; g.strokeStyle = INK; g.lineWidth = 4 * s; g.beginPath(); g.ellipse(x + sd * bw * .82, shY + 12 * s, 30 * s, 13 * s, sd * .25, 0, 7); g.fill(); g.stroke(); g.lineWidth = 3 * s; for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(x + sd * bw * .82 + i * 9 * s, shY + 22 * s); g.lineTo(x + sd * bw * .82 + i * 9 * s, shY + 38 * s); g.strokeStyle = f.epaulettes; g.stroke(); } }
  if (f.coat) { g.lineWidth = lw * .7; g.beginPath(); g.moveTo(x, shY + 6 * s); g.lineTo(x, hipY + 38 * s); g.stroke(); }
  // head (bean: pointier crown, narrower chin), tinted when sick
  const skin = f._sick ? '#d9ecc0' : f.skin, top = headCy - hh, hx = x + look * 6 * s;
  const head = new Path2D(); head.moveTo(hx, top); head.bezierCurveTo(hx + hw * 1.1, top + hh * .02, hx + hw * 1.08, headCy + hh * .95, hx + hw * .1, headCy + hh * .98);
  head.bezierCurveTo(hx - hw * 1.08, headCy + hh * .95, hx - hw * 1.1, top + hh * .02, hx, top);
  if (f.hair && f.hat !== 'wig') { g.fillStyle = f.hair; g.beginPath(); g.ellipse(hx, top + hh * .5, hw * 1.04, hh * .62, 0, Math.PI, 0); g.fill(); }
  g.fillStyle = skin; g.fill(head); g.save(); g.clip(head); g.fillStyle = 'rgba(70,40,80,.10)'; g.beginPath(); g.ellipse(hx + hw * .75, headCy + hh * .3, hw * .6, hh * 1.1, 0, 0, 7); g.fill(); g.restore();
  g.strokeStyle = INK; g.lineWidth = lw; g.stroke(head);
  if (f.beard) { g.fillStyle = f.beard; g.beginPath(); g.moveTo(hx - hw * .9, headCy + hh * .3); g.quadraticCurveTo(hx - hw * .75, headCy + hh * 1.35, hx, headCy + hh * 1.42); g.quadraticCurveTo(hx + hw * .75, headCy + hh * 1.35, hx + hw * .9, headCy + hh * .3); g.quadraticCurveTo(hx + hw * .5, headCy + hh * .62, hx, headCy + hh * .5); g.quadraticCurveTo(hx - hw * .5, headCy + hh * .62, hx - hw * .9, headCy + hh * .3); g.fill(); g.strokeStyle = INK; g.lineWidth = lw * .8; g.stroke(); }
  if (f.hair && f.hat === 'none') { g.fillStyle = f.hair; g.beginPath(); g.moveTo(hx - hw * .95, top + hh * .55); g.quadraticCurveTo(hx - hw * .6, top - hh * .1, hx + hw * .2, top + hh * .05); g.quadraticCurveTo(hx + hw, top + hh * .1, hx + hw * .95, top + hh * .55); g.quadraticCurveTo(hx, top + hh * .25, hx - hw * .95, top + hh * .55); g.fill(); g.stroke(); }
  face(g, f, fk, hx, headCy, hw, hh, s, blink);
  if (f.bandage) { g.fillStyle = '#f6f0e2'; g.strokeStyle = INK; g.lineWidth = 5 * s; g.save(); g.translate(hx - hw * .5, headCy - hh * .45); g.rotate(-.5); g.fillRect(-36 * s, -11 * s, 72 * s, 22 * s); g.strokeRect(-36 * s, -11 * s, 72 * s, 22 * s); g.restore(); }
  hatDraw(g, f, hx, top + hh * .2, hw, s);
  arm(0, true); const hand = arm(1, true);
  if (hold && typeof hold === 'function') hold(g, ...(hand || [x + 120 * s, shY + 120 * s]), s);
  if (arguments[2] && arguments[2].fx) arguments[2].fx(g, { hx, headCy, hw, hh, s, shY, hipY, x });   // per-shot drawing on the card (wounds, stitches…); pass fxKey so the card redraws
  g.restore();
  if (tint) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = tint; g.fillRect(0, 0, 600, 1000); g.globalCompositeOperation = 'source-over'; }
}

// ---------- the card: plane + canvas texture + soft contact shadow; set() redraws only when the look changes ----------
const shadowTex = (() => { let t; return () => { if (t) return t; const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 4, 64, 64, 62);
  r.addColorStop(0, 'rgba(20,12,30,.55)'); r.addColorStop(.6, 'rgba(20,12,30,.22)'); r.addColorStop(1, 'rgba(20,12,30,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); t = new THREE.CanvasTexture(c); return t; }; })();
export function cast(C, outfit, { h = 1.8 } = {}) {
  const cv = document.createElement('canvas'); cv.width = 600; cv.height = 1000; const g = cv.getContext('2d'), tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const W = h * .6, root = new THREE.Group(), pivot = new THREE.Group();
  const card = new THREE.Mesh(new THREE.PlaneGeometry(W, h).translate(0, h / 2 - h * .025, 0), new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: .03, side: THREE.DoubleSide, toneMapped: false, depthWrite: true }));
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(h * .62, h * .26).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: shadowTex(), transparent: true, depthWrite: false, toneMapped: false }));
  sh.position.y = .015; card.layers.set(NOINK); card.userData.occlude = true; sh.layers.set(NOINK); pivot.add(card); root.add(pivot, sh);
  root.outfit = { ...outfit }; root.card = card; root.lie = 0; let key = '';
  root.set = (o = {}, camera) => {
    const f = { ...root.outfit, ...(o.outfit || {}) }; if (o.sick) f._sick = 1;
    const k = JSON.stringify([f, o.pose, o.face, o.blink, Math.round((o.walk || 0) * 4) / 4, o.look, o.tint, o.holdKey, o.fxKey, Math.round((o.idle || 0) * 12), o.seed]);
    if (k !== key) { key = k; g.clearRect(0, 0, 600, 1000); drawCharacter(g, f, o); tex.needsUpdate = true; }
    if (o.mirror !== undefined) card.scale.x = o.mirror ? -1 : 1;
    if (camera) { const wp = root.getWorldPosition(new THREE.Vector3()); pivot.rotation.y = Math.atan2(camera.position.x - wp.x, camera.position.z - wp.z) - root.rotation.y; }
    pivot.rotation.x = -root.lie * Math.PI / 2 * .92; sh.scale.set(1 + root.lie * .6, 1, 1 + root.lie * 1.8);
    card.material.color.set(o.light || '#ffffff');
  };
  root.set({}); return root;
}
