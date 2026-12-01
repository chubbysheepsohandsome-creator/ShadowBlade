import asyncio
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    pg=await b.new_page(viewport={'width':844,'height':390},has_touch=True)
    await pg.goto(''+__import__('os').environ.get('B3D','file://'+__import__('os').path.abspath('dist/index.html'))+'');await pg.wait_for_timeout(15000)
    await pg.evaluate("document.getElementById('helpX').click()")
    for n,js in [('day',"__G.setRain(false);__G.setTime(15)"),('rain',"__G.setRain(true);__G.setTime(14)"),('dusk',"__G.setRain(false);__G.setTime(18.4)"),('night',"__G.setRain(false);__G.setTime(22)")]:
      await pg.evaluate(js);await pg.wait_for_timeout(5000);await pg.screenshot(path=f'/tmp/w_{n}.png')
    await b.close()
asyncio.run(main())
