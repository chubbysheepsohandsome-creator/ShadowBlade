// node tests/tstorm.mjs — 雷暴纯逻辑单测
import { makeStrike, flashAt, nextGap, boltPaths } from '../src/lightning.js';
let seed = 7; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647; let ok = 0, n = 0; const t = (c, m) => { n++; if (c) ok++; else console.log('FAIL', m) };
for (let i = 0; i < 200; i++) { const s = makeStrike(R); t(s.d >= 300 && s.d <= 3000, 'd range'); t(s.k >= .15 && s.k <= 1, 'k range'); t(s.thunderAt >= .25 && s.thunderAt <= 9, 'thunder delay'); t(Math.abs(s.thunderAt - Math.min(9, Math.max(.25, s.d / 343))) < 1e-9, 'sound speed');
  let mx = 0; for (let u = 0; u < s.dur + .3; u += .005) { const f = flashAt(s, u); t(f >= 0 && f <= s.k + 1e-9, 'flash 0..k'); mx = Math.max(mx, f) } t(mx > s.k * .99, 'peak reaches k'); t(flashAt(s, s.dur + .3) < .05 * s.k + 1e-3, 'flash fades'); t(flashAt(s, -1) === 0, 'no flash before') }
const near = makeStrike(R, 300), far = makeStrike(R, 3000); t(near.k > far.k && near.thunderAt < far.thunderAt, 'near brighter & sooner');
for (let i = 0; i < 100; i++) { const g = nextGap(R); t(g >= 8 && g <= 30, 'gap'); const P = boltPaths(R); t(P.length >= 2 && P.length <= 3, 'branches'); t(P[0][0][1] === 260 && P[0].at(-1)[1] === -10, 'main spans top→bottom'); t(P.flat().every(([x, y]) => isFinite(x) && isFinite(y) && Math.abs(x) < 400), 'finite & narrow') }
t(makeStrike(R, 500, { bolt: true, az: 1 }).az === 1, 'overrides');
console.log(`tstorm ${ok}/${n} ${ok === n ? 'ok' : 'FAIL'}`); if (ok !== n) process.exit(1);
