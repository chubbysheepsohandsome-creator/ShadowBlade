// 雷暴：下雨时随机打闪电（天空闪光 + 可见闪电 + 按距离延迟的雷声）。
// 纯逻辑部分（排程、闪光包络、闪电形状）不依赖 three，可在 node 里单测（tests/tstorm.mjs）。
import * as THREE from 'three';

// 一次雷击：距离 d（米）、方位 az、是否云地闪（可见闪电）、2–4 次频闪
export function makeStrike(R, d, o) {
  d = d ?? 300 + R() * 2700;
  const n = 2 + (R() * 3 | 0), pulses = []; let t = 0;
  for (let i = 0; i < n; i++) { pulses.push({ t, len: .045 + R() * .05, a: i === 0 ? 1 : .45 + R() * .5 }); t += .07 + R() * .13 }
  return { d, az: R() * Math.PI * 2, bolt: R() < .55, pulses, dur: t + .12, thunderAt: Math.min(9, Math.max(.25, d / 343)), k: Math.max(.15, Math.min(1, 1 - (d - 300) / 3000)), ...o };
}
// 闪光强度 0..1（t = 从雷击开始的秒数）
export function flashAt(s, t) { let f = 0; for (const p of s.pulses) { const u = t - p.t; if (u < 0) continue; f = Math.max(f, p.a * (u < p.len ? 1 : Math.exp(-(u - p.len) * 22))) } return f * s.k }
// 下一次雷击间隔（秒）
export const nextGap = R => 8 + R() * 22;
// 闪电折线：从云底 (0, top) 往下到 bot，带随机横向抖动和 1–2 条分支。返回 [[x,y],...] 的折线列表（单位：米，在雷击方向的切平面内）
export function boltPaths(R, top = 260, bot = -10) {
  const main = [[0, top]]; let x = 0, y = top; const step = (top - bot) / 14;
  while (y > bot) { y -= step * (.6 + R() * .8); x += (R() - .5) * step * 1.3; main.push([x, Math.max(bot, y)]) }
  const out = [main], nb = 1 + (R() * 2 | 0);
  for (let b = 0; b < nb; b++) { const i = 2 + (R() * (main.length - 6) | 0), br = [main[i].slice()]; let [bx, by] = main[i]; const dir = R() < .5 ? -1 : 1, segs = 3 + (R() * 4 | 0);
    for (let j = 0; j < segs; j++) { by -= step * (.5 + R() * .6); bx += dir * step * (.4 + R() * .7); br.push([bx, by]) } out.push(br) }
  return out;
}

// three 部分：一个跟随相机的闪电网格（1 个 draw call，只在闪光时可见）+ 闪光值
export function makeLightning(scene, R) {
  const mat = new THREE.MeshBasicMaterial({ color: 0xe8ecff, transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, vertexColors: true, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(new THREE.BufferGeometry(), mat); mesh.visible = false; mesh.frustumCulled = false; mesh.renderOrder = -0.4; scene.add(mesh);
  const st = { cur: null, t: 0, gap: 6 + R() * 10, flash: 0, thunderDone: true, mesh };
  function build(s) {
    const RAD = 430, el = .02; const dir = new THREE.Vector3(Math.sin(s.az), 0, Math.cos(s.az)), side = new THREE.Vector3(dir.z, 0, -dir.x);
    const pos = [], col = [], idx = []; const scl = (.9 + (1 - s.k) * .3) * .72;
    boltPaths(R).forEach((path, pi) => { const w0 = pi === 0 ? 1.7 : .9;
      for (let i = 0; i < path.length; i++) { const [px, py] = path[i]; const w = w0 * (1 - i / path.length * .5), c = pi === 0 ? 1 : .6;
        // 每个节点 4 个顶点：外晕-核心-核心-外晕（外晕暗淡紫，叠加混合下像辉光）
        const base = new THREE.Vector3().addScaledVector(dir, RAD).addScaledVector(side, px * scl); const yy = RAD * el + py * scl;
        for (const [o, cc] of [[-w * 2.6, 0], [-w * .5, c], [w * .5, c], [w * 2.6, 0]]) { pos.push(base.x + side.x * o, yy, base.z + side.z * o); if (cc) col.push(cc * .85, cc * .88, cc); else col.push(.07, .07, .16) }
        if (i > 0) { const a = pos.length / 3 - 8, b = a + 4; for (let q = 0; q < 3; q++) idx.push(a + q, b + q, a + q + 1, a + q + 1, b + q, b + q + 1) } } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
    mesh.geometry.dispose(); mesh.geometry = g;
  }
  st.strike = (d, o) => { const s = st.cur = makeStrike(R, d, o); st.t = 0; st.thunderDone = false; if (s.bolt) build(s); return s };
  // 返回 {flash, thunder: strike|null}；thunder 在雷声该响的那一帧给出一次
  st.update = (dt, raining, cam) => {
    mesh.position.copy(cam.position); let thunder = null;
    if (raining) { st.gap -= dt; if (st.gap <= 0 && (!st.cur || st.thunderDone)) { st.gap = nextGap(R); st.strike() } }
    const s = st.cur; if (s) { st.t += dt; st.flash = st.t < s.dur + .3 ? flashAt(s, st.t) : 0; mesh.visible = s.bolt && st.flash > .04; mat.opacity = Math.min(1, st.flash / s.k * 1.2);
      if (!st.thunderDone && st.t >= s.thunderAt) { st.thunderDone = true; thunder = s } if (st.thunderDone && st.t > s.dur + .3) { st.cur = null; st.flash = 0; mesh.visible = false } }
    else st.flash = 0;
    return { flash: st.flash, thunder };
  };
  return st;
}
