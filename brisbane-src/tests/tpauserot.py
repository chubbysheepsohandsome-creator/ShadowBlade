# Rotating the phone (or any resize) while the pause menu / map / help is open clears the canvas (renderer.setSize).
# The paused loop only redraws every 220 ms, so the scene behind the menu was blank for up to 220 ms (v75 note).
# Gate: after each setSize while paused, a render must follow within 2 animation frames.
import asyncio,os
from playwright.async_api import async_playwright
U=os.environ.get('B3D','file://'+os.path.abspath('dist/index.html'))
# swiftshader frames take ~200 ms, which hides the 220 ms throttle; hide the scene so paused frames are fast (60 fps)
HOOK="""(()=>{__G.scene.visible=false;const r=__G.renderer;window.__seq=[];const R=r.render.bind(r),S=r.setSize.bind(r);r.render=(...a)=>{__seq.push('R');return R(...a)};r.setSize=(...a)=>{__seq.push('S');return S(...a)};
 const tick=()=>{__seq.push('|');requestAnimationFrame(tick)};requestAnimationFrame(tick);return 1})()"""
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=await b.new_page(viewport={'width':844,'height':390},has_touch=True)
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto(U);await pg.wait_for_timeout(14000)
    await pg.evaluate("document.getElementById('helpX').click()");await pg.wait_for_timeout(500)
    await pg.evaluate("document.getElementById('bMenu').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}))");await pg.wait_for_timeout(800)
    paused=await pg.evaluate("!document.getElementById('panel').classList.contains('hide')")
    await pg.evaluate(HOOK)
    for vp in [(390,844),(844,390),(375,667),(667,375)]:
      await pg.set_viewport_size({'width':vp[0],'height':vp[1]});await pg.wait_for_timeout(1000)
    seq=''.join(await pg.evaluate("__seq"))
    waits=[]
    i=seq.find('S')
    while i>=0:
      j=seq.find('R',i);waits.append(seq[i:j].count('|') if j>=0 else 99);i=seq.find('S',j if j>=0 else len(seq))
    still=await pg.evaluate("!document.getElementById('panel').classList.contains('hide')")
    res=paused and still and waits and max(waits)<=2 and not errs
    print('paused',paused,'still',still,'frames setSize->render',waits,'errs',errs[:2])
    print('RESULT','PASS' if res else 'FAIL');await b.close()
asyncio.run(main())
