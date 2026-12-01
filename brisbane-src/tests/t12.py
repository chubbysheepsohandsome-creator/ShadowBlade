import asyncio,sys
from playwright.async_api import async_playwright
SPOTS=[('cbd',None),('wheel','-27.4762,153.0212,2.4'),('story','-27.4648,153.0352,0.4'),('subs','-27.4835,153.0120,1.0')]
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=await b.new_page(viewport={'width':844,'height':390},has_touch=True)
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto(''+__import__('os').environ.get('B3D','file://'+__import__('os').path.abspath('dist/index.html'))+'');await pg.wait_for_timeout(14000)
    await pg.evaluate("document.getElementById('helpX').click(); __G.setRain(false); __G.setTime(10)");await pg.wait_for_timeout(1500)
    print(await pg.evaluate("JSON.stringify(__G.renderer.info.render)"))
    for name,s in SPOTS:
      if s:
        la,lo,h=map(float,s.split(','))
        await pg.evaluate(f"(()=>{{const c=__G.P.car;const x=({lo}-153.0251)*111320*Math.cos(-27.4698*Math.PI/180),z=-({la}+27.4698)*111320;c.x=x;c.z=z;c.h={h};c.vx=c.vz=0;c.y=0}})()")
      await pg.wait_for_timeout(2500)
      await pg.screenshot(path=f'/tmp/v_{name}.png')
    print(await pg.evaluate("JSON.stringify(__G.renderer.info.render)"))
    print('ERR',errs[:5])
    await b.close()
asyncio.run(main())
