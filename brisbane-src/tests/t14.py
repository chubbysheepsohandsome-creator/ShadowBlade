import asyncio,json
from playwright.async_api import async_playwright
CHECK="""(()=>{const G=__G,W=G.W,out={bad:[]};const P=G.P.mode==='car'?G.P.car:G.P;const fx=Math.sin(P.h),fz=Math.cos(P.h);
 window.__prev=window.__prev||new Map();let pops=0;
 for(const v of G.traffic.cars){const a=v.ai;const ly=a.A.y+(a.B.y-a.A.y)*Math.max(0,Math.min(1,a.t));if(Math.abs(v.y-ly)>.6&&!v.knock)out.bad.push(['carY',v.x|0,v.z|0,v.y.toFixed(1),ly.toFixed(1)]);if(v.y<1&&W.inBuilding(v.x,v.z))out.bad.push(['carInBld',v.x|0,v.z|0]);if(v.y<.5&&W.inRiver(v.x,v.z))out.bad.push(['carInRiver',v.x|0,v.z|0]);
  const p=__prev.get(v);if(p&&Math.hypot(p[0]-v.x,p[1]-v.z)>40){const dx=v.x-P.x,dz=v.z-P.z,d=Math.hypot(dx,dz);if(d<330&&(dx*fx+dz*fz)/d>-.2)pops++}__prev.set(v,[v.x,v.z])}
 for(const p of G.peds.list){if(p.st!=='walk')continue;if(W.inBuilding(p.x,p.z))out.bad.push(['pedInBld',p.x|0,p.z|0]);const q=__prev.get(p);if(q&&Math.hypot(q[0]-p.x,q[1]-p.z)>40){const dx=p.x-P.x,dz=p.z-P.z,d=Math.hypot(dx,dz);if(d<220&&(dx*fx+dz*fz)/d>-.2)pops++}__prev.set(p,[p.x,p.z])}
 for(const v of G.parked)if(W.inBuilding(v.x,v.z))out.bad.push(['parkedInBld',v.x|0,v.z|0]);
 const c=G.P.car;out.player=[c.x|0,c.z|0,+c.y.toFixed(2)];out.pops=pops;out.skipped=W.SKIPPED;return out})()"""
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=await b.new_page(viewport={'width':640,'height':300})
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto(''+__import__('os').environ.get('B3D','file://'+__import__('os').path.abspath('dist/index.html'))+'');await pg.wait_for_timeout(14000)
    await pg.evaluate("document.getElementById('helpX').click()")
    tot={};pops=0
    spots=[(-27.4698,153.0251),(-27.4640,153.0350),(-27.4770,153.0200),(-27.4580,153.0345),(-27.4850,153.0370),(-27.4700,153.0050)]
    for la,lo in spots:
      await pg.evaluate(f"(()=>{{const c=__G.P.car;const p=__G.W.LL({la},{lo});const n=__G.W.nearestNode(p.x,p.z);c.x=n.x;c.z=n.z;c.y=n.y;c.vx=c.vz=0;window.__prev=new Map()}})()")
      await pg.keyboard.down('w')
      for k in range(8):
        await pg.wait_for_timeout(700)
        r=await pg.evaluate(CHECK)
        pops+=r['pops']
        for x in r['bad']:tot.setdefault(x[0],[]).append(x[1:])
      await pg.keyboard.up('w')
    print('skipped bld',r['skipped'],'pops',pops)
    for k,v in tot.items():print(k,len(v),v[:6])
    print('ERR',errs[:4]);await b.close()
asyncio.run(main())
