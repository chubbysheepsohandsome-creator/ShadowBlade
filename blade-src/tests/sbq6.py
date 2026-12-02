import asyncio,json,os
from playwright.async_api import async_playwright
SP='/tmp/q6_'
async def run(b,name,w,h):
    ctx=await b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,is_mobile=True,has_touch=True)
    pg=await ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto('file://'+os.path.abspath('dist/index.html'));await pg.wait_for_timeout(2000)
    await pg.evaluate("localStorage.clear();location.reload()");await pg.wait_for_timeout(2000)
    # pretend world progressed to snow region
    await pg.evaluate("SV.world={started:1,main:4,bossDone:{oboro:1,genmei:1,enki:1},camps:{c0:'done'},shr:{0:1,4:1},lastShr:4,pos:13240};saveSV();openPanel('world')");await pg.wait_for_timeout(800)
    await pg.evaluate("TALK&&TALK.finish()");await pg.wait_for_timeout(300)
    r={}
    r['mark0']=await pg.evaluate("questMark('jubei')")
    await pg.evaluate("G.p.x=13300;G.p.face=1");await pg.wait_for_timeout(700)
    await pg.screenshot(path=SP+f'{name}_npc.png')
    r['near']=await pg.evaluate("W_.near&&W_.near.o.id");r['act']=await pg.evaluate("!$('bAct').classList.contains('hide')")
    await pg.evaluate("worldInteract()");await pg.wait_for_timeout(900);await pg.screenshot(path=SP+f'{name}_talk.png')
    await pg.evaluate("TALK.finish()");await pg.wait_for_timeout(200)
    r['s6']=await pg.evaluate("SV.world.q.s6");r['live_before']=await pg.evaluate("itemLive(WORLD.items.find(i=>i.k==='flute'),WS())")
    # go kill shirayuki
    await pg.evaluate("G.p.inv=9;G.p.x=14500");await pg.wait_for_timeout(1200)
    r['named']=await pg.evaluate("G.en.filter(e=>e.named).map(e=>e.named).join()")
    await pg.evaluate("for(const e of G.en.slice())if(e.named==='shirayuki'){e.hp=.01;G.hitEnemy(e,{force:1})}");await pg.wait_for_timeout(1500)
    await pg.evaluate("for(const e of G.en.slice())G.kill(e,true)");await pg.wait_for_timeout(300)
    for k in range(4):
        await pg.evaluate("if(G.state==='LVL')document.querySelector('#cards .card')?.click()");await pg.wait_for_timeout(300)
    r['killed']=await pg.evaluate("!!SV.world.named.shirayuki");r['live_after']=await pg.evaluate("itemLive(WORLD.items.find(i=>i.k==='flute'),WS())")
    for k in range(8):
        await pg.evaluate("if(G.state==='LVL')document.querySelector('#cards .card')?.click();G.p.x=14640;G.p.face=1");await pg.wait_for_timeout(250)
    await pg.wait_for_timeout(1500);await pg.screenshot(path=SP+f'{name}_flute.png')
    for k in range(12):
        await pg.evaluate("if(G.state==='LVL')document.querySelector('#cards .card')?.click();G.p.x=14740");await pg.wait_for_timeout(250)
    r['flute']=await pg.evaluate("JSON.stringify([SV.world.inv.flute,G.state,G.p.x,G.p.y,GY,G.lock])");r['mark1']=await pg.evaluate("questMark('jubei')")
    await pg.evaluate("for(const e of G.en.slice())G.kill(e,true);G.p.x=13310");await pg.wait_for_timeout(500)
    await pg.evaluate("if(G.state==='LVL')document.querySelector('#cards .card')?.click()");await pg.wait_for_timeout(500)
    r['pre']=await pg.evaluate("G.state+' '+(W_.near&&W_.near.o.id)")
    em0=await pg.evaluate("G.p.maxEm")
    await pg.evaluate("worldInteract()");await pg.wait_for_timeout(300);await pg.evaluate("TALK.finish()");await pg.wait_for_timeout(1500)
    await pg.screenshot(path=SP+f'{name}_song.png')
    await pg.wait_for_timeout(2400);await pg.screenshot(path=SP+f'{name}_after.png');await pg.evaluate("TALK&&TALK.finish()");await pg.wait_for_timeout(300)
    r['done']=await pg.evaluate("JSON.stringify({s6:SV.world.q.s6,emB:SV.world.emB,em:[%d,G.p.maxEm],st:G.state,mark:questMark('jubei')})"%em0)
    await pg.evaluate("worldMap()");await pg.wait_for_timeout(300);await pg.screenshot(path=SP+f'{name}_map.png');await pg.evaluate("$('wmClose').click()")
    # persistence: leave and re-enter world -> emB applied
    await pg.evaluate("worldLeave()");await pg.wait_for_timeout(400);await pg.evaluate("openPanel('world')");await pg.wait_for_timeout(800)
    r['reenter_maxEm']=await pg.evaluate("G.p.maxEm")
    print(name,json.dumps(r,ensure_ascii=False),'ERR',errs[:3]);await ctx.close()
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
    for n,w,h in [('se',667,375),('i14',844,390),('pm',932,430)]:await run(b,n,w,h)
    await b.close()
asyncio.run(main())
