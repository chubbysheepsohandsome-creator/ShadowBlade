# (v185) A fleeing robber (劫匪车 event, v.flee) stuck behind the player's stopped car on a NARROW street (passRoom 1.2-2.2 m:
# almost all of them are one-way carriageways; two-way car edges are all 2.3+ m) squeezes past half on the kerb, scraping the
# player's car aside. Before v185 the v177 overtake needed passRoom > 2.2, so it crept to 6 m and waited at 0 m/s forever
# (open item from v179) and parking across a one-way street caught it for free.
# Each trial: robber event; the robber is put on a narrow car edge (>= 35 m long, a->b = legal direction) near the player, stopped,
# and the player's car is put stopped in its lane 10 m ahead (trials 6-7: the player stands ON FOOT in its lane 10 m ahead — before
# v185 a robber also stopped 6 m in front of a pedestrian player). PASS = within 8 game-s the robber is >= 25 m from the player's car.
import asyncio,os,json
from playwright.async_api import async_playwright
PICK="""(()=>{const G=__G,v=G.ev&&G.ev.k==='rob'&&G.ev.v;if(!v)return 'gone';const c=G.P.mode==='car'?G.P.car:G.P,N=G.nodes;window._used=window._used||[];
 const cand=G.edges.filter(e=>e.car&&!e.br&&!e.wet&&(e.y||0)<.3&&N[e.a].y<.3&&N[e.b].y<.3&&!window._used.includes(e.id)&&Math.hypot(N[e.b].x-N[e.a].x,N[e.b].z-N[e.a].z)>=35&&Math.hypot(N[e.a].x-c.x,N[e.a].z-c.z)<900).filter(e=>{const room=Math.min(2.7,Math.max(0,G.laneOff(N[e.a],N[e.b])+e.w/2-1));return room>1.2&&room<=2.1});
 if(!cand.length)return 'none';const e=cand[(window._used.length*7)%cand.length];window._used.push(e.id);const a=v.ai;a.A=N[e.a];a.B=N[e.b];a.t=4/Math.hypot(N[e.b].x-N[e.a].x,N[e.b].z-N[e.a].z);a.sp=0;a.ov=0;a.os=0;a.N=a.NB=null;a.ut=0;a.uw=0;
 const L=Math.hypot(a.B.x-a.A.x,a.B.z-a.A.z);v.x=a.A.x+(a.B.x-a.A.x)*a.t;v.z=a.A.z+(a.B.z-a.A.z)*a.t;v.h=Math.atan2(a.B.x-a.A.x,a.B.z-a.A.z);v.place();
 const c2=G.P.mode==='car'?c:G.P;c2.x=v.x+Math.sin(v.h)*40;c2.z=v.z+Math.cos(v.h)*40;if(c2.place){c2.vx=c2.vz=0;c2.speed=0;c2.place()}return [e.id,Math.round(L),+(Math.min(2.7,Math.max(0,G.laneOff(a.A,a.B)+e.w/2-1))).toFixed(2)]})()"""
BLOCK="""(()=>{const G=__G,v=G.ev&&G.ev.k==='rob'&&G.ev.v;if(!v)return 'gone';const a=v.ai;a.sp=0;v.speed=0;a.uw=0;const c=G.P.mode==='car'?G.P.car:G.P,[fx,fz]=v.fwd;c.x=v.x+fx*10;c.z=v.z+fz*10;c.h=v.h;if(c.place){c.vx=c.vz=0;c.speed=0;c.place()}G.snapCam&&G.snapCam();
 window._r={x:v.x,z:v.z,t0:G.gt,v,h0:v.h,uts:a.uts||0};return [Math.round(v.x),Math.round(v.z)]})()"""
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    pg=await b.new_page(viewport={'width':844,'height':390},has_touch=True)
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto(os.environ.get('B3D','file://'+os.path.abspath('dist/index.html')));await pg.wait_for_timeout(15000)
    await pg.evaluate("document.getElementById('helpX').click(); __G.setRain(false); __G.setTime(11); __G.swapCar()")
    await pg.wait_for_timeout(1200)
    print('mode',await pg.evaluate("__G.P.mode"))
    ok=0;tr=0;shot=0
    for trial in range(8):
      if trial==6: await pg.evaluate("__G.toggleCar()"); await pg.wait_for_timeout(500); print('on foot now:',await pg.evaluate("__G.P.mode"))
      k=None
      for i in range(40):
        k=await pg.evaluate("(()=>{const G=__G;if(G.ev&&G.ev.k==='rob')return 'rob';if(G.ev){G.ev.t=0;return G.ev.k}G.setEvT(0);return null})()")
        if k=='rob': break
        await pg.wait_for_timeout(250)
      if k!='rob': print('no rob'); continue
      e=await pg.evaluate(PICK)
      if not isinstance(e,list): print('trial',trial,'pick',e); await pg.evaluate("__G.ev&&(__G.ev.t=0)"); await pg.wait_for_timeout(600); continue
      await pg.wait_for_timeout(350)
      pl=await pg.evaluate(BLOCK)
      if pl=='gone': print('trial',trial,'gone'); continue
      tr+=1;r=None
      for i in range(120):
        await pg.wait_for_timeout(250)
        r=json.loads(await pg.evaluate("""JSON.stringify((()=>{const G=__G,R=window._r,v=R.v,c=G.P.mode==='car'?G.P.car:G.P;return {gt:+(G.gt-R.t0).toFixed(1),moved:Math.round(Math.hypot(v.x-R.x,v.z-R.z)),d:Math.round(Math.hypot(c.x-v.x,c.z-v.z)),ut:(v.ai.uts||0)-R.uts,sp:Math.round(v.ai.sp),ev:!!(G.ev&&G.ev.v===v)}})())"""))
        if not shot and r['moved']>7 and r['d']<9: shot=1; await pg.screenshot(path='/tmp/robnarrow.png')
        if r['d']>=25 or r['gt']>8 or not r['ev']: break
      good=r['d']>=25; ok+=good; print('trial',trial,'edge',e,'->',r,'OK' if good else 'STUCK',flush=True)
      await pg.evaluate("(()=>{const G=__G;if(G.ev)G.ev.t=0})()"); await pg.wait_for_timeout(600)
    print('passed',ok,'/',tr)
    print('RESULT', 'PASS' if tr>=3 and ok>=tr-(tr>=5) and not errs else 'FAIL robber stuck behind stopped car on a narrow street')
    print('ERRS',len(errs),errs[:3]);await b.close()
asyncio.run(main())
