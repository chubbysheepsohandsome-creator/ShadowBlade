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
  // 斜向反光带改由 world.js 着色器按世界坐标连续绘制（贴图 12m 平铺时会断成锯齿）
  // 拱肩板（深灰蓝釉面玻璃）+ 楼板线
  for (let f = 0; f < fl; f++) { const Y = f * fh + fh - sp; const g = x.createLinearGradient(0, Y, 0, Y + sp); g.addColorStop(0, '#2b3946'); g.addColorStop(1, '#222d37'); x.fillStyle = g; x.fillRect(0, Y, W, sp); x.fillStyle = 'rgba(255,255,255,.10)'; x.fillRect(0, Y, W, 2); x.fillStyle = '#5d6872'; x.fillRect(0, f * fh + fh - 4, W, 4) }
  // 竖梃（细铝框，带高光与阴影）
  for (let k = 0; k <= col; k++) { x.fillStyle = '#8e99a3'; x.fillRect(k * cw - 3, 0, 6, H); x.fillStyle = 'rgba(255,255,255,.28)'; x.fillRect(k * cw - 3, 0, 1, H); x.fillStyle = 'rgba(0,0,0,.28)'; x.fillRect(k * cw + 3, 0, 2, H) }
  noise(x, W, H, 6, 2000); return [T(c), T(e)] }

// 1 公寓：12m（4 层 × 3 单元）阳台 + 玻璃栏杆
function apartment() { const W = 512, H = 512; const [c, x] = cv(W, H); const [e, y] = cv(W, H); y.fillStyle = '#000'; y.fillRect(0, 0, W, H);
  // 布里斯班住宅楼：12m = 4 层(3m, 128px) × 3 开间(4m, 170px)。凹阳台（楼板挑檐 + 深阴影）+ 隔墙 + 玻璃栏杆；第 3 开间为实墙卧室窗 + 遮阳板
  const fl = 4, fh = H / fl, col = 3, cw = W / col, SL = 14, BW = 16; // SL 楼板厚，BW 隔墙宽
  x.fillStyle = '#e6e0d5'; x.fillRect(0, 0, W, H);
  const blot = (X, Y, r, a) => { for (const dx of [-W, 0, W]) for (const dy of [-H, 0, H]) { const g = x.createRadialGradient(X + dx, Y + dy, 0, X + dx, Y + dy, r); g.addColorStop(0, a); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(X + dx - r, Y + dy - r, r * 2, r * 2) } };
  for (let i = 0; i < 18; i++) blot(R() * W, R() * H, rr(50, 130), R() < .5 ? `rgba(110,100,85,${rr(.04, .08)})` : `rgba(255,253,245,${rr(.05, .1)})`);
  noise(x, W, H, 16, 12000);
  for (let f = 0; f < fl; f++) for (let k = 0; k < col; k++) { const X = k * cw, Y = f * fh, IX = X + BW / 2, IW = cw - BW, IY = Y, IH = fh - SL;
    if (k === 2) { // 实墙卧室窗：抹灰墙 + 窗洞 + 上方遮阳板
      const ww = 96, wh = 62, wx = X + (cw - ww) / 2, wy = Y + 26;
      x.fillStyle = '#5f5a52'; x.fillRect(wx - 3, wy - 3, ww + 6, wh + 6);
      const g = x.createLinearGradient(wx, wy, wx + ww * .5, wy + wh); g.addColorStop(0, '#6d8396'); g.addColorStop(.5, '#3e5263'); g.addColorStop(1, '#24313c'); x.fillStyle = g; x.fillRect(wx, wy, ww, wh);
      if (R() < .55) { x.fillStyle = `rgba(232,224,206,${rr(.5, .8)})`; x.fillRect(wx + 2, wy + 2, ww - 4, (wh - 4) * rr(.3, .95)) }
      x.fillStyle = '#9a9c98'; x.fillRect(wx + ww / 2 - 1.5, wy, 3, wh); x.strokeStyle = '#9a9c98'; x.lineWidth = 3; x.strokeRect(wx + 1.5, wy + 1.5, ww - 3, wh - 3);
      x.fillStyle = 'rgba(30,26,20,.38)'; x.fillRect(wx - 6, wy - 2, ww + 12, 14); x.fillStyle = '#f2eee6'; x.fillRect(wx - 10, wy - 12, ww + 20, 8); x.fillStyle = 'rgba(0,0,0,.28)'; x.fillRect(wx - 10, wy - 4, ww + 20, 3); // 遮阳板 + 投影
      x.fillStyle = '#ddd7cb'; x.fillRect(wx - 4, wy + wh + 3, ww + 8, 4); x.fillStyle = 'rgba(30,26,20,.25)'; x.fillRect(wx - 3, wy + wh + 7, ww + 6, 3);
      if (R() < .6) { const L = rr(20, 70), g2 = x.createLinearGradient(0, wy + wh + 10, 0, wy + wh + 10 + L); g2.addColorStop(0, 'rgba(80,74,64,.22)'); g2.addColorStop(1, 'rgba(80,74,64,0)'); x.fillStyle = g2; x.fillRect(wx + rr(0, ww - 6), wy + wh + 10, rr(3, 6), L) }
      if (R() < .3) { y.fillStyle = `rgba(255,220,160,${rr(.45, .85)})`; y.fillRect(wx + 2, wy + 2, ww - 4, wh - 4); y.fillStyle = '#000'; y.fillRect(wx + ww / 2 - 2, wy, 4, wh) }
      continue }
    // 凹阳台：后墙在阴影里
    x.fillStyle = '#a49e93'; x.fillRect(IX, IY, IW, IH);
    // 推拉门（2.3m 高）
    const dx = IX + 10, dw = IW - 20, dy = IY + 16, dh = IH - 16;
    x.fillStyle = '#4a4740'; x.fillRect(dx - 3, dy - 3, dw + 6, dh + 3);
    const t = rr(-.06, .06), g = x.createLinearGradient(dx, dy, dx + dw * .4, dy + dh); g.addColorStop(0, `rgb(${92 + t * 200 | 0},${114 + t * 200 | 0},${132 + t * 180 | 0})`); g.addColorStop(.6, '#33475a'); g.addColorStop(1, '#1f2b36'); x.fillStyle = g; x.fillRect(dx, dy, dw, dh);
    const rnd = R(); if (rnd < .3) { x.fillStyle = `rgba(238,232,218,${rr(.45, .7)})`; x.fillRect(dx + 2, dy + 2, dw * rr(.25, .45), dh - 2); x.fillRect(dx + dw * rr(.6, .8), dy + 2, dw * .25, dh - 2) }
    else if (rnd < .55) { x.fillStyle = `rgba(226,214,190,${rr(.6, .85)})`; x.fillRect(dx + 2, dy + 2, dw - 4, dh - 2); x.fillStyle = 'rgba(0,0,0,.08)'; for (let j = dx + 8; j < dx + dw; j += 9) x.fillRect(j, dy + 2, 2, dh - 2) }
    x.fillStyle = '#7d7f7c'; x.fillRect(dx + dw / 2 - 2, dy, 4, dh); x.fillRect(dx, dy, dw, 3);
    if (R() < .34) { const a = rr(.45, .9), hue = R() < .25 ? '235,240,255' : rnd < .55 ? '255,200,135' : '255,220,165', lg2 = y.createLinearGradient(0, dy, 0, dy + dh); lg2.addColorStop(0, `rgba(${hue},${a * .45})`); lg2.addColorStop(.35, `rgba(${hue},${a})`); lg2.addColorStop(1, `rgba(${hue},${a * .8})`); y.fillStyle = lg2; y.fillRect(dx + 2, dy + 2, dw - 4, dh - 2); y.fillStyle = '#000'; y.fillRect(dx + dw / 2 - 3, dy, 6, dh); if (rnd < .55) for (let j = dx + 8; j < dx + dw; j += 9) { y.fillStyle = 'rgba(0,0,0,.25)'; y.fillRect(j, dy + 2, 2, dh - 2) } y.fillStyle = 'rgba(0,0,0,.55)'; y.fillRect(dx + 2, dy + dh - 42, dw - 4, 42) }
    // 楼板挑檐下的阴影（上方最深）
    const sg = x.createLinearGradient(0, IY, 0, IY + 34); sg.addColorStop(0, 'rgba(25,22,18,.55)'); sg.addColorStop(1, 'rgba(25,22,18,0)'); x.fillStyle = sg; x.fillRect(IX, IY, IW, 34);
    // 隔墙侧影：左侧阴影（光从右上来）
    const lg = x.createLinearGradient(IX, 0, IX + 18, 0); lg.addColorStop(0, 'rgba(25,22,18,.45)'); lg.addColorStop(1, 'rgba(25,22,18,0)'); x.fillStyle = lg; x.fillRect(IX, IY, 18, IH);
    // 阳台杂物：盆栽 / 椅子 / 晾衣
    const it = R(); if (it < .35) { x.fillStyle = '#3f6a34'; x.beginPath(); x.arc(IX + rr(18, IW - 18), IY + IH - 30, rr(8, 14), 0, 7); x.fill(); x.fillStyle = '#5c8a44'; x.beginPath(); x.arc(IX + rr(18, IW - 18), IY + IH - 34, rr(5, 9), 0, 7); x.fill() }
    else if (it < .55) { x.fillStyle = '#e8e8e4'; x.fillRect(IX + rr(14, IW - 40), IY + IH - 40, 22, 4); }
    else if (it < .7) { x.fillStyle = `hsl(${rr(0, 360) | 0},40%,${rr(55, 75) | 0}%)`; x.fillRect(IX + rr(10, IW - 50), IY + IH - 46, rr(20, 36), 10) }
    // 玻璃栏杆（1.05m）+ 扶手 + 立柱
    const by = IY + IH - 45; x.fillStyle = 'rgba(175,200,206,.42)'; x.fillRect(IX, by, IW, 45); x.fillStyle = 'rgba(255,255,255,.18)'; x.fillRect(IX, by, IW, 6);
    x.fillStyle = '#5b605f'; x.fillRect(IX, by - 3, IW, 4); for (let j = 0; j <= 3; j++) x.fillRect(IX + j * (IW - 3) / 3, by, 3, 45) }
  // 隔墙/柱（亮面，右侧受光）
  for (let k = 0; k < col; k++) { const X = k * cw; for (const dx2 of [0, W]) { x.fillStyle = '#ebe6dc'; x.fillRect(X - BW / 2 + dx2, 0, BW, H); x.fillStyle = 'rgba(255,255,255,.25)'; x.fillRect(X + BW / 2 - 3 + dx2, 0, 3, H); x.fillStyle = 'rgba(0,0,0,.08)'; x.fillRect(X - BW / 2 + dx2, 0, 2, H) } }
  // 楼板边（白色挑檐，上沿高光、下沿阴影）+ 角部雨痕
  for (let f = 0; f < fl; f++) { const Y = f * fh + fh - SL; x.fillStyle = '#f4f1ea'; x.fillRect(0, Y, W, SL); x.fillStyle = 'rgba(255,255,255,.5)'; x.fillRect(0, Y, W, 2); x.fillStyle = 'rgba(40,34,26,.30)'; x.fillRect(0, Y + SL - 3, W, 3);
    for (let k = 0; k < col; k++) if (R() < .6) { const L = rr(16, 60), sx = k * cw + rr(-6, 6), Y0 = (Y + SL) % H, g = x.createLinearGradient(0, Y0, 0, Y0 + L); g.addColorStop(0, 'rgba(90,82,70,.26)'); g.addColorStop(1, 'rgba(90,82,70,0)'); x.fillStyle = g; x.fillRect(sx, Y0, rr(3, 7), L) } }
  return [T(c), T(e)] }

// 2 红砖老楼：12m（3 层 × 4 窗）拱窗
function brick() { const W = 512, H = 512; const [c, x] = cv(W, H); const [e, y] = cv(W, H); y.fillStyle = '#000'; y.fillRect(0, 0, W, H);
  // v132：老砖楼（12m×12m，3 层 × 4 开间）。细砖（6px 一皮）+ 砖色批次/烧黑砖、大块风化与雨渍、砂岩拱券（楔石）、深窗洞阴影、双悬木窗 + 扇形亮子、窗帘/百叶。
  // 细节用本地随机数 Q，结束时把共享种子 s 推进到旧版 brick() 的用量（实测 37682 次），后面的木板屋/铁皮/混凝土贴图不变
  const s0 = s; let q = 9137; const Q = () => (q = (q * 48271) % 2147483647) / 2147483647, qr = (a, b) => a + Q() * (b - a);
  const ph = [qr(0, 6.3), qr(0, 6.3), qr(0, 6.3), qr(0, 6.3)], patch = (X, Y) => .5 * Math.sin(X * .021 + ph[0]) * Math.sin(Y * .017 + ph[1]) + .35 * Math.sin(X * .049 + Y * .031 + ph[2]) + .25 * Math.sin(Y * .067 - X * .013 + ph[3]);
  x.fillStyle = '#9c9284'; x.fillRect(0, 0, W, H);
  const CH2 = 6, BL = 14; for (let r = 0; r < H / CH2; r++) for (let k = -1; k < W / BL + 1; k++) { const X = k * BL + (r % 2) * (BL / 2), Y = r * CH2; const p = patch(X, Y) * 9, t = qr(-14, 14) + p, u = Q();
    const [R0, G0, B0] = u < .07 ? [96, 52, 42] : u < .11 ? [176, 102, 70] : u < .2 ? [132, 62, 46] : [150, 76, 56];
    x.fillStyle = `rgb(${R0 + t | 0},${G0 + t * .6 | 0},${B0 + t * .5 | 0})`; x.fillRect(X + 1, Y + 1, BL - 1, CH2 - 1);
    x.fillStyle = 'rgba(255,235,210,.10)'; x.fillRect(X + 1, Y + 1, BL - 1, 1); x.fillStyle = 'rgba(30,12,6,.16)'; x.fillRect(X + 1, Y + CH2 - 1, BL - 1, 1) }
  x.fillStyle = 'rgba(40,30,24,.22)'; for (let r = 0; r < H / CH2; r++) x.fillRect(0, r * CH2, W, 1); // 灰缝凹进去的阴影
  for (let i = 0; i < 26; i++) { const X = qr(0, W), Y = qr(0, H), rd = qr(30, 110), g = x.createRadialGradient(X, Y, 0, X, Y, rd), d = Q() < .6; g.addColorStop(0, d ? `rgba(45,22,14,${qr(.08, .2)})` : `rgba(230,200,170,${qr(.05, .12)})`); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(X - rd, Y - rd, rd * 2, rd * 2) }
  const fl = 3, fh = H / fl, col = 4, cw = W / col; const LIT = new Set(); while (LIT.size < 4) LIT.add(Q() * 12 | 0); // 夜里固定 4/12 扇窗亮（旧版约 1/3）
  // 开间之间的砖柱：亮边 + 阴影
  for (let k = 0; k <= col; k++) { const X = k * cw; x.fillStyle = 'rgba(255,225,195,.10)'; x.fillRect(X - 9, 0, 3, H); const g = x.createLinearGradient(X + 6, 0, X + 14, 0); g.addColorStop(0, 'rgba(25,10,5,.28)'); g.addColorStop(1, 'rgba(25,10,5,0)'); x.fillStyle = g; x.fillRect(X + 6, 0, 8, H) }
  for (let f = 0; f < fl; f++) { const BY = f * fh + fh - 10;
    // 腰线下面的烟尘 / 上面的雨渍
    let g = x.createLinearGradient(0, BY + 10, 0, BY + 40); g.addColorStop(0, 'rgba(20,10,6,.30)'); g.addColorStop(1, 'rgba(20,10,6,0)'); x.fillStyle = g; x.fillRect(0, BY + 10, W, 30);
    x.fillStyle = '#d9cdb4'; x.fillRect(0, BY, W, 10); x.fillStyle = 'rgba(255,250,235,.55)'; x.fillRect(0, BY, W, 2); x.fillStyle = 'rgba(70,55,35,.35)'; x.fillRect(0, BY + 8, W, 2);
    for (let i = 0; i < 18; i++) { const X = qr(0, W); x.fillStyle = `rgba(60,50,40,${qr(.08, .22)})`; x.fillRect(X, BY + qr(2, 8), qr(4, 30), 1) }
    for (let k = 0; k < col; k++) { const X = k * cw + cw * .28, Y = f * fh + 30, ww = cw * .44, hh = fh - 62, cx = X + ww / 2, cy = Y + ww / 2, rad = ww / 2;
      const lit = LIT.has(f * col + k), kind = Q(), frame = Q() < .75 ? '#ece4d2' : Q() < .5 ? '#3c5a46' : '#e9e2cf';
      // 窗台下的雨渍
      for (let j = 0; j < 4; j++) { const sx = X + qr(-6, ww + 6), sl = qr(20, 70); g = x.createLinearGradient(0, Y + hh + 10, 0, Y + hh + 10 + sl); g.addColorStop(0, `rgba(25,14,8,${qr(.15, .35)})`); g.addColorStop(1, 'rgba(25,14,8,0)'); x.fillStyle = g; x.fillRect(sx, Y + hh + 10, qr(2, 6), sl) }
      // 砂岩拱券 + 楔石
      x.fillStyle = '#e2d6bd'; x.beginPath(); x.moveTo(X - 7, Y + hh + 6); x.lineTo(X - 7, cy); x.arc(cx, cy, rad + 9, Math.PI, 0); x.lineTo(X + ww + 7, Y + hh + 6); x.fill();
      x.strokeStyle = 'rgba(90,70,45,.45)'; x.lineWidth = 1; for (let a = 0; a <= 8; a++) { const an = Math.PI + a * Math.PI / 8; x.beginPath(); x.moveTo(cx + Math.cos(an) * rad, cy + Math.sin(an) * rad); x.lineTo(cx + Math.cos(an) * (rad + 9), cy + Math.sin(an) * (rad + 9)); x.stroke() }
      x.fillStyle = '#eee4cd'; x.beginPath(); x.moveTo(cx - 5, cy - rad); x.lineTo(cx - 7, cy - rad - 12); x.lineTo(cx + 7, cy - rad - 12); x.lineTo(cx + 5, cy - rad); x.fill(); x.fillStyle = 'rgba(70,55,35,.4)'; x.fillRect(cx + 5, cy - rad - 11, 2, 11);
      x.fillStyle = 'rgba(70,55,35,.25)'; x.fillRect(X - 7, Y + ww * .5 + 10, 1, hh - ww * .5); x.fillRect(X + ww + 6, Y + ww * .5 + 10, 1, hh - ww * .5);
      // 窗洞：深色内侧，玻璃和窗框缩进去
      const open = () => { x.beginPath(); x.moveTo(X, Y + hh); x.lineTo(X, cy); x.arc(cx, cy, rad, Math.PI, 0); x.lineTo(X + ww, Y + hh); x.closePath() };
      x.save(); open(); x.clip(); x.fillStyle = '#2b2520'; x.fillRect(X, Y, ww, hh);
      const gx = X + 3, gw = ww - 6; x.fillStyle = glassGrad(x, gx, Y, gw, hh, true); x.fillRect(gx, Y + 2, gw, hh - 2);
      if (kind < .35) { const bh = qr(.2, .7) * hh; x.fillStyle = '#cbbd9c'; x.fillRect(gx, Y, gw, bh + ww * .3); x.fillStyle = 'rgba(80,60,40,.25)'; for (let yy = Y + 2; yy < Y + bh + ww * .3; yy += 3) x.fillRect(gx, yy, gw, 1) }
      else if (kind < .6) { const cc = ['#8c4b3a', '#5f6e52', '#b9a27a', '#6d5d78'][Q() * 4 | 0]; x.fillStyle = cc; x.fillRect(gx, Y, gw * qr(.18, .3), hh); x.fillRect(gx + gw * qr(.7, .82), Y, gw * .3, hh) }
      g = x.createLinearGradient(gx, Y, gx + gw, Y + hh); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.42, 'rgba(255,255,255,0)'); g.addColorStop(.48, 'rgba(200,220,235,.22)'); g.addColorStop(.56, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(gx, Y, gw, hh);
      // 窗框：外框、中梃、上下窗扇交接横档、玻璃格条、扇形亮子
      x.fillStyle = frame; const mr = Y + hh * .55; x.fillRect(gx, cy, 3, hh - ww / 2); x.fillRect(gx + gw - 3, cy, 3, hh - ww / 2); x.fillRect(gx, cy - 1, gw, 3); x.fillRect(gx, mr - 2, gw, 5); x.fillRect(gx, Y + hh - 4, gw, 4);
      x.fillRect(cx - 1, cy, 2, hh - ww / 2); x.fillRect(gx, (cy + mr) / 2, gw, 2); x.fillRect(gx, (mr + Y + hh) / 2, gw, 2);
      x.strokeStyle = frame; x.lineWidth = 2; for (let a = 1; a < 4; a++) { const an = Math.PI + a * Math.PI / 4; x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + Math.cos(an) * rad, cy + Math.sin(an) * rad); x.stroke() }
      // 窗洞阴影（光从左上来）
      g = x.createLinearGradient(X, 0, X + 9, 0); g.addColorStop(0, 'rgba(0,0,0,.5)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(X, Y, 9, hh);
      g = x.createLinearGradient(0, Y, 0, cy + 6); g.addColorStop(0, 'rgba(0,0,0,.45)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(X, Y, ww, cy + 6 - Y); x.restore();
      // 窗台石：亮顶面 + 下方阴影
      x.fillStyle = '#e6dcc4'; x.fillRect(X - 10, Y + hh + 2, ww + 20, 8); x.fillStyle = 'rgba(255,252,240,.6)'; x.fillRect(X - 10, Y + hh + 2, ww + 20, 2); g = x.createLinearGradient(0, Y + hh + 10, 0, Y + hh + 16); g.addColorStop(0, 'rgba(20,10,5,.4)'); g.addColorStop(1, 'rgba(20,10,5,0)'); x.fillStyle = g; x.fillRect(X - 9, Y + hh + 10, ww + 18, 6);
      // 夜里：亮灯的窗（暖光，窗帘/百叶更亮，格条是暗的），亮子也亮
      if (lit) { y.save(); y.beginPath(); y.moveTo(X, Y + hh); y.lineTo(X, cy); y.arc(cx, cy, rad, Math.PI, 0); y.lineTo(X + ww, Y + hh); y.closePath(); y.clip(); const a = qr(.5, .85);
        g = y.createLinearGradient(0, Y, 0, Y + hh); g.addColorStop(0, `rgba(255,200,125,${a * .75})`); g.addColorStop(.6, `rgba(255,210,140,${a})`); g.addColorStop(1, `rgba(255,190,120,${a * .8})`); y.fillStyle = g; y.fillRect(gx + 3, Y, gw - 6, hh - 4);
        y.fillStyle = '#000'; y.fillRect(gx, mr - 2, gw, 5); y.fillRect(cx - 1, cy, 2, hh); y.fillRect(gx, cy - 1, gw, 3); y.fillRect(gx, (cy + mr) / 2, gw, 2); y.fillRect(gx, (mr + Y + hh) / 2, gw, 2); y.restore() } } }
  noise(x, W, H, 16, 6000); for (let i = 0; i < 2500; i++) { const v = Q() < .5 ? 20 : 235; x.fillStyle = `rgba(${v},${v * .9 | 0},${v * .8 | 0},${qr(.04, .12)})`; x.fillRect(qr(0, W), qr(0, H), 1, 1) }
  s = s0; for (let i = 0; i < 37682; i++) R(); // 旧版 brick() 实测用量
  return [T(c), T(e)] }

// 3 昆士兰木板屋：一整面墙（宽 9m = 512px，约 57px/m；竖向铺满整面墙高，约 4.4m ≈ 116px/m）。
// v139：重画。倒角横木板（每块板下沿阴影 + 上沿高光、逐块色差、错缝、檐下/墙脚脏污），木框双开平开窗 + 三格亮子、
// 窗帘/百叶/室内（玻璃反天空，不再是一块黑），条板遮阳罩 + 托架 + 投影，阳台栏杆（扶手 + 圆木栏杆 + 背后阴影），
// 底层：白色木格栅 + 透出的暗处、木桩、地面泥土线。细节用本地随机数 Q，结束时把共享种子 s 推进旧版用量（24002 次），后面的贴图不变
function house() { const W = 512, H = 512; const [c, x] = cv(W, H); const [e, y] = cv(W, H); y.fillStyle = '#000'; y.fillRect(0, 0, W, H);
  const s0 = s; let q = 3301; const Q = () => (q = (q * 48271) % 2147483647) / 2147483647, qr = (a, b) => a + Q() * (b - a);
  const base = Math.round(H * .26), FL = H - base; // 底层（下方 26%）/ 楼面线
  // —— 木板：14px 一块（≈12cm）
  x.fillStyle = '#efebe1'; x.fillRect(0, 0, W, FL);
  for (let Y = 0, r = 0; Y < FL; Y += 14, r++) { const t = qr(-7, 7); x.fillStyle = `rgba(${t > 0 ? '255,252,244' : '120,110,95'},${Math.abs(t) / 70})`; x.fillRect(0, Y, W, 14);
    const g = x.createLinearGradient(0, Y, 0, Y + 14); g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(.18, 'rgba(255,255,255,0)'); g.addColorStop(.7, 'rgba(0,0,0,0)'); g.addColorStop(.86, 'rgba(60,50,40,.16)'); g.addColorStop(1, 'rgba(40,32,24,.38)'); x.fillStyle = g; x.fillRect(0, Y, W, 14);
    for (let k = 0; k < 2; k++) if (Q() < .55) { const jx = (r * 173 + k * 256 + qr(0, 90)) % W | 0; x.fillStyle = 'rgba(50,42,34,.32)'; x.fillRect(jx, Y + 1, 1, 13); x.fillStyle = 'rgba(255,255,255,.35)'; x.fillRect(jx + 1, Y + 1, 1, 13) } }
  for (let i = 0; i < 2600; i++) { const v = Q() < .5 ? 60 : 255; x.fillStyle = `rgba(${v},${v},${v - 10},${qr(.02, .07)})`; x.fillRect(Q() * W, Q() * FL, qr(2, 9), 1) } // 漆面刷痕
  { const g = x.createLinearGradient(0, FL - 70, 0, FL); g.addColorStop(0, 'rgba(90,80,60,0)'); g.addColorStop(1, 'rgba(90,80,60,.12)'); x.fillStyle = g; x.fillRect(0, FL - 70, W, 70) }
  // —— 檐下阴影（深檐 + 阳台顶棚）
  { const g = x.createLinearGradient(0, 0, 0, 56); g.addColorStop(0, 'rgba(20,18,14,.72)'); g.addColorStop(.45, 'rgba(20,18,14,.30)'); g.addColorStop(1, 'rgba(20,18,14,0)'); x.fillStyle = g; x.fillRect(0, 0, W, 56) }
  x.fillStyle = '#f7f5ee'; x.fillRect(0, 0, W, 5); x.fillStyle = 'rgba(0,0,0,.35)'; x.fillRect(0, 5, W, 2); // 檐口封板
  const [sb, sbx] = cv(W, H); sbx.drawImage(c, 0, 0); // v175：侧墙底稿（只有木板 + 檐下阴影，后面复用）
  // —— 窗：两组木框双开平开窗 + 三格亮子
  const HOOD = ['#4a7a58', '#8a3a32', '#4f6f5a'][Q() * 3 | 0];
  for (const X of [62, 300]) { const ww = 150, hh = 154, Y = 70, fw = 9; // 框外尺寸
    // 窗套（饰边） + 外投影
    x.fillStyle = 'rgba(30,26,20,.28)'; x.fillRect(X - 9, Y - 6, ww + 22, hh + 18);
    x.fillStyle = '#fbfaf6'; x.fillRect(X - 12, Y - 10, ww + 24, hh + 20); x.fillStyle = 'rgba(0,0,0,.10)'; x.fillRect(X - 12, Y + hh + 6, ww + 24, 4);
    // 玻璃区：室内 + 窗帘 + 天空反射
    const gx = X, gy = Y, gw = ww, gh = hh, fan = 34; // 亮子高度
    const inner = (px, py, pw, ph, lit) => { const rnd = Q();
      x.fillStyle = '#5a554c'; x.fillRect(px, py, pw, ph); const ig = x.createLinearGradient(0, py, 0, py + ph); ig.addColorStop(0, 'rgba(190,175,150,.45)'); ig.addColorStop(1, 'rgba(50,40,30,.45)'); x.fillStyle = ig; x.fillRect(px, py, pw, ph);
      if (rnd < .55) { const cc = ['#efe6d2', '#e8ddd0', '#dfe6e4', '#efe0c4', '#e9d2c6'][Q() * 5 | 0]; const cwid = pw * qr(.3, .5); for (const [cx0, cw0] of [[px, cwid], [px + pw - cwid * qr(.8, 1), cwid]]) { x.fillStyle = cc; x.fillRect(cx0, py, cw0, ph); for (let k = cx0 + 3; k < cx0 + cw0; k += 6) { x.fillStyle = 'rgba(0,0,0,.10)'; x.fillRect(k, py, 2, ph) } } }
      else if (rnd < .8) { const bh = ph * qr(.3, .85); x.fillStyle = '#ece8dc'; x.fillRect(px, py, pw, bh); for (let k = py + 3; k < py + bh; k += 5) { x.fillStyle = 'rgba(0,0,0,.13)'; x.fillRect(px, k, pw, 1) } x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(px, py + bh, pw, 2) }
      if (lit) { y.fillStyle = `rgba(255,${200 + qr(0, 30) | 0},${120 + qr(0, 40) | 0},.85)`; y.fillRect(px, py, pw, ph) } };
    const lit = Q() < .7; inner(gx, gy, gw, gh, lit);
    const rg = x.createLinearGradient(gx, gy, gx + gw * .35, gy + gh); rg.addColorStop(0, 'rgba(215,232,245,.62)'); rg.addColorStop(.45, 'rgba(165,192,215,.34)'); rg.addColorStop(1, 'rgba(90,112,132,.26)'); x.fillStyle = rg; x.fillRect(gx, gy, gw, gh);
    x.save(); x.beginPath(); x.rect(gx, gy, gw, gh); x.clip(); for (let j = 0; j < 2; j++) { const sx = gx + qr(10, gw - 20); x.fillStyle = 'rgba(255,255,255,.16)'; x.beginPath(); x.moveTo(sx, gy); x.lineTo(sx + 22, gy); x.lineTo(sx - 30, gy + gh); x.lineTo(sx - 52, gy + gh); x.fill() } x.restore();
    // 木框：外框、亮子横档、两扇中梃、亮子竖档、每扇一根横档
    for (const [ctx, col] of [[x, '#f6f4ee'], [y, '#000']]) { ctx.fillStyle = col; ctx.fillRect(gx, gy, gw, fw); ctx.fillRect(gx, gy + gh - fw, gw, fw); ctx.fillRect(gx, gy, fw, gh); ctx.fillRect(gx + gw - fw, gy, fw, gh); // 夜里窗框不发光
      ctx.fillRect(gx, gy + fan, gw, fw); ctx.fillRect(gx + gw / 2 - 5, gy + fan, 10, gh - fan); for (const k of [1, 2]) ctx.fillRect(gx + gw * k / 3 - 3, gy, 6, fan + fw);
      for (const k of [0, 1]) ctx.fillRect(gx + k * gw / 2, gy + fan + (gh - fan) * .52, gw / 2, 5) }
    x.fillStyle = 'rgba(0,0,0,.22)'; x.fillRect(gx + fw, gy + fw, gw - fw * 2, 2); x.fillRect(gx + fw, gy + fan + fw, gw - fw * 2, 2); // 框内阴影
    // 亮子彩色玻璃（淡）
    for (const k of [0, 1, 2]) { x.fillStyle = ['rgba(200,140,60,.20)', 'rgba(90,150,110,.18)', 'rgba(200,140,60,.20)'][k]; x.fillRect(gx + fw + k * gw / 3, gy + fw, gw / 3 - fw - 2, fan - fw) }
    // 窗台
    x.fillStyle = '#fdfcf8'; x.fillRect(X - 16, Y + hh + 6, ww + 32, 9); x.fillStyle = 'rgba(30,24,18,.40)'; x.fillRect(X - 14, Y + hh + 15, ww + 28, 5);
    // 条板遮阳罩 + 托架 + 在窗上的投影
    const hy = Y - 12, hd = 30; { const g = x.createLinearGradient(0, hy, 0, hy + 64); g.addColorStop(0, 'rgba(15,12,10,.55)'); g.addColorStop(1, 'rgba(15,12,10,0)'); x.fillStyle = g; x.fillRect(X - 14, hy, ww + 28, 64) }
    x.fillStyle = HOOD; x.beginPath(); x.moveTo(X - 22, hy); x.lineTo(X + ww + 22, hy); x.lineTo(X + ww + 12, hy - hd); x.lineTo(X - 12, hy - hd); x.fill();
    for (let k = 0; k < 15; k++) { const bx = X - 18 + k * (ww + 36) / 15; x.fillStyle = 'rgba(0,0,0,.28)'; x.fillRect(bx, hy - hd, 2, hd); x.fillStyle = 'rgba(255,255,255,.16)'; x.fillRect(bx + 2, hy - hd, 3, hd) }
    x.fillStyle = 'rgba(255,255,255,.35)'; x.fillRect(X - 12, hy - hd, ww + 24, 2); x.fillStyle = '#f4f2ea'; x.fillRect(X - 24, hy - 3, ww + 48, 5);
    for (const bx of [X - 8, X + ww + 2]) { x.fillStyle = '#f4f2ea'; x.beginPath(); x.moveTo(bx, hy); x.lineTo(bx + 6, hy); x.lineTo(bx + 6, hy + 22); x.fill(); x.fillStyle = 'rgba(0,0,0,.2)'; x.fillRect(bx + 6, hy, 2, 22) } }
  // —— 阳台栏杆（扶手、圆木栏杆、底横档，背后是阳台阴影）
  const ry = FL - 96; { const g = x.createLinearGradient(0, ry, 0, FL); g.addColorStop(0, 'rgba(25,22,18,.34)'); g.addColorStop(1, 'rgba(25,22,18,.12)'); x.fillStyle = g; x.fillRect(0, ry, W, 96) }
  for (let X = 3; X < W; X += 11) { const bg = x.createLinearGradient(X, 0, X + 5, 0); bg.addColorStop(0, '#d9d5cb'); bg.addColorStop(.45, '#ffffff'); bg.addColorStop(1, '#bdb8ac'); x.fillStyle = bg; x.fillRect(X, ry + 12, 5, 76); x.fillStyle = 'rgba(0,0,0,.12)'; x.fillRect(X + 5, ry + 14, 3, 74) }
  x.fillStyle = '#fbfaf5'; x.fillRect(0, ry, W, 12); x.fillStyle = 'rgba(0,0,0,.28)'; x.fillRect(0, ry + 12, W, 3); x.fillStyle = 'rgba(255,255,255,.7)'; x.fillRect(0, ry, W, 2);
  x.fillStyle = '#f3f1e9'; x.fillRect(0, ry + 86, W, 10); for (const X of [0, 256]) { x.fillStyle = '#f7f5ee'; x.fillRect(X, ry - 2, 10, 98); x.fillStyle = 'rgba(0,0,0,.2)'; x.fillRect(X + 10, ry, 2, 96) } // 栏杆柱
  // 楼面封边板
  x.fillStyle = '#e9e5da'; x.fillRect(0, FL - 2, W, 12); x.fillStyle = 'rgba(0,0,0,.4)'; x.fillRect(0, FL + 10, W, 3);
  // —— 底层：暗处 + 木桩 + 白色斜格栅
  { const g = x.createLinearGradient(0, FL + 10, 0, H); g.addColorStop(0, '#1d1f1b'); g.addColorStop(.6, '#33352e'); g.addColorStop(1, '#4a4636'); x.fillStyle = g; x.fillRect(0, FL + 10, W, H - FL - 10) }
  for (const X of [30, 150, 270, 390]) { x.fillStyle = '#5e5850'; x.fillRect(X, FL + 12, 12, H - FL - 12); x.fillStyle = 'rgba(255,255,255,.08)'; x.fillRect(X, FL + 12, 3, H - FL - 12) } // 里面的木桩（暗）
  const b0 = FL + 14, bh = H - b0 - 10; x.save(); x.beginPath(); x.rect(0, b0, W, bh); x.clip();
  for (const dir of [1, -1]) for (let k = -bh; k < W + bh; k += 17) { x.strokeStyle = 'rgba(0,0,0,.35)'; x.lineWidth = 5; x.beginPath(); x.moveTo(k + 1, b0 + 1); x.lineTo(k + 1 + dir * bh, b0 + bh + 1); x.stroke(); x.strokeStyle = '#eeebe2'; x.lineWidth = 3.4; x.beginPath(); x.moveTo(k, b0); x.lineTo(k + dir * bh, b0 + bh); x.stroke() }
  x.restore();
  for (const X of [0, 128, 256, 384]) { x.fillStyle = '#ece8de'; x.fillRect(X, b0 - 2, 12, bh + 4); x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(X + 12, b0, 2, bh) } // 格栅框
  x.fillStyle = '#ece8de'; x.fillRect(0, b0 - 4, W, 5); x.fillRect(0, b0 + bh - 2, W, 5);
  { const g = x.createLinearGradient(0, H - 30, 0, H); g.addColorStop(0, 'rgba(70,55,35,0)'); g.addColorStop(1, 'rgba(70,55,35,.55)'); x.fillStyle = g; x.fillRect(0, H - 30, W, 30) } // 墙脚泥土/溅水
  for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(80,62,40,${qr(.08, .2)})`; x.fillRect(Q() * W, H - qr(4, 26), qr(1, 3), qr(3, 14)) }
  // v175：侧/后墙变体（下半张贴图）。真实的昆士兰木板屋只有临街正面有阳台栏杆和成对的窗；侧墙是整面木板一直到楼面线，
  // 只开一扇窗。做法：侧墙 = 木板底稿 + 从正面复制一扇窗（含遮阳罩/窗台/夜光）放在中间 + 正面同一套楼面封边板和底层格栅。
  // 贴图变成 512×1024（上半正面、下半侧面，flipY 后 v∈[.5,1] = 正面），同一个材质、同样的 draw call。
  const [C2, X2] = cv(W, H * 2), [E2, Y2] = cv(W, H * 2); Y2.fillStyle = '#000'; Y2.fillRect(0, 0, W, H * 2);
  X2.drawImage(c, 0, 0); Y2.drawImage(e, 0, 0); // 上半：正面
  X2.drawImage(sb, 0, H); X2.fillStyle = 'rgba(25,22,18,.10)'; X2.fillRect(0, H + FL - 40, W, 40); // 下半：整面木板（楼面线上方一点点脏）
  { const wx = 38, wy = 26, ww = 200, wh = 220, dx = (W - ww) / 2 | 0; X2.drawImage(c, wx, wy, ww, wh, dx, H + wy, ww, wh); Y2.drawImage(e, wx, wy, ww, wh, dx, H + wy, ww, wh) } // 中间一扇窗
  X2.drawImage(c, 0, FL - 2, W, H - FL + 2, 0, H + FL - 2, W, H - FL + 2); // 楼面封边板 + 底层格栅/木桩/泥土
  s = s0; for (let i = 0; i < 24002; i++) R(); // 旧版 house() 实测用量
  return [T(C2), T(E2)] }

// 4 铁皮棚 6m × 3.2m
function shed() { const W = 256, H = 256; const [c, x] = cv(W, H); x.fillStyle = '#b8bcbf'; x.fillRect(0, 0, W, H);
  for (let X = 0; X < W; X += 8) { const g = x.createLinearGradient(X, 0, X + 8, 0); g.addColorStop(0, 'rgba(0,0,0,.18)'); g.addColorStop(.5, 'rgba(255,255,255,.28)'); g.addColorStop(1, 'rgba(0,0,0,.18)'); x.fillStyle = g; x.fillRect(X, 0, 8, H) }
  for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(130,80,40,${rr(.03, .12)})`; x.fillRect(rr(0, W), rr(H * .5, H), rr(2, 6), rr(10, 60)) }
  const [e, y] = cv(4, 4); y.fillStyle = '#000'; y.fillRect(0, 0, 4, 4); return [T(c), T(e)] }

// 5 混凝土商业楼 16m（4 层，带状窗 + 底层店面）
function concrete() { const W = 512, H = 512; const [c, x] = cv(W, H); const [e, y] = cv(W, H); y.fillStyle = '#000'; y.fillRect(0, 0, W, H);
  // 预制混凝土板外墙：12m = 4 层 × 4 开间（3m）。底色 + 大块色斑 + 细骨料颗粒
  x.fillStyle = '#d2ccc0'; x.fillRect(0, 0, W, H);
  const blot = (X, Y, r, a) => { for (const dx of [-W, 0, W]) for (const dy of [-H, 0, H]) { const g = x.createRadialGradient(X + dx, Y + dy, 0, X + dx, Y + dy, r); g.addColorStop(0, a); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(X + dx - r, Y + dy - r, r * 2, r * 2) } };
  for (let i = 0; i < 26; i++) blot(R() * W, R() * H, rr(40, 120), R() < .5 ? `rgba(90,82,70,${rr(.05, .11)})` : `rgba(255,252,240,${rr(.06, .12)})`);
  noise(x, W, H, 26, 16000);
  const fl = 4, fh = H / fl, col = 4, cw = W / col, ww = 82, wh = 70, wy = 30; // 窗洞
  // 板缝：每层楼板处横缝，每两开间竖缝（深线 + 下侧高光）
  for (let f = 0; f < fl; f++) { const Y = f * fh + fh - 2; x.fillStyle = 'rgba(40,36,30,.45)'; x.fillRect(0, Y, W, 2); x.fillStyle = 'rgba(255,255,255,.18)'; x.fillRect(0, (Y + 2) % H, W, 1) }
  for (let k = 0; k < col; k += 2) { const X = k * cw; x.fillStyle = 'rgba(40,36,30,.40)'; x.fillRect(X, 0, 2, H); x.fillStyle = 'rgba(255,255,255,.16)'; x.fillRect(X + 2, 0, 1, H) }
  for (let f = 0; f < fl; f++) for (let k = 0; k < col; k++) { const X = k * cw + (cw - ww) / 2, Y = f * fh + wy;
    // 雨痕：窗台两角往下流的灰色水渍（跨贴图上下边界时回绕）
    for (const sx of [X + 3, X + ww - 7]) if (R() < .7) { const L = rr(30, 110), Y0 = Y + wh + 8; for (const dy of [0, -H]) { const g = x.createLinearGradient(0, Y0 + dy, 0, Y0 + dy + L); g.addColorStop(0, `rgba(70,66,58,${rr(.22, .36)})`); g.addColorStop(1, 'rgba(70,66,58,0)'); x.fillStyle = g; x.fillRect(sx + rr(-2, 2), Y0 + dy, rr(3, 7), L) } }
    // 窗洞内侧阴影（凹进去的深度感：上、左深，右下浅）
    x.fillStyle = '#6f6a60'; x.fillRect(X - 4, Y - 4, ww + 8, wh + 8); x.fillStyle = '#9b958a'; x.fillRect(X, Y + wh - 2, ww + 4, 6); x.fillRect(X + ww, Y, 4, wh + 4);
    // 玻璃：天空反射（上亮下暗）+ 每扇略不同
    const t = rr(-.08, .08), g = x.createLinearGradient(X, Y, X + ww * .4, Y + wh); g.addColorStop(0, `rgb(${120 + t * 200 | 0},${146 + t * 200 | 0},${166 + t * 180 | 0})`); g.addColorStop(.55, '#4d6476'); g.addColorStop(1, '#2d3d4a');
    x.fillStyle = g; x.fillRect(X + 2, Y + 2, ww - 2, wh - 2);
    // 室内：百叶/窗帘（浅色）或深色室内
    const rnd = R(); if (rnd < .35) { const bh = (wh - 4) * rr(.25, .9); x.fillStyle = `rgba(222,216,200,${rr(.55, .8)})`; x.fillRect(X + 3, Y + 3, ww - 4, bh); x.fillStyle = 'rgba(0,0,0,.10)'; for (let j = Y + 6; j < Y + 3 + bh; j += 4) x.fillRect(X + 3, j, ww - 4, 1) }
    else if (rnd < .5) { x.fillStyle = `rgba(235,230,215,${rr(.35, .55)})`; x.fillRect(X + 3, Y + 3, ww * .3, wh - 4); x.fillRect(X + ww * .7, Y + 3, ww * .3 - 1, wh - 4) }
    // 斜向高光一条
    x.fillStyle = 'rgba(255,255,255,.07)'; x.beginPath(); x.moveTo(X + ww * .15, Y + 2); x.lineTo(X + ww * .45, Y + 2); x.lineTo(X + ww * .2, Y + wh); x.lineTo(X + 2, Y + wh); x.fill();
    // 铝窗框 + 中梃
    x.strokeStyle = '#a9aba6'; x.lineWidth = 3; x.strokeRect(X + 1.5, Y + 1.5, ww - 1, wh - 1); x.fillStyle = '#a9aba6'; x.fillRect(X + ww / 2 - 1.5, Y, 3, wh); x.fillRect(X, Y + wh * .3, ww, 2);
    x.fillStyle = 'rgba(255,255,255,.35)'; x.fillRect(X, Y, ww, 1);
    // 窗台：突出的混凝土条（上沿亮，下方投影）
    x.fillStyle = '#e2ddd2'; x.fillRect(X - 8, Y + wh + 2, ww + 16, 6); x.fillStyle = 'rgba(255,255,255,.4)'; x.fillRect(X - 8, Y + wh + 2, ww + 16, 1); x.fillStyle = 'rgba(30,26,20,.32)'; x.fillRect(X - 6, Y + wh + 8, ww + 12, 4);
    if (R() < .28) { y.fillStyle = `rgba(255,240,210,${rr(.4, .8)})`; y.fillRect(X + 3, Y + 3, ww - 4, wh - 4) } }
  // 空调外机（挂在窗下）
  for (let i = 0; i < 4; i++) { const k = Math.floor(rr(0, col)), f = Math.floor(rr(0, fl)), X = k * cw + rr(14, cw - 50), Y = f * fh + wy + wh + 16; x.fillStyle = '#e8e6e0'; x.fillRect(X, Y, 32, 20); x.fillStyle = '#9a9a96'; x.beginPath(); x.arc(X + 11, Y + 10, 7, 0, 7); x.fill(); x.fillStyle = 'rgba(0,0,0,.3)'; x.fillRect(X, Y + 20, 32, 3) }
  return [T(c), T(e)] }

// 屋顶：波纹铁皮（白底，用顶点颜色染色）
// 波纹铁皮屋顶（v151）：512² = 1.6 m 坡顶瓦片；两张 0.8 m 宽的板，每张 10 道波纹（~8 cm），烘焙的侧光、搭接阴影、
// 檩条螺钉行、螺钉锈迹、顺坡的雨水污迹和轻微氧化斑。用自己的随机数，不动 R()，后面的贴图不变。
function tin() { for (let i = 0; i < 18000; i++) R(); /* 旧版 noise(…,3000) 的 R() 次数，后面贴图的随机序列保持不变 */ const W = 512, H = 512; const [c, x] = cv(W, H); let q = 913; const L = () => (q = (q * 16807) % 2147483647) / 2147483647;
  const im = x.createImageData(W, H), d = im.data, P = W / 20, sh = [1 + (L() - .5) * .07, 1 + (L() - .5) * .07];
  for (let X = 0; X < W; X++) { const ph = 2 * Math.PI * X / P, v = (.86 - .1 * Math.sin(ph) + .035 * Math.cos(ph)) * sh[X < 256 ? 0 : 1] * 255;
    for (let Y = 0; Y < H; Y++) { const i = (Y * W + X) * 4; d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255 } }
  x.putImageData(im, 0, 0);
  const wrap = (f) => { for (const o of [-W, 0, W]) f(o) };
  for (let k = 0; k < 26; k++) { const cx = L() * W, cy = L() * H, rx = 30 + L() * 90, ry = 20 + L() * 60, a = .025 + L() * .04, warm = L() < .5;
    wrap(o => { const g = x.createRadialGradient(cx + o, cy, 0, cx + o, cy, rx); g.addColorStop(0, warm ? `rgba(120,90,60,${a})` : `rgba(0,0,0,${a})`); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.save(); x.translate(cx + o, cy); x.scale(1, ry / rx); x.translate(-(cx + o), -cy); x.fillRect(cx + o - rx, cy - rx, rx * 2, rx * 2); x.restore() }) }
  for (const X0 of [0, 256]) { x.fillStyle = 'rgba(0,0,0,.38)'; x.fillRect(X0, 0, 2, H); x.fillStyle = 'rgba(0,0,0,.14)'; x.fillRect(X0 + 2, 0, 3, H); x.fillStyle = 'rgba(255,255,255,.22)'; x.fillRect((X0 + W - 3) % W, 0, 2, H) }
  for (const Y0 of [128, 384]) { x.fillStyle = 'rgba(0,0,0,.05)'; x.fillRect(0, Y0 - 1, W, 3);
    for (let r = 0; r < 40; r += 2) { const X = (r + .25) * P + (L() - .5) * 1.5;
      if (L() < .55) { const len = 10 + L() * 70, g = x.createLinearGradient(0, Y0, 0, Y0 + len); g.addColorStop(0, `rgba(130,70,35,${.12 + L() * .16})`); g.addColorStop(1, 'rgba(130,70,35,0)'); x.fillStyle = g; x.fillRect(X - 1.5, Y0, 3, len) }
      x.fillStyle = 'rgba(0,0,0,.45)'; x.beginPath(); x.arc(X + .6, Y0 + .8, 2.4, 0, 7); x.fill(); x.fillStyle = 'rgba(235,235,230,.9)'; x.beginPath(); x.arc(X, Y0, 2, 0, 7); x.fill() } }
  for (let k = 0; k < 70; k++) { const X = Math.floor(L() * 40) * P + P * (.1 + L() * .3), Y = L() * H, len = 30 + L() * 180, a = .03 + L() * .07;
    wrap(o => { const g = x.createLinearGradient(0, Y, 0, Y + len); g.addColorStop(0, `rgba(40,35,30,0)`); g.addColorStop(.3, `rgba(40,35,30,${a})`); g.addColorStop(1, 'rgba(40,35,30,0)'); x.fillStyle = g; x.fillRect(X, Y + o, 2 + L() * 4, len) }) }
  for (let k = 0; k < 2500; k++) { const v = L() < .5 ? 0 : 255; x.fillStyle = `rgba(${v},${v},${v},${L() * .05})`; x.fillRect(L() * W, L() * H, 1 + L() * 2, 1 + L() * 2) }
  return T(c) }
// 平屋顶（v151，只给 flat 屋顶用；gravel() 还给地面用，不动）：6 m 瓦片，防水卷材条 1.5 m、搭接线只沿一个方向，
// 低频斑驳、积水渍、修补块、细裂缝和细骨料颗粒。平均亮度 ≈ 旧沙砾。
function roofFlat() { const W = 512, H = 512; const [c, x] = cv(W, H); let q = 4211; const L = () => (q = (q * 16807) % 2147483647) / 2147483647;
  x.fillStyle = '#bfbbb3'; x.fillRect(0, 0, W, H); const wrap = (f) => { for (const ox of [-W, 0, W]) for (const oy of [-H, 0, H]) f(ox, oy) };
  for (let k = 0; k < 60; k++) { const cx = L() * W, cy = L() * H, r = 25 + L() * 110, dk = L() < .5, a = .02 + L() * .03;
    wrap((ox, oy) => { const g = x.createRadialGradient(cx + ox, cy + oy, 0, cx + ox, cy + oy, r); g.addColorStop(0, dk ? `rgba(60,56,50,${a})` : `rgba(255,252,245,${a})`); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(cx + ox - r, cy + oy - r, r * 2, r * 2) }) }
  for (let k = 0; k < 2; k++) { const cx = L() * W, cy = L() * H, rx = 25 + L() * 50, ry = rx * (.4 + L() * .4); wrap((ox, oy) => { x.save(); x.translate(cx + ox, cy + oy); x.scale(1, ry / rx);
    x.fillStyle = 'rgba(70,66,58,.045)'; x.beginPath(); x.arc(0, 0, rx, 0, 7); x.fill(); x.strokeStyle = 'rgba(70,62,50,.08)'; x.lineWidth = 2; for (const f of [1, .7]) { x.beginPath(); x.arc(0, 0, rx * f, 0, 7); x.stroke() } x.restore() }) }
  for (let k = 0; k < 6; k++) { const X = L() * W, Y = L() * H, w = 20 + L() * 50, h = 14 + L() * 40, t = L() < .5 ? 'rgba(40,40,40,.09)' : 'rgba(255,255,250,.08)'; wrap((ox, oy) => { x.fillStyle = t; x.fillRect(X + ox, Y + oy, w, h); x.strokeStyle = 'rgba(0,0,0,.1)'; x.lineWidth = 1; x.strokeRect(X + ox + .5, Y + oy + .5, w, h) }) }
  for (let k = 0; k < 9; k++) { let X = L() * W, Y = L() * H; x.strokeStyle = 'rgba(30,28,25,.16)'; x.lineWidth = 1; x.beginPath(); x.moveTo(X, Y); for (let j = 0; j < 8; j++) { X += (L() - .5) * 26; Y += (L() - .5) * 26; x.lineTo(X, Y) } x.stroke() }
  for (let Y0 = 0; Y0 < H; Y0 += 128) { x.fillStyle = 'rgba(0,0,0,.13)'; x.fillRect(0, Y0, W, 2); x.fillStyle = 'rgba(255,255,255,.1)'; x.fillRect(0, Y0 + 2, W, 3); x.fillStyle = 'rgba(0,0,0,.03)'; x.fillRect(0, Y0 + 5, W, 10) }
  for (let k = 0; k < 40000; k++) { const v = L() < .5 ? 0 : 255; x.fillStyle = `rgba(${v},${v},${v},${L() * .12})`; x.fillRect(L() * W, L() * H, 1 + L() * 1.5, 1 + L() * 1.5) }
  return T(c) }
// 平屋顶：沙砾 + 接缝
function gravel() { const W = 256, H = 256; const [c, x] = cv(W, H); x.fillStyle = '#bdbab2'; x.fillRect(0, 0, W, H); noise(x, W, H, 50, 30000);
  x.strokeStyle = 'rgba(0,0,0,.15)'; x.lineWidth = 2; for (let k = 0; k < W; k += 64) { x.beginPath(); x.moveTo(k, 0); x.lineTo(k, H); x.stroke(); x.beginPath(); x.moveTo(0, k); x.lineTo(W, k); x.stroke() } return T(c) }
// 石板路（步行街 / 广场）v207：旧版 = 256² 随机色块砖、无缝、偏白，远看像迷彩噪点。
// 新版 512² / 4 m：0.4×0.2 m 花岗岩条石错缝铺（10×20 块），2 px 填砂暗缝 + 斜光倒角（上左亮、下右暗），
// 每块色调 ±（偶尔一块深灰 / 偏暖），云母黑点 + 石英白点颗粒，低频污渍、口香糖点、雨渍。
// 自带 PRNG，并空转旧版用掉的 20144 次 R()，后面的贴图随机序列不变。?pavers=0 → 旧版。
function pavers() { if (/[?&]pavers=0/.test(location.search)) return paversOld(); for (let i = 0; i < 20144; i++) R();
  const W = 512, H = 512, NC = 10, NR = 20, PW = W / NC, PH = H / NR; const [c, x] = cv(W, H); let q = 90731; const L = () => (q = (q * 16807) % 2147483647) / 2147483647;
  const wrap = (f) => { for (const ox of [-W, 0, W]) for (const oy of [-H, 0, H]) f(ox, oy) };
  const blob = (cx, cy, r, col, a, sy = 1) => wrap((ox, oy) => { x.save(); x.translate(cx + ox, cy + oy); x.scale(1, sy); const g = x.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(1, `rgba(${col},0)`); x.fillStyle = g; x.fillRect(-r, -r, r * 2, r * 2); x.restore() });
  x.fillStyle = '#6f6a61'; x.fillRect(0, 0, W, H); // 缝里的砂
  for (let r = 0; r < NR; r++) for (let k = -1; k < NC; k++) { const x0 = k * PW + (r % 2) * PW / 2, y0 = r * PH, u = L(), t = (L() - .5) * 12, w = (L() - .5) * 6;
    let R0 = 166 + t + w, G0 = 161 + t, B0 = 152 + t - w; if (u < .035) { R0 -= 26; G0 -= 25; B0 -= 23 } else if (u < .12) { R0 += 6; G0 += 1; B0 -= 8 } else if (u < .16) { R0 += 9; G0 += 9; B0 += 9 }
    const f = (dx) => { const X = x0 + dx; x.fillStyle = `rgb(${R0 | 0},${G0 | 0},${B0 | 0})`; x.fillRect(X + 1, y0 + 1, PW - 2, PH - 2);
      x.fillStyle = 'rgba(255,252,244,.16)'; x.fillRect(X + 1, y0 + 1, PW - 2, 1.2); x.fillRect(X + 1, y0 + 1, 1.2, PH - 2);
      x.fillStyle = 'rgba(30,26,20,.2)'; x.fillRect(X + 1, y0 + PH - 2.2, PW - 2, 1.2); x.fillRect(X + PW - 2.2, y0 + 1, 1.2, PH - 2) };
    f(0); if (x0 + PW > W) f(-W) }
  // 低频斑驳（亮 / 暗）、雨渍 / 油渍
  for (let k = 0; k < 60; k++) { const dk = L() < .6; blob(L() * W, L() * H, 20 + L() * 80, dk ? '60,55,48' : '236,232,222', .03 + L() * .05) }
  for (let k = 0; k < 8; k++) blob(L() * W, L() * H, 10 + L() * 30, L() < .3 ? '74,84,66' : '48,43,38', .07 + L() * .08, .5 + L() * .5);
  // 花岗岩颗粒：黑云母 / 石英 / 长石
  for (let k = 0; k < 30000; k++) { const u = L(), v = u < .45 ? 40 + L() * 40 | 0 : u < .9 ? 205 + L() * 50 | 0 : 0; x.fillStyle = v ? `rgba(${v},${v - 2},${v - 5},${.08 + L() * .2})` : `rgba(170,120,100,${.08 + L() * .12})`; const z = .6 + L() * 1.3; x.fillRect(L() * W, L() * H, z, z) }
  // 口香糖点
  for (let k = 0; k < 40; k++) { x.fillStyle = `rgba(${60 + L() * 30 | 0},${58 + L() * 26 | 0},${54 + L() * 22 | 0},${.25 + L() * .3})`; x.beginPath(); x.arc(L() * W, L() * H, 1 + L() * 2, 0, 7); x.fill() }
  const t = T(c); t.name = 'pavers'; return t }
function paversOld() { const W = 256, H = 256; const [c, x] = cv(W, H); x.fillStyle = '#b9b2a6'; x.fillRect(0, 0, W, H);
  for (let r = 0; r < 16; r++) for (let k = 0; k < 9; k++) { const t = rr(-14, 14); x.fillStyle = `rgb(${190 + t},${182 + t},${168 + t})`; x.fillRect(k * 32 + (r % 2) * 16 + 1, r * 16 + 1, 30, 14) } noise(x, W, H, 18, 5000); const t = T(c); t.name = 'pavers'; return t }

function asphalt() { const W = 512, H = 512; const [c, x] = cv(W, H); x.fillStyle = '#5b5b5c'; x.fillRect(0, 0, W, H);
  for (let i = 0; i < 60000; i++) { const v = rr(60, 150) | 0; x.fillStyle = `rgba(${v},${v},${v - 4},${rr(.15, .5)})`; const s = rr(.6, 2.2); x.fillRect(R() * W, R() * H, s, s) }
  for (let i = 0; i < 18; i++) { x.fillStyle = `rgba(30,30,32,${rr(.04, .1)})`; x.beginPath(); x.ellipse(R() * W, R() * H, rr(30, 120), rr(20, 70), R() * 3, 0, 7); x.fill() }
  x.strokeStyle = 'rgba(25,25,25,.35)'; x.lineWidth = 1.2; for (let i = 0; i < 6; i++) { let px = R() * W, py = R() * H; x.beginPath(); x.moveTo(px, py); for (let k = 0; k < 8; k++) { px += rr(-18, 18); py += rr(-18, 18); x.lineTo(px, py) } x.stroke() }
  for (let i = 0; i < 8; i++) { x.fillStyle = `rgba(20,20,20,${rr(.05, .12)})`; x.fillRect(0, R() * H, W, rr(2, 6)) } return T(c) }
// 人行道（v158）：5 m 瓦片 = 4×4 块 1.25 m 现浇混凝土板。低频斑驳、细骨料、每块板色调不同（一块新补的深色板），
// 细锯缝（暗线 + 一侧亮边）比旧版淡得多，接缝和路的方向不一致时不再像斜着的白瓷砖；发丝裂缝、雨渍、口香糖点、锈斑、角部崩边。
// 自带 PRNG，并空转旧版用掉的 180176 次 R()，后面的贴图（leaves / grass / shop）随机序列不变。
function sidewalk() { for (let i = 0; i < 180176; i++) R(); const W = 512, H = 512, S = 128; const [c, x] = cv(W, H); let q = 6151; const L = () => (q = (q * 16807) % 2147483647) / 2147483647;
  const wrap = (f) => { for (const ox of [-W, 0, W]) for (const oy of [-H, 0, H]) f(ox, oy) };
  const blob = (cx, cy, r, col, a, sy = 1) => wrap((ox, oy) => { x.save(); x.translate(cx + ox, cy + oy); x.scale(1, sy); const g = x.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(1, `rgba(${col},0)`); x.fillStyle = g; x.fillRect(-r, -r, r * 2, r * 2); x.restore() });
  x.fillStyle = '#aca89f'; x.fillRect(0, 0, W, H);
  // 每块板：色调 ±、冷暖微差；一块补过的新板更深更灰
  const patch = Math.floor(L() * 16); for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) { const t = (L() - .5) * 16, w = (L() - .5) * 5, np = r * 4 + k === patch;
    x.fillStyle = np ? 'rgb(161,160,155)' : `rgb(${173 + t + w | 0},${169 + t | 0},${160 + t - w | 0})`; x.fillRect(k * S, r * S, S, S) }
  // 低频斑驳（亮 / 暗）
  for (let k = 0; k < 70; k++) { const dk = L() < .55; blob(L() * W, L() * H, 18 + L() * 70, dk ? '70,64,56' : '235,232,224', .03 + L() * .05) }
  // 雨渍 / 油渍 / 树荫下的绿灰色水渍
  for (let k = 0; k < 9; k++) { const g = L() < .35; blob(L() * W, L() * H, 10 + L() * 34, g ? '78,88,70' : '58,52,46', .06 + L() * .07, .5 + L() * .5) }
  // 细骨料：小颗亮 / 暗石子
  for (let k = 0; k < 26000; k++) { const v = L() < .5 ? 60 + L() * 50 | 0 : 200 + L() * 55 | 0; x.fillStyle = `rgba(${v},${v - 2},${v - 6},${.05 + L() * .13})`; const z = .6 + L() * 1.4; x.fillRect(L() * W, L() * H, z, z) }
  // 气孔
  for (let k = 0; k < 900; k++) { x.fillStyle = `rgba(50,46,40,${.12 + L() * .18})`; x.beginPath(); x.arc(L() * W, L() * H, .5 + L() * .9, 0, 7); x.fill() }
  // 发丝裂缝（从接缝或板角起）
  for (let k = 0; k < 7; k++) { let X = Math.floor(L() * 4) * S + (L() < .5 ? 0 : L() * S), Y = Math.floor(L() * 4) * S + L() * S, a = L() * 6.3; x.strokeStyle = `rgba(45,40,35,${.18 + L() * .14})`; x.lineWidth = .8;
    const pts = [[X, Y]]; for (let j = 0, n = 5 + L() * 8; j < n; j++) { a += (L() - .5) * 1.1; X += Math.cos(a) * 7; Y += Math.sin(a) * 7; pts.push([X, Y]) } wrap((ox, oy) => { x.beginPath(); x.moveTo(pts[0][0] + ox, pts[0][1] + oy); for (const [u, v] of pts) x.lineTo(u + ox, v + oy); x.stroke() }) }
  // 口香糖点 / 小污点
  for (let k = 0; k < 34; k++) { const X = L() * W, Y = L() * H, r = 1 + L() * 2.2; x.fillStyle = `rgba(40,38,36,${.2 + L() * .25})`; x.beginPath(); x.ellipse(X, Y, r, r * (.7 + L() * .3), L() * 3, 0, 7); x.fill(); x.fillStyle = 'rgba(255,255,255,.08)'; x.beginPath(); x.arc(X - r * .3, Y - r * .3, r * .45, 0, 7); x.fill() }
  // 锈斑（以前的金属件位置）
  for (let k = 0; k < 2; k++) blob(L() * W, L() * H, 6 + L() * 9, '125,72,38', .14 + L() * .1, .6);
  // 锯缝：暗线 2 px + 下一侧 1 px 亮边，缝边略脏；角部偶尔崩边
  x.fillStyle = 'rgba(70,64,58,.07)'; for (let k = 0; k < 4; k++) { x.fillRect(k * S - 4, 0, 8, H); x.fillRect(0, k * S - 4, W, 8) }
  for (let k = 0; k < 4; k++) { x.fillStyle = 'rgba(58,53,47,.42)'; x.fillRect(k * S, 0, 1.6, H); x.fillRect(0, k * S, W, 1.6); x.fillStyle = 'rgba(255,253,246,.16)'; x.fillRect(k * S + 1.6, 0, 1, H); x.fillRect(0, k * S + 1.6, W, 1) }
  for (let k = 0; k < 6; k++) { const X = Math.floor(L() * 4) * S, Y = Math.floor(L() * 4) * S, r = 3 + L() * 4; wrap((ox, oy) => { x.fillStyle = 'rgba(70,64,57,.28)'; x.beginPath(); x.moveTo(X + ox, Y + oy - r); x.lineTo(X + ox + r * (.6 + L() * .6), Y + oy + (L() - .5) * r); x.lineTo(X + ox, Y + oy + r); x.lineTo(X + ox - r * .8, Y + oy); x.closePath(); x.fill() }) }
  return T(c) }
function leaves() { const W = 128, H = 128; const [c, x] = cv(W, H); x.fillStyle = '#c8c8c8'; x.fillRect(0, 0, W, H); for (let i = 0; i < 700; i++) { const v = rr(90, 255) | 0; x.fillStyle = `rgba(${v},${v},${v},.8)`; x.beginPath(); x.ellipse(R() * W, R() * H, rr(1.5, 4), rr(1, 2.5), R() * 3, 0, 7); x.fill() } return T(c) }
function grass() { const W = 512, H = 512; const [c, x] = cv(W, H); x.fillStyle = '#5f7f3e'; x.fillRect(0, 0, W, H);
  for (let i = 0; i < 260; i++) { x.fillStyle = `rgba(${R() < .5 ? '70,100,40' : '120,130,70'},${rr(.08, .22)})`; x.beginPath(); x.ellipse(R() * W, R() * H, rr(10, 50), rr(8, 40), R() * 3, 0, 7); x.fill() }
  for (let i = 0; i < 26000; i++) { const g = rr(80, 170) | 0; x.strokeStyle = `rgba(${g * .55 | 0},${g},${g * .4 | 0},${rr(.25, .6)})`; x.lineWidth = rr(.6, 1.4); const px = R() * W, py = R() * H, a = rr(-.5, .5), l = rr(2, 6); x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.sin(a) * l, py - Math.cos(a) * l); x.stroke() }
  for (let i = 0; i < 300; i++) { x.fillStyle = `rgba(140,120,80,${rr(.1, .25)})`; x.fillRect(R() * W, R() * H, rr(1, 3), rr(1, 3)) } return T(c) }
export function poolTex() { const [c, x] = cv(128, 128); const g = x.createRadialGradient(64, 64, 2, 64, 64, 64); g.addColorStop(0, 'rgba(255,214,150,0.9)'); g.addColorStop(.35, 'rgba(255,190,120,0.45)'); g.addColorStop(1, 'rgba(255,170,100,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return T(c) }
export function cloudTex() { const W = 512; const [c, x] = cv(W, W); x.fillStyle = 'rgba(0,0,0,0)'; x.clearRect(0, 0, W, W);
  for (let k = 0; k < 90; k++) { const cx = R() * W, cy = R() * W, s = rr(30, 110); for (let j = 0; j < 14; j++) { const px = cx + rr(-s, s), py = cy + rr(-s * .4, s * .4), r = rr(s * .25, s * .6); for (const [ox, oy] of [[0, 0], [W, 0], [-W, 0], [0, W], [0, -W]]) { const g = x.createRadialGradient(px + ox, py + oy, 0, px + ox, py + oy, r); g.addColorStop(0, 'rgba(255,255,255,.22)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.beginPath(); x.arc(px + ox, py + oy, r, 0, 7); x.fill() } } } return T(c) }
// 商铺橱窗图集 512×512：4 行 × 2 列，每格 256×120（≈5.3 m × 3.05 m 一开间），底部 32 px：左白块（不发光，遮阳棚/框）右白块（夜间微亮：招牌带/棚底筒灯）
function shopfronts() { const W = 512, H = 512, CW = 256, CH = 120; const [c, x] = cv(W, H); const [e, y] = cv(W, H); y.fillStyle = '#000'; y.fillRect(0, 0, W, H);
  x.fillStyle = '#fff'; x.fillRect(0, 480, W, 32); y.fillStyle = 'rgb(72,62,50)'; y.fillRect(262, 486, 244, 20);
  const FR = ['#2b2d30', '#d9d9d6', '#6b4a2f', '#1f3a2c', '#3a3f46', '#efefea', '#7a2a24', '#22303f'];
  const kinds = ['retail', 'cafe', 'pharm', 'shutter', 'fashion', 'retail', 'cafe', 'office'];
  for (let i = 0; i < 8; i++) { const X = (i % 2) * CW, Y = Math.floor(i / 2) * CH, k = kinds[i], fr = FR[i];
    const kp = 12, top = 8, gx = X + 6, gy = Y + top, gw = CW - 12, gh = CH - top - kp; // 玻璃区
    // 室内：后墙 + 地面
    const wall = { retail: '#e9e2d2', cafe: '#6e4a32', pharm: '#f2f4f5', shutter: '#3b3a37', fashion: '#ddd6cc', office: '#cfd6dc' }[k];
    x.fillStyle = wall; x.fillRect(gx, gy, gw, gh); const fg = x.createLinearGradient(0, gy + gh * .7, 0, gy + gh); fg.addColorStop(0, 'rgba(0,0,0,0)'); fg.addColorStop(1, 'rgba(60,45,30,.45)'); x.fillStyle = fg; x.fillRect(gx, gy, gw, gh);
    const glow = (a, px = gx, py = gy, pw = gw, ph = gh) => { y.fillStyle = `rgba(255,226,180,${a})`; y.fillRect(px, py, pw, ph) };
    if (k === 'retail' || k === 'pharm') { glow(k === 'pharm' ? .85 : .7); for (let r = 0; r < 4; r++) { const sy = gy + 14 + r * (gh - 22) / 4; x.fillStyle = k === 'pharm' ? '#ffffff' : '#8a7a66'; x.fillRect(gx + 4, sy + 16, gw - 8, 3); for (let px = gx + 6; px < gx + gw - 8; px += rr(4, 9)) { x.fillStyle = `hsl(${R() * 360 | 0},${k === 'pharm' ? 35 : 60}%,${rr(40, 70) | 0}%)`; const ph = rr(6, 15); x.fillRect(px, sy + 16 - ph, rr(3, 7), ph) } } }
    if (k === 'cafe') { glow(.55); for (let j = 0; j < 4; j++) { const lx = gx + 20 + j * gw / 4; x.strokeStyle = '#222'; x.lineWidth = 1; x.beginPath(); x.moveTo(lx, gy); x.lineTo(lx, gy + 18); x.stroke(); x.fillStyle = '#ffd27a'; x.beginPath(); x.arc(lx, gy + 21, 5, Math.PI, 0); x.fill(); y.fillStyle = 'rgba(255,215,140,1)'; y.beginPath(); y.arc(lx, gy + 22, 11, 0, 7); y.fill() }
      x.fillStyle = '#c9b79c'; x.fillRect(gx + gw * .55, gy + gh * .55, gw * .42, gh * .45); x.fillStyle = '#3a2a1e'; x.fillRect(gx + gw * .55, gy + gh * .55, gw * .42, 3); // 吧台
      for (let j = 0; j < 3; j++) { const tx = gx + 14 + j * 32; x.fillStyle = '#2a2420'; x.fillRect(tx, gy + gh * .66, 20, 3); x.fillRect(tx + 9, gy + gh * .66, 2, gh * .34); x.fillStyle = 'rgba(30,24,20,.85)'; x.beginPath(); x.ellipse(tx + 10 + (j % 2 ? 12 : -8), gy + gh * .58, 5, 7, 0, 0, 7); x.fill(); x.fillRect(tx + (j % 2 ? 18 : -2), gy + gh * .6, 8, 14) } }
    if (k === 'fashion') { glow(.75); for (let j = 0; j < 3; j++) { const mx = gx + 30 + j * 70; x.fillStyle = `hsl(${R() * 360 | 0},45%,${rr(35, 60) | 0}%)`; x.fillRect(mx - 9, gy + 30, 18, 34); x.fillStyle = '#e8d7c4'; x.beginPath(); x.arc(mx, gy + 23, 6, 0, 7); x.fill(); x.fillStyle = '#bbb'; x.fillRect(mx - 1, gy + 64, 2, gh - 66); x.fillRect(mx - 8, gy + gh - 3, 16, 3) } y.fillStyle = 'rgba(255,245,225,.9)'; for (let j = 0; j < 3; j++) y.fillRect(gx + 22 + j * 70, gy + 14, 18, 54) }
    if (k === 'office') { glow(.4); x.fillStyle = 'rgba(240,240,236,.75)'; for (let j = 0; j < 9; j++) x.fillRect(gx, gy + j * gh / 9, gw, gh / 18); }
    if (k === 'shutter') { const sh = gh * .62; x.fillStyle = '#9a9c9e'; x.fillRect(gx, gy, gw, sh); for (let j = 0; j < sh; j += 4) { x.fillStyle = 'rgba(0,0,0,.22)'; x.fillRect(gx, gy + j, gw, 1); x.fillStyle = 'rgba(255,255,255,.18)'; x.fillRect(gx, gy + j + 1, gw, 1) } x.fillStyle = '#55585b'; x.fillRect(gx, gy + sh - 3, gw, 3); for (let j = 0; j < 5; j++) { x.strokeStyle = `hsla(${R() * 360 | 0},70%,45%,.55)`; x.lineWidth = rr(2, 4); x.beginPath(); x.moveTo(gx + rr(10, gw - 40), gy + rr(10, sh - 10)); x.bezierCurveTo(gx + rr(0, gw), gy + rr(0, sh), gx + rr(0, gw), gy + rr(0, sh), gx + rr(10, gw - 10), gy + rr(10, sh - 10)); x.stroke() } glow(.25, gx, gy + sh, gw, gh - sh) }
    // 门（右侧一扇，带推杆）
    const dw = 46, dx = gx + gw - dw - 10; if (k !== 'shutter' && k !== 'office') { x.fillStyle = 'rgba(20,24,28,.18)'; x.fillRect(dx, gy, dw, gh); x.fillStyle = fr; x.fillRect(dx - 3, gy, 3, gh); x.fillRect(dx + dw, gy, 3, gh); x.fillStyle = '#c8ccd0'; x.fillRect(dx + 6, gy + gh * .45, 3, 22) }
    // 玻璃反射：天空渐变 + 斜向高光
    const rg = x.createLinearGradient(gx, gy, gx + gw * .3, gy + gh); rg.addColorStop(0, 'rgba(190,215,235,.42)'); rg.addColorStop(.5, 'rgba(120,150,175,.18)'); rg.addColorStop(1, 'rgba(40,55,70,.30)'); x.fillStyle = rg; x.fillRect(gx, gy, gw, gh);
    x.save(); x.beginPath(); x.rect(gx, gy, gw, gh); x.clip(); for (let j = 0; j < 2; j++) { const sx = gx + rr(10, gw - 40); x.fillStyle = 'rgba(255,255,255,.14)'; x.beginPath(); x.moveTo(sx, gy); x.lineTo(sx + 26, gy); x.lineTo(sx - 20, gy + gh); x.lineTo(sx - 46, gy + gh); x.fill() } x.restore();
    // 贴纸 / 营业时间
    if (k !== 'shutter' && R() < .8) { x.fillStyle = k === 'pharm' ? '#2e9d4a' : '#c62828'; x.fillRect(gx + 10, gy + gh - 26, 34, 12); x.fillStyle = '#fff'; x.font = 'bold 9px Helvetica,Arial,sans-serif'; x.fillText(k === 'cafe' ? 'OPEN' : k === 'pharm' ? '+ CHEMIST' : 'SALE', gx + 12, gy + gh - 17) }
    // 框：顶框 / 竖框 / 踢脚板
    x.fillStyle = fr; x.fillRect(X, Y, CW, top); x.fillRect(X, Y, 6, CH); x.fillRect(X + CW - 6, Y, 6, CH); x.fillRect(gx + gw * .42, gy, 3, gh); x.fillStyle = 'rgba(255,255,255,.18)'; x.fillRect(X, Y + top - 1, CW, 1);
    const kg = x.createLinearGradient(0, Y + CH - kp, 0, Y + CH); kg.addColorStop(0, '#8d8a84'); kg.addColorStop(1, '#5e5b56'); x.fillStyle = kg; x.fillRect(X, Y + CH - kp, CW, kp); x.fillStyle = 'rgba(0,0,0,.35)'; x.fillRect(X, Y + CH - kp, CW, 1) }
  noise(x, W, 480, 7, 2500); const a = T(c), b = T(e); for (const t of [a, b]) { t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping } return [a, b] }
export function makeBneTex() { s = 77; const o = office(), a = apartment(), b = brick(), h = house(), sh = shed(), co = concrete();
  return { walls: [o, a, b, h, sh, co], tin: tin(), gravel: gravel(), pavers: pavers(), asphalt: asphalt(), sidewalk: sidewalk(), leaves: leaves(), grass: grass(), shop: shopfronts(), roofFlat: roofFlat() } }

// 路牌图集（2048×2048，256 个格子）
export function signAtlas(names) { const [c, x] = cv(2048, 2048); const map = {}; let i = 0;
  for (const n of names) { if (i >= 256 || map[n] != null) continue; const X = (i % 8) * 256, Y = Math.floor(i / 8) * 64; x.fillStyle = '#0b6b3a'; x.fillRect(X, Y, 256, 64); x.strokeStyle = '#fff'; x.lineWidth = 4; x.strokeRect(X + 5, Y + 5, 246, 54); x.fillStyle = '#fff'; let fs = 34; x.font = `bold ${fs}px Helvetica,Arial,sans-serif`; while (x.measureText(n).width > 230 && fs > 16) { fs -= 2; x.font = `bold ${fs}px Helvetica,Arial,sans-serif` } x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(n, X + 128, Y + 34); map[n] = i++ }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return { tex: t, map } }
