# v85: 自己不跳出屏幕顶 — double jump / 雷落 / jump+雷落 must keep the whole player on screen
# usage: python3 tests/sbceil.py [outdir] [html]
import asyncio,json,sys,os
from playwright.async_api import async_playwright
OUT=sys.argv[1] if len(sys.argv)>1 else '/tmp/sbceil';os.makedirs(OUT,exist_ok=True)
HTML=sys.argv[2] if len(sys.argv)>2 else 'dist/index.html'
SIZES=[('se',667,375),('i14',844,390),('pm',932,430)]
SAMP="""(ms)=>new Promise(r=>{let mn=1e9,t0=performance.now(),landed=0,pl=0;const f=()=>{G.en.length=0;G.p.inv=1;mn=Math.min(mn,G.p.y);if(G.p.plunge)pl=1;if(pl&&!G.p.plunge&&G.p.ground)landed=1;if(performance.now()-t0<ms)requestAnimationFrame(f);else r({mn,landed,gr:G.p.ground,y:G.p.y})};requestAnimationFrame(f)})"""
async def run(b,name,w,h):
    ctx=await b.new_context(viewport={'width':w,'height':h},device_scale_factor=1,is_mobile=True,has_touch=True)
    pg=await ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto('file://'+os.path.abspath(HTML));await pg.wait_for_timeout(2000)
    await pg.evaluate("SV.school='LIGHTNING';saveSV();toHub();startMode('story',{ch:0,noTalk:1})");await pg.wait_for_timeout(700)
    prep="TALK&&TALK.finish();G.en.length=0;G.spawnT=99;G.p.y=GY;G.p.vy=0;G.p.ground=true;G.p.jumps=0;G.p.st='IDLE';G.p.stT=0;G.p.x=G.camX+G.W*.3;G.p.em=5"
    res={};fails=[]
    async def case(k,act,ms=1700,shot=None):
        await pg.evaluate(prep);await pg.wait_for_timeout(300)
        await pg.evaluate("(ms)=>{window._smp=("+SAMP+")(ms)}",ms);await pg.evaluate(act)
        if shot:
            await pg.wait_for_timeout(shot);await pg.screenshot(path=f'{OUT}/{name}_{k}.png')
        r=await pg.evaluate("window._smp")
        res[k]=r;return r
    r=await case('jump',"G.jump()");
    if abs(r["mn"]-127)>6:fails.append('single jump height changed %.0f'%r['mn'])
    r=await case('dbl',"G.jump();setTimeout(()=>G.jump(),330)",shot=420)
    if r['mn']-86<4:fails.append('double jump off top %.0f'%r['mn'])
    r=await case('dblEarly',"G.jump();setTimeout(()=>G.jump(),150)")
    if r['mn']-86<4:fails.append('early double jump off top %.0f'%r['mn'])
    if r['mn']>246-140:fails.append('early double jump too low %.0f'%r['mn'])
    r=await case('art',"G.art()",2200,shot=380)
    if r['mn']-86<4:fails.append('雷落 off top %.0f'%r['mn'])
    if not r['landed']:fails.append('雷落 no plunge landing')
    r=await case('jumpArt',"G.jump();setTimeout(()=>G.art(),330)",2400,shot=600)
    if r['mn']-86<4:fails.append('jump+雷落 off top %.0f'%r['mn'])
    if not r['landed']:fails.append('jump+雷落 no plunge landing')
    r=await case('artArt',"G.art();setTimeout(()=>G.art(),250)",2600)
    if r['mn']-86<4:fails.append('雷落x2 off top %.0f'%r['mn'])
    if not r['landed']:fails.append('雷落x2 no plunge landing')
    if errs:fails.append('pageerror '+errs[0])
    print(name,json.dumps(res));print(name,'FAIL' if fails else 'OK',fails)
    await ctx.close();return not fails
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        ok=[await run(b,*s) for s in SIZES];await b.close()
    print('ALL OK' if all(ok) else 'FAILED');sys.exit(0 if all(ok) else 1)
asyncio.run(main())
