// 雾外剔除: skip static scene meshes that lie wholly beyond the fog's far distance.
// three.js linear Fog uses view depth (-mvPosition.z), so a mesh whose nearest point is deeper than fog.far
// is drawn in pure fog colour — it costs a draw call for (almost) nothing. In rain fog.far drops to 380 m
// while the camera still draws to 760 m, so this matters most there.
// Only direct scene children that are plain Meshes with every material fog:true are candidates
// (cars are Groups, glows/sky/clouds are fog:false, InstancedMesh bounds can go stale -> skipped).
// When the Sky shader is drawn behind the city (day/dusk) a fully fogged TALL mesh still shows as a fog-coloured
// silhouette against the sky (the misty far skyline), so then only meshes whose top is below the eye are culled —
// below the horizon they sit in front of the equally fogged ground and vanish without a visible change.
// 细节距离剔除 (v69): static chunk meshes that only hold fine ground-level detail carry userData.cullD (always) or
// userData.cullDay (only while FOGCULL.day) = a distance in metres; when the camera is farther than that from the mesh's
// world bounding box, the mesh is skipped for this frame. Road markings 0.14 m wide are < 1 px beyond ~240 m and the
// shop-front overlay (3 m, in front of an identical-colour wall) is a few px beyond ~420 m; lit shop windows at night
// stay (FOGCULL.day false). Same begin/end restore as the fog cull.
// Visibility is only switched off for the duration of one render and restored right after,
// so code that owns .visible (day/night toggles etc.) is never overridden.
import * as THREE from 'three';

export const FOGCULL = { on: true, culled: 0, detail: true, day: true, dculled: 0 };
const fogOK = m => Array.isArray(m) ? m.length > 0 && m.every(x => x && x.fog === true) : !!m && m.fog === true;
let list = [], dlist = [], nChildren = -1; const hid = []; const V = new THREE.Vector3(), BB = new THREE.Box3();

function refresh(scene) {
  list = []; dlist = []; for (const o of scene.children) { if (o.isMesh && (o.userData.cullD > 0 || o.userData.cullDay > 0)) { const g = o.geometry; if (!g.boundingBox) g.computeBoundingBox(); o.updateMatrixWorld(); o.userData.dcBox = g.boundingBox.clone().applyMatrix4(o.matrixWorld); dlist.push(o) } if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || !o.frustumCulled || !fogOK(o.material)) continue; const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); if (!g.boundingSphere || !isFinite(g.boundingSphere.radius)) continue; if (!g.boundingBox) g.computeBoundingBox(); o.updateMatrixWorld(); o.userData.fcTop = BB.copy(g.boundingBox).applyMatrix4(o.matrixWorld).max.y; list.push(o) }
  nChildren = scene.children.length;
}

// pure test used by the unit test: is a sphere (view-space centre z, radius) wholly beyond the fog?
export const beyondFog = (viewZ, radius, far, margin = 2) => -viewZ - radius > far + margin;

// does the ray from the eye (height eyeY) over a point at depth d and height top hit the ground (y≈0) before `far`?
// pure: should a detail mesh be skipped? d = camera distance to its world box
export const detailCull = (d, cullD, cullDay, day) => (cullD > 0 && d > cullD) || (day && cullDay > 0 && d > cullDay);

export const groundBehind = (d, eyeY, top, far) => eyeY - top > .5 && d * Math.max(eyeY, .5) / (eyeY - top) < far * .95;

export function fogCullBegin(scene, camera, skyBehind = false) {
  FOGCULL.culled = 0; FOGCULL.dculled = 0; if (scene.children.length !== nChildren) refresh(scene);
  if (FOGCULL.detail) { const cp = camera.position; for (const o of dlist) { if (!o.visible || o.parent !== scene) continue; const u = o.userData; if (detailCull(u.dcBox.distanceToPoint(cp), u.cullD, u.cullDay, FOGCULL.day)) { o.visible = false; hid.push(o); FOGCULL.dculled++ } } }
  const f = scene.fog; if (!FOGCULL.on || !f || !f.isFog) return;
  camera.updateMatrixWorld(); const mi = camera.matrixWorldInverse;
  for (const o of list) {
    if (!o.visible || o.parent !== scene || !(o.userData.fcTop < 1e9)) continue; const bs = o.geometry.boundingSphere;
    V.copy(bs.center).applyMatrix4(o.matrixWorld).applyMatrix4(mi);
    const R = bs.radius * o.matrixWorld.getMaxScaleOnAxis(); if (!beyondFog(V.z, R, f.far)) continue;
    // with the sky behind: the line of sight past the mesh top must meet the (fogged) ground before the far plane,
    // otherwise the sky shader shows behind the mesh and its fog-coloured silhouette would vanish
    if (skyBehind && !groundBehind(-V.z + R, camera.position.y, o.userData.fcTop, camera.far)) continue;
    o.visible = false; hid.push(o)
  }
  FOGCULL.culled = hid.length - FOGCULL.dculled;
}
export function fogCullEnd() { for (const o of hid) o.visible = true; hid.length = 0 }
FOGCULL.begin = fogCullBegin; FOGCULL.end = fogCullEnd; // for tests
