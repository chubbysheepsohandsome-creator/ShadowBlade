# Stopped player car at wanted 2 (no input, speed NOT zeroed by the test): cops arrive and nudge it.
# Expect: busted within 60 game s and wanted never rises above 2 (cops ramming a parked car must not add stars).
import asyncio,os,json
from playwright.async_api import async_playwright
SPOTS=[(-27.4689,153.0235),(-27.4810,153.0330)]
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    pg=await b.new_page(viewport={'width':844,'height':390},has_touch=True)
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto(os.environ.get('B3D','file://'+os.path.abspath('dist/index.html')));await pg.wait_for_timeout(15000)
    await pg.evaluate("document.getElementById('helpX').click(); __G.setRain(false); __G.setTime(11)")
    ok=True;retry=False
    for (la,lo,att) in [(a,o,k) for (a,o) in SPOTS for k in (0,1)]:
      if att==1 and not retry: continue
      retry=False
      await pg.evaluate(f"""(()=>{{const W=__G.W;const q=W.LL({la},{lo});const n=W.nearestNode(q.x,q.z);__G.respawnCar(n.x,n.z,0,n.y);__G.snapCam&&__G.snapCam();for(const v of __G.police.slice()){{v.remove(__G.scene)}}__G.police.length=0;window._b0=__G.SV.stats.busted;}})()""")
      await pg.wait_for_timeout(1500)
      await pg.evaluate("__G.addHeat(2.3)")
      t0=await pg.evaluate("__G.gt");res=None;maxw=0;trail=[]
      for i in range(400):
        await pg.wait_for_timeout(1000)
        r=json.loads(await pg.evaluate("""JSON.stringify((()=>{const c=__G.P.car;const d=__G.police.filter(v=>!v.block).map(v=>Math.hypot(v.x-c.x,v.z-c.z));return {t:__G.gt,b:__G.SV.stats.busted-window._b0,w:__G.wanted,d:d.length?Math.min(...d):-1,sp:Math.abs(c.speed),v:Math.hypot(c.vx,c.vz)}})())"""))
        trail.append((round(r['t']-t0),r['w'],round(r['d']),round(r['sp'],1),round(r['v'],1)))
        if r['b']>0: res=('BUSTED',round(r['t']-t0,1));break
        maxw=max(maxw,r['w'])
        if r['w']==0: res=('LOST',round(r['t']-t0,1));break
        if r['t']-t0>90: res=('TIMEOUT',90);break
      good=res[0]=='BUSTED' and res[1]<=60 and maxw<=2
      # Inconclusive: stars decayed before any cop got within 25 m (cops spawned far away on a slow frame), so
      # nothing pushed the car. Retry that spot once (flake 2026-12-20 05:20); a star rise still fails at once.
      near=[t[2] for t in trail if t[2]>=0]
      if not good and att==0 and res[0]=='LOST' and maxw<=2 and (not near or min(near)>25):
        print('spot',la,lo,res,'no cop within 25 m (min',min(near) if near else None,') -> retry',flush=True);retry=True
        await pg.evaluate("__G.SV.money=5000");continue
      ok=ok and good
      print('spot',la,lo,res,'maxwanted',maxw,'trail',trail[::4],'PASS' if good else 'FAIL',flush=True)
      await pg.evaluate("__G.SV.money=5000")
    print('ERR',errs[:3]);print('RESULT','PASS' if ok and not errs else 'FAIL');await b.close()
asyncio.run(main())
