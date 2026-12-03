// node tests/tdynres.mjs — unit test of the dynamic-resolution state machine
import { makeDynRes } from '../src/dynres.js';
let fail = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fail++ };
const run = (S, fps, sec, cap = 30) => { const log = []; for (let t = 0; t < sec; t += 1 / fps) { const r = S.tick(1 / fps, cap); if (r) log.push([+t.toFixed(1), r]) } return log };
// 1. steady at cap: never changes
let S = makeDynRes(1.6); ok(run(S, 30, 60).length === 0, 'steady 30fps @cap30: no change');
// 2. slow device: steps down to floor and stays
S = makeDynRes(1.6); let L = run(S, 18, 40); ok(S.pr === .8 && L.length >= 5, `18fps: down to ${S.pr} in ${L.length} steps ${JSON.stringify(L)}`);
// 3. load goes away: steps back up to max (old code never did)
L = run(S, 30, 200); ok(S.pr === 1.6, `back to 30fps: up to ${S.pr} ${JSON.stringify(L)}`);
// 4. oscillation: GPU fine at <=1.2, slow above -> settles, up attempts back off
S = makeDynRes(1.6); const sim = (sec) => { let n = 0; for (let t = 0; t < sec; t += 1 / 30) { const fps = S.pr > 1.25 ? 20 : 30; if (S.tick(1 / fps, 30)) n++ } return n };
const n1 = sim(60), n2 = sim(600); ok(S.pr <= 1.3 && S.pr >= 1.1, `oscillation: pr ${S.pr}, steps first 60s ${n1}, next 600s ${n2}, upWait ${S.upWait}`); ok(n2 <= 14, 'up attempts back off (<=14 steps in 10 min)');
// 5. single hitch (1 s GC/loading stall) does not drop resolution
S = makeDynRes(1); run(S, 30, 10); S.tick(1.0, 30); run(S, 30, 10); ok(S.pr === 1, 'single 1 s hitch: no drop');
// 6. cap change resets timers, 60 cap with 50 fps drops? 50 >= 60*.82=49.2 -> no
S = makeDynRes(1); ok(run(S, 50, 30, 60).length === 0, '50fps @cap60: inside dead band, no change');
// 7. prMax 1 (phone low quality): floor .8, never above 1
S = makeDynRes(1); run(S, 15, 30); ok(S.pr === .85 || S.pr === .8, `prMax1 floor ${S.pr}`); run(S, 30, 300); ok(S.pr === 1, `prMax1 recovers to ${S.pr}`);
process.exit(fail ? 1 : 0);
