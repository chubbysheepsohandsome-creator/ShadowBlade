# 提示条（toast）位置：战斗中不压目标/HUD/按钮、结算/死亡/暂停/升级覆盖层上不压标题与按钮、两条并排、长句不出屏。用法: python3 tests/sbtoast.py <outdir>
import asyncio,json,sys,os
from playwright.async_api import async_playwright
OUT=sys.argv[1] if len(sys.argv)>1 else '/tmp/sbtoast';os.makedirs(OUT,exist_ok=True)
SIZES=[('se',667,375),('i14',844,390),('pm',932,430)]
URL=os.environ.get('SB','file://'+os.path.abspath('dist/index.html'))
# toast 与一组元素的重叠（>2px 才算）
OVL="""(sel)=>{const t=document.getElementById('toast');if(!t.classList.contains('on'))return ['not on'];const a=t.getBoundingClientRect();const bad=[];
if(a.left<-1||a.right>innerWidth+1||a.top<-1||a.bottom>innerHeight+1)bad.push('offscreen '+[a.left,a.top,a.right,a.bottom].map(Math.round));
for(const e of document.querySelectorAll(sel)){if(!e.offsetWidth||e.closest('.hide'))continue;const b=e.getBoundingClientRect();if(!b.width)continue;
const ox=Math.min(a.right,b.right)-Math.max(a.left,b.left),oy=Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top);if(ox>2&&oy>2)bad.push((e.id||e.className||e.tagName)+':'+(e.textContent||'').trim().slice(0,12))}return bad}"""
HUDSEL='#wave,#obj,#pl,#rt,#boss,#ctl button,#combo'
OVSEL=lambda ov:f'#{ov} h2,#{ov} h3,#{ov} button,#{ov} .st div,#{ov} .card,#{ov} p,#{ov} .hint'
async def run(b,name,w,h):
    ctx=await b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,is_mobile=True,has_touch=True,user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1')
    pg=await ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:m.type=='error' and errs.append('console '+m.text))
    await pg.goto(URL);await pg.wait_for_timeout(2500);bad=[]
    def need(c,m):
        if not c:bad.append(m)
    async def ov(sel):return await pg.evaluate(OVL,sel)
    # 1 大厅：仍在底部
    await pg.evaluate("toast('魂玉不足')");await pg.wait_for_timeout(300)
    need(await pg.evaluate("$('toast').classList.contains('low')"),'hub low')
    # 2 大世界：成就提示不压目标/HUD，挑战行暂时让位
    await pg.evaluate("toHub();openPanel('world')");await pg.wait_for_timeout(700);await pg.evaluate("TALK&&TALK.finish()")
    await pg.evaluate("G.p.x=1180");await pg.wait_for_timeout(600)
    await pg.evaluate("toast('🏆 成就达成：<b>初次打铁</b> · +50 魂玉')");await pg.wait_for_timeout(350)
    o=await ov(HUDSEL);need(not o,'world hud overlap %s'%o)
    need(await pg.evaluate("$('hud').classList.contains('toasting')&&getComputedStyle($('bnt')).opacity<.05"),'bnt yields')
    await pg.screenshot(path=f'{OUT}/{name}_world.png')
    # 3 两条并排：新的在上，旧的在下，都可读
    await pg.evaluate("toast('📜 军令完成：<b>完美弹刀 5</b> · +120 魂玉')");await pg.wait_for_timeout(300)
    r=await pg.evaluate("[...document.querySelectorAll('#toast>div')].map(d=>d.textContent)")
    need(len(r)==2 and '军令' in r[0] and '成就' in r[1],'stack %s'%r)
    o=await ov(HUDSEL);need(not o,'stack overlap %s'%o)
    await pg.screenshot(path=f'{OUT}/{name}_stack.png')
    # 同一句重复只刷新
    await pg.evaluate("toast('灵符不足');toast('灵符不足')");r=await pg.evaluate("document.querySelectorAll('#toast>div').length")
    need(r<=2,'repeat %s'%r)
    await pg.wait_for_timeout(3300)  # v54: #bnt 等提示条淡出完（+0.28s）再显形
    need(await pg.evaluate("!$('toast').classList.contains('on')&&!$('hud').classList.contains('toasting')&&getComputedStyle($('bnt')).opacity>.9"),'toast gone, bnt back')
    # 4 长句：换行、不出屏
    await pg.evaluate("toast('血月再战 · 讨平「剑圣·白鬓」· 用时 3:42（新纪录）· 首次讨平今日残魂 +1050 魂玉 · 明日可再领 · 这是一条特别长的提示，用来测试小屏幕上的换行')");await pg.wait_for_timeout(300)
    o=await ov(HUDSEL);need(not o,'long overlap %s'%o)
    hh=await pg.evaluate("$('toast').offsetHeight");need(hh<h*.35,'long too tall %s'%hh)
    await pg.screenshot(path=f'{OUT}/{name}_long.png')
    await pg.wait_for_timeout(2800)
    # 5 首领战：在首领血条下方
    await pg.evaluate("toHub();startMode('story',{ch:0,noTalk:1});G.si=2;G.startStage()");await pg.wait_for_timeout(900);await pg.evaluate("TALK&&TALK.finish()");await pg.wait_for_timeout(1200)
    await pg.evaluate("toast('名将 · 测试提示：看到刀光就弹刀')");await pg.wait_for_timeout(300)
    vis=await pg.evaluate("!$('boss').classList.contains('hide')");need(vis,'boss bar visible')
    o=await ov(HUDSEL);need(not o,'boss overlap %s'%o)
    await pg.screenshot(path=f'{OUT}/{name}_boss.png')
    await pg.wait_for_timeout(2800)
    # 6 覆盖层：死亡结算 / 关卡完成 / 暂停 / 升级
    await pg.evaluate("toHub();startMode('endless')");await pg.wait_for_timeout(600)
    await pg.evaluate("G.p.inv=0;G.p.hp=1;G.damage(9,'NORMAL')");await pg.wait_for_timeout(2000)
    await pg.evaluate("toast('🏆 成就达成：<b>初次打铁</b> · +50 魂玉')");await pg.wait_for_timeout(300)
    o=await ov(OVSEL('over'));need(not o,'dead overlap %s'%o)
    await pg.screenshot(path=f'{OUT}/{name}_dead.png')
    await pg.evaluate("toHub();startMode('story',{ch:0,noTalk:1})");await pg.wait_for_timeout(600)
    await pg.evaluate("G.stageWin()");await pg.wait_for_timeout(2200);await pg.evaluate("TALK&&TALK.finish()");await pg.wait_for_timeout(300)
    await pg.evaluate("toast('🏆 成就达成：<b>残火</b> · +200 魂玉')");await pg.wait_for_timeout(300)
    o=await ov(OVSEL('over'));need(not o,'result overlap %s'%o)
    await pg.screenshot(path=f'{OUT}/{name}_result.png')
    await pg.evaluate("toHub();startMode('story',{ch:0,noTalk:1})");await pg.wait_for_timeout(600)
    await pg.evaluate("G.pause&&G.pause()");await pg.wait_for_timeout(300)
    if await pg.evaluate("!$('pause').classList.contains('hide')"):
        await pg.evaluate("toast('已保存')");await pg.wait_for_timeout(300)
        o=await ov(OVSEL('pause')+',#pause #pauseIcons *');need(not o,'pause overlap %s'%o)
        await pg.screenshot(path=f'{OUT}/{name}_pause.png')
    else: bad.append('pause not shown')
    await pg.evaluate("$('resume').click()");await pg.wait_for_timeout(300)
    await pg.evaluate("G.levelUp()");await pg.wait_for_timeout(500)
    if await pg.evaluate("!$('lvl').classList.contains('hide')"):
        await pg.evaluate("toast('🏆 成就达成：<b>百炼</b> · +300 魂玉')");await pg.wait_for_timeout(300)
        o=await ov(OVSEL('lvl'));need(not o,'lvl overlap %s'%o)
        await pg.screenshot(path=f'{OUT}/{name}_lvl.png')
    else: print(name,'note: lvl screen not reached')
    need(not errs,'errors %s'%errs[:3])
    print(name,'PASS' if not bad else 'FAIL '+json.dumps(bad,ensure_ascii=False))
    await ctx.close();return not bad
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome');ok=True
    for s in SIZES: ok=await run(b,*s) and ok
    await b.close();sys.exit(0 if ok else 1)
asyncio.run(main())
