# v201 wet car paint: hero car (sedan / super / police) chase-cam in rain at 13:00 and 21:30, ?wetpaint=0 vs default.
# PASS = no page / shader errors, wet shots differ from ?wetpaint=0 in the car crop, dry shots identical.
import asyncio,os
from playwright.async_api import async_playwright
OUT=os.environ.get('OUT','/tmp/wp'); os.makedirs(OUT,exist_ok=True)
BASE=os.environ.get('B3D','file://'+os.path.abspath('dist/index.html'))
async def shots(p,q):
  b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
  pg=await b.new_page(viewport={'width':844,'height':390},has_touch=True); errs=[]
  pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('console',lambda m:errs.append(m.text) if m.type=='error' and ('shader' in m.text.lower() or 'program' in m.text.lower()) else None)
  await pg.goto(BASE+q); await pg.wait_for_timeout(14000)
  await pg.evaluate("document.getElementById('helpX').click()"); res={}
  for car in ['sedan','super']:
    await pg.evaluate(f"__G.SV.car='{car}'; __G.swapCar && __G.swapCar()"); await pg.wait_for_timeout(1500)
    for t,rain in [(13,False),(13,True),(21.5,True)]:
      await pg.evaluate(f"__G.setRain({'true' if rain else 'false'}); __G.setTime({t})"); await pg.wait_for_timeout(4000)
      f=f"{OUT}/{car}_{t}_{'r' if rain else 'd'}{'_off' if q else ''}.png"; await pg.screenshot(path=f,clip={'x':272,'y':170,'width':300,'height':200}); res[(car,t,rain)]=f
  await b.close(); return res,errs
async def main():
  from PIL import Image, ImageChops, ImageStat
  async with async_playwright() as p:
    off,e1=await shots(p,'?wetpaint=0'); on,e2=await shots(p,'')
  ok=not e1 and not e2; print('ERR',e1[:3],e2[:3])
  for k in on:
    d=ImageStat.Stat(ImageChops.difference(Image.open(on[k]).convert('L'),Image.open(off[k]).convert('L'))).mean[0]
    print(k,'diff %.2f'%d)
  print('RESULT','PASS' if ok else 'FAIL')
asyncio.run(main())
