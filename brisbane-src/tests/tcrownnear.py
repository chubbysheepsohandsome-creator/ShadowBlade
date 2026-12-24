# Tree crowns just beside the chase camera (on foot). Before v151 a crown 1.6-4 m from the camera was drawn as a
# half-screen dome of dither dots (per-fragment near fade). Now a crown (and its trunk) whose surface is <2.6 m from the
# camera fades out as a whole. Samples footpath spots (fixed seed), keeps those where the camera is 0-2.6 m outside
# a crown ellipsoid, renders with and without the trees: blob = share of the screen the trees still change.
# PASS = max blob <= .12 over up to 8 spots (plus the known Kelvin Grove-west spot). Shots: /tmp/tcrownnear<k>.jpg
import asyncio,os,json,base64
from playwright.async_api import async_playwright
FIND="""(async()=>{const G=__G,W=G.W;const cam=G.camera;const cr=[];for(const c of W.TREE_LOD){const A=c.MA;for(let i=0;i<c.n;i++){const o=i*16;const sx=Math.hypot(A[o],A[o+1],A[o+2]),sy=Math.hypot(A[o+4],A[o+5],A[o+6]);cr.push([A[o+12],A[o+13],A[o+14],sx*1.15,sy])}}
const grid=new Map();for(const t of cr){const k=Math.floor(t[0]/20)*4096+Math.floor(t[2]/20);(grid.get(k)||grid.set(k,[]).get(k)).push(t)}
const near=(x,y,z)=>{let best=1e9;const gx=Math.floor(x/20),gz=Math.floor(z/20);for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)for(const t of grid.get((gx+i)*4096+gz+j)||[]){const r=Math.hypot((x-t[0])/t[3],(y-t[1])/t[4],(z-t[2])/t[3]);best=Math.min(best,(r-1)*Math.min(t[3],t[4]))}return best};
let s=1357;const R=()=>(s=(s*16807)%2147483647)/2147483647;const out=[[-1753.3,-1666.6,1.41,0]];
for(let t=0;t<6000&&out.length<9;t++){const e=G.edges[(R()*G.edges.length)|0];if(!e.car||e.br||e.oob||e.c<3||e.c>7)continue;const a=G.nodes[e.a],b=G.nodes[e.b];const L=Math.hypot(b.x-a.x,b.z-a.z);if(L<30||!W.inPlay(a.x,a.z))continue;
 const h=Math.atan2(b.x-a.x,b.z-a.z)+(R()<.3?(R()-.5)*1.5:0);const c=G.P;const f=.2+R()*.6;const so=(R()<.5?-1:1)*(e.w/2+1.6);c.x=a.x+(b.x-a.x)*f+Math.cos(h)*so;c.z=a.z+(b.z-a.z)*f-Math.sin(h)*so;if(W.inBuilding(c.x,c.z))continue;c.h=h;G.snapCam();
 await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));const p=cam.position;const d=near(p.x,p.y,p.z);if(d>.3&&d<2.4)out.push([c.x,c.z,h,+d.toFixed(2)])}
return out})()"""
SHOT="""(s)=>new Promise(res=>{const G=__G,W=G.W,c=G.P;c.x=s[0];c.z=s[1];c.h=s[2];G.snapCam();
 const shot=()=>{G.renderer.render(G.scene,G.camera);const gl=G.renderer.getContext();const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight;const px=new Uint8Array(w*h*4);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,px);return [px,w,h]};
 setTimeout(()=>{W.treeLOD(G.camera.position.x,G.camera.position.z,true);const [A,w,h]=shot();const T=[];G.scene.traverse(o=>{if(o.isInstancedMesh&&o.visible&&(o.material.customProgramCacheKey&&/foliage|trunk/.test(o.material.customProgramCacheKey())))T.push(o)});T.forEach(o=>o.visible=false);const [B]=shot();T.forEach(o=>o.visible=true);
  let nd=0,nt=0;for(let y=0;y<h;y+=2)for(let x=0;x<w;x+=2){const o=(y*w+x)*4;nt++;if(Math.abs(A[o]-B[o])+Math.abs(A[o+1]-B[o+1])+Math.abs(A[o+2]-B[o+2])>40)nd++}
  G.renderer.render(G.scene,G.camera);res([+(nd/nt).toFixed(3),T.length,G.renderer.domElement.toDataURL('image/jpeg',.8)])},1500)})"""
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=await b.new_page(viewport={'width':844,'height':390},has_touch=True)
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto(os.environ.get('B3D','file://'+os.path.abspath('dist/index.html')));await pg.wait_for_timeout(15000)
    await pg.evaluate("document.getElementById('helpX').click(); __G.setRain(false); __G.setTime(15); __G.toggleCar()")
    await pg.wait_for_timeout(800)
    spots=await pg.evaluate(FIND);blobs=[]
    for k,s in enumerate(spots):
      m=await pg.evaluate(SHOT,s);blobs.append(m[0]);open(f'/tmp/tcrownnear{k}.jpg','wb').write(base64.b64decode(m[2].split(',')[1]))
      print(k,'spot',[round(v,1) for v in s[:3]],'camera-crown',s[3],'blob',m[0],'meshes',m[1])
    mb=max(blobs or [1]);print('spots',len(spots),'max blob',mb,'ERR',errs[:3])
    print('RESULT','PASS' if mb<=.12 and len(spots)>=4 and not errs else 'FAIL')
    await b.close()
asyncio.run(main())
