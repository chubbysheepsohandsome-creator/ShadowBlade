# Car wreck (v100): damaged car smokes (white >=60% damage, black >=85%), at 100% it catches fire, 6 s later explodes:
# player thrown out and hurt, wreck cannot be re-entered, own car replaced by insurance after 25 s (fee $250).
# Case A: stay inside -> ejected + hurt. Case B: get out and run 20 m -> no damage. SHOT=prefix saves screenshots.
import asyncio,os
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=await b.new_page(viewport={'width':844,'height':390})
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto(os.environ.get('B3D','file://'+os.path.abspath('dist/index.html')));await pg.wait_for_timeout(14000)
    await pg.evaluate("document.getElementById('helpX').click();__G.setRain(false);__G.setTime(11);__G.SV.money=2000")
    await pg.wait_for_timeout(800)
    shots=os.environ.get('SHOT');fails=[]
    async def until(cond,mx=90):  # game time runs slower than wall time under swiftshader (dt capped at .05)
      for i in range(mx*4):
        if await pg.evaluate(cond): return True
        await pg.wait_for_timeout(250)
      return False
    # smoke stages
    for lv in (.7,.9):
      await pg.evaluate(f"__G.P.car.dmg={lv}");await pg.wait_for_timeout(1500)
      if shots: await pg.screenshot(path=f'{shots}_smoke{lv}.png')
    # A: stay inside
    await pg.evaluate("__G.P.car.dmg=1");await pg.wait_for_timeout(1200)
    st=await pg.evaluate("[!!__G.burn,__G.P.mode]");print('burning',st)
    if not st[0]: fails.append('no fire')
    if shots: await pg.screenshot(path=f'{shots}_fire.png')
    await until("!__G.burn");await pg.wait_for_timeout(300)
    st=await pg.evaluate("[!!__G.burn,__G.P.mode,__G.P.hp,!!__G.myCar.wreck,__G.myCar.broken]");print('after boom (inside)',st)
    if st[1]!='foot' or st[2]>60 or not st[3]: fails.append('A '+str(st))
    if shots: await pg.screenshot(path=f'{shots}_boom.png')
    await pg.evaluate("__G.toggleCar()");await pg.wait_for_timeout(300)
    m=await pg.evaluate("__G.P.mode");print('enter wreck ->',m)
    if m!='foot': fails.append('entered wreck')
    old=await pg.evaluate("(window._old=__G.myCar,1)")
    await until("__G.myCar!==window._old",150)
    st=await pg.evaluate("[__G.myCar!==window._old,!!__G.myCar.wreck,__G.SV.money,__G.parked.includes(window._old),Math.round(Math.hypot(__G.myCar.x-__G.P.x,__G.myCar.z-__G.P.z))]");print('insurance car',st)
    if not st[0] or st[1]: fails.append('no new car '+str(st))
    # B: new car, get out and run
    await pg.evaluate("__G.P.x=__G.myCar.x+2.5;__G.P.z=__G.myCar.z;__G.toggleCar()");await pg.wait_for_timeout(300)
    m=await pg.evaluate("[__G.P.mode,__G.P.car===__G.myCar]");print('enter new car',m)
    if m!=['car',True]: fails.append('cannot enter new car')
    await pg.evaluate("__G.P.hp=100;__G.P.car.dmg=1");await pg.wait_for_timeout(1500)
    await pg.evaluate("(()=>{const c=__G.P.car;c.speed=0;c.vx=c.vz=0;__G.toggleCar();__G.P.x=c.x+20;__G.P.z=c.z})()")
    await until("!__G.burn");await pg.wait_for_timeout(300)
    st=await pg.evaluate("[!!__G.burn,__G.P.mode,__G.P.hp,!!__G.myCar.wreck]");print('after boom (ran away)',st)
    if st[0] or st[2]<100 or not st[3]: fails.append('B '+str(st))
    # repair cancels fire
    await until("!__G.myCar.wreck",150)
    await pg.evaluate("__G.P.x=__G.myCar.x+2.5;__G.P.z=__G.myCar.z;__G.toggleCar()");await pg.wait_for_timeout(300)
    await pg.evaluate("__G.P.car.dmg=1");await pg.wait_for_timeout(1000);await pg.evaluate("__G.P.car.dmg=0");await pg.wait_for_timeout(600)
    st=await pg.evaluate("[!!__G.burn,!!__G.P.car.broken]");print('repaired',st)
    if st!=[False,False]: fails.append('repair '+str(st))
    ri=await pg.evaluate("[__G.renderer.info.render.calls,__G.renderer.info.render.triangles]");print('calls/tris',ri)
    print('pageerrors',errs)
    print('RESULT','PASS' if not fails and not errs else 'FAIL '+str(fails))
    await b.close()
asyncio.run(main())
