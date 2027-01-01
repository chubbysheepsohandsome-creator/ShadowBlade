import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { U, poleNearSh } from './world.js';
import { wetPaint, rainBeads } from './extras.js';
const WETN = { paint: 1, trim: 1, glass: 0, window: 0 };

// Kenney CC0 模型（car-kit / city-kit-commercial / city-kit-suburban），打包为单个 meshopt glb
export const KIT = { ok: false, models: {}, geo: {}, mats: {} };

// 夜间窗户发光：根据贴图颜色判断"窗户"（偏蓝、偏暗的像素），按世界坐标随机点亮
function nightify(mat) {
  mat.onBeforeCompile = sh => {
    sh.uniforms.uNight = U.night;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP2;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvec4 q4=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nq4=instanceMatrix*q4;\n#endif\nvWP2=(modelMatrix*q4).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uNight;varying vec3 vWP2;float h2(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453);}')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      {vec3 cc=diffuseColor.rgb;float lum=dot(cc,vec3(.3,.59,.11));float win=step(cc.r+.04,cc.b)*step(lum,.62)*step(.12,lum);
       float lit=step(.42,h2(floor(vWP2.xz/2.6)+floor(vWP2.y/3.2)*7.1));
       totalEmissiveRadiance+=win*lit*uNight*mix(vec3(1.,.8,.48),vec3(.62,.82,1.),h2(floor(vWP2.xz/9.)))*1.25;
       diffuseColor.rgb*=1.-uNight*.35;}`);
  };
  return mat
}

// v153 Kenney street-lamp poles: own material without nightify's window glow (the pole's blue-grey colormap texel passed the
// "window" test, so ~half the poles lit up near-white at night). Night: same .35 darkening + a warm bulb spill on the arm / top of the pole.
export function lampPoleMat(src) {
  const m = new THREE.MeshLambertMaterial({ map: src.map || null, color: src.color ? src.color.clone() : 0xffffff });
  m.onBeforeCompile = sh => {
    sh.uniforms.uNight = U.night;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vLy;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvLy=position.y;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uNight;varying float vLy;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      {float ly=vLy*12.;diffuseColor.rgb*=1.-uNight*.35;
       totalEmissiveRadiance+=uNight*diffuseColor.rgb*vec3(1.,.84,.58)*(.06+.5*smoothstep(5.,7.4,ly));}`);
  poleNearSh(sh);
  };
  m.customProgramCacheKey = () => 'lampPole';
  return m
}

export async function loadKit(b64) {
  if (!b64) return KIT;
  const bin = Uint8Array.from(atob(b64), c => c.charCodeAt(0)).buffer;
  const loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder);
  const gltf = await new Promise((ok, err) => loader.parse(bin, '', ok, err));
  const matCache = new Map();
  const toLambert = m => { if (matCache.has(m)) return matCache.get(m); const l = nightify(new THREE.MeshLambertMaterial({ map: m.map || null, color: m.color ? m.color.clone() : 0xffffff })); if (l.map) { l.map.colorSpace = THREE.SRGBColorSpace; l.map.magFilter = THREE.NearestFilter; l.map.generateMipmaps = true } matCache.set(m, l); return l };
  for (const node of gltf.scene.children) {
    node.traverse(o => { if (o.isMesh) o.material = toLambert(o.material) });
    KIT.models[node.name] = node;
    // 合并成单一几何（用于楼房实例化）
    if (!node.name.startsWith('car_')) {
      node.updateMatrixWorld(true); const gs = []; let mat = null; const inv = new THREE.Matrix4().copy(node.matrixWorld).invert();
      node.traverse(o => { if (o.isMesh) { const g = o.geometry.clone(); g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld)); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k); gs.push(g.index ? g.toNonIndexed() : g); mat = o.material } });
      if (gs.length) { const g = mergeGeometries(gs); g.computeBoundingBox(); KIT.geo[node.name] = g; KIT.mats[node.name] = mat }
    }
  }
  KIT.ok = true; return KIT
}

// 实例化放置楼房：placements = [{name, x, z, sx, sy, sz, ry}]
export function instanceBuildings(scene, placements) {
  const by = new Map(); for (const p of placements) { if (!KIT.geo[p.name]) continue; if (!by.has(p.name)) by.set(p.name, []); by.get(p.name).push(p) }
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), t = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  const out = []; for (const [name, list] of by) { const im = new THREE.InstancedMesh(KIT.geo[name], KIT.mats[name], list.length); list.forEach((p, i) => { q.setFromAxisAngle(up, p.ry || 0); s.set(p.sx, p.sy, p.sz); t.set(p.x, p.y || 0, p.z); m4.compose(t, q, s); im.setMatrixAt(i, m4) }); im.computeBoundingSphere(); im.castShadow = true; im.receiveShadow = true; im.userData.kitList = list; scene.add(im); out.push(im) }
  return out
}
export function footprint(name) { const b = KIT.geo[name] && KIT.geo[name].boundingBox; if (!b) return null; return { w: b.max.x - b.min.x, h: b.max.y - b.min.y, d: b.max.z - b.min.z, cx: (b.max.x + b.min.x) / 2, cz: (b.max.z + b.min.z) / 2 } }

// 车辆：克隆 Kenney 车模型，返回 {group, wheels:[fl,fr,bl,br], body}
const CARMAP = { hatch: 'car_hatchback-sports', sedan: 'car_sedan', ute: 'car_truck', taxi: 'car_taxi', sport: 'car_sedan-sports', super: 'car_race', police: 'car_police', bus: 'car_delivery', van: 'car_van', suv: 'car_suv', lux: 'car_suv-luxury', ambulance: 'car_ambulance', fire: 'car_firetruck', garbage: 'car_garbage-truck' };
// 高精度车模（assets/car_<type>.glb，见 ASSETS.md）。加载失败或缺失时自动回退到 Kenney 车。
export const HQ = {};
// v122 far-car batch: paint mesh -> the shared HQ paint material its per-car clone was made from (vehicles.js FARCAR)
export const FCBASE = new WeakMap();
export async function loadHQ(map) {
  if (!map) return; const loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder);
  for (const [type, b64] of Object.entries(map)) {
    try {
      const bin = Uint8Array.from(atob(b64), c => c.charCodeAt(0)).buffer;
      const gltf = await new Promise((ok, err) => loader.parse(bin, '', ok, err));
      const node = gltf.scene.getObjectByName('car_' + type) || gltf.scene; const names = [];
      node.traverse(o => { names.push(o.name); if (o.isMesh) { const m = o.material; m.envMapIntensity = m.name === 'glass' ? 1.6 : m.name === 'window' ? 1.8 : m.name === 'paint' ? 1.3 : 1; if (m.name === 'head' || m.name === 'tail') m.emissiveIntensity = 1.4; if (m.name in WETN) wetPaint(m, WETN[m.name]); if (m.name === 'window') rainBeads(m) } });
      if (['wheel-front-left', 'wheel-front-right', 'wheel-back-left', 'wheel-back-right', 'body'].every(n => names.includes(n))) HQ[type] = node;
    } catch (e) { console.warn('hq car', type, e) }
  }
}
const LIVERY = ['taxi', 'police', 'ambulance', 'fire', 'garbage', 'bus'];
function hqCar(type, paint, len) {
  const src = HQ[type]; const g = src.clone(true); const b = new THREE.Box3().setFromObject(src); const k = len / (b.max.z - b.min.z); g.scale.setScalar(k);
  const w = {}; g.traverse(o => { if (/^wheel-/.test(o.name)) w[o.name] = o });
  // 固定涂装（出租车/警车等）保持模型自带颜色；其余车身漆可被 Vehicle.setPaint 改色（userData.paint 指向材质颜色）
  if (paint != null && !LIVERY.includes(type)) { const pc = new THREE.Color(paint); g.traverse(o => { if (o.isMesh && o.material.name === 'paint') { FCBASE.set(o, o.material); o.material = wetPaint(o.material.clone(), 1); o.material.color.copy(pc); o.material.userData.paint = o.material.color } }) }
  const wrap = new THREE.Group(); wrap.add(g); const fl = w['wheel-front-left'], fr = w['wheel-front-right'];
  return { group: wrap, wheels: [fl, fr, w['wheel-back-left'], w['wheel-back-right']], front: [fl, fr], scale: k, hq: 1, node: g }
}
export function kitCar(type, paint, len) {
  if (HQ[type]) return hqCar(type, paint, len);
  const src = KIT.models[CARMAP[type]]; if (!src) return null;
  const g = src.clone(true); const b = new THREE.Box3().setFromObject(src); const L = b.max.z - b.min.z; const k = len / L; g.scale.setScalar(k);
  const wheels = { fl: null, fr: null, bl: null, br: null }; let body = null;
  g.traverse(o => { const n = (o.name || '').replace(/_\d+$/, ''); if (n === 'wheel-front-left') wheels.fl = o; if (n === 'wheel-front-right') wheels.fr = o; if (n === 'wheel-back-left') wheels.bl = o; if (n === 'wheel-back-right') wheels.br = o; if (n === 'body') body = o });
  if (body) body.traverse(o => { if (o.isMesh && !o.material.isMeshStandardMaterial) { const s = new THREE.MeshStandardMaterial({ map: o.material.map, color: o.material.color, metalness: .31, roughness: .27, envMapIntensity: 1.24 }); o.material = wetPaint(s, 1) } });
  if (body && paint != null && !LIVERY.includes(type)) { const pc = new THREE.Color(paint); body.traverse(o => { if (o.isMesh) { const m = o.material.clone(); m.userData.paint = pc; m.onBeforeCompile = sh => { sh.uniforms.uPaint = { value: pc }; sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uPaint;').replace('#include <map_fragment>', '#include <map_fragment>\n{vec3 c=diffuseColor.rgb;float mx=max(c.r,max(c.g,c.b)),mn=min(c.r,min(c.g,c.b));float sat=(mx-mn)/(mx+1e-3);if(sat>.35&&mx>.25){float l=dot(c,vec3(.3,.59,.11));diffuseColor.rgb=uPaint*(.55+l*1.1);}}') }; m.customProgramCacheKey = () => 'paint'; o.material = wetPaint(m, 1) } }) }
  const wrap = new THREE.Group(); wrap.add(g);
  return { group: wrap, wheels: [wheels.fl, wheels.fr, wheels.bl, wheels.br].filter(Boolean), front: [wheels.fl, wheels.fr].filter(Boolean), scale: k }
}
