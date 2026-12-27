// Builds assets/car_super.glb from Khronos glTF-Sample-Assets "CarConcept" (CC-BY 4.0, Eric Chadwick / DGG,
// based on a CC0 model by Unity Fan). Strips interior, logos and textures, bakes into
// body (+ 4 separately spinning wheel nodes named like the Kenney kit), decimates to the phone budget.
// usage: node tools/build_carconcept.mjs CarConcept.glb assets/car_super.glb
import { NodeIO, getBounds } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions';
import { transformPrimitive, joinPrimitives, simplifyPrimitive, weldPrimitive, prune, dedup, meshopt, quantize } from '@gltf-transform/functions';
import { MeshoptSimplifier, MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer';
const mat4 = { create: () => [1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1], clone: a => a.slice(),
  fromTranslation: (o, v) => { o.splice(0, 16, 1,0,0,0, 0,1,0,0, 0,0,1,0, v[0],v[1],v[2],1); return o },
  multiply: (o, a, b) => { const r = []; for (let c = 0; c < 4; c++) for (let rr = 0; rr < 4; rr++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + rr] * b[c * 4 + k]; r[c * 4 + rr] = s } o.splice(0, 16, ...r); return o } };
await MeshoptSimplifier.ready; await MeshoptEncoder.ready; await MeshoptDecoder.ready;
const [src, out] = process.argv.slice(2);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
const doc = await io.read(src); const root = doc.getRoot(); const scene = root.listScenes()[0];

// v175: a low-poly cabin is kept (seats, dash, steering wheel, door cards, floor, pillar liners) so it shows through
// the now see-through tinted glass; the rest of the interior (cage, pedals, emblem, hatch, InteriorMid side panels: decimated
// they poke through the front fenders) is still dropped.
const CABIN = /^Interior(DashMid|DashSides|SeatsColor1|SeatsColor2|SeatsFrame1|SeatsFrame2|SteeringWheel01|SteeringWheel02|SteeringBase|Floor|Pillar|RearPanels|DoorL0[123]|DoorR0[123])$/;
const SEAT = /^Interior(SeatsColor|SteeringWheel01|DashSides|DoorL03|DoorR03)/;
const DROP = /^(Interior|BodyWindshieldWipers|Engine|License|Axles|BodyHoodInterior|BodyHoodUnder)|BrakePad|BrakeDisc|Handle/;
const MAT = {
  paint: { c: [.67, 0, 0, 1], m: .6, r: .28 },
  trim: { c: [.03, .03, .035, 1], m: .1, r: .55 },
  window: { c: [.05, .065, .075, .62], m: 0, r: .04, blend: 1 },
  seat: { c: [.30, .045, .05, 1], m: 0, r: .6 },
  head: { c: [.9, .9, .85, 1], m: 0, r: .2, e: [1, .97, .88] },
  tail: { c: [.55, .03, .03, 1], m: 0, r: .3, e: [.9, .04, .02] },
  tire: { c: [.03, .03, .03, 1], m: 0, r: .9 },
  rim: { c: [.62, .63, .65, 1], m: 1, r: .32 },
};
const mats = {}; for (const [k, v] of Object.entries(MAT)) { const m = doc.createMaterial(k).setBaseColorFactor(v.c).setMetallicFactor(v.m).setRoughnessFactor(v.r); if (v.e) m.setEmissiveFactor(v.e); if (v.blend) m.setAlphaMode('BLEND'); mats[k] = m }
const mapMat = n => {
  if (!n) return 'trim';
  if (/^Paint 1/.test(n)) return 'paint'; if (/^Glass/.test(n)) return 'window'; if (/^Headlight/.test(n)) return 'head';
  if (/^(Brakelight|Signallight)/.test(n)) return 'tail'; if (/^(Tire|Rim1)/.test(n)) return 'tire'; if (/^Rim2|^Mirror/.test(n)) return 'rim';
  return 'trim';
};
const worldOf = n => { const m = Array.from(n.getWorldMatrix()); return m };
const WHEELS = { WheelFrontL: 'wheel-front-left', WheelFrontR: 'wheel-front-right', WheelRearL: 'wheel-back-left', WheelRearR: 'wheel-back-right' };
const isUnderWheel = n => { for (let p = n; p; p = p.getParentNode()) if (WHEELS[p.getName()]) return p; return null };

const body = {}; const wheel = {}; const wheelPos = {};
scene.traverse(n => {
  if (WHEELS[n.getName()]) { const w = n.getWorldMatrix(); wheelPos[n.getName()] = [w[12], w[13], w[14]] }
});
const all = []; scene.traverse(n => all.push(n));
for (const n of all) {
  const mesh = n.getMesh(); const cab = CABIN.test(n.getName()) && !(process.env.CABX && new RegExp(process.env.CABX).test(n.getName())); if (!mesh || (!cab && DROP.test(n.getName()))) continue;
  const wn = isUnderWheel(n); const W = worldOf(n);
  if (wn) { const c = wheelPos[wn.getName()]; const t = mat4.fromTranslation(mat4.create(), [-c[0], -c[1], -c[2]]); mat4.multiply(W, t, W) }
  for (const p of mesh.listPrimitives()) {
    const q = p.clone(); for (const s of q.listSemantics()) if (!['POSITION', 'NORMAL'].includes(s)) q.setAttribute(s, null);
    for (const t of q.listTargets()) q.removeTarget(t);
    transformPrimitive(q, W); const mk = cab ? (SEAT.test(n.getName()) ? 'seat' : 'cabin') : mapMat(p.getMaterial()?.getName()); q.setMaterial(mats[mk === 'cabin' ? 'trim' : mk]);
    const bucket = wn ? (wheel[WHEELS[wn.getName()]] ||= {}) : body; (bucket[mk] ||= []).push(q);
  }
}
// bounds -> recentre: x,z centred, ground (min y) at 0
let mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
for (const list of Object.values(body)) for (const p of list) { const a = p.getAttribute('POSITION'); const v = [0, 0, 0]; for (let i = 0; i < a.getCount(); i++) { a.getElement(i, v); for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], v[k]); mx[k] = Math.max(mx[k], v[k]) } } }
for (const c of Object.values(wheelPos)) mn[1] = Math.min(mn[1], c[1] - .385);
const off = [-(mn[0] + mx[0]) / 2, -mn[1], -(mn[2] + mx[2]) / 2];
const RATIO = { paint: +(process.env.RP||.235), trim: +(process.env.RT||.1), window: +(process.env.RG||.15), head: .6, tail: .6, tire: +(process.env.RTI||.05), rim: .2, seat: +(process.env.RS||.1), cabin: +(process.env.RC||.05) };
// v175: hidden-ish cabin parts and tyre tread may lose more detail than the paint (error is relative to the mesh size)
const EB = { cabin: +(process.env.EC||.04), seat: +(process.env.ES||.015), tire: +(process.env.ETI||.02) };
const tri = p => p.getIndices().getCount() / 3;
let total = 0;
// After decimation the kept vertices still carry their original normals, which no longer match the coarser
// surface (visible as lumpy paint). Recompute area-weighted normals from the new faces, but per vertex only
// average faces within ~60 deg of its original normal, so split hard edges stay hard.
function renormal(p) {
  const P = p.getAttribute('POSITION'), N = p.getAttribute('NORMAL'), I = p.getIndices().getArray(); if (!N) return;
  const pos = P.getArray(), nor = N.getArray().slice(); const out = new Float32Array(nor.length);
  const key = i => pos[i * 3].toFixed(4) + ',' + pos[i * 3 + 1].toFixed(4) + ',' + pos[i * 3 + 2].toFixed(4);
  const faces = new Map();
  for (let f = 0; f < I.length; f += 3) {
    const [a, b, c] = [I[f], I[f + 1], I[f + 2]];
    const ux = pos[b * 3] - pos[a * 3], uy = pos[b * 3 + 1] - pos[a * 3 + 1], uz = pos[b * 3 + 2] - pos[a * 3 + 2];
    const vx = pos[c * 3] - pos[a * 3], vy = pos[c * 3 + 1] - pos[a * 3 + 1], vz = pos[c * 3 + 2] - pos[a * 3 + 2];
    const fn = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
    for (const v of [a, b, c]) { const k = key(v); if (!faces.has(k)) faces.set(k, []); faces.get(k).push(fn) }
  }
  for (let v = 0; v < P.getCount(); v++) {
    const o = [nor[v * 3], nor[v * 3 + 1], nor[v * 3 + 2]]; let x = 0, y = 0, z = 0;
    for (const fn of faces.get(key(v)) || []) { const l = Math.hypot(...fn) || 1; if ((fn[0] * o[0] + fn[1] * o[1] + fn[2] * o[2]) / l > .5) { x += fn[0]; y += fn[1]; z += fn[2] } }
    const l = Math.hypot(x, y, z); if (l > 1e-9) { out[v * 3] = x / l; out[v * 3 + 1] = y / l; out[v * 3 + 2] = z / l } else { out[v * 3] = o[0]; out[v * 3 + 1] = o[1]; out[v * 3 + 2] = o[2] }
  }
  N.setArray(out);
}
function build(bucket, name, pos, shift) {
  const mesh = doc.createMesh(name); let cabinP = null;
  const order = Object.entries(bucket).sort((a, b) => (b[0] === 'cabin') - (a[0] === 'cabin'));
  for (const [mk, list] of order) {
    for (const p of list) { if (shift) transformPrimitive(p, mat4.fromTranslation(mat4.create(), shift)); if (!p.getIndices()) { const n = p.getAttribute('POSITION').getCount(); const ix = doc.createAccessor().setType('SCALAR').setArray(new Uint32Array([...Array(n).keys()])); p.setIndices(ix) } }
    let j = list.length > 1 ? joinPrimitives(list) : list[0];
    weldPrimitive(j, {});
    const before = tri(j);
    j = simplifyPrimitive(j, { simplifier: MeshoptSimplifier, ratio: RATIO[mk], error: EB[mk] ?? +(process.env.ERR||.01), lockBorder: !process.env.NOLB && mk !== 'cabin' && mk !== 'seat' });
    renormal(j);
    console.log(name, mk, before, '->', tri(j)); total += tri(j);
    if (mk === 'cabin') { cabinP = j; continue }
    if (mk === 'trim' && cabinP) { j = joinPrimitives([j, cabinP]); cabinP = null }
    mesh.addPrimitive(j);
  }
  const node = doc.createNode(name).setMesh(mesh); if (pos) node.setTranslation(pos); return node;
}
// The concept's own tail lamps sit flat on the rear deck and are invisible from a chase camera, so add a
// slim full-width light bar that follows the measured curvature of the rear face (y 0.80-0.85 m, after recentring).
{
  const Z80 = [-1.98, -2.06, -2.10, -2.13, -2.13, -2.14, -2.13, -2.13, -2.10, -2.06, -1.98], Z85 = [-1.95, -2.03, -2.08, -2.09, -2.11, -2.11, -2.11, -2.09, -2.08, -2.03, -1.95];
  const zAt = (Z, x) => { const f = (x + 1) / .2, i = Math.min(9, Math.floor(f)), t = f - i; return Z[i] * (1 - t) + Z[i + 1] * t };
  const strip = (x0, x1, y0, y1, dz, mk) => {
    const P = [], Nn = [], I = [], n = 16;
    for (let k = 0; k <= n; k++) { const x = x0 + (x1 - x0) * k / n, t0 = (y0 - .8) / .05, t1 = (y1 - .8) / .05;
      const za = zAt(Z80, x), zb = zAt(Z85, x); P.push(x, y0, za + (zb - za) * t0 - dz, x, y1, za + (zb - za) * t1 - dz); Nn.push(0, .3, -.95, 0, .3, -.95);
      if (k) { const b = (k - 1) * 2; I.push(b, b + 1, b + 2, b + 1, b + 3, b + 2) } }
    const q = doc.createPrimitive().setAttribute('POSITION', doc.createAccessor().setType('VEC3').setArray(new Float32Array(P)))
      .setAttribute('NORMAL', doc.createAccessor().setType('VEC3').setArray(new Float32Array(Nn))).setIndices(doc.createAccessor().setType('SCALAR').setArray(new Uint32Array(I))).setMaterial(mats[mk]);
    transformPrimitive(q, mat4.fromTranslation(mat4.create(), [-off[0], -off[1], -off[2]])); (body[mk] ||= []).push(q);
  };
  strip(-.74, .74, .775, .875, .008, 'trim');  // black housing
  strip(-.7, .7, .808, .842, .014, 'tail');    // lamp bar
}
const top = doc.createNode('car_super');
top.addChild(build(body, 'body', null, off));
for (const [nm, b] of Object.entries(wheel)) { const src = Object.entries(WHEELS).find(e => e[1] === nm)[0]; const c = wheelPos[src]; top.addChild(build(b, nm, [c[0] + off[0], c[1] + off[1], c[2] + off[2]], null)) }
for (const n of scene.listChildren()) scene.removeChild(n);
for (const n of all) n.dispose();
scene.addChild(top);
for (const e of root.listExtensionsUsed()) if (e.extensionName !== 'EXT_meshopt_compression' && e.extensionName !== 'KHR_mesh_quantization') e.dispose();
for (const m of root.listMaterials()) if (!Object.values(mats).includes(m)) m.dispose();
for (const t of root.listTextures()) t.dispose();
await doc.transform(prune(), dedup(), quantize(), meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
await io.write(out, doc);
console.log('total tris', total, 'size', (await import('fs')).statSync(out).size);
