// Builds assets/car_bus.glb: an ORIGINAL procedural cab-over light box truck (the game's 'bus' type, 厢式货车) — no third-party
// model, licence = this project. Lofted cab-over cab (flat front with big windscreen, front wheel arches, door + quarter windows,
// grille slats, corner headlamps, bumper with fog lamps, big mirrors on arms, step), ladder chassis with side underrun rails,
// fuel tank, battery box, rear mudguards + flaps, rear lamp bar + underrun bar; separate box body with aluminium corner posts and
// rails, livery stripes, generic pixel 'FREIGHT' lettering, roller rear door with slats. Single front wheels, dual rear wheels
// (both tyres in the rear wheel nodes) — 4 spinning nodes. No brand badges.
// Materials: paint (vertex-coloured: white cab, green box; fixed livery), glass (vertex-coloured glass/trim/lamps), wheel.
// usage: node tools/build_truck.mjs assets/car_bus.glb
import { Document, NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { prune, dedup, meshopt, quantize } from '@gltf-transform/functions';
import { MeshoptEncoder } from 'meshoptimizer';
import fs from 'fs';
import { ShapeUtils, Vector2 } from 'three';
const out = process.argv[2] || 'assets/car_bus.glb', VAR = 'bus';

// ---------- dimensions (metres, +Z = front, +X = left) ----------
const [ZF, ZR, WF, WR, HUB, TR, RA, TRACK, TRACKR] = [3.3, -3.3, 2.42, -1.55, .38, .38, .5, .84, .8];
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
const COL = { paint: [1, 1, 1], boxg: [.03, .25, .075], stripe: [.95, .95, .93], stripey: [.95, .72, .04], door: [.62, .64, .65], bump: [.2, .21, .22], roof: [.8, .8, .78], alu: [.55, .56, .58],
  glass: [.045, .06, .075], black: [.018, .018, .02], dgrey: [.06, .062, .066], chrome: [.72, .73, .75], head: [.86, .87, .84], tail: [.32, .005, .01], tailhi: [.95, .08, .06],
  amber: [.95, .45, .05], plate: [.86, .86, .82], grille: [.01, .01, .012], tire: [.045, .045, .048], dish: [.2, .205, .21], rim: [.5, .51, .53], hub: [.22, .225, .23], rev: [.8, .8, .78] };
class Mesh { constructor() { this.p = []; this.n = []; this.c = []; this.i = [] }
  v(p, n, c) { this.p.push(...p); this.n.push(...n); this.c.push(...c); return this.p.length / 3 - 1 }
  tris() { return this.i.length / 3 } }
const M = { paint: new Mesh(), glass: new Mesh(), wheel: new Mesh(), win: new Mesh() };
// v167 CABIN: cab door / quarter windows and the windscreen go into a see-through tinted 'window' primitive (alpha blend, same
// material as the van / sedan-family cars); the front face gets a real opening behind the windscreen; the opaque cab shell above
// the belt gets a dark inner liner; low-poly cab under the glass: deck at the belt, bulkhead, dashboard + instrument hood,
// flat bus-style RHD steering wheel + column, two seats + headrests. Wheels 16 -> 14 sides to stay in the 6k traffic budget.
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
// ---------- shell: cab-over cab (lofted, with front wheel arches); the box body is built from boxes further down ----------
const CB = 1.62; // cab back wall (z); box body runs from z 1.52 back to ZR
function hw(z) { const b = 1.0 - .01 * ((z - 2.4) / .9) ** 2; let r = .22, c = ZF - r; if (z > c) return b - r + Math.sqrt(Math.max(0, r * r - (z - c) ** 2));
  r = .05; c = CB + r; if (z < c) return b - r + Math.sqrt(Math.max(0, r * r - (z - c) ** 2)); return b }
function yb(z) { let y = .64; const d = z - WF; if (Math.abs(d) < RA) y = Math.max(y, HUB + Math.sqrt(RA * RA - d * d)); return y }
function top(z) { let t = 2.5; if (z > ZF - .2) t -= .16 * (1 - Math.sqrt(Math.max(0, 1 - ((z - (ZF - .2)) / .2) ** 2))); if (z < CB + .06) t -= .04 * sstep(CB + .06, CB, z); return t }
const X = (z, y) => hw(z) - .035 * sstep(1.45, 2.5, y) ** 1.4; // slight tumblehome above the belt
const zs = []; for (let z = CB; z <= ZF + 1e-6; z += .13) zs.push(+z.toFixed(4));
for (const d of [-RA, -RA * .82, -RA * .5, 0, RA * .5, RA * .82, RA]) zs.push(WF + d);
for (const z of [ZF - .01, ZF - .04, ZF - .1, CB + .015, CB + .04, 1.74, 1.78, 1.94, 2.02, 2.98, 3.03]) zs.push(z);
zs.sort((a, b) => a - b); for (let i = zs.length - 1; i > 0; i--) if (zs[i] - zs[i - 1] < .012) zs.splice(i, 1); zs[0] = CB; zs[zs.length - 1] = ZF;
const LEV = [1.0, 1.42, 1.46, 2.18, 2.22, 2.33];
function half(z) { const b = yb(z), t = top(z), r = Math.min(.1, (t - b) * .1), P = [[X(z, b) - .03, b - .005]]; let prev = b;
  for (const L of LEV) { const y = Math.max(prev, clamp(L, b, t - r)); P.push([X(z, y), y]); prev = y }
  const ys = t - r * .3; P.push([X(z, ys) - r * .38, ys]); const xe = X(z, t) - r; P.push([xe, t]);
  for (const s of [.62, .3, 0]) P.push([xe * s, t + .025 * (1 - s * s)]);
  return P }
const fullSec = (h, z) => [...h.map(([x, y]) => [x, y, z]), ...h.slice(0, -1).reverse().map(([x, y]) => [-x, y, z])];
const LG = zs.map(z => fullSec(half(z), z)); const KH = half(2.4).length - 1;
function shellMat(i, k) { const z = (zs[i] + zs[i + 1]) / 2, j = k < KH ? k : 2 * KH - 1 - k;
  // j: 0 lower cab, 1 door, 2 frame below window, 3 window band, 4 frame above window, 5 to shoulder, 6+ roof
  const win = z > 1.78 && z < 2.98 && !(z > 1.94 && z < 2.02), frame = z > 1.74 && z < 3.03;
  if (j === 2 && frame) return ['glass', 'black'];
  if (j === 3) { if (win) return ['glass', 'glass']; if (frame) return ['glass', 'black'] }
  if (j === 4 && frame) return ['glass', 'black'];
  return ['paint', 'paint'] }
loft(LG, shellMat, p => [0, 1.5, clamp(p[2], 1.9, 3.0)], true, false, (i, k) => { const j = k < KH ? k : 2 * KH - 1 - k; return j >= 3 && j <= 5 });
cap(LG[0], 'paint', 'paint', [0, 0, -1], true);
// front face with the windscreen opening (x ±HX, y WY0..WY1), plus a dark inner liner above the belt
const [HX, WY0, WY1] = [.7, 1.5, 2.22];
{ const ring = LG[LG.length - 1].map(p => new Vector2(p[0], p[1])).filter((v, i, A) => i === 0 || v.distanceTo(A[i - 1]) > 1e-5), hole = [[-HX, WY0], [HX, WY0], [HX, WY1], [-HX, WY1]].map(([x, y]) => new Vector2(x, y));
  const all = [...ring, ...hole], T = ShapeUtils.triangulateShape(ring, [hole]), m = M.paint, L = M.glass;
  const ids = all.map(q => m.v([q.x, q.y, ZF], [0, 0, 1], COL.paint));
  for (const t of T) { const P = t.map(j => [all[j].x, all[j].y, ZF]); const fn = cross(sub(P[1], P[0]), sub(P[2], P[0]));
    const o = fn[2] > 0 ? t : [t[0], t[2], t[1]]; m.i.push(...o.map(j => ids[j])); RAY.push({ p: o.map(j => [all[j].x, all[j].y, ZF]), n: [[0, 0, 1], [0, 0, 1], [0, 0, 1]] });
    if (P.every(p => p[1] > 1.43)) { const li = o.map(j => L.v([all[j].x, all[j].y, ZF - .012], [0, 0, -1], COL.lin)); L.i.push(li[0], li[2], li[1]) } }
  // the windscreen pane itself (slightly bigger than the opening)
  const w = M.win, n = [0, 0, 1], q = [[-HX - .03, WY0 - .01], [HX + .03, WY0 - .01], [HX + .03, WY1 + .01], [-HX - .03, WY1 + .01]].map(([x, y]) => w.v([x, y, ZF + .006], n, COL.glass));
  w.i.push(q[0], q[1], q[2], q[0], q[2], q[3]) }

// ---------- ray-projected details ----------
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

// ---------- cab details ----------
// front: black frame + big windscreen, wipers, grille panel with slats, headlamps + indicators in the lower corners
// (v167: split around the windscreen opening so no ray goes through it into the cab)
decal('front', -.94, .94, 1.44, WY0 - .002, 24, 1, 'black', .004, (u, v) => [u, v], false); decal('front', -.94, .94, WY1 + .002, 2.27, 24, 1, 'black', .004, (u, v) => [u, v], false);
decal('front', HX + .01, .94, WY0 - .002, WY1 + .002, 4, 3, 'black', .004);
decal('front', HX + .01, .89, 1.49, 2.23, 4, 3, 'glass', .008);                           // wrap-round corner glass (opaque)
box([0, (WY0 + WY1) / 2, ZF + .012], [.006, (WY1 - WY0) / 2 + .01, .004], 'black', 'glass');   // centre seam
decal('front', -.62, .62, 1.04, 1.34, 6, 1, 'black', .004, (u, v) => [u, v], false);   // grille panel
for (let r = 0; r < 4; r++) decal('front', -.58, .58, 1.08 + r * .066, 1.1 + r * .066, 6, 1, 'dgrey', .008, (u, v) => [u, v], false);
decal('front', .56, .985, .78, 1.03, 3, 1, 'black', .004); decal('front', .59, .9, .81, 1.0, 3, 1, 'head', .008);
decal('front', .9, .975, .81, 1.0, 1, 1, 'amber', .008); decal('front', .62, .87, .825, .842, 2, 1, 'rev', .012);
decal('front', -.3, .3, 1.36, 1.4, 3, 1, 'dgrey', .006, (u, v) => [u, v], false);         // header strip under the windscreen
for (const s of [1, -.06]) box([s * .38 + (s < 0 ? -.28 : 0), 1.52, ZF + .012], [.34, .008, .01], 'black', 'glass');  // wipers
// bumper, plate, fog lamps, lower step under the bumper
box([0, .6, ZF + .03], [1.0, .15, .07], 'bump', 'paint');
box([0, .76, ZF + .01], [.98, .02, .06], 'black', 'glass');
box([0, .58, ZF + .105], [.26, .07, .005], 'plate', 'glass');
for (const s of [1, -1]) { box([s * .72, .6, ZF + .102], [.09, .045, .005], 'head', 'glass'); box([s * .72, .6, ZF + .1], [.11, .06, .004], 'black', 'glass') }
// sides: door shut lines, handle, side indicator, step, big mirrors on arms, kerb mirror
decal('side', 3.02, 3.034, .7, 2.3, 1, 6, 'black', .003);
decal('side', 1.73, 1.744, .7, 2.3, 1, 6, 'black', .003);
decal('side', 2.55, 2.75, 1.34, 1.37, 2, 1, 'dgrey', .006);
decal('side', 3.12, 3.2, 1.05, 1.09, 1, 1, 'amber', .006);
decal('side', 2.0, 2.92, .99, 1.01, 4, 1, 'dgrey', .004);
for (const s of [1, -1]) {
  box([s * .93, .56, 1.86], [.08, .025, .13], 'black', 'glass');                       // step behind the front wheel
  box([s * 1.05, 2.12, 3.02], [.07, .012, .012], 'black', 'glass');                    // mirror arms
  box([s * 1.05, 1.46, 3.02], [.07, .012, .012], 'black', 'glass');
  box([s * 1.13, 1.79, 3.02], [.012, .34, .012], 'black', 'glass');
  box([s * 1.15, 1.86, 2.99], [.05, .19, .05], 'black', 'glass'); box([s * 1.15, 1.86, 2.938], [.044, .18, .003], 'glass', 'glass');
  box([s * 1.15, 1.55, 3.0], [.045, .07, .04], 'black', 'glass'); box([s * 1.15, 1.55, 2.958], [.04, .062, .003], 'glass', 'glass');
}
// underside of the cab + front arch liners
box([0, .66, 2.42], [.66, .03, .78], 'black', 'glass');
{ const G = []; for (let a = 0; a <= 12; a++) { const t = lerp(-.1, Math.PI + .1, a / 12); const row = [];
  for (const x of [-.99, .99]) row.push([x, HUB + Math.sin(t) * (RA - .01), WF + Math.cos(t) * (RA - .01)]); G.push(row) }
  loft(G, () => ['glass', 'black'], p => [p[0], HUB, WF], false, true) }

// ---------- cab interior (v167) ----------
function obox(c, e, h, ck, skip = [5]) { const m = M.glass; const F = [[0, 1], [0, -1], [2, 1], [2, -1], [1, 1], [1, -1]];
  F.forEach(([ax, sg], fi) => { if (skip.includes(fi)) return; const n = e[ax].map(v => v * sg), [u, w] = [0, 1, 2].filter(a => a !== ax);
    const P = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => add3(add3(add3(c, e[ax], sg * h[ax]), e[u], a * h[u]), e[w], b * h[w]));
    const ids = P.map(p => m.v(p, n, COL[ck])); const fn = cross(sub(P[1], P[0]), sub(P[2], P[0]));
    if (dot(fn, n) > 0) m.i.push(ids[0], ids[1], ids[2], ids[0], ids[2], ids[3]); else m.i.push(ids[0], ids[2], ids[1], ids[0], ids[3], ids[2]) }) }
const tiltX = a => [[1, 0, 0], [0, Math.cos(a), Math.sin(a)], [0, -Math.sin(a), Math.cos(a)]]; // a > 0 leans the top toward +Z
{ const m = M.glass, BY = 1.45;
  // deck at the belt line, cab back wall … just behind the front face
  const ids = [CB + .015, 1.9, 2.3, 2.7, 3.0, 3.15, ZF - .02].map(z => { const x = X(z, BY) - .03; return [m.v([x, BY, z], [0, 1, 0], COL.cab), m.v([-x, BY, z], [0, 1, 0], COL.cab)] });
  for (let i = 0; i < ids.length - 1; i++) { const [a, b] = ids[i], [c, d] = ids[i + 1]; m.i.push(a, b, c, b, d, c) }
  // flat roof liner just under the roof (the liner on the shell stops at the frame above the windows)
  { const y = 2.33, n = [0, -1, 0], q = [[.95, CB + .02], [-.95, CB + .02], [-.95, ZF - .03], [.95, ZF - .03]].map(([x, z]) => m.v([x * (z > 3 ? .9 : 1), y, z], n, COL.lin)); m.i.push(q[0], q[2], q[1], q[0], q[3], q[2]) }
  // bulkhead (cab back wall, faces forward): outline = the shell's own cross-section above the belt, pulled in 4 mm
  const zb = CB + .015, H = half(zb).filter(([x, y]) => y > BY + .01).map(([x, y]) => [Math.max(0, x - .004), Math.min(y, top(zb) + .02)]), O = [[X(zb, BY) - .004, BY], ...H];
  const ring = [...O, ...O.slice(0, -1).reverse().map(([x, y]) => [-x, y])].map(([x, y]) => m.v([x, y, zb], [0, 0, 1], COL.cab)), c0 = m.v([0, BY, zb], [0, 0, 1], COL.cab);
  for (let j = 0; j < ring.length - 1; j++) m.i.push(c0, ring[j], ring[j + 1]);
  // dashboard: wide slab under the windscreen + sloped upper slab + instrument hood on the driver's (right, -X) side
  obox([0, 1.5, 3.2], tiltX(0), [.9, .05, .09], 'dash', [0, 1, 5]); obox([0, 1.53, 3.06], tiltX(.35), [.9, .05, .07], 'dash', [0, 1, 5]);
  obox([-.5, 1.6, 3.06], tiltX(.5), [.17, .03, .06], 'dash');
  // steering wheel (RHD): 6-segment rim, almost flat as in a cab-over truck, + column
  { const cz = 2.86, cy = 1.72, cx = -.5, R = .22, tl = 1.05, ex = [1, 0, 0], ey = [0, Math.cos(tl), Math.sin(tl)], ez = [0, -Math.sin(tl), Math.cos(tl)];
    for (let k = 0; k < 6; k++) { const t = k / 6 * Math.PI * 2 + Math.PI / 6, r = [Math.cos(t), Math.sin(t)], tg = [-Math.sin(t), Math.cos(t)];
      const c = add3(add3([cx, cy, cz], ex, r[0] * R), ey, r[1] * R), a1 = add3(ex.map(v => v * tg[0]), ey, tg[1]), a2 = add3(ex.map(v => v * r[0]), ey, r[1]);
      obox(c, [norm(a1), norm(a2), ez], [R * .53, .016, .018], 'dash', [4, 5]) }
    obox([cx, cy - .05, cz + .12], [ex, ey, ez], [.035, .035, .14], 'dash', [4, 5]) }
  // driver + passenger seats: backs leaning back + headrests
  for (const sx of [-.5, .5]) { obox([sx, BY + .2, 2.2], tiltX(-.12), [.26, .2, .06], 'seat'); obox([sx, BY + .5, 2.16], tiltX(-.1), [.14, .08, .05], 'seat', [5]) }
}

// ---------- chassis ----------
for (const s of [1, -1]) box([s * .42, .74, -.05], [.045, .1, 3.15], 'black', 'glass');          // frame rails
for (const z of [-3.05, -1.5, 0, 1.4]) box([0, .74, z], [.42, .05, .05], 'black', 'glass');     // crossmembers
for (const s of [1, -1]) for (const y of [.5, .74]) box([s * 1.02, y, .5], [.015, .035, 1.25], 'rim', 'glass');  // side underrun rails
for (const s of [1, -1]) for (const z of [1.65, -.65]) box([s * .74, .62, z], [.28, .02, .02], 'dgrey', 'glass'); // rail brackets
box([.7, .6, .55], [.16, .17, .38], 'rim', 'glass'); box([.86, .66, .55], [.005, .02, .38], 'dgrey', 'glass');   // fuel tank + strap
box([-.7, .62, .55], [.16, .14, .26], 'black', 'glass');                                                          // battery box
for (const s of [1, -1]) { box([s * .67, .88, WR], [.32, .012, .58], 'black', 'glass');             // rear mudguards
  box([s * .67, .52, WR - .64], [.3, .32, .006], 'black', 'glass') }                                 // mudflaps
box([0, .48, ZR + .14], [.9, .045, .045], 'rim', 'glass');                                           // rear underrun bar
for (const s of [1, -1]) box([s * .6, .66, ZR + .18], [.03, .17, .03], 'dgrey', 'glass');
// rear lamp bar under the box
box([0, .86, ZR + .06], [1.02, .07, .04], 'black', 'glass');
for (const s of [1, -1]) { box([s * .84, .87, ZR + .015], [.15, .045, .006], 'tail', 'glass'); box([s * .76, .87, ZR + .011], [.05, .03, .006], 'tailhi', 'glass');
  box([s * .62, .87, ZR + .015], [.05, .045, .006], 'amber', 'glass'); box([s * .52, .87, ZR + .015], [.04, .045, .006], 'rev', 'glass') }
box([0, .72, ZR + .12], [.24, .07, .004], 'plate', 'glass');

// ---------- box body (paint mesh, vertex-coloured) + aluminium trims ----------
const BZ0 = ZR, BZ1 = 1.52, BY0 = .98, BY1 = 2.98, BW = 1.08;
box([0, (BY0 + BY1) / 2, (BZ0 + BZ1) / 2], [BW, (BY1 - BY0) / 2, (BZ1 - BZ0) / 2], 'boxg', 'paint');
for (const s of [1, -1]) {
  for (const z of [BZ1 - .02, BZ0 + .03]) box([s * (BW + .006), (BY0 + BY1) / 2, z], [.012, (BY1 - BY0) / 2 + .01, z > 0 ? .03 : .045], 'alu', 'glass'); // corner posts
  box([s * (BW + .006), BY1 - .02, (BZ0 + BZ1) / 2], [.012, .03, (BZ1 - BZ0) / 2], 'alu', 'glass');   // top rail
  box([s * (BW + .008), BY0 + .04, (BZ0 + BZ1) / 2], [.014, .05, (BZ1 - BZ0) / 2], 'dgrey', 'glass');  // bottom rub rail
  box([s * (BW + .004), 2.6, (BZ0 + BZ1) / 2 - .02], [.004, .035, (BZ1 - BZ0) / 2 - .06], 'stripe', 'paint');   // livery stripes
  box([s * (BW + .004), 2.68, (BZ0 + BZ1) / 2 - .02], [.004, .015, (BZ1 - BZ0) / 2 - .06], 'stripey', 'paint');
  for (const z of [1.0, -.4, -1.9]) box([s * (BW + .003), BY0 + .32, z], [.003, .02, .03], 'amber', 'glass');  // side marker lamps
}
box([0, BY1 + .004, (BZ0 + BZ1) / 2], [BW - .02, .004, (BZ1 - BZ0) / 2 - .02], 'roof', 'paint');   // light roof panel
for (const x of [-.9, .9]) box([x, BY1 - .25, BZ1 + .004], [.05, .02, .004], 'amber', 'glass');     // front marker lamps
// generic pixel lettering 'FREIGHT' on both sides (left side reads towards -z, right side towards +z)
{ const F = { F: ['111', '100', '110', '100', '100'], R: ['110', '101', '110', '101', '101'], E: ['111', '100', '110', '100', '111'], I: ['1', '1', '1', '1', '1'],
    G: ['111', '100', '101', '101', '111'], H: ['101', '101', '111', '101', '101'], T: ['111', '010', '010', '010', '010'] };
  const rects = []; let cols = 0;
  for (const ch of 'FREIGHT') { const g = F[ch], open = {};
    for (let r = 0; r < 5; r++) { const row = g[r] + '0'; let st = -1; const now = {};
      for (let c = 0; c < row.length; c++) { if (row[c] === '1' && st < 0) st = c; if (row[c] !== '1' && st >= 0) { const k = st + ':' + c; if (open[k]) { open[k].r1 = r; now[k] = open[k] } else { const R = { c0: cols + st, c1: cols + c, r0: r, r1: r }; rects.push(R); now[k] = R } st = -1 } }
      for (const k in open) delete open[k]; Object.assign(open, now) }
    cols += g[0].length + 1 }
  cols -= 1; const px = .095, zc = (BZ0 + BZ1) / 2, ly0 = 1.62, wid = cols * px;
  for (const sg of [1, -1]) for (const R of rects) { const a = -wid / 2 + R.c0 * px, b = -wid / 2 + R.c1 * px;
    const z0 = sg > 0 ? zc - b : zc + a, z1 = sg > 0 ? zc - a : zc + b, y0 = ly0 + (4 - R.r1) * px, y1 = ly0 + (5 - R.r0) * px;
    box([sg * (BW + .004), (y0 + y1) / 2, (z0 + z1) / 2], [.004, (y1 - y0) / 2, (z1 - z0) / 2], 'stripe', 'paint') } }
// rear: aluminium door frame, roller door with slats, handle, reflectors
box([0, BY1 - .07, BZ0 - .006], [BW, .07, .006], 'alu', 'glass');
box([0, BY0 + .05, BZ0 - .008], [BW, .05, .008], 'alu', 'glass');
for (const s of [1, -1]) box([s * (BW - .05), (BY0 + BY1) / 2, BZ0 - .006], [.05, (BY1 - BY0) / 2, .006], 'alu', 'glass');
box([0, (BY0 + BY1) / 2 + .02, BZ0 - .004], [BW - .1, (BY1 - BY0) / 2 - .12, .004], 'door', 'paint');
for (let y = BY0 + .2; y < BY1 - .12; y += .13) box([0, y, BZ0 - .009], [BW - .1, .006, .002], 'dgrey', 'glass');
box([0, BY0 + .2, BZ0 - .02], [.14, .02, .015], 'dgrey', 'glass');
for (const s of [1, -1]) box([s * (BW - .05), BY0 + .2, BZ0 - .014], [.035, .05, .003], 'tailhi', 'glass');
function wheel(sg) { const m = new Mesh(), S = 14, f = TR / .33;
  const ring = prof0 => ck => { const prof = prof0.map(([r, x]) => [r * f, x]);
    for (let s = 0; s < prof.length - 1; s++) { const [r0, x0] = prof[s], [r1, x1] = prof[s + 1]; const pn = norm([-(r1 - r0), x1 - x0]);
      const base = m.p.length / 3;
      for (let a = 0; a <= S; a++) { const t = a / S * Math.PI * 2, cy = Math.cos(t), sz = Math.sin(t);
        for (const [r, x] of [[r0, x0], [r1, x1]]) m.v([x * sg, r * cy, r * sz], [pn[0] * sg, pn[1] * cy, pn[1] * sz], COL[ck]) }
      for (let a = 0; a < S; a++) { const i = base + a * 2; const A = [i, i + 1, i + 3], B = [i, i + 3, i + 2];
        for (const T of [A, B]) { const P = T.map(j => m.p.slice(j * 3, j * 3 + 3)), Nn = m.n.slice(T[0] * 3, T[0] * 3 + 3);
          const fn = cross(sub(P[1], P[0]), sub(P[2], P[0])); if (dot(fn, Nn) >= 0) m.i.push(...T); else m.i.push(T[0], T[2], T[1]) } } } };
  ring([[.22, .115], [.29, .118], [.318, .105], [.33, .07], [.33, -.07], [.318, -.105], [.29, -.118], [.22, -.115]])('tire'); TYRE_TRIS = m.tris();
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
const mat = { paint: doc.createMaterial('paint').setBaseColorFactor([.92, .92, .92, 1]).setMetallicFactor(.3).setRoughnessFactor(.4),
  glass: doc.createMaterial('glass').setBaseColorFactor([1, 1, 1, 1]).setMetallicFactor(.9).setRoughnessFactor(.1),
  window: doc.createMaterial('window').setBaseColorFactor([.05, .065, .075, .68]).setAlphaMode('BLEND').setMetallicFactor(0).setRoughnessFactor(.04),
  wheel: doc.createMaterial('wheel').setBaseColorFactor([1, 1, 1, 1]).setMetallicFactor(.3).setRoughnessFactor(.55) };
const prim = (m, mk, colours) => { const p = doc.createPrimitive().setMaterial(mat[mk])
  .setAttribute('POSITION', doc.createAccessor().setType('VEC3').setArray(new Float32Array(m.p)).setBuffer(buf))
  .setAttribute('NORMAL', doc.createAccessor().setType('VEC3').setArray(new Float32Array(m.n)).setBuffer(buf))
  .setIndices(doc.createAccessor().setType('SCALAR').setArray(new Uint32Array(m.i)).setBuffer(buf));
  if (colours) p.setAttribute('COLOR_0', doc.createAccessor().setType('VEC3').setArray(new Float32Array(m.c)).setBuffer(buf)); return p };
const top_ = doc.createNode('car_' + VAR);
const bodyMesh = doc.createMesh('body').addPrimitive(prim(M.paint, 'paint', true)).addPrimitive(prim(M.glass, 'glass', true)).addPrimitive(prim(M.win, 'window', false));
top_.addChild(doc.createNode('body').setMesh(bodyMesh));
let tris = M.paint.tris() + M.glass.tris() + M.win.tris();
// dual rear wheels: copy the wheel mesh inward (towards the centre) inside the same spinning node
let TYRE_TRIS = 0;
function dual(w, sg) { const n = w.p.length / 3, d = .27; for (let i = 0; i < n; i++) w.v([w.p[i * 3] - sg * d, w.p[i * 3 + 1], w.p[i * 3 + 2]], w.n.slice(i * 3, i * 3 + 3), w.c.slice(i * 3, i * 3 + 3));
  const I = w.i.slice(0, TYRE_TRIS * 3); for (const k of I) w.i.push(k + n); return w } // inner tyre only (its dish is hidden)
for (const [nm, x, z] of [['wheel-front-left', TRACK, WF], ['wheel-front-right', -TRACK, WF], ['wheel-back-left', TRACKR, WR], ['wheel-back-right', -TRACKR, WR]]) {
  const sg = x > 0 ? 1 : -1; let w = wheel(sg); if (z < 0) w = dual(w, sg); tris += w.tris(); top_.addChild(doc.createNode(nm).setTranslation([x, HUB, z]).setMesh(doc.createMesh(nm).addPrimitive(prim(w, 'wheel', true)))) }
doc.createScene('s').addChild(top_);
await doc.transform(prune(), dedup(), quantize(), meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
await new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder }).write(out, doc);
console.log('paint', M.paint.tris(), 'glass/trim', M.glass.tris(), 'window', M.win.tris(), 'total tris', tris, 'size', fs.statSync(out).size);
