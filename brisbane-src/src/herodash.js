// v192 dash glow: at night the car the player is driving gets a lit instrument cluster (two dials with needles, behind the
// RHD steering wheel on the instrument hood's rear face) and a centre screen (on the upper dash slab's rear face), seen
// through the tinted glass from the chase cam and up close. One shared unlit mesh, moved onto the driven car's model node;
// sedan-generator bodies, van / ambulance, box truck and (v208) the CarConcept super (positions from tools/build_sedan.mjs: hood / upper slab centres per type, model space).
// Hidden by day, on foot and in other cars (0 calls then); +1 call / ~170 tris at night while driving. DASH.on = false -> off.
import * as THREE from 'three';
import { HQ } from './assets.js';
export const DASH = { on: true, min: .15, mesh: null, car: null };
// [hood centre y, hood z, upper slab centre y, slab z, (hood x, hood tilt, hood half depth, slab tilt, slab half depth)]
// sedan family: hood x = -.37, tilt .35, half depth .06; slab tilt .25, half depth .1 (defaults). v198: van / ambulance
// (tools/build_van.mjs cab) and the box truck 'bus' (tools/build_truck.mjs cab-over) with their own hood x / tilts.
const T = { sedan: [1.11395, .5, 1.05224, .54], taxi: [1.11395, .5, 1.05224, .54], police: [1.11395, .5, 1.05224, .54], hatch: [1.08307, .5, 1.02125, .54],
  suv: [1.21513, .56, 1.15418, .6], lux: [1.25925, .62, 1.19824, .66], ute: [1.30207, .58, 1.24135, .62], sport: [.91953, .3, .85702, .34],
  van: [1.35, 1.86, 1.27, 1.84, -.5, .4, .06, .3, .08], ambulance: [1.35, 1.86, 1.27, 1.84, -.5, .4, .06, .3, .08],
  bus: [1.6, 3.06, 1.53, 3.06, -.5, .5, .06, .35, .07],
  // v208: 赛道超跑 'super' (CarConcept, centre driving position): cluster straight on the central dash face behind the wheel
  // (face z 1.336 at y .66, normal (0, .16, -.99), ray-probed on assets/car_super.glb's body); the screen can't sit under
  // the wheel (steering column), so it goes on the +x side panel, yawed to its normal (.24, -.25, -.94), smaller (SS .7).
  super: [.66, 1.336, 0, 0, 0, .16, 0, 0, 0] };
// optional screen frame for bodies whose slab isn't a plain X-tilted face: [face point, face normal, scale]
const SF = { super: [[.27, .565, 1.401], [.24, -.25, -.94], .7] };
const GEO = new Map();
function build(t) { const [hy, hz, sy, sz, hx = -.37, ht = .35, hd = .06, st = .25, sd = .1] = T[t], sf = SF[t], p = [], c = [], idx = [];
  const V = (q, col) => { p.push(q[0], q[1], q[2]); c.push(col[0], col[1], col[2]); return p.length / 3 - 1 };
  // face frame: centre on the box's rear face, pushed 4 mm out along its normal; u = +X, v = up the face
  const frame = (cy, cz, tilt, hd) => { const s = Math.sin(tilt), co = Math.cos(tilt), n = [0, s, -co]; return { o: [0, cy + hd * s + n[1] * .004, cz - hd * co + n[2] * .004], u: [1, 0, 0], v: [0, co, s], n, ox: 0, k: 1 } };
  // v208 general frame from a face point + normal (v = world up projected onto the face, u = n x v), centred at x = ox in quad() calls
  const frameN = (q, nn, ox, k) => { const l = Math.hypot(...nn), n = nn.map(e => e / l), d = n[1], vv = [-n[0] * d, 1 - n[1] * d, -n[2] * d], lv = Math.hypot(...vv), v = vv.map(e => e / lv),
    u = [n[1] * v[2] - n[2] * v[1], n[2] * v[0] - n[0] * v[2], n[0] * v[1] - n[1] * v[0]]; return { o: q.map((e, i) => e + n[i] * .004), u, v, n, ox, k } };
  const lift = (f, d) => ({ o: f.o.map((e, i) => e + f.n[i] * d), u: f.u, v: f.v, n: f.n, ox: f.ox, k: f.k });
  // old X-tilted frames: o.x = 0, u = +X, ox = 0, k = 1 -> exactly [x + a, o.y + v.y b, o.z + v.z b] as before
  const P = (f, x, a, b) => { const A = f.k === 1 ? x - f.ox + a : (x - f.ox + a) * f.k, B = f.k === 1 ? b : b * f.k; return [f.o[0] + f.u[0] * A + f.v[0] * B, f.o[1] + f.u[1] * A + f.v[1] * B, f.o[2] + f.u[2] * A + f.v[2] * B] };
  const quad = (f, x, a0, b0, a1, b1, c0, c1) => { const i = [V(P(f, x, a0, b0), c0), V(P(f, x, a1, b0), c0), V(P(f, x, a1, b1), c1), V(P(f, x, a0, b1), c1)]; idx.push(i[0], i[2], i[1], i[0], i[3], i[2]) };
  const H = frame(hy, hz, ht, hd), S = sf ? frameN(sf[0], sf[1], .02, sf[2]) : frame(sy, sz, st, sd);
  // cluster backing (dark blue) + two dials: bright ring, dim face, orange needle
  quad(H, hx, -.125, -.027, .125, .027, [.02, .04, .07], [.03, .06, .1]);
  const N = 16, ring = [.55, .82, 1], face = [.05, .1, .17], ndl = [1, .42, .08];
  for (const [dx, ang] of [[.058, .9], [-.058, -.4]]) { const cx = hx + dx, R = .024, r = .019;
    const ctr = V(P(H, cx, 0, 0), face.map(q => q * 1.6)), o = [], ii = [];
    for (let k = 0; k <= N; k++) { const t = k / N * Math.PI * 2; o.push(V(P(H, cx, Math.cos(t) * R, Math.sin(t) * R), ring)); ii.push(V(P(H, cx, Math.cos(t) * r, Math.sin(t) * r), ring.map(q => q * .55))) }
    const fc = []; for (let k = 0; k <= N; k++) { const t = k / N * Math.PI * 2; fc.push(V(P(H, cx, Math.cos(t) * r, Math.sin(t) * r), face)) }
    for (let k = 0; k < N; k++) { idx.push(o[k], ii[k], o[k + 1], o[k + 1], ii[k], ii[k + 1]); idx.push(ctr, fc[k + 1], fc[k]) }
    // needle: thin quad from the centre out at angle ang (slightly in front of the face)
    const ca = Math.cos(ang), sa = Math.sin(ang), w = .0025, L = .017, f2 = lift(H, .0015);
    const q = [[-sa * w, ca * w], [sa * w, -ca * w], [ca * L + sa * w, sa * L - ca * w], [ca * L - sa * w, sa * L + ca * w]].map(([a, b]) => V(P(f2, cx, a, b), ndl)); idx.push(q[0], q[2], q[1], q[0], q[3], q[2]) }
  // small warm strip between the dials (trip / gear readout)
  quad(H, hx, -.016, -.01, .016, .01, [.9, .62, .25], [.9, .62, .25]);
  // centre screen: bezel + gradient map-like display (teal bottom -> blue top) + a lighter route line
  quad(S, .02, -.1, -.042, .1, .042, [.01, .012, .016], [.01, .012, .016]);
  const S2 = lift(S, .0015);
  quad(S2, .02, -.09, -.034, .09, .034, [.04, .2, .24], [.07, .16, .4]);
  quad(lift(S2, .0015), .02, -.004, -.03, .003, .016, [.7, .75, .45], [.7, .75, .45]); quad(lift(S2, .0015), .02, -.05, -.026, -.02, -.016, [.7, .45, .2], [.7, .45, .2]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(idx);
  g.computeBoundingBox(); g.computeBoundingSphere(); return g }
function geo(t) { let g = GEO.get(t); if (!g) { g = build(t); GEO.set(t, g) } return g }
// every frame: cur = the car being driven (or null), night = 0..1
export function heroDash(cur, night) {
  const want = DASH.on && cur && T[cur.type] && HQ[cur.type] && cur.mesh.userData.kit && night > DASH.min ? cur : null;
  let m = DASH.mesh;
  if (!want) { if (m && m.visible) m.visible = false; return }
  if (!m) { m = DASH.mesh = new THREE.Mesh(geo(want.type), new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })); m.name = 'hero-dash'; m.castShadow = m.receiveShadow = false; m.frustumCulled = false }
  if (DASH.car !== want || !m.parent) { const node = want.mesh.getObjectByName('car_' + want.type); if (!node) { m.visible = false; return }
    m.geometry = geo(want.type); node.add(m); DASH.car = want }
  m.visible = true; m.material.color.setScalar(.45 + .55 * Math.min(1, night)) }
