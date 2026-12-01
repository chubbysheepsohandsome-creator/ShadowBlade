import asyncio,json
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
    pg=await b.new_page(viewport={'width':844,'height':390},device_scale_factor=2,has_touch=True)
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto(''+__import__('os').environ.get('SB','file://'+__import__('os').path.abspath('dist/index.html'))+'');await pg.wait_for_timeout(2500)
    await pg.evaluate("localStorage.clear();location.reload()");await pg.wait_for_timeout(2500)
    await pg.evaluate("SV.school='LIGHTNING';saveSV();openPanel('world')");await pg.wait_for_timeout(600);await pg.evaluate("TALK&&TALK.finish()")
    fin="TALK&&TALK.finish();if(G.state==='LVL')document.querySelector('#cards .card').click()"
    async def walk_to(x):
        for k in range(200):
            px=await pg.evaluate(f"{fin};G.p.inv=2;for(const e of G.en.slice())if(Math.abs(e.x-G.p.x)<500&&!e.boss)G.kill(e,true);if(G.state==='PLAY'){{G.p.x+=Math.sign({x}-G.p.x)*Math.min(240,Math.abs({x}-G.p.x))}};G.p.x")
            await pg.wait_for_timeout(60)
            if abs(px-x)<5: break
        return px
    log=[]
    # camp0
    await walk_to(2500);await pg.wait_for_timeout(500);await pg.evaluate(f"{fin};for(const e of G.en.slice())G.kill(e,true)");await pg.wait_for_timeout(500)
    log.append(await pg.evaluate("JSON.stringify({main:SV.world.main,R:G.R()})"))
    for L in [6000,9150,12350,15550,18650]:
        x=await walk_to(L+40);await pg.wait_for_timeout(400);await pg.evaluate(fin);await pg.wait_for_timeout(1200)
        for k in range(5):
            await pg.evaluate(f"{fin};if(G.boss){{G.boss.hp=.01;G.hitEnemy(G.boss,{{force:1}})}}");await pg.wait_for_timeout(1500)
        await pg.wait_for_timeout(2500);await pg.evaluate(fin);await pg.wait_for_timeout(2500);await pg.evaluate(fin)
        log.append(await pg.evaluate(f"JSON.stringify({{L:{L},x:Math.round(G.p.x),lock:G.lock,main:SV.world.main,R:G.R(),bd:Object.keys(SV.world.bossDone).length,st:G.state,reg:$('wave').textContent}})"))
        await pg.screenshot(path=f'/tmp/prog_{L}.png')
    print('\n'.join(log));print('ERR',errs[:5]);await b.close()
asyncio.run(main())
