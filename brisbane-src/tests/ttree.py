# Tree foliage close-up shots (day, dusk, night). Usage: OUT=/tmp/tt/x python3 tests/ttree.py
import asyncio,os
from playwright.async_api import async_playwright
SPOTS=[('park','-27.4648,153.0352,0.4'),('parkr','-27.4648,153.0352,3.54'),('street','-27.4835,153.0120,1.0'),('sb','-27.4772,153.0218,2.0')]
async def main():
  out=os.environ.get('OUT','/tmp/tt/a')
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=await b.new_page(viewport={'width':844,'height':390},has_touch=True)
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto(os.environ.get('B3D','file://'+os.path.abspath('dist/index.html')));await pg.wait_for_timeout(14000)
    await pg.evaluate("document.getElementById('helpX').click(); __G.setRain(false); __G.setTime(10)");await pg.wait_for_timeout(1500)
    for tm in [10,18.3,22]:
      await pg.evaluate(f"__G.setRain(false);__G.setTime({tm})")
      for name,s in SPOTS:
        if tm!=10 and name not in ('park','street'): continue
        la,lo,h=map(float,s.split(','))
        await pg.evaluate(f"(()=>{{const c=__G.P.car;const x=({lo}-153.0251)*111320*Math.cos(-27.4698*Math.PI/180),z=-({la}+27.4698)*111320;c.x=x;c.z=z;c.h={h};c.vx=c.vz=0;c.y=0;__G.snapCam&&__G.snapCam()}})()")
        await pg.wait_for_timeout(2500)
        await pg.screenshot(path=f'{out}_{name}_{tm}.png')
    print(await pg.evaluate("JSON.stringify(__G.renderer.info.render)"))
    print('ERR',errs[:5])
    await b.close()
asyncio.run(main())
