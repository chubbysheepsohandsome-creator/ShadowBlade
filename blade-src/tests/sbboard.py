# v79: 悬赏告示 rows — each bounty is one row (name left, progress/reward chip right), the whole board incl. the question fits
# on screen, ready rows glow (rdy) and tapping one claims it, claimed rows turn dim (done).
# usage: python3 tests/sbboard.py <outdir> [html]
import asyncio,os,sys
from playwright.async_api import async_playwright
OUT=sys.argv[1] if len(sys.argv)>1 else '/tmp/sbboard';os.makedirs(OUT,exist_ok=True)
SIZES=[('se',667,375),('i14',844,390),('pm',932,430)]
URL='file://'+os.path.abspath(sys.argv[2] if len(sys.argv)>2 else 'dist/index.html')
GEO="""(()=>{const q=document.querySelector('#talk .tq'),bx=document.querySelector('#talk .tbox');const Q=q.getBoundingClientRect(),X=bx.getBoundingClientRect();
 const rows=[...document.querySelectorAll('#talk .tch')].map(b=>{const r=b.getBoundingClientRect(),n=b.querySelector('.bn'),c=b.querySelector('.br');let ok=1,why='';
  if(c&&n){const N=n.getBoundingClientRect(),C=c.getBoundingClientRect();if(C.left<N.right-1){ok=0;why='chip over name'}if(C.right>r.right-4||C.left<r.left){ok=0;why='chip out'}if(n.scrollWidth>n.clientWidth+1){ok=0;why='name cut'}}
  return {v:b.dataset.v,cls:b.className,h:Math.round(r.height),on:r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight,ok,why,t:b.textContent}});
 return {q:Q.top>=0&&Q.bottom<=innerHeight,box:X.top>=0&&X.bottom<=innerHeight&&X.left>=0&&X.right<=innerWidth,scroll:bx.scrollHeight>bx.clientHeight+1,rows}})()"""
async def open_board(pg):
    await pg.evaluate("G.en.length=0;for(const id in W_.active)delete W_.active[id];W_.spawnT=99;G.p.x=1270;G.p.y=GY;G.p.inv=9;G.camX=clamp(G.p.x-G.W*.45,0,WORLD.R-G.W)");await pg.wait_for_timeout(500)
    await pg.evaluate("worldInteract()");await pg.wait_for_timeout(400)
    for k in range(40):
        if await pg.evaluate("G.state")!='TALK' or await pg.evaluate("!!document.querySelector('#talk .tch')"):break
        await pg.evaluate("TALK&&TALK.next()");await pg.wait_for_timeout(120)
    await pg.wait_for_timeout(300)
def check(bad,tag,g):
    if not g['q']:bad.append(tag+' question off screen')
    if not g['box']:bad.append(tag+' board box off screen')
    if g['scroll']:bad.append(tag+' board scrolls')
    for r in g['rows']:
        if not r['on'] or r['h']<44 or r['h']>52 or not r['ok']:bad.append(f"{tag} row {r}")
async def run(b,name,w,h):
    ctx=await b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,is_mobile=True,has_touch=True)
    pg=await ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto(URL);await pg.wait_for_timeout(2200);bad=[]
    await pg.evaluate("SV.school='GALE';saveSV();toHub();openPanel('world')");await pg.wait_for_timeout(800);await pg.evaluate("TALK&&TALK.finish()");await pg.wait_for_timeout(300)
    await pg.evaluate("const w=WS();for(const c of WORLD.camps)w.camps[c.id]='done';w.main=5;w.shr={0:1,1:1,2:1,3:1,4:1,5:1};for(const b of ['oboro','genmei','enki','hyoga'])w.bossDone[b]=1;w.named={onimaru:1,shuten:1,shirayuki:1,kongo:1,kurogane:1};w.bty=null;const B=worldBty();B.list[0].prog=B.list[0].goal")
    # longest possible named line: try every named one so the widest region name is covered
    for nid in await pg.evaluate("WORLD.named.map(n=>n.id)"):
        await pg.evaluate(f"WS().bty.list[2]=Object.assign(WS().bty.list[2],{{k:'named',id:'{nid}',goal:1,prog:0,claimed:0}})")
        await open_board(pg);g=await pg.evaluate(GEO);check(bad,f'{name} {nid}',g)
        if nid=='onimaru':await pg.screenshot(path=f'{OUT}/{name}_board.png')
        await pg.evaluate("document.querySelector('#talk .tch[data-v=bye]').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}))");await pg.wait_for_timeout(300)
    await open_board(pg);g=await pg.evaluate(GEO)
    if 'rdy' not in g['rows'][0]['cls'] or '领赏' not in g['rows'][0]['t']:bad.append(f'{name} ready row {g["rows"][0]}')
    if 'rdy' in g['rows'][1]['cls'] or 'done' in g['rows'][1]['cls']:bad.append(f'{name} open row {g["rows"][1]}')
    if 'bye' not in g['rows'][-1]['cls']:bad.append(f'{name} bye row')
    s0,rw=await pg.evaluate("[SV.soul,WS().bty.list[0].rw]")
    await pg.locator('#talk .tch[data-v=x0]').tap();await pg.wait_for_timeout(400)
    s1=await pg.evaluate("SV.soul")
    if s1!=s0+rw:bad.append(f'{name} claim soul {s0}+{rw}!={s1}')
    # an unfinished row only says 还没完成
    await open_board(pg);await pg.locator('#talk .tch[data-v=x1]').tap();await pg.wait_for_timeout(300)
    if await pg.evaluate("SV.soul")!=s1:bad.append(f'{name} unfinished row paid')
    await open_board(pg);g=await pg.evaluate(GEO);check(bad,f'{name} after',g)
    if 'done' not in g['rows'][0]['cls'] or '已领取' not in g['rows'][0]['t']:bad.append(f'{name} done row {g["rows"][0]}')
    await pg.screenshot(path=f'{OUT}/{name}_board_done.png')
    await pg.locator('#talk .tch[data-v=bye]').tap();await pg.wait_for_timeout(300)
    if await pg.evaluate("G.state")!='PLAY':bad.append(f'{name} bye did not close')
    if errs:bad.append(f'{name} pageerror {errs}')
    await ctx.close();return bad
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome');bad=[]
        for n,w,h in SIZES:
            r=await run(b,n,w,h);print(n,'OK' if not r else r);bad+=r
        await b.close()
    print('PASS' if not bad else 'FAIL');sys.exit(1 if bad else 0)
asyncio.run(main())
