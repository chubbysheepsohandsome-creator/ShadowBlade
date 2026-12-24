# Race checkpoints must only count in a car: getting out and walking (teleport on foot) through the next
# checkpoint used to advance it. On foot -> index unchanged + one toast; back in the car at the same ring -> counts.
import asyncio,os,json
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    pg=await b.new_page(viewport={'width':844,'height':390},has_touch=True)
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto(os.environ.get('B3D','file://'+os.path.abspath('dist/index.html')));await pg.wait_for_timeout(15000)
    await pg.evaluate("document.getElementById('helpX').click(); __G.setRain(false); __G.setTime(11); if(__G.P.mode!=='car') __G.toggleCar(); __G.startJob(__G.JOBS.find(j=>j.id==='race2'))")
    await pg.wait_for_timeout(500); await pg.evaluate('__G.mission.count=0.001')  # skip the 3 s countdown (swiftshader runs the game far slower than real time)
    await pg.wait_for_timeout(2500)
    st=lambda: pg.evaluate("JSON.stringify({m:__G.mission&&__G.mission.id,i:__G.mission&&__G.mission.i,mode:__G.P.mode,toast:(document.getElementById('toast')||{}).textContent||''})")
    s0=json.loads(await st()); print('start',s0)
    # get out, walk to checkpoint i (teleport on foot), stand 2 s
    await pg.evaluate("(()=>{const G=__G,c=G.P.car; c.vx=c.vz=0; c.speed=0; G.toggleCar(); const q=G.mission.R.pts[G.mission.i]; G.P.x=q[0]+2; G.P.z=q[1]})()")
    await pg.wait_for_timeout(2500); s1=json.loads(await st()); print('on foot at cp',s1); await pg.screenshot(path='/tmp/tracefoot_foot.png')
    await pg.wait_for_timeout(2500); s1b=json.loads(await st())
    # back in the car, put the car on the checkpoint
    await pg.evaluate("(()=>{const G=__G,c=G.P.car; G.P.x=c.x+1.5; G.P.z=c.z; G.toggleCar(); const q=G.mission.R.pts[G.mission.i]; c.x=q[0]; c.z=q[1]; c.vx=c.vz=0; c.speed=0; c.place&&c.place()})()")
    await pg.wait_for_timeout(3000); s2=json.loads(await st()); print('in car at cp',s2)
    await pg.screenshot(path='/tmp/tracefoot.png')
    ok = s0['m']=='race2' and s1['mode']=='foot' and s1b['i']==s0['i'] and '步行不算' in s1['toast'] and s2['mode']=='car' and s2['i']==s0['i']+1 and not errs
    print('ERRS',len(errs),errs[:3]); print('RESULT','PASS' if ok else 'FAIL'); await b.close()
asyncio.run(main())
