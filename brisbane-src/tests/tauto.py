# 自动油门: turned on through the real menu toggle (as a player would), the 油门 button must hide
# and the car must accelerate with no input. Turning it off again must show the button.
import asyncio,os,sys
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=await b.new_page(viewport={'width':844,'height':390},has_touch=True)
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto(os.environ.get('B3D','file://'+os.path.abspath('dist/index.html')));await pg.wait_for_timeout(5000)
    await pg.evaluate("document.getElementById('helpX').click()")
    tog="(()=>{document.getElementById('bMenu').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));document.querySelector('#panel [data-k=auto]').click();document.getElementById('gX').click();return __G.SV.set.auto})()"
    was=await pg.evaluate("__G.SV.set.auto")
    on=await pg.evaluate(tog)
    await pg.evaluate("__G.P.car.speed=0;__G.P.car.vx=__G.P.car.vz=0")
    await pg.wait_for_timeout(2500)
    s=await pg.evaluate("Math.abs(__G.P.car.speed||Math.hypot(__G.P.car.vx||0,__G.P.car.vz||0))")
    gas=await pg.evaluate("getComputedStyle(document.getElementById('bGas')).display")
    off=await pg.evaluate(tog)
    gas2=await pg.evaluate("getComputedStyle(document.getElementById('bGas')).display")
    print('auto',was,'->',on,'speed',round(s,2),'bGas',gas,'| off ->',off,'bGas',gas2,'ERR',errs[:3])
    await b.close()
    ok=(not was) and on and s>1 and gas=='none' and not off and gas2!='none' and not errs
    print('RESULT','PASS' if ok else 'FAIL')
    sys.exit(0 if ok else 1)
asyncio.run(main())
