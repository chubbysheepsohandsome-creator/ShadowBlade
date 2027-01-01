import * as THREE from 'three';
import { Sky } from 'three/examples/jsm/objects/Sky.js';
import { buildCity, U, nodes, edges, BRIDGES, CELL, HALF, MAPX, MAPZ, HILL, DISTRICTS, districtAt, onRoad, onBridge, inRiver, ground, nearestNode, collideCircle, clamp, rr, pick, rnd, river, LL, edgeOf, findPath, MAPC, MAP_RS, BX0, BZ0, BX1, BZ1, setNight, surfaceY, streetAt, inBuilding } from './world.js';
import * as W from './world.js';
import { cloudTex } from './bnetex.js';
import { makeLightning } from './lightning.js';
import { makeMoon, moonHour } from './moon.js';
import { makeBroadcast } from './broadcast.js';
import { ndWet, RAIN_BEADS, WET_STREAK, HALLSH, HALLLOD, hallLodSync } from './extras.js';
import { IN_DT } from './vehicles.js';
import { PEDBATCH, LAMP, Vehicle, Traffic, Peds, makePerson, dropPerson, CARS, PAINTS, lightState, lanePos, laneOff, sideOff, pedEdges, carEdges, carLOD, pedSpot, parkSlot, BLOBS, blobBatch, FARCAR, farCarSync, LAMPB, lampBatch, FCLOD, fcLodOf, FCBM } from './vehicles.js'
import { BNE } from './bnedata.js';
import { HERO, heroWheels, heroBrakeVis } from './herowheel.js';
import { DASH, heroDash } from './herodash.js';
import { PLATE, heroPlate } from './heroplate.js';
import { loadKit, loadHQ } from './assets.js';
import { FOGCULL, fogCullBegin, fogCullEnd } from './fogcull.js';
import { makeDynRes } from './dynres.js';
import { StoryRunner, MISSIONS } from './storyrun.js';
try { await loadKit(window.KENNEY_B64) } catch (e) { console.warn('kit', e) }
try { await loadHQ(window.CAR_HQ) } catch (e) { console.warn('hq cars', e) }

const $ = id => document.getElementById(id);
// ---------- 存档 ----------
const SAVE0 = { money: 800, cars: ['hatch'], car: 'hatch', paint: 0, koala: [], seen: [], best: {}, taxi: 0, deliv: 0, stats: { dist: 0, fines: 0, busted: 0 }, set: { snd: 1, radio: 1, q: 1, scheme: 0, auto: 0, assist: 1, vib: 1 } };
let SV; try { SV = Object.assign({}, SAVE0, JSON.parse(localStorage.getItem('b3d_touring_v1') || localStorage.getItem('b3d_save') || '{}')) } catch (e) { SV = { ...SAVE0 } } SV.set = Object.assign({}, SAVE0.set, SV.set); try { if (localStorage.getItem('b3d_touring_v1')) { localStorage.setItem('b3d_save', JSON.stringify(SV)); localStorage.removeItem('b3d_touring_v1') } } catch (e) { }
const save = () => { try { localStorage.setItem('b3d_save', JSON.stringify(SV)) } catch (e) { } };
const TLC = new THREE.Color(), TLM = new THREE.Matrix4(); const TLB = { R: 340 }; // 红绿灯颜色复用

// ---------- 渲染 ----------
const cv = $('cv'); const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: SV.set.q > 0, powerPreference: 'high-performance' });
try { FCBM.ok = renderer.extensions.has('WEBGL_multi_draw') } catch (e) { FCBM.ok = false }
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, SV.set.q ? 1.6 : 1)); const COARSE = matchMedia('(pointer:coarse)'); const fpsCap = () => SV.set.fps || (COARSE.matches ? 30 : 60); const dynRes = makeDynRes(renderer.getPixelRatio());
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = .95; renderer.outputColorSpace = THREE.SRGBColorSpace; if (SV.set.q) { renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap }
const scene = new THREE.Scene(); const sky = new THREE.Color(0x87b8e8); scene.fog = new THREE.Fog(sky, 220, 720);
const skyMesh = new Sky(); skyMesh.scale.setScalar(700); skyMesh.material.depthWrite = false; skyMesh.renderOrder = -1; skyMesh.frustumCulled = false; scene.add(skyMesh); const SU = skyMesh.material.uniforms; SU.turbidity.value = 6; SU.rayleigh.value = 1.6; SU.mieCoefficient.value = .006; SU.mieDirectionalG.value = .85; const sunDir = new THREE.Vector3();
// 天空增益：Sky 着色器的亮度在 ACES 曝光 ~1 下会把晴天冲成白色，按白天程度压暗它，蓝天才是蓝的（黄昏/雨天少压，保留晚霞和阴天灰）
SU.skyGain = { value: 1 }; skyMesh.material.fragmentShader = skyMesh.material.fragmentShader.replace('uniform vec3 up;', 'uniform vec3 up;\nuniform float skyGain;').replace('gl_FragColor = vec4( retColor, 1.0 );', 'gl_FragColor = vec4( retColor * skyGain, 1.0 );');
{ const pm = new THREE.PMREMGenerator(renderer); const c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d'); const g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, '#4f86cc'); g.addColorStop(.32, '#94bbd6'); g.addColorStop(.44, '#bdd5de'); g.addColorStop(.5, '#e1d9c1'); g.addColorStop(.52, '#6d7378'); g.addColorStop(1, '#2f3130'); x.fillStyle = g; x.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 140; i++) { const v = 70 + Math.random() * 60 | 0; x.fillStyle = `rgb(${v},${v + 6},${v + 14})`; const w = 4 + Math.random() * 14, h = 6 + Math.random() * 46; x.fillRect(Math.random() * 512, 129 - h, w, h) }
  const t = new THREE.CanvasTexture(c); t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace; scene.environment = pm.fromEquirectangular(t).texture; t.dispose() }
const camera = new THREE.PerspectiveCamera(65, 1, .5, 760);
const hemi = new THREE.HemisphereLight(0xcfe6ff, 0x4a5a3a, .9); scene.add(hemi); const HEMI_SKY = new THREE.Color(0xcfe6ff), HEMI_GND = new THREE.Color(0x4a5a3a), HEMI_SKY_N = new THREE.Color(0x9cb0d8), HEMI_GND_N = new THREE.Color(0x333c2d); // 夜里半球光换成偏蓝的月夜天光、地面反光压暗（原来夜里 .65 的白光让草地和沙岩楼亮得像白天）
const sun = new THREE.DirectionalLight(0xfff1d6, 2.2); sun.position.set(300, 500, 200); scene.add(sun, sun.target); if (SV.set.q) { sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); const sc = sun.shadow.camera; sc.left = -70; sc.right = 70; sc.top = 70; sc.bottom = -70; sc.near = 10; sc.far = 900; sun.shadow.bias = -.0006; sun.shadow.normalBias = .4 }
let pauseDirty = false; // 暂停时转屏/改尺寸会清空画布：下一帧立刻重画，不等 220 ms
function resize() { const w = VW(), h = VH(); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); pauseDirty = true } addEventListener('resize', resize); resize();

const city = buildCity(scene);
// 实时城市环境反射（立方体相机，低频刷新）
const cubeRT = new THREE.WebGLCubeRenderTarget(128, { generateMipmaps: false }); const cubeCam = new THREE.CubeCamera(2, 900, cubeRT); scene.add(cubeCam); const pmG = new THREE.PMREMGenerator(renderer); let envRT = null, envPos = null, envT = -1e9, envHour = -9, envRain = -1;
function refreshEnv() { const c = camera.position; cubeCam.position.set(c.x, Math.max(c.y + 8, 25), c.z); const vis = person.visible; cubeCam.update(renderer, scene); person.visible = vis; const n = pmG.fromCubemap(cubeRT.texture); if (envRT) envRT.dispose(); envRT = n; scene.environment = n.texture; envPos = { x: c.x, z: c.z }; envT = performance.now(); envHour = Math.floor(time / 60); envRain = raining }
// 云层（程序生成，跟随相机）
const cloudMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, side: THREE.BackSide, uniforms: { map: { value: cloudTex() }, uT: U.time, cov: { value: .3 }, sunD: { value: new THREE.Vector3(0, 1, 0) }, lit: { value: new THREE.Color(1, 1, 1) }, shade: { value: new THREE.Color(.7, .74, .8) } },
  vertexShader: 'varying vec3 vD;void main(){vD=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: 'uniform sampler2D map;uniform float uT,cov;uniform vec3 lit,shade,sunD;varying vec3 vD;void main(){if(vD.y<.02)discard;vec2 p=vD.xz/(vD.y+.12);vec2 q=p*.35+vec2(uT*.004,uT*.0015);float a=texture2D(map,q).a;float b=texture2D(map,p*.9-vec2(uT*.006,0.)).a;float d=a*.75+b*.45;float lo=1.02-cov*.7;float al=smoothstep(lo,lo+.12+cov*.15,d)*smoothstep(.02,.25,vD.y);float a2=texture2D(map,q-sunD.xz*.03).a;float th=clamp((a-a2)*2.5+.5,0.,1.);float s=max(dot(vD,sunD),0.);vec3 col=mix(shade,lit,clamp(.4+th*.6-smoothstep(lo,lo+.4,d)*.3,0.,1.));col+=lit*(pow(s,10.)*.5*(1.-smoothstep(lo,lo+.25,d))+pow(s,3.)*.1);gl_FragColor=vec4(col,al*.94);}' });
const MOON = makeMoon(scene), MLD = new THREE.Vector3(), MLD2 = new THREE.Vector3();
const STORM = makeLightning(scene, Math.random), STORM_C = new THREE.Color(0xc4cdf0);
const clouds = new THREE.Mesh(new THREE.SphereGeometry(640, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2), cloudMat); clouds.renderOrder = -0.5; clouds.frustumCulled = false; scene.add(clouds);
// 星空 + 月亮
const stars = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(Array.from({ length: 1500 }, (_, i) => { const a = rnd() * 6.28, b = rnd() * 1.4; return [Math.cos(a) * Math.cos(b) * 650, Math.sin(b) * 650 + 40, Math.sin(a) * Math.cos(b) * 650][i % 3] }), 3)), new THREE.PointsMaterial({ color: 0xffffff, size: 2, sizeAttenuation: false, transparent: true, opacity: 0, fog: false })); stars.renderOrder = -0.9; scene.add(stars);
const towerLights = city.towerTops.map(p => { const m = new THREE.Mesh(new THREE.SphereGeometry(1.2, 6, 4), new THREE.MeshBasicMaterial({ color: 0xff2020 })); m.position.set(...p); scene.add(m); return m });

// ---------- 玩家 ----------
const P = { mode: 'car', x: 0, z: 0, h: 0, y: 0, sp: 0, car: null, walkPh: 0 };
const person = makePerson(0x1d4ed8, 0xe0ac69, 0x111827); scene.add(person); const gunHand = new THREE.Mesh(new THREE.BoxGeometry(.09, .14, .5), new THREE.MeshLambertMaterial({ color: 0x1b1b1b })); gunHand.position.set(.32, 1.12, .38); person.add(gunHand);
let myCar = null; const parked = [];
function spawnMyCar(x, z, h) { if (myCar) myCar.remove(scene); myCar = new Vehicle(scene, SV.car, PAINTS[SV.paint], x, z, h); myCar.mine = true; return myCar }
const S0 = LL(-27.46835, 153.02420); const start = nearestNode(S0.x, S0.z); const sNb = nodes[start.out[0] ?? start.edges[0]]; { const [x, z, h] = lanePos(start, sNb, .3); spawnMyCar(x, z, h) } P.car = myCar;
const traffic = new Traffic(scene, 34); const peds = new Peds(scene, 46);
// 停放的车（可以开走）
{ const PE = edges.filter(e => e.c >= 5 && e.c <= 7 && e.L > 25 && e.y < .3 && Math.hypot(nodes[e.a].x, nodes[e.a].z) < 1600); for (let k = 0; k < 90 && parked.length < 40; k++) { const e = pick(PE); const fw = e.ow || rnd() < .5; const A = nodes[fw ? e.a : e.b], B = nodes[fw ? e.b : e.a]; const t = rr(.3, .7), po = e.w / 2 - .95; const [x, z, h] = lanePos(A, B, t, po); if (parked.some(o => Math.hypot(o.x - x, o.z - z) < 7) || [[0, 0], [2.6, 0], [-2.6, 0]].some(([a]) => inBuilding(x + Math.sin(h) * a, z + Math.cos(h) * a)) || !parkSlot(e, A, B, t)) continue; const v = new Vehicle(scene, pick(['hatch', 'sedan', 'ute', 'taxi', 'sport', 'sedan', 'suv', 'van']), pick(PAINTS), x, z, h); v.parked = true; parked.push(v) } for (const v of traffic.cars) { const a = v.ai; [v.x, v.z, v.h] = lanePos(a.A, a.B, a.t); v.placeAt() } }

// ---------- 输入 ----------
const IN = { sx: 0, sy: 0, gas: 0, brake: 0, hand: 0, keys: {} };
const zone = $('stick'), knob = $('knob'), base = $('sbase'); let sid = null, s0 = null;
zone.addEventListener('pointerdown', e => { e.preventDefault(); AU.init(); sid = e.pointerId; zone.setPointerCapture(sid); s0 = LP(e); base.style.left = s0[0] + 'px'; base.style.top = s0[1] + 'px'; base.style.opacity = 1 });
zone.addEventListener('pointermove', e => { if (e.pointerId !== sid) return; const q = LP(e); let dx = q[0] - s0[0], dy = q[1] - s0[1]; const d = Math.hypot(dx, dy), R = 55; if (d > R) { dx *= R / d; dy *= R / d } knob.style.transform = `translate(${dx}px,${dy}px)`; IN.sx = dx / R; IN.sy = dy / R });
const send = e => { if (e.pointerId !== sid) return; sid = null; IN.sx = IN.sy = 0; knob.style.transform = ''; base.style.opacity = .5 }; zone.addEventListener('pointerup', send); zone.addEventListener('pointercancel', send);
// hold buttons: each finger keeps the button it pressed (pointer capture, so a thumb drifting off the edge does not let go), but sliding the thumb onto the partner button (左↔右, 油门↔刹车) switches to it without lifting
const HPTR = new Map(), HK = {}, SLIDE = { bL: 'bR', bR: 'bL', bGas: 'bBrake', bBrake: 'bGas' };
const hsync = id => { let on = false; for (const v of HPTR.values()) if (v === id) on = true; IN[HK[id]] = on ? 1 : 0; $(id).classList.toggle('on', on) };
const hold = (id, k) => { const b = $(id); HK[id] = k;
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); AU.init(); try { b.setPointerCapture(e.pointerId) } catch (_) { } HPTR.set(e.pointerId, id); hsync(id) });
  b.addEventListener('pointermove', e => { const cur = HPTR.get(e.pointerId), alt = cur && SLIDE[cur]; if (!alt) return; const el = document.elementFromPoint(e.clientX, e.clientY); if (el && el.closest && el.closest('#' + alt)) { HPTR.set(e.pointerId, alt); hsync(cur); hsync(alt) } });
  const end = e => { const cur = HPTR.get(e.pointerId); if (!cur) return; HPTR.delete(e.pointerId); hsync(cur); if (cur !== id) hsync(id) };
  for (const t of ['pointerup', 'pointercancel', 'pointerleave', 'lostpointercapture']) b.addEventListener(t, end) };
hold('bGas', 'gas'); hold('bBrake', 'brake'); hold('bHand', 'hand');
hold('bL', 'L'); hold('bR', 'R');
let tiltX = 0, tiltOn = false; function tiltHandler(e) { const ang = (screen.orientation && screen.orientation.angle) ?? window.orientation ?? 90; let v = ROT ? e.beta : ang === 90 ? e.beta : ang === -90 || ang === 270 ? -e.beta : e.gamma; tiltX = clamp((v || 0) / 22, -1, 1) }
async function enableTilt() { try { if (window.DeviceOrientationEvent && DeviceOrientationEvent.requestPermission) { const r = await DeviceOrientationEvent.requestPermission(); if (r !== 'granted') throw 0 } addEventListener('deviceorientation', tiltHandler); tiltOn = true; return true } catch (e) { toast('没有获得重力感应权限，已切回按键'); SV.set.scheme = 0; save(); applyScheme(); return false } }
function applyScheme() { const sc = SV.set.scheme; document.body.dataset.scheme = ['btn', 'stick', 'tilt'][sc]; document.body.dataset.auto = SV.set.auto ? '1' : '0' }
applyScheme();
let steerS = 0;
const tap = (id, f) => $(id).addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); AU.init(); f() });
tap('bEnter', () => toggleCar()); function honkPlayer() { AU.horn(); for (const p of peds.list) if (Math.hypot(p.x - P.x, p.z - P.z) < 14 && p.st === 'walk') { p.st = 'dodge'; p.tt = .5; p.vx = rr(-4, 4); p.vz = rr(-4, 4); p.vy = 3; p.y = 0 } } tap('bHorn', honkPlayer);
tap('bCam', () => { camMode = (camMode + 1) % 3 }); tap('bMap', () => openMap()); tap('bMenu', () => openMenu()); tap('bRadio', () => { SV.set.radio = (SV.set.radio + 1) % RADIO.length; save(); if (P.mode === 'car') AU.tune(SV.set.radio); toast('📻 ' + RADIO[SV.set.radio].n) });
addEventListener('keydown', e => { IN.keys[e.key.toLowerCase()] = 1; AU.init(); const k = e.key.toLowerCase(); if (k === 'f' || k === 'e') toggleCar(); if (k === 'h' && !e.repeat) honkPlayer(); if (k === 'c') camMode = (camMode + 1) % 3; if (k === 'm') openMap() });
addEventListener('keyup', e => { IN.keys[e.key.toLowerCase()] = 0 });
function input() { const K = IN.keys; const sc = SV.set.scheme; let st = 0;
  const kb = (K.a || K.arrowleft ? -1 : 0) + (K.d || K.arrowright ? 1 : 0);
  if (P.mode === 'car') { if (sc === 0) { const want = (IN.R ? 1 : 0) - (IN.L ? 1 : 0); const ddt = IN.dt || 1 / 60; steerS += clamp(want - steerS, -ddt / .14, ddt / .14) * (want === 0 ? 1.5 : 1); st = steerS } else if (sc === 1) { const x = Math.abs(IN.sx) < .12 ? 0 : IN.sx; st = Math.sign(x) * Math.pow(Math.abs(x), 1.5) } else st = tiltX }
  st = clamp(st + kb, -1, 1);
  const autoG = SV.set.auto && P.mode === 'car' && !IN.brake && !K.s && !K.arrowdown ? .85 : 0;
  return { steer: st, assist: !!SV.set.assist, wet: raining > 0, gas: Math.max(IN.gas, autoG, K.w || K.arrowup ? 1 : 0), brake: Math.max(IN.brake, K.s || K.arrowdown ? 1 : 0), hand: IN.hand || K[' '] ? 1 : 0, mx: clamp(IN.sx + (K.a ? -1 : 0) + (K.d ? 1 : 0), -1, 1), my: clamp(IN.sy + (K.w ? -1 : 0) + (K.s ? 1 : 0), -1, 1) } }

// ---------- 音频 ----------
const AU = { ctx: null, init() { if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); this.broadcast?.unlock(); return } const A = window.AudioContext || window.webkitAudioContext; if (!A) return; const c = this.ctx = new A(); this.master = c.createGain(); this.master.gain.value = .5; const comp = c.createDynamicsCompressor(); comp.threshold.value = -20; comp.knee.value = 18; comp.ratio.value = 4; comp.attack.value = .005; comp.release.value = .2; const soft = c.createBiquadFilter(); soft.type = 'lowpass'; soft.frequency.value = 7500; soft.Q.value = .5; this.master.connect(soft); soft.connect(comp); comp.connect(c.destination);
    this.eng = c.createOscillator(); this.eng.type = 'triangle'; this.eng2 = c.createOscillator(); this.eng2.type = 'sine'; this.ef = c.createBiquadFilter(); this.ef.type = 'lowpass'; this.ef.frequency.value = 400; this.eg = c.createGain(); this.eg.gain.value = 0; this.eng.connect(this.ef); this.eng2.connect(this.ef); this.ef.connect(this.eg); this.eg.connect(this.master); this.eng.start(); this.eng2.start();
    const nb = c.createBuffer(1, c.sampleRate, c.sampleRate), d = nb.getChannelData(0); for (let i = 0; i < d.length; i++)d[i] = Math.random() * 2 - 1; this.noise = nb;
    this.sk = c.createBufferSource(); this.sk.buffer = nb; this.sk.loop = true; const sf = c.createBiquadFilter(); sf.type = 'bandpass'; sf.frequency.value = 1100; sf.Q.value = 1.2; this.sg = c.createGain(); this.sg.gain.value = 0; this.sk.connect(sf); sf.connect(this.sg); this.sg.connect(this.master); this.sk.start();
    this.rain = c.createBufferSource(); this.rain.buffer = nb; this.rain.loop = true; const rf = c.createBiquadFilter(); rf.type = 'bandpass'; rf.frequency.value = 1600; rf.Q.value = .4; this.rg = c.createGain(); this.rg.gain.value = 0; this.rain.connect(rf); rf.connect(this.rg); this.rg.connect(this.master); this.rain.start();
    this.buf = {}; for (const k in (window.SND || {})) { const bin = Uint8Array.from(atob(window.SND[k]), ch => ch.charCodeAt(0)); c.decodeAudioData(bin.buffer, b => { this.buf[k] = b; if (k === 'engine') this.startEng() }, () => { }) }
    this.sir = c.createOscillator(); this.sir.type = 'triangle'; this.sirg = c.createGain(); this.sirg.gain.value = 0; this.sir.connect(this.sirg); this.sirg.connect(this.master); this.sir.start(); this.radioT = 0; this.step = 0; this.onTrack = t => { if (P.mode === 'car' && !document.querySelector('.ov:not(.hide)')) toast(`📻 ${RADIO[this.curSt] ? RADIO[this.curSt].n.split('·')[0] : ''}正在播放：<b>${t.n}</b><br><small>${t.a}${t.y ? ' · ' + t.y : ''}${t.f ? ' · 公有领域原版录音（Wikimedia Commons）' : ''}</small>`, 4200) }; this.broadcast = makeBroadcast(this, RADIO, () => SV.set.snd && P.mode === 'car' ? SV.set.radio : 0); this.broadcast.sync() },
  startEng() { const c = this.ctx; const src = this.buf.engine.getChannelData(0), sr = this.buf.engine.sampleRate; const s0 = Math.floor(sr * .06), e0 = src.length - Math.floor(sr * .5), F = Math.floor(sr * .35); const X = src.subarray(s0, e0), n = X.length; const lb = c.createBuffer(1, n - F, sr), Y = lb.getChannelData(0); for (let i = 0; i < n - F; i++) Y[i] = X[i + F]; for (let i = 0; i < F; i++) { const g = i / F; Y[n - 2 * F + i] = X[n - F + i] * Math.cos(g * Math.PI / 2) + X[i] * Math.sin(g * Math.PI / 2) } let pk = 0; for (let i = 0; i < Y.length; i++) pk = Math.max(pk, Math.abs(Y[i])); for (let i = 0; i < Y.length; i++) Y[i] *= .7 / (pk || 1);
    this.engS = c.createBufferSource(); this.engS.buffer = lb; this.engS.loop = true; this.engSG = c.createGain(); this.engSG.gain.value = 0; this.engS.connect(this.engSG); this.engSG.connect(this.master); this.engS.start() },
  play(k, v = 1, rate = 1) { if (!this.ctx || !SV.set.snd || !this.buf || !this.buf[k]) return false; const s = this.ctx.createBufferSource(); s.buffer = this.buf[k]; s.playbackRate.value = rate; const g = this.ctx.createGain(); g.gain.value = v; s.connect(g); g.connect(this.master); s.start(); return true },
  tone(f, d, type = 'sine', v = .2, f2, dl = 0) { if (!this.ctx || !SV.set.snd) return; if (type === 'square' || type === 'sawtooth') type = 'triangle'; v *= .6; const t = this.ctx.currentTime + dl, o = this.ctx.createOscillator(), g = this.ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g); g.connect(this.master); o.start(t); o.stop(t + d + .05) },
  hiss(d, f, v = .3) { if (!this.ctx || !SV.set.snd) return; v *= .55; f = Math.min(f, 5000); const t = this.ctx.currentTime, s = this.ctx.createBufferSource(); s.buffer = this.noise; const fl = this.ctx.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = f; const g = this.ctx.createGain(); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); s.connect(fl); fl.connect(g); g.connect(this.master); s.start(t); s.stop(t + d) },
  // 雷声：循环噪声 → 低通隆隆声（起伏包络，3–7 s），近雷先有一声高频炸裂
  thunder(k) { if (!this.ctx || !SV.set.snd) return; const c = this.ctx, t = c.currentTime, d = 3 + k * 4, s = c.createBufferSource(); s.buffer = this.noise; s.loop = true; s.playbackRate.value = .6 + Math.random() * .3; const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(140 + k * 260, t); lp.frequency.exponentialRampToValueAtTime(70, t + d); lp.Q.value = .7; const g = c.createGain(), v = .12 + k * .38, n = 48, cv = new Float32Array(n); for (let i = 0; i < n; i++) { const u = i / (n - 1); cv[i] = v * Math.min(1, u * (k > .6 ? 30 : 6)) * Math.exp(-u * 3.2) * (.55 + .45 * Math.abs(Math.sin(u * 17 + Math.random() * 2))) + 1e-4 } g.gain.setValueCurveAtTime(cv, t, d); s.connect(lp); lp.connect(g); g.connect(this.master); s.start(t); s.stop(t + d + .05); if (k > .7) this.hiss(.5, 2600, .25 * k) },
  horn() { if (!this.play('horn', .8)) { this.tone(392, .35, 'square', .12); this.tone(494, .35, 'square', .1) } }, crash(k) { this.play('thud', Math.min(.7, .25 + k * .03), .8 + Math.random() * .3); this.hiss(.35, 700, Math.min(.35, .1 + k * .02)); this.tone(70, .3, 'sine', .3, 30) }, cash() { [660, 990].forEach((f, i) => this.tone(f, .18, 'sine', .12, null, i * .08)) }, splash() { this.hiss(1.2, 1500, .6) },
  update(dt, rpm, load, skid, siren, rain) { if (!this.ctx) return; const on = SV.set.snd ? 1 : 0, t = this.ctx.currentTime; this.eng.frequency.setTargetAtTime(40 + rpm * 110, t, .05); this.eng2.frequency.setTargetAtTime(20 + rpm * 55, t, .05); this.ef.frequency.setTargetAtTime(300 + rpm * 900 + load * 600, t, .05); const smp = !!this.engS; this.eg.gain.setTargetAtTime(on * (P.mode === 'car' ? (smp ? .012 : .05) + load * (smp ? .015 : .05) : 0), t, .1); if (smp) { this.engS.playbackRate.setTargetAtTime(.7 + rpm * .95 + load * .08, t, .12); this.engSG.gain.setTargetAtTime(on * (P.mode === 'car' ? .1 + load * .1 + Math.min(.08, rpm * .05) : 0), t, .25) } this.sg.gain.setTargetAtTime(on * skid * .12, t, .08);
    this.sirg.gain.setTargetAtTime(on * siren * .035, t, .1); this.sir.frequency.setTargetAtTime(siren ? 700 + Math.sin(t * 5) * 250 : 600, t, .02); this.rg.gain.setTargetAtTime(on * rain * .07, t, .5); this.radio(dt) },
  radio(dt) { const want = SV.set.snd && P.mode === 'car' ? SV.set.radio : 0; if (want !== this.curSt) this.tune(want) },
  tune(k) { if (!this.broadcast) return; this.curSt = k; this.broadcast.select(k) } };
const RADIO = [{ n: '电台关闭' },
  { n: '4QG 1912 · 留声机老唱片', list: [{ f: 'Ada Jones and Billy Murray - Shine On, Harvest Moon.ogg', n: 'Shine On, Harvest Moon', a: 'Ada Jones & Billy Murray', y: '1909' }, { f: 'Irving Berlin - That Mysterious Rag.ogg', n: 'That Mysterious Rag', a: 'Arthur Collins & Byron Harlan', y: '1911' }, { f: "Billy Murray - You're a Grand Old Flag.ogg", n: "You're a Grand Old Flag", a: 'Billy Murray', y: '1906' }, { f: "Audio for Ada Jones- Whistle and I'll Wait for You - 1909.ogg", n: "Whistle and I'll Wait for You", a: 'Ada Jones', y: '1909' }, { f: 'Al Jolson - That Haunting Melody.ogg', n: 'That Haunting Melody', a: 'Al Jolson', y: '1911' }, { f: "Alexander's Ragtime Band - Billy Murray.ogg", n: "Alexander's Ragtime Band", a: 'Billy Murray', y: '1911' }, { f: 'Irving Berlin - That International Rag.ogg', n: 'That International Rag', a: 'Irving Berlin 作品', y: '1913' }, { f: 'The Yama Yama Man - Ada Jones and Chorus 1908.ogg', n: 'The Yama Yama Man', a: 'Ada Jones & Chorus', y: '1908' }, { f: 'Be My Little Baby Bumble Bee (1912 recording).mp3', n: 'Be My Little Baby Bumble Bee', a: '1912 录音', y: '1912' }, { f: 'My Melancholy Baby - Walter Van Brunt.ogg', n: 'My Melancholy Baby', a: 'Walter Van Brunt', y: '1915' }, { f: 'I Want to Go Back to Michigan.ogg', n: 'I Want to Go Back to Michigan', a: 'Edison 唱片', y: '1914' }], local: ['edison1', 'rag1', 'rag2', 'edison2', 'rag3'] },
  { n: '4BC 1924 · 蓝调与爵士歌厅', list: [{ f: 'Mamie Smith, Crazy Blues.ogg', n: 'Crazy Blues', a: 'Mamie Smith', y: '1920' }, { f: 'That thing called love-Mamie Smith.ogg', n: 'That Thing Called Love', a: 'Mamie Smith', y: '1920' }, { f: '"There\'ll Be Some Changes Made" - Marion Harris (1924).ogg', n: "There'll Be Some Changes Made", a: 'Marion Harris', y: '1924' }, { f: 'IT HAD TO BE YOU - MARION HARRIS - Phil Ohman.flac', n: 'It Had to Be You', a: 'Marion Harris', y: '1924' }, { f: 'Tea For Two - Marion Harris (1924).ogg', n: 'Tea for Two', a: 'Marion Harris', y: '1924' }, { f: 'Rainy weather blues-Columbia 14037-D-Bessie Smith.mp3', n: 'Rainy Weather Blues', a: 'Bessie Smith', y: '1924' }, { f: 'Bessie Smith and Louis Armstrong - The St. Louis Blues (1925).mp3', n: 'The St. Louis Blues', a: 'Bessie Smith & Louis Armstrong', y: '1925' }, { f: 'Yes! We Have No Bananas, Billy Jones.flac', n: 'Yes! We Have No Bananas', a: 'Billy Jones', y: '1923' }, { f: 'Take Me Out To The Ball Game - Frankie Masters and his Orchestra.flac', n: 'Take Me Out to the Ball Game', a: 'Frankie Masters Orchestra', y: '1923' }, { f: 'Al Jolson - Avalon (1920).ogg', n: 'Avalon', a: 'Al Jolson', y: '1920' }, { f: 'Al Jolson, George Gershwin, Irving Caesar, Swanee 1920.ogg', n: 'Swanee', a: 'Al Jolson', y: '1920' }], local: ['jazz1', 'jazz2', 'jazz3'] },
  { n: '2UE 1918 · 战时金曲', list: [{ f: 'Over There (1917).mp3', n: 'Over There', a: '1917 录音', y: '1917' }, { f: 'Irving Berlin - Arthur Fields - Oh! How I Hate To Get Up In The Morning.ogg', n: 'Oh! How I Hate to Get Up in the Morning', a: 'Arthur Fields', y: '1918' }, { f: 'Billy Murray - K-K-K-Katy.ogg', n: 'K-K-K-Katy', a: 'Billy Murray', y: '1918' }, { f: "Byron G. Harlan - How 'Ya Gonna Keep 'Em Down On The Farm After They've Seen Paree - (1919)..opus", n: "How 'Ya Gonna Keep 'Em Down on the Farm", a: 'Byron G. Harlan', y: '1919' }, { f: 'Mickey-Billy-Murray.ogg', n: 'Mickey', a: 'Billy Murray', y: '1918' }, { f: "After You've Gone (Harris 1918 recording).wav", n: "After You've Gone", a: 'Marion Harris', y: '1918' }], local: ['swing1', 'swing2', 'swing3'] },
  { n: '3AW 1933 · 新闻与谈话', list: [{ f: 'Fireside Chat 1 On the Banking Crisis (March 12, 1933) Franklin Delano Roosevelt edited.ogg', n: '炉边谈话 · 银行危机', a: '罗斯福总统广播', y: '1933' }, { f: 'Al Jolson - Avalon (1920).ogg', n: 'Avalon', a: 'Al Jolson', y: '1920' }, { f: 'Live audio recording from the scene of the Hindenburg disaster - Longer, restored.ogg', n: '兴登堡号空难现场直播', a: 'WLS 电台 Herbert Morrison', y: '1937' }, { f: 'Tea For Two - Marion Harris (1924).ogg', n: 'Tea for Two', a: 'Marion Harris', y: '1924' }, { f: 'The New Zealand Apple Song (1940).ogg', n: 'The New Zealand Apple Song', a: '1940 广告歌', y: '1940' }, { f: 'Billy Murray - K-K-K-Katy.ogg', n: 'K-K-K-Katy', a: 'Billy Murray', y: '1918' }], local: ['waltz1', 'waltz2'] },
  { n: '4KQ 1924 · 乡村民谣与小调', list: [{ f: "I'm Drifting Back to Dreamland ~ Vernon Dalhart with Orchestra (1923).opus", n: "I'm Drifting Back to Dreamland", a: 'Vernon Dalhart', y: '1923' }, { f: 'Old King Tut-Columbia A3876-Ernest Hare and Billy Jones.mp3', n: 'Old King Tut', a: 'Ernest Hare & Billy Jones', y: '1923' }, { f: "The Prisoner's Song-Victor 19427-Vernon Dalhart.mp3", n: "The Prisoner's Song", a: 'Vernon Dalhart', y: '1924' }, { f: "Yes Sir, That's My Baby, Gene Austin recording published 1925.ogg", n: "Yes Sir, That's My Baby", a: 'Gene Austin', y: '1925' }, { f: 'Wreck Of The Old 97 Vernon Dalhart (1924).oga', n: 'Wreck of the Old 97', a: 'Vernon Dalhart', y: '1924' }, { f: 'Ernest Hare and Billy Jones- Barney Google (1923).opus', n: 'Barney Google', a: 'Ernest Hare & Billy Jones', y: '1923' }, { f: '"The Ship That Never Returned" by Vernon Dalhart and Company (1925).ogg', n: 'The Ship That Never Returned', a: 'Vernon Dalhart & Company', y: '1925' }, { f: 'NobodyKnowsTheTroubleISee.ogg', n: "Nobody Knows the Trouble I've Seen", a: 'Vernon Dalhart', y: '1918' }], local: ['rag1', 'swing2'] }];

// ---------- 状态 ----------
let time = 9 * 60, camMode = 0, wanted = 0, heat = 0, lostT = 0, bustT = 0, rainT = 0, raining = 0, cloudCov = .25, shake = 0, lastDist = '', mission = null, waypoint = null, route = [];
const police = []; const fx = [];
const tod = () => (time / 60) % 24;

// 下车/上车
function toggleCar() {
  if (P.mode === 'car') { const c = P.car; if (Math.abs(c.speed) > 6) { toast('先把车停下'); return } if (c !== myCar && !parked.includes(c)) { c.parked = true; parked.push(c); if (parked.length > 70) { const far = parked.filter(v => v !== myCar && Math.hypot(v.x - P.x, v.z - P.z) > 400); if (far[0]) { far[0].remove(scene); parked.splice(parked.indexOf(far[0]), 1) } } } P.mode = 'foot'; const [fx, fz] = c.fwd; P.x = c.x + fz * 2.4; P.z = c.z - fx * 2.4; P.h = c.h; P.y = c.y; const q = { x: P.x, z: P.z, y: P.y }; collideCircle(q, .5); P.x = q.x; P.z = q.z; person.visible = true; if (!AU.play('door_open', .7)) AU.tone(200, .1, 'square', .1); setTimeout(() => AU.play('door_close', .6), 450); return }
  const all = [myCar, ...parked, ...traffic.cars, ...police.filter(v => !wanted || v.broken)]; let best = null, bd = 6; for (const v of all) { if (!v || v.wreck) continue; const d = Math.hypot(v.x - P.x, v.z - P.z); if (d < bd) { bd = d; best = v } }
  if (best && best.ai && traffic.cars.includes(best)) { jackCar(best); return }
  if (best && police.includes(best)) { police.splice(police.indexOf(best), 1); best.cop = null; addHeat(2); toast('🚓 抢了一辆警车！'); P.car = best; P.mode = 'car'; person.visible = false; AU.play('door_close', .7); return }
  if (!best) { toast([myCar, ...parked].some(v => v && v.wreck && Math.hypot(v.x - P.x, v.z - P.z) < 6) ? '这辆车已经烧毁了' : '附近没有能开的车'); return } if (best.parked) { best.parked = false; parked.splice(parked.indexOf(best), 1); if (best !== myCar) { toast('借走了一辆停在路边的' + best.T.n); addHeat(.4) } }
  P.car = best; P.mode = 'car'; person.visible = false; if (AU.play('door_close', .7)) setTimeout(() => AU.play('start', .55), 350); else { AU.tone(300, .1, 'square', .1); AU.tone(500, .1, 'square', .1, null, .1) } }

// 手机震动反馈（安卓 Chrome 等支持 navigator.vibrate；iPhone Safari 不支持，菜单里也就不显示这个开关）
const CAN_VIB = typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function'; let vibT = 0;
function buzz(p, force) { if (!CAN_VIB || !SV.set.vib) return; const t = performance.now(); if (!force && t - vibT < 180) return; vibT = t; try { navigator.vibrate(p) } catch (e) { } }
// 房产框显示时，提示条（收到房租/已存档）挪到框下面：旧版提示条在 30% 高度，正好盖住房产框（收租箱、买下按钮）。
// 只在框内容变化 / 窗口尺寸变化时读一次布局（offsetTop 不受 body.rot 旋转影响）
let pbTop = null, jpbOn = false; const pbTopKey = () => innerWidth + 'x' + innerHeight;
function pbPlace(pb) { pbTop = pbTopKey(); document.body.style.setProperty('--pbB', (pb.offsetTop + pb.offsetHeight + 8) + 'px'); document.body.classList.add('pbx') }
// v186 toast over an open overlay (garage '钱不够', a toast fired just before ⏸ / 🗺 / help opened): toast has z-index 40 > #panel 30, so it sat
// at 30 % height right over the panel's cards / the help text. With an overlay open it now goes to the bottom centre (above the safe area), opaque.
const TOAST_OV = 1;
function toast(t, ms = 2400) { const e = $('toast'); e.innerHTML = t; document.body.classList.add('tst'); document.body.classList.toggle('tov', TOAST_OV && !!document.querySelector('.ov:not(.hide),#panel:not(.hide)')); if (pbTop !== null) pbPlace($('propBox')); e.classList.add('on'); clearTimeout(e._t); clearTimeout(e._t2); e._t = setTimeout(() => { e.classList.remove('on'); e._t2 = setTimeout(() => { document.body.classList.remove('tst'); if (pbTop !== null) pbPlace($('propBox')) }, 350) }, ms) }
function big(t, sub = '', c = '#fde047') { const e = $('big'); e.innerHTML = `<b style="color:${c}">${t}</b><small>${sub}</small>`; e.classList.remove('on'); void e.offsetWidth; e.classList.add('on') }
function money(d, why) { SV.money = Math.max(0, SV.money + d); save(); const e = document.createElement('div'); e.className = 'mpop ' + (d >= 0 ? 'g' : 'r'); e.textContent = (d >= 0 ? '+$' : '-$') + Math.abs(d) + (why ? ' ' + why : ''); $('mpops').appendChild(e); setTimeout(() => e.remove(), 1800); if (d > 0) AU.cash() }

// ---------- 通缉 / 警察 ----------
// 视线搜捕：警察只有看得见你（视距内且没有楼挡）才知道你在哪；看不见时去最后目击点搜索，甩掉计时只在没人看见时走
let seenX = 0, seenZ = 0, seenT = 99, losT = 0, srchTold = 0; let footLX = null, footLZ = 0, footSp = 0, footVX = 0, footVZ = 0; const FOOTCHASE = { on: 1, gap: 7.5, stop: 5.5, k: .7, r: 30 };
const sightR = () => (U.night.value > .5 ? 90 : 130) * (raining ? .8 : 1);
function canSee(v, t) { const dx = t.x - v.x, dz = t.z - v.z, d = Math.hypot(dx, dz); if (d < 22) return true; if (d > sightR()) return false; const n = Math.ceil(d / 2.5); for (let i = 1; i < n; i++) { const s = i / n; if (inBuilding(v.x + dx * s, v.z + dz * s)) return false } return true }
const searching = () => wanted > 0 && seenT > 1;
function addHeat(v) { const tp = P.mode === 'car' ? P.car : P; seenX = tp.x; seenZ = tp.z; seenT = 0; heat += v; const w = Math.min(5, Math.floor(heat)); if (w > wanted) { wanted = w; lostT = 0; AU.tone(880, .2, 'square', .12); AU.tone(660, .2, 'square', .12, null, .2) } }
function spawnPolice() { const tp = P.mode === 'car' ? P.car : P, p = searching() ? { x: seenX, z: seenZ, h: 0, srch: 1 } : tp; const fx = Math.sin(p.h || 0), fz = Math.cos(p.h || 0); const cand = carEdges().filter(e => { const dx = nodes[e.a].x - p.x, dz = nodes[e.a].z - p.z, d = Math.hypot(dx, dz); return d > 110 && d < 260 && (d > 200 || (dx * fx + dz * fz) / d < 0) && (!p.srch || Math.hypot(nodes[e.a].x - tp.x, nodes[e.a].z - tp.z) < 380) }); if (!cand.length) return; const e = pick(cand); const n = nodes[e.a]; const m2 = nodes[e.b]; const v = new Vehicle(scene, 'police', 0xffffff, n.x, n.z, Math.atan2(m2.x - n.x, m2.z - n.z)); v.y = n.y; v.place(); v.cop = { t: 0 }; police.push(v) }
// 警车寻路：目标被楼挡住时沿路网（findPath）开，而不是直线撞墙；看得到目标或 30 m 内才直冲
function copLine(v, x, z) { const dx = x - v.x, dz = z - v.z, n = Math.ceil(Math.hypot(dx, dz) / 3); for (let i = 1; i < n; i++) { const s = i / n; if (inBuilding(v.x + dx * s, v.z + dz * s)) return false } return true }
function copRoute(v, gx, gz, dt) { const c = v.cop; c.lt = (c.lt || 0) - dt; if (Math.hypot(gx - v.x, gz - v.z) < 30) { c.path = null; return null }
  if (c.lt <= 0) { c.lt = .3; c.clr = copLine(v, gx, gz) } if (c.clr) { c.path = null; return null }
  c.rt = (c.rt || 0) - dt; if (!c.path || c.rt <= 0) { c.rt = 1.5; const p = findPath(nearestNode(v.x, v.z), nearestNode(gx, gz), true); c.path = p.length > 1 ? p : null; c.pi = 0;
    if (c.path) { const a = c.path[0], b = c.path[1]; if (Math.hypot(b.x - v.x, b.z - v.z) < Math.hypot(b.x - a.x, b.z - a.z)) c.pi = 1 } }
  if (!c.path) return null; while (c.pi < c.path.length - 1 && Math.hypot(c.path[c.pi].x - v.x, c.path[c.pi].z - v.z) < 9) c.pi++;
  const n = c.path[c.pi]; if (c.pi === c.path.length - 1 && Math.hypot(n.x - v.x, n.z - v.z) < 9) return null; return n }
// v200: officers on foot. A cop car that can't get at a foot player (stuck on a wall, in an alley, behind a fence: speed < 2.5 m/s while
// still > 7 m away, for OFFICER.trig s) lets its officer out. He runs straight at you (OFFICER.sp, slower than your sprint, faster than
// walking), slides round buildings (collideCircle), never enters the river, and counts for the bust rule when within 2.5 m. He goes back
// and gets in when you get in a car, lose them (search > 4 s), the stars run out, after 30 s, or 70 m from his car; the car waits parked.
// Shoot him or run him over and he goes down for a while (more heat). OFFICER.on = 0 -> old behaviour (cops never leave the car).
// (v209) Traffic treats a running officer like a walking pedestrian (stops ~4 m short, squeezes past after 4 s), and the officer
// side-steps a traffic car about to hit him / is knocked down by one at speed, like peds (before: cars drove straight through him).
// OFFICER.yield = 0 -> old behaviour.
const OFFICER = { on: 1, sp: 6.2, trig: 1.2, max: 2, r: 35, grab: 2.5, yield: 1 };
// v216: at OFFSHOOT.st stars and up an officer on foot also shoots at a foot player he can see, 4–28 m away (before: only the cop cars
// shot, so an officer was harmless as long as you kept sprinting). He stops for OFFSHOOT.aim s to fire (so a sprint still gains ground),
// tracer from his hand; hit chance drops when you are running (pRun) vs walking / standing (pStand). OFFSHOOT.on = 0 -> old behaviour.
const OFFSHOOT = { on: 1, st: 3, r: 28, cd: [1.5, 2.3], aim: .4, pRun: .3, pStand: .55, dmg: 7 }; let offShotTold = 0;
function offYieldList(list) { if (!OFFICER.yield || !officers.length) return list; const o = list.slice(); for (const f of officers) if (f.st === 'run') o.push({ st: 'walk', x: f.x, z: f.z }); return o } const officers = []; let offTold = 0;
function spawnOfficer(v) { const fx = Math.sin(v.h), fz = Math.cos(v.h); let bx = v.x, bz = v.z, bd = 1e9;
  for (const sd of [1, -1]) { const x = v.x + fz * sd * 1.5, z = v.z - fx * sd * 1.5; if (inBuilding(x, z) || inRiver(x, z)) continue; const d = Math.hypot(P.x - x, P.z - z); if (d < bd) { bd = d; bx = x; bz = z } }
  if (bd > 1e8) return; const g = makePerson(0x8fb3dc, pick([0xf1c27d, 0xe0ac69, 0x8d5524, 0xc68642, 0xffdbac]), 0x111827, 0x0f172a); scene.add(g);
  const o = { g, car: v, x: bx, z: bz, gy: v.y || ground(bx, bz), y: 0, h: Math.atan2(P.x - bx, P.z - bz), st: 'run', tt: 0, ph: 0, out: 0, hp: 60, vx: 0, vz: 0, vy: 0 }; officers.push(o); v.cop.off = o;
  if (!offTold) { offTold = 1; toast('👮 警察下车徒步追你了——一直冲刺才甩得掉，走路或停下会被他按住') } }
function dropOfficer(o) { dropPerson(o.g); officers.splice(officers.indexOf(o), 1); if (o.car.cop && o.car.cop.off === o) { o.car.cop.off = null; o.car.cop.ft = 0; o.car.cop.cool = 5 } }
function updOfficers(dt, srch) { let on = 1e9; const foot = P.mode !== 'car'; if (!wanted) offTold = 0; if (wanted < OFFSHOOT.st) offShotTold = 0;
  for (const o of officers.slice()) { const v = o.car, g = o.g; o.out += dt; if (!police.includes(v)) { dropOfficer(o); continue }
    if (o.st === 'down' || o.st === 'dodge') { o.tt -= dt; o.x += o.vx * dt; o.z += o.vz * dt; o.vx *= Math.pow(.15, dt); o.vz *= Math.pow(.15, dt); o.vy -= 20 * dt; o.y = Math.max(0, o.y + o.vy * dt); const q = { x: o.x, z: o.z }; collideCircle(q, .45); if (!inRiver(q.x, q.z)) { o.x = q.x; o.z = q.z }
      g.position.set(o.x, o.gy + .2 + o.y, o.z); if (o.st === 'down') { g.rotation.x = Math.min(Math.PI / 2, g.rotation.x + dt * 8); if (o.tt < .8) g.rotation.x = Math.max(0, o.tt / .8 * Math.PI / 2) } else g.rotation.z = Math.sin(o.tt * 10) * .3;
      if (o.tt <= 0) { o.st = 'run'; o.y = 0; g.rotation.set(0, o.h, 0) } continue }
    const home = !wanted || !foot || (srch && seenT > 4) || o.out > 30 || Math.hypot(o.x - v.x, o.z - v.z) > 70;
    if (home && o.out > 55) { dropOfficer(o); continue }
    const gx = home ? v.x : srch ? seenX : P.x, gz = home ? v.z : srch ? seenZ : P.z, stopR = home ? 1.6 : srch ? 2 : 1.2, dx = gx - o.x, dz = gz - o.z, dd = Math.hypot(dx, dz);
    if (home && dd < 2.4) { dropOfficer(o); continue }
    o.aim = (o.aim || 0) - dt; let sp = 0; if (dd > stopR && !(o.aim > 0 && !home)) { sp = Math.min(OFFICER.sp * (home ? .8 : 1), (dd - stopR) / Math.max(dt, 1e-3)); const q = { x: o.x + dx / dd * sp * dt, z: o.z + dz / dd * sp * dt }; collideCircle(q, .45); if (!inRiver(q.x, q.z)) { o.x = q.x; o.z = q.z } o.h = Math.atan2(dx, dz) } else if (!home) o.h = Math.atan2(P.x - o.x, P.z - o.z);
    const ty = surfaceY(o.x, o.z, o.gy); o.gy = ty >= o.gy ? ty : Math.max(ty, o.gy - .4); o.ph += dt * sp * 1.6;
    g.position.set(o.x, o.gy + .2 + Math.abs(Math.sin(o.ph)) * .1 * (sp > .5), o.z); g.rotation.set(sp > 3 ? .12 : 0, o.h, 0, 'YXZ');
    if (!home && !srch) on = Math.min(on, Math.hypot(P.x - o.x, P.z - o.z));
    if (OFFSHOOT.on && wanted >= OFFSHOOT.st && foot && !home && !srch) { o.gunT = (o.gunT ?? rr(.6, 1.2)) - dt; const pd = Math.hypot(P.x - o.x, P.z - o.z);
      if (o.gunT <= 0 && pd > OFFICER.grab + 1.5 && pd < OFFSHOOT.r && canSee(o, P)) { o.gunT = rr(OFFSHOOT.cd[0], OFFSHOOT.cd[1]); o.aim = OFFSHOOT.aim; o.h = Math.atan2(P.x - o.x, P.z - o.z); g.rotation.set(0, o.h, 0, 'YXZ'); const hx = Math.cos(o.h) * -.3, hz = Math.sin(o.h) * .3;
        tracer(new THREE.Vector3(o.x + hx + Math.sin(o.h) * .4, o.gy + 1.35, o.z + hz + Math.cos(o.h) * .4), new THREE.Vector3(P.x + rr(-1, 1), (P.y || 0) + 1.2, P.z + rr(-1, 1)), 0xff9a7a); AU.hiss(.06, 1100, .16); o.shots = (o.shots || 0) + 1;
        if (!offShotTold) { offShotTold = 1; toast('🔫 徒步的警察开枪了——边跑边躲进楼群，别站着不动') } if (rnd() < (footSp > 5 ? OFFSHOOT.pRun : OFFSHOOT.pStand)) { o.hits = (o.hits || 0) + 1; hurt(OFFSHOOT.dmg) } } }
    if (OFFICER.yield) for (const c of traffic.cars) { if (Math.abs(c.speed) < 4) continue; const ex = o.x - c.x, ez = o.z - c.z; if (ex > 9 || ex < -9 || ez > 9 || ez < -9) continue; const d = Math.hypot(ex, ez) || .01, [fx, fz] = c.fwd;
      if (d < 2.2 && Math.abs(c.speed) > 5) { o.st = 'down'; o.tt = 3.5; o.vx = c.vx * .6 + ex / d * 4; o.vz = c.vz * .6 + ez / d * 4; o.vy = 6; o.y = 0; break }
      if (d < 9 && ex * fx + ez * fz > 0 && Math.abs(ex * fz - ez * fx) < 2.5 && !(c.ai && c.ai.yp && Math.abs(c.speed) < 7)) { const sd = (ex * fz - ez * fx) >= 0 ? 1 : -1; o.st = 'dodge'; o.tt = .6; o.vx = fz * sd * 7; o.vz = -fx * sd * 7; o.vy = 4; o.y = 0; break } }
    if (!foot) { const c = P.car; if (Math.abs(c.speed) > 5 && Math.hypot(c.x - o.x, c.z - o.z) < 1.9) { const ux = (o.x - c.x) || .01, uz = o.z - c.z, ul = Math.hypot(ux, uz); o.st = 'down'; o.tt = 4; o.vx = c.vx * .6 + ux / ul * 4; o.vz = c.vz * .6 + uz / ul * 4; o.vy = 6; o.y = 0; addHeat(.8); AU.crash(8); toast('撞倒了警察！通缉更高了') } } }
  return on }
function updPolice(dt) {
  const tgt = P.mode === 'car' ? P.car : P; const want = wanted ? Math.min(6, wanted + 1) : 0;
  if (police.length < want && Math.random() < dt * .7) spawnPolice();
  losT -= dt; if (losT <= 0) { losT = .2; if (wanted && (heli.g.visible || police.some(v => !v.broken && canSee(v, tgt)) || officers.some(o => o.st === 'run' && canSee(o, tgt)))) { seenX = tgt.x; seenZ = tgt.z; seenT = 0 } } seenT += dt; const srch = searching();
  if (srch && !srchTold) { srchTold = 1; toast('👀 警察跟丢了你，正在最后目击点附近搜索——躲开它们的视线') } if (!wanted || !srch) srchTold = 0;
  let near = 1e9;
  for (const v of police.slice()) { const dx = tgt.x - v.x, dz = tgt.z - v.z, d = Math.hypot(dx, dz); if (v.block) { near = Math.min(near, d); v.block -= dt; const sr = v.mesh.userData.siren; if (sr) { const f = Math.floor(time * 8) % 2; sr[0].visible = !!f; sr[1].visible = !f } if (v.block <= 0 || d > 350 || !wanted) { v.remove(scene); police.splice(police.indexOf(v), 1) } continue } if (v.broken) { v.speed *= .9; v.vx *= .9; v.vz *= .9; v.place(); if (d > 420) { v.remove(scene); police.splice(police.indexOf(v), 1) } continue } near = Math.min(near, d);
    if (v.cop.off) { v.drive(dt, { gas: 0, brake: 1, steer: 0 }, true); v.place(); const sr = v.mesh.userData.siren; if (sr) { const f = Math.floor(time * 8) % 2; sr[0].visible = !!f; sr[1].visible = !f } if (d > 420) { v.remove(scene); police.splice(police.indexOf(v), 1) } continue }
    if (!wanted) { v.cop.t += dt; v.speed *= .95; if (v.cop.t > 6 || d > 300) { v.remove(scene); police.splice(police.indexOf(v), 1); continue } v.drive(dt, { gas: 0, brake: 1, steer: 0 }, true); v.place(); continue }
    let gx = tgt.x, gz = tgt.z; if (srch) { const c = v.cop; if (c.sx === undefined || Math.hypot(c.sx - v.x, c.sz - v.z) < 15) { const a = rnd() * 6.283, r = c.sx === undefined ? rr(0, 25) : rr(20, 75); c.sx = seenX + Math.sin(a) * r; c.sz = seenZ + Math.cos(a) * r } gx = c.sx; gz = c.sz } else v.cop.sx = undefined;
    const rp = copRoute(v, gx, gz, dt); if (rp) { gx = rp.x; gz = rp.z }
    const ang = Math.atan2(gx - v.x, gz - v.z); let dh = ((ang - v.h + Math.PI * 3) % (Math.PI * 2)) - Math.PI; const steer = clamp(-dh * 2.2, -1, 1);
    const close = d < 14; const turn = rp && Math.abs(dh) > .55 && v.speed > 13; const inp = { gas: srch ? (v.speed > 13 ? 0 : .75) : close && Math.abs(tgt.speed || 0) < 4 ? .2 : turn ? 0 : 1, brake: (Math.abs(dh) > 2 && v.speed > 10) || turn ? 1 : 0, steer, hand: Math.abs(dh) > 1.2 && v.speed > 15 ? 1 : 0 };
    // v192: foot chase. On foot tgt.speed is undefined, so a cop crawled at gas .2 inside 14 m and a sprinting player simply ran
    // away from it (the car hung back at ~14-20 m). Now the cop paces the runner: target speed = the player's real speed away
    // from the car + (gap - FOOTCHASE.gap) * k, so it sits ~FOOTCHASE.gap m behind a runner (sprinting still keeps you free,
    // stopping/walking: it closes to FOOTCHASE.stop m, so you are busted within ~3 s) and brakes to a stop before reaching him (no cop drives through the player).
    const fc = !srch && P.mode !== 'car' && FOOTCHASE.on && d < FOOTCHASE.r && d > .1;
    if (fc) { const vp = (footVX * dx + footVZ * dz) / d, gap = footSp < 3 ? FOOTCHASE.stop : FOOTCHASE.gap, want = d < gap - 1 ? 0 : clamp(vp + (d - gap) * FOOTCHASE.k, d > gap + .5 ? 1.5 : 0, 24), sp = v.speed;
      if (Math.abs(dh) > 1.6) { inp.gas = sp > 4 ? 0 : .4; inp.brake = sp > 4 ? 1 : 0 } else if (sp < want - .5) { inp.gas = clamp((want - sp) * .35, .2, 1); inp.brake = 0 } else if (sp > want + 1.2) { inp.gas = 0; inp.brake = 1 } else { inp.gas = .12; inp.brake = 0 } inp.hand = 0 }
    if (OFFICER.on) { const c = v.cop; c.cool = (c.cool || 0) - dt; if (!srch && P.mode !== 'car' && d < OFFICER.r) { c.ft = v.speed < 2.5 && d > 7 ? (c.ft || 0) + dt : Math.max(0, (c.ft || 0) - dt * .5); if (c.ft > OFFICER.trig && c.cool <= 0 && officers.length < OFFICER.max) spawnOfficer(v) } else c.ft = 0 }
    if (!fc && !srch && d < 25 && d > .1 && Math.abs(tgt.speed || 0) < 6) { const cl = ((v.vx - (tgt.vx || 0)) * dx + (v.vz - (tgt.vz || 0)) * dz) / d; if (cl > Math.max(1.5, (d - 6) * .8)) { inp.gas = 0; inp.brake = 1; inp.hand = 0 } }
    const imp = v.drive(dt, inp, onRoad(v.x, v.z)); if (imp > 5 || (v.speed < 1 && inp.gas)) { v.stuck = (v.stuck || 0) + dt; if (v.stuck > 1.5) { v.h += Math.PI * .6; v.stuck = 0 } } v.place();
    const sr = v.mesh.userData.siren; if (sr) { const f = Math.floor(time * 8) % 2; sr[0].visible = !!f; sr[1].visible = !f }
    if (d > 420) { v.remove(scene); police.splice(police.indexOf(v), 1) } }
  // v169: on foot tgt.speed is undefined (→ 0), so a player sprinting away counted as "stopped" and got busted by any cop car within 9 m.
  // Use the player's real ground speed on foot (smoothed displacement, so running into a wall still counts as stopped); walking (<5 m/s) still gets you arrested.
  { const fx = P.mode === 'car' ? null : P; if (fx && footLX !== null && dt > 0) { const ix = (P.x - footLX) / dt, iz = (P.z - footLZ) / dt, v = Math.hypot(ix, iz), k = Math.min(1, dt * 5), tp = v > 30; footSp += ((tp ? 0 : v) - footSp) * k; footVX += ((tp ? 0 : ix) - footVX) * k; footVZ += ((tp ? 0 : iz) - footVZ) * k } else footSp = footVX = footVZ = 0; footLX = fx ? P.x : null; footLZ = fx ? P.z : null }
  { const od = updOfficers(dt, srch); if (od < OFFICER.grab) near = Math.min(near, od) }
  if (wanted) { const spd = P.mode === 'car' ? Math.abs(tgt.speed || 0) : footSp, lim = P.mode === 'car' ? 3 : 5; if (near < 9 && spd < lim) { bustT += dt; if (bustT > 2.5) busted() } else bustT = Math.max(0, bustT - dt);
    if (srch) { lostT += dt; if (lostT > 6 + wanted * 3) { wanted--; heat = wanted; lostT = 0; if (!wanted) big('甩掉了！', '通缉解除', '#86efac'); else toast('通缉降低') } } else lostT = 0 }
  return police.length > 0 && wanted > 0 }
// 擦身而过：高速贴近车流而不碰撞 → 小额奖金，4 秒内连续可叠加连击（最多 x5）
let nmCombo = 0, nmT = -99;
function updNearMiss(c) { const sp = Math.abs(c.speed); for (const o of traffic.cars) { const d = Math.hypot(o.x - c.x, o.z - c.z), mn = (o.r + c.r) * .75; if (d < mn) { o._nm = 2; continue } if (o._nm === 2) { if (d > mn + 8) o._nm = 0; continue } if (!o._nm) { if (d < mn + 1.8 && sp > 16 && !o.knock) o._nm = 1 } else if (d > mn + 6) { o._nm = 0; if (d > 40) continue; if (clock.t - nmT < 4) nmCombo = Math.min(5, nmCombo + 1); else nmCombo = 1; nmT = clock.t; const pay = 10 * nmCombo; money(pay, nmCombo > 1 ? '擦身而过 x' + nmCombo : '擦身而过'); AU.tone(700 + nmCombo * 120, .08, 'triangle', .08); SV.stats.nm = (SV.stats.nm || 0) + 1 } } }
function busted() { const fine = Math.min(SV.money, 150 + wanted * 200); money(-fine, '罚款'); SV.stats.busted++; buzz([60, 60, 60, 60, 120], 1); wanted = 0; heat = 0; bustT = 0; big('被逮捕', `罚款 $${fine}`, '#f87171'); if (mission) failMission('被警察拦下了'); if (story.active) story.abort('被警察逮捕了'); save() }

// ---------- 任务 ----------
const LMP = (n, lat, lon) => ({ n, ...LL(lat, lon) });
const LANDMARKS = [
  LMP('市政厅 City Hall', -27.46870, 153.02345), LMP('故事桥 Story Bridge', -27.46330, 153.03560), LMP('布里斯班摩天轮', -27.47490, 153.02040), LMP('南岸人造海滩', -27.47830, 153.02180),
  LMP('老风车塔 Windmill', -27.46560, 153.02170), LMP('加巴体育场 The Gabba', -27.48520, 153.03770), LMP('袋鼠角悬崖', -27.47900, 153.03380), LMP('福地谷 唐人街', -27.45730, 153.03360),
  LMP('植物园 Botanic Gardens', -27.47400, 153.03020), LMP('新农场公园', -27.46900, 153.04900), LMP('西区 Boundary St', -27.48150, 153.01020), LMP('米尔顿 XXXX 啤酒厂', -27.46860, 153.00600),
  LMP('罗马街车站 Roma St', -27.46590, 153.01870), LMP('霍华德史密斯码头', -27.46420, 153.03580), LMP('皇后街步行街 Queen St Mall', -27.46980, 153.02510), LMP('南岸 Grey St', -27.47700, 153.01980)];
const SN = (lat, lon) => { const p = LL(lat, lon); const n = nearestNode(p.x, p.z); return { x: n.x, z: n.z } };
for (const l of LANDMARKS) { const n = nearestNode(l.x, l.z); if (Math.hypot(n.x - l.x, n.z - l.z) > 25) { l.x = n.x; l.z = n.z } }
// 落客/送达点要在路上：地标点离最近可行车道路中心线 >6 m（南岸人造海滩 12.6 m、故事桥 8.6 m）时吸到那条路上，否则停在对面车道也不算到达（判定半径 12 m）
for (const l of LANDMARKS) { let bd = 1e9, bx = 0, bz = 0; for (const e of edges) { if (!e.car) continue; const A = nodes[e.a], B = nodes[e.b], dx = B.x - A.x, dz = B.z - A.z, t = Math.max(0, Math.min(1, ((l.x - A.x) * dx + (l.z - A.z) * dz) / (dx * dx + dz * dz || 1))), x = A.x + dx * t, z = A.z + dz * t, d = Math.hypot(x - l.x, z - l.z); if (d < bd) { bd = d; bx = x; bz = z } } if (bd > 6 && bd < 40) { l.x = bx; l.z = bz } }
const JP = (o, lat, lon) => Object.assign(o, SN(lat, lon));
const JOBS = [
  JP({ id: 'taxi', n: '出租车生意', ic: '🚕', d: '接 5 位乘客，送到他们要去的地标。越快车费越高。' }, -27.46640, 153.01900),
  JP({ id: 'deliv', n: '外卖骑手', ic: '🍔', d: '6 单外卖：先去真实餐馆取餐，再送到顾客手里。超时、撞车洒餐都会扣钱。' }, -27.45800, 153.03450),
  JP({ id: 'race1', n: '河岸环线赛', ic: '🏁', d: '绕着布里斯班河跑一圈：南岸 → 维多利亚桥 → CBD → 故事桥 → 袋鼠角 → 回到南岸。' }, -27.47700, 153.01980),
  JP({ id: 'race2', n: '春山爬坡', ic: '⛰️', d: '从 CBD 冲上春山的老风车塔，弯道又多又急！' }, -27.46790, 153.02750),
  JP({ id: 'race3', n: '谷区夜驰', ic: '🌃', d: '在福地谷和新农场之间的真实街道冲刺。' }, -27.45620, 153.03630),
  JP({ id: 'garage', n: '车行 & 喷漆', ic: '🔧', d: '买车、换车、喷漆、修车。' }, -27.46980, 153.00640),
  JP({ id: 'gun', n: '枪械店', ic: '🔫', d: '买枪、补子弹：手枪、冲锋枪、霰弹枪、步枪。' }, -27.45900, 153.03250),
  JP({ id: 'steal', n: '车辆回收订单', ic: '🗝️', d: '找到指定豪车（停在路边或抢来），开到码头仓库交货。' }, -27.46500, 153.03420),
  JP({ id: 'story', n: '剧情任务', ic: '📖', d: '跟着车队老王，从出租车司机一路卷进布里斯班的大事件（15 个任务）。' }, -27.46780, 153.02470)];
const RP = a => a.map(([la, lo]) => { const p = SN(la, lo); return [p.x, p.z] });
const RACES = { race1: { pts: RP([[-27.4770, 153.0198], [-27.4738, 153.0183], [-27.4710, 153.0210], [-27.4680, 153.0275], [-27.4650, 153.0320], [-27.4610, 153.0356], [-27.4680, 153.0365], [-27.4760, 153.0350], [-27.4800, 153.0305], [-27.4790, 153.0230], [-27.4770, 153.0198]]), medal: [150, 180, 220] },
  race2: { pts: RP([[-27.4679, 153.0275], [-27.4660, 153.0255], [-27.4640, 153.0235], [-27.4630, 153.0210], [-27.4652, 153.0218]]), medal: [40, 50, 65] },
  race3: { pts: RP([[-27.4562, 153.0363], [-27.4590, 153.0390], [-27.4630, 153.0420], [-27.4660, 153.0460], [-27.4630, 153.0480], [-27.4590, 153.0440], [-27.4562, 153.0363]]), medal: [70, 85, 105] } };
const KOALAS = []; { const PE = pedEdges().filter(e => Math.hypot(nodes[e.a].x, nodes[e.a].z) < 2200); for (let i = 0; i < 20; i++) { const e = pick(PE); const [x, z] = lanePos(nodes[e.a], nodes[e.b], rr(.2, .8), sideOff(nodes[e.a], nodes[e.b])); KOALAS.push({ i, x, z }) } }
const kMeshes = KOALAS.map(k => { if (SV.koala.includes(k.i)) return null; const g = new THREE.Group(); const fur = new THREE.MeshLambertMaterial({ color: 0x9a9a9a }); const b = new THREE.Mesh(new THREE.SphereGeometry(.8, 8, 6), fur); b.position.y = .9; const h = new THREE.Mesh(new THREE.SphereGeometry(.6, 8, 6), fur); h.position.y = 1.9; const e1 = new THREE.Mesh(new THREE.SphereGeometry(.35, 6, 4), fur); e1.position.set(-.5, 2.3, 0); const e2 = e1.clone(); e2.position.x = .5; const nose = new THREE.Mesh(new THREE.SphereGeometry(.2, 6, 4), new THREE.MeshLambertMaterial({ color: 0x222222 })); nose.position.set(0, 1.85, .55); g.add(b, h, e1, e2, nose); const glow = new THREE.Mesh(new THREE.RingGeometry(1.4, 1.8, 20), new THREE.MeshBasicMaterial({ color: 0x86efac, transparent: true, opacity: .7, side: THREE.DoubleSide })); glow.rotation.x = -Math.PI / 2; glow.position.y = .1; g.add(glow); g.position.set(k.x, ground(k.x, k.z), k.z); scene.add(g); return g });
// 任务标记
const markerMat = c => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: .45, depthWrite: false });
const jobMarkers = JOBS.map(j => { const m = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, 8, 20, 1, true), markerMat(j.id === 'garage' ? 0x60a5fa : j.id === 'gun' ? 0xf87171 : j.id === 'steal' ? 0x34d399 : j.id.startsWith('race') ? 0xf472b6 : 0xfde047)); m.position.set(j.x, ground(j.x, j.z) + 4, j.z); scene.add(m); return m });
const goal = new THREE.Mesh(new THREE.CylinderGeometry(4, 4, 30, 20, 1, true), markerMat(0x34d399)); goal.visible = false; scene.add(goal);
const ringM = new THREE.Mesh(new THREE.TorusGeometry(7, .6, 6, 24), new THREE.MeshBasicMaterial({ color: 0xf472b6 })); ringM.visible = false; scene.add(ringM);


// ---------- 剧情任务接口 ----------
const LMK = { '市政厅': [-27.46870, 153.02345], '故事桥': [-27.46330, 153.03560], '摩天轮': [-27.47490, 153.02040], '南岸海滩': [-27.47830, 153.02180], '库特山观景台': [-27.46560, 153.02170], '春山老风车塔': [-27.46560, 153.02170], '加巴体育场': [-27.48520, 153.03770], '袋鼠角悬崖': [-27.47900, 153.03380], '福地谷': [-27.45730, 153.03360], '植物园': [-27.47400, 153.03020], '新农场公园': [-27.46900, 153.04900], '西区': [-27.48150, 153.01020], '米尔顿': [-27.46860, 153.00600], '码头': [-27.46420, 153.03580] };
function landmarkPos(name) { const p = LMK[name] || [-27.4698, 153.0251]; return SN(p[0], p[1]) }
const npcs = [];
// 被堵的车会按喇叭：只放离玩家 45 m 内的，按距离衰减，全局 1.2 s 最多一声
let hornCD = 0; function trafficHorns(dt) { hornCD -= dt; for (const v of traffic.cars) { if (!v.honked) continue; v.honked = 0; const d = Math.hypot(v.x - P.x, v.z - P.z); if (d > 45 || hornCD > 0) continue; hornCD = 1.2; if (!AU.play('horn', .55 * (1 - d / 45) + .05, .82 + Math.random() * .3)) AU.tone(330 + Math.random() * 90, .3, 'square', .06 * (1 - d / 45)) } }
function routePts(pts) { const out = []; for (let k = 0; k < pts.length - 1; k++) { const path = findPath(nearestNode(pts[k].x, pts[k].z), nearestNode(pts[k + 1].x, pts[k + 1].z)); for (const n of path) if (!out.length || out[out.length - 1] !== n) out.push(n) } return out }
function spawnNPCCar(o) { const pts = routePts(o.route); const v = new Vehicle(scene, o.away ? 'sport' : 'ute', 0x111111, pts[0] ? pts[0].x : o.x, pts[0] ? pts[0].z : o.z, pts[1] ? Math.atan2(pts[1].x - pts[0].x, pts[1].z - pts[0].z) : 0); if (pts[0]) { v.y = pts[0].y || 0; v.place() } const npc = { v, pts, i: 1, sp: o.speed, done: false, get x() { return v.x }, get z() { return v.z }, remove() { v.remove(scene); npcs.splice(npcs.indexOf(npc), 1) }, loop() { npc.pts = routePts([{ x: v.x, z: v.z }, ...o.route.slice(1).reverse(), o.route[0]]); npc.i = 1; npc.done = false } }; const tag = new THREE.Mesh(new THREE.ConeGeometry(1.2, 2.4, 4), new THREE.MeshBasicMaterial({ color: 0xff3344 })); tag.rotation.x = Math.PI; tag.position.y = 5; v.mesh.add(tag); npcs.push(npc); return npc }
function updNPCs(dt) { for (const n of npcs) { const v = n.v; if (n.done) { v.speed *= .9; continue } const t = n.pts[n.i]; if (!t) { n.done = true; continue } const dx = t.x - v.x, dz = t.z - v.z, d = Math.hypot(dx, dz); if (d < 6) { n.i++; continue } const want = Math.atan2(dx, dz); let dh = ((want - v.h + Math.PI * 3) % (Math.PI * 2)) - Math.PI; v.h += clamp(dh, -2.5 * dt, 2.5 * dt); const sp = n.sp * (Math.abs(dh) > .6 ? .55 : 1); v.speed += (sp - v.speed) * Math.min(1, dt * 1.5); const [fx, fz] = v.fwd; v.vx = fx * v.speed; v.vz = fz * v.speed; v.x += v.vx * dt; v.z += v.vz * dt; v.collide(); v.place() } }
const GAPI = { player: () => { const c = P.mode === 'car' ? P.car : P; return { x: c.x, z: c.z, speed: P.mode === 'car' ? P.car.speed : P.sp, inCar: P.mode === 'car' } }, setMarker: (x, z, label, noRoute) => { if (noRoute) { goal.visible = true; goal.position.set(x, ground(x, z) + 15, z); waypoint = { x, z, label }; if (routeT <= 0) { route = findRoute(x, z); routeT = 1.5 } } else setGoal(x, z, label) }, clearMarker: () => clearGoal(), dialog: (lines, done) => openDialog(lines, done), dialogClose: () => $('dlg').classList.add('hide'), toast: t => toast(t), big: (a, b) => big(a, b), money: (d, w) => money(d, w), spawnNPCCar, addWanted: n => { heat = Math.max(heat, n + .01); addHeat(0) }, wanted: () => wanted, landmark: landmarkPos, save: (k, v) => { SV.ext = SV.ext || {}; SV.ext[k] = v; save() }, load: (k, d) => (SV.ext && SV.ext[k]) ?? d };
const story = new StoryRunner(GAPI);
function openDialog(lines, done) { const el = $('dlg'); let i = 0; const show = () => { const [who, text] = lines[i]; el.innerHTML = `<b>${who}</b><p>${text}</p><small>点击继续 ▶</small>`; AU.tone(600, .05, 'triangle', .05) }; el.classList.remove('hide'); show(); el.onpointerdown = e => { e.preventDefault(); e.stopPropagation(); i++; if (i >= lines.length) { el.classList.add('hide'); el.onpointerdown = null; done && done() } else show() } }

// ---------- 路人交互 ----------
const NAMES = ['Mia', 'Jack', 'Chloe', 'Liam', 'Ava', 'Noah', 'Zoe', 'Ethan', '阿杰', '小雨', 'Priya', 'Tom', 'Sione', 'Kenji', 'Grace', 'Ollie'];
const CHAT = [
  '今天又是 32 度，布里斯班的夏天就是这样，下午还会来一场雷阵雨。', '周末去南岸的人工沙滩吗？免费的，还能看河景。', '袋鼠角的悬崖晚上灯一亮特别好看，攀岩的人可多了。',
  '故事桥晚上会变色，节日的时候是彩虹的。', '千万别在 Queen St 步行街开车，那是给人走的。', '福地谷周末晚上很热闹，酒吧排队排到街角。',
  'City Cat 渡轮坐一趟就能把整条河看个遍。', '听说有人在城里找到了好几只考拉，真的假的？', '上次我在 Riverside 闯了个红灯，罚了好几百。', '西区的 Boundary St 有一家早餐店，班尼迪克蛋绝了。'];
const ERR = [['我把这个包落在朋友那儿了，能帮我送去 {L} 吗？', 60], ['我的狗粮要送到 {L} 的店里，帮个忙？', 50], ['能帮我把这份文件送到 {L} 吗？老板等着呢。', 80], ['我外婆在 {L} 等我的花，我腿扭了走不动…', 70]];
let talkP = null, errand = null;
const tb = document.createElement('button'); tb.id = 'bTalk'; tb.className = 'cb'; tb.textContent = '💬'; tb.style.cssText = 'width:58px;height:58px;right:max(96px,calc(var(--sr) + 80px));bottom:max(150px,calc(var(--sb) + 138px));font-size:24px;border-color:#fde047;display:none'; document.getElementById('app').appendChild(tb);
function nearPed() { let b = null, bd = 3.8; for (const p of peds.list) { if (p.st !== 'walk' && p.st !== 'talk') continue; const d = Math.hypot(p.x - P.x, p.z - P.z); if (d < bd) { bd = d; b = p } } return b }
function endTalk() { if (talkP) { talkP.st = 'walk'; talkP = null } }
tap('bTalk', () => { const p = nearPed(); if (!p) return; talkP = p; p.st = 'talk'; p.h = Math.atan2(P.x - p.x, P.z - p.z); P.h = Math.atan2(p.x - P.x, p.z - P.z); p.nm = p.nm || pick(NAMES); const who = p.nm;
  if (p.done) { openDialog([[who, pick(['又见面啦！', '谢谢你上次帮忙！', '今天也要开心哦。'])]], endTalk); return }
  const r = rnd();
  if (r < .35 && !errand && !mission) { const L = pick(LANDMARKS.filter(l => Math.hypot(l.x - P.x, l.z - P.z) > 150)); const [t, pay] = pick(ERR); const txt = t.replace('{L}', L.n);
    openDialog([[who, txt], ['你', '没问题，交给我。'], [who, `太好了！送到以后给你 $${pay + 40}。地图上已经标好了。`]], () => { errand = { L, pay: pay + 40, who }; setGoal(L.x, L.z, '送给' + who + '的东西'); p.done = 1; endTalk(); toast('📦 跑腿任务：送到 ' + L.n) }); return }
  if (r < .55) { const L = pick(LANDMARKS); openDialog([[who, `你在找路吗？${L.n} 往这边走。`], [who, '我帮你在地图上标出来了。']], () => { setGoal(L.x, L.z, L.n); endTalk() }); return }
  if (r < .68) { openDialog([[who, '嘿，能帮我和朋友拍张照吗？'], ['你', '（咔嚓）'], [who, '拍得真好！这个给你，买杯咖啡。']], () => { money(20, '帮路人拍照'); p.done = 1; endTalk() }); return }
  if (r < .78) { const k = KOALAS.find(k => !SV.koala.includes(k.i) && !SV.seen.includes('k' + k.i)); if (k) { openDialog([[who, '跟你说个秘密……'], [who, '我在附近见过一只考拉，我给你在地图上画个圈。']], () => { SV.seen.push('k' + k.i); save(); toast('🐨 新的考拉位置已标在大地图上'); endTalk() }); return } }
  openDialog([[who, pick(CHAT)], ['你', pick(['真的吗？', '哈哈，记住了。', '谢谢提醒！', '有意思。'])]], endTalk) });
function updTalk() { const p = P.mode === 'foot' ? nearPed() : null; tb.style.display = p && !talkP ? 'flex' : 'none';
  if (errand) { const c = P.mode === 'car' ? P.car : P; if (Math.hypot(errand.L.x - c.x, errand.L.z - c.z) < 12) { money(errand.pay, '跑腿完成'); big('📦 送达', errand.who + ' 的东西送到了'); clearGoal(); errand = null; SV.errands = (SV.errands || 0) + 1; save() } } }
function openStory() { const o = $('panel'); o.classList.remove('hide'); o.scrollTop = 0; const pr = story.progress(); o.innerHTML = `<div class="ph"><b>📖 剧情任务</b><span>已完成 ${pr.done.length}/${MISSIONS.length}</span><button id="gX">关闭</button></div><div class="grid">${MISSIONS.map(m => { const lock = m.id > pr.unlocked; const done = pr.done.includes(m.id); return `<div class="card ${done ? 'sel' : ''}"><b>${done ? '✅ ' : lock ? '🔒 ' : ''}第${m.chapter}章 · ${m.title}</b><small>${lock ? '完成上一个任务解锁' : m.desc}</small>${lock ? '' : `<button data-m="${m.id}">${done ? '重玩' : '开始'}</button>`}</div>` }).join('')}</div>`; $('gX').onclick = () => o.classList.add('hide'); o.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { o.classList.add('hide'); if (mission) failMission('换成剧情任务'); story.start(+b.dataset.m) }) }

function setGoal(x, z, label) { goal.visible = true; goal.position.set(x, ground(x, z) + 15, z); waypoint = { x, z, label }; route = findRoute(x, z) }
function clearGoal() { goal.visible = false; ringM.visible = false; waypoint = null; route = [] }
function startJob(j) {
  if (j.id === 'garage') { openGarage(); return } if (j.id === 'gun') { openGunShop(); return } if (j.id === 'steal') { startSteal(); return }
  if (j.id === 'story') { openStory(); return } if (j.id === 'ems') { startEMS(); return } if (j.id === 'cop') { startCop(); return }
  if (P.mode !== 'car') { toast('先上车再接任务'); return }
  if (j.id === 'taxi') { mission = { id: 'taxi', n: 0, total: 5, stage: 'pick', earn: 0 }; nextFare(); big('出租车生意', '接 5 位乘客') }
  else if (j.id === 'deliv') { mission = { id: 'deliv', n: 0, total: 6, earn: 0 }; nextDeliv(); big('外卖骑手', '6 单 · 先取餐再送达') }
  else { const R = RACES[j.id]; const c = P.car, p0 = R.pts[0], p1 = R.pts[1]; c.x = p0[0]; c.z = p0[1]; c.h = Math.atan2(p1[0] - p0[0], p1[1] - p0[1]); c.vx = c.vz = 0; camYaw = c.h; mission = { id: j.id, n: j.n, i: 1, t: 0, R, count: 3 }; big('3', j.n, '#f472b6'); AU.tone(440, .2, 'square', .15); P.car.vx = P.car.vz = 0; P.car.speed = 0; showRing() } }
function nextFare() { const pk = pick(pedEdges().filter(e => Math.hypot(nodes[e.a].x - P.car.x, nodes[e.a].z - P.car.z) < 300 && Math.hypot(nodes[e.a].x - P.car.x, nodes[e.a].z - P.car.z) > 60)) || pedEdges()[0]; const [qx, qz] = lanePos(nodes[pk.a], nodes[pk.b], .5, sideOff(nodes[pk.a], nodes[pk.b])); mission.stage = 'pick'; mission.px = qx; mission.pz = qz; mission.ped = makePerson(); mission.ped.position.set(mission.px, 0, mission.pz); scene.add(mission.ped); setGoal(mission.px, mission.pz, '乘客'); toast(`🚕 第 ${mission.n + 1}/${mission.total} 位乘客在等你`) }
// 外卖：先去真实餐馆（OSM 的 restaurant/cafe/fast_food）取餐，再送到站在人行道上的顾客手里
let FOOD = null; const FOOD_IC = { restaurant: '🍜', cafe: '☕', fast_food: '🍔' };
// 取餐点不能落在楼里（有几家店最近的路口是伸进楼栋栅格里的小支路尽头）：改取 35 m 内最近的、不在楼里的车道节点
function freeNodeNear(x, z, R) { let b = null, bd = R * R; for (const n of nodes) { if (!n.out.length || n.oob || n.y > .5) continue; const d = (n.x - x) ** 2 + (n.z - z) ** 2; if (d < bd && !inBuilding(n.x, n.z)) { bd = d; b = n } } return b }
function foodShops() { if (FOOD) return FOOD; FOOD = []; for (const [n, k, x, z] of BNE.pois) { if (!FOOD_IC[k] || !n) continue; let nd = nearestNode(x, z); if (nd && inBuilding(nd.x, nd.z)) nd = freeNodeNear(x, z, 35); if (!nd || nd.oob || nd.y > .5 || Math.hypot(nd.x - x, nd.z - z) > 35) continue; FOOD.push({ n, k, x: nd.x, z: nd.z }) } return FOOD }
function nextDeliv() { const m = mission, c = P.mode === 'car' ? P.car : P, F = foodShops(), D = s => Math.hypot(s.x - c.x, s.z - c.z); const near = F.filter(s => D(s) > 60 && D(s) < 420); const shop = near.length ? pick(near) : F.reduce((a, b) => D(a) < D(b) ? a : b);
  m.stage = 'shop'; m.shop = shop; m.left = 0; m.food = 100; m.hitT = -9; setGoal(shop.x, shop.z, FOOD_IC[shop.k] + ' ' + shop.n); toast(`🍔 第 ${m.n + 1}/${m.total} 单：去「${shop.n}」取餐`) }
function delivPickup() { const m = mission, s = m.shop, Ds = e => Math.hypot(nodes[e.a].x - s.x, nodes[e.a].z - s.z); const pe = pedEdges().filter(e => !nodes[e.a].oob && !nodes[e.b].oob), cand = pe.filter(e => Ds(e) > 200 && Ds(e) < 650); const pk = pick(cand.length ? cand : pe); const [qx, qz] = pedSpot(nodes[pk.a], nodes[pk.b], .5, 1);
  const L = Math.hypot(qx - s.x, qz - s.z); m.stage = 'drop'; m.px = qx; m.pz = qz; m.leg = L; m.left = 22 + L / 11; m.street = pk.name || streetAt(qx, qz) || ''; m.ped = makePerson(); m.ped.rotation.y = Math.atan2(nodes[pk.a].x - qx, nodes[pk.a].z - qz) + Math.PI / 2; m.ped.position.set(qx, ground(qx, qz), qz); scene.add(m.ped); setGoal(qx, qz, '🙋 顾客' + (m.street ? ' · ' + m.street : '')); toast(`取到餐了！送到${m.street ? ' ' + m.street + ' 的' : ''}顾客手里 · ${m.left.toFixed(0)} 秒`); AU.tone(660, .1, 'triangle', .1) }
const DELIV_HIT = ['🥡 汤洒出来了…', '🥡 奶茶翻了！', '🥡 披萨滑到盒子一边去了', '🥡 薯条撒了一地'];
function delivHit(imp) { const m = mission; if (!m || m.id !== 'deliv' || m.stage !== 'drop' || P.mode !== 'car' || clock.t - m.hitT < 1) return; m.hitT = clock.t; const lost = Math.min(40, 8 + imp * 1.1); m.food = Math.max(0, m.food - lost); toast(pick(DELIV_HIT) + ' 餐品完好度 ' + Math.round(m.food) + '%') }
function updDeliv(dt, m, c, dGoal) { const slow = Math.abs(c.speed || 0) < 6;
  if (m.stage === 'shop') { if (dGoal < 14 && slow) delivPickup(); return }
  m.left -= dt; if (dGoal < 10 && slow) { const f = m.food / 100, late = m.left <= 0, pay = Math.round((40 + m.leg / 12) * (.4 + .6 * f) * (late ? .6 : 1) + Math.max(0, Math.min(45, m.left)) * 2); dropPerson(m.ped); m.ped = null;
    if (late) toast('顾客：「都凉了…」 超时扣钱'); else if (f >= .95) toast('顾客：「还热乎着，谢谢！」'); else if (f < .5) toast('顾客：「这…是被打劫过吗？」 差评'); money(pay, late ? '超时送达' : '送达+小费'); m.earn += pay; m.n++; SV.deliv++; AU.tone(990, .12, 'triangle', .1);
    if (m.n >= m.total) { big('外卖全部送达', `共赚 $${m.earn}`); mission = null; clearGoal() } else nextDeliv() } }
function showRing() { const m = mission; const p = m.R.pts[m.i]; ringM.visible = true; ringM.position.set(p[0], ground(p[0], p[1]) + 7, p[1]); const q = m.R.pts[Math.max(0, m.i - 1)]; ringM.rotation.y = Math.atan2(p[0] - q[0], p[1] - q[1]); setGoal(p[0], p[1], '检查点 ' + m.i + '/' + (m.R.pts.length - 1)); goal.visible = false }
function failMission(why) { if (!mission) return; if (mission.ped) dropPerson(mission.ped); if (ev && ev.k === 'cop') evEnd(); big('任务失败', why, '#f87171'); mission = null; clearGoal() }
// ---------- 🚑 急救出车（开着救护车停稳即可接单） ----------
const HOSP = [['马特医院', -27.4851, 153.0272], ['圣安德鲁医院', -27.4636, 153.0227]].map(([n, la, lo]) => ({ n, ...SN(la, lo) }));
const EMS_JOB = { id: 'ems', n: '急救出车', ic: '🚑', d: '接伤员送到最近的医院（马特医院 / 圣安德鲁医院）。剩余时间会累积到下一单；载着伤员撞车会让伤势加重、扣时间。' };
let emsNo = null; // 开走不接单后，这辆救护车不再弹提示（下车再上车会重新出现）
const EMS_HIT = ['伤员：「哎哟……慢点……」', '伤员：「呃……好痛……」', '急救员：「稳住！伤员血压在掉！」'];
function startEMS() { if (P.mode !== 'car' || P.car.type !== 'ambulance') { toast('要开着救护车才能出车'); return } mission = { id: 'ems', n: 0, total: 5, earn: 0, left: 0, hitT: -9, away: 0 }; nextPatient(); big('🚑 急救出车', '5 位伤员 · 别让时间耗尽') }
function nextPatient() { const m = mission, c = P.car, D = e => Math.hypot(nodes[e.a].x - c.x, nodes[e.a].z - c.z); const pe = pedEdges().filter(e => !nodes[e.a].oob && !nodes[e.b].oob), cand = pe.filter(e => D(e) > 120 && D(e) < 480); const pk = pick(cand.length ? cand : pe); const [qx, qz] = lanePos(nodes[pk.a], nodes[pk.b], .5, sideOff(nodes[pk.a], nodes[pk.b]));
  m.stage = 'pick'; m.px = qx; m.pz = qz; m.left += 20 + Math.hypot(qx - c.x, qz - c.z) / 9; m.ped = makePerson(); m.ped.rotation.set(-Math.PI / 2, rr(0, 6.28), 0, 'YXZ'); m.ped.position.set(qx, ground(qx, qz) + .18, qz); scene.add(m.ped); setGoal(qx, qz, '🚑 伤员'); toast(`🚑 第 ${m.n + 1}/${m.total} 位伤员等待救援`); AU.tone(880, .12, 'square', .1) }
function emsHit(imp) { const m = mission; if (!m || m.id !== 'ems' || m.stage !== 'drop' || P.mode !== 'car' || clock.t - m.hitT < 1) return; m.hitT = clock.t; const lost = Math.min(8, 2 + imp * .15); m.left -= lost; toast(pick(EMS_HIT) + ` −${lost.toFixed(0)}s`) }
function updEMS(dt, m, c, dGoal) { const inAmb = P.mode === 'car' && P.car.type === 'ambulance';
  if (!inAmb) { m.away += dt; if (!m.warned) { m.warned = 1; toast('🚑 回到救护车上！15 秒内不回去就算失败') } if (m.away > 15) { failMission('离开了救护车'); return } } else { m.away = 0; m.warned = 0 }
  m.left -= dt; if (m.left <= 0) { failMission(m.stage === 'pick' ? '来晚了，伤员被别的车接走了' : '伤员没能撑到医院'); return }
  if (!inAmb) return; const slow = Math.abs(P.car.speed) < 4.5;
  if (m.stage === 'pick' && dGoal < 9 && slow) { dropPerson(m.ped); m.ped = null; const h = HOSP.reduce((a, b) => Math.hypot(a.x - c.x, a.z - c.z) < Math.hypot(b.x - c.x, b.z - c.z) ? a : b); m.dest = h; m.stage = 'drop'; m.left += 10 + Math.hypot(h.x - c.x, h.z - c.z) / 9; setGoal(h.x, h.z, '🏥 ' + h.n); toast(`伤员已上车，送去${h.n}！ +${(10 + Math.hypot(h.x - c.x, h.z - c.z) / 9).toFixed(0)}s`); AU.tone(660, .1, 'triangle', .1); return }
  if (m.stage === 'drop' && dGoal < 14 && slow) { const pay = Math.round(100 + 25 * (m.n + 1) + Math.min(60, m.left) * 3); money(pay, '急救'); m.earn += pay; m.n++; SV.stats.ems = (SV.stats.ems || 0) + 1; AU.tone(990, .15, 'triangle', .12); if (m.n >= m.total) { money(600, '急救全勤奖'); big('🚑 急救班次完成', `5 位伤员全部送达 · 共 $${m.earn + 600}`); mission = null; clearGoal(); save() } else { toast(`🏥 送达${m.dest.n} +$${pay}`); nextPatient() } } }
// ---------- 🚓 治安出勤（开着警车停稳即可接单：追 5 辆在逃嫌犯车，撞停或打坏，v108） ----------
const COP_JOB = { id: 'cop', n: '治安出勤', ic: '🚓', d: '追捕 5 辆在逃嫌犯车（红色标记，小地图红点）：撞停或打坏它。靠近 150 m 内嫌犯会发现你，闯红灯逃跑，一个比一个快；逃跑后跟丢 560 m 以上或超时就失败，离开警车 15 秒也算失败。' };
const COP_CRIMES = ['持械抢劫便利店', '偷车逃逸', '肇事逃逸', '飙车拒检', '入室盗窃', '抢了游客的包'];
function startCop() { if (P.mode !== 'car' || P.car.type !== 'police') { toast('要开着警车才能出勤'); return } if (ev) evEnd(); mission = { id: 'cop', n: 0, total: 5, earn: 0, away: 0, next: 0 }; nextSuspect(); big('🚓 治安出勤', '5 个在逃嫌犯 · 撞停或打坏') }
function nextSuspect() { const m = mission, c = P.car; const v = pick(traffic.cars.filter(o => !o.broken && o.ai && o.type !== 'bus' && Math.hypot(o.x - c.x, o.z - c.z) > 140)) || traffic.spawn(); traffic.respawnNear(v, c); v.pin = 1; v.flee = 0; v.dmgK = 1 - m.n * .08; v.dmg = 0;
  const d = Math.hypot(v.x - c.x, v.z - c.z); ev = { k: 'cop', v, t: 45 + d / 8, fl: 17 + m.n * 2.5, spot: 0 }; /* 嫌犯先照常开车，警车开到 150 m 内才发现、开始逃 */ evMark.material.color.setHex(0xef4444); clearGoal(); toast(`🚓 警情 ${m.n + 1}/${m.total}：${pick(COP_CRIMES)} — 嫌犯车在逃（红色标记）`); AU.tone(740, .12, 'square', .1); setTimeout(() => AU.tone(560, .12, 'square', .1), 160) }
function updCop(dt, m, c) { const inCop = P.mode === 'car' && P.car.type === 'police';
  if (!inCop) { m.away += dt; if (!m.warned) { m.warned = 1; toast('🚓 回到警车上！15 秒内不回去就算失败') } if (m.away > 15) { failMission('擅离警车'); return } } else { m.away = 0; m.warned = 0 }
  if (!ev || ev.k !== 'cop') { m.next -= dt; if (m.next <= 0 && inCop) nextSuspect(); return }
  const v = ev.v; if (v.broken || P.car === v) { const pay = Math.round(150 + 120 * m.n + Math.min(40, ev.t) * 4); money(pay, '治安出勤'); m.earn += pay; m.n++; SV.stats.cop = (SV.stats.cop || 0) + 1; evEnd(); AU.tone(990, .15, 'triangle', .12);
    if (m.n >= m.total) { money(800, '治安全勤奖'); big('🚓 治安出勤完成', `5 个嫌犯全部拿下 · 共 $${m.earn + 800}`); mission = null; save() } else { big('👮 嫌犯拿下', `+$${pay} · 下一条警情马上来`); m.next = 3 } return }
  ev.t -= dt; const d = Math.hypot(v.x - c.x, v.z - c.z); if (!ev.spot && d < 150) { ev.spot = 1; v.flee = ev.fl; toast('🚨 嫌犯发现警车了，开始逃跑！'); AU.tone(880, .1, 'square', .1) } if (!traffic.cars.includes(v)) { failMission('嫌犯逃脱了'); return } if (d > (ev.spot ? 560 : 720)) { failMission('跟丢了嫌犯'); return } if (ev.t <= 0) { failMission('时间到，嫌犯逃脱了'); return } }
const TAXI_HIT = ['乘客：「喂！看路啊！」', '乘客：「我的咖啡全洒了…」', '乘客：「你驾照是买的吧？」', '乘客：「慢点！我还想活着到站」'];
function taxiHit(imp) { const m = mission; if (!m || m.id !== 'taxi' || m.stage !== 'drop' || P.mode !== 'car' || clock.t - m.hitT < 1) return; m.hitT = clock.t; m.sat -= Math.min(45, 10 + imp * 1.2); if (m.sat <= 0) taxiQuit('乘客：「停车！我自己走！」 车费泡汤'); else toast(pick(TAXI_HIT) + ' 满意度 ' + Math.round(m.sat) + '%') }
function taxiQuit(msg) { const m = mission; m.quit = (m.quit || 0) + 1; SV.stats.taxiQuit = (SV.stats.taxiQuit || 0) + 1; AU.tone(220, .25, 'square', .12); if (m.quit >= 3) { toast(msg); failMission('3 位乘客中途下车，被车行停工') ; return } nextFare(); toast(msg) /* 原因提示放在「下一位乘客」之后，免得被立刻盖掉 */ }
function updMission(dt) {
  const m = mission; if (!m || m.id === 'steal') return; const c = P.mode === 'car' ? P.car : P; const dGoal = waypoint ? Math.hypot(waypoint.x - c.x, waypoint.z - c.z) : 1e9;
  if (m.id === 'ems') { updEMS(dt, m, c, dGoal); return } if (m.id === 'cop') { updCop(dt, m, c); return }
  if (m.id === 'taxi') { if (m.stage === 'pick' && dGoal < 9 && P.mode === 'car' && Math.abs(P.car.speed) < 4) { dropPerson(m.ped); m.ped = null; const lm = pick(LANDMARKS.filter(l => Math.hypot(l.x - c.x, l.z - c.z) > 180)); m.dest = lm; m.stage = 'drop'; m.car = P.car; m.away = 0; m.awayW = 0; m.t = 0; m.sat = 100; m.hitT = 0; m.scared = 0; m.fair = 40 + Math.hypot(lm.x - c.x, lm.z - c.z) / 9; setGoal(lm.x, lm.z, lm.n); toast(`乘客：「麻烦去${lm.n}」`); AU.tone(660, .1, 'triangle', .1) ; return }
    if (m.stage === 'drop') { m.t += dt;
      // 乘客坐在接他的那辆车里：下车或换车 10 秒内不回去，乘客自己走掉（以前换一辆快车乘客也"跟着"瞬移，到站照样收钱）
      const inCab = P.mode === 'car' && P.car === m.car; if (!inCab) { m.away += dt; if (!m.awayW) { m.awayW = 1; toast(P.mode === 'car' ? '乘客：「我还在原来那辆车上呢！」 10 秒内回去' : '乘客：「你去哪？」 10 秒内回到车上') } if (m.away > 10 || m.car.broken) { taxiQuit('乘客等不及，自己下车走了 · 车费泡汤'); return } } else if (m.away) { m.away = 0; m.awayW = 0 } if (wanted >= 2) { m.sat -= dt * 4; if (!m.scared) { m.scared = 1; toast('乘客：「警察在追？！我可不想惹麻烦…」') } if (m.sat <= 0) { taxiQuit('乘客：「放我下车！」趁红灯跑了，车费泡汤'); return } } if (dGoal < 12 && inCab && Math.abs(P.car.speed) < 5) { const sat = Math.max(0, m.sat), base = Math.max(20, m.fair * (1.6 - m.t / (m.fair * .9))), pay = Math.round(base * (.35 + .65 * sat / 100) + (sat >= 95 ? 15 : 0)); if (sat >= 95) toast('乘客：「开得真稳！」 +$15 小费'); else if (sat < 50) toast('乘客：「这辈子再也不坐你的车了」 车费打折'); money(pay, '车费'); m.earn += pay; m.n++; SV.taxi++; if (m.n >= m.total) { big('今天收工', `共赚 $${m.earn}`); money(200, '全勤奖'); mission = null; clearGoal() } else nextFare() } } }
  else if (m.id === 'deliv') updDeliv(dt, m, c, dGoal)
  else if (m.R) { if (m.count > 0) { m.count -= dt; const n = Math.ceil(m.count); if (n !== m.cn) { m.cn = n; if (n > 0) { big(String(n), m.n, '#f472b6'); AU.tone(440, .2, 'square', .15) } else { big('GO!', m.n, '#86efac'); AU.tone(880, .4, 'square', .2) } } if (P.mode === 'car') { P.car.vx *= .5; P.car.vz *= .5 } return }
    m.t += dt; const p = m.R.pts[m.i], near = Math.hypot(p[0] - c.x, p[1] - c.z) < 12; if (near && P.mode !== 'car') { if (m.footI !== m.i) { m.footI = m.i; toast('🏁 检查点要开车过，步行不算') } } else if (near) { AU.tone(1000, .15, 'triangle', .15); m.i++; if (m.i >= m.R.pts.length) { const t = m.t, md = m.R.medal; const medal = t < md[0] ? '🥇 金牌' : t < md[1] ? '🥈 银牌' : t < md[2] ? '🥉 铜牌' : '完赛'; const pay = t < md[0] ? 800 : t < md[1] ? 450 : t < md[2] ? 250 : 80; const prev = SV.best[m.id]; if (!prev || t < prev) SV.best[m.id] = +t.toFixed(1); big(medal, `${t.toFixed(1)} 秒${prev && t < prev ? ' · 新纪录！' : ''}`); money(pay, '奖金'); mission = null; clearGoal() } else showRing() } } }

// ---------- 路线（GPS） ----------
function findRoute(x, z) { const c = P.mode === 'car' ? P.car : P; const s = nearestNode(c.x, c.z), t = nearestNode(x, z); const path = findPath(s, t); if (path.length) path.push({ x, z }); return path }
let routeT = 0;

// ---------- 雨 ----------
// 雨丝：底端实、顶端渐隐（RGBA 顶点色），颜色随天光变化，带风斜度，长度随机；近处更密
const RAIN_N = 1400, RAIN_R = 42, RAIN_WX = -.32, RAIN_WZ = -.14; const rg = new THREE.BufferGeometry(); const rp = new Float32Array(RAIN_N * 6), rLen = new Float32Array(RAIN_N), rcol = new Float32Array(RAIN_N * 8); rg.setAttribute('position', new THREE.BufferAttribute(rp, 3)); rg.setAttribute('color', new THREE.BufferAttribute(rcol, 4));
const rainMesh = new THREE.LineSegments(rg, new THREE.LineBasicMaterial({ color: 0xc8d4e0, vertexColors: true, transparent: true, opacity: .55, depthWrite: false, fog: true })); rainMesh.frustumCulled = false; scene.add(rainMesh);
for (let i = 0; i < RAIN_N; i++) { const x = rr(-RAIN_R, RAIN_R), y = rr(0, 50), z = rr(-RAIN_R, RAIN_R), L = rLen[i] = rr(.9, 2.1), a = rr(.45, 1); rp.set([x, y, z, x - RAIN_WX * L, y + L, z - RAIN_WZ * L], i * 6); rcol.set([1, 1, 1, a, 1, 1, 1, 0], i * 8) }

// ---------- 昼夜 ----------
const C = (h) => new THREE.Color(h);
// 布里斯班式日照：日出 ~05:12，日落 ~18:36；sunS = 太阳高度代理（正午 1，日出/日落 0，夜里为负），日落后约 25 分钟民用暮光 + 蓝调天空
const SUN_R = 5.2, SUN_S = 18.6, SUN_D = SUN_S - SUN_R;
const sunA = h => h >= SUN_R && h <= SUN_S ? (h - SUN_R) / SUN_D * Math.PI : Math.PI + ((h - SUN_S + 24) % 24) / (24 - SUN_D) * Math.PI;
// 阴影门：方向光弱到投不出看得见的影子（无月/弱月之夜、夜雨）时，影子淡出并整个跳过阴影深度 pass（夜里约 1/3 的 draw call）；不改 castShadow，所以不会重编译着色器
const SHADOW_W = { lo: .09, hi: .16, w: 1 };
// v122: is a car (pos, radius) inside the sun's shadow box? (last frame's shadow camera + margin). Far-car batches cast no shadow, so those stay on the per-car path.
const SHV = new THREE.Vector3(); function inShadowBox(p, r) { if (!sun.castShadow || !renderer.shadowMap.enabled || !(sun.shadow.intensity > 0)) return false; const c = sun.shadow.camera; SHV.copy(p).applyMatrix4(c.matrixWorldInverse); const m = r + 4; return Math.abs(SHV.x) < c.right + m && Math.abs(SHV.y) < c.top + m }
function shadowGate() { const w = clamp((sun.intensity - SHADOW_W.lo) / (SHADOW_W.hi - SHADOW_W.lo), 0, 1); SHADOW_W.w = w; sun.shadow.intensity = w; if (SV.set.q) renderer.shadowMap.autoUpdate = w > 0 }
// 晴天云量：每个天气段随机（晴 / 少云 / 多云 / 阴），雨天 = 1
const rollCloud = () => { const r = rnd(); return r < .3 ? .08 : r < .65 ? .25 : r < .88 ? .45 : .65 };
function lighting() { const h = tod(); const sA = sunA(h), sS = Math.sin(sA); const day = clamp((sS + .1) * 2.4, 0, 1); const dusk = clamp(1 - Math.abs(sS + .03) / .22, 0, 1) * (h > 12 ? 1 : .8); const tw = clamp((sS + .22) / .22, 0, 1);
  const skyC = C(0x0b1026).lerp(C(0x34477a), tw).lerp(C(0x87b8e8), day).lerp(C(0xf08a4b), dusk * .55); if (raining) skyC.lerp(C(0x56606b), .6 * day); sky.copy(skyC); scene.fog.color.copy(skyC); scene.fog.far = raining ? 380 : 700; scene.fog.near = raining ? 60 : 200;
  const nt = 1 - clamp(day * 2.5, 0, 1); MOON.update(camera, sunA(moonHour(h, MOON.phase)), nt * clamp((.78 - cloudMat.uniforms.cov.value) / .3, 0, 1), skyC); const mw = nt * clamp(MOON.dir.y * 4, 0, 1);
  sun.intensity = (.12 + day * 2.1 - nt * (.05 - MOON.k * .2)) * (raining ? .45 : 1); sun.color.copy(C(0xfff1d6).lerp(C(0xff9a5a), dusk * .7)).lerp(C(0xa4bcff), mw); const a = sA; sunDir.set(Math.cos(a) * .8, Math.sin(a), .45).normalize(); const fo = P.mode === 'car' && P.car ? P.car : P; MLD.set(sunDir.x * 400, Math.max(40, sunDir.y * 400), sunDir.z * 400).lerp(MLD2.copy(MOON.dir).multiplyScalar(400), mw); sun.position.set(fo.x + MLD.x, MLD.y, fo.z + MLD.z); shadowGate(); sun.target.position.set(fo.x, 0, fo.z); hemi.intensity = .65 + day * .45 - nt * (.22 - MOON.k * .08); hemi.color.copy(HEMI_SKY).lerp(HEMI_SKY_N, nt); hemi.groundColor.copy(HEMI_GND).lerp(HEMI_GND_N, nt); W.FOLIAGE_DAY.value = day;
  skyMesh.position.copy(camera.position); stars.position.copy(camera.position); clouds.position.copy(camera.position);
  { const dl = clamp(day, 0, 1); cloudMat.uniforms.cov.value += ((raining ? 1 : cloudCov) - cloudMat.uniforms.cov.value) * .01; cloudMat.uniforms.sunD.value.copy(sunDir); cloudMat.uniforms.lit.value.setRGB(.25 + dl * .75 + dusk * .3, .27 + dl * .7 + dusk * .1, .32 + dl * .66 - dusk * .1).addScalar(MOON.k * .07).multiplyScalar(raining ? .6 : 1); cloudMat.uniforms.shade.value.copy(cloudMat.uniforms.lit.value).multiplyScalar(raining ? .55 : .62); }
  if (W.ROADMAT) W.ROADMAT.roughness = .9 - ndWet.value * .62;
  if (SV.set.q && !STORM.cur && (envT < 0 || (performance.now() - envT > 150000) || Math.floor(time / 60) !== envHour && performance.now() - envT > 20000 || envRain !== raining || (envPos && Math.hypot(camera.position.x - envPos.x, camera.position.z - envPos.z) > 700))) refreshEnv();
  SU.sunPosition.value.copy(sunDir.clone().multiplyScalar(1).setY(Math.max(-.2, sunDir.y))); const cv = cloudMat.uniforms.cov.value; SU.turbidity.value = raining ? 18 : 3.2 + cv * 6; SU.rayleigh.value = raining ? .6 : 1.9 + dusk; SU.mieCoefficient.value = raining ? .02 : .005; SU.skyGain.value = raining ? .9 : .4 + .45 * Math.max(dusk, 1 - clamp(day, 0, 1)) + cv * .2; skyMesh.visible = day > .02 || dusk > .05; scene.background = skyMesh.visible ? null : sky; renderer.toneMappingExposure = .78 + day * .3 + dusk * .15;
  U.night.value = clamp(1 - day * 1.6, 0, 1); setNight(U.night.value); FOGCULL.day = U.night.value < .25; scene.environmentIntensity = .12 + day * .75; stars.material.opacity = clamp(1 - day * 3.5, 0, 1) * (raining ? .2 : 1); if (raining) { rainMesh.material.color.copy(C(0x8d99a6).lerp(C(0xd2dce6), day)); rainMesh.material.opacity = .46 + day * .14 } return day }

// ---------- 相机 ----------
const camPos = new THREE.Vector3(0, 30, 50), camLook = new THREE.Vector3(); let camYaw = 0;
function updCam(dt) { const t = P.mode === 'car' ? P.car : P; const sp = Math.abs(t.speed || P.sp || 0); const y = t.y || ground(t.x, t.z);
  if (P.mode === 'car') camYaw += (((t.h - camYaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI) * Math.min(1, dt * (3 + sp * .05)); else camYaw += (((P.h - camYaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI) * Math.min(1, dt * 2.5);
  const dist = [P.mode === 'car' ? 7.2 + sp * .055 : 5, 22, 3][camMode], hgt = [P.mode === 'car' ? 2.9 + sp * .015 : 2.6, 18, 1.6][camMode]; const fx = Math.sin(camYaw), fz = Math.cos(camYaw);
  const want = camMode === 2 && P.mode === 'car' ? new THREE.Vector3(t.x + fx * .3, y + 1.6, t.z + fz * .3) : new THREE.Vector3(t.x - fx * dist, y + hgt, t.z - fz * dist);
  // v137 相机防穿墙：从车/人往相机拉一条线，碰到比相机高的楼墙就把相机收到墙前 2.6 m（店面遮阳棚伸出 1.7 m，斜墙再留余量；离车最近 1.2 m），收进来时抬高、看点拉近，免得车/人掉出画面；在桥上不管
  const clipOn = !(camMode === 2 && P.mode === 'car') && (t.y || 0) <= 2.5; const camIn = (q, lift) => { const ox = q.x - t.x, oz = q.z - t.z, L = Math.hypot(ox, oz); if (L < 1.3) return; const M = 2.6, k = (L + M) / L; const c = W.camClip(t.x, t.z, t.x + ox * k, t.z + oz * k, q.y - y - .3); if (c >= 1) return; const keep = Math.max(1.2, c * (L + M) - M) / L; if (keep >= 1) return; q.x = t.x + ox * keep; q.z = t.z + oz * keep; if (lift) q.y += (1 - keep) * 2 };
  if (clipOn) camIn(want, true);
  camPos.lerp(want, Math.min(1, dt * (camMode === 2 ? 30 : 6))); if (clipOn) camIn(camPos, false); const gy = ground(camPos.x, camPos.z) + 1.5; if (camPos.y < gy) camPos.y = gy;
  const la = camMode === 2 ? 20 : clipOn ? 4 * clamp(Math.hypot(camPos.x - t.x, camPos.z - t.z) / dist, .15, 1) : 4; camLook.set(t.x + fx * la, y + (camMode === 2 ? 1.4 : 1.6), t.z + fz * la); camera.position.copy(camPos); W.TREE_CUT.value.set(t.x, y + (P.mode === 'car' ? .9 : 1.1), t.z); if (shake > 0) { camera.position.x += (Math.random() - .5) * shake; camera.position.y += (Math.random() - .5) * shake; shake = Math.max(0, shake - dt * 3) } camera.lookAt(camLook);
  camera.fov += ((P.mode === 'car' ? 62 + sp * .35 : 60) - camera.fov) * Math.min(1, dt * 3); camera.updateProjectionMatrix() }

// 传送/重生：把自己的车放到车道上、清零速度、停好抢来的车，并让镜头直接跳到车后（不再从城市另一头飞过来穿楼）
function respawnCar(x, z, h, y) { if (P.mode === 'car' && P.car && P.car !== myCar) { P.car.vx = P.car.vz = 0; P.car.speed = 0; P.car.parked = true; if (!parked.includes(P.car)) parked.push(P.car) }
  P.mode = 'car'; P.car = myCar; person.visible = false; const c = myCar; c.x = x; c.z = z; c.h = h; c.y = y ?? ground(x, z); c.vx = c.vz = 0; c.speed = 0; c.place(); snapCam() }
function snapCam() { const t = P.mode === 'car' ? P.car : P; camYaw = t.h; const y = t.y || ground(t.x, t.z), fx = Math.sin(camYaw), fz = Math.cos(camYaw); camPos.set(t.x - fx * 7.2, y + 2.9, t.z - fz * 7.2); const gy = ground(camPos.x, camPos.z) + 1.5; if (camPos.y < gy) camPos.y = gy }

// ---------- 小地图 ----------
const mm = $('mini'), mx = mm.getContext('2d');
let stT = 0, lastSt = null;
function drawMini() { const Wd = mm.width, H = mm.height, t = P.mode === 'car' ? P.car : P, S = Wd / 260; mx.clearRect(0, 0, Wd, H); mx.save(); mx.beginPath(); mx.arc(Wd / 2, H / 2, Wd / 2 - 2, 0, 7); mx.clip(); mx.fillStyle = '#26331f'; mx.fillRect(0, 0, Wd, H); mx.translate(Wd / 2, H / 2); mx.rotate(Math.PI + camYaw); mx.scale(S, S); mx.translate(-t.x, -t.z);
  if (W.MAPC) mx.drawImage(W.MAPC, t.x - 200 - BX0 > 0 ? (t.x - 200 - BX0) / MAP_RS : 0, (t.z - 200 - BZ0) > 0 ? (t.z - 200 - BZ0) / MAP_RS : 0, 400 / MAP_RS, 400 / MAP_RS, Math.max(BX0, t.x - 200), Math.max(BZ0, t.z - 200), 400, 400);
  if (route.length) { mx.strokeStyle = '#a855f7'; mx.lineWidth = 6; mx.lineJoin = 'round'; mx.beginPath(); mx.moveTo(t.x, t.z); route.forEach(p => mx.lineTo(p.x, p.z)); mx.stroke() }
  const dot = (x, z, c, r = 9) => { mx.fillStyle = c; mx.beginPath(); mx.arc(x, z, r, 0, 7); mx.fill() };
  for (const j of JOBS) dot(j.x, j.z, j.id === 'garage' ? '#60a5fa' : j.id.startsWith('race') ? '#f472b6' : '#fde047', 10);
  if (searching()) { mx.strokeStyle = 'rgba(248,113,113,.75)'; mx.lineWidth = 4; mx.setLineDash([10, 8]); mx.beginPath(); mx.arc(seenX, seenZ, 75, 0, 7); mx.stroke(); mx.setLineDash([]) } for (const v of police) dot(v.x, v.z, Math.floor(time * 6) % 2 ? '#ef4444' : '#3b82f6', 8); if (ev) { const dx = ev.v.x - t.x, dz = ev.v.z - t.z, k = Math.min(1, 118 / (Math.hypot(dx, dz) || 1)); dot(t.x + dx * k, t.z + dz * k, ev.k === 'van' ? '#facc15' : '#ef4444', 10) } for (const k of CAMS) if (Math.abs(k.x - t.x) < 260 && Math.abs(k.z - t.z) < 260) { mx.fillStyle = '#fb923c'; mx.fillRect(k.x - 6, k.z - 6, 12, 12) } for (const s of SPRAY) dot(s.x, s.z, '#a78bfa', 9); for (const p of PROPS) dot(p.x, p.z, SV.props.includes(p.i) ? '#22d3ee' : '#0e7490', 9); if (ev) dot(ev.v.x, ev.v.z, ev.k === 'van' ? '#facc15' : '#fb7185', 12); if (heli.g.visible) dot(heli.x, heli.z, '#93c5fd', 10);
  if (waypoint) dot(waypoint.x, waypoint.z, '#34d399', 12);
  mx.restore(); mx.save(); mx.translate(Wd / 2, H / 2); mx.fillStyle = '#fff'; mx.beginPath(); mx.moveTo(0, -9); mx.lineTo(6, 7); mx.lineTo(0, 3); mx.lineTo(-6, 7); mx.fill(); mx.restore();
  mx.strokeStyle = 'rgba(255,255,255,.7)'; mx.lineWidth = 3; mx.beginPath(); mx.arc(Wd / 2, H / 2, Wd / 2 - 2, 0, 7); mx.stroke(); mx.fillStyle = '#fff'; mx.font = 'bold 14px sans-serif'; mx.textAlign = 'center'; const na = Math.PI + camYaw; mx.fillText('N', Wd / 2 + Math.sin(-na) * (Wd / 2 - 14) * -1, H / 2 - Math.cos(-na) * (Wd / 2 - 14) + 5) }

// ---------- 大地图 ----------
// v157: on wide short screens (740x300, 844x390, 568x320) the 2.2x opening zoom left dark empty bands left/right of the city;
// the map now opens at least zoomed to fill the canvas, with the centre kept inside the city so no empty band shows.
let MZ = 1, MCX = null, MCZ = null, MS = 1, MSB = 1, MRAF = 0; const MPTS = new Map();
function openMap(keep) { const o = $('map'); o.classList.remove('hide'); if (MAPZA.on) mapInfoSet(); const c = $('mapc'); if (c.width !== c.clientWidth * 2) c.width = c.clientWidth * 2; if (c.height !== c.clientHeight * 2) c.height = c.clientHeight * 2; const x = c.getContext('2d'); if (!keep) { MPTS.clear() } if (!keep) { const t0 = P.mode === 'car' ? P.car : P; const fw = c.width / (BX1 - BX0), fh = c.height / (BZ1 - BZ0); MZ = Math.max(2.2, Math.max(fw, fh) / Math.min(fw, fh) * 1.04); const s0 = Math.min(fw, fh) * MZ, hw = c.width / 2 / s0, hh = c.height / 2 / s0; MCX = clamp(t0.x, BX0 + hw, BX1 - hw); MCZ = clamp(t0.z, BZ0 + hh, BZ1 - hh) } const S = Math.min(c.width / (BX1 - BX0), c.height / (BZ1 - BZ0)) * MZ; const OX = MCX, OZ = MCZ; const T = (px, pz) => [c.width / 2 + (px - OX) * S, c.height / 2 + (pz - OZ) * S];
  x.fillStyle = '#1d2618'; x.fillRect(0, 0, c.width, c.height); { const [a, b] = T(BX0, BZ0); x.drawImage(W.MAPC, a, b, (BX1 - BX0) * S, (BZ1 - BZ0) * S) }
  if (route.length) { x.strokeStyle = '#a855f7'; x.lineWidth = 6; x.lineJoin = 'round'; x.beginPath(); route.forEach((p, i) => { const [a, b] = T(p.x, p.z); i ? x.lineTo(a, b) : x.moveTo(a, b) }); x.stroke() }
  x.font = `bold ${Math.round(c.width / 70)}px sans-serif`; x.textAlign = 'center'; x.lineWidth = 4; x.strokeStyle = 'rgba(0,0,0,.6)'; for (const d of DISTRICTS) { const [a, b] = T(d.x, d.z); x.fillStyle = 'rgba(255,255,255,.85)'; x.strokeText(d.n.split(' ')[0], a, b); x.fillText(d.n.split(' ')[0], a, b) }
  x.font = '22px sans-serif'; for (const k of CAMS) { const [a, b] = T(k.x, k.z); x.fillText('📸', a, b + 8) }
  for (const j of JOBS) { const [a, b] = T(j.x, j.z); x.font = '34px sans-serif'; x.fillText(j.ic, a, b + 12) }
  for (const k of KOALAS) if (!SV.koala.includes(k.i) && SV.seen.includes('k' + k.i)) { const [a, b] = T(k.x, k.z); x.fillText('🐨', a, b) }
  // 2026-12-28 (phone UI): the big map showed no properties, spray shops, police, search zone or chase target (the minimap does),
  // so on a phone you had to close the map to see where the cops / the van were. Game is paused while the map is open, so a snapshot is right.
  { const ring = (a, b, r, c) => { x.fillStyle = 'rgba(0,0,0,.6)'; x.beginPath(); x.arc(a, b, r + 3, 0, 7); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(a, b, r + 1.5, 0, 7); x.fill(); x.fillStyle = c; x.beginPath(); x.arc(a, b, r, 0, 7); x.fill() };
    x.font = '28px sans-serif'; for (const p of PROPS) { const [a, b] = T(p.x, p.z); ring(a, b, 21, SV.props.includes(p.i) ? '#22d3ee' : '#0e7490'); x.fillText('🏠', a, b + 10) }
    for (const s of SPRAY) { const [a, b] = T(s.x, s.z); ring(a, b, 21, '#a78bfa'); x.fillText('🎨', a, b + 10) }
    if (searching()) { const [a, b] = T(seenX, seenZ); x.fillStyle = 'rgba(248,113,113,.18)'; x.strokeStyle = 'rgba(248,113,113,.9)'; x.lineWidth = 4; x.setLineDash([14, 10]); x.beginPath(); x.arc(a, b, Math.max(44, 75 * S), 0, 7); x.fill(); x.stroke(); x.setLineDash([]) }
    for (const v of police) { const [a, b] = T(v.x, v.z); ring(a, b, 12, '#3b82f6'); x.fillStyle = '#ef4444'; x.beginPath(); x.arc(a, b, 12, 0, Math.PI); x.fill() }
    if (heli.g.visible) { const [a, b] = T(heli.x, heli.z); ring(a, b, 10, '#93c5fd') }
    if (ev) { const [a, b] = T(ev.v.x, ev.v.z); x.strokeStyle = ev.k === 'van' ? '#facc15' : '#fb7185'; x.lineWidth = 5; x.beginPath(); x.arc(a, b, 24, 0, 7); x.stroke(); ring(a, b, 13, ev.k === 'van' ? '#facc15' : '#fb7185') } }
  // 2026-12-27 (phone UI): on a phone the old 6 CSS-px red dot vanished among the 17 px job icons and had no heading.
  // Now: green waypoint with a white/dark ring (readable on parks), then the player as a heading arrow (~22 CSS px) on a soft halo, drawn last so nothing covers it.
  if (waypoint) { const [a, b] = T(waypoint.x, waypoint.z); x.fillStyle = 'rgba(0,0,0,.55)'; x.beginPath(); x.arc(a, b, 19, 0, 7); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(a, b, 16, 0, 7); x.fill(); x.fillStyle = '#10b981'; x.beginPath(); x.arc(a, b, 12, 0, 7); x.fill() }
  { const t = P.mode === 'car' ? P.car : P; const [pa, pb] = T(t.x, t.z); x.save(); x.translate(pa, pb); x.fillStyle = 'rgba(239,68,68,.28)'; x.beginPath(); x.arc(0, 0, 30, 0, 7); x.fill(); x.strokeStyle = 'rgba(255,255,255,.75)'; x.lineWidth = 2; x.stroke();
    x.rotate(Math.PI - (t.h || 0)); x.beginPath(); x.moveTo(0, -24); x.lineTo(17, 18); x.lineTo(0, 9); x.lineTo(-17, 18); x.closePath(); x.lineJoin = 'round'; x.lineWidth = 7; x.strokeStyle = 'rgba(0,0,0,.6)'; x.stroke(); x.lineWidth = 4; x.strokeStyle = '#fff'; x.stroke(); x.fillStyle = '#ef4444'; x.fill(); x.restore() }
  MS = S; MSB = S / MZ;
  // v123: gesture state lives outside openMap and the handlers are bound once. Before, every redraw re-created pts and the
  // handlers, so after the first redraw the finger was unknown: a drag panned ~7 px and a pinch stopped after one step.
  if (!c._g) { c._g = 1; const pts = MPTS; let moved = 0, d0 = 0, z0 = 1, wx = 0, wz = 0;
    const mid = () => { const [a, b] = [...pts.values()]; return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.hypot(a[0] - b[0], a[1] - b[1])] };
    const redraw = () => { if (!MRAF) MRAF = requestAnimationFrame(() => { MRAF = 0; if (!$('map').classList.contains('hide')) openMap(1) }) };
    c.onpointerdown = e => { c.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.offsetX, e.offsetY]); if (pts.size === 1) moved = 0; if (pts.size === 2) { const [mx, my, d] = mid(); d0 = Math.max(10, d); z0 = MZ; wx = MCX + (mx * 2 - c.width / 2) / MS; wz = MCZ + (my * 2 - c.height / 2) / MS; moved = 99 } };
    c.onpointermove = e => { const p0 = pts.get(e.pointerId); if (!p0) return; const dx = e.offsetX - p0[0], dy = e.offsetY - p0[1]; pts.set(e.pointerId, [e.offsetX, e.offsetY]);
      if (pts.size >= 2) { const [mx, my, d] = mid(); MZ = clamp(z0 * d / d0, 1, 9); MS = MSB * MZ; MCX = clamp(wx - (mx * 2 - c.width / 2) / MS, BX0, BX1); MCZ = clamp(wz - (my * 2 - c.height / 2) / MS, BZ0, BZ1); mapKeepIn(); redraw(); return }
      moved += Math.abs(dx) + Math.abs(dy); if (moved > 6) { MCX = clamp(MCX - dx * 2 / MS, BX0, BX1); MCZ = clamp(MCZ - dy * 2 / MS, BZ0, BZ1); mapKeepIn(); redraw() } };
    c.onpointerup = c.onpointercancel = e => { const had = pts.has(e.pointerId); pts.delete(e.pointerId); if (!had || moved > 6 || pts.size || e.type === 'pointercancel') return; const px = (e.offsetX * 2 - c.width / 2) / MS + MCX, pz = (e.offsetY * 2 - c.height / 2) / MS + MCZ; if (mission) { toast('任务进行中，不能改导航'); return } setGoal(px, pz, '导航点'); toast('已设置导航（紫色路线）'); openMap(1) } }
  c.onwheel = e => { e.preventDefault(); mapZoom(e.deltaY < 0 ? 1.2 : 1 / 1.2, e.offsetX * 2, e.offsetY * 2) };
  $('mapZi').onclick = () => mapZoom(1.5); $('mapZo').onclick = () => mapZoom(1 / 1.5); $('mapMe').onclick = () => mapMe();
  $('mapX').onclick = () => o.classList.add('hide'); $('mapClr').onclick = () => { if (!mission) clearGoal(); o.classList.add('hide') };
  mapInfoSet() }
function mapInfoSet() { hudSet('mapInfo', 'h', `💰 $${SV.money}　🐨 考拉 ${SV.koala.length}/20　📍 地标 ${SV.seen.filter(s => s[0] === 'L').length}/${LANDMARKS.length}　🚕 ${SV.taxi} 单　🍔 ${SV.deliv} 单　🚑 ${SV.stats.ems || 0} 人　🚓 ${SV.stats.cop || 0} 嫌犯　<small style="opacity:.6">地图数据 © OpenStreetMap 贡献者</small>`) }

// 2026-12-31 (hour 04 · phone UI): the ＋/－ buttons (and the mouse wheel) zoomed around the map centre, so after a zoom-in the
// player arrow was often pushed off the canvas and a zoom-out showed dark empty bands beside the city. Now ＋/－ keep the
// player arrow at the same spot on screen (map centre if the arrow is off-screen), the wheel zooms at the cursor, and after
// a zoom the view is kept inside the city (centred where the city is narrower than the canvas). MAPZA.on = 0 / ?mapza=0 → old.
const MAPZA = { on: !/[?&]mapza=0/.test(location.search), box: () => [BX0, BX1, BZ0, BZ1] };
function mapZoom(f, sx, sy) { const c = $('mapc'), z1 = clamp(MZ * f, 1, 9); if (!MAPZA.on) { MZ = z1; openMap(1); return }
  if (sx == null) { const t = P.mode === 'car' ? P.car : P, a = c.width / 2 + (t.x - MCX) * MS, b = c.height / 2 + (t.z - MCZ) * MS; const inC = a > 0 && a < c.width && b > 0 && b < c.height; sx = inC ? a : c.width / 2; sy = inC ? b : c.height / 2 }
  const wx = MCX + (sx - c.width / 2) / MS, wz = MCZ + (sy - c.height / 2) / MS; MZ = z1; MS = MSB * MZ; MCX = wx - (sx - c.width / 2) / MS; MCZ = wz - (sy - c.height / 2) / MS;
  const hw = c.width / 2 / MS, hh = c.height / 2 / MS; MCX = BX1 - BX0 > hw * 2 ? clamp(MCX, BX0 + hw, BX1 - hw) : (BX0 + BX1) / 2; MCZ = BZ1 - BZ0 > hh * 2 ? clamp(MCZ, BZ0 + hh, BZ1 - hh) : (BZ0 + BZ1) / 2; openMap(1) }

// Drag / pinch keep the view inside the city (same rule as mapZoom), so the canvas never goes half dark. ?mapkeep=0 -> old.
const MAPKEEP = { on: !/[?&]mapkeep=0/.test(location.search) };
function mapKeepIn() { if (!MAPKEEP.on) return; const c = $('mapc'), hw = c.width / 2 / MS, hh = c.height / 2 / MS; MCX = BX1 - BX0 > hw * 2 ? clamp(MCX, BX0 + hw, BX1 - hw) : (BX0 + BX1) / 2; MCZ = BZ1 - BZ0 > hh * 2 ? clamp(MCZ, BZ0 + hh, BZ1 - hh) : (BZ0 + BZ1) / 2 }
// 📍 back to me: re-centre the big map on the player (zoom kept), clamped inside the city like mapZoom.
function mapMe() { const c = $('mapc'), t = P.mode === 'car' ? P.car : P, hw = c.width / 2 / MS, hh = c.height / 2 / MS; MCX = BX1 - BX0 > hw * 2 ? clamp(t.x, BX0 + hw, BX1 - hw) : (BX0 + BX1) / 2; MCZ = BZ1 - BZ0 > hh * 2 ? clamp(t.z, BZ0 + hh, BZ1 - hh) : (BZ0 + BZ1) / 2; openMap(1) }
// ---------- 车行 ----------
function openGarage() { const o = $('panel'); o.classList.remove('hide'); o.scrollTop = 0; const render = () => { o.innerHTML = `<div class="ph"><b>🔧 米尔顿车行</b><span>💰 $${SV.money}</span><button id="gX">关闭</button></div><div class="grid">${CARS.filter(c => c.price >= 0).map(c => { const own = SV.cars.includes(c.id); return `<div class="card ${SV.car === c.id ? 'sel' : ''}"><b>${c.n}</b><small>极速 ${Math.round(c.max * 3.6)} km/h · 加速 ${c.acc}</small>${own ? `<button data-use="${c.id}" ${SV.car === c.id ? 'disabled' : ''}>${SV.car === c.id ? '正在使用' : '开这辆'}</button>` : `<button data-buy="${c.id}">购买 $${c.price}</button>`}</div>` }).join('')}</div><div class="paints">喷漆（$100）：${PAINTS.map((p, i) => `<i data-p="${i}" style="background:#${p.toString(16).padStart(6, '0')}" class="${SV.paint === i ? 'on' : ''}"></i>`).join('')}</div><div class="row"><button id="gFix">修车 $${Math.round(P.car && P.car.dmg ? P.car.dmg * 300 : 0)}</button></div>`;
    $('gX').onclick = () => o.classList.add('hide');
    o.querySelectorAll('[data-buy]').forEach(b => b.onclick = () => { const c = CARS.find(x => x.id === b.dataset.buy); if (SV.money < c.price) { toast('钱不够'); return } money(-c.price, '买车'); SV.cars.push(c.id); SV.car = c.id; save(); swapCar(); render() });
    o.querySelectorAll('[data-use]').forEach(b => b.onclick = () => { SV.car = b.dataset.use; save(); swapCar(); render() });
    o.querySelectorAll('[data-p]').forEach(b => b.onclick = () => { if (SV.money < 100) { toast('钱不够'); return } money(-100, '喷漆'); SV.paint = +b.dataset.p; save(); swapCar(); render() });
    $('gFix').onclick = () => { const c = Math.round(P.car.dmg * 300); if (!c) return; if (SV.money < c) { toast('钱不够'); return } money(-c, '修车'); P.car.dmg = 0; render() } }; render() }
function swapCar() { const c = P.car || myCar; const x = c.x, z = c.z, h = c.h; spawnMyCar(x, z, h); if (P.mode === 'car') P.car = myCar }
function openMenu() { const o = $('panel'); o.classList.remove('hide'); o.scrollTop = 0; o.innerHTML = `<div class="ph"><b>⏸ 菜单</b><button id="gX">继续</button></div><div class="menu"><button id="mFps">帧率：${(SV.set.fps || (matchMedia('(pointer:coarse)').matches ? 30 : 60)) === 30 ? '省电 30' : '流畅 60'}</button><button id="mScheme">转向方式：${['左右按键', '摇杆', '重力感应'][SV.set.scheme]}</button><button data-k="auto">自动油门：${SV.set.auto ? '开' : '关'}</button><button data-k="assist">转向辅助：${SV.set.assist ? '开' : '关'}</button><button data-k="snd">声音：${SV.set.snd ? '开' : '关'}</button>${CAN_VIB ? `<button data-k="vib">震动反馈：${SV.set.vib ? '开' : '关'}</button>` : ''}<button data-k="q">画质：${SV.set.q ? '高' : '省电'}（重启生效）</button><button id="mHelp">操作说明</button><button id="mReset">回到出生点</button></div><div class="stats">累计行驶 ${(SV.stats.dist / 1000).toFixed(1)} km · 被捕 ${SV.stats.busted} 次 · 罚单 ${SV.stats.fines} 张 · 擦身而过 ${SV.stats.nm || 0} 次<br>最佳：河岸 ${SV.best.race1 || '-'}s　爬坡 ${SV.best.race2 || '-'}s　谷区 ${SV.best.race3 || '-'}s${SV.props.length ? '<br>收租箱：' + PROPS.filter(p => SV.props.includes(p.i)).map(p => p.n + ' $' + tillOf(p) + '/' + p.cap).join('　') : ''}</div>`;
  $('gX').onclick = () => o.classList.add('hide'); o.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { SV.set[b.dataset.k] = SV.set[b.dataset.k] ? 0 : 1; if (b.dataset.k === 'vib' && SV.set.vib) buzz(30, 1); if (b.dataset.k === 'snd') { AU.broadcast?.sync(); AU.master?.gain.setTargetAtTime(SV.set.snd ? .5 : 0, AU.ctx.currentTime, .025) } save(); applyScheme(); openMenu() }); $('mFps').onclick = () => { const cur = SV.set.fps || (matchMedia('(pointer:coarse)').matches ? 30 : 60); SV.set.fps = cur === 30 ? 60 : 30; save(); openMenu() }; $('mScheme').onclick = async () => { SV.set.scheme = (SV.set.scheme + 1) % 3; save(); applyScheme(); if (SV.set.scheme === 2 && !tiltOn) await enableTilt(); openMenu() }; $('mHelp').onclick = () => { o.classList.add('hide'); $('help').classList.remove('hide') }; $('mReset').onclick = () => { const [x, z, h] = lanePos(start, sNb, .3); respawnCar(x, z, h, start.y); o.classList.add('hide') } }

// HUD 写入去重 (v72): touch the DOM only when a value really changes. An identical innerHTML/textContent write, an
// identical style write or classList.add of a class that is already there still queues style/layout/paint work, and the
// HUD did ~5 of those every 0.1 s plus 3 every frame (job box, gun button, property box) -> ~140 DOM mutations/s on a 30 fps phone.
// The last written value is cached on the element (each of these elements has exactly one writer).
const hudSet = (id, k, v) => { const e = $(id), c = e._hv || (e._hv = {}); if (c[k] === v) return false; c[k] = v; if (k === 't') e.textContent = v; else if (k === 'h') e.innerHTML = v; else e.style[k] = v; return true };
let jbTop = -2;
const hudHide = (id, h) => { const e = $(id); if (e.classList.contains('hide') !== h) e.classList.toggle('hide', h) };
// ---------- 主循环 ----------
let last = performance.now(), hudT = 0, rawDt = 0; const clock = { t: 0 };
let lastPauseDraw = -1000, lastAutoSave = 0;
function frame(now) { requestAnimationFrame(frame); const cap = fpsCap(); if (cap < 60 && now - lastF < 1000 / cap - 3) return; lastF = now; rawDt = Math.max(0, (now - last) / 1000); let dt = Math.min(.05, rawDt); /* 首帧的 rAF 时间戳可能早于同步初始化结束时的 last，负 dt 会让白闪/HUD 冻住几秒 */ last = now; if (document.hidden) return; if (!$('panel').classList.contains('hide') || !$('map').classList.contains('hide') || !$('help').classList.contains('hide') || !$('journey').classList.contains('hide')) { if (pauseDirty || now - lastPauseDraw > 220) { renderer.render(scene, camera); lastPauseDraw = now; pauseDirty = false } return }
  IN.dt = dt; IN_DT.v = dt; ndWet.value += ((raining ? 1 : 0) - ndWet.value) * .04; clock.t += dt; time += dt / 20 * 60 / 60 * 3; U.time.value = clock.t; const inp = input();
  // 天气
  rainT -= dt; if (rainT <= 0) { rainT = rr(60, 160); raining = !raining && rnd() < .4 ? 1 : 0; cloudCov = rollCloud(); if (raining) toast('🌧️ 午后雷阵雨来了') }
  rainMesh.visible = raining > 0; if (raining) { const c = camera.position; for (let i = 0; i < RAIN_N; i++) { const L = rLen[i], v = 40 + L * 12; let y = rp[i * 6 + 1] - v * dt; let x = rp[i * 6] + RAIN_WX * v * dt, z = rp[i * 6 + 2] + RAIN_WZ * v * dt; if (y < c.y - 20 || Math.abs(x - c.x) > RAIN_R || Math.abs(z - c.z) > RAIN_R) { x = c.x + rr(-RAIN_R, RAIN_R); z = c.z + rr(-RAIN_R, RAIN_R); y = c.y + rr(8, 34) } rp[i * 6] = x; rp[i * 6 + 1] = y; rp[i * 6 + 2] = z; rp[i * 6 + 3] = x - RAIN_WX * L; rp[i * 6 + 4] = y + L; rp[i * 6 + 5] = z - RAIN_WZ * L } rg.attributes.position.needsUpdate = true; }
  const day = lighting(); { const L = STORM.update(dt, raining, camera); if (L.flash > 0) { const f = L.flash, n = 1 - day * .6; hemi.intensity += f * (.5 + n * .8); sky.lerp(STORM_C, f * (.35 + n * .3)); scene.fog.color.copy(sky); cloudMat.uniforms.lit.value.lerp(STORM_C, f * .8); cloudMat.uniforms.shade.value.lerp(STORM_C, f * .6) }
    if (L.thunder) { const k = L.thunder.k; AU.thunder(k); if (k > .85) { shake = Math.max(shake, .12); buzz(40) } } }
  // 玩家
  let skid = 0, load = 0, rpm = 0;
  if (P.mode === 'car' && P.car && !P.car.mesh.userData.hero) heroWheels(P.car); // v184 close-up wheels + brakes on the car being driven
  if (HERO.cars.size) heroBrakeVis(P.mode === 'car' ? P.car : null, camera.position); // v187 hide brakes on left hero cars when far
  heroDash(P.mode === 'car' ? P.car : null, U.night.value); // v192 lit instrument cluster + centre screen at night
  heroPlate(P.mode === 'car' ? P.car : null, U.night.value); // v214 readable number plates on the car being driven
  if (P.mode === 'car') { const c = P.car; const was = c.speed; const road = onRoad(c.x, c.z, c.y); if (inp.hand && !lastHand && Math.abs(c.speed) > 6) AU.play('handbrake', .6); lastHand = inp.hand; let imp = 0; { const n = Math.max(1, Math.ceil(dt * Math.max(60, Math.abs(c.speed) * 2))); for (let k = 0; k < n; k++) imp = Math.max(imp, c.drive(dt / n, inp, road) || 0) } if (imp > 3) { buzz(Math.round(Math.min(70, 12 + imp * 2))); AU.crash(imp); shake = Math.min(1.2, imp * .05); c.dmg = Math.min(1, c.dmg + imp * .006); story.hit(imp); taxiHit(imp); emsHit(imp); delivHit(imp) }
    // 车车碰撞
    for (const o of [...traffic.cars, ...police, ...parked, ...npcs.map(n => n.v), myCar !== c ? myCar : null]) { if (!o || o === c) continue; const dx = o.x - c.x, dz = o.z - c.z, d = Math.hypot(dx, dz), mn = (o.r + c.r) * .75; if (d < mn && d > .01) { const nx = dx / d, nz = dz / d; if (o.flee && o.ai && o.ai.ov) { const [fx, fz] = o.fwd, sd = nx * fz - nz * fx >= 0 ? 1 : -1; c.x -= fz * sd * (mn - d); c.z += fx * sd * (mn - d); c.vx *= .9; c.vz *= .9; continue } /* (v179) 在逃车借道超你停着的车：只把你的车往旁边挤开，不顶着你一起往前推 */ const rel = (c.vx - (o.vx || 0)) * nx + (c.vz - (o.vz || 0)) * nz; c.x -= nx * (mn - d) * .5; c.z -= nz * (mn - d) * .5; o.x += nx * (mn - d) * .5; o.z += nz * (mn - d) * .5; if (rel > 0) { c.vx -= nx * rel * .8; c.vz -= nz * rel * .8; if (o.ai) { o.knock = 1.5; o.vx = nx * rel * .9; o.vz = nz * rel * .9 } else if (o.cop || o.parked || o.mine) { o.vx = (o.vx || 0) + nx * rel * .5; o.vz = (o.vz || 0) + nz * rel * .5 } if (rel > 4) { buzz(Math.round(Math.min(60, 10 + rel * 2))); story.hit(rel); taxiHit(rel); emsHit(rel); delivHit(rel); AU.crash(rel); shake = Math.min(1, rel * .05); c.dmg = Math.min(1, c.dmg + rel * .004); const own = c.vx * nx + c.vz * nz; if (!evRam(o, rel) && own > 4) { if (o.ai || o.parked) addHeat(rel > 10 ? .5 : .2); if (o.cop) addHeat(1) } } o.place && o.place() } } }
    updNearMiss(c);
    // 落河
    if (inRiver(c.x, c.z) && c.y < .8) { AU.splash(); big('落水了！', '车被拖回岸边 · 罚款 $50', '#60a5fa'); money(-50); const n = nearestNode(c.x, c.z); c.x = n.x; c.z = n.z; c.y = n.y; c.vx = c.vz = 0; c.speed = 0 }
    c.place(); skid = c.skid * (Math.abs(c.speed) > 5 ? 1 : 0); rpm = (Math.abs(c.speed) % 18) / 18 * .7 + Math.abs(c.speed) / c.T.max * .5; load = inp.gas; SV.stats.dist += Math.abs(c.speed) * dt;
    // 红灯 / 测速
    const n = nearestNode(c.x, c.z); if (n && n.light && Math.hypot(n.x - c.x, n.z - c.z) < n.W / 2 && Math.abs(c.speed) > 9 && n !== lastNode) { lastNode = n; const st = lightState(n, clock.t); const [fx2, fz2] = c.fwd; const horiz = Math.abs(Math.cos(c.h - n.ax)) > .7071; const red = st === 3 || st === 1 || (st === 0 && !horiz) || (st === 2 && horiz); if (red) { if (police.length || rnd() < .3) { addHeat(.6); toast('🚦 闯红灯！') } } }
    if (n && Math.hypot(n.x - c.x, n.z - c.z) > CELL * .4) lastNode = null;
    updSpeedCams(c, dt); P.x = c.x; P.z = c.z; P.y = c.y }
  else { // 步行
    const sp = Math.hypot(inp.mx, inp.my); if (sp > .1) { const ang = camYaw - Math.atan2(inp.mx, -inp.my); const v = (sp > .8 ? 8 : 4) * Math.min(1, sp); P.x += Math.sin(ang) * v * dt; P.z += Math.cos(ang) * v * dt; P.h = ang; P.sp = v; P.walkPh += dt * v * 1.6 } else P.sp = 0;
    const q = { x: P.x, z: P.z, y: P.y || 0 }; collideCircle(q, .5); P.x = q.x; P.z = q.z; if (inRiver(P.x, P.z) && (P.y || 0) < .8) { const n = nearestNode(P.x, P.z); P.x = n.x; P.z = n.z; P.y = n.y; toast('别下河游泳！') }
    { const ty = surfaceY(P.x, P.z, P.y || 0); P.y = ty >= (P.y || 0) ? ty : Math.max(ty, P.y - .4) } person.position.set(P.x, P.y + .2 + Math.abs(Math.sin(P.walkPh)) * .1 * (P.sp > 0), P.z); person.rotation.y = P.h; person.children[0].rotation.x = 0;
    const near = [myCar, ...parked].some(v => v && Math.hypot(v.x - P.x, v.z - P.z) < 6); $('bEnter').classList.toggle('pulse', near) }
  updTalk();
  // 交通/行人
  const pc = P.mode === 'car' ? P.car : null; traffic.update(dt, clock.t, P.mode === 'car' ? P.car : P, [...parked, ...police, ...npcs.map(n => n.v), myCar !== P.car ? myCar : null], offYieldList(peds.list)); trafficHorns(dt); peds.update(dt, [pc, ...traffic.cars, ...police], P.mode === 'car' ? P.car : P, (p, c) => { if (c === pc) { addHeat(.7); money(-60, '撞到行人（已送医）'); AU.crash(10) } });
  for (const v of parked) { if (v.vx || v.vz) { v.x += v.vx * dt; v.z += v.vz * dt; v.vx *= Math.pow(.1, dt); v.vz *= Math.pow(.1, dt); if (Math.abs(v.vx) + Math.abs(v.vz) < .1) v.vx = v.vz = 0; v.collide(); v.place() } }
  if (myCar && P.car !== myCar) { if (myCar.vx || myCar.vz) { myCar.x += myCar.vx * dt; myCar.z += myCar.vz * dt; myCar.vx *= Math.pow(.1, dt); myCar.vz *= Math.pow(.1, dt); myCar.collide(); myCar.place() } }
  const siren = updPolice(dt);
  // 加热衰减
  if (!wanted) heat = Math.max(0, heat - dt * .05);
  // 收集 / 地标 / 任务点
  const me = P.mode === 'car' ? P.car : P;
  KOALAS.forEach((k, i) => { const m = kMeshes[i]; if (!m) return; m.rotation.y += dt; const d = Math.hypot(k.x - me.x, k.z - me.z); if (d < 120 && !SV.seen.includes('k' + k.i)) SV.seen.push('k' + k.i); if (d < 4) { scene.remove(m); kMeshes[i] = null; SV.koala.push(k.i); money(100, '找到考拉'); big('🐨 考拉 ' + SV.koala.length + '/20', SV.koala.length === 20 ? '全部找齐！奖励 $5000' : '它抱着树看着你'); if (SV.koala.length === 20) money(5000, '考拉全收集'); save() } });
  for (const l of LANDMARKS) { if (Math.hypot(l.x - me.x, l.z - me.z) < 35 && !SV.seen.includes('L' + l.n)) { SV.seen.push('L' + l.n); money(150, '发现地标'); big('📍 ' + l.n, '新地标 · 已打卡'); save() } }
  let nearJob = null; JOBS.forEach((j, i) => { jobMarkers[i].rotation.y += dt; jobMarkers[i].visible = !mission && !story.active; if (!mission && !story.active && Math.hypot(j.x - me.x, j.z - me.z) < 6) nearJob = j });
  const dutyJ = P.mode === 'car' ? (P.car.type === 'ambulance' ? EMS_JOB : P.car.type === 'police' ? COP_JOB : null) : null; if (dutyJ && !mission && !story.active && !trip && P.car !== emsNo) { if (!nearJob) nearJob = dutyJ; if (Math.abs(P.car.speed) > 6) emsNo = P.car } else if (P.mode !== 'car') emsNo = null;
  const jb = $('job'); if (nearJob && Math.abs(me.speed || 0) < 6) { hudHide('job', false); if (jb._job !== nearJob) { const nj = jb._job = nearJob; jb.innerHTML = `<b>${nj.ic} ${nj.n}</b><small>${nj.d}</small><button id="jGo">${nj.id === 'garage' || nj.id === 'gun' ? '进入' : '开始'}</button>`; $('jGo').onpointerdown = e => { e.stopPropagation(); jb.classList.add('hide'); startJob(nj) } } } else { hudHide('job', true); jb._job = null }
  { const jbT = jb.classList.contains('hide') ? -1 : jb.offsetTop; if (jbT !== jbTop) { jbTop = jbT; document.body.classList.toggle('jbx', jbT >= 0); if (jbT >= 0) document.body.style.setProperty('--jbT', jbT + 'px') } }
  updMission(dt); updSteal(dt); updGuns(dt); updWreck(dt); updSpray(dt); updRoadblock(dt); updHeli(dt); updProps(dt); updEvents(dt); story.update(dt); updNPCs(dt); tourTick(); if (clock.t - lastAutoSave > 4) { lastAutoSave = clock.t; parkSave(); save() } if (waypoint && !mission && !story.active && Math.hypot(waypoint.x - me.x, waypoint.z - me.z) < 15) { toast('已到达导航点'); clearGoal() }
  routeT -= dt; if (waypoint && routeT <= 0) { routeT = 1.5; route = findRoute(waypoint.x, waypoint.z) }
  // 区域提示
  stT -= dt; if (stT <= 0) { stT = .4; const sn = streetAt(me.x, me.z); if (sn !== lastSt) { lastSt = sn; $('street').textContent = sn } }
  const dn = districtAt(me.x, me.z).n; if (dn !== lastDist) { lastDist = dn; const e = $('district'); e.textContent = dn; e.classList.remove('on'); void e.offsetWidth; e.classList.add('on') }
  // 场景动画
  city.wheel.tick(clock.t, U.night.value, camera.position.x, camera.position.z);
  city.ferries.forEach(f => { f.userData.t = (f.userData.t + dt * .0006 * f.userData.dir + 1) % 1; const p = river.getPointAt(f.userData.t), q = river.getPointAt((f.userData.t + .002) % 1); const side = f.userData.dir > 0 ? 1 : -1; const nx = -(q.z - p.z), nz = q.x - p.x, nl = Math.hypot(nx, nz) || 1; const fdy = f.userData.dy; let fy = .1; if (fdy !== undefined) { f.userData.ph = (f.userData.ph || f.userData.t * 40) + dt; fy += fdy + Math.sin(f.userData.ph * 1.3) * .07 } f.position.set(p.x + nx / nl * 28 * side, fy, p.z + nz / nl * 28 * side); f.rotation.y = Math.atan2(q.x - p.x, q.z - p.z) + (f.userData.dir > 0 ? Math.PI / 2 : -Math.PI / 2) });
  towerLights.forEach((m, i) => m.visible = Math.floor(clock.t * 1.2 + i) % 2 === 0);
  // 红绿灯颜色：只写入并上传切换了相位的灯（以前每帧重写 2722 个颜色并整块上传 32 KB）
  { const B = city.bulbs, BU = B.userData, tl = BU.tl, bp = BU.bp, cx = camera.position.x, cz = camera.position.z;
    if (!BU.vis || Math.abs(cx - BU.vx) + Math.abs(cz - BU.vz) > 25) { BU.vx = cx; BU.vz = cz; const R2 = TLB.R * TLB.R, vis = []; for (let k = 0; k < tl.length; k++) { const dx = tl[k].tlx - cx, dz = tl[k].tlz - cz; if (dx * dx + dz * dz < R2) vis.push(k) }
      vis.forEach((k, j) => { TLM.makeTranslation(bp[k * 4], 4.75, bp[k * 4 + 1]); B.setMatrixAt(j * 2, TLM); TLM.makeTranslation(bp[k * 4 + 2], 4.75, bp[k * 4 + 3]); B.setMatrixAt(j * 2 + 1, TLM) });
      BU.vis = vis; BU.ls = new Uint8Array(vis.length).fill(255); B.count = vis.length * 2; B.instanceMatrix.clearUpdateRanges(); B.instanceMatrix.addUpdateRange(0, Math.max(16, B.count * 16)); B.instanceMatrix.needsUpdate = true; B.boundingSphere = null; BU.full = 1 }
    const vis = BU.vis, ls = BU.ls; let ch = false; for (let j = 0; j < vis.length; j++) { const s = lightState(tl[vis[j]], clock.t); if (s === ls[j]) continue; ls[j] = s; ch = true; B.setColorAt(j * 2, TLC.setHex(s === 0 ? 0x22ff55 : s === 1 ? 0xffcc00 : 0xff2222)); B.setColorAt(j * 2 + 1, TLC.setHex(s === 2 ? 0x22ff55 : s === 1 ? 0xffcc00 : 0xff2222)); if (!BU.full) B.instanceColor.addUpdateRange(j * 6, 6) } if (ch) { const ic = B.instanceColor; if (BU.full || ic.updateRanges.length > 32) { ic.clearUpdateRanges(); ic.addUpdateRange(0, Math.max(3, B.count * 3)) } BU.full = 0; ic.needsUpdate = true } }
  goal.rotation.y += dt; ringM.rotation.z += dt * 2;
  // 车灯（夜间）
  LAMP.night.visible = U.night.value > .3; if (WET_STREAK.mat) { const k = ndWet.value * clamp((U.night.value - .2) / .5, 0, 1); WET_STREAK.mat.uniforms.uK.value = k; WET_STREAK.mat.visible = k > .01 } if (P.mode === 'car' && P.car.mesh.userData.brake) P.car.mesh.userData.brake.visible = (inp.brake > 0 || inp.hand > 0) && Math.abs(P.car.speed) > .3 || Math.abs(P.car.speed) < .3 && !(inp.gas > 0);
  headL.visible = P.mode === 'car' && U.night.value > .3; if (headL.visible) { const c = P.car, [fx, fz] = c.fwd; headL.position.set(c.x + fx * 2, c.y + 1, c.z + fz * 2); headL.target.position.set(c.x + fx * 25, c.y, c.z + fz * 25); headL.target.updateMatrixWorld() }
  flashT -= dt; hudSet('flash', 'opacity', String(Math.max(0, flashT * 3)));
  updCam(dt); AU.update(dt, rpm, load, skid, siren ? 1 : 0, raining);
  { const cx = camera.position.x, cz = camera.position.z; for (const v of traffic.cars) carLOD(v, cx, cz); for (const v of parked) carLOD(v, cx, cz); for (const v of police) carLOD(v, cx, cz); for (const n of npcs) carLOD(n.v, cx, cz); if (myCar) carLOD(myCar, cx, cz) } blobBatch(scene);
  W.treeLOD(camera.position.x, camera.position.z); W.farChunks(camera, scene.fog && scene.fog.isFog ? scene.fog.far : 1e9); W.nearKit(camera, scene.fog && scene.fog.isFog ? scene.fog.far : 1e9);
  // 动态分辨率：必须在 render 之前改像素比。setPixelRatio 会改 canvas 尺寸并清空画布，放在 render 之后这一帧就会以全黑呈现（掉帧时闪黑）
  { const pr = dynRes.tick(rawDt, cap); if (pr) renderer.setPixelRatio(pr) }
  farCarSync(scene, camera, inShadowBox); hallLodSync(camera); lampBatch(scene, camera); peds.sync(camera, scene.fog ? scene.fog.far : 1e9); fogCullBegin(scene, camera, skyMesh.visible); renderer.render(scene, camera); fogCullEnd();
  // HUD
  hudT -= dt; if (hudT <= 0) { hudT = .1; const h = tod(); hudSet('clock', 't', `${String(Math.floor(h)).padStart(2, '0')}:${String(Math.floor(h % 1 * 60)).padStart(2, '0')}`); hudSet('cash', 't', '$' + SV.money); hudSet('stars', 'h', [1, 2, 3, 4, 5].map(i => `<i class="${i <= wanted ? 'on' : ''}">★</i>`).join('')); $('stars').classList.toggle('srch', searching());
    hudSet('spd', 'h', P.mode === 'car' ? `${Math.round(Math.abs(P.car.speed) * 3.6)}<small>km/h</small>` : '<small>步行</small>'); hudSet('dmg', 'width', (P.mode === 'car' ? (1 - P.car.dmg) * 100 : 100) + '%');
    let mt = ''; if (mission) { const m = mission; if (m.id === 'steal') mt = `🗝️ ${m.stage === 'find' ? '找到 ' + m.car.T.n : '开到 ' + m.dest.n} · 车况 ${Math.round((1 - (m.car.dmg || 0)) * 100)}%`; else if (m.id === 'taxi') mt = `🚕 ${m.stage === 'pick' ? '去接乘客' : '送到 ' + m.dest.n + ' · ' + (m.sat >= 70 ? '😀' : m.sat >= 35 ? '😟' : '😡') + Math.max(0, Math.round(m.sat)) + '%'} · ${m.n}/${m.total}`; else if (m.id === 'cop') mt = ev && ev.k === 'cop' ? `🚓 嫌犯 ${m.n + 1}/${m.total} · ${Math.round(Math.hypot(ev.v.x - me.x, ev.v.z - me.z))} m · 车况 ${Math.round((1 - (ev.v.dmg || 0)) * 100)}% · <b style="color:${ev.t < 15 ? '#f87171' : '#fde047'}">${Math.max(0, ev.t).toFixed(0)}s</b>` : `🚓 等待下一条警情… · ${m.n}/${m.total}`; else if (m.id === 'ems') mt = `🚑 ${m.stage === 'pick' ? '去接伤员' : '送到 ' + m.dest.n} · <b style="color:${m.left < 15 ? '#f87171' : '#fde047'}">${Math.max(0, m.left).toFixed(0)}s</b> · ${m.n}/${m.total}`; else if (m.id === 'deliv') mt = m.stage === 'shop' ? `🍔 去 ${m.shop.n} 取餐 · ${m.n}/${m.total}` : `🍔 送给顾客 · <b style="color:${m.left < 10 ? '#f87171' : '#fde047'}">${Math.max(0, m.left).toFixed(0)}s</b> · ${m.food >= 80 ? '🥡' : '💦'}${Math.round(m.food)}% · ${m.n}/${m.total}`; else mt = `🏁 ${m.n} · 检查点 ${m.i}/${m.R.pts.length - 1} · ${m.t.toFixed(1)}s` } else if (story.active) mt = story.hud(); else if (ev) mt = `${ev.k === 'van' ? '💰 运钞车' : '🚨 劫匪车'} · ${Math.round(Math.hypot(ev.v.x - me.x, ev.v.z - me.z))} m · 车况 ${Math.round((1 - (ev.v.dmg || 0)) * 100)}% · ${Math.max(0, ev.t).toFixed(0)}s`; else if (waypoint) mt = `📍 ${waypoint.label} · ${Math.round(Math.hypot(waypoint.x - me.x, waypoint.z - me.z))} m`;
    hudSet('mtext', 'h', mt); hudSet('mtext', 'display', mt ? '' : 'none'); hudSet('ctlCar', 'display', P.mode === 'car' ? '' : 'none'); document.body.classList.toggle('car', P.mode === 'car'); hudSet('steerBtns', 'display', P.mode === 'car' ? '' : 'none'); if (!$('bEnter').classList.contains('hot')) hudSet('bEnter', 't', P.mode === 'car' ? '下车' : '上车'); hudSet('mQuit', 'display', mission || story.active ? '' : 'none'); drawMini(); saveT -= .1; if (saveT <= 0) { saveT = 3; save() } }
 }
let lastNode = null, camT = 0, flashT = 0, lastHand = 0, saveT = 3, lastF = 0;
const headL = new THREE.SpotLight(0xfff4d0, 40, 70, .5, .5, 1.2); scene.add(headL, headL.target);
$('mQuit').onclick = () => { if (mission) failMission('已放弃'); if (story.active) story.abort('已放弃') };
$('helpX').onclick = () => { $('help').classList.add('hide'); SV.helped = 1; save() };
$('loading').classList.add('hide'); if (!SV.helped) $('help').classList.remove('hide');
// v186 first visit: the welcome toast fired at 1.5 s on top of the help page (the help text under it was unreadable) -> wait until help is closed.
{ const hi = () => toast('欢迎来到布里斯班！黄色光圈是工作，粉色是赛车，蓝色是车行'); setTimeout(() => { if (!TOAST_OV || $('help').classList.contains('hide')) hi(); else $('helpX').addEventListener('click', () => setTimeout(hi, 600), { once: true }) }, 1500) }
requestAnimationFrame(frame);


// ---------- 抢车 ----------
function jackCar(v) { const i = traffic.cars.indexOf(v); if (i >= 0) traffic.cars.splice(i, 1); v.ai = null; v.speed = 0; v.vx = v.vz = 0;
  const [fx, fz] = v.fwd; const dp = peds.spawnFar(P); dp.x = v.x - fz * 2.2; dp.z = v.z + fx * 2.2; dp.st = 'dodge'; dp.tt = 1.6; dp.vx = -fz * 6; dp.vz = fx * 6; dp.vy = 3; dp.y = 0; peds.list.push(dp);
  P.car = v; P.mode = 'car'; person.visible = false; AU.play('door_open', .6); setTimeout(() => AU.play('door_close', .7), 300);
  toast('🗝️ 抢了一辆' + v.T.n + (v.T.police ? '（警车！）' : '')); addHeat(v.T.police ? 2 : police.some(o => Math.hypot(o.x - v.x, o.z - v.z) < 80) ? 1.2 : .7); SV.stats.jacked = (SV.stats.jacked || 0) + 1; save();
  const nv = traffic.spawn(); traffic.respawnNear(nv, P.car) }
// ---------- 枪械 ----------
const GUNS = { pistol: { n: '手枪', ic: '🔫', price: 600, box: 48, boxP: 80, rate: .3, dmg: 34, range: 42, spread: .025, pel: 1, f: [900, 180] },
  smg: { n: '冲锋枪', ic: '🔫', price: 3200, box: 150, boxP: 160, rate: .085, dmg: 15, range: 34, spread: .07, pel: 1, f: [1300, 220] },
  shotgun: { n: '霰弹枪', ic: '💥', price: 4200, box: 30, boxP: 140, rate: .8, dmg: 20, range: 20, spread: .17, pel: 6, f: [500, 120] },
  rifle: { n: '步枪', ic: '🎯', price: 7800, box: 90, boxP: 220, rate: .14, dmg: 30, range: 80, spread: .02, pel: 1, f: [1100, 160] } };
SV.guns = SV.guns || {}; if (!SV.gunsInit) { SV.guns.pistol = 36; SV.gun = 'pistol'; SV.gunsInit = 1 }
P.hp = 100; let gunCd = 0, firing = false, hurtT = 0, lastShotT = -99;
const tracerMat = new THREE.LineBasicMaterial({ color: 0xffe9a8, transparent: true, opacity: .9 }); const tracers = [];
const flash = new THREE.Mesh(new THREE.SphereGeometry(.22, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffd27a })); flash.visible = false; scene.add(flash);
function tracer(a, b, col) { const g = new THREE.BufferGeometry().setFromPoints([a, b]); const l = new THREE.Line(g, col ? new THREE.LineBasicMaterial({ color: col, transparent: true, opacity: .9 }) : tracerMat); l.userData.t = .07; scene.add(l); tracers.push(l) }
function gunSound(g) { if (!AU.ctx || !SV.set.snd) return; AU.hiss(.09, g.f[0], g === GUNS.shotgun ? .5 : .32); AU.tone(g.f[1], .08, 'sine', .25, 50) }
function shootables() { const out = []; for (const p of peds.list) if (p.st === 'walk' || p.st === 'dodge') out.push({ o: p, x: p.x, z: p.z, r: .55, y: 1, k: 'ped' }); for (const v of traffic.cars) out.push({ o: v, x: v.x, z: v.z, r: 1.3, y: v.y + .8, k: 'car' }); for (const v of police) out.push({ o: v, x: v.x, z: v.z, r: 1.3, y: v.y + .8, k: 'cop' }); for (const o of officers) if (o.st === 'run') out.push({ o, x: o.x, z: o.z, r: .55, y: o.gy + 1, k: 'ped' }); for (const v of parked) if (v !== myCar) out.push({ o: v, x: v.x, z: v.z, r: 1.3, y: v.y + .8, k: 'car' }); if (heli.g.visible) out.push({ o: heli, x: heli.g.position.x, z: heli.g.position.z, r: 4, y: 46, k: 'heli' }); return out }
function fire() { const g = GUNS[SV.gun]; if (!g) return; if ((SV.guns[SV.gun] || 0) <= 0) { toast('没子弹了 · 去枪械店补给'); firing = false; return }
  gunCd = g.rate; SV.guns[SV.gun]--; lastShotT = clock.t; const src = P.mode === 'car' ? P.car : P; let h = src.h; const oy = (src.y || 0) + (P.mode === 'car' ? 1.4 : 1.35);
  const ox = src.x + Math.sin(h) * (P.mode === 'car' ? 2.6 : .7), oz = src.z + Math.cos(h) * (P.mode === 'car' ? 2.6 : .7);
  const T = shootables(); let aim = null, ad = 1e9; for (const t of T) { const dx = t.x - src.x, dz = t.z - src.z, d = Math.hypot(dx, dz); if (d > g.range || d < .5) continue; let da = Math.abs(((Math.atan2(dx, dz) - h + Math.PI * 3) % (Math.PI * 2)) - Math.PI); if (da > .5) continue; const sc = d * (1 + da * 3) * (t.k === 'ped' ? .9 : 1); if (sc < ad) { ad = sc; aim = t } }
  if (aim) h = Math.atan2(aim.x - src.x, aim.z - src.z); if (P.mode === 'foot') P.h = h;
  for (let k = 0; k < g.pel; k++) { const a = h + (Math.random() - .5) * 2 * g.spread; const dx = Math.sin(a), dz = Math.cos(a); let hit = null, hd = g.range;
    for (const t of T) { const rx = t.x - ox, rz = t.z - oz; const along = rx * dx + rz * dz; if (along < 0 || along > hd) continue; const perp = Math.abs(rx * dz - rz * dx); if (perp < t.r) { hd = along; hit = t } }
    for (let s = 2; s < hd; s += 1.5) if (W.inBuilding(ox + dx * s, oz + dz * s)) { hd = s; hit = null; break }
    const end = new THREE.Vector3(ox + dx * hd, hit ? hit.y : oy - hd * .01, oz + dz * hd); tracer(new THREE.Vector3(ox, oy, oz), end);
    if (hit) hitTarget(hit, g.dmg, dx, dz); else if (hd < g.range) spark(end.x, end.y, end.z) }
  flash.position.set(ox, oy, oz); flash.visible = true; flash.userData.t = .05; gunSound(g); shake = Math.max(shake, g === GUNS.shotgun ? .25 : .08);
  let wit = 0; for (const p of peds.list) { const d = Math.hypot(p.x - src.x, p.z - src.z); if (d < 30 && p.st === 'walk') { p.st = 'dodge'; p.tt = 1.2; const ux = (p.x - src.x) / (d || 1), uz = (p.z - src.z) / (d || 1); p.vx = ux * 7; p.vz = uz * 7; p.vy = 2; p.y = 0; wit++ } }
  if (wit || police.length) addHeat(.12) }
const sparks = []; function spark(x, y, z) { const s = new THREE.Mesh(flash.geometry, new THREE.MeshBasicMaterial({ color: 0xffc04a })); s.scale.setScalar(.5); s.position.set(x, y, z); s.userData.t = .12; scene.add(s); sparks.push(s) }
function hitTarget(t, dmg, dx, dz) { const o = t.o;
  if (t.k === 'heli') { o.hp -= dmg; spark(t.x, 46, t.z); if (o.hp <= 0) { o.g.visible = false; boom({ x: t.x, y: 40, z: t.z }); money(500, '击落直升机'); big('🚁 击落直升机', '+$500，通缉更高了', '#fca5a5'); addHeat(1); wanted = Math.min(5, wanted); heliCool = 60 } return }
  if (t.k === 'ped') { o.hp = (o.hp ?? 60) - dmg; spark(t.x, 1.2, t.z); if (o.hp <= 0) { o.st = 'down'; o.tt = 7; o.vx = dx * 3; o.vz = dz * 3; o.vy = 2; o.y = 0; o.hp = 60; addHeat(1.1); SV.stats.ko = (SV.stats.ko || 0) + 1 } else { o.st = 'dodge'; o.tt = 1; o.vx = dx * 6; o.vz = dz * 6; o.vy = 2; o.y = 0; addHeat(.4) } return }
  o.dmg = Math.min(1, (o.dmg || 0) + dmg / 420); spark(t.x, t.y, t.z); if (!(ev && ev.k !== 'van' && o === ev.v)) addHeat(t.k === 'cop' ? .6 : .15);
  if (o.dmg >= 1 && !o.broken) { o.broken = true; boom(o); if (t.k === 'cop') { toast('🚓 打坏了一辆警车'); addHeat(1) } } }
const smokes = [], smokeGeo = new THREE.SphereGeometry(.8, 6, 5); function boom(v) { AU.hiss(.6, 600, .4); AU.tone(60, .4, 'sine', .4, 30); shake = Math.max(shake, .5); for (let i = 0; i < 6; i++) { const s = new THREE.Mesh(smokeGeo, new THREE.MeshBasicMaterial({ color: 0x555555, transparent: true, opacity: .6, depthWrite: false })); s.position.set(v.x, v.y + 1.5, v.z); s.userData = { t: 1.6 + i * .3, vy: rr(1, 2.5), v }; scene.add(s); smokes.push(s) } if (v.ai) { v.ai.want = 0; v.ai.sp = 0 } }
function updGuns(dt) { gunCd -= dt; const g = GUNS[SV.gun]; gunHand.visible = !!g; if (g) gunHand.scale.z = SV.gun === 'pistol' ? .55 : SV.gun === 'rifle' ? 1.6 : 1.1; hudSet('bFire', 'display', g ? '' : 'none'); hudSet('bGun', 't', g ? g.ic + ' ' + (SV.guns[SV.gun] || 0) : '✊ 空手');
  if (g && firing && gunCd <= 0) fire();
  for (let i = tracers.length - 1; i >= 0; i--) { const l = tracers[i]; l.userData.t -= dt; if (l.userData.t <= 0) { scene.remove(l); l.geometry.dispose(); tracers.splice(i, 1) } }
  for (let i = sparks.length - 1; i >= 0; i--) { const s = sparks[i]; s.userData.t -= dt; s.scale.multiplyScalar(1 + dt * 6); if (s.userData.t <= 0) { scene.remove(s); s.material.dispose(); sparks.splice(i, 1) } }
  for (let i = smokes.length - 1; i >= 0; i--) { const s = smokes[i]; s.userData.t -= dt; s.position.y += s.userData.vy * dt; s.scale.multiplyScalar(1 + dt * .6); s.material.opacity = Math.max(0, s.userData.t * .35); if (s.userData.t <= 0) { scene.remove(s); s.material.dispose(); smokes.splice(i, 1); const v = s.userData.v; if (v.broken && Math.hypot(v.x - P.x, v.z - P.z) < 200 && smokes.length < 40 && rnd() < .5) { const n2 = s.clone(); n2.material = s.material.clone(); n2.material.opacity = .5; n2.position.set(v.x, v.y + 1.4, v.z); n2.scale.setScalar(1); n2.userData = { t: 2, vy: 1.5, v }; scene.add(n2); smokes.push(n2) } } }
  if (flash.visible) { flash.userData.t -= dt; if (flash.userData.t <= 0) flash.visible = false }
  // 警察开枪（3 星以上）
  if (wanted >= 3) { const tg = P.mode === 'car' ? P.car : P; for (const v of police) { if (v.broken) continue; v.gunT = (v.gunT || rr(.5, 1.5)) - dt; const d = Math.hypot(v.x - tg.x, v.z - tg.z); if (v.gunT <= 0 && d < 45 && canSee(v, tg)) { v.gunT = rr(1, 1.8); tracer(new THREE.Vector3(v.x, v.y + 1.4, v.z), new THREE.Vector3(tg.x + rr(-1, 1), (tg.y || 0) + 1.2, tg.z + rr(-1, 1)), 0xff9a7a); AU.hiss(.07, 1000, .18); if (rnd() < (P.mode === 'car' ? .45 : .6)) hurt(P.mode === 'car' ? 4 : 9) } } }
  if (clock.t - hurtT > 6 && P.hp < 100) P.hp = Math.min(100, P.hp + dt * 4); $('hpI').style.width = P.hp + '%'; $('hpBar').style.opacity = P.hp < 100 || wanted >= 3 ? 1 : .35;
  for (const v of traffic.cars) if (v.broken && v.ai) { v.ai.want = 0; v.ai.sp = 0 } }
function hurt(d) { P.hp -= d; hurtT = clock.t; buzz(Math.round(Math.min(50, 15 + d * 2))); const f = $('hurt'); f.classList.remove('on'); void f.offsetWidth; f.classList.add('on'); if (P.mode === 'car') P.car.dmg = Math.min(1, P.car.dmg + d / 300); if (P.hp <= 0) wasted() }
function wasted() { const fine = Math.min(SV.money, 300 + wanted * 150); money(-fine, '医药费'); wanted = 0; heat = 0; bustT = 0; P.hp = 100; if (SV.guns[SV.gun]) SV.guns[SV.gun] = Math.floor(SV.guns[SV.gun] / 2); buzz([90, 70, 160], 1); big('WASTED', '在皇家布里斯班医院醒来 · 医药费 $' + fine, '#f87171'); if (mission) failMission('你倒下了'); if (story.active) story.abort('你倒下了');
  const hp = LL(-27.4490, 153.0278); const n = nearestNode(hp.x, hp.z); const nb = nodes[n.out[0] ?? n.edges[0]]; const [wx, wz, wh] = nb ? lanePos(n, nb, .3) : [n.x, n.z, myCar.h]; if (myCar.wreck) newMyCar(wx, wz, wh); respawnCar(wx, wz, wh, n.y); myCar.dmg = 0; for (const v of police.slice()) { v.remove(scene); police.splice(police.indexOf(v), 1) } save() }
// ---------- 车辆报废：车况低于 40% 冒白烟，低于 15% 冒黑烟，归零起火，6 秒后爆炸 ----------
let burn = null, smkT = 0, myCarDue = 0;
let flame = null; // 火焰：5 片加色混合的火舌精灵（无实时光源，避免手机上整场景着色器重编译）
const fireTex = (() => { const cv = document.createElement('canvas'); cv.width = 64; cv.height = 128; const g = cv.getContext('2d'); const gr = g.createRadialGradient(32, 92, 2, 32, 80, 46); gr.addColorStop(0, 'rgba(255,250,215,1)'); gr.addColorStop(.25, 'rgba(255,200,80,.95)'); gr.addColorStop(.55, 'rgba(255,110,20,.75)'); gr.addColorStop(1, 'rgba(200,40,0,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(32, 2); g.bezierCurveTo(52, 40, 62, 78, 58, 100); g.bezierCurveTo(54, 124, 10, 124, 6, 100); g.bezierCurveTo(2, 78, 12, 40, 32, 2); g.fill(); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t })();
const fireMat = new THREE.SpriteMaterial({ map: fireTex, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false });
const fireG = new THREE.Group(); for (let i = 0; i < 5; i++) { const sp = new THREE.Sprite(fireMat); sp.userData.o = [Math.sin(i * 2.4) * .45 * (i > 0), Math.cos(i * 2.4) * .35 * (i > 0), i * 1.7]; fireG.add(sp) } fireG.visible = false; scene.add(fireG);
function placeFire(dt) { if (!flame) { fireG.visible = false; return } const v = flame.v, k = flame.k; flame.t -= dt; if (flame.t <= 0) { flame = null; fireG.visible = false; return } const [fx, fz] = v.fwd, f = v.T.len * (v.wreck ? .05 : .3); fireG.visible = true; fireG.position.set(v.x + fx * f, v.y + (v.wreck ? .9 : 1), v.z + fz * f);
  const fade = Math.min(1, flame.t / 2); for (const sp of fireG.children) { const [ox, oz, ph] = sp.userData.o; const w = (sp === fireG.children[0] ? 1.15 : .75) * k * fade; const fl = 1 + Math.sin(clock.t * 19 + ph) * .14 + Math.sin(clock.t * 31 + ph * 2) * .1; sp.scale.set(w * fl, w * 2 * (2 - fl), 1); sp.position.set(ox * k, w * .9 + Math.sin(clock.t * 7 + ph) * .08, oz * k) } }
function charWreck(v) { v.setPaint && v.setPaint(0x15120f); v.mesh.traverse(o => { if (!o.isMesh || !o.material) return; const one = !Array.isArray(o.material); const nm = (one ? [o.material] : o.material).map(mt => { if (!mt || (mt.userData && mt.userData.paint)) return mt; const c = mt.clone(); c.userData = mt.userData; if (c.color) c.color.multiplyScalar(.16); if (c.emissive) c.emissive.setScalar(0); if (c.map && c.color) c.color.multiplyScalar(.7); return c }); o.material = one ? nm[0] : nm }); for (const k of ['brake', 'siren']) { const m = v.mesh.userData[k]; if (m) [].concat(m).forEach(x => { if (x) x.visible = false }) } }
function puff(v, col, t, sc) { if (smokes.length >= 40) return; const [fx, fz] = v.fwd, f = v.T.len * .34; const s = new THREE.Mesh(smokeGeo, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: .5, depthWrite: false })); s.scale.setScalar(sc); s.position.set(v.x + fx * f + rr(-.3, .3), v.y + 1.35, v.z + fz * f + rr(-.3, .3)); s.userData = { t, vy: rr(1.6, 2.6), v }; scene.add(s); smokes.push(s) }
function newMyCar(x, z, h, y) { const old = myCar; old.mine = false; old.parked = true; if (!parked.includes(old)) parked.push(old); myCar = null; spawnMyCar(x, z, h); myCar.y = y ?? ground(x, z); myCar.place(); myCarDue = 0 }
function updWreck(dt) {
  const c = P.mode === 'car' ? P.car : null;
  if (c && !c.broken && c.dmg >= .6) { smkT -= dt; if (smkT <= 0) { smkT = c.dmg >= .85 ? .16 : .38; puff(c, c.dmg >= .85 ? 0x2b2b2b : 0xb0b0b0, c.dmg >= .85 ? 1.5 : 1.1, c.dmg >= .85 ? .85 : .65) } if (c.dmg >= .85 && !c._warn) { c._warn = 1; toast('⚠️ 车快不行了——去 🔧 车行修车或紫色喷漆房') } }
  placeFire(dt);
  if (c && !c.broken && c.dmg >= 1 && !burn) { burn = { v: c, t: 6 }; flame = { v: c, t: 1e9, k: .8 }; big('🔥 车着火了！', '6 秒内下车跑开', '#fb923c'); buzz([80, 60, 80], 1); AU.hiss(.5, 400, .25) }
  if (burn) { const v = burn.v; if (v.dmg < 1 || v.broken) { burn = null; flame = null; fireG.visible = false } else {
    burn.t -= dt; flame.k = .75 + (6 - burn.t) * .06;
    smkT -= dt; if (smkT <= 0) { smkT = .12; puff(v, 0x1e1e1e, 1.8, .6) } if (P.mode === 'car' && P.car === v && Math.floor(burn.t) !== Math.floor(burn.t + dt)) AU.tone(980, .07, 'square', .07);
    if (burn.t <= 0) { burn = null; v.broken = true; v.wreck = true; v.speed = 0; v.vx = v.vz = 0; boom(v); charWreck(v); flame = { v, t: 12, k: 1.3 }; shake = Math.max(shake, .9); buzz([140, 60, 200], 1); SV.stats.wrecked = (SV.stats.wrecked || 0) + 1;
      for (const p of peds.list) { const d = Math.hypot(p.x - v.x, p.z - v.z); if (d < 12 && p.st === 'walk') { p.st = 'dodge'; p.tt = 1.4; p.vx = (p.x - v.x) / (d || 1) * 8; p.vz = (p.z - v.z) / (d || 1) * 8; p.vy = 3; p.y = 0 } }
      const inside = P.mode === 'car' && P.car === v; if (inside) toggleCar(); const d = Math.hypot(P.x - v.x, P.z - v.z), dmg = inside ? 55 : d < 8 ? Math.round(45 - d * 5) : 0;
      if (mission && mission.id === 'steal' && mission.car === v) failMission('目标车烧毁了');
      if (v === myCar) { myCarDue = 25; toast('🚗 你的车烧毁了 · 保险 25 秒后送一辆新的来（免赔额 $250）') }
      big('💥 车炸了', inside ? '被气浪掀出车外' : dmg ? '离得太近，被炸伤了' : '幸好跑得够远', '#fb923c'); if (dmg > 0) hurt(dmg) } } }
  { const cd = burn && P.mode === 'car' && P.car === burn.v ? Math.max(1, Math.ceil(burn.t)) : 0, be = $('bEnter'); if (cd) { if (hudSet('bEnter', 'h', '下车<br>🔥' + cd)) be._hv.t = null } else if (be._hv && be._hv.h) be._hv.h = null; be.classList.toggle('hot', !!cd) }
  if (myCar && myCar.wreck) { myCarDue -= dt; if (myCarDue <= 0 && !(P.mode === 'car' && P.car === myCar)) { const n = nearestNode(P.x, P.z); const nb = n && nodes[n.out[0] ?? n.edges[0]]; if (n && nb) { const [wx, wz, wh] = lanePos(n, nb, .5); newMyCar(wx, wz, wh, n.y); const fee = Math.min(SV.money, 250); if (fee) money(-fee, '保险免赔额'); toast('🚗 保险公司送来了新车（小地图上离你最近的路口）'); save() } else myCarDue = 3 } } }
$('bFire').addEventListener('pointerdown', e => { e.preventDefault(); AU.init(); firing = true }); for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) $('bFire').addEventListener(ev, () => firing = false);
tap('bGun', () => { const own = ['', ...Object.keys(GUNS).filter(k => SV.guns[k] != null)]; SV.gun = own[(own.indexOf(SV.gun) + 1) % own.length]; save(); toast(SV.gun ? GUNS[SV.gun].n + ' · 子弹 ' + SV.guns[SV.gun] : '收起武器') });
addEventListener('keydown', e => { if (e.code === 'KeyJ' || e.code === 'KeyK') firing = true; if (e.code === 'KeyQ') $('bGun').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })) }); addEventListener('keyup', e => { if (e.code === 'KeyJ' || e.code === 'KeyK') firing = false });
function openGunShop() { const o = $('panel'); o.classList.remove('hide'); o.scrollTop = 0; const render = () => { o.innerHTML = `<div class="ph"><b>🔫 福地谷枪械店</b><span>💰 $${SV.money}</span><button id="gX">关闭</button></div><div class="grid">${Object.entries(GUNS).map(([k, g]) => { const own = SV.guns[k] != null; return `<div class="card ${SV.gun === k ? 'sel' : ''}"><b>${g.ic} ${g.n}</b><small>伤害 ${g.dmg}${g.pel > 1 ? '×' + g.pel : ''} · 射速 ${Math.round(1 / g.rate)}/秒 · 射程 ${g.range}m${own ? ' · 子弹 ' + SV.guns[k] : ''}</small>${own ? `<button data-ammo="${k}">子弹 +${g.box}　$${g.boxP}</button>` : `<button data-buy="${k}">购买 $${g.price}</button>`}</div>` }).join('')}</div><div class="row"><small style="opacity:.75">开火键在右下角，会自动瞄准前方最近的目标。开枪会被通缉，3 星以上警察会还击。</small></div>`;
    $('gX').onclick = () => o.classList.add('hide');
    o.querySelectorAll('[data-buy]').forEach(b => b.onclick = () => { const k = b.dataset.buy, g = GUNS[k]; if (SV.money < g.price) { toast('钱不够'); return } money(-g.price, g.n); SV.guns[k] = g.box; SV.gun = k; save(); render() });
    o.querySelectorAll('[data-ammo]').forEach(b => b.onclick = () => { const k = b.dataset.ammo, g = GUNS[k]; if (SV.money < g.boxP) { toast('钱不够'); return } money(-g.boxP, '子弹'); SV.guns[k] += g.box; save(); render() }) }; render() }
// ---------- 车辆回收订单 ----------
const STEAL = [['sport', 900], ['super', 2200], ['lux', 1400], ['suv', 700], ['ute', 600]];
function startSteal() { const [type, base] = pick(STEAL); const c = P.mode === 'car' ? P.car : P; const cand = edges.filter(e => e.c >= 5 && e.c <= 7 && e.L > 25 && e.y < .3 && (() => { const d = Math.hypot(nodes[e.a].x - c.x, nodes[e.a].z - c.z); return d > 450 && d < 1300 })()); const e = pick(cand.length ? cand : edges.filter(e => e.c >= 5));
  const A = nodes[e.a], B = nodes[e.b]; const [x, z, h] = lanePos(A, B, .5, e.w / 2 - 1.1); const v = new Vehicle(scene, type, pick(PAINTS), x, z, h); v.parked = true; parked.push(v);
  const D = LL(-27.46420, 153.03580); const dn = nearestNode(D.x, D.z); mission = { id: 'steal', stage: 'find', car: v, base, dest: { x: dn.x, z: dn.z, n: '霍华德史密斯码头 仓库' } }; setGoal(x, z, '目标：' + v.T.n); big('🗝️ 车辆回收订单', `找到那辆${v.T.n}，开到码头仓库。车越完好赏金越高（$${base}）`) }
function updSteal(dt) { const m = mission; if (!m || m.id !== 'steal') return; const c = P.mode === 'car' ? P.car : P;
  if (m.stage === 'find' && P.mode === 'car' && P.car === m.car) { m.stage = 'deliver'; setGoal(m.dest.x, m.dest.z, m.dest.n); if (!m.got) { m.got = 1; addHeat(.6) } toast(m.got > 1 ? '回到车上了，继续开去码头仓库' : '上车了！开去码头仓库'); m.got = 2 }
  // 交货必须人在目标车里：下车走去仓库不算（以前下车后 P.car 还指着目标车，走到仓库就能远程交货、车凭空消失）
  if (m.stage === 'deliver' && (P.mode !== 'car' || P.car !== m.car)) { m.stage = 'find'; setGoal(m.car.x, m.car.z, '目标：' + m.car.T.n); toast(P.mode === 'car' ? '你换车了，要开回那辆' + m.car.T.n : '下车了 · 要开着那辆' + m.car.T.n + '去交货') }
  if (m.stage === 'deliver' && Math.hypot(m.dest.x - c.x, m.dest.z - c.z) < 14 && Math.abs(P.car.speed) < 3) { const pay = Math.round(m.base * (1 - (m.car.dmg || 0) * .7)); money(pay, '回收赏金'); big('交货完成', `车况 ${Math.round((1 - (m.car.dmg || 0)) * 100)}% · $${pay}`); SV.stats.stolen = (SV.stats.stolen || 0) + 1; P.mode = 'foot'; P.x = c.x + 3; P.z = c.z; person.visible = true; m.car.remove(scene); const pi = parked.indexOf(m.car); if (pi >= 0) parked.splice(pi, 1); P.car = myCar; mission = null; clearGoal(); save() } }


// ---------- 玩法升级：喷漆店 / 路障 / 直升机 / 房产 / 随机事件 ----------
const SPRAY = [['米尔顿喷漆房', -27.46920, 153.00720], ['伍伦加巴喷漆房', -27.48700, 153.03380]].map(([n, la, lo]) => ({ n, ...SN(la, lo) }));
const sprayM = SPRAY.map(s => { const g = new THREE.Mesh(new THREE.CylinderGeometry(4.5, 4.5, 6, 24, 1, true), markerMat(0xa78bfa)); g.position.set(s.x, 3, s.z); scene.add(g); return g });
let sprayCd = 0;
// 固定测速相机：主干道上看得见的测速杆（小地图橙色方块），超过 110 km/h 驶过才开罚单；正式比赛期间（封路）不拍
const SPEED_LIM = 110, CAMS = (() => { const out = [], R = (BX1 - BX0) / 2 - 60, R2 = (BZ1 - BZ0) / 2 - 60, mx0 = (BX0 + BX1) / 2, mz0 = (BZ0 + BZ1) / 2;
  const cand = edges.filter(e => e.car && e.c >= 2 && e.c <= 4 && e.L >= 45 && e.y < .3 && !e.br && !e.wet && nodes[e.a].y < .3 && nodes[e.b].y < .3).sort((a, b) => b.L - a.L || a.id - b.id);
  for (const e of cand) { if (out.length >= 10) break; const A = nodes[e.a], B = nodes[e.b], mx = (A.x + B.x) / 2, mz = (A.z + B.z) / 2; if (Math.abs(mx - mx0) > R || Math.abs(mz - mz0) > R2 || Math.hypot(mx - start.x, mz - start.z) < 150 || out.some(o => Math.hypot(o.x - mx, o.z - mz) < 420)) continue;
    let spot = null; for (const sd of [1, -1]) { const [px, pz, h] = lanePos(A, B, .5, sd * (e.w / 2 + 1.4)); if (!inBuilding(px, pz) && !inRiver(px, pz)) { spot = { px, pz, h, sd }; break } } if (!spot) continue;
    out.push({ x: mx, z: mz, ...spot, n: e.name || '', t: 0, w: 0 }) } return out })();
{ const n = CAMS.length, pole = new THREE.InstancedMesh(new THREE.CylinderGeometry(.11, .14, 5.4, 6).translate(0, 2.7, 0), new THREE.MeshLambertMaterial({ color: 0x8a9096 }), n),
    box = new THREE.InstancedMesh(new THREE.BoxGeometry(.62, .58, 1.05).translate(0, 5.3, 0), new THREE.MeshLambertMaterial({ color: 0xf2c230 }), n), lens = new THREE.InstancedMesh(new THREE.BoxGeometry(.5, .4, .06).translate(0, 5.28, -.55), new THREE.MeshBasicMaterial({ color: 0x0b0f14 }), n), o = new THREE.Object3D();
  CAMS.forEach((k, i) => { o.position.set(k.px, 0, k.pz); o.rotation.set(0, k.h, 0); o.updateMatrix(); pole.setMatrixAt(i, o.matrix); box.setMatrixAt(i, o.matrix); lens.setMatrixAt(i, o.matrix) }); for (const m of [pole, box, lens]) { m.computeBoundingSphere(); scene.add(m) } }
function updSpeedCams(c, dt) { const kmh = Math.abs(c.speed) * 3.6, off = mission && mission.id.startsWith('race'), fx = Math.sin(c.h), fz = Math.cos(c.h);
  for (const k of CAMS) { k.t -= dt; k.w -= dt; const dx = k.x - c.x, dz = k.z - c.z, d = Math.hypot(dx, dz); if (d > 160) continue;
    if (!off && d < 14 && kmh > SPEED_LIM && k.t <= 0 && onRoad(c.x, c.z)) { k.t = 8; SV.stats.fines++; money(-120, '超速罚单'); flashT = .3; AU.tone(1500, .1, 'square', .1); toast('📸 测速相机：' + Math.round(kmh) + ' km/h（限速 ' + SPEED_LIM + '）') }
    else if (!off && d > 25 && d < 110 && kmh > SPEED_LIM - 15 && k.w <= 0 && (dx * fx + dz * fz) / d > .85) { k.w = 20; toast('📸 前方测速点' + (k.n ? ' · ' + k.n : '') + '，限速 ' + SPEED_LIM) } } }
function updSpray(dt) { sprayCd -= dt; if (P.mode !== 'car' || sprayCd > 0) return; for (const s of SPRAY) if (Math.hypot(s.x - P.car.x, s.z - P.car.z) < 5.5 && Math.abs(P.car.speed) < 4) { sprayCd = 8; const fee = wanted ? 250 * wanted : 100; if (SV.money < fee) { toast('喷漆要 $' + fee + '，钱不够'); return } money(-fee, '喷漆'); const pal = PAINTS.filter(p => p !== P.car.paint); P.car.dmg = 0; if (P.car.setPaint) P.car.setPaint(pick(pal)); const had = wanted; wanted = 0; heat = 0; bustT = 0; big('🎨 焕然一新', had ? '换了颜色，警察认不出你了' : '车已修好'); return } }
// 路障（3 星以上）
let blockT = 0;
function updRoadblock(dt) { if (wanted < 3 || searching()) return; blockT -= dt; if (blockT > 0) return; blockT = 26 - wanted * 2; const t = P.mode === 'car' ? P.car : P; const fx = Math.sin(t.h), fz = Math.cos(t.h); let best = null, bs = -1;
  for (const e of carEdges()) { const A = nodes[e.a]; if (A.y > .5) continue; const dx = A.x - t.x, dz = A.z - t.z, d = Math.hypot(dx, dz); if (d < 110 || d > 210) continue; const c = (dx * fx + dz * fz) / d; if (c > .92 && c > bs) { bs = c; best = e } } if (!best) return;
  const A = nodes[best.a], B = nodes[best.b], h = Math.atan2(B.x - A.x, B.z - A.z) + Math.PI / 2; for (const o of [-1, 1]) { const [x, z] = lanePos(A, B, .4, o * best.w * .22); const v = new Vehicle(scene, 'police', 0xffffff, x, z, h + (o > 0 ? .15 : -.15)); v.y = A.y; v.place(); v.cop = { t: 0 }; v.block = 45; police.push(v) } toast('🚧 前方有警方路障！') }
// 警用直升机（4 星以上）
const heli = (() => { const g = new THREE.Group(); const body = new THREE.Mesh(new THREE.SphereGeometry(1.6, 12, 8), new THREE.MeshStandardMaterial({ color: 0x1e3a8a, metalness: .4, roughness: .4 })); body.scale.set(1, .9, 1.7); g.add(body); const tail = new THREE.Mesh(new THREE.BoxGeometry(.35, .35, 5), new THREE.MeshLambertMaterial({ color: 0xf1f5f9 })); tail.position.set(0, .3, -4); g.add(tail); const rot = new THREE.Mesh(new THREE.BoxGeometry(9, .06, .35), new THREE.MeshLambertMaterial({ color: 0x111111 })); rot.position.y = 1.6; g.add(rot); const rot2 = rot.clone(); rot2.rotation.y = Math.PI / 2; rot.add(rot2);
  const beam = new THREE.Mesh(new THREE.ConeGeometry(9, 46, 20, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff6d0, transparent: true, opacity: .12, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); beam.position.y = -23; g.add(beam); g.visible = false; scene.add(g); return { g, rot, beam, hp: 0, x: 0, z: 0 } })();
let heliCool = 0;
function updHeli(dt) { heliCool -= dt; const t = P.mode === 'car' ? P.car : P; if (wanted >= 4 && (heli.g.visible || heliCool <= 0)) { if (!heli.g.visible) { heli.g.visible = true; heli.hp = 260; heli.x = t.x - 200; heli.z = t.z - 200; toast('🚁 警用直升机来了') }
    heli.x += (t.x - heli.x) * Math.min(1, dt * .5); heli.z += (t.z - heli.z) * Math.min(1, dt * .5); heli.g.position.set(heli.x + Math.sin(clock.t * .4) * 10, 46, heli.z + Math.cos(clock.t * .4) * 10); heli.g.rotation.y = Math.atan2(t.x - heli.x, t.z - heli.z); heli.rot.rotation.y += dt * 25; heli.beam.visible = U.night.value > .3; lostT = Math.min(lostT, 2);
    if (AU.ctx && SV.set.snd && rnd() < dt * 8) AU.hiss(.05, 180, .05) } else heli.g.visible = false }
// 房产（收租箱）：游戏里每过 1 小时（约 6.7 分钟）房租进收租箱，最多攒 8 小时；开到/走到自己的房子旁停下自动收取并存档。
// 旧版按游戏日午夜付租：一天要玩 160 分钟、每次开游戏又从 9:00 开始，买了房几乎收不到钱。inc = 每游戏小时收入
const PROPS = [['南岸河景公寓', -27.47950, 153.01920, 8000, 150], ['新农场昆士兰老宅', -27.46730, 153.04720, 15000, 280], ['CBD 顶层豪宅', -27.47120, 153.02700, 40000, 750]].map(([n, la, lo, price, inc], i) => ({ i, n, price, inc, cap: inc * 8, ...SN(la, lo) }));
SV.props = SV.props || []; SV.till = SV.till || {}; let lastPropT = time;
const propM = PROPS.map(p => { const g = new THREE.Mesh(new THREE.CylinderGeometry(3, 3, 7, 20, 1, true), markerMat(0x22d3ee)); g.position.set(p.x, 3.5, p.z); scene.add(g); return g });
const tillOf = p => Math.floor(SV.till[p.i] || 0);
function updProps(dt) { const dm = time - lastPropT, gm = dm > 0 && dm < 2 ? dm : 0; lastPropT = time; // 游戏分钟（setTime 跳时不算）
  for (const p of PROPS) if (SV.props.includes(p.i)) { const was = SV.till[p.i] || 0, t = Math.min(p.cap, was + p.inc * gm / 60); SV.till[p.i] = t; if (was < p.cap && t >= p.cap) toast('🏠 ' + p.n + ' 的收租箱满了（$' + p.cap + '），回去收一下') }
  const c = P.mode === 'car' ? P.car : P; let near = null; PROPS.forEach((p, i) => { propM[i].rotation.y += dt; const d = Math.hypot(p.x - c.x, p.z - c.z); if (d < 6 && Math.abs(c.speed || 0) < 4) near = p; else if (d > 15) p._saved = 0 });
  const pb = $('propBox'); if (near && !mission) { const own = SV.props.includes(near.i); if (own && !near._saved) { near._saved = 1; const got = tillOf(near); if (got > 0) { SV.till[near.i] -= got; money(got, '房租'); AU.tone(880, .1, 'triangle', .1) } parkSave(); save(); toast(got > 0 ? '🏠 收到 ' + near.n + ' 房租 +$' + got + ' · 💾 已存档' : '💾 已在 ' + near.n + ' 存档') }
    hudHide('propBox', false); const pbNew = hudSet('propBox', 'h', `<b>🏠 ${near.n}</b><small>${own ? '你的房产 · 每游戏小时 +$' + near.inc + ' · 收租箱 $' + tillOf(near) + '/' + near.cap : '售价 $' + near.price + ' · 每游戏小时 +$' + near.inc + '（约 7 分钟）'}</small>${own ? '' : '<button id="pBuy">买下</button>'}`); if (pbNew) { const b = $('pBuy'); if (b) b.onpointerdown = e => { e.stopPropagation(); if (SV.money < near.price) { toast('钱不够'); return } money(-near.price, near.n); SV.props.push(near.i); SV.till[near.i] = 0; near._saved = 1; save(); big('🏠 买下了！', near.n + ' · 每游戏小时 +$' + near.inc + '，回来收租') } }
    if (pbNew || pbTop !== pbTopKey()) pbPlace(pb) } else if (pbTop !== null) { hudHide('propBox', true); pbTop = null; document.body.classList.remove('pbx') } else hudHide('propBox', true)
  // (29) job card + property box at once (duty car parked at a property, job marker next to one): compact one-row box at the top, job card capped below it
  { const both = !$('job').classList.contains('hide') && !pb.classList.contains('hide'); if (both !== jpbOn) { jpbOn = both; document.body.classList.toggle('jpb', both); if (pbTop !== null) pbPlace(pb) } } }
// 随机街头事件
let evT = 60, ev = null;
// 事件车头顶的倒锥标记（运钞车金色 / 劫匪车红色）+ 小地图边缘指向 + HUD 距离；撞也能撞停（运钞车装甲，撞击伤害减半）；开枪/撞劫匪车不算犯罪
const evMark = new THREE.Mesh(new THREE.ConeGeometry(.9, 1.8, 4).rotateX(Math.PI), new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: .85, depthWrite: false })); evMark.visible = false; scene.add(evMark);
// (27) 撞击伤害：每次最多 40%，同一辆车 0.7 s 内只算一次（贴着蹭/连环弹不再叠加），一次硬撞不再直接撞停嫌犯
function evRam(o, rel) { if (!ev || o !== ev.v || o.broken || rel <= 4) return false; if (clock.t - (o._ramT ?? -9) < .7) return ev.k !== 'van'; o._ramT = clock.t; o.dmg = Math.min(1, (o.dmg || 0) + Math.min(.4, rel * .03) * (o.dmgK || 1)); spark(o.x, o.y + 1, o.z); if (o.dmg >= 1) { o.broken = true; boom(o) } return ev.k !== 'van' }
function evEnd() { if (ev && ev.v) { ev.v.flee = 0; ev.v.pin = 0 } ev = null; evMark.visible = false }
function evMarkAt(v, dt) { evMark.visible = true; evMark.position.set(v.x, (v.y || 0) + 4.2 + Math.sin(clock.t * 4) * .35, v.z); evMark.rotation.y += dt * 2.5 }
function updEvents(dt) { if (ev && ev.k === 'cop') { if (!mission || mission.id !== 'cop') evEnd(); else evMarkAt(ev.v, dt); return } if (ev) { ev.t -= dt; const v = ev.v, got = v.broken || P.car === v; if (!traffic.cars.includes(v) && !got) { evEnd(); return }
    if (got) { if (ev.k === 'van') { money(1500, '运钞车现金'); addHeat(2); big('💰 抢到运钞车', '+$1500，通缉 +2') } else { money(600, '见义勇为'); SV.stats.robStop = (SV.stats.robStop || 0) + 1; big('👮 拦下劫匪', '+$600 奖金') } evEnd(); return }
    const me = P.mode === 'car' ? P.car : P; if (ev.t <= 0 || Math.hypot(v.x - me.x, v.z - me.z) > 640) { toast(ev.k === 'van' ? '运钞车开走了' : '劫匪逃脱了'); evEnd(); return }
    evMarkAt(v, dt); return }
  if (mission || story.active) return; evT -= dt; if (evT > 0) return; evT = rr(70, 130); const van = rnd() < .5, v = van ? traffic.spawn(null, 'van', 0xecf0f1) : traffic.spawn(); traffic.respawnNear(v, P.mode === 'car' ? P.car : P); evMark.material.color.setHex(van ? 0xfacc15 : 0xef4444);
  if (van) { ev = { k: 'van', v, t: 90 }; v.dmgK = .5; v.pin = 1; toast('💰 附近出现运钞车（金色标记）！打坏或撞坏它就能抢钱（会被通缉）') } else { ev = { k: 'rob', v, t: 90 }; v.flee = 22; toast('🚨 一辆劫匪车在逃（红色标记）！撞停或打坏它领赏金') } }

// ---------- 河城巡游 + 停车存档（来自交接包）----------
const VISITS = [
  ['南岸画廊与河畔', '沿文化中心转入南岸，在河边停车。', [['文化中心', -27.47245, 153.01825], ['格雷街', -27.476, 153.0199], ['南岸河畔', -27.4816, 153.0230]]],
  ['钟楼到故事桥', '从市中心沿河兜风，经福地谷驶向袋鼠角。', [['市政厅', -27.4686, 153.0233], ['海关大楼', -27.4650, 153.0308], ['福地谷', -27.4584, 153.0333], ['故事桥南端', -27.4694, 153.0356]]],
  ['西区慢行', '穿过南布里斯班，去西区街角收车。', [['墨尔本街', -27.4744, 153.0155], ['Boundary Street', -27.4805, 153.0124], ['Vulture Street', -27.4804, 153.0092]]]];
let trip = null;
const tourNode = s => { const p = LL(s[1], s[2]); return nearestNode(p.x, p.z) };
function tourMark() { const st = VISITS[trip.r][2][trip.i], p = tourNode(st); setGoal(p.x, p.z, (trip.i + 1) + '/' + VISITS[trip.r][2].length + ' · ' + st[0]) }
function tourTick() { if (!trip) return; if (mission || story.active) { trip = null; SV.tour = null; return } const stops = VISITS[trip.r][2], p = tourNode(stops[trip.i]), c = P.mode === 'car' ? P.car : P;
  if (Math.hypot(p.x - c.x, p.z - c.z) < 29) { if (++trip.i >= stops.length) { SV.drivesDone = SV.drivesDone || {}; SV.drivesDone[trip.r] = (SV.drivesDone[trip.r] || 0) + 1; big('巡游完成', VISITS[trip.r][0]); trip = null; clearGoal() } else { toast('已打卡 · ' + stops[trip.i - 1][0]); tourMark() } SV.tour = trip; save() }
  else if (!waypoint || !waypoint.label?.startsWith((trip.i + 1) + '/' + stops.length + ' · ')) { trip = null; SV.tour = null; save() } }
$('tripExit').onclick = () => $('journey').classList.add('hide');
$('tourBtn').onclick = () => { $('journey').classList.remove('hide'); const list = $('tripList'); list.replaceChildren();
  VISITS.forEach(([name, about, stops], r) => { const b = document.createElement('button'), h = document.createElement('strong'), s = document.createElement('span'); h.textContent = name + ' · ' + stops.length + ' 站' + (SV.drivesDone?.[r] ? '　✓' : ''); s.textContent = about; b.append(h, s); list.append(b); b.disabled = !!mission || story.active;
    b.onclick = () => { trip = { r, i: 0 }; SV.tour = trip; tourMark(); save(); $('map').classList.add('hide'); $('journey').classList.add('hide'); toast('巡游已开始 · ' + name) } });
  $('tripNote').textContent = mission || story.active ? '完成或结束当前任务后即可开始巡游。' : trip ? '进行中 · ' + VISITS[trip.r][0] : '按顺序驶近每站即可打卡。';
  if (trip) { const b = document.createElement('button'); b.textContent = '结束当前巡游'; list.append(b); b.onclick = () => { trip = null; SV.tour = null; clearGoal(); save(); $('journey').classList.add('hide') } } };
function parkSave() { if (!myCar || mission || story.active) return; const v = P.mode === 'car' ? P.car : myCar; if (!v || !Number.isFinite(v.x) || (inRiver(v.x, v.z) && v.y < .8)) return; SV.lastParking = { x: v.x, z: v.z, h: v.h, y: v.y || 0 } }
function restoreParking() { const p = SV.lastParking; if (p && [p.x, p.z, p.y, p.h].every(Number.isFinite) && p.x > BX0 + 20 && p.x < BX1 - 20 && p.z > BZ0 + 20 && p.z < BZ1 - 20 && !inBuilding(p.x, p.z)) { Object.assign(myCar, { x: p.x, z: p.z, y: p.y, h: p.h, vx: 0, vz: 0, speed: 0 }); myCar.place(); P.x = myCar.x; P.z = myCar.z; P.y = myCar.y }
  const o = SV.tour; if (o && Number.isInteger(o.r) && Number.isInteger(o.i) && VISITS[o.r]?.[2][o.i]) { trip = { r: o.r, i: o.i }; tourMark() } }
// 切到后台 (v73): an incoming call, the app switcher, a notification pulled down or the lock button used to leave the game
// running the moment you came back (mid-chase, mid-race timer) and could leave the joystick knob, the gun or a pedal
// button looking/acting pressed (no pointerup arrives while the page is hidden). Now every held control is released and,
// if you were playing (no menu/map/help/story page open), the pause menu is open when you come back.
function releaseInputs() { IN.keys = {}; IN.sx = IN.sy = IN.gas = IN.brake = IN.hand = IN.L = IN.R = 0; HPTR.clear(); steerS = 0; firing = false; sid = null; knob.style.transform = ''; base.style.opacity = .5; for (const id of ['bGas', 'bBrake', 'bHand', 'bL', 'bR']) $(id).classList.remove('on') }
function storeOnExit() { parkSave(); save(); releaseInputs() }
const playing = () => ['panel', 'map', 'help', 'journey'].every(id => $(id).classList.contains('hide'));
function autoPause() { if (!playing()) return; openMenu() }
addEventListener('pagehide', () => { storeOnExit(); autoPause() }); addEventListener('blur', storeOnExit); document.addEventListener('visibilitychange', () => { if (document.hidden) { storeOnExit(); autoPause() } });
restoreParking();

window.__TOP = (x, z, size = 160, px = 1000) => { const cam = new THREE.OrthographicCamera(-size / 2, size / 2, size / 2, -size / 2, 1, 2000); cam.position.set(x, 600, z); cam.up.set(0, 0, -1); cam.lookAt(x, 0, z); const rt = new THREE.WebGLRenderTarget(px, px); const f = scene.fog; scene.fog = null; const sv = skyMesh.visible; skyMesh.visible = false; renderer.setRenderTarget(rt); renderer.render(scene, cam); renderer.setRenderTarget(null); scene.fog = f; skyMesh.visible = sv; const buf = new Uint8Array(px * px * 4); renderer.readRenderTargetPixels(rt, 0, 0, px, px, buf); rt.dispose(); const c = document.createElement('canvas'); c.width = c.height = px; const id = c.getContext('2d').createImageData(px, px); for (let y = 0; y < px; y++) id.data.set(buf.subarray((px - 1 - y) * px * 4, (px - y) * px * 4), y * px * 4); c.getContext('2d').putImageData(id, 0, 0); return c.toDataURL('image/jpeg', .85) };
window.__G = { mapMe, MAPKEEP, FCBM, OFFSHOOT, RAIN_BEADS, PLATE, FOOTCHASE, OFFICER, officers, spawnOfficer, HERO, DASH, LANDMARKS, setGoal, toast, HALLSH, HALLLOD, FCLOD, fcLodOf, LAMPB, lampBatch, mapView: () => [MZ, MCX, MCZ], MAPZA, mapS: () => MS, get ev() { return ev }, get gt() { return clock.t }, TLB, PEDBATCH, FARCAR, farCarSync, inShadowBox, NEARKIT: W.NEARKIT, NEARGB: W.NEARGB, get burn() { return burn }, get myCar() { return myCar }, toggleCar, BLOBS, blobBatch, setEvT(t) { evT = t }, evMark, MOON, SHADOW_W, FOGCULL, respawnCar, snapCam, hurt, busted, dynRes, laneOff, nearMiss: updNearMiss, taxiHit, emsHit, delivHit, foodShops, HOSP, CAMS, speedCams: updSpeedCams, AU, W, renderer, camera, scene, BRIDGES, nodes, edges, parked, police, story, npcs, P, SV, traffic, peds, startJob, JOBS, PROPS, get search() { return { seenT, seenX, seenZ, on: searching(), R: sightR() } }, canSee, get wanted() { return wanted }, addHeat, get mission() { return mission }, setTime: h => time = h * 60, setRain: r => { raining = r ? 1 : 0; rainT = rr(60, 160); if (!r) cloudCov = .25; cloudMat.uniforms.cov.value = r ? 1 : cloudCov }, setCloud: c => { cloudCov = c; cloudMat.uniforms.cov.value = c }, STORM, swapCar, openGarage, openGunShop, openStory };
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => { });
