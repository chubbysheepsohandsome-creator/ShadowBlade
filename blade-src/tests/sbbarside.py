# v69 side-by-side HP bars: enemies standing close together must not have their HP/posture bars overlap.
# usage: python3 tests/sbbarside.py <outdir> [html]
import asyncio,sys,os,json
from playwright.async_api import async_playwright
OUT=sys.argv[1] if len(sys.argv)>1 else '/tmp/sbbarside';os.makedirs(OUT,exist_ok=True)
HTML=os.path.abspath(sys.argv[2] if len(sys.argv)>2 else 'dist/index.html')
SIZES=[('se',667,375),('i14',844,390),('pm',932,430)]
PROBE="""(async()=>{await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
const R=G.en.filter(e=>!e.boss&&e._vbR&&e._vbR[4]===G.time).map(e=>e._vbR.slice(0,4));let ov=[];
for(let i=0;i<R.length;i++)for(let j=i+1;j<R.length;j++){const a=R[i],b=R[j];const w=Math.min(a[2],b[2])-Math.max(a[0],b[0]),h=Math.min(a[3],b[3])-Math.max(a[1],b[1]);if(w>0.5&&h>0.5)ov.push([i,j,+w.toFixed(1),+h.toFixed(1)])}
return {x:G.en.map(e=>Math.round(e.x)),n:R.length,ov,w:R.map(r=>Math.round(r[2]-r[0]-2)),y:R.map(r=>Math.round(r[1]+1-GY))}})()"""
async def run(b,name,w,h,fails):
    ctx=await b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,is_mobile=True,has_touch=True)
    pg=await ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto('file://'+HTML);await pg.wait_for_timeout(2000)
    for mode in ['story','world']:
        if mode=='story':
            await pg.evaluate("SV.school='PARRY';saveSV();toHub();startMode('story',{ch:0,noTalk:1})");await pg.wait_for_timeout(2200)
        else:
            await pg.evaluate("toHub();openPanel('world')");await pg.wait_for_timeout(600);await pg.evaluate("TALK&&TALK.finish();G.p.x=2300");await pg.wait_for_timeout(500)
        for cnt in [2,3]:
            await pg.evaluate(f"""clearInterval(window._hold);G.p.inv=99;G.en=G.en.filter(e=>e.boss);while(G.en.length<{cnt})G.spawn('RONIN',{{x:G.p.x+200}});
              window._hold=setInterval(()=>{{if(G.en.length>{cnt})G.en.length={cnt};G.shake=0;G.zoom=1;G.en.forEach((e,i)=>{{e.x=G.p.x+170+i*(window._d||0);e.vx=0;e.rcd=99;if(e.st!=='IDLE'&&e.st!=='APPROACH'){{e.st='APPROACH';e.stT=0}}}});G.p.vx=0;G.p.inv=99}},8)""")
            await pg.wait_for_timeout(400)
            for d in [200,200,60,46,36,26,16,6,0]:
                await pg.evaluate(f"window._d={d}");await pg.wait_for_timeout(450)
                r=await pg.evaluate(PROBE);print(name,mode,cnt,d,json.dumps(r))
                if d in (16,0) and cnt==2: await pg.screenshot(path=f'{OUT}/{name}_{mode}_{cnt}_{d}.png')
                if d==16 and cnt==3: await pg.screenshot(path=f'{OUT}/{name}_{mode}_{cnt}_{d}.png')
                if r['n']!=cnt: fails.append(f'{name} {mode} n={cnt} d={d}: only {r["n"]} bars')
                if r['ov'] and not (cnt==3 and d==0): fails.append(f'{name} {mode} n={cnt} d={d}: bars overlap {r["ov"]}')
                if d==200 and min(abs(a-b) for i,a in enumerate(r['x']) for b in r['x'][i+1:])>=60 and (any(x!=46 for x in r['w']) or len(set(r['y']))!=1): fails.append(f'{name} {mode} n={cnt} far apart: bars changed {r}')
                if min(r['w'] or [46])<26: fails.append(f'{name} {mode} n={cnt} d={d}: bar too narrow {r["w"]}')
        await pg.evaluate("clearInterval(window._hold)")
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
