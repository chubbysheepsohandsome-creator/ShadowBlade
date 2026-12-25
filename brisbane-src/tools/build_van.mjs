// Builds assets/car_van.glb: an ORIGINAL procedural high-roof panel van (no third-party model, licence = this project).
// One lofted shell (short sloped bonnet, raked windscreen, high flat roof, vertical rear doors) with real wheel arches,
// black lower cladding + rubbing strip, cab door windows, ray-projected details (headlamps, grille, bumpers, vertical
// tail lamps, rear-door windows, sliding-door shut lines + rail, plates, third brake light), big mirrors, wipers,
// and 6-spoke steel-look wheels as 4 separate spinning nodes.
// Materials: paint (recoloured by Vehicle paint), glass (vertex-coloured glass/trim/lamps), wheel (vertex-coloured).
// usage: node tools/build_van.mjs assets/car_van.glb [van]   |   node tools/build_van.mjs assets/car_ambulance.glb ambulance
import { Document, NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { prune, dedup, meshopt, quantize } from '@gltf-transform/functions';
import { MeshoptEncoder } from 'meshoptimizer';
import fs from 'fs';
await MeshoptEncoder.ready;
const out = process.argv[2] || 'assets/car_van.glb', VAR = process.argv[3] || 'van';

// ---------- dimensions (metres, +Z = front, +X = left) ----------
const [ZF, ZR, WF, WR, HUB, TR, RA, TRACK] = [2.8, -2.8, 1.83, -1.62, .36, .36, .44, .855];
const HWB = 1.0; // half body width
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
const sstep = (a, b, t) => { t = clamp((t - a) / (b - a), 0, 1); return t * t * (3 - 2 * t) };
function spline(knots) { // Catmull-Rom (non-uniform) through ascending [x,y] knots
  const K = knots.slice().sort((a, b) => a[0] - b[0]);
  const m = K.map((k, i) => { const a = K[Math.max(0, i - 1)], b = K[Math.min(K.length - 1, i + 1)]; return (b[1] - a[1]) / (b[0] - a[0]) });
  return x => { if (x <= K[0][0]) return K[0][1]; if (x >= K[K.length - 1][0]) return K[K.length - 1][1];
    let i = 0; while (x > K[i + 1][0]) i++; const h = K[i + 1][0] - K[i][0], t = (x - K[i][0]) / h, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * K[i][1] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * K[i + 1][1] + (t3 - t2) * h * m[i + 1] };
}
// side-view top line: bonnet nose -> bonnet -> windscreen (straight rake) -> high roof -> rear doors
const WS1 = 2.12, WS0 = 1.26; // windscreen base / top (z)
const topS = spline([[-2.8, 2.17], [-2.74, 2.23], [-2.6, 2.255], [-1.5, 2.265], [.6, 2.265], [1.0, 2.24], [1.18, 2.17]]);
const bonnet = spline([[2.12, 1.24], [2.4, 1.19], [2.62, 1.13], [2.74, 1.07], [2.8, .99]]);
function top(z) { if (z >= WS1) return bonnet(z); if (z <= 1.18) return topS(z);
  const a = lerp(1.24, 2.17, (WS1 - z) / (WS1 - 1.18)); return a }
function hw(z) { const b = HWB - .012 * (z / 2.8) ** 2; let r = .36, c = ZF - r; if (z > c) return b - r + Math.sqrt(Math.max(0, r * r - (z - c) ** 2));
  r = .07; c = ZR + r; if (z < c) return b - r + Math.sqrt(Math.max(0, r * r - (z - c) ** 2)); return b }
function yb(z) { let y = .33 + .06 * sstep(2.5, 2.8, z) + .04 * sstep(-2.45, -2.8, z);
  for (const w of [WF, WR]) { const d = z - w; if (Math.abs(d) < RA) y = Math.max(y, HUB + Math.sqrt(RA * RA - d * d)) } return y }
const X = (z, y) => hw(z) - .018 * (1 - sstep(.3, .75, y)) - .085 * sstep(1.1, 2.25, y) ** 1.3; // sill tuck + tumblehome

// ---------- mesh helpers ----------
const COL = { paint: [1, 1, 1], glass: [.045, .06, .075], black: [.018, .018, .02], dgrey: [.06, .062, .066], chrome: [.72, .73, .75], head: [.86, .87, .84], tail: [.32, .005, .01], tailhi: [.95, .08, .06],
  ared: [.72, .015, .02], ayel: [.95, .78, .03], lensr: [.9, .05, .05], lensb: [.05, .2, .9], lensw: [.92, .92, .9],
  amber: [.95, .45, .05], plate: [.86, .86, .82], grille: [.01, .01, .012], tire: [.045, .045, .048], dish: [.13, .135, .14], rim: [.5, .51, .53], hub: [.22, .225, .23], rev: [.8, .8, .78] };
class Mesh { constructor() { this.p = []; this.n = []; this.c = []; this.i = [] }
  v(p, n, c) { this.p.push(...p); this.n.push(...n); this.c.push(...c); return this.p.length / 3 - 1 }
  tris() { return this.i.length / 3 } }
const M = { paint: new Mesh(), glass: new Mesh(), wheel: new Mesh(), win: new Mesh() };
// v158 CABIN (van + ambulance): cab door windows and windscreen go into a see-through tinted 'window' primitive (alpha blend,
// same material as the sedan-generator cars), the opaque cab shell above the belt gets a dark inner liner (so you cannot see
// out through the roof / pillars from inside), and a low-poly cab sits under the glass: dark deck at the belt, bulkhead
// behind the seats, stepped dashboard + instrument hood, right-hand-drive steering wheel (flatter, van-style), two seats + headrests.
Object.assign(COL, { cab: [.028, .028, .032], seat: [.05, .048, .05], lin: [.09, .088, .085], dash: [.02, .02, .022] });
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], norm = a => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l] };
const add3 = (a, b, s = 1) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];
const RAY = [];
function loft(G, faceMat, interior, ray, towards = false, liner = null) {
  const I = G.length, K = G[0].length, N = G.map(r => r.map(() => [0, 0, 0])); const quads = [];
  for (let i = 0; i < I - 1; i++) for (let k = 0; k < K - 1; k++) {
    const q = [[i, k], [i + 1, k], [i + 1, k + 1], [i, k + 1]]; const P = q.map(([a, b]) => G[a][b]);
    let fn = add3(cross(sub(P[1], P[0]), sub(P[2], P[0])), cross(sub(P[2], P[0]), sub(P[3], P[0])));
    const cen = P.reduce((s, p) => add3(s, p, .25), [0, 0, 0]); let flip = dot(fn, sub(cen, interior(cen))) < 0; if (towards) flip = !flip;
    if (flip) { q.reverse(); fn = fn.map(v => -v) } if (Math.hypot(...fn) < 1e-10) continue;
    quads.push({ q, i, k, fn });
  }
  // smooth normals, but keep creases between different materials/colours (window edges, cladding) sharp
  const key = (i, k) => { const m = faceMat(i, k); return m ? m.join() : '' };
  const acc = new Map(); for (const { q, i, k, fn } of quads) { const mk = key(i, k); for (const [a, b] of q) { const id = a + ',' + b + '|' + (mk.startsWith('glass,glass') ? 'g' : 'b'); acc.set(id, add3(acc.get(id) || [0, 0, 0], fn)) } }
  for (const { q, i, k } of quads) { const mk = faceMat(i, k); if (!mk) continue; const [mat, ck] = mk; const pane = liner && mat === 'glass' && ck === 'glass'; const m = pane ? M.win : M[mat]; const tag = (mk.join()).startsWith('glass,glass') ? 'g' : 'b';
    const ids = q.map(([a, b]) => m.v(G[a][b], norm(acc.get(a + ',' + b + '|' + tag)), COL[ck]));
    m.i.push(ids[0], ids[1], ids[2], ids[0], ids[2], ids[3]);
    if (liner && !pane && liner(i, k)) { const L = M.glass, li = q.map(([a, b]) => { const n = norm(acc.get(a + ',' + b + '|' + tag)); return L.v(add3(G[a][b], n, -.012), n.map(v => -v), COL.lin) }); L.i.push(li[0], li[2], li[1], li[0], li[3], li[2]) }
    if (ray) for (const t of [[0, 1, 2], [0, 2, 3]]) RAY.push({ p: t.map(j => G[q[j][0]][q[j][1]]), n: t.map(j => norm(acc.get(q[j][0] + ',' + q[j][1] + '|' + tag))) }) }
}
function cap(ring, mat, ck, nrm, ray) { const m = M[mat]; const c = ring.reduce((s, p) => add3(s, p, 1 / ring.length), [0, 0, 0]);
  const ci = m.v(c, nrm, COL[ck]); const ids = ring.map(p => m.v(p, nrm, COL[ck]));
  for (let j = 0; j < ring.length; j++) { const j1 = (j + 1) % ring.length, a = ids[j], b = ids[j1]; const fn = cross(sub(ring[j], c), sub(ring[j1], c)); if (Math.hypot(...fn) < 1e-12) continue;
    if (dot(fn, nrm) > 0) m.i.push(ci, a, b); else m.i.push(ci, b, a);
    if (ray) RAY.push({ p: [c, ring[j], ring[j1]], n: [nrm, nrm, nrm] }) } }

// ---------- shell ----------
const zs = []; for (let z = ZR; z <= ZF + 1e-6; z += .2) zs.push(+z.toFixed(4));
for (let z = 1.1; z <= ZF; z += .1) zs.push(+z.toFixed(4)); // finer over the cab / windscreen / bonnet
for (const w of [WF, WR]) for (const d of [-RA, -RA * .82, -RA * .5, 0, RA * .5, RA * .82, RA]) zs.push(w + d);
for (const z of [ZF - .015, ZF - .05, ZR + .015, ZR + .04, WS1, WS0, 1.18, .74, .7, 2.7, 2.62]) zs.push(z);
zs.sort((a, b) => a - b); for (let i = zs.length - 1; i > 0; i--) if (zs[i] - zs[i - 1] < .014) zs.splice(i, 1); zs[0] = ZR; zs[zs.length - 1] = ZF;
const LEV = [.56, .64, 1.0, 1.2, 1.82, 1.875];
function half(z) { const b = yb(z), t = top(z), r = Math.min(.11, (t - b) * .14), P = [[X(z, b) - .045, b - .005]]; let prev = b;
  for (const L of LEV) { const y = Math.max(prev, clamp(L, b, t - r)); P.push([X(z, y), y]); prev = y }
  const ys = t - r * .3; P.push([X(z, ys) - r * .38, ys]); const xe = X(z, t) - r; P.push([xe, t]);
  for (const s of [.62, .3, 0]) P.push([xe * s, t + .03 * (1 - s * s)]);
  return P }
const fullSec = (h, z) => [...h.map(([x, y]) => [x, y, z]), ...h.slice(0, -1).reverse().map(([x, y]) => [-x, y, z])];
const LG = zs.map(z => fullSec(half(z), z)); const KH = half(0).length - 1;
const BP = .72; // B-pillar (rear edge of the cab door window)
function shellMat(i, k) { const z = (zs[i] + zs[i + 1]) / 2, j = k < KH ? k : 2 * KH - 1 - k; const ws = z < WS1 && z > WS0 + .02;
  // j: 0 cladding (b..LEV0), 1 rubbing strip, 2-3 lower body, 4 window band, 5 above window, 6 to shoulder, 7 shoulder->roof edge, 8+ roof
  if (j === 0) return ['glass', 'black'];
  if (j === 1) return ['glass', 'dgrey'];
  if (j === 4) { if (z > BP + .05 && z < WS1 - .03) return ['glass', 'glass']; if (z > BP && z < WS1 + .05) return ['glass', 'black']; return ['paint', 'paint'] }
  if (j === 5 && z > BP && z < WS1) return ['glass', 'black'];
  if (j === 6 && ws && top(z) < 1.98) return ['glass', 'black'];
  if (j === 7 && ws) return ['glass', 'black'];                  // A-pillar
  if (j >= 8 && ws) return ['glass', 'glass'];                   // windscreen
  return ['paint', 'paint'] }
loft(LG, shellMat, p => [0, 1.2, clamp(p[2], -2.2, 2.2)], true, false, (i, k) => { const z = (zs[i] + zs[i + 1]) / 2, j = k < KH ? k : 2 * KH - 1 - k; return j >= 4 && z > BP - .01 && z < WS1 + .02 });
cap(LG[LG.length - 1], 'paint', 'paint', [0, 0, 1], true); cap(LG[0], 'paint', 'paint', [0, 0, -1], true);

// ---------- ray-projected details ----------
function hit(o, d) { let best = null;
  for (const t of RAY) { const [a, b, c] = t.p; const e1 = sub(b, a), e2 = sub(c, a), pv = cross(d, e2), det = dot(e1, pv); if (Math.abs(det) < 1e-12) continue;
    const inv = 1 / det, tv = sub(o, a), u = dot(tv, pv) * inv; if (u < 0 || u > 1) continue; const qv = cross(tv, e1), v = dot(d, qv) * inv; if (v < 0 || u + v > 1) continue;
    const s = dot(e2, qv) * inv; if (s > 0 && (!best || s < best.s)) best = { s, p: add3(o, d, s), n: norm([0, 1, 2].map(q => t.n[0][q] * (1 - u - v) + t.n[1][q] * u + t.n[2][q] * v)) } }
  return best }
function decal(view, u0, u1, v0, v1, nu, nv, ck, off = .004, shape = (u, v) => [u, v], both = true) {
  const sides = Array.isArray(both) ? both : both ? [1, -1] : [1];
  for (const sg of sides) { const g = [];
    for (let a = 0; a <= nu; a++) { const row = []; for (let b = 0; b <= nv; b++) {
      let [u, v] = shape(lerp(u0, u1, a / nu), lerp(v0, v1, b / nv));
      let o, d; if (view === 'front') { o = [u * sg, v, ZF + 1]; d = [0, 0, -1] } else if (view === 'rear') { o = [u * sg, v, ZR - 1]; d = [0, 0, 1] } else { o = [2 * sg, v, u]; d = [-sg, 0, 0] }
      const h = hit(o, d); row.push(h ? { p: add3(h.p, h.n, off), n: h.n } : null) } g.push(row) }
    const m = M.glass;
    for (let a = 0; a < nu; a++) for (let b = 0; b < nv; b++) { const q = [g[a][b], g[a + 1][b], g[a + 1][b + 1], g[a][b + 1]]; if (q.some(x => !x)) continue;
      const ids = q.map(x => m.v(x.p, x.n, COL[ck])); const fn = cross(sub(q[1].p, q[0].p), sub(q[2].p, q[0].p));
      if (dot(fn, q[0].n) > 0) m.i.push(ids[0], ids[1], ids[2], ids[0], ids[2], ids[3]); else m.i.push(ids[0], ids[2], ids[1], ids[0], ids[3], ids[2]) } }
}
function box(c, s, ck, mat) { const m = M[mat]; const [x, y, z] = c, [a, b, d] = s;
  const f = [[[1, 0, 0], [[a, -b, -d], [a, b, -d], [a, b, d], [a, -b, d]]], [[-1, 0, 0], [[-a, -b, d], [-a, b, d], [-a, b, -d], [-a, -b, -d]]], [[0, 1, 0], [[-a, b, -d], [-a, b, d], [a, b, d], [a, b, -d]]],
    [[0, -1, 0], [[-a, -b, d], [-a, -b, -d], [a, -b, -d], [a, -b, d]]], [[0, 0, 1], [[a, -b, d], [a, b, d], [-a, b, d], [-a, -b, d]]], [[0, 0, -1], [[-a, -b, -d], [-a, b, -d], [a, b, -d], [a, -b, -d]]]];
  for (const [n, q] of f) { const ids = q.map(p => m.v([x + p[0], y + p[1], z + p[2]], n, COL[ck])); m.i.push(ids[0], ids[2], ids[1], ids[0], ids[3], ids[2]) } }

// front: black bumper with fog pods + plate, big black grille with a chrome bar, tall headlamps wrapping the corners
decal('front', -.98, .98, .37, .6, 10, 1, 'black', .004, (u, v) => [u, v], false);
decal('front', .62, .8, .42, .5, 2, 1, 'head', .008); decal('front', .58, .84, .4, .52, 2, 1, 'grille', .006);
decal('front', -.26, .26, .44, .55, 3, 1, 'plate', .009, (u, v) => [u, v], false);
decal('front', -.5, .5, .66, .93, 6, 2, 'grille', .006, (u, v) => [u * (1 - (v - .66) * .12), v], false);
decal('front', -.5, .5, .79, .82, 6, 1, 'chrome', .009, (u, v) => [u * (1 - (v - .66) * .12), v], false);
decal('front', .55, .97, .7, 1.02, 6, 2, 'black', .004, (u, v) => [u, v + (u - .55) * .1]);
decal('front', .58, .9, .73, .99, 5, 2, 'head', .007, (u, v) => [u, v + (u - .55) * .1]);
decal('front', .9, .97, .73, .99, 1, 2, 'amber', .007, (u, v) => [u, v + (u - .55) * .1]);
decal('front', .6, .88, .735, .755, 4, 1, 'signw' in COL ? 'signw' : 'rev', .011, (u, v) => [u, v + (u - .55) * .1]); // DRL strip
// rear: black step bumper, vertical tail lamps in the D-pillars, rear-door windows, centre split, plate, third brake light
decal('rear', -.98, .98, .33, .58, 10, 1, 'black', .004, (u, v) => [u, v], false);
decal('rear', -.18, .18, .52, .56, 2, 1, 'dgrey', .008, (u, v) => [u, v], false);
decal('rear', .8, .985, .72, 1.5, 1, 5, 'black', .004);
decal('rear', .82, .975, .74, 1.48, 1, 5, 'tail', .007);
decal('rear', .83, .97, 1.2, 1.34, 1, 1, 'tailhi', .009); decal('rear', .83, .97, .96, 1.06, 1, 1, 'rev', .009); decal('rear', .83, .97, .8, .9, 1, 1, 'amber', .009);
for (const s of [1, -1]) decal('rear', .07 * s, .74 * s, 1.36, 1.98, 4, 2, 'black', .004, (u, v) => [u, v], false);
for (const s of [1, -1]) decal('rear', .1 * s, .71 * s, 1.39, 1.95, 4, 2, 'glass', .007, (u, v) => [u, v], false);
decal('rear', -.008, .008, .58, 2.12, 1, 8, 'black', .006, (u, v) => [u, v], false);
decal('rear', -.24, .24, .62, .74, 3, 1, 'plate', .006, (u, v) => [u, v], false);
decal('rear', -.22, .22, 2.13, 2.17, 3, 1, 'tailhi', .008, (u, v) => [u, v], false);
decal('rear', .12, .22, 1.08, 1.12, 1, 1, 'dgrey', .008, (u, v) => [u, v], false);   // handle
// side: cab door rear edge, sliding door edges + rail, front-wing indicator, handles, fuel flap
decal('side', BP - .008, BP + .008, .6, 2.0, 1, 7, 'black', .003);
decal('side', 2.07, 2.085, .62, 1.18, 1, 3, 'black', .003, (u, v) => [u + (v - .62) * .03, v]);  // front door leading edge
decal('side', -.92, -.906, .6, 2.0, 1, 7, 'black', .003);                                         // sliding door rear edge
decal('side', -2.6, -.92, 1.205, 1.225, 6, 1, 'black', .004);                                      // sliding-door rail
decal('side', -2.77, -2.755, .6, 2.1, 1, 7, 'black', .003);                                        // rear door hinge line
decal('side', 2.2, 2.3, .74, .77, 1, 1, 'amber', .005);
for (const z of [.95, .55]) decal('side', z - .075, z + .075, 1.06, 1.09, 2, 1, 'dgrey', .006);
decal('side', -1.25, -1.05, .98, 1.12, 1, 1, 'dgrey', .004, (u, v) => [u, v], [-1]);
// big van mirrors on the A-pillars, wipers
for (const s of [1, -1]) { box([s * 1.04, 1.42, 1.99], [.06, .02, .03], 'black', 'glass'); box([s * 1.14, 1.5, 1.98], [.05, .16, .06], 'black', 'glass'); box([s * 1.14, 1.5, 1.918], [.044, .15, .003], 'glass', 'glass') }
for (const s of [1, -.1]) { const zb = WS1 - .07; box([s * .28 + (s < 0 ? -.2 : 0), top(zb) + .02, zb], [.3, .008, .012], 'black', 'glass') }
// underside + arch liners (stop see-through under the van)
box([0, .45, -.15], [.8, .1, 2.5], 'black', 'glass');
for (const w of [WF, WR]) { const G = []; for (let a = 0; a <= 12; a++) { const t = lerp(-.25, Math.PI + .25, a / 12); const row = [];
  for (const x of [-.95, .95]) row.push([x, HUB + Math.sin(t) * (RA - .01), w + Math.cos(t) * (RA - .01)]); G.push(row) }
  loft(G, () => ['glass', 'black'], p => [p[0], HUB, w], false, true) }

// ---------- cab interior (v158) ----------
function obox(c, e, h, ck, skip = [5]) { const m = M.glass; const F = [[0, 1], [0, -1], [2, 1], [2, -1], [1, 1], [1, -1]];
  F.forEach(([ax, sg], fi) => { if (skip.includes(fi)) return; const n = e[ax].map(v => v * sg), [u, w] = [0, 1, 2].filter(a => a !== ax);
    const P = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => add3(add3(add3(c, e[ax], sg * h[ax]), e[u], a * h[u]), e[w], b * h[w]));
    const ids = P.map(p => m.v(p, n, COL[ck])); const fn = cross(sub(P[1], P[0]), sub(P[2], P[0]));
    if (dot(fn, n) > 0) m.i.push(ids[0], ids[1], ids[2], ids[0], ids[2], ids[3]); else m.i.push(ids[0], ids[2], ids[1], ids[0], ids[3], ids[2]) }) }
const tiltX = a => [[1, 0, 0], [0, Math.cos(a), Math.sin(a)], [0, -Math.sin(a), Math.cos(a)]]; // a > 0 leans the top toward +Z
{ const m = M.glass, BY = 1.205;
  // deck at the belt line (window bottom), BP … windscreen base
  const ids = [BP + .015, .9, 1.2, 1.5, 1.8, 2.1].map(z => { const x = X(z, BY) - .03; return [m.v([x, BY, z], [0, 1, 0], COL.cab), m.v([-x, BY, z], [0, 1, 0], COL.cab)] });
  for (let i = 0; i < ids.length - 1; i++) { const [a, b] = ids[i], [c, d] = ids[i + 1]; m.i.push(a, b, c, b, d, c) }
  // bulkhead behind the seats (faces forward; the load space behind it is closed)
  // outline = the shell's own cross-section at zb above the belt (pulled in 4 mm), so no gap to the roof / walls shows the world behind
  const zb = BP + .015, H = half(zb).filter(([x, y]) => y > BY + .01).map(([x, y]) => [Math.max(0, x - .004), Math.min(y, top(zb) + .02)]), O = [[X(zb, BY) - .004, BY], ...H];
  const ring = [...O, ...O.slice(0, -1).reverse().map(([x, y]) => [-x, y])].map(([x, y]) => m.v([x, y, zb], [0, 0, 1], COL.cab)), c0 = m.v([0, BY, zb], [0, 0, 1], COL.cab);
  for (let j = 0; j < ring.length - 1; j++) m.i.push(c0, ring[j], ring[j + 1]);
  // dashboard: two stepped slabs under the windscreen + instrument hood on the driver's (right, -X) side
  obox([0, 1.25, 2.0], tiltX(0), [.88, .05, .1], 'dash', [0, 1, 5]); obox([0, 1.27, 1.84], tiltX(.3), [.88, .06, .08], 'dash', [0, 1, 5]);
  obox([-.5, 1.35, 1.86], tiltX(.4), [.17, .03, .06], 'dash');
  // steering wheel (RHD): 6-segment rim, flatter than a car's, + column
  { const cz = 1.66, cy = 1.47, cx = -.5, R = .19, tl = .85, ex = [1, 0, 0], ey = [0, Math.cos(tl), Math.sin(tl)], ez = [0, -Math.sin(tl), Math.cos(tl)];
    for (let k = 0; k < 6; k++) { const t = k / 6 * Math.PI * 2 + Math.PI / 6, r = [Math.cos(t), Math.sin(t)], tg = [-Math.sin(t), Math.cos(t)];
      const c = add3(add3([cx, cy, cz], ex, r[0] * R), ey, r[1] * R), a1 = add3(ex.map(v => v * tg[0]), ey, tg[1]), a2 = add3(ex.map(v => v * r[0]), ey, r[1]);
      obox(c, [norm(a1), norm(a2), ez], [R * .53, .016, .018], 'dash', [4, 5]) }
    obox([cx, cy - .03, cz + .1], [ex, ey, ez], [.03, .03, .1], 'dash', [4, 5]) }
  // driver seat + passenger seat: backs leaning back + headrests
  for (const sx of [-.5, .45]) { obox([sx, BY + .17, 1.02], tiltX(-.14), [.25, .18, .06], 'seat'); obox([sx, BY + .43, .99], tiltX(-.1), [.13, .07, .045], 'seat', [5]) }
}

// ---------- ambulance variant (generic look, no real service insignia): white body, red/yellow Battenburg checker along
// the sides and rear doors, red roof-line stripe, pixel 'AMBULANCE' on the sliding doors (reads correctly on both sides) and
// mirrored on the bonnet, roof light bar (red | white | blue), red rear corner beacons, roof air-con pod ----------
if (VAR === 'ambulance') {
  const F = { A: ['010', '101', '111', '101', '101'], M: ['10001', '11011', '10101', '10001', '10001'], B: ['110', '101', '110', '101', '110'], U: ['101', '101', '101', '101', '111'],
    L: ['100', '100', '100', '100', '111'], N: ['1001', '1101', '1011', '1001', '1001'], C: ['111', '100', '100', '100', '111'], E: ['111', '100', '110', '100', '111'] };
  const word = 'AMBULANCE'.split(''); const rects = []; let cols = 0;
  for (const ch of word) { const g = F[ch], open = {}; // horizontal runs per row, merged downwards when the same span continues
    for (let r = 0; r < 5; r++) { const row = g[r] + '0'; let st = -1; const now = {};
      for (let c = 0; c < row.length; c++) { if (row[c] === '1' && st < 0) st = c; if (row[c] !== '1' && st >= 0) { const k = st + ':' + c; if (open[k]) { open[k].r1 = r; now[k] = open[k] } else { const R = { c0: cols + st, c1: cols + c, r0: r, r1: r }; rects.push(R); now[k] = R } st = -1 } }
      for (const k in open) delete open[k]; Object.assign(open, now) }
    cols += g[0].length + 1 }
  cols -= 1;
  // side checker: 2 rows between the arches and behind the rear arch (cells skip the wheel openings)
  const y0 = .665, dy = .135;
  for (const [z0, z1, n] of [[WR + RA + .06, WF - RA - .06, 12], [ZR + .06, WR - RA - .06, 3]]) { const dz = (z1 - z0) / n;
    for (let r = 0; r < 2; r++) for (let c = 0; c < n; c++) decal('side', z0 + c * dz, z0 + (c + 1) * dz, y0 + r * dy, y0 + (r + 1) * dy, 1, 1, (r + c) % 2 ? 'ayel' : 'ared', .005) }
  decal('side', ZR + .05, BP - .03, 1.885, 1.95, 8, 1, 'ared', .005);                        // roof-line stripe on the box
  decal('side', 2.12, 2.6, .965, 1.0, 2, 1, 'ared', .005, (u, v) => [u, v - (u - 2.12) * .04]); // wing stripe
  const px = .04, zc = -.1, ly0 = 1.4, wid = cols * px;
  for (const sg of [1, -1]) for (const R of rects) { // left side reads towards -z, right side towards +z
    const a = -wid / 2 + R.c0 * px, b = -wid / 2 + R.c1 * px, u0 = sg > 0 ? zc - b : zc + a, u1 = sg > 0 ? zc - a : zc + b;
    decal('side', u0, u1, ly0 + (4 - R.r1) * px, ly0 + (5 - R.r0) * px, 1, 1, 'ared', .006, (u, v) => [u, v], [sg]) }
  // bonnet: mirror-image lettering (reads right in the mirror of the car ahead)
  const fp = .022, fw = cols * fp, fy = 1.045;
  for (const R of rects) decal('front', fw / 2 - R.c1 * fp, fw / 2 - R.c0 * fp, fy + (4 - R.r1) * fp, fy + (5 - R.r0) * fp, 1, 1, 'ared', .006, (u, v) => [u, v], false);
  // rear doors: 2-row checker below the windows
  for (const s of [1, -1]) for (let r = 0; r < 2; r++) for (let c = 0; c < 6; c++) {
    const u0 = .03 + c * .115, u1 = u0 + .115; decal('rear', u0 * s, u1 * s, .82 + r * .13, .95 + r * .13, 1, 1, (r + c) % 2 ? 'ayel' : 'ared', .006, (u, v) => [u, v], false) }
  // roof: light bar over the windscreen header, rear corner beacons, air-con pod
  const lz = .82, ly = topS(lz);
  box([0, ly + .012, lz], [.6, .012, .09], 'black', 'glass');
  box([.38, ly + .065, lz], [.24, .045, .12], 'lensr', 'glass');
  box([-.38, ly + .065, lz], [.24, .045, .12], 'lensb', 'glass');
  box([0, ly + .065, lz], [.13, .045, .12], 'lensw', 'glass');
  for (const s of [1, -1]) { box([s * .8, topS(-2.68) + .045, -2.68], [.09, .045, .06], 'lensr', 'glass'); box([s * .8, topS(-2.68) + .004, -2.68], [.1, .006, .07], 'black', 'glass') }
  const ay = topS(-1.2); box([0, ay + .07, -1.2], [.42, .07, .38], 'paint', 'paint'); box([0, ay + .141, -1.2], [.34, .002, .3], 'dgrey', 'glass');
}

// ---------- wheel (left: outer face +X): tyre, steel-look 6-spoke wheel, hub cap ----------
function wheel(sg) { const m = new Mesh(), S = 16, f = TR / .33;
  const ring = prof0 => ck => { const prof = prof0.map(([r, x]) => [r * f, x]);
    for (let s = 0; s < prof.length - 1; s++) { const [r0, x0] = prof[s], [r1, x1] = prof[s + 1]; const pn = norm([-(r1 - r0), x1 - x0]);
      const base = m.p.length / 3;
      for (let a = 0; a <= S; a++) { const t = a / S * Math.PI * 2, cy = Math.cos(t), sz = Math.sin(t);
        for (const [r, x] of [[r0, x0], [r1, x1]]) m.v([x * sg, r * cy, r * sz], [pn[0] * sg, pn[1] * cy, pn[1] * sz], COL[ck]) }
      for (let a = 0; a < S; a++) { const i = base + a * 2; const A = [i, i + 1, i + 3], B = [i, i + 3, i + 2];
        for (const T of [A, B]) { const P = T.map(j => m.p.slice(j * 3, j * 3 + 3)), Nn = m.n.slice(T[0] * 3, T[0] * 3 + 3);
          const fn = cross(sub(P[1], P[0]), sub(P[2], P[0])); if (dot(fn, Nn) >= 0) m.i.push(...T); else m.i.push(T[0], T[2], T[1]) } } } };
  ring([[.22, .115], [.29, .118], [.318, .105], [.33, .07], [.33, -.07], [.318, -.105], [.29, -.118], [.22, -.115]])('tire');
  ring([[.22, -.115], [0, -.06]])('dish');
  ring([[.232, .108], [.22, .115]])('rim'); ring([[.22, .1], [.2, .08], [.08, .055], [0, .056]])('dish');
  const NS = 6, SPK = [[.07 * f, .05, .075], [.19 * f, .045, .085]];
  for (let k = 0; k < NS; k++) { const t0 = k / NS * Math.PI * 2; const P = [];
    for (const [r, w, x] of SPK) for (const s of [-1, 1]) { const t = t0 + s * w / r * .9; P.push([x * sg, r * Math.cos(t), r * Math.sin(t)]) }
    const n = [sg, 0, 0], ids = P.map(p => m.v(p, n, COL.rim)); const fn = cross(sub(P[1], P[0]), sub(P[2], P[0]));
    if (dot(fn, n) > 0) m.i.push(ids[0], ids[1], ids[2], ids[1], ids[3], ids[2]); else m.i.push(ids[0], ids[2], ids[1], ids[1], ids[2], ids[3]) }
  ring([[.2, .088], [.19, .088]])('rim');
  ring([[.075, .086], [.06, .1], [0, .102]])('hub');
  return m }

// ---------- write glTF ----------
const doc = new Document(); const buf = doc.createBuffer();
const mat = { paint: doc.createMaterial('paint').setBaseColorFactor([.9, .91, .92, 1]).setMetallicFactor(.4).setRoughnessFactor(.35),
  glass: doc.createMaterial('glass').setBaseColorFactor([1, 1, 1, 1]).setMetallicFactor(.9).setRoughnessFactor(.1),
  ...(M.win.tris() ? { window: doc.createMaterial('window').setBaseColorFactor([.05, .065, .075, .68]).setAlphaMode('BLEND').setMetallicFactor(0).setRoughnessFactor(.04) } : {}),
  wheel: doc.createMaterial('wheel').setBaseColorFactor([1, 1, 1, 1]).setMetallicFactor(.3).setRoughnessFactor(.55) };
const prim = (m, mk, colours) => { const p = doc.createPrimitive().setMaterial(mat[mk])
  .setAttribute('POSITION', doc.createAccessor().setType('VEC3').setArray(new Float32Array(m.p)).setBuffer(buf))
  .setAttribute('NORMAL', doc.createAccessor().setType('VEC3').setArray(new Float32Array(m.n)).setBuffer(buf))
  .setIndices(doc.createAccessor().setType('SCALAR').setArray(new Uint32Array(m.i)).setBuffer(buf));
  if (colours) p.setAttribute('COLOR_0', doc.createAccessor().setType('VEC3').setArray(new Float32Array(m.c)).setBuffer(buf)); return p };
const top_ = doc.createNode('car_' + VAR);
const bodyMesh = doc.createMesh('body').addPrimitive(prim(M.paint, 'paint', false)).addPrimitive(prim(M.glass, 'glass', true));
if (M.win.tris()) bodyMesh.addPrimitive(prim(M.win, 'window', false));
top_.addChild(doc.createNode('body').setMesh(bodyMesh));
let tris = M.paint.tris() + M.glass.tris() + M.win.tris();
for (const [nm, x, z] of [['wheel-front-left', TRACK, WF], ['wheel-front-right', -TRACK, WF], ['wheel-back-left', TRACK, WR], ['wheel-back-right', -TRACK, WR]]) {
  const w = wheel(x > 0 ? 1 : -1); tris += w.tris(); top_.addChild(doc.createNode(nm).setTranslation([x, HUB, z]).setMesh(doc.createMesh(nm).addPrimitive(prim(w, 'wheel', true)))) }
doc.createScene('s').addChild(top_);
await doc.transform(prune(), dedup(), quantize(), meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
await new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder }).write(out, doc);
console.log('paint', M.paint.tris(), 'glass/trim', M.glass.tris(), 'window', M.win.tris(), 'total tris', tris, 'size', fs.statSync(out).size);
