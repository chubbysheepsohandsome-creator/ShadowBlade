# v27: 遗魂 — open-world death leaves the lost 魂玉 where you fell; walk back to pick it up, die again and it is gone.
# usage: python3 tests/sbdrop.py <outdir>
import asyncio,os,sys
from playwright.async_api import async_playwright
OUT=sys.argv[1] if len(sys.argv)>1 else '/tmp/sbdrop';os.makedirs(OUT,exist_ok=True)
SIZES=[('se',667,375),('i14',844,390),('pm',932,430)]
URL=os.environ.get('SB','file://'+os.path.abspath('dist/index.html'))
HOOK="""(()=>{const c=document.querySelector('canvas');const x=c.getContext('2d');if(!x._ft){x._ft=x.fillText;x.fillText=function(t,...r){(window._TX=window._TX||[]).push(String(t));return x._ft.call(this,t,...r)}}window._TX=[]})()"""
OV="""(()=>{const ids=['bSlash','bParry','bJump','bDash','bArt','bTool','bHeal','bAct'];const r=ids.map(i=>[i,document.getElementById(i)]).filter(([i,e])=>e&&e.offsetWidth&&!e.classList.contains('hide')).map(([i,e])=>[i,e.getBoundingClientRect()]);const bad=[];for(let a=0;a<r.length;a++)for(let c=a+1;c<r.length;c++){const A=r[a][1],B=r[c][1];const ox=Math.min(A.right,B.right)-Math.max(A.left,B.left),oy=Math.min(A.bottom,B.bottom)-Math.max(A.top,B.top);if(ox>6&&oy>6)bad.push(r[a][0]+'/'+r[c][0])}return bad})()"""
MAPOV="""(()=>{const ms=[...document.querySelectorAll('#wmap .wbar .m')].map(e=>[e.className+':'+e.textContent,e.getBoundingClientRect()]);const bad=[];for(let a=0;a<ms.length;a++)for(let b=a+1;b<ms.length;b++){const A=ms[a][1],B=ms[b][1];const ox=Math.min(A.right,B.right)-Math.max(A.left,B.left),oy=Math.min(A.bottom,B.bottom)-Math.max(A.top,B.top);if(ox>1.5&&oy>1.5)bad.push(ms[a][0]+' / '+ms[b][0])}const h=document.querySelector('#wmap h2').getBoundingClientRect(),sl=document.querySelector('#wmap .m.sl');const r=sl&&sl.getBoundingClientRect();return {bad,sl:!!sl,clearTitle:!sl||r.top>=h.bottom-1,sld:!!document.querySelector('#wmap .sld'),close:(()=>{const b=$('wmClose').getBoundingClientRect();return b.bottom<=innerHeight+1&&b.top>=0})()}})()"""
async def die(pg):
    for i in range(4):
        if await pg.evaluate("G.state==='LVL'"):await pg.evaluate("document.querySelector('#cards .card').click()");await pg.wait_for_timeout(300)
    await pg.evaluate("G.p.inv=0;G.p.hp=1;G.damage(9,'NORMAL')");await pg.wait_for_timeout(2400)
async def run(b,name,w,h):
    ctx=await b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,is_mobile=True,has_touch=True)
    pg=await ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:m.type=='error' and errs.append(m.text))
    await pg.goto(URL);await pg.wait_for_timeout(2200);bad=[]
    await pg.evaluate("SV.school='PARRY';saveSV();toHub();openPanel('world')");await pg.wait_for_timeout(800);await pg.evaluate("TALK&&TALK.finish()");await pg.wait_for_timeout(300)
    # open gate 0 so the bamboo region is reachable
    await pg.evaluate("const w=WS();w.camps.c0='done';w.main=Math.max(w.main,1);w.lastShr=0;G.p.x=2900;G.soulRun=800;G.en.length=0");await pg.wait_for_timeout(400)
    await die(pg)
    s=await pg.evaluate("({d:WS().drop,sr:Math.round(G.soulRun),x:G.p.x,st:G.state,obj:$('obj').textContent})")
    print(name,'after death',s)
    if not s['d'] or s['d']['v']!=400 or abs(s['d']['x']-2900)>2:bad.append(f'drop wrong {s}')
    if s['sr']!=400:bad.append(f'soulRun after death {s}')
    if '遗魂' not in s['obj'] or '▶' not in s['obj']:bad.append(f'tracker not pointing to drop {s["obj"]}')
    # persistence over reload
    await pg.reload();await pg.wait_for_timeout(2000)
    d2=await pg.evaluate("SV.world&&SV.world.drop")
    if not d2 or d2['v']!=400:bad.append(f'drop not saved {d2}')
    await pg.evaluate("toHub();openPanel('world')");await pg.wait_for_timeout(800);await pg.evaluate("TALK&&TALK.finish()");await pg.wait_for_timeout(300)
    # near: drawn + plate + minimap; screenshot
    await pg.evaluate("G.p.x=2760;G.p.face=1;G.en.length=0");await pg.wait_for_timeout(700)
    await pg.evaluate(HOOK);await pg.wait_for_timeout(300)
    tx=await pg.evaluate("window._TX.slice()")
    if '遗魂 · 400' not in tx:bad.append('plate not drawn')
    ov=await pg.evaluate(OV)
    if ov:bad.append(f'button overlap {ov}')
    await pg.screenshot(path=f'{OUT}/{name}_drop.png')
    # map
    await pg.evaluate("worldMap()");await pg.wait_for_timeout(300)
    mr=await pg.evaluate(MAPOV)
    if not mr['sl'] or not mr['sld'] or mr['bad'] or not mr['clearTitle'] or not mr['close']:bad.append(f'map {mr}')
    await pg.screenshot(path=f'{OUT}/{name}_map.png');await pg.evaluate("$('wmClose').click()");await pg.wait_for_timeout(200)
    # walk onto it -> pickup
    sr0=await pg.evaluate("Math.round(G.soulRun)")
    await pg.evaluate("G.p.x=2895;G.p.y=GY");await pg.wait_for_timeout(500)
    s=await pg.evaluate("({d:WS().drop,sr:Math.round(G.soulRun),obj:$('obj').textContent,sv:SV.world.drop})")
    if s['d'] or s['sr']!=sr0+400 or s['sv']:bad.append(f'pickup failed {s}')
    if '遗魂' in s['obj']:bad.append('tracker still on drop')
    await pg.wait_for_timeout(200);await pg.screenshot(path=f'{OUT}/{name}_pickup.png')
    await pg.evaluate(HOOK);await pg.wait_for_timeout(300)
    if any(t.startswith('遗魂 ·') for t in await pg.evaluate("window._TX.slice()")):bad.append('plate drawn after pickup')
    # second death without pickup -> old remnant gone, new one placed
    await pg.evaluate("G.p.x=3000;G.soulRun=600");await die(pg)
    a=await pg.evaluate("WS().drop")
    await pg.evaluate("G.p.x=2200;G.soulRun=100");await die(pg)
    b2=await pg.evaluate("({d:WS().drop,sr:Math.round(G.soulRun)})")
    if not a or a['v']!=300 or not b2['d'] or b2['d']['v']!=50 or abs(b2['d']['x']-2200)>2:bad.append(f'second death {a} {b2}')
    # death with nothing carried clears the old remnant, places none
    await pg.evaluate("G.p.x=2300;G.soulRun=0");await die(pg)
    if await pg.evaluate("WS().drop"):bad.append('drop with 0 souls')
    # boss lair death -> remnant outside the arena (before the lair trigger)
    await pg.evaluate("const w=WS();w.bossDone={};G.p.x=6040;G.soulRun=400;G.en.length=0");await pg.wait_for_timeout(900);await pg.evaluate("TALK&&TALK.finish()");await pg.wait_for_timeout(900)
    lk=await pg.evaluate("!!G.lock&&!!W_.lair")
    if not lk:bad.append('lair did not start')
    await die(pg)
    d=await pg.evaluate("WS().drop")
    if not d or d['x']>=6000:bad.append(f'lair drop inside arena {d}')
    await pg.evaluate(f"G.p.x={d['x'] if d else 5920}+4;G.p.y=GY");await pg.wait_for_timeout(500)
    st=await pg.evaluate("({d:WS().drop,lock:!!G.lock})")
    if st['d'] or st['lock']:bad.append(f'lair drop pickup {st}')
    # spar / rematch deaths never touch the remnant
    await pg.evaluate("G.p.x=2500;G.soulRun=200");await die(pg)
    keep=await pg.evaluate("WS().drop")
    print(name,'keep',keep,await pg.evaluate("({st:G.state,x:G.p.x,hp:G.p.hp,lock:!!G.lock,sr:G.soulRun})"))
    await pg.evaluate("W_.spar=1;G.p.x=4000");await die(pg)
    k2=await pg.evaluate("WS().drop")
    if not keep or not k2 or k2['x']!=keep['x']:bad.append(f'spar death touched remnant {keep} {k2}')
    if errs:bad.append('errors %s'%errs[:3])
    await ctx.close();return bad
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--autoplay-policy=no-user-gesture-required'])
        allbad=[]
        for n,w,h in SIZES:
            r=await run(b,n,w,h);print(n,'BAD' if r else 'OK',r);allbad+=r
        await b.close()
        print('RESULT','FAIL' if allbad else 'PASS')
asyncio.run(main())
