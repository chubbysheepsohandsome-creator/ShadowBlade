# v78: 名将再临 — once you have beaten a named elite (名将), each day one of the beaten ones comes back at its spot as a bounty
# (悬赏告示 slot), with a '将' marker on the 六境图; beating it fills the bounty, no repeat 玉钢/first-kill reward, no respawn after.
# usage: python3 tests/sbrevive.py <outdir> [html]
import asyncio,os,sys
from playwright.async_api import async_playwright
OUT=sys.argv[1] if len(sys.argv)>1 else '/tmp/sbrevive';os.makedirs(OUT,exist_ok=True)
SIZES=[('se',667,375),('i14',844,390),('pm',932,430)]
URL='file://'+os.path.abspath(sys.argv[2] if len(sys.argv)>2 else 'dist/index.html')
HOOK="""(()=>{const c=document.querySelector('canvas');const x=c.getContext('2d');if(!x._ft){x._ft=x.fillText;x.fillText=function(t,...r){const m=this.getTransform();(window._TX=window._TX||[]).push([String(t),r[0],r[1],m.a,m.e,m.f]);return x._ft.call(this,t,...r)}}window._TX=[]})()"""
TAG="""(()=>{const cv=document.querySelector('canvas'),R=cv.getBoundingClientRect(),sx=R.width/cv.width,sy=R.height/cv.height;const t=(window._TX||[]).filter(a=>a[0].startsWith('再临'));if(!t.length)return {n:0};const a=t[t.length-1];const X=(a[3]*a[1]+a[4])*sx+R.left,Y=(a[3]*a[2]+a[5])*sy+R.top,hw=34,hh=8;
 const ids=['bSlash','bParry','bJump','bDash','bArt','bTool','bHeal','bAct','obj','pause','bMap'];const hit=[];for(const i of ids){const e=document.getElementById(i);if(!e||!e.offsetWidth||e.classList.contains('hide'))continue;const B=e.getBoundingClientRect();if(X+hw>B.left+4&&X-hw<B.right-4&&Y+hh>B.top+4&&Y-hh<B.bottom-4)hit.push(i)}return {n:t.length,x:Math.round(X),y:Math.round(Y),hit,txt:a[0],on:X>0&&X<innerWidth&&Y>0&&Y<innerHeight}})()"""
async def finish_talk(pg):
    for k in range(40):
        if await pg.evaluate("G.state")!='TALK' or await pg.evaluate("!!document.querySelector('#talk .tch')"):break
        await pg.evaluate("TALK&&TALK.next()");await pg.wait_for_timeout(120)
async def go(pg,x,face=1):
    await pg.evaluate(f"G.en.length=0;for(const id in W_.active)delete W_.active[id];W_.spawnT=99;G.p.x={x};G.p.y=GY;G.p.face={face};G.p.inv=9;G.camX=clamp(G.p.x-G.W*.45,0,WORLD.R-G.W)");await pg.wait_for_timeout(600)
async def board(pg,bad,tag,shot=None):
    await go(pg,1300-30);await pg.evaluate("worldInteract()");await pg.wait_for_timeout(400);await finish_talk(pg);await pg.wait_for_timeout(300)
    if shot:await pg.screenshot(path=shot)
    r=await pg.evaluate("[...document.querySelectorAll('#talk .tch')].map(b=>{const r=b.getBoundingClientRect();return [b.dataset.v,b.textContent,r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight,Math.round(r.height)]})")
    if not r or not all(x[2] and x[3]>=36 for x in r):bad.append(tag+' board choices %s'%r)
    return r
async def pick(pg,v):
    await pg.evaluate("document.querySelector('#talk .tch[data-v=%s]').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}))"%v);await pg.wait_for_timeout(400)
async def run(b,name,w,h):
    ctx=await b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,is_mobile=True,has_touch=True)
    pg=await ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto(URL);await pg.wait_for_timeout(2200);bad=[]
    await pg.evaluate("SV.school='GALE';saveSV();toHub();openPanel('world')");await pg.wait_for_timeout(800);await pg.evaluate("TALK&&TALK.finish()");await pg.wait_for_timeout(300)
    # 1) nobody beaten yet: today's board has no 再临 slot
    await pg.evaluate("const w=WS();w.bty=null;for(const c of WORLD.camps)w.camps[c.id]='done';w.main=5;w.shr={0:1,1:1,2:1,3:1,4:1,5:1};for(const b of ['oboro','genmei','enki','hyoga'])w.bossDone[b]=1")
    k=await pg.evaluate("worldBty().list.map(b=>b.k)")
    if 'named' in k or len(k)!=3:bad.append(f'no-named board {k}')
    # 2) 鬼丸 + 酒吞 beaten → tomorrow's board (fresh) has one 再临 slot for one of them
    await pg.evaluate("const w=WS();w.named={onimaru:1,shuten:1};w.bty=null")
    L=await pg.evaluate("worldBty().list.map(b=>({k:b.k,id:b.id,rw:b.rw,n:btyName(b)}))")
    nm=[x for x in L if x['k']=='named']
    if len(L)!=3 or len(nm)!=1 or nm[0]['id'] not in ('onimaru','shuten'):bad.append(f'named board {L}')
    nid=await pg.evaluate("WS().bty.list.find(b=>b.k==='named').id")
    X=await pg.evaluate(f"WORLD.named.find(n=>n.id==='{nid}').x")
    r=await board(pg,bad,'b1',f'{OUT}/{name}_board.png')
    if not any('再临' in x[1] and ('（0/1）' in x[1] or '0/1 ·' in x[1]) for x in r):bad.append(f'board line {r}')
    await pick(pg,'bye');await pg.wait_for_timeout(300)
    # 3) map marker
    await go(pg,1500);await pg.evaluate("worldMap()");await pg.wait_for_timeout(500)
    mk=await pg.evaluate("(()=>{const m=document.querySelector('#wmap .m.nm');if(!m)return null;const r=m.getBoundingClientRect(),B=document.querySelector('#wmap .wbar').getBoundingClientRect();const o=[...document.querySelectorAll('#wmap .m')].filter(q=>q!==m).filter(q=>{const a=q.getBoundingClientRect();return a.right>r.left+1&&a.left<r.right-1&&a.bottom>r.top+1&&a.top<r.bottom-1}).map(q=>q.className).concat([...document.querySelectorAll('#wmap .rg span')].filter(q=>{const a=q.getBoundingClientRect();return a.right>r.left+1&&a.left<r.right-1&&a.bottom>r.top+1&&a.top<r.bottom-1}).map(q=>'label:'+q.textContent));return {t:m.textContent,x:(r.left+r.width/2-B.left)/B.width,in:r.top>=0&&r.bottom<=innerHeight,o}})()")
    if not mk or mk['t']!='将' or abs(mk['x']-X/19200)>.03 or not mk['in'] or mk['o']:bad.append(f'map marker {mk}')
    await pg.screenshot(path=f'{OUT}/{name}_map.png');await pg.evaluate("$('wmClose').click()");await pg.wait_for_timeout(300)
    # a 遗魂 dropped right on the same spot: the two marks sit side by side, not on top of each other
    await pg.evaluate(f"WS().drop={{x:{X}+40,v:50}};worldMap()");await pg.wait_for_timeout(400)
    ov=await pg.evaluate("(()=>{const a=document.querySelector('#wmap .m.nm').getBoundingClientRect(),b=document.querySelector('#wmap .m.sl').getBoundingClientRect();return Math.max(0,Math.min(a.right,b.right)-Math.max(a.left,b.left))*Math.max(0,Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top))})()")
    if ov>4:bad.append(f'marker over 遗魂 {ov}')
    await pg.screenshot(path=f'{OUT}/{name}_map_drop.png');await pg.evaluate("WS().drop=null;$('wmClose').click()");await pg.wait_for_timeout(300)
    # 4) walk up to its spot → it is there, named '再临·…', tougher than the first time, tag on screen, intro toast
    soul0=await pg.evaluate("G.soulRun");st0=await pg.evaluate("WS().inv.steel")
    await go(pg,X-360);await pg.evaluate(HOOK);await pg.wait_for_timeout(700)
    e=await pg.evaluate(f"(()=>{{const e=G.en.find(e=>e.named==='{nid}');return e?{{n:e.name,rev:e.rev,hp:e.maxHp,base:ETYPES[e.type].hp}}:null}})()")
    if not e or not e['rev'] or not e['n'].startswith('再临·') or len(e['n'])>7:bad.append(f'spawn {e}')
    await pg.evaluate(f"G.p.x={X}-250;G.p.inv=9");await pg.wait_for_timeout(1600)
    t=await pg.evaluate("$('toast').textContent")
    if '名将再临' not in t:bad.append(f'intro toast {t!r}')
    await pg.evaluate(HOOK);await pg.wait_for_timeout(300)
    tg=await pg.evaluate(TAG)
    if not tg['n'] or tg['hit'] or not tg['on']:bad.append(f'tag {tg}')
    await pg.screenshot(path=f'{OUT}/{name}_fight.png')
    # fight a little with real slash taps, then finish it
    sl=await pg.evaluate("(()=>{const r=$('bSlash').getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()")
    await pg.evaluate(f"G.p.x={X}-90;G.p.face=1");
    for i in range(10):
        await pg.touchscreen.tap(sl[0],sl[1]);await pg.wait_for_timeout(140)
        if await pg.evaluate("G.state==='LVL'"):await pg.evaluate("document.querySelector('#cards .card').click()")
    hp=await pg.evaluate(f"(G.en.find(e=>e.named==='{nid}')||{{hp:-1}}).hp")
    if not (0<hp<e['hp']):bad.append(f'slash taps did no damage {hp} / {e["hp"]}')
    await pg.evaluate(f"{{const e=G.en.find(e=>e.named==='{nid}');e.hp=.01;G.p.x=e.x-60;G.p.face=1;G.kill(e)}}");await pg.wait_for_timeout(900)
    for i in range(4):
        if await pg.evaluate("G.state==='LVL'"):await pg.evaluate("document.querySelector('#cards .card').click()");await pg.wait_for_timeout(300)
    r=await pg.evaluate("({b:WS().bty.list.find(b=>b.k==='named').prog,t:$('toast').textContent,s:G.soulRun,st:WS().inv.steel,nm:!!WS().named['%s']})"%nid)
    if r['b']!=1 or '悬赏达成' not in r['t'] or r['st']!=st0 or not r['nm'] or r['s']<=soul0:bad.append(f'kill {r} steel0 {st0} soul0 {soul0}')
    await pg.screenshot(path=f'{OUT}/{name}_killed.png')
    # 5) it does not come back today (revive clears W_.active), and the map marker is gone
    await go(pg,X-300);await pg.wait_for_timeout(800)
    if await pg.evaluate(f"G.en.some(e=>e.named==='{nid}')"):bad.append('respawned after kill')
    await pg.evaluate("worldMap()");await pg.wait_for_timeout(300)
    if await pg.evaluate("!!document.querySelector('#wmap .m.nm')"):bad.append('marker after kill')
    await pg.evaluate("$('wmClose').click()");await pg.wait_for_timeout(300)
    # the other beaten one stays beaten (not spawned)
    oth=[i for i in ('onimaru','shuten') if i!=nid][0];OX=await pg.evaluate(f"WORLD.named.find(n=>n.id==='{oth}').x")
    await go(pg,OX-300);await pg.wait_for_timeout(800)
    if await pg.evaluate(f"G.en.some(e=>e.named==='{oth}')"):bad.append('other beaten named spawned')
    # 6) claim at the board → 魂玉 stored
    s0=await pg.evaluate("SV.soul");rw=await pg.evaluate("WS().bty.list.find(b=>b.k==='named').rw")
    r=await board(pg,bad,'b2',f'{OUT}/{name}_board_claim.png')
    i=[x[0] for x in r if '再临' in x[1]][0]
    if '领赏' not in [x[1] for x in r if x[0]==i][0]:bad.append(f'claim line {r}')
    await pick(pg,i);s1=await pg.evaluate("SV.soul")
    if s1-s0!=rw:bad.append(f'claim soul {s0}->{s1} rw {rw}')
    # 7) an unbeaten named still spawns as itself (not 再临)
    KX=await pg.evaluate("WORLD.named.find(n=>n.id==='kongo').x")
    await go(pg,KX-300);await pg.wait_for_timeout(800)
    k=await pg.evaluate("(()=>{const e=G.en.find(e=>e.named==='kongo');return e?[e.name,!!e.rev]:null})()")
    if not k or k[1] or k[0]!='破戒力士·金刚':bad.append(f'unbeaten kongo {k}')
    print(name,'BAD' if bad or errs else 'OK',bad,errs[:3],flush=True)
    await ctx.close();return not bad and not errs
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        ok=True
        for s in SIZES:ok=await run(b,*s) and ok
        await b.close();print('ALL OK' if ok else 'FAIL');sys.exit(0 if ok else 1)
asyncio.run(main())
