# v108 gate: Kenney lamp poles packed near-only (world.js NEARKIT). Same frame rendered with NEARKIT off (all 817 poles) and on (traffic hidden):
# PASS when triangles drop, calls do not rise, images (near) pixel-identical, and every pole within 200 m of the camera is in the packed set.
import asyncio,os,base64
from playwright.async_api import async_playwright
URL=os.environ.get('B3D','file://'+os.path.abspath('dist/index.html'))
SPOTS=[('cbd',None),('wheel','-27.4762,153.0212,2.4'),('story','-27.4648,153.0352,0.4'),('subs','-27.4835,153.0120,1.0'),('toowong','-27.4850,152.9930,1.0')]
AB="""(async()=>{const G=__G,R=G.renderer,c=G.camera,N=G.NEARKIT,out={},img={};for(const on of [false,true]){N.on=on;G.W.nearKit(c,G.scene.fog.far);G.W.farChunks(c,G.scene.fog.far);
G.FOGCULL.begin(G.scene,c,false);R.render(G.scene,c);G.FOGCULL.end();const i=R.info.render;out[on?'on':'off']={calls:i.calls,tris:i.triangles,inst:N.list.reduce((s,m)=>s+m.count,0)};img[on]=R.domElement.toDataURL('image/png')}
let miss=0;for(const m of N.list){const k=m.userData.nk,a=m.instanceMatrix.array,have=new Set();for(let j=0;j<m.count;j++)have.add(a[j*16+12].toFixed(2)+','+a[j*16+14].toFixed(2));for(let j=0;j<k.n;j++){const dx=k.xz[j*2]-c.position.x,dz=k.xz[j*2+1]-c.position.z;if(dx*dx+dz*dz<4e4&&!have.has(k.xz[j*2].toFixed(2)+','+k.xz[j*2+1].toFixed(2)))miss++}}out.miss=miss;
const ld=s=>new Promise(r=>{const m=new Image();m.onload=()=>r(m);m.src=s});const [a,b]=[await ld(img[false]),await ld(img[true])];const w=a.width,h=a.height;
const px=m=>{const cv=document.createElement('canvas');cv.width=w;cv.height=h;const x=cv.getContext('2d');x.drawImage(m,0,0);return x.getImageData(0,0,w,h).data};const A=px(a),B=px(b);let d=0;for(let k=0;k<A.length;k+=4)if(Math.abs(A[k]-B[k])+Math.abs(A[k+1]-B[k+1])+Math.abs(A[k+2]-B[k+2])>24)d++;
out.diff=+(100*d/(w*h)).toFixed(3);out.shot=img[true];out.shot0=img[false];return out})()"""
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=await b.new_page(viewport={'width':844,'height':390},has_touch=True)
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto(URL);await pg.wait_for_timeout(14000)
    await pg.evaluate("document.getElementById('helpX').click(); __G.setRain(false); __G.renderer.info.autoReset=true")
    print('lamp meshes',await pg.evaluate("__G.NEARKIT.list.map(m=>m.userData.nk.n)"))
    ok=True;saved=0
    for hr,rain in ((10,0),(21,0),(21,1)):
     await pg.evaluate(f"__G.setTime({hr}); __G.setRain({'true' if rain else 'false'})")
     for name,s in SPOTS:
      if s:
        la,lo,h=map(float,s.split(','))
        await pg.evaluate(f"(()=>{{const c=__G.P.car;const x=({lo}-153.0251)*111320*Math.cos(-27.4698*Math.PI/180),z=-({la}+27.4698)*111320;c.x=x;c.z=z;c.h={h};c.vx=c.vz=0;c.y=0}})()")
      await pg.wait_for_timeout(3000)
      await pg.evaluate("__G.traffic.cars.forEach(v=>v.mesh&&(v.mesh.visible=false))")
      r=await pg.evaluate(AB); shot=r.pop('shot'); shot0=r.pop('shot0')
      if os.environ.get('SHOTS'):
        for t,sh in (('on',shot),('off',shot0)): open(f"{os.environ['SHOTS']}/lamp_{hr}{'r' if rain else ''}_{name}_{t}.png",'wb').write(base64.b64decode(sh.split(',')[1]))
      print(hr,'rain' if rain else '',name,r)
      if r['on']['calls']>r['off']['calls'] or r['on']['tris']>=r['off']['tris'] or r['diff']>0.5 or r['miss']: ok=False
      saved+=r['off']['tris']-r['on']['tris']
    print('ERR',errs[:5])
    print('RESULT','PASS' if ok and saved>0 and not errs else 'FAIL','saved tris total',saved)
    await b.close()
asyncio.run(main())
