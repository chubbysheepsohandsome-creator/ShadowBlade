// unit test for the fog-depth cull predicate (node tests/tfogcull.mjs)
import { beyondFog, groundBehind, detailCull } from '../src/fogcull.js';
let ok = 0, n = 0; const t = (c, m) => { n++; if (c) ok++; else console.log('FAIL', m) };
t(!beyondFog(-100, 50, 380), 'near object kept');
t(!beyondFog(-400, 30, 380), 'straddling fog far kept');
t(beyondFog(-500, 100, 380), 'wholly beyond fog culled');
t(!beyondFog(-381, 0, 380), 'within margin kept');
t(!beyondFog(600, 10, 380), 'behind camera not culled by this test (frustum does it)');
t(!beyondFog(-700, 10, 700), 'clear-day fog far 700: object at 700 kept');
t(groundBehind(400, 10, 2, 760), 'low prop at 400 m: ground behind within far');
t(!groundBehind(400, 10, 6, 760), 'near-eye-height roof at 400 m: ray meets ground beyond far -> keep');
t(!groundBehind(400, 10, 30, 760), 'tower above eye -> keep');
t(!detailCull(200, 240, 0, true), 'road markings at 200 m kept');
t(detailCull(300, 240, 0, false), 'road markings at 300 m culled day or night');
t(!detailCull(500, 0, 420, false), 'shop fronts kept at night (lit windows)');
t(detailCull(500, 0, 420, true), 'shop fronts at 500 m culled by day');
t(!detailCull(300, 0, 420, true), 'shop fronts at 300 m kept by day');
t(!detailCull(1e4, undefined, undefined, true), 'meshes without a detail distance never culled');
console.log(`tfogcull ${ok}/${n} ${ok === n ? 'ok' : 'FAIL'}`); process.exit(ok === n ? 0 : 1);
