# GPU geometry leak check: pedestrians are recycled when the player is >340 m away. Each recycle used to
# leave the old person's body geometry alive (scene.remove without dispose), so renderer.info.memory.geometries
# grew with every km driven. Warm up by hopping between two far-apart points (all world chunks uploaded),
# then hop 10 more times: geometries must stay flat (each hop recycles every ped).
import asyncio,os,sys
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=await b.new_page(viewport={'width':844,'height':390},has_touch=True)
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto(os.environ.get('B3D','file://'+os.path.abspath('dist/index.html')));await pg.wait_for_timeout(12000)
    await pg.evaluate("document.getElementById('helpX').click();window.__A=[__G.P.car.x,__G.P.car.z]")
    hop="(k=>{const c=__G.P.car;c.x=__A[0]+(k%2?0:0);c.z=__A[1]+(k%2?700:0);c.speed=0;c.vx=c.vz=0;__G.snapCam&&__G.snapCam();return __G.renderer.info.memory.geometries})"
    g=[]
    for k in range(16):
      g.append(await pg.evaluate(hop+f"({k})")); await pg.wait_for_timeout(1500)
    g.append(await pg.evaluate("__G.renderer.info.memory.geometries"))
    peds=await pg.evaluate("__G.peds.list.length")
    warm,end=g[6],g[-1]
    print('geometries',g,'peds',peds,'growth after warm-up',end-warm,'ERR',errs[:3])
    await b.close()
    ok=end-warm<40 and not errs
    print('RESULT','PASS' if ok else 'FAIL'); sys.exit(0 if ok else 1)
asyncio.run(main())
