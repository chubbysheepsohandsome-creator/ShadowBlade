# Story Bridge shots (day / dusk / night / rain night) for lighting work. Usage: B3D=url OUT=/tmp/bridge python3 tests/tbridge.py
import asyncio,os,base64
from playwright.async_api import async_playwright
# (name, side offset m (local x), along m (local z), cam height, time, rain)
VIEWS=[('day',260,-60,6,11,0),('dusk',260,-60,6,18.6,0),('night',260,-60,6,22,0),('nightfar',300,250,25,22,0),('nightdeck',4,-200,3,22,0),('nightrain',260,-60,6,22,1)]
async def main():
  out=os.environ.get('OUT','/tmp/bridge');os.makedirs(out,exist_ok=True)
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=await b.new_page(viewport={'width':844,'height':390},has_touch=True)
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto(os.environ.get('B3D','file://'+os.path.abspath('dist/index.html')));await pg.wait_for_timeout(14000)
    await pg.evaluate("document.getElementById('helpX').click(); __G.setRain(false)");await pg.wait_for_timeout(800)
    for name,sx,sz,cy,t,r in VIEWS:
      await pg.evaluate(f"(()=>{{let o=null;__G.scene.traverse(m=>{{if(m.name==='story-truss')o=m}});window.__SB=o;__G.setRain({'true' if r else 'false'});__G.setTime({t});const c=__G.P.car;c.x=o.position.x-Math.cos(o.rotation.y)*20;c.z=o.position.z+Math.sin(o.rotation.y)*20;c.vx=c.vz=0;c.speed=0;__G.snapCam()}})()")
      await pg.wait_for_timeout(3500)
      d=await pg.evaluate(f"(()=>{{const o=window.__SB,cam=__G.camera,ry=o.rotation.y,cx=Math.cos(ry),sx=Math.sin(ry);const lx={sx},lz={sz};cam.position.set(o.position.x+lx*cx+lz*sx,o.position.y+{cy},o.position.z-lx*sx+lz*cx);cam.lookAt(o.position.x+({sz}<-100?150:0)*sx,o.position.y+14,o.position.z+({sz}<-100?150:0)*cx);__G.renderer.render(__G.scene,cam);return __G.renderer.domElement.toDataURL('image/png')}})()")
      open(f'{out}/{name}.png','wb').write(base64.b64decode(d.split(',')[1]))
    print('errors',errs)
    await b.close()
asyncio.run(main())
