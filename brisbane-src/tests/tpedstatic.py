# Static: every footpath spot pedSpot gives on walkable edges (t step .04, both sides) must stay off other carriageways mid-block (same rule as tped). v96: ~0.36%, was 1.47%.
import asyncio,sys,os
from playwright.async_api import async_playwright
JS="""(()=>{const G=__G,W=G.W,N=G.nodes;
const inCarr=(x,z)=>{for(const e of W.edgesNear(x,z)){if(!e.car)continue;const A=N[e.a],B=N[e.b];if(A.y>.5&&B.y>.5)continue;const dx=B.x-A.x,dz=B.z-A.z;const tt=((x-A.x)*dx+(z-A.z)*dz)/(e.L*e.L);if(tt<0||tt>1)continue;const d=Math.hypot(A.x+dx*tt-x,A.z+dz*tt-z);const along=Math.min(tt,1-tt)*e.L;if(d<e.w/2-.3&&along>(A.W||e.w)/2+2&&along>6)return e}return 0};
let n=0,bad=0,be=new Set(),cc={},ex=[];const p={};
for(const e of W.edges){if(e._pb!==false||e.oob||e.c<2||e.c===9||e.c===10||e.y>=.5||N[e.a].y>=.5||N[e.b].y>=.5)continue;
 for(let t=.02;t<1;t+=.04)for(const s of [1,-1]){p.A=N[e.a];p.B=N[e.b];p.t=t;p.side=s;G.peds.pos(p);n++;const f=inCarr(p.x,p.z);if(f){if(ex.length<14&&e.c<=4){const S=[f.a,f.b].find(k=>k===e.a||k===e.b);ex.push([e.c,f.c,S!=null?+(Math.hypot(p.x-N[S].x,p.z-N[S].z)-N[S].W/2).toFixed(1):'nosh',+t.toFixed(2),+e.L.toFixed(0),+f.L.toFixed(0),+(e.w).toFixed(1)])}bad++;be.add(e);cc[e.c]=(cc[e.c]||0)+1}}}
return [n,bad,be.size,JSON.stringify(cc),JSON.stringify(ex)]})()"""
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    for u in [os.environ.get('B3D','file://'+os.path.abspath('dist/index.html'))]:
      pg=await b.new_page(viewport={'width':400,'height':300})
      await pg.goto(u);await pg.wait_for_timeout(15000)
      r=await pg.evaluate(JS);print('spots',r[0],'on carriageway',r[1],'edges',r[2],'by class',r[3]);print('examples',r[4][:300]);print('RESULT','PASS' if r[0]>300000 and r[1]<=r[0]*.005 else 'FAIL');await pg.close()
    await b.close()
asyncio.run(main())
