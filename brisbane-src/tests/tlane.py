# Scan every car edge, both directions: how many traffic lane samples (centre and +-0.9 m car half-width) fall inside a building footprint.
import asyncio,os
from playwright.async_api import async_playwright
SCAN="""(()=>{const G=__G,W=G.W,N=G.nodes;let edges=0,bad=0,samples=0,badS=0;const worst=[];
 const off=(A,B)=>{const e=W.edgeOf(A.id,B.id);if(!e)return 2;if(window.__G.laneOff)return __G.laneOff(A,B);if(e.ow){const l=Math.round(e.w/3.4);return l<=1?0:e.w/2-1.8}return Math.max(1.4,Math.min(e.w/2-1.8,5))};
 for(const e of G.edges){if(!e.car)continue;edges++;const dirs=e.ow?[[N[e.a],N[e.b]]]:[[N[e.a],N[e.b]],[N[e.b],N[e.a]]];
  for(const [A,B] of dirs){if(A.y>1&&B.y>1)continue;const o=off(A,B);const dx=B.x-A.x,dz=B.z-A.z,L=Math.hypot(dx,dz);if(L<1)continue;const ux=dx/L,uz=dz/L;let nb=0,n=0;
   for(let s=Math.min(6,L/2);s<=L-Math.min(6,L/2);s+=3){n++;let hit=false;for(const w of [-.9,0,.9]){const x=A.x+ux*s+uz*(o+w),z=A.z+uz*s-ux*(o+w);if(W.inBuilding(x,z))hit=true}if(hit)nb++}
   samples+=n;badS+=nb;if(nb){bad++;worst.push([nb,e.c,+e.w.toFixed(1),e.ow?1:0,+o.toFixed(1),e.name||'',A.x|0,A.z|0])}}}
 worst.sort((a,b)=>b[0]-a[0]);return {edges,bad,samples,badS,worst:worst.slice(0,25)}})()"""
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=await b.new_page(viewport={'width':640,'height':300})
    await pg.goto(os.environ.get('B3D','file://'+os.path.abspath('dist/index.html')));await pg.wait_for_timeout(14000)
    r=await pg.evaluate(SCAN)
    print('car dirs w/ lane in building',r['bad'],'of edges',r['edges'],'samples',r['badS'],'/',r['samples'])
    for w in r['worst']:print(w)
    await b.close()
asyncio.run(main())
