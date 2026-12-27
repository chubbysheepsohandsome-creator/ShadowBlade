# v68 斬 marker drawn on top of the crowd: a second enemy standing on a broken enemy must not cover its 斬 marker.
# usage: python3 tests/sbzanfront.py <outdir> [html]
import asyncio,sys,os,json
from playwright.async_api import async_playwright
OUT=sys.argv[1] if len(sys.argv)>1 else '/tmp/sbzanfront';os.makedirs(OUT,exist_ok=True)
HTML=os.path.abspath(sys.argv[2] if len(sys.argv)>2 else 'dist/index.html')
SIZES=[('se',667,375),('i14',844,390),('pm',932,430)]
# sample the marker disk (#b3122e) left and right of the glyph, in device pixels
PROBE="""(async()=>{await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));const e=G.en.find(e=>e.broken);if(!e)return null;
const cv=G.ctx.canvas,k=G.dpr*G.S,cx=(e.x-G.camX+(G.kx||0))*k,cy=(GY-e.h*.62)*k,d=G.ctx.getImageData(0,0,cv.width,cv.height).data,out=[];
for(const dx of [-11,-10,10,11])for(const dy of [-4,0,4]){const px=Math.round(cx+dx*k),py=Math.round(cy+dy*k),i=(py*cv.width+px)*4;out.push([d[i],d[i+1],d[i+2]])}
const ok=out.filter(p=>Math.abs(p[0]-179)<40&&p[1]<70&&Math.abs(p[2]-46)<40).length;return {ok,n:out.length,zoom:G.zoom,px:out.slice(0,3)}})()"""
async def run(b,name,w,h,fails):
    ctx=await b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,is_mobile=True,has_touch=True)
    pg=await ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto('file://'+HTML);await pg.wait_for_timeout(2000)
    for mode in ['story','world']:
        if mode=='story':
            await pg.evaluate("SV.school='PARRY';saveSV();toHub();startMode('story',{ch:0,noTalk:1})");await pg.wait_for_timeout(2200)
        else:
            await pg.evaluate("toHub();openPanel('world')");await pg.wait_for_timeout(600);await pg.evaluate("TALK&&TALK.finish();G.p.x=2300");await pg.wait_for_timeout(500)
        await pg.evaluate("""G.p.inv=99;G.en=G.en.filter(e=>!e.boss);while(G.en.length<3)G.spawn('RONIN',{x:G.p.x+200});
          G.en.forEach((e,i)=>{e.rcd=99;e.x=G.p.x+150+(i>1?220:0)});G.posture(G.en[0],9999);
          window._hold=setInterval(()=>{G.shake=0;G.zoom=1;G.en.forEach((e,i)=>{e.x=G.p.x+150+(i>1?220:0)+(i==1?(window._d||0):0);e.vx=0;e.rcd=99;if(!e.broken&&e.st!=='IDLE'&&e.st!=='APPROACH'){e.st='APPROACH';e.stT=0}});G.p.vx=0;G.p.inv=99},8)""")
        await pg.wait_for_timeout(500)
        rs=[]
        for d in [-60,-45,-30,-15,0,15,30,45]:
            await pg.evaluate(f"window._d={d}");await pg.wait_for_timeout(120)
            r=await pg.evaluate(PROBE);r['d']=d;rs.append(r)
            if d==15: await pg.screenshot(path=f'{OUT}/{name}_{mode}.png')
        r=min(rs,key=lambda x:x['ok'] if x else -1)
        # control: the covering enemy is also drawn (same x) so marker must still be visible
        await pg.evaluate("clearInterval(window._hold)")
        print(name,mode,json.dumps(r))
        if not r or r['ok']<r['n']-2: fails.append(f'{name} {mode}: 斬 marker covered {r}')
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
