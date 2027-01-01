import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { KIT, instanceBuildings, lampPoleMat } from './assets.js';
import { makeTextures } from './textures.js';
import { makeBneTex, signAtlas, poolTex } from './bnetex.js';
import { BNE } from './bnedata.js';
import { ndWheel, ndStoryBridge, storyBridgeMat, archBridgeMat, ndCityHall, hallFloodPts, isHallFootprint, ndStreetFurniture, wetRoad, riverShade, wetLampStreaks, storyReflect, archReflect, STORY_REFL, lampGlow, LAMP_GLOW, ndWet, wetProp } from './extras.js';
export let TX = null;

// ---------- 随机 ----------
let seed = 20261201;
export const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
export const rr = (a, b) => a + rnd() * (b - a);
export const pick = a => a[Math.floor(rnd() * a.length)];
export const RIVER_BANK = [[11, 'rgba(118,110,90,.28)']]; // v190 地面图上河边的淡灰褐过渡（线宽 m, 颜色）；null = 关
export const PAVER_DIR = { on: !/[?&]pavedir=0/.test(typeof location !== 'undefined' ? location.search : '') }; // v212 广场/步行街铺石缝沿步行街方向（dirUV，同 v167 人行道）；?pavedir=0 = 旧版世界坐标对齐
export const FERRY_DRAFT = { on: !/[?&]draft=0/.test(typeof location !== 'undefined' ? location.search : '') }; // v213 渡轮/快艇吃水：船底原来只有一条线贴着水面 y=.08，看起来像浮在河面上 → 船身下沉（帆船 1.2 m、快艇 .35 m）+ 轻微起伏；?draft=0 = 关
export const WET_FERRY = { on: !/[?&]wetferry=0/.test(typeof location !== 'undefined' ? location.search : '') }; // v211 渡轮/快艇淋雨变湿（wetProp）；?wetferry=0 = 关
export const WET_BANK = !/[?&]wetbank=0/.test(typeof location !== 'undefined' ? location.search : ''); // v203 河岸碎石带淋雨变湿；?wetbank=0 = 关
export const BANK = { on: 1, w: 3.2, n: 0 }; // v190 河岸护坡条（水边 3.2 m 宽的碎石/石砌带，进 320 m 地块网格 ck 'bank'）
export const ROOF_CAP = 1; // v182 屋脊盖瓦 + 檐沟开关
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// ---------- 真实坐标（OpenStreetMap，原点 Queen St Mall）----------
const LAT0 = -27.4698, LON0 = 153.0251, KM = 111320, CLA = Math.cos(LAT0 * Math.PI / 180);
export const LL = (lat, lon) => ({ x: (lon - LON0) * KM * CLA, z: -(lat - LAT0) * KM });
export const [BX0, BX1, BZ0, BZ1] = BNE.bounds;
export const CELL = 90, ROADW = 8, HALF = 4, WALK = 3;
export const MAPX = (BX1 - BX0) / 2, MAPZ = (BZ1 - BZ0) / 2;
export const HILL = { x: 1e6, z: 1e6, r: 1, h: 0 };
export function ground() { return 0 }
function dec(k) { const s = atob(BNE[k]); const u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++)u[i] = s.charCodeAt(i); return new Int16Array(u.buffer) }
export const river = new THREE.CatmullRomCurve3(BNE.river.map(p => new THREE.Vector3(p[0], 0, p[1])), false, 'centripetal');
export const RIVER_W = 150;

// ---------- 栅格（水 / 建筑 / 道路）----------
const RS = 2.5, RW = Math.ceil((BX1 - BX0) / RS), RH = Math.ceil((BZ1 - BZ0) / RS);
let RAST = null; // Uint8: bit1 水 bit2 建筑 bit4 道路
const WT = dec('water'), BL = dec('blds'), PK = dec('parks'), RL = dec('rails'), NA = dec('nodes');
const rIdx = (x, z) => { const i = Math.floor((x - BX0) / RS), j = Math.floor((z - BZ0) / RS); return i < 0 || j < 0 || i >= RW || j >= RH ? -1 : j * RW + i };
export const inRiver = (x, z) => { const k = rIdx(x, z); return k >= 0 && (RAST[k] & 1) > 0 };
export const inBuilding = (x, z) => { const k = rIdx(x, z); return k >= 0 && (RAST[k] & 2) > 0 };
export function riverDist(x, z) { return inRiver(x, z) ? 0 : 99 }
function eachPoly(A, hdr, f) { let i = 0; while (i < A.length) { const n = A[i]; const meta = []; for (let k = 1; k < hdr; k++) meta.push(A[i + k]); const p = []; for (let k = 0; k < n; k++) p.push([A[i + hdr + 2 * k] / 10, A[i + hdr + 2 * k + 1] / 10]); f(p, meta); i += hdr + 2 * n } }
// v118：OSM 楼轮廓的角常压进车行道（Hazlewood St 等，车身蹭墙、楼盖住半条车道）。栅格化前把落在地面车行道里的轮廓顶点沿垂线推到路缘外 .4 m（最多推 3.5 m）。只动 BL 数据一次，之后栅格/建模/碰撞都用推过的轮廓；整栋跳不跳仍按原始轮廓判（BL0），跳过集合和随机序列与 v117 相同，全图楼色/样式不变
export let CLIPPED = 0, BENDFILL = 0, RAILCUT = 0, RAILLIFT = 0, LINEOV = 0, ZEBOV = 0; export const ZEB_OV = 1, LINE_OV = 1, RAIL_CUT = 1, RAIL_LIFT = 1, RAIL_DECK = 7.5; const BL0 = new Map();
function clipBlds() { let i = 0, pi = 0; while (i < BL.length) { const n = BL[i]; pi++; const p0 = []; for (let k = 0; k < n; k++) p0.push([BL[i + 3 + 2 * k] / 10, BL[i + 4 + 2 * k] / 10]); const c0 = CLIPPED; for (let k = 0; k < n; k++) { const j = i + 3 + 2 * k; let x = BL[j] / 10, z = BL[j + 1] / 10, moved = false;
      for (let it = 0; it < 3; it++) { let hit = false; for (const e of edgesNear(x, z)) { if (!e.car || e.y > 2 || e.c === 10 && e.y > .5) continue; const A = nodes[e.a], B = nodes[e.b]; if (A.y > 2 || B.y > 2) continue; const [t, d] = segT(e, x, z); const R = e.w / 2 + .4; if (d >= R || R - d > 3.5 || d < .05) continue; const cx = A.x + (B.x - A.x) * t, cz = A.z + (B.z - A.z) * t; x = cx + (x - cx) / d * R; z = cz + (z - cz) / d * R; hit = moved = true } if (!hit) break }
      if (moved) { BL[j] = Math.round(x * 10); BL[j + 1] = Math.round(z * 10); CLIPPED++ } } if (CLIPPED > c0) BL0.set(pi, p0); i += 3 + 2 * n } }
function rasterize() { clipBlds(); const c = document.createElement('canvas'); c.width = RW; c.height = RH; const x = c.getContext('2d', { willReadFrequently: true }); x.globalCompositeOperation = 'lighter'; x.setTransform(1 / RS, 0, 0, 1 / RS, -BX0 / RS, -BZ0 / RS);
  x.fillStyle = 'rgb(0,0,255)'; x.beginPath(); for (let i = 0; i < WT.length; i += 6) { x.moveTo(WT[i] / 10, WT[i + 1] / 10); x.lineTo(WT[i + 2] / 10, WT[i + 3] / 10); x.lineTo(WT[i + 4] / 10, WT[i + 5] / 10); x.closePath() } x.fill();
  x.fillStyle = 'rgb(255,0,0)'; x.beginPath(); eachPoly(BL, 3, p => { p.forEach(([a, b], k) => k ? x.lineTo(a, b) : x.moveTo(a, b)); x.closePath() }); x.fill();
  x.strokeStyle = 'rgb(0,255,0)'; x.lineCap = 'round'; for (const e of edges) { const A = nodes[e.a], B = nodes[e.b]; x.lineWidth = e.w; x.beginPath(); x.moveTo(A.x, A.z); x.lineTo(B.x, B.z); x.stroke() }
  const d = x.getImageData(0, 0, RW, RH).data; RAST = new Uint8Array(RW * RH); for (let i = 0; i < RW * RH; i++) RAST[i] = (d[i * 4 + 2] > 128 ? 1 : 0) | (d[i * 4] > 128 ? 2 : 0) | (d[i * 4 + 1] > 128 ? 4 : 0) }

// ---------- 街区 ----------
const D = (n, lat, lon, r, k) => ({ n, ...LL(lat, lon), r, k });
export const DISTRICTS = [D('CBD 中央商务区', -27.4698, 153.0251, 650, 'cbd'), D('南岸 South Bank', -27.4790, 153.0205, 420, 'park'), D('袋鼠角 Kangaroo Point', -27.4775, 153.0335, 520, 'kp'), D('福地谷 Fortitude Valley', -27.4575, 153.0345, 520, 'valley'),
  D('西区 West End', -27.4825, 153.0095, 600, 'west'), D('伍伦加巴 Woolloongabba', -27.4880, 153.0360, 600, 'gabba'), D('米尔顿 Milton', -27.4700, 153.0030, 520, 'milton'), D('新农场 New Farm', -27.4680, 153.0475, 620, 'farm'),
  D('春山 Spring Hill', -27.4605, 153.0225, 480, 'sub'), D('帕丁顿 Paddington', -27.4600, 152.9990, 650, 'sub'), D('东布里斯班 East Brisbane', -27.4845, 153.0475, 620, 'sub'), D('佩特里台 Petrie Terrace', -27.4635, 153.0105, 380, 'sub'),
  D('鲍恩山 Bowen Hills', -27.4480, 153.0310, 520, 'sub'), D('高门山 Highgate Hill', -27.4905, 153.0165, 450, 'sub'), D('南布里斯班 South Brisbane', -27.4775, 153.0140, 380, 'sub'), D('托旺 Toowong', -27.4840, 152.9930, 600, 'sub')];
export function districtAt(x, z) { let best = null, bd = 1e9; for (const d of DISTRICTS) { const v = Math.hypot(x - d.x, z - d.z) / d.r; if (v < 1 && v < bd) { bd = v; best = d } } return best || { n: '布里斯班', k: 'sub' } }

// ---------- 道路图 ----------
export const nodes = []; export const edges = []; const EK = new Map(); const key = (a, b) => a * 131072 + b;
for (let i = 0; i < NA.length / 2; i++) nodes.push({ id: i, x: NA[2 * i] / 10, z: NA[2 * i + 1] / 10, y: 0, edges: [], out: [], ok: true, ph: rnd() * 20, W: 0, ax: 0 });
for (const [c, ni, fl, w, seq] of BNE.ways) for (let k = 1; k < seq.length; k++) { const a = seq[k - 1], b = seq[k]; if (a === b || EK.has(key(a, b))) continue; const A = nodes[a], B = nodes[b]; const L = Math.hypot(B.x - A.x, B.z - A.z); if (L < .05) continue;
  const e = { id: edges.length, a, b, c, w, L, ow: !!(fl & 1), br: !!(fl & 2), name: BNE.names[ni], car: c !== 8 && c !== 9, y: 0 }; edges.push(e); EK.set(key(a, b), e); EK.set(key(b, a), e);
  A.edges.push(b); B.edges.push(a); if (e.car) { A.out.push(b); if (!e.ow) B.out.push(a) } A.W = Math.max(A.W, w); B.W = Math.max(B.W, w) }
export const edgeOf = (a, b) => EK.get(key(a, b));
// 可玩区边界（与 collideCircle 的 20 m 墙一致）：界外节点不进交通 / 寻路 / 红绿灯，路口处放路障
export const PLAY = { x0: BX0 + 20, x1: BX1 - 20, z0: BZ0 + 20, z1: BZ1 - 20 };
export const inPlay = (x, z) => x > PLAY.x0 && x < PLAY.x1 && z > PLAY.z0 && z < PLAY.z1;
for (const n of nodes) n.oob = !inPlay(n.x, n.z);
for (const n of nodes) n.out = n.oob ? [] : n.out.filter(j => !nodes[j].oob);
for (const e of edges) e.oob = nodes[e.a].oob || nodes[e.b].oob;
export const BRIDGES = [];
// 空间哈希：边 / 节点
const EH = new Map(), EG = 24; const NH = new Map(), NG = 40;
for (const e of edges) { const A = nodes[e.a], B = nodes[e.b], m = e.w / 2 + 1; for (let gx = Math.floor((Math.min(A.x, B.x) - m) / EG); gx <= Math.floor((Math.max(A.x, B.x) + m) / EG); gx++)for (let gz = Math.floor((Math.min(A.z, B.z) - m) / EG); gz <= Math.floor((Math.max(A.z, B.z) + m) / EG); gz++) { const k = gx * 4096 + gz; let l = EH.get(k); if (!l) EH.set(k, l = []); l.push(e) } }
for (const n of nodes) { const k = Math.floor(n.x / NG) * 4096 + Math.floor(n.z / NG); let l = NH.get(k); if (!l) NH.set(k, l = []); l.push(n) }
export function edgesNear(x, z) { return EH.get(Math.floor(x / EG) * 4096 + Math.floor(z / EG)) || [] }
function segT(e, x, z) { const A = nodes[e.a], B = nodes[e.b]; const dx = B.x - A.x, dz = B.z - A.z; const t = clamp(((x - A.x) * dx + (z - A.z) * dz) / (e.L * e.L), 0, 1); return [t, Math.hypot(A.x + dx * t - x, A.z + dz * t - z)] }
// 当前位置的道路（考虑立交高度）
export function roadAt(x, z, cy = 0) { let best = null, bs = 1e9; for (const e of edgesNear(x, z)) { const [t, d] = segT(e, x, z); if (d > e.w / 2 + .4) continue; const y = nodes[e.a].y + (nodes[e.b].y - nodes[e.a].y) * t; const sc = Math.abs(y - cy) + (y > cy + 1.6 ? 50 : 0) + d * .01; if (sc < bs) { bs = sc; best = { e, y, t } } } return best }
export function onRoad(x, z, cy = 0) { const r = roadAt(x, z, cy); return r && r.y < cy + 1.6 ? r.e : null }
export function onBridge(x, z, cy = 0) { const r = roadAt(x, z, cy); return r && r.y > .8 && r.y < cy + 1.6 ? r.e : null }
export function surfaceY(x, z, cy) { const r = roadAt(x, z, cy); return r && r.y < cy + 1.6 ? r.y : 0 }
export function nearestNode(x, z, carOnly = true) { const gx = Math.floor(x / NG), gz = Math.floor(z / NG); let b = null, bd = 1e18;
  for (let r = 0; r < 8 && !b; r++) for (let i = gx - r; i <= gx + r; i++) for (let j = gz - r; j <= gz + r; j++) { if (Math.max(Math.abs(i - gx), Math.abs(j - gz)) !== r) continue; const l = NH.get(i * 4096 + j); if (!l) continue; for (const n of l) { if (carOnly && !n.out.length) continue; const d = (n.x - x) ** 2 + (n.z - z) ** 2; if (d < bd) { bd = d; b = n } } }
  if (!b) for (const n of nodes) { if (carOnly && !n.out.length) continue; const d = (n.x - x) ** 2 + (n.z - z) ** 2; if (d < bd) { bd = d; b = n } } return b }
export const N = (i) => nodes[i];
// 最短路（Dijkstra，按开车方向）
// any = 追捕用：单行道也能逆行（out + 反向 out）
let INN = null;
export function findPath(s, t, any = false) { if (!s || !t) return []; if (any && !INN) { INN = nodes.map(() => []); for (const n of nodes) for (const j of n.out) INN[j].push(n.id) } const dist = new Float64Array(nodes.length).fill(Infinity), prev = new Int32Array(nodes.length).fill(-1); const H = [[0, s.id]]; dist[s.id] = 0;
  const push = (d, i) => { H.push([d, i]); let k = H.length - 1; while (k > 0) { const p = (k - 1) >> 1; if (H[p][0] <= H[k][0]) break; [H[p], H[k]] = [H[k], H[p]]; k = p } };
  const pop = () => { const top = H[0], last = H.pop(); if (H.length) { H[0] = last; let k = 0; for (;;) { const l = 2 * k + 1, r = l + 1; let m = k; if (l < H.length && H[l][0] < H[m][0]) m = l; if (r < H.length && H[r][0] < H[m][0]) m = r; if (m === k) break; [H[m], H[k]] = [H[k], H[m]]; k = m } } return top };
  let it = 0; while (H.length && it++ < 60000) { const [d, i] = pop(); if (i === t.id) break; if (d > dist[i]) continue; const n = nodes[i]; for (const j of (any && n.out.length ? n.out.concat(INN[i]) : n.out.length ? n.out : any ? INN[i] : n.edges)) { if (nodes[j].oob) continue; const e = edgeOf(i, j); const nd = d + e.L * (e.c <= 1 ? .8 : e.c >= 6 ? 1.15 : 1); if (nd < dist[j]) { dist[j] = nd; prev[j] = i; push(nd, j) } } }
  if (dist[t.id] === Infinity) return [s, t]; const path = []; let k = t.id; while (k >= 0) { path.push(nodes[k]); k = prev[k] } return path.reverse() }

// ---------- 碰撞：墙段 + 物件 AABB ----------
export const solids = []; const HG = 20; const hash = new Map(); const WH = new Map();
export function addSolid(x, z, w, d, h = 10, tag) { const s = { x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, h, tag }; solids.push(s); for (let gx = Math.floor(s.x0 / HG); gx <= Math.floor(s.x1 / HG); gx++)for (let gz = Math.floor(s.z0 / HG); gz <= Math.floor(s.z1 / HG); gz++) { const k = gx * 4096 + gz; if (!hash.has(k)) hash.set(k, []); hash.get(k).push(s) } return s }
function addWall(x1, z1, x2, z2, h = 99) { const w = [x1, z1, x2, z2, h]; for (let gx = Math.floor(Math.min(x1, x2) / HG); gx <= Math.floor(Math.max(x1, x2) / HG); gx++)for (let gz = Math.floor(Math.min(z1, z2) / HG); gz <= Math.floor(Math.max(z1, z2) / HG); gz++) { const k = gx * 4096 + gz; let l = WH.get(k); if (!l) WH.set(k, l = []); l.push(w) } }
// v137 相机防穿墙：线段 (x0,z0)→(x1,z1) 第一次碰到楼墙（墙高 > hy）的参数 t（0..1，没碰到 = 1）
let CCS = 0; export function camClip(x0, z0, x1, z1, hy = 0) { let tm = 1; const dx = x1 - x0, dz = z1 - z0; const st = ++CCS;
  for (let gx = Math.floor(Math.min(x0, x1) / HG); gx <= Math.floor(Math.max(x0, x1) / HG); gx++)for (let gz = Math.floor(Math.min(z0, z1) / HG); gz <= Math.floor(Math.max(z0, z1) / HG); gz++) { const wl = WH.get(gx * 4096 + gz); if (!wl) continue;
    for (const w of wl) { if (w[4] <= hy || w[5] === st) continue; w[5] = st; const ex = w[2] - w[0], ez = w[3] - w[1]; const den = dx * ez - dz * ex; if (Math.abs(den) < 1e-9) continue; const qx = w[0] - x0, qz = w[1] - z0; const t = (qx * ez - qz * ex) / den, u = (qx * dz - qz * dx) / den; if (t >= 0 && t < tm && u >= 0 && u <= 1) tm = t } }
  return tm }
export function solidsNear(x, z) { return hash.get(Math.floor(x / HG) * 4096 + Math.floor(z / HG)) || [] }
export function collideCircle(p, r) { let hit = null;
  if (p.x < BX0 + 20) { p.x = BX0 + 20; hit = { nx: 1, nz: 0 } } if (p.x > BX1 - 20) { p.x = BX1 - 20; hit = { nx: -1, nz: 0 } } if (p.z < BZ0 + 20) { p.z = BZ0 + 20; hit = { nx: 0, nz: 1 } } if (p.z > BZ1 - 20) { p.z = BZ1 - 20; hit = { nx: 0, nz: -1 } }
  if ((p.y || 0) > 2.5) return hit; // 在桥/立交上不撞地面建筑
  const gx0 = Math.floor(p.x / HG), gz0 = Math.floor(p.z / HG);
  for (let gx = -1; gx <= 1; gx++)for (let gz = -1; gz <= 1; gz++) { const k = (gx0 + gx) * 4096 + gz0 + gz;
    const arr = hash.get(k); if (arr) for (const s of arr) { const cx = clamp(p.x, s.x0, s.x1), cz = clamp(p.z, s.z0, s.z1); const dx = p.x - cx, dz = p.z - cz, d2 = dx * dx + dz * dz; if (d2 < r * r) { const d = Math.sqrt(d2) || .001; let nx = dx / d, nz = dz / d; if (d2 < 1e-6) { nx = 1; nz = 0 } p.x = cx + nx * r; p.z = cz + nz * r; hit = { nx, nz } } }
    const wl = WH.get(k); if (wl) for (const w of wl) { const dx = w[2] - w[0], dz = w[3] - w[1]; const L2 = dx * dx + dz * dz || 1; const t = clamp(((p.x - w[0]) * dx + (p.z - w[1]) * dz) / L2, 0, 1); const cx = w[0] + dx * t, cz = w[1] + dz * t; const ex = p.x - cx, ez = p.z - cz, d2 = ex * ex + ez * ez; if (d2 < r * r && d2 > 1e-8) { const d = Math.sqrt(d2); const nx = ex / d, nz = ez / d; p.x = cx + nx * r; p.z = cz + nz * r; hit = { nx, nz } } } }
  return hit }

// ---------- 几何构建器 ----------
class GB { constructor(col = true) { this.p = []; this.n = []; this.u = []; this.c = []; this.col = col }
  tri(a, b, c, n, ua, ub, uc, col) { // 自动保证正面朝向 n
    const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]; const fx = e1[1] * e2[2] - e1[2] * e2[1], fy = e1[2] * e2[0] - e1[0] * e2[2], fz = e1[0] * e2[1] - e1[1] * e2[0];
    if (fx * n[0] + fy * n[1] + fz * n[2] < 0) { [b, c] = [c, b];[ub, uc] = [uc, ub] }
    this.p.push(...a, ...b, ...c); this.n.push(...n, ...n, ...n); this.u.push(...(ua || [0, 0]), ...(ub || [0, 0]), ...(uc || [0, 0])); if (this.col) { const k = col || [1, 1, 1]; this.c.push(...k, ...k, ...k) } }
  quad(a, b, c, d, n, ua, ub, uc, ud, col) { this.tri(a, b, c, n, ua, ub, uc, col); this.tri(a, c, d, n, ua, uc, ud, col) }
  box(cx, cy, cz, w, h, d, col, ry = 0) { if (this.it) this.it.push(cx, cy, cz, Math.hypot(w, h, d) / 2, this.p.length / 3); const cs = Math.cos(ry), sn = Math.sin(ry); const P = (x, y, z) => [cx + x * cs + z * sn, cy + y, cz - x * sn + z * cs]; const R = (x, y, z) => [x * cs + z * sn, y, -x * sn + z * cs]; const hw = w / 2, hh = h / 2, hd = d / 2;
    const F = [[R(0, 0, 1), [-hw, -hh, hd], [hw, -hh, hd], [hw, hh, hd], [-hw, hh, hd]], [R(0, 0, -1), [hw, -hh, -hd], [-hw, -hh, -hd], [-hw, hh, -hd], [hw, hh, -hd]], [R(1, 0, 0), [hw, -hh, hd], [hw, -hh, -hd], [hw, hh, -hd], [hw, hh, hd]], [R(-1, 0, 0), [-hw, -hh, -hd], [-hw, -hh, hd], [-hw, hh, hd], [-hw, hh, -hd]], [[0, 1, 0], [-hw, hh, hd], [hw, hh, hd], [hw, hh, -hd], [-hw, hh, -hd]], [[0, -1, 0], [-hw, -hh, -hd], [hw, -hh, -hd], [hw, -hh, hd], [-hw, -hh, hd]]];
    for (const [n, a, b, c, d2] of F) this.quad(P(...a), P(...b), P(...c), P(...d2), n, [0, 0], [1, 0], [1, 1], [0, 1], col) }
  get empty() { return !this.p.length }
  build() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); if (this.col) g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.computeBoundingSphere(); return g } }

// ---------- 材质 ----------
export const U = { night: { value: 0 }, time: { value: 0 } }; export let ROADMAT = null; export const LAMPS = [];
const NIGHT_MATS = [];
export const NIGHT_POOL = { mat: null };
// 远景合并块 (v88): 一组 = 2×2 个块里同一材质的几何体。只有当相机离这一组（水平包围盒）超过 d，且本帧至少 min 个子块
// 真的会被画（在视锥内、没有整个落在雾外）时，才画合并网格并藏起子块 —— 少 (可见子块数 − 1) 次 draw call；
// 否则子块照常各自画（近处、或只露出一块时不多画三角形）。合并网格含全部子块，阴影也不会少。
export const FARCH = { on: true, d: 150, min: 2, D: 150, xb: 15000, big: true, groups: [], merged: 0, saved: 0, big4: 0, extra: 0 };
const _fr = new THREE.Frustum(), _pm = new THREE.Matrix4(), _sp = new THREE.Sphere(), _cand = [];
const _bd = (b, cp) => Math.hypot(Math.max(b.min.x - cp.x, 0, cp.x - b.max.x), Math.max(b.min.z - cp.z, 0, cp.z - b.max.z));
// v94: 再上一级 —— 4×4 组整体离相机超过 D 时，同材质可以一次画完整组（省下 2×2 方案剩下的那几次 call），代价是顺带画出视锥外/雾外的子块。
// 每帧多画的三角形总共不超过 xb：候选按「多画三角形 / 省下的 call」从小到大挑，超预算的照旧走 2×2/单块。
// v110 Kenney 路灯杆(InstancedMesh, 817 根 × 92 面)以前每帧全图画出(主画面+阴影各一次, ~15 万面)。
// 现在只把相机 NEARKIT.R(420 m, 雨天 fog.far+30)内的实例按距离打包进前 count 个槽位；相机移动 > 25 m 才重排。
// 0.25 m 粗的灯杆过了 ~100 m 就不到 1 像素，420 m 外又被雾吞掉 40% 以上；灯头/光池是另外的网格，不受影响。
export const NEARKIT = { on: true, R: 420, m: 30, list: [] };
export const NEARGB = { on: true, list: [] };
const ngb = () => { const g = new GB(); g.it = []; return g };
function nearGB(scene, g, mat, rf) { if (g.empty) return null; const geo = g.build(), nv = geo.attributes.position.count; geo.setIndex(new THREE.BufferAttribute(nv > 65535 ? new Uint32Array(nv) : new Uint16Array(nv), 1)); const m = new THREE.Mesh(geo, mat); m.userData.ng = { it: new Float32Array(g.it), R: -1, x: 0, z: 0, n: 0, all: g.it.length / 5, vn: g.vn || 36, rf: rf || 0 }; geo.setDrawRange(0, 0); m.visible = false; NEARGB.list.push(m); scene.add(m); return m }
function nearPack(im) { const a = im.instanceMatrix.array, n = im.count, xz = new Float32Array(n * 2); for (let i = 0; i < n; i++) { xz[i * 2] = a[i * 16 + 12]; xz[i * 2 + 1] = a[i * 16 + 14] } im.userData.nk = { all: a.slice(), xz, n, R: -1, x: 0, z: 0 }; NEARKIT.list.push(im) }
export function nearKit(cam, fogFar) {
  const cx = cam.position.x, cz = cam.position.z, R = NEARKIT.on ? Math.min(NEARKIT.R, fogFar + NEARKIT.m) : 1e9, R2 = R * R;
  // v136: 全图合并的细小件（红绿灯杆+灯箱、界线路障、路牌杆、非 Kenney 灯杆）以前每帧整块画出（~8 万面，从不被视锥/雾剔除）。
  // 改成同一个顶点缓冲 + 一个索引缓冲：相机移动 > 25 m 才把半径 R 内的盒子（每个 36 顶点）写进索引前段并设 drawRange，包围球只包这些盒子。
  // v156: also the lamp heads (vn 36, radius rf = fog.far + 30 because they glow at night) and the street-name sign plates (2 two-sided quads = 12 vertices per name)
  const RG0 = NEARGB.on ? Math.min(NEARKIT.R, fogFar + NEARKIT.m) : 1e9;
  for (const m of NEARGB.list) { const k = m.userData.ng, RG = k.rf && NEARGB.on ? fogFar + NEARKIT.m : RG0, RG2 = RG * RG, vn = k.vn; if (k.R === RG && Math.abs(cx - k.x) + Math.abs(cz - k.z) <= 25) continue; k.R = RG; k.x = cx; k.z = cz;
    const it = k.it, ix = m.geometry.index, a = ix.array; let c = 0, x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9;
    for (let i = 0; i < it.length; i += 5) { const dx = it[i] - cx, dz = it[i + 2] - cz, r = it[i + 3]; if (dx * dx + dz * dz >= RG2) continue; const v = it[i + 4]; for (let j = 0; j < vn; j++) a[c++] = v + j;
      x0 = Math.min(x0, it[i] - r); x1 = Math.max(x1, it[i] + r); y0 = Math.min(y0, it[i + 1] - r); y1 = Math.max(y1, it[i + 1] + r); z0 = Math.min(z0, it[i + 2] - r); z1 = Math.max(z1, it[i + 2] + r) }
    m.geometry.setDrawRange(0, c); m.visible = c > 0; ix.clearUpdateRanges(); ix.addUpdateRange(0, Math.max(vn, c)); ix.needsUpdate = true; k.n = c / vn;
    if (c) { const bs = m.geometry.boundingSphere || (m.geometry.boundingSphere = new THREE.Sphere()); bs.center.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); bs.radius = Math.hypot(x1 - x0, y1 - y0, z1 - z0) / 2 } }
  for (const im of NEARKIT.list) { const k = im.userData.nk; if (k.R === R && Math.abs(cx - k.x) + Math.abs(cz - k.z) <= 25) continue; k.R = R; k.x = cx; k.z = cz;
    const a = im.instanceMatrix.array; let c = 0; for (let i = 0; i < k.n; i++) { const dx = k.xz[i * 2] - cx, dz = k.xz[i * 2 + 1] - cz; if (dx * dx + dz * dz < R2) { if (c !== i) a.set(k.all.subarray(i * 16, i * 16 + 16), c * 16); c++ } }
    im.count = c; im.visible = c > 0; const am = im.instanceMatrix; am.clearUpdateRanges(); am.addUpdateRange(0, Math.max(16, c * 16)); am.needsUpdate = true; if (c) im.computeBoundingSphere() }
}
export function farChunks(camera, fogFar = 1e9) { let n = 0, sv = 0, nb = 0, xs = 0; const cp = camera.position; camera.updateMatrixWorld(); _fr.setFromProjectionMatrix(_pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
  const seen = k => { _sp.copy(k.geometry.boundingSphere); return _fr.intersectsSphere(_sp) && cp.distanceTo(_sp.center) - _sp.radius < fogFar };
  _cand.length = 0;
  for (const g of FARCH.groups) { const bigFar = FARCH.on && FARCH.big && _bd(g.box, cp) > FARCH.D;
    for (const e of g.ents) { // e = { bm: 4×4 合并网格|null, tris, subs: [{ fm|null, kids: [{ m, tris }], box, far, v, use }] }
      let vis = 0, vt = 0, c2 = 0; e.useB = false;
      for (const sb of e.subs) { sb.far = FARCH.on && _bd(sb.box, cp) > FARCH.d; let v = 0; if (sb.far || bigFar) for (const k of sb.kids) if (seen(k.m)) { v++; vt += k.tris } sb.v = v; vis += v;
        sb.use = !!sb.fm && sb.far && v >= FARCH.min; c2 += sb.use ? 1 : v }
      if (e.bm && bigFar && c2 >= 2) { e.gain = c2 - 1; e.extra = e.tris - vt; e.vis = vis; _cand.push(e) } } }
  if (_cand.length) { _cand.sort((a, b) => a.extra / a.gain - b.extra / b.gain); for (const e of _cand) if (xs + e.extra <= FARCH.xb) { xs += e.extra; e.useB = true } }
  for (const g of FARCH.groups) for (const e of g.ents) { const B = e.useB; if (e.bm) e.bm.visible = B; if (B) { n++; nb++; sv += e.vis - 1 }
    for (const sb of e.subs) { const use = !B && sb.use; if (sb.fm) sb.fm.visible = use; for (const k of sb.kids) k.m.visible = !B && !use; if (use) { n++; sv += sb.v - 1 } } }
  FARCH.merged = n; FARCH.saved = sv; FARCH.big4 = nb; FARCH.extra = xs } export function setNight(v) { const e = Math.max(0, (v - .25) / .75); for (const [m, k] of NIGHT_MATS) m.emissiveIntensity = e * k; if (NIGHT_POOL.mat) NIGHT_POOL.mat.opacity = Math.max(0, v - .15) * .85; if (LAMP_GLOW.mat) { LAMP_GLOW.mat.uniforms.uK.value = e * Math.sqrt(e); LAMP_GLOW.mat.visible = e > .01 } for (const m of STORY_REFL.mats) { m.uniforms.uK.value = e * e * Math.sqrt(e); m.visible = e > .01 } }
export function windowMat() { return new THREE.MeshLambertMaterial({ vertexColors: true }) }
export function detailMat() { return new THREE.MeshLambertMaterial({ vertexColors: true }) }
export function planarMat(tex, scale, kind, std) { const m = std ? new THREE.MeshStandardMaterial({ vertexColors: true, map: tex, roughness: .9, metalness: 0, envMapIntensity: .6 }) : new THREE.MeshLambertMaterial({ vertexColors: true, map: tex });
  m.onBeforeCompile = sh => { sh.uniforms.uScale = { value: scale }; if (kind === 'walk') sh.uniforms.ndWet = ndWet; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP4;').replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWP4=(modelMatrix*vec4(transformed,1.)).xyz;'+(kind==='walk'?'vDU4=uv;':''));
    if (kind === 'walk') sh.vertexShader = sh.vertexShader.replace('varying vec3 vWP4;', 'varying vec3 vWP4;varying vec2 vDU4;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uScale;varying vec3 vWP4;'+(kind==='walk'?'varying vec2 vDU4;uniform float ndWet;':'')+'float hs4(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}float vn4(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs4(i),hs4(i+vec2(1,0)),f.x),mix(hs4(i+vec2(0,1)),hs4(i+vec2(1,1)),f.x),f.y);}')
      .replace('#include <map_fragment>', (kind === 'walk' ? 'vec2 pw=vWP4.xz;if(vDU4.x>5.){float an=vDU4.x-10.;vec2 dd=vec2(cos(an),sin(an));pw=vec2(dot(pw,dd),dot(pw,vec2(-dd.y,dd.x))-vDU4.y);}vec4 tc=texture2D(map,pw/uScale);' : 'vec4 tc=texture2D(map,vWP4.xz/uScale);') + (kind === 'road' ? 'tc.rgb*=.9+vn4(vWP4.xz*.08)*.2-smoothstep(.97,1.,vn4(vWP4.xz*1.3))*.3;' : kind === 'grass' ? 'tc.rgb*=.85+vn4(vWP4.xz*.05)*.3;' : '') + (kind === 'road' ? 'diffuseColor*=vec4(tc.rgb*1.05,1.);' : 'diffuseColor*=vec4(tc.rgb*1.1,1.);') + (kind === 'walk' ? 'diffuseColor.rgb*=1.-ndWet*(.17+.17*smoothstep(.35,.75,vn4(pw*.21)));' : '')) };
  m.customProgramCacheKey = () => 'planar_' + kind; return m }
export function facadeMat() { return new THREE.MeshLambertMaterial({ color: 0x9aa0a8 }) }
const SIGN_CACHE = {}; export function streetSign(name) { if (SIGN_CACHE[name]) return SIGN_CACHE[name]; const c = document.createElement('canvas'); c.width = 256; c.height = 64; const x = c.getContext('2d'); x.fillStyle = '#0b6b3a'; x.fillRect(0, 0, 256, 64); x.fillStyle = '#fff'; x.font = 'bold 30px Helvetica,Arial,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(name, 128, 34); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return SIGN_CACHE[name] = new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide }) }
export function streetAt(x, z) { const r = roadAt(x, z, 0); return r ? r.e.name : '' }

// ---------- 几何工具（旧接口）----------
export function colorGeo(geo, col) { const c = new THREE.Color(col); const n = geo.attributes.position.count; const a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b } geo.setAttribute('color', new THREE.BufferAttribute(a, 3)); return geo }
export function box(w, h, d, x, y, z, col, ry = 0) { const g = new THREE.BoxGeometry(w, h, d); if (ry) g.rotateY(ry); g.translate(x, y, z); return colorGeo(g, col) }
export function cyl(rt, rb, h, x, y, z, col, seg = 8) { const g = new THREE.CylinderGeometry(rt, rb, h, seg); g.translate(x, y, z); return colorGeo(g, col) }
export function merge(list) { const l = list.map(g => g.index ? g.toNonIndexed() : g); l.forEach(g => { for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'color'].includes(k)) g.deleteAttribute(k) }); return mergeGeometries(l) }
const C3 = (h, v = 0) => { const c = new THREE.Color(h); if (v) c.offsetHSL(0, 0, v); return [c.r, c.g, c.b] };

// ---------- 道路高度（桥 / 立交）----------
function computeHeights() {
  for (const e of edges) { if (!e.br) continue; const A = nodes[e.a], B = nodes[e.b]; let wet = false; for (let t = 0; t <= 1; t += .2) if (inRiver(A.x + (B.x - A.x) * t, A.z + (B.z - A.z) * t)) wet = true;
    const fly = !wet && (e.c <= 1 || e.c === 10) && e.L > 12; e.y = wet ? 7 : fly ? 6.2 : 0; e.wet = wet; e.fly = fly; if (wet || fly) { A.y = Math.max(A.y, e.y); B.y = Math.max(B.y, e.y) } }
  // 坡道：沿非桥路段按 7% 坡度放下
  const q = nodes.filter(n => n.y > .3).sort((a, b) => b.y - a.y);
  while (q.length) { const n = q.shift(); for (const j of n.edges) { const e = edgeOf(n.id, j); if (e.wet || e.fly) continue; const m = nodes[j]; const ny = n.y - e.L * .065; if (ny > m.y + .05) { m.y = ny; q.push(m) } } }
  // 桥分组
  const named = {}; for (const e of edges) if (e.wet && e.car) { const k = e.name || 'bridge' + e.id; (named[k] = named[k] || []).push(e) }
  for (const [n, es] of Object.entries(named)) { const pts = es.flatMap(e => [nodes[e.a], nodes[e.b]]); let a = pts[0], b = pts[0], bd = 0; for (const p of pts) for (const q2 of pts) { const d = (p.x - q2.x) ** 2 + (p.z - q2.z) ** 2; if (d > bd) { bd = d; a = p; b = q2 } } BRIDGES.push({ n, ax: a.x, az: a.z, bx: b.x, bz: b.z, y: 7, style: /Story|Bradfield/.test(n) ? 'story' : /Victoria|William Jolly/.test(n) ? 'arch' : 'beam', w: Math.max(...es.map(e => e.w)) }) }
}

// ---------- 平面交叉（不共节点的相交道路）----------
function computeCrossings() { const segs = []; for (const e of edges) { if (e.c === 9) continue; e.cut = []; segs.push(e) }
  const seen = new Set(); for (const e of segs) { const A = nodes[e.a], B = nodes[e.b]; const x0 = Math.min(A.x, B.x), x1 = Math.max(A.x, B.x), z0 = Math.min(A.z, B.z), z1 = Math.max(A.z, B.z);
    for (let gx = Math.floor(x0 / EG); gx <= Math.floor(x1 / EG); gx++) for (let gz = Math.floor(z0 / EG); gz <= Math.floor(z1 / EG); gz++) for (const f of EH.get(gx * 4096 + gz) || []) { if (f === e || f.c === 9 || f.id < e.id) continue; const k = e.id * 65536 + f.id; if (seen.has(k)) continue; seen.add(k);
      if (f.a === e.a || f.a === e.b || f.b === e.a || f.b === e.b) continue; const C = nodes[f.a], D = nodes[f.b];
      const r1x = B.x - A.x, r1z = B.z - A.z, r2x = D.x - C.x, r2z = D.z - C.z, den = r1x * r2z - r1z * r2x; if (Math.abs(den) < 1e-6) continue; const t = ((C.x - A.x) * r2z - (C.z - A.z) * r2x) / den, u = ((C.x - A.x) * r1z - (C.z - A.z) * r1x) / den; if (t < 0 || t > 1 || u < 0 || u > 1) continue;
      const ye = A.y + (B.y - A.y) * t, yf = C.y + (D.y - C.y) * u; if (Math.abs(ye - yf) > 2.5) continue; e.cut.push([t, (f.w / 2 + 2) / e.L]); f.cut.push([u, (e.w / 2 + 2) / f.L]); XINGS.push([A.x + r1x * t, A.z + r1z * t, Math.max(e.w, f.w) / 2, Math.max(ye, yf)]) } } }
const XINGS = [];
// v190：标线不画进别的路的车道里——两条路在路口外以小角度汇合/分岔（双向分隔路并成一条、匝道）时，一条路的边线/中线会斜着穿过另一条路的沥青，看起来像乱画的白线。
// 对每条标线（偏移 o 的直线），求它落在其它路（同高度 ±2.5 m）车行道内（离边 .1 m 以内）的 t 区间，从 spans 里扣掉。LINE_OV=0 关掉。
function ovCands(e) { const A = nodes[e.a], B = nodes[e.b], S = new Set(), m = e.w / 2 + 1; for (let gx = Math.floor((Math.min(A.x, B.x) - m) / EG); gx <= Math.floor((Math.max(A.x, B.x) + m) / EG); gx++) for (let gz = Math.floor((Math.min(A.z, B.z) - m) / EG); gz <= Math.floor((Math.max(A.z, B.z) + m) / EG); gz++) for (const f of EH.get(gx * 4096 + gz) || []) if (f !== e && f.c !== 8) S.add(f); return [...S] }
function lineOv(e, A, B, o, MS, cands) { if (!LINE_OV || !cands.length) return MS; const dx = B.x - A.x, dz = B.z - A.z, nx = -dz / e.L, nz = dx / e.L; const px = A.x + nx * o, pz = A.z + nz * o; let out = MS;
  for (const f of cands) { const C = nodes[f.a], D = nodes[f.b]; const ux = (D.x - C.x) / f.L, uz = (D.z - C.z) / f.L, mx = -uz, mz = ux; const h = f.w / 2 - .1; if (h <= 0) continue;
    let lo = 0, hi = 1; const lim = (a0, a1, mn, mxv) => { /* a0 + a1 t in [mn, mxv] */ if (Math.abs(a1) < 1e-9) { if (a0 < mn || a0 > mxv) { lo = 1; hi = 0 } return } let t1 = (mn - a0) / a1, t2 = (mxv - a0) / a1; if (t1 > t2) [t1, t2] = [t2, t1]; lo = Math.max(lo, t1); hi = Math.min(hi, t2) };
    const rx = px - C.x, rz = pz - C.z; lim(rx * ux + rz * uz, dx * ux + dz * uz, 0, f.L); lim(rx * mx + rz * mz, dx * mx + dz * mz, -h, h); if (hi - lo <= 1e-4) continue;
    const tm = (lo + hi) / 2, ye = A.y + (B.y - A.y) * tm, al = ((px + dx * tm - C.x) * ux + (pz + dz * tm - C.z) * uz) / f.L, yf = C.y + (D.y - C.y) * al; if (Math.abs(ye - yf) > 2.5) continue;
    const nx2 = []; for (const [s0, s1] of out) { if (hi <= s0 || lo >= s1) { nx2.push([s0, s1]); continue } LINEOV++; if (lo > s0) nx2.push([s0, lo]); if (hi < s1) nx2.push([hi, s1]) } out = nx2 }
  return out.filter(([s0, s1]) => (s1 - s0) * e.L > .4) }
// v198：斑马线 / 停止线也不画进别的路的车道里（Y 形分岔、双向分隔路两幅路口外的斑马线互相叠成交叉的格子）。两条路的斑马线重叠时只让"赢家"（更宽的路；同宽按节点号）保留，
// 输家的条纹 / 停止线在赢家车行道（离边 .1 m 以内、同高度 ±2.5 m）里的部分不画，所以过街处只剩一套条纹。ZEB_OV=0 关掉。
const zebWin = (f, e) => f.w > e.w + .01 || (Math.abs(f.w - e.w) <= .01 && (f.a < e.a || (f.a === e.a && f.b < e.b)));
function zebOv(e, A, B, o, a, b, cands) { if (!ZEB_OV || !LINE_OV) return [[a, b]]; const C = cands.filter(f => zebWin(f, e)); if (!C.length) return [[a, b]]; const r = lineOv(e, A, B, o, [[a, b]], C); if (r.length !== 1 || r[0][0] !== a || r[0][1] !== b) ZEBOV++; return r }
function inCw(f, x, z, y) { const C = nodes[f.a], D = nodes[f.b]; const dx = D.x - C.x, dz = D.z - C.z; const t = ((x - C.x) * dx + (z - C.z) * dz) / (f.L * f.L); if (t < 0 || t > 1) return false; if (Math.abs(((x - C.x) * -dz + (z - C.z) * dx) / f.L) > f.w / 2 - .1) return false; return Math.abs(C.y + (D.y - C.y) * t - y) <= 2.5 }
function stopOv(e, A, B, t, o0, o1, cands) { if (!ZEB_OV || !LINE_OV) return [[o0, o1]]; const C = cands.filter(f => zebWin(f, e)); if (!C.length) return [[o0, o1]]; const nx = -(B.z - A.z) / e.L, nz = (B.x - A.x) / e.L, cx = A.x + (B.x - A.x) * t, cz = A.z + (B.z - A.z) * t, y = A.y + (B.y - A.y) * t;
  const out = []; let s = null; const st = .25; for (let o = o0; o < o1 + 1e-6; o += st) { const m = Math.min(o + st / 2, o1); const hit = C.some(f => inCw(f, cx + nx * m, cz + nz * m, y)); if (!hit) { if (s === null) s = o } else { if (s !== null) { out.push([s, o]); s = null } } } if (s !== null) out.push([s, o1]);
  const r = out.map(([p, q]) => [p, Math.min(q, o1)]).filter(([p, q]) => q - p > .3); if (r.length !== 1 || r[0][0] !== o0 || r[0][1] !== o1) ZEBOV++; return r }
function spans(e, t0, t1) { let out = [[t0, t1]]; for (const [t, hw] of e.cut || []) { const a = t - hw, b = t + hw; const nx = []; for (const [s, f] of out) { if (b <= s || a >= f) { nx.push([s, f]); continue } if (a > s) nx.push([s, a]); if (b < f) nx.push([b, f]) } out = nx } return out.filter(([s, f]) => f - s > .02) }
// ---------- 红绿灯 ----------
function computeLights() { const L = []; for (const n of nodes) { if (n.oob || n.edges.length < 3 || n.y > .5) continue; const es = n.edges.map(j => edgeOf(n.id, j)); const major = es.filter(e => e.c <= 4 && e.car).length; if (major < 2) continue; n.light = true; const m = nodes[n.edges[0]]; n.ax = Math.atan2(m.x - n.x, m.z - n.z); L.push(n) }
  for (let i = 0; i < L.length; i++) for (let j = 0; j < i; j++) if (Math.hypot(L[i].x - L[j].x, L[i].z - L[j].z) < 35) { L[i].ph = L[j].ph; L[i].ax = L[j].ax; break } return L }

// 路口角落里一个不在车道上的点（红绿灯杆/路牌杆）：沿相邻两条车行道的角平分线向外，离两条路边缘都 ≥ clear 米
export function carClear(x, z) { let dm = 1e9; for (const e of edgesNear(x, z)) { if (!e.car) continue; const A = nodes[e.a], B = nodes[e.b]; if (A.y > 1.5 && B.y > 1.5) continue; dm = Math.min(dm, segT(e, x, z)[1] - e.w / 2) } return dm }
export function cornerSpot(n, pref, clear = .9, avoid = null) {
  const es = n.edges.map(j => [Math.atan2(nodes[j].x - n.x, nodes[j].z - n.z), edgeOf(n.id, j)]).filter(p => p[1].car).sort((p, q) => p[0] - q[0]); if (!es.length) return null; const cand = [];
  for (let i = 0; i < es.length; i++) { const [a1, e1] = es[i], [a2, e2] = es[(i + 1) % es.length]; let g = a2 - a1; if (g <= 1e-6) g += Math.PI * 2; if (g < .35) continue; const b = a1 + g / 2, half = Math.min(g / 2, Math.PI / 2), w = Math.max(e1.w, e2.w) / 2 + clear, r0 = Math.min(w / Math.sin(half), n.W / 2 + 9);
    let d = Math.abs(((b - pref) % (Math.PI * 2) + Math.PI * 3) % (Math.PI * 2) - Math.PI); for (const [k, r] of [r0, r0 + 1, r0 + 2.5].entries()) cand.push([d + k * 4, b, r]) }
  cand.sort((p, q) => p[0] - q[0]);
  for (const [, b, r] of cand) { const x = n.x + Math.sin(b) * r, z = n.z + Math.cos(b) * r; if (inBuilding(x, z) || inRiver(x, z) || !inPlay(x, z)) continue; if (carClear(x, z) < clear - .25) continue; if (avoid && Math.hypot(x - avoid[0], z - avoid[1]) < 3) continue; return [x, z] }
  return null }

// ---------- 构建城市 ----------
export let MAPC = null; export const MAP_RS = 2.5;
export function buildCity(scene) {
  TX = makeTextures(1); const BT = makeBneTex(); rasterize(); computeHeights(); computeCrossings(); const lights = computeLights();
  const lam = wetProp(new THREE.MeshLambertMaterial({ vertexColors: true }));
  // ===== 地面（宏观贴图）=====
  const MS = 4, mw = Math.ceil((BX1 - BX0) / MS), mh = Math.ceil((BZ1 - BZ0) / MS); const gc = document.createElement('canvas'); gc.width = mw; gc.height = mh; const gx = gc.getContext('2d'); gx.setTransform(1 / MS, 0, 0, 1 / MS, -BX0 / MS, -BZ0 / MS);
  gx.fillStyle = '#7c8a58'; gx.fillRect(BX0, BZ0, BX1 - BX0, BZ1 - BZ0); for (let i = 0; i < 2500; i++) { gx.fillStyle = `rgba(${rnd() < .5 ? '60,90,40' : '150,140,90'},${rr(.05, .18)})`; gx.beginPath(); gx.arc(rr(BX0, BX1), rr(BZ0, BZ1), rr(10, 60), 0, 7); gx.fill() }
  const cbd = DISTRICTS[0]; const rg = gx.createRadialGradient(cbd.x, cbd.z, 300, cbd.x, cbd.z, 900); rg.addColorStop(0, 'rgba(165,160,150,1)'); rg.addColorStop(1, 'rgba(165,160,150,0)'); gx.fillStyle = rg; gx.fillRect(BX0, BZ0, BX1 - BX0, BZ1 - BZ0);
  gx.strokeStyle = '#a19c92'; gx.lineCap = 'round'; for (const e of edges) { if (e.y > 1) continue; const A = nodes[e.a], B = nodes[e.b]; gx.lineWidth = e.w + (e.c <= 1 ? 4 : 9); gx.beginPath(); gx.moveTo(A.x, A.z); gx.lineTo(B.x, B.z); gx.stroke() }
  const PC = ['#5f9a45', '#5c9443', '#4f9e3e', '#56904a', '#6a9a4c', '#3f6b35']; eachPoly(PK, 2, (p, [k]) => { gx.fillStyle = PC[k] || PC[0]; gx.beginPath(); p.forEach(([a, b], i) => i ? gx.lineTo(a, b) : gx.moveTo(a, b)); gx.fill() });
  // v190 河岸：以前草地/公园直接切到水面，河边像一条剪刀剪出来的绿边。先沿水面三角形描两道宽边（外 ~8 m 半透明灰褐、内 ~4 m 深一点），
  // 再画水面盖住内侧 → 水边留下一条石砌护岸/泥滩色带；它不是绿色，地面着色器按裸地处理（碎石细节 + 斑渍，CBD 段走铺地 = 河滨步道）。不调用 rnd()
  if (RIVER_BANK) { gx.lineJoin = 'round'; const wpath = () => { gx.beginPath(); for (let i = 0; i < WT.length; i += 6) { gx.moveTo(WT[i] / 10, WT[i + 1] / 10); gx.lineTo(WT[i + 2] / 10, WT[i + 3] / 10); gx.lineTo(WT[i + 4] / 10, WT[i + 5] / 10); gx.closePath() } };
    for (const [lw, col] of RIVER_BANK) { gx.lineWidth = lw; gx.strokeStyle = col; wpath(); gx.stroke() } }
  gx.fillStyle = '#4c4636'; gx.beginPath(); for (let i = 0; i < WT.length; i += 6) { gx.moveTo(WT[i] / 10, WT[i + 1] / 10); gx.lineTo(WT[i + 2] / 10, WT[i + 3] / 10); gx.lineTo(WT[i + 4] / 10, WT[i + 5] / 10); gx.closePath() } gx.fill();
  const gt = new THREE.CanvasTexture(gc); gt.flipY = false; gt.colorSpace = THREE.SRGBColorSpace; gt.anisotropy = 8; // 着色器按世界 z 直接取样（画布第 0 行 = BZ0），默认 flipY 会把整张地面图沿 z 镜像
  // CBD 裸地 → 混凝土铺地：CBD 里没有建筑也不是公园的地块（地图里大片米色空地）按 1.6 m 方形铺板画，接缝随 CBD 主街网方向（由附近道路的主方向算出），远处接缝淡出防闪烁
  let pvA = 0; { let hc = 0, hs = 0; for (const e of edges) { const A = nodes[e.a], B = nodes[e.b]; if (Math.hypot(A.x - cbd.x, A.z - cbd.z) > 700 || e.c === 8) continue; const dx = B.x - A.x, dz = B.z - A.z, L = Math.hypot(dx, dz), a = Math.atan2(dz, dx) * 4; hc += Math.cos(a) * L; hs += Math.sin(a) * L } pvA = Math.atan2(hs, hc) / 4 }
  const PAVE_GLSL = `float pvF=bare*(1.-smoothstep(380.,820.,length(w-vec2(${cbd.x.toFixed(1)},${cbd.z.toFixed(1)}))));if(pvF>.002){vec2 pr=mat2(${Math.cos(pvA).toFixed(4)},${(-Math.sin(pvA)).toFixed(4)},${Math.sin(pvA).toFixed(4)},${Math.cos(pvA).toFixed(4)})*w;vec2 sp=pr/1.6,si=floor(sp),sf=fract(sp);float aa=length(fwidth(sp));float jd=min(min(sf.x,1.-sf.x),min(sf.y,1.-sf.y));float jn=(1.-smoothstep(.014,.014+max(aa,.015),jd))*(1.-smoothstep(.12,.45,aa));float tn=(hg(si)-.5)*.11+(hg(si*1.37+9.1)-.5)*.05;vec3 pc=vec3(.655,.64,.60)*(1.+tn)*(.92+gl*.1);pc*=mix(1.,.86,smoothstep(.5,.9,st)*.7);pc*=1.-jn*.3;col=mix(col,pc,pvF);}`;
  // v206 地图边界外：地面贴图默认 ClampToEdge，出了 BX0..BX1 / BZ0..BZ1 就把最外一圈像素无限拉长 → 路面描边变成通到地平线的灰色长条，
  // 河底深褐 #4c4636 在东边 (2818,-928) 拉成一大块近黑的地。出界后 60 m 内把取样色渐变成基础草地色 #7c8a58（线性），isG 随之按草地处理。?edgefade=0 关
  const EDGE_FADE = /[?&]edgefade=0/.test(location.search) ? '' : `{float eo=max(max(${BX0.toFixed(1)}-vWPg.x,vWPg.x-${BX1.toFixed(1)}),max(${BZ0.toFixed(1)}-vWPg.z,vWPg.z-${BZ1.toFixed(1)}));if(eo>0.)mc.rgb=mix(mc.rgb,vec3(.202,.254,.098),smoothstep(0.,60.,eo));}`;
  const gm = new THREE.MeshLambertMaterial({ map: gt }); gm.onBeforeCompile = sh => { sh.uniforms.uDet = { value: BT.grass }; sh.uniforms.uGrv = { value: BT.gravel }; sh.uniforms.ndWet = ndWet; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWPg;').replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWPg=(modelMatrix*vec4(transformed,1.)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nuniform sampler2D uDet,uGrv;uniform float ndWet;varying vec3 vWPg;float hg(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}float vg(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hg(i),hg(i+vec2(1,0)),f.x),mix(hg(i+vec2(0,1)),hg(i+vec2(1,1)),f.x),f.y);}`)
      .replace('#include <map_fragment>', `vec4 mc=texture2D(map,(vWPg.xz-vec2(${BX0.toFixed(1)},${BZ0.toFixed(1)}))/vec2(${(BX1 - BX0).toFixed(1)},${(BZ1 - BZ0).toFixed(1)}));${EDGE_FADE}vec3 dt=texture2D(uDet,vWPg.xz/6.).rgb*.6+texture2D(uDet,vWPg.xz/23.).rgb*.4;float l=dot(dt,vec3(.3,.5,.2));float isG=smoothstep(.02,.12,mc.g-mc.b);
        vec2 w=vWPg.xz;vec3 g=mc.rgb;float gL=dot(g,vec3(.3,.5,.2));float gC=max(g.r,max(g.g,g.b))-min(g.r,min(g.g,g.b));float pk=smoothstep(.17,.27,gC);g=mix(vec3(gL),g,.86-pk*.16);g*=mix(vec3(1.),vec3(1.07,.97,.86),pk);vec2 mw=mat2(${Math.cos(pvA).toFixed(4)},${(-Math.sin(pvA)).toFixed(4)},${Math.sin(pvA).toFixed(4)},${Math.cos(pvA).toFixed(4)})*w;float ms=mw.x/2.4+vg(mw*.02)*1.2;float mAA=fwidth(ms);float mz=smoothstep(-.25,.25,sin(ms*3.14159)/max(mAA*3.14159,.25))*2.-1.;g*=1.+mz*pk*.075*(1.-smoothstep(.3,.8,mAA))*(.6+vg(w*.05+1.7)*.4);float pa=vg(w*.011)*.55+vg(w*.031+5.7)*.3+vg(w*.09)*.15;float dry=smoothstep(.5,.78,pa);g*=mix(vec3(.93,1.,.92),vec3(1.2,1.07,.68),dry*.42);g*=.84+(vg(w*.23)*.6+vg(w*.61+2.3)*.4)*.32;vec3 d=texture2D(uDet,w/2.7).rgb*.5+texture2D(uDet,w/8.3).rgb*.3+texture2D(uDet,w/26.).rgb*.2;vec3 dm=texture2D(uDet,w/26.,12.).rgb;float gr=dot(d,vec3(.3,.5,.2))/max(dot(dm,vec3(.3,.5,.2)),.02);g*=mix(1.,clamp(gr,.45,1.7),.8);g*=1.-smoothstep(.74,.92,vg(w*1.9+3.1))*.16;vec3 col=mix(mc.rgb*vec3(.85+l*.4),g*vec3(.84,.92,.76),isG);vec3 gv=texture2D(uGrv,vWPg.xz/3.1).rgb*.55+texture2D(uGrv,vWPg.xz/11.7).rgb*.45;float gl=dot(gv,vec3(.3,.5,.2))/.72;float st=vg(vWPg.xz*.021)*.6+vg(vWPg.xz*.083)*.4;float bare=1.-isG;
        col*=mix(vec3(1.),vec3(.74+gl*.34),bare);col=mix(col,col*vec3(.86,.83,.78),bare*smoothstep(.45,.85,st)*.8);col=mix(col,col*vec3(.86,1.02,.8),bare*smoothstep(.62,.9,vg(vWPg.xz*.047+7.3))*.55);${PAVE_GLSL}col*=.9+vg(vWPg.xz*.04)*.2;if(ndWet>.001){float wL=dot(col,vec3(.3,.5,.2));vec3 wgc=mix(vec3(wL),col,.8)*vec3(.8,.84,.82);vec3 wbc=col*(.7+.1*vg(vWPg.xz*.13));col=mix(col,mix(wbc,wgc,isG),ndWet);}diffuseColor.rgb*=col;`) };
  const gg = new THREE.PlaneGeometry(BX1 - BX0 + 3000, BZ1 - BZ0 + 3000); gg.rotateX(-Math.PI / 2); gg.translate((BX0 + BX1) / 2, 0, (BZ0 + BZ1) / 2); const gmesh = new THREE.Mesh(gg, gm); gmesh.receiveShadow = true; scene.add(gmesh);
  // ===== 水 =====
  const wg = new THREE.BufferGeometry(); const wv = new Float32Array(WT.length / 2 * 3); for (let i = 0; i < WT.length / 2; i++) { wv[i * 3] = WT[i * 2] / 10; wv[i * 3 + 1] = .08; wv[i * 3 + 2] = WT[i * 2 + 1] / 10 } wg.setAttribute('position', new THREE.BufferAttribute(wv, 3)); wg.computeVertexNormals();
  const wmat = new THREE.MeshPhongMaterial({ color: 0x3f5a52, emissive: 0x07120f, shininess: 120, specular: 0xbbd4e6, side: THREE.DoubleSide });
  wmat.onBeforeCompile = sh => { sh.uniforms.uT = U.time; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWPw;').replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWPw=(modelMatrix*vec4(transformed,1.)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uT;varying vec3 vWPw;').replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nvec2 w=vWPw.xz;vec2 q1=w*.045+vec2(uT*.03,uT*.017),q2=w*.13-vec2(uT*.05,-uT*.04),q3=w*.41+vec2(uT*.11,uT*.07);float h1=sin(q1.x*3.1+sin(q1.y*2.3))*cos(q1.y*2.7+sin(q1.x*1.7)),h2=sin(q2.x*2.2+q2.y*1.3+sin(q2.y*3.1))*.6,h3=sin(q3.x*1.9-q3.y*2.4)*cos(q3.x*.7+q3.y*1.6)*.35;normal=normalize(normal+vec3(h1*.05+h2*.04+h3*.03,0.,(h1-h2)*.04+h3*.035));') };
  const water = new THREE.Mesh(wg, riverShade(wmat, U)); scene.add(water);
  // ===== 道路 =====
  const TILE = 320; const CH = new Map(); const chunk = (x, z) => { const k = Math.floor(x / TILE) * 4096 + Math.floor(z / TILE); let c = CH.get(k); if (!c) CH.set(k, c = { tx: Math.floor(x / TILE), tz: Math.floor(z / TILE), road: new GB(), walk: new GB(), line: new GB(), plaza: new GB(), deck: new GB(), walls: [0, 1, 2, 3, 4, 5].map(() => new GB()), flat: new GB(), tin: new GB(), shop: new GB(), prop: new GB(), bank: new GB() }); return c };
  // v190 河岸护坡：水面三角形里只属于一个三角形的边 = 岸线。每条岸线边沿外法线铺一条 BANK.w 宽的碎石带（水下 .3 m 起，近水深色湿痕 → 1 m 处偏绿褐 → 外侧浅灰褐），
  // 顶点外推方向取相邻两条岸线边法线的平均（斜接，最长 2 倍），转角不留缝。外侧点落在车行道栅格里就收窄到 .5 m（不盖路）。y .012–.03，polygonOffset 压过地面。不调用 rnd()
  if (BANK.on) { const E = new Map(), key = (a, b) => a < b ? a + '|' + b : b + '|' + a, vk = (i) => WT[i] + ',' + WT[i + 1];
    for (let i = 0; i < WT.length; i += 6) for (let k = 0; k < 3; k++) { const a = i + k * 2, b = i + ((k + 1) % 3) * 2, c = i + ((k + 2) % 3) * 2; const K = key(vk(a), vk(b)); const o = E.get(K); if (o) o.n++; else E.set(K, { n: 1, a, b, c }) }
    const VN = new Map(), bnd = []; for (const e of E.values()) { if (e.n !== 1) continue; const ax = WT[e.a] / 10, az = WT[e.a + 1] / 10, bx = WT[e.b] / 10, bz = WT[e.b + 1] / 10, L = Math.hypot(bx - ax, bz - az); if (L < .05) continue;
      let nx = -(bz - az) / L, nz = (bx - ax) / L; const cx = WT[e.c] / 10, cz = WT[e.c + 1] / 10; if ((cx - ax) * nx + (cz - az) * nz > 0) { nx = -nx; nz = -nz } bnd.push([ax, az, bx, bz, nx, nz]);
      for (const k of [vk(e.a), vk(e.b)]) { const v = VN.get(k); if (v) { v[0] += nx; v[1] += nz; v[2]++ } else VN.set(k, [nx, nz, 1]) } }
    const off = (x, z) => { const v = VN.get(Math.round(x * 10) + ',' + Math.round(z * 10)); let ox = v[0], oz = v[1]; const l = Math.hypot(ox, oz); if (l < .2) return [0, 0]; ox /= l; oz /= l; const sc = v[2] === 2 ? Math.min(2, 2 / l) : 1; return [ox * sc, oz * sc] };
    const wAt = (x, z, ox, oz) => { const k = rIdx(x + ox * BANK.w, z + oz * BANK.w), k2 = rIdx(x + ox * BANK.w * .5, z + oz * BANK.w * .5); return (k >= 0 && RAST[k] & 6) || (k2 >= 0 && RAST[k2] & 6) ? .5 : BANK.w };
    const T3 = (g, a, b, c, ca, cb, cc) => { if ((b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]) < 0) { [b, c] = [c, b];[cb, cc] = [cc, cb] } for (const [q, k] of [[a, ca], [b, cb], [c, cc]]) { g.p.push(...q); g.n.push(0, 1, 0); g.u.push(q[0] / 3.1, q[2] / 3.1); g.c.push(...k) } };
    const WET = [.36, .35, .31], MID = [.55, .54, .46], DRY = [.78, .74, .65], upN = [0, 1, 0];
    for (const [ax, az, bx, bz, nx, nz] of bnd) { const [oax, oaz] = off(ax, az), [obx, obz] = off(bx, bz); const wa = wAt(ax, az, oax, oaz), wb = wAt(bx, bz, obx, obz); const g = chunk((ax + bx) / 2, (az + bz) / 2).bank;
      const R = (x, z, ox, oz, d, y) => [x + ox * d, y, z + oz * d];
      const RW3 = w => [[-.3, .03, WET], [Math.min(.35, w * .3), .028, WET], [Math.min(1.1, w * .4), .024, MID], [w, .012, DRY]], rows = RW3(wa), rowsB = RW3(wb);
      for (let r = 0; r < 3; r++) { const A0 = R(ax, az, oax, oaz, rows[r][0], rows[r][1]), B0 = R(bx, bz, obx, obz, rowsB[r][0], rowsB[r][1]), B1 = R(bx, bz, obx, obz, rowsB[r + 1][0], rowsB[r + 1][1]), A1 = R(ax, az, oax, oaz, rows[r + 1][0], rows[r + 1][1]);
        T3(g, A0, B0, B1, rows[r][2], rowsB[r][2], rowsB[r + 1][2]);
        T3(g, A0, B1, A1, rows[r][2], rowsB[r + 1][2], rows[r + 1][2]) } BANK.n++ } }
  const up = [0, 1, 0]; const ROADC = { 0: '#e8e9ec', 1: '#eceef0', 2: '#f0f0f2', 3: '#f3f3f4', 4: '#f6f6f6', 5: '#fafaf8', 6: '#fcfbf8', 7: '#ffffff', 9: '#e07a66', 10: '#eceef0' };
  // dirUV: 人行道板缝沿街道方向——uv 存 (角度+10, 板缝起点=路缘线的侧向坐标)，planar_walk 着色器据此旋转贴图
  const strip = (gb, A, B, o1, o2, y1, y2, col, dirUV) => { const dx = B.x - A.x, dz = B.z - A.z, L = Math.hypot(dx, dz) || 1, nx = -dz / L, nz = dx / L; const k = dirUV ? [Math.atan2(dz, dx) + 10, A.x * nx + A.z * nz + (o1 > 0 ? o1 : o2)] : null; gb.quad([A.x + nx * o1, y1, A.z + nz * o1], [B.x + nx * o1, y2, B.z + nz * o1], [B.x + nx * o2, y2, B.z + nz * o2], [A.x + nx * o2, y1, A.z + nz * o2], up, k, k, k, k, col) };
  const seg = (gb, A, B, t0, t1, o1, o2, dy, col, dirUV) => { const P = t => ({ x: A.x + (B.x - A.x) * t, z: A.z + (B.z - A.z) * t, y: A.y + (B.y - A.y) * t }); const a = P(t0), b = P(t1); strip(gb, a, b, o1, o2, a.y + dy, b.y + dy, col, dirUV) };
  const WHITE = C3(0xeeeeea), YEL = C3(0xf2c230);
  // v198：先求出所有斑马线 + 停止线的矩形（与下面画斑马线的条件完全一样，不调用 rnd），画车道线 / 边线时把落在任何斑马线矩形里的部分扣掉——
  // 原来别的路（路口旁的短段、双向分隔路另一幅、匝道）和本路的车道线直接画在斑马线上，近看像斑马线上又乱画了几道白线。ZEB_OV=0 关掉。
  const ZR = [], ZH = new Map(); if (ZEB_OV) for (const e of edges) { if (e.c === 8 || e.c === 9 || e.c === 10) continue; const A = nodes[e.a], B = nodes[e.b], hw = e.w / 2;
    const tA = A.edges.length >= 3 ? A.W / 2 + 1.5 : 0, tB = B.edges.length >= 3 ? B.W / 2 + 1.5 : 0; const t0 = tA / e.L, t1 = 1 - tB / e.L; if (t1 - t0 < .05) continue; if (A.edges.length >= 3 && B.edges.length >= 3 && e.L < 25) continue; const len = e.L * (t1 - t0);
    for (const [N2, tt, dir] of [[A, t0, 1], [B, t1, -1]]) { if (!N2.light || e.L < 30 || len < 14 || (N2 === A ? B : A).light) continue; const tm = tt + dir * 2.5 / e.L, ux = (B.x - A.x) / e.L, uz = (B.z - A.z) / e.L;
      const r = { e, x: A.x + (B.x - A.x) * tm, z: A.z + (B.z - A.z) * tm, y: A.y + (B.y - A.y) * tm, ux, uz, hl: 2.65, hw: hw + .05 }; ZR.push(r); const R = Math.hypot(r.hl, r.hw);
      for (let gx = Math.floor((r.x - R) / EG); gx <= Math.floor((r.x + R) / EG); gx++) for (let gz = Math.floor((r.z - R) / EG); gz <= Math.floor((r.z + R) / EG); gz++) { const k = gx * 4096 + gz; if (!ZH.has(k)) ZH.set(k, new Set()); ZH.get(k).add(r) } } }
  const zebCands = e => { if (!ZR.length) return []; const A = nodes[e.a], B = nodes[e.b], m = e.w / 2 + 1, S = new Set(); for (let gx = Math.floor((Math.min(A.x, B.x) - m) / EG); gx <= Math.floor((Math.max(A.x, B.x) + m) / EG); gx++) for (let gz = Math.floor((Math.min(A.z, B.z) - m) / EG); gz <= Math.floor((Math.max(A.z, B.z) + m) / EG); gz++) for (const r of ZH.get(gx * 4096 + gz) || []) S.add(r); return [...S] };
  const zebCut = (e, A, B, o, MS, zc) => { if (!zc.length) return MS; const dx = B.x - A.x, dz = B.z - A.z, nx = -dz / e.L, nz = dx / e.L, px = A.x + nx * o, pz = A.z + nz * o; let out = MS;
    for (const r of zc) { let lo = 0, hi = 1; const lim = (a0, a1, mn, mxv) => { if (Math.abs(a1) < 1e-9) { if (a0 < mn || a0 > mxv) { lo = 1; hi = 0 } return } let q1 = (mn - a0) / a1, q2 = (mxv - a0) / a1; if (q1 > q2) [q1, q2] = [q2, q1]; lo = Math.max(lo, q1); hi = Math.min(hi, q2) };
      const rx = px - r.x, rz = pz - r.z; lim(rx * r.ux + rz * r.uz, dx * r.ux + dz * r.uz, -r.hl, r.hl); lim(rx * -r.uz + rz * r.ux, dx * -r.uz + dz * r.ux, -r.hw, r.hw); if (hi - lo <= 1e-4) continue;
      if (Math.abs(A.y + (B.y - A.y) * (lo + hi) / 2 - r.y) > 2.5) continue; const nx2 = []; for (const [s0, s1] of out) { if (hi <= s0 || lo >= s1) { nx2.push([s0, s1]); continue } ZEBOV++; if (lo > s0) nx2.push([s0, lo]); if (hi < s1) nx2.push([hi, s1]) } out = nx2 }
    return out.filter(([s0, s1]) => (s1 - s0) * e.L > .4) };
  for (const e of edges) { const A = nodes[e.a], B = nodes[e.b]; const mx = (A.x + B.x) / 2, mz = (A.z + B.z) / 2; const ch = chunk(mx, mz); const hw = e.w / 2; const raised = A.y > .5 || B.y > .5;
    if (e.c === 8) { strip(ch.plaza, A, B, -hw, hw, A.y + .07, B.y + .07, undefined, PAVER_DIR.on); continue }
    if (e.c === 9) strip(ch.road, A, B, -hw, hw, A.y + .052, B.y + .052, C3(0xc9867a)); else strip(ch.road, A, B, -hw, hw, A.y + .06, B.y + .06, C3(0xa9a9a9));
    if (raised) { // 桥面侧墙 + 栏杆 + 桥墩
      const dx = B.x - A.x, dz = B.z - A.z, nx = -dz / e.L, nz = dx / e.L;
      for (const sd of [-1, 1]) { const o = sd * (hw + .3); ch.deck.quad([A.x + nx * o, A.y - 1.2, A.z + nz * o], [B.x + nx * o, B.y - 1.2, B.z + nz * o], [B.x + nx * o, B.y + 1.1, B.z + nz * o], [A.x + nx * o, A.y + 1.1, A.z + nz * o], [nx * sd, 0, nz * sd], null, null, null, null, C3(0xb9b5ac)) }
      ch.deck.quad([A.x + nx * (hw + .3), A.y - 1.2, A.z + nz * (hw + .3)], [B.x + nx * (hw + .3), B.y - 1.2, B.z + nz * (hw + .3)], [B.x - nx * (hw + .3), B.y - 1.2, B.z - nz * (hw + .3)], [A.x - nx * (hw + .3), A.y - 1.2, A.z - nz * (hw + .3)], [0, -1, 0], null, null, null, null, C3(0x8a8780));
      for (let s = 0; s < e.L; s += 32) { const t = s / e.L; const x = A.x + dx * t, z = A.z + dz * t, y = A.y + (B.y - A.y) * t; if (y < 2) continue; ch.deck.box(x, (y - 1.2) / 2 - .5, z, Math.min(e.w * .7, 6), y - .2, 2.2, C3(0xaaa69c), Math.atan2(dx, dz)) } }
    else if (e.c >= 2 && e.c <= 7) { const sw = e.c <= 4 ? 3.2 : 2.4; const jA = A.edges.length >= 3 ? (A.W / 2 + sw + .5) / e.L : 0, jB = B.edges.length >= 3 ? (B.W / 2 + sw + .5) / e.L : 0; const sides = e.ow ? [-1] : [-1, 1];
      const SP = spans(e, jA, 1 - jB); for (const [s0, s1] of SP) for (const sd of sides) seg(ch.walk, A, B, s0, s1, sd > 0 ? hw : -hw - sw, sd > 0 ? hw + sw : -hw, .045, undefined, true);
      for (const [jA2, jB2s] of SP) for (const sd of sides) { const jA = jA2, jB = 1 - jB2s; const dx = B.x - A.x, dz = B.z - A.z, nx = -dz / e.L * sd, nz = dx / e.L * sd; const Ax = A.x + (B.x - A.x) * jA, Az = A.z + (B.z - A.z) * jA, Bx = A.x + (B.x - A.x) * (1 - jB), Bz = A.z + (B.z - A.z) * (1 - jB), Ay = A.y + (B.y - A.y) * jA, By = A.y + (B.y - A.y) * (1 - jB); ch.walk.quad([Ax + nx * hw, Ay + .045, Az + nz * hw], [Bx + nx * hw, By + .045, Bz + nz * hw], [Bx + nx * hw, By - .1, Bz + nz * hw], [Ax + nx * hw, Ay - .1, Az + nz * hw], [-nx, 0, -nz], null, null, null, null, C3(0xcfcac0)) } }
    // 标线
    const tA = A.edges.length >= 3 ? A.W / 2 + 1.5 : 0, tB = B.edges.length >= 3 ? B.W / 2 + 1.5 : 0; const t0 = tA / e.L, t1 = 1 - tB / e.L; if (t1 - t0 < .05 || e.c === 9 || e.c === 10) continue; if (A.edges.length >= 3 && B.edges.length >= 3 && e.L < 25) continue; const len = e.L * (t1 - t0);
    const MS = spans(e, t0, t1), OVC = LINE_OV ? ovCands(e) : [], ZC = zebCands(e); const dashed = (o, dl, gap, col = WHITE, wd = .14) => { const M = zebCut(e, A, B, o, lineOv(e, A, B, o, MS, OVC), ZC); for (const [a0, a1] of M) for (let s = a0 * e.L; s < a1 * e.L - .5; s += dl + gap) seg(ch.line, A, B, s / e.L, Math.min(a1 * e.L, s + dl) / e.L, o - wd / 2, o + wd / 2, .085, col) };
    const solid = (o, col = WHITE, wd = .14) => { for (const [a0, a1] of zebCut(e, A, B, o, lineOv(e, A, B, o, MS, OVC), ZC)) seg(ch.line, A, B, a0, a1, o - wd / 2, o + wd / 2, .085, col) };
    if (!e.ow && e.w >= 6.5 && e.c <= 7) { if (e.c <= 3) { solid(-.12); solid(.12) } else dashed(0, 3, 6) }
    if (e.ow) { const lanes = Math.max(1, Math.round(e.w / 3.4)); for (let k = 1; k < lanes; k++) dashed(-hw + k * e.w / lanes, 3, 6) }
    if (e.c <= 4 || e.c === 10) { solid(hw - .35, WHITE, .12); solid(-hw + .35, WHITE, .12) }
    if (e.c >= 5 && e.c <= 6 && !e.ow && rnd() < .3) solid(-hw + .25, YEL, .1);
    for (const [N2, tt, dir] of [[A, t0, 1], [B, t1, -1]]) { if (!N2.light || e.L < 30 || len < 14 || (N2 === A ? B : A).light) continue; // 斑马线 + 停止线
      const tz = tt + dir * 1.2 / e.L, za = Math.min(tt, tz + dir * 2.6 / e.L), zb = Math.max(tt, tz + dir * 2.6 / e.L); for (let k = -hw + .6; k < hw - .4; k += 1.1) for (const [a0, a1] of zebOv(e, A, B, k + .275, za, zb, OVC)) seg(ch.line, A, B, a0, a1, k, k + .55, .085, WHITE);
      const ts = tz + dir * 3.4 / e.L, sa = Math.min(ts, ts + dir * .4 / e.L), sb = Math.max(ts, ts + dir * .4 / e.L); for (const [o0, o1] of stopOv(e, A, B, (sa + sb) / 2, e.ow ? -hw : 0, hw, OVC)) seg(ch.line, A, B, sa, sb, o0, o1, .085, WHITE) } }
  for (const n of nodes) { if (n.edges.length < 2 || !n.W) continue; const es = n.edges.map(j => edgeOf(n.id, j)); if (es.every(e => e.c === 8)) continue; const ch = chunk(n.x, n.z); const rs = es.filter(e => e.c !== 8); const r = rs.length === 2 && n.edges.length === 2 ? Math.min(rs[0].w, rs[1].w) / 2 : Math.max(...rs.map(e => e.w)) / 2; /* v125：路口圆盘只按车行/步道宽度（不含 c8 广场）；两段路换宽度的弯点用窄的那段，不再在窄路的人行道上鼓出一块沥青 */ const col = es.every(e => e.c === 9) ? C3(0xc9867a) : C3(0xa9a9a9); const dy = es.every(e => e.c === 9) ? .052 : .06; for (let k = 0; k < 12; k++) { const a1 = k / 12 * Math.PI * 2, a2 = (k + 1) / 12 * Math.PI * 2; ch.road.tri([n.x, n.y + dy, n.z], [n.x + Math.sin(a1) * r, n.y + dy, n.z + Math.cos(a1) * r], [n.x + Math.sin(a2) * r, n.y + dy, n.z + Math.cos(a2) * r], up, null, null, null, col) } }
  for (const [x, z, r, y] of XINGS) { const ch = chunk(x, z); for (let k = 0; k < 14; k++) { const a1 = k / 14 * Math.PI * 2, a2 = (k + 1) / 14 * Math.PI * 2; ch.road.tri([x, y + .062, z], [x + Math.sin(a1) * r, y + .062, z + Math.cos(a1) * r], [x + Math.sin(a2) * r, y + .062, z + Math.cos(a2) * r], up, null, null, null, C3(0xa9a9a9)) } }
  for (const n of nodes) { if (!n.edges.length) continue; const es = n.edges.map(j => edgeOf(n.id, j)); if (!es.some(e => e.c === 8)) continue; const r = Math.max(...es.filter(e => e.c === 8).map(e => e.w)) / 2; const ch = chunk(n.x, n.z); let pk = null; if (PAVER_DIR.on) { const e8 = es.filter(e => e.c === 8).reduce((p, q) => q.w > p.w ? q : p), A = nodes[e8.a], B = nodes[e8.b], dx = B.x - A.x, dz = B.z - A.z, L = Math.hypot(dx, dz) || 1; pk = [Math.atan2(dz, dx) + 10, A.x * -dz / L + A.z * dx / L + e8.w / 2] } /* v212 路口圆盘铺石与最宽那条步行街同向同缝 */ for (let k = 0; k < 10; k++) { const a1 = k / 10 * Math.PI * 2, a2 = (k + 1) / 10 * Math.PI * 2; ch.plaza.tri([n.x, n.y + .07, n.z], [n.x + Math.sin(a1) * r, n.y + .07, n.z + Math.cos(a1) * r], [n.x + Math.sin(a2) * r, n.y + .07, n.z + Math.cos(a2) * r], up, pk, pk, pk) } }
  // 铁路
  // v180：OSM 里铁路与车行道的交叉全是立交（路桥跨铁路 / 铁路隧道），但非高架的路桥 y=0，铁轨（.16 m）和道砟就画在路面上，像一条跑道横过 Milton Rd / Upper Roma St / Hale St 等。
  // 沿每段铁路 .5 m 采样，道砟中线或两侧 ±2 m 落在地面车行道（非 c8 步道、y<1）上的区间不画，只把剩下的连续区间画成长条（三角形几乎不增加）；高架桥下的铁路照旧。RAIL_CUT=0 可关掉。
  const railCut = (x, z) => { for (const e of edgesNear(x, z)) { if (e.c === 8) continue; const [t, d] = segT(e, x, z); if (d > e.w / 2 + .4) continue; if (nodes[e.a].y + (nodes[e.b].y - nodes[e.a].y) * t < 1) return true } return false };
  // v182：Merivale 铁路桥（OSM meta 1 的铁路段压在河上）原来贴着水面画（y .05/.16），河上只剩两条白线。先按铁路线网求每个采样点沿线到"桥上落水点"的距离 d，
  // 桥上 y = RAIL_DECK，往两岸按 4% 坡放到地面；抬起的部分不做路面切口（从路上方跨过），并加桥面板 + 护墙 + 每 30 m 一个桥墩（单独一个投影网格）。RAIL_LIFT=0 可关掉。
  const RPL = []; eachPoly(RL, 2, (p, meta) => { const cum = [0]; for (let k = 1; k < p.length; k++) cum.push(cum[k - 1] + Math.hypot(p[k][0] - p[k - 1][0], p[k][1] - p[k - 1][1])); RPL.push({ p, meta: meta[0], cum, L: cum[cum.length - 1], wet: [] }) });
  const rkey = (q) => Math.round(q[0]) * 100003 + Math.round(q[1]); const RD = new Map(); const rget = k => RD.has(k) ? RD.get(k) : 1e9;
  if (RAIL_LIFT) for (const r of RPL) { if (r.meta !== 1) continue; for (let k = 1; k < r.p.length; k++) { const l = r.cum[k] - r.cum[k - 1], m = Math.max(1, Math.ceil(l / 2)); for (let s2 = 0; s2 <= m; s2++) { const t = s2 / m; if (inRiver(r.p[k - 1][0] + (r.p[k][0] - r.p[k - 1][0]) * t, r.p[k - 1][1] + (r.p[k][1] - r.p[k - 1][1]) * t)) r.wet.push(r.cum[k - 1] + l * t) } }
    if (r.wet.length) { const ka = rkey(r.p[0]), kb = rkey(r.p[r.p.length - 1]); RD.set(ka, Math.min(rget(ka), Math.min(...r.wet))); RD.set(kb, Math.min(rget(kb), r.L - Math.max(...r.wet))) } }
  if (RD.size) for (let it = 0; it < 12; it++) for (const r of RPL) { const ka = rkey(r.p[0]), kb = rkey(r.p[r.p.length - 1]); const a = rget(ka), b = rget(kb); if (b + r.L < a) RD.set(ka, b + r.L); if (a + r.L < b) RD.set(kb, a + r.L) }
  const RAMP = RAIL_DECK / .04 + 6; RAILLIFT = 0;
  const railD = (r, s2) => { let d = Math.min(rget(rkey(r.p[0])) + s2, rget(rkey(r.p[r.p.length - 1])) + r.L - s2); for (const w of r.wet) d = Math.min(d, Math.abs(w - s2)); return d };
  const railY = d => d < 6 ? RAIL_DECK : Math.max(0, RAIL_DECK - (d - 6) * .04);
  { const rgb = new GB(), sgb = new GB(); RAILCUT = 0; const CON = C3(0xa9a59c), UND = C3(0x7f7c75), PIER = C3(0x9d998f);
   for (const r of RPL) { const p = r.p; const near = RD.size && Math.min(rget(rkey(p[0])), rget(rkey(p[p.length - 1])), r.wet.length ? 0 : 1e9) < RAMP + r.L; let pier = 15;
    for (let k = 1; k < p.length; k++) { const A0 = { x: p[k - 1][0], z: p[k - 1][1] }, B0 = { x: p[k][0], z: p[k][1] }; const dx = B0.x - A0.x, dz = B0.z - A0.z, L = Math.hypot(dx, dz) || 1, nx = -dz / L, nz = dx / L;
    const n = Math.max(1, Math.ceil(L / .5)), cut = [], ys = []; for (let i = 0; i <= n; i++) { const x = A0.x + dx * i / n, z = A0.z + dz * i / n; const y = near ? railY(railD(r, r.cum[k - 1] + L * i / n)) : 0; ys.push(y); if (y > 0) RAILLIFT++; cut.push(RAIL_CUT && y < 1.5 && (railCut(x, z) || railCut(x + nx * 2, z + nz * 2) || railCut(x - nx * 2, z - nz * 2))) }
    const P = i => ({ x: A0.x + dx * i / n, z: A0.z + dz * i / n });
    let i0 = -1; for (let i = 0; i <= n + 1; i++) { const free = i <= n && !cut[i]; if (free && i0 < 0) i0 = i; if (!free && i0 >= 0) { const i1 = i - 1; if (i1 > i0) {
      // 平地整段一条长条；抬起的部分每 8 个采样（4 m）一节，跟着坡走
      const st = ys.slice(i0, i1 + 1).some(y => y > 0) ? 8 : i1 - i0;
      for (let a = i0; a < i1; a += st) { const b = Math.min(i1, a + st), A = P(a), B = P(b), ya = ys[a], yb = ys[b];
        strip(rgb, A, B, -2, 2, ya + .05, yb + .05, C3(0x6b625a)); for (const o of [-.75, .75]) strip(rgb, A, B, o - .06, o + .06, ya + .16, yb + .16, C3(0xb0b0b0));
        if (ya > .3 || yb > .3) { const ba = ya < 2.5 ? 0 : ya - 1.1, bb = yb < 2.5 ? 0 : yb - 1.1; // 低处是实心挡土墙，高处是桥面板
          strip(sgb, A, B, -2.3, 2.3, ya + .02, yb + .02, CON);
          for (const sd of [-1, 1]) { const o = sd * 2.3; sgb.quad([A.x + nx * o, ba, A.z + nz * o], [B.x + nx * o, bb, B.z + nz * o], [B.x + nx * o, yb + .55, B.z + nz * o], [A.x + nx * o, ya + .55, A.z + nz * o], [nx * sd, 0, nz * sd], null, null, null, null, CON);
            sgb.quad([A.x + nx * o * .96, ya + .02, A.z + nz * o * .96], [B.x + nx * o * .96, yb + .02, B.z + nz * o * .96], [B.x + nx * o * .96, yb + .55, B.z + nz * o * .96], [A.x + nx * o * .96, ya + .55, A.z + nz * o * .96], [-nx * sd, 0, -nz * sd], null, null, null, null, CON) }
          if (ba > 0 || bb > 0) sgb.quad([A.x + nx * 2.3, ba, A.z + nz * 2.3], [B.x + nx * 2.3, bb, B.z + nz * 2.3], [B.x - nx * 2.3, bb, B.z - nz * 2.3], [A.x - nx * 2.3, ba, A.z - nz * 2.3], [0, -1, 0], null, null, null, null, UND) } } } i0 = -1 }
      if (i <= n && cut[i]) RAILCUT++ }
    // 桥墩：沿线每 30 m，桥面 ≥ 3 m 处
    for (let i = 0; i <= n; i++) { pier -= L / n; if (pier > 0 || ys[i] < 3) continue; pier = 30; const q = P(i); if (inBuilding(q.x, q.z)) continue; const bot = inRiver(q.x, q.z) ? -1 : -.2, top = ys[i] - 1.1; sgb.box(q.x, (top + bot) / 2, q.z, 3.4, top - bot, 1.6, PIER, Math.atan2(dx, dz)) } } }
   const m = new THREE.Mesh(rgb.build(), lam); m.receiveShadow = true; m.userData.ck = 'rail'; scene.add(m);
   if (sgb.p.length) { const sm = new THREE.Mesh(sgb.build(), lam); sm.castShadow = sm.receiveShadow = true; sm.userData.ck = 'railbridge'; scene.add(sm) } }
  // ===== 建筑 =====
  const houseFronts = (p, sgn) => { const n = p.length, d = new Array(n).fill(99), f = new Array(n).fill(false); let best = 99, bk = 0, bl = 0;
    for (let k = 0; k < n; k++) { const [x1, z1] = p[k], [x2, z2] = p[(k + 1) % n]; const L = Math.hypot(x2 - x1, z2 - z1); if (L < .05) continue; if (L > bl) { bl = L; bk = k }
      if (L < 2.5) continue; const nx = sgn * (z2 - z1) / L, nz = -sgn * (x2 - x1) / L, mx = (x1 + x2) / 2, mz = (z1 + z2) / 2;
      for (let t = 2; t <= 24; t += 2) { const i = rIdx(mx + nx * t, mz + nz * t); if (i >= 0 && RAST[i] & 4) { d[k] = t; break } } if (d[k] < best) best = d[k] }
    if (best > 24) { f[bk] = true; return f } for (let k = 0; k < n; k++) f[k] = d[k] <= best + 3; return f };
  const W_TILE = [12, 12, 12, 9, 6, 16]; const HOUSE_WALL = [0xf4f1ea, 0xfbf6e3, 0xe9f1e6, 0xe6eef5, 0xf6ead8, 0xf2e3e3, 0xeef0d8];
  const roofCap = ngb(); roofCap.vn = 84; // v182 屋脊盖瓦 + 檐沟（近处才画）
  const ROOF_TIN = [0x8e3b33, 0x5f6b66, 0xd9d9d4, 0x48606b, 0x6d7f5a, 0x9aa0a4, 0x3d4448, 0xb05a3c];
  let bi = 0; eachPoly(BL, 3, (p, [h10, st]) => { bi++; let h = h10 / 10; const n = p.length; let A2 = 0, cx = 0, cz = 0; for (let k = 0; k < n; k++) { const [x1, z1] = p[k], [x2, z2] = p[(k + 1) % n]; A2 += x1 * z2 - x2 * z1; cx += x1; cz += z1 } cx /= n; cz /= n; const area = Math.abs(A2) / 2; const sgn = A2 > 0 ? 1 : -1;
    if (coversRoad(BL0.get(bi) || p)) { SKIPPED++; unRast(p); return }
    if (isHallFootprint(cx, cz, h)) { for (let k = 0; k < n; k++) { const [x1, z1] = p[k], [x2, z2] = p[(k + 1) % n]; addWall(x1, z1, x2, z2, h) } return }
    const ch = chunk(cx, cz); const gbw = ch.walls[st]; const tint = st === 3 ? C3(pick(HOUSE_WALL)) : st === 0 ? C3(pick([0xffffff, 0xcfe3f0, 0xe8d6b8, 0xbfe0da, 0xd6d9e0, 0xa9c4dc]), rr(-.04, .03)) : st === 2 ? C3(pick([0xffffff, 0xf0d8c8, 0xe0c8b0, 0xd8d0c8])) : st === 5 ? C3(pick([0xffffff, 0xf2ece0, 0xe6e9ee, 0xf3e6d6])) : st === 1 ? C3([0xffffff, 0xf3ebdf, 0xe9ecee, 0xf4e4d2, 0xe2e6dc][Math.abs(Math.floor(cx * 7.13 + cz * 3.71)) % 5], rr(-.06, .03)) : C3(0xffffff, rr(-.08, .04)); const uo = rnd() * 8;
    // 坡屋顶（房子：近似矩形时用四坡顶）
    const q0 = BL0.get(bi) || p; let qa = 0; for (let k = 0; k < n; k++) { const [x1, z1] = q0[k], [x2, z2] = q0[(k + 1) % n]; qa += x1 * z2 - x2 * z1 } qa = Math.abs(qa) / 2; // v118：坡顶/店面这两个会多抽随机数的判断按原始轮廓 q0 做，推角的楼 rnd 次数不变
    let hip = null; if (st === 3 || (st === 4 && qa < 200)) { hip = minRect(q0); if (hip.L * hip.W > qa * 1.35 || hip.W > 22) hip = null; else if (q0 !== p) hip = minRect(p) }
    const wallH = hip ? Math.max(3, h * .68) : h; const shopOK = (st === 0 || st === 2 || st === 5 || st === 1) && Math.hypot(cx - 300, cz + 250) < 1700;
    const shopQ = (k) => { const [x1, z1] = q0[k], [x2, z2] = q0[(k + 1) % n]; const L = Math.hypot(x2 - x1, z2 - z1); if (!(shopOK && L > 5 && wallH > 7)) return false; const nx = sgn * (z2 - z1) / L, nz = -sgn * (x2 - x1) / L, mx = (x1 + x2) / 2, mz = (z1 + z2) / 2; const k1 = rIdx(mx + nx * 6, mz + nz * 6), k2 = rIdx(mx + nx * 10, mz + nz * 10); return (k1 >= 0 && RAST[k1] & 4) || (k2 >= 0 && RAST[k2] & 4) };
    // v175：木板屋只有临街的墙用正面贴图（阳台栏杆 + 两扇窗），其余墙用侧墙变体（贴图下半）。临街 = 外法线方向 2–24 m 内最先碰到道路的那面墙（±3 m 内并列的也算，转角房两面临街）；找不到路就用最长的墙。不调用 rnd()
    const hFront = st === 3 ? houseFronts(p, sgn) : null;
    let s = 0; for (let k = 0; k < n; k++) { const [x1, z1] = p[k], [x2, z2] = p[(k + 1) % n]; const dx = x2 - x1, dz = z2 - z1, L = Math.hypot(dx, dz); if (L < .05) { if (q0 !== p && shopQ(k)) rnd(); continue } const nx = sgn * dz / L, nz = -sgn * dx / L; const tw = W_TILE[st]; const vt = st === 3 ? wallH : st === 4 ? 3.2 : tw; const u0 = uo + s / tw, u1 = uo + (s + L) / tw;
      const v0 = st === 0 ? (bi * 37) % 61 : hFront ? (hFront[k] ? .5 : 0) : 0, vs = hFront ? .5 : 1; gbw.quad([x1, 0, z1], [x2, 0, z2], [x2, wallH, z2], [x1, wallH, z1], [nx, 0, nz], [u0, v0], [u1, v0], [u1, v0 + vs * wallH / vt], [u0, v0 + vs * wallH / vt], tint); addWall(x1, z1, x2, z2, hip ? h : wallH);
      if (shopQ(k)) shopFront(ch.shop, x1, z1, x2, z2, nx, nz, L)
      s += L }
    if (hip) hipRoof(ch.tin, hip, wallH, C3(pick(ROOF_TIN), rr(-.05, .05)), roofCap);
    else { const cont = p.map(([x, z]) => new THREE.Vector2(x, z)); let tris = []; try { tris = THREE.ShapeUtils.triangulateShape(cont, []) } catch (e) { } const rc = st === 3 || st === 4 ? C3(pick(ROOF_TIN)) : C3(st === 0 ? 0x6f7378 : 0xb8b4ab, rr(-.06, .04)); const gb = st === 3 || st === 4 ? ch.tin : ch.flat;
      for (const [a, b, c] of tris) gb.tri([p[a][0], h, p[a][1]], [p[b][0], h, p[b][1]], [p[c][0], h, p[c][1]], up, [p[a][0] / 6, p[a][1] / 6], [p[b][0] / 6, p[b][1] / 6], [p[c][0] / 6, p[c][1] / 6], rc);
      if (h > 22 && area > 250 && st !== 3) { // 屋顶机房 / 女儿墙
        const r = minRect(p); if (r.W > 8 && inPoly(p, r.cx, r.cz)) ch.flat.box(r.cx, h + 2, r.cz, r.W * .35, 4, r.L * .3, C3(0x9a978f), Math.atan2(r.ux, r.uz));
        for (let k = 0; k < n; k++) { const [x1, z1] = p[k], [x2, z2] = p[(k + 1) % n]; const L = Math.hypot(x2 - x1, z2 - z1); if (L < 1) continue; const nx = sgn * (z2 - z1) / L, nz = -sgn * (x2 - x1) / L; ch.flat.quad([x1, h, z1], [x2, h, z2], [x2, h + 1.1, z2], [x1, h + 1.1, z1], [nx, 0, nz], null, null, null, null, C3(0xa8a49b)) } }
      if (h > 120) ch.flat.box(cx, h + 9, cz, 1.2, 18, 1.2, C3(0xdddddd)) } });
  const wallMats = BT.walls.map(([m, e], i) => { const o = { map: m, emissiveMap: e, emissive: 0xffffff, emissiveIntensity: 0, vertexColors: true }; const mat = i === 0 ? new THREE.MeshStandardMaterial({ ...o, metalness: .55, roughness: .26 }) : i === 1 ? new THREE.MeshStandardMaterial({ ...o, metalness: .12, roughness: .7 }) : new THREE.MeshLambertMaterial(o); aoWall(mat, 'w' + i, i === 0); NIGHT_MATS.push([mat, i === 3 ? .55 : .7]); return mat });
  const tinMat = wetRoof(new THREE.MeshLambertMaterial({ map: BT.tin, vertexColors: true }), 'tin'); const flatMat = wetRoof(new THREE.MeshLambertMaterial({ map: BT.roofFlat, vertexColors: true }), 'flat');
  const roadMat = wetRoad(planarMat(BT.asphalt, 7, 'road', true), U); ROADMAT = roadMat; const bankMat = WET_BANK ? wetProp(planarMat(BT.gravel, 3.1, 'bank')) : planarMat(BT.gravel, 3.1, 'bank'); /* v203 河岸碎石带下雨变湿（wetProp） */ bankMat.polygonOffset = true; bankMat.polygonOffsetFactor = -1; bankMat.polygonOffsetUnits = -1; const _rm = 0, walkMat = planarMat(BT.sidewalk, 5, 'walk'), plazaMat = planarMat(BT.pavers, 4, 'walk'); const lineMat = new THREE.MeshLambertMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const shopMat = new THREE.MeshLambertMaterial({ map: BT.shop[0], emissiveMap: BT.shop[1], vertexColors: true, emissive: 0xffffff, emissiveIntensity: .3 }); NIGHT_MATS.push([{ set emissiveIntensity(v) { shopMat.emissiveIntensity = .3 + v } }, .5]); // 白天店内也亮灯（只有室内区域在 emissiveMap 里）
  // v132: 两条路相接的弯道节点，两段人行道都是方头，弯道外侧留下一块三角形草地缺口 —— 用一个梯形把外侧补上（内侧本来就重叠）
  BENDFILL = 0; for (const N of nodes) { if (N.edges.length !== 2 || N.y > .3) continue; const es = N.edges.map(k => edgeOf(N.id, k)); if (es.some(e => !e || e.c < 2 || e.c > 7 || e.y > .3 || nodes[e.a].y > .5 || nodes[e.b].y > .5)) continue;
    const arm = es.map(e => { const f = e.b === N.id ? 1 : -1, O = nodes[f > 0 ? e.a : e.b], L = Math.hypot(N.x - O.x, N.z - O.z) || 1, sp = spans(e, 0, 1); return { e, f, dx: (N.x - O.x) / L, dz: (N.z - O.z) / L, hw: e.w / 2, sw: e.c <= 4 ? 3.2 : 2.4, end: f > 0 ? sp.length && sp[sp.length - 1][1] > .999 : sp.length && sp[0][0] < .001 } });
    const [p, q] = arm; if (!p.end || !q.end) continue; const cr = p.dx * -q.dz - p.dz * -q.dx, dt = p.dx * -q.dx + p.dz * -q.dz; // q 反向 = 离开节点的方向
    if (es[0] === es[1] || Math.abs(cr) < .05) continue; // 几乎直线（<3°）不补；v146：急转弯 >120°（匝道掉头尖）改用扇形环补，不再让圆头沥青伸进草地
    const s = cr > 0 ? -1 : 1; // 外侧（世界坐标，相对行进方向左 = +1）
    const has = (a, fo) => !a.e.ow || s * fo < 0; if (!has(p, p.f) || !has(q, -q.f)) continue; // 单行道只有边方向的右侧有人行道
    const nP = [-p.dz * s, p.dx * s], nQ = [q.dz * s, -q.dx * s]; // q 的行进方向是 (-q.dx, -q.dz)
    const y = N.y + .045, P = (n, o) => [N.x + n[0] * o, y, N.z + n[1] * o];
    if (dt < -.5) { const wr = a => Math.atan2(Math.sin(a), Math.cos(a)), aP = Math.atan2(nP[0], nP[1]), aF = Math.atan2(p.dx, p.dz), aQ = Math.atan2(nQ[0], nQ[1]); const tot = wr(aF - aP) + wr(aQ - aF); const K = Math.max(2, Math.ceil(Math.abs(tot) / (Math.PI / 10))); const R = (a, r) => [N.x + Math.sin(a) * r, y, N.z + Math.cos(a) * r];
      for (let k = 0; k < K; k++) { const a0 = aP + tot * k / K, a1 = aP + tot * (k + 1) / K, h0 = p.hw + (q.hw - p.hw) * k / K, h1 = p.hw + (q.hw - p.hw) * (k + 1) / K, w0 = p.sw + (q.sw - p.sw) * k / K, w1 = p.sw + (q.sw - p.sw) * (k + 1) / K; chunk(N.x, N.z).walk.quad(R(a0, h0), R(a0, h0 + w0), R(a1, h1 + w1), R(a1, h1), up) } BENDFILL++; continue }
    chunk(N.x, N.z).walk.quad(P(nP, p.hw), P(nP, p.hw + p.sw), P(nQ, q.hw + q.sw), P(nQ, q.hw), up); BENDFILL++ }
  // ===== 街道小品：垃圾桶 / 消防栓 / 停车牌 =====
  { let pi = 0; for (const e of edges) { if (e.c < 2 || e.c > 6 || e.y > .3 || e.L < 22) continue; const A = nodes[e.a], B = nodes[e.b]; const mx = (A.x + B.x) / 2, mz = (A.z + B.z) / 2; if (Math.hypot(mx - 300, mz + 250) > 1800) continue; const nx = -(B.z - A.z) / e.L, nz = (B.x - A.x) / e.L;
    for (let s = 8; s < e.L - 8; s += 26) { const sd = (pi++ % 2) ? 1 : -1; if (e.ow && sd > 0) continue; const t = s / e.L, o = sd * (e.w / 2 + .55); const x = A.x + (B.x - A.x) * t + nx * o, z = A.z + (B.z - A.z) * t + nz * o; if (inBuilding(x, z) || W_onRoadOther(x, z, e)) continue; const ch = chunk(x, z), ry = Math.atan2(nx, nz); const kind = pi % 5;
      if (kind === 0) { ch.prop.box(x, .45, z, .22, .9, .22, C3(0xd23a2a)); ch.prop.box(x, .92, z, .3, .12, .3, C3(0xd8d8d8)) }
      else if (kind === 1 || kind === 3) { ch.prop.box(x, .55, z, .62, 1.05, .7, C3(kind === 1 ? 0x2f6b3a : 0xd9b21f), ry); ch.prop.box(x, 1.1, z, .66, .08, .74, C3(0x2a2a2a), ry) }
      else { ch.prop.box(x, 1.25, z, .07, 2.5, .07, C3(0x9aa0a6)); ch.prop.box(x, 2.35, z, .05, .45, .32, C3(0xf2f2f2), ry); ch.prop.box(x, 2.35, z + .001, .055, .18, .2, C3(0x2e7d32), ry) } addSolid(x, z, .5, .5, 1) } } }
  // 分块网格要在街道小品放进 ch.prop 之后才 build（v88 之前先 build 后放，垃圾桶/消防栓/停车牌一直是看不见的碰撞体）
  // 远景合并 (v88): 2×2 个 320 m 块的同材质几何体放进同一组顶点缓冲；每个块的网格只用自己的 drawRange（共享属性，不多占显存），
  // 另有一个画整组的合并网格。相机离这一组足够远时 farChunks() 只显示合并网格（1 次 draw call 代替最多 4 次）。
  const KINDS = [[c => c.road, roadMat, 0, 'road'], [c => c.walk, walkMat, 0, 'walk'], [c => c.plaza, plazaMat, 0, 'plaza'], [c => c.line, lineMat, 0, 'line', { cullD: 240 }], [c => c.deck, lam, 1, 'deck'], ...[0, 1, 2, 3, 4, 5].map(i => [c => c.walls[i], wallMats[i], 1, 'wall' + i]), [c => c.flat, flatMat, 1, 'flat'], [c => c.tin, tinMat, 1, 'tin'], [c => c.shop, shopMat, 0, 'shop', { cullDay: 420 }], [c => c.prop, lam, 1, 'prop', { cullD: 220 }], [c => c.bank, bankMat, 0, 'bank']];
  // v94: 两级 —— 4×4 个块一组共用一个顶点缓冲（按 2×2 子组连续排列），2×2 子组和单块都只是其中的 drawRange；
  // 整个 4×4 组都在远处时 farChunks() 可以用一次 draw call 画完（多画的看不见的三角形有上限）。
  const SG = new Map(); for (const c of CH.values()) { const k = (c.tx >> 2) * 4096 + (c.tz >> 2); let l = SG.get(k); if (!l) SG.set(k, l = []); l.push(c) }
  FARCH.groups.length = 0;
  const rng = (mg, st, n, box) => { const kg = new THREE.BufferGeometry(); for (const a in mg.attributes) kg.setAttribute(a, mg.attributes[a]); kg.setDrawRange(st, n); kg.boundingBox = box; kg.boundingSphere = box.getBoundingSphere(new THREE.Sphere()); return kg };
  for (const cs of SG.values()) { const grp = { box: new THREE.Box3(), ents: [] };
    cs.sort((a, b) => (((a.tx >> 1) & 1) * 2 + ((a.tz >> 1) & 1)) - (((b.tx >> 1) & 1) * 2 + ((b.tz >> 1) & 1)));
    for (const [get, mat, sh, ck, ud] of KINDS) { const cg = cs.map(c => [c, get(c)]).filter(([, g]) => !g.empty); if (!cg.length) continue;
      const mk = (geo, far) => { const m = new THREE.Mesh(geo, mat); m.userData.ck = far ? ck + (far > 1 ? 'B' : 'F') : ck; if (ud) Object.assign(m.userData, ud); m.receiveShadow = true; if (sh) m.castShadow = true; scene.add(m); return m };
      if (cg.length === 1 || (ud && ud.cullD)) { for (const [, g] of cg) mk(g.build(), 0); continue } // 只在近处画的细节不合并
      const all = cg.map(([, g]) => g.build()), mg = mergeGeometries(all); mg.computeBoundingBox(); mg.computeBoundingSphere(); let st = 0; const subs = new Map();
      all.forEach((g, i) => { const c = cg[i][0], sk = ((c.tx >> 1) & 1) * 2 + ((c.tz >> 1) & 1), n = g.attributes.position.count; g.computeBoundingBox(); let sb = subs.get(sk); if (!sb) subs.set(sk, sb = { st, n: 0, kids: [], box: new THREE.Box3() });
        sb.kids.push({ m: mk(rng(mg, st, n, g.boundingBox), 0), tris: n / 3 }); sb.n += n; sb.box.union(g.boundingBox); st += n; g.dispose() });
      const sl = [...subs.values()]; for (const sb of sl) { sb.fm = null; if (sb.kids.length > 1) { sb.fm = mk(rng(mg, sb.st, sb.n, sb.box.clone()), 1); sb.fm.visible = false } }
      let bm = null; if (sl.length > 1) { bm = mk(mg, 2); bm.visible = false } grp.ents.push({ bm, tris: st / 3, subs: sl }); grp.box.union(mg.boundingBox) }
    if (grp.ents.length) FARCH.groups.push(grp) }
  // ===== 树 =====
  const trees = []; const okTree = (x, z) => { for (const [a, b] of [[0, 0], [2.5, 0], [-2.5, 0], [0, 2.5], [0, -2.5]]) { const k = rIdx(x + a, z + b); if (k < 0 || (RAST[k] & (a || b ? 3 : 7))) return false } return true };
  eachPoly(PK, 2, (p, [k]) => { if (k === 2 || k === 3) return; let a = 0, x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < p.length; i++) { const [xa, za] = p[i], [xb, zb] = p[(i + 1) % p.length]; a += xa * zb - xb * za; x0 = Math.min(x0, xa); x1 = Math.max(x1, xa); z0 = Math.min(z0, za); z1 = Math.max(z1, za) } const cnt = Math.min(400, Math.abs(a) / 2 / (k === 5 ? 70 : 260));
    for (let i = 0; i < cnt; i++) { const x = rr(x0, x1), z = rr(z0, z1); if (inPoly(p, x, z) && okTree(x, z)) trees.push([x, z, rr(.8, 1.4), rnd() < .12 ? 1 : rnd() < .2 ? 2 : 0]) } });
  for (const e of edges) { if (e.c < 3 || e.c > 7 || e.y > .3) continue; const A = nodes[e.a], B = nodes[e.b]; const nx = -(B.z - A.z) / e.L, nz = (B.x - A.x) / e.L; for (let s = 6; s < e.L - 6; s += rr(10, 16)) for (const sd of [-1, 1]) { if (rnd() > .5) continue; const o = sd * (e.w / 2 + (e.c <= 4 ? 2.2 : 1.6)); const x = A.x + (B.x - A.x) * s / e.L + nx * o, z = A.z + (B.z - A.z) * s / e.L + nz * o; if (okTree(x, z)) trees.push([x, z, rr(.6, 1), e.c >= 5 && rnd() < .3 ? 1 : 0]) } }
  { const sb = LL(-27.4772, 153.0218); for (let i = 0; i < 120; i++) { const x = sb.x + rr(-160, 160), z = sb.z + rr(-260, 260); if (okTree(x, z)) trees.push([x, z, rr(.9, 1.2), 3]) } }
  if (trees.length > 14000) trees.length = 14000;
  const tg = new THREE.CylinderGeometry(.18, .3, 1, 5); tg.translate(0, .5, 0); /* v178: 远处树瓦片的树干：3 棱、无顶底盖（6 面 vs 20 面），粗一点补回剪影 */ const tg0 = new THREE.CylinderGeometry(.2, .33, 1, 3, 1, true); tg0.translate(0, .5, 0); const cgL = crownGeo(1), cg = shLodGeo(crownGeo(2), cgL), cgL0 = crownGeo(0); TREE_LOD.length = 0; const pg = palmGeo(); let pgLo = null; PALM_LOD.length = 0; const trunkMat = new THREE.MeshLambertMaterial({ color: 0x6b5442 }); trunkMat.onBeforeCompile = sh => treeCutSh(sh, false); trunkMat.customProgramCacheKey = () => 'trunkcut'; wetProp(trunkMat); const crownMat = foliageMat(BT.leaves);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), V = new THREE.Vector3(), CC = new THREE.Color();
  const TCH = new Map(); for (const t of trees) { const k = Math.floor(t[0] / 400) * 4096 + Math.floor(t[1] / 400); let l = TCH.get(k); if (!l) TCH.set(k, l = []); l.push(t) }
  for (const list of TCH.values()) { const norm = list.filter(t => t[3] !== 3), palms = list.filter(t => t[3] === 3);
    if (norm.length) { const trunk = new THREE.InstancedMesh(tg, trunkMat, norm.length), crown = new THREE.InstancedMesh(cg, crownMat, norm.length);
      norm.forEach(([x, z, s, sp], i) => { const th = sp === 2 ? 4.5 : 3.2; M.compose(V.set(x, 0, z), Q.identity(), S.set(s * 1.3, th * s, s * 1.3)); trunk.setMatrixAt(i, M); const cr = (sp === 2 ? 4.2 : 2.9) * s; const col = CC.setHex(sp === 1 ? pick([0x8f6bd6, 0xa07de0, 0x7d5cc4]) : sp === 2 ? pick([0x37632e, 0x3e6a31]) : pick([0x4f7f3a, 0x5a8a3e, 0x6b8f45, 0x7d9a50, 0x46703a])).offsetHSL(0, 0, rr(-.04, .04));
        Q.setFromEuler(new THREE.Euler(rr(-.15, .15), rnd() * 6, rr(-.15, .15))); M.compose(V.set(x, th * s + cr * .6, z), Q, S.set(cr * rr(.9, 1.15), cr * (sp === 1 ? .72 : .9), cr * rr(.9, 1.15))); crown.setMatrixAt(i, M); crown.setColorAt(i, col); addSolid(x, z, .7 * s, .7 * s, 3) });
      for (const m of [trunk, crown]) { m.castShadow = true; m.computeBoundingSphere(); scene.add(m) } shLodHook(crown);
      // 远景低模树冠（80 面 vs 320 面），同一材质；treeLOD() 按相机距离把实例分给高/低模
      const lo = new THREE.InstancedMesh(cgL, crownMat, norm.length); lo.setColorAt(0, CC); lo.boundingSphere = crown.boundingSphere.clone(); lo.visible = false; scene.add(lo);
      const px = new Float32Array(norm.length * 2); let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; norm.forEach(([x, z], i) => { px[i * 2] = x; px[i * 2 + 1] = z; x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z) });
      TREE_LOD.push({ hi: crown, lo, tr: trunk, t1: tg, t0: tg0, g1: cgL, g0: cgL0, n: norm.length, MA: crown.instanceMatrix.array.slice(), CA: crown.instanceColor.array.slice(), px, x0, x1, z0, z1, mode: 'hi' }) }
    if (palms.length) { const palm = new THREE.InstancedMesh(pg, lam, palms.length); palms.forEach(([x, z, s], i) => { Q.setFromAxisAngle(V.set(0, 1, 0), rnd() * 6); M.compose(V.set(x, 0, z), Q, S.set(s, s, s)); palm.setMatrixAt(i, M); addSolid(x, z, .5, .5, 3) }); palm.castShadow = true; palm.userData.ck = 'palm'; palm.computeBoundingSphere(); scene.add(palm);
      if (PALM_LOD_CFG.on) { if (!pgLo) pgLo = palmGeoLo(pg.userData.fr); const lo = new THREE.InstancedMesh(pgLo, lam, palms.length); lo.castShadow = true; lo.boundingSphere = palm.boundingSphere.clone(); lo.count = 0; lo.visible = false; lo.userData.ck = 'palm'; scene.add(lo); palm.userData.palm = 'hi'; lo.userData.palm = 'lo';
        PALM_LOD.push({ hi: palm, lo, n: palms.length, MA: palm.instanceMatrix.array.slice(), px: Float32Array.from(palms.flatMap(t => [t[0], t[1]])), sig: -1 }) } } }
  // ===== 路灯 =====
  const lampHead = ngb(), lampPole = ngb(), LP = []; let li = 0;
  const LH = new Map(); const lampNear = (x, z) => { const gx = Math.floor(x / 30), gz = Math.floor(z / 30); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const q of LH.get((gx + i) * 4096 + gz + j) || []) if (Math.hypot(q[0] - x, q[1] - z) < 34) return true; return false };
  let carry = 0; for (const e of edges) { if (e.c > 3 || e.c === 10 || e.L < 20) continue; const A = nodes[e.a], B = nodes[e.b]; const nx = -(B.z - A.z) / e.L, nz = (B.x - A.x) / e.L; for (let s = 14 + (carry++ % 3) * 9; s < e.L - 12; s += 64) { const sd = (li++ % 2) ? 1 : -1; const t = s / e.L; const o = sd * (e.w / 2 + .9); const x = A.x + (B.x - A.x) * t + nx * o, z = A.z + (B.z - A.z) * t + nz * o, y = A.y + (B.y - A.y) * t; if (y < .5 && (inBuilding(x, z) || W_onRoadOther(x, z, e))) continue; if (lampNear(x, z)) continue; { const k = Math.floor(x / 30) * 4096 + Math.floor(z / 30); let l = LH.get(k); if (!l) LH.set(k, l = []); l.push([x, z]) } const ry = Math.atan2(-nx * sd, -nz * sd);
      if (KIT.ok && y < .5) LP.push({ name: 'road_light-curved', x, z, sx: 12, sy: 12, sz: 12, ry: ry - Math.PI / 2 }); else lampPole.box(x, y + 3.5, z, .25, 7, .25, C3(0x555a60));
      lampHead.box(x - nx * sd * 1.7, y + 7.55, z - nz * sd * 1.7, .8, .18, .8, C3(0xfff2c0)); LAMPS.push([x - nx * sd * 1.7, y, z - nz * sd * 1.7]); if (y < .5) addSolid(x, z, .4, .4, 7) } }
  { const rc = nearGB(scene, roofCap, lam); if (rc) { rc.userData.ck = 'roofcap'; rc.receiveShadow = true } }
  const poleLam = wetProp(poleMat(lam)); nearGB(scene, lampPole, poleLam); const lampKit = LP.length ? instanceBuildings(scene, LP) : []; if (lampKit.length) { const pm = wetProp(lampPoleMat(lampKit[0].material)); lampKit.forEach(m => m.material = pm) } lampKit.forEach(nearPack); const lh = nearGB(scene, lampHead, new THREE.MeshBasicMaterial({ vertexColors: true }), 1); if (lh) lh.userData.lamp = 1;
  // ===== 夜间路灯光池（加色贴花，按块合并）=====
  { const ptx = poolTex(); const pm = new THREE.MeshBasicMaterial({ map: ptx, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }); NIGHT_POOL.mat = pm; const PC = new Map();
    for (const [x, y, z] of LAMPS) { const k = Math.floor(x / 400) * 4096 + Math.floor(z / 400); let g = PC.get(k); if (!g) PC.set(k, g = new GB(false)); const r = 9; g.quad([x - r, y + .1, z - r], [x + r, y + .1, z - r], [x + r, y + .1, z + r], [x - r, y + .1, z + r], up, [0, 0], [1, 0], [1, 1], [0, 1]) }
    for (const g of PC.values()) { const m = new THREE.Mesh(g.build(), pm); m.renderOrder = 2; scene.add(m) } }
  wetLampStreaks(scene, LAMPS); lampGlow(scene, LAMPS); buildLampLit(LAMPS, hallFloodPts());
  // ===== 红绿灯 =====
  const tlG = ngb(); const tl = [];
  for (const n of lights) { const sp = cornerSpot(n, n.ax + Math.PI / 4); if (!sp) continue; const [x, z] = sp; n.tlc = sp; tlG.box(x, 2.3, z, .16, 4.6, .16, C3(0x3a3d40)); for (const a2 of [n.ax, n.ax + Math.PI / 2]) tlG.box(x + Math.sin(a2) * .22, 4.6, z + Math.cos(a2) * .22, .42, 1.15, .3, C3(0x22262a), a2); addSolid(x, z, .4, .4, 5); n.tlx = x; n.tlz = z; tl.push(n) }
  nearGB(scene, tlG, poleLam);
  const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(.14, 8, 6), new THREE.MeshBasicMaterial(), Math.max(1, tl.length * 2)); bulbs.userData.tl = tl; scene.add(bulbs);
  // v100: 只画相机附近的灯泡 —— 以前全城 2,600+ 个 80 面小球每帧都画（白天也 ~21 万三角，占一帧三成），0.28 m 的灯泡 300 m 外已不到 1 px。
  // bp = 每个红绿灯两颗灯泡的 x,z；main.js 相机每移动 25 m 把半径 TLB.R 内的灯泡压到实例槽前面并设 count（颜色只写这些）
  const bp = new Float32Array(tl.length * 4); tl.forEach((n, k) => { bp[k * 4] = n.tlx + Math.sin(n.ax) * .4; bp[k * 4 + 1] = n.tlz + Math.cos(n.ax) * .4; bp[k * 4 + 2] = n.tlx + Math.sin(n.ax + Math.PI / 2) * .4; bp[k * 4 + 3] = n.tlz + Math.cos(n.ax + Math.PI / 2) * .4 }); bulbs.userData.bp = bp; bulbs.count = 0;
  // ===== 界线路障（红白条纹，车头刚好顶到时就是 20 m 墙）=====
  { const bg = ngb(), M = 2.4, X0 = PLAY.x0 - M, X1 = PLAY.x1 + M, Z0 = PLAY.z0 - M, Z1 = PLAY.z1 + M, RED = C3(0xc8262a), WHT = C3(0xf2f2ee), LEG = C3(0x3a3d40);
    for (const e of edges) { if (!e.car) continue; let A = nodes[e.a], B = nodes[e.b]; if (A.oob === B.oob) continue; if (A.oob) [A, B] = [B, A];
      const dx = B.x - A.x, dz = B.z - A.z; let t = 1; if (dx < 0) t = Math.min(t, (X0 - A.x) / dx); if (dx > 0) t = Math.min(t, (X1 - A.x) / dx); if (dz < 0) t = Math.min(t, (Z0 - A.z) / dz); if (dz > 0) t = Math.min(t, (Z1 - A.z) / dz);
      const x = A.x + dx * t, z = A.z + dz * t, y = A.y + (B.y - A.y) * t, h = Math.atan2(dx, dz), ux = Math.cos(h), uz = -Math.sin(h), w = e.w + 1.2, k = Math.max(3, Math.round(w / 1.1)), sw = w / k;
      for (let i = 0; i < k; i++) { const o = (i + .5) * sw - w / 2; bg.box(x + ux * o, y + 1.05, z + uz * o, sw, .3, .1, i % 2 ? WHT : RED, h); bg.box(x + ux * o, y + .62, z + uz * o, sw, .22, .1, i % 2 ? RED : WHT, h) }
      for (const sd of [-1, 1]) bg.box(x + ux * sd * (w / 2 - .1), y + .6, z + uz * sd * (w / 2 - .1), .12, 1.2, .12, LEG, h) }
    nearGB(scene, bg, lam) }
  // ===== 路牌（图集）=====
  { const jn = nodes.filter(n => n.edges.length >= 3 && n.y < .5 && Math.hypot(n.x, n.z) < 2300).map(n => { const nm = [...new Set(n.edges.map(j => edgeOf(n.id, j)).filter(e => e.name && e.car).map(e => e.name))]; return [n, nm] }).filter(([, nm]) => nm.length >= 2);
    const want = []; const seen = []; for (const [n, nm] of jn) { if (seen.some(m => Math.hypot(m.x - n.x, m.z - n.z) < 60)) continue; seen.push(n); want.push([n, nm.slice(0, 2)]) }
    const atlas = signAtlas(want.flatMap(w => w[1])); const sg = new GB(false), post = ngb(); sg.it = []; sg.vn = 12;
    for (const [n, nm] of want) { if (!nm.every(s => atlas.map[s] != null)) continue; const sp = cornerSpot(n, n.ax - Math.PI / 4 + Math.PI, .8, n.tlc); if (!sp) continue; const [x, z] = sp; post.box(x, 1.7, z, .12, 3.4, .12, C3(0x6b7075)); addSolid(x, z, .3, .3, 3);
      nm.forEach((s, k) => { const e = n.edges.map(j => edgeOf(n.id, j)).find(e => e.name === s); const m = nodes[e.a === n.id ? e.b : e.a]; const ang = Math.atan2(m.x - n.x, m.z - n.z); const ux = Math.sin(ang), uz = Math.cos(ang); const y = 3.25 - k * .7, hw = 1.3; const i = atlas.map[s]; const u0 = (i % 8) / 8, u1 = u0 + 1 / 8, v1 = 1 - Math.floor(i / 8) / 32, v0 = v1 - 1 / 32; const cxs = x + ux * hw, czs = z + uz * hw; const nx = -uz, nz = ux; sg.it.push(cxs, y, czs, 1.4, sg.p.length / 3);
        for (const sd of [1, -1]) { const a1 = [cxs - ux * hw * sd + nx * .03 * sd, y - .32, czs - uz * hw * sd + nz * .03 * sd], b1 = [cxs + ux * hw * sd + nx * .03 * sd, y - .32, czs + uz * hw * sd + nz * .03 * sd]; sg.quad(a1, b1, [b1[0], y + .32, b1[2]], [a1[0], y + .32, a1[2]], [nx * sd, 0, nz * sd], [u0, v0], [u1, v0], [u1, v1], [u0, v1]) } }) }
    nearGB(scene, sg, new THREE.MeshBasicMaterial({ map: atlas.tex })); nearGB(scene, post, poleLam) }
  // ===== 桥 + 地标 =====
  for (const b of BRIDGES) { const o = buildBridge(b, lam); scene.add(o); if (b.style === 'story' && o.geometry) storyReflect(scene, o, inRiver, U); else if (b.style === 'arch') archReflect(scene, b, inRiver, U) } if (storyBridgeMat()) NIGHT_MATS.push([storyBridgeMat(), 1]);
  ndStreetFurniture(scene, { edges, nodes, inBuilding, inRiver, onRoad, addSolid }, GB, C3);
  const lm = buildLandmarks(scene, lam);
  // ===== 地图画布 =====
  MAPC = document.createElement('canvas'); MAPC.width = Math.ceil((BX1 - BX0) / MAP_RS); MAPC.height = Math.ceil((BZ1 - BZ0) / MAP_RS); { const x = MAPC.getContext('2d'); x.setTransform(1 / MAP_RS, 0, 0, 1 / MAP_RS, -BX0 / MAP_RS, -BZ0 / MAP_RS); x.fillStyle = '#26331f'; x.fillRect(BX0, BZ0, BX1 - BX0, BZ1 - BZ0);
    x.fillStyle = '#35552c'; eachPoly(PK, 2, p => { x.beginPath(); p.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.fill() });
    x.fillStyle = '#2f6b8f'; x.beginPath(); for (let i = 0; i < WT.length; i += 6) { x.moveTo(WT[i] / 10, WT[i + 1] / 10); x.lineTo(WT[i + 2] / 10, WT[i + 3] / 10); x.lineTo(WT[i + 4] / 10, WT[i + 5] / 10); x.closePath() } x.fill();
    x.fillStyle = '#4b505a'; x.beginPath(); eachPoly(BL, 3, p => { p.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.closePath() }); x.fill();
    x.lineCap = 'round'; for (const pass of [0, 1]) for (const e of edges) { const A = nodes[e.a], B = nodes[e.b]; if (pass === 0) { x.strokeStyle = '#1b1f24'; x.lineWidth = e.w + 3 } else { x.strokeStyle = e.c <= 1 || e.c === 10 ? '#f0b84a' : e.c <= 3 ? '#f2e2a0' : e.c === 8 ? '#b8b0a0' : '#dcdcdc'; x.lineWidth = Math.max(e.w, 4) } x.beginPath(); x.moveTo(A.x, A.z); x.lineTo(B.x, B.z); x.stroke() } }
  return { water, bulbs, lampKit, towerTops: [], ...lm }
}
export let SKIPPED = 0;
function coversRoad(p) { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const [x, z] of p) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z) } const seen = new Set();
  for (let gx = Math.floor(x0 / 24); gx <= Math.floor(x1 / 24); gx++)for (let gz = Math.floor(z0 / 24); gz <= Math.floor(z1 / 24); gz++) for (const e of edgesNear(gx * 24 + 1, gz * 24 + 1)) { if (seen.has(e) || !e.car || e.y > 2 || e.c === 10 && e.y > .5) continue; seen.add(e); const A = nodes[e.a], B = nodes[e.b]; if (A.y > 2 && B.y > 2) continue; const n = Math.max(2, Math.ceil(e.L / 3)); for (let i = 1; i < n; i++) { const t = i / n, x = A.x + (B.x - A.x) * t, z = A.z + (B.z - A.z) * t; const nx = -(B.z - A.z) / e.L, nz = (B.x - A.x) / e.L; for (const lo of [0, e.w * .27, -e.w * .27]) { const qx = x + nx * lo, qz = z + nz * lo; if (qx > x0 && qx < x1 && qz > z0 && qz < z1 && inPoly(p, qx, qz)) { let inside = 0; for (const o of [[1.2, 0], [-1.2, 0], [0, 1.2], [0, -1.2]]) if (inPoly(p, qx + o[0], qz + o[1])) inside++; if (inside >= 2) return true } } } } return false }
function W_onRoadOther(x, z, e0) { for (const e of edgesNear(x, z)) { if (e === e0) continue; const [, d] = segT(e, x, z); if (d < e.w / 2 + .3) return true } return false }
function shopFront(gb, x1, z1, x2, z2, nx, nz, L) { const P = (t, o, y) => [x1 + (x2 - x1) * t + nx * o, y, z1 + (z2 - z1) * t + nz * o]; const ux = (x2 - x1) / L, uz = (z2 - z1) / L;
  // UV 进 BT.shop 图集：4 行 × 2 列橱窗格；底部白块 W0（不发光）/ W1（夜间微亮）
  const W0 = [.1, 16 / 512], W1 = [.75, 16 / 512];
  const bays = Math.max(1, Math.floor(L / 6)); const aw = pick([0x2e7d32, 0xb71c1c, 0x1565c0, 0x37474f, 0xef6c00, 0x6d4c41, 0x00838f]);
  for (let b = 0; b < bays; b++) { const t0 = (b + .06) / bays, t1 = (b + .94) / bays; const gi = pick([0, 1, 2]), gv = rr(-.03, .05); const cell = (gi * 3 + Math.floor((gv + .03) / .08 * 3) + b) % 8;
    const u0 = (cell % 2) * .5 + 1 / 512, u1 = u0 + .5 - 2 / 512, vt = 1 - Math.floor(cell / 2) * 120 / 512 - 1 / 512, vb = 1 - (Math.floor(cell / 2) + 1) * 120 / 512 + 1 / 512;
    gb.quad(P(t0, .08, .25), P(t1, .08, .25), P(t1, .08, 3.3), P(t0, .08, 3.3), [nx, 0, nz], [u0, vb], [u1, vb], [u1, vt], [u0, vt], C3(0xf4f4f4, gv * .6));
    gb.quad(P(t0, .1, 3.3), P(t1, .1, 3.3), P(t1, .1, 3.55), P(t0, .1, 3.55), [nx, 0, nz], W1, W1, W1, W1, C3(0xe8e1d4)) }
  // 遮阳棚（顶面 / 前沿 / 棚底：浅色吊顶 + 夜间筒灯微亮，避免从路面看上去是一块黑板）
  const a1 = P(0, .05, 3.9), a2 = P(1, .05, 3.9), a3 = P(1, 1.7, 3.6), a4 = P(0, 1.7, 3.6); const n2 = [nx * .2, 1, nz * .2]; gb.quad(a1, a2, a3, a4, n2, W0, W0, W0, W0, C3(aw)); const dk = k => C3(aw).map(v => v * k); gb.quad(a4, a3, P(1, 1.7, 3.35), P(0, 1.7, 3.35), [nx, 0, nz], W0, W0, W0, W0, dk(.62));
  // v166：前沿原来用 C3(aw,-.1)，在线性色空间里减亮度会把深色棚（石板灰/棕/墨绿）压成纯黑，从侧面看是一把悬空的黑刀片；改成按比例压暗，两端再补侧板（墙顶 3.9 → 前沿底 3.35 → 墙上 3.55），侧看是一个完整的棚
  for (const [t, sg] of [[0, -1], [1, 1]]) gb.quad(P(t, .05, 3.9), P(t, 1.7, 3.6), P(t, 1.7, 3.35), P(t, .05, 3.55), [ux * sg, 0, uz * sg], W0, W0, W0, W0, dk(.74));
  gb.quad(a3, a2, a1, a4, [nx * .95, -.3, nz * .95], W1, W1, W1, W1, C3(0xd2ccc0)) }
function unRast(p) { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const [x, z] of p) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z) } for (let x = x0 - RS; x <= x1 + RS * 2; x += RS) for (let z = z0 - RS; z <= z1 + RS * 2; z += RS) { const k = rIdx(x, z); if (k < 0 || !(RAST[k] & 2)) continue; const cx = Math.floor((x - BX0) / RS) * RS + BX0 + RS / 2, cz = Math.floor((z - BZ0) / RS) * RS + BZ0 + RS / 2; if (inPoly(p, cx, cz) || (RAST[k] & 4) && polyEdgeDist(p, cx, cz) < RS * .75) RAST[k] &= ~2 } }
// 被跳过的压路楼：画布抗锯齿会在轮廓边上多涂一圈"楼"格，格心在轮廓外就清不掉，留在路面上成了看不见的墙（车流/行人绕它、t14 报 carInBld）
function polyEdgeDist(p, x, z) { let d = 1e9; for (let k = 0; k < p.length; k++) { const [ax, az] = p[k], [bx, bz] = p[(k + 1) % p.length]; const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1; const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2)); d = Math.min(d, Math.hypot(ax + dx * t - x, az + dz * t - z)) } return d }
function inPoly(p, x, z) { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [xi, zi] = p[i], [xj, zj] = p[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c } return c }
function minRect(p) { let best = null; for (let i = 0; i < p.length; i++) { const [x1, z1] = p[i], [x2, z2] = p[(i + 1) % p.length]; const L = Math.hypot(x2 - x1, z2 - z1); if (L < .3) continue; const ux = (x2 - x1) / L, uz = (z2 - z1) / L; let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9; for (const [x, z] of p) { const a = x * ux + z * uz, b = -x * uz + z * ux; a0 = Math.min(a0, a); a1 = Math.max(a1, a); b0 = Math.min(b0, b); b1 = Math.max(b1, b) } const ar = (a1 - a0) * (b1 - b0); if (!best || ar < best.ar) { const ca = (a0 + a1) / 2, cb = (b0 + b1) / 2; best = { ar, cx: ca * ux - cb * uz, cz: ca * uz + cb * ux, ux, uz, A: a1 - a0, B: b1 - b0 } } }
  if (!best) { const [x, z] = p[0]; return { cx: x, cz: z, ux: 1, uz: 0, L: 1, W: 1 } } if (best.A >= best.B) return { cx: best.cx, cz: best.cz, ux: best.ux, uz: best.uz, L: best.A, W: best.B }; return { cx: best.cx, cz: best.cz, ux: -best.uz, uz: best.ux, L: best.B, W: best.A } }
function hipRoof(gb, r, y, col, cap) { const ov = .5, a = r.L / 2 + ov, b = r.W / 2 + ov, H = r.W * .27, ra = Math.max(0, a - b); const vx = -r.uz, vz = r.ux; const P = (u, v, h) => [r.cx + r.ux * u + vx * v, y + h, r.cz + r.uz * u + vz * v];
  const c1 = P(-a, -b, 0), c2 = P(a, -b, 0), c3 = P(a, b, 0), c4 = P(-a, b, 0), r1 = P(-ra, 0, H), r2 = P(ra, 0, H); const sl = Math.hypot(b, H) / 1.6;
  const nrm = (p, q, s) => { const e1 = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], e2 = [s[0] - p[0], s[1] - p[1], s[2] - p[2]]; let n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]]; const l = Math.hypot(...n) || 1; n = n.map(v => v / l); return n[1] < 0 ? n.map(v => -v) : n };
  gb.quad(c1, c2, r2, r1, nrm(c1, c2, r2), [0, 0], [2 * a / 1.6, 0], [(a + ra) / 1.6, sl], [(a - ra) / 1.6, sl], col); gb.quad(c3, c4, r1, r2, nrm(c3, c4, r1), [0, 0], [2 * a / 1.6, 0], [(a + ra) / 1.6, sl], [(a - ra) / 1.6, sl], col);
  gb.tri(c2, c3, r2, nrm(c2, c3, r2), [0, 0], [2 * b / 1.6, 0], [b / 1.6, sl], col); gb.tri(c4, c1, r1, nrm(c4, c1, r1), [0, 0], [2 * b / 1.6, 0], [b / 1.6, sl], col);
  // v158：檐口封檐板（.28 m 深色竖条，4 边 8 面）。以前屋面是零厚度的纸片，从低处斜看只剩一条悬在天上的细刀片
  const fc = col.map(v => v * .62), fh = .28; for (const [p, q] of [[c1, c2], [c2, c3], [c3, c4], [c4, c1]]) { const mx = (p[0] + q[0]) / 2 - r.cx, mz = (p[2] + q[2]) / 2 - r.cz, l = Math.hypot(mx, mz) || 1; gb.quad([p[0], y - fh, p[2]], [q[0], y - fh, q[2]], q, p, [mx / l, 0, mz / l], [0, 0], [.1, 0], [.1, .05], [0, .05], fc) }
  if (!ROOF_CAP || !cap) return;
  // v182：屋脊/斜脊盖瓦（镀锌色倒 V 形压条，.13 m 宽、高出 .07 m）+ 檐沟（封檐板外 .07 m 的浅色条）。以前四坡屋顶的屋面在脊线处直接相交，像一张折纸。
  // 放进 NEARGB（每栋固定 84 个顶点，只画相机 ~420 m 内的），不进 320 m 地块网格 —— 远处的合并块（FARCH）不多画三角形，远处也看不出这么细的压条
  cap.it.push(r.cx, y + H / 2, r.cz, Math.hypot(a, b) + .5, cap.p.length / 3);
  const kc = col.map(v => Math.min(1, v * .8 + .05)), Z = [0, 0];
  for (const [p, q] of [[r1, r2], [c1, r1], [c4, r1], [c2, r2], [c3, r2]]) { const ex = q[0] - p[0], ez = q[2] - p[2], el = Math.hypot(ex, ez) || 1, px = -ez / el * .13, pz = ex / el * .13; // 正方形四坡顶 r1 = r2：屋脊那条退化成零面积（保持每栋 84 顶点）
    for (const sg of [1, -1]) { const A = [p[0], p[1] + .07, p[2]], B = [q[0], q[1] + .07, q[2]], Cq = [q[0] + px * sg, q[1] - .035, q[2] + pz * sg], Dp = [p[0] + px * sg, p[1] - .035, p[2] + pz * sg]; const nl = Math.hypot(px, .17, pz); cap.quad(A, B, Cq, Dp, [px * sg / nl, .17 / nl, pz * sg / nl], Z, Z, Z, Z, kc) } }
  const gc = col.map(v => Math.min(1, v * .42 + .24)), go = .07; for (const [p, q] of [[c1, c2], [c2, c3], [c3, c4], [c4, c1]]) { const mx = (p[0] + q[0]) / 2 - r.cx, mz = (p[2] + q[2]) / 2 - r.cz, l = Math.hypot(mx, mz) || 1, ox = mx / l * go, oz = mz / l * go;
    cap.quad([p[0] + ox, y - .2, p[2] + oz], [q[0] + ox, y - .2, q[2] + oz], [q[0] + ox, y + .03, q[2] + oz], [p[0] + ox, y + .03, p[2] + oz], [mx / l, 0, mz / l], Z, Z, Z, Z, gc) } }
// ===== 树冠 LOD =====
// 每个 400 m 树块有高模(320 面, 投影子)和低模(80 面, 不投影子)两个 InstancedMesh。离相机 < TREE_LOD_CFG.d 的树用高模，
// 其余用低模；整块都近/都远时只切可见性，跨界的块按树重排实例（近的写进高模、远的写进低模）。相机移动 > 8 m 才重算。
// v203: 近处高模树冠（320 面）在阴影遍里只画同一形状的 80 面版本 —— 合并成一个几何体，主遍 drawRange = 高模段，
// onBeforeShadow 把 drawRange 换到低模段、onAfterShadow 换回（同 v1xx 市政厅阴影的做法）。不加 draw call，阴影轮廓几乎不变。TREE_SHLOD.on=false → 旧行为
export const TREE_SHLOD = { on: true };
function shLodGeo(hi, lo) { let g = null; try { g = mergeGeometries([hi, lo]) } catch (e) { } if (!g || !hi.index || !lo.index) return hi; const nh = hi.index.count, nl = lo.index.count; g.setDrawRange(0, nh); g.userData.shR = [nh, nl]; return g }
function shLodHook(m) { const g = m.geometry, r = g.userData.shR; if (!r) return; m.onBeforeShadow = () => { if (TREE_SHLOD.on) { g.drawRange.start = r[0]; g.drawRange.count = r[1] } }; m.onAfterShadow = () => { g.drawRange.start = 0; g.drawRange.count = r[0] } }
export const TREE_LOD = []; export const TREE_LOD_CFG = { d: 140, d2: 260, tf: true, th: true }; /* v210: th = 整块树瓦片都在 d2 外时干脆不画树干（远处 <1 px 宽，又在雾里；每块 -1 draw call） */ /* v170: d2 = 整块（400 m）树瓦片都在 d2 外时，低模树冠换成 20 面（同一材质、同一次 draw call） */ let tlX = 1e9, tlZ = 1e9;
// v193: 棕榈 LOD（南岸 ~100 棵，原来每棵 460 面在两遍渲染里全画）：离相机 > PALM_LOD_CFG.d 的棕榈写进低模实例（同材质，+1 call/块，只在有远棕榈时）
export const PALM_LOD = []; export const PALM_LOD_CFG = { on: true, d: 90 };
function palmLOD(x, z) { const D2 = PALM_LOD_CFG.d ** 2; for (const c of PALM_LOD) { let nh = 0, nl = 0, sig = 0; const hm = c.hi.instanceMatrix.array, lm = c.lo.instanceMatrix.array; const all = PALM_LOD_CFG.d <= 0;
    for (let i = 0; i < c.n; i++) { const ex = c.px[i * 2] - x, ez = c.px[i * 2 + 1] - z; if (all || ex * ex + ez * ez < D2) { hm.set(c.MA.subarray(i * 16, i * 16 + 16), nh++ * 16); sig += i + 1 } else lm.set(c.MA.subarray(i * 16, i * 16 + 16), nl++ * 16) }
    sig = sig * 1000 + nh; if (sig === c.sig) continue; c.sig = sig; c.hi.count = nh; c.hi.visible = nh > 0; c.lo.count = nl; c.lo.visible = nl > 0; c.hi.instanceMatrix.needsUpdate = true; c.lo.instanceMatrix.needsUpdate = true } }
export function treeLOD(x, z, force) { if (!force && Math.abs(x - tlX) + Math.abs(z - tlZ) < 8) return; tlX = x; tlZ = z; const D = TREE_LOD_CFG.d, D2 = D * D; palmLOD(x, z);
  for (const c of TREE_LOD) { const dx = Math.max(c.x0 - x, 0, x - c.x1), dz = Math.max(c.z0 - z, 0, z - c.z1); const fx = Math.max(Math.abs(x - c.x0), Math.abs(x - c.x1)), fz = Math.max(Math.abs(z - c.z0), Math.abs(z - c.z1));
    const F2 = Math.max(TREE_LOD_CFG.d2, D); const lg = TREE_LOD_CFG.d2 > 0 && dx * dx + dz * dz > F2 * F2 ? c.g0 : c.g1; if (c.lo.geometry !== lg) c.lo.geometry = lg; if (c.tr) { const tgx = lg === c.g0 && TREE_LOD_CFG.tf ? c.t0 : c.t1; if (c.tr.geometry !== tgx) c.tr.geometry = tgx; const tv = !(lg === c.g0 && TREE_LOD_CFG.th); if (c.tr.visible !== tv) c.tr.visible = tv }
    const mode = dx * dx + dz * dz > D2 ? 'lo' : fx * fx + fz * fz < D2 ? 'hi' : 'mix'; if (mode !== 'mix' && mode === c.mode) continue; c.mode = mode;
    const hm = c.hi.instanceMatrix.array, hc = c.hi.instanceColor.array, lm = c.lo.instanceMatrix.array, lc = c.lo.instanceColor.array; let nh = 0, nl = 0;
    for (let i = 0; i < c.n; i++) { const ex = c.px[i * 2] - x, ez = c.px[i * 2 + 1] - z; const near = mode === 'hi' || (mode === 'mix' && ex * ex + ez * ez < D2);
      if (near) { hm.set(c.MA.subarray(i * 16, i * 16 + 16), nh * 16); hc.set(c.CA.subarray(i * 3, i * 3 + 3), nh * 3); nh++ } else { lm.set(c.MA.subarray(i * 16, i * 16 + 16), nl * 16); lc.set(c.CA.subarray(i * 3, i * 3 + 3), nl * 3); nl++ } }
    c.hi.count = nh; c.hi.visible = nh > 0; c.lo.count = nl; c.lo.visible = nl > 0;
    if (nh) { c.hi.instanceMatrix.needsUpdate = true; c.hi.instanceColor.needsUpdate = true } if (nl) { c.lo.instanceMatrix.needsUpdate = true; c.lo.instanceColor.needsUpdate = true } } }
function crownGeo(det = 2) { const g = new THREE.IcosahedronGeometry(1, det); g.deleteAttribute('normal'); const p = g.attributes.position; const seen = new Map();
  // 叶团轮廓：9 个偏上方的鼓包方向，顶点按最近鼓包外凸（菜花状树冠），代替原来逐顶点随机抖动的光滑球；三角形数不变
  const LOB = [[0, 1, 0], [.8, .45, .1], [-.7, .5, .4], [.1, .45, -.85], [-.3, .4, -.7], [.5, .35, .75], [-.85, .1, -.3], [.75, -.1, -.55], [-.2, -.05, .95]].map(v => new THREE.Vector3(...v).normalize()); const DV = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { const k = p.getX(i).toFixed(3) + p.getY(i).toFixed(3) + p.getZ(i).toFixed(3); let f = seen.get(k); if (f == null) { DV.set(p.getX(i), p.getY(i), p.getZ(i)).normalize(); let lb = 0; for (const L of LOB) lb = Math.max(lb, Math.pow(Math.max(0, DV.dot(L)), 6)); f = .8 + .26 * lb + Math.random() * .08; seen.set(k, f) } p.setXYZ(i, p.getX(i) * f, p.getY(i) * f * (p.getY(i) < 0 ? .7 : 1), p.getZ(i) * f) } const ng = mergeVerts(g); ng.computeVertexNormals(); const q = ng.attributes.position; const c = new Float32Array(q.count * 3); for (let i = 0; i < q.count; i++) { const v = .66 + .34 * Math.min(1, Math.max(0, (q.getY(i) + .9) / 1.8)); c[i * 3] = c[i * 3 + 1] = c[i * 3 + 2] = v } ng.setAttribute('color', new THREE.BufferAttribute(c, 3)); return ng }
// 树冠材质：物体空间三向投影叶片纹理（不再用球面 UV 拉伸），每棵树按实例位置错开的低频"叶团"明暗，
// 叶团处法线外凸接光；包裹光照 + 逆光透射，让背光面不再是一团黑（白天/黄昏），夜间仍随直射光变暗。1 个材质，不加 draw call。
export const FOLIAGE_DAY = { value: 1 };
// 夜间路灯照明图：全城 5 m/格 R8 贴图，记录每格离最近路灯的光照（多盏叠加），树冠夜里据此从下方被暖色钠灯照亮（不加光源、不加 draw call）
const LT_RES = 5; export const LAMP_LIT = { tex: { value: new THREE.DataTexture(new Uint8Array(1), 1, 1, THREE.RedFormat) }, box: { value: new THREE.Vector4(BX0, BZ0, 1 / (BX1 - BX0), 1 / (BZ1 - BZ0)) }, on: { value: 1 } };
LAMP_LIT.tex.value.needsUpdate = true;
// X：额外光源 [x, z, 半径, 强度]（市政厅墙脚泛光灯，照亮周围 28 m 内的树冠）
function buildLampLit(L, X = []) { const w = Math.ceil((BX1 - BX0) / LT_RES), h = Math.ceil((BZ1 - BZ0) / LT_RES), F = new Float32Array(w * h);
  const S = L.map(([x, , z]) => [x, z, 15, 1]).concat(X);
  for (const [x, z, R, a] of S) { const n = Math.ceil(R / LT_RES), gx = (x - BX0) / LT_RES - .5, gz = (z - BZ0) / LT_RES - .5, ix = Math.round(gx), iz = Math.round(gz);
    for (let j = iz - n; j <= iz + n; j++) { if (j < 0 || j >= h) continue; for (let i = ix - n; i <= ix + n; i++) { if (i < 0 || i >= w) continue; const d = Math.hypot(i - gx, j - gz) * LT_RES; if (d < R) { const f = 1 - d / R; F[j * w + i] += a * f * f } } } }
  const A = new Uint8Array(w * h); for (let i = 0; i < A.length; i++) A[i] = Math.min(255, F[i] * 255) | 0;
  const t = new THREE.DataTexture(A, w, h, THREE.RedFormat, THREE.UnsignedByteType); t.magFilter = t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.unpackAlignment = 1; t.needsUpdate = true;
  LAMP_LIT.tex.value = t; LAMP_LIT.box.value.set(BX0, BZ0, 1 / (w * LT_RES), 1 / (h * LT_RES)); return t }
// v176: 雨天屋顶变湿 —— 朝上的屋面（铁皮 / 平顶）随 ndWet 变深、略增饱和，带 6 m 级干湿斑块，白天掠射角有一层灰白天光反光。ndWet=0 时整段跳过（晴天不变）。
function wetRoof(m, kind) { const tin = kind === 'tin'; m.onBeforeCompile = sh => { sh.uniforms.ndWet = ndWet; sh.uniforms.wNight = U.night;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWr;').replace('#include <project_vertex>', '#include <project_vertex>\nvWr=(modelMatrix*vec4(transformed,1.)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float ndWet;uniform float wNight;varying vec3 vWr;float wrh(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}float wrn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(wrh(i),wrh(i+vec2(1,0)),f.x),mix(wrh(i+vec2(0,1)),wrh(i+vec2(1,1)),f.x),f.y);}float wK=0.;')
      .replace('#include <alphamap_fragment>', `#include <alphamap_fragment>
if(ndWet>.002){wK=ndWet*smoothstep(.3,.8,dot(normalize(vNormal),normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz)));
if(wK>.001){float wp=wrn(vWr.xz*.17)*.65+wrn(vWr.xz*.61+3.7)*.35;vec3 c=diffuseColor.rgb;float l=dot(c,vec3(.3,.59,.11));c=max(mix(vec3(l),c,1.12),0.);
diffuseColor.rgb=mix(diffuseColor.rgb,c*mix(${tin ? '.6,.72' : '.58,.76'},smoothstep(.3,.75,wp))*vec3(.95,.97,1.02),wK);}}`)
      .replace('#include <opaque_fragment>', `if(wK>.001){float wf=1.-saturate(dot(normalize(vNormal),normalize(vViewPosition)));outgoingLight+=vec3(.52,.56,.62)*wK*(1.-wNight)*(.004+pow(wf,5.)*${tin ? '.1' : '.06'});}
#include <opaque_fragment>`) };
  m.customProgramCacheKey = () => 'wetRoof' + kind; return m }
function foliageMat(tex) { const m = new THREE.MeshLambertMaterial({ color: 0xffffff, map: tex, vertexColors: true });
  m.onBeforeCompile = sh => { sh.uniforms.fDay = FOLIAGE_DAY; sh.uniforms.fNight = U.night; sh.uniforms.fLamp = LAMP_LIT.tex; sh.uniforms.fLampB = LAMP_LIT.box; sh.uniforms.fLampOn = LAMP_LIT.on; sh.uniforms.ndWet = ndWet;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vFo;varying vec3 vFn;varying float vFs;varying vec3 vFw;').replace('#include <project_vertex>', '#include <project_vertex>\n{vec4 fw=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nfw=instanceMatrix*fw;\n#endif\nvFw=(modelMatrix*fw).xyz;}').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFo=position;vFn=normal;vFs=0.;\n#ifdef USE_INSTANCING\nvFs=instanceMatrix[3].x*.137+instanceMatrix[3].z*.291;\n#endif');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vFo;varying vec3 vFn;varying float vFs;uniform float fDay;varying vec3 vFw;uniform float fNight;uniform float fLampOn;uniform sampler2D fLamp;uniform vec4 fLampB;uniform float ndWet;
float fh(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float fn3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(fh(i),fh(i+vec3(1,0,0)),f.x),mix(fh(i+vec3(0,1,0)),fh(i+vec3(1,1,0)),f.x),f.y),mix(mix(fh(i+vec3(0,0,1)),fh(i+vec3(1,0,1)),f.x),mix(fh(i+vec3(0,1,1)),fh(i+vec3(1,1,1)),f.x),f.y),f.z);}`)
      .replace('#include <map_fragment>', `vec3 fbw=abs(normalize(vFn));fbw=pow(fbw,vec3(4.));fbw/=fbw.x+fbw.y+fbw.z;
vec3 fq=vFo*2.3+vec3(vFs,vFs*.7,0.);
float flv=texture2D(map,fq.yz).r*fbw.x+texture2D(map,fq.xz).r*fbw.y+texture2D(map,fq.xy).r*fbw.z;
float fcl=fn3(vFo*2.1+vFs);float fcl2=fn3(vFo*4.6-vFs*1.3);float fclump=smoothstep(.25,.8,fcl*.65+fcl2*.35);
diffuseColor.rgb*=mix(.6,1.16,fclump)*mix(.78,1.12,flv);
diffuseColor.rgb+=vec3(.025,.035,-.01)*fclump;
{float fvd=length(vViewPosition);float frim=1.-abs(dot(normalize(vNormal),normalize(vViewPosition)));
float flf=fn3(vFo*7.+vFs*2.3)*.6+flv*.4;float fgap=smoothstep(.62,.18,fcl*.55+fcl2*.45);
float fcut=(smoothstep(.42,.92,frim)*.62+fgap*smoothstep(.2,.7,frim)*.3)*smoothstep(95.,45.,fvd);
if(flf<fcut)discard;
diffuseColor.rgb*=1.-.3*smoothstep(fcut,fcut+.12,flf)*step(.02,fcut)*(1.-smoothstep(fcut+.12,fcut+.3,flf));
diffuseColor.rgb*=mix(1.,.72,fgap*.8);
#ifdef USE_COLOR
if(vColor.b>vColor.g*1.25){float fjg=smoothstep(.45,.25,fn3(vFo*6.+vFs*1.7+3.));diffuseColor.rgb*=mix(vec3(1.),vec3(.7,1.,.55),fjg*.5)*mix(1.,1.2,fgap);diffuseColor.rgb*=mix(.95,1.15,smoothstep(.55,.85,fn3(vFo*14.+vFs)));}
#endif
}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{vec3 fd=vec3(fn3(vFo*3.1+vFs+7.)-.5,fn3(vFo*3.1+vFs+13.)-.5,fn3(vFo*3.1+vFs+19.)-.5);normal=normalize(normal+(mat3(viewMatrix)*(fd*.9+vec3(0.,1.1*fDay,0.))));}`)
      .replace('#include <lights_lambert_pars_fragment>', THREE.ShaderChunk.lights_lambert_pars_fragment.replace('float dotNL = saturate( dot( geometryNormal, directLight.direction ) );', 'float dotNL = saturate( ( dot( geometryNormal, directLight.direction ) + .6 * fDay ) / ( 1. + .6 * fDay ) ) + pow( saturate( dot( -geometryViewDir, directLight.direction ) ), 4. ) * .3;').replace('reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );', 'reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor ) * ( 1. + .55 * fDay );'))
      .replace('#include <alphamap_fragment>', `#include <alphamap_fragment>
if(ndWet>.002){vec3 c=diffuseColor.rgb;float l=dot(c,vec3(.3,.59,.11));diffuseColor.rgb=mix(c,mix(vec3(l),c,.8)*vec3(.78,.85,.8),ndWet);}`) // v176 雨天树冠：更深、少黄
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
{float fl=texture2D(fLamp,(vFw.xz-fLampB.xy)*fLampB.zw).r*fNight*fLampOn;if(fl>.003){float fu=.42+.58*saturate(.35-normalize(vFn).y*.75);float fhh=smoothstep(13.,5.5,vFw.y);reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(1.,.74,.46)*(fl*fu*fhh*2.4);}
reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(.05,.06,.085)*fNight;}`)
    treeCutSh(sh, true) }; m.customProgramCacheKey = () => 'foliage5'; return m }
// 树冠/树干挡镜头：离相机 <4.2 m 或挡在相机→主角视线（半径 ~1.5 m）上的片元按屏幕抖动淡出（阴影不变）；TREE_CUT = 主角胸口位置，main.js 每帧写
export const TREE_CUT = { value: new THREE.Vector3(0, -1e4, 0) };
// 另按实例整体淡出：相机离这棵树冠椭球表面（树干按同一棵树的树冠位置估算，与树冠一起消失）<3.2 m 时整团/整根抖动消失（<2.6 m 全无），不再出现贴脸的大片网点"罩子"
function treeCutSh(sh, hasFw) { sh.uniforms.tCut = TREE_CUT;
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vTd;').replace('#include <project_vertex>', '#include <project_vertex>\nvTd=1e3;\n#ifdef USE_INSTANCING\n{mat4 tim=modelMatrix*instanceMatrix;vec2 tr=vec2(length(tim[0].xyz)*1.15,length(tim[1].xyz));vec3 tdq=cameraPosition-tim[3].xyz;' + (hasFw ? 'vTd=(length(vec3(tdq.x/tr.x,tdq.y/tr.y,tdq.z/tr.x))-1.)*min(tr.x,tr.y);' : 'float ts=tr.x/1.495,tcr=(tr.y/ts>4.?4.2:2.9)*ts;tdq.y-=tr.y+tcr*.6;tr=vec2(tcr*1.15,tcr*.85);vTd=(length(vec3(tdq.x/tr.x,tdq.y/tr.y,tdq.z/tr.x))-1.)*min(tr.x,tr.y);') + '}\n#endif');
  if (!hasFw) sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vFw;').replace('#include <project_vertex>', '#include <project_vertex>\n{vec4 fw=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nfw=instanceMatrix*fw;\n#endif\nvFw=(modelMatrix*fw).xyz;}');
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 tCut;' + 'varying float vTd;' + (hasFw ? '' : 'varying vec3 vFw;')).replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
{vec3 tq=vFw-cameraPosition;float tdc=length(tq);if(tdc<16.){vec3 tl=tCut-cameraPosition;float tt=clamp(dot(tq,tl)/max(dot(tl,tl),1e-3),0.,1.);
float ta=min(smoothstep(1.8,4.2,tdc),tt>.93?1.:mix(.04,1.,smoothstep(.7,1.6,length(tq-tl*tt))));ta=min(ta,smoothstep(2.6,3.2,vTd));
if(ta<1.&&fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))>ta)discard;}}`) }
// v174 街边细杆（红绿灯杆 / 路牌杆 / 无套件路灯杆）贴着相机时整根占半屏成黑条：片元离相机水平距离 <1.3 m 丢弃，1.3–2.3 m 屏幕抖动淡出（阴影不变）
export function poleNearSh(sh) {
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vPw;').replace('#include <project_vertex>', '#include <project_vertex>\n{vec4 pw=vec4(transformed,1.);\n#ifdef USE_INSTANCING\npw=instanceMatrix*pw;\n#endif\nvPw=(modelMatrix*pw).xyz;}');
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vPw;').replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
{float pa=smoothstep(1.3,2.3,length(vPw.xz-cameraPosition.xz));if(pa<1.&&fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))>pa)discard;}`) }
function poleMat(src) { const m = src.clone(); m.onBeforeCompile = poleNearSh; m.customProgramCacheKey = () => 'poleNear'; return m }
function mergeVerts(g) { return mergeVertices(g, 1e-3) }
// glass=true（玻璃写字楼）：按世界坐标的大尺度天空反射/斜向反光带（跨楼连续，不随 12m 贴图重复），远处把逐格细节淡化为整面平均色，消除远景马赛克/摩尔纹
const GLASS_FS = `
float gd=length(vWg-cameraPosition), gf=smoothstep(70.,240.,gd);
vec3 gavg=textureLod(map,vMapUv,9.).rgb*diffuse;
diffuseColor.rgb=mix(diffuseColor.rgb,gavg,gf*.72);
float gs=smoothstep(.55,1.,sin((vWg.x*.62+vWg.z*.78)*.045+vWg.y*.06))*.14+smoothstep(.7,1.,sin((vWg.x*.78-vWg.z*.62)*.07-vWg.y*.05))*.08;
diffuseColor.rgb=diffuseColor.rgb*(1.+gs)+vec3(.035,.05,.065)*gs*(1.-gf*.5);
diffuseColor.rgb*=mix(.92,1.08,smoothstep(0.,160.,vWg.y));`;
// v146：写字楼夜景窗灯改由着色器逐窗决定（原来 12m 贴图每 4 层×6 格重复一次 → 夜里整片同一棋盘格）。
// 窗格 = 贴图 UV ×(6 列,4 层)；写字楼墙的 v 起点按楼号错开整数格（贴图不变，哈希按楼不同；顶点色做种子会在楼面上闪噪点），按层 + 列哈希：约 3 成楼层成片亮（14m 一段），其余零星亮；灯色暖/中性/冷白分层，天花板一侧更亮，部分窗帘半拉；远处按屏幕导数淡化为平均亮度防摩尔纹
const OFFICE_WIN_FS = `
#ifdef USE_EMISSIVEMAP
{vec2 wq=vEmissiveMapUv*vec2(6.,4.);vec2 wi=floor(wq),wf=fract(wq);
float sd=0.;
float hF=owh(vec2(wi.y+sd*13.1,floor((wi.x+sd*3.)/7.)+sd)),hW=owh(wi+vec2(sd*3.1,sd*7.7)),hC=owh(vec2(wi.y+.37,sd)),hB=owh(wi*1.71+sd);
float lit=hF<.3?step(.16,hW):step(.93,hW);
vec3 lc=hC<.6?vec3(1.,.82,.56):hC<.88?vec3(.92,.94,1.):vec3(.62,.75,1.);
float bl=hB>.62?mix(.35,1.,step(wf.y,mix(.9,.55,fract(hB*7.)))):1.;
float br=(.28+.34*owh(wi*2.3+sd+5.))*(.72+.28*smoothstep(.3,.95,wf.y))*bl;
float wm=smoothstep(.04,.075,wf.x)*smoothstep(.96,.925,wf.x)*smoothstep(.26,.295,wf.y)*smoothstep(.955,.92,wf.y);
float aa=smoothstep(.2,.7,max(fwidth(wq.x),fwidth(wq.y)));wm=mix(wm,.58,aa);
vec3 dm=vec3(.035,.05,.075)*step(.7,hW)*(1.-lit);
totalEmissiveRadiance*=(lc*br*lit+dm)*wm;}
#endif`;
// v183: 雨天外墙变湿 —— 整面略深，顶部女儿墙往下流的竖向水痕（沿墙方向 1.5 m 级噪声、纵向拉长），底部 1 m 溅水带更深；玻璃幕墙只轻微变深。ndWet=0 时整段跳过。WALL_WET=0 关闭。
const WALL_WET = 1;
const WALL_WET_FS = (glass) => `
if(ndWet>.002){float wwS=wwn(vWw.xz*2.1+vWw.y*.05)*.7+wwn(vWw.zx*3.1+vec2(5.3,1.7)+vWw.y*.11)*.3;
float wwT=smoothstep(.5,.8,wwS);float wwB=1.-smoothstep(.2,1.3,vYw);float wwK=ndWet*(${glass ? '.05+.05*wwT' : '.12+.3*wwT+.18*wwB'});
vec3 wc=diffuseColor.rgb;float wl=dot(wc,vec3(.3,.59,.11));wc=max(mix(vec3(wl),wc,1.1),0.);diffuseColor.rgb=mix(diffuseColor.rgb,wc*vec3(.96,.98,1.02),ndWet)*(1.-wwK);}`;
function aoWall(mat, key, glass) { mat.onBeforeCompile = sh => { if (WALL_WET) { sh.uniforms.ndWet = ndWet;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWw;').replace('#include <project_vertex>', '#include <project_vertex>\nvWw=(modelMatrix*vec4(transformed,1.)).xyz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float ndWet;varying vec3 vWw;float wwh(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}float wwn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(wwh(i),wwh(i+vec2(1,0)),f.x),mix(wwh(i+vec2(0,1)),wwh(i+vec2(1,1)),f.x),f.y);}') }
    if (glass) sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', OFFICE_WIN_FS).replace('#include <common>', '#include <common>\nfloat owh(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}'); sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vYw;' + (glass ? '\nvarying vec3 vWg;' : '')).replace('#include <begin_vertex>', '#include <begin_vertex>\nvYw=position.y;' + (glass ? '\nvWg=(modelMatrix*vec4(position,1.)).xyz;' : '')); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vYw;' + (glass ? '\nvarying vec3 vWg;' : '')).replace('#include <map_fragment>', '#include <map_fragment>' + (glass ? GLASS_FS : '') + '\ndiffuseColor.rgb*=mix(.58,1.,smoothstep(0.,4.5,vYw));' + (WALL_WET ? WALL_WET_FS(glass) : '')) }; mat.customProgramCacheKey = () => 'ao' + key + (glass ? 'g2' : '') + (WALL_WET ? 'w' : '') }
function palmGeo() { const g = []; g.push(PALM_RING.on ? palmTrunkRing() : (() => { const tr = new THREE.CylinderGeometry(.16, .3, 7.4, 7, 6); const tp = tr.attributes.position; for (let i = 0; i < tp.count; i++) { const y = tp.getY(i) + 3.7; tp.setX(i, tp.getX(i) + Math.pow(y / 7.4, 2) * .9); tp.setY(i, y) } return colorGeo(tr, 0x8a7458) })());
  const FR = []; for (let a = 0; a < 11; a++) { const L = rr(3.4, 4.6), rz = rr(-.35, .25), ry = a / 11 * Math.PI * 2 + rr(-.2, .2), col = pick([0x4f8f3a, 0x5a9a42, 0x467f34, 0x6a9a48]); FR.push([L, rz, ry, col]); g.push(palmFrond(L, rz, ry, col, 6)) }
  const r = merge([g[0], palmBack(merge(g.slice(1)))]); r.userData.fr = FR; return r }
// v195: 叶片先拱起再下垂（旧版一路向上翘，像黑色爪子），叶面沿中脉向两侧下折（仅高模，2 行）；法线 = 从树冠中心向外 + 向上（两面共用，树叶式受光），不再用朝下的平面法线 → 白天从街上看不再发黑；叶尖略黄
function palmFrond(L, rz, ry, col, seg) { const rows = seg > 3 ? 2 : 1; const f = new THREE.PlaneGeometry(L, .9, seg, rows); const fp = f.attributes.position; for (let i = 0; i < fp.count; i++) { const x = fp.getX(i) + L / 2, u = x / L, w = fp.getY(i) * (1 - u * .7); fp.setX(i, x); fp.setY(i, w); fp.setZ(i, -(PALM_SHAPE.on ? 2.0 * u - 3.0 * u * u - Math.abs(w) * .55 : u * u * 1.8)) } f.rotateX(Math.PI / 2); f.rotateZ(rz); f.rotateY(ry); f.translate(.9, 7.3, 0); colorGeo(f, col); if (!PALM_SHAPE.on) return f;
  const n = f.attributes.normal, c = f.attributes.color, p = f.attributes.position; for (let i = 0; i < p.count; i++) { const dx = p.getX(i) - .9, dy = p.getY(i) - 6.9, dz = p.getZ(i), l = Math.hypot(dx, dy, dz) || 1, u = Math.min(1, l / L); let nx = dx / l * .7, ny = dy / l * .7 + .75, nz = dz / l * .7; const k = Math.hypot(nx, ny, nz); n.setXYZ(i, nx / k, ny / k, nz / k); const t = .82 + u * .3; c.setXYZ(i, c.getX(i) * t + u * .05, c.getY(i) * t + u * .03, c.getZ(i) * t) } return f }
// v198: 棕榈树干的叶痕环（旧版是光滑的棕色管子）：7 棱车削体，每 ~0.5 m 一道窄环（半径鼓出 6 %、深色，上下各一行树皮色 → 细环、不是叠起的圈），树干灰褐、根部张开略暗、顶部 ~1 m 是鼓起的深褐色纤维叶鞘；用 Lathe 自带法线（不重算 → 无接缝黑面）；同一 lam 顶点色材质、同一 draw call，不调用 rnd()；?palmring=0 → 旧树干
export const PALM_RING = { on: !/[?&]palmring=0/.test(typeof location !== 'undefined' ? location.search : '') };
function palmTrunkRing() { const H = 7.4, TOP = H - .95, pts = [], kind = []; const rad = y => .3 - .14 * y / H + (y < .5 ? (.5 - y) * .14 : 0); // 根部略张开
  pts.push(new THREE.Vector2(rad(0) + .03, 0)); kind.push(0); let y = .35; while (y < TOP - .1) { pts.push(new THREE.Vector2(rad(y - .04), y - .04)); kind.push(0); pts.push(new THREE.Vector2(rad(y) * 1.06, y)); kind.push(1); pts.push(new THREE.Vector2(rad(y + .05), y + .05)); kind.push(0); y += .46 + .08 * Math.sin(y * 3.1) }
  pts.push(new THREE.Vector2(rad(TOP), TOP)); kind.push(0); pts.push(new THREE.Vector2(rad(TOP) * 1.25, TOP + .2)); kind.push(2); pts.push(new THREE.Vector2(rad(H) * 1.15, H - .1)); kind.push(2); pts.push(new THREE.Vector2(.02, H)); kind.push(2);
  const tr = new THREE.LatheGeometry(pts, 7); const tp = tr.attributes.position, n = tp.count, P = pts.length; const col = new Float32Array(n * 3);
  const bark = new THREE.Color(0x9a8f7c), ring = new THREE.Color(0x544b3f), base = new THREE.Color(0x766b5a), boot = new THREE.Color(0x5c4730), c = new THREE.Color();
  for (let i = 0; i < n; i++) { const yy = tp.getY(i), kd = kind[i % P], u = yy / H; tp.setX(i, tp.getX(i) + Math.pow(u, 2) * .9);
    c.copy(kd === 2 ? boot : bark); if (kd !== 2 && u < .2) c.lerp(base, 1 - u / .2); if (kd === 1) c.lerp(ring, .8); col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b }
  tr.setAttribute('color', new THREE.BufferAttribute(col, 3)); tr.userData.rows = P; return tr }
export const PALM_SHAPE = { on: !/[?&]palmshape=0/.test(typeof location !== 'undefined' ? location.search : '') };
// 背面：只翻转绕序（保留上面的法线；旧版重算法线时还把树干也复制了一份朝内的面）
function palmBack(m) { const back = m.clone(); const idx = back.attributes.position, nn = back.attributes.normal, cc = back.attributes.color; for (let i = 0; i < idx.count; i += 3) for (const a of [idx, nn, cc]) { const ax = a.getX(i), ay = a.getY(i), az = a.getZ(i); a.setXYZ(i, a.getX(i + 1), a.getY(i + 1), a.getZ(i + 1)); a.setXYZ(i + 1, ax, ay, az) } if (!PALM_SHAPE.on) back.computeVertexNormals(); return merge([m, back]) }
// v193: 远处棕榈低模（同样的 11 片叶子、同样的弯度/颜色，只是少分段）：树干 5 棱 3 段无盖（单面），叶片 3 段（双面）→ ~162 面 vs 460；不调用 rnd()
function palmGeoLo(FR) { const tr = new THREE.CylinderGeometry(.17, .31, 7.4, 5, 3, true); const tp = tr.attributes.position; for (let i = 0; i < tp.count; i++) { const y = tp.getY(i) + 3.7; tp.setX(i, tp.getX(i) + Math.pow(y / 7.4, 2) * .9); tp.setY(i, y) } tr.computeVertexNormals();
  const fr = palmBack(merge(FR.map(([L, rz, ry, col]) => palmFrond(L, rz, ry, col, 3)))); if (PALM_RING.on) { const q = tr.attributes.position, cl = new Float32Array(q.count * 3), A = new THREE.Color(0x8b806d), B = new THREE.Color(0x5c4730), E = new THREE.Color(0x766b5a); for (let i = 0; i < q.count; i++) { const yy = q.getY(i), c = yy > 6.2 ? B : yy < .5 ? E : A; cl[i * 3] = c.r; cl[i * 3 + 1] = c.g; cl[i * 3 + 2] = c.b } tr.setAttribute('color', new THREE.BufferAttribute(cl, 3)); return merge([tr, fr]) } return merge([colorGeo(tr, 0x8a7458), fr]) }

// ---------- 桥（沿任意方向）----------
function buildBridge(b, lam) { if (b.style === 'story') return ndStoryBridge(b); const gb = new GB(); const dx = b.bx - b.ax, dz = b.bz - b.az, len = Math.hypot(dx, dz); const ux = dx / len, uz = dz / len, nx = -uz, nz = ux, ry = Math.atan2(ux, uz); const Y = b.y;
  const along = (t, off, y, w, h, d, col) => gb.box(b.ax + dx * t + nx * off, y, b.az + dz * t + nz * off, w, h, d, C3(col), ry); const hw = b.w / 2 + 1;
  if (b.style === 'story') { for (const t of [.3, .7]) for (const sd of [-1, 1]) along(t, sd * hw, Y + 22, 1.8, 44, 1.8, 0x5a6a7a); for (const t of [.3, .7]) along(t, 0, Y + 43, hw * 2 + 2, 1.4, 1.4, 0x5a6a7a);
    for (let i = 0; i <= 60; i++) { const t = i / 60; let h; if (t < .3) h = 8 + 34 * (t / .3) ** 1.5; else if (t > .7) h = 8 + 34 * ((1 - t) / .3) ** 1.5; else h = 8 + 34 * (1 - Math.sin(Math.PI * (t - .3) / .4)) * .85 + 4; for (const sd of [-1, 1]) { along(t, sd * hw, Y + h / 2, .5, h, .5, 0x5a6a7a); along(t, sd * hw, Y + h, .7, .7, len / 60 + .4, 0x6a7a8a); if (i % 2 === 0) along(t + .5 / 60, sd * hw, Y + h * .55, .3, h * 1.05, .3, 0x51606e) } }
    for (const t of [.3, .7]) along(t, 0, Y / 2 - 2, hw * 2, Y + 4, 6, 0x8a8780) }
  else if (b.style === 'arch') { // 三跨混凝土拱（拱脚在水面、拱顶贴桥面底，原来是倒挂的）+ 桥面挑檐（夜里装灯珠）
    const SP = [[0, .3], [.3, .7], [.7, 1]]; for (const [t0, t1] of SP) { const n = Math.max(8, Math.round((t1 - t0) * 72)); for (let i = 0; i <= n; i++) { const u = i / n, t = t0 + (t1 - t0) * u, y = .5 + (Y - 2.05 - .5) * 4 * u * (1 - u); for (const sd of [-1, 1]) along(t, sd * (hw - 1.6), y, 1, 1.5, len * (t1 - t0) / n + .4, 0xd8d0bc) } }
    for (const sd of [-1, 1]) along(.5, sd * (hw - .5), Y - .55, .3, .7, len, 0xc9c2b0) }
  let mt = lam; if (b.style === 'arch') { mt = archBridgeMat(b, hw - .65); NIGHT_MATS.push([mt, 1]) }
  const m = new THREE.Mesh(gb.build(), mt); m.castShadow = true; return m }

// ---------- 地标 ----------
function buildLandmarks(scene, lam) { const out = {}; const g = new GB();
  const wp = LL(-27.47505, 153.02085); out.wheel = ndWheel(scene, wp.x, wp.z); for (const m of out.wheel.mats) NIGHT_MATS.push([m, 1]); addSolid(wp.x, wp.z, 14, 10, 30, 'wheel');
  // 人造海滩 Streets Beach
  const bp = LL(-27.47790, 153.02265); const beach = new THREE.Mesh(new THREE.CircleGeometry(24, 24), new THREE.MeshPhongMaterial({ color: 0x3fc8e0, emissive: 0x0b3040, shininess: 90 })); beach.rotation.x = -Math.PI / 2; beach.scale.set(1.6, 1, 1); beach.position.set(bp.x, .32, bp.z); scene.add(beach); g.box(bp.x, .14, bp.z, 90, .25, 56, C3(0xe8d8a8));
  NIGHT_MATS.push([ndCityHall(scene), 1]);
  // 袋鼠角悬崖（河边岩壁）
  for (let i = 0; i < 26; i++) { const t = i / 25; const a = LL(-27.4745 - t * .0080, 153.0322 + Math.sin(t * 3) * .0006); if (inRiver(a.x, a.z) || inBuilding(a.x, a.z)) continue; g.box(a.x, 7, a.z, 9, 14 + rnd() * 6, 9, C3(0x8a6f58, rr(-.05, .05)), rnd()) }
  scene.add(new THREE.Mesh(g.build(), lam));
  // 渡轮（CityCat）
  const FW = new Map(); const ferryWetMat = mt => { if (!mt) return mt; let w = FW.get(mt); if (!w) { w = wetProp(mt.clone()); FW.set(mt, w) } return w }; /* v211 每个源材质克隆一次，共享的 Kenney 材质不动 */
  const ferries = []; for (let k = 0; k < 6; k++) { let f; if (KIT.ok && KIT.models['boat_ship-small']) { f = new THREE.Group(); const m = KIT.models[k % 2 ? 'boat_boat-speed-a' : 'boat_ship-small'].clone(true); if (WET_FERRY.on) m.traverse(o => { if (o.isMesh) o.material = Array.isArray(o.material) ? o.material.map(ferryWetMat) : ferryWetMat(o.material) }); m.scale.setScalar(k % 2 ? 2.2 : 2.4); m.rotation.y = -Math.PI / 2; f.add(m); if (FERRY_DRAFT.on) f.userData.dy = k % 2 ? -.35 : -1.2 } else { const fg = merge([box(18, 2, 5, 0, 1, 0, 0x1d3f8a), box(12, 2.2, 4, -1, 3, 0, 0xf2f2f2), box(14, .4, 4.4, -1, 4.3, 0, 0x1d3f8a)]); f = new THREE.Mesh(fg, lam) } f.userData.t = k / 6; f.userData.dir = k % 2 ? 1 : -1; scene.add(f); ferries.push(f) }
  out.ferries = ferries; return out }
