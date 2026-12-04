# Ambulance EMS job: card shows in a stopped ambulance, pick up lying patient, nearest hospital, crash costs time, pay, 5 -> done; leave ambulance 15 s -> fail.
import asyncio,os
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    pg=await b.new_page(viewport={'width':844,'height':390},has_touch=True)
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto(os.environ.get('B3D','file://'+os.path.abspath('dist/index.html')));await pg.wait_for_timeout(15000)
    await pg.evaluate("document.getElementById('helpX').click(); __G.setRain(false); __G.setTime(11); __G.SV.car='ambulance'; __G.swapCar()")
    await pg.wait_for_timeout(1200)
    card=await pg.evaluate("(()=>{const j=document.getElementById('job');return j.classList.contains('hide')?'HIDDEN':j.textContent})()"); print('card',card[:60])
    await pg.screenshot(path='/tmp/ems_card.png')
    await pg.evaluate("(()=>{const c=__G.P.car;c.speed=10;c.vx=Math.sin(c.h)*10;c.vz=Math.cos(c.h)*10})()");await pg.wait_for_timeout(150);await pg.evaluate("(__G.P.car.speed=0,__G.P.car.vx=__G.P.car.vz=0)");await pg.wait_for_timeout(600)
    print('card after driving off (expect HIDDEN)',await pg.evaluate("document.getElementById('job').classList.contains('hide')?'HIDDEN':'SHOWN'"))
    await pg.evaluate("document.getElementById('bEnter').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}))");await pg.wait_for_timeout(500)
    await pg.evaluate("(()=>{__G.P.x=__G.P.car.x+1.5;__G.P.z=__G.P.car.z})()");await pg.wait_for_timeout(300)
    await pg.evaluate("document.getElementById('bEnter').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}))");await pg.wait_for_timeout(800)
    print('card after re-enter (expect SHOWN)',await pg.evaluate("[__G.P.mode,__G.P.car.type,document.getElementById('job').classList.contains('hide')?'HIDDEN':'SHOWN']"))
    await pg.evaluate("document.getElementById('jGo').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}))");await pg.wait_for_timeout(600)
    st=lambda: pg.evaluate("JSON.stringify({id:__G.mission&&__G.mission.id,st:__G.mission&&__G.mission.stage,left:__G.mission&&Math.round(__G.mission.left),n:__G.mission&&__G.mission.n,money:__G.SV.money,mt:document.getElementById('mtext').textContent,f:__G.renderer.info.render.frame})")
    print('start',await st())
    go="(([x,z])=>{const c=__G.P.car;c.x=x;c.z=z;c.vx=c.vz=0;c.speed=0;c.place&&c.place()})"
    async def to(expr): await pg.evaluate(go+"("+expr+")"); await pg.wait_for_timeout(700)
    # look at the patient from 11 m
    await pg.evaluate("(()=>{const m=__G.mission,c=__G.P.car;c.x=m.px+14;c.z=m.pz+3;c.h=-Math.PI/2;c.vx=c.vz=0;c.speed=0;c.place()})()");await pg.wait_for_timeout(900)
    url=await pg.evaluate("(()=>{const G=__G,m=G.mission,cam=G.camera,y=m.ped.position.y;cam.position.set(m.px+4.5,y+2.6,m.pz+3.5);cam.lookAt(m.px,y,m.pz);G.renderer.render(G.scene,cam);return G.renderer.domElement.toDataURL('image/png')})()")
    import base64; open('/tmp/ems_patient.png','wb').write(base64.b64decode(url.split(',')[1]))
    for k in range(5):
      await to("[__G.mission.px,__G.mission.pz]"); s=await st()
      if k==1:
        l0=await pg.evaluate("__G.mission.left"); await pg.evaluate("__G.emsHit(30)"); l1=await pg.evaluate("__G.mission.left"); print('hit cost',round(l0-l1,1))
      d=await pg.evaluate("(()=>{const m=__G.mission,c=__G.P.car;const ds=__G.HOSP.map(h=>Math.hypot(h.x-c.x,h.z-c.z));return [m.dest.n, Math.min(...ds)===Math.hypot(m.dest.x-c.x,m.dest.z-c.z)]})()")
      m0=await pg.evaluate("__G.SV.money"); await to("[__G.mission.dest.x,__G.mission.dest.z]"); m1=await pg.evaluate("__G.SV.money")
      print('patient',k+1,'picked',s,'dest',d,'paid',m1-m0)
      if k==0: await pg.screenshot(path='/tmp/ems_hosp.png')
    print('after 5',await st(),'ems stat',await pg.evaluate("__G.SV.stats.ems"))
    # leave ambulance -> fail after 15 s
    await pg.evaluate("__G.startJob({id:'ems'})");await pg.wait_for_timeout(500)
    await pg.evaluate("document.getElementById('bEnter').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}))");await pg.wait_for_timeout(500)
    print('on foot',await st()); await pg.screenshot(path='/tmp/ems_away.png')
    await pg.evaluate("(__G.mission.left=999,__G.mission.away=14.6,__G.mission.warned=1)");await pg.wait_for_timeout(4000); print('after 17 s on foot (expect no mission)',await st())
    print('ERRS',len(errs),errs[:3]);await b.close()
asyncio.run(main())
