# Police routing probe (v122): stationary hidden player at wanted 2 in 4 spots; prints BUSTED/LOST time (game s), min cop distance trail and stuck samples. Slow (~8 min under swiftshader); not in gates.sh.
import asyncio,os,json,sys
from playwright.async_api import async_playwright
SPOTS=[(-27.4689,153.0235),(-27.4705,153.0260),(-27.4575,153.0340),(-27.4810,153.0330)]
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    pg=await b.new_page(viewport={'width':844,'height':390},has_touch=True)
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto(os.environ.get('B3D','file://'+os.path.abspath('dist/index.html')));await pg.wait_for_timeout(15000)
    await pg.evaluate("document.getElementById('helpX').click(); __G.setRain(false); __G.setTime(11)")
    tot=[]
    for (la,lo) in SPOTS:
      await pg.evaluate(f"""(()=>{{const W=__G.W;const q=W.LL({la},{lo});const n=W.nearestNode(q.x,q.z);const c=__G.P.car;__G.respawnCar(n.x,n.z,0,n.y);__G.snapCam&&__G.snapCam();for(const v of __G.police.slice()){{v.remove(__G.scene)}}__G.police.length=0;window._b0=__G.SV.stats.busted;window._st=0;}})()""")
      await pg.wait_for_timeout(1500)
      await pg.evaluate("__G.addHeat(2.3)")
      t0=await pg.evaluate("__G.gt");res=None;mind=[];stuck=0
      for i in range(1000):
        await pg.wait_for_timeout(1000)
        r=json.loads(await pg.evaluate("""JSON.stringify((()=>{const c=__G.P.car;c.speed=0;c.vx=0;c.vz=0;const d=__G.police.filter(v=>!v.block).map(v=>Math.hypot(v.x-c.x,v.z-c.z));let st=0;for(const v of __G.police){if((v.stuck||0)>1)st++}return {t:__G.gt,b:__G.SV.stats.busted-window._b0,w:__G.wanted,n:__G.police.length,d:d.length?Math.min(...d):-1,st,srch:__G.search.on}})())"""))
        mind.append(round(r['d'])); stuck+=r['st']
        if r['b']>0: res=('BUSTED',round(r['t']-t0,1));break
        if r['w']==0: res=('LOST',round(r['t']-t0,1));break
        if r['t']-t0>60: res=('TIMEOUT',60);break
      print('spot',la,lo,res,'gt',round(r['t']-t0),'mind',mind[::8],'stuck',stuck,flush=True)
      tot.append(res)
      await pg.evaluate("__G.SV.money=5000")
    print('SUMMARY',tot,'ERR',errs[:3]);await b.close()
asyncio.run(main())
