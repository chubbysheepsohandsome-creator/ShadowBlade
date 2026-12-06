# Moon shots: look at the moon at night for several phases (new/crescent/half/gibbous/full), plus game view at night. OUT=<dir>
import asyncio,os,base64
from playwright.async_api import async_playwright
OUT=os.environ.get('OUT','/tmp')
SHOT="""(()=>{const c=__G.P.car||__G.P,cam=__G.camera,M=__G.MOON;cam.position.set(c.x,(c.y||0)+2.2,c.z);const d=M.dir;cam.lookAt(c.x+d.x*100,(c.y||0)+2.2+Math.max(d.y,.08)*100-12,c.z+d.z*100);M.mesh.position.copy(cam.position).addScaledVector(d,600);M.mesh.lookAt(cam.position);__G.renderer.render(__G.scene,cam);return __G.renderer.domElement.toDataURL('image/png')})()"""
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=await b.new_page(viewport={'width':844,'height':390},has_touch=True)
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto(os.environ.get('B3D','file://'+os.path.abspath('dist/index.html')));await pg.wait_for_timeout(14000)
    await pg.evaluate("document.getElementById('helpX').click(); __G.setRain(false)")
    print('real phase',await pg.evaluate("__G.MOON.phase.toFixed(3)"))
    for ph,t in [(.5,22.5),(.27,20.5),(.4,21.5),(.75,3.5),(.12,19.4),(.03,22.5)]:
      await pg.evaluate(f"__G.MOON.phase={ph};__G.setTime({t});__G.setRain(false)");await pg.wait_for_timeout(3500)
      st=await pg.evaluate("JSON.stringify({vis:__G.MOON.mesh.visible,op:+__G.MOON.mat.uniforms.op.value.toFixed(2),k:+__G.MOON.k.toFixed(2),y:+__G.MOON.dir.y.toFixed(2),sun:+__G.sun?.intensity?.toFixed?.(3)})")
      print(ph,t,st)
      d=await pg.evaluate(SHOT);open(f'{OUT}/moon_{ph}.png','wb').write(base64.b64decode(d.split(',')[1]))
    await pg.evaluate("__G.MOON.phase=.5;__G.setTime(22.5);__G.setRain(false)");await pg.wait_for_timeout(4000)
    await pg.screenshot(path=f'{OUT}/moon_game.png')
    print('game',await pg.evaluate("JSON.stringify({c:__G.renderer.info.render.calls,t:__G.renderer.info.render.triangles})"))
    await pg.evaluate("__G.setRain(true)");await pg.wait_for_timeout(9000)
    print('rain vis',await pg.evaluate("__G.MOON.mesh.visible"))
    print('ERR',errs[:5])
    await b.close()
asyncio.run(main())
