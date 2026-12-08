# Walking pedestrians must not pop next to cars. Peds are re-placed every frame from (edge, t, side) by pedSpot; when the
# preferred footpath spot is blocked (building outline, other carriageway) it flips to the other side of the road, and offset
# changes / edge corners / getting back from a dodge move the spot by 1-5 m — before v74 all of these were one-frame jumps
# (live v73: 36-45 steps >1 m per 60 s, up to 20 m, one within 8 m of a moving car; v71 note: knockdowns with the ped
# "appearing" next to a car). v74: small moves are walked, cross-road switches only snap when no moving car is within 9 m.
# PASS over a 60 s run (CBD spawn, on foot): no walk->walk step >1 m with a moving car within 8 m, and at most 15 steps >1 m.
import asyncio,os
from playwright.async_api import async_playwright
HOOK="""()=>{const G=__G,S=window.__J={n:0,big:0,max:0,near:0,down:0,ex:[]};const prev=new Map();const ou=G.peds.update.bind(G.peds);
 G.peds.update=function(dt,cars,pl,hit){ou(dt,cars,pl,hit);for(const p of G.peds.list){const w=prev.get(p);
  if(w&&w.st==='walk'&&p.st==='walk'&&w.m===p.mesh){const d=Math.hypot(p.x-w.x,p.z-w.z);S.n++;if(d>S.max)S.max=d;if(d>1){S.big++;
   let nc=99;for(const c of G.traffic.cars){if(Math.abs(c.speed)>4)nc=Math.min(nc,Math.hypot(c.x-p.x,c.z-p.z))}if(nc<8)S.near++;if(S.ex.length<6)S.ex.push([+d.toFixed(1),+nc.toFixed(1),+dt.toFixed(3)])}}
  if(w&&w.st==='walk'&&p.st==='down')S.down++;prev.set(p,{x:p.x,z:p.z,st:p.st,m:p.mesh})}}}"""
async def main():
  async with async_playwright() as pw:
    b=await pw.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=await b.new_page(viewport={'width':480,'height':240});errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto(os.environ.get('B3D','file://'+os.path.abspath('dist/index.html')));await pg.wait_for_timeout(14000)
    await pg.evaluate("document.getElementById('helpX').click();__G.setRain(false);__G.setTime(11)")
    await pg.evaluate(HOOK)
    await pg.wait_for_timeout(60000)
    s=await pg.evaluate("__J")
    print('walk steps',s['n'],'max step m',round(s['max'],2),'steps >1 m',s['big'],'of which within 8 m of a moving car',s['near'],'examples [d,car,dt]',s['ex'],'knockdowns',s['down'],'errs',errs[:2])
    ok=s['n']>2000 and s['near']==0 and s['big']<=15 and not errs
    print('RESULT','PASS' if ok else 'FAIL');await b.close()
asyncio.run(main())
