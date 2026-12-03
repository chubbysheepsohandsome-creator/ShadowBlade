# Taxi passenger satisfaction: crashes/wanted lower the fare, 0% -> passenger quits, drop-off needs the car.
import asyncio,os
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    pg=await b.new_page(viewport={'width':844,'height':390},has_touch=True)
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto(os.environ.get('B3D','file://'+os.path.abspath('dist/index.html')));await pg.wait_for_timeout(15000)
    await pg.evaluate("document.getElementById('helpX').click(); __G.setRain(false); __G.setTime(11); __G.startJob(__G.JOBS.find(j=>j.id==='taxi'))")
    go="(([x,z])=>{const c=__G.P.car;c.x=x;c.z=z;c.vx=c.vz=0;c.speed=0;c.place&&c.place()})"
    async def to(expr): await pg.evaluate(go+"("+expr+")"); await pg.wait_for_timeout(700)
    st=lambda: pg.evaluate("JSON.stringify({st:__G.mission&&__G.mission.stage,sat:__G.mission&&__G.mission.sat,n:__G.mission&&__G.mission.n,quit:__G.mission&&__G.mission.quit,money:__G.SV.money,mt:document.getElementById('mtext').textContent})")
    # fare 1: smooth ride
    await to("[__G.mission.px,__G.mission.pz]"); print('pick',await st())
    m0=await pg.evaluate("__G.SV.money"); await to("[__G.mission.dest.x,__G.mission.dest.z]"); m1=await pg.evaluate("__G.SV.money"); print('smooth fare',m1-m0,await st())
    # fare 2: two crashes
    await to("[__G.mission.px,__G.mission.pz]")
    await pg.evaluate("(__G.mission.hitT=-9,__G.taxiHit(20))");await pg.wait_for_timeout(3500);await pg.evaluate("(__G.mission.hitT=-9,__G.taxiHit(20))");await pg.wait_for_timeout(300)
    print('after 2 hits',await st()); await pg.screenshot(path='/tmp/taxi_hud.png')
    # on foot at destination: no pay
    await pg.evaluate("document.getElementById('bEnter').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}))");await pg.wait_for_timeout(500)
    await pg.evaluate("(()=>{__G.P.x=__G.mission.dest.x;__G.P.z=__G.mission.dest.z})()");await pg.wait_for_timeout(800)
    print('on foot at dest (expect still drop)',await st())
    await pg.evaluate("(()=>{__G.P.x=__G.P.car.x+1.5;__G.P.z=__G.P.car.z})()");await pg.wait_for_timeout(300)
    await pg.evaluate("document.getElementById('bEnter').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}))");await pg.wait_for_timeout(500)
    m0=await pg.evaluate("__G.SV.money"); await to("[__G.mission.dest.x,__G.mission.dest.z]"); m1=await pg.evaluate("__G.SV.money"); print('bumpy fare',m1-m0,await st())
    # fare 3: wreck -> quit
    await to("[__G.mission.px,__G.mission.pz]")
    for i in range(4): await pg.evaluate("(__G.mission.hitT=-9,__G.taxiHit(40))");await pg.wait_for_timeout(3500)
    print('after wreck',await st()); await pg.screenshot(path='/tmp/taxi_quit.png')
    print('ERR',errs[:5]);await b.close()
asyncio.run(main())
