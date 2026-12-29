# (v192) Foot chase: at wanted 2 a player SPRINTING (7.5 m/s) along a long straight road with a cop car 22 m behind.
# Before v192 the cop crawled at gas .2 inside 14 m (tgt.speed undefined on foot) and hung back at ~14-25 m;
# now it paces the runner ~6.5 m behind. Then the player stops and must be busted within 7 s, and the cop must
# never come within 2.5 m of the player (no driving through him). FOOT=0 -> FOOTCHASE.on=0 (old behaviour, for comparison).
import asyncio,os,json,statistics
from playwright.async_api import async_playwright
PICK="""(()=>{const G=__G,N=G.nodes,E=G.edges;const P=G.P;window._usedE=window._usedE||[];
 const ok=e=>e&&e.car&&!e.br&&!e.oob&&(e.y||0)<.3&&e.w>=5;const M=new Map();for(const e of E){M.set(e.a+'_'+e.b,e);M.set(e.b+'_'+e.a,e)}
 const st=E.filter(e=>ok(e)&&!window._usedE.includes(e.id)).sort((a,b)=>Math.hypot(N[a.a].x-P.x,N[a.a].z-P.z)-Math.hypot(N[b.a].x-P.x,N[b.a].z-P.z));
 for(const e0 of st.slice(0,4000)){let pts=[N[e0.a],N[e0.b]],cur=e0.b,len=Math.hypot(N[e0.b].x-N[e0.a].x,N[e0.b].z-N[e0.a].z),h=Math.atan2(N[e0.b].x-N[e0.a].x,N[e0.b].z-N[e0.a].z),seen=new Set([e0.id]);
  while(len<150){let best=null,bn=0,bd=.25;for(const ni of N[cur].edges){const e=M.get(cur+'_'+ni);if(!ok(e)||seen.has(e.id))continue;const o=N[ni];const hh=Math.atan2(o.x-N[cur].x,o.z-N[cur].z);const dd=Math.abs(((hh-h+Math.PI*3)%(Math.PI*2))-Math.PI);if(dd<bd){bd=dd;best=e;bn=ni}}
   if(!best)break;seen.add(best.id);const o=N[bn];len+=Math.hypot(o.x-N[cur].x,o.z-N[cur].z);h=Math.atan2(o.x-N[cur].x,o.z-N[cur].z);pts.push(o);cur=bn}
  if(len>=150){window._usedE.push(...seen);window._E={p:pts.map(n=>[n.x,n.z]),L:len};return [e0.id,Math.round(len),pts.length,Math.round(pts[0].x),Math.round(pts[0].z),e0.name]}}return null})()"""
AT="""(()=>{window._at=s=>{const p=window._E.p;for(let i=1;i<p.length;i++){const dx=p[i][0]-p[i-1][0],dz=p[i][1]-p[i-1][1],l=Math.hypot(dx,dz);if(s<=l||i===p.length-1){const t=Math.min(1,s/l);return [p[i-1][0]+dx*t,p[i-1][1]+dz*t,Math.atan2(dx,dz)]}s-=l}}})()"""
PLACE="""(()=>{const G=__G,E=window._E,P=G.P;const cops=G.police.filter(v=>!v.block&&!v.broken);if(!cops.length)return 0;
 for(const v of cops.slice(1)){v.remove(G.scene);G.police.splice(G.police.indexOf(v),1)}const v=cops[0];
 const a=window._at(4),q=window._at(26);v.x=a[0];v.z=a[1];v.h=a[2];v.vx=v.vz=0;v.speed=0;v.place();
 P.x=q[0];P.z=q[1];P.h=q[2];window._cop=v;return 1})()"""
RUN="""(sp=>{const G=__G,E=window._E,P=G.P;let s=26,lt=G.gt;window._run={on:1,ds:[],min:1e9};
 const step=()=>{const W=window._run;if(!W.on)return;const t=G.gt,dt=Math.min(.1,t-lt);lt=t;if(W.go&&s<E.L-4){s+=sp*dt;const q=window._at(s);P.x=q[0];P.z=q[1];P.h=q[2]}
  const v=window._cop;if(v&&G.police.includes(v)){const d=Math.hypot(v.x-P.x,v.z-P.z);W.ds.push(d);W.min=Math.min(W.min,d);W.d=d;W.cs=v.speed}W.s=s;requestAnimationFrame(step)};requestAnimationFrame(step)})"""
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    pg=await b.new_page(viewport={'width':844,'height':390},has_touch=True)
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto(os.environ.get('B3D','file://'+os.path.abspath('dist/index.html')));await pg.wait_for_timeout(15000)
    await pg.evaluate("document.getElementById('helpX').click(); __G.setRain(false); __G.setTime(11); __G.SV.money=5000")
    if os.environ.get('FOOT')=='0': await pg.evaluate("__G.FOOTCHASE&&(__G.FOOTCHASE.on=0)")
    res=[]
    await pg.evaluate(AT)
    for trial in range(2):
      e=await pg.evaluate(PICK); print('edge',e)
      if not e: continue
      await pg.evaluate("(()=>{const G=__G,E=window._E;if(G.P.mode==='car')G.toggleCar();const q=window._at(26);G.P.x=q[0];G.P.z=q[1];for(const v of G.police.slice())v.remove(G.scene);G.police.length=0;G.wanted=0})()")
      await pg.wait_for_timeout(600)
      await pg.evaluate("window._b0=__G.SV.stats.busted; __G.addHeat(2.3)")
      ok=0
      for i in range(240):
        await pg.wait_for_timeout(250)
        if await pg.evaluate(PLACE): ok=1;break
      if not ok: print('no cop'); continue
      await pg.evaluate("__G.snapCam&&__G.snapCam()")
      await pg.evaluate(RUN+"(7.5)"); await pg.wait_for_timeout(300); await pg.evaluate("window._run.go=1;window._run.ds=[];window._run.min=1e9")
      t1=await pg.evaluate("__G.gt"); shot=0
      while True:
        await pg.wait_for_timeout(250)
        s=json.loads(await pg.evaluate("JSON.stringify({t:__G.gt,b:__G.SV.stats.busted-window._b0,s:window._run.s,L:window._E.L,d:window._run.d,w:__G.wanted})"))
        if not shot and s['t']-t1>8 and trial==0 and os.environ.get('SHOT'): shot=1; await pg.screenshot(path=os.environ['SHOT'])
        if os.environ.get('V'): print(round(s['t']-t1,1),round(s['s']),s['d'] and round(s['d'],1),flush=True)
        if s['b']>0 or s['s']>=s['L']-5 or s['t']-t1>20 or s['w']==0: break
      run=json.loads(await pg.evaluate("JSON.stringify({ds:window._run.ds,min:window._run.min})"))
      ds=run['ds'][len(run['ds'])//3:]  # after the cop got going
      med=statistics.median(ds) if ds else 1e9
      busted_run=s['b']>0
      # stop phase
      await pg.evaluate("window._run.go=0"); t2=await pg.evaluate("__G.gt"); bt=None
      if trial==0 and os.environ.get('SHOT2'): await pg.evaluate("__G.P.h+=Math.PI"); await pg.wait_for_timeout(900); await pg.screenshot(path=os.environ['SHOT2'])
      for i in range(60):
        await pg.wait_for_timeout(250)
        st=json.loads(await pg.evaluate("JSON.stringify({t:__G.gt,b:__G.SV.stats.busted-window._b0})"))
        if st['b']>0: bt=round(st['t']-t2,1);break
        if st['t']-t2>10: break
      mn=await pg.evaluate("window._run.min"); await pg.evaluate("window._run.on=0")
      r=dict(run_s=round(s['t']-t1,1),med=round(med,1),min=round(mn,1),busted_run=busted_run,bust_after_stop=bt)
      good=(not busted_run) and med<11 and mn>2.5 and bt is not None and bt<7
      res.append(good); print('trial',trial,r,'OK' if good else 'BAD',flush=True)
    print('passed',sum(res),'/',len(res))
    print('RESULT','PASS' if len(res)>=2 and sum(res)==len(res) and not errs else 'FAIL foot chase: cop hangs back / runs over / no bust')
    print('ERRS',len(errs),errs[:3]);await b.close()
asyncio.run(main())
