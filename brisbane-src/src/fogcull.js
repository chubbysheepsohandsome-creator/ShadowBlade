// 雾外剔除: skip static scene meshes that lie wholly beyond the fog's far distance.
// three.js linear Fog uses view depth (-mvPosition.z), so a mesh whose nearest point is deeper than fog.far
// is drawn in pure fog colour — it costs a draw call for (almost) nothing. In rain fog.far drops to 380 m
// while the camera still draws to 760 m, so this matters most there.
// Only direct scene children that are plain Meshes with every material fog:true are candidates
// (cars are Groups, glows/sky/clouds are fog:false, InstancedMesh bounds can go stale -> skipped).
// When the Sky shader is drawn behind the city (day/dusk) a fully fogged TALL mesh still shows as a fog-coloured
// silhouette against the sky (the misty far skyline), so then only meshes whose top is below the eye are culled —
// below the horizon they sit in front of the equally fogged ground and vanish without a visible change.
// Visibility is only switched off for the duration of one render and restored right after,
// so code that owns .visible (day/night toggles etc.) is never overridden.
import * as THREE from 'three';

export const FOGCULL = { on: true, culled: 0 };
const fogOK = m => Array.isArray(m) ? m.length > 0 && m.every(x => x && x.fog === true) : !!m && m.fog === true;
let list = [], nChildren = -1; const hid = []; const V = new THREE.Vector3(), BB = new THREE.Box3();

function refresh(scene) {
  list = []; for (const o of scene.children) { if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || !o.frustumCulled || !fogOK(o.material)) continue; const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); if (!g.boundingSphere || !isFinite(g.boundingSphere.radius)) continue; if (!g.boundingBox) g.computeBoundingBox(); o.updateMatrixWorld(); o.userData.fcTop = BB.copy(g.boundingBox).applyMatrix4(o.matrixWorld).max.y; list.push(o) }
  nChildren = scene.children.length;
}

// pure test used by the unit test: is a sphere (view-space centre z, radius) wholly beyond the fog?
export const beyondFog = (viewZ, radius, far, margin = 2) => -viewZ - radius > far + margin;

// does the ray from the eye (height eyeY) over a point at depth d and height top hit the ground (y≈0) before `far`?
export const groundBehind = (d, eyeY, top, far) => eyeY - top > .5 && d * Math.max(eyeY, .5) / (eyeY - top) < far * .95;

export function fogCullBegin(scene, camera, skyBehind = false) {
  FOGCULL.culled = 0; const f = scene.fog; if (!FOGCULL.on || !f || !f.isFog) return;
  if (scene.children.length !== nChildren) refresh(scene);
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
  FOGCULL.culled = hid.length;
}
export function fogCullEnd() { for (const o of hid) o.visible = true; hid.length = 0 }
FOGCULL.begin = fogCullBegin; FOGCULL.end = fogCullEnd; // for tests
