// 动态分辨率：掉帧时降低像素比，帧率恢复后再慢慢升回去（带回退，防止来回抖动）
// Pure state machine so it can be unit-tested in node (tests/tdynres.mjs).
export function makeDynRes(prMax, opt = {}) {
  const S = {
    pr: prMax, prMax, prMin: Math.min(prMax, opt.prMin ?? .8),
    down: opt.down ?? .15, up: opt.up ?? .1,
    lowT: 0, highT: 0, upWait: 8, sinceUp: 1e9, cap: 0, fps: 0, steps: 0,
  };
  // dt: seconds since last rendered frame (unclamped is fine, it is clamped here); cap: target fps.
  // Returns the new pixel ratio when it changes, otherwise 0.
  S.tick = (dt, cap) => {
    if (!(dt > 0)) return 0;
    if (cap !== S.cap) { S.cap = cap; S.lowT = S.highT = 0; S.fps = cap }
    dt = Math.min(dt, .25);
    S.fps += (1 / dt - S.fps) * Math.min(1, dt * 1.5); // ~0.7 s time constant, frame-rate independent
    S.sinceUp += dt;
    if (S.fps < cap * .82) { S.lowT += dt; S.highT = 0 } else if (S.fps >= cap * .95) { S.highT += dt; S.lowT = 0 } else { S.lowT = Math.max(0, S.lowT - dt); S.highT = 0 }
    if (S.lowT > 3 && S.pr > S.prMin + 1e-3) {
      // a drop soon after stepping up means the higher level was too much: wait longer next time
      S.upWait = S.sinceUp < 12 ? Math.min(120, S.upWait * 2) : Math.max(8, S.upWait * .75);
      S.pr = Math.max(S.prMin, +(S.pr - S.down).toFixed(3)); S.lowT = S.highT = 0; S.steps++; return S.pr;
    }
    if (S.highT > S.upWait && S.pr < S.prMax - 1e-3) {
      S.pr = Math.min(S.prMax, +(S.pr + S.up).toFixed(3)); S.highT = 0; S.sinceUp = 0; S.steps++; return S.pr;
    }
    return 0;
  };
  return S;
}
