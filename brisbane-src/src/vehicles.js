import * as THREE from 'three';
import { KIT, kitCar, FCBASE } from './assets.js';
import { wetCarLampMat, wetPaint } from './extras.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { MeshoptSimplifier } from 'meshoptimizer/meshopt_simplifier.module.js';
import { box, cyl, merge, colorGeo, nodes, edges, CELL, HALF, ROADW, rnd, rr, pick, clamp, collideCircle, ground, onBridge, inRiver, inBuilding, N, edgeOf, roadAt, surfaceY, edgesNear } from './world.js';

// ---------- 车型 ----------
export const CARS = [
  { id: 'hatch', n: '小钢炮 两厢', price: 0, max: 30, acc: 10, grip: 7, steer: 2.2, len: 4, w: 1.8, h: 1.5, cab: .55 },
  { id: 'sedan', n: '家用轿车', price: 1500, max: 32, acc: 10.5, grip: 7.5, steer: 2.1, len: 4.6, w: 1.9, h: 1.45, cab: .5 },
  { id: 'ute', n: '澳式皮卡 Ute', price: 3500, max: 33, acc: 11, grip: 7, steer: 2, len: 5, w: 2, h: 1.6, cab: .38, ute: 1 },
  { id: 'taxi', n: '出租车', price: 2500, max: 32, acc: 10.5, grip: 7.5, steer: 2.1, len: 4.6, w: 1.9, h: 1.45, cab: .5, taxi: 1 },
  { id: 'sport', n: '跑车 GT', price: 9000, max: 40, acc: 15, grip: 9, steer: 2.4, len: 4.4, w: 2, h: 1.2, cab: .45, low: 1 },
  { id: 'super', n: '赛道超跑', price: 22000, max: 48, acc: 20, grip: 10, steer: 2.5, len: 4.6, w: 2.05, h: 1.1, cab: .42, low: 1 },
  { id: 'police', n: '警车', price: -1, max: 40, acc: 15, grip: 9, steer: 2.3, len: 4.8, w: 1.95, h: 1.5, cab: .5, police: 1 },
  { id: 'bus', n: '厢式货车', price: -1, max: 24, acc: 6, grip: 6, steer: 1.4, len: 12, w: 2.6, h: 3.2, cab: 1, bus: 1 },
  { id: 'suv', n: 'SUV', price: 5000, max: 34, acc: 11, grip: 7.5, steer: 2, len: 4.8, w: 2, h: 1.7, cab: .5 },
  { id: 'lux', n: '豪华 SUV', price: 12000, max: 38, acc: 14, grip: 8, steer: 2.1, len: 5, w: 2, h: 1.7, cab: .5 },
  { id: 'ambulance', n: '救护车', price: -1, max: 30, acc: 9, grip: 7, steer: 1.8, len: 5.6, w: 2.2, h: 2.4, cab: .3 },
  { id: 'van', n: '面包车', price: -1, max: 27, acc: 7.5, grip: 6.5, steer: 1.7, len: 5.6, w: 2.1, h: 2.4, cab: .3, van: 1 }];
export const PAINTS = [0xc0392b, 0x2e86de, 0xf1c40f, 0x27ae60, 0xecf0f1, 0x2c3e50, 0x8e44ad, 0xe67e22, 0x16a085, 0x111111];

const wheelGeo = (() => { const g = new THREE.CylinderGeometry(.38, .38, .3, 10); g.rotateZ(Math.PI / 2); return colorGeo(g.toNonIndexed(), 0x1a1a1a) })();
const wheelMat = new THREE.MeshLambertMaterial({ vertexColors: true });
const bodyMat = new THREE.MeshLambertMaterial({ vertexColors: true });
const lightMat = new THREE.MeshBasicMaterial({ vertexColors: true });
// 夜间车灯：柔光光晕（加色混合，贴在车模真实包围盒的前后端）+ 车头前方路面光斑；刹车灯单独一层。
// 所有车共用两个材质：LAMP.night.visible 由 main.js 按夜色开关（白天 0 draw call）。
const glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.18, 'rgba(255,255,255,.85)'); g.addColorStop(.45, 'rgba(255,255,255,.28)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t })();
const lampMat = () => new THREE.MeshBasicMaterial({ map: glowTex, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -2 });
export const LAMP = { night: wetCarLampMat(lampMat()), brake: wetCarLampMat(lampMat()) }; LAMP.night.visible = false;
function quads(list) { const P = [], C = [], UV = [], I = []; for (const [cx, cy, cz, w, h, c, f] of list) { const n = P.length / 3, hw = w / 2, hh = h / 2; const pts = f === 'y' ? [[-hw, 0, -hh], [hw, 0, -hh], [hw, 0, hh], [-hw, 0, hh]] : [[-hw, -hh, 0], [hw, -hh, 0], [hw, hh, 0], [-hw, hh, 0]]; for (const [px, py, pz] of pts) { P.push(cx + px, cy + py, cz + pz); C.push(c[0], c[1], c[2]) } UV.push(0, 0, 1, 0, 1, 1, 0, 1); I.push(n, n + 1, n + 2, n, n + 2, n + 3, n, n + 2, n + 1, n, n + 3, n + 2) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setIndex(I);
  // aWet: 0 for normal glow quads; wet-road reflection streaks carry [1, lamp height above ground, half width, max half length] (shader in extras.js wetCarLampMat)
  const Wt = []; for (const q of list) { const w = q[7] || [0, 0, 0, 0]; for (let k = 0; k < 4; k++) Wt.push(...w) } g.setAttribute('aWet', new THREE.Float32BufferAttribute(Wt, 4)); return g }
function carLamps(bb, T) { const W = bb.max.x - bb.min.x, H = bb.max.y - bb.min.y, zf = bb.max.z + .04, zr = bb.min.z - .04; const big = T.bus || T.h > 2;
  const yh = bb.min.y + H * (big ? .28 : T.low ? .5 : .43), yt = bb.min.y + H * (big ? .3 : T.low ? .55 : .5), x = W * (big ? .4 : .33), s = big ? 1.15 : 1;
  const HEAD = [1, .93, .78], TAIL = [.55, .03, .02], N = [], B = [];
  for (const sx of [-1, 1]) { N.push([sx * x, yh, zf, .62 * s, .42 * s, HEAD, 'z'], [sx * x, yh, zf + .02, .26 * s, .18 * s, HEAD, 'z'], [sx * x, yt, zr, .55 * s, .36 * s, TAIL, 'z']); B.push([sx * x, yt, zr - .03, 1.0 * s, .62 * s, [1, .07, .04], 'z'], [sx * x, yt, zr - .05, .3 * s, .2 * s, [1, .35, .3], 'z']) }
  N.push([0, bb.min.y + .1, zf + 5.2, W * 1.9, 9.5, [.2, .18, .14], 'y']);
  // wet-road reflections of head/tail lamps (collapsed to a point unless it rains)
  const gy = bb.min.y + .03; for (const sx of [-1, 1]) { N.push([sx * x, gy, zf, 0, 0, [.62, .55, .42], 'y', [1, yh - bb.min.y, .3 * s, 7]], [sx * x, gy, zr, 0, 0, [.4, .035, .02], 'y', [1, yt - bb.min.y, .26 * s, 6]]); B.push([sx * x, gy, zr, 0, 0, [.75, .06, .03], 'y', [1, yt - bb.min.y, .34 * s, 7]]) }
  const night = new THREE.Mesh(quads(N), LAMP.night), brake = new THREE.Mesh(quads(B), LAMP.brake); night.renderOrder = brake.renderOrder = 2; brake.visible = false; night.frustumCulled = brake.frustumCulled = true; for (const m of [night, brake]) { m.geometry.computeBoundingSphere(); m.userData.lmask = m.layers.mask; LAMPB.set.add(m) } return { night, brake } }

// 车灯合批 (v129): every car drew its own night lamp mesh (LAMP.night: head/tail glows, road pool, wet streaks) and its own
// brake mesh, one draw call each per car (~15-25 calls at night, plus braking cars by day). Both materials are shared and
// additive (order-independent), and the wet-streak shader works in world space, so while LAMPB.on lampBatch() copies every
// visible, in-frustum lamp mesh whose material is still the shared one into one dynamic world-space buffer per material
// (positions transformed on the CPU, ~1k vertices); the per-car mesh is hidden with layers (its .visible stays owned by the
// AI / brake code). A detached car, a swapped material (charWreck) or LAMPB.on=false gives the mesh its own call back.
export const LAMPB = { on: true, n: 0, set: new Set(), B: new Map() };
const LQI = [0, 1, 2, 0, 2, 3, 0, 2, 1, 0, 3, 2], LBV = new THREE.Vector3(), LBS = new THREE.Sphere();
function lbBuf(scene, mat, quadsN) { let b = LAMPB.B.get(mat); if (b && b.cap >= quadsN) return b; if (b) { scene.remove(b.mesh); b.mesh.geometry.dispose() }
  const cap = Math.max(256, Math.ceil(quadsN * 1.5)), g = new THREE.BufferGeometry(), I = new Uint32Array(cap * 12); for (let q = 0; q < cap; q++) for (let k = 0; k < 12; k++) I[q * 12 + k] = q * 4 + LQI[k];
  const at = (n, k) => { const a = new THREE.BufferAttribute(new Float32Array(cap * 4 * k), k); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a };
  b = { cap, pos: at('position', 3), col: at('color', 3), uv: at('uv', 2), wet: at('aWet', 4), sig: [], mesh: null }; g.setIndex(new THREE.BufferAttribute(I, 1)); g.setDrawRange(0, 0);
  const m = new THREE.Mesh(g, mat); m.name = 'lamp-batch'; m.frustumCulled = false; m.renderOrder = 2; m.matrixAutoUpdate = false; scene.add(m); b.mesh = m; LAMPB.B.set(mat, b); return b }
const lbHide = (m, h) => { if (h) m.layers.disableAll(); else m.layers.mask = m.userData.lmask };
// call once per frame right before the main render
export function lampBatch(scene, camera) { const on = LAMPB.on; camera.updateMatrixWorld(); FCF.setFromProjectionMatrix(FCM.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
  const use = new Map(); for (const mat of [LAMP.night, LAMP.brake]) use.set(mat, []); let n = 0;
  for (const m of LAMPB.set) { let o = m.parent, vis = m.visible; while (o && o !== scene) { if (!o.visible) vis = false; o = o.parent }
    if (!o) { lbHide(m, false); LAMPB.set.delete(m); continue }
    const L = use.get(m.material); if (!on || !L) { lbHide(m, false); continue } lbHide(m, true);
    if (!vis || !m.material.visible) continue; m.updateWorldMatrix(true, false); LBS.copy(m.geometry.boundingSphere).applyMatrix4(m.matrixWorld); if (FCF.intersectsSphere(LBS)) { L.push(m); n++ } }
  for (const [mat, L] of use) { let q = 0; for (const m of L) q += m.geometry.attributes.position.count / 4; if (!q && !LAMPB.B.has(mat)) continue;
    const b = lbBuf(scene, mat, q); const same = b.sig.length === L.length && L.every((m, i) => b.sig[i] === m); let v = 0;
    for (const m of L) { const ga = m.geometry.attributes, pa = ga.position, c = pa.count, e = m.matrixWorld.elements, P = b.pos.array, A = pa.array;
      for (let i = 0; i < c; i++) { const x = A[i * 3], y = A[i * 3 + 1], z = A[i * 3 + 2], j = (v + i) * 3; P[j] = e[0] * x + e[4] * y + e[8] * z + e[12]; P[j + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; P[j + 2] = e[2] * x + e[6] * y + e[10] * z + e[14] }
      if (!same) { b.col.array.set(ga.color.array, v * 3); b.uv.array.set(ga.uv.array, v * 2); b.wet.array.set(ga.aWet.array, v * 4) } v += c }
    const up = (a, k) => { a.clearUpdateRanges(); a.addUpdateRange(0, v * k); a.needsUpdate = true }; if (v) { up(b.pos, 3); if (!same) { up(b.col, 3); up(b.uv, 2); up(b.wet, 4) } }
    b.sig = L.slice(); b.mesh.geometry.setDrawRange(0, v / 4 * 12); b.mesh.visible = on && v > 0 }
  LAMPB.n = n }

// 车底阴影合批 (v80): every car used to draw its soft ground-shadow quad as its own draw call with its own material
// (~17-20 calls per frame from traffic alone). Each car still owns its quad (so the old path is the fallback), but while
// BLOBS.on the quads are hidden and blobBatch() writes one instance per visible, in-scene car into a single InstancedMesh.
// Texture is pure black with alpha, so overlapping shadows blend the same in any order; renderOrder -1 keeps them under
// the other transparent things (lamp glows, wet reflections) as before. A car that leaves the scene drops out of the batch
// and gets its own quad back, so nothing is lost if it is re-added later.
export const BLOBS = { on: true, n: 0, set: new Set(), mesh: null };
// v84: road strips sit at node y + .06 (lane lines + .085) and the car at node y, so a quad at .06 was coplanar with the asphalt.
// Lift it just above the lines (+ polygonOffset). The old round radial blob also faded out inside the car outline (alpha ~.1 past
// the body), so cars looked pasted on the road: carBlobTex() is a soft rounded rectangle that stays dark to the body edge.
const BLOB_Y = .1, BLOB_S = [1.35, 1.18];
let CBT = null; function carBlobTex() { if (CBT) return CBT; const N = 64, c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'), im = x.createImageData(N, N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const u = Math.abs((i + .5) / N * 2 - 1), v = Math.abs((j + .5) / N * 2 - 1), d = Math.pow(u ** 4 + v ** 4, .25), t = Math.min(1, Math.max(0, (d - .5) / .5)); im.data[(j * N + i) * 4 + 3] = Math.round(255 * .92 * (1 - t * t * (3 - 2 * t))) }
  x.putImageData(im, 0, 0); return CBT = new THREE.CanvasTexture(c) }
let BLOB_MAT = null; const BM = new THREE.Matrix4(), BS = new THREE.Matrix4();
function blobMat() { return BLOB_MAT || (BLOB_MAT = new THREE.MeshBasicMaterial({ map: carBlobTex(), color: 0xffffff, transparent: true, opacity: .72, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 })) }
function blobReg(w, l) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, l), blobMat()); m.userData.bs = [w, l]; BLOBS.set.add(m); return m }
function blobCap(scene, n) { let im = BLOBS.mesh; if (im && im.instanceMatrix.count >= n) return im; if (im) { scene.remove(im); im.dispose() }
  im = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), blobMat(), Math.max(64, Math.ceil(n * 1.5))); im.name = 'car-blobs'; im.frustumCulled = false; im.renderOrder = -1; im.count = 0; im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(im); return BLOBS.mesh = im }
// call once per frame before rendering the main scene
export function blobBatch(scene) { const on = BLOBS.on; let im = on ? blobCap(scene, BLOBS.set.size) : BLOBS.mesh, n = 0;
  for (const m of BLOBS.set) { let o = m.parent, vis = true; while (o && o !== scene) { if (!o.visible) vis = false; o = o.parent }
    if (!o) { BLOBS.set.delete(m); m.visible = true; continue } // detached: back to its own draw call
    m.visible = !on; if (!on || !vis) continue; m.updateWorldMatrix(true, false); const [w, l] = m.userData.bs; BS.makeScale(w, l, 1); im.setMatrixAt(n++, BM.multiplyMatrices(m.matrixWorld, BS)) }
  if (im) { im.count = n; im.visible = on && n > 0; im.instanceMatrix.needsUpdate = true } BLOBS.n = n }
export function makeCar(type, color) {
  const T = CARS.find(c => c.id === type) || CARS[0];
  if (KIT.ok) { const k = kitCar(type, color, T.len * (T.bus ? .55 : 1)); if (k) { const g = k.group; const l = []; const L = T.len, W = T.w; const lb = carLamps(new THREE.Box3().setFromObject(g), T); const lm = lb.night; g.add(lm, lb.brake);
    let siren = null; if (T.police) { siren = [new THREE.Mesh(new THREE.BoxGeometry(.45, .2, .25), new THREE.MeshBasicMaterial({ color: 0xff0000 })), new THREE.Mesh(new THREE.BoxGeometry(.45, .2, .25), new THREE.MeshBasicMaterial({ color: 0x0044ff }))]; siren[0].position.set(-.28, T.h + .25, 0); siren[1].position.set(.28, T.h + .25, 0);
      // HQ police model (build_sedan.mjs police) has a modelled light bar at z=-.2: lay the flashing lenses exactly over its red (+X) / blue (-X) halves
      if (k.hq) { const top = new THREE.Box3().setFromObject(k.group.children[0]).max.y, s = k.scale; for (const [i, x] of [[0, .285], [1, -.285]]) { const m = siren[i]; m.geometry = new THREE.BoxGeometry(.56 * s, .092 * s, .24 * s); m.position.set(x * s, top - .042 * s, -.2 * s) } }
      g.add(...siren) }
    const sh = blobReg(W * BLOB_S[0], L * BLOB_S[1]); sh.rotation.x = -Math.PI / 2; sh.position.y = BLOB_Y; g.add(sh);
    g.traverse(o => { if (o.isMesh && o !== sh) o.castShadow = true }); const wl = wheelLOD(type + ':' + T.len, k.wheels, g); g.userData = { T, wheels: k.wheels, front: k.front, siren, lights: lm, brake: lb.brake, kit: 1, wl }; if (k.hq && wl) fcReg(g, k.node, k.wheels, wl); return g } }
  const g = new THREE.Group(); const L = T.len, W = T.w, H = T.h; const b = [], l = [];
  const col = T.taxi ? 0xf5c518 : T.police ? 0xf4f4f4 : T.bus ? 0xf2c230 : color;
  const lowH = T.low ? .5 : .65;
  b.push(box(W, lowH, L, 0, .35 + lowH / 2, 0, col));
  if (T.bus || T.van) { b.push(box(W, H - .9, L * (T.bus ? .98 : .62), 0, .9 + (H - .9) / 2, T.bus ? 0 : -L * .17, col)); b.push(box(W * 1.01, .7, L * (T.bus ? .9 : .3), 0, H - .55, T.bus ? 0 : L * .2, 0x223344)); if (T.van) b.push(box(W * .98, .8, L * .3, 0, 1.4, L * .33, 0x223344)) }
  else { const cl = L * T.cab, cz = T.ute ? L * .12 : -L * .05; b.push(box(W * .86, H - .35 - lowH, cl, 0, .35 + lowH + (H - .35 - lowH) / 2, cz, 0x1f2a36)); b.push(box(W * .87, .08, cl * .9, 0, H + .02, cz, col)); if (T.ute) b.push(box(W * .96, .35, L * .38, 0, .35 + lowH + .17, -L * .3, 0x333333)) }
  if (T.taxi) b.push(box(.8, .3, .4, 0, H + .25, -L * .05, 0x111111));
  if (T.police) { b.push(box(W * 1.01, .3, L * .7, 0, .75, 0, 0x1e40af)); }
  if (T.low) b.push(box(W * .9, .08, .5, 0, .95, -L / 2 + .2, 0x111111));
  b.push(box(W * .99, .25, .2, 0, .5, L / 2 + .02, 0x222222), box(W * .99, .25, .2, 0, .5, -L / 2 - .02, 0x222222));
  const body = new THREE.Mesh(merge(b), bodyMat); g.add(body);
  for (const sx of [-1, 1]) { l.push(box(.45, .22, .08, sx * W * .32, .78, L / 2 + .06, 0xfff8dd)); l.push(box(.45, .2, .08, sx * W * .32, .78, -L / 2 - .06, 0xff2a2a)) }
  const lm = new THREE.Mesh(merge(l), lightMat); g.add(lm);
  const wheels = []; const wz = L / 2 - (T.bus ? 2 : .85); for (const sz of [1, -1]) for (const sx of [-1, 1]) { const w = new THREE.Mesh(wheelGeo, wheelMat); w.position.set(sx * (W / 2 - .05), .38, sz * wz); g.add(w); wheels.push(w) }
  let siren = null; if (T.police) { siren = [new THREE.Mesh(new THREE.BoxGeometry(.5, .25, .3), new THREE.MeshBasicMaterial({ color: 0xff0000 })), new THREE.Mesh(new THREE.BoxGeometry(.5, .25, .3), new THREE.MeshBasicMaterial({ color: 0x0044ff }))]; siren[0].position.set(-.3, H + .15, -L * .05); siren[1].position.set(.3, H + .15, -L * .05); g.add(...siren) }
  const sh = blobReg(W * BLOB_S[0], L * BLOB_S[1]); sh.rotation.x = -Math.PI / 2; sh.position.y = BLOB_Y; g.add(sh);
  g.userData = { T, wheels, front: wheels.slice(0, 2), siren, body };
  return g
}

// ---------- 车辆实体 ----------

// 远处车轮合批 LOD：远车把 4 个独立旋转车轮换成 1 个合并的静态网格（每车省 ~3 次 draw call，远处看不出轮子转动）
const WL_CACHE = new Map(), WL_FAR = 62, WL_NEAR = 54;
function wheelLOD(key, wheels, g) {
  if (!wheels || wheels.length !== 4) return null;
  let geo = WL_CACHE.get(key);
  if (geo === undefined) {
    geo = null;
    try {
      g.updateMatrixWorld(true); const by = new Map();
      for (const w of wheels) w.traverse(o => { if (!o.isMesh) return; const m = o.material; if (Array.isArray(m)) throw 0; const src = o.geometry, gg = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'uv', 'color']) { const a = src.attributes[k]; if (!a) continue; const f = new Float32Array(a.count * a.itemSize); for (let i = 0; i < a.count; i++) for (let c = 0; c < a.itemSize; c++) f[i * a.itemSize + c] = a.getComponent(i, c); gg.setAttribute(k, new THREE.BufferAttribute(f, a.itemSize)) } if (src.index) gg.setIndex(src.index.clone()); gg.applyMatrix4(o.matrixWorld); /* meshopt 量化属性是归一化 Int16，直接 applyMatrix4 会被钳到 ±1，所以先转 Float32 */ if (!by.has(m)) by.set(m, []); by.get(m).push(gg.index ? gg.toNonIndexed() : gg) });
      const mats = [...by.keys()], parts = mats.map(m => mergeGeometries(by.get(m)));
      if (mats.length && parts.every(Boolean)) { const mg = mats.length > 1 ? mergeGeometries(parts, true) : parts[0]; if (mg) { mg.computeBoundingSphere(); geo = { g: mg, m: mats.length > 1 ? mats : mats[0] } } }
    } catch (e) { geo = null }
    WL_CACHE.set(key, geo);
  }
  if (!geo) return null;
  const mesh = new THREE.Mesh(geo.g, geo.m); mesh.castShadow = true; mesh.visible = false; mesh.name = 'wheels-lod'; g.add(mesh); return mesh
}
// 每帧（渲染前）按与相机的距离切换；带回差，避免在阈值附近闪动
export function carLOD(v, cx, cz) { const u = v.mesh.userData, wl = u.wl; if (!wl) return; const d2 = (v.x - cx) ** 2 + (v.z - cz) ** 2; const far = wl.visible ? d2 > WL_NEAR * WL_NEAR : d2 > WL_FAR * WL_FAR; if (far === wl.visible) return; wl.visible = far; for (const w of u.wheels) w.visible = !far }
// 远车合批 (v122): a far HQ car (wheels-lod on, > WL_FAR m) still drew ~4 calls of its own (paint, glass, window, wheels-lod);
// ~16 of the ~17 visible traffic cars at the spawn are far, so ~60 of ~300 calls per frame were these. While FARCAR.on, every
// part of a far car whose geometry + material are still the shared HQ ones goes into one InstancedMesh per (geometry, material)
// instead; the per-car paint clone is drawn by a white copy of the shared paint material with the car's paint as instanceColor
// (so setPaint / wreck colour still show). The part itself is hidden with layers (not .visible, which carLOD and other code own)
// and gets its own call back the moment the car is near, invisible, detached, or its material was swapped (charWreck).
// Batches cast no shadow, so cars inside the sun's shadow box (inShadow(pos, r), from main.js) are left on the old path.
// Only cars in the camera frustum get an instance. FARCAR.on=false -> old path.
export const FARCAR = { on: true, n: 0, keys: 0, set: new Set(), B: new Map() };
function fcReg(g, node, wheels, wl) { const inW = new Set(); for (const w of wheels) w.traverse(o => inW.add(o)); const parts = [];
  const add = o => { const base = FCBASE.get(o) || o.material, paint = FCBASE.has(o); if (Array.isArray(o.material) && paint) return;
    const mk = Array.isArray(base) ? base.map(m => m.uuid).join(',') : base.uuid; parts.push({ o, mat: o.material, base, paint, key: o.geometry.uuid + '|' + (paint ? 'p' : '') + mk, mask: o.layers.mask, hid: false }) };
  node.traverse(o => { if (o.isMesh && !inW.has(o)) add(o) }); add(wl); g.userData.fc = { parts, r: Math.max(g.userData.T.len, g.userData.T.w) * .6 + .5 }; FARCAR.set.add(g) }
const FCF = new THREE.Frustum(), FCM = new THREE.Matrix4(), FCS = new THREE.Sphere(), FCC = new THREE.Color();
// v143 far-car LOD: the far batches drew the full HQ geometry (~88k of ~345k tris per frame at the spawn, ~5k per car although a
// far car (> WL_FAR 62 m) is < ~50 px long on a phone). Each batch now draws a meshopt-simplified copy of its geometry (same
// vertex buffers, new index buffer per material group; seams kept by the simplifier; error .006 of the part's extent, i.e. a
// few mm–cm at > 62 m = sub-pixel). Built once per geometry on first use (simplifier wasm is bundled, no network);
// until it is ready, or if a part does not shrink >= 15 %, the full geometry is used. At most FCLOD.per new LODs are built per
// frame (5–30 ms each on a desktop CPU), so the first far cars do not all cost one long frame. FCLOD.on=false -> full geometry.
export const FCLOD = { on: true, ready: false, left: 0, per: 1, ratio: .3, err: .006, map: new Map(), tris: [0, 0] };
try { MeshoptSimplifier.ready.then(() => { FCLOD.ready = true }).catch(() => { }) } catch (e) { }
export const fcLodOf = g => { FCLOD.left = 1e9; const r = fcLod(g); FCLOD.left = 0; return r };
function fcLod(g) { if (!FCLOD.on || !FCLOD.ready) return g; let r = FCLOD.map.get(g.uuid); if (r !== undefined) return r || g; if (FCLOD.left <= 0) return g; FCLOD.left--; r = null;
  try { const pa = g.attributes.position, ca = g.attributes.color, ix = g.index; if (pa && !g.morphAttributes.position && !g.attributes.uv) {
    // the HQ parts are faceted (own vertices per face), so weld by position (+ colour) first, or every edge is a locked seam
    const n = pa.count, P = new Float32Array(n * 3), rep = new Uint32Array(n), nx = new Uint32Array(n), map = new Uint32Array(n), key = new Map(); let m = 0;
    for (let i = 0; i < n; i++) { const x = pa.getX(i), y = pa.getY(i), z = pa.getZ(i), k = x + ',' + y + ',' + z + (ca ? ',' + ca.getX(i).toFixed(3) + ',' + ca.getY(i).toFixed(3) + ',' + ca.getZ(i).toFixed(3) : '');
      let w = key.get(k); if (w === undefined) { w = m++; key.set(k, w); P[w * 3] = x; P[w * 3 + 1] = y; P[w * 3 + 2] = z; rep[w] = i; nx[i] = n } else { nx[i] = rep[w]; rep[w] = i } map[i] = w }
    const len = ix ? ix.count : n, all = new Uint32Array(len); for (let i = 0; i < len; i++) all[i] = map[ix ? ix.getX(i) : i];
    const dr = g.drawRange, s0 = dr.start, e0 = Math.min(len, dr.count === Infinity ? len : s0 + dr.count);
    const grp = g.groups.length ? g.groups : [{ start: s0, count: e0 - s0, materialIndex: 0 }], out = [], ng = []; let tot = 0, was = 0;
    for (const q of grp) { const sub = all.slice(q.start, Math.min(len, q.start + q.count)); was += sub.length;
      let [d] = sub.length >= 60 ? MeshoptSimplifier.simplify(sub, P.subarray(0, m * 3), 3, Math.max(12, Math.floor(sub.length * FCLOD.ratio / 3) * 3), FCLOD.err) : [sub];
      if (!d.length) d = sub; ng.push({ start: tot, count: d.length, materialIndex: q.materialIndex }); out.push(d); tot += d.length }
    if (tot <= was * .85) { // non-indexed output; each corner takes the normal (and colour) of the original vertex at that spot whose
      // normal is closest to the new face's, so smooth panels stay smooth and creases stay hard
      const na = g.attributes.normal, pos = new Float32Array(tot * 3), nor = new Float32Array(tot * 3), col = ca ? new Float32Array(tot * 3) : null; let o = 0;
      const A = new THREE.Vector3(), Bv = new THREE.Vector3(), C = new THREE.Vector3(), F = new THREE.Vector3();
      for (const d of out) for (let j = 0; j + 2 < d.length; j += 3) { A.fromArray(P, d[j] * 3); Bv.fromArray(P, d[j + 1] * 3); C.fromArray(P, d[j + 2] * 3); F.subVectors(C, Bv).cross(A.sub(Bv)).normalize();
        for (let t = 0; t < 3; t++, o++) { const w = d[j + t]; let v = rep[w], best = v, bd = -9; if (na) for (let q = v; q < n; q = nx[q]) { const dd = na.getX(q) * F.x + na.getY(q) * F.y + na.getZ(q) * F.z; if (dd > bd) { bd = dd; best = q } }
          pos[o * 3] = P[w * 3]; pos[o * 3 + 1] = P[w * 3 + 1]; pos[o * 3 + 2] = P[w * 3 + 2];
          if (na && bd > .2) { nor[o * 3] = na.getX(best); nor[o * 3 + 1] = na.getY(best); nor[o * 3 + 2] = na.getZ(best) } else { nor[o * 3] = F.x; nor[o * 3 + 1] = F.y; nor[o * 3 + 2] = F.z }
          if (col) { col[o * 3] = ca.getX(best); col[o * 3 + 1] = ca.getY(best); col[o * 3 + 2] = ca.getZ(best) } } }
      r = new THREE.BufferGeometry(); r.setAttribute('position', new THREE.BufferAttribute(pos, 3)); r.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); if (col) r.setAttribute('color', new THREE.BufferAttribute(col, 3));
      if (g.groups.length) for (const q of ng) r.addGroup(q.start, q.count, q.materialIndex);
      if (!g.boundingSphere) g.computeBoundingSphere(); r.boundingSphere = g.boundingSphere.clone(); if (g.boundingBox) r.boundingBox = g.boundingBox.clone();
      FCLOD.tris[0] += was / 3; FCLOD.tris[1] += tot / 3 } } } catch (e) { r = null }
  FCLOD.map.set(g.uuid, r); return r || g }
function fcBatch(scene, p, need) { let b = FARCAR.B.get(p.key); if (b && b.cap >= need) return b; if (b) { scene.remove(b.im); b.im.dispose() }
  const cap = Math.max(16, Math.ceil(need * 1.5)); let mat = p.base; if (p.paint) { mat = wetPaint(p.base.clone(), 1); mat.color.setRGB(1, 1, 1) }
  const im = new THREE.InstancedMesh(fcLod(p.o.geometry), mat, cap); im.name = 'farcar'; im.frustumCulled = false; im.castShadow = false; im.receiveShadow = p.o.receiveShadow; im.renderOrder = p.o.renderOrder; im.count = 0; im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  if (p.paint) im.setColorAt(0, FCC.setRGB(1, 1, 1)); scene.add(im); b = { im, cap, n: 0, col: p.paint, src: p.o.geometry }; FARCAR.B.set(p.key, b); return b }
// v217 far-car multi-draw: the far batches above are one InstancedMesh per (geometry, material), i.e. ~4 calls per car model
// on screen (21–33 of ~180–260 calls per frame in the city). Each HQ model has its own copies of materials that are identical
// (glass / window / wheel / paint of the 9 generated bodies differ only in uuid), so parts whose material has the same render
// settings (paint: everything but the colour, which is the instance colour) and whose LOD geometry has the same attribute layout
// now share one THREE.BatchedMesh: one multi-draw call per group (~6 per frame) instead of one call per model. Only used when the
// GPU has WEBGL_multi_draw (without it a BatchedMesh would issue one call per instance), only for parts whose far LOD is already
// built (else the InstancedMesh path that frame), never for multi-material parts. FCBM.on=false (?fcbm=0) -> v216 path.
export const FCBM = { on: !/[?&]fcbm=0/.test(typeof location !== 'undefined' ? location.search : ''), ok: null, G: new Map(), sig: new WeakMap(), n: 0, groups: 0 };
function fcMatSig(m, paint) { let s = FCBM.sig.get(m); if (s !== undefined) return s; const a = [];
  for (const k of Object.keys(m).sort()) { if (/^(uuid|name|id|version|userData|_listeners)$/.test(k) || (paint && k === 'color')) continue; const v = m[k];
    if (typeof v === 'function') a.push(k + '=' + (k === 'customProgramCacheKey' ? v.call(m) : v.toString())); else if (v === null || typeof v !== 'object') a.push(k + '=' + v);
    else if (v.isColor) a.push(k + '=' + v.getHexString()); else if (v.isTexture) a.push(k + '=' + v.uuid); else if (v.toArray) a.push(k + '=' + v.toArray().join()); else { try { a.push(k + '=' + JSON.stringify(v)) } catch (e) { a.push(k + '=' + m.uuid) } } }
  s = a.join(';'); FCBM.sig.set(m, s); return s }
const fcGeoSig = g => (g.index ? 'i' + g.index.array.constructor.name : 'n') + Object.keys(g.attributes).sort().map(k => { const a = g.attributes[k]; return k + a.itemSize + (a.normalized ? 'N' : '') + (a.isInterleavedBufferAttribute ? 'X' : a.array.constructor.name) }).join();
function fcGroup(scene, p, geo) { const key = (p.paint ? 'p' : '') + fcMatSig(p.base, p.paint) + '|' + fcGeoSig(geo) + '|' + p.o.renderOrder + (p.o.receiveShadow ? 'r' : ''); let G = FCBM.G.get(key); if (G) return G;
  let mat = p.base; if (p.paint) { mat = wetPaint(p.base.clone(), 1); mat.color.setRGB(1, 1, 1) }
  const bm = new THREE.BatchedMesh(32, 4096, geo.index ? 8192 : 0, mat); bm.name = 'farcar-bm'; bm.frustumCulled = false; bm.perObjectFrustumCulled = false; bm.sortObjects = !!mat.transparent;
  bm.castShadow = false; bm.receiveShadow = p.o.receiveShadow; bm.renderOrder = p.o.renderOrder; bm.raycast = () => { }; bm.visible = false; scene.add(bm);
  G = { bm, gid: new Map(), ids: [], n: 0, col: p.paint }; FCBM.G.set(key, G); return G }
function fcGid(G, geo) { let id = G.gid.get(geo.uuid); if (id !== undefined) return id; const bm = G.bm, vc = geo.attributes.position.count, ic = geo.index ? geo.index.count : 0;
  if (bm._nextVertexStart + vc > bm._maxVertexCount || (ic && bm._nextIndexStart + ic > bm._maxIndexCount)) bm.setGeometrySize(Math.ceil((bm._nextVertexStart + vc) * 1.5), ic ? Math.ceil((bm._nextIndexStart + ic) * 1.5) : 0);
  id = bm.addGeometry(geo); G.gid.set(geo.uuid, id); return id }
function fcBmAdd(scene, p, geo) { const G = fcGroup(scene, p, geo), bm = G.bm, gid = fcGid(G, geo), i = G.n++; let id;
  if (i < G.ids.length) { id = G.ids[i]; bm.setGeometryIdAt(id, gid); bm.setVisibleAt(id, true) } else { if (G.ids.length >= bm.maxInstanceCount) bm.setInstanceCount(bm.maxInstanceCount * 2); id = bm.addInstance(gid); G.ids.push(id) }
  bm.setMatrixAt(id, p.o.matrixWorld); if (G.col) bm.setColorAt(id, p.o.material.color) }
const fcHide = (p, h) => { if (p.hid === h) return; p.hid = h; if (h) p.o.layers.disableAll(); else p.o.layers.mask = p.mask };
// call once per frame right before the main render (after carLOD)
export function farCarSync(scene, camera, inShadow) { const on = FARCAR.on; camera.updateMatrixWorld(); FCF.setFromProjectionMatrix(FCM.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
  const use = []; for (const b of FARCAR.B.values()) b.n = 0; let n = 0;
  for (const g of FARCAR.set) { const fc = g.userData.fc; if (!g.parent) { for (const p of fc.parts) fcHide(p, false); FARCAR.set.delete(g); continue }
    let far = on && g.userData.wl.visible; if (far) { let o = g; while (o && o !== scene) { if (!o.visible) { far = false; break } o = o.parent } if (!o) far = false }
    if (far && inShadow && inShadow(g.position, fc.r)) far = false;
    let shown = false; if (far) { FCS.center.set(g.position.x, g.position.y + 1, g.position.z); FCS.radius = fc.r; shown = FCF.intersectsSphere(FCS) }
    let upd = false; for (const p of fc.parts) { let w = far && p.o.material === p.mat; if (w) { let o = p.o; while (o && o !== g) { if (!o.visible) { w = false; break } o = o.parent } } fcHide(p, w);
      if (w && shown) { if (!upd) { g.updateMatrixWorld(true); upd = true } use.push(p) } } if (shown && upd) n++ }
  const cnt = new Map(); for (const p of use) cnt.set(p.key, (cnt.get(p.key) || 0) + 1);
  const bmOn = FCBM.on && FCBM.ok; for (const G of FCBM.G.values()) G.n = 0; let bn = 0;
  for (const p of use) { if (bmOn && !Array.isArray(p.base) && (!FCLOD.on || FCLOD.map.has(p.o.geometry.uuid))) { try { fcBmAdd(scene, p, fcLod(p.o.geometry)); bn++; cnt.set(p.key, cnt.get(p.key) - 1); continue } catch (e) { FCBM.ok = false } }
    const b = fcBatch(scene, p, cnt.get(p.key)), i = b.n++; b.im.setMatrixAt(i, p.o.matrixWorld); if (b.col) b.im.setColorAt(i, p.o.material.color) }
  let gk = 0; for (const G of FCBM.G.values()) { const bm = G.bm; for (let i = G.n; i < G.ids.length; i++) bm.setVisibleAt(G.ids[i], false); bm._visibilityChanged = true; bm.visible = G.n > 0 && FCBM.ok !== false; if (bm.visible) gk++ } FCBM.n = bn; FCBM.groups = gk;
  FCLOD.left = FCLOD.per; let k = 0; for (const b of FARCAR.B.values()) { if (b.n && b.im.geometry === b.src) b.im.geometry = fcLod(b.src); b.im.count = b.n; b.im.visible = b.n > 0; if (b.n) { k++; b.im.instanceMatrix.clearUpdateRanges(); b.im.instanceMatrix.addUpdateRange(0, b.n * 16); b.im.instanceMatrix.needsUpdate = true; if (b.col) { const a = b.im.instanceColor; a.clearUpdateRanges(); a.addUpdateRange(0, b.n * 3); a.needsUpdate = true } } }
  FARCAR.n = n; FARCAR.keys = k }
export class Vehicle {
  constructor(scene, type, color, x, z, h = 0) { this.mesh = makeCar(type, color); scene.add(this.mesh); this.T = this.mesh.userData.T; this.type = type; this.color = color; this.x = x; this.z = z; this.y = 0; this.h = h; this.vx = 0; this.vz = 0; this.speed = 0; this.steer = 0; this.r = Math.max(this.T.w, this.T.len) * .5; this.dmg = 0; this.wheelRot = 0; this.skid = 0; this.place() }
  get fwd() { return [Math.sin(this.h), Math.cos(this.h)] }
  place() { const ty = surfaceY(this.x, this.z, this.y); this.y = ty >= this.y ? ty : Math.max(ty, this.y - .35); this.mesh.position.set(this.x, this.y, this.z); this.mesh.rotation.y = this.h; const ud = this.mesh.userData; this.wheelRot += this.speed * (IN_DT.v || 1 / 60) / .38; for (const w of ud.wheels) w.rotation.x = this.wheelRot; for (const w of ud.front) w.rotation.y = -this.steer * .45 * (ud.kit ? 1 : -1); if (ud.bk) for (const q of ud.bk) q[0].rotation.y = q[1].rotation.y;
    // 坡度
    const [fx, fz] = this.fwd; const hf = surfaceY(this.x + fx * 2, this.z + fz * 2, this.y + .3), hb = surfaceY(this.x - fx * 2, this.z - fz * 2, this.y + .3); this.mesh.rotation.x = Math.abs(hf - hb) < 2 ? -Math.atan2(hf - hb, 4) : 0; this.mesh.rotation.order = 'YXZ' }
  placeAt() { this.mesh.position.set(this.x, this.y, this.z); this.mesh.rotation.order = 'YXZ'; this.mesh.rotation.y = this.h; const ai = this.ai; this.mesh.rotation.x = ai ? -Math.atan2(ai.B.y - ai.A.y, Math.max(1, Math.hypot(ai.B.x - ai.A.x, ai.B.z - ai.A.z))) : 0; const ud = this.mesh.userData; this.wheelRot += this.speed * (IN_DT.v || 1 / 60) / .38; for (const w of ud.wheels) w.rotation.x = this.wheelRot; for (const w of ud.front) w.rotation.y = -this.steer * .45 * (ud.kit ? 1 : -1); if (ud.bk) for (const q of ud.bk) q[0].rotation.y = q[1].rotation.y }
  // 玩家驾驶（街机物理）
  drive(dt, inp, onRoad) { const T = this.T; const [fx, fz] = this.fwd; const rx = fz, rz = -fx;
    let vf = this.vx * fx + this.vz * fz, vl = this.vx * rx + this.vz * rz;
    const wet = inp.wet ? .70 : 1, max = T.max * (onRoad ? 1 : .6) * (1 - this.dmg * .3);
    const gas = inp.gas || 0, brk = inp.brake || 0;
    if (gas > 0) { if (vf < -.5) vf += 22 * gas * dt; else if (vf < max) vf += T.acc * gas * (1 - Math.max(0, vf) / max * .7) * dt }
    if (brk > 0) { if (vf > .8) vf -= 24 * wet * brk * dt; else vf = Math.max(-max * .25, vf - 7 * brk * dt) }
    if (!gas && !brk) vf -= Math.sign(vf) * Math.min(Math.abs(vf), (onRoad ? 2.2 : 5) * dt);
    if (vf > max) vf -= (vf - max) * Math.min(1, dt * 2);
    const slope = 0;
    const want = inp.steer || 0; const rate = Math.abs(want) > Math.abs(this.steer) ? 5 : 8; this.steer += clamp(want - this.steer, -rate * dt, rate * dt);
    const spd = Math.abs(vf); const low = clamp(spd / 5, 0, 1); const hi = 1 - .55 * clamp(spd / T.max, 0, 1);
    const yaw = this.steer * T.steer * .95 * low * hi * Math.sign(vf || 1) * (inp.hand ? 1.45 : 1);
    this.h -= yaw * dt;
    // 车道辅助：没打方向时车头缓慢对齐道路方向（道路是正交网格）
    if (inp.assist && Math.abs(want) < .05 && onRoad && onRoad.a != null && spd > 4 && !inp.hand) { const A = nodes[onRoad.a], B = nodes[onRoad.b]; const ang = Math.atan2(B.x - A.x, B.z - A.z); for (const tg of [ang, ang + Math.PI]) { const d = ((tg - this.h + Math.PI * 3) % (Math.PI * 2)) - Math.PI; if (Math.abs(d) < .22) this.h += clamp(d, -1, 1) * Math.min(1, dt * 2.5) } }
    const grip = (inp.hand ? 1.1 : T.grip * (onRoad ? 1 : .7)) * wet; { const yawStep = yaw * dt; vl += Math.sin(yawStep) * vf * (inp.hand ? .92 : onRoad ? (inp.wet ? .53 : .31) : .62) } this.skid = Math.abs(vl) > 3.5 ? Math.min(1, Math.abs(vl) / 10) : 0; vl *= Math.exp(-grip * dt); if (inp.hand) vf -= Math.sign(vf) * Math.min(Math.abs(vf), 4 * dt);
    const [nfx, nfz] = this.fwd; const nrx = nfz, nrz = -nfx; this.vx = nfx * vf + nrx * vl; this.vz = nfz * vf + nrz * vl; this.speed = vf;
    this.x += this.vx * dt; this.z += this.vz * dt; return this.collide() }
  collide() { const p = { x: this.x, z: this.z, y: this.y }; const hit = collideCircle(p, this.r * .8); if (hit) { this.x = p.x; this.z = p.z; const vn = this.vx * hit.nx + this.vz * hit.nz; if (vn < 0) { const imp = -vn; this.vx -= hit.nx * vn * 1.15; this.vz -= hit.nz * vn * 1.15; this.vx *= .85; this.vz *= .85; const [fx, fz] = this.fwd; this.speed = this.vx * fx + this.vz * fz; const tang = Math.abs(this.vx * hit.nz - this.vz * hit.nx); if (imp > 2 && tang > 2) { const ang = Math.atan2(this.vx, this.vz); let d = ((ang - this.h + Math.PI * 3) % (Math.PI * 2)) - Math.PI; if (Math.abs(d) < 1.3) this.h += d * .35 } return imp } } return 0 }
  remove(scene) { scene.remove(this.mesh) }
  setPaint(c) { this.paint = c; this.mesh.traverse(o => { const ms = Array.isArray(o.material) ? o.material : [o.material]; for (const mt of ms) if (mt && mt.userData && mt.userData.paint) mt.userData.paint.set(c) }) }
}

export const IN_DT = { v: 1 / 60 };
// ---------- 交通 AI ----------
let _CE = null, _PE = null;
export const carEdges = () => _CE || (_CE = edges.filter(e => e.car && !e.oob));
// 行人站位候选偏移（pedSpot 与 pedBlocked 共用，保证"能走的边"上每一处都有不在楼里的站位）
// 车行道边：先两侧人行道（w/2+1.6 / w/2+.6），都不行才退到路面上；人行道/步道边：沿中线 ±0.8/1.6
const pedWalkOffs = e => (e && e.c >= 8 ? [.8, 0, -.8, 1.6, -1.6] : [e ? e.w / 2 + 1.6 : 5.6, e ? e.w / 2 + .6 : 4.6]);
const pedRoadOffs = e => (e && e.c >= 8 ? [] : [e ? e.w / 2 - .8 : 3.2, 0]);
const pedFree = (x, z) => !inBuilding(x, z) && !inRiver(x, z);
// 该点是否落在"别的"地面车行道上（与本边共用节点的路只在路口区内放过=人行横道；v96 起拐弯处同一条路的下一段不再整段放过）
function onCarriage(x, z, e) { for (const f of edgesNear(x, z)) { if (!f.car || f === e) continue; if (e) { const S = f.a === e.a || f.a === e.b ? nodes[f.a] : f.b === e.a || f.b === e.b ? nodes[f.b] : null; if (S && Math.hypot(x - S.x, z - S.z) < (S.W || f.w) / 2 + 1.8) continue } const A = nodes[f.a], B = nodes[f.b]; if (A.y > .5 && B.y > .5) continue; const dx = B.x - A.x, dz = B.z - A.z, L2 = dx * dx + dz * dz || 1; const t = ((x - A.x) * dx + (z - A.z) * dz) / L2; if (t < 0 || t > 1) continue; if (Math.hypot(A.x + dx * t - x, A.z + dz * t - z) < f.w / 2 - .2) return true } return false }
const pedGood = (x, z, e) => pedFree(x, z) && !onCarriage(x, z, e);
// 车行道边：每一处都要有一侧人行道可站（不在楼里/河里/别的车道上），否则不让行人走这条边（以前会退到路中间走）
function pedBlocked(e) { if (e._pb != null) return e._pb; const A = nodes[e.a], B = nodes[e.b], L = Math.hypot(B.x - A.x, B.z - A.z) || 1, nx = -(B.z - A.z) / L, nz = (B.x - A.x) / L; const O = pedWalkOffs(e), strict = !(e.c >= 8); let bad = false; const st = Math.min(strict ? 1 : .5, L / 3); for (let s = 0; s <= L + 1e-6 && !bad; s += st) { const t = Math.min(1, s / L), cx = A.x + (B.x - A.x) * t, cz = A.z + (B.z - A.z) * t; let ok = false; for (const o of O) { for (const sg of [1, -1]) { const x = cx + nx * o * sg, z = cz + nz * o * sg; if (strict ? pedGood(x, z, e) : pedFree(x, z)) { ok = true; break } } if (ok) break } if (!ok) bad = true } return (e._pb = bad) }
export const pedOK = e => e && e.c >= 2 && e.c !== 9 && e.c !== 10 && e.y < .5 && !pedBlocked(e);
export const pedEdges = () => _PE || (_PE = edges.filter(e => !e.oob && pedOK(e) && nodes[e.a].y < .5 && nodes[e.b].y < .5));
const wantSp = e => !e ? 12 : e.c <= 1 ? rr(19, 24) : e.c === 10 ? rr(13, 16) : e.c <= 3 ? rr(13, 16) : e.c === 4 ? rr(11, 14) : rr(8, 11);
function pickTurn(P, Q, nb) { const h0 = Math.atan2(Q.x - P.x, Q.z - P.z); const sc = nb.map(n => { const d = Math.abs(((Math.atan2(n.x - Q.x, n.z - Q.z) - h0 + Math.PI * 3) % (Math.PI * 2)) - Math.PI); return 1 / (.4 + d) }); let r = rnd() * sc.reduce((a, b) => a + b, 0); for (let i = 0; i < nb.length; i++) { r -= sc[i]; if (r <= 0) return nb[i] } return nb[0] }
// 车道：沿边从 A→B，在行进方向左侧（澳洲靠左行驶）
function baseOff(e) { if (e.ow) { const l = Math.round(e.w / 3.4); return l <= 1 ? 0 : e.w / 2 - 1.8 } return Math.max(1.4, Math.min(e.w / 2 - 1.8, 5)) }
// 车道偏移按方向缓存：OSM 楼轮廓压到窄巷/路边时（Fish Lane、Caxton St 等），把车道往路中心收，直到车身(±0.9m)不再进楼
function laneHits(A, B, o) { const dx = B.x - A.x, dz = B.z - A.z, L = Math.hypot(dx, dz); if (L < 1) return 0; const ux = dx / L, uz = dz / L, m = Math.min(2, L / 2); let n = 0; for (let s = m; s <= L - m + 1e-6; s += .5) for (const w of [-.9, 0, .9]) if (inBuilding(A.x + ux * s + uz * (o + w), A.z + uz * s - ux * (o + w))) n += w ? 1 : 100; return n } // v111 起离路口 2 m 就开始量（原 6 m，路口边楼角蹭车身漏掉）；0.5 m 步长；车身中心进楼记 100、车身边记 1：中心一出楼就停（不再往路中心收），原 2 m 粗采样下各偏移得分相同、收不回来（如 −832,515）
function safeOff(e, A, B) { const o = baseOff(e); if (A.y > 1 && B.y > 1) return o; let best = o, bn = laneHits(A, B, o); if (!bn) return o; const lo = e.ow ? -o : Math.min(o, .3), soft = e.ow ? lo : Math.min(o, .9); for (let c = o - .3; bn; c -= .3) { const fl = bn >= 100 ? lo : soft; if (c <= fl - .3 + 1e-6) break; const cc = Math.max(c, fl), n = laneHits(A, B, cc); if (n < bn) { bn = n; best = cc } } if (e.ow && bn) for (let c = o + .3; c <= e.w / 2 - .9 + 1e-6 && bn; c += .3) { const n = laneHits(A, B, c); if (n < bn) { bn = n; best = c } } return best } // v111：只蹭车身的双向窄巷也真的试一次 0.9 m 下限（原来 1.1 → 0.8 低于下限就直接停，Mark Lane 等车身贴墙 7 m）
export function laneOff(A, B) { const e = edgeOf(A.id, B.id); if (!e) return 2; const d = A.id === e.a ? 0 : 1; const c = e._lo || (e._lo = [null, null]); if (c[d] == null) { if (e.ow) c[d] = safeOff(e, A, B); else { const P = nodes[e.a], Q = nodes[e.b]; c[0] = safeOff(e, P, Q); c[1] = safeOff(e, Q, P); pairGap(e, P, Q, c) } } return c[d] }
// v111：双向路两条车道中心距至少 1.8 m（两边都只是车身蹭墙时各收到 0.9；一边中心进楼只能收得更里时，另一边退回去补足，只要退回去中心不进楼）
function pairGap(e, P, Q, c) { const g = 1.8 - c[0] - c[1]; if (g <= 1e-6) return; let bk = -1, bn = 1e9; for (let k = 0; k < 2; k++) { const up = Math.min(c[k] + g, baseOff(e)); if (up <= c[k]) continue; const n = k ? laneHits(Q, P, up) : laneHits(P, Q, up); if (n < 100 && n < bn) { bn = n; bk = k } } if (bk >= 0) c[bk] = Math.min(c[bk] + g, baseOff(e)) }
// 路边停车：车身贴路缘（中心 = 半路宽 − 0.95 m），同向车道往路中心让出 2 m，保证车流从旁边过而不是穿过停着的车；
// 双向路让完后两车道中心距不足 2.7 m（窄路）就不停。返回 [x,z,h] 或 null。
export function parkSlot(e, A, B, t) { const po = e.w / 2 - .95; const lo = laneOff(A, B), nl = Math.min(lo, po - 2); if (e.ow ? nl < -(e.w / 2 - 1) : nl + laneOff(B, A) < 2.7) return null; const r = lanePos(A, B, t, po); if (nl < lo) e._lo[A.id === e.a ? 0 : 1] = nl; return r }
export function sideOff(A, B) { const e = edgeOf(A.id, B.id); return e ? e.w / 2 + 1.6 : 5 }
export function lanePos(A, B, t, off) { if (off == null) off = laneOff(A, B); const dx = B.x - A.x, dz = B.z - A.z, L = Math.hypot(dx, dz); const ux = dx / L, uz = dz / L; return [A.x + dx * t + uz * off, A.z + dz * t - ux * off, Math.atan2(ux, uz)] }
export function lightGreen(n, A, time) { if (!n.light) return true; const cyc = (time + n.ph) % 16; const horiz = Math.abs(Math.cos(Math.atan2(n.x - A.x, n.z - A.z) - n.ax)) > .7071; if (cyc < 7) return horiz; if (cyc < 8) return false; if (cyc < 15) return !horiz; return false }
export function lightState(n, time) { const cyc = (time + n.ph) % 16; return cyc < 7 ? 0 : cyc < 8 ? 1 : cyc < 15 ? 2 : 3 } // 0横绿 1全黄 2纵绿 3全红

// 借道绕行能往路中心挪多少米（最多 2.7 m，车身离对面路缘留 1 m）
function passRoom(a) { const e = edgeOf(a.A.id, a.B.id); return e ? clamp(laneOff(a.A, a.B) + e.w / 2 - 1, 0, 2.7) : 0 }
let _sr = 90217; const SR = () => ((_sr = (_sr * 1103515245 + 12345) >>> 0) / 4294967296); SR.pick = a => a[(SR() * a.length) | 0];
function nextOf(a) { let nb = a.B.out.map(i => nodes[i]).filter(n => n !== a.A); if (!nb.length) nb = a.B.out.map(i => nodes[i]); if (!nb.length) nb = [a.A]; return nb.length > 1 ? pickTurn(a.A, a.B, nb) : nb[0] }
function segD(p, q, r, s) { const d = (a, b, c) => { const ux = c[0] - b[0], uz = c[1] - b[1], l = ux * ux + uz * uz || 1, t = clamp(((a[0] - b[0]) * ux + (a[1] - b[1]) * uz) / l, 0, 1); return Math.hypot(b[0] + ux * t - a[0], b[1] + uz * t - a[1]) }; const cr = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); if (cr(p, q, r) * cr(p, q, s) < 0 && cr(r, s, p) * cr(r, s, q) < 0) return 0; return Math.min(d(p, r, s), d(q, r, s), d(r, p, q), d(s, p, q)) }
// 穿过路口 B 的一段路线：A→B 进口（离路口中心 r+1）到 B→N 出口（r+4）
function jPath(A, B, N, r) { const L1 = Math.hypot(B.x - A.x, B.z - A.z) || 1, L2 = Math.hypot(N.x - B.x, N.z - B.z) || 1; return [lanePos(A, B, clamp(1 - (r + 1) / L1, 0, 1)), lanePos(B, N, clamp((r + 4) / L2, 0, 1))] }
export class Traffic {
  constructor(scene, n) { this.scene = scene; this.cars = []; for (let i = 0; i < n; i++)this.spawn() }
  spawn(near, forceType, forcePaint) { near = near || null; const CE = carEdges(); const ok = CE.filter(e => !near || Math.hypot(nodes[e.a].x - near.x, nodes[e.a].z - near.z) < 450); let e = pick(ok.length ? ok : CE), fw = e.ow || rnd() < .5, A = nodes[fw ? e.a : e.b], B = nodes[fw ? e.b : e.a];
    const r = rnd(); const type = forceType || (r < .05 ? 'bus' : r < .13 ? 'taxi' : r < .21 ? 'van' : r < .29 ? 'ute' : r < .35 ? 'sport' : r < .45 ? 'suv' : r < .5 ? 'lux' : r < .52 ? 'super' : r < .55 ? 'ambulance' : pick(['hatch', 'sedan', 'sedan']));
    const v = new Vehicle(this.scene, type, forcePaint ?? pick(PAINTS), 0, 0); let t0 = rnd() * .8; for (let k = 0; k < 8; k++) { const [x, z] = lanePos(A, B, t0); if (!this.cars.some(o => Math.abs(o.x - x) < 10 && Math.abs(o.z - z) < 10)) break; const L = SR.pick(ok.length ? ok : CE), f = L.ow || SR() < .5; A = nodes[f ? L.a : L.b]; B = nodes[f ? L.b : L.a]; t0 = SR() * .8 } // 不刷在别的车身上（v90）；重抽用自己的随机数，不打乱全局 rnd 序列（行人/世界照旧）
    v.ai = { A, B, t: t0, sp: 0, want: wantSp(e), stop: 0, honk: 0 }; { const [x, z, h] = lanePos(A, B, v.ai.t); v.x = x; v.z = z; v.h = h; v.y = A.y + (B.y - A.y) * v.ai.t; v.placeAt() } this.cars.push(v); return v }
  update(dt, time, player, others, peds) {
    for (const v of this.cars) { const a = v.ai; if (v.knock > 0) { v.knock -= dt; v.x += v.vx * dt; v.z += v.vz * dt; v.vx *= Math.pow(.2, dt); v.vz *= Math.pow(.2, dt); v.collide(); v.place(); if (v.knock <= 0) this.resnap(v); continue }
      const L = Math.hypot(a.B.x - a.A.x, a.B.z - a.A.z); let target = v.flee ? Math.max(a.want, v.flee) : a.want; // v.flee：在逃车（劫匪/治安出勤嫌犯）整段路程都保持逃跑速度，闯红灯、不让行
      // 红灯
      const distEnd = (1 - a.t) * L; if (!v.flee && a.B.light && !lightGreen(a.B, a.A, time) && distEnd < a.B.W / 2 + 10 && distEnd > a.B.W / 2 + 1) target = 0;
      // 路口让行（v90）：三岔以上的路口，车到停止线前先定好下一段路；和已经在路口里、或离停止线更近的车路线交叉/并到同一条出口时，停在线前等（等 8 s 还不行就慢慢开过去，免得死锁）
      if (!v.flee && a.B.edges.length >= 3) { const r = a.B.W / 2, dv = distEnd - r; if (dv < 12 && dv > .5) { if (a.NB !== a.B) { a.N = nextOf(a); a.NB = a.B } if (a.jw > 8 || !this.mustYield(v, a, dv, L, time)) a.jw = 0; else { target = Math.min(target, Math.max(0, (dv - 1.5) * 1.2)); a.jw = (a.jw || 0) + dt } } else a.jw = 0 }
      // 前车（停车距离按两车车长算，公交不会再被小车顶进车尾）
      // (v177) 在逃车遇到停住的前车 / 停在车道上的玩家车：当成路障，不排队，马上借对向车道绕过去（以前劫匪会乖乖停在你车后面，0 m/s 等着被抓）
      let blk = null; const fl = !!v.flee, stl = o => Math.abs(o.speed || 0) < .8 && Math.abs(o.vx || 0) + Math.abs(o.vz || 0) < 1.2;
      for (const o of this.cars) { if (o === v) continue; const dx = o.x - v.x, dz = o.z - v.z; const [fx, fz] = v.fwd; const ahead = dx * fx + dz * fz, side = Math.abs(dx * fz - dz * fx); const gap = (v.T.len + o.T.len) / 2 + 1.6; if (fl && ahead > 0 && ahead < 30 && side < 2.5 && stl(o)) { blk = o; if (a.ov) continue } if (ahead > 0 && ahead < gap + 5 && side < 2.5) target = Math.min(target, (ahead - gap) * 1.5) }
      if (player) { const dx = player.x - v.x, dz = player.z - v.z; const [fx, fz] = v.fwd; const ahead = dx * fx + dz * fz, side = Math.abs(dx * fz - dz * fx); const pb = fl && ahead > 0 && ahead < 30 && side < 3 && (!player.T || (a.ov ? Math.hypot(player.vx || 0, player.vz || 0) < 4 : stl(player))); /* (v185) 步行的玩家站在车道上也算路障：在逃车绕开，不再停在人前 6 m 等着被抢 */ if (pb) blk = player; if (ahead > 0 && ahead < 12 && side < 3 && !(pb && a.ov)) { target = Math.min(target, (ahead - 6) * 1.3); if (ahead < 9) a.honk += dt } }
      // 让行人：车头前 3–22 m、离车身中线 1.7 m 以内正在走的行人 → 停在人前 ~4 m 等；等了 4 s 还挡着就慢慢挤过去（行人照旧会闪开），免得人沿着车道走时整条街卡死
      if (peds && !v.flee && !(a.pi > 0)) { const [fx, fz] = v.fwd; let yp = 0; for (const p of peds) { if (p.st !== 'walk') continue; const dx = p.x - v.x, dz = p.z - v.z; if (dx > 22 || dx < -22 || dz > 22 || dz < -22) continue; const ah = dx * fx + dz * fz; if (ah < 2.5 || ah > 22) continue; if (Math.abs(dx * fz - dz * fx) > 1.7) continue; target = Math.min(target, Math.sqrt(Math.max(0, ah - 4.5) * 5)); yp = 1 } if (yp && a.sp < .6) { a.pw = (a.pw || 0) + dt; if (a.pw > 4) { a.pi = 3; a.pw = 0 } } else if (!yp) a.pw = 0; a.yp = yp } else if (a.pi > 0) { a.pi -= dt; a.yp = 0 }
      // 车道里的其它车（玩家丢在路上的车、警车/路障、剧情车、撞歪的路边车）：按车道中心线量，停下排队、按喇叭，静止障碍等 2.5 s 后看对向没车就借道绕过
      if (others) { const [fx, fz] = v.fwd; const [lx, lz] = lanePos(a.A, a.B, clamp(a.t, 0, 1)); for (const o of others) { if (!o || o === player || o === v) continue; const dx = o.x - lx, dz = o.z - lz; if (dx > 16 || dx < -16 || dz > 16 || dz < -16) continue; const ahead = dx * fx + dz * fz, side = Math.abs(dx * fz - dz * fx); if (side > 1.95 || ahead < -6 || ahead > 13) continue; const still = (!o.cop || o.broken) && Math.abs(o.speed || 0) < .5 && Math.abs(o.vx || 0) + Math.abs(o.vz || 0) < .7; if (still) blk = o; if (ahead <= 0 || (still && a.ov)) continue; target = Math.min(target, (ahead - 7) * 1.6); if (a.sp < 1) a.honk += dt * .7 } }
      // (v185) 窄的单行道（passRoom 1.2–2.2 m，以前借不了道、在你车后 0 m/s 排队）：在逃车照样硬挤过去——横移至少 2.3 m、半个车身压上路肩，把你的车往旁边刮开（main.js v179 的侧推）
      if (blk && !a.ov) { a.wt = a.sp < .8 || fl ? (a.wt || 0) + dt : 0; if (a.wt > (fl ? .2 : 2.5) && passRoom(a) > (fl ? 1.2 : 2.2) && !this.cars.some(o => { if (o === v) return false; const [fx, fz] = v.fwd, dx = o.x - v.x, dz = o.z - v.z, ah = dx * fx + dz * fz; return ah > -4 && ah < 45 && Math.abs(dx * fz - dz * fx) < 6.5 && o.fwd[0] * fx + o.fwd[1] * fz < -.3 })) { a.ov = 1; a.wt = 0 } } else if (!blk) a.wt = 0;
      if (a.ov) { if (blk) a.ovT = 1.2; else if ((a.ovT -= dt) < 0) a.ov = 0; target = Math.min(target, 1.5 + (a.os || 0) * (fl ? 11 : 6)) } a.os = (a.os || 0) + clamp((a.ov ? 1 : 0) - (a.os || 0), -dt * (fl ? 1.2 : .6), dt * (fl ? 1.5 : .6)); if (a.os < .001) a.os = 0;
      if (a.honk > 1.4) { v.honked = 1; a.honk = -4 }
      a.bk = target < a.sp - .4 || (a.sp < .5 && target <= 0) ? .5 : (a.bk || 0) - dt; if (v.mesh.userData.brake) v.mesh.userData.brake.visible = a.bk > 0; a.sp += clamp(Math.max(0, target) - a.sp, -14 * dt, 6 * dt); v.speed = a.sp; a.t += a.sp * dt / L;
      if (a.t >= 1) { const L1 = a.t - 1; const nx = a.NB === a.B && a.N ? a.N : nextOf(a); a.N = a.NB = null; a.A = a.B; a.B = nx; a.t = L1 * L / Math.max(1, Math.hypot(nx.x - a.A.x, nx.z - a.A.z)); a.want = wantSp(edgeOf(a.A.id, a.B.id)) }
      const [x, z, h] = a.os ? lanePos(a.A, a.B, a.t, laneOff(a.A, a.B) - a.os * (fl ? Math.max(passRoom(a), 2.3) : passRoom(a))) : lanePos(a.A, a.B, a.t); const dh = ((h - v.h + Math.PI * 3) % (Math.PI * 2)) - Math.PI; const turn = Math.abs(dh) > .1;
      v.x += (x - v.x) * Math.min(1, dt * (turn ? 3 : 8)); v.z += (z - v.z) * Math.min(1, dt * (turn ? 3 : 8)); v.h += dh * Math.min(1, dt * 4); v.steer = clamp(dh, -.6, .6); v.y = a.A.y + (a.B.y - a.A.y) * clamp(a.t, 0, 1); v.placeAt();
      const [fx, fz] = v.fwd; v.vx = fx * a.sp; v.vz = fz * a.sp;
      if (player && !v.flee && !v.pin) { const dx = v.x - player.x, dz = v.z - player.z, d = Math.hypot(dx, dz); if (d > 680 || (d > 360 && (dx * Math.sin(player.h || 0) + dz * Math.cos(player.h || 0)) / d < -.3)) this.respawnNear(v, player) } }
  }
  mustYield(v, a, dv, L, time) { const B = a.B, r = B.W / 2; const [p1, p2] = jPath(a.A, B, a.N, r);
    for (const o of this.cars) { if (o === v || o.knock > 0) continue; const oa = o.ai; let q;
      if (oa.B === B) { if (oa.A === a.A) continue; const Lo = Math.hypot(B.x - oa.A.x, B.z - oa.A.z) || 1, od = (1 - oa.t) * Lo - r; if (od > 12) continue;
        if (od > .5) { if (B.light && !lightGreen(B, oa.A, time)) continue; if (od > dv || (od === dv && this.cars.indexOf(o) > this.cars.indexOf(v))) continue }
        if (oa.NB === B && oa.N && oa.N === a.N) return true; q = oa.NB === B && oa.N ? jPath(oa.A, B, oa.N, r) : [lanePos(oa.A, B, clamp(1 - (r + 1) / Lo, 0, 1)), [B.x, B.z]] }
      else if (oa.A === B) { const Lo = Math.hypot(oa.B.x - B.x, oa.B.z - B.z) || 1; if (oa.t * Lo > r + 5) continue; if (oa.B === a.N) return true; q = [[o.x, o.z], lanePos(B, oa.B, clamp((r + 4) / Lo, 0, 1))] }
      else continue;
      if (segD(p1, p2, q[0], q[1]) < 2.3) return true }
    return false }
  resnap(v) { let best = null, bd = 1e9; for (const e of edgesNear(v.x, v.z).concat(edgesNear(v.x + 24, v.z), edgesNear(v.x - 24, v.z), edgesNear(v.x, v.z + 24), edgesNear(v.x, v.z - 24))) { if (!e.car || e.oob) continue; const A = nodes[e.a], B = nodes[e.b]; for (const [P, Q] of (e.ow ? [[A, B]] : [[A, B], [B, A]])) { const L = Math.hypot(Q.x - P.x, Q.z - P.z); const t = clamp(((v.x - P.x) * (Q.x - P.x) + (v.z - P.z) * (Q.z - P.z)) / (L * L), 0, 1); const [x, z, h] = lanePos(P, Q, t); const d = (x - v.x) ** 2 + (z - v.z) ** 2 + Math.abs(((h - v.h + Math.PI * 3) % (Math.PI * 2)) - Math.PI) * 30; if (d < bd) { bd = d; best = { A: P, B: Q, t } } } } if (best) Object.assign(v.ai, best, { sp: 0, ov: 0, os: 0, wt: 0, jw: 0, N: null, NB: null }); else this.respawnNear(v, v) }
  respawnNear(v, p) { const fx = Math.sin(p.h || 0), fz = Math.cos(p.h || 0); const cand = carEdges().filter(e => { const dx = nodes[e.a].x - p.x, dz = nodes[e.a].z - p.z, d = Math.hypot(dx, dz); return d < 470 && (d > 330 || (d > 120 && (dx * fx + dz * fz) / d < -.35)) }); if (!cand.length) return; let e = pick(cand), fw = e.ow || rnd() < .5, A, B, t, x, z, h; for (let k = 0; k < 8; k++) { if (k) { e = SR.pick(cand); fw = e.ow || SR() < .5 } A = nodes[fw ? e.a : e.b]; B = nodes[fw ? e.b : e.a]; t = (k ? SR() : rnd()) * .7; [x, z, h] = lanePos(A, B, t); if (!this.cars.some(o => o !== v && Math.abs(o.x - x) < 10 && Math.abs(o.z - z) < 10)) break } // 不刷在别的车身上（v90）
    if (v.broken && !v.wreck) { v.broken = false; v.dmg = 0 } // 打坏的车被回收到远处时修好重新上路，不再变成停在车道里的死车
    v.ai.want = wantSp(e); v.ai.A = A; v.ai.B = B; v.ai.t = t; v.ai.sp = v.ai.want * .7; v.ai.ov = v.ai.os = v.ai.wt = v.ai.jw = 0; v.ai.N = v.ai.NB = null; v.x = x; v.z = z; v.h = h; v.y = v.ai.A.y + (v.ai.B.y - v.ai.A.y) * v.ai.t; v.placeAt() }
}

// ---------- 行人 ----------
// 返回 [x,z,h,side]：先本侧人行道，再对侧人行道，最后才退到路面（极少见：路口附近楼轮廓压线）
export function pedSpot(A, B, t, side) { const e = edgeOf(A.id, B.id), O = pedWalkOffs(e); for (const chk of [pedGood, pedFree]) for (const sd of [side, -side]) for (const o of O) { const r = lanePos(A, B, t, sd * o); if (chk(r[0], r[1], e)) { r.push(sd); return r } } for (const o of pedRoadOffs(e)) { const r = lanePos(A, B, t, side * o); if (pedFree(r[0], r[1])) { r.push(side); return r } } const r = lanePos(A, B, t, 0); r.push(side); return r }
const pedParts = (shirt, skin, pants, hat) => { const g = [box(.5, .8, .3, 0, 1.15, 0, shirt), box(.32, .32, .32, 0, 1.75, 0, skin), box(.2, .75, .22, -.13, .38, 0, pants), box(.2, .75, .22, .13, .38, 0, pants), box(.14, .7, .16, -.34, 1.15, 0, shirt), box(.14, .7, .16, .34, 1.15, 0, shirt)]; if (hat != null) g.push(box(.36, .12, .36, 0, 1.95, 0, hat)); return merge(g) };
export function makePerson(shirt = pick([0xe74c3c, 0x3498db, 0x2ecc71, 0xf39c12, 0x9b59b6, 0xecf0f1, 0x1abc9c, 0xe84393]), skin = pick([0xf1c27d, 0xe0ac69, 0x8d5524, 0xc68642, 0xffdbac]), pants = pick([0x2c3e50, 0x34495e, 0x7f8c8d, 0x1e3a5f, 0xd2b48c]), hatC) { const hat = hatC !== undefined ? hatC : rnd() < .4 ? pick([0x222222, 0xc0392b, 0xf1c40f, 0xffffff]) : null; const m = new THREE.Mesh(pedParts(shirt, skin, pants, hat), bodyMat); const g = new THREE.Group(); g.add(m); g.userData.pc = [shirt, skin, pants, hat]; return g }
// 行人合批 (v115): street peds (Peds.list) were one draw call each (~25 visible at spawn, 72–84 tris apiece). Now one InstancedMesh draws them all:
// a shared body whose vertex colour codes the part (shirt r / skin g / pants b / hat black) and per-instance colours ic0..ic3 (ic3.a = has hat, else the
// hat box collapses to a point). Instance matrix = the ped body's own matrixWorld, so walking bob / falling / dodging rotations stay exactly as before.
// The per-ped Group stays in the scene for all existing code; only its body mesh is set invisible while it belongs to Peds.list. PEDBATCH.on=false → old path.
export const PEDBATCH = { on: true, n: 0 };
const pedMat = (() => { const m = new THREE.MeshLambertMaterial({ vertexColors: true }); m.onBeforeCompile = sh => {
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 ic0; attribute vec3 ic1; attribute vec3 ic2; attribute vec4 ic3;')
    .replace('#include <color_vertex>', 'vColor = color.r * ic0 + color.g * ic1 + color.b * ic2 + max(0., 1. - color.r - color.g - color.b) * ic3.rgb;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nif (color.r + color.g + color.b < .5 && ic3.a < .5) transformed = vec3(0., 1.9, 0.);') };
  m.customProgramCacheKey = () => 'pedbatch1'; return m })();
const pedCode = pedParts(0xff0000, 0x00ff00, 0x0000ff, 0x000000);
const _pc = new THREE.Color();
function pedInst(cap) { const im = new THREE.InstancedMesh(pedCode, pedMat, cap); im.name = 'ped-batch'; im.frustumCulled = false; im.count = 0; im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  for (const [k, n] of [['ic0', 3], ['ic1', 3], ['ic2', 3], ['ic3', 4]]) { const a = new THREE.InstancedBufferAttribute(new Float32Array(cap * n), n); a.setUsage(THREE.DynamicDrawUsage); im.geometry.setAttribute(k, a) }
  return im }
// Each person owns its own merged body geometry: free it when the person leaves the scene (recycled peds, taxi fares, EMS patients), or the GPU buffers pile up the longer you drive.
export function dropPerson(g) { if (!g) return; if (g.parent) g.parent.remove(g); g.traverse(o => { if (o.geometry) o.geometry.dispose() }) }
export class Peds {
  constructor(scene, n) { this.scene = scene; this.list = []; for (let i = 0; i < n; i++)this.spawn() }
  // draw every visible street ped with one call (see PEDBATCH). Call right before rendering; far = fog.far (fully fogged peds are skipped).
  sync(camera, far = 1e9) { const on = PEDBATCH.on; let im = this.batch; if (on && (!im || im.userData.cap < this.list.length)) { if (im) this.scene.remove(im); const cap = Math.max(64, this.list.length + 16); im = this.batch = pedInst(cap); im.userData.cap = cap; this.scene.add(im); }
    if (!im) return; im.visible = on; let n = 0; const cp = camera.position, f2 = (far + 3) * (far + 3), G = im.geometry, A = [G.attributes.ic0, G.attributes.ic1, G.attributes.ic2], H = G.attributes.ic3;
    for (const p of this.list) { const g = p.mesh, b = g && g.children[0]; if (!b) continue; b.visible = !on; if (!on || !g.visible || g.parent !== this.scene) continue; const dx = g.position.x - cp.x, dz = g.position.z - cp.z; if (dx * dx + dz * dz > f2) continue;
      g.updateMatrixWorld(true); im.setMatrixAt(n, b.matrixWorld); const pc = g.userData.pc || [0x888888, 0xf1c27d, 0x2c3e50, null];
      const own = im.userData.own || (im.userData.own = []); if (own[n] !== b) { for (let k = 0; k < 3; k++) { _pc.set(pc[k]); A[k].setXYZ(n, _pc.r, _pc.g, _pc.b) } if (pc[3] != null) { _pc.set(pc[3]); H.setXYZW(n, _pc.r, _pc.g, _pc.b, 1) } else H.setXYZW(n, 0, 0, 0, 0); own[n] = b; im.userData.dirty = 1 }
      n++ }
    im.count = n; PEDBATCH.n = n; if (n) { im.instanceMatrix.clearUpdateRanges(); im.instanceMatrix.addUpdateRange(0, n * 16); im.instanceMatrix.needsUpdate = true; if (im.userData.dirty) { for (const a of [...A, H]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true } im.userData.dirty = 0 } } }
  spawn(near) { const PE = pedEdges(); const ok = PE.filter(e => (!near || Math.hypot(nodes[e.a].x - near.x, nodes[e.a].z - near.z) < 350)); const e = pick(ok.length ? ok : PE); const A = nodes[e.a], B = nodes[e.b]; const p = { mesh: makePerson(), A, B, t: rnd(), side: rnd() < .5 ? 1 : -1, sp: rr(1.2, 1.9), st: 'walk', tt: 0, x: 0, z: 0, h: 0, ph: rnd() * 6 }; this.scene.add(p.mesh); this.list.push(p); this.pos(p); return p }
  // dt given (walking / getting back up): never pop. Small moves (footpath offset change, corner at an edge change, back to the footpath after a dodge,
  // ≤4.5 m, path clear of buildings/river) are walked at ≥3.2 m/s facing the way you go. Big jumps (footpath blocked → other side of the road) return
  // false while walking (turn set): the caller turns the ped round on the same footpath (v93) — no snap across the road, no jaywalking. Only when turning
  // round would also jump does the old rule apply: snap when no moving car is within 9 m of either spot, otherwise wait (false). Getting back up snaps.
  pos(p, dt, cars, turn) { const [x, z, h, sd] = pedSpot(p.A, p.B, p.t, p.side); if (dt) { const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz), m = Math.max(3.2, p.sp * 1.6) * dt; if (d > m) { if (d <= 4.5 && pedFree(p.x + dx * .33, p.z + dz * .33) && pedFree(p.x + dx * .67, p.z + dz * .67)) { p.side = sd; p.x += dx / d * m; p.z += dz / d * m; p.h = Math.atan2(dx, dz); return true } if (turn) return false; if (d < 30 && cars) for (const c of cars) { if (!c || Math.abs(c.speed) < 3) continue; if (Math.hypot(c.x - x, c.z - z) < 9 || Math.hypot(c.x - p.x, c.z - p.z) < 9) return false } } } p.side = sd; p.x = x; p.z = z; p.h = h; return true }
  update(dt, cars, player, onHit) { for (const p of this.list) { const m = p.mesh; if (p.st === 'talk') { m.rotation.set(0, p.h, 0); m.children[0].position.y = 0; continue }
      if (p.st === 'walk') { const A0 = p.A, B0 = p.B, t0 = p.t, L = Math.hypot(p.B.x - p.A.x, p.B.z - p.A.z); p.t += p.sp * dt / L; if (p.t >= 1) { const nb = p.B.edges.map(i => nodes[i]).filter(n => n !== p.A && pedOK(edgeOf(p.B.id, n.id))); const back = p.A; p.A = p.B; p.B = nb.length ? pick(nb) : back; p.t = 0 } if (!this.pos(p, dt, cars, 1)) { const A1 = p.A, B1 = p.B, t1 = p.t; p.A = B0; p.B = A0; p.t = 1 - t0; p.side = -p.side; if (!this.pos(p, dt, cars, 1)) { p.A = A1; p.B = B1; p.t = t1; p.side = -p.side; if (!this.pos(p, dt, cars)) { p.A = A0; p.B = B0; p.t = t0 } } }
        // 躲车
        for (const c of cars) { if (!c || Math.abs(c.speed) < 4) continue; const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz); if (d < 2.2 && Math.abs(c.speed) > 5) { p.st = 'down'; p.tt = 3.5; p.vx = c.vx * .6 + dx / d * 4; p.vz = c.vz * .6 + dz / d * 4; p.vy = 6; p.y = 0; onHit && onHit(p, c); break } if (d < 9) { const [fx, fz] = c.fwd; if ((dx * fx + dz * fz) > 0 && Math.abs(dx * fz - dz * fx) < (c.ai ? 2.5 : 3) && !(c.ai && c.ai.yp && Math.abs(c.speed) < 7)) { p.st = 'dodge'; p.tt = .6; const sd = (dx * fz - dz * fx) >= 0 ? 1 : -1; p.vx = fz * sd * 7; p.vz = -fx * sd * 7; p.vy = 4; p.y = 0 } } }
        m.position.set(p.x, (p.A.y + (p.B.y - p.A.y) * p.t) + .2, p.z); m.rotation.set(0, p.h, 0); m.children[0].position.y = Math.abs(Math.sin(p.ph += dt * 8)) * .08 }
      else { p.tt -= dt; p.x += p.vx * dt; p.z += p.vz * dt; p.vx *= Math.pow(.15, dt); p.vz *= Math.pow(.15, dt); p.vy -= 20 * dt; p.y = Math.max(0, p.y + p.vy * dt); const q = { x: p.x, z: p.z }; collideCircle(q, .4); p.x = q.x; p.z = q.z;
        m.position.set(p.x, ground(p.x, p.z) + .2 + p.y, p.z); if (p.st === 'down') { m.rotation.x = Math.min(Math.PI / 2, m.rotation.x + dt * 8); if (p.tt < .8) m.rotation.x = Math.max(0, p.tt / .8 * Math.PI / 2) } else m.rotation.z = Math.sin(p.tt * 10) * .3;
        if (p.tt <= 0) { m.rotation.set(0, p.h, 0); p.st = 'walk'; const [x, z] = lanePos(p.A, p.B, p.t, p.side * sideOff(p.A, p.B)); if (Math.hypot(x - p.x, z - p.z) > 6) { let bt = 0, bd = 1e9; for (let t = 0; t <= 1; t += .05) { const [xx, zz] = lanePos(p.A, p.B, t, p.side * sideOff(p.A, p.B)); const d = Math.hypot(xx - p.x, zz - p.z); if (d < bd) { bd = d; bt = t } } p.t = bt } this.pos(p, dt) } }
      if (player && Math.hypot(player.x - p.x, player.z - p.z) > 340) { dropPerson(p.mesh); const np = this.spawnFar(player); Object.assign(p, np) } } }
  spawnFar(pl) { const PE = pedEdges(); const fx = Math.sin(pl.h || 0), fz = Math.cos(pl.h || 0); const ok = PE.filter(e => { const dx = nodes[e.a].x - pl.x, dz = nodes[e.a].z - pl.z, d = Math.hypot(dx, dz); return d < 320 && (d > 230 || (d > 70 && (dx * fx + dz * fz) / d < -.4)) }); const e = pick(ok.length ? ok : PE); const A = nodes[e.a], B = nodes[e.b]; const p = { mesh: makePerson(), A, B, t: rnd(), side: rnd() < .5 ? 1 : -1, sp: rr(1.2, 1.9), st: 'walk', tt: 0, ph: 0 }; this.scene.add(p.mesh); const [x, z, h] = pedSpot(A, B, p.t, p.side); p.x = x; p.z = z; p.h = h; return p }
}
