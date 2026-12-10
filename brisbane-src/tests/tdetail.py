# v69 detail-distance cull: same-session, same-frame A/B (detail cull off vs on), traffic hidden.
# (v88: only meshes that were visible before the cull count as 'near' — far-chunk merge keeps unused copies hidden.)
# PASS when calls never rise, at least one spot saves calls, and nothing near the camera (< cullD) is hidden.
import asyncio,os
from playwright.async_api import async_playwright
URL=os.environ.get('B3D','file://'+os.path.abspath('dist/index.html'))
SPOTS=[('cbd',None),('wheel','-27.4762,153.0212,2.4'),('story','-27.4648,153.0352,0.4'),('subs','-27.4835,153.0120,1.0')]
AB="""(()=>{const G=__G,c=G.camera,F=G.FOGCULL,out={};for(const on of [false,true]){F.detail=on;const vis=new Set(G.scene.children.filter(o=>o.visible));F.begin(G.scene,c,true);
let near=0;if(on)for(const o of G.scene.children){const u=o.userData;if(!o.visible&&vis.has(o)&&u.dcBox){const d=u.dcBox.distanceToPoint(c.position);if(d<(u.cullD>0?u.cullD:u.cullDay)-1)near++}}
G.renderer.render(G.scene,c);F.end();const i=G.renderer.info.render;out[on?'on':'off']={calls:i.calls,tris:i.triangles,dc:F.dculled,near}}F.detail=true;return out})()"""
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=await b.new_page(viewport={'width':844,'height':390},has_touch=True)
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto(URL);await pg.wait_for_timeout(14000)
    await pg.evaluate("document.getElementById('helpX').click(); __G.setRain(false); __G.renderer.info.autoReset=true")
    ok=True;saved=0
    for hr in (10,21):
     await pg.evaluate(f"__G.setTime({hr})")
     for name,s in SPOTS:
      if s:
        la,lo,h=map(float,s.split(','))
        await pg.evaluate(f"(()=>{{const c=__G.P.car;const x=({lo}-153.0251)*111320*Math.cos(-27.4698*Math.PI/180),z=-({la}+27.4698)*111320;c.x=x;c.z=z;c.h={h};c.vx=c.vz=0;c.y=0}})()")
      await pg.wait_for_timeout(3000)
      await pg.evaluate("__G.traffic.cars.forEach(v=>v.mesh&&(v.mesh.visible=false))")
      r=await pg.evaluate(AB)
      print(hr,name,r)
      if r['on']['calls']>r['off']['calls'] or r['on']['near']>0: ok=False
      saved+=r['off']['calls']-r['on']['calls']
    print('ERR',errs[:5])
    print('RESULT','PASS' if ok and saved>0 and not errs else 'FAIL','saved calls total',saved)
    await b.close()
asyncio.run(main())
