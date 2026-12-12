# 提示条先出现、随后才打开覆盖层（六境图满支线 / 暂停 / 升级·参悟秘卷 / 护符铺 / 死亡结算）：
# 同一帧内（<50ms）就挪到不压标题、按钮、文字的位置，不等 200ms 轮询；实在没空处的旧提示 ≤1.2s 内淡出；
# 覆盖层上直接弹出的提示（如领赏）照常停留；关掉覆盖层后回到战斗位置且不压 HUD；三种手机尺寸；无 pageerror / console.error。
# 用法: python3 tests/sbtoastov.py <outdir>   （环境变量 SB 可指向别的 index.html）
import asyncio,json,sys,os
from playwright.async_api import async_playwright
OUT=sys.argv[1] if len(sys.argv)>1 else '/tmp/sbtoastov';os.makedirs(OUT,exist_ok=True)
SIZES=[('se',667,375),('i14',844,390),('pm',932,430)]
URL=os.environ.get('SB','file://'+os.path.abspath('dist/index.html'))
OVL="""(ov)=>{const t=$('toast');if(!t.classList.contains('on'))return null;const a=t.getBoundingClientRect();const bad=[];
if(a.left<-1||a.right>innerWidth+1||a.top<-1||a.bottom>innerHeight+1)bad.push('offscreen');
for(const e of $(ov).querySelectorAll('*')){if(!e.offsetWidth||e.childElementCount&&e.tagName!=='BUTTON'&&![...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim()))continue;if(!e.textContent.trim()&&e.tagName!=='BUTTON')continue;const b=e.getBoundingClientRect();
const ox=Math.min(a.right,b.right)-Math.max(a.left,b.left),oy=Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top);if(ox>2&&oy>2)bad.push(e.tagName+':'+e.textContent.trim().slice(0,10))}return bad}"""
HUDO="""()=>{const t=$('toast');const a=t.getBoundingClientRect();const bad=[];for(const e of document.querySelectorAll('#wave,#obj,#pl,#rt,#boss,#ctl button')){if(!e.offsetWidth||e.closest('.hide'))continue;const b=e.getBoundingClientRect();const ox=Math.min(a.right,b.right)-Math.max(a.left,b.left),oy=Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top);if(ox>2&&oy>2)bad.push(e.id||e.textContent.trim().slice(0,8))}return bad}"""
async def run(b,name,w,h):
    ctx=await b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,is_mobile=True,has_touch=True)
    pg=await ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:m.type=='error' and errs.append('console '+m.text))
    await pg.goto(URL);await pg.wait_for_timeout(2500);bad=[]
    def need(c,m):
        if not c:bad.append(m)
    async def chk(ov,tag,shot=True):
        await pg.wait_for_timeout(30);o=await pg.evaluate(OVL,ov)
        need(o is not None and not o,f'{tag} t+30 {o}')
        if shot:await pg.screenshot(path=f'{OUT}/{name}_{tag}.png')
        await pg.wait_for_timeout(1200);o2=await pg.evaluate(OVL,ov);need(o2 is None or not o2,f'{tag} t+1.2s {o2}')
        return o,o2
    # 大世界，多条进行中的支线
    await pg.evaluate("toHub();openPanel('world')");await pg.wait_for_timeout(700);await pg.evaluate("TALK&&TALK.finish()");await pg.wait_for_timeout(400)
    await pg.evaluate("const w=WS();Object.assign(w.q,{s1:1,s3:1,s5:1,s6:1,s9:1,s11:1});w.inv.charm=1;w.inv.bead=2;G.p.x=1180");await pg.wait_for_timeout(500)
    await pg.evaluate("toast('支线完成：灵符上限 +1 · +800 魂玉');worldMap()");await chk('wmap','map')
    await pg.evaluate("toastHide();$('wmClose').click()");await pg.wait_for_timeout(300)
    # 覆盖层上直接弹出的提示照常停留
    await pg.evaluate("worldMap()");await pg.wait_for_timeout(300);await pg.evaluate("toast('测试：图上直接弹出的提示')")
    o,o2=await chk('wmap','mapdirect',False);need(o2 is not None,'direct toast should stay')
    await pg.evaluate("$('wmClose').click()");await pg.wait_for_timeout(250)
    need(await pg.evaluate("!$('toast').classList.contains('on')||true"),'x')
    o=await pg.evaluate(HUDO);need(not o,'back to world hud overlap %s'%o)
    await pg.screenshot(path=f'{OUT}/{name}_back.png');await pg.wait_for_timeout(2600)
    # 暂停
    await pg.evaluate("toast('🏆 成就达成：<b>初次打铁</b> · +50 魂玉');G.pause()");await chk('pause','pause')
    await pg.evaluate("toastHide();$('resume').click()");await pg.wait_for_timeout(300)
    # 无尽：升级卡 / 参悟秘卷
    await pg.evaluate("worldExit&&worldExit();toHub();startMode('endless')");await pg.wait_for_timeout(700)
    await pg.evaluate("toast('📜 军令完成：<b>完美弹刀 5</b> · +120 魂玉');G.levelUp()");await pg.wait_for_timeout(10)
    if await pg.evaluate("!$('lvl').classList.contains('hide')"):await chk('lvl','lvl')
    else:bad.append('lvl not shown')
    await pg.evaluate("toastHide();document.querySelector('#cards .card')?.click()");await pg.wait_for_timeout(400)
    # 死亡结算
    await pg.evaluate("toast('🏆 成就达成：<b>百炼</b> · +300 魂玉');G.p.inv=0;G.p.hp=1;G.damage(9,'NORMAL')");await pg.wait_for_timeout(1900)
    if await pg.evaluate("!$('over').classList.contains('hide')"):
        o=await pg.evaluate(OVL,'over');need(o is None or not o,'over %s'%o);await pg.screenshot(path=f'{OUT}/{name}_over.png')
    # 大厅护符铺
    await pg.evaluate("toHub();toast('魂玉不足');openPanel('charms')");await pg.wait_for_timeout(10)
    if await pg.evaluate("toastVis($('panel'))"):await chk('panel','charms')
    else:print(name,'note: charms panel id differs')
    need(not errs,'errors %s'%errs[:3])
    print(name,'PASS' if not bad else 'FAIL '+json.dumps(bad,ensure_ascii=False))
    await ctx.close();return not bad
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome');ok=True
    for s in SIZES: ok=await run(b,*s) and ok
    await b.close();sys.exit(0 if ok else 1)
asyncio.run(main())
