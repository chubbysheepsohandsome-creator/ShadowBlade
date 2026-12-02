import asyncio,os,sys
from playwright.async_api import async_playwright
OUT=sys.argv[1]
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
    for n,w,h in [('se',667,375),('i14',844,390),('pm',932,430)]:
      ctx=await b.new_context(viewport={'width':w,'height':h},device_scale_factor=1,is_mobile=True,has_touch=True)
      pg=await ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
      await pg.goto('file://'+os.path.abspath('dist/index.html'));await pg.wait_for_timeout(1500)
      await pg.evaluate("localStorage.clear();location.reload()");await pg.wait_for_timeout(1800)
      await pg.evaluate("SV.world={started:1,main:1,camps:{c0:'done'},shr:{0:1},q:{s1:1,s3:1},lastShr:0,pos:1820};saveSV();openPanel('world')");await pg.wait_for_timeout(800)
      await pg.evaluate("TALK&&TALK.finish()");await pg.wait_for_timeout(300)
      await pg.evaluate("G.p.x=1830;G.p.face=1;G.p.inv=99");await pg.wait_for_timeout(1500)
      await pg.screenshot(path=f'{OUT}/{n}_a.png')
      print(n,await pg.evaluate("JSON.stringify([G.W,G.camX,G.p.x])"),errs[:2])
      await ctx.close()
    await b.close()
asyncio.run(main())
