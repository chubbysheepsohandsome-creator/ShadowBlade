# time-of-day sweep: DUSK_OUT=<prefix> B3D=<url>
import asyncio,os
from playwright.async_api import async_playwright
OUT=os.environ.get('DUSK_OUT','/tmp/dusk')
TIMES=[float(x) for x in os.environ.get('TIMES','4.8,5.5,6.3,17.5,18.3,18.6,18.9,19.2,19.6').split(',')]
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=await b.new_page(viewport={'width':844,'height':390},has_touch=True)
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto(os.environ.get('B3D','file://'+os.path.abspath('dist/index.html')));await pg.wait_for_timeout(14000)
    await pg.evaluate("document.getElementById('helpX').click()")
    await pg.evaluate("__G.setRain(false)")
    for t in TIMES:
      await pg.evaluate(f"__G.setTime({t})");await pg.wait_for_timeout(3500)
      await pg.screenshot(path=f'{OUT}_{t}.png')
    print('ERR',errs[:5])
    await b.close()
asyncio.run(main())
