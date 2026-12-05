# Traffic-light poles (h5) and street-sign posts (h3) must not stand in a car lane (both are solid).
import asyncio,os,json,sys
from playwright.async_api import async_playwright
JS="""(()=>{const W=__G.W,N=__G.nodes;const by={};const ex={};
for(const s of W.solids){const w=s.x1-s.x0;if(w>.5)continue;const x=(s.x0+s.x1)/2,z=(s.z0+s.z1)/2;const k='h'+s.h;by[k]=by[k]||[0,0,0];by[k][0]++;
 let dm=1e9;for(const e of W.edgesNear(x,z)){if(!e.car)continue;const A=N[e.a],B=N[e.b];if(A.y>1.5&&B.y>1.5)continue;const dx=B.x-A.x,dz=B.z-A.z;const t=Math.max(0,Math.min(1,((x-A.x)*dx+(z-A.z)*dz)/(e.L*e.L)));dm=Math.min(dm,Math.hypot(A.x+dx*t-x,A.z+dz*t-z)-e.w/2)}
 if(dm<0)by[k][1]++;if(dm<-1){by[k][2]++;(ex[k]=ex[k]||[]).push([x|0,z|0,+dm.toFixed(1)])}}
for(const k in ex)ex[k]=ex[k].slice(0,8);
return {by,ex,lights:N.filter(n=>n.light).length,poles:__G.W.solids.filter(s=>s.h===5&&s.x1-s.x0<.5).length}})()"""
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=await b.new_page(viewport={'width':400,'height':300})
    await pg.goto(os.environ.get('B3D','file://'+os.path.abspath('dist/index.html')));await pg.wait_for_timeout(14000)
    r=await pg.evaluate(JS);print(json.dumps(r))
    bad=sum(v[2] for k,v in r['by'].items() if k in('h3','h5'))
    print('poles/sign posts >1 m into a carriageway:',bad);print('RESULT','PASS' if bad==0 and r['poles']>r['lights']*.95 else 'FAIL')
    await b.close()
asyncio.run(main())
