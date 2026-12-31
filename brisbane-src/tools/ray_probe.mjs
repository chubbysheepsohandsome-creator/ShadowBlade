// v208 scratch probe: ray-casts assets/car_super.glb's body (window skipped) to find cabin faces. usage: node tools/ray_probe.mjs fwd|down
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
const doc = await io.read('assets/car_super.glb');
const tris = [];
for (const n of doc.getRoot().listNodes()) { const m = n.getMesh(); if (!m || n.getName() !== 'body') continue; const W = n.getWorldMatrix();
  console.log('node', n.getName(), 'top world', doc.getRoot().listNodes().find(x=>x.getName()==='car_super').getWorldMatrix().join(','));
  for (const p of m.listPrimitives()) { const mat = p.getMaterial().getName(); const A = p.getAttribute('POSITION'), I = p.getIndices().getArray(), v = [0,0,0], P = [];
    for (let i = 0; i < A.getCount(); i++) { A.getElement(i, v); P.push([W[0]*v[0]+W[4]*v[1]+W[8]*v[2]+W[12], W[1]*v[0]+W[5]*v[1]+W[9]*v[2]+W[13], W[2]*v[0]+W[6]*v[1]+W[10]*v[2]+W[14]]) }
    for (let f = 0; f < I.length; f += 3) tris.push([P[I[f]], P[I[f+1]], P[I[f+2]], mat]) } }
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]], cr=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]], dt=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
function ray(o, d, skip = []) { let best = 1e9, bm = null, bn = null; for (const [a, b, c, m] of tris) { if (skip.includes(m)) continue; const e1 = sub(b, a), e2 = sub(c, a), pv = cr(d, e2), det = dt(e1, pv); if (Math.abs(det) < 1e-9) continue; const iv = 1 / det, tv = sub(o, a), u = dt(tv, pv) * iv; if (u < 0 || u > 1) continue; const q = cr(tv, e1), w = dt(d, q) * iv; if (w < 0 || u + w > 1) continue; const t = dt(e2, q) * iv; if (t > 1e-4 && t < best) { best = t; bm = m; const nn = cr(e1, e2), l = Math.hypot(...nn); bn = nn.map(x => x / l) } } return [best, bm, bn] }
const args = process.argv.slice(2);
const mode = args[0];
if (mode === 'fwd') for (const x of [-.4,-.3,-.2,-.1, 0, .1,.2,.3,.4]) { let s = 'x' + x + ':'; for (const y of [.5, .55,.6, .65, .7, .75, .8, .85, .9]) { const [t, m, n] = ray([x, y, .3], [0, 0, 1], ['window']); s += ' y' + y + '=' + (t < 9 ? (.3 + t).toFixed(3) + m[0] + (n ? '(' + n.map(q => q.toFixed(2)).join(',') + ')' : '') : '-') } console.log(s) }
if (mode === 'down') for (const x of [-.4, -.2, 0, .2, .4]) { let s = 'x' + x + ':'; for (const z of [.9, 1, 1.1, 1.2, 1.3, 1.4, 1.5]) { const [t, m] = ray([x, 1.3, z], [0, -1, 0], ['window']); s += ' z' + z + '=' + (t < 9 ? (1.3 - t).toFixed(3) + m[0] : '-') } console.log(s) }
