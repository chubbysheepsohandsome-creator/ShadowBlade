# Returning player start (hour 05, v103): with a save that has helped=1 the help screen is skipped and the main loop
# runs from the very first frame. That first rAF timestamp can be older than `last` (set before the long synchronous
# init), which used to give dt ~ -6 s: the white #flash overlay grew to opacity >10 and the HUD froze for seconds.
# Checks: #flash opacity stays ~0, HUD cash text is filled, no page errors. Also the reload case (save from a real session).
import asyncio,os
from playwright.async_api import async_playwright
URL=os.environ.get('B3D','file://'+os.path.abspath('dist/index.html'))
Q="JSON.stringify([parseFloat(document.getElementById('flash').style.opacity||'0'),document.getElementById('cash').textContent,document.getElementById('help').classList.contains('hide')])"
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    ctx=await b.new_context(viewport={'width':844,'height':390})
    await ctx.add_init_script("if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('b3d_save',JSON.stringify({helped:1,money:1234}))}")
    pg=await ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    fails=[]
    await pg.goto(URL);await pg.wait_for_timeout(15000)
    import json
    r=json.loads(await pg.evaluate(Q));print('returning start',r)
    if r[0]>.05 or r[1]!='$1234' or not r[2]: fails.append('start '+str(r))
    await pg.reload();await pg.wait_for_timeout(15000)
    r=json.loads(await pg.evaluate(Q));print('after reload',r)
    if r[0]>.05 or not r[1].startswith('$') or not r[2]: fails.append('reload '+str(r))
    print('pageerrors',errs)
    print('RESULT','PASS' if not fails and not errs else 'FAIL '+str(fails))
    await b.close()
asyncio.run(main())
