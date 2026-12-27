# (v177) A fleeing robber (random 劫匪车 event, v.flee) that meets the player's car stopped in its lane — or a stopped car — swerves
# into the other lane and keeps going; before v177 it queued behind the player's car at 0 m/s (the tcop "robber slow" flake).
# Each trial: robber event; the robber is stopped (sp 0) and the player's car put stopped in its lane 10 m ahead (= the robber has
# caught up and queued behind you) on a road wide enough to pass (passRoom > 2.3 m; narrow lanes still queue, as before), then we wait up to 8 s of game time: it must get >= 40 m away (live v176: creeps to 6 m and waits).
import asyncio,os,json
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    pg=await b.new_page(viewport={'width':844,'height':390},has_touch=True)
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto(os.environ.get('B3D','file://'+os.path.abspath('dist/index.html')));await pg.wait_for_timeout(15000)
    await pg.evaluate("document.getElementById('helpX').click(); __G.setRain(false); __G.setTime(11); __G.swapCar()")
    await pg.wait_for_timeout(1200)
    print('mode',await pg.evaluate("__G.P.mode"))
    ok=0;tr=0;res=[]
    shot=0
    for trial in range(10):
      k=None
      for i in range(40):
        k=await pg.evaluate("(()=>{const G=__G;if(G.ev&&G.ev.k==='rob')return 'rob';if(G.ev){G.ev.t=0;return G.ev.k}G.setEvT(0);return null})()")
        if k=='rob': break
        await pg.wait_for_timeout(250)
      if k!='rob': print('no rob'); continue
      # wait until the robber is on a straight bit with >= 40 m left on its edge, then park the player 24 m ahead in its lane
      placed=None
      for i in range(80):
        placed=await pg.evaluate("""(()=>{const G=__G,v=G.ev&&G.ev.k==='rob'&&G.ev.v;if(!v)return 'gone';const a=v.ai,L=Math.hypot(a.B.x-a.A.x,a.B.z-a.A.z);if((1-a.t)*L<40||a.ov)return null;const e=G.edges.find(e=>(e.a===a.A.id&&e.b===a.B.id)||(e.a===a.B.id&&e.b===a.A.id));const room=e?Math.min(2.7,Math.max(0,G.laneOff(a.A,a.B)+e.w/2-1)):0;if(room<=2.3)return null;
          a.sp=0;v.speed=0;const c=G.P.car,[fx,fz]=v.fwd;c.x=v.x+fx*10;c.z=v.z+fz*10;c.h=v.h;c.vx=c.vz=0;c.speed=0;c.place();G.snapCam&&G.snapCam();
          window._r={x:v.x,z:v.z,t0:G.gt,max:0,ov:0,v};return [Math.round(v.x),Math.round(v.z),Math.round(a.sp)]})()""")
        if placed and placed!='gone': break
        await pg.wait_for_timeout(200)
      if not placed or placed=='gone': print('trial',trial,'no straight',placed); await pg.evaluate("__G.ev&&(__G.ev.t=0)"); await pg.wait_for_timeout(600); continue
      tr+=1
      for i in range(120):
        await pg.wait_for_timeout(250)
        r=await pg.evaluate("""(()=>{const G=__G,R=window._r,v=R.v;R.max=Math.max(R.max,Math.hypot(v.x-R.x,v.z-R.z));if(v.ai.ov)R.ov=1;
          const c=G.P.car,[fx,fz]=v.fwd,past=(c.x-v.x)*fx+(c.z-v.z)*fz<-6;return {gt:+(G.gt-R.t0).toFixed(1),max:Math.round(R.max),ov:R.ov,past,sp:Math.round(v.ai.sp),flee:v.flee,d:Math.round(Math.hypot(c.x-v.x,c.z-v.z))}})()""")
        if not shot and r['ov'] and r['d']<9: shot=1; await pg.screenshot(path='/tmp/robpass.png')
        if r['max']>40 or r['past']: break
        if r['gt']>8: break
      good=r['max']>40 or r['past']; ok+=good; res.append(r); print('trial',trial,'placed',placed,'->',r,'OK' if good else 'STUCK')
      await pg.evaluate("(()=>{const G=__G;if(G.ev)G.ev.t=0})()"); await pg.wait_for_timeout(600)
    print('passed',ok,'/',tr)
    print('RESULT', 'PASS' if tr>=2 and ok>=tr-(tr>=4) else 'FAIL robber stuck behind stopped car')
    print('ERRS',len(errs),errs[:3]);await b.close()
asyncio.run(main())
