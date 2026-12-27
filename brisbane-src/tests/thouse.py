# Queenslander house wall shots: camera at a house corner (front + side wall both in view), day + dusk.
# Usage: B3D=url OUT=/tmp/house python3 tests/thouse.py   (prints page errors; look at the PNGs yourself)
import asyncio,os,base64
from playwright.async_api import async_playwright
PICK = """(()=>{const out=[];const seen=[];
 __G.scene.traverse(o=>{if(!o.isMesh||!o.geometry||(o.userData.ck||'')!=='wall3')return;
  const g=o.geometry,P=g.attributes.position,N=g.attributes.normal,ix=g.index;const st=g.drawRange.start,cnt=Math.min(g.drawRange.count,(ix?ix.count:P.count)-st);
  for(let i=st;i<st+cnt;i+=3*11){const a=ix?ix.getX(i):i;if(a>=P.count)continue;const x=P.getX(a),z=P.getZ(a);
   if(seen.some(([u,v])=>Math.hypot(u-x,v-z)<350))continue;if(Math.hypot(x,z)>3500)continue;seen.push([x,z]);out.push([x,z,N.getX(a),N.getZ(a)]);if(seen.length>=6)break}});
 return out})()"""
async def main():
  out=os.environ.get('OUT','/tmp/house');os.makedirs(out,exist_ok=True)
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=await b.new_page(viewport={'width':844,'height':390},has_touch=True)
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto(os.environ.get('B3D','file://'+os.path.abspath('dist/index.html')));await pg.wait_for_timeout(14000)
    await pg.evaluate("document.getElementById('helpX').click(); __G.setRain(false);")
    pts=await pg.evaluate(PICK); print('spots',pts)
    for i,(x,z,nx,nz) in enumerate(pts[:6]):
      for tn,tm in [('d',10.5),('k',18.6)]:
        d=await pg.evaluate(f"""(async()=>{{__G.setTime({tm});const c=__G.P.car;c.x={x}+40;c.z={z}+40;c.vx=c.vz=0;c.speed=0;__G.snapCam();
          await new Promise(r=>setTimeout(r,2500));const cam=__G.camera;const nx=({nx}),nz=({nz}),tx=-nz,tz=nx;
          cam.position.set({x}+nx*13+tx*8,3.2,{z}+nz*13+tz*8);cam.lookAt({x}-tx*3,2.4,{z}-tz*3);__G.renderer.render(__G.scene,cam);
          return __G.renderer.domElement.toDataURL('image/png')}})()""")
        open(f'{out}/h{i}_{tn}.png','wb').write(base64.b64decode(d.split(',')[1]))
    print('errors',errs)
    await b.close()
asyncio.run(main())
