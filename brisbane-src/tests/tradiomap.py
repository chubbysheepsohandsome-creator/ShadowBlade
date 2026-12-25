# Radio "now playing" toast vs full-screen overlays. Toasts (z 40) float over every .ov (z 30), so on short phones the
# 📻 track card used to sit over the middle of the big map. Since v164 a track change while the map (or any .ov) is open
# shows no card; with no overlay open it still shows. PASS = card hidden over the map, shown in normal driving.
import asyncio,os
from playwright.async_api import async_playwright
TR="{n:'Test Track',a:'Tester',y:1920}"
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required'])
    ok=True
    for (w,h) in [(844,390),(667,375)]:
      pg=await b.new_page(viewport={'width':w,'height':h},has_touch=True)
      errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
      await pg.goto(os.environ.get('B3D','file://'+os.path.abspath('dist/index.html')));await pg.wait_for_timeout(15000)
      await pg.evaluate("document.getElementById('helpX').click(); __G.AU.init(); if(__G.P.mode!=='car')__G.toggleCar()")
      await pg.wait_for_timeout(1500)
      st=await pg.evaluate("__G.P.mode+' '+typeof __G.AU.onTrack")
      await pg.evaluate("document.getElementById('toast').classList.remove('on')")
      # map open: track change -> no card
      await pg.evaluate("document.getElementById('bMap')?document.getElementById('bMap').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true})):0")
      await pg.wait_for_timeout(600)
      mapOpen=await pg.evaluate("!document.getElementById('map').classList.contains('hide')")
      # a card that started before the map opened may still fade out; clear it, then any 📻 card (test or real track) is a fail
      await pg.evaluate("document.getElementById('toast').classList.remove('on'); __G.AU.onTrack("+TR+")")
      onMap=False
      for i in range(16):
        await pg.wait_for_timeout(300)
        onMap=onMap or await pg.evaluate("document.getElementById('toast').classList.contains('on')&&/正在播放/.test(document.getElementById('toast').innerHTML)")
      await pg.screenshot(path=f'/tmp/tradiomap_{w}_map.jpg',quality=70)
      # close map: track change -> card
      await pg.evaluate("document.getElementById('map').classList.add('hide')");await pg.wait_for_timeout(300)
      await pg.evaluate("__G.AU.onTrack("+TR+")");await pg.wait_for_timeout(500)
      drive=await pg.evaluate("document.getElementById('toast').classList.contains('on')&&/Test Track/.test(document.getElementById('toast').innerHTML)")
      await pg.screenshot(path=f'/tmp/tradiomap_{w}_drive.jpg',quality=70)
      good=mapOpen and not onMap and drive and not errs
      print(w,h,st,'mapOpen',mapOpen,'cardOverMap',onMap,'cardDriving',drive,'ERR',errs[:2],'OK' if good else 'BAD')
      ok=ok and good;await pg.close()
    print('RESULT','PASS' if ok else 'FAIL')
    await b.close()
asyncio.run(main())
