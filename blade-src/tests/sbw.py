import asyncio,json
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
    pg=await b.new_page(viewport={'width':844,'height':390},device_scale_factor=2,has_touch=True)
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:m.type=='error' and errs.append(m.text))
    await pg.goto(''+__import__('os').environ.get('SB','file://'+__import__('os').path.abspath('dist/index.html'))+'');await pg.wait_for_timeout(2500)
    await pg.screenshot(path='/tmp/w_hub.png')
    await pg.evaluate("openPanel('school')");await pg.wait_for_timeout(300);await pg.screenshot(path='/tmp/w_school.png')
    await pg.evaluate("SV.school='GALE';saveSV();toHub();openPanel('world')");await pg.wait_for_timeout(800)
    await pg.evaluate("TALK&&TALK.finish()");await pg.wait_for_timeout(500)
    await pg.screenshot(path='/tmp/w_start.png')
    # walk to village npc
    await pg.evaluate("G.p.x=950");await pg.wait_for_timeout(800);await pg.screenshot(path='/tmp/w_village.png')
    await pg.evaluate("worldInteract()");await pg.wait_for_timeout(400);await pg.evaluate("TALK&&TALK.finish()")
    # camp
    await pg.evaluate("G.p.x=2150");await pg.keyboard.down('d');await pg.wait_for_timeout(1500);await pg.keyboard.up('d');await pg.screenshot(path='/tmp/w_camp.png')
    print(await pg.evaluate("JSON.stringify({en:G.en.length,aggro:G.en.filter(e=>e.aggro).length,camX:Math.round(G.camX),x:Math.round(G.p.x),R:G.R(),obj:$('obj').textContent,wave:$('wave').textContent})"))
    # fight: kill camp quickly
    for i in range(30):
      await pg.evaluate("G.attack()");await pg.wait_for_timeout(120)
    await pg.screenshot(path='/tmp/w_fight.png')
    await pg.evaluate("for(const e of G.en.slice())G.kill(e,true)");await pg.wait_for_timeout(600)
    await pg.evaluate("if(G.state==='LVL')document.querySelector('#cards .card').click()");await pg.wait_for_timeout(300)
    print(await pg.evaluate("JSON.stringify({camps:SV.world.camps,main:SV.world.main,R:G.R(),soul:Math.round(G.soulRun)})"))
    # go to oboro lair
    await pg.evaluate("G.p.x=5990;G.camX=G.p.x-300");await pg.keyboard.down('d');await pg.wait_for_timeout(700);await pg.keyboard.up('d');await pg.wait_for_timeout(300)
    await pg.evaluate("TALK&&TALK.finish()");await pg.wait_for_timeout(1200);await pg.evaluate("if(G.boss){G.boss.st='RECOVER';G.boss.stT=9}");await pg.wait_for_timeout(200);await pg.screenshot(path='/tmp/w_boss.png')
    print(await pg.evaluate("JSON.stringify({lock:G.lock,boss:G.boss&&G.boss.name,lives:G.boss&&G.boss.lives,hp:G.boss&&Math.round(G.boss.hp)})"))
    # kill boss through phases
    for k in range(3):
      await pg.evaluate("if(G.boss){G.boss.hp=0.01;G.hitEnemy(G.boss,{force:1})}");await pg.wait_for_timeout(1700);await pg.evaluate("TALK&&TALK.finish();if(G.state==='LVL')document.querySelector('#cards .card').click()")
      if k==1: await pg.screenshot(path='/tmp/w_boss3.png')
    await pg.wait_for_timeout(2000);await pg.evaluate("TALK&&TALK.finish();if(G.state==='LVL')document.querySelector('#cards .card').click()");await pg.wait_for_timeout(2500);await pg.evaluate("TALK&&TALK.finish();if(G.state==='LVL')document.querySelector('#cards .card').click()");await pg.wait_for_timeout(500)
    print(await pg.evaluate("JSON.stringify({lock:G.lock,bossDone:SV.world.bossDone,main:SV.world.main,R:G.R(),state:G.state})"))
    await pg.evaluate("worldMap()");await pg.wait_for_timeout(300);await pg.screenshot(path='/tmp/w_map.png');await pg.evaluate("$('wmClose').click()")
    # school art + death
    await pg.evaluate("G.p.em=5;G.art()");await pg.wait_for_timeout(400)
    await pg.evaluate("G.p.inv=0;G.p.hp=1;G.damage(5,'NORMAL')");await pg.wait_for_timeout(2500);await pg.screenshot(path='/tmp/w_death.png')
    print(await pg.evaluate("JSON.stringify({x:Math.round(G.p.x),hp:G.p.hp,state:G.state})"))
    await pg.evaluate("worldLeave()");await pg.wait_for_timeout(500);await pg.screenshot(path='/tmp/w_hub2.png')
    print('ERR',errs[:6]);await b.close()
asyncio.run(main())
