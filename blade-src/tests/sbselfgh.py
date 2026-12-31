# 自己站在按钮后：按钮变透视，玩家看得见；离开恢复；按钮仍可按；暂停不透视
# usage: python3 tests/sbselfgh.py <outdir> [html]
import asyncio,json,sys,os
from playwright.async_api import async_playwright
SIZES=[('se',667,375),('i14',844,390),('pm',932,430)]
OUT=sys.argv[1] if len(sys.argv)>1 else '/tmp'
HTML=os.path.abspath(sys.argv[2] if len(sys.argv)>2 else 'dist/index.html')
GH="[...document.querySelectorAll('.btn.gh')].map(e=>e.id)"
async def run(b,name,w,h):
    ctx=await b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,is_mobile=True,has_touch=True)
    pg=await ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto('file://'+HTML);await pg.wait_for_timeout(2000)
    fails=[]
    await pg.evaluate("SV.school='GALE';saveSV();toHub();startMode('story',{ch:0,noTalk:1})");await pg.wait_for_timeout(800)
    await pg.evaluate("G.p.inv=99;G.en.length=0;G.spawnT=999");await pg.wait_for_timeout(700)
    if await pg.evaluate(GH):fails.append('idle ghost')
    # 站到斩键后方
    await pg.evaluate("(()=>{const R=$('bSlash').getBoundingClientRect();G.p.x=G.camX+(R.left+R.width/2)/G.S-(G.kx||0);G.p.vx=0})()");await pg.wait_for_timeout(300)
    g=await pg.evaluate(GH)
    if 'bSlash' not in g:fails.append('slash not ghost '+str(g))
    await pg.screenshot(path=f'{OUT}/sg_{name}_behind.png')
    # 右边缘
    await pg.evaluate("G.p.x=G.R()-30");await pg.wait_for_timeout(300)
    g=await pg.evaluate(GH)
    if not g:fails.append('edge not ghost')
    await pg.screenshot(path=f'{OUT}/sg_{name}_edge.png')
    # 仍可按：真点斩
    sb=await pg.evaluate("(()=>{const R=$('bSlash').getBoundingClientRect();return [R.left+R.width/2,R.top+R.height/2]})()")
    st0=await pg.evaluate("G.p.cstep+'|'+G.p.st")
    await pg.touchscreen.tap(sb[0],sb[1]);await pg.wait_for_timeout(60)
    st1=await pg.evaluate("G.p.cstep+'|'+G.p.st")
    if st0==st1:fails.append('slash tap ignored '+st0)
    # 走开 → 恢复
    await pg.wait_for_timeout(500);await pg.evaluate("G.p.x=G.W*.3");await pg.wait_for_timeout(700)
    g=await pg.evaluate(GH)
    if g:fails.append('not restored '+str(g))
    # 暂停不透视
    await pg.evaluate("G.p.x=G.R()-30");await pg.wait_for_timeout(300);await pg.evaluate("G.state='PAUSE'");await pg.wait_for_timeout(600)
    if await pg.evaluate(GH):fails.append('ghost in pause')
    await pg.evaluate("G.state='PLAY'")
    # 大世界开局：不透视
    await pg.evaluate("toHub();startWorld();TALK&&TALK.finish()");await pg.wait_for_timeout(1200);await pg.evaluate("TALK&&TALK.finish();G.p.inv=99");await pg.wait_for_timeout(800)
    g=await pg.evaluate(GH)
    if g:fails.append('world start ghost '+str(g))
    if errs:fails.append('pageerror '+errs[0])
    print(name,'PASS' if not fails else 'FAIL',fails);await ctx.close();return not fails
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
    ok=[await run(b,*s) for s in SIZES];await b.close()
    print('ALL PASS' if all(ok) else 'FAILED');sys.exit(0 if all(ok) else 1)
asyncio.run(main())
