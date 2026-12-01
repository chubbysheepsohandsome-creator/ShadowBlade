import asyncio
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=await b.new_page(viewport={'width':844,'height':390},has_touch=True)
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:m.type=='error' and errs.append(m.text))
    await pg.goto(''+__import__('os').environ.get('B3D','file://'+__import__('os').path.abspath('dist/index.html'))+'');await pg.wait_for_timeout(5000)
    await pg.evaluate("document.getElementById('helpX').click()")
    # police
    await pg.evaluate("__G.addHeat(3)");await pg.keyboard.down('w')
    for i in range(6):
      await pg.keyboard.down('a' if i%2 else 'd');await pg.wait_for_timeout(1500);await pg.keyboard.up('a' if i%2 else 'd')
    await pg.screenshot(path='/tmp/h1.png')
    print(await pg.evaluate("JSON.stringify({w:__G.wanted,cops:__G.police.length,x:__G.P.car.x|0,z:__G.P.car.z|0})"))
    await pg.keyboard.up('w')
    # taxi job
    await pg.evaluate("__G.startJob(__G.JOBS[0])");await pg.wait_for_timeout(1500);await pg.screenshot(path='/tmp/h2.png')
    print(await pg.evaluate("JSON.stringify(__G.mission&&{id:__G.mission.id,st:__G.mission.stage})"))
    await pg.evaluate("const m=__G.mission;__G.P.car.x=m.px;__G.P.car.z=m.pz;__G.P.car.vx=__G.P.car.vz=0");await pg.wait_for_timeout(1500)
    print(await pg.evaluate("JSON.stringify(__G.mission&&{st:__G.mission.stage,d:__G.mission.dest&&__G.mission.dest.n})"))
    # race
    await pg.evaluate("__G.mission=null");
    await pg.evaluate("__G.startJob(__G.JOBS[3])");await pg.wait_for_timeout(4500);await pg.screenshot(path='/tmp/h3.png')
    # foot
    await pg.evaluate("__G.P.car.speed=0;__G.P.car.vx=__G.P.car.vz=0");await pg.wait_for_timeout(300)
    await pg.evaluate("document.getElementById('bEnter').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}))");await pg.keyboard.down('w');await pg.wait_for_timeout(1500);await pg.keyboard.up('w');await pg.screenshot(path='/tmp/h4.png')
    print(await pg.evaluate("JSON.stringify({mode:__G.P.mode})"))
    await pg.evaluate("document.getElementById('bMap').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}))");await pg.wait_for_timeout(800);await pg.screenshot(path='/tmp/h5.png')
    print('ERR',errs[:5])
    await b.close()
asyncio.run(main())
