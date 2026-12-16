# River water shots: camera on the bank looking along the Brisbane River at 5 reaches, day / dusk / night, plus one high view.
# Usage: B3D=url OUT=/tmp/river python3 tests/triver.py   (prints page errors; look at the PNGs yourself)
import asyncio,os,base64
from playwright.async_api import async_playwright
TS=[0.18,0.34,0.5,0.66,0.82]
VIEWS=[('d',11,0,5),('k',18.6,0,5),('n',22,0,5),('r',14,1,5),('h',11,0,45)]
async def main():
  out=os.environ.get('OUT','/tmp/river');os.makedirs(out,exist_ok=True)
  only=os.environ.get('VIEWS')
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=await b.new_page(viewport={'width':844,'height':390},has_touch=True)
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto(os.environ.get('B3D','file://'+os.path.abspath('dist/index.html')));await pg.wait_for_timeout(14000)
    await pg.evaluate("document.getElementById('helpX').click(); __G.setRain(false);")
    for t in TS:
      for vn,tm,rain,cy in VIEWS:
        if only and vn not in only: continue
        d=await pg.evaluate(f"""(async()=>{{const W=__G.W;const P=W.river.getPointAt({t}),T=W.river.getTangentAt({t});let nx=-T.z,nz=T.x;let s=0;while(s<400&&W.inRiver(P.x+nx*s,P.z+nz*s))s+=3;
          if(s>=400){{nx=-nx;nz=-nz;s=0;while(s<400&&W.inRiver(P.x+nx*s,P.z+nz*s))s+=3}}
          const bx=P.x+nx*(s+6),bz=P.z+nz*(s+6);__G.setRain({'true' if rain else 'false'});__G.setTime({tm});const c=__G.P.car;c.x=bx+nx*30;c.z=bz+nz*30;c.vx=c.vz=0;c.speed=0;__G.snapCam();
          await new Promise(r=>setTimeout(r,3000));const cam=__G.camera;cam.position.set(bx,{cy},bz);cam.lookAt(P.x+T.x*160-nx*40,0,P.z+T.z*160-nz*40);__G.renderer.render(__G.scene,cam);
          return __G.renderer.domElement.toDataURL('image/png')}})()""")
        open(f'{out}/r{int(t*100)}_{vn}.png','wb').write(base64.b64decode(d.split(',')[1]))
    print('errors',errs)
    await b.close()
asyncio.run(main())
