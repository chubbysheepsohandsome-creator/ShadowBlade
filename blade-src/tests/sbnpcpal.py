# v41: civilian/companion NPCs must use a palette variant (face, headband, belt, shading) instead of a flat '#rrggbb' silhouette,
# in the world and in dialogue portraits. Usage: python3 tests/sbnpcpal.py <outdir>
import asyncio,json,sys,os
from playwright.async_api import async_playwright
OUT=sys.argv[1] if len(sys.argv)>1 else '/tmp'
URL=os.environ.get('SB','file://'+os.path.abspath('dist/index.html'))
SIZES=[('se',667,375),('i14',844,390),('pm',932,430)]
IDS=['smith','jubei','mumei','okiku','take']
# distinct colours of the frame canvas a variant produces (flat tint = 1 colour)
NCOL="(v)=>{const c=frameCv('_1',v),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data,s=new Set();for(let i=0;i<d.length;i+=4)if(d[i+3]>200)s.add((d[i]>>4)+','+(d[i+1]>>4)+','+(d[i+2]>>4));return s.size}"
async def run(b,name,w,h):
  ctx=await b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,is_mobile=True,has_touch=True)
  pg=await ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:m.type=='error' and errs.append(m.text))
  await pg.goto(URL);await pg.wait_for_timeout(2500);bad=[]
  wv=json.loads(await pg.evaluate("JSON.stringify(WV)"))
  for k in IDS:
    v=wv[k].rstrip('~')
    if v.startswith('#'):bad.append('flat '+k)
    elif not await pg.evaluate(f"!!VARS['{v}']"):bad.append('novar '+k)
    n=await pg.evaluate(f"({NCOL})('{wv[k]}')")
    if n<12:bad.append(f'fewcol {k} {n}')
  if await pg.evaluate("WV.take.endsWith('~')||WV.jubei.endsWith('~')||WV.mumei.endsWith('~')"):bad.append('swordsman stripped')
  # portraits
  for k in IDS:
    n=await pg.evaluate(f"(()=>{{const cv=document.createElement('canvas');cv.width=cv.height=220;portrait(cv,'{k}');const d=cv.getContext('2d').getImageData(0,0,220,220).data,s=new Set();for(let i=0;i<d.length;i+=4)if(d[i+3]>200)s.add((d[i]>>4)+','+(d[i+1]>>4)+','+(d[i+2]>>4));return s.size}})()")
    if n<12:bad.append(f'flatport {k} {n}')
  await pg.evaluate("SV.school='GALE';saveSV();toHub();openPanel('world')");await pg.wait_for_timeout(800);await pg.evaluate("TALK&&TALK.finish()");await pg.wait_for_timeout(300)
  await pg.evaluate("const w=WS();for(const c of WORLD.camps)w.camps[c.id]='done';for(const b of ['oboro','genmei','enki','hyoga'])w.bossDone[b]=1;for(const n of WORLD.named)w.named[n.id]=1;w.main=5;w.shr={0:1,1:1,2:1,3:1,4:1,5:1}")
  for k in IDS:
    await pg.evaluate(f"const x=WORLD.npcs.find(n=>n.id==='{k}').x;G.p.x=x-150;G.p.vx=0;for(const e of G.en)if(!e.boss)e.hp=0;G.en=G.en.filter(e=>e.hp>0);G.boss=null");await pg.wait_for_timeout(900)
    await pg.screenshot(path=f'{OUT}/npcpal_{name}_{k}.png')
  await pg.evaluate("G.state='TALK';talk([['smith','好刀！可惜钢不行。'],['take','刀要先正，再求快。']],()=>{G.state='PLAY'})");await pg.wait_for_timeout(700)
  await pg.screenshot(path=f'{OUT}/npcpal_{name}_talk.png')
  await pg.evaluate("TALK&&TALK.finish()");await pg.wait_for_timeout(300)
  print(name,json.dumps({'bad':bad,'errs':errs}),flush=True);await ctx.close();return not bad and not errs
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome');ok=True
    for s in SIZES:ok=await run(b,*s) and ok
    await b.close();print('PASS' if ok else 'FAIL');sys.exit(0 if ok else 1)
asyncio.run(main())
