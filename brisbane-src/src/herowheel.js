// v184 hero wheels: the car the player is driving gets close-up wheels instead of the 14–18-sided traffic ones
// (traffic budget ≤6k tris per car). Built at runtime from the HQ wheel's own size and colours, baked into the wheel
// node's local (quantized) frame and swapped in as its geometry — same node, same 'wheel' material, same draw call:
// 40-sided tyre with a rounded sidewall, shoulder and 3 tread grooves; deep rim lip + dark barrel; 3D tapered spokes
// (concave face, side walls) with no closed back dish, so a brake disc (vented hat, two-tone face) and a caliper show
// through the spokes. The disc + caliper are a separate non-spinning mesh on the wheel's parent (front ones follow the
// steering yaw in Vehicle.place / placeAt via userData.bk). Only the sedan / van generator bodies (HERO_T); the CarConcept
// hero and the box truck keep their own wheels. HERO.on = false -> off. ~+1.5k tris per wheel, +3 calls, player car only.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
// v187: the two rear brakes (they never steer) are one merged mesh (-1 call per hero car, HERO.mergeRear = false -> off);
// heroBrakeVis() hides the brake meshes of hero cars nobody is driving once the camera is > HERO.far m away (-3 calls each).
// v188: beyond HERO.far the left hero car's wheels also go back to the traffic wheel geometry (~-6k tris + shadow pass each,
// same calls; the far wheels-lod beyond 62 m was always built from the traffic wheels). HERO.swapW = false -> keep hero wheels.
export const HERO = { on: true, n: 0, mergeRear: true, far: 25, swapW: true, cars: new Set() };
const HERO_T = { hatch: [5, 2, 1], sedan: [5, 1, 0], taxi: [5, 1, 0], police: [5, 1, 0], sport: [7, 1, 1], suv: [6, 1, 0], lux: [5, 2, 1], ute: [6, 1, 0], van: [6, 1, 0], ambulance: [6, 1, 0] }; // [spokes, split, red caliper]
const S = 32, CACHE = new Map();
let BMAT = null; const bmat = () => BMAT || (BMAT = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: .55, roughness: .42, name: 'brake' }));
function builder() { const p = [], c = [], idx = []; return { p, c, idx, v(x, y, z, col) { p.push(x, y, z); c.push(col[0], col[1], col[2]); return p.length / 3 - 1 }, t(a, b, d) { idx.push(a, b, d) } } }
// revolve a [r, x] profile round X; flip = winding so normals face outward for sg = +1
function revolve(m, prof, col, sg) { const base = m.p.length / 3, n = prof.length;
  for (let a = 0; a <= S; a++) { const t = a / S * Math.PI * 2, cy = Math.cos(t), sz = Math.sin(t); for (let k = 0; k < n; k++) { const [r, x] = prof[k]; m.v(x * sg, r * cy, r * sz, Array.isArray(col[0]) ? col[k] : col) } }
  for (let a = 0; a < S; a++) for (let k = 0; k < n - 1; k++) { const i = base + a * n + k, j = i + n; if (sg > 0) { m.t(i, j, i + 1); m.t(i + 1, j, j + 1) } else { m.t(i, i + 1, j); m.t(i + 1, j + 1, j) } } }
function quad(m, A, B, C, D, col) { const i = [A, B, C, D].map(q => m.v(q[0], q[1], q[2], col)); m.t(i[0], i[1], i[2]); m.t(i[0], i[2], i[3]) }
function finish(m) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(m.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(m.c, 3)); g.setIndex(m.idx); g.computeVertexNormals(); return g }
// make face winding consistent with an outward direction (cheap: check one triangle normal vs dir)
function face(m, P, dir, col) { const ids = P.map(q => m.v(q[0], q[1], q[2], col)); const a = new THREE.Vector3(...P[0]), b = new THREE.Vector3(...P[1]), d = new THREE.Vector3(...P[2]); const nrm = b.sub(a).cross(d.sub(a)); const ok = nrm.dot(new THREE.Vector3(...dir)) >= 0; for (let k = 1; k < ids.length - 1; k++) ok ? m.t(ids[0], ids[k], ids[k + 1]) : m.t(ids[0], ids[k + 1], ids[k]) }
function wheelGeo(R, W, sg, cols, spec) { const m = builder(), [NS, split] = spec, { tire, rim, dark } = cols;
  const T = (r, x) => [r * R, x * W];
  // tyre: inner bead -> inner sidewall -> shoulder -> tread with 3 grooves -> outer shoulder -> outer sidewall -> bead
  const tw = [[.66, -.9], [.82, -1], [.94, -.92], [.99, -.76], [1, -.6], [1, -.3], [.975, -.28], [.975, -.16], [1, -.14], [1, .14], [.975, .16], [.975, .28], [1, .3], [1, .6], [.99, .76], [.955, .9], [.88, .99], [.76, 1], [.66, .9]];
  const tc = tw.map(([r]) => r > .97 && r < .99 ? tire.map(v => v * .55) : r < .8 ? tire.map(v => v * 1.25) : tire);
  revolve(m, tw.map(([r, x]) => T(r, x)), tc, sg);
  // rim: outer lip (bright) then barrel back into the wheel (dark)
  revolve(m, [T(.66, .9), T(.69, .92), T(.65, .8), T(.635, .7)], rim, sg);
  revolve(m, [T(.635, .7), T(.62, -.75), T(.66, -.9)], dark, sg);
  // hub: shallow cap with a raised centre
  const hx = .5; revolve(m, [T(.2, hx - .02), T(.17, hx + .08), T(.07, hx + .12), T(0, hx + .13)], rim, sg);
  revolve(m, [T(.2, hx - .2), T(.2, hx - .02)], dark, sg);
  // lug nuts (5 little blocks on the cap)
  for (let k = 0; k < 5; k++) { const t = k / 5 * Math.PI * 2 + .3, r = .145 * R, s = .022 * R, x0 = (hx + .07) * W * sg, x1 = (hx + .16) * W * sg;
    const P = (dr, dt, x) => { const rr = r + dr, tt = t + dt / r; return [x, rr * Math.cos(tt), rr * Math.sin(tt)] };
    face(m, [P(-s, -s, x1), P(s, -s, x1), P(s, s, x1), P(-s, s, x1)], [sg, 0, 0], dark.map(v => v * 2));
    for (const [a, b] of [[[-s, -s], [s, -s]], [[s, -s], [s, s]], [[s, s], [-s, s]], [[-s, s], [-s, -s]]]) { const mid = P((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0); const cen = P(0, 0, 0); face(m, [P(a[0], a[1], x0), P(b[0], b[1], x0), P(b[0], b[1], x1), P(a[0], a[1], x1)], [0, mid[1] - cen[1], mid[2] - cen[2]], dark.map(v => v * 2)) } }
  // spokes: tapered 3D prisms, face concave (hub face further out than the rim end), back open
  const SPOKE = [[.19, .11, hx + .02], [.42, .085, hx + .17], [.64, .075, .74]]; // [r/R, half width/R, face x/W]
  const DEP = .26;
  for (let k = 0; k < NS; k++) for (let s = 0; s < split; s++) { const t0 = k / NS * Math.PI * 2 + (split > 1 ? (s - .5) * .2 : 0), wk = split > 1 ? .5 : 1;
    const pt = (r, hw, x) => { const t = t0 + hw * wk / r; return [x * W * sg, r * R * Math.cos(t), r * R * Math.sin(t)] };
    for (let q = 0; q < SPOKE.length - 1; q++) { const [r0, w0, x0] = SPOKE[q], [r1, w1, x1] = SPOKE[q + 1];
      const A = pt(r0, -w0, x0), B = pt(r0, w0, x0), C = pt(r1, w1, x1), D = pt(r1, -w1, x1);
      face(m, [A, B, C, D], [sg, 0, 0], rim);
      const Ab = pt(r0, -w0, x0 - DEP), Bb = pt(r0, w0, x0 - DEP), Cb = pt(r1, w1, x1 - DEP), Db = pt(r1, -w1, x1 - DEP);
      const sideN = sgn => [0, -Math.sin(t0) * sgn, Math.cos(t0) * sgn];
      face(m, [B, C, Cb, Bb], sideN(1), rim.map(v => v * .72)); face(m, [A, D, Db, Ab], sideN(-1), rim.map(v => v * .72)) } }
  return finish(m) }
function brakeGeo(R, W, sg, red) { const m = builder(), disc = [.34, .34, .36], hat = [.16, .16, .17], cal = red ? [.5, .025, .02] : [.09, .09, .1];
  const D = (r, x) => [r * R, x * W];
  revolve(m, [D(.25, .3), D(.25, .38), D(.57, .38), D(.57, -.12), D(.25, -.12)], [hat, hat, disc, disc, hat], sg);
  revolve(m, [D(.0, .42), D(.2, .42), D(.25, .38)], hat, sg);
  // caliper: curved block over the rear-top of the disc, straddling it (outboard face behind the spokes)
  const t0 = -.55, t1 = .25, r0 = .46 * R, r1 = .64 * R, x0 = -.2 * W * sg, x1 = .45 * W * sg, N = 5, ids = [];
  for (let i = 0; i <= N; i++) { const t = -Math.PI / 2 + t0 + (t1 - t0) * i / N + Math.PI / 2, cy = Math.cos(t), sz = Math.sin(t); ids.push([[x1, r0 * cy, r0 * sz], [x1, r1 * cy, r1 * sz], [x0, r1 * cy, r1 * sz], [x0, r0 * cy, r0 * sz]]) }
  for (let i = 0; i < N; i++) { const a = ids[i], b = ids[i + 1], mid = (i + .5) / N, t = t0 + (t1 - t0) * mid, out = [0, Math.cos(t), Math.sin(t)];
    face(m, [a[0], a[1], b[1], b[0]], [sg, 0, 0], cal); face(m, [a[1], a[2], b[2], b[1]], out, cal.map(v => v * .8)); face(m, [a[3], a[0], b[0], b[3]], out.map(v => -v), cal.map(v => v * .6)) }
  for (const [e, s2] of [[ids[0], -1], [ids[N], 1]]) face(m, e, [0, -Math.sin(s2 > 0 ? t1 : t0) * s2, Math.cos(s2 > 0 ? t1 : t0) * s2], cal.map(v => v * .7));
  return finish(m) }
// sample tyre / rim colours from the traffic wheel (outermost-radius vertex = tyre; outermost-x vertex near the axis = cap)
function sample(g) { const P = g.attributes.position, C = g.attributes.color; if (!C) return null; let rT = -1, iT = 0, xR = -1e9, iR = 0, sx = 0;
  for (let i = 0; i < P.count; i++) sx += P.getX(i); const sg = sx >= 0 ? 1 : -1; let maxR = 0; for (let i = 0; i < P.count; i++) maxR = Math.max(maxR, Math.hypot(P.getY(i), P.getZ(i)));
  for (let i = 0; i < P.count; i++) { const r = Math.hypot(P.getY(i), P.getZ(i)), x = P.getX(i) * sg; if (r > rT) { rT = r; iT = i } if (r < maxR * .12 && x > xR) { xR = x; iR = i } }
  const col = i => [C.getX(i), C.getY(i), C.getZ(i)]; return { tire: col(iT), rim: col(iR) } }
export function heroWheels(v) { const ud = v.mesh.userData; if (!HERO.on || ud.hero || !ud.kit || !HERO_T[v.type] || !ud.wheels || ud.wheels.length !== 4) return; ud.hero = 1;
  try { const spec = HERO_T[v.type], bk = [], wg = [];
    for (const w of ud.wheels) { if (!w.isMesh || !w.geometry.attributes.position) continue; const g0 = w.geometry; if (!g0.boundingBox) g0.computeBoundingBox(); const bb = g0.boundingBox, s = w.scale.x;
      const c = bb.getCenter(new THREE.Vector3()), R = Math.max(bb.max.y - c.y, bb.max.z - c.z) * s, W = (bb.max.x - bb.min.x) / 2 * s;
      const col = sample(g0); if (!col) continue; const sg = w.position.x >= 0 ? 1 : -1;
      const key = v.type + sg + ':' + R.toFixed(4) + ':' + W.toFixed(4) + ':' + s + ':' + c.toArray().map(q => q.toFixed(5)).join(',');
      let hg = CACHE.get(key); if (!hg) { hg = wheelGeo(R, W, sg, { tire: col.tire, rim: col.rim, dark: col.rim.map(q => q * .2) }, spec); hg.scale(1 / s, 1 / s, 1 / s); hg.translate(c.x, c.y, c.z); hg.computeBoundingBox(); hg.computeBoundingSphere(); CACHE.set(key, hg) }
      w.geometry = hg; wg.push([w, g0, hg]);
      const bkey = 'b' + key; let bg = CACHE.get(bkey); if (!bg) { bg = brakeGeo(R, W, sg, spec[2]); CACHE.set(bkey, bg) }
      const b = new THREE.Mesh(bg, bmat()); b.name = 'hero-brake'; b.castShadow = false; b.position.copy(w.position).add(c.clone().multiplyScalar(s)); b.quaternion.identity(); w.parent.add(b); bk.push([b, w]) }
    const rear = bk.filter(([, w]) => !ud.front.includes(w));
    if (HERO.mergeRear && rear.length === 2 && rear[0][0].parent === rear[1][0].parent) { const gs = rear.map(([b]) => b.geometry.clone().translate(b.position.x, b.position.y, b.position.z)); const mk = rear.map(([b]) => b.geometry.uuid).join(); let mg = CACHE.get(mk); if (!mg) { mg = mergeGeometries(gs); mg.computeBoundingBox(); mg.computeBoundingSphere(); CACHE.set(mk, mg) } gs.forEach(g => g.dispose());
      const par = rear[0][0].parent; for (const [b] of rear) par.remove(b); const m = new THREE.Mesh(mg, bmat()); m.name = 'hero-brake'; m.castShadow = false; m.userData.rear = 1; par.add(m); bk.splice(0, bk.length, ...bk.filter(([, w]) => ud.front.includes(w)), [m, null]) }
    ud.wGeo = wg; ud.bkAll = bk.map(([b]) => b); ud.bk = bk.filter(([, w]) => w && ud.front.includes(w)); HERO.cars.add(v); HERO.n++ } catch (e) { console.warn('hero wheels', e) } }
// v187: brake discs are only seen up close; on hero cars the player has left, hide them beyond HERO.far (camera distance)
export function heroBrakeVis(cur, cam) { const f2 = HERO.far * HERO.far; if (cur && cur.mesh.userData.bkAll && !HERO.cars.has(cur)) HERO.cars.add(cur); for (const v of HERO.cars) { const ud = v.mesh.userData; if (!ud.bkAll || !v.mesh.parent) { if (!v.mesh.parent) HERO.cars.delete(v); continue }
  const p = v.mesh.position, d2 = (p.x - cam.x) ** 2 + (p.y - cam.y) ** 2 + (p.z - cam.z) ** 2, vis = v === cur || d2 < f2; if (ud.bkVis !== vis) { ud.bkVis = vis; for (const b of ud.bkAll) b.visible = vis; if (ud.wGeo) for (const [w, lo, hi] of ud.wGeo) w.geometry = vis || !HERO.swapW ? hi : lo } } }
HERO.vis = heroBrakeVis;
