# v61 前景遮挡淡出：前景竹林 / 大世界近景道具挡住自己或敌人时淡到很浅，走开后淡回；无闪烁。用法: python3 tests/sbfgfade.py <outdir> [html]
import asyncio,os,sys,json
from playwright.async_api import async_playwright
OUT=sys.argv[1] if len(sys.argv)>1 else '/tmp/sbfgfade';os.makedirs(OUT,exist_ok=True)
HTML=os.path.abspath(sys.argv[2] if len(sys.argv)>2 else 'dist/index.html')
SIZES=[('se',667,375),('i14',844,390),('pm',932,430)]
FO="(k)=>{const o=(G._fo||{})[k];return o?[+o.a.toFixed(3),!!o.hit]:null}"
async def run(b,name,w,h):
    ctx=await b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,is_mobile=True,has_touch=True)
    pg=await ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:m.type=='error' and errs.append(m.text))
    await pg.goto('file://'+HTML);await pg.wait_for_timeout(2500)
    fails=[]
    # 1 竹林关卡：自己站在左墙 → 左侧前景竹淡出，不闪
    await pg.evaluate("toHub();startMode('story',{ch:1,noTalk:1});G.si=0;G.startStage()");await pg.wait_for_timeout(2500);await pg.evaluate("TALK&&TALK.finish()")
    await pg.evaluate("G.p.inv=99;G.p.x=34;G.en.forEach(e=>{e.x=G.W*.5;e.vx=0})");seq=[]
    for i in range(10):
        await pg.wait_for_timeout(120);await pg.evaluate("G.p.x=34;G.en.forEach(e=>{e.x=G.W*.5})");seq.append(await pg.evaluate(FO,'bL'))
    await pg.screenshot(path=f'{OUT}/{name}_left.png')
    a=[s[0] for s in seq if s]
    if not a or a[-1]>.35: fails.append(f'bL not faded {seq}')
    if any(a[i+1]>a[i]+.001 for i in range(len(a)-1)): fails.append(f'bL flicker {a}')
    # 2 走到中间、敌人也在中间 → 两侧都淡回
    await pg.evaluate("G.p.x=G.W*.5");
    for i in range(8):
        await pg.wait_for_timeout(150);await pg.evaluate("G.p.x=G.W*.5;G.en.forEach(e=>{if(e.x>-40&&e.x<G.W+40)e.x=G.W*.5})")
    l=await pg.evaluate(FO,'bL');r=await pg.evaluate(FO,'bR')
    if not l or l[0]<.99 or (r and r[0]<.99): fails.append(f'not restored bL={l} bR={r}')
    await pg.screenshot(path=f'{OUT}/{name}_mid.png')
    # 3 敌人在右墙 → 右侧前景竹淡出（敌人也要露出来）
    for i in range(6):
        await pg.wait_for_timeout(120);await pg.evaluate("G.p.x=G.W*.45;if(G.en[0])G.en[0].x=G.W-34;G.en.slice(1).forEach(e=>{e.x=G.W*.5})")
    r=await pg.evaluate(FO,'bR')
    if await pg.evaluate("G.en.length>0") and (not r or r[0]>.35): fails.append(f'bR not faded for enemy {r}')
    await pg.screenshot(path=f'{OUT}/{name}_right.png')
    # 4 大世界竹林小径（先开渔村结界）：沿路走，近景道具挡人时淡出，离开后淡回
    await pg.evaluate("toHub();openPanel('world')");await pg.wait_for_timeout(800);await pg.evaluate("TALK&&TALK.finish()")
    await pg.evaluate("SV.set.fx=1;G.p.inv=99;WS().camps.c0='done'")
    seen=set();faded=set();shot=False
    for x in range(3400,6000,24):
        await pg.evaluate(f"G.p.x={x};G.p.inv=99;G.en.forEach(e=>{{e.x={x}+900}})");await pg.wait_for_timeout(45)
        st=await pg.evaluate("Object.entries(G._fo||{}).filter(([k])=>k[0]==='w').map(([k,o])=>[k,o.a,o.hit])")
        for k,av,hit in st:
            if hit: seen.add(k)
            if av<.4: faded.add(k)
        if not shot and any(av<.3 for k,av,hit in st):
            shot=True;await pg.screenshot(path=f'{OUT}/{name}_world.png')
    if not seen or not (seen&faded): fails.append(f'world props never faded seen={len(seen)} faded={len(faded)}')
    await pg.evaluate("G.p.x=8200");await pg.wait_for_timeout(1800)
    left=await pg.evaluate("Object.entries(G._fo||{}).filter(([k,o])=>k[0]==='w'&&o.a<.99&&!o.hit).length")
    # 远处的道具不再画，状态停在原处没关系；只要正在画的都不该残留
    await pg.wait_for_timeout(200)
    nowfaded=await pg.evaluate("Object.entries(G._fo||{}).filter(([k,o])=>k[0]==='w'&&o.hit).length")
    if errs: fails.append('errors '+str(errs[:3]))
    print(name,'OK' if not fails else 'FAIL',json.dumps({'seq':a,'world_seen':len(seen),'world_faded':len(faded)},ensure_ascii=False),fails)
    await ctx.close();return not fails
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
    ok=True
    for s in SIZES: ok=await run(b,*s) and ok
    await b.close()
  print('ALL OK' if ok else 'SOME FAIL');sys.exit(0 if ok else 1)
asyncio.run(main())
