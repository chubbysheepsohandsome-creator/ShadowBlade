# v28: 六境残碑 — one readable stone stele per open-world region (lore + 魂玉), all six → closing lines + bonus.
# usage: python3 tests/sbstele.py <outdir>
import asyncio,os,sys
from playwright.async_api import async_playwright
OUT=sys.argv[1] if len(sys.argv)>1 else '/tmp/sbstele';os.makedirs(OUT,exist_ok=True)
SIZES=[('se',667,375),('i14',844,390),('pm',932,430)]
URL=os.environ.get('SB','file://'+os.path.abspath('dist/index.html'))
HOOK="""(()=>{const c=document.querySelector('canvas');const x=c.getContext('2d');if(!x._ft){x._ft=x.fillText;x.fillText=function(t,...r){const m=this.getTransform();(window._TX=window._TX||[]).push([String(t),r[0],r[1],m.a,m.e,m.f]);return x._ft.call(this,t,...r)}}window._TX=[]})()"""
OV="""(()=>{const ids=['bSlash','bParry','bJump','bDash','bArt','bTool','bHeal','bAct'];const r=ids.map(i=>[i,document.getElementById(i)]).filter(([i,e])=>e&&e.offsetWidth&&!e.classList.contains('hide')).map(([i,e])=>[i,e.getBoundingClientRect()]);const bad=[];for(let a=0;a<r.length;a++)for(let c=a+1;c<r.length;c++){const A=r[a][1],B=r[c][1];const ox=Math.min(A.right,B.right)-Math.max(A.left,B.left),oy=Math.min(A.bottom,B.bottom)-Math.max(A.top,B.top);if(ox>6&&oy>6)bad.push(r[a][0]+'/'+r[c][0])}const off=r.filter(([i,R])=>R.left<0||R.top<0||R.right>innerWidth+1||R.bottom>innerHeight+1).map(x=>x[0]);return bad.concat(off.map(o=>'off:'+o))})()"""
# screen rect of the stele tag (canvas fillText in device px → css px) vs on-screen buttons
TAGOV="""(()=>{const cv=document.querySelector('canvas'),R=cv.getBoundingClientRect(),sx=R.width/cv.width,sy=R.height/cv.height;const t=(window._TX||[]).filter(a=>a[0].startsWith('残碑'));if(!t.length)return {n:0};const a=t[t.length-1];const X=(a[3]*a[1]+a[4])*sx+R.left,Y=(a[3]*a[2]+a[5])*sy+R.top,hw=34,hh=9;
 const ids=['bSlash','bParry','bJump','bDash','bArt','bTool','bHeal','bAct','obj','pause','bMap'];const hit=[];for(const i of ids){const e=document.getElementById(i);if(!e||!e.offsetWidth||e.classList.contains('hide'))continue;const B=e.getBoundingClientRect();if(X+hw>B.left+4&&X-hw<B.right-4&&Y+hh>B.top+4&&Y-hh<B.bottom-4)hit.push(i)}return {n:t.length,x:Math.round(X),y:Math.round(Y),hit,txt:a[0]}})()"""
MAPOV="""(()=>{const el=document.getElementById('wmap');const s=el.querySelector('.stl');const c=document.getElementById('wmClose');if(!s)return {ok:0};const A=s.getBoundingClientRect(),C=c.getBoundingClientRect();return {ok:1,txt:s.textContent,vis:A.bottom<=innerHeight+1&&A.top>=0,close:C.bottom<=innerHeight+1&&C.top>=0,over:A.bottom>C.top+2&&A.top<C.bottom}})()"""
async def clear_lvl(pg):
    for i in range(4):
        if await pg.evaluate("G.state==='LVL'"):await pg.evaluate("document.querySelector('#cards .card').click()");await pg.wait_for_timeout(300)
async def go_to(pg,x):
    await clear_lvl(pg)
    await pg.evaluate(f"G.en.length=0;for(const id in W_.active)delete W_.active[id];W_.spawnT=99;G.p.x={x}-20;G.p.y=GY;G.p.face=1;G.p.inv=9;G.camX=clamp(G.p.x-G.W*.45,0,WORLD.R-G.W)");await pg.wait_for_timeout(500)
async def run(b,name,w,h):
    ctx=await b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,is_mobile=True,has_touch=True)
    pg=await ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:m.type=='error' and errs.append(m.text))
    await pg.goto(URL);await pg.wait_for_timeout(2200);bad=[]
    await pg.evaluate("SV.school='GALE';saveSV();toHub();openPanel('world')");await pg.wait_for_timeout(800);await pg.evaluate("TALK&&TALK.finish()");await pg.wait_for_timeout(300)
    # open every gate so all six regions are reachable
    await pg.evaluate("const w=WS();for(const c of WORLD.camps)w.camps[c.id]='done';for(const n of WORLD.named)w.named[n.id]=1;for(const b of ['oboro','genmei','enki','hyoga'])w.bossDone[b]=1;w.main=5;w.shr={0:1,1:1,2:1,3:1,4:1,5:1}")
    st=await pg.evaluate("WORLD.steles.map(s=>({id:s.id,x:s.x,r:regAt(s.x)}))")
    if sorted(s['r'] for s in st)!=[0,1,2,3,4,5]:bad.append(f'not one stele per region {st}')
    # no stele sits on another interactable
    clash=await pg.evaluate("WORLD.steles.filter(s=>[...WORLD.npcs.map(n=>n.x),...WORLD.shrines.map(n=>n.x),...WORLD.lamps.map(n=>n.x),...WORLD.lairs.map(n=>n.x+130),...WORLD.items.map(n=>n.x),...WORLD.gates.map(n=>n.x)].some(x=>Math.abs(x-s.x)<150)).map(s=>s.id)")
    if clash:bad.append(f'stele too close to other objects {clash}')
    soul0=await pg.evaluate("G.soulRun=0;0")
    for i,s in enumerate(st):
        await go_to(pg,s['x']+20)
        a=await pg.evaluate("({near:W_.near&&W_.near.k,txt:$('bAct').textContent,hid:$('bAct').classList.contains('hide')})")
        if a['near']!='stele' or '读碑' not in a['txt'] or a['hid']:bad.append(f'{s["id"]} act button {a}')
        ov=await pg.evaluate(OV)
        if ov:bad.append(f'{s["id"]} button overlap {ov}')
        await pg.evaluate(HOOK);await pg.wait_for_timeout(250)
        tg=await pg.evaluate(TAGOV)
        if not tg['n'] or tg['hit'] or tg.get('txt')!='残碑':bad.append(f'{s["id"]} tag {tg}')
        if i in (0,5):await pg.screenshot(path=f'{OUT}/{name}_{s["id"]}_near.png')
        if i in (0,3):
            await pg.evaluate(f"G.p.x={s['x']}-150;G.camX=clamp(G.p.x-G.W*.45,0,WORLD.R-G.W)");await pg.wait_for_timeout(400);await pg.screenshot(path=f'{OUT}/{name}_{s["id"]}_approach.png')
            await pg.evaluate(f"G.p.x={s['x']};G.camX=clamp(G.p.x-G.W*.45,0,WORLD.R-G.W)");await pg.wait_for_timeout(400)
        sr=await pg.evaluate("G.soulRun")
        await pg.evaluate("worldInteract()");await pg.wait_for_timeout(500)
        t=await pg.evaluate("({st:G.state,talk:!$('talk').classList.contains('hide'),txt:$('tText').textContent,ctl:$('ctl').classList.contains('hide')})")
        if t['st']!='TALK' or not t['talk'] or not t['ctl']:bad.append(f'{s["id"]} talk not open {t}')
        if i==1:await pg.wait_for_timeout(600);await pg.evaluate("TALK.next()");await pg.wait_for_timeout(1500);await pg.screenshot(path=f'{OUT}/{name}_{s["id"]}_read.png')
        # tap through every line like a player would (tap on the talk box)
        for k in range(16):
            if not await pg.evaluate("!!TALK"):break
            box=await pg.evaluate("(()=>{const r=$('talk').getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()")
            await pg.touchscreen.tap(box[0],box[1]);await pg.wait_for_timeout(60)
            await pg.touchscreen.tap(box[0],box[1]);await pg.wait_for_timeout(60)
            if i==5 and k==7 and await pg.evaluate("!!TALK"):await pg.screenshot(path=f'{OUT}/{name}_end_lines.png')
        await pg.wait_for_timeout(1200);await clear_lvl(pg)
        r=await pg.evaluate("({st:G.state,n:stelesRead(WS()),sr:G.soulRun,ctl:$('ctl').classList.contains('hide'),toast:($('toast')||{}).textContent||''})")
        want=200+(1200 if i==5 else 0)
        if r['st']!='PLAY' or r['ctl'] or r['n']!=i+1 or round(r['sr']-sr)!=want:bad.append(f'{s["id"]} after read {r} want +{want}')
        if i==5:await pg.screenshot(path=f'{OUT}/{name}_final_toast.png')
        # v75: 「拓碑人」成就与「六境残碑尽读」叠成两行同时显示，成就不再把尽读那条顶掉
        if i==5 and ('尽读' not in r['toast'] or '拓碑人' not in r['toast']):bad.append(f'final toast {r["toast"]}')
        if i==5:await pg.wait_for_timeout(300);await pg.screenshot(path=f'{OUT}/{name}_all_done.png')
        await pg.evaluate(HOOK);await pg.wait_for_timeout(250)
        tg=await pg.evaluate(TAGOV)
        if tg.get('txt')!='残碑 · 已读':bad.append(f'{s["id"]} tag after read {tg}')
    # an aggro enemy close by blocks reading (same rule as lamps / rematch)
    await go_to(pg,st[2]['x']+10)
    await pg.evaluate("const e=G.spawn('RONIN',{x:G.p.x+200});e.aggro=true");await pg.wait_for_timeout(100)
    await pg.evaluate("worldInteract()");await pg.wait_for_timeout(300)
    r=await pg.evaluate("({st:G.state,talk:!!TALK,toast:($('toast')||{}).textContent||''})")
    if r['st']!='PLAY' or r['talk'] or '敌人' not in r['toast']:bad.append(f'read with enemy near {r}')
    await pg.evaluate("G.en.length=0")
    # re-read: same text, no reward
    sr=await pg.evaluate("G.soulRun")
    await go_to(pg,st[0]['x']+10);await pg.evaluate("worldInteract()");await pg.wait_for_timeout(300);await pg.evaluate("TALK&&TALK.finish()");await pg.wait_for_timeout(300)
    r=await pg.evaluate("({st:G.state,sr:G.soulRun})")
    if r['st']!='PLAY' or r['sr']!=sr:bad.append(f'reread {r} {sr}')
    # not readable while an arena is locked (button hidden)
    await clear_lvl(pg)
    await pg.evaluate("G.lock=[G.p.x-300,G.p.x+300]");await pg.wait_for_timeout(300)
    if not await pg.evaluate("$('bAct').classList.contains('hide')"):bad.append('读碑 shown while locked')
    await pg.evaluate("G.lock=null");await pg.wait_for_timeout(200)
    # map line + persistence over reload
    await clear_lvl(pg)
    await pg.evaluate("worldMap()");await pg.wait_for_timeout(300)
    m=await pg.evaluate(MAPOV)
    if not m['ok'] or '6/6' not in m['txt'] or not m['vis'] or not m['close'] or m['over']:bad.append(f'map {m}')
    await pg.screenshot(path=f'{OUT}/{name}_map.png');await pg.evaluate("$('wmClose')&&$('wmClose').click()")
    await pg.evaluate("worldSave(G)");await pg.reload();await pg.wait_for_timeout(2000)
    n=await pg.evaluate("Object.keys((SV.world&&SV.world.steles)||{}).length")
    if n!=6:bad.append(f'not saved {n}')
    # fresh save: map says 0/6 with the hint, and the first read toast mentions the six regions
    await pg.evaluate("delete SV.world.steles;saveSV();toHub();openPanel('world')");await pg.wait_for_timeout(800);await pg.evaluate("TALK&&TALK.finish()");await pg.wait_for_timeout(200)
    await pg.evaluate("worldMap()");await pg.wait_for_timeout(300)
    m=await pg.evaluate(MAPOV)
    if '0/6' not in m.get('txt','') or '读碑' not in m.get('txt',''):bad.append(f'map fresh {m}')
    await pg.evaluate("$('wmClose')&&$('wmClose').click()")
    if errs:bad.append('errors %s'%errs[:3])
    await ctx.close();return bad
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        allbad=[]
        for n,w,h in SIZES:
            r=await run(b,n,w,h);print(n,'BAD' if r else 'OK',r);allbad+=r
        await b.close()
        print('RESULT','FAIL' if allbad else 'PASS')
asyncio.run(main())
