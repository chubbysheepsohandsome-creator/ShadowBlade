# v67 处决时限环: a broken enemy's 斬 marker and the 处决 button show the time left to execute.
# usage: python3 tests/sbexring.py <outdir> [html]
import asyncio,sys,os,json
from playwright.async_api import async_playwright
OUT=sys.argv[1] if len(sys.argv)>1 else '/tmp/sbexring';os.makedirs(OUT,exist_ok=True)
HTML=os.path.abspath(sys.argv[2] if len(sys.argv)>2 else 'dist/index.html')
SIZES=[('se',667,375),('i14',844,390),('pm',932,430)]
async def run(b,name,w,h,fails):
    ctx=await b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,is_mobile=True,has_touch=True)
    pg=await ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto('file://'+HTML);await pg.wait_for_timeout(2000)
    for mode in ['story','world','boss']:
        if mode=='story':
            await pg.evaluate("SV.school='PARRY';saveSV();toHub();startMode('story',{ch:0,noTalk:1})");await pg.wait_for_timeout(2200)
            await pg.evaluate("G.p.inv=99;G.en.forEach((e,i)=>{e.x=G.p.x+130+i*260;e.rcd=99});G.posture(G.en[0],9999)")
        elif mode=='world':
            await pg.evaluate("toHub();openPanel('world')");await pg.wait_for_timeout(600);await pg.evaluate("TALK&&TALK.finish();G.p.x=2300")
            await pg.wait_for_timeout(300)
            await pg.evaluate("G.p.inv=99;G.spawn&&0;const e=G.en.find(e=>!e.boss)||null;window._t=e;if(e){e.x=G.p.x+140;G.posture(e,9999)}")
            if not await pg.evaluate("!!window._t"):
                await pg.evaluate("G.p.x=2500");await pg.wait_for_timeout(800)
                await pg.evaluate("G.p.inv=99;const e=G.en.find(e=>!e.boss);window._t=e;if(e){e.x=G.p.x+140;G.posture(e,9999)}")
        else:
            await pg.evaluate("toHub();startMode('story',{ch:0,noTalk:1});G.si=2;G.startStage()");await pg.wait_for_timeout(2500)
            await pg.evaluate("TALK&&TALK.finish();G.p.inv=99;G.boss.x=G.p.x+160;G.posture(G.boss,9999)")
        await pg.wait_for_timeout(300)
        r0=await pg.evaluate("(()=>{const b=$('bSlash'),e=G.en.find(e=>e.broken);return {exec:b.classList.contains('exec'),ex:+getComputedStyle(b).getPropertyValue('--ex'),late:b.classList.contains('late'),brkD:e&&e.brkD,bf:e&&e._bf,ring:getComputedStyle(b,'::after').content}})()")
        await pg.screenshot(path=f'{OUT}/{name}_{mode}_a.png')
        await pg.wait_for_timeout(1800)
        r1=await pg.evaluate("(()=>{const b=$('bSlash'),e=G.en.find(e=>e.broken);return {exec:b.classList.contains('exec'),ex:+getComputedStyle(b).getPropertyValue('--ex'),late:b.classList.contains('late'),bf:e&&e._bf}})()")
        await pg.evaluate("const e=G.en.find(e=>e.broken);if(e)e.stT=.9");await pg.wait_for_timeout(150)
        r2=await pg.evaluate("(()=>{const b=$('bSlash'),e=G.en.find(e=>e.broken);return {exec:b.classList.contains('exec'),ex:+getComputedStyle(b).getPropertyValue('--ex'),late:b.classList.contains('late'),bf:e&&e._bf}})()")
        await pg.screenshot(path=f'{OUT}/{name}_{mode}_late.png')
        await pg.wait_for_timeout(1300)
        r3=await pg.evaluate("(()=>{const b=$('bSlash');return {exec:b.classList.contains('exec'),late:b.classList.contains('late'),broken:G.en.some(e=>e.broken)}})()")
        print(name,mode,json.dumps([r0,r1,r2,r3]))
        def chk(c,m):
            if not c: fails.append(f'{name} {mode}: {m}')
        chk(r0['exec'] and r0['brkD']==4.5 and r0['ex']>0.85 and not r0['late'] and r0['ring'] not in ('none',''),'start ring')
        chk(r0['bf'] is not None and r0['bf']>0.85,'marker ring start')
        chk(r1['exec'] and 0.35<r1['ex']<0.7 and r1['bf']<0.7 and not r1['late'],'ring drains')
        chk(r2['exec'] and r2['late'] and r2['ex']<0.25,'late red')
        chk(not r3['exec'] and not r3['late'] and not r3['broken'],'cleared after window')
    # pause: ring must not drain while paused
    if errs: fails.append(f'{name} pageerror {errs[:3]}')
    await ctx.close()
async def main():
  fails=[]
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
    for s in SIZES: await run(b,*s,fails)
    await b.close()
  for f in fails: print('FAIL',f)
  print('OK' if not fails else f'{len(fails)} FAIL')
  sys.exit(1 if fails else 0)
asyncio.run(main())
