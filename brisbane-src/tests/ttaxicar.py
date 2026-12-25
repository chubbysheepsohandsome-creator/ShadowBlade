# Taxi: the passenger rides in the car that picked them up. Old exploit: get out, take any other (faster) car and
# the passenger "came along" — driving the new car to the landmark still paid the fare. Now the drop-off only counts
# in the pickup car; away from it for >10 s the passenger leaves (quit +1, next fare). Staying in the cab still pays.
import asyncio,os,json
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    pg=await b.new_page(viewport={'width':844,'height':390},has_touch=True)
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto(os.environ.get('B3D','file://'+os.path.abspath('dist/index.html')));await pg.wait_for_timeout(15000)
    await pg.evaluate("document.getElementById('helpX').click(); __G.setRain(false); __G.setTime(11); __G.SV.money=1000; __G.startJob(__G.JOBS.find(j=>j.id==='taxi'))")
    go="(([x,z])=>{const c=__G.P.car;c.x=x;c.z=z;c.vx=c.vz=0;c.speed=0;c.place&&c.place()})"
    async def to(expr): await pg.evaluate(go+"("+expr+")"); await pg.wait_for_timeout(1500)
    st=lambda: pg.evaluate("JSON.stringify({m:__G.mission&&__G.mission.id,st:__G.mission&&__G.mission.stage,n:__G.mission&&__G.mission.n,quit:__G.mission&&__G.mission.quit||0,money:__G.SV.money,mode:__G.P.mode})")
    await to("[__G.mission.px,__G.mission.pz]"); s0=json.loads(await st()); print('picked up',s0)
    # leave the cab, take a parked car, drive it (teleport) to the destination, stopped
    await pg.evaluate("""(()=>{const G=__G,c=G.P.car; c.vx=c.vz=0; c.speed=0; G.toggleCar(); const o=G.parked.find(v=>v!==c&&!v.broken&&v!==G.myCar)||G.parked.find(v=>v!==c); G.P.x=o.x+.2; G.P.z=o.z; G.toggleCar(); window.__oc=c})()""")
    await pg.wait_for_timeout(600); sw=await pg.evaluate("__G.P.mode==='car' && __G.P.car!==window.__oc"); print('in other car',sw)
    await to("[__G.mission.dest.x,__G.mission.dest.z]"); await pg.wait_for_timeout(1500); s1=json.loads(await st()); print('other car at dest',s1)
    await pg.screenshot(path='/tmp/ttaxicar_other.png')
    # stay away past 10 s (game clock is slow under swiftshader: jump the timer)
    await pg.evaluate("__G.mission&&__G.mission.away!=null&&(__G.mission.away=9.9)"); await pg.wait_for_timeout(2500); s2=json.loads(await st()); print('after 10 s away',s2)
    # next fare done properly in the original cab
    await pg.evaluate("(()=>{const G=__G,c=window.__oc; if(G.P.mode==='car') G.toggleCar(); G.P.x=c.x+.2; G.P.z=c.z; G.toggleCar()})()"); await pg.wait_for_timeout(600); back=await pg.evaluate("__G.P.car===window.__oc"); print("back in cab",back)
    async def until(cond):  # slow frames when two Chromes share the CPU: poll up to ~12 s instead of a fixed wait
      for i in range(24):
        s=json.loads(await st())
        if cond(s): return s
        await pg.wait_for_timeout(500)
      return s
    await to("[__G.mission.px,__G.mission.pz]"); sp=await until(lambda s:s['st']=='drop'); m0=sp['money']; print('picked up in cab',sp)
    await to("[__G.mission.dest.x,__G.mission.dest.z]"); s3=await until(lambda s:s['n']==1); print('cab fare',s3['money']-m0,s3)
    ok = sw and back and s0['st']=='drop' and s1['st']=='drop' and s1['n']==0 and s2['quit']==1 and s2['st']=='pick' and s3['n']==1 and s3['money']>m0 and not errs
    print('ERRS',len(errs),errs[:3]); print('RESULT','PASS' if ok else 'FAIL'); await b.close()
asyncio.run(main())
