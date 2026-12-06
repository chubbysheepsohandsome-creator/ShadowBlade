# Walking pedestrians must stay off car carriageways mid-block (8 spots x 6 samples). Junction zones are ignored (crossings).
import asyncio,os,json
from playwright.async_api import async_playwright
JS="""(()=>{const G=__G,W=G.W,N=G.nodes;const o={walk:0,onRoad:0,ex:[]};
const inCarr=(x,z)=>{let best=null;for(const e of W.edgesNear(x,z)){if(!e.car)continue;const A=N[e.a],B=N[e.b];if(A.y>.5&&B.y>.5)continue;const dx=B.x-A.x,dz=B.z-A.z;const tt=((x-A.x)*dx+(z-A.z)*dz)/(e.L*e.L);if(tt<0||tt>1)continue;const d=Math.hypot(A.x+dx*tt-x,A.z+dz*tt-z);const along=Math.min(tt,1-tt)*e.L;if(d<e.w/2-.3&&along>(A.W||e.w)/2+2&&along>6)best=[e.c,+(e.w/2-d).toFixed(1),e.name||''];}return best};
for(const p of G.peds.list){if(p.st!=='walk')continue;o.walk++;const r=inCarr(p.x,p.z);if(r){o.onRoad++;{const pe=__G.W.edgeOf(p.A.id,p.B.id);o.ex.push([p.x|0,p.z|0,...r,'ped',pe.c,+p.t.toFixed(2),+pe.L.toFixed(0),p.side])}}}o.pe=__G.peds.list.length;return o})()"""
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=await b.new_page(viewport={'width':400,'height':300})
    await pg.goto(os.environ.get('B3D','file://'+os.path.abspath('dist/index.html')));await pg.wait_for_timeout(14000)
    await pg.evaluate("document.getElementById('helpX').click()")
    W=0;R=0;ex=[]
    spots=[(-27.4698,153.0251),(-27.4640,153.0350),(-27.4770,153.0200),(-27.4580,153.0345),(-27.4850,153.0370),(-27.4700,153.0050),(-27.4815,153.0102),(-27.4690,153.0490)]
    for la,lo in spots:
      await pg.evaluate(f"(()=>{{const c=__G.P.car;const p=__G.W.LL({la},{lo});const n=__G.W.nearestNode(p.x,p.z);c.x=n.x;c.z=n.z;c.y=n.y;c.vx=c.vz=0}})()")
      for k in range(6):
        await pg.wait_for_timeout(1500)
        r=await pg.evaluate(JS);W+=r['walk'];R+=r['onRoad'];ex+=r['ex']
    print('walk samples',W,'on carriageway',R)
    ok=W>500 and R<=W*.01
    seen=set()
    for e in ex:
      k=(e[0]//20,e[1]//20)
      if k in seen:continue
      seen.add(k);print(e)
    print('RESULT','PASS' if ok else 'FAIL')
    await b.close()
asyncio.run(main())
