# Hero-car check: spawn stats, then swap the player car to each HQ model and take chase-cam shots (day / night).
import asyncio,os,sys
from playwright.async_api import async_playwright
OUT=os.environ.get('OUT','/tmp'); TYPE=os.environ.get('CAR','super')
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=await b.new_page(viewport={'width':844,'height':390},has_touch=True)
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto(os.environ.get('B3D','file://'+os.path.abspath('dist/index.html')));await pg.wait_for_timeout(14000)
    await pg.evaluate("document.getElementById('helpX').click(); __G.setRain(false); __G.setTime(10)");await pg.wait_for_timeout(2500)
    print('spawn',await pg.evaluate("JSON.stringify(__G.renderer.info.render)"))
    await pg.evaluate(f"__G.SV.car='{TYPE}'; __G.swapCar && __G.swapCar()");await pg.wait_for_timeout(2500)
    print('hq', await pg.evaluate("JSON.stringify({hq:!!(window.CAR_HQ&&window.CAR_HQ['%s']),r:__G.renderer.info.render,type:__G.P.car.type})"%TYPE))
    await pg.screenshot(path=f'{OUT}/car_day.png')
    await pg.keyboard.down('w');await pg.wait_for_timeout(2500);await pg.keyboard.down('d');await pg.wait_for_timeout(900);await pg.keyboard.up('d');await pg.screenshot(path=f'{OUT}/car_drive.png');await pg.keyboard.up('w')
    await pg.evaluate("__G.setTime(22)");await pg.wait_for_timeout(2500);await pg.screenshot(path=f'{OUT}/car_night.png')
    print('ERR',errs[:5])
    await b.close()
asyncio.run(main())
