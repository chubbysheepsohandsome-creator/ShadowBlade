# Rain on roofs + tree crowns: elevated shots over Queenslander suburbs, dry vs rain, 13:00 and 17:30.
# Usage: B3D=url OUT=/tmp/roofwet python3 tests/troofwet.py   (prints page errors + mean roof/crown luminance; look at the PNGs)
import asyncio,os,base64
from playwright.async_api import async_playwright
PICK = """(()=>{const out=[];const seen=[];
 __G.scene.traverse(o=>{if(!o.isMesh||!o.geometry||(o.userData.ck||'')!=='wall3')return;
  const g=o.geometry,P=g.attributes.position,ix=g.index;const st=g.drawRange.start,cnt=Math.min(g.drawRange.count,(ix?ix.count:P.count)-st);
  for(let i=st;i<st+cnt;i+=3*11){const a=ix?ix.getX(i):i;if(a>=P.count)continue;const x=P.getX(a),z=P.getZ(a);
   if(seen.some(([u,v])=>Math.hypot(u-x,v-z)<350))continue;if(Math.hypot(x,z)>3500)continue;seen.push([x,z]);out.push([x,z]);if(seen.length>=4)break}});
 return out})()"""
async def main():
  out=os.environ.get('OUT','/tmp/roofwet');os.makedirs(out,exist_ok=True)
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=await b.new_page(viewport={'width':844,'height':390},has_touch=True)
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto(os.environ.get('B3D','file://'+os.path.abspath('dist/index.html')));await pg.wait_for_timeout(14000)
    await pg.evaluate("document.getElementById('helpX').click(); __G.setRain(false);")
    pts=await pg.evaluate(PICK); print('spots',pts)
    for rain in (0,1):
      await pg.evaluate(f"__G.setRain({'true' if rain else 'false'})"); await pg.wait_for_timeout(6000)
      for i,(x,z) in enumerate(pts[:4]):
        for tn,tm in [('d',13),('k',17.5)]:
          d=await pg.evaluate(f"""(async()=>{{__G.setTime({tm});const c=__G.P.car;c.x={x}+30;c.z={z}+30;c.vx=c.vz=0;c.speed=0;__G.snapCam();
            await new Promise(r=>setTimeout(r,2500));const cam=__G.camera;
            cam.position.set({x}+38,24,{z}+38);cam.lookAt({x},3,{z});__G.renderer.render(__G.scene,cam);
            return __G.renderer.domElement.toDataURL('image/png')}})()""")
          open(f'{out}/r{i}_{tn}_{"wet" if rain else "dry"}.png','wb').write(base64.b64decode(d.split(',')[1]))
    print('errors',errs)
    await b.close()
asyncio.run(main())
