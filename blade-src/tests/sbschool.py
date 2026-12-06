# 流派面板在手机上：四张卡的「修习此道」按钮不用滚动就完整可见、够大、不压文字；点卡片任意处即可修习；战役「未解锁」不折行
import asyncio,json,sys,os
from playwright.async_api import async_playwright
SIZES=[('se',667,375),('i14',844,390),('pm',932,430)]
OUT=sys.argv[1] if len(sys.argv)>1 else '/tmp'
CHK="""(()=>{const pb=document.querySelector('#panel .pb');const P=pb.getBoundingClientRect();const cards=[...document.querySelectorAll('.school .item')];
const r=cards.map(c=>{const b=c.querySelector('.pick').getBoundingClientRect();const ps=[...c.querySelectorAll('p,.art,small')].map(e=>e.getBoundingClientRect().bottom);
return {k:c.dataset.k,btop:b.top,bbot:b.bottom,h:b.height,w:b.width,cw:c.getBoundingClientRect().width,txt:Math.max(...ps),vis:b.top>=P.top-1&&b.bottom<=Math.min(P.bottom,innerHeight)+1&&b.left>=0&&b.right<=innerWidth+1,label:c.querySelector('.pick').textContent,on:c.querySelector('.pick').classList.contains('on')}});
return {scroll:pb.scrollTop,r}})()"""
async def run(b,name,w,h):
    ctx=await b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,is_mobile=True,has_touch=True,user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1')
    pg=await ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto('file://'+os.path.abspath('dist/index.html'));await pg.wait_for_timeout(2000)
    await pg.evaluate("localStorage.clear()");await pg.reload();await pg.wait_for_timeout(2000)
    fails=[]
    sch=await pg.evaluate("SV.school||null")
    if sch:fails.append('fresh save has school '+str(sch))
    await pg.evaluate("toHub();openPanel('school')");await pg.wait_for_timeout(400)
    c=await pg.evaluate(CHK)
    for x in c['r']:
        if not x['vis']:fails.append(f"{x['k']} button not fully visible {x['btop']:.0f}-{x['bbot']:.0f}")
        if x['h']<36:fails.append(f"{x['k']} button {x['h']:.0f}px tall")
        if x['txt']>x['btop']+1:fails.append(f"{x['k']} text runs under button")
        if x['label']!='修习此道' or x['on']:fails.append(f"{x['k']} fresh label {x['label']}")
    await pg.screenshot(path=f'{OUT}/school_{name}_fresh.png')
    # 真实触摸：点卡片标题区（不是按钮）
    for k,lab in [('GALE','居合'),('LIGHTNING','雷鸣')]:
        box=await pg.evaluate(f"(()=>{{const r=document.querySelector('.school .item[data-k={k}] .art').getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]}})()")
        await pg.touchscreen.tap(box[0],box[1]);await pg.wait_for_timeout(350)
        s=await pg.evaluate("SV.school");c=await pg.evaluate(CHK)
        ons=[x['k'] for x in c['r'] if x['on']]
        if s!=k or ons!=[k]:fails.append(f"tap {k}: SV={s} on={ons}")
        sel=[x for x in c['r'] if x['k']==k][0]
        if '已修此道' not in sel['label']:fails.append(f"{k} label {sel['label']}")
        if not all(x['vis'] for x in c['r']):fails.append(f"after tap {k} some button hidden")
    # 点按钮本身也行
    btn=await pg.evaluate("(()=>{const r=document.querySelector('.school .item[data-k=SHURA] .pick').getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()")
    await pg.touchscreen.tap(btn[0],btn[1]);await pg.wait_for_timeout(350)
    if await pg.evaluate("SV.school")!='SHURA':fails.append('button tap failed')
    # 再点已修的不变
    await pg.touchscreen.tap(btn[0],btn[1]);await pg.wait_for_timeout(300)
    if await pg.evaluate("SV.school")!='SHURA':fails.append('re-tap changed school')
    await pg.screenshot(path=f'{OUT}/school_{name}_pick.png')
    # 持久化
    await pg.reload();await pg.wait_for_timeout(1800)
    if await pg.evaluate("SV.school")!='SHURA':fails.append('not persisted')
    # 推荐 tile 已移到战役
    rec=await pg.evaluate("(()=>{toHub();const t=document.querySelector('.tile.rec');return t?t.textContent:''})()")
    if '战役' not in rec.replace(' ',''):fails.append('rec tile after pick: '+rec)
    # 战役：锁定按钮单行
    await pg.evaluate("openPanel('story')");await pg.wait_for_timeout(300)
    lk=await pg.evaluate("[...document.querySelectorAll('.ch .bigbtn.s:disabled')].map(b=>{const lh=parseFloat(getComputedStyle(b).lineHeight)||parseFloat(getComputedStyle(b).fontSize)*1.3;const r=document.createRange();r.selectNodeContents(b);const ls=new Set([...r.getClientRects()].map(x=>Math.round(x.top)));return {lines:ls.size,ow:b.scrollWidth>b.clientWidth+1}})")
    bad=[x for x in lk if x['lines']>1 or x['ow']]
    if not lk:fails.append('no locked buttons')
    if bad:fails.append(f'locked label wraps/overflows {len(bad)}')
    await pg.screenshot(path=f'{OUT}/school_{name}_story.png')
    print(name,'OK' if not fails and not errs else 'FAIL',fails,errs[:3])
    await ctx.close();return not fails and not errs
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
    ok=[await run(b,*s) for s in SIZES];await b.close()
    print('ALL OK' if all(ok) else 'FAILED');sys.exit(0 if all(ok) else 1)
asyncio.run(main())
