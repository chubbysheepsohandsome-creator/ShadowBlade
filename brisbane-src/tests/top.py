import asyncio,sys,base64,json
from playwright.async_api import async_playwright
SPOTS=json.loads(sys.argv[1])
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    pg=await b.new_page(viewport={'width':400,'height':300})
    await pg.goto(''+__import__('os').environ.get('B3D','file://'+__import__('os').path.abspath('dist/index.html'))+'');await pg.wait_for_timeout(15000)
    await pg.evaluate("document.getElementById('helpX').click(); __G.setRain(false); __G.setTime(12)")
    for i,(x,z,s) in enumerate(SPOTS):
      d=await pg.evaluate(f"__TOP({x},{z},{s},900)")
      open(f'/tmp/top{i}.jpg','wb').write(base64.b64decode(d.split(',')[1]))
    await b.close()
asyncio.run(main())
