# v31: 群战轮攻 — ordinary melee enemies take turns (max 2 at once, 无间 3, one fewer while a boss/named lord is up);
# the rest hold just outside reach, spread out by distance, and still get their turn.
# usage: python3 tests/sbcrowd.py <outdir>
import asyncio,os,sys
from playwright.async_api import async_playwright
OUT=sys.argv[1] if len(sys.argv)>1 else '/tmp/sbcrowd';os.makedirs(OUT,exist_ok=True)
SIZES=[('se',667,375),('i14',844,390),('pm',932,430)]
URL=os.environ.get('SB','file://'+os.path.abspath('dist/index.html'))
OV="""(()=>{const ids=['bSlash','bParry','bJump','bDash','bArt','bTool','bHeal','bAct'];const r=ids.map(i=>[i,document.getElementById(i)]).filter(([i,e])=>e&&e.offsetWidth&&!e.classList.contains('hide')).map(([i,e])=>[i,e.getBoundingClientRect()]);const bad=[];for(let a=0;a<r.length;a++)for(let c=a+1;c<r.length;c++){const A=r[a][1],B=r[c][1];const ox=Math.min(A.right,B.right)-Math.max(A.left,B.left),oy=Math.min(A.bottom,B.bottom)-Math.max(A.top,B.top);if(ox>6&&oy>6)bad.push(r[a][0]+'/'+r[c][0])}return bad})()"""
# record, every frame, how many turn-taking enemies are attacking, which enemies started an attack, and holder spacing
REC="""(()=>{window._C={max:0,frames:0,starts:{},close:0,holdF:0,errs:[]};let id=0;const o=G.updEnemies;G.updEnemies=function(dt){const pre=new Map(this.en.map(e=>[e,e.st]));const r=o.call(this,dt);const C=window._C;C.frames++;
 let n=0;for(const e of this.en){if(!e._id)e._id=++id;if(this.crowdy(e)&&(e.st==='WINDUP'||e.st==='STRIKE'||e.st==='TELE'))n++;if(this.crowdy(e)&&e.st==='WINDUP'&&pre.get(e)!=='WINDUP')C.starts[e._id]=(C.starts[e._id]||0)+1}
 if(n>C.max)C.max=n;C.cap=this.tokCap;const H=this.en.filter(e=>e.hold);if(H.length)C.holdF++;
 for(let a=0;a<H.length;a++)for(let b=a+1;b<H.length;b++)if(Math.abs(H[a].x-H[b].x)<34&&Math.sign(H[a].x-this.p.x)===Math.sign(H[b].x-this.p.x))C.close++;return r};return 1})()"""
async def crowd(pg,types,dur,boss=None):
    xs=[-260,-180,150,230,320,400]
    js="G.en.length=0;G.proj&&(G.proj.length=0);G.p.inv=999;G.p.hp=G.p.maxHp||G.p.hp;G.p.x=clamp(G.p.x,G.L()+340,G.R()-460);"
    if boss:js+=f"G.spawnBoss('{boss}',1,1);"
    js+=";".join(f"G.spawn('{t}',{{x:G.p.x+({xs[i]})}})" for i,t in enumerate(types))
    await pg.evaluate(js+";0");await pg.evaluate(REC)
    t=0
    while t<dur:
        await pg.evaluate("G.p.inv=999;if(G.state==='LVL')document.querySelector('#cards .card').click();TALK&&TALK.finish&&TALK.finish()")
        await pg.wait_for_timeout(250);t+=250
    return await pg.evaluate("(()=>{const C=window._C;C.n=G.en.filter(e=>G.crowdy(e)).length;C.ids=G.en.filter(e=>G.crowdy(e)).map(e=>e._id);return C})()")
async def run(b,name,w,h):
    ctx=await b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,is_mobile=True,has_touch=True)
    pg=await ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:m.type=='error' and errs.append(m.text))
    await pg.goto(URL);await pg.wait_for_timeout(2200);bad=[]
    # 1) story, 初阵: 6 melee foot soldiers around the player
    await pg.evaluate("SV.school='PARRY';SV.diff=0;saveSV();toHub();startMode('story',{ch:0,noTalk:1})");await pg.wait_for_timeout(900)
    await pg.evaluate("G.spawnT=999;G.spawnQ&&(G.spawnQ.length=0)")
    C=await crowd(pg,['RONIN','SPEAR','RONIN','SHINOBI','RONIN','MONK'],9000)
    print(name,'story',{k:C[k] for k in ['max','cap','frames','holdF','close','n']},'starts',C['starts'])
    if C['max']>2:bad.append(f'story: {C["max"]} attacking at once (cap 2)')
    if C['holdF']<5:bad.append('story: nobody waited')
    if C['close']>C['frames']*0.05:bad.append(f'story: waiting enemies stacked {C["close"]}')
    if len(C['starts'])<4:bad.append(f'story: only {len(C["starts"])} enemies ever attacked')
    await pg.screenshot(path=f'{OUT}/{name}_story.png')
    ov=await pg.evaluate(OV)
    if ov:bad.append(f'button overlap {ov}')
    # 2) boss present -> only 1 minion at a time
    C=await crowd(pg,['RONIN','RONIN','SPEAR'],5000,boss='oboro')
    print(name,'boss',{k:C[k] for k in ['max','cap','frames','holdF','close']})
    if C['max']>1:bad.append(f'boss: {C["max"]} minions attacking at once (cap 1)')
    await pg.screenshot(path=f'{OUT}/{name}_boss.png')
    # 3) 无间 allows 3
    await pg.evaluate("SV.diff=2;saveSV();toHub();startMode('story',{ch:0,noTalk:1})");await pg.wait_for_timeout(900)
    C=await crowd(pg,['RONIN','RONIN','RONIN','SPEAR','RONIN'],5000)
    print(name,'hard',{k:C[k] for k in ['max','cap']})
    if C['max']>3 or C['cap']!=3:bad.append(f'hard: max {C["max"]} cap {C["cap"]}')
    await pg.evaluate("SV.diff=0;saveSV()")
    # 4) open world, aggro camp crowd; then touch play: real taps on 斩 still hit
    await pg.evaluate("toHub();openPanel('world')");await pg.wait_for_timeout(900);await pg.evaluate("TALK&&TALK.finish()");await pg.wait_for_timeout(300)
    await pg.evaluate("G.p.x=2200;G.camX=clamp(G.p.x-G.W*.45,0,WORLD.R-G.W);W_.spawnT=99");await pg.wait_for_timeout(400)
    await pg.evaluate("G.en.length=0;for(const t of ['RONIN','RONIN','SPEAR','RONIN']){const e=G.spawn(t,{x:G.p.x+rand(140,320)});e.aggro=1}0")
    await pg.evaluate(REC)
    for i in range(20):
        await pg.evaluate("G.p.inv=999");await pg.wait_for_timeout(250)
    C=await pg.evaluate("window._C")
    print(name,'world',{k:C[k] for k in ['max','cap','holdF','close']})
    if C['max']>2:bad.append(f'world: {C["max"]} at once')
    if C['holdF']<5:bad.append('world: nobody waited')
    await pg.screenshot(path=f'{OUT}/{name}_world.png')
    k0=await pg.evaluate("G.en.reduce((a,e)=>a+e.hp,0)")
    sl=await pg.evaluate("(()=>{const r=$('bSlash').getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()")
    for i in range(14):
        await pg.evaluate("G.p.inv=999;G.p.face=G.en.length&&G.en[0].x<G.p.x?-1:1")
        await pg.touchscreen.tap(sl[0],sl[1]);await pg.wait_for_timeout(180)
    k1=await pg.evaluate("G.en.reduce((a,e)=>a+e.hp,0)")
    if not k1<k0:bad.append(f'touch slashes did no damage {k0}->{k1}')
    ov=await pg.evaluate(OV)
    if ov:bad.append(f'world button overlap {ov}')
    if errs:bad.append(f'errors {errs[:3]}')
    print(name,'BAD' if bad else 'OK',bad)
    await ctx.close();return not bad
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        ok=all([await run(b,*s) for s in SIZES]);await b.close()
        print('ALL OK' if ok else 'FAIL');sys.exit(0 if ok else 1)
asyncio.run(main())
