# 自动油门: with SV.set.auto on and no input the car must accelerate; braking must stop it.
import asyncio,os,sys
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=await b.new_page(viewport={'width':844,'height':390},has_touch=True)
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto(os.environ.get('B3D','file://'+os.path.abspath('dist/index.html')));await pg.wait_for_timeout(5000)
    await pg.evaluate("document.getElementById('helpX').click()")
    await pg.evaluate("__G.SV.set.auto=1;__G.P.car.speed=0;__G.P.car.vx=__G.P.car.vz=0")
    await pg.wait_for_timeout(2500)
    s=await pg.evaluate("Math.abs(__G.P.car.speed||Math.hypot(__G.P.car.vx||0,__G.P.car.vz||0))")
    gas=await pg.evaluate("getComputedStyle(document.getElementById('bGas')).display")
    print('auto speed',round(s,2),'bGas display',gas,'ERR',errs[:3])
    await b.close()
    sys.exit(0 if s>1 else 1)
asyncio.run(main())
