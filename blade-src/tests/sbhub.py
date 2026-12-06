# 大厅引导：推荐卡片 / 可点的当前目标 / 标题不溢出 / 大厅 toast 不压卡片。用法: python3 tests/sbhub.py <outdir>
import asyncio,json,os,sys
from playwright.async_api import async_playwright
OUT=sys.argv[1] if len(sys.argv)>1 else '/tmp';os.makedirs(OUT,exist_ok=True)
SIZES=[('se',667,375),('i14',844,390),('pm',932,430)]
URL=os.environ.get('SB','file://'+os.path.abspath('dist/index.html'))
CHK="""(()=>{const R=e=>e.getBoundingClientRect();const tiles=[...document.querySelectorAll('#hub .tile')];const rec=tiles.filter(t=>t.classList.contains('rec')).map(t=>t.dataset.id);
const ov=(A,B)=>Math.min(A.right,B.right)-Math.max(A.left,B.left)>2&&Math.min(A.bottom,B.bottom)-Math.max(A.top,B.top)>2;
const hl=[...document.querySelectorAll('#hub .hl h1,#hub .hl .sub,#hub .hl .goal,#hub .hl .smallbtn')];const bad=[];
for(const e of hl){const a=R(e);if(e.classList.contains('sub')&&e.scrollWidth>e.clientWidth+1)bad.push('subclip');for(const t of tiles)if(ov(a,R(t)))bad.push((e.className||e.tagName)+'/'+t.dataset.id)}
const off=[...hl,...tiles].filter(e=>{const a=R(e);return a.left<0||a.top<0||a.right>innerWidth+1||a.bottom>innerHeight+1}).map(e=>e.className||e.tagName);
const tags=[...document.querySelectorAll('#hub .rtag')].map(t=>{const a=R(t),b=R(t.parentElement);return a.left>=b.left-1&&a.right<=b.right+1&&a.top>=b.top-1});
const g=document.getElementById('goalB');return {rec,bad,off,tags,goalH:R(g).height,goalGo:g.classList.contains('go')}})()"""
async def run(b,name,w,h):
    ctx=await b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,is_mobile=True,has_touch=True)
    pg=await ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:m.type=='error' and errs.append(m.text))
    await pg.goto(URL);await pg.wait_for_timeout(2600)
    res={};ok=True
    def need(c,m):
        nonlocal ok
        if not c:ok=False;print(name,'FAIL',m)
    r=await pg.evaluate(CHK);res['fresh']=r
    need(r['rec']==['school'],'fresh rec school');need(not r['bad'] and not r['off'],'fresh overlap');need(all(r['tags']),'tag inside')
    need(await pg.evaluate("!document.getElementById('toast').classList.contains('on')"),'no intro toast')
    await pg.screenshot(path=f'{OUT}/hub_{name}_fresh.png')
    await pg.tap('#goalB');await pg.wait_for_timeout(400)
    need(await pg.evaluate("!document.getElementById('panel').classList.contains('hide')&&document.querySelector('#panel h2').textContent.includes('流')"),'goal opens school')
    await pg.evaluate("document.getElementById('pBack').click()");await pg.wait_for_timeout(300)
    await pg.evaluate("SV.school='PARRY';saveSV();renderHub()");r=await pg.evaluate(CHK);res['school']=r
    need(r['rec']==['story'] and not r['bad'] and not r['off'],'rec story')
    await pg.screenshot(path=f'{OUT}/hub_{name}_story.png')
    await pg.tap('#goalB');await pg.wait_for_timeout(400)
    need(await pg.evaluate("document.querySelector('#panel h2').textContent.includes('战')"),'goal opens story')
    await pg.evaluate("document.getElementById('pBack').click()");await pg.wait_for_timeout(300)
    await pg.evaluate("SV.world=Object.assign(SV.world||{},{started:1});saveSV();renderHub()");r=await pg.evaluate(CHK);res['world']=r
    need(r['rec']==['world'] and not r['bad'] and not r['off'],'rec world')
    await pg.evaluate("toast('魂玉不足')");await pg.wait_for_timeout(350)
    t=await pg.evaluate("(()=>{const a=document.getElementById('toast').getBoundingClientRect();return [...document.querySelectorAll('#hub .tile')].some(t=>{const b=t.getBoundingClientRect();return Math.min(a.right,b.right)-Math.max(a.left,b.left)>2&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>2})||a.bottom>innerHeight+1})()")
    need(not t,'hub toast not over tiles')
    await pg.screenshot(path=f'{OUT}/hub_{name}_world.png')
    # 进入游戏后 toast 回到原位
    await pg.evaluate("startMode('story',{ch:0,noTalk:1})");await pg.wait_for_timeout(500);await pg.evaluate("toast('测试')")
    need(await pg.evaluate("!document.getElementById('toast').classList.contains('low')"),'game toast top')
    await pg.evaluate("toHub()");await pg.wait_for_timeout(300)
    await pg.evaluate("SV.ch=CHAPTERS.length+1;SV.world.bossDone={a:1,b:1,c:1,d:1,e:1,f:1};renderHub()");r=await pg.evaluate(CHK)
    need(r['rec']==[] and not r['goalGo'],'no rec at end')
    need(not errs,'errors '+str(errs[:3]))
    print(name,'OK' if ok else 'FAIL',json.dumps(res,ensure_ascii=False)[:600])
    await ctx.close();return ok
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        rs=[await run(b,*s) for s in SIZES];await b.close()
    print('ALL OK' if all(rs) else 'FAILED');sys.exit(0 if all(rs) else 1)
asyncio.run(main())
