// mega-shot · toon set library for cartoon-in-3D stories (references/cartoon-3d-story.md): stylised sea + sky dome + painted clouds,
// LOOKS (day, storm, golden, night, inside, arctic) applied by environment().apply(), painted plank/wallpaper textures, and sets:
// deck() (sailing-ship deck, optional snow), sickbay() (below-deck hold with hammocks), office() (study with window),
// fleet() (8 ships at sea), icebergs(). Props come from Kenney kits (CC0): xp download kenney pirate-kit · food-kit.
// Every set takes { x } so several sets live far apart in one scene; cut between them by moving the camera.
import { THREE, asset } from '/ms/backends/three/ms3d.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { NOINK } from '/ms/backends/three/toon3d.js';

const lerp = (a, b, k) => a + (b - a) * k;
export const rnd = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(7);
const GL = new GLTFLoader(), cache = {};
const KP = 'kenney/pirate-kit/Models/glb/', KF = 'kenney/food-kit/Models/glb/';
export const GRAD = (() => { const d = new Uint8Array([70, 70, 70, 255, 160, 160, 160, 255, 255, 255, 255, 255]); const t = new THREE.DataTexture(d, 3, 1); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
export const toon = (o = {}) => new THREE.MeshToonMaterial({ gradientMap: GRAD, ...o });

// ---------- painted canvas textures (seams painted in dark, not geometry) ----------
function canvasTex(w, h, paint, rep = [1, 1]) { const c = document.createElement('canvas'); c.width = w; c.height = h; paint(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); t.anisotropy = 8; return t; }
export function planks(base = '#c8924f', seam = '#2a1a12', n = 8, rep = [1, 1], snow = 0) {
  return canvasTex(1024, 1024, (g, w, h) => {
    const bw = w / n; for (let i = 0; i < n; i++) { const k = .9 + rnd() * .2; g.fillStyle = base; g.fillRect(i * bw, 0, bw, h); g.fillStyle = `rgba(${k > 1 ? '255,235,200' : '60,30,10'},${Math.abs(k - 1) * 1.4})`; g.fillRect(i * bw, 0, bw, h);
      for (let j = 0; j < 14; j++) { g.strokeStyle = `rgba(70,35,15,${.08 + rnd() * .1})`; g.lineWidth = 1 + rnd() * 2; g.beginPath(); const x0 = i * bw + rnd() * bw; g.moveTo(x0, 0); g.bezierCurveTo(x0 + rnd() * 10 - 5, h * .3, x0 + rnd() * 10 - 5, h * .7, x0 + rnd() * 8 - 4, h); g.stroke(); }
      const cut = rnd() * h; g.fillStyle = seam; g.fillRect(i * bw, cut, bw, 5); for (const yy of [cut - 14, cut + 18]) for (const xx of [bw * .25, bw * .75]) { g.beginPath(); g.arc(i * bw + xx, yy, 3.5, 0, 7); g.fill(); }
      g.fillRect(i * bw, 0, 5, h); }
    if (snow) { for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(250,252,255,${.55 + rnd() * .4})`; g.beginPath(); g.ellipse(rnd() * w, rnd() * h, 20 + rnd() * 70, 10 + rnd() * 30, rnd() * 3, 0, 7); g.fill(); } }
  }, rep);
}
const wallpaper = () => canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#4f7b6e'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 64) { g.fillStyle = '#5d8a7c'; g.fillRect(x, 0, 30, h); g.fillStyle = '#e9d9a6'; for (let y = 20; y < h; y += 64) { g.beginPath(); g.arc(x + 15, y, 5, 0, 7); g.fill(); } } }, [3, 1.2]);
const cloudTex = seed => canvasTex(512, 256, (g, w, h) => { const blobs = []; for (let i = 0; i < 9; i++) blobs.push([w * (.15 + .7 * (i / 8)) + (rnd() - .5) * 40, h * (.62 - Math.sin(i / 8 * Math.PI) * .28) + (rnd() - .5) * 20, 40 + Math.sin(i / 8 * Math.PI) * 55 + rnd() * 20]);
  g.fillStyle = '#c9c5df'; for (const [x, y, r] of blobs) { g.beginPath(); g.arc(x + 6, y + 10, r, 0, 7); g.fill(); } g.fillStyle = '#fbfaff'; for (const [x, y, r] of blobs) { g.beginPath(); g.arc(x, y, r * .94, 0, 7); g.fill(); }
  g.globalCompositeOperation = 'destination-in'; const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#000'); gr.addColorStop(.8, '#000'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });

// ---------- loaders ----------
export async function kenney(name, { scale = 1, food = false, tint = null } = {}) {
  const p = (food ? KF : KP) + name + '.glb'; if (!cache[p]) cache[p] = GL.loadAsync(asset(p));
  const o = (await cache[p]).scene.clone(true); o.scale.setScalar(scale);
  o.traverse(m => { if (!m.isMesh) return; const src = m.material; m.material = toon({ map: src.map || null, color: tint ? new THREE.Color(tint) : (src.color || new THREE.Color('#fff')) }); if (m.material.map) m.material.map.colorSpace = THREE.SRGBColorSpace; m.castShadow = m.receiveShadow = true; });
  return o;
}
const box = (w, h, d, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return m; };
const cyl = (r, h, mat, x = 0, y = 0, z = 0, seg = 16) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg), mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return m; };

// ---------- sky dome, sea, clouds, light ----------
export const LOOKS = {
  day:    { top: '#3f86d6', hor: '#bcd6ee', sea: '#2f74b0', sea2: '#5aa6d4', sun: '#fff1d8', sunI: 2.6, hemi: ['#d4e6ff', '#7d6a58', 1.35], card: '#ffffff', fog: '#bcd6ee', sunDir: [.55, .62, .35] },
  storm:  { top: '#2c3446', hor: '#6f7a8c', sea: '#1d3a52', sea2: '#3c6378', sun: '#c8d2e6', sunI: .9, hemi: ['#a4b0c8', '#3a3a40', 1.0], card: '#c3c9d8', fog: '#6f7a8c', sunDir: [.3, .8, .2] },
  golden: { top: '#5d6fb0', hor: '#ffc98a', sea: '#3d4f8a', sea2: '#d98c62', sun: '#ffb36b', sunI: 2.4, hemi: ['#ffd9b0', '#4a3f70', 1.05], card: '#ffe6cc', fog: '#f5c08a', sunDir: [-.8, .22, -.5] },
  night:  { top: '#0d1430', hor: '#2c3c6e', sea: '#101d3d', sea2: '#2a4476', sun: '#9fb4ff', sunI: .8, hemi: ['#5a6aa8', '#1a1830', .9], card: '#aab8ec', fog: '#2c3c6e', sunDir: [.4, .7, .3] },
  inside: { top: '#2b2030', hor: '#4a3428', sea: '#1d2f45', sea2: '#2f4a60', sun: '#ffcf8a', sunI: .7, hemi: ['#ffd9a8', '#3a2a24', .85], card: '#ffe2bd', fog: '#4a3428', sunDir: [.2, .9, .3] },
  arctic: { top: '#7f9cc4', hor: '#e6eef6', sea: '#2a5a72', sea2: '#6d9bb0', sun: '#f4f8ff', sunI: 1.8, hemi: ['#e8f0ff', '#8a9ab0', 1.4], card: '#eef4ff', fog: '#e6eef6', sunDir: [.6, .35, .4] },
};
export function environment(C) {
  const { scene } = C;
  const sky = new THREE.Mesh(new THREE.SphereGeometry(2500, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3(.5, .5, .5) }, sunCol: { value: new THREE.Color() } },
    vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.); gl_Position = p.xyww; }',
    fragmentShader: 'uniform vec3 top, hor, sunCol, sunDir; varying vec3 vD; void main(){ float h = clamp(vD.y, 0., 1.); vec3 c = mix(hor, top, pow(h, .55)); float s = max(dot(normalize(vD), normalize(sunDir)), 0.); c += sunCol * (pow(s, 600.) * 1.6 + pow(s, 12.) * .18); gl_FragColor = vec4(c, 1.); }' }));
  sky.layers.set(NOINK); sky.frustumCulled = false; sky.renderOrder = -10; scene.add(sky);
  const seaMat = new THREE.ShaderMaterial({ uniforms: { t: { value: 0 }, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() }, fogC: { value: new THREE.Color() }, camP: { value: new THREE.Vector3() }, foamK: { value: 1 } },
    vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform float t, foamK; uniform vec3 c1, c2, fogC, camP; varying vec3 vW;
      float wv(vec2 p){ return sin(p.x * .09 + t * 1.1) * .5 + sin(p.y * .13 - t * .8 + p.x * .03) * .35 + sin((p.x + p.y) * .21 + t * 1.7) * .15; }
      void main(){ vec2 p = vW.xz; float h = wv(p); float band = smoothstep(.25, .32, h) - smoothstep(.55, .62, h);
        vec3 c = mix(c1, c2, smoothstep(-.6, .7, h) * .55); c = mix(c, mix(c2, vec3(1.), .35), band * .55);
        float fo = step(.985, fract(sin(dot(floor(p * .7), vec2(12.9898, 78.233))) * 43758.5453)) * step(.55, h) * foamK; c = mix(c, vec3(1.), fo * .8);
        float d = length(vW.xz - camP.xz); c = mix(c, fogC, smoothstep(60., 900., d)); gl_FragColor = vec4(c, 1.); }` });
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000).rotateX(-Math.PI / 2), seaMat); sea.position.y = -2.6; sea.receiveShadow = false; scene.add(sea);
  const clouds = new THREE.Group(); clouds.layers.set(NOINK); for (let i = 0; i < 16; i++) { const tex = cloudTex(i), w = 160 + rnd() * 160; const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w / 2), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, fog: false, toneMapped: false })); m.layers.set(NOINK);
    const a = rnd() * Math.PI * 2, r = 900 + rnd() * 500; m.position.set(Math.cos(a) * r, 90 + rnd() * 220, Math.sin(a) * r); m.lookAt(0, m.position.y * .6, 0); clouds.add(m); } scene.add(clouds);
  const hemi = new THREE.HemisphereLight(); scene.add(hemi);
  const sun = new THREE.DirectionalLight(); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22, near: 1, far: 160 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .03; scene.add(sun, sun.target);
  const E = { sky, sea, seaMat, clouds, hemi, sun, look: null };
  E.apply = (name, t, at) => {   // at: point the sun's shadow box follows (centre of the current set)
    const L = typeof name === 'string' ? LOOKS[name] : name; E.look = L; sky.material.uniforms.top.value.set(L.top); sky.material.uniforms.hor.value.set(L.hor); sky.material.uniforms.sunCol.value.set(L.sun); sky.material.uniforms.sunDir.value.set(...L.sunDir);
    seaMat.uniforms.c1.value.set(L.sea); seaMat.uniforms.c2.value.set(L.sea2); seaMat.uniforms.fogC.value.set(L.fog); seaMat.uniforms.t.value = t; seaMat.uniforms.camP.value.copy(C.camera.position);
    sea.position.x = Math.round(C.camera.position.x / 50) * 50; sea.position.z = Math.round(C.camera.position.z / 50) * 50; sky.position.copy(C.camera.position); clouds.position.set(C.camera.position.x, 0, C.camera.position.z);
    hemi.color.set(L.hemi[0]); hemi.groundColor.set(L.hemi[1]); hemi.intensity = L.hemi[2]; sun.color.set(L.sun); sun.intensity = L.sunI;
    const c = at || new THREE.Vector3(); sun.target.position.copy(c); sun.position.set(c.x + L.sunDir[0] * 60, c.y + Math.max(.25, L.sunDir[1]) * 60, c.z + L.sunDir[2] * 60);
  };
  return E;
}

// ---------- sets ----------
export async function deck(C, { x = 0, snow = 0 } = {}) {
  const G = new THREE.Group(); G.position.x = x; C.scene.add(G);
  const wood = toon({ map: planks('#c8924f', '#2a1a12', 8, [3, 6], snow) }), dark = toon({ map: planks('#7b3d2a', '#2a120c', 6, [8, 1]) }), rail = toon({ color: '#d9a25a' }), hull = toon({ map: planks('#5c3a28', '#1f120c', 10, [10, 1]) }), stripe = toon({ color: '#e0b443' });
  G.add(box(11.4, .3, 27, wood, 0, -.15, -1));                                         // deck
  for (const sd of [-1, 1]) { G.add(box(.28, 1.15, 27, dark, sd * 5.55, .575, -1)); G.add(box(.42, .14, 27.2, rail, sd * 5.55, 1.2, -1)); G.add(box(.4, 3.2, 27, hull, sd * 5.85, -1.45, -1)); G.add(box(.42, .22, 27, stripe, sd * 5.86, -.5, -1)); }
  G.add(box(11.4, 1.6, .3, dark, 0, .65, -14.4)); G.add(box(11.4, 3.2, .4, hull, 0, -1.45, -14.6));
  // quarterdeck at the stern with a cabin wall, door, windows and stairs
  G.add(box(11.4, 1.5, 6, toon({ map: planks('#b98446', '#2a1a12', 8, [3, 2], snow) }), 0, .75, 9.5)); G.add(box(11.4, 3.2, .4, hull, 0, -1.45, 12.6));
  const wall = toon({ map: planks('#8e4b30', '#2a120c', 9, [4, 1]) }); G.add(box(11.4, 1.5, .2, wall, 0, .75, 6.45));
  const door = box(1.1, 1.3, .1, toon({ color: '#4a2a1a' }), -2.4, .65, 6.35); G.add(door);
  for (const wx of [1.2, 3.4]) { G.add(box(.9, .6, .08, toon({ color: '#ffd98a', emissive: '#ffb84a', emissiveIntensity: .35 }), wx, .85, 6.33)); }
  for (let i = 0; i < 5; i++) G.add(box(1.2, .28, .45, wood, -4.2, .14 + i * .3, 6.2 - i * .02 - .45 * (4 - i) * 0)); // steps
  for (let i = -5; i <= 5; i += 1.1) G.add(cyl(.06, .9, rail, i, 1.95, 6.6, 8)); G.add(box(11.2, .12, .16, rail, 0, 2.42, 6.6));
  // mast, yards, sails, shrouds
  const mastM = toon({ color: '#a8743e' }); G.add(cyl(.33, 22, mastM, 0, 11, -3)); G.add(cyl(.42, .5, dark, 0, .25, -3));
  const sailM = toon({ color: '#f1e8d2', side: THREE.DoubleSide });
  for (const [y, w, h] of [[8, 13, 5.2], [14, 10, 4.6]]) { G.add(cyl(.16, w + 1, mastM, 0, y + h / 2 + .3, -3).rotateZ(Math.PI / 2)); const sg = new THREE.PlaneGeometry(w, h, 16, 8); const pa = sg.attributes.position; for (let i = 0; i < pa.count; i++) { const u = pa.getX(i) / (w / 2), v = pa.getY(i) / (h / 2); pa.setZ(i, (1 - u * u) * (1 - v * v * .3) * -1.1); } sg.computeVertexNormals(); const s = new THREE.Mesh(sg, sailM); s.position.set(0, y, -3.1); s.castShadow = true; G.add(s); }
  const rope = toon({ color: '#5b4330' });
  for (const sd of [-1, 1]) for (let k = 0; k < 4; k++) { const a = new THREE.Vector3(sd * 5.5, 1.25, -6 + k * 1.6), b = new THREE.Vector3(sd * .4, 16, -3); const tg = new THREE.TubeGeometry(new THREE.LineCurve3(a, b), 1, .035, 5); const m = new THREE.Mesh(tg, rope); G.add(m); }
  // Kenney props: barrels, crates, cannons, chest
  const props = new THREE.Group(); G.add(props);
  const place = async (n, s, px, py, pz, ry = 0) => { const o = await kenney(n, { scale: s }); o.position.set(px, py, pz); o.rotation.y = ry; props.add(o); return o; };
  await place('barrel', .78, -4.3, 0, 3.6); await place('barrel', .78, -4.4, 0, 2.5, .6); await place('barrel', .78, -3.4, 0, 3.3, 1.2); await place('barrel', .7, -4.3, .95, 3.1, .3);
  await place('crate', .9, 4.2, 0, 4.2, .2); await place('crate', .9, 4.35, 0, 3.0, -.15); await place('crate', .85, 4.2, .68, 3.6, .5);
  for (const [cz, sd] of [[-9, -1], [-9, 1], [0.8, 1], [-5.6, -1]]) await place('cannon', .95, sd * 4.5, 0, cz, sd * Math.PI / 2);
  await place('chest', .7, 3.6, 1.5, 9.2, -.4);
  const coil = toon({ color: '#9a7448' }); for (let i = 0; i < 3; i++) { const t = new THREE.Mesh(new THREE.TorusGeometry(.42 - i * .07, .08, 8, 24).rotateX(Math.PI / 2), coil); t.position.set(2.6, .08 + i * .13, -6.4); t.castShadow = true; G.add(t); }
  const bucket = cyl(.28, .45, toon({ color: '#8a5a32' }), -1.8, .22, 1.8); G.add(bucket);
  // ---- details: wheel, capstan, hatch grating, foremast, lifeboat, lanterns, flag, ratlines, far ships
  const brass = toon({ color: '#d9a441' }), iron = toon({ color: '#3a3a42' }), lampM = new THREE.MeshBasicMaterial({ color: '#ffd38a', toneMapped: false });
  const wheel = new THREE.Group(); wheel.add(new THREE.Mesh(new THREE.TorusGeometry(.62, .06, 8, 28), mastM)); for (let i = 0; i < 8; i++) { const sp = cyl(.035, 1.55, mastM, 0, 0, 0, 6); sp.rotation.z = i * Math.PI / 8; wheel.add(sp); }
  wheel.add(cyl(.12, .2, brass).rotateX(Math.PI / 2)); wheel.position.set(0, 2.75, 10.2); G.add(wheel); G.add(box(.3, 1.2, .3, dark, 0, 2.1, 10.45)); G.add(box(1.4, .18, .5, dark, 0, 1.6, 10.5));
  const cap = new THREE.Group(); cap.add(cyl(.45, .9, toon({ color: '#8a5530' }), 0, .45, 0, 12)); cap.add(cyl(.55, .16, dark, 0, .92, 0, 12)); for (let i = 0; i < 4; i++) { const bar = cyl(.05, 2.4, mastM, 0, .8, 0, 6); bar.rotation.set(Math.PI / 2, 0, 0); bar.rotation.y = i * Math.PI / 4; cap.add(bar); } cap.position.set(0, 0, 3.6); G.add(cap);
  const grate = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#3b2416'; g.fillRect(0, 0, w, h); g.fillStyle = '#b07a42'; for (let i = 0; i < 8; i++) { g.fillRect(i * 32 + 4, 0, 10, h); g.fillRect(0, i * 32 + 4, w, 10); } });
  G.add(box(2.6, .14, 2.2, toon({ map: grate }), 0, .07, -6.8)); G.add(box(2.9, .2, .2, dark, 0, .1, -5.65)); G.add(box(2.9, .2, .2, dark, 0, .1, -7.95)); for (const sd of [-1, 1]) G.add(box(.2, .2, 2.5, dark, sd * 1.4, .1, -6.8));
  G.add(cyl(.27, 18, mastM, 0, 9, -11.5)); { const sg = new THREE.PlaneGeometry(9, 4, 12, 6); const pa = sg.attributes.position; for (let i = 0; i < pa.count; i++) { const u = pa.getX(i) / 4.5, v = pa.getY(i) / 2; pa.setZ(i, (1 - u * u) * (1 - v * v * .3) * -.9); } sg.computeVertexNormals(); const sl = new THREE.Mesh(sg, sailM); sl.position.set(0, 9.5, -11.6); G.add(sl); G.add(cyl(.13, 10, mastM, 0, 11.7, -11.5).rotateZ(Math.PI / 2)); }
  for (const sd of [-1, 1]) for (let k = 0; k < 7; k++) { const y = 2 + k * 1.6, f = (y - 1.25) / (16 - 1.25); const a = new THREE.Vector3(sd * lerp(5.5, .4, f), y, lerp(-6, -3, f)), b = new THREE.Vector3(sd * lerp(5.5, .4, f), y, lerp(-1.2, -3, f)); G.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.LineCurve3(a, b), 1, .02, 4), rope)); }
  const boat = await kenney('boat-row-small', { scale: 1.1 }); boat.position.set(-3.3, .25, -11.4); boat.rotation.set(Math.PI, .2, 0); boat.position.y = 1.0; G.add(boat); G.add(box(.25, .9, .25, dark, -3.9, .45, -11)); G.add(box(.25, .9, .25, dark, -2.7, .45, -11.8));
  const lanterns = []; for (const [lx, ly, lz] of [[.45, 2.2, -2.7], [-5.4, 1.6, 2], [5.4, 1.6, -4], [-2.5, 2.9, 6.6], [2.5, 2.9, 6.6]]) { const L = new THREE.Group(); L.add(box(.2, .28, .2, iron)); const gl = new THREE.Mesh(new THREE.BoxGeometry(.15, .2, .15), lampM); gl.layers.set(NOINK); L.add(gl); L.add(box(.24, .04, .24, iron, 0, .16, 0)); L.position.set(lx, ly, lz); G.add(L); const pl = new THREE.PointLight('#ffb86a', 0, 6, 1.6); pl.position.set(lx, ly, lz); G.add(pl); lanterns.push(pl); }
  const flag = await kenney('flag-high', { scale: 1.6 }); flag.position.set(0, 21.5, -3); G.add(flag);
  for (const [bx, bz, n, sc] of [[-4.6, -2.2, 'crate-bottles', .8], [4.5, -7.2, 'barrel', .75], [-1.6, 0, 'cannon-ball', .45], [-1.3, 0, 'cannon-ball', .45], [-1.45, .25, 'cannon-ball', .45]]) { const o = await kenney(n, { scale: sc }); o.position.set(bx, n === 'cannon-ball' ? .1 : 0, bz); G.add(o); }
  const far = []; for (const [fx, fz, n] of [[-70, -170, 'ship-medium'], [95, -240, 'ship-large'], [-130, 120, 'ship-medium']]) { const o = await kenney(n, { scale: 3 }); o.position.set(fx, -3.6, fz); o.rotation.y = fx > 0 ? .7 : -.6; G.add(o); far.push(o); }  return { G, center: new THREE.Vector3(x, 0, 0), lanterns, far };
}

export async function sickbay(C, { x = 300 } = {}) {
  const G = new THREE.Group(); G.position.x = x; C.scene.add(G);
  const fl = toon({ map: planks('#9a6a3a', '#24150d', 7, [2, 4]) }), wl = toon({ map: planks('#7a4a2c', '#22120a', 10, [3, 1]) }), beam = toon({ color: '#5a3622' });
  G.add(box(8, .2, 16, fl, 0, -.1, 0)); G.add(box(8, .2, 16, wl, 0, 2.9, 0)); for (const sd of [-1, 1]) G.add(box(.2, 3, 16, wl, sd * 4, 1.4, 0)); G.add(box(8, 3, .2, wl, 0, 1.4, -8)); G.add(box(8, 3, .2, wl, 0, 1.4, 8.2));
  for (let z = -7; z <= 7; z += 1.75) G.add(box(8, .26, .3, beam, 0, 2.7, z)); for (const sd of [-1, 1]) for (let z = -6; z <= 6; z += 3) G.add(box(.3, 2.8, .3, beam, sd * 3.7, 1.4, z));
  const lamps = []; for (const z of [-3.2, .4, 4]) { const l = new THREE.PointLight('#ffb86a', 7, 9, 1.6); l.position.set(0, 2.05, z); G.add(l); lamps.push(l); const glass = new THREE.Mesh(new THREE.SphereGeometry(.16, 12, 8), new THREE.MeshBasicMaterial({ color: '#e8b870', toneMapped: false })); glass.position.set(0, 2.1, z); glass.layers.set(NOINK); G.add(glass); G.add(box(.34, .06, .34, beam, 0, 2.32, z)); G.add(cyl(.015, .35, beam, 0, 2.5, z, 4)); }
  const seats = []; for (const sd of [-1, 1]) for (const z of [-4.6, -1.6, 1.4]) { for (const dz of [-.55, .55]) { const o = await kenney('crate', { scale: .62 }); o.position.set(sd * 2.85, 0, z + dz); o.rotation.y = rnd(); G.add(o); seats.push(new THREE.Vector3(x + sd * 2.85, .48, z + dz)); } }
  const ladder = new THREE.Group(); for (const sd of [-1, 1]) ladder.add(cyl(.05, 3.4, beam, sd * .45, 1.5, 0, 6)); for (let y = .3; y < 3; y += .38) ladder.add(cyl(.035, .9, beam, 0, y, 0, 6).rotateZ(Math.PI / 2)); ladder.position.set(0, 0, 7.4); ladder.rotation.x = -.3; G.add(ladder);
  const shaft = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 4), new THREE.MeshBasicMaterial({ color: '#fff2c8', transparent: true, opacity: .14, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); shaft.position.set(0, 1.6, 7.2); shaft.rotation.x = -.35; shaft.layers.set(NOINK); G.add(shaft);
  // hammocks, shelves with bottles, Lind's table, barrels
  const cloth = toon({ color: '#d8cbb0', side: THREE.DoubleSide }), rope2 = toon({ color: '#5b4330' });
  for (const sd of [-1, 1]) for (const z of [-3.1, -.1, 2.9]) { const hg = new THREE.PlaneGeometry(.9, 2.0, 6, 12); const pa = hg.attributes.position; for (let i = 0; i < pa.count; i++) { const v = pa.getY(i) / 1.0, u = pa.getX(i) / .45; pa.setZ(i, -(1 - v * v) * .35 - (1 - u * u) * .08); } hg.rotateX(-Math.PI / 2); hg.computeVertexNormals(); const hm = new THREE.Mesh(hg, cloth); hm.position.set(sd * 3.1, 2.05, z); hm.castShadow = true; G.add(hm);
    for (const e of [-1, 1]) G.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.LineCurve3(new THREE.Vector3(sd * 3.1, 2.05, z + e), new THREE.Vector3(sd * 3.1, 2.62, z + e * 1.3)), 1, .02, 4), rope2)); }
  const shelf = new THREE.Group(); for (const y of [.9, 1.5, 2.1]) shelf.add(box(2.6, .08, .4, beam, 0, y, 0)); for (const sd of [-1, 1]) shelf.add(box(.08, 2.2, .4, beam, sd * 1.3, 1.1, 0));
  shelf.position.set(-2.1, 0, -7.7); G.add(shelf);
  for (let i = 0; i < 9; i++) { const n = i % 3 === 0 ? 'bottle-large' : 'bottle'; const o = await kenney(n, { scale: .9, tint: ['#5f8f6a', '#8a3a3a', '#d9b45a'][i % 3] }); o.position.set(-3.1 + (i % 5) * .45 + 1, [.94, 1.54, 2.14][i % 3], -7.7); G.add(o); }
  const table = new THREE.Group(); table.add(box(1.4, .08, .8, beam, 0, .82, 0)); for (const [a, b] of [[-.6, -.32], [.6, -.32], [-.6, .32], [.6, .32]]) table.add(box(.07, .82, .07, beam, a, .41, b)); table.add(box(.36, .03, .5, toon({ color: '#f6efdc' }), -.2, .88, 0)); table.add(cyl(.04, .2, toon({ color: '#f4ecd8' }), .4, .96, -.1, 8)); table.position.set(1.6, 0, -6.6); G.add(table);
  for (const [bx, bz] of [[3.2, -7.2], [-3.3, 7.2], [3.3, 6.8]]) { const o = await kenney('barrel', { scale: .7 }); o.position.set(bx, 0, bz); G.add(o); }  return { G, center: new THREE.Vector3(x, 0, 0), seats, lamps };
}

export async function office(C, { x = 600 } = {}) {
  const G = new THREE.Group(); G.position.x = x; C.scene.add(G);
  const wp = toon({ map: wallpaper() }), fl = toon({ map: planks('#8a5530', '#2a160c', 9, [2, 2]) }), trim = toon({ color: '#e9d9a6' }), wood = toon({ color: '#6b3a22' });
  G.add(box(10, .2, 8, fl, 0, -.1, 0)); G.add(box(10, .2, 8, toon({ color: '#efe4c8' }), 0, 3.6, 0));
  G.add(box(3.2, 3.6, .2, wp, -3.4, 1.8, -4)); G.add(box(3.2, 3.6, .2, wp, 3.4, 1.8, -4)); G.add(box(3.6, 1.0, .2, wp, 0, .5, -4)); G.add(box(3.6, .9, .2, wp, 0, 3.15, -4));   // window opening 3.6 x 1.7
  for (const sd of [-1, 1]) G.add(box(.2, 3.6, 8, wp, sd * 5, 1.8, 0)); G.add(box(10, .25, .26, trim, 0, 1.05, -3.85)); G.add(box(3.8, .12, .3, trim, 0, 1.0, -3.95)); G.add(box(.1, 1.7, .1, trim, 0, 1.85, -4)); G.add(box(3.6, .1, .1, trim, 0, 1.85, -4));
  const desk = new THREE.Group(); desk.add(box(3.2, .16, 1.5, wood, 0, 1.02, 0)); for (const sd of [-1, 1]) desk.add(box(.9, .95, 1.4, wood, sd * 1.05, .47, 0)); desk.position.set(0, 0, -.6); G.add(desk);
  const paper = toon({ color: '#fbf6ea' }); for (let i = 0; i < 5; i++) { const p = box(.42, .012, .56, paper, -.9 + i * .1, 1.11 + i * .012, -.6 + (rnd() - .5) * .2); p.rotation.y = (rnd() - .5) * .5; G.add(p); }
  const candle = cyl(.05, .3, toon({ color: '#f4ecd8' }), 1.1, 1.25, -.8, 10); G.add(candle); const fl2 = new THREE.PointLight('#ffb15a', 2.5, 6, 1.5); fl2.position.set(1.1, 1.55, -.8); G.add(fl2);
  // bookcase, globe, painting, rug, chair, curtains, a ship outside the window
  const bc = new THREE.Group(); bc.add(box(.5, 3.2, 2.6, wood, 0, 1.6, 0)); const bookCols = ['#8a2c2c', '#2f5f8a', '#3f6a3a', '#c8a050', '#5a3a6a', '#a8542a'];
  for (const y of [.5, 1.25, 2.0, 2.75]) { bc.add(box(.46, .06, 2.5, toon({ color: '#4a2818' }), .02, y - .32, 0)); let z = -1.15; while (z < 1.1) { const bw = .08 + rnd() * .06, bh = .42 + rnd() * .2; bc.add(box(.32, bh, bw, toon({ color: bookCols[Math.floor(rnd() * 6)] }), .12, y - .3 + bh / 2, z + bw / 2)); z += bw + .01; } }
  bc.position.set(-4.65, 0, -1.2); G.add(bc);
  const globe = new THREE.Group(); globe.add(new THREE.Mesh(new THREE.SphereGeometry(.32, 20, 14), toon({ color: '#5a8fb8' }))); globe.add(new THREE.Mesh(new THREE.TorusGeometry(.38, .025, 6, 24), toon({ color: '#d9a441' }))); globe.add(cyl(.04, .7, wood, 0, -.55, 0, 6)); globe.add(cyl(.22, .05, wood, 0, -.9, 0, 12)); globe.position.set(3.6, 1.0, -2.6); G.add(globe);
  const art = canvasTex(512, 380, (g, w, h) => { g.fillStyle = '#c8a050'; g.fillRect(0, 0, w, h); g.fillStyle = '#8fb8d8'; g.fillRect(24, 24, w - 48, h - 48); g.fillStyle = '#2f5f8a'; g.fillRect(24, h * .62, w - 48, h * .38 - 24); g.fillStyle = '#6b3a22'; g.beginPath(); g.moveTo(150, h * .62); g.lineTo(370, h * .62); g.lineTo(340, h * .72); g.lineTo(180, h * .72); g.fill(); g.fillStyle = '#f4ecd8'; g.beginPath(); g.moveTo(260, 70); g.lineTo(260, h * .6); g.lineTo(170, h * .6); g.fill(); g.beginPath(); g.moveTo(270, 90); g.lineTo(270, h * .6); g.lineTo(350, h * .6); g.fill(); });
  const pic = new THREE.Mesh(new THREE.PlaneGeometry(1.3, .96), new THREE.MeshBasicMaterial({ map: art, toneMapped: false })); pic.position.set(2.6, 2.3, -3.88); G.add(pic); G.add(box(1.42, 1.08, .05, toon({ color: '#9a6a28' }), 2.6, 2.3, -3.91));
  const rug = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#8a2c2c'; g.fillRect(0, 0, w, h); g.strokeStyle = '#e0b060'; g.lineWidth = 14; g.strokeRect(30, 30, w - 60, h - 60); g.lineWidth = 6; g.strokeRect(70, 70, w - 140, h - 140); g.fillStyle = '#e0b060'; g.beginPath(); g.moveTo(w / 2, 140); g.lineTo(w - 140, h / 2); g.lineTo(w / 2, h - 140); g.lineTo(140, h / 2); g.fill(); });
  G.add(box(4.4, .02, 3.2, toon({ map: rug }), 0, .01, .4));
  const chair = new THREE.Group(); chair.add(box(.7, .1, .7, toon({ color: '#7a2a2a' }), 0, .55, 0)); chair.add(box(.7, 1.0, .1, toon({ color: '#7a2a2a' }), 0, 1.05, -.32)); for (const [a, b] of [[-.3, -.3], [.3, -.3], [-.3, .3], [.3, .3]]) chair.add(box(.06, .55, .06, wood, a, .27, b)); chair.position.set(0, 0, -2.1); G.add(chair);
  for (const sd of [-1, 1]) G.add(box(.5, 2.2, .06, toon({ color: '#8a2c2c' }), sd * 2.05, 2.1, -3.85));
  const shipOut = await kenney('ship-large', { scale: 2.6 }); shipOut.position.set(-12, -6, -70); shipOut.rotation.y = .9; G.add(shipOut);  return { G, center: new THREE.Vector3(x, 0, 0), desk };
}

export async function fleet(C, { x = -800 } = {}) {
  const G = new THREE.Group(); G.position.x = x; C.scene.add(G); const ships = [];
  const slots = [[0, 0, 'ship-large'], [-26, 30, 'ship-large'], [24, 34, 'ship-medium'], [-50, 64, 'ship-medium'], [2, 70, 'ship-large'], [48, 72, 'ship-medium'], [-24, 104, 'ship-large'], [26, 112, 'ship-medium']];
  for (const [sx, sz, n] of slots) { const o = await kenney(n, { scale: 3.2 }); o.position.set(sx, -3.4, sz); o.rotation.y = Math.PI; G.add(o); ships.push(o); }
  return { G, ships, center: new THREE.Vector3(x, 0, 40) };
}

export function icebergs(C, { x = 0 } = {}) {
  const G = new THREE.Group(); const ice = toon({ color: '#eef6ff' }), ice2 = toon({ color: '#b9d8f0' });
  for (let i = 0; i < 9; i++) { const g = new THREE.IcosahedronGeometry(6 + rnd() * 10, 0); g.scale(1, .55 + rnd() * .5, 1); const m = new THREE.Mesh(g, i % 3 ? ice : ice2); const a = -1.2 + rnd() * 2.4, r = 70 + rnd() * 160; m.position.set(x + Math.sin(a) * r * (i % 2 ? 1 : -1), -2.6, Math.cos(a) * -r); m.rotation.y = rnd() * 6; G.add(m); }
  G.visible = false; C.scene.add(G); return G;
}
