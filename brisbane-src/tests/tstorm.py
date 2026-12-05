# Lightning storm shots: STORM_OUT=<prefix>. Rain night/day: no flash vs held flash with a visible bolt ahead of the camera.
import asyncio,os
from playwright.async_api import async_playwright
OUT=os.environ.get('STORM_OUT','/tmp/storm')
HOLD="(()=>{const c=__G.camera,v=new c.position.constructor();c.getWorldDirection(v);const az=Math.atan2(v.x,v.z)+(+(window.BAZ||0));const s=__G.STORM.strike(450,{bolt:true,az});s.pulses=[{t:0,len:999,a:1}];s.dur=999;s.thunderAt=999})()"
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=await b.new_page(viewport={'width':844,'height':390},has_touch=True)
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto(os.environ.get('B3D','file://'+os.path.abspath('dist/index.html')));await pg.wait_for_timeout(14000)
    await pg.evaluate("document.getElementById('helpX').click()")
    for name,t in [('night',22.5),('day',14)]:
      await pg.evaluate(f"__G.setRain(1);__G.setTime({t});__G.STORM.gap=999");await pg.wait_for_timeout(4000)
      await pg.screenshot(path=f'{OUT}_{name}0.png')
      await pg.evaluate(HOLD);await pg.wait_for_timeout(1200);await pg.evaluate(HOLD);await pg.wait_for_timeout(150)
      await pg.screenshot(path=f'{OUT}_{name}1.png')
      print(name,await pg.evaluate("JSON.stringify({c:__G.renderer.info.render.calls,t:__G.renderer.info.render.triangles,vis:__G.STORM.mesh.visible,f:__G.STORM.flash})"))
      await pg.evaluate("__G.STORM.cur=null");await pg.wait_for_timeout(500)
    # natural cycle: a real strike must flash, fire thunder once and clear
    r=await pg.evaluate("""new Promise(res=>{__G.STORM.gap=0;let mx=0,t0=performance.now();const iv=setInterval(()=>{mx=Math.max(mx,__G.STORM.flash);if(performance.now()-t0>25000){clearInterval(iv);res(JSON.stringify({mx,cur:!!__G.STORM.cur,done:__G.STORM.thunderDone,vis:__G.STORM.mesh.visible}))}},16)})""")
    print('cycle',r)
    print('ERR',errs[:5])
    await b.close()
asyncio.run(main())
