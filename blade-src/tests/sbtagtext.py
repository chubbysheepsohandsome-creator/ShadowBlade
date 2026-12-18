# 浮字（神闪 / 架势回复 / 伤害数）落在大世界 NPC 名牌上时，名牌淡到很浅，字读得清；字消失后名牌恢复。用法: python3 tests/sbtagtext.py [outdir]
import asyncio,json,sys,os
from playwright.async_api import async_playwright
SIZES=[('se',667,375),('i14',844,390),('pm',932,430)]
OUT=sys.argv[1] if len(sys.argv)>1 else '/tmp'
URL=os.environ.get('SB','file://'+os.path.abspath('dist/index.html'))
CHECK="""(TH=>{const R=G._tagR||[];const bad=[];let over=0;for(const r of R){let hit=false;for(const t of G.texts){const q=t._r;if(!q)continue;if(Math.min(q[2],r[2])-Math.max(q[0],r[0])>1&&Math.min(q[3],r[3])-Math.max(q[1],r[1])>1)hit=true}
  if(hit){over++;if(r[4]>TH)bad.push('tag not faded '+r.slice(0,5).map(v=>+v.toFixed(2)))}else if(r[4]<.5&&!r[5])bad.push('free tag faded '+r.slice(0,5).map(v=>+v.toFixed(2)))}
 const H=G.hudRects();for(const t of G.texts){if(!t._r)continue;for(const r of H){const ox=Math.min(t._r[2],r[2])-Math.max(t._r[0],r[0]),oy=Math.min(t._r[3],r[3])-Math.max(t._r[1],r[1]);if(ox>1&&oy>1)bad.push('HUD '+t.t)}}
 return {bad,over,n:G.texts.filter(t=>t._r).length,tags:R.length}})"""
GONE="""(()=>({n:G.texts.length,low:(G._tagR||[]).filter(r=>r[4]<.99).length,tags:(G._tagR||[]).length}))()"""
# player stands right next to an NPC; a real 神闪 (dash + nearMiss) plus damage numbers at the tag row
SP="""(()=>{G.texts.length=0;G.p.inv=0;G.p.dodgeAt=G.time;G.p.nmAt=null;G.nearMiss('NORMAL',{x:G.p.x+60});G.text(%d,GY-112,'37','#fff');G.text(%d,GY-118,'弹刀','#fde047',1.1);return G.texts.length})()"""
async def run(b,name,w,h):
    ctx=await b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,is_mobile=True,has_touch=True)
    pg=await ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:m.type=='error' and errs.append(m.text))
    await pg.goto(URL);await pg.wait_for_timeout(2500);res={};ok=True
    await pg.evaluate("toHub();openPanel('world')");await pg.wait_for_timeout(900);await pg.evaluate("TALK&&TALK.finish()")
    for nid,dx in [('smith',30),('merchant',-20),('sayo',0)]:
        nx=await pg.evaluate(f"(()=>{{const n=WORLD.npcs.find(n=>n.id==='{nid}');G.p.x=n.x+{dx};return n.x}})()");await pg.wait_for_timeout(1500)
        cnt=await pg.evaluate(SP%(nx,nx+40))
        await pg.wait_for_timeout(240)
        r0=await pg.evaluate(CHECK,.5)
        await pg.wait_for_timeout(260)
        r1=await pg.evaluate(CHECK,.3)
        await pg.wait_for_timeout(350)
        r2=await pg.evaluate(CHECK,.3)
        await pg.evaluate(SP%(nx,nx+40));await pg.wait_for_timeout(160);await pg.screenshot(path=f'{OUT}/tt_{name}_{nid}.png')
        await pg.wait_for_timeout(2500);g=await pg.evaluate(GONE)
        res[nid]={'cnt':cnt,'r0':r0,'r1':r1,'r2':r2,'gone':g}
        for r in (r0,r1,r2):
            if r['bad'] or r['tags']<1 or r['n']<3: ok=False
        if r0['over']<1 or g['n'] or g['low'] or g['tags']<1: ok=False
    print(name,'OK' if ok and not errs else 'FAIL',json.dumps(res,ensure_ascii=False),'ERR',errs[:3]);await ctx.close();return ok and not errs
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--autoplay-policy=no-user-gesture-required'])
        ok=all([await run(b,*s) for s in SIZES]);await b.close();print('ALL','OK' if ok else 'FAIL');sys.exit(0 if ok else 1)
asyncio.run(main())
