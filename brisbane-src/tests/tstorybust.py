# v128: getting busted during a story mission must fail it (before: busted in the 'escape' step set wanted 0 and the step counted as escaped).
import asyncio,os
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    pg=await b.new_page(viewport={'width':844,'height':390},has_touch=True)
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto(os.environ.get('B3D','file://'+os.path.abspath('dist/index.html')));await pg.wait_for_timeout(15000)
    await pg.evaluate("document.getElementById('helpX').click(); __G.SV.money=5000")
    # story 5 (神秘蓝箱子): jump to its escape step
    await pg.evaluate("(()=>{const s=__G.story;s.start(5)})()"); await pg.wait_for_timeout(2500)
    await pg.evaluate("(()=>{const s=__G.story;s.G.dialogClose();s.i=s.m.steps.findIndex(x=>x.t==='escape');s.enter()})()")
    await pg.wait_for_timeout(3500)
    w=await pg.evaluate("__G.wanted"); m0=await pg.evaluate("__G.SV.money")
    # caught: same path updPolice takes after 2.5 s next to a cop
    await pg.evaluate("__G.busted ? __G.busted() : (()=>{const c=__G.P.car;c.speed=0;c.vx=0;c.vz=0})()")
    if not await pg.evaluate("!!__G.busted"):
      # old build has no __G.busted: let a cop catch the stopped player
      for i in range(90):
        await pg.evaluate("(()=>{const c=__G.P.car;c.speed=0;c.vx=0;c.vz=0})()"); await pg.wait_for_timeout(1000)
        if await pg.evaluate("__G.wanted")==0: break
    await pg.wait_for_timeout(4000)
    r=await pg.evaluate("({active:__G.story.active,i:__G.story.i,step:__G.story.s&&__G.story.s.st.t,wanted:__G.wanted,money:__G.SV.money,busted:__G.SV.stats.busted})")
    ok = (not r['active']) and r['wanted']==0
    print('wanted before',w,'money',m0,'after',r,'ERR',errs[:3])
    print('RESULT', 'PASS' if ok and not errs else 'FAIL')
    await b.close()
asyncio.run(main())
