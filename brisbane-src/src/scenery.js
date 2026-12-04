// Local original landmark geometry, in metres. Pass the THREE constructors from the host game.
export function originalScenery(T) {
// All models use metres, Y up and +Z forward. Geometry is shared by identical
// variants. Opaque vertex colours let a complete vehicle or landmark use one draw call.
const material = new T.MeshLambertMaterial({ vertexColors: true });
const prototypes = new Map();
const pigments = new Map();
const geometries = new Map();
const up = new T.Vector3(0, 1, 0);
const flat = [0, 0, 0];
const tau = Math.PI * 2;

function primitive(id, make) {
  if (!prototypes.has(id)) {
    const indexed = make();
    const geometry = indexed.index ? indexed.toNonIndexed() : indexed;
    prototypes.set(id, geometry.getAttribute('position').array);
    if (geometry !== indexed) indexed.dispose();
    geometry.dispose();
  }
  return prototypes.get(id);
}

function pigment(value) {
  if (!pigments.has(value)) {
    const c = new T.Color(value);
    pigments.set(value, [c.r, c.g, c.b].map(v => Math.round(v * 65535)));
  }
  return pigments.get(value);
}

const vector = a => new T.Vector3(...a);
function directionY(a, b) {
  return new T.Quaternion().setFromUnitVectors(up, vector(b).sub(vector(a)).normalize());
}

class Builder {
  constructor() {
    this.xyz = [];
    this.rgb = [];
  }
  vertex(x, y, z, c) {
    this.xyz.push(x, y, z);
    this.rgb.push(...c);
  }
  part(points, at, size, tint, orientation = flat) {
    const q = orientation.isQuaternion ? orientation : new T.Quaternion().setFromEuler(new T.Euler(...orientation));
    const m = new T.Matrix4().compose(vector(at), q, vector(size)).elements;
    const color = pigment(tint);
    for (let i = 0; i < points.length; i += 3) {
      const x = points[i], y = points[i + 1], z = points[i + 2];
      this.vertex(m[0]*x + m[4]*y + m[8]*z + m[12],
        m[1]*x + m[5]*y + m[9]*z + m[13], m[2]*x + m[6]*y + m[10]*z + m[14], color);
    }
  }
  box(at, size, color, angle = flat) {
    this.part(primitive('box', () => new T.BoxGeometry(1, 1, 1)), at, size, color, angle);
  }
  blob(at, size, color, angle = flat, detail = 0) {
    this.part(primitive('ico' + detail, () => new T.IcosahedronGeometry(1, detail)), at, size, color, angle);
  }
  tube(a, b, r0, r1, color, sides = 8) {
    const d = vector(b).sub(vector(a));
    if (d.lengthSq() < 0.000001 || !r0) return;
    const ratio = +(r1/r0).toFixed(3);
    const p = primitive('c' + sides + ':' + ratio, () => new T.CylinderGeometry(ratio, 1, 1, sides));
    this.part(p, a.map((v, i) => (v + b[i])/2), [r0, d.length(), r0], color, directionY(a, b));
  }
  bar(a, b, width, depth, color) {
    const d = vector(b).sub(vector(a));
    this.box(a.map((v, i) => (v + b[i])/2), [width, d.length(), depth], color, directionY(a,b));
  }
  tri(a, b, c, outside, tint) {
    const ab = vector(b).sub(vector(a)), ac = vector(c).sub(vector(a));
    if (ab.cross(ac).dot(vector(outside)) < 0) [b,c] = [c,b];
    const color = pigment(tint);
    for (const p of [a,b,c]) this.vertex(p[0], p[1], p[2], color);
  }
  quad(a,b,c,d,outside,tint) {
    this.tri(a,b,c,outside,tint);
    this.tri(a,c,d,outside,tint);
  }
  finish() {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.xyz, 3));
    g.setAttribute('color', new T.Uint16BufferAttribute(this.rgb, 3, true));
    g.computeVertexNormals();
    g.computeBoundingBox();
    g.computeBoundingSphere();
    return g;
  }
}

function model(id, construct) {
  if (!geometries.has(id)) {
    const b = new Builder();
    construct(b);
    geometries.set(id, b.finish());
  }
  const mesh = new T.Mesh(geometries.get(id), material);
  mesh.name = id;
  return mesh;
}

function storyBridge(b) {
  // The deck is provided by the road network. This span starts at road level.
  // Span reference: https://www.brisbane.qld.gov.au/events-arts-and-culture/art-and-culture/heritage-trails/brisbane-river-heritage-trail
  const iron = 0x708282, beam = 0x576c70, edge = 0x95a4a0;
  const z = [-141,-125,-109,-93,-77,-61,-45,-29,-14,0,14,29,45,61,77,93,109,125,141];
  const height = [7,15,25,39,31,24,19,15,12,12,12,15,19,24,31,39,25,15,7];
  const width = 14.1;
  for (let i=0;i<z.length;i++) {
    for (const s of [-1,1]) {
      const x=s*width, top=[x,height[i],z[i]], bottom=[x,.45,z[i]];
      b.bar(bottom,top,.55,.54,beam);
      if (i+1===z.length) continue;
      const next=[x,height[i+1],z[i+1]], floor=[x,.45,z[i+1]];
      b.bar(top,next,.93,.93,iron);
      b.bar(bottom,floor,.74,.88,beam);
      b.bar([x,3.2,z[i]],[x,3.2,z[i+1]],.25,.33,edge);
      if ((i<9 && i%2===0) || (i>=9 && i%2===1)) b.bar(top,floor,.50,.5,iron);
      else b.bar(bottom,next,.5,.5,iron);
      if (height[i]>=24) {
        const middle = [x,(height[i]+height[i+1])*.26,(z[i]+z[i+1])*.50];
        b.bar(top,middle,.22,.23,edge);
        b.bar(middle,next,.22,.23,edge);
      }
    }
    if (i%2===0 || height[i]===39) {
      const y=height[i]-.35;
      b.bar([-width,y,z[i]],[width,y,z[i]],.56,.63,iron);
      b.bar([-width,y-3.3,z[i]],[-width*.52,y,z[i]],.42,.44,iron);
      b.bar([width,y-3.3,z[i]],[width*.52,y,z[i]],.42,.44,iron);
    }
    if (i<z.length-1) {
      b.bar([-width,height[i],z[i]],[width,height[i+1],z[i+1]],.27,.29,beam);
    }
  }
  for (const s of [-1,1]) {
    const x=s*width;
    b.box([x+s*.8,.15,0],[2,.32,282],0xa2a9a1);
    b.box([x+s*1.7,1.18,0],[.13,.15,282],edge);
    for (let i=-138;i<=138;i+=6) b.box([x+s*1.7,.67,i],[.12,1.03,.13],edge);
    for (const pier of [-93,93]) {
      b.box([x,-3.5,pier],[4.8,7,6.8],0xad9e87);
      b.box([x,-.2,pier],[5.4,1.2,7.6],0xbcb39d);
    }
  }
}

function cityHall(b) {
  // Tower reference: https://www.museumofbrisbane.com.au/visit-us/about-city-hall/
  const stone=0xd3b28b, trim=0xe4cba2, base=0xb59573,
    copper=0x759185, slate=0x526268, dark=0x485351, clock=0xf0e3c8;
  b.box([0,.68,-1.6],[65,1.36,52],base);
  b.box([0,9.55,-2],[63,17.7,49],stone);
  for (const y of [3.9,13.9,18.2]) b.box([0,y,-2],[64.2,.55,50],trim);
  b.box([0,18.9,-2],[63.7,.64,49.3],base);
  b.tube([0,19,-5],[0,20,-5],17,16.8,copper,24);
  for (let i=0; i<4; i++) {
    const radii=[16.8,15.9,13.7,10.1,3.1], levels=[20,22.4,24.4,26.2,27.5];
    b.tube([0,levels[i],-5],[0,levels[i+1],-5],radii[i],radii[i+1],copper,24);
  }
  // Windows: recessed glass, sandstone surround, sill, and (main floors) mullion, transom and hood.
  // glass is a unique colour; extras.js hallMat() finds it to tint panes and light them at night.
  const glass=0x2f4650;
  const win=(ax,s,face,u,y,w,h,full)=>{
    const P=(d,uu,yy)=>ax==='x'?[s*(face+d),yy,uu]:[uu,yy,s*(face+d)];
    const S=(dn,du,dy)=>ax==='x'?[dn,dy,du]:[du,dy,dn];
    b.box(P(.06,u,y),S(.12,w,h),glass);
    for (const k of [-1,1]) b.box(P(.15,u+k*(w/2+.14),y),S(.3,.28,h+.56),trim);
    b.box(P(.15,u,y+h/2+.14),S(.3,w,.28),trim);
    b.box(P(.21,u,y-h/2-.12),S(.42,w+.62,.2),trim);
    if (!full) return;
    b.box(P(.1,u,y),S(.2,.09,h),trim);
    b.box(P(.1,u,y+h*.2),S(.2,w,.09),trim);
    b.box(P(.25,u,y+h/2+.44),S(.5,w+.9,.24),trim);
  };
  const rows=[[2.45,1.4,1.6,0],[6.9,1.8,3.5,1],[11.3,1.8,3.1,1],[16.05,1.4,1.5,0]];
  for (const s of [-1,1]) {
    for (let i=0;i<8;i++) for (const [y,w,h,f] of rows) win('x',s,31.5,-22+i*5.65,y,w,h,f);
    for (let i=0;i<3;i++) for (const [y,w,h,f] of rows) win('z',1,22.5,s*(18.9+i*4.62),y,w+.3,h,f);
  }
  for (let i=0;i<10;i++) for (const [y,w,h,f] of rows) win('z',-1,26.5,-27+i*6,y,w,h,f);
  for (let i=0;i<5;i++) {
    b.box([0,(5-i)*.155,24.1+i*.55],[31.4+i*.51,(5-i)*.31,2.4],trim);
  }
  for (const x of [-12,-7.2,-2.4,2.4,7.2,12]) {
    b.box([x,1.57,24],[1.52,.56,1.57],trim);
    b.tube([x,1.82,24],[x,13.8,24],.63,.50,trim,10);
    b.box([x,13.87,24],[1.68,.81,1.52],trim);
  }
  b.box([0,14.85,23.95],[29.6,1.4,4.4],trim);
  for (const z of [21.8,26.15]) b.tri([-14.8,15.54,z],[14.8,15.54,z],[0,19.8,z],[0,0,z>24?1:-1],stone);
  b.bar([-15,15.50,26.18],[0,19.87,26.18],.48,.52,trim);
  b.bar([0,19.87,26.18],[15,15.5,26.18],.48,.52,trim);
  const tz=21.5;
  b.box([0,35.1,tz],[9.4,32.4,9.4],stone);
  for (const x of [-4.46,4.46]) for (const z of [-4.46,4.46]) b.box([x,36.6,tz+z],[.62,34.4,.62],trim);
  b.box([0,53.5,tz],[10.2,8.6,10.2],trim);
  for (const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]) {
    const side = [-dz,0,dx], face = (offset,v,y) => [dx*offset+side[0]*v,y,tz+dz*offset+side[2]*v];
    for (const i of [-1,0,1]) b.box(face(4.73,i*1.70,36),[dx ? .12 : .58,22.7,dz ? .12 : .58],base);
    b.tube(face(5.11,0,54.3),face(5.25,0,54.3),3.49,3.49,base,24);
    b.tube(face(5.26,0,54.3),face(5.30,0,54.3),3.22,3.22,clock,24);
    for (let i=0;i<12;i++) {
      const a=tau*i/12, c=Math.cos(a), s=Math.sin(a);
      b.bar(face(5.32,s*2.65,54.3+c*2.65),face(5.32,s*3.05,54.3+c*3.05),.12,.115,dark);
    }
    b.bar(face(5.36,0,54.3),face(5.36,-1.23,55.35),.21,.19,dark);
    b.bar(face(5.37,0,54.3),face(5.37,1.65,55.71),.17,.15,dark);
  }
  b.box([0,58.1,tz],[11.05,.86,11.05],base);
  b.box([0,61.3,tz],[7.7,5.8,7.7],dark);
  for (const x of [-4.36,4.36]) for (const z of [-4.36,4.36]) b.box([x,62,tz+z],[.92,7.1,.92],stone);
  b.box([0,65.4,tz],[11.15,.87,11.15],trim);
  b.box([0,66.3,tz],[10.21,.93,10.21],copper);
  // A square pyramidal spire over the four-sided clock chamber.
  const rim=[[-5.1,66.7,tz-5.1],[-5.1,66.7,tz+5.1],[5.1,66.7,tz+5.1],[5.1,66.7,tz-5.1]];
  for (let i=0;i<4;i++) {
    const a=rim[i],c=rim[(i+1)%4];
    b.tri(a,c,[0,83.4,tz],[(a[0]+c[0])/2,1,(a[2]+c[2])/2-tz],copper);
  }
  b.tube([0,83.38,tz],[0,87.35,tz],.20,.022,0x8b785b,6);
}


return {model,storyBridge,cityHall};
}
