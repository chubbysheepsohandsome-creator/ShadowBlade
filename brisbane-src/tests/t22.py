import asyncio
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    pg=await b.new_page(viewport={'width':844,'height':390},has_touch=True)
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto(''+__import__('os').environ.get('B3D','file://'+__import__('os').path.abspath('dist/index.html'))+'');await pg.wait_for_timeout(15000)
    await pg.evaluate("document.getElementById('helpX').click(); __G.setRain(false); __G.setTime(21)")
    await pg.evaluate("__G.addHeat(4.5)");await pg.keyboard.down('w');await pg.wait_for_timeout(6000);await pg.keyboard.up('w')
    await pg.screenshot(path='/tmp/g_heli.png')
    print(await pg.evaluate("JSON.stringify({w:__G.wanted,cops:__G.police.length,blocks:__G.police.filter(v=>v.block).length})"))
    print('ERR',errs[:5]);await b.close()
asyncio.run(main())
