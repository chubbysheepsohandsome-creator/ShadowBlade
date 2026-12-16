# 浮字避开顶部 HUD：连斩数 / 战功栏 / 关卡条 / 首领血条 / 大世界目标条。用法: python3 tests/sbtexthud.py [outdir]
import asyncio,json,sys,os
from playwright.async_api import async_playwright
SIZES=[('se',667,375),('i14',844,390),('pm',932,430)]
OUT=sys.argv[1] if len(sys.argv)>1 else '/tmp'
URL=os.environ.get('SB','file://'+os.path.abspath('dist/index.html'))
CHECK="""(()=>{const R=G.hudRects();const bad=[];for(const t of G.texts){if(!t._r)continue;for(const r of R){const ox=Math.min(t._r[2],r[2])-Math.max(t._r[0],r[0]),oy=Math.min(t._r[3],r[3])-Math.max(t._r[1],r[1]);if(ox>1&&oy>1)bad.push(t.t+' @'+r.map(v=>v|0))}}
 return {bad,n:G.texts.filter(t=>t._r).length,R:R.length,mid:(G.texts.find(t=>t.t==='中央测试')||{}).ox}})()"""
SP="""G.p.inv=1;G.combo=7;G.comboT=9;G.texts.length=0;const X=G.camX,W=G.W;
          G.text(X+W-20,70,'被格开！先弹刀','#e5e7eb');G.text(X+W/2,40,'见切！','#fde047',1.3);G.text(X+30,30,'处决！','#f87171',1.2);G.text(X+W-40,30,'踏头','#fff');G.text(X+W/2,150,'中央测试','#fff')"""
async def run(b,name,w,h):
    ctx=await b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,is_mobile=True,has_touch=True)
    pg=await ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:m.type=='error' and errs.append(m.text))
    await pg.goto(URL);await pg.wait_for_timeout(2500);res={}
    # story: combo shown, texts at the right edge, top centre and top left
    await pg.evaluate("startMode('story',{ch:0,noTalk:1})");await pg.wait_for_timeout(900);await pg.evaluate("TALK&&TALK.finish()");await pg.wait_for_timeout(300)
    async def spawn(shot=None):
        await pg.evaluate(SP)
        await pg.wait_for_timeout(180)
        r1=await pg.evaluate(CHECK)
        await pg.wait_for_timeout(320)
        r2=await pg.evaluate(CHECK)
        await pg.wait_for_timeout(300)
        r3=await pg.evaluate(CHECK);r3x={'bad':r2['bad']+r3['bad'],'n':min(r2['n'],r3['n']),'R':r2['R'],'mid':r2['mid']}
        if shot:
            await pg.evaluate(SP);await pg.wait_for_timeout(250);await pg.screenshot(path=shot)
        return r1,r3x
    for k in range(2):
        r1,r2=await spawn(f'{OUT}/th_{name}_story{k}.png');res[f'story{k}']=[r1,r2]
    # boss bar
    await pg.evaluate("toHub();startMode('story',{ch:0,noTalk:1});G.si=2;G.startStage()");await pg.wait_for_timeout(1500);await pg.evaluate("TALK&&TALK.finish()");await pg.wait_for_timeout(1500);await pg.evaluate("TALK&&TALK.finish()");await pg.wait_for_timeout(400)
    r1,r2=await spawn(f'{OUT}/th_{name}_boss.png');res['boss']=[r1,r2,await pg.evaluate("!!G.boss&&!$('boss').classList.contains('hide')")]
    # world
    await pg.evaluate("toHub();openPanel('world')");await pg.wait_for_timeout(900);await pg.evaluate("TALK&&TALK.finish()");await pg.evaluate("G.p.x=2300");await pg.wait_for_timeout(2000)
    r1,r2=await spawn(f'{OUT}/th_{name}_world.png');res['world']=[r1,r2]
    ok=True
    for k,v in res.items():
        for r in v[1:2]:  # v[0] is 180 ms after spawn (still easing), not gated
            if r['bad'] or r['n']<3 or r['R']<3: ok=False
            if abs(r.get('mid') or 0)>0.5: ok=False
    print(name,'OK' if ok and not errs else 'FAIL',json.dumps(res,ensure_ascii=False),'ERR',errs[:3]);await ctx.close();return ok and not errs
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--autoplay-policy=no-user-gesture-required'])
        ok=all([await run(b,*s) for s in SIZES]);await b.close();print('ALL','OK' if ok else 'FAIL');sys.exit(0 if ok else 1)
asyncio.run(main())
