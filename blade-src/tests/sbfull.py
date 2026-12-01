import asyncio,json,sys
from playwright.async_api import async_playwright
SIZES=[('se',667,375),('i14',844,390),('pm',932,430)]
async def run(b,name,w,h):
    ctx=await b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,is_mobile=True,has_touch=True,user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1')
    pg=await ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto(''+__import__('os').environ.get('SB','file://'+__import__('os').path.abspath('dist/index.html'))+'');await pg.wait_for_timeout(2500)
    await pg.screenshot(path=f'/tmp/f_{name}_hub.png')
    res={}
    # overlap check helper for buttons
    ov="""(()=>{const ids=['bSlash','bParry','bJump','bDash','bArt','bTool','bHeal','bAct'];const r=ids.map(i=>[i,document.getElementById(i)]).filter(([i,e])=>e&&e.offsetWidth&&!e.classList.contains('hide')).map(([i,e])=>[i,e.getBoundingClientRect()]);const bad=[];for(let a=0;a<r.length;a++)for(let c=a+1;c<r.length;c++){const A=r[a][1],B=r[c][1];const ox=Math.min(A.right,B.right)-Math.max(A.left,B.left),oy=Math.min(A.bottom,B.bottom)-Math.max(A.top,B.top);if(ox>6&&oy>6)bad.push(r[a][0]+'/'+r[c][0])}const off=r.filter(([i,R])=>R.left<0||R.top<0||R.right>innerWidth+1||R.bottom>innerHeight+1).map(x=>x[0]);return {bad,off}})()"""
    for school in ['PARRY','GALE','SHURA','LIGHTNING']:
        await pg.evaluate(f"SV.school='{school}';saveSV();toHub();startMode('story',{{ch:0,noTalk:1}})");await pg.wait_for_timeout(600)
        for i in range(25):
            await pg.evaluate("G.p.inv=1;G.attack();if(Math.random()<.3)G.deflect();if(Math.random()<.15){G.p.em=3;G.art()};if(G.state==='LVL')document.querySelector('#cards .card').click()");await pg.wait_for_timeout(110)
        res['story_'+school]=await pg.evaluate("JSON.stringify({st:G.state,hp:G.p.hp,en:G.en.length,k:G.killed})")
    await pg.screenshot(path=f'/tmp/f_{name}_story.png')
    res['ovStory']=await pg.evaluate(ov)
    # stage win -> results
    await pg.evaluate("G.stageWin()");await pg.wait_for_timeout(2200);await pg.evaluate("TALK&&TALK.finish()");await pg.wait_for_timeout(300)
    await pg.screenshot(path=f'/tmp/f_{name}_result.png')
    await pg.evaluate("document.getElementById('rNext')&&document.getElementById('rNext').click()");await pg.wait_for_timeout(500)
    res['afterNext']=await pg.evaluate("G.state+' '+G.si")
    # boss stage 3-phase
    await pg.evaluate("toHub();startMode('story',{ch:0,noTalk:1});G.si=2;G.startStage()");await pg.wait_for_timeout(600)
    for k in range(3):
        await pg.evaluate("TALK&&TALK.finish();if(G.boss){G.boss.hp=.01;G.hitEnemy(G.boss,{force:1})}");await pg.wait_for_timeout(1600)
    res['boss']=await pg.evaluate("JSON.stringify({st:G.state,boss:!!G.boss})")
    await pg.wait_for_timeout(1500);await pg.evaluate("TALK&&TALK.finish()");await pg.wait_for_timeout(1500)
    await pg.screenshot(path=f'/tmp/f_{name}_bosswin.png')
    # endless + rush + daily quick
    for mode in ['endless','rush','daily']:
        await pg.evaluate(f"toHub();startMode('{mode}')");await pg.wait_for_timeout(500)
        for i in range(12):
            await pg.evaluate("G.p.inv=1;G.attack();if(G.state==='LVL')document.querySelector('#cards .card').click()");await pg.wait_for_timeout(120)
        res[mode]=await pg.evaluate("G.state")
    # death in endless -> result -> hub
    await pg.evaluate("G.p.inv=0;G.p.hp=1;G.damage(9,'NORMAL')");await pg.wait_for_timeout(2000);await pg.screenshot(path=f'/tmp/f_{name}_dead.png')
    await pg.evaluate("document.getElementById('rNext').click()");await pg.wait_for_timeout(400)
    # world
    await pg.evaluate("toHub();openPanel('world')");await pg.wait_for_timeout(600);await pg.evaluate("TALK&&TALK.finish()")
    await pg.evaluate("G.p.x=1180");await pg.wait_for_timeout(500)
    res['ovWorld']=await pg.evaluate(ov)
    await pg.screenshot(path=f'/tmp/f_{name}_world.png')
    await pg.evaluate("worldInteract()");await pg.wait_for_timeout(500);await pg.screenshot(path=f'/tmp/f_{name}_talk.png');await pg.evaluate("TALK&&TALK.finish();document.querySelectorAll('.tch').length&&document.querySelectorAll('.tch')[document.querySelectorAll('.tch').length-1].dispatchEvent(new PointerEvent('pointerdown'))")
    await pg.evaluate("G.p.x=280");await pg.wait_for_timeout(400);await pg.evaluate("worldInteract()");await pg.wait_for_timeout(400);await pg.screenshot(path=f'/tmp/f_{name}_shrine.png')
    await pg.evaluate("const b=document.querySelector('.tch');b&&b.dispatchEvent(new PointerEvent('pointerdown'))");await pg.wait_for_timeout(300)
    res['worldState']=await pg.evaluate("G.state")
    for i in range(10):
        await pg.evaluate("G.p.inv=1;G.p.x+=200;G.attack()");await pg.wait_for_timeout(150)
    await pg.evaluate("worldMap()");await pg.wait_for_timeout(300);await pg.screenshot(path=f'/tmp/f_{name}_map.png');await pg.evaluate("$('wmClose')&&$('wmClose').click()")
    # panels
    for pnl in ['school','orders','forge','tools','charms','perm','codex','ach','set','story']:
        await pg.evaluate(f"toHub();openPanel('{pnl}')");await pg.wait_for_timeout(200)
    await pg.screenshot(path=f'/tmp/f_{name}_orders.png')
    await pg.evaluate("toHub()")
    print(name,json.dumps(res,ensure_ascii=False));print(name,'ERR',errs[:5])
    await ctx.close()
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
    for s in SIZES: await run(b,*s)
    # portrait shows rotate hint
    ctx=await b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True);pg=await ctx.new_page();await pg.goto(''+__import__('os').environ.get('SB','file://'+__import__('os').path.abspath('dist/index.html'))+'');await pg.wait_for_timeout(2000);await pg.screenshot(path='/tmp/f_portrait.png')
    await b.close()
asyncio.run(main())
