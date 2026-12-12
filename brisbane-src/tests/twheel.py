# Wheel of Brisbane shots (day / dusk / night / rain night) for lighting work. Usage: B3D=url OUT=/tmp/wheel python3 tests/twheel.py
import asyncio,os,base64
from playwright.async_api import async_playwright
# (name, distance m, angle around the wheel (rad, 0 = facing the wheel plane), cam height, time, rain)
VIEWS=[('day',110,0,4,11,0),('dusk',110,0,4,18.6,0),('night',110,0,4,22,0),('nightside',90,.9,3,22,0),('nightfar',380,.3,20,22,0),('nightrain',110,0,4,22,1)]
async def main():
  out=os.environ.get('OUT','/tmp/wheel');os.makedirs(out,exist_ok=True)
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=await b.new_page(viewport={'width':844,'height':390},has_touch=True)
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto(os.environ.get('B3D','file://'+os.path.abspath('dist/index.html')));await pg.wait_for_timeout(14000)
    await pg.evaluate("document.getElementById('helpX').click(); __G.setRain(false)");await pg.wait_for_timeout(800)
    for name,dist,ang,cy,t,r in VIEWS:
      # park the player near the wheel so the game loop ticks it (cabins, LED phase), then render from a fixed camera
      await pg.evaluate(f"(()=>{{let o=null;__G.scene.traverse(m=>{{if(m.name==='wheel-rim')o=m}});window.__WR=o;const g=o.parent;__G.setRain({'true' if r else 'false'});__G.setTime({t});const c=__G.P.car;const ry=g.rotation.y;c.x=g.position.x+Math.sin(ry)*40;c.z=g.position.z+Math.cos(ry)*40;c.vx=c.vz=0;c.speed=0;__G.snapCam()}})()")
      await pg.wait_for_timeout(3500)
      d=await pg.evaluate(f"(()=>{{const g=window.__WR.parent,cam=__G.camera,a=g.rotation.y+{ang};cam.position.set(g.position.x+Math.sin(a)*{dist},{cy},g.position.z+Math.cos(a)*{dist});cam.lookAt(g.position.x,30,g.position.z);__G.renderer.render(__G.scene,cam);return __G.renderer.domElement.toDataURL('image/png')}})()")
      open(f'{out}/{name}.png','wb').write(base64.b64decode(d.split(',')[1]))
    print('errors',errs)
    await b.close()
asyncio.run(main())
