# Whole-map scan: every small solid (props, trees, lamps, poles) vs ground-level car carriageways, river and buildings.
import asyncio,os,json,sys
from playwright.async_api import async_playwright
JS="""(()=>{const W=__G.W,N=__G.nodes;const by={};const ex={};
for(const s of W.solids){const w=s.x1-s.x0,d=s.z1-s.z0;if(w>2.2||s.tag)continue;const x=(s.x0+s.x1)/2,z=(s.z0+s.z1)/2;const k='h'+s.h+'w'+w.toFixed(1);by[k]=by[k]||{n:0,road:0,deep:0,river:0,bld:0};const B0=by[k];B0.n++;
 let dm=1e9;for(const e of W.edgesNear(x,z)){if(!e.car)continue;const A=N[e.a],B=N[e.b];if(A.y>1.5&&B.y>1.5)continue;const dx=B.x-A.x,dz=B.z-A.z;const t=Math.max(0,Math.min(1,((x-A.x)*dx+(z-A.z)*dz)/(e.L*e.L)));dm=Math.min(dm,Math.hypot(A.x+dx*t-x,A.z+dz*t-z)-e.w/2)}
 const r=w/2;if(dm<r)B0.road++;if(dm<-.5){B0.deep++;(ex[k]=ex[k]||[]).push([x|0,z|0,+dm.toFixed(1)])}
 if(W.inRiver(x,z)){B0.river++;(ex[k+'R']=ex[k+'R']||[]).push([x|0,z|0])}
 if(W.inBuilding(x,z)){B0.bld++;(ex[k+'B']=ex[k+'B']||[]).push([x|0,z|0])}}
for(const k in ex){ex[k].sort((a,b)=>(a[2]||0)-(b[2]||0));ex[k]=ex[k].slice(0,8)}
return {by,ex}})()"""
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=await b.new_page(viewport={'width':400,'height':300})
    await pg.goto(os.environ.get('B3D','file://'+os.path.abspath('dist/index.html')));await pg.wait_for_timeout(14000)
    r=await pg.evaluate(JS)
    for k,v in sorted(r['by'].items()):print(k,v)
    for k,v in r['ex'].items():print(k,v)
    bad=sum(v['deep'] for v in r['by'].values())
    print('small solids >0.5 m into a carriageway:',bad);print('RESULT','PASS' if bad==0 else 'FAIL')
    await b.close()
asyncio.run(main())
