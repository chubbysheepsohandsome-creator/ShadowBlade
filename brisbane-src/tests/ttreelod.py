# Tree crown LOD: same-session A/B (LOD off = d 1e5 vs on = 140) at several spots, day. Checks tri drop, no page errors,
# hi+lo instance counts add up per chunk, and writes /tmp/tlod_{off,on}_<spot>.png for a visual check.
import asyncio,os
from playwright.async_api import async_playwright
SPOTS=[('spawn',None),('park','-27.4648,153.0352,0.4'),('subs','-27.4835,153.0120,1.0'),('sb','-27.4772,153.0218,2.4')]
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=await b.new_page(viewport={'width':844,'height':390},has_touch=True)
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto(os.environ.get('B3D','file://'+os.path.abspath('dist/index.html')));await pg.wait_for_timeout(14000)
    await pg.evaluate("document.getElementById('helpX').click(); __G.setRain(false); __G.setTime(10); __G.traffic.cars.forEach(v=>v.mesh&&(v.mesh.visible=false))")
    ok=True
    for name,s in SPOTS:
      if s:
        la,lo,h=map(float,s.split(','))
        await pg.evaluate(f"(()=>{{const c=__G.P.car;const x=({lo}-153.0251)*111320*Math.cos(-27.4698*Math.PI/180),z=-({la}+27.4698)*111320;c.x=x;c.z=z;c.h={h};c.vx=c.vz=0;c.y=0;__G.snapCam&&__G.snapCam()}})()")
      await pg.wait_for_timeout(2500)
      r={}
      for mode,d in (('off',1e5),('on',140)):
        await pg.evaluate(f"__G.W.TREE_LOD_CFG.d={d};__G.W.treeLOD(__G.camera.position.x,__G.camera.position.z,true);__G.P.car.vx=__G.P.car.vz=0")
        await pg.wait_for_timeout(700)
        r[mode]=await pg.evaluate("(()=>{const c=__G.camera;__G.W.treeLOD(c.position.x,c.position.z,true);__G.renderer.render(__G.scene,c);const i=__G.renderer.info.render;let bad=0,lo=0,hi=0;for(const t of __G.W.TREE_LOD){if(t.hi.count+t.lo.count!==t.n)bad++;hi+=t.hi.visible?t.hi.count:0;lo+=t.lo.visible?t.lo.count:0}return {calls:i.calls,tris:i.triangles,bad,hi,lo}})()")
        await pg.screenshot(path=f'/tmp/tlod_{mode}_{name}.png')
      print(name,r)
      if r['on']['bad'] or r['off']['bad'] or r['on']['tris']>r['off']['tris'] or r['on']['calls']>r['off']['calls']+3: ok=False
    print('ERR',errs[:5])
    print('PASS' if ok and not errs else 'FAIL')
    await b.close()
asyncio.run(main())
