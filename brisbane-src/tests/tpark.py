# Kerbside parked cars must leave the traffic lanes clear (traffic AI does not see parked cars). v64.
import asyncio,json,os
from playwright.async_api import async_playwright
JS="""()=>{const G=__G,W=G.W,N=G.nodes;const res=[];for(const v of G.parked){let best=null;for(const e of W.edgesNear(v.x,v.z)){if(!e.car)continue;const A=N[e.a],B=N[e.b];const dx=B.x-A.x,dz=B.z-A.z,L=Math.hypot(dx,dz);const t=((v.x-A.x)*dx+(v.z-A.z)*dz)/(L*L);if(t<0||t>1)continue;const ux=dx/L,uz=dz/L;const off=(v.x-A.x)*uz-(v.z-A.z)*ux; // + = left of A->B per lanePos
 const lf=e.ow?[G.laneOff(A,B)]:[G.laneOff(A,B),-G.laneOff(B,A)];const gap=Math.min(...lf.map(o=>Math.abs(o-off)));if(!best||gap<best.gap)best={gap:+gap.toFixed(2),w:e.w,c:e.c,ow:!!e.ow,off:+off.toFixed(2),lanes:lf.map(o=>+o.toFixed(2)),name:e.name}}res.push([v.x|0,v.z|0,best])}return res}"""
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=await b.new_page(viewport={'width':480,'height':240})
    await pg.goto(os.environ.get('B3D','file://'+os.path.abspath('dist/index.html')));await pg.wait_for_timeout(14000)
    await pg.evaluate("document.getElementById('helpX').click()")
    r=await pg.evaluate(JS)
    bad=[x for x in r if x[2] and x[2]['gap']<2.0]
    print('parked',len(r),'in a traffic lane (gap < 2 m)',len(bad))
    for x in bad[:8]:print(x)
    print('RESULT','PASS' if len(r)>=25 and not bad else 'FAIL')
    await b.close()
asyncio.run(main())
