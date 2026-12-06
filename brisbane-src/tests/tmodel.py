# Any car type, free-orbit shots: front-3/4, side, rear-3/4, rear, front, night. CAR=<type> D=<distance> OUT=<dir>
import asyncio,os,base64
from playwright.async_api import async_playwright
OUT=os.environ.get('OUT','/tmp'); D=float(os.environ.get('D','7')); TYPE=os.environ.get('CAR','van')
async def shot(pg,a,path,y=1.9):
  d=await pg.evaluate(f"(()=>{{const c=__G.P.car,cam=__G.camera;cam.position.set(c.x+Math.sin(c.h+{a})*{D},(c.y||0)+{y},c.z+Math.cos(c.h+{a})*{D});cam.lookAt(c.x,(c.y||0)+1,c.z);__G.renderer.render(__G.scene,cam);return __G.renderer.domElement.toDataURL('image/png')}})()")
  open(path,'wb').write(base64.b64decode(d.split(',')[1]))
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=await b.new_page(viewport={'width':844,'height':390},has_touch=True)
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto(os.environ.get('B3D','file://'+os.path.abspath('dist/index.html')));await pg.wait_for_timeout(14000)
    await pg.evaluate("document.getElementById('helpX').click(); __G.setRain(false); __G.setTime(10)");await pg.wait_for_timeout(2000)
    print('spawn', await pg.evaluate("JSON.stringify(__G.renderer.info.render)"))
    print('hq', await pg.evaluate(f"!!(window.CAR_HQ&&window.CAR_HQ['{TYPE}'])"))
    await pg.evaluate(f"__G.SV.car='{TYPE}'; __G.swapCar && __G.swapCar()");await pg.wait_for_timeout(2500)
    print('type', await pg.evaluate("__G.P.car.type"))
    await pg.screenshot(path=f'{OUT}/{TYPE}_chase.png')
    for i,a in enumerate([.7,1.57,2.5,3.14,0]):
      await shot(pg,a,f'{OUT}/{TYPE}_{i}.png')
    await pg.evaluate("__G.setTime(22)");await pg.wait_for_timeout(2500);await shot(pg,2.5,f'{OUT}/{TYPE}_night.png');await shot(pg,.6,f'{OUT}/{TYPE}_nightf.png')
    print('ERR',errs[:5])
    await b.close()
asyncio.run(main())
