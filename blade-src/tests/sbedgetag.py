# v83 屏外来敌牌不压大世界名牌：SE/i14/PM。用法 python3 tests/sbedgetag.py [outdir] [html]
# 渔村四位 NPC（村长/源五郎/阿竹/小夜）旁、右边与左边画面外有敌人 → 边缘牌亮着，且不与任何名牌（含「！」）重叠
import asyncio,sys,os,json
from playwright.async_api import async_playwright
OUT=sys.argv[1] if len(sys.argv)>1 else '/tmp/sbedgetag';os.makedirs(OUT,exist_ok=True)
HTML=os.path.abspath(sys.argv[2] if len(sys.argv)>2 else 'dist/index.html')
SIZES=[('se',667,375),('i14',844,390),('pm',932,430)]
PLATE="""(()=>{const E=G._eg,S=G.S,W=G.W,r=[];if(!E)return r;for(const sd of['l','r']){const o=E[sd];if(!o||o.a<.3)continue;const m=14/S,pw=36/S,x0=sd==='l'?m:(E.xr!=null?E.xr:W-m-pw),cy=sd==='l'?E.yl:E.y;r.push({sd,r:[x0-11/S,cy-E.h/2-8/S,x0+pw+11/S,cy+E.h/2]})}return r})()"""
async def run(b,name,w,h,npc,sd):
    ctx=await b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,is_mobile=True,has_touch=True)
    pg=await ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto('file://'+HTML);await pg.wait_for_timeout(2500)
    await pg.evaluate("SV.school='GALE';saveSV();toHub();startMode('world')");await pg.wait_for_timeout(1200)
    await pg.evaluate("TALK&&TALK.finish()");await pg.wait_for_timeout(500)
    res=[]
    bad=[]
    await pg.evaluate("([id,dx])=>{const g=G,n=WORLD.npcs.find(o=>o.id===id);g.en.length=0;g.p.x=n.x+dx;g.p.vx=0;g.p.inv=99}",[npc,-140 if sd=='r' else 140]);await pg.wait_for_timeout(1500)
    for dx in ([-140,-90,-40,0,40] if sd=='r' else [140,200,260,320]):
      await pg.evaluate("""([id,dx,SD])=>{const g=G,n=WORLD.npcs.find(o=>o.id===id);g.en.length=0;g.p.x=n.x+dx;g.p.vx=0;g.p.inv=99;g.p.face=SD==='r'?1:-1;const e=g.spawn('RONIN',{x:SD==='r'?g.camX+g.W+400:g.camX-400});e.aggro=true;e.in=1;e.sp=0}""",[npc,dx,sd])
      for i in range(10 if dx not in (-140,140) else 22):
        await pg.evaluate("""([id,dx,SD])=>{const g=G,n=WORLD.npcs.find(o=>o.id===id);g.p.x=n.x+dx;g.p.vx=0;if(!g.en.length){const e=g.spawn('RONIN',{x:SD==='r'?g.camX+g.W+120:g.camX-120});e.aggro=true;e.in=1}for(const e of g.en){e.sp=0;e.vx=0;e.wd=99;e.x=SD==='r'?g.camX+g.W+120:g.camX-120}}""",[npc,dx,sd]);await pg.wait_for_timeout(70)
      o=await pg.evaluate("(P)=>{const T=G._tagR||[],bad=[];for(const p of P)for(const q of T){const r=p.r;if(Math.min(q[2],r[2])-Math.max(q[0],r[0])>1&&Math.min(q[3],r[3])-Math.max(q[1],r[1])>1)bad.push(p.sd+':'+q.map(v=>Math.round(v)))}return {act:!document.getElementById('bAct').classList.contains('hide'),xr:G._eg.xr,plates:P.map(p=>p.sd+p.r.map(Math.round)),bad}}",await pg.evaluate(PLATE))
      if not any(p.startswith(sd) for p in o['plates']):bad.append((dx,'no plate'))
      if o['bad']:bad.append((dx,o['bad']))
      if dx in (0,200):await pg.screenshot(path=f'{OUT}/edgetag_{name}_{npc}_{sd}.png')
    ok=not bad and not errs
    print(name,npc,sd,'OK' if ok else 'FAIL',json.dumps(bad[:3],ensure_ascii=False),'ERR',errs[:2]);await ctx.close();return ok
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome');ok=True
    for n,w,h in SIZES:
      for npc in ['sayo','merchant','smith','elder']:
        for sd in ['r','l']:ok=await run(b,n,w,h,npc,sd) and ok
    await b.close();print('ALL OK' if ok else 'SOME FAIL');sys.exit(0 if ok else 1)
asyncio.run(main())
