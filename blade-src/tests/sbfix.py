import asyncio
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
    pg=await b.new_page(viewport={'width':667,'height':375},device_scale_factor=2,has_touch=True)
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto(''+__import__('os').environ.get('SB','file://'+__import__('os').path.abspath('dist/index.html'))+'');await pg.wait_for_timeout(2500)
    await pg.evaluate("SV.school='PARRY';startMode('story',{ch:0,noTalk:1});G.si=2;G.startStage()");await pg.wait_for_timeout(800)
    await pg.evaluate("toHub();openPanel('world')");await pg.wait_for_timeout(600);await pg.evaluate("TALK&&TALK.finish()")
    print('bossHidden',await pg.evaluate("$('boss').classList.contains('hide')"))
    # defend + timed stage logic
    await pg.evaluate("toHub();startMode('story',{ch:1,noTalk:1});G.si=1;G.startStage();G.vill.hp=0");await pg.wait_for_timeout(800)
    print('defend',await pg.evaluate("G.state"))
    await pg.evaluate("toHub();startMode('story',{ch:2,noTalk:1});G.si=1;G.startStage();G.obj.left=0.1");await pg.wait_for_timeout(800)
    print('timed',await pg.evaluate("G.state+' '+G.obj.type"))
    # pause & quit world
    await pg.evaluate("toHub();openPanel('world')");await pg.wait_for_timeout(500);await pg.evaluate("TALK&&TALK.finish();G.pause()");await pg.wait_for_timeout(200);await pg.evaluate("$('quit').click()");await pg.wait_for_timeout(500)
    print('quit',await pg.evaluate("G.state+' '+!$('hub').classList.contains('hide')"))
    # world kagero fox shrine & stance parry
    await pg.evaluate("openPanel('world')");await pg.wait_for_timeout(500);await pg.evaluate("TALK&&TALK.finish();SV.world.camps.c0='done';G.p.x=5050");await pg.wait_for_timeout(400);await pg.evaluate("worldInteract()");await pg.wait_for_timeout(300)
    await pg.evaluate("document.querySelector('.tch').dispatchEvent(new PointerEvent('pointerdown'))");await pg.wait_for_timeout(500);await pg.evaluate("TALK&&TALK.finish()");await pg.wait_for_timeout(800)
    print('fox',await pg.evaluate("JSON.stringify({lock:!!G.lock,boss:G.boss&&G.boss.name})"))
    await pg.screenshot(path='/tmp/fx_fox.png')
    print('ERR',errs[:5]);await b.close()
asyncio.run(main())
