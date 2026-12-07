# v26: 六境图 strip markers never overlap (NPC clusters), player ▲ below the bar (not on region names),
# and the canvas stage banner / floating texts are not drawn while paused / on the world map / level-up.
# usage: python3 tests/sbmapbar.py <outdir>
import asyncio,os,sys,json
from playwright.async_api import async_playwright
OUT=sys.argv[1] if len(sys.argv)>1 else '/tmp/sbmapbar';os.makedirs(OUT,exist_ok=True)
SIZES=[('se',667,375),('i14',844,390),('pm',932,430)]
URL=os.environ.get('SB','file://'+os.path.abspath('dist/index.html'))
OVL="""(()=>{const ms=[...document.querySelectorAll('#wmap .wbar .m')].map(e=>[e.className+':'+e.textContent,e.getBoundingClientRect()]);
const bad=[];for(let a=0;a<ms.length;a++)for(let b=a+1;b<ms.length;b++){const A=ms[a][1],B=ms[b][1];const ox=Math.min(A.right,B.right)-Math.max(A.left,B.left),oy=Math.min(A.bottom,B.bottom)-Math.max(A.top,B.top);if(ox>1.5&&oy>1.5)bad.push(ms[a][0]+' / '+ms[b][0])}
const me=document.querySelector('#wmap .m.me').getBoundingClientRect(),spans=[...document.querySelectorAll('#wmap .wbar .rg span')].map(e=>e.getBoundingClientRect());
const meHit=spans.some(S=>Math.min(me.right,S.right)-Math.max(me.left,S.left)>1&&Math.min(me.bottom,S.bottom)-Math.max(me.top,S.top)>1);
const bar=document.querySelector('#wmap .wbar').getBoundingClientRect(),nxt=document.querySelector('#wmap .wq').getBoundingClientRect();
return {bad,meHit,meBelow:me.top>=bar.bottom-1,meClear:me.bottom<=nxt.top+1,n:ms.length,txt:ms.filter(m=>m[0].includes(' np')).map(m=>m[0].split(':')[1])}})()"""
HOOK="""(()=>{const c=document.querySelector('canvas');const x=c.getContext('2d');if(!x._ft){x._ft=x.fillText;x.fillText=function(t,...r){(window._TX=window._TX||[]).push(String(t));return x._ft.call(this,t,...r)}}window._TX=[]})()"""
async def run(b,name,w,h):
    ctx=await b.new_context(viewport={'width':w,'height':h},device_scale_factor=1,is_mobile=True,has_touch=True)
    pg=await ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:m.type=='error' and errs.append(m.text))
    await pg.goto(URL);await pg.wait_for_timeout(2200);bad=[]
    # 1) banner frozen behind pause title
    await pg.evaluate("SV.school='PARRY';saveSV();toHub();startMode('story',{ch:0,noTalk:1})");await pg.wait_for_timeout(250)
    await pg.evaluate(HOOK);await pg.wait_for_timeout(200)
    st=await pg.evaluate("({tx:window._TX.slice(),stamps:G.stamps.map(s=>s.t)})")
    if not any(s in st['tx'] for s in st['stamps']):bad.append('banner not drawn while playing %s'%st)
    await pg.evaluate("G.pause()");await pg.wait_for_timeout(250);await pg.evaluate("window._TX=[]");await pg.wait_for_timeout(400)
    tx=await pg.evaluate("({tx:window._TX.slice(),st:G.state,stamps:G.stamps.map(s=>s.t)})")
    if tx['st']!='PAUSE':bad.append('not paused')
    if not tx['stamps']:bad.append('banner gone instead of frozen?')
    if any(s in tx['tx'] for s in tx['stamps']):bad.append('banner drawn while paused')
    await pg.screenshot(path=f'{OUT}/{name}_pause.png')
    await pg.evaluate("G.resume()");await pg.wait_for_timeout(300);await pg.evaluate("window._TX=[]");await pg.wait_for_timeout(200)
    tx2=await pg.evaluate("({tx:window._TX.slice(),st:G.state,stamps:G.stamps.map(s=>s.t)})")
    if tx2['st']!='PLAY':bad.append('resume failed %s'%tx2['st'])
    elif tx2['stamps'] and not any(s in tx2['tx'] for s in tx2['stamps']):bad.append('banner not back after resume')
    # 2) world map strip
    await pg.evaluate("toHub();openPanel('world')");await pg.wait_for_timeout(700);await pg.evaluate("TALK&&TALK.finish()")
    for x,tag in [(1180,'village'),(3700,'bamboo'),(9800,'oni')]:
        await pg.evaluate(f"G.p.x={x};G.text(G.p.x,G.p.y-120,'会心 18','#fbbf24',1.5)");await pg.wait_for_timeout(300)
        await pg.evaluate("worldMap()");await pg.wait_for_timeout(250)
        await pg.evaluate(HOOK);await pg.wait_for_timeout(300)
        r=await pg.evaluate(OVL);tx=await pg.evaluate("window._TX.slice()")
        if r['bad']:bad.append(f'{tag} marker overlap {r["bad"]}')
        if r['meHit']:bad.append(f'{tag} me on region name')
        if not r['meBelow'] or not r['meClear']:bad.append(f'{tag} me position {r}')
        if '会心 18' in tx:bad.append(f'{tag} floating text drawn under map')
        cb=await pg.evaluate("(()=>{const b=$('wmClose').getBoundingClientRect();return b.bottom<=innerHeight+1&&b.top>=0})()")
        if not cb:bad.append(f'{tag} 返回 off-screen')
        await pg.screenshot(path=f'{OUT}/{name}_map_{tag}.png')
        if tag=='village':print(name,'village markers',r['txt'])
        await pg.evaluate("$('wmClose').click()");await pg.wait_for_timeout(200)
    # quest giver mixture: village with several ! and one ?
    await pg.evaluate("const w=WS();w.q.s1=1;w.inv.charm=3;G.p.x=1500");await pg.evaluate("worldMap()");await pg.wait_for_timeout(250)
    r=await pg.evaluate(OVL)
    if r['bad']:bad.append(f'mix overlap {r["bad"]}')
    if not any(t.startswith('?') for t in r['txt']):bad.append(f'? not shown in cluster {r["txt"]}')
    await pg.screenshot(path=f'{OUT}/{name}_map_mix.png');await pg.evaluate("$('wmClose').click()")
    if errs:bad.append('errors %s'%errs[:3])
    await ctx.close();return bad
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        allbad={}
        for n,w,h in SIZES:
            allbad[n]=await run(b,n,w,h);print(n,'OK' if not allbad[n] else allbad[n])
        await b.close()
    sys.exit(1 if any(allbad.values()) else 0)
asyncio.run(main())
