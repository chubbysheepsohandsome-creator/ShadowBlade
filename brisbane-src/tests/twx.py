# Weather/lighting shots: WX_OUT=<prefix>. Rain day, rain night, dusk, clear night at spawn.
import asyncio,os
from playwright.async_api import async_playwright
OUT=os.environ.get('WX_OUT','/tmp/wx')
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=await b.new_page(viewport={'width':844,'height':390},has_touch=True)
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto(os.environ.get('B3D','file://'+os.path.abspath('dist/index.html')));await pg.wait_for_timeout(14000)
    await pg.evaluate("document.getElementById('helpX').click()")
    for name,rain,t in [('rainday',True,11),('rainnight',True,22),('dusk',False,18.6),('night',False,22.5)]:
      await pg.evaluate(f"__G.setRain({'true' if rain else 'false'});__G.setTime({t})");await pg.wait_for_timeout(5000)
      await pg.screenshot(path=f'{OUT}_{name}.png')
      print(name,await pg.evaluate("JSON.stringify({c:__G.renderer.info.render.calls,t:__G.renderer.info.render.triangles})"))
    print('ERR',errs[:5])
    await b.close()
asyncio.run(main())
