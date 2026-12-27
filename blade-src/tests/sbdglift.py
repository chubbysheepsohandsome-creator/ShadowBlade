# v70 危牌让位: a neighbour's HP bar (lifted to the second row) or its visible 精锐 text must not sit under the 「危 · 招式」 label;
# a lone or far-away 危 label stays where it was.
# usage: python3 tests/sbdglift.py <outdir> [html]
import asyncio,sys,os,json
from playwright.async_api import async_playwright
OUT=sys.argv[1] if len(sys.argv)>1 else '/tmp/sbdglift';os.makedirs(OUT,exist_ok=True)
HTML=os.path.abspath(sys.argv[2] if len(sys.argv)>2 else 'dist/index.html')
SIZES=[('se',667,375),('i14',844,390),('pm',932,430)]
PROBE="""(async()=>{await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
const D=G.en.filter(e=>e._dgR&&e._dgT===G.time&&!e._dgSk);const B=G.en.filter(e=>!e.boss&&e._vbR&&e._vbR[4]===G.time&&!(e._dgR&&e._dgT===G.time));let ov=[];
for(const d of D){const a=d._dgR;for(const o of B){const q=o._vbR,tx=o.elite&&!(o._dgHt>=G.time-.12)?(o.named?14:12):0,b=[q[0]-G.camX,q[1]-tx,q[2]-G.camX,q[3]];const w=Math.min(a[2],b[2])-Math.max(a[0],b[0]),h=Math.min(a[3],b[3])-Math.max(a[1],b[1]);if(w>.5&&h>1.5)ov.push([+w.toFixed(1),+h.toFixed(1)])}}
return {n:D.length,b:B.length,ov,dgY:D.map(d=>Math.round(d._dgR[3]-GY+d.h)),hid:B.map(o=>o.elite?+(o._dgHt>=G.time-.12):-1),bar:B.map(o=>Math.round(o._vbR[1]-GY+o.h))}})()"""
async def run(b,name,w,h,fails):
    ctx=await b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,is_mobile=True,has_touch=True)
    pg=await ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto('file://'+HTML);await pg.wait_for_timeout(2000)
    for mode in ['story','world']:
        if mode=='story':
            await pg.evaluate("SV.school='PARRY';saveSV();toHub();startMode('story',{ch:0,noTalk:1})");await pg.wait_for_timeout(2200)
        else:
            await pg.evaluate("toHub();openPanel('world')");await pg.wait_for_timeout(600);await pg.evaluate("TALK&&TALK.finish();G.p.x=2300");await pg.wait_for_timeout(500)
        for case in ['lift','elite','lone']:
            cnt=1 if case=='lone' else 2
            await pg.evaluate(f"""clearInterval(window._hold);G.p.inv=99;G.en=G.en.filter(e=>e.boss);while(G.en.length<{cnt})G.spawn('RONIN',{{x:G.p.x+200}});G.en.forEach((e,i)=>{{e.elite={'1' if case=='elite' else '0'}&&i===1;e.named=0}});
              window._hold=setInterval(()=>{{if(G.en.length>{cnt})G.en.length={cnt};G.shake=0;G.zoom=1;G.en.forEach((e,i)=>{{e.x=G.p.x+170+i*(window._d||0);e.vx=0;e.rcd=99;if(i===0){{e.st='WINDUP';e.atk='SWEEP';e.step={{k:'SWEEP'}};e.wT=.1;e.wD=99;e.stT=0;e.feint=0}}else if(e.st!=='IDLE'&&e.st!=='APPROACH'){{e.st='APPROACH';e.stT=0}}}});G.p.vx=0;G.p.inv=99}},8)""")
            await pg.wait_for_timeout(400)
            for d in ([0] if case=='lone' else [200,60,36,26,16,6,-16,-30]):
                await pg.evaluate(f"window._d={d}");await pg.wait_for_timeout(450)
                r=await pg.evaluate(PROBE);print(name,mode,case,d,json.dumps(r))
                if d in (16,0) or (case=='elite' and d==36): await pg.screenshot(path=f'{OUT}/{name}_{mode}_{case}_{d}.png')
                if r['n']!=1: fails.append(f'{name} {mode} {case} d={d}: {r["n"]} danger labels')
                if r['ov']: fails.append(f'{name} {mode} {case} d={d}: bar under 危 label {r["ov"]}')
                if case=='lone' and r['dgY'] and r['dgY'][0]!=-20: fails.append(f'{name} {mode} lone: label moved ({r["dgY"]})')
                if d==200 and r['dgY'] and r['dgY'][0]!=-20: fails.append(f'{name} {mode} {case} far: label moved ({r["dgY"]})')
    await pg.evaluate("clearInterval(window._hold)")
    if errs: fails.append(f'{name} pageerror {errs[:2]}')
    await ctx.close()
async def main():
    fails=[]
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        for s in SIZES: await run(b,*s,fails)
        await b.close()
    for f in fails: print('FAIL',f)
    print('PASS' if not fails else f'{len(fails)} FAIL')
asyncio.run(main())
