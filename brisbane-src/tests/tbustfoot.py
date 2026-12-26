# On foot at wanted 2: a player SPRINTING away (7 m/s along the road) must not be busted just because a cop car
# is within 9 m; a player standing still still gets busted. (Before v169 the bust check read tgt.speed, which is
# undefined on foot -> 0, so a running player counted as "stopped".) Run phase: the player sprints in a 6 m circle
# around where the cop pulls up (the cop stays within 9 m), so the old code busts in ~3 s and the new one never does.
import asyncio,os,json
from playwright.async_api import async_playwright
SPOT=(-27.4689,153.0235)
RUN="""(sp=>{const P=__G.P;const cx=P.x,cz=P.z,R=6;let a=0,lt=__G.gt;window._run={on:1,min:1e9,i:0,len:1e9};
 const step=()=>{const W=window._run;if(!W.on)return;const t=__G.gt,dt=Math.min(.2,t-lt);lt=t;if(P.mode==='foot'){a+=sp*dt/R;P.x=cx+Math.sin(a)*R;P.z=cz+Math.cos(a)*R;P.h=a+Math.PI/2}
  const ds=__G.police.filter(v=>!v.block&&!v.broken).map(v=>Math.hypot(v.x-P.x,v.z-P.z));if(ds.length)W.min=Math.min(W.min,...ds);W.i=Math.round(a*R);requestAnimationFrame(step)};requestAnimationFrame(step)})"""
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    pg=await b.new_page(viewport={'width':844,'height':390},has_touch=True)
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto(os.environ.get('B3D','file://'+os.path.abspath('dist/index.html')));await pg.wait_for_timeout(15000)
    await pg.evaluate("document.getElementById('helpX').click(); __G.setRain(false); __G.setTime(11); __G.SV.money=5000")
    res={}
    for phase,sp in (('run',7.0),('stand',0.0)):
      await pg.evaluate(f"""(()=>{{const W=__G.W;const q=W.LL({SPOT[0]},{SPOT[1]});const n=W.nearestNode(q.x,q.z);if(__G.P.mode==='foot')__G.toggleCar();__G.respawnCar(n.x,n.z,0,n.y);const c=__G.P.car;c.vx=c.vz=0;c.speed=0;__G.snapCam&&__G.snapCam();for(const v of __G.police.slice())v.remove(__G.scene);__G.police.length=0;}})()""")
      await pg.wait_for_timeout(800); await pg.evaluate("__G.toggleCar()"); await pg.wait_for_timeout(500)
      await pg.evaluate("window._b0=__G.SV.stats.busted; __G.addHeat(2.3)")
      # wait (standing) until a cop is within 30 m, then start the phase
      t0=await pg.evaluate("__G.gt");ok=False
      for i in range(240):
        await pg.wait_for_timeout(500)
        d=await pg.evaluate("(()=>{const P=__G.P;const d=__G.police.filter(v=>!v.block&&!v.broken).map(v=>Math.hypot(v.x-P.x,v.z-P.z));return d.length?Math.min(...d):1e9})()")
        b0=await pg.evaluate("__G.SV.stats.busted-window._b0")
        if b0>0 or d<30: ok=True;break
      if b0>0: res[phase]=('BUSTED_BEFORE_START',0,0);print(phase,'busted while waiting for cops');continue
      if not ok: res[phase]=('NOCOP',0,0);print(phase,'no cop arrived');continue
      if sp>0: await pg.evaluate(RUN+f"({sp})")
      t1=await pg.evaluate("__G.gt");r=None
      for i in range(600):
        await pg.wait_for_timeout(500)
        s=json.loads(await pg.evaluate("JSON.stringify({t:__G.gt,b:__G.SV.stats.busted-window._b0,w:__G.wanted,mode:__G.P.mode,run:window._run?{i:window._run.i,len:window._run.len,min:Math.round(window._run.min)}:null})"))
        if s['b']>0: r=('BUSTED',round(s['t']-t1,1),s);break
        if s['w']==0: r=('LOST',round(s['t']-t1,1),s);break
        if s['t']-t1>30: r=('FREE',round(s['t']-t1,1),s);break
      await pg.evaluate("window._run&&(window._run.on=0)")
      res[phase]=r;print(phase,r,flush=True)
    await pg.screenshot(path='/tmp/tbustfoot.png')
    run_ok=res['run'][0] in ('FREE','LOST') and res['run'][2]['run']['min']<12
    stand_ok=res['stand'][0]=='BUSTED' or res['stand'][0]=='BUSTED_BEFORE_START'
    print('run_ok',run_ok,'stand_ok',stand_ok)
    print('ERR',errs[:3]);print('RESULT','PASS' if run_ok and stand_ok and not errs else 'FAIL');await b.close()
asyncio.run(main())
