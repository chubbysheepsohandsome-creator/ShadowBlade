import * as THREE from 'three';
// 高精度程序贴图（全部本地生成，无外部素材）
let s = 77;
const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
const rr = (a, b) => a + R() * (b - a);
function cv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')] }
function T(c, srgb = true) { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t }
function noise(x, w, h, a = 18, n = 9000) { for (let i = 0; i < n; i++) { const v = R() < .5 ? 0 : 255; x.fillStyle = `rgba(${v},${v},${v},${R() * a / 255})`; x.fillRect(R() * w, R() * h, 1 + R() * 2, 1 + R() * 2) } }
const glassGrad = (x, X, Y, W, H, dark) => { const g = x.createLinearGradient(X, Y, X + W * .6, Y + H); g.addColorStop(0, dark ? '#1c2a38' : '#5c7d96'); g.addColorStop(.45, dark ? '#24384a' : '#36536b'); g.addColorStop(.5, dark ? '#3d5a72' : '#8fb0c8'); g.addColorStop(1, dark ? '#16222e' : '#2a4256'); return g };

// 0 玻璃写字楼：12m×12m（4 层 × 6 格）
function office() { const W = 512, H = 512; const [c, x] = cv(W, H); const [e, y] = cv(W, H); y.fillStyle = '#000'; y.fillRect(0, 0, W, H);
  const fl = 4, col = 6, fh = H / fl, cw = W / col, sp = fh * .24; // 每层：玻璃 + 底部不透明拱肩板
  // 整面统一的天空/城市反射（避免逐格随机深浅造成的马赛克）
  const g0 = x.createLinearGradient(0, 0, W * .35, H); g0.addColorStop(0, '#6f8fa6'); g0.addColorStop(.38, '#46647c'); g0.addColorStop(.62, '#3a566d'); g0.addColorStop(1, '#2e475b'); x.fillStyle = g0; x.fillRect(0, 0, W, H);
  for (let f = 0; f < fl; f++) for (let k = 0; k < col; k++) { const X = k * cw, Y = f * fh, t = rr(-.05, .05);
    x.fillStyle = t > 0 ? `rgba(220,235,245,${t * 1.6})` : `rgba(10,20,30,${-t * 2})`; x.fillRect(X, Y, cw, fh - sp); // 单块玻璃轻微色差（变形反射）
    const sg = x.createLinearGradient(X, Y, X, Y + fh - sp); sg.addColorStop(0, 'rgba(255,255,255,.07)'); sg.addColorStop(1, 'rgba(0,0,0,.10)'); x.fillStyle = sg; x.fillRect(X, Y, cw, fh - sp);
    // 部分百叶/卷帘放下（室内浅色）
    if (R() < .3) { const bh = (fh - sp) * rr(.15, .6); x.fillStyle = `rgba(205,200,186,${rr(.28, .42)})`; x.fillRect(X + 4, Y + 4, cw - 8, bh); x.fillStyle = 'rgba(0,0,0,.12)'; x.fillRect(X + 4, Y + 4 + bh - 2, cw - 8, 2) }
    if (R() < .12) { y.fillStyle = `rgba(255,240,205,${rr(.35, .6)})`; y.fillRect(X + 4, Y + 6, cw - 8, fh - sp - 10) } }
  // 夜间整层亮灯（写字楼常见成片亮）
  for (let f = 0; f < fl; f++) if (R() < .35) { const k0 = Math.floor(rr(0, col - 2)), k1 = Math.min(col, k0 + 2 + Math.floor(rr(0, 4))); y.fillStyle = R() < .75 ? `rgba(255,244,215,${rr(.5, .8)})` : `rgba(210,230,255,${rr(.5, .8)})`; y.fillRect(k0 * cw + 4, f * fh + 6, (k1 - k0) * cw - 8, fh - sp - 10) }
  // 两条连续斜向反光带（跨越整面）
  for (const [o, a] of [[.15, .10], [.55, .06]]) { x.fillStyle = `rgba(215,232,245,${a})`; x.beginPath(); x.moveTo(W * o, 0); x.lineTo(W * (o + .22), 0); x.lineTo(W * (o + .02), H); x.lineTo(W * (o - .2), H); x.fill() }
  // 拱肩板（深灰蓝釉面玻璃）+ 楼板线
  for (let f = 0; f < fl; f++) { const Y = f * fh + fh - sp; const g = x.createLinearGradient(0, Y, 0, Y + sp); g.addColorStop(0, '#2b3946'); g.addColorStop(1, '#222d37'); x.fillStyle = g; x.fillRect(0, Y, W, sp); x.fillStyle = 'rgba(255,255,255,.10)'; x.fillRect(0, Y, W, 2); x.fillStyle = '#5d6872'; x.fillRect(0, f * fh + fh - 4, W, 4) }
  // 竖梃（细铝框，带高光与阴影）
  for (let k = 0; k <= col; k++) { x.fillStyle = '#8e99a3'; x.fillRect(k * cw - 3, 0, 6, H); x.fillStyle = 'rgba(255,255,255,.28)'; x.fillRect(k * cw - 3, 0, 1, H); x.fillStyle = 'rgba(0,0,0,.28)'; x.fillRect(k * cw + 3, 0, 2, H) }
  noise(x, W, H, 6, 2000); return [T(c), T(e)] }

// 1 公寓：12m（4 层 × 3 单元）阳台 + 玻璃栏杆
function apartment() { const W = 512, H = 512; const [c, x] = cv(W, H); const [e, y] = cv(W, H); y.fillStyle = '#000'; y.fillRect(0, 0, W, H);
  x.fillStyle = '#e3ddd2'; x.fillRect(0, 0, W, H); noise(x, W, H, 14, 9000);
  const fl = 4, fh = H / fl, col = 3, cw = W / col;
  for (let f = 0; f < fl; f++) for (let k = 0; k < col; k++) { const X = k * cw, Y = f * fh;
    // 落地窗
    x.fillStyle = glassGrad(x, X + 14, Y + 14, cw - 28, fh - 30, true); x.fillRect(X + 14, Y + 14, cw - 28, fh - 30);
    x.fillStyle = '#d8d4cc'; x.fillRect(X + cw / 2 - 3, Y + 14, 6, fh - 30); // 门框
    for (let j = 0; j < 3; j++) { x.fillStyle = `rgba(240,235,225,${rr(.25, .6)})`; x.fillRect(X + 18 + j * 10, Y + 16, 8, fh - 34) } // 窗帘
    if (R() < .32) { y.fillStyle = `rgba(255,214,150,${rr(.45, .9)})`; y.fillRect(X + 16, Y + 16, cw - 32, fh - 34) }
    // 阳台板 + 玻璃栏杆
    x.fillStyle = '#f4f1ea'; x.fillRect(X + 4, Y + fh - 18, cw - 8, 12); x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(X + 4, Y + fh - 6, cw - 8, 5);
    x.fillStyle = 'rgba(150,190,200,.45)'; x.fillRect(X + 8, Y + fh - 52, cw - 16, 34); x.fillStyle = '#7d8a90'; x.fillRect(X + 8, Y + fh - 54, cw - 16, 4);
    if (R() < .35) { x.fillStyle = '#4a7a3a'; x.beginPath(); x.arc(X + rr(20, cw - 20), Y + fh - 50, rr(7, 13), 0, 7); x.fill() } }
  for (let k = 0; k <= col; k++) { x.fillStyle = '#cfc8bb'; x.fillRect(k * cw - 5, 0, 10, H) }
  return [T(c), T(e)] }

// 2 红砖老楼：12m（3 层 × 4 窗）拱窗
function brick() { const W = 512, H = 512; const [c, x] = cv(W, H); const [e, y] = cv(W, H); y.fillStyle = '#000'; y.fillRect(0, 0, W, H);
  x.fillStyle = '#8a4a36'; x.fillRect(0, 0, W, H);
  for (let r = 0; r < H / 8; r++) for (let k = -1; k < W / 22 + 1; k++) { const X = k * 22 + (r % 2) * 11, Y = r * 8; const t = rr(-18, 18); x.fillStyle = `rgb(${150 + t},${78 + t * .6},${58 + t * .5})`; x.fillRect(X + 1, Y + 1, 20, 6) }
  x.fillStyle = 'rgba(210,200,185,.25)'; for (let r = 0; r < H / 8; r++) x.fillRect(0, r * 8, W, 1);
  const fl = 3, fh = H / fl, col = 4, cw = W / col;
  for (let f = 0; f < fl; f++) { x.fillStyle = '#d9cdb4'; x.fillRect(0, f * fh + fh - 10, W, 10); for (let k = 0; k < col; k++) { const X = k * cw + cw * .28, Y = f * fh + 30, ww = cw * .44, hh = fh - 62;
      x.fillStyle = '#e8e0cc'; x.beginPath(); x.moveTo(X - 6, Y + hh + 6); x.lineTo(X - 6, Y + ww / 2); x.arc(X + ww / 2, Y + ww / 2, ww / 2 + 6, Math.PI, 0); x.lineTo(X + ww + 6, Y + hh + 6); x.fill();
      x.fillStyle = glassGrad(x, X, Y, ww, hh, true); x.beginPath(); x.moveTo(X, Y + hh); x.lineTo(X, Y + ww / 2); x.arc(X + ww / 2, Y + ww / 2, ww / 2, Math.PI, 0); x.lineTo(X + ww, Y + hh); x.fill();
      x.fillStyle = '#efe8d8'; x.fillRect(X + ww / 2 - 2, Y, 4, hh); x.fillRect(X, Y + hh * .55, ww, 4); x.fillRect(X - 10, Y + hh + 2, ww + 20, 8);
      if (R() < .3) { y.fillStyle = `rgba(255,205,130,${rr(.45, .85)})`; y.fillRect(X + 2, Y + ww / 2, ww - 4, hh - ww / 2 - 2) } } }
  noise(x, W, H, 20, 6000); return [T(c), T(e)] }

// 3 昆士兰木板屋：一整面墙（宽 9m）。底部高脚 + 格栅，上部横木板 + 百叶窗
function house() { const W = 512, H = 512; const [c, x] = cv(W, H); const [e, y] = cv(W, H); y.fillStyle = '#000'; y.fillRect(0, 0, W, H);
  const base = H * .26; // 底部（下方 26%）
  // 木板
  x.fillStyle = '#f3f0e8'; x.fillRect(0, 0, W, H - base);
  for (let Y = 0; Y < H - base; Y += 11) { x.fillStyle = 'rgba(0,0,0,.16)'; x.fillRect(0, Y + 9, W, 2); x.fillStyle = 'rgba(255,255,255,.5)'; x.fillRect(0, Y, W, 1) }
  // 屋檐阴影
  const g = x.createLinearGradient(0, 0, 0, 40); g.addColorStop(0, 'rgba(0,0,0,.55)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, W, 40);
  // 两扇窗 + 遮阳罩
  for (const X of [70, 300]) { const ww = 140, hh = 150, Y = 70;
    x.fillStyle = '#ffffff'; x.fillRect(X - 10, Y - 10, ww + 20, hh + 20);
    x.fillStyle = glassGrad(x, X, Y, ww, hh, true); x.fillRect(X, Y, ww, hh);
    x.fillStyle = '#fff'; x.fillRect(X + ww / 2 - 3, Y, 6, hh); x.fillRect(X, Y + hh / 2 - 3, ww, 6);
    // 百叶
    for (let k = 0; k < 9; k++) { x.fillStyle = 'rgba(255,255,255,.25)'; x.fillRect(X, Y + 6 + k * 8, ww, 3) }
    // 金属遮阳罩
    x.fillStyle = '#5e7f6a'; x.beginPath(); x.moveTo(X - 18, Y - 14); x.lineTo(X + ww + 18, Y - 14); x.lineTo(X + ww + 8, Y - 40); x.lineTo(X - 8, Y - 40); x.fill();
    for (let k = 0; k < 14; k++) { x.fillStyle = 'rgba(255,255,255,.18)'; x.fillRect(X - 14 + k * 13, Y - 40, 3, 26) }
    x.fillStyle = '#ffffff'; x.fillRect(X - 14, Y + hh + 8, ww + 28, 8);
    if (R() < .7) { y.fillStyle = 'rgba(255,200,120,.85)'; y.fillRect(X + 4, Y + 4, ww - 8, hh - 8) } }
  // 阳台栏杆带
  x.fillStyle = '#ffffff'; x.fillRect(0, H - base - 70, W, 6); for (let X = 4; X < W; X += 12) x.fillRect(X, H - base - 64, 4, 58); x.fillRect(0, H - base - 8, W, 8);
  // 底部：高脚 + 木格栅
  x.fillStyle = '#3c4a3a'; x.fillRect(0, H - base, W, base);
  x.strokeStyle = '#e9e6dc'; x.lineWidth = 3; for (let k = -base; k < W + base; k += 18) { x.beginPath(); x.moveTo(k, H - base); x.lineTo(k + base, H); x.stroke(); x.beginPath(); x.moveTo(k + base, H - base); x.lineTo(k, H); x.stroke() }
  x.fillStyle = '#d8d2c4'; for (const X of [0, 166, 332, 498]) x.fillRect(X, H - base, 14, base);
  noise(x, W, H, 12, 4000); return [T(c), T(e)] }

// 4 铁皮棚 6m × 3.2m
function shed() { const W = 256, H = 256; const [c, x] = cv(W, H); x.fillStyle = '#b8bcbf'; x.fillRect(0, 0, W, H);
  for (let X = 0; X < W; X += 8) { const g = x.createLinearGradient(X, 0, X + 8, 0); g.addColorStop(0, 'rgba(0,0,0,.18)'); g.addColorStop(.5, 'rgba(255,255,255,.28)'); g.addColorStop(1, 'rgba(0,0,0,.18)'); x.fillStyle = g; x.fillRect(X, 0, 8, H) }
  for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(130,80,40,${rr(.03, .12)})`; x.fillRect(rr(0, W), rr(H * .5, H), rr(2, 6), rr(10, 60)) }
  const [e, y] = cv(4, 4); y.fillStyle = '#000'; y.fillRect(0, 0, 4, 4); return [T(c), T(e)] }

// 5 混凝土商业楼 16m（4 层，带状窗 + 底层店面）
function concrete() { const W = 512, H = 512; const [c, x] = cv(W, H); const [e, y] = cv(W, H); y.fillStyle = '#000'; y.fillRect(0, 0, W, H);
  x.fillStyle = '#cfc9bd'; x.fillRect(0, 0, W, H); noise(x, W, H, 22, 12000);
  const fl = 4, fh = H / fl;
  for (let f = 0; f < fl; f++) { const Y = f * fh; x.fillStyle = 'rgba(0,0,0,.08)'; x.fillRect(0, Y + fh - 4, W, 4);
    let X = 10; while (X < W - 20) { const ww = rr(60, 110); x.fillStyle = glassGrad(x, X, Y + 26, ww, fh - 56, true); x.fillRect(X, Y + 26, ww, fh - 56); x.fillStyle = '#8f8a80'; x.fillRect(X, Y + 26 + (fh - 56) / 2, ww, 3); x.fillStyle = 'rgba(0,0,0,.35)'; x.fillRect(X, Y + fh - 30, ww, 4);
      if (R() < .28) { y.fillStyle = `rgba(255,240,210,${rr(.4, .8)})`; y.fillRect(X + 2, Y + 28, ww - 4, fh - 60) } X += ww + rr(14, 30) } }
  // 空调外机
  for (let i = 0; i < 5; i++) { const X = rr(10, W - 40), Y = Math.floor(rr(0, fl)) * fh + fh - 26; x.fillStyle = '#e8e6e0'; x.fillRect(X, Y, 30, 20); x.strokeStyle = '#999'; x.strokeRect(X + 3, Y + 3, 16, 14) }
  return [T(c), T(e)] }

// 屋顶：波纹铁皮（白底，用顶点颜色染色）
function tin() { const W = 256, H = 256; const [c, x] = cv(W, H); x.fillStyle = '#e6e6e6'; x.fillRect(0, 0, W, H);
  for (let X = 0; X < W; X += 8) { const g = x.createLinearGradient(X, 0, X + 8, 0); g.addColorStop(0, 'rgba(0,0,0,.22)'); g.addColorStop(.5, 'rgba(255,255,255,.3)'); g.addColorStop(1, 'rgba(0,0,0,.22)'); x.fillStyle = g; x.fillRect(X, 0, 8, H) }
  for (let Y = 0; Y < H; Y += 64) { x.fillStyle = 'rgba(0,0,0,.12)'; x.fillRect(0, Y, W, 2) } noise(x, W, H, 14, 3000); return T(c) }
// 平屋顶：沙砾 + 接缝
function gravel() { const W = 256, H = 256; const [c, x] = cv(W, H); x.fillStyle = '#bdbab2'; x.fillRect(0, 0, W, H); noise(x, W, H, 50, 30000);
  x.strokeStyle = 'rgba(0,0,0,.15)'; x.lineWidth = 2; for (let k = 0; k < W; k += 64) { x.beginPath(); x.moveTo(k, 0); x.lineTo(k, H); x.stroke(); x.beginPath(); x.moveTo(0, k); x.lineTo(W, k); x.stroke() } return T(c) }
// 石板路（步行街）
function pavers() { const W = 256, H = 256; const [c, x] = cv(W, H); x.fillStyle = '#b9b2a6'; x.fillRect(0, 0, W, H);
  for (let r = 0; r < 16; r++) for (let k = 0; k < 9; k++) { const t = rr(-14, 14); x.fillStyle = `rgb(${190 + t},${182 + t},${168 + t})`; x.fillRect(k * 32 + (r % 2) * 16 + 1, r * 16 + 1, 30, 14) } noise(x, W, H, 18, 5000); return T(c) }

function asphalt() { const W = 512, H = 512; const [c, x] = cv(W, H); x.fillStyle = '#5b5b5c'; x.fillRect(0, 0, W, H);
  for (let i = 0; i < 60000; i++) { const v = rr(60, 150) | 0; x.fillStyle = `rgba(${v},${v},${v - 4},${rr(.15, .5)})`; const s = rr(.6, 2.2); x.fillRect(R() * W, R() * H, s, s) }
  for (let i = 0; i < 18; i++) { x.fillStyle = `rgba(30,30,32,${rr(.04, .1)})`; x.beginPath(); x.ellipse(R() * W, R() * H, rr(30, 120), rr(20, 70), R() * 3, 0, 7); x.fill() }
  x.strokeStyle = 'rgba(25,25,25,.35)'; x.lineWidth = 1.2; for (let i = 0; i < 6; i++) { let px = R() * W, py = R() * H; x.beginPath(); x.moveTo(px, py); for (let k = 0; k < 8; k++) { px += rr(-18, 18); py += rr(-18, 18); x.lineTo(px, py) } x.stroke() }
  for (let i = 0; i < 8; i++) { x.fillStyle = `rgba(20,20,20,${rr(.05, .12)})`; x.fillRect(0, R() * H, W, rr(2, 6)) } return T(c) }
function sidewalk() { const W = 512, H = 512; const [c, x] = cv(W, H); x.fillStyle = '#b5b0a6'; x.fillRect(0, 0, W, H); noise(x, W, H, 26, 30000);
  for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) { const t2 = rr(-10, 10); x.fillStyle = `rgba(${170 + t2},${165 + t2},${155 + t2},.35)`; x.fillRect(k * 128 + 2, r * 128 + 2, 124, 124) }
  x.strokeStyle = 'rgba(60,55,50,.45)'; x.lineWidth = 3; for (let k = 0; k <= 4; k++) { x.beginPath(); x.moveTo(k * 128, 0); x.lineTo(k * 128, H); x.stroke(); x.beginPath(); x.moveTo(0, k * 128); x.lineTo(W, k * 128); x.stroke() }
  for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(70,60,50,${rr(.05, .14)})`; x.beginPath(); x.arc(R() * W, R() * H, rr(2, 9), 0, 7); x.fill() } return T(c) }
function leaves() { const W = 128, H = 128; const [c, x] = cv(W, H); x.fillStyle = '#c8c8c8'; x.fillRect(0, 0, W, H); for (let i = 0; i < 700; i++) { const v = rr(90, 255) | 0; x.fillStyle = `rgba(${v},${v},${v},.8)`; x.beginPath(); x.ellipse(R() * W, R() * H, rr(1.5, 4), rr(1, 2.5), R() * 3, 0, 7); x.fill() } return T(c) }
function grass() { const W = 512, H = 512; const [c, x] = cv(W, H); x.fillStyle = '#5f7f3e'; x.fillRect(0, 0, W, H);
  for (let i = 0; i < 260; i++) { x.fillStyle = `rgba(${R() < .5 ? '70,100,40' : '120,130,70'},${rr(.08, .22)})`; x.beginPath(); x.ellipse(R() * W, R() * H, rr(10, 50), rr(8, 40), R() * 3, 0, 7); x.fill() }
  for (let i = 0; i < 26000; i++) { const g = rr(80, 170) | 0; x.strokeStyle = `rgba(${g * .55 | 0},${g},${g * .4 | 0},${rr(.25, .6)})`; x.lineWidth = rr(.6, 1.4); const px = R() * W, py = R() * H, a = rr(-.5, .5), l = rr(2, 6); x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.sin(a) * l, py - Math.cos(a) * l); x.stroke() }
  for (let i = 0; i < 300; i++) { x.fillStyle = `rgba(140,120,80,${rr(.1, .25)})`; x.fillRect(R() * W, R() * H, rr(1, 3), rr(1, 3)) } return T(c) }
export function poolTex() { const [c, x] = cv(128, 128); const g = x.createRadialGradient(64, 64, 2, 64, 64, 64); g.addColorStop(0, 'rgba(255,214,150,0.9)'); g.addColorStop(.35, 'rgba(255,190,120,0.45)'); g.addColorStop(1, 'rgba(255,170,100,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return T(c) }
export function cloudTex() { const W = 512; const [c, x] = cv(W, W); x.fillStyle = 'rgba(0,0,0,0)'; x.clearRect(0, 0, W, W);
  for (let k = 0; k < 90; k++) { const cx = R() * W, cy = R() * W, s = rr(30, 110); for (let j = 0; j < 14; j++) { const px = cx + rr(-s, s), py = cy + rr(-s * .4, s * .4), r = rr(s * .25, s * .6); for (const [ox, oy] of [[0, 0], [W, 0], [-W, 0], [0, W], [0, -W]]) { const g = x.createRadialGradient(px + ox, py + oy, 0, px + ox, py + oy, r); g.addColorStop(0, 'rgba(255,255,255,.22)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.beginPath(); x.arc(px + ox, py + oy, r, 0, 7); x.fill() } } } return T(c) }
export function makeBneTex() { s = 77; const o = office(), a = apartment(), b = brick(), h = house(), sh = shed(), co = concrete();
  return { walls: [o, a, b, h, sh, co], tin: tin(), gravel: gravel(), pavers: pavers(), asphalt: asphalt(), sidewalk: sidewalk(), leaves: leaves(), grass: grass() } }

// 路牌图集（2048×2048，256 个格子）
export function signAtlas(names) { const [c, x] = cv(2048, 2048); const map = {}; let i = 0;
  for (const n of names) { if (i >= 256 || map[n] != null) continue; const X = (i % 8) * 256, Y = Math.floor(i / 8) * 64; x.fillStyle = '#0b6b3a'; x.fillRect(X, Y, 256, 64); x.strokeStyle = '#fff'; x.lineWidth = 4; x.strokeRect(X + 5, Y + 5, 246, 54); x.fillStyle = '#fff'; let fs = 34; x.font = `bold ${fs}px Helvetica,Arial,sans-serif`; while (x.measureText(n).width > 230 && fs > 16) { fs -= 2; x.font = `bold ${fs}px Helvetica,Arial,sans-serif` } x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(n, X + 128, Y + 34); map[n] = i++ }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return { tex: t, map } }
