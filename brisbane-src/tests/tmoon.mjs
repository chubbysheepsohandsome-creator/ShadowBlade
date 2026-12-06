// Pure moon logic: phase near known new/full moons, illumination, moon hour wrap. node tests/tmoon.mjs
import { moonPhase, moonIllum, moonHour } from '../src/moon.js';
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('FAIL', m) } };
const near = (a, b, e) => Math.min(Math.abs(a - b), 1 - Math.abs(a - b)) < e;
ok(near(moonPhase(Date.UTC(2024, 3, 8, 18, 21)), 0, .02), 'new moon 2024-04-08');
ok(near(moonPhase(Date.UTC(2024, 8, 18, 2, 34)), .5, .03), 'full moon 2024-09-18');
ok(near(moonPhase(Date.UTC(2026, 11, 9, 0, 52)), 0, .03), 'new moon 2026-12-09');
ok(Math.abs(moonIllum(.5) - 1) < 1e-9 && moonIllum(0) < 1e-9 && Math.abs(moonIllum(.25) - .5) < 1e-9, 'illum');
for (const h of [0, 5.5, 12, 23.9]) for (const p of [0, .3, .5, .99]) { const m = moonHour(h, p); ok(m >= 0 && m < 24, `moonHour ${h} ${p}`) }
ok(Math.abs(moonHour(12, 0) - 12) < 1e-9 && Math.abs(moonHour(0, .5) - 11.58) < 1e-6, 'moonHour values');
console.log(bad ? `tmoon FAIL ${bad}` : 'tmoon ok');
