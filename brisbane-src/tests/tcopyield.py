# (v209) Traffic vs officers on foot. A running officer is pinned in the lane 28 m ahead of a moving traffic car.
# The car must slow down and stop short of him (no car passes through a standing officer); when it later squeezes past
# (after the 4 s pedestrian wait) he side-steps or gets knocked down instead of being driven through.
# PASS per trial: car speed drops below 1.5 m/s while he is still >3 m ahead, and the car centre never comes within 2.2 m of
# him while he is standing (st 'run'). OFF=0 -> OFFICER.yield=0 (old behaviour: the car drives straight through, FAIL).
import asyncio,os,json
from playwright.async_api import async_playwright
SETUP="""(()=>{const G=__G,P=G.P;const cop=G.police.find(v=>!v.block&&!v.broken&&!v.cop.off);if(!cop)return null;
 for(const v of G.police.slice())if(v!==cop){v.remove(G.scene);G.police.splice(G.police.indexOf(v),1)}
 const used=window._used=window._used||[];
 const ok=G.traffic.cars.filter(c=>{const a=c.ai;if(!a||c.knock>0||c.flee||used.includes(c))return false;const L=Math.hypot(a.B.x-a.A.x,a.B.z-a.A.z);
  if((1-a.t)*L<45||c.speed<5)return false;const [fx,fz]=c.fwd;const ox=c.x+fx*28,oz=c.z+fz*28;if(G.W.inBuilding(ox,oz)||G.W.inRiver(ox,oz))return false;
  if(G.traffic.cars.some(o=>o!==c&&Math.hypot(o.x-ox,o.z-oz)<25))return false;if(G.police.some(o=>Math.hypot(o.x-ox,o.z-oz)<25))return false;return true})
  .sort((a,b)=>Math.hypot(a.x-P.x,a.z-P.z)-Math.hypot(b.x-P.x,b.z-P.z));
 const c=ok[0];if(!c)return null;used.push(c);const [fx,fz]=c.fwd;const ox=c.x+fx*28,oz=c.z+fz*28;
 cop.x=ox-fz*14;cop.z=oz+fx*14;cop.vx=cop.vz=cop.speed=0;cop.place();
 P.x=ox+fz*22;P.z=oz-fx*22;
 G.spawnOfficer(cop);const o=cop.cop.off;if(!o)return 'nooff';o.x=ox;o.z=oz;window._T={c,o,ox,oz,on:1,minRun:1e9,slow:0,dodge:0,down:0,maxSp:0,samples:0};
 const step=()=>{const T=window._T;if(!T.on)return;const o=T.o,c=T.c;if(o.st==='run'&&!T.dodge&&!T.down){o.x=T.ox;o.z=T.oz;G.P.x=T.ox+c.fwd[1]*22;G.P.z=T.oz-c.fwd[0]*22}
  if(o.st==='dodge')T.dodge=1;if(o.st==='down')T.down=1;const dx=o.x-c.x,dz=o.z-c.z,d=Math.hypot(dx,dz),ah=dx*c.fwd[0]+dz*c.fwd[1];
  if(o.st==='run'&&!T.dodge&&!T.down)T.minRun=Math.min(T.minRun,d);if(c.speed<1.5&&ah>3&&!T.dodge)T.slow=1;T.maxSp=Math.max(T.maxSp,c.speed);T.samples++;T.n=G.officers.length;requestAnimationFrame(step)};
 requestAnimationFrame(step);return [Math.round(c.x),Math.round(c.z),c.type||'',Math.round(c.speed*10)/10]})()"""
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    pg=await b.new_page(viewport={'width':844,'height':390},has_touch=True)
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto(os.environ.get('B3D','file://'+os.path.abspath('dist/index.html')));await pg.wait_for_timeout(15000)
    await pg.evaluate("document.getElementById('helpX').click(); __G.setRain(false); __G.setTime(11); __G.SV.money=5000")
    if os.environ.get('OFF')=='0': await pg.evaluate("__G.OFFICER.yield=0")
    res=[]
    for trial in range(3):
      await pg.evaluate("(()=>{const G=__G;if(G.P.mode==='car')G.toggleCar();for(const v of G.police.slice())v.remove(G.scene);G.police.length=0})()")
      await pg.wait_for_timeout(1000); await pg.evaluate("__G.addHeat(2.3)")
      info=None
      for i in range(160):
        await pg.wait_for_timeout(250)
        info=await pg.evaluate(SETUP)
        if info and info!='nooff': break
      print('trial',trial,'car',info,flush=True)
      if not info or info=='nooff': res.append(False); continue
      await pg.evaluate("__G.snapCam&&__G.snapCam()")
      t0=await pg.evaluate("__G.gt")
      shot=os.environ.get('SHOT')
      while True:
        await pg.wait_for_timeout(250)
        el=await pg.evaluate("__G.gt")-t0
        if shot and trial==0 and 2.6<el<3.0:
          await pg.evaluate("(()=>{const T=window._T,G=__G,c=G.camera;c.position.set(T.ox-T.c.fwd[1]*9-T.c.fwd[0]*6,4,T.oz+T.c.fwd[0]*9-T.c.fwd[1]*6);c.lookAt((T.ox+T.c.x)/2,1,(T.oz+T.c.z)/2);G.renderer.render(G.scene,c)})()")
          await pg.screenshot(path=shot); shot=None
        if el>9: break
      T=json.loads(await pg.evaluate("(()=>{const T=window._T;T.on=0;return JSON.stringify({minRun:Math.round(T.minRun*10)/10,slow:T.slow,dodge:T.dodge,down:T.down,maxSp:Math.round(T.maxSp),n:T.n,samples:T.samples})})()"))
      good=T['slow']==1 and T['minRun']>=2.2
      res.append(good); print('trial',trial,T,'OK' if good else 'BAD',flush=True)
      await pg.evaluate("__G.SV.wanted=0"); await pg.wait_for_timeout(500)
    print('passed',sum(res),'/',len(res))
    print('RESULT','PASS' if sum(res)>=2 and not errs else 'FAIL traffic drives through officers on foot')
    print('ERRS',len(errs),errs[:3]);await b.close()
asyncio.run(main())
