# Park grass close-up shots (day dry, dusk). Usage: OUT=/tmp/tg/a python3 tests/tgrass.py
import asyncio,os
from playwright.async_api import async_playwright
SPOTS=[('story','-27.4648,153.0352,0.4'),('botanic','-27.4752,153.0305,1.2'),('roma','-27.4628,153.0185,2.6'),('musgrave','-27.4795,153.0155,0.8'),('vicpark','-27.4555,153.0205,4.0')]
async def main():
  out=os.environ.get('OUT','/tmp/tg/a')
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=await b.new_page(viewport={'width':844,'height':390},has_touch=True)
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto(os.environ.get('B3D','file://'+os.path.abspath('dist/index.html')));await pg.wait_for_timeout(16000)
    await pg.evaluate("document.getElementById('helpX').click(); __G.setRain(false); __G.setTime(10)");await pg.wait_for_timeout(1500)
    for tm in [10,17.8]:
      await pg.evaluate(f"__G.setRain(false);__G.setTime({tm})")
      for name,s in SPOTS:
        if tm!=10 and name not in ('story','musgrave'): continue
        la,lo,h=map(float,s.split(','))
        await pg.evaluate(f"(()=>{{const c=__G.P.car;const x=({lo}-153.0251)*111320*Math.cos(-27.4698*Math.PI/180),z=-({la}+27.4698)*111320;c.x=x;c.z=z;c.h={h};c.vx=c.vz=0;c.y=0;__G.snapCam&&__G.snapCam()}})()")
        await pg.wait_for_timeout(3000)
        await pg.screenshot(path=f'{out}_{name}_{tm}.png')
    print(await pg.evaluate("JSON.stringify(__G.renderer.info.render)"))
    print('ERR',errs[:5])
    await b.close()
asyncio.run(main())
