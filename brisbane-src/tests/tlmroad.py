# Landmark drop points sit on a drivable road: a cab stopped at EITHER kerb beside a landmark must be inside the
# 12 m taxi drop / errand radius. Before the fix, 南岸人造海滩 (12.6 m off the road centreline) and 故事桥 (8.6 m off
# the deck) only counted from the near lane, and ttaxicar flaked whenever its random destination was Story Bridge.
# Part 1: geometry for every landmark (both kerbs). Part 2: real fares to those two landmarks, stopped at the far kerb.
import asyncio,os,json
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    pg=await b.new_page(viewport={'width':844,'height':390},has_touch=True)
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto(os.environ.get('B3D','file://'+os.path.abspath('dist/index.html')));await pg.wait_for_timeout(15000)
    await pg.evaluate("document.getElementById('helpX').click(); __G.setRain(false); __G.setTime(11); __G.SV.money=1000; 0")
    # kerb points: nearest car edge, both sides at w/2-1.2 from the centreline; returns [name, worst kerb distance]
    geo=await pg.evaluate("""(()=>{const G=__G,N=G.nodes;window.__kerb={};return G.LANDMARKS.map(l=>{let bd=1e9,be=null,bx=0,bz=0;
      for(const e of G.edges){if(!e.car)continue;const A=N[e.a],B=N[e.b],dx=B.x-A.x,dz=B.z-A.z,t=Math.max(0,Math.min(1,((l.x-A.x)*dx+(l.z-A.z)*dz)/(dx*dx+dz*dz||1))),x=A.x+dx*t,z=A.z+dz*t,d=Math.hypot(x-l.x,z-l.z);if(d<bd){bd=d;be=e;bx=x;bz=z}}
      const A=N[be.a],B=N[be.b],L=Math.hypot(B.x-A.x,B.z-A.z)||1,nx=-(B.z-A.z)/L,nz=(B.x-A.x)/L,o=Math.max(0,be.w/2-1.2),h=Math.atan2(B.x-A.x,B.z-A.z);
      const k=[[bx+nx*o,bz+nz*o],[bx-nx*o,bz-nz*o]].map(([x,z])=>[x,z,Math.hypot(x-l.x,z-l.z)]).sort((a,b)=>b[2]-a[2]);window.__kerb[l.n]=[k[0][0],k[0][1],h];
      return [l.n,+bd.toFixed(1),+k[0][2].toFixed(1)]})})()""")
    for g in geo: print('geo',g)
    geo_ok=all(g[2]<11 for g in geo)
    async def st(): return json.loads(await pg.evaluate("JSON.stringify({st:__G.mission&&__G.mission.stage,n:__G.mission&&__G.mission.n,money:__G.SV.money})"))
    place="(([x,z,h])=>{const c=__G.P.car;c.x=x;c.z=z;c.vx=c.vz=0;c.speed=0;if(h!=null)c.h=h;c.place&&c.place()})"
    await pg.evaluate("__G.startJob(__G.JOBS.find(j=>j.id==='taxi')); __G.mission.total=99; 0")
    fares=[]
    for name in ['故事桥 Story Bridge','南岸人造海滩']:
      await pg.evaluate(place+"([__G.mission.px,__G.mission.pz])")
      for i in range(24):
        await pg.wait_for_timeout(500)
        if (await st())['st']=='drop': break
      s0=await st()
      # force this fare's destination (same fields the pickup code sets) and stop the cab at the far kerb
      await pg.evaluate("(n=>{const G=__G,m=G.mission,l=G.LANDMARKS.find(l=>l.n===n);m.dest=l;G.setGoal(l.x,l.z,l.n);0})",name)
      await pg.evaluate(place+"(window.__kerb[%s])"%json.dumps(name))
      s=s0
      for i in range(24):
        await pg.wait_for_timeout(500); s=await st()
        if s['n']>s0['n']: break
      d=await pg.evaluate("(n=>{const c=__G.P.car,l=__G.LANDMARKS.find(l=>l.n===n);return [Math.round(Math.hypot(c.x-l.x,c.z-l.z)*10)/10,+c.y.toFixed(1)]})",name)
      ok=s0['st']=='drop' and s['n']==s0['n']+1 and s['money']>s0['money']
      print('fare',name,'far kerb dist/y',d,'paid',s['money']-s0['money'],'OK' if ok else 'NO')
      fares.append(ok)
      await pg.screenshot(path='/tmp/tlmroad_%d.png'%len(fares))
    ok=geo_ok and all(fares) and not errs
    print('ERR',errs[:3]); print('RESULT','PASS' if ok else 'FAIL'); await b.close()
asyncio.run(main())
