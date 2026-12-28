# Rails painted across at-grade carriageways (v180). Every OSM rail/car-road crossing in the map is grade-separated,
# so no rail-head triangle (y≈.16) may sit on a ground-level car road (non-c8 edge, y<1). Also shoots the Milton Rd crossing.
# Usage: B3D=url OUT=/tmp/railroad python3 tests/trailroad.py
import asyncio,os,base64
from playwright.async_api import async_playwright
PROBE = """(()=>{const W=__G.W;let m=null;__G.scene.traverse(o=>{if(o.isMesh&&o.userData.ck==='rail')m=o});
 if(!m)return {mesh:false};const P=m.geometry.attributes.position,ix=m.geometry.index;const n=ix?ix.count:P.count;let on=0,tot=0;const ex=[];
 for(let i=0;i<n;i+=3){const a=ix?ix.getX(i):i,b=ix?ix.getX(i+1):i+1,c=ix?ix.getX(i+2):i+2;const y=(P.getY(a)+P.getY(b)+P.getY(c))/3;if(y<.12||y>1)continue;tot++;
  const x=(P.getX(a)+P.getX(b)+P.getX(c))/3,z=(P.getZ(a)+P.getZ(b)+P.getZ(c))/3;
  for(let s=0;s<=4;s++){const u=s/4;const px=P.getX(a)+(P.getX(b)-P.getX(a))*u,pz=P.getZ(a)+(P.getZ(b)-P.getZ(a))*u;
   const r=W.roadAt(px,pz,0);if(r&&r.e.c!==8&&r.y<1){const A=W.nodes[r.e.a],B=W.nodes[r.e.b];const dx=B.x-A.x,dz=B.z-A.z,L=Math.hypot(dx,dz);const d=Math.abs((px-A.x)*dz-(pz-A.z)*dx)/L;if(d<r.e.w/2-.3){on++;if(ex.length<5)ex.push([Math.round(px),Math.round(pz),r.e.name]);break}}}}
 return {mesh:true,tot,on,ex,cut:W.RAILCUT}})()"""
async def main():
  out=os.environ.get('OUT','/tmp/railroad');os.makedirs(out,exist_ok=True)
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=await b.new_page(viewport={'width':844,'height':390},has_touch=True)
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto(os.environ.get('B3D','file://'+os.path.abspath('dist/index.html')));await pg.wait_for_timeout(14000)
    await pg.evaluate("document.getElementById('helpX').click(); __G.setRain(false); __G.setTime(11)")
    r=await pg.evaluate(PROBE); print('probe',r)
    d=await pg.evaluate("""(async()=>{const c=__G.P.car;c.x=-1180;c.z=-360;c.vx=c.vz=0;c.speed=0;__G.snapCam();await new Promise(r=>setTimeout(r,2500));
      const cam=__G.camera;cam.position.set(-1211+28.3,14,-391+28.3);cam.lookAt(-1211,0,-391);__G.renderer.render(__G.scene,cam);return __G.renderer.domElement.toDataURL('image/png')})()""")
    open(f'{out}/milton.png','wb').write(base64.b64decode(d.split(',')[1]))
    print('ERR',errs)
    ok=r.get('mesh') and r['tot']>1000 and r['on']==0 and not errs
    print('RESULT','PASS' if ok else 'FAIL')
    await b.close()
asyncio.run(main())
