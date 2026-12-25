# v50: the big canvas stamp of 神闪 (and 斩/崩/踏…) used to print over an NPC name tag and its quest 「!」 for ~0.5 s.
# Now a tag whose rect (incl. the 「!/?」 mark) overlaps a live stamp eases to faint and comes back after.
# v62: the 斩 stamp goes on the rightmost tag (tags under the touch buttons now slide left, so a fixed +400 can miss them).
# Floating texts are cleared so only the stamp can cause the fade. usage: python3 tests/sbtagstamp.py [outdir]
import asyncio,json,sys,os
from playwright.async_api import async_playwright
SIZES=[('se',667,375),('i14',844,390),('pm',932,430)]
OUT=sys.argv[1] if len(sys.argv)>1 else '/tmp'
URL=os.environ.get('SB','file://'+os.path.abspath('dist/index.html'))
ST="""(()=>{const R=G._tagR||[];const S=G.stamps.filter(s=>s._r&&!s.banner);let over=0,bad=[];for(const r of R){let hit=false;for(const s of S){const q=s._r;if(Math.min(q[2],r[2])-Math.max(q[0],r[0])>1&&Math.min(q[3],r[3])-Math.max(q[1],r[1])>1)hit=true}
 if(hit){over++;if(r[4]>%s)bad.push('not faded '+r[4].toFixed(2))}else if(r[4]<.5)bad.push('free tag faded '+r[4].toFixed(2))}return {over,bad,stamps:S.length,tags:R.length}})()"""
async def run(b,name,w,h):
    ctx=await b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,is_mobile=True,has_touch=True)
    pg=await ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:m.type=='error' and errs.append(m.text))
    await pg.goto(URL);await pg.wait_for_timeout(2500);fails=[];res={}
    await pg.evaluate("toHub();openPanel('world')");await pg.wait_for_timeout(900);await pg.evaluate("TALK&&TALK.finish()")
    for nid in ['sayo','smith','elder']:
        mk=await pg.evaluate(f"(()=>{{const n=WORLD.npcs.find(n=>n.id==='{nid}');G.p.x=n.x;return questMark('{nid}')}})()");await pg.wait_for_timeout(1500)
        # a real 神闪 right under the tag, then drop the floating texts so only the stamp is left
        await pg.evaluate("G.p.inv=0;G.p.dodgeAt=G.time;G.p.nmAt=null;G.nearMiss('NORMAL',{x:G.p.x+60});G.texts.length=0;(()=>{const R=(G._tagR||[]).slice().sort((a,b)=>b[2]-a[2])[0];G.stamp('斩',R&&R[2]>G.W*.55?G.camX-(G.kx||0)+(R[0]+R[2])/2:G.p.x+400,GY-150,'#e11d48',78)})()")
        await pg.wait_for_timeout(90);await pg.evaluate("G.texts.length=0")
        await pg.wait_for_timeout(150);r0=await pg.evaluate(ST%'.55')
        await pg.screenshot(path=f'{OUT}/ts_{name}_{nid}.png')
        await pg.wait_for_timeout(1600);g=await pg.evaluate("(()=>({st:G.stamps.length,low:(G._tagR||[]).filter(r=>r[4]<.99).length,tags:(G._tagR||[]).length}))()")
        res[nid]={'mark':mk,'live':r0,'after':g}
        if r0['stamps']<1 or r0['over']<1 or r0['bad']:fails.append(nid+' live '+json.dumps(r0,ensure_ascii=False))
        if g['st'] or g['low'] or g['tags']<1:fails.append(nid+' after '+json.dumps(g))
    await ctx.close();return res,fails,errs
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--autoplay-policy=no-user-gesture-required'])
        ok=True
        for n,w,h in SIZES:
            r,f,e=await run(b,n,w,h);print(n,'FAIL' if f or e else 'OK',json.dumps(r,ensure_ascii=False),f,e[:3]);ok=ok and not f and not e
        await b.close();print('ALL OK' if ok else 'FAILED');sys.exit(0 if ok else 1)
asyncio.run(main())
