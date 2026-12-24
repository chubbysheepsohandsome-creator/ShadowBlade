// Builds assets/car_sedan.glb: an ORIGINAL procedural mid-size sedan (no third-party model, licence = this project).
// Lofted lower body with real wheel arches + rounded plan corners, lofted greenhouse (windscreen / roof / backlight,
// black window surrounds, B-pillar), ray-projected details (wrap-around head/tail lamps, grille, intakes, plate,
// door shut lines, side skirts), mirrors, arch liners, and 5-spoke wheels as 4 separate spinning nodes.
// Materials: paint (recoloured by Vehicle paint), glass (vertex-coloured glass/trim/chrome/lamps), wheel (vertex-coloured).
// usage: node tools/build_sedan.mjs assets/car_sedan.glb
//        node tools/build_sedan.mjs assets/car_taxi.glb taxi   (same body + fixed taxi-yellow paint, roof sign, checker band)
//        node tools/build_sedan.mjs assets/car_police.glb police (same body + white paint, blue checker band, POLICE lettering, light bar)
//        node tools/build_sedan.mjs assets/car_hatch.glb hatch   (own 4.06 m five-door hot-hatch body: steep tailgate, roof spoiler,
//                                                                  rear wiper, black cladding, twin exhausts, 10-spoke wheels)
//        node tools/build_sedan.mjs assets/car_suv.glb suv       (own 4.8 m mid-size SUV body: high ride, tall glasshouse with
//                                                                  3 side windows, near-vertical tailgate, black arch flares + sill
//                                                                  cladding, roof rails, silver skid plates, 6-spoke 18" wheels)
//        node tools/build_sedan.mjs assets/car_ute.glb ute       (own 5.3 m dual-cab 4x4 ute: tall blunt nose, 4-door cab, open tray
//                                                                  with dark liner + wheel tubs, sports bar, step bumper, side steps)
//        node tools/build_sedan.mjs assets/car_sport.glb sport   (own 4.5 m 2-door GT coupe: long bonnet, low fastback roof, wide rear
//                                                                  haunches, ducktail lip, light bar, diffuser + quad exhausts, 7-spoke wheels)
//        node tools/build_sedan.mjs assets/car_lux.glb lux       (own 5.0 m luxury SUV: long flat bonnet, low flat roof, sloped tailgate,
//                                                                  blacked-out 'floating roof' pillars, chrome belt line, slim lamps, wide
//                                                                  mesh grille, full-width smoked tail band, chrome sill strip, 22" wheels)
import { Document, NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { prune, dedup, meshopt, quantize } from '@gltf-transform/functions';
import { MeshoptEncoder } from 'meshoptimizer';
import fs from 'fs';
await MeshoptEncoder.ready;
const out = process.argv[2] || 'assets/car_sedan.glb', VAR = process.argv[3] || 'sedan';

// ---------- dimensions (metres, +Z = front, +X = left) ----------
const LUX = VAR === 'lux', HATCH = VAR === 'hatch', SUV = VAR === 'suv' || LUX, UTE = VAR === 'ute', SPORT = VAR === 'sport';
const [ZF, ZR, WF, WR, HUB, TR, RA, TRACK] = SPORT ? [2.25, -2.25, 1.4, -1.24, .345, .345, .425, .8] : UTE ? [2.62, -2.68, 1.62, -1.6, .4, .4, .48, .82] : LUX ? [2.5, -2.5, 1.52, -1.45, .415, .415, .49, .85] : SUV ? [2.4, -2.4, 1.45, -1.4, .37, .37, .45, .83] : HATCH ? [2.03, -2.03, 1.27, -1.25, .315, .315, .395, .755] : [2.3, -2.3, 1.40, -1.36, .33, .33, .415, .775];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
const CB = -.62, TG = ZR + .07, FL = .82; // ute: cab back wall, tailgate inner face, tray floor height
const inTray = z => UTE && z > TG + .005 && z < CB - .005;
const sstep = (a, b, t) => { t = clamp((t - a) / (b - a), 0, 1); return t * t * (3 - 2 * t) };
function spline(knots) { // Catmull-Rom (non-uniform) through ascending [x,y] knots
  const K = knots.slice().sort((a, b) => a[0] - b[0]);
  const m = K.map((k, i) => { const a = K[Math.max(0, i - 1)], b = K[Math.min(K.length - 1, i + 1)]; return (b[1] - a[1]) / (b[0] - a[0]) });
  return x => { if (x <= K[0][0]) return K[0][1]; if (x >= K[K.length - 1][0]) return K[K.length - 1][1];
    let i = 0; while (x > K[i + 1][0]) i++; const h = K[i + 1][0] - K[i][0], t = (x - K[i][0]) / h, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * K[i][1] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * K[i + 1][1] + (t3 - t2) * h * m[i + 1] };
}
const top = SPORT ? spline([[2.25, .6], [2.17, .645], [1.95, .675], [1.35, .715], [.75, .76], [0, .8], [-.8, .845], [-1.5, .885], [-1.95, .9], [-2.15, .88], [-2.25, .8]]) : UTE ? spline([[2.62, 1.02], [2.56, 1.07], [2.45, 1.1], [2.0, 1.13], [1.4, 1.15], [1.0, 1.16], [.3, 1.17], [-.6, 1.17], [-2.6, 1.17], [-2.68, 1.14]]) : LUX ? spline([[2.5, .9], [2.43, .99], [2.3, 1.04], [1.8, 1.075], [1.15, 1.11], [.3, 1.13], [-.6, 1.14], [-1.5, 1.15], [-2.15, 1.155], [-2.38, 1.13], [-2.5, 1.04]]) : SUV ? spline([[2.4, .84], [2.32, .92], [2.15, .975], [1.6, 1.02], [1.06, 1.065], [.3, 1.085], [-.6, 1.1], [-1.5, 1.115], [-2.1, 1.125], [-2.3, 1.1], [-2.4, 1.02]]) : HATCH ? spline([[2.03, .74], [1.95, .79], [1.75, .835], [1.35, .875], [.95, .925], [.3, .955], [-.6, .98], [-1.4, .995], [-1.8, .995], [-1.95, .975], [-2.03, .92]]) : spline([[2.3, .8], [2.2, .85], [2.0, .878], [1.5, .91], [1.02, .955], [.3, .985], [-.6, 1.0], [-1.5, 1.03], [-1.95, 1.035], [-2.17, 1.0], [-2.3, .9]]);
const roof = SPORT ? spline([[.82, .7], [.58, .93], [.28, 1.12], [-.05, 1.235], [-.4, 1.265], [-.75, 1.24], [-1.1, 1.155], [-1.45, 1.03], [-1.72, .92], [-1.9, .82]]) : UTE ? spline([[1.06, .9], [.9, 1.25], [.65, 1.5], [.35, 1.7], [0, 1.79], [-.3, 1.805], [-.48, 1.79], [-.55, 1.72], [-.59, 1.5], [-.61, 1.25], [-.625, 1.1]]) : LUX ? spline([[1.14, .96], [.92, 1.22], [.62, 1.46], [.3, 1.62], [-.05, 1.7], [-.6, 1.725], [-1.4, 1.72], [-1.95, 1.7], [-2.2, 1.665], [-2.34, 1.53], [-2.42, 1.32], [-2.46, 1.14]]) : SUV ? spline([[1.08, .9], [.85, 1.17], [.55, 1.42], [.25, 1.6], [-.1, 1.67], [-.6, 1.695], [-1.4, 1.695], [-1.95, 1.68], [-2.15, 1.64], [-2.27, 1.48], [-2.33, 1.25], [-2.36, 1.07]]) : HATCH ? spline([[1.0, .7], [.8, .99], [.5, 1.18], [.15, 1.335], [-.2, 1.405], [-.7, 1.43], [-1.3, 1.41], [-1.62, 1.37], [-1.77, 1.27], [-1.89, 1.12], [-1.99, .96]]) : spline([[1.02, 0], [.75, 1.08], [.45, 1.24], [.15, 1.355], [-.15, 1.415], [-.5, 1.43], [-.8, 1.41], [-1.05, 1.33], [-1.3, 1.19], [-1.5, 0]]);
const hwBase = SPORT ? z => .9 - .04 * (z / 2.25) ** 2 + .045 * Math.exp(-(((z - WR) / .55) ** 2)) + .02 * Math.exp(-(((z - WF) / .45) ** 2)) : UTE ? z => .95 - .02 * (z / 2.65) ** 2 : LUX ? z => .955 - .035 * (z / 2.5) ** 2 : SUV ? z => .94 - .03 * (z / 2.4) ** 2 : HATCH ? z => .88 - .03 * (z / 2.03) ** 2 : z => .905 - .035 * (z / 2.3) ** 2;
function hw(z) { const b = hwBase(z); let r = SPORT ? .46 : UTE ? .42 : SUV ? .46 : HATCH ? .4 : .44, c = ZF - r; if (z > c) return b - r + Math.sqrt(Math.max(0, r * r - (z - c) ** 2));
  r = SPORT ? .32 : UTE ? .12 : SUV ? .26 : HATCH ? .24 : .3; c = ZR + r; if (z < c) return b - r + Math.sqrt(Math.max(0, r * r - (z - c) ** 2)); return b }
function yb(z) { let y = SPORT ? .22 + .08 * sstep(1.95, 2.25, z) + .1 * sstep(-1.85, -2.25, z) : UTE ? .5 + .1 * sstep(2.1, 2.62, z) + .08 * sstep(-2.3, -2.68, z) : LUX ? .43 + .1 * sstep(2.05, 2.5, z) + .12 * sstep(-2.05, -2.5, z) : SUV ? .37 + .1 * sstep(1.95, 2.4, z) + .12 * sstep(-1.95, -2.4, z) : HATCH ? .25 + .07 * sstep(1.78, 2.03, z) + .09 * sstep(-1.8, -2.03, z) : .27 + .08 * sstep(2.0, 2.3, z) + .1 * sstep(-2.0, -2.3, z);
  for (const w of [WF, WR]) { const d = z - w; if (Math.abs(d) < RA) y = Math.max(y, HUB + Math.sqrt(RA * RA - d * d)) } return y }

// ---------- mesh helpers ----------
const COL = { paint: [1, 1, 1], glass: [.045, .06, .075], black: [.018, .018, .02], chrome: [.72, .73, .75], head: [.86, .87, .84], liner: [.055, .055, .06], tail: [.32, .005, .01], tailhi: [.95, .08, .06],
  amber: [.95, .45, .05], qblue: [.025, .09, .38], lensr: [.55, .02, .02], lensb: [.03, .08, .5], signw: [.9, .88, .8], plate: [.86, .86, .82], grille: [.01, .01, .012], tire: [.045, .045, .048], dish: [.13, .135, .14], rim: [.66, .67, .69] };
class Mesh { constructor() { this.p = []; this.n = []; this.c = []; this.i = [] }
  v(p, n, c) { this.p.push(...p); this.n.push(...n); this.c.push(...c); return this.p.length / 3 - 1 }
  tris() { return this.i.length / 3 } }
const M = { paint: new Mesh(), glass: new Mesh(), wheel: new Mesh(), matte: new Mesh(), win: new Mesh() };
// CABIN (v113 sedan, v119 taxi + police): the greenhouse window panes go into their own see-through tinted 'window' primitive
// (alpha blend), the pillars/roof get a dark inner liner (so you cannot see out through them from the far side), and a
// simple low-poly cabin sits under the glass (dark deck over the belt, dashboard, right-hand-drive steering wheel,
// front seat backs + headrests, rear bench + headrests). Other variants keep the old opaque black glass.
const CABIN = ['sedan', 'taxi', 'police', 'hatch', 'ute', 'suv', 'sport', 'lux'].includes(VAR); // v153: + lux (luxury SUV, own positions via LUXC); v127: + hatch, v134: + ute (dual cab only; own seat/deck positions below), v140: + suv (not lux), v147: + sport (2 seats)
const SUVC = VAR === 'suv'; // mid-size SUV cabin: own seat / deck / cargo-cover positions
const LUXC = VAR === 'lux'; // luxury SUV cabin (v153): SUV layout shifted for the longer lux greenhouse (windscreen base 1.14, B-pillar -.25…-.11, C-pillar -1.59…-1.45, backlight -2.18)
Object.assign(COL, { cab: [.028, .028, .032], seat: [.05, .048, .05], lin: [.09, .088, .085], dash: [.02, .02, .022] }); // matte: ute tray liner (own fully rough 'liner' material)
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], norm = a => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l] };
const add3 = (a, b, s = 1) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];

// A loft = grid of points G[i][k]. faceMat(i,k) -> material key / colour key (or null to skip). interior(p) -> point inside.
const RAY = []; // lower-body triangles for ray projection: {a,b,c,na,nb,nc}
function loft(G, faceMat, interior, ray, towards = false, liner = null) {
  const I = G.length, K = G[0].length, N = G.map(r => r.map(() => [0, 0, 0])); const quads = [];
  for (let i = 0; i < I - 1; i++) for (let k = 0; k < K - 1; k++) {
    const q = [[i, k], [i + 1, k], [i + 1, k + 1], [i, k + 1]]; const P = q.map(([a, b]) => G[a][b]);
    let fn = add3(cross(sub(P[1], P[0]), sub(P[2], P[0])), cross(sub(P[2], P[0]), sub(P[3], P[0])));
    const cen = P.reduce((s, p) => add3(s, p, .25), [0, 0, 0]); let flip = dot(fn, sub(cen, interior(cen))) < 0; if (towards) flip = !flip;
    if (flip) { q.reverse(); fn = fn.map(v => -v) } if (Math.hypot(...fn) < 1e-10) continue;
    for (const [a, b] of q) N[a][b] = add3(N[a][b], fn); quads.push({ q, i, k });
  }
  for (const { q, i, k } of quads) { const mk = faceMat(i, k); if (!mk) continue; const [mat, ck] = mk; const pane = liner && mat === 'glass' && ck === 'glass'; const m = pane ? M.win : M[mat];
    const ids = q.map(([a, b]) => m.v(G[a][b], norm(N[a][b]), COL[ck]));
    m.i.push(ids[0], ids[1], ids[2], ids[0], ids[2], ids[3]);
    if (liner && !pane && liner(i, k)) { const L = M.glass, li = q.map(([a, b]) => { const n = norm(N[a][b]); return L.v(add3(G[a][b], n, -.012), n.map(v => -v), COL.lin) }); L.i.push(li[0], li[2], li[1], li[0], li[3], li[2]) }
    if (ray) for (const t of [[0, 1, 2], [0, 2, 3]]) RAY.push({ p: t.map(j => G[q[j][0]][q[j][1]]), n: t.map(j => norm(N[q[j][0]][q[j][1]])) }) }
}
function cap(ring, mat, ck, nrm, ray) { const m = M[mat]; const c = ring.reduce((s, p) => add3(s, p, 1 / ring.length), [0, 0, 0]);
  const ci = m.v(c, nrm, COL[ck]); const ids = ring.map(p => m.v(p, nrm, COL[ck]));
  for (let j = 0; j < ring.length; j++) { const j1 = (j + 1) % ring.length, a = ids[j], b = ids[j1]; const fn = cross(sub(ring[j], c), sub(ring[j1], c)); if (Math.hypot(...fn) < 1e-12) continue;
    if (dot(fn, nrm) > 0) m.i.push(ci, a, b); else m.i.push(ci, b, a);
    if (ray) RAY.push({ p: [c, ring[j], ring[j1]], n: [nrm, nrm, nrm] }) } }

// ---------- lower body ----------
const zs = []; for (let z = ZR; z <= ZF + 1e-6; z += UTE ? .115 : LUX ? .125 : SUV ? .115 : .09) zs.push(+z.toFixed(4));
if (UTE) { for (let i = zs.length - 1; i >= 0; i--) if (Math.abs(zs[i] - CB) < .03 || Math.abs(zs[i] - TG) < .03) zs.splice(i, 1); zs.push(CB, CB - .013, TG, TG + .013) }
for (const w of [WF, WR]) for (const d of [-RA, -RA * .7, RA * .7, RA]) zs.push(w + d);
for (const z of [ZF - .02, ZF - .006, ZR + .02, ZR + .006]) zs.push(z);
zs.sort((a, b) => a - b); for (let i = zs.length - 1; i > 0; i--) if (zs[i] - zs[i - 1] < .012) zs.splice(i, 1); zs[0] = ZR; zs[zs.length - 1] = ZF;
function lowerHalf(z) { // from bottom outer to top centre
  const h = hw(z), b = yb(z), t = top(z), sh = t - .09, P = [];
  for (const f of [0, .15, .42, .72, 1]) { const y = b < sh ? lerp(b, sh, f) : sh - (1 - f) * .002; P.push([h - .055 * (1 - f) ** 2 - .012 * sstep(.8, 1, f), y]) }
  if (inTray(z)) { P.push([h - .035, t - .028], [h - .1, t], [h - .11, FL], [h * .3, FL], [0, FL]); return P } // ute tray: rail, inner wall, floor
  P.push([h - .035, t - .028], [h - .11, t - .004]);
  for (const s of [.62, .3, 0]) P.push([h * s, t + .022 * (1 - s * s)]);
  return P;
}
const fullSec = (half, z) => [...half.map(([x, y]) => [x, y, z]), ...half.slice(0, -1).reverse().map(([x, y]) => [-x, y, z])];
const LG = zs.map(z => fullSec(lowerHalf(z), z));
if (UTE) loft(LG, (i, k) => { const z = (zs[i] + zs[i + 1]) / 2, j = k < 9 ? k : 17 - k; return j >= 6 && z < CB - .006 ? ['matte', 'liner'] : ['paint', 'paint'] },
  p => { const z = p[2]; if (z > CB - .014 && z < CB + .001) return [0, .7, CB + .5]; if (z > TG - .001 && z < TG + .014) return [0, .7, TG - .3];
    if (inTray(z) && p[1] > FL + .02 && Math.abs(p[0]) < hw(z) - .085) return [p[0] * 1.5, p[1], z]; return [0, .6, clamp(z, -2.2, 2.2)] }, true);
else loft(LG, () => ['paint', 'paint'], p => [0, SUV ? .75 : SPORT ? .5 : .6, clamp(p[2], SUV ? -2.0 : HATCH ? -1.6 : SPORT ? -1.8 : -1.9, SUV ? 2.0 : HATCH ? 1.6 : SPORT ? 1.8 : 1.9)], true);
cap(LG[LG.length - 1], 'paint', 'paint', [0, 0, 1], true); cap(LG[0], 'paint', 'paint', [0, 0, -1], true);

// ---------- greenhouse ----------
const [GZ0, GZ1] = SPORT ? [-1.9, .82] : UTE ? [-.625, 1.06] : LUX ? [-2.46, 1.14] : SUV ? [-2.36, 1.08] : HATCH ? [-1.99, 1.0] : [-1.5, 1.02];
const gz = []; for (let z = GZ0; z <= GZ1 + 1e-6; z += UTE ? .1 : SUV ? .1 : HATCH ? .07 : .08) gz.push(+z.toFixed(4)); if (UTE) gz.push(-.6, -.58, -.56, -.535, -.5); if (HATCH) gz.push(-1.95, -1.91); if (LUX) gz.push(-2.43, -2.4, -2.37); else if (SUV) gz.push(-2.33, -2.3, -2.27);
for (let i = gz.length - 1; i > 0; i--) if (Math.abs(gz[i] - gz[i - 1]) < .01) gz.splice(i, 1); gz.push(GZ1); gz.sort((a, b) => a - b);
const belt = z => top(z) - .035;
function greenHalf(z) {
  const b = belt(z), r = Math.max(b, roof(z)), h = r - b, wB = hw(z) - .08, wR = SPORT ? .6 : UTE ? .74 : LUX ? .71 : SUV ? .72 : HATCH ? .63 : .655, P = [];
  const W = y => lerp(wB, wR, clamp((y - b) / ((SPORT ? 1.265 : UTE ? 1.805 : LUX ? 1.725 : SUV ? 1.695 : HATCH ? 1.43 : 1.42) - b), 0, 1) ** 1.15);
  const ys = [b, b + Math.min(.04, h * .2), b + h * .5, r - Math.min(.065, h * .3)];
  for (const y of ys) P.push([W(y), y]);
  const xe = W(r) - .05; P.push([xe, r - Math.min(.014, h * .1)]);
  for (const s of [.55, .25, 0]) P.push([xe * s, r + .018 * (1 - s * s) * clamp(h / .3, 0, 1)]);
  return P;
}
const GG = gz.map(z => fullSec(greenHalf(z), z)); const KH = 7; // half-section index of centre
const [WS, BL] = SPORT ? [-.12, -.88] : UTE ? [.22, -.535] : LUX ? [-.02, -2.18] : SUV ? [.02, -2.02] : HATCH ? [-.14, -1.64] : [-.1, -.9]; // windscreen ends / backlight starts
const [SW0, SW1, BP0, BP1] = SPORT ? [-1.3, .6, -.8, -.72] : UTE ? [-.5, .86, .1, .22] : LUX ? [-2.2, .9, -.25, -.11] : SUV ? [-2.1, .82, -.22, -.08] : HATCH ? [-1.48, .64, -.44, -.31] : [-1.22, .72, -.31, -.18]; // side windows z-range, B-pillar
function greenMat(i, k) { const z = (gz[i] + gz[i + 1]) / 2, j = k < KH ? k : 2 * KH - 1 - k; // j = quad index from belt (0) to centre (6)
  const side = z < SW1 && z > SW0, bp = z < BP1 && z > BP0 || (LUX ? z < -1.45 && z > -1.59 : SUV && z < -1.36 && z > -1.5); // SUV: + C-pillar before the third window
  if (j >= 4) { if (z > WS) return j === 4 ? ['glass', 'black'] : ['glass', 'glass']; if (z < BL) return j === 4 ? ['paint', 'paint'] : ['glass', 'glass']; return ['paint', 'paint'] }
  if (j === 0) return LUX && z < SW1 && z > SW0 ? ['glass', 'chrome'] : ['glass', 'black'];
  if (j === 3) return side || z > WS || LUX ? ['glass', 'black'] : ['paint', 'paint'];
  if (side) return bp ? ['glass', 'black'] : ['glass', 'glass'];
  return z > .3 || LUX ? ['glass', 'black'] : ['paint', 'paint'];
}
loft(GG, greenMat, p => UTE ? [0, 1.25, clamp(p[2], -.4, .5)] : SPORT ? [0, .85, clamp(p[2], -1.1, .2)] : [0, SUV ? 1.0 : .7, clamp(p[2], SUV ? -1.8 : HATCH ? -1.45 : -1, SUV ? .4 : HATCH ? .35 : .5)], false, false, CABIN ? (i, k) => { const j = k < KH ? k : 2 * KH - 1 - k; return j >= 1 && j <= 3 } : null);
// ---------- cabin (CABIN only) ----------
// oriented box: centre c, unit axes e[0..2], half sizes h; faces wound outward; skip = list of face indices to drop (5 = -ey bottom)
function obox(c, e, h, ck, skip = [5]) { const m = M.glass; const F = [[0, 1], [0, -1], [2, 1], [2, -1], [1, 1], [1, -1]];
  F.forEach(([ax, sg], fi) => { if (skip.includes(fi)) return; const n = e[ax].map(v => v * sg), [u, w] = [0, 1, 2].filter(a => a !== ax);
    const P = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => add3(add3(add3(c, e[ax], sg * h[ax]), e[u], a * h[u]), e[w], b * h[w]));
    const ids = P.map(p => m.v(p, n, COL[ck])); const fn = cross(sub(P[1], P[0]), sub(P[2], P[0]));
    if (dot(fn, n) > 0) m.i.push(ids[0], ids[1], ids[2], ids[0], ids[2], ids[3]); else m.i.push(ids[0], ids[2], ids[1], ids[0], ids[3], ids[2]) }) }
const tiltX = a => [[1, 0, 0], [0, Math.cos(a), Math.sin(a)], [0, -Math.sin(a), Math.cos(a)]]; // a > 0 leans the top toward +Z
if (CABIN) {
  // dark deck over the painted top of the lower body, inside the greenhouse (y follows the belt)
  // ute (v134): short dual cab (greenhouse z -.625…1.06, cab back wall at CB) → dash/wheel .08 forward, front seats just behind the B-pillar, rear bench against the back wall, seats .04 higher (taller cab)
  // sport (v147): 2-seat coupe — raked windscreen base at .82 → dash/wheel .2 back, seats under the roof peak (z -.5) and .04 lower (low seating), no rear bench, dark luggage shelf under the fastback glass
  const DZ = UTE ? .08 : LUXC ? .12 : SUVC ? .06 : SPORT ? -.2 : 0, FZ = UTE ? -.04 : LUXC ? -.18 : SUVC ? -.14 : SPORT ? -.5 : -.2, SY = UTE ? .04 : SUVC || LUXC ? .07 : SPORT ? -.04 : 0;
  const dz = SPORT ? [.8, .6, .35, .1, -.2, -.5, -.8, -1.1, -1.4, -1.65] : HATCH ? [1.0, .8, .6, .35, .1, -.2, -.5, -.8, -1.1, -1.4, -1.65, -1.88] : LUXC ? [1.1, .85, .6, .3, 0, -.35, -.7, -1.05, -1.4, -1.75, -2.05, -2.38] : SUVC ? [1.05, .8, .55, .3, 0, -.35, -.7, -1.05, -1.4, -1.75, -2.05, -2.28] : UTE ? [1.0, .8, .6, .35, .1, -.2, -.42, -.585] : [1.0, .8, .6, .35, .1, -.2, -.5, -.8, -1.1, -1.35, -1.5], m = M.glass, ids = dz.map(z => { const x = hw(z) - .085, y = top(z) + .026; return [m.v([x, y, z], [0, 1, 0], COL.cab), m.v([-x, y, z], [0, 1, 0], COL.cab)] });
  for (let i = 0; i < dz.length - 1; i++) { const [a, b] = ids[i], [c, d] = ids[i + 1]; m.i.push(a, c, b, b, c, d) }
  // dashboard: two stepped slabs under the windscreen + instrument hood on the driver's (right, -X) side
  const DS = UTE ? [0, 1, 5] : [5]; // ute: the dash slab ends sit against the doors (unseen) → dropped to stay within 6k
  obox([0, top(.72 + DZ) + .045, .72 + DZ], tiltX(0), [.72, .05, .09], 'dash', DS); obox([0, top(.55 + DZ) + .075, .54 + DZ], tiltX(.25), [.74, .055, .1], 'dash', DS);
  obox([-.37, top(.5 + DZ) + .135, .5 + DZ], tiltX(.35), [.17, .03, .06], 'dash');
  // steering wheel (RHD): 6-segment rim tilted toward the driver + column
  { const cz = .36 + DZ, cy = top(.36 + DZ) + .16 + SY * .5, cx = -.37, R = .17, tl = .5, ex = [1, 0, 0], ey = [0, Math.cos(tl), Math.sin(tl)], ez = [0, -Math.sin(tl), Math.cos(tl)];
    for (let k = 0; k < 6; k++) { const t = k / 6 * Math.PI * 2 + Math.PI / 6, r = [Math.cos(t), Math.sin(t)], tg = [-Math.sin(t), Math.cos(t)];
      const c = add3(add3([cx, cy, cz], ex, r[0] * R), ey, r[1] * R), a1 = add3(ex.map(v => v * tg[0]), ey, tg[1]), a2 = add3(ex.map(v => v * r[0]), ey, r[1]);
      obox(c, [norm(a1), norm(a2), ez], [R * .53, .016, .018], 'dash', [4, 5]) }
    obox([cx, cy - .02, cz + .12], [ex, ey, ez], [.03, .03, .1], 'dash', [4, 5]) }
  // front seats: backs leaning back + headrests
  for (const sx of [-.37, .37]) { obox([sx, top(FZ) + .12 + SY, FZ], tiltX(-.2), [.24, .15, .055], 'seat'); obox([sx, top(FZ - .05) + .33 + SY, FZ - .055], tiltX(-.15), [.125, .07, .045], 'seat', [5]) }
  // rear bench back + two headrests
  const RZ = HATCH ? -.98 : UTE ? -.5 : LUXC ? -1.22 : SUVC ? -1.12 : -1.02; // hatch: shorter cabin, bench just ahead of the boot; narrower body. ute: bench back against the cab wall
  if (!SPORT) { obox([0, top(RZ) + .07 + SY, RZ], tiltX(UTE ? -.12 : -.25), [HATCH ? .6 : SUVC || LUXC ? .68 : .66, SUVC || LUXC ? .13 : .1, .06], 'seat'); for (const sx of HATCH ? [-.38, .38] : [-.4, .4]) obox([sx, top(RZ - .04) + .225 + SY, RZ - .04], tiltX(UTE ? -.08 : -.2), [.12, .06, .045], 'seat') }
  if (SPORT) obox([0, top(-1.15) + .05, -1.15], tiltX(0), [.56, .012, .38], 'cab', [5]); // luggage shelf behind the seats (hides the empty boot under the fastback / quarter windows)
  if (HATCH) obox([0, top(-1.5) + .05, -1.5], tiltX(0), [.6, .012, .3], 'cab', [5]); // parcel shelf over the boot
  if (LUXC) obox([0, top(-1.85) + .12, -1.84], tiltX(0), [.66, .012, .5], 'cab', [5]); // lux: cargo cover under the quarter glass / tailgate
  if (SUVC) obox([0, top(-1.75) + .12, -1.74], tiltX(0), [.64, .012, .48], 'cab', [5]); // cargo cover behind the rear bench (hides the empty load space)
}

// ---------- ray-projected details ----------
function hit(o, d) { let best = null;
  for (const t of RAY) { const [a, b, c] = t.p; const e1 = sub(b, a), e2 = sub(c, a), pv = cross(d, e2), det = dot(e1, pv); if (Math.abs(det) < 1e-12) continue;
    const inv = 1 / det, tv = sub(o, a), u = dot(tv, pv) * inv; if (u < 0 || u > 1) continue; const qv = cross(tv, e1), v = dot(d, qv) * inv; if (v < 0 || u + v > 1) continue;
    const s = dot(e2, qv) * inv; if (s > 0 && (!best || s < best.s)) best = { s, p: add3(o, d, s), n: norm([0, 1, 2].map(q => t.n[0][q] * (1 - u - v) + t.n[1][q] * u + t.n[2][q] * v)) } }
  return best }
// view: 'front' | 'rear' | 'side' ; (u,v) are (x,y) for front/rear, (z,y) for side (left; mirrored for right)
function decal(view, u0, u1, v0, v1, nu, nv, ck, off = .004, shape = (u, v) => [u, v], both = true) {
  const sides = Array.isArray(both) ? both : both ? [1, -1] : [1];
  for (const sg of sides) { const g = [];
    for (let a = 0; a <= nu; a++) { const row = []; for (let b = 0; b <= nv; b++) {
      let [u, v] = shape(lerp(u0, u1, a / nu), lerp(v0, v1, b / nv));
      let o, d; if (view === 'front') { o = [u * sg, v, ZF + 1]; d = [0, 0, -1] } else if (view === 'rear') { o = [u * sg, v, ZR - 1]; d = [0, 0, 1] } else { o = [2 * sg, v, u]; d = [-sg, 0, 0] }
      const h = hit(o, d); row.push(h && !(UTE && h.s > 1.6) ? { /* ute: a ray that misses the near surface must not land far away */ p: add3(h.p, h.n, off), n: h.n } : null) } g.push(row) }
    const m = M.glass;
    for (let a = 0; a < nu; a++) for (let b = 0; b < nv; b++) { const q = [g[a][b], g[a + 1][b], g[a + 1][b + 1], g[a][b + 1]]; if (q.some(x => !x)) continue;
      const ids = q.map(x => m.v(x.p, x.n, COL[ck])); const fn = cross(sub(q[1].p, q[0].p), sub(q[2].p, q[0].p));
      if (dot(fn, q[0].n) > 0) m.i.push(ids[0], ids[1], ids[2], ids[0], ids[2], ids[3]); else m.i.push(ids[0], ids[2], ids[1], ids[0], ids[3], ids[2]) } }
}
function box(c, s, ck, mat) { const m = M[mat]; const [x, y, z] = c, [a, b, d] = s;
  const f = [[[1, 0, 0], [[a, -b, -d], [a, b, -d], [a, b, d], [a, -b, d]]], [[-1, 0, 0], [[-a, -b, d], [-a, b, d], [-a, b, -d], [-a, -b, -d]]], [[0, 1, 0], [[-a, b, -d], [-a, b, d], [a, b, d], [a, b, -d]]],
    [[0, -1, 0], [[-a, -b, d], [-a, -b, -d], [a, -b, -d], [a, -b, d]]], [[0, 0, 1], [[a, -b, d], [a, b, d], [-a, b, d], [-a, -b, d]]], [[0, 0, -1], [[-a, -b, -d], [-a, b, -d], [a, b, -d], [a, -b, -d]]]];
  for (const [n, q] of f) { const ids = q.map(p => m.v([x + p[0], y + p[1], z + p[2]], n, COL[ck])); m.i.push(ids[0], ids[2], ids[1], ids[0], ids[3], ids[2]) } }
if (LUX) {
const ld = (view, u0, u1, v0, v1, ...r) => decal(view, u0, u1, v0 + .04, v1 + .04, ...r); // body sits .04 higher than the first layout
// luxury SUV front: slim flat headlamps with a DRL line, wide mesh grille with a thin chrome surround, corner intakes, low bumper intake
ld('front', .42, .9, .79, .9, 7, 2, 'black', .003);
ld('front', .445, .885, .802, .888, 6, 2, 'head', .006);
ld('front', .46, .87, .802, .814, 5, 1, 'signw', .009);                                          // DRL line
ld('front', .445, .58, .835, .875, 2, 1, 'dish', .008);                                         // inner projector housing
ld('front', -.42, .42, .64, .82, 6, 2, 'chrome', .004, (u, v) => [u * (1 - (.82 - v) * .12), v], false);
ld('front', -.405, .405, .652, .808, 6, 2, 'grille', .007, (u, v) => [u * (1 - (.82 - v) * .12), v], false);
for (const yy of [.69, .73, .77]) ld('front', -.39, .39, yy, yy + .006, 6, 1, 'dish', .01, (u, v) => [u * (1 - (.82 - v) * .12), v], false);   // fine grille slats
ld('front', -.22, .22, .575, .63, 2, 1, 'plate', .009, (u, v) => [u, v], false);
ld('front', -.55, .55, .47, .555, 8, 1, 'grille', .004, (u, v) => [u, v], false);                // lower intake
ld('front', .62, .86, .5, .7, 2, 2, 'black', .004, (u, v) => [u + (v - .5) * .08, v]);          // corner intakes
ld('front', .645, .84, .52, .68, 2, 2, 'grille', .007, (u, v) => [u + (v - .5) * .08, v]);
ld('front', .66, .8, .655, .667, 2, 1, 'chrome', .01, (u, v) => [u + (v - .5) * .08, v]);
ld('front', -.45, .45, .445, .465, 6, 1, 'chrome', .006, (u, v) => [u, v], false);              // silver skid strip
// rear: slim tail lamps joined by a full-width smoked band across the tailgate, plate recess, black lower bumper, trapezoid exhausts
ld('rear', -.92, .92, .975, 1.055, 12, 1, 'black', .003, (u, v) => [u, v], false);
ld('rear', .36, .9, .985, 1.045, 6, 1, 'tail', .006);
ld('rear', .5, .88, 1.003, 1.023, 5, 1, 'tailhi', .009);
ld('rear', .38, .48, .99, 1.04, 1, 1, 'head', .008);
ld('rear', -.3, .3, .955, .968, 6, 1, 'chrome', .004, (u, v) => [u, v], false);
ld('rear', -.27, .27, .74, .87, 3, 1, 'plate', .005, (u, v) => [u, v], false);
ld('rear', -.88, .88, .45, .62, 8, 1, 'black', .004, (u, v) => [u, v], false);
ld('rear', -.45, .45, .455, .48, 6, 1, 'chrome', .006, (u, v) => [u, v], false);
ld('rear', .72, .82, .64, .665, 1, 1, 'tail', .007);
for (const s of [1, -1]) { box([s * .6, .54, ZR + .02], [.11, .03, .03], 'chrome', 'glass'); box([s * .6, .54, ZR - .011], [.095, .018, .002], 'black', 'glass') }
// side: chrome sill strip over a black sill, door shut lines, flush chrome handles, wing indicator, body-colour mirrors
ld('side', WR + RA + .02, WF - RA - .02, .43, .515, 10, 1, 'black', .004);
ld('side', WR + RA + .02, WF - RA - .02, .515, .535, 10, 1, 'chrome', .006);
for (const w of [WF, WR]) decal('side', -.1, Math.PI + .1, RA + .006, RA + .035, 12, 1, 'black', .005, (a, r) => [w + Math.cos(a) * r, HUB + Math.sin(a) * r]);
ld('side', 1.05, 1.064, .535, 1.08, 1, 6, 'black', .003, (u, v) => [u - (v - .535) * .1, v]);
ld('side', -.187, -.173, .535, 1.095, 1, 6, 'black', .003);
ld('side', -1.07, -1.056, .535, 1.1, 1, 6, 'black', .003, (u, v) => [u - (v - .535) * .2, v]);
ld('side', 1.25, 1.42, .97, .985, 2, 1, 'chrome', .004);                                       // wing accent
for (const z of [.38, -.73]) ld('side', z - .09, z + .09, 1.0, 1.02, 2, 1, 'chrome', .005);
for (const s of [1, -1]) { box([s * .89, 1.19, .9], [.05, .03, .035], 'black', 'glass'); box([s * .965, 1.24, .88], [.08, .055, .055], 'paint', 'paint'); box([s * .965, 1.24, .822], [.072, .047, .003], 'black', 'glass') }
// slim chrome roof rails, tailgate spoiler, rear wiper
for (const s of [1, -1]) { const x = s * .6; for (let z = -2.1; z < -.05; z += .42) { const z1 = Math.min(z + .42, -.05), y0 = roof(z), y1 = roof(z1), ym = (y0 + y1) / 2 + .03;
  box([x, ym, (z + z1) / 2], [.015, .012, (z1 - z) / 2 + .008], 'chrome', 'glass') } }
{ const zs = -2.27, ys = roof(zs) + .01; box([0, ys + .01, zs - .02], [.66, .011, .08], 'paint', 'paint'); box([0, ys, zs - .09], [.64, .007, .018], 'black', 'glass');
  const zw = -2.41, yw = roof(zw) + .01; box([.14, yw, zw], [.17, .007, .01], 'black', 'glass') }
} else if (SUV) {
// mid-size SUV: slim headlamps over a tall two-tier grille, silver skid plate, fog pods
decal('front', .4, .88, .74, .86, 7, 2, 'black', .003, (u, v) => [u, v + (u - .4) * .06]);
decal('front', .43, .85, .755, .845, 6, 2, 'head', .006, (u, v) => [u, v + (u - .4) * .06]);
decal('front', .46, .8, .755, .768, 4, 1, 'signw', .009, (u, v) => [u, v + (u - .4) * .06]);   // DRL strip
decal('front', .85, .88, .76, .845, 1, 2, 'amber', .006, (u, v) => [u, v + (u - .4) * .06]);
decal('front', -.4, .4, .6, .8, 6, 2, 'chrome', .004, (u, v) => [u * (1 - (.8 - v) * .25), v], false);
decal('front', -.37, .37, .615, .785, 6, 2, 'grille', .007, (u, v) => [u * (1 - (.8 - v) * .25), v], false);
decal('front', -.37, .37, .695, .705, 6, 1, 'chrome', .01, (u, v) => [u * (1 - (.8 - v) * .25), v], false);   // grille bar
decal('front', -.22, .22, .54, .6, 2, 1, 'plate', .009, (u, v) => [u, v], false);
decal('front', -.6, .6, .46, .53, 8, 1, 'grille', .004, (u, v) => [u, v], false);
decal('front', -.48, .48, .43, .465, 6, 1, 'chrome', .006, (u, v) => [u, v], false);          // skid plate
decal('front', .62, .82, .5, .58, 2, 1, 'black', .004); decal('front', .66, .79, .52, .56, 1, 1, 'head', .007);
// rear: tail lamps wrapping into the tailgate, chrome strip, plate recess, black bumper, skid plate, rear fog
decal('rear', .42, .9, .9, 1.04, 6, 2, 'black', .003, (u, v) => [u, v + (u - .42) * .04]);
decal('rear', .44, .88, .915, 1.025, 6, 2, 'tail', .006, (u, v) => [u, v + (u - .42) * .04]);
decal('rear', .62, .86, .95, .99, 4, 1, 'tailhi', .009, (u, v) => [u, v + (u - .42) * .04]);
decal('rear', .45, .58, .925, .955, 2, 1, 'head', .008);
decal('rear', -.44, .44, .96, .985, 6, 1, 'chrome', .004, (u, v) => [u, v], false);
decal('rear', -.27, .27, .72, .85, 3, 1, 'plate', .005, (u, v) => [u, v], false);
decal('rear', -.86, .86, .45, .6, 8, 1, 'black', .004, (u, v) => [u, v], false);
decal('rear', -.5, .5, .46, .5, 6, 1, 'chrome', .006, (u, v) => [u, v], false);
decal('rear', .7, .8, .53, .56, 1, 1, 'tail', .007);
// side: black sill cladding (skips the wheel openings), arch flares, door shut lines, handles, wing indicator
decal('side', WR + RA + .02, WF - RA - .02, .4, .53, 10, 2, 'black', .004);
decal('side', ZR + .16, WR - RA - .01, .44, .55, 2, 1, 'black', .004); decal('side', WF + RA + .01, ZF - .22, .46, .55, 2, 1, 'black', .004);
for (const w of [WF, WR]) decal('side', -.12, Math.PI + .12, RA + .006, RA + .08, 12, 1, 'black', .005, (a, r) => [w + Math.cos(a) * r, HUB + Math.sin(a) * r]);
decal('side', .975, .99, .53, 1.07, 1, 6, 'black', .003, (u, v) => [u - (v - .53) * .1, v]);
decal('side', -.157, -.143, .53, 1.08, 1, 6, 'black', .003);
decal('side', -.937, -.923, .53, 1.08, 1, 6, 'black', .003, (u, v) => [u - (v - .53) * .26, v]);
decal('side', 1.1, 1.2, .95, .98, 1, 1, 'amber', .004);
for (const z of [.25, -.6]) decal('side', z - .075, z + .075, .99, 1.015, 2, 1, 'chrome', .005);
for (const s of [1, -1]) { box([s * .9, 1.13, .82], [.05, .03, .035], 'black', 'glass'); box([s * .975, 1.18, .8], [.075, .06, .055], 'paint', 'paint'); box([s * .975, 1.18, .745], [.07, .055, .003], 'black', 'glass') }
// roof rails (segments following the roof), rear spoiler over the tailgate, rear wiper, twin exhausts
for (const s of [1, -1]) { const x = s * .6; for (let z = -2.0; z < -.15; z += .37) { const z1 = Math.min(z + .37, -.15), y0 = roof(z), y1 = roof(z1), ym = (y0 + y1) / 2 + .05;
  box([x, ym, (z + z1) / 2], [.02, .018, (z1 - z) / 2 + .008], 'black', 'glass') }
  for (const z of [-1.95, -.25]) box([x, roof(z) + .02, z], [.022, .025, .05], 'black', 'glass') }
{ const zs = -2.13, ys = roof(zs) + .012; box([0, ys + .012, zs - .03], [.66, .012, .09], 'paint', 'paint'); box([0, ys + .002, zs - .1], [.64, .008, .02], 'black', 'glass');
  const zw = -2.33, yw = roof(zw) + .012; box([.14, yw, zw], [.18, .007, .01], 'black', 'glass');
  for (const s of [1, -1]) { box([s * .55, .49, ZR + .03], [.05, .032, .03], 'chrome', 'glass'); box([s * .55, .49, ZR], [.036, .02, .002], 'black', 'glass') } }
} else if (UTE) {
// dual-cab ute front: big two-tier grille with chrome bars, slim swept headlamps + DRL, black bumper, skid plate, fog pods, plate
decal('front', .44, .9, .86, .99, 7, 2, 'black', .003, (u, v) => [u, v + (u - .44) * .05]);
decal('front', .47, .87, .875, .975, 6, 2, 'head', .006, (u, v) => [u, v + (u - .44) * .05]);
decal('front', .5, .82, .875, .888, 4, 1, 'signw', .009, (u, v) => [u, v + (u - .44) * .05]);   // DRL strip
decal('front', .87, .9, .88, .97, 1, 2, 'amber', .006, (u, v) => [u, v + (u - .44) * .05]);
decal('front', -.44, .44, .7, .99, 6, 3, 'chrome', .004, (u, v) => [u * (1 - (.99 - v) * .15), v], false);
decal('front', -.41, .41, .715, .975, 6, 3, 'grille', .007, (u, v) => [u * (1 - (.99 - v) * .15), v], false);
for (const yb_ of [.8, .89]) decal('front', -.41, .41, yb_, yb_ + .018, 6, 1, 'chrome', .01, (u, v) => [u * (1 - (.99 - v) * .15), v], false);   // grille bars
decal('front', -.95, .95, .6, .7, 10, 1, 'black', .004, (u, v) => [u, v], false);                // bumper
decal('front', -.42, .42, .61, .66, 6, 1, 'grille', .007, (u, v) => [u, v], false);                // lower intake
decal('front', -.24, .24, .665, .7, 2, 1, 'plate', .009, (u, v) => [u, v], false);
decal('front', .6, .78, .62, .68, 2, 1, 'black', .006); decal('front', .64, .75, .635, .668, 1, 1, 'head', .009);
box([0, .58, ZF - .08], [.5, .025, .1], 'chrome', 'glass');                                        // skid plate
// rear: vertical tail lamps on the tray corners, tailgate handle + plate, chrome step bumper with tow hitch
decal('rear', .72, .915, .78, 1.1, 2, 4, 'black', .003);
decal('rear', .735, .905, .795, 1.085, 2, 4, 'tail', .006);
decal('rear', .74, .9, .97, 1.07, 2, 2, 'tailhi', .009);
decal('rear', .74, .9, .86, .92, 2, 1, 'head', .008);
decal('rear', .74, .9, .81, .845, 2, 1, 'amber', .008);
decal('rear', -.12, .12, 1.02, 1.06, 2, 1, 'black', .004, (u, v) => [u, v], false);
decal('rear', -.1, .1, 1.028, 1.05, 2, 1, 'chrome', .007, (u, v) => [u, v], false);
decal('rear', -.27, .27, .7, .82, 3, 1, 'plate', .005, (u, v) => [u, v], false);
decal('rear', -.8, .8, .97, .985, 8, 1, 'black', .004, (u, v) => [u, v], false);                  // tailgate seam
box([0, .55, ZR - .035], [.92, .065, .07], 'chrome', 'glass'); box([0, .6, ZR - .035 - .072], [.3, .01, .002], 'black', 'glass');
box([0, .47, ZR - .12], [.04, .03, .08], 'black', 'glass');                                        // tow hitch
// side: arch flares, lower cladding, door shut lines, cab/tray gap, handles, wing indicator, mirrors, side steps
for (const w of [WF, WR]) decal('side', -.12, Math.PI + .12, RA + .006, RA + .09, 12, 1, 'black', .005, (a, r) => [w + Math.cos(a) * r, HUB + Math.sin(a) * r]);
decal('side', WR + RA + .02, WF - RA - .02, .5, .6, 10, 1, 'black', .004);
decal('side', TG + .05, WR - RA - .01, .58, .66, 2, 1, 'black', .004); decal('side', WF + RA + .01, ZF - .25, .6, .68, 2, 1, 'black', .004);
decal('side', 1.02, 1.034, .6, 1.17, 1, 6, 'black', .003, (u, v) => [u - (v - .6) * .08, v]);
decal('side', .143, .157, .6, 1.17, 1, 6, 'black', .003);
decal('side', -.597, -.583, .6, 1.17, 1, 6, 'black', .003);
decal('side', CB - .045, CB - .025, .58, 1.17, 1, 6, 'black', .004);                                // gap between cab and tub
decal('side', 1.2, 1.3, 1.02, 1.05, 1, 1, 'amber', .004);
for (const z of [.4, -.4]) decal('side', z - .075, z + .075, 1.06, 1.085, 2, 1, 'chrome', .005);
for (const s of [1, -1]) { box([s * .9, 1.23, .92], [.05, .03, .035], 'black', 'glass'); box([s * .99, 1.28, .9], [.085, .075, .06], 'black', 'glass'); box([s * .99, 1.28, .839], [.077, .066, .003], 'black', 'glass');
  box([s * .97, .47, (WR + RA + WF - RA) / 2], [.07, .018, (WF - RA - WR - RA) / 2 - .06], 'black', 'glass');                    // side step
  for (const z of [WR + RA + .15, (WR + WF) / 2, WF - RA - .15]) box([s * .91, .49, z], [.02, .03, .02], 'black', 'glass') }
// tray: wheel tubs, sports bar (two hoops tied by a top bar), single exhaust
for (const s of [1, -1]) { const hx = hw(WR) - .21; box([s * hx, FL + .1, WR], [.1, .1, .46], 'liner', 'matte');
  const x = s * (hw(CB - .25) - .06); box([x, 1.36, CB - .2], [.035, .19, .035], 'black', 'glass'); box([x, 1.36, CB - .6], [.035, .19, .035], 'black', 'glass');
  box([x, 1.565, CB - .4], [.035, .035, .235], 'black', 'glass') }
box([0, 1.565, CB - .2], [hw(CB - .25) - .06, .035, .035], 'black', 'glass');
box([0, 1.565, CB - .6], [hw(CB - .25) - .06, .025, .025], 'black', 'glass');
box([-.6, .47, ZR + .15], [.04, .035, .12], 'chrome', 'glass'); box([-.6, .47, ZR + .03], [.028, .022, .002], 'black', 'glass');
} else if (SPORT) {
// GT coupe front: slim swept headlamps with DRL blade, small upper slot, big lower intake with mesh + splitter, side intakes
decal('front', .36, .86, .535, .625, 7, 2, 'black', .003, (u, v) => [u, v + (u - .36) * .07]);
decal('front', .39, .83, .548, .614, 6, 2, 'head', .006, (u, v) => [u, v + (u - .36) * .07]);
decal('front', .44, .8, .548, .558, 4, 1, 'signw', .009, (u, v) => [u, v + (u - .36) * .07]);   // DRL blade
decal('front', -.3, .3, .5, .55, 6, 1, 'grille', .006, (u, v) => [u * (1 - (.55 - v) * .5), v], false);
decal('front', -.62, .62, .3, .46, 10, 2, 'black', .004, (u, v) => [u * (1 - (.46 - v) * .45), v], false);
decal('front', -.58, .58, .315, .445, 10, 2, 'grille', .007, (u, v) => [u * (1 - (.46 - v) * .45), v], false);
decal('front', -.18, .18, .4, .45, 2, 1, 'plate', .01, (u, v) => [u, v], false);
decal('front', .66, .84, .32, .44, 2, 1, 'black', .004, (u, v) => [u - (v - .32) * .3, v]); decal('front', .69, .81, .335, .425, 1, 1, 'grille', .007, (u, v) => [u - (v - .32) * .3, v]);
box([0, .25, ZF - .1], [.6, .01, .07], 'black', 'glass');                                          // front splitter
// rear: slim tail lamps joined by a full-width light bar, ducktail lip, plate, black diffuser with fins, quad exhausts
decal('rear', .34, .86, .69, .78, 6, 2, 'black', .003, (u, v) => [u, v + (u - .34) * .05]);
decal('rear', .36, .84, .7, .77, 6, 2, 'tail', .006, (u, v) => [u, v + (u - .34) * .05]);
decal('rear', .5, .82, .728, .748, 4, 1, 'tailhi', .009, (u, v) => [u, v + (u - .34) * .05]);
decal('rear', -.36, .36, .726, .741, 6, 1, 'tail', .006, (u, v) => [u, v], false);                  // light bar
decal('rear', .37, .48, .704, .722, 2, 1, 'head', .008);
decal('rear', -.25, .25, .5, .62, 3, 1, 'plate', .005, (u, v) => [u, v], false);
decal('rear', -.8, .8, .3, .45, 10, 2, 'black', .004, (u, v) => [u, v], false);
for (const x of [-.24, -.08, .08, .24]) decal('rear', x - .012, x + .012, .3, .43, 1, 1, 'grille', .007, (u, v) => [u, v], false);   // diffuser fins
{ const zl = -2.02, yl = top(zl) + .01; box([0, yl, zl], [hw(zl) - .16, .012, .1], 'paint', 'paint') }                              // ducktail lip
for (const s of [1, -1]) for (const x of [.47, .6]) { box([s * x, .37, ZR + .012], [.042, .032, .03], 'chrome', 'glass'); box([s * x, .37, ZR - .019], [.03, .021, .002], 'black', 'glass') }
// side: skirts, long door shut lines, flush handle, intake behind the front wheel, quarter-glass trim
decal('side', WR + RA + .02, WF - RA - .02, .25, .32, 10, 1, 'black', .004);
decal('side', .887, .901, .32, .77, 1, 6, 'black', .003, (u, v) => [u - (v - .32) * .12, v]);
decal('side', -.577, -.563, .32, .82, 1, 6, 'black', .003, (u, v) => [u + (v - .32) * .08, v]);
decal('side', -.47, -.33, .74, .755, 2, 1, 'chrome', .005);
decal('side', .62, .82, .42, .56, 2, 2, 'black', .004, (u, v) => [u - (v - .42) * .5, v]);
decal('side', .64, .8, .44, .54, 2, 1, 'grille', .007, (u, v) => [u - (v - .42) * .5, v]);
for (const s of [1, -1]) { box([s * .84, .86, .52], [.045, .02, .03], 'black', 'glass'); box([s * .91, .9, .5], [.075, .045, .05], 'paint', 'paint'); box([s * .91, .9, .449], [.065, .036, .003], 'black', 'glass') }
} else if (!HATCH) {
// headlamps: wrap round the front corners, slanted inner edge; amber indicator at the outer end
decal('front', .36, .84, .615, .735, 7, 2, 'black', .003, (u, v) => [u, v + (u - .36) * .05]);
decal('front', .39, .8, .63, .72, 6, 2, 'head', .006, (u, v) => [u, v + (u - .36) * .05]);
decal('front', .8, .835, .64, .72, 1, 2, 'amber', .006, (u, v) => [u, v + (u - .36) * .05]);
// grille (chrome surround + black mesh), lower intake, fog-light pods
decal('front', -.36, .36, .5, .655, 6, 2, 'chrome', .004, (u, v) => [u, v], false);
decal('front', -.33, .33, .515, .64, 6, 2, 'grille', .007, (u, v) => [u, v], false);
decal('front', -.55, .55, .33, .41, 8, 1, 'grille', .004, (u, v) => [u, v], false);
decal('front', .58, .74, .38, .44, 2, 1, 'black', .004);
// tail lamps (wrap round rear corners) with reverse-light strip, chrome trunk strip, plate, diffuser
decal('rear', .38, .815, .725, .885, 6, 2, 'black', .003, (u, v) => [u, v - (u - .38) * .04]);
decal('rear', .4, .8, .74, .875, 6, 2, 'tail', .006, (u, v) => [u, v - (u - .4) * .04]);
decal('rear', .58, .79, .8, .845, 4, 1, 'tailhi', .009, (u, v) => [u, v - (u - .4) * .04]);
decal('rear', .4, .56, .745, .78, 2, 1, 'head', .008);
decal('rear', -.4, .4, .79, .82, 6, 1, 'chrome', .004, (u, v) => [u, v], false);
decal('rear', -.27, .27, .5, .63, 3, 1, 'plate', .005, (u, v) => [u, v], false);
decal('rear', -.7, .7, .34, .43, 8, 1, 'black', .004, (u, v) => [u, v], false);
// side: skirts, door shut lines, front-wing indicator, door handles
decal('side', WR + RA + .02, WF - RA - .02, .3, .37, 10, 1, 'black', .004);
for (const z of [.93, -.25, -.88]) decal('side', z - .007, z + .007, .37, .93, 1, 6, 'black', .003, (u, v) => [u - (v - .37) * (z > 0 ? .1 : z < -.5 ? -.12 : 0), v]);
decal('side', .96, 1.06, .78, .81, 1, 1, 'amber', .004);
for (const z of [.12, -.82]) decal('side', z - .07, z + .07, .855, .88, 2, 1, 'chrome', .005);
for (const s of [1, -1]) { box([s * .89, 1.0, .8], [.05, .025, .03], 'black', 'glass'); box([s * .96, 1.05, .78], [.075, .055, .05], 'paint', 'paint'); box([s * .96, 1.05, .73], [.065, .045, .003], 'black', 'glass') }
} else {
// hot hatch: slim swept headlamps, narrow upper grille slot, big lower intake with fog pods, front plate
decal('front', .33, .83, .585, .7, 7, 2, 'black', .003, (u, v) => [u, v + (u - .33) * .07]);
decal('front', .36, .8, .6, .685, 6, 2, 'head', .006, (u, v) => [u, v + (u - .33) * .07]);
decal('front', .41, .74, .6, .612, 4, 1, 'signw', .009, (u, v) => [u, v + (u - .33) * .07]);   // DRL strip
decal('front', .8, .83, .6, .685, 1, 2, 'amber', .006, (u, v) => [u, v + (u - .33) * .07]);
decal('front', -.33, .33, .6, .655, 6, 1, 'grille', .006, (u, v) => [u, v], false);
decal('front', -.52, .52, .35, .53, 8, 2, 'grille', .004, (u, v) => [u * (1 - (.53 - v) * .35), v], false);
decal('front', -.2, .2, .43, .5, 2, 1, 'plate', .009, (u, v) => [u, v], false);
decal('front', .6, .76, .37, .45, 2, 1, 'black', .004); decal('front', .63, .73, .39, .43, 1, 1, 'head', .007);
// rear: wrap-round tail lamps, black tailgate band between them, plate on the tailgate, diffuser
decal('rear', .4, .85, .71, .9, 6, 2, 'black', .003, (u, v) => [u, v + (u - .4) * .05]);
decal('rear', .42, .83, .725, .885, 6, 2, 'tail', .006, (u, v) => [u, v + (u - .4) * .05]);
decal('rear', .55, .8, .83, .862, 4, 1, 'tailhi', .009, (u, v) => [u, v + (u - .4) * .05]);
decal('rear', .43, .55, .74, .77, 2, 1, 'head', .008);
decal('rear', -.4, .4, .79, .87, 6, 1, 'black', .004, (u, v) => [u, v], false);
decal('rear', -.25, .25, .6, .72, 3, 1, 'plate', .005, (u, v) => [u, v], false);
decal('rear', -.74, .74, .35, .46, 8, 1, 'black', .004, (u, v) => [u, v], false);
// side: black skirts + arch cladding strip, door shut lines (5-door), wing indicator, handles
decal('side', WR + RA + .02, WF - RA - .02, .29, .37, 10, 1, 'black', .004);
decal('side', ZR + .12, WR - RA - .01, .3, .4, 2, 1, 'black', .004); decal('side', WF + RA + .01, ZF - .2, .3, .38, 2, 1, 'black', .004);
decal('side', .773, .787, .4, .92, 1, 6, 'black', .003, (u, v) => [u - (v - .4) * .12, v]);
decal('side', -.387, -.373, .37, .93, 1, 6, 'black', .003);
decal('side', -1.0, -.986, .63, .93, 1, 4, 'black', .003, (u, v) => [u + (v - .63) * .1, v]);
decal('side', .86, .94, .73, .76, 1, 1, 'amber', .004);
for (const z of [.03, -.9]) decal('side', z - .065, z + .065, .83, .853, 2, 1, 'chrome', .005);
for (const s of [1, -1]) { box([s * .86, .97, .74], [.05, .025, .03], 'black', 'glass'); box([s * .935, 1.02, .72], [.072, .052, .048], 'paint', 'paint'); box([s * .935, 1.02, .672], [.062, .042, .003], 'black', 'glass') }
// roof spoiler over the tailgate, rear wiper, twin exhaust tips
{ const zs = -1.66, ys = roof(zs) + .012; box([0, ys + .012, zs - .03], [.6, .012, .09], 'paint', 'paint'); box([0, ys + .002, zs - .1], [.58, .008, .02], 'black', 'glass');
  const zw = -1.935, yw = roof(zw) + .012; box([.13, yw, zw], [.17, .007, .01], 'black', 'glass'); box([0, yw - .006, zw - .01], [.02, .015, .015], 'black', 'glass');
  for (const s of [1, -1]) { box([s * .5, .395, ZR - .012], [.05, .032, .03], 'chrome', 'glass'); box([s * .5, .395, ZR - .043], [.036, .02, .002], 'black', 'glass') } }
}
// underside + arch liners (stop see-through under the car)
box([0, UTE ? .6 : LUX ? .6 : SUV ? .52 : HATCH ? .42 : SPORT ? .36 : .44, 0], SPORT ? [.74, .1, 1.62] : UTE ? [.82, .12, 2.3] : LUX ? [.82, .12, 2.15] : SUV ? [.8, .12, 2.05] : HATCH ? [.72, .11, 1.68] : [.74, .11, 1.95], 'black', 'glass');
for (const w of [WF, WR]) { const G = []; for (let a = 0; a <= 14; a++) { const t = lerp(-.25, Math.PI + .25, a / 14); const row = [];
  for (const x of SPORT ? [-.88, .88] : UTE ? [-.92, .92] : LUX ? [-.92, .92] : SUV ? [-.9, .9] : HATCH ? [-.83, .83] : [-.86, .86]) row.push([x, HUB + Math.sin(t) * (RA - .01), w + Math.cos(t) * (RA - .01)]); G.push(row) }
  if (UTE) for (const s of [1, -1]) loft(G.map(r => [[s * .6, r[0][1], r[0][2]], [s * .92, r[0][1], r[0][2]]]), () => ['glass', 'black'], p => [p[0], HUB, w], false, true); // ute: per-side liners (a full-width one would poke up through the tray floor)
  else loft(G, () => ['glass', 'black'], p => [p[0], HUB, w], false, true) }

// ---------- taxi variant: checker band on the doors, roof sign with pixel 'TAXI' lettering ----------
if (VAR === 'taxi') {
  const z0 = WR + RA + .1, z1 = WF - RA - .1, n = 18, dz = (z1 - z0) / n, y0 = .56, dy = .045;
  if (CABIN) { decal('side', z0, z1, y0, y0 + 2 * dy, 6, 1, 'signw', .005);   // cabin budget: one white strip + black cells on top
    for (let r = 0; r < 2; r++) for (let c = 0; c < n; c++) if ((r + c) % 2) decal('side', z0 + c * dz, z0 + (c + 1) * dz, y0 + r * dy, y0 + (r + 1) * dy, 1, 1, 'black', .007) }
  else for (let r = 0; r < 2; r++) for (let c = 0; c < n; c++) decal('side', z0 + c * dz, z0 + (c + 1) * dz, y0 + r * dy, y0 + (r + 1) * dy, 1, 1, (r + c) % 2 ? 'black' : 'signw', .005);
  const ry = roof(-.35) + .005; // sign sits on the roof, centred just behind the B-pillar
  box([0, ry + .015, -.35], [.3, .015, .13], 'black', 'glass');                  // base / mounts
  box([0, ry + .1, -.35], [.34, .07, .11], 'paint', 'paint');                    // yellow shell
  box([0, ry + .1, -.35], [.3, .055, .114], 'signw', 'glass');                   // light panels (front/back faces show)
  const F = { T: ['111', '010', '010', '010', '010'], A: ['010', '101', '111', '101', '101'], X: ['101', '101', '010', '101', '101'], I: ['1', '1', '1', '1', '1'] };
  const px = .021, word = ['T', 'A', 'X', 'I']; let wid = 0; for (const ch of word) wid += F[ch][0].length * px + px; wid -= px;
  for (const sz of [1, -1]) { let x0 = -wid / 2;
    for (const ch of word) { const g = F[ch]; for (let r = 0; r < 5; r++) for (let c = 0; c < g[r].length; c++) if (g[r][c] === '1') {
      const x = (x0 + (c + .5) * px) * sz, y = ry + .1 + (2 - r) * px, z = -.35 + sz * .1155, h = px * .46, m = M.glass;
      const ids = [[-h, -h], [h, -h], [h, h], [-h, h]].map(([a, b]) => m.v([x + a, y + b, z], [0, 0, sz], COL.black));
      if (sz > 0) m.i.push(ids[0], ids[1], ids[2], ids[0], ids[2], ids[3]); else m.i.push(ids[0], ids[2], ids[1], ids[0], ids[3], ids[2]) }
      x0 += g[0].length * px + px } }
}

// ---------- police variant (generic state-police look): white body, 3-row blue/white checker band, pixel 'POLICE' on the
// front doors (reads correctly on both sides), roof light bar (red | blue lenses; vehicles.js lays its flashing siren over them) ----------
if (VAR === 'police') {
  const z0 = WR + RA + .08, z1 = WF - RA - .08, n = 18, dz = (z1 - z0) / n, y0 = .5, dy = .042;
  for (let r = 0; r < 3; r++) for (let c = 0; c < n; c++) if ((r + c) % 2) decal('side', z0 + c * dz, z0 + (c + 1) * dz, y0 + r * dy, y0 + (r + 1) * dy, 1, 1, 'qblue', .005);
  decal('side', z0, z1, y0 + 3 * dy, y0 + 3 * dy + .012, 6, 1, 'qblue', .005);   // thin top rule
  const F = { P: ['110', '101', '110', '100', '100'], O: ['111', '101', '101', '101', '111'], L: ['100', '100', '100', '100', '111'], I: ['1', '1', '1', '1', '1'], C: ['111', '100', '100', '100', '111'], E: ['111', '100', '110', '100', '111'] };
  const px = .04, word = 'POLICE'.split(''); let wid = 0; for (const ch of word) wid += F[ch][0].length * px + px; wid -= px;
  const zc = .34, ly0 = .665; // front door centre
  // rectangles: horizontal runs per row, merged downwards when the same span continues
  const rects = []; let x0 = 0;
  for (const ch of word) { const g = F[ch], open = {};
    for (let r = 0; r < 5; r++) { const row = g[r] + '0'; let st = -1; const now = {};
      for (let c = 0; c < row.length; c++) { if (row[c] === '1' && st < 0) st = c; if (row[c] !== '1' && st >= 0) { const k = st + ':' + c; if (open[k]) { open[k].r1 = r; now[k] = open[k] } else { const R = { c0: x0 + st, c1: x0 + c, r0: r, r1: r }; rects.push(R); now[k] = R } st = -1 } }
      for (const k in open) delete open[k]; Object.assign(open, now) }
    x0 += g[0].length + 1 }
  for (const sg of [1, -1]) for (const R of rects) { // left side reads towards -z, right side towards +z
    const a = -wid / 2 + R.c0 * px, b = -wid / 2 + R.c1 * px, u0 = sg > 0 ? zc - b : zc + a, u1 = sg > 0 ? zc - a : zc + b;
    decal('side', u0, u1, ly0 + (4 - R.r1) * px, ly0 + (5 - R.r0) * px, 1, 1, 'qblue', .006, (u, v) => [u, v], [sg]) }
  const ry = roof(-.2) + .004;
  box([0, ry + .014, -.2], [.46, .014, .08], 'black', 'glass');                   // feet / base
  box([.285, ry + .065, -.2], [.27, .04, .11], 'lensr', 'glass');                // left (+X) red lens
  box([-.285, ry + .065, -.2], [.27, .04, .11], 'lensb', 'glass');               // right blue lens
  box([0, ry + .065, -.2], [.025, .043, .113], 'black', 'glass');                // centre divider
}

// ---------- wheel (left: outer face +X) ----------
function wheel(sg) { const m = new Mesh(), S = HATCH || SUVC || LUXC || (SPORT && CABIN) ? 14 : CABIN && VAR !== 'sedan' ? 16 : 18, f = TR / .33; // taxi/police: 16 sides, hatch (smaller wheels, v127 cabin): 14 sides keep the cabin within the 6k budget
  const ring = (prof0, ck, flat) => { // prof: [[r, x]...] revolved round X
    const prof = HATCH || SUV || UTE || SPORT ? prof0.map(([r, x]) => [r * f, x]) : prof0;
    for (let s = 0; s < prof.length - 1; s++) { const [r0, x0] = prof[s], [r1, x1] = prof[s + 1]; const pn = norm([-(r1 - r0), x1 - x0]); // (nx, nr)
      const base = m.p.length / 3;
      for (let a = 0; a <= S; a++) { const t = a / S * Math.PI * 2, cy = Math.cos(t), sz = Math.sin(t);
        for (const [r, x] of [[r0, x0], [r1, x1]]) m.v([x * sg, r * cy, r * sz], [pn[0] * sg, pn[1] * cy, pn[1] * sz], COL[ck]) }
      for (let a = 0; a < S; a++) { const i = base + a * 2; const A = [i, i + 1, i + 3], B = [i, i + 3, i + 2];
        for (const T of [A, B]) { const P = T.map(j => m.p.slice(j * 3, j * 3 + 3)), Nn = m.n.slice(T[0] * 3, T[0] * 3 + 3);
          const fn = cross(sub(P[1], P[0]), sub(P[2], P[0])); if (dot(fn, Nn) >= 0) m.i.push(...T); else m.i.push(T[0], T[2], T[1]) } } } };
  ring([[.215, .108], [.29, .112], [.318, .1], [TR, .065], [TR, -.065], [.318, -.1], [.29, -.112], [.215, -.108]], 'tire');
  ring([[.215, -.108], [0, -.06]], 'dish');
  ring([[.225, .1], [.215, .108]], 'rim'); ring([[.215, .095], [.19, .075], [.075, .05], [.04, .07], [0, .072]], 'dish');
  // 5 spokes (hatch: 10 thinner split spokes)
  const NS = SPORT ? 7 : LUX ? 10 : SUV || UTE ? 6 : HATCH ? 10 : 5, SPK = LUX ? [[.05 * f, .03, .072], [.21 * f, .019, .086]] : SPORT ? [[.05 * f, .034, .072], [.205 * f, .02, .086]] : SUV || UTE ? [[.05 * f, .045, .072], [.2 * f, .03, .086]] : HATCH ? [[.05 * f, .026, .072], [.2 * f, .016, .086]] : [[.05, .05, .072], [.2, .03, .086]];
  for (let k = 0; k < NS; k++) { const t0 = k / NS * Math.PI * 2; const P = [];
    for (const [r, w, x] of SPK) for (const s of [-1, 1]) { const t = t0 + s * w / r * .9; P.push([x * sg, r * Math.cos(t), r * Math.sin(t)]) }
    const n = [sg, 0, 0], ids = P.map(p => m.v(p, n, COL.rim)); const fn = cross(sub(P[1], P[0]), sub(P[2], P[0]));
    if (dot(fn, n) > 0) m.i.push(ids[0], ids[1], ids[2], ids[1], ids[3], ids[2]); else m.i.push(ids[0], ids[2], ids[1], ids[1], ids[2], ids[3]) }
  ring([[.03, .088], [0, .089]], 'rim');
  return m }

// ---------- write glTF ----------
const doc = new Document(); const buf = doc.createBuffer();
const mat = { paint: doc.createMaterial('paint').setBaseColorFactor(VAR === 'taxi' ? [.91, .58, .01, 1] : VAR === 'police' ? [.93, .94, .95, 1] : [.5, .5, .52, 1]).setMetallicFactor(.55).setRoughnessFactor(.3),
  glass: doc.createMaterial('glass').setBaseColorFactor([1, 1, 1, 1]).setMetallicFactor(.9).setRoughnessFactor(.1),
  ...(M.win.tris() ? { window: doc.createMaterial('window').setBaseColorFactor([.05, .065, .075, .68]).setAlphaMode('BLEND').setMetallicFactor(0).setRoughnessFactor(.04) } : {}),
  ...(M.matte.tris() ? { liner: doc.createMaterial('liner').setBaseColorFactor([1, 1, 1, 1]).setMetallicFactor(0).setRoughnessFactor(.95) } : {}),
  wheel: doc.createMaterial('wheel').setBaseColorFactor([1, 1, 1, 1]).setMetallicFactor(.3).setRoughnessFactor(.55) };
const prim = (m, mk, colours) => { const p = doc.createPrimitive().setMaterial(mat[mk])
  .setAttribute('POSITION', doc.createAccessor().setType('VEC3').setArray(new Float32Array(m.p)).setBuffer(buf))
  .setAttribute('NORMAL', doc.createAccessor().setType('VEC3').setArray(new Float32Array(m.n)).setBuffer(buf))
  .setIndices(doc.createAccessor().setType('SCALAR').setArray(new Uint32Array(m.i)).setBuffer(buf));
  if (colours) p.setAttribute('COLOR_0', doc.createAccessor().setType('VEC3').setArray(new Float32Array(m.c)).setBuffer(buf)); return p };
const top_ = doc.createNode('car_' + VAR);
const bodyMesh = doc.createMesh('body').addPrimitive(prim(M.paint, 'paint', false)).addPrimitive(prim(M.glass, 'glass', true));
if (M.matte.tris()) bodyMesh.addPrimitive(prim(M.matte, 'liner', true));
if (M.win.tris()) bodyMesh.addPrimitive(prim(M.win, 'window', false));
top_.addChild(doc.createNode('body').setMesh(bodyMesh));
let tris = M.paint.tris() + M.glass.tris() + M.matte.tris() + M.win.tris();
for (const [nm, x, z] of [['wheel-front-left', TRACK, WF], ['wheel-front-right', -TRACK, WF], ['wheel-back-left', TRACK, WR], ['wheel-back-right', -TRACK, WR]]) {
  const w = wheel(x > 0 ? 1 : -1); tris += w.tris(); top_.addChild(doc.createNode(nm).setTranslation([x, HUB, z]).setMesh(doc.createMesh(nm).addPrimitive(prim(w, 'wheel', true)))) }
doc.createScene('s').addChild(top_);
await doc.transform(prune(), dedup(), quantize(), meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
await new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder }).write(out, doc);
console.log('paint', M.paint.tris(), 'glass/trim', M.glass.tris(), 'window', M.win.tris(), 'total tris', tris, 'size', fs.statSync(out).size);
