(async()=>{const G=__G,W=G.W;const cam=G.camera;const crowns=[];for(const c of W.TREE_LOD){const A=c.MA;for(let i=0;i<c.n;i++){const o=i*16;const sx=Math.hypot(A[o],A[o+1],A[o+2]),sy=Math.hypot(A[o+4],A[o+5],A[o+6]);crowns.push([A[o+12],A[o+13],A[o+14],sx*1.15,sy])}}
const grid=new Map();for(const t of crowns){const k=Math.floor(t[0]/20)*4096+Math.floor(t[2]/20);(grid.get(k)||grid.set(k,[]).get(k)).push(t)}
const near=(x,y,z)=>{let best=1e9;const gx=Math.floor(x/20),gz=Math.floor(z/20);for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)for(const t of grid.get((gx+i)*4096+gz+j)||[]){const r=Math.hypot((x-t[0])/t[3],(y-t[1])/t[4],(z-t[2])/t[3]);best=Math.min(best,(r-1)*Math.min(t[3],t[4]))}return best};
let s=4242;const R=()=>(s=(s*16807)%2147483647)/2147483647;const res={mode:G.P.mode,n:0,inside:0,lt:0,occl:0,bad:[]};
for(let t=0;t<4000&&res.n<300;t++){const e=G.edges[(R()*G.edges.length)|0];if(!e.car||e.br||e.oob||e.c<3||e.c>7)continue;const a=G.nodes[e.a],b=G.nodes[e.b];const L=Math.hypot(b.x-a.x,b.z-a.z);if(L<30||!W.inPlay(a.x,a.z))continue;
 const h=Math.atan2(b.x-a.x,b.z-a.z)+(R()<.3?(R()-.5)*1.5:0);const c=G.P;const f=.2+R()*.6;const so=(R()<.5?-1:1)*(e.w/2+1.6);c.x=a.x+(b.x-a.x)*f+Math.cos(h)*so;c.z=a.z+(b.z-a.z)*f-Math.sin(h)*so;if(W.inBuilding(c.x,c.z))continue;c.h=h;G.snapCam();
 await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));const p=cam.position;const d=near(p.x,p.y,p.z);res.n++;if(d<0)res.inside++;if(d<.4)res.lt++;
 const gy=c.y||W.ground(c.x,c.z);let oc=false;for(let k=1;k<10;k++){const q=k/10;if(near(p.x+(c.x-p.x)*q,p.y+(gy+1.2-p.y)*q,p.z+(c.z-p.z)*q)<-.3){oc=true;break}}if(oc)res.occl++;
 if(d<.4||oc)res.bad.push([c.x,c.z,h,+d.toFixed(2),oc])}
return res})()
