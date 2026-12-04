# Vehicle recovery order (steal): the mission must not throw every frame; deliver -> paid.
import asyncio,os
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    pg=await b.new_page(viewport={'width':844,'height':390},has_touch=True)
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto(os.environ.get('B3D','file://'+os.path.abspath('dist/index.html')));await pg.wait_for_timeout(15000)
    await pg.evaluate("document.getElementById('helpX').click(); __G.setRain(false); __G.setTime(11); __G.startJob(__G.JOBS.find(j=>j.id==='steal'))")
    await pg.wait_for_timeout(1500)
    st=lambda: pg.evaluate("JSON.stringify({id:__G.mission&&__G.mission.id,st:__G.mission&&__G.mission.stage,money:__G.SV.money,mt:document.getElementById('mtext').textContent,frames:__G.renderer.info.render.frame})")
    s1=await st(); await pg.wait_for_timeout(1000); s2=await st(); print('steal start',s1,s2)
    print('ERRS',len(errs),errs[:3]);await b.close()
asyncio.run(main())
