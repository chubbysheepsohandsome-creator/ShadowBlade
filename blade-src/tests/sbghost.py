# 透视按钮：敌人/危/飞镖站在按钮后面时按钮半透明；离开后恢复；按钮仍可点
import asyncio,json,sys,os
from playwright.async_api import async_playwright
SIZES=[('se',667,375),('i14',844,390),('pm',932,430)]
OUT=sys.argv[1] if len(sys.argv)>1 else '/tmp'
async def run(b,name,w,h):
    ctx=await b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,is_mobile=True,has_touch=True)
    pg=await ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:errs.append(m.text[:200]) if m.type=='error' else None)
    await pg.goto(os.environ.get('SB','file://'+os.path.abspath('dist/index.html')));await pg.wait_for_timeout(2000)
    r={}
    await pg.evaluate("toHub();startMode('story',{ch:0,noTalk:1})");await pg.wait_for_timeout(700)
    await pg.evaluate("G.p.inv=99;G.en.length=0;G.spawnT=999")
    await pg.wait_for_timeout(700)
    r['nan']=await pg.evaluate("document.getElementById('hud').innerText.includes('NaN')||G.bounties.some(x=>!(x.goal>0))")  # 首次进入故事模式的战场军令曾显示 NaN/undefined
    r['idle']=await pg.evaluate("[...document.querySelectorAll('.btn.gh')].map(e=>e.id)")
    # 把一名敌人放到「闪」按钮正后方并让它起手（危）
    await pg.evaluate("""(()=>{const R=$('bDash').getBoundingClientRect();const wx=G.camX+(R.left+R.width/2)/G.S;const e=G.spawn('RONIN',{x:wx});e.x=wx;e.sp=0;e.aggro=true;e.st='WINDUP';e.atk='SWEEP';e.step={k:'SWEEP'};e.wT=0;e.wD=99;e.mvT=0;window._e=e})()""")
    await pg.wait_for_timeout(250)
    r['behind']=await pg.evaluate("[...document.querySelectorAll('.btn.gh')].map(e=>e.id)")
    await pg.screenshot(path=f'{OUT}/gh_{name}_behind.png')
    # 按钮仍然可以按：点「跳」
    jb=await pg.evaluate("(()=>{const R=$('bJump').getBoundingClientRect();return [R.left+R.width/2,R.top+R.height/2]})()")
    await pg.touchscreen.tap(jb[0],jb[1]);await pg.wait_for_timeout(120)
    r['jumped']=await pg.evaluate("G.p.y<GY-2||G.p.st==='JUMP'||G.p.vy<0")
    # 敌人离开 → 恢复
    await pg.evaluate("_e.x=G.camX+30;_e.wD=0");await pg.wait_for_timeout(200)
    r['soon']=await pg.evaluate("[...document.querySelectorAll('.btn.gh')].length")
    await pg.wait_for_timeout(500)
    r['after']=await pg.evaluate("[...document.querySelectorAll('.btn.gh')].map(e=>e.id)")
    await pg.screenshot(path=f'{OUT}/gh_{name}_after.png')
    # 暂停时不透视
    await pg.evaluate("(()=>{const R=$('bSlash').getBoundingClientRect();_e.x=G.camX+(R.left+R.width/2)/G.S})()");await pg.wait_for_timeout(200)
    r['slashGh']=await pg.evaluate("$('bSlash').classList.contains('gh')")
    await pg.evaluate("G.state='PAUSE'");await pg.wait_for_timeout(600)
    r['pause']=await pg.evaluate("[...document.querySelectorAll('.btn.gh')].length")
    await pg.evaluate("G.state='PLAY'")
    # world mode quick check
    await pg.evaluate("toHub();startWorld();TALK&&TALK.finish()");await pg.wait_for_timeout(900)
    await pg.evaluate("TALK&&TALK.finish();G.state='PLAY';$('ctl').classList.remove('hide')");await pg.wait_for_timeout(300)
    await pg.evaluate("""(()=>{G.p.inv=99;const R=$('bJump').getBoundingClientRect();const wx=G.camX+(R.left+R.width/2)/G.S;const e=G.spawn('SHINOBI',{x:wx});e.x=wx;e.sp=0;e.aggro=true;e.st='WINDUP';e.atk='THRUST';e.step={k:'THRUST'};e.wT=0;e.wD=99;e.mvT=0})()""")
    await pg.wait_for_timeout(300)
    r['world']=await pg.evaluate("[...document.querySelectorAll('.btn.gh')].map(e=>e.id)")
    await pg.screenshot(path=f'{OUT}/gh_{name}_world.png')
    ok=(not r['nan'] and not r['idle'] and 'bDash' in r['behind'] and r['jumped'] and r['soon']>0 and not r['after'] and r['slashGh'] and r['pause']==0 and 'bJump' in r['world'] and not errs)
    print(name,'OK' if ok else 'FAIL',json.dumps(r,ensure_ascii=False),'ERR',errs[:3])
    await ctx.close();return ok
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        res=[await run(b,*s) for s in SIZES];await b.close()
    sys.exit(0 if all(res) else 1)
asyncio.run(main())
