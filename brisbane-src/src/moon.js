// 月亮：真实月相（按真实日期算）+ 按游戏时刻升落的月盘（南半球：上弦亮在左边）+ 光晕，夜里方向光改为偏蓝的月光并从月亮方向照下来。
// 纯逻辑部分（月相、照亮比例、月亮“时刻”）不依赖 three，可在 node 里单测（tests/tmoon.mjs）。
import * as THREE from 'three';

const SYN = 29.530588853, NEW0 = Date.UTC(2000, 0, 6, 18, 14); // 朔望月 + 参考新月
// 月相 0..1（0 新月，.5 满月）
export const moonPhase = ms => { const d = (ms - NEW0) / 864e5 / SYN; return d - Math.floor(d) };
// 月面照亮比例 0..1
export const moonIllum = p => (1 - Math.cos(p * Math.PI * 2)) / 2;
// 月亮每天比太阳晚升 ~24.84·p 小时：把游戏时刻换成“月亮的太阳时”，再用同一条日弧算方位
export const moonHour = (h, p) => ((h - p * 24.84) % 24 + 48) % 24;

export function makeMoon(scene) {
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: false,
    uniforms: { op: { value: 0 }, th: { value: 0 }, il: { value: 1 }, sky: { value: new THREE.Color(0x0b1026) } },
    vertexShader: 'varying vec2 vU;void main(){vU=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    // 盘半径 .3（四边形 ±1）；法线球面 + 相位光照（南半球镜像）+ 固定的几块“月海”暗斑 + 地照 + 光晕
    fragmentShader: `uniform float op,th,il;uniform vec3 sky;varying vec2 vU;
float blob(vec2 p,vec2 c,vec2 s){vec2 d=(p-c)/s;return exp(-dot(d,d));}
void main(){vec2 p=vU/.3;float r=length(p);
float disk=1.-smoothstep(.96,1.02,r);
vec3 n=vec3(p,sqrt(max(0.,1.-r*r)));vec3 L=vec3(-sin(th),0.,-cos(th));
float lit=smoothstep(-.06,.1,dot(n,L));
float mar=blob(p,vec2(-.25,.3),vec2(.35,.25))*.55+blob(p,vec2(.2,.15),vec2(.3,.22))*.5+blob(p,vec2(.05,-.35),vec2(.25,.2))*.4+blob(p,vec2(-.45,-.1),vec2(.18,.3))*.35;
float tone=(1.-.42*min(mar,1.))*(.86+.14*n.z);
vec3 day=vec3(1.,.98,.93)*min(1.,tone*1.12);vec3 dark=sky*1.2+vec3(.035,.04,.055)*tone;
vec3 col=mix(dark,day,lit);
float halo=(exp(-max(r-1.,0.)*1.6)*.45+exp(-max(r-1.,0.)*6.)*.35)*il*(1.-disk);
float a=max(disk,halo);
gl_FragColor=vec4(mix(vec3(.75,.8,.9),col,disk),a*op);}`
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(130, 130), mat);
  mesh.renderOrder = -0.75; mesh.frustumCulled = false; mesh.visible = false; scene.add(mesh);
  const st = { phase: moonPhase(Date.now()), dir: new THREE.Vector3(0, 1, 0), k: 0, mesh, mat };
  // a = 月亮在日弧上的角度（同 sunA），vis = 0..1 整体可见度（夜色 × 不下雨）
  st.update = (camera, a, vis, skyC) => {
    st.dir.set(Math.cos(a) * .8, Math.sin(a), .45).normalize();
    const il = moonIllum(st.phase), up = Math.min(1, Math.max(0, (st.dir.y + .02) * 12));
    const op = vis * up * (.35 + .65 * Math.min(1, il * 4));
    mesh.visible = op > .01;
    // 月光强度系数：给方向光用（新月几乎没有）
    st.k = Math.min(1, Math.max(0, st.dir.y * 4)) * il * vis;
    if (!mesh.visible) return;
    mesh.position.copy(camera.position).addScaledVector(st.dir, 600); mesh.lookAt(camera.position);
    mat.uniforms.op.value = op; mat.uniforms.th.value = st.phase * Math.PI * 2; mat.uniforms.il.value = il; mat.uniforms.sky.value.copy(skyC);
  };
  return st;
}
