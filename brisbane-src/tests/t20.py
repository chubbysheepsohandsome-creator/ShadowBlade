import asyncio
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    pg=await b.new_page(viewport={'width':844,'height':390},has_touch=True)
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto(''+__import__('os').environ.get('B3D','file://'+__import__('os').path.abspath('dist/index.html'))+'');await pg.wait_for_timeout(15000)
    await pg.evaluate("document.getElementById('helpX').click(); __G.setRain(false); __G.setTime(11)")
    tap=lambda i:pg.evaluate(f"document.getElementById('{i}').dispatchEvent(new PointerEvent('pointerdown',{{bubbles:true}}))")
    # exit car
    await tap('bEnter');await pg.wait_for_timeout(500)
    # teleport next to a traffic car and jack it
    r=await pg.evaluate("(()=>{const v=__G.traffic.cars[0];__G.P.x=v.x+1.5;__G.P.z=v.z+1;return v.T.id})()");await pg.wait_for_timeout(200)
    await tap('bEnter');await pg.wait_for_timeout(600)
    print('jacked',r,await pg.evaluate("JSON.stringify({mode:__G.P.mode,car:__G.P.car.T.id,w:__G.wanted,traffic:__G.traffic.cars.length})"))
    await pg.screenshot(path='/tmp/g_jack.png')
    # out of car, shoot a ped
    await pg.evaluate("__G.P.car.speed=0");await tap('bEnter');await pg.wait_for_timeout(400)
    await pg.evaluate("(()=>{const p=__G.peds.list.find(p=>p.st==='walk');__G.P.x=p.x-Math.sin(__G.P.h)*8;__G.P.z=p.z-Math.cos(__G.P.h)*8;__G.P.h=Math.atan2(p.x-__G.P.x,p.z-__G.P.z)})()")
    await pg.evaluate("document.getElementById('bFire').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}))");await pg.wait_for_timeout(1500)
    await pg.screenshot(path='/tmp/g_fire.png')
    await pg.evaluate("document.getElementById('bFire').dispatchEvent(new PointerEvent('pointerup',{bubbles:true}))")
    print(await pg.evaluate("JSON.stringify({ammo:__G.SV.guns,w:__G.wanted,down:__G.peds.list.filter(p=>p.st==='down').length,hp:__G.P.hp})"))
    # wanted 3 police shooting
    await pg.evaluate("__G.addHeat(3.2)");await pg.wait_for_timeout(9000)
    print(await pg.evaluate("JSON.stringify({w:__G.wanted,cops:__G.police.length,hp:__G.P.hp})"))
    print('ERR',errs[:5]);await b.close()
asyncio.run(main())
