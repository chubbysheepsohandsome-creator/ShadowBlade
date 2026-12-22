# Vehicle recovery order: getting out of the target car and WALKING to the warehouse must not pay (old exploit:
# P.car still pointed at the target car on foot, so the bounty paid and the car vanished). Driving it there must pay.
import asyncio,os
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    pg=await b.new_page(viewport={'width':844,'height':390},has_touch=True)
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto(os.environ.get('B3D','file://'+os.path.abspath('dist/index.html')));await pg.wait_for_timeout(15000)
    await pg.evaluate("document.getElementById('helpX').click(); __G.setRain(false); __G.setTime(11); __G.SV.money=1000; __G.startJob(__G.JOBS.find(j=>j.id==='steal'))")
    await pg.wait_for_timeout(800)
    st=lambda: pg.evaluate("JSON.stringify({m:__G.mission&&__G.mission.id,st:__G.mission&&__G.mission.stage,money:__G.SV.money,mode:__G.P.mode,inT:!!__G.mission&&__G.P.car===__G.mission.car})")
    # walk to the target car and get in
    await pg.evaluate("(()=>{const G=__G,c=G.mission.car; if(G.P.mode==='car') G.toggleCar(); G.P.x=c.x+1.5; G.P.z=c.z; G.toggleCar()})()")
    await pg.wait_for_timeout(600); s1=await st(); print('in target car',s1)
    # get out, walk (teleport on foot) to the warehouse, stand there 3 s
    await pg.evaluate("(()=>{const G=__G,c=G.P.car; c.vx=c.vz=0; c.speed=0; G.toggleCar(); const d=G.mission.dest; G.P.x=d.x+2; G.P.z=d.z})()")
    await pg.wait_for_timeout(3000); s2=await st(); print('on foot at warehouse',s2)
    # back to the car, drive it (teleport) to the warehouse, stopped
    await pg.evaluate("(()=>{const G=__G,c=G.mission.car; G.P.x=c.x+1.5; G.P.z=c.z; G.toggleCar(); const d=G.mission.dest; c.x=d.x; c.z=d.z; c.vx=c.vz=0; c.speed=0; c.place&&c.place()})()")
    await pg.wait_for_timeout(3000); s3=await st(); print('in car at warehouse',s3)
    import json; a,b2,c3=json.loads(s1),json.loads(s2),json.loads(s3)
    ok = a['inT'] and a['st']=='deliver' and b2['m']=='steal' and b2['st']=='find' and b2['money']-a['money']<500 and c3['m'] is None and c3['money']>a['money'] and not errs
    print('ERRS',len(errs),errs[:3]); print('RESULT','PASS' if ok else 'FAIL'); await b.close()
asyncio.run(main())
