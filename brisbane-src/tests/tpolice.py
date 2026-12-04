# Police model check: put a police car (with flashing siren) in front of the player, shots side / rear-3/4 / night.
import asyncio,os
from playwright.async_api import async_playwright
OUT=os.environ.get('OUT','/tmp')
import base64
async def shot(pg,a,path):  # free camera orbit around the player car: render + read back in the same task
  d=await pg.evaluate(f"(()=>{{const c=__G.P.car,cam=__G.camera;cam.position.set(c.x+Math.sin(c.h+{a})*5.5,(c.y||0)+1.7,c.z+Math.cos(c.h+{a})*5.5);cam.lookAt(c.x,(c.y||0)+.8,c.z);__G.renderer.render(__G.scene,cam);return __G.renderer.domElement.toDataURL('image/png')}})()")
  open(path,'wb').write(base64.b64decode(d.split(',')[1]))
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=await b.new_page(viewport={'width':844,'height':390},has_touch=True)
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto(os.environ.get('B3D','file://'+os.path.abspath('dist/index.html')));await pg.wait_for_timeout(14000)
    await pg.evaluate("document.getElementById('helpX').click(); __G.setRain(false); __G.setTime(10)");await pg.wait_for_timeout(2000)
    print('hq', await pg.evaluate("!!(window.CAR_HQ&&window.CAR_HQ.police)"))
    await pg.evaluate("__G.SV.car='police'; __G.swapCar && __G.swapCar()");await pg.wait_for_timeout(2500)
    print('type', await pg.evaluate("__G.P.car.type"), 'siren', await pg.evaluate("!!__G.P.car.mesh.userData.siren"))
    await pg.screenshot(path=f'{OUT}/pol_rear.png')
    for i,a in enumerate([1.57,-1.57,2.5]):
      await shot(pg,a,f'{OUT}/pol_{i}.png')
    await pg.evaluate("__G.setTime(22)");await pg.wait_for_timeout(2500);await shot(pg,2.5,f'{OUT}/pol_night.png')
    print('ERR',errs[:5])
    await b.close()
asyncio.run(main())
