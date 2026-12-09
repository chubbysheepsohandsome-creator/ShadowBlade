# v29: 六境图传送 — tap a region on the world map strip whose shrine you have rested at → confirm sheet → travel there.
# usage: python3 tests/sbtravel.py <outdir>
import asyncio,os,sys
from playwright.async_api import async_playwright
OUT=sys.argv[1] if len(sys.argv)>1 else '/tmp/sbtravel';os.makedirs(OUT,exist_ok=True)
SIZES=[('se',667,375),('i14',844,390),('pm',932,430)]
URL=os.environ.get('SB','file://'+os.path.abspath('dist/index.html'))
RECT="(s)=>{const e=document.querySelector(s);if(!e||!e.offsetWidth)return null;const r=e.getBoundingClientRect();return [r.left,r.top,r.right,r.bottom]}"
def onscr(r,w,h):return r and r[0]>=-1 and r[1]>=-1 and r[2]<=w+1 and r[3]<=h+1
def ov(a,b):return min(a[2],b[2])-max(a[0],b[0])>2 and min(a[3],b[3])-max(a[1],b[1])>2
async def clear_lvl(pg):
    for i in range(4):
        if await pg.evaluate("G.state==='LVL'"):await pg.evaluate("document.querySelector('#cards .card').click()");await pg.wait_for_timeout(300)
async def tap(pg,sel):
    r=await pg.evaluate(RECT,sel)
    await pg.touchscreen.tap((r[0]+r[2])/2,(r[1]+r[3])/2);await pg.wait_for_timeout(250)
async def open_map(pg):
    await clear_lvl(pg);await pg.evaluate("worldMap()");await pg.wait_for_timeout(350)
async def sheet(pg):
    return await pg.evaluate("(()=>{const s=document.querySelector('#wmap .wtps');if(!s)return null;return {t:s.textContent,go:!!s.querySelector('#wmTpGo')}})()")
async def run(b,name,w,h):
    ctx=await b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,is_mobile=True,has_touch=True)
    pg=await ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:m.type=='error' and errs.append(m.text))
    await pg.goto(URL);await pg.wait_for_timeout(2200);bad=[]
    await pg.evaluate("localStorage.clear();SV.world=null;SV.school='GALE';saveSV();toHub();openPanel('world')");await pg.wait_for_timeout(800);await pg.evaluate("TALK&&TALK.finish()");await pg.wait_for_timeout(300)
    await pg.evaluate("G.en.length=0;W_.spawnT=99;G.p.inv=99")
    # 1. fresh save: nothing lit → hint tells you to rest first; tapping a region explains, no travel button
    await pg.evaluate("const w=WS();w.shr={}");await open_map(pg)
    hint=await pg.evaluate("$('wmap').querySelector('.wtph').textContent")
    if '歇息' not in hint:bad.append(f'fresh hint {hint}')
    if await pg.evaluate("document.querySelectorAll('#wmap .rg.tp').length"):bad.append('fresh: cells marked travelable')
    await tap(pg,'#wmap .rg[data-i="1"]');s=await sheet(pg)
    if not s or s['go'] or '尚未' not in s['t']:bad.append(f'unlit sheet {s}')
    await tap(pg,'#wmTpNo')
    if await sheet(pg):bad.append('知道了 did not close')
    await tap(pg,'#wmClose')
    # 2. five shrines lit, gates open, standing in 雪岭 → travel to 竹林
    await pg.evaluate("const w=WS();for(const c of WORLD.camps)w.camps[c.id]='done';for(const b of ['oboro','genmei','enki','hyoga'])w.bossDone[b]=1;w.shr={0:1,1:1,2:1,3:1,4:1};w.lastShr=4;G.p.x=14000;G.p.y=GY;G.camX=clamp(G.p.x-G.W*.45,0,WORLD.R-G.W);G.soulRun=345;G.en.length=0");await pg.wait_for_timeout(500)
    await open_map(pg)
    n=await pg.evaluate("document.querySelectorAll('#wmap .rg.tp').length")
    if n!=5:bad.append(f'tp cells {n}')
    hint=await pg.evaluate("$('wmap').querySelector('.wtph').textContent")
    if '传送' not in hint:bad.append(f'hint {hint}')
    # layout: hint, strip, 返回 on screen; hint clear of the strip and of markers above it
    H=await pg.evaluate(RECT,'#wmap .wtph');B=await pg.evaluate(RECT,'#wmap .wbar');C=await pg.evaluate(RECT,'#wmClose')
    if not onscr(H,w,h) or not onscr(C,w,h):bad.append(f'map on-screen hint {H} close {C}')
    mk=await pg.evaluate("[...document.querySelectorAll('#wmap .wbar .m')].map(e=>{const r=e.getBoundingClientRect();return [r.left,r.top,r.right,r.bottom]})")
    if ov(H,B) or any(ov(H,m) for m in mk):bad.append('hint overlaps strip/markers')
    cells=await pg.evaluate("[...document.querySelectorAll('#wmap .rg')].map(e=>{const r=e.getBoundingClientRect();return [r.width,r.height]})")
    if min(c[0] for c in cells)<80 or min(c[1] for c in cells)<40:bad.append(f'cells too small {cells}')
    await pg.screenshot(path=f'{OUT}/{name}_map.png')
    await tap(pg,'#wmap .rg[data-i="1"]');s=await sheet(pg)
    if not s or not s['go'] or '竹林地藏' not in s['t']:bad.append(f'travel sheet {s}')
    G1=await pg.evaluate(RECT,'#wmTpGo');N1=await pg.evaluate(RECT,'#wmTpNo')
    if not onscr(G1,w,h) or not onscr(N1,w,h) or ov(G1,N1):bad.append(f'sheet buttons {G1} {N1}')
    if G1 and (G1[3]-G1[1]<44 or N1[3]-N1[1]<44):bad.append('sheet buttons < 44px')
    await pg.screenshot(path=f'{OUT}/{name}_sheet.png')
    # tap on the dim backdrop closes, map stays
    await pg.touchscreen.tap(8,h-8);await pg.wait_for_timeout(250)
    if await sheet(pg):bad.append('backdrop tap did not close')
    if await pg.evaluate("$('wmap').classList.contains('hide')"):bad.append('backdrop closed whole map')
    await tap(pg,'#wmap .rg[data-i="1"]');await tap(pg,'#wmTpGo');await pg.wait_for_timeout(700)
    r=await pg.evaluate("({st:G.state,x:G.p.x,reg:regAt(G.p.x),hid:$('wmap').classList.contains('hide'),last:WS().lastShr,soul:G.soulRun,pos:WS().pos,camps:Object.values(WS().camps).filter(v=>v==='done').length,toast:($('toast')||{}).textContent||'',cam:Math.round(G.p.x-G.camX)})")
    if r['st']!='PLAY' or r['x']!=3560 or r['reg']!=1 or not r['hid']:bad.append(f'travel result {r}')
    if r['last']!=4 or abs(r['soul']-345)>1 or r['pos']!=3560 or r['camps']!=7:bad.append(f'travel side effects {r}')
    if '竹林地藏' not in r['toast']:bad.append(f'toast {r["toast"]}')
    if not (0<r['cam']<w):bad.append(f'player off camera {r}')
    await pg.wait_for_timeout(900);await pg.screenshot(path=f'{OUT}/{name}_arrived.png')
    # 3. already next to that shrine → explains, no travel
    await open_map(pg);await tap(pg,'#wmap .rg[data-i="1"]');s=await sheet(pg)
    if not s or s['go'] or '附近' not in s['t']:bad.append(f'near sheet {s}')
    await tap(pg,'#wmTpNo');await tap(pg,'#wmClose')
    # 4. aggro enemy close → refused
    await pg.evaluate("G.p.x=8000;G.camX=clamp(G.p.x-G.W*.45,0,WORLD.R-G.W);G.en.length=0;const e=G.spawn('RONIN',{x:8200});e.aggro=true;e.in=1");await pg.wait_for_timeout(200)
    await open_map(pg);await tap(pg,'#wmap .rg[data-i="0"]');s=await sheet(pg)
    if not s or s['go'] or '敌人' not in s['t']:bad.append(f'enemy sheet {s}')
    await pg.screenshot(path=f'{OUT}/{name}_enemy.png')
    await tap(pg,'#wmTpNo');await tap(pg,'#wmClose')
    if await pg.evaluate("G.p.x")!=8000:bad.append('moved while refused')
    # 5. locked arena → refused
    await pg.evaluate("G.en.length=0;G.lock=[G.camX,G.camX+G.W]");await open_map(pg);await tap(pg,'#wmap .rg[data-i="0"]');s=await sheet(pg)
    if not s or s['go'] or '封锁' not in s['t']:bad.append(f'lock sheet {s}')
    await tap(pg,'#wmTpNo');await tap(pg,'#wmClose');await pg.evaluate("G.lock=null")
    # 6. travel back home, play on for a few seconds (spawns resume), buttons fine
    await open_map(pg);await tap(pg,'#wmap .rg[data-i="0"]');await tap(pg,'#wmTpGo');await pg.wait_for_timeout(400)
    r=await pg.evaluate("({x:G.p.x,st:G.state})")
    if r['x']!=320 or r['st']!='PLAY':bad.append(f'travel home {r}')
    await pg.evaluate("G.p.inv=0;W_.spawnT=Math.min(W_.spawnT,1)");await pg.wait_for_timeout(3500)
    ovb=await pg.evaluate("""(()=>{const ids=['bSlash','bParry','bJump','bDash','bArt','bTool','bHeal','bAct'];const r=ids.map(i=>[i,document.getElementById(i)]).filter(([i,e])=>e&&e.offsetWidth&&!e.classList.contains('hide')).map(([i,e])=>[i,e.getBoundingClientRect()]);const bad=[];for(let a=0;a<r.length;a++)for(let c=a+1;c<r.length;c++){const A=r[a][1],B=r[c][1];const ox=Math.min(A.right,B.right)-Math.max(A.left,B.left),oy=Math.min(A.bottom,B.bottom)-Math.max(A.top,B.top);if(ox>6&&oy>6)bad.push(r[a][0]+'/'+r[c][0])}return bad})()""")
    if ovb:bad.append(f'button overlap {ovb}')
    # 7. survives reload at the new spot
    await pg.evaluate("worldSave(G)");await pg.reload();await pg.wait_for_timeout(2000)
    p=await pg.evaluate("SV.world.pos")
    if abs(p-320)>400:bad.append(f'pos after reload {p}')
    print(name,'BAD' if bad or errs else 'OK',bad,errs[:3])
    await ctx.close();return not bad and not errs
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        ok=[await run(b,*s) for s in SIZES];await b.close()
    print('ALL OK' if all(ok) else 'FAIL');sys.exit(0 if all(ok) else 1)
asyncio.run(main())
