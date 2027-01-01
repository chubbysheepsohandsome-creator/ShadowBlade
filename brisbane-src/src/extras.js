// 布里斯班地标精模 + 街道家具 + 路面湿润/河面反光（来自交接包，改写为可读源码）
import * as THREE from 'three';
import { originalScenery } from './scenery.js';
import { MeshoptSimplifier } from 'meshoptimizer/meshopt_simplifier.module.js';

export const ndWet = { value: 0 };
let ART = null;
export function art() {
  if (!ART) ART = originalScenery({
    MeshLambertMaterial: THREE.MeshLambertMaterial, Vector3: THREE.Vector3, Color: THREE.Color, Quaternion: THREE.Quaternion, Euler: THREE.Euler,
    BoxGeometry: THREE.BoxGeometry, CylinderGeometry: THREE.CylinderGeometry, IcosahedronGeometry: THREE.IcosahedronGeometry, Matrix4: THREE.Matrix4,
    BufferGeometry: THREE.BufferGeometry, Float32BufferAttribute: THREE.Float32BufferAttribute, Mesh: THREE.Mesh,
    Uint16BufferAttribute: class extends THREE.BufferAttribute { constructor(array, size, normalized) { super(new Uint16Array(array), size, normalized) } }
  });
  return ART;
}

// 摩天轮：42 个吊舱（实例化），夜间舱底亮灯
export function ndWheel(scene, x, z) {
  const A = art(); const root = new THREE.Group(); root.position.set(x, 0, z); root.rotation.y = .5;
  const metal = 0xebe6da, trim = 0xb5c2c0, r = 27, cy = 32; const ring = (a, rad, depth) => [Math.sin(a) * rad, -Math.cos(a) * rad, depth];
  const rim = A.model('wheel-rim', b => { for (let i = 0; i < 42; i++) { const a = i * 2 * Math.PI / 42, next = (i + 1) * 2 * Math.PI / 42; for (const sign of [-1, 1]) { const side = 1.3 * sign; b.bar(ring(a, r, side), ring(next, r, side), .23, .25, metal); b.bar(ring(a, r - 1.5, side), ring(next, r - 1.5, side), .13, .13, trim); b.bar(ring(a, r - 1.5, side), ring(next, r, side), .13, .13, trim); if (i % 2 === 0) b.bar([0, 0, sign * .72], ring(a, r, side), .11, .12, metal) } b.bar(ring(a, r, -1.3), ring(a, r, 1.3), .17, .18, trim) } });
  rim.position.y = cy; rim.material = wheelMat(0);
  const base = A.model('wheel-footings', b => { b.box([0, .27, 0], [25, .54, 16], 0xac9f93); for (const side of [-1, 1]) { for (const end of [-1, 1]) { b.bar([end * 9, .55, side * 7], [0, cy, side * 2], .84, .91, metal); b.box([end * 9, .91, side * 7], [2.2, 1.2, 1.8], 0xcfc6b4) } b.bar([-7, 8, side * 5.8], [7, 8, side * 5.8], .33, .35, trim); b.tube([0, cy, side * 1.2], [0, cy, side * 2.2], 1.32, 1.32, metal, 12) } });
  base.material = wheelMat(1);
  const pod = A.model('wheel-cabin', b => { b.bar([0, 0, 0], [0, -.66, 0], .14, .14, trim); b.box([0, -.68, 0], [1.65, .17, 2.02], metal); b.box([0, -1.22, 0], [1.46, .93, 1.84], 0x435b6b); b.box([0, -1.75, 0], [1.58, .25, 1.93], metal); for (const side of [-1, 1]) { b.box([0, -1.20, side * .93], [.062, .98, .06], metal); b.box([0, -1.43, side * .94], [1.47, .043, .042], trim) } });
  const cabins = new THREE.InstancedMesh(pod.geometry, pod.material, 42); const glow = new THREE.InstancedMesh(new THREE.BoxGeometry(1.42, .081, 1.89), new THREE.MeshBasicMaterial({ color: 0xffc592 }), 42); const m = new THREE.Matrix4();
  for (const o of [cabins, glow]) { o.setMatrixAt(0, m.makeTranslation(0, cy, 0)); o.computeBoundingSphere(); o.boundingSphere.center.set(0, cy, 0); o.boundingSphere.radius = r + 4 }
  root.add(rim, base, cabins, glow); scene.add(root);
  const wheel = { mesh: rim, R: r, next: 0, mats: WHEEL_MATS, tick(time, night, px, pz) { if (time < this.next && this.next - time < .15) return; this.next = time + .08; if (Math.hypot(px - x, pz - z) > 1600) return; WHEEL_T.value = time % 1000; if (Math.hypot(px - x, pz - z) > 820) return; const ph = time * .05; rim.rotation.z = ph;
    for (let i = 0; i < 42; i++) { const a = i * 2 * Math.PI / 42 + ph, X = Math.sin(a) * r, Y = cy - Math.cos(a) * r; cabins.setMatrixAt(i, m.makeTranslation(X, Y, 0)); if (night > .18) glow.setMatrixAt(i, m.makeTranslation(X, Y - 1.55, 0)) }
    cabins.instanceMatrix.needsUpdate = true; glow.visible = night > .18; if (glow.visible) glow.instanceMatrix.needsUpdate = true } };
  wheel.tick(0, 0, x, z); return wheel;
}
// 摩天轮夜间 LED：外圈两道环梁 = 彩色像素灯带（色相沿圆周分三段、随时间缓慢流动），辐条 = 冷白灯带上由内往外跑的光点，
// 内圈细环/斜撑 = 暗一些的同色；支腿 = 底部往上打的冷白泛光（越高越暗）。白天 emissiveIntensity=0，乘以钢材底色保留明暗
const WHEEL_T = { value: 0 }, WHEEL_MATS = [];
function wheelMat(foot) { const m = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0xffffff, emissiveIntensity: 0 });
  m.onBeforeCompile = sh => { sh.uniforms.uWt = WHEEL_T;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWl;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWl=position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWl;uniform float uWt;').replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
{vec3 alb=diffuseColor.rgb*.85+.05;${foot ? `float y=max(vWl.y-.6,0.);float fl=(.16+.7*exp(-y*.07))*step(.7,vWl.y);
totalEmissiveRadiance*=fl*vec3(.85,.9,1.)*alb;` : `float rr=length(vWl.xy),an=atan(vWl.x,-vWl.y)/6.2832+.5;
float h=fract(an*3.-uWt*.03);vec3 led=.5+.5*cos(6.2832*(h+vec3(0.,.33,.67)));led=mix(led,vec3(1.),.08);
float outer=smoothstep(25.9,26.4,rr),inner=smoothstep(24.6,25.1,rr)*(1.-outer),spoke=1.-smoothstep(23.5,24.5,rr);
float run=pow(.5+.5*sin(rr*.55-uWt*2.2),6.);
vec3 c=led*(outer*1.9+inner*.7)+spoke*mix(vec3(.75,.82,1.),led,.35)*(.28+1.1*run)*smoothstep(1.5,3.,rr);
totalEmissiveRadiance*=c*alb;`}}`) };
  m.customProgramCacheKey = () => 'wheel' + foot; WHEEL_MATS.push(m); return m }
// 威廉·乔利桥夜间灯光：混凝土拱底 = 彩色 LED 洗墙灯（两端青蓝 → 拱顶紫，每 8 m 一盏灯的光斑），桥面两侧挑檐 = 每 3 m 一颗暖白灯珠 + 一条淡冷白灯线。
// 用世界坐标算沿桥距离/侧向偏移（网格就是世界坐标），乘以混凝土底色；白天 emissiveIntensity=0，不加网格不加 draw call
export function archBridgeMat(b, hw) { const dx = b.bx - b.ax, dz = b.bz - b.az, L = Math.hypot(dx, dz);
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0xffffff, emissiveIntensity: 0 });
  m.onBeforeCompile = sh => { sh.uniforms.uAb = { value: new THREE.Vector4(b.ax, b.az, dx / L, dz / L) }; sh.uniforms.uLb = { value: new THREE.Vector3(L, hw, b.y) };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAb;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAb=position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vAb;uniform vec4 uAb;uniform vec3 uLb;').replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
{vec2 q=vAb.xz-uAb.xy;float a=dot(q,uAb.zw),sd=abs(dot(q,vec2(-uAb.w,uAb.z))),t=a/uLb.x;vec3 alb=diffuseColor.rgb*.85+.05;
float fas=step(uLb.y-.15,sd);
float cr=1.-abs(t*2.-1.);vec3 led=mix(vec3(.12,.72,1.),vec3(.72,.22,1.),smoothstep(.25,.9,cr));
float df=(fract(a/8.)-.5)*8.;float pool=.45+1.1*exp(-df*df/5.);float low=1.+.5*(1.-smoothstep(1.,4.,vAb.y));
led=mix(led,vec3(.85,.88,1.),.22);vec3 arch=led*pool*low*.7;
float dc=(fract(a/3.)-.5)*3.;float bead=exp(-dc*dc/.05)*smoothstep(.25,.05,abs(vAb.y-(uLb.z-.55)));
vec3 fasc=vec3(1.,.82,.55)*bead*3.+vec3(.7,.8,1.)*.18;
totalEmissiveRadiance*=mix(arch,fasc,fas)*alb;}`) };
  m.customProgramCacheKey = () => 'archbr'; return m }
export function ndStoryBridge(b) { const o = art().model('story-truss', art().storyBridge); const dx = b.bx - b.ax, dz = b.bz - b.az; o.position.set((b.ax + b.bx) * .5, b.y, (b.az + b.bz) * .5); o.rotation.y = Math.atan2(dx, dz); o.scale.set(Math.max(1, (b.w + 2) / 28), 1, Math.hypot(dx, dz) / 282); o.receiveShadow = true; o.material = bridgeMat(); return o }
// 故事桥夜间泛光：桥面高度的 LED 投光灯沿两侧桁架每个节间往上打（冷白，顶部略偏蓝紫），乘以钢材底色，白天 emissiveIntensity=0
let BRIDGE_MAT = null;
export function storyBridgeMat() { return BRIDGE_MAT }
function bridgeMat() { if (BRIDGE_MAT) return BRIDGE_MAT;
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0xe4ecff, emissiveIntensity: 0 });
  m.onBeforeCompile = sh => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSb;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSb=position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vSb;').replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
{float y=max(vSb.y-.4,0.),dz=(fract(vSb.z/16.+.5)-.5)*16.,w=1.2+y*.32;
float pool=exp(-dz*dz/(w*w))*1.5/(1.+y*.09);float wash=.18+.3*(1.-smoothstep(3.,40.,y));
float side=smoothstep(9.,13.5,abs(vSb.x));float fl=(pool+wash)*mix(.55,1.,side);
vec3 tint=mix(vec3(1.,.97,.9),vec3(.72,.8,1.15),smoothstep(6.,34.,y));
totalEmissiveRadiance*=fl*tint*(diffuseColor.rgb*.9+.03);}`) };
  m.customProgramCacheKey = () => 'storybridge'; BRIDGE_MAT = m; return m }
export function ndCityHall(scene) { const h = art().model('brisbane-city-hall', art().cityHall); h.material = hallMat(); h.position.set(-157.6, 0, -92.4); h.rotation.y = 2.285; h.scale.set(1.22, 1, 1.52); h.receiveShadow = h.castShadow = true; scene.add(h); hallShadowProxy(h); hallColourLod(h); return h.material }
// v149 City Hall shadow proxy: the hall (12.8k tris, faceted) was drawn in full in the shadow depth pass too (~10 % of the spawn
// frame's triangles). Once the bundled meshopt simplifier is ready, a position-only welded + simplified copy (error HALLSH.err of
// the hall's extent, ~10 cm, below the 1024² shadow texel of ~14 cm) becomes the shadow caster and the hall itself stops casting.
// The proxy is a child of the hall and is never drawn in the colour pass: its drawRange count is -1 (renderBufferDirect returns
// before any GL call) and is opened only between onBeforeShadow / onAfterShadow. HALLSH.on=false or any failure -> old behaviour.
export const HALLSH = { on: true, err: .002, tris: [0, 0], proxy: null };
function hallShadowProxy(h) { try { MeshoptSimplifier.ready.then(() => { if (!HALLSH.on) return; try {
  const g = h.geometry, pa = g.attributes.position, n = pa.count, P = [], map = new Uint32Array(n), key = new Map();
  for (let i = 0; i < n; i++) { const x = pa.getX(i), y = pa.getY(i), z = pa.getZ(i), k = x.toFixed(4) + ',' + y.toFixed(4) + ',' + z.toFixed(4); let w = key.get(k); if (w === undefined) { w = P.length / 3; key.set(k, w); P.push(x, y, z) } map[i] = w }
  const ix = g.index, len = ix ? ix.count : n, all = new Uint32Array(len); for (let i = 0; i < len; i++) all[i] = map[ix ? ix.getX(i) : i];
  const PF = new Float32Array(P); const [d] = MeshoptSimplifier.simplify(all, PF, 3, 12, HALLSH.err); HALLSH.tris = [len / 3, d ? d.length / 3 : 0]; if (!d || d.length < 12 || d.length > len * .7) return;
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(PF, 3)); pg.setIndex(new THREE.BufferAttribute(PF.length / 3 > 65535 ? d : new Uint16Array(d), 1));
  if (!g.boundingSphere) g.computeBoundingSphere(); pg.boundingSphere = g.boundingSphere.clone(); pg.setDrawRange(0, -1);
  const m = new THREE.Mesh(pg, h.material); m.name = 'hall-shadow'; m.castShadow = true; m.receiveShadow = false;
  m.onBeforeShadow = () => { pg.drawRange.count = Infinity }; m.onAfterShadow = () => { pg.drawRange.count = -1 };
  h.add(m); h.castShadow = false; HALLSH.proxy = m } catch (e) { HALLSH.why = String(e) } }).catch(() => { }) } catch (e) { } }
// v162 City Hall colour-pass LOD: the hall is the biggest single draw in the CBD (12.8k tris, 1 call) and, with its 87 m tower,
// is in view from much of the map. Once the simplifier is ready, a copy welded by position + vertex colour (colour borders are
// locked seams, so the window / roof / stone regions the night-window and masonry shaders key on keep their outlines) is
// simplified to error HALLLOD.err of the hall's extent (~17 cm, 4.7k tris) and rebuilt flat-shaded (the hall is faceted, so
// face normals = the original ones). hallLodSync (main loop, before render) swaps h.geometry to it when the camera is
// > HALLLOD.d m from the hall centre (back at d − 10), where one screen pixel is ~0.7 m; at 95 m the window reveals visibly
// collapsed (tried), and a crease-preserving weld gave no reduction at all (the triangulation is already minimal).
// Same material, same single call; the shadow proxy (v149) is untouched. HALLLOD.on=false or any failure -> full hall always.
export const HALLLOD = { on: true, d: 190, err: .002, lock: true, tris: [0, 0], g: null, full: null, h: null, far: false };
function hallColourLod(h) { try { MeshoptSimplifier.ready.then(() => hallLodBuild(h)).catch(() => { }) } catch (e) { } }
function hallLodBuild(h) { try {
  const g = HALLLOD.full || h.geometry, pa = g.attributes.position, ca = g.attributes.color, n = pa.count, P = [], C = [], map = new Uint32Array(n), key = new Map();
  if (!ca || g.attributes.uv || g.groups.length) return;
  for (let i = 0; i < n; i++) { const x = pa.getX(i), y = pa.getY(i), z = pa.getZ(i), k = x.toFixed(4) + ',' + y.toFixed(4) + ',' + z.toFixed(4) + ',' + ca.getX(i).toFixed(3) + ',' + ca.getY(i).toFixed(3) + ',' + ca.getZ(i).toFixed(3);
    let w = key.get(k); if (w === undefined) { w = P.length / 3; key.set(k, w); P.push(x, y, z); C.push(ca.getX(i), ca.getY(i), ca.getZ(i)) } map[i] = w }
  const ix = g.index, len = ix ? ix.count : n, all = new Uint32Array(len); for (let i = 0; i < len; i++) all[i] = map[ix ? ix.getX(i) : i];
  const PF = new Float32Array(P); const [d] = MeshoptSimplifier.simplify(all, PF, 3, 12, HALLLOD.err, HALLLOD.lock ? ['LockBorder'] : []); HALLLOD.tris = [len / 3, d ? d.length / 3 : 0]; if (!d || d.length < 12 || d.length > len * .8) return;
  const m = d.length, pos = new Float32Array(m * 3), nor = new Float32Array(m * 3), col = new Float32Array(m * 3), A = new THREE.Vector3(), B = new THREE.Vector3(), Cc = new THREE.Vector3(), F = new THREE.Vector3();
  for (let j = 0; j + 2 < m; j += 3) { A.fromArray(PF, d[j] * 3); B.fromArray(PF, d[j + 1] * 3); Cc.fromArray(PF, d[j + 2] * 3); F.subVectors(Cc, B).cross(A.clone().sub(B)).normalize();
    for (let t = 0; t < 3; t++) { const w = d[j + t], o = (j + t) * 3; for (let c = 0; c < 3; c++) { pos[o + c] = PF[w * 3 + c]; col[o + c] = C[w * 3 + c] } nor[o] = F.x; nor[o + 1] = F.y; nor[o + 2] = F.z } }
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); lg.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); lg.setAttribute('color', new THREE.BufferAttribute(col, 3));
  if (!g.boundingSphere) g.computeBoundingSphere(); lg.boundingSphere = g.boundingSphere.clone(); if (g.boundingBox) lg.boundingBox = g.boundingBox.clone();
  HALLLOD.g = lg; HALLLOD.full = g; HALLLOD.h = h } catch (e) { HALLLOD.why = String(e) } }
HALLLOD.rebuild = e => { const h = HALLLOD.h; if (!h || !HALLLOD.full) return; HALLLOD.err = e; h.geometry = HALLLOD.full; HALLLOD.far = false; hallLodBuild(h); return HALLLOD.tris };
const HLV = new THREE.Vector3();
export function hallLodSync(camera) { const L = HALLLOD, h = L.h; if (!h || !L.g) return; HLV.copy(L.full.boundingSphere.center).applyMatrix4(h.matrixWorld);
  const dd = camera.position.distanceTo(HLV), far = L.on && (L.far ? dd > L.d - 10 : dd > L.d); if (far === L.far && h.geometry === (far ? L.g : L.full)) return; L.far = far; h.geometry = far ? L.g : L.full }
// 市政厅砂岩：世界坐标的方石砌缝（远处淡出防摩尔纹）+ 每块色差 + 底部污渍；窗玻璃按唯一颜色识别，夜里随机亮灯 + 立面暖色泛光：墙脚每 5.6 m 一盏上照灯，扇形光斑随高度变宽变暗，乘砂岩底色保留砌缝（emissiveIntensity 由 setNight 控制）
function hallMat() { const g = new THREE.Color(0x2f4650), G = `vec3(${g.r.toFixed(4)},${g.g.toFixed(4)},${g.b.toFixed(4)})`;
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0xffcf96, emissiveIntensity: 0 });
  m.onBeforeCompile = sh => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vHw;varying vec3 vHn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvHw=(modelMatrix*vec4(position,1.)).xyz;vHn=mat3(modelMatrix)*normal;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vHw;varying vec3 vHn;float hH(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float hStone,hGlass,hLit,hWarm,hU;`).replace('#include <color_fragment>', `#include <color_fragment>
{vec3 c=vColor.rgb;hStone=step(.12,c.r-c.b)*step(c.r,.84)*step(c.b+.02,c.g);hGlass=1.-step(.01,length(c-${G}));hWarm=step(.12,c.r-c.b)*step(c.b+.02,c.g);
vec3 n=normalize(vHn);vec2 uv=abs(n.y)>.6?vHw.xz:vec2(dot(vHw.xz,normalize(vec2(-n.z,n.x)+1e-5)),vHw.y);
float row=floor(uv.y/.62),uu=uv.x/1.25+row*.5;vec2 cell=vec2(floor(uu),row);vec2 f=vec2(fract(uu)*1.25,fract(uv.y/.62)*.62);
hU=uv.x;vec2 fw=fwidth(uv)+1e-4;float fade=1.-smoothstep(.04,.16,max(fw.x,fw.y));
float mort=1.-smoothstep(.015,.045+fw.x,min(f.x,1.25-f.x))*smoothstep(.015,.045+fw.y,min(f.y,.62-f.y));
float bt=(hH(cell)-.5)*.13;float mot=sin(uv.x*.37+sin(uv.y*.23)*2.)*sin(uv.y*.29+uv.x*.11)*.05;
float gr=mix(.78,1.,smoothstep(.2,4.,vHw.y))*(1.-.06*hH(vec2(floor(uv.x*1.7),3.1))*(1.-smoothstep(1.,12.,vHw.y)));
vec3 sc=diffuseColor.rgb*(1.+bt*fade+mot)*(1.-mort*.3*fade)*gr;sc.r*=1.+bt*.15*fade;
diffuseColor.rgb=mix(diffuseColor.rgb,sc,hStone);
vec2 wc=floor(vec2(uv.x/2.9,vHw.y/4.4));hLit=step(.42,hH(wc+5.3));
float pane=smoothstep(0.,1.,fract(vHw.y/4.4));diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*(.75+.45*hH(wc))+vec3(.03,.045,.06)*pane,hGlass);}`).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n{vec3 n=normalize(vHn);float y=max(vHw.y-.25,0.),wall=1.-step(.6,abs(n.y)),dx=(fract(hU/5.6+.5)-.5)*5.6,w=.5+y*.4;float fl=wall*(exp(-dx*dx/(w*w))*1.9/(1.+y*.2)*smoothstep(0.,.6,y)+.16+.3*(1.-smoothstep(0.,24.,y)))+step(.6,n.y)*.5*(1.-smoothstep(2.,22.,y));totalEmissiveRadiance*=hGlass*hLit*1.1+hWarm*(1.-hGlass)*fl*diffuseColor.rgb;}') };
  m.customProgramCacheKey = () => 'cityhall'; return m }
// 市政厅墙脚泛光灯（与 hallMat 的 5.6 m 上照灯同一圈）作为 LAMP_LIT 额外光源：沿模型外框四面每 6 m 一个点、离墙 1 m，半径 28 m、强度 .17
export function hallFloodPts() { const c = Math.cos(2.285), s = Math.sin(2.285), X = 39.7 + 1, Z = 41.9 + 1, o = [];
  const put = (lx, lz) => o.push([-157.6 + lx * c + lz * s, -92.4 - lx * s + lz * c, 28, .17]);
  for (let k = 0, n = Math.round(2 * X / 6); k <= n; k++) { const lx = -X + 2 * X * k / n; put(lx, -Z); put(lx, Z) }
  for (let k = 1, n = Math.round(2 * Z / 6); k < n; k++) { const lz = -Z + 2 * Z * k / n; put(-X, lz); put(X, lz) }
  return o }
// 市政厅原始楼块：只保留碰撞墙，由精模代替显示
export function isHallFootprint(cx, cz, h) { return (Math.abs(h - 14.4) < .02 && Math.hypot(cx + 153.3, cz + 98.7) < 1) || (Math.abs(h - 85) < .02 && Math.hypot(cx + 132.8, cz + 113.5) < 1) }
// 长椅 + 公交候车亭（固定种子，不影响游戏随机数）
export function ndStreetFurniture(scene, W, GB, C3) {
  const chunks = new Map(), used = new Set(); const ok = (x, z) => { for (const [a, b] of [[0, 0], [1.1, 0], [-1.1, 0], [0, 1.1], [0, -1.1]]) if (W.inBuilding(x + a, z + b) || W.inRiver(x + a, z + b) || W.onRoad(x + a, z + b, 0)) return false; return true };
  let placed = 0;
  for (const e of W.edges) { if (e.c < 3 || e.c > 7 || e.L < 26 || e.y > .2 || !e.car) continue; const a = W.nodes[e.a], b = W.nodes[e.b]; const x = (a.x + b.x) * .5, z = (a.z + b.z) * .5; const sd0 = (Math.imul(e.a + 3, 73856093) ^ Math.imul(e.b + 1, 19349663)) >>> 0;
    if (Math.hypot(x, z) > 1380 || sd0 % 4 !== 0) continue; const key = Math.floor(x / 73) + ':' + Math.floor(z / 73); if (used.has(key)) continue;
    const dx = (b.x - a.x) / e.L, dz = (b.z - a.z) / e.L; let side = sd0 % 2 ? 1 : -1, X = 0, Z = 0; const off = e.w * .5 + (e.c <= 4 ? 2.95 : 2.38);
    for (let j = 0; j < 2; j++, side = -side) { X = x - dz * side * off; Z = z + dx * side * off; if (ok(X, Z)) break; if (j === 1) X = NaN } if (!Number.isFinite(X)) continue;
    const ck = Math.floor(X / 240) + ':' + Math.floor(Z / 240); if (!chunks.has(ck)) chunks.set(ck, new GB()); const ch = chunks.get(ck), ang = Math.atan2(dz * side, -dx * side); const cs = Math.cos(ang), sn = Math.sin(ang);
    const part = (lx, y, lz, w, h, d, c) => ch.box(X + lx * cs + lz * sn, y, Z - lx * sn + lz * cs, w, h, d, C3(c), ang); const wood = 0xab7950, rail = 0x4e6262;
    for (const f of [-.68, .68]) part(f, .24, 0, .104, .48, .43, rail); for (const v of [-.16, 0, .16]) part(0, .50, v, 1.75, .075, .13, wood); for (const u of [-.68, .68]) part(u, .70, -.18, .065, .48, .075, rail); for (const h of [.78, .92]) part(0, h, -.18, 1.75, .11, .07, wood);
    part(1.40, .43, 0, .43, .80, .42, 0x355148); part(1.40, .85, 0, .46, .10, .45, 0xb8c4b6); part(1.40, .76, .22, .260, .100, .024, 0x263733);
    if (sd0 % 7 === 0 && e.c <= 5) { for (const u of [-1, 1]) part(u, 1.18, -.28, .082, 2.36, .086, rail); part(0, 2.36, -.07, 2.66, .13, 1.26, 0x6e9591); part(0, 2.44, -.07, 2.70, .04, 1.30, 0xc6d2c8); part(1.03, 1.49, -.23, .42, .59, .081, 0xead88a) }
    W.addSolid(X, Z, 1.8, 1.8, 1); used.add(key); if (++placed >= 125) break }
  const mat = wetProp(new THREE.MeshLambertMaterial({ vertexColors: true })); for (const p of chunks.values()) { const m = new THREE.Mesh(p.build(), mat); m.receiveShadow = true; scene.add(m) }
}
let GS = null; export function groundShadowTex() { if (GS) return GS; const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 1, 32, 32, 32); g.addColorStop(0, 'rgba(0,0,0,0.87)'); g.addColorStop(.56, 'rgba(0,0,0,0.65)'); g.addColorStop(.85, 'rgba(0,0,0,0.22)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return GS = new THREE.CanvasTexture(c) }
// v201: 雨天车身湿润光泽 —— 车漆 / 车窗随 ndWet 变得更光滑（roughness ×.28，朝上的车顶/引擎盖最明显），
// 车漆颜色略深略饱和（湿漆）；不变暗成哑光。ndWet=0 时整段跳过（晴天不变）。WET_PAINT.on=false（?wetpaint=0）关闭。
export const WET_PAINT = { on: !/[?&]wetpaint=0/.test(typeof location !== 'undefined' ? location.search : ''), n: 0 };
const WC_DONE = new WeakSet();
export function wetPaint(m, deep) { if (!WET_PAINT.on || !m || !m.isMeshStandardMaterial || WC_DONE.has(m)) return m; WC_DONE.add(m); WET_PAINT.n++;
  const prev = m.onBeforeCompile, own = Object.prototype.hasOwnProperty.call(m, 'customProgramCacheKey'), pk = own ? m.customProgramCacheKey.bind(m) : null, ps = prev.toString(), dk = deep ? '1.' : '0.';
  m.onBeforeCompile = function (sh, r) { prev.call(this, sh, r); sh.uniforms.ndWet = ndWet;
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float ndWet;').replace('#include <lights_physical_fragment>', `if(ndWet>.002){float wcu=smoothstep(.15,.8,dot(normal,normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz)));float wck=ndWet*(.6+.4*wcu);
roughnessFactor=mix(roughnessFactor,max(.035,roughnessFactor*.28),wck);vec3 wcc=diffuseColor.rgb;float wcl=dot(wcc,vec3(.3,.59,.11));diffuseColor.rgb=mix(wcc,max(mix(vec3(wcl),wcc,1.12),0.)*.9,ndWet*${dk});}
#include <lights_physical_fragment>`) };
  m.customProgramCacheKey = () => (pk ? pk() : ps) + '|wetpaint' + dk; return m }
// v215: 雨天车窗水珠 —— 'window' 车窗材质在 ndWet>0 时叠加物体坐标下的程序化水珠（按法线主轴投影到玻璃平面的 2D 格点，两层：3.8 cm 格密小珠 + 9 cm 格稀大珠，直径约 1–3.5 cm）：
// 珠心提亮（折射天空）、上缘小高光、下缘暗边，珠体略不透明；远处 fwidth 渐隐成均匀的淡雾，避免闪烁。珠子贴在玻璃上随车移动。
// ndWet=0 时整段跳过（晴天不变），0 额外三角形 / draw call。RAIN_BEADS.on=false（?beads=0）关闭。
export const RAIN_BEADS = { on: !/[?&]beads=0/.test(typeof location !== 'undefined' ? location.search : ''), n: 0, k: { value: 1 } };
const RB_DONE = new WeakSet();
export function rainBeads(m) { if (!RAIN_BEADS.on || !m || !m.isMeshStandardMaterial || RB_DONE.has(m)) return m; RB_DONE.add(m); RAIN_BEADS.n++;
  const prev = m.onBeforeCompile, own = Object.prototype.hasOwnProperty.call(m, 'customProgramCacheKey'), pk = own ? m.customProgramCacheKey.bind(m) : null, ps = prev.toString();
  m.onBeforeCompile = function (sh, r) { prev.call(this, sh, r); sh.uniforms.ndWet = ndWet; sh.uniforms.uRbK = RAIN_BEADS.k; const dw = /uniform float ndWet;/.test(sh.fragmentShader) ? '' : 'uniform float ndWet;';
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRbP;varying vec3 vRbN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRbP=position;vRbN=normal;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + dw + `uniform float uRbK;varying vec3 vRbP;varying vec3 vRbN;
float rbH(vec2 i){return fract(sin(dot(i,vec2(127.1,311.7)))*43758.5453);}
vec3 rbL(vec2 p,float dens,float r0,float r1){vec2 i=floor(p),f=fract(p)-.5;float h=rbH(i);vec2 o=(vec2(fract(h*13.7),fract(h*71.3))-.5)*.44;float r=r0+r1*fract(h*5.31);vec2 q=(f-o)/r;
float aa=clamp(1.8-length(fwidth(p))*2.4,0.,1.);return vec3(q,step(fract(h*91.7),dens)*(1.-smoothstep(.72,1.,length(q)))*aa);}`).replace('#include <opaque_fragment>', `if(ndWet*uRbK>.002){vec3 rn=abs(vRbN);vec2 ru=rn.x>rn.y&&rn.x>rn.z?vRbP.zy:rn.z>rn.y?vRbP.xy:vRbP.xz;
vec3 rA=rbL(ru*26.,.35+.45*ndWet,.14,.16),rB=rbL(ru*11.+7.3,.18+.3*ndWet,.16,.2);vec3 rS=rB.z>rA.z?rB:rA;float rb=rS.z*ndWet*uRbK;vec2 rq=rS.xy;float rd=length(rq);
float rl=dot(outgoingLight,vec3(.3,.59,.11));vec3 rlift=outgoingLight*1.5+vec3(.085,.095,.105)*(.2+rl*3.);
float rrim=smoothstep(.45,.95,rd)*smoothstep(.1,-.7,rq.y);float rsp=1.-smoothstep(0.,.3,length(rq-vec2(-.18,.4)));
outgoingLight=mix(outgoingLight,mix(rlift,outgoingLight*.32,rrim),rb)+vec3(.8,.83,.86)*rsp*rb*(.14+rl*2.);
float rfar=clamp(length(fwidth(ru*26.))*1.2-.6,0.,1.);outgoingLight=mix(outgoingLight,outgoingLight*1.08+vec3(.012,.014,.016),ndWet*uRbK*rfar*.6);diffuseColor.a=mix(diffuseColor.a,min(1.,diffuseColor.a+.22),rb);}
#include <opaque_fragment>`) };
  m.customProgramCacheKey = () => (pk ? pk() : ps) + '|rainbeads'; return m }
// 雨天路面水膜反光
// v191: 雨天道具变湿 —— 棕榈、路灯杆/红绿灯杆、街道家具、桥体、铁路、屋顶女儿墙压顶、界线路障等 vertex-colour / Kenney 道具材质，
// 随 ndWet 整体略深、略增饱和，朝上的面更深（积水）。ndWet=0 时整段跳过（晴天不变）。WET_PROP.on=false（?wetprop=0）关闭。
export const WET_PROP = { on: !/[?&]wetprop=0/.test(typeof location !== 'undefined' ? location.search : ''), n: 0 };
const WP_DONE = new WeakSet();
export function wetProp(m) { if (!WET_PROP.on || !m || WP_DONE.has(m)) return m; WP_DONE.add(m); WET_PROP.n++;
  const prev = m.onBeforeCompile, own = Object.prototype.hasOwnProperty.call(m, 'customProgramCacheKey'), pk = own ? m.customProgramCacheKey.bind(m) : null, ps = prev.toString();
  m.onBeforeCompile = function (sh, r) { prev.call(this, sh, r); sh.uniforms.ndWet = ndWet;
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float ndWet;').replace('#include <emissivemap_fragment>', `if(ndWet>.002){float wpu=smoothstep(.35,.85,dot(normal,normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz)));vec3 wpc=diffuseColor.rgb;float wpl=dot(wpc,vec3(.3,.59,.11));wpc=max(mix(vec3(wpl),wpc,1.12),0.);diffuseColor.rgb=mix(diffuseColor.rgb,wpc*vec3(.95,.97,1.)*(.84-.2*wpu),ndWet);}
#include <emissivemap_fragment>`) };
  m.customProgramCacheKey = () => (pk ? pk() : ps) + '|wetprop'; return m }
export function wetRoad(material, U) { const prev = material.onBeforeCompile.bind(material); material.onBeforeCompile = sh => { prev(sh); sh.uniforms.ndWet = ndWet; sh.uniforms.ndDusk = U.night;
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float ndWet;uniform float ndDusk;').replace('#include <opaque_fragment>', `float grazing=1.-abs(normalize(cameraPosition-vWP4).y);float track=smoothstep(.24,.72,vn4(vWP4.xz*.14));float film=ndWet*(.32+.68*track);outgoingLight=mix(outgoingLight,outgoingLight*.68,film)+vec3(.105,.133,.14)*grazing*grazing*film*(1.-ndDusk*.62);\n#include <opaque_fragment>`) };
  material.customProgramCacheKey = () => 'road-sheen-v1'; return material }
// 河面天空反射 + 波光
// 河水：菲涅尔天空反射（掠射角取地平线/雾色，黄昏自动带橘粉）+ 大尺度泥沙色斑（布里斯班河是浑浊的橄榄绿褐色）+ 近处随机碎光（替代旧的规则 sin 光斑网格）
export function riverShade(material, U) { const prev = material.onBeforeCompile.bind(material); material.onBeforeCompile = sh => { prev(sh); sh.uniforms.ndDusk = U.night;
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float ndDusk;float rvH(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float rvN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(rvH(i),rvH(i+vec2(1,0)),f.x),mix(rvH(i+vec2(0,1)),rvH(i+vec2(1,1)),f.x),f.y);}').replace('#include <opaque_fragment>', `vec3 lookDir=normalize(cameraPosition-vWPw);float cosT=clamp(lookDir.y,0.,1.);float fres=.03+.97*pow(1.-cosT,5.);vec2 wr=vWPw.xz;float rD=length(cameraPosition.xz-wr);
float sd=rvN(wr*.0045+vec2(uT*.003,0.))*.6+rvN(wr*.017-vec2(0.,uT*.005))*.4;outgoingLight*=mix(vec3(.84,.93,.92),vec3(1.1,1.03,.86),smoothstep(.25,.8,sd));
vec3 skyTone=mix(vec3(.36,.47,.52),vec3(.04,.07,.12),ndDusk);
#ifdef USE_FOG
skyTone=mix(skyTone,fogColor*vec3(.74,.8,.84),.6);
#endif
float sl=clamp(fres*.55+.02,0.,.44)*(.8+sd*.4);outgoingLight=mix(outgoingLight,skyTone,sl);
vec2 sp=wr*1.7+vec2(uT*.45,uT*.27);float sn=rvN(sp)*rvN(sp*1.63+vec2(3.3,7.1));float glint=smoothstep(.6,.74,sn)*(1.-smoothstep(10.,45.,rD))*(.25+.75*(1.-cosT));outgoingLight+=glint*mix(vec3(.09,.09,.07),vec3(.02,.02,.015),ndDusk);
\n#include <opaque_fragment>`) };
  material.customProgramCacheKey = () => 'river-v2'; return material }
// 雨夜湿路面倒影：路灯在湿沥青上拉出的竖向光带（朝向镜头、位于镜面反射点附近），只在 ndWet>0 且夜里画。
// 每个 400 m 块一个合并网格；不下雨或白天 material.visible=false → 0 draw call。
// v159: a reflection only shows on a surface below eye level — streaks of lamps above the camera (Story Bridge deck seen from the
// park below) used to lie flat overhead and read as tall yellow sky beams; they now fade out when the lamp base is < 1.2 m below the eye.
export const WET_STREAK = { mat: null };
export function wetLampStreaks(scene, LAMPS) {
  const mat = new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, fog: false,
    uniforms: { uK: { value: 0 }, uCol: { value: new THREE.Color(1, .74, .45) } },
    vertexShader: `attribute vec2 aQ;uniform float uK;varying vec2 vQ;varying float vA;
void main(){vec3 a=position;vec2 d=cameraPosition.xz-a.xz;float D=max(length(d),.001);d/=D;vec2 s=vec2(-d.y,d.x);float hl=7.4;float hc=max(cameraPosition.y-a.y,.4);
float c0=D*hl/(hl+hc);float L=clamp(D*.2,1.4,24.);vec3 p=a;p.xz+=d*(c0+aQ.y*L)+s*aQ.x*(1.05+D*.004);p.y+=.12;
vA=uK*smoothstep(4.,12.,D)*(1.-smoothstep(130.,300.,D))*smoothstep(.3,1.2,cameraPosition.y-a.y);if(vA<.003)p=a;vQ=aQ;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader: `uniform vec3 uCol;varying vec2 vQ;varying float vA;
void main(){float w=exp(-vQ.x*vQ.x*4.5);float l=1.-smoothstep(.15,1.,abs(vQ.y));float core=exp(-vQ.x*vQ.x*30.)*(1.-smoothstep(0.,.8,abs(vQ.y+.25)));
float flick=.82+.18*sin(vQ.y*9.+vQ.x*3.);gl_FragColor=vec4(uCol*(w*l*.85*flick+core*.75)*vA,1.);}` });
  const CH = new Map();
  for (const [x, y, z] of LAMPS) { const k = Math.floor(x / 400) * 4096 + Math.floor(z / 400); let g = CH.get(k); if (!g) CH.set(k, g = { p: [], q: [], i: [] }); const n = g.p.length / 3;
    for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { g.p.push(x, y, z); g.q.push(u, v) } g.i.push(n, n + 2, n + 1, n, n + 3, n + 2) }
  for (const g of CH.values()) { const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(g.p, 3)); geo.setAttribute('aQ', new THREE.Float32BufferAttribute(g.q, 2)); geo.setIndex(g.i); geo.computeBoundingSphere(); geo.boundingSphere.radius += 60;
    const m = new THREE.Mesh(geo, mat); m.renderOrder = 2; scene.add(m) }
  mat.visible = false; WET_STREAK.mat = mat; return mat }
// v141 路灯夜间光晕：每个灯头一张朝向镜头的加色光斑（暖白核心 + 柔和外晕，下雨时外晕变大变亮 = 雨雾散射），
// 远处保持至少 ~4 px 的亮点、随雾淡出；全城一个合并网格（每灯 2 个三角），白天 material.visible=false → 0 draw call。
export const LAMP_GLOW = { mat: null };
export function lampGlow(scene, LAMPS) {
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: true,
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uK: { value: 0 }, uWet: { value: 0 }, uCol: { value: new THREE.Color(1, .8, .52) } }]),
    vertexShader: `attribute vec2 aQ;uniform float uK;uniform float uWet;uniform float fogNear;uniform float fogFar;varying vec2 vQ;varying float vA;
void main(){vec4 mv=modelViewMatrix*vec4(position,1.);float D=max(-mv.z,.001);float R=mix(1.5,2.6,uWet);R=max(R,D*.0075);
mv.xyz+=normalize(-mv.xyz)*.7;mv.xy+=aQ*R;vQ=aQ;
vA=uK*smoothstep(3.,9.,D)*(1.-smoothstep(fogNear+(fogFar-fogNear)*.35,fogFar*.98,D));gl_Position=projectionMatrix*mv;if(vA<.003)gl_Position=vec4(0.,0.,2.,1.);}`,
    fragmentShader: `uniform vec3 uCol;uniform float uWet;varying vec2 vQ;varying float vA;
void main(){float r2=dot(vQ,vQ);if(r2>1.)discard;float core=exp(-r2*38.);float halo=exp(-r2*6.)*(.4+.3*uWet);float rim=(1.-r2)*(1.-r2)*.06*uWet;
gl_FragColor=vec4((uCol*(halo+rim)+vec3(1.,.95,.85)*core*.9)*vA,1.);}` });
  const p = [], q = [], ix = [];
  for (const [x, y, z] of LAMPS) { const n = p.length / 3; for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { p.push(x, y + 7.42, z); q.push(u, v) } ix.push(n, n + 1, n + 2, n, n + 2, n + 3) }
  if (!p.length) return null;
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); geo.setAttribute('aQ', new THREE.Float32BufferAttribute(q, 2)); geo.setIndex(ix); geo.computeBoundingSphere(); geo.boundingSphere.radius += 10;
  mat.uniforms.uWet = ndWet; const m = new THREE.Mesh(geo, mat); m.name = 'lamp-glow'; m.renderOrder = 3; m.frustumCulled = false; scene.add(m); mat.visible = false; LAMP_GLOW.mat = mat; return m }
// 车灯湿地倒影：给 LAMP.night / LAMP.brake 加一段顶点着色器，aWet.x=1 的四边形在世界空间里朝镜头铺成光带。
export function wetCarLampMat(m) { m.onBeforeCompile = sh => { sh.uniforms.ndWet = ndWet;
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aWet;uniform float ndWet;varying float vWK;').replace('#include <project_vertex>', `#include <project_vertex>
vWK=1.;if(aWet.x>.5){vec3 a=(modelMatrix*vec4(transformed,1.)).xyz;vec2 d=cameraPosition.xz-a.xz;float D=max(length(d),.001);d/=D;vec2 s=vec2(-d.y,d.x);float hl=aWet.y;float hc=max(cameraPosition.y-a.y,.3);
vec2 q=uv*2.-1.;float c0=D*hl/(hl+hc);float L=clamp(D*.18,.5,aWet.w);vec3 p=a;p.xz+=d*(c0+q.y*L)+s*q.x*aWet.z;p.y+=.05;
vWK=ndWet*smoothstep(1.5,5.,D)*(1.-smoothstep(110.,220.,D))*smoothstep(.3,1.2,cameraPosition.y-a.y);if(vWK<.003)p=a;mvPosition=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mvPosition;}`);
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vWK;').replace('#include <opaque_fragment>', 'outgoingLight*=vWK;\n#include <opaque_fragment>') };
  m.customProgramCacheKey = () => 'carlamp-wet-v2'; return m }
// 故事桥夜间河面倒影：每个节间两侧一条冷白光带（桥面高度 → 桁架顶高度的镜像落在水面上，从桥脚朝镜头铺开），
// 外加一条暖色的桥面灯带；波纹随时间打碎光带。只在河面上画（桥周边 1.6 km 的 4 m/格水面遮罩），夜里才可见，1 个 draw call。
export const STORY_REFL = { mats: [] };
export function storyReflect(scene, o, inRiver, U) {
  o.updateMatrixWorld(true); const pa = o.geometry.attributes.position; const top = new Map(); let hw = 0;
  for (let i = 0; i < pa.count; i++) { const k = Math.round(pa.getZ(i) / 16); top.set(k, Math.max(top.get(k) || 0, pa.getY(i))); hw = Math.max(hw, Math.abs(pa.getX(i))) }
  const Y0 = o.position.y, P = [], Q = [], H = [], C = [], I = [], V = new THREE.Vector3();
  const add = (x, z, h0, h1, c) => { const n = P.length / 3; for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { P.push(x, .1, z); Q.push(u, v); H.push(h0, h1); C.push(...c) } I.push(n, n + 2, n + 1, n, n + 3, n + 2) };
  for (const [k, t] of top) for (const sd of [-1, 1]) { if (t < 2) continue; V.set(sd * hw * .85, 0, k * 16); o.localToWorld(V); if (!inRiver(V.x, V.z)) continue;
    add(V.x, V.z, Y0 + .5, Y0 + t * .92, [.30, .34, .44]); add(V.x, V.z, Y0 - 1.1, Y0 + .3, [.55, .40, .22]) }
  return reflMesh(scene, P, Q, H, C, I, o.position.x, o.position.z, 800, inRiver, U, 'story-reflect') }
// 威廉乔利桥（'arch'）夜间倒影：拱肋 LED 每 8 m 一个光池（青→紫渐变，和 archBridgeMat 同色）+ 桥面挑檐暖色灯珠，复用故事桥的倒影着色器
export function archReflect(scene, b, inRiver, U) {
  const dx = b.bx - b.ax, dz = b.bz - b.az, L = Math.hypot(dx, dz), nx = -dz / L, nz = dx / L, hw = b.w / 2 + 1, Y = b.y;
  const P = [], Q = [], H = [], C = [], I = [];
  const add = (x, z, h0, h1, c) => { const n = P.length / 3; for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { P.push(x, .1, z); Q.push(u, v); H.push(h0, h1); C.push(...c) } I.push(n, n + 2, n + 1, n, n + 3, n + 2) };
  const SP = [[0, .3], [.3, .7], [.7, 1]];
  for (let a = 4; a < L; a += 8) { const t = a / L, sp = SP.find(s => t >= s[0] && t <= s[1]), u = (t - sp[0]) / (sp[1] - sp[0]), ay = .5 + (Y - 2.05 - .5) * 4 * u * (1 - u);
    const cr = 1 - Math.abs(t * 2 - 1), k = Math.min(1, Math.max(0, (cr - .25) / .65)), m = k * k * (3 - 2 * k);
    const led = [.12 + .6 * m, .72 - .5 * m, 1].map(v => (v * .78 + .85 * .22) * .30);
    for (const sd of [-1, 1]) { const x = b.ax + dx * t + nx * sd * (hw - 1.6), z = b.az + dz * t + nz * sd * (hw - 1.6); if (!inRiver(x, z)) continue;
      if (ay > 1.4) add(x, z, .5, ay, led); if ((a - 4) % 16 === 0) add(b.ax + dx * t + nx * sd * hw, b.az + dz * t + nz * sd * hw, Y - 1.7, Y - .2, [.36, .26, .14]) } }
  return reflMesh(scene, P, Q, H, C, I, (b.ax + b.bx) / 2, (b.az + b.bz) / 2, 600, inRiver, U, 'arch-reflect') }
function reflMesh(scene, P, Q, H, C, I, cx, cz, R, inRiver, U, name) {
  if (!P.length) return null;
  const RS = 4, N = Math.ceil(2 * R / RS), A = new Uint8Array(N * N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) A[j * N + i] = inRiver(cx - R + (i + .5) * RS, cz - R + (j + .5) * RS) ? 255 : 0;
  const mt = new THREE.DataTexture(A, N, N, THREE.RedFormat, THREE.UnsignedByteType); mt.magFilter = mt.minFilter = THREE.LinearFilter; mt.generateMipmaps = false; mt.unpackAlignment = 1; mt.needsUpdate = true;
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, fog: false, side: THREE.DoubleSide,
    uniforms: { uK: { value: 0 }, uT: U.time, uWet: ndWet, uM: { value: mt }, uMB: { value: new THREE.Vector4(cx - R, cz - R, 1 / (2 * R), 1 / (2 * R)) } },
    vertexShader: `attribute vec2 aQ;attribute vec2 aH;attribute vec3 aC;uniform float uK;varying vec2 vQ;varying float vA;varying vec3 vC;varying vec2 vW;
void main(){vec3 a=position;vec2 d=cameraPosition.xz-a.xz;float D=max(length(d),.001);d/=D;vec2 s=vec2(-d.y,d.x);float hc=max(cameraPosition.y-a.y,.4);
float c0=D*aH.x/(aH.x+hc),c1=D*aH.y/(aH.y+hc);vec3 p=a;p.xz+=d*mix(c0,c1,aQ.y*.5+.5)+s*aQ.x*(2.1+D*.006);p.y+=.04;
vA=uK*smoothstep(8.,30.,D)*(1.-smoothstep(800.,1500.,D));if(vA<.003)p=a;vQ=aQ;vC=aC;vW=p.xz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader: `uniform sampler2D uM;uniform vec4 uMB;uniform float uT,uWet;varying vec2 vQ;varying float vA;varying vec3 vC;varying vec2 vW;
void main(){float m=texture2D(uM,(vW-uMB.xy)*uMB.zw).r;if(m<.02)discard;float x=vQ.x+sin(vQ.y*23.+uT*2.1)*.22+sin(vQ.y*57.-uT*3.3)*.12;float w=exp(-x*x*(3.2-uWet*1.6));
float l=1.-smoothstep(.55,1.,abs(vQ.y));float r=.5+.5*sin(vW.x*.83+vW.y*.61+uT*1.4)*sin(vW.x*.37-vW.y*1.07-uT*1.1);r=mix(.4+.6*r*r,.7,uWet*.6);
gl_FragColor=vec4(vC*w*l*r*vA*m*(1.-uWet*.4),1.);}` });
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('aQ', new THREE.Float32BufferAttribute(Q, 2)); geo.setAttribute('aH', new THREE.Float32BufferAttribute(H, 2)); geo.setAttribute('aC', new THREE.Float32BufferAttribute(C, 3)); geo.setIndex(I);
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(cx, 0, cz), R * 1.42);
  const me = new THREE.Mesh(geo, mat); me.name = name; me.renderOrder = 2; scene.add(me); mat.visible = false; STORY_REFL.mats.push(mat); return me }
