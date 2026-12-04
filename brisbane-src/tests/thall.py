# City Hall close-up shots (day / dusk / night) for texture work. Usage: B3D=url OUT=/tmp/hall python3 tests/thall.py
import asyncio,os,math
from playwright.async_api import async_playwright
HX,HZ,RY=-157.6,-92.4,2.285
# (name, offset dir angle relative to hall front, distance, time)
VIEWS=[('front',0,95,10),('near',0,58,10),('side',80,95,15),('back',180,90,10),('dusk',10,90,18.4),('night',0,90,21.5)]
async def main():
  out=os.environ.get('OUT','/tmp/hall');os.makedirs(out,exist_ok=True)
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=await b.new_page(viewport={'width':844,'height':390},has_touch=True)
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto(os.environ.get('B3D','file://'+os.path.abspath('dist/index.html')));await pg.wait_for_timeout(14000)
    await pg.evaluate("document.getElementById('helpX').click(); __G.setRain(false)");await pg.wait_for_timeout(800)
    for name,da,dist,t in VIEWS:
      a=RY+math.radians(da); nx,nz=math.sin(a),math.cos(a)
      x,z=HX+nx*dist,HZ+nz*dist; h=math.atan2(-nx,-nz)
      await pg.evaluate(f"(()=>{{__G.setRain(false);__G.setTime({t});const c=__G.P.car;c.x={x};c.z={z};c.h={h};c.vx=c.vz=0;c.speed=0;c.y=0;__G.snapCam()}})()")
      await pg.wait_for_timeout(3500);await pg.screenshot(path=f'{out}/{name}.png')
    print('errors',errs)
    await b.close()
asyncio.run(main())
