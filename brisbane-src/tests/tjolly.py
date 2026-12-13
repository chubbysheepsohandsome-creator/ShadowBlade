# William Jolly ('arch' style) bridge shots (day / dusk / night / rain night) for lighting work. Usage: B3D=url OUT=/tmp/vicb BR=Jolly python3 tests/tvicb.py
import asyncio,os,base64
from playwright.async_api import async_playwright
# (name, side offset m (perpendicular), along t (0..1), cam height, time, rain)
VIEWS=[('day',80,.25,3,11,0),('dusk',80,.25,3,18.6,0),('night',80,.25,3,22,0),('nightunder',30,.42,-4,22,0),('nightfar',380,.1,22,22,0),('nightrain',80,.25,3,22,1)]
async def main():
  out=os.environ.get('OUT','/tmp/vicb');os.makedirs(out,exist_ok=True);br=os.environ.get('BR','Jolly')
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=await b.new_page(viewport={'width':844,'height':390},has_touch=True)
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto(os.environ.get('B3D','file://'+os.path.abspath('dist/index.html')));await pg.wait_for_timeout(14000)
    await pg.evaluate("document.getElementById('helpX').click(); __G.setRain(false)");await pg.wait_for_timeout(800)
    print(await pg.evaluate("__G.BRIDGES.map(b=>b.n+':'+b.style+':'+Math.round(Math.hypot(b.bx-b.ax,b.bz-b.az))).join(' | ')"))
    for name,so,t,cy,tm,r in VIEWS:
      await pg.evaluate(f"(()=>{{const B=__G.BRIDGES.find(b=>b.n.includes('{br}'));window.__B=B;__G.setRain({'true' if r else 'false'});__G.setTime({tm});const c=__G.P.car;c.x=B.ax+(B.bx-B.ax)*.5;c.z=B.az+(B.bz-B.az)*.5;c.vx=c.vz=0;c.speed=0;__G.snapCam()}})()")
      await pg.wait_for_timeout(3500)
      d=await pg.evaluate(f"(()=>{{const B=window.__B,cam=__G.camera,dx=B.bx-B.ax,dz=B.bz-B.az,L=Math.hypot(dx,dz),ux=dx/L,uz=dz/L,nx=-uz,nz=ux,t={t};cam.position.set(B.ax+dx*t+nx*{so},B.y+{cy},B.az+dz*t+nz*{so});const tt={t}<0?.6:.5;cam.lookAt(B.ax+dx*tt,B.y-1,B.az+dz*tt);__G.renderer.render(__G.scene,cam);return __G.renderer.domElement.toDataURL('image/png')}})()")
      open(f'{out}/{name}.png','wb').write(base64.b64decode(d.split(',')[1]))
    print('errors',errs)
    await b.close()
asyncio.run(main())
