# (v216) Officers on foot shoot at 3 stars+. Same setup as tcopfoot (cop car pinned 20 m away on a straight road) but with 3 stars.
# Trial 0: the player stands -> an officer comes out, fires at least once on the way in (tracer, o.shots) and still busts within 14 s.
# Trial 1: the player sprints once he is out -> he fires at least once and the runner is still not busted for 12 s.
# P.hp is held >= 50 so the player is never WASTED mid-test. OFFSHOOT=0 -> __G.OFFSHOOT.on=0 (old: officers never shoot).
import asyncio,os,json
from playwright.async_api import async_playwright
PICK="""(()=>{const G=__G,N=G.nodes,E=G.edges;const P=G.P;window._usedE=window._usedE||[];
 const ok=e=>e&&e.car&&!e.br&&!e.oob&&(e.y||0)<.3&&e.w>=5;const M=new Map();for(const e of E){M.set(e.a+'_'+e.b,e);M.set(e.b+'_'+e.a,e)}
 const st=E.filter(e=>ok(e)&&!window._usedE.includes(e.id)).sort((a,b)=>Math.hypot(N[a.a].x-P.x,N[a.a].z-P.z)-Math.hypot(N[b.a].x-P.x,N[b.a].z-P.z));
 for(const e0 of st.slice(0,4000)){let pts=[N[e0.a],N[e0.b]],cur=e0.b,len=Math.hypot(N[e0.b].x-N[e0.a].x,N[e0.b].z-N[e0.a].z),h=Math.atan2(N[e0.b].x-N[e0.a].x,N[e0.b].z-N[e0.a].z),seen=new Set([e0.id]);
  while(len<150){let best=null,bn=0,bd=.25;for(const ni of N[cur].edges){const e=M.get(cur+'_'+ni);if(!ok(e)||seen.has(e.id))continue;const o=N[ni];const hh=Math.atan2(o.x-N[cur].x,o.z-N[cur].z);const dd=Math.abs(((hh-h+Math.PI*3)%(Math.PI*2))-Math.PI);if(dd<bd){bd=dd;best=e;bn=ni}}
   if(!best)break;seen.add(best.id);const o=N[bn];len+=Math.hypot(o.x-N[cur].x,o.z-N[cur].z);h=Math.atan2(o.x-N[cur].x,o.z-N[cur].z);pts.push(o);cur=bn}
  if(len>=150){window._usedE.push(...seen);window._E={p:pts.map(n=>[n.x,n.z]),L:len};return [e0.id,Math.round(len),pts.length,Math.round(pts[0].x),Math.round(pts[0].z),e0.name]}}return null})()"""
AT="""(()=>{window._at=s=>{const p=window._E.p;for(let i=1;i<p.length;i++){const dx=p[i][0]-p[i-1][0],dz=p[i][1]-p[i-1][1],l=Math.hypot(dx,dz);if(s<=l||i===p.length-1){const t=Math.min(1,s/l);return [p[i-1][0]+dx*t,p[i-1][1]+dz*t,Math.atan2(dx,dz)]}s-=l}}})()"""
PLACE="""(()=>{const G=__G,P=G.P;const cops=G.police.filter(v=>!v.block&&!v.broken);if(!cops.length)return 0;
 for(const v of cops.slice(1)){v.remove(G.scene);G.police.splice(G.police.indexOf(v),1)}const v=cops[0];
 const a=window._at(4),q=window._at(24);v.x=a[0];v.z=a[1];v.h=a[2];v.vx=v.vz=0;v.speed=0;v.place();
 P.x=q[0];P.z=q[1];P.h=q[2];window._cop=v;window._pin=a;return 1})()"""
RUN="""(()=>{const G=__G,E=window._E,P=G.P;let s=24,lt=G.gt;window._run={on:1,bad:0,omin:1e9,seen:0,shots:0,hits:0};
 const step=()=>{const W=window._run;if(!W.on)return;const t=G.gt,dt=Math.min(.1,t-lt);lt=t;const v=window._cop,a=window._pin;
  if(v&&a){v.x=a[0];v.z=a[1];v.h=a[2];v.vx=v.vz=0;v.speed=0;v.place()}
  if(W.go&&s<E.L-4){s+=7.5*dt;const q=window._at(s);P.x=q[0];P.z=q[1];P.h=q[2]}
  for(const o of G.officers){W.seen=1;if(G.W.inBuilding(o.x,o.z)||G.W.inRiver(o.x,o.z))W.bad++;if(o.st==='run')W.omin=Math.min(W.omin,Math.hypot(o.x-P.x,o.z-P.z))}
  P.hp=Math.max(P.hp,50);W.shots=Math.max(W.shots,G.officers.reduce((a,o)=>a+(o.shots||0),0));W.hits=Math.max(W.hits,G.officers.reduce((a,o)=>a+(o.hits||0),0));W.n=G.officers.length;W.s=s;requestAnimationFrame(step)};requestAnimationFrame(step)})()"""
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    pg=await b.new_page(viewport={'width':844,'height':390},has_touch=True)
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto(os.environ.get('B3D','file://'+os.path.abspath('dist/index.html')));await pg.wait_for_timeout(15000)
    await pg.evaluate("document.getElementById('helpX').click(); __G.setRain(false); __G.setTime(11); __G.SV.money=5000")
    if os.environ.get('OFFSHOOT')=='0': await pg.evaluate("__G.OFFSHOOT&&(__G.OFFSHOOT.on=0)")
    await pg.evaluate(AT); res=[]
    for trial in range(2):
      e=None
      for k in range(6):
        e=await pg.evaluate(PICK)
        if e: break
      print('edge',e)
      if not e: res.append(False); continue
      await pg.evaluate("(()=>{const G=__G;if(G.P.mode==='car')G.toggleCar();const q=window._at(24);G.P.x=q[0];G.P.z=q[1];for(const v of G.police.slice())v.remove(G.scene);G.police.length=0})()")
      await pg.wait_for_timeout(1500)
      await pg.evaluate("window._b0=__G.SV.stats.busted; __G.addHeat(3.3)")
      ok=0
      for i in range(240):
        await pg.wait_for_timeout(250)
        if await pg.evaluate(PLACE): ok=1;break
      if not ok: print('no cop'); res.append(False); continue
      await pg.evaluate("__G.snapCam&&__G.snapCam()"); await pg.evaluate(RUN)
      t1=await pg.evaluate("__G.gt"); tout=None; tb=None; shot=0
      while True:
        await pg.wait_for_timeout(250)
        s=json.loads(await pg.evaluate("JSON.stringify({t:__G.gt,b:__G.SV.stats.busted-window._b0,n:window._run.n,w:__G.wanted})"))
        el=s['t']-t1
        if s['n'] and tout is None:
          tout=round(el,1)
          if trial==1: await pg.evaluate("window._run.go=1"); t1g=s['t']
        if trial==0 and tout is not None and not shot and el-tout>2.5 and os.environ.get('SHOT'): shot=1; await pg.screenshot(path=os.environ['SHOT'])
        if s['b']>0: tb=round(el,1); break
        if trial==0 and el>16: break
        if trial==1 and ((tout is not None and s['t']-t1g>12) or (tout is None and el>10)): break
      tback=None
      if trial==0 and tb is not None:
        t2=await pg.evaluate("__G.gt")
        for i in range(120):
          await pg.wait_for_timeout(250)
          st=json.loads(await pg.evaluate("JSON.stringify({t:__G.gt,n:__G.officers.length})"))
          if st['n']==0: tback=round(st['t']-t2,1); break
          if st['t']-t2>25: break
      run=json.loads(await pg.evaluate("JSON.stringify(window._run)")); await pg.evaluate("window._run.on=0")
      if trial==0: good=tout is not None and tb is not None and tb<14 and run['shots']>=1 and run['bad']==0
      else: good=tout is not None and tb is None and run['shots']>=1 and run['bad']==0
      r=dict(shots=run['shots'],hits=run['hits'],w=s['w'],officer_out=tout,busted=tb,back=tback,omin=round(run['omin'],1),bad=run['bad'])
      res.append(good); print('trial',trial,r,'OK' if good else 'BAD',flush=True)
      await pg.evaluate("(()=>{const G=__G;for(const v of G.police.slice())v.remove(G.scene);G.police.length=0})()"); await pg.wait_for_timeout(3000)
    print('passed',sum(res),'/',len(res))
    print('RESULT','PASS' if len(res)==2 and all(res) and not errs else 'FAIL officers at 3 stars: no shot / no bust / runner caught')
    print('ERRS',len(errs),errs[:3]);await b.close()
asyncio.run(main())
