# v215 rain beads on car windows. Same session, same car pose: for each car and view, render with __G.RAIN_BEADS.k=0 then =1
# (no traffic / rain motion between the two frames). Views: side glass, rear glass, chase, windscreen from ahead; 13:00 dry,
# 13:00 rain, 21:30 rain. PASS = no page / shader errors, RAIN_BEADS.n>0, dry frames differ no more than off-vs-off render noise, rain frames differ.
import asyncio,os,base64
from playwright.async_api import async_playwright
OUT=os.environ.get('OUT','/tmp/beads'); os.makedirs(OUT,exist_ok=True); TYPES=os.environ.get('CARS','sedan hatch suv super').split()
BASE=os.environ.get('B3D','file://'+os.path.abspath('dist/index.html'))
VIEWS=[('side',-1.9,2.2,1.35,.95),('rear',3.14,3.2,1.8,.9),('chase',2.8,6.5,2.6,.8),('front',0.0,3.0,1.7,1.0)]
async def shot(pg,a,f,D,y,ly):
  # all three frames inside one evaluate (no game tick between): off, off again (render noise), on
  ds=await pg.evaluate(f"(()=>{{const c=__G.P.car,cam=__G.camera;const p=c.mesh.position;cam.position.set(p.x+Math.sin(c.h+{a})*{D},p.y+{y},p.z+Math.cos(c.h+{a})*{D});cam.lookAt(p.x,p.y+{ly},p.z);const o=[];for(const k of [0,0,1]){{__G.RAIN_BEADS.k.value=k;__G.renderer.render(__G.scene,cam);o.push(__G.renderer.domElement.toDataURL('image/png'))}}__G.RAIN_BEADS.k.value=1;return o}})()")
  for sfx,d in zip(['_off','_off2',''],ds): open(f+sfx+'.png','wb').write(base64.b64decode(d.split(',')[1]))
async def main():
  from PIL import Image, ImageChops, ImageStat
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=await b.new_page(viewport={'width':844,'height':390},has_touch=True); errs=[]
    pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('console',lambda m:errs.append(m.text[:300]) if m.type=='error' and ('shader' in m.text.lower() or 'program' in m.text.lower()) else None)
    await pg.goto(BASE); await pg.wait_for_timeout(14000)
    await pg.evaluate("document.getElementById('helpX').click()"); ok=True; wet=[]
    for car in TYPES:
      await pg.evaluate(f"__G.SV.car='{car}'; __G.swapCar && __G.swapCar()"); await pg.wait_for_timeout(1500)
      for t,rain in [(13,False),(13,True),(21.5,True)]:
        await pg.evaluate(f"__G.setRain({'true' if rain else 'false'}); __G.setTime({t})"); await pg.wait_for_timeout(5000 if rain else 20000)
        for v,a,D,y,ly in VIEWS:
          f=f"{OUT}/{car}_{t}_{'r' if rain else 'd'}_{v}"
          await shot(pg,a,f,D,y,ly)
          nz=ImageStat.Stat(ImageChops.difference(Image.open(f+'_off2.png').convert('L'),Image.open(f+'_off.png').convert('L'))).mean[0]
          d=ImageStat.Stat(ImageChops.difference(Image.open(f+'.png').convert('L'),Image.open(f+'_off.png').convert('L'))).mean[0]
          print(car,t,'rain' if rain else 'dry',v,'diff %.3f noise %.3f'%(d,nz))
          if not rain and d>nz*1.5+.05: ok=False; print('  dry frame changed')
          if rain: wet.append(d-nz)
    n=await pg.evaluate("__G.RAIN_BEADS.n"); print('beads materials',n,'ERR',errs[:2])
    await b.close()
  if errs or not n or not wet or max(wet)<.2: ok=False
  print('RESULT','PASS' if ok else 'FAIL')
asyncio.run(main())
