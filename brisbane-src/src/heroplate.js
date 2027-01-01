// v214 number plates: the plates on every generated car were a blank off-white rectangle. The car the player is driving
// now gets real-looking plates: a generic Queensland-style white plate with maroon characters ("123·ABC", thin border,
// small "QLD"), drawn once per car into a small canvas texture and laid 3 mm in front of the model's own plate decal.
// The plate rectangles are found at runtime from the HQ model's 'glass' primitive (vertices with the generator's plate
// colour [.86, .86, .82]), so every sedan / van / truck generator body is covered with no per-type table; a body with no
// plate decal (the CarConcept super, the Kenney fallback) gets nothing. Rear plate on every generated body; front plate
// where the generator made one (not sedan / taxi / police). One mesh (both plates, 4 tris), +1 call while driving;
// hidden on foot (0 calls). At night the plate is lit a little (plate lamp). PLATE.on = false -> off.
import * as THREE from 'three';
import { HQ } from './assets.js';
export const PLATE = { on: true, mesh: null, car: null, n: 0 };
const GEO = new Map(), PC = [.859, .859, .82], W = 512, RH = 128;
// plate rectangles of one model in its car_<type> node frame: [{ x0, x1, y0, y1, z, s }] (s = +1 front, -1 rear)
function rects(node) { node.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(node.matrixWorld).invert(), M = new THREE.Matrix4(), v = new THREE.Vector3();
  const bb = { 1: null, '-1': null };
  node.traverse(o => { if (!o.isMesh || !o.material || o.material.name !== 'glass') return; const g = o.geometry, C = g.attributes.color, P = g.attributes.position, I = g.index; if (!C || !P || !I) return;
    M.multiplyMatrices(inv, o.matrixWorld); const isP = i => Math.abs(C.getX(i) - PC[0]) < .006 && Math.abs(C.getY(i) - PC[1]) < .006 && Math.abs(C.getZ(i) - PC[2]) < .006;
    for (let k = 0; k < I.count; k += 3) { const a = I.getX(k), b = I.getX(k + 1), c = I.getX(k + 2); if (!(isP(a) && isP(b) && isP(c))) continue;
      for (const i of [a, b, c]) { v.fromBufferAttribute(P, i).applyMatrix4(M); const s = v.z > 0 ? 1 : -1; const r = bb[s] || (bb[s] = { x0: 1e9, x1: -1e9, y0: 1e9, y1: -1e9, z0: 1e9, z1: -1e9 });
        r.x0 = Math.min(r.x0, v.x); r.x1 = Math.max(r.x1, v.x); r.y0 = Math.min(r.y0, v.y); r.y1 = Math.max(r.y1, v.y); r.z0 = Math.min(r.z0, v.z); r.z1 = Math.max(r.z1, v.z) } } });
  const out = []; for (const s of [-1, 1]) { const r = bb[s]; if (!r || r.x1 - r.x0 < .1 || r.y1 - r.y0 < .02) continue; out.push({ x0: r.x0, x1: r.x1, y0: r.y0, y1: r.y1, z: s > 0 ? r.z1 : r.z0, s }) } return out }
// texture layout: rear plate in rows 0..127, front plate in rows 128..255, each at its real aspect (width <= 512)
const reg = (r, row) => { const asp = (r.x1 - r.x0) / (r.y1 - r.y0); let w = Math.min(W, RH * asp), h = w / asp; return { x: (W - w) / 2, y: row * RH + (RH - h) / 2, w, h } };
function build(node) { const R = rects(node); if (!R.length) return null; const p = [], uv = [], n = [], idx = [], regs = [];
  for (const r of R) { const g = reg(r, r.s > 0 ? 1 : 0); regs.push(g); const z = r.z + r.s * .003, b = p.length / 3;
    // quad facing outward (+z front, -z rear); u runs left -> right as seen from outside
    const xs = r.s > 0 ? [r.x0, r.x1] : [r.x1, r.x0];
    for (const [xi, yi] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { p.push(xs[xi], yi ? r.y1 : r.y0, z); n.push(0, 0, r.s); uv.push((g.x + xi * g.w) / W, 1 - (g.y + (1 - yi) * g.h) / (2 * RH)) }
    idx.push(b, b + 1, b + 2, b, b + 2, b + 3) }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx);
  geo.computeBoundingSphere(); geo.userData.regs = regs; return geo }
function geo(type, node) { if (!GEO.has(type)) GEO.set(type, build(node)); return GEO.get(type) }
// deterministic plate text per car: 3 digits · 3 letters (no I / O / Q), like a current Queensland passenger plate
let seed = 0x2f6b1;
const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
export function plateText() { const L = 'ABCDEFGHJKLMNPRSTUVWXYZ'; let s = ''; for (let i = 0; i < 3; i++) s += Math.floor(rnd() * 10); s += '·'; for (let i = 0; i < 3; i++) s += L[Math.floor(rnd() * L.length)]; return s }
function drawPlate(x, r, t) { const { x: px, y: py, w, h } = r, m = h * .07, rad = h * .12, MAR = '#7a1d31';
  x.fillStyle = '#1a1a1c'; x.fillRect(px, py, w, h);                                   // dark edge = plate recess
  const rr = (a, b, c, d, q) => { x.beginPath(); x.moveTo(a + q, b); x.arcTo(a + c, b, a + c, b + d, q); x.arcTo(a + c, b + d, a, b + d, q); x.arcTo(a, b + d, a, b, q); x.arcTo(a, b, a + c, b, q); x.closePath() };
  rr(px + m * .4, py + m * .4, w - m * .8, h - m * .8, rad); const g = x.createLinearGradient(0, py, 0, py + h); g.addColorStop(0, '#fbfaf5'); g.addColorStop(1, '#e6e4dc'); x.fillStyle = g; x.fill();
  x.lineWidth = Math.max(2, h * .045); x.strokeStyle = MAR; rr(px + m * 1.2, py + m * 1.2, w - m * 2.4, h - m * 2.4, rad * .7); x.stroke();
  // characters: bold, squeezed to fit; small state line under them when there is room
  const small = h > 70, fs = h * (small ? .56 : .66); x.save(); x.fillStyle = MAR; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `bold ${fs}px "Arial Narrow", Arial, Helvetica, sans-serif`;
  const tw = x.measureText(t).width, k = Math.min(1, (w - m * 6) / tw), cy = py + h * (small ? .44 : .52); x.translate(px + w / 2, cy); x.scale(k, 1); x.fillText(t, 0, 0); x.restore();
  if (small) { x.fillStyle = MAR; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `bold ${h * .14}px Arial, Helvetica, sans-serif`; x.fillText('QLD', px + w / 2, py + h * .82) } }
function tex(geo, t) { const c = document.createElement('canvas'); c.width = W; c.height = 2 * RH; const x = c.getContext('2d'); x.fillStyle = '#1a1a1c'; x.fillRect(0, 0, W, 2 * RH);
  for (const r of geo.userData.regs) drawPlate(x, r, t); const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; return tx }
// every frame: cur = the car being driven (or null), night = 0..1
export function heroPlate(cur, night) {
  const want = PLATE.on && cur && HQ[cur.type] && cur.mesh.userData.kit ? cur : null;
  let m = PLATE.mesh;
  if (!want) { if (m && m.visible) m.visible = false; return }
  if (PLATE.car !== want || !m || !m.parent) { const node = want.mesh.getObjectByName('car_' + want.type), g = node && geo(want.type, node);
    if (!g) { if (m) m.visible = false; PLATE.car = want; return }
    if (!m) { m = PLATE.mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ roughness: .42, metalness: 0, envMapIntensity: .6, emissive: 0xffffff, emissiveIntensity: 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
      m.name = 'hero-plate'; m.castShadow = false; m.receiveShadow = true }
    if (!want.plate) want.plate = plateText();
    if (m.material.map) m.material.map.dispose(); const t = tex(g, want.plate); m.material.map = m.material.emissiveMap = t; m.material.needsUpdate = true;
    m.geometry = g; node.add(m); PLATE.car = want; PLATE.n++ }
  if (!m || m.parent == null || m.geometry !== GEO.get(want.type)) return;
  m.visible = true; m.material.emissiveIntensity = .22 * Math.min(1, night) }
