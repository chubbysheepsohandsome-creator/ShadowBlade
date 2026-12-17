# 🚓 治安出勤 (v108): card in a stopped police car, suspects flee at their flee speed across junctions (red lights ignored),
# ramming the suspect adds no wanted heat (since v114 max 40% per hit, 0.7 s cooldown, so it takes 3+ rams), pay per suspect, 5 -> done; losing it (>560 m) fails and clears flee;
# random 劫匪车 event keeps its flee speed after the first edge (was reset to normal at the next junction before v108).
import asyncio,os,json
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    pg=await b.new_page(viewport={'width':844,'height':390},has_touch=True)
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto(os.environ.get('B3D','file://'+os.path.abspath('dist/index.html')));await pg.wait_for_timeout(15000)
    await pg.evaluate("document.getElementById('helpX').click(); __G.setRain(false); __G.setTime(11); __G.SV.car='police'; __G.swapCar()")
    await pg.wait_for_timeout(1200)
    card=await pg.evaluate("(()=>{const j=document.getElementById('job');return j.classList.contains('hide')?'HIDDEN':j.textContent})()"); print('card',card[:40])
    fails=[]
    if '治安出勤' not in card: fails.append('no card')
    await pg.evaluate("document.getElementById('jGo').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}))");await pg.wait_for_timeout(800)
    st=lambda: pg.evaluate("JSON.stringify({id:__G.mission&&__G.mission.id,n:__G.mission&&__G.mission.n,ev:__G.ev&&__G.ev.k,flee:__G.ev&&__G.ev.v.flee,t:__G.ev&&Math.round(__G.ev.t),d:__G.ev&&Math.round(Math.hypot(__G.ev.v.x-__G.P.car.x,__G.ev.v.z-__G.P.car.z)),money:__G.SV.money,wanted:__G.wanted,mt:document.getElementById('mtext').textContent})")
    s=json.loads(await st()); print('start',s)
    if s['id']!='cop' or s['ev']!='cop': fails.append('not started')
    if s['flee']: fails.append('flees before spotted')
    # drive up to 100 m behind the suspect so it spots the police car and starts fleeing
    await pg.evaluate("(()=>{const v=__G.ev.v,c=__G.P.car,[fx,fz]=v.fwd;c.x=v.x-fx*100;c.z=v.z-fz*100;c.h=v.h;c.vx=c.vz=0;c.speed=0;c.place()})()")
    for i in range(20):
      await pg.wait_for_timeout(300)
      if await pg.evaluate("__G.ev.spot"): break
    print('spotted',await pg.evaluate("[__G.ev.spot,__G.ev.v.flee]"))
    # sample suspect speed over ~10 s of game time; count edges crossed
    await pg.evaluate("window._sp=[];window._e=0;window._A=__G.ev.v.ai.A;window._iv=setInterval(()=>{const v=__G.ev&&__G.ev.v;if(!v)return;window._sp.push(v.ai.sp);if(v.ai.A!==window._A){window._e++;window._A=v.ai.A}},100)")
    for i in range(60):
      await pg.wait_for_timeout(1000)
      if await pg.evaluate("window._e>=4||!(__G.ev&&__G.ev.k==='cop')"): break
    sp=await pg.evaluate("(clearInterval(window._iv),[window._sp,window._e,__G.ev&&__G.ev.v.flee])")
    arr=sp[0][len(sp[0])//3:]; med=sorted(arr)[len(arr)//2] if arr else 0
    print('suspect speed median m/s',round(med,1),'flee',sp[2],'edges crossed',sp[1],'samples',len(arr))
    if med<15: fails.append('suspect slow')
    await pg.screenshot(path='/tmp/cop_chase.png')
    # chase-cam shot: put the player 18 m behind the suspect, facing it
    await pg.evaluate("(()=>{const v=__G.ev.v,c=__G.P.car,[fx,fz]=v.fwd;c.x=v.x-fx*18;c.z=v.z-fz*18;c.h=v.h;c.vx=c.vz=0;c.speed=0;c.place();__G.snapCam&&__G.snapCam()})()")
    await pg.wait_for_timeout(500); await pg.screenshot(path='/tmp/cop_behind.png')
    # ram: player car right behind suspect at 18 m/s more than the suspect
    w0=await pg.evaluate("__G.wanted")
    for k in range(12):
      # (27) the same car takes ram damage at most once per 0.7 s of game time: wait for the cooldown (slow swiftshader frames)
      for _ in range(40):
        if await pg.evaluate("(()=>{const v=__G.ev&&__G.ev.v;return !v||__G.gt-(v._ramT??-9)>.75})()"): break
        await pg.wait_for_timeout(150)
      r=await pg.evaluate("(()=>{const v=__G.ev&&__G.ev.v;if(!v)return 'none';const c=__G.P.car,[fx,fz]=v.fwd;c.x=v.x-fx*4.2;c.z=v.z-fz*4.2;c.h=v.h;const s=(v.ai?v.ai.sp:0)+18;c.speed=s;c.vx=fx*s;c.vz=fz*s;c.place();return [Math.round((v.dmg||0)*100),!!v.broken]})()")
      await pg.wait_for_timeout(700)
      r2=await pg.evaluate("__G.ev&&__G.ev.k==='cop'?[Math.round((__G.ev.v.dmg||0)*100),!!__G.ev.v.broken]:'caught'"); print('ram',k,r,'->',r2)
      if r2=='caught': break
    s=json.loads(await st()); print('after ram',s,'wanted before',w0)
    if s['n']!=1: fails.append('ram did not catch');
    if (s['wanted'] or 0)>(w0 or 0)+.01: fails.append('ram added heat')
    async def waitev():
      for i in range(90):
        if await pg.evaluate("!!(__G.ev&&__G.ev.k==='cop')"): return
        await pg.wait_for_timeout(500)
    await waitev(); s=json.loads(await st()); print('next',s)
    if s['ev']!='cop': fails.append('no next suspect')
    for k in range(4):
      m0=await pg.evaluate("__G.SV.money"); await pg.evaluate("__G.ev.v.broken=true"); await pg.wait_for_timeout(400); m1=await pg.evaluate("__G.SV.money"); print('suspect',k+2,'paid',m1-m0)
      if k<3: await waitev()
    s=json.loads(await st()); print('after 5',s,'cop stat',await pg.evaluate("__G.SV.stats.cop"))
    if s['id'] is not None: fails.append('not finished')
    # lose the suspect -> fail
    await pg.evaluate("__G.startJob({id:'cop'})");await pg.wait_for_timeout(500)
    v=await pg.evaluate("(()=>{window._sv=__G.ev.v;__G.ev.spot=1;__G.ev.v.flee=__G.ev.fl;const c=__G.P.car,v=__G.ev.v,dx=c.x-v.x,dz=c.z-v.z,d=Math.hypot(dx,dz);c.x=v.x+dx/d*700;c.z=v.z+dz/d*700;c.vx=c.vz=0;c.speed=0;c.place();return 1})()")
    for i in range(10):  # poll up to 5 s: under load (2 Chromes) the fail check can need more than 800 ms of frames
      await pg.wait_for_timeout(500); s=json.loads(await st()); fl=await pg.evaluate("window._sv.flee")
      if s['id'] is None and s['ev'] is None and not fl: break
    print('lost',s,'flee after',fl)
    if s['id'] is not None or s['ev'] is not None or fl: fails.append('lose did not fail/clean')
    # random robber event keeps fleeing past junctions
    await pg.evaluate("(()=>{const G=__G;for(let i=0;i<200&&!(G.ev&&G.ev.k==='rob');i++){G.setEvT(0);if(G.ev&&G.ev.k!=='rob'){G.ev.v.pin=0;G.ev.v.flee=0}if(G.ev&&G.ev.k!=='rob'){/*van: drop it*/}}})()")
    for i in range(30):
      k=await pg.evaluate("__G.ev&&__G.ev.k")
      if k=='rob': break
      await pg.evaluate("(()=>{const G=__G;if(G.ev){G.ev.t=0}G.setEvT(0)})()"); await pg.wait_for_timeout(300)
    k=await pg.evaluate("__G.ev&&__G.ev.k"); print('event',k)
    if k=='rob':
      await pg.evaluate("window._sp=[];window._e=0;window._A=__G.ev.v.ai.A;window._iv=setInterval(()=>{const v=__G.ev&&__G.ev.v;if(!v)return;window._sp.push(v.ai.sp);if(v.ai.A!==window._A){window._e++;window._A=v.ai.A}},100)")
      for i in range(60):
        await pg.wait_for_timeout(1000)
        if await pg.evaluate("window._e>=4||!(__G.ev&&__G.ev.k==='rob')"): break
      r=await pg.evaluate("(clearInterval(window._iv),[window._sp,window._e])")
      arr=r[0][len(r[0])//3:]; med2=sorted(arr)[len(arr)//2] if arr else 0; print('robber speed median',round(med2,1),'edges',r[1])
      if med2<18: fails.append('robber slow')
    print('RESULT', 'FAIL '+','.join(fails) if fails else 'PASS')
    print('ERRS',len(errs),errs[:3]);await b.close()
asyncio.run(main())
