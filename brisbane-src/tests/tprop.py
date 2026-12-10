# Properties (v87): rent goes into a per-property till each in-game hour (capped at 8 h); stopping at your own
# property collects it and saves (every visit, not just the first one per session). Old version paid only at
# in-game midnight (160 real minutes per day, clock restarts at 09:00 each launch) so rent almost never arrived.
import asyncio,os
from playwright.async_api import async_playwright
GO="""(i)=>{const G=__G,p=G.PROPS[0],c=G.P.car;c.x=p.x+i;c.z=p.z;c.vx=c.vz=0;c.speed=0;c.place&&c.place();G.snapCam&&G.snapCam();return 1}"""
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=await b.new_page(viewport={'width':844,'height':390})
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    url=os.environ.get('B3D','file://'+os.path.abspath('dist/index.html'))
    await pg.goto(url);await pg.wait_for_timeout(14000)
    await pg.evaluate("document.getElementById('helpX').click();__G.setRain(false);__G.setTime(11);__G.SV.money=20000")
    await pg.evaluate(GO,30);await pg.wait_for_timeout(500);await pg.evaluate(GO,2);await pg.wait_for_timeout(1500)
    box=await pg.evaluate("document.getElementById('propBox').textContent")
    print('box',box)
    await pg.evaluate("document.getElementById('pBuy').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}))");await pg.wait_for_timeout(600)
    own=await pg.evaluate("__G.SV.props.includes(0)");m0=await pg.evaluate("__G.SV.money")
    print('own',own,'money',m0)
    await pg.wait_for_timeout(12000)
    t1=await pg.evaluate("__G.SV.till[0]");print('till after ~12s',t1)
    shots=os.environ.get('SHOT')
    for k in range(2):
      await pg.evaluate("__G.SV.till[0]=500");m1=await pg.evaluate("__G.SV.money")
      await pg.evaluate(GO,40);await pg.wait_for_timeout(800);await pg.evaluate(GO,2);await pg.wait_for_timeout(1500)
      m2,t2,toast=await pg.evaluate("[__G.SV.money,__G.SV.till[0],document.getElementById('toast').textContent]")
      print('visit',k,'money',m1,'->',m2,'till',round(t2,2),'toast',toast)
      if shots and k==0: await pg.screenshot(path=shots+'_visit.png')
      ok_visit=(m2-m1==500 and t2<1 and '房租' in toast)
      if not ok_visit: break
    await pg.evaluate("__G.SV.till[0]=1e9");await pg.wait_for_timeout(500);cap=await pg.evaluate("__G.SV.till[0]")
    print('cap',cap)
    await pg.evaluate("document.dispatchEvent(new Event('x'))")
    await pg.reload();await pg.wait_for_timeout(12000)
    keep=await pg.evaluate("[__G.SV.props, typeof __G.SV.till]");print('after reload',keep)
    good=box and '买下' in box and own and m0==12000 and 0<t1<50 and ok_visit and cap==1200 and 0 in keep[0] and not errs
    print('errs',errs[:3]);print('RESULT','PASS' if good else 'FAIL')
    await b.close()
asyncio.run(main())
