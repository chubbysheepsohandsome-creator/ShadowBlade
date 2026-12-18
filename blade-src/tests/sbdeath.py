# v49 死因卡 + 再战按钮：real enemies kill the player (spear thrust in story, gunner bullet in endless, rush boss),
# the death screen must name the killer + move, give a tip, fit on screen with no overlap, have ≥44px buttons,
# and 再战 must restart the same mode. Retreat (撤退) shows no death card. usage: python3 tests/sbdeath.py [outdir]
import asyncio,json,sys,os
from playwright.async_api import async_playwright
OUT=sys.argv[1] if len(sys.argv)>1 else '/tmp'
SIZES=[('se',667,375),('i14',844,390),('pm',932,430)]
URL=os.environ.get('SB','file://'+os.path.abspath('dist/index.html'))
LAY="""(()=>{const o=document.getElementById('over');const kids=[...o.children].filter(e=>e.offsetHeight);const R=kids.map(e=>[e.id||e.className,e.getBoundingClientRect()]);
const bad=[];for(let a=0;a<R.length;a++)for(let b=a+1;b<R.length;b++){const A=R[a][1],B=R[b][1];if(Math.min(A.bottom,B.bottom)-Math.max(A.top,B.top)>1&&Math.min(A.right,B.right)-Math.max(A.left,B.left)>1)bad.push(R[a][0]+'/'+R[b][0])}
const off=R.filter(([n,r])=>r.top<0||r.left<0||r.bottom>innerHeight+.5||r.right>innerWidth+.5).map(x=>x[0]);
const btn=[...o.querySelectorAll('button')].map(b=>{const r=b.getBoundingClientRect();return [b.id,Math.round(r.width),Math.round(r.height)]});
const bb=[...o.querySelectorAll('button')].map(b=>b.getBoundingClientRect());let bo=0;for(let a=0;a<bb.length;a++)for(let b=a+1;b<bb.length;b++){const A=bb[a],B=bb[b];if(Math.min(A.bottom,B.bottom)-Math.max(A.top,B.top)>0&&Math.min(A.right,B.right)-Math.max(A.left,B.left)>0)bo++}
const dc=o.querySelector('.dcause');return {vis:!o.classList.contains('hide'),bad,off,btn,bo,dc:dc?dc.innerText:null}})()"""
async def die(pg,setup,maxms=20000):
    await pg.evaluate(setup);t=0
    while t<maxms:
        await pg.wait_for_timeout(250);t+=250
        await pg.evaluate("if(G.p&&!G.p.dead){G.p.hp=Math.min(G.p.hp,1)}if(G.state==='LVL')document.querySelector('#cards .card').click();TALK&&TALK.finish&&TALK.finish()")
        if await pg.evaluate("!document.getElementById('over').classList.contains('hide')"):break
    await pg.wait_for_timeout(500)
    return await pg.evaluate(LAY)
async def run(b,name,w,h):
    ctx=await b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,is_mobile=True,has_touch=True)
    pg=await ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:m.type=='error' and errs.append(m.text))
    await pg.goto(URL);await pg.wait_for_timeout(2500);fails=[];res={}
    await pg.evaluate("SV.school='PARRY';saveSV()")
    # 1 story: spear thrust
    r=await die(pg,"toHub();startMode('story',{ch:0,noTalk:1});TALK&&TALK.finish&&TALK.finish();G.en.length=0;G.spawnQ&&(G.spawnQ.length=0);G.stageCfg.pool=['SPEAR'];const e=G.spawn('SPEAR',{x:G.p.x+160});e.moves=['thrust'];G.p.hp=1")
    res['story']=r;await pg.screenshot(path=f'{OUT}/death_{name}_story.png')
    if not r['dc'] or '枪足轻' not in r['dc'] or '破法' not in r['dc']:fails.append('story card '+str(r['dc']))
    # retry story
    await pg.evaluate("document.getElementById('rRetry').click()");await pg.wait_for_timeout(900);await pg.evaluate("TALK&&TALK.finish&&TALK.finish()");await pg.wait_for_timeout(300)
    st=await pg.evaluate("[G.mode,G.state,G.ci,G.p.dead,document.getElementById('over').classList.contains('hide'),G.lastHit]");res['retryStory']=st
    if st[0]!='story' or st[2]!=0 or st[3] or not st[4] or st[5] is not None:fails.append('retry story '+str(st))
    # 2 endless: gunner bullet
    r=await die(pg,"toHub();startMode('endless');G.en.length=0;const e=G.spawn('GUNNER',{x:G.p.x+320});G.p.hp=1;G.wave=1")
    res['endless']=r;await pg.screenshot(path=f'{OUT}/death_{name}_endless.png')
    ln=await pg.evaluate("G.lastHit&&G.lastHit.name");res['endlessKiller']=ln
    if not r['dc'] or not ln or ln not in r['dc'] or (ln=='铁炮足轻' and '铁炮弹' not in r['dc']):fails.append('endless card '+str(r['dc']))
    await pg.evaluate("document.getElementById('rRetry').click()");await pg.wait_for_timeout(900)
    st=await pg.evaluate("[G.mode,G.state,G.p.hp>0,document.getElementById('over').classList.contains('hide')]");res['retryEndless']=st
    if st[0]!='endless' or st[1]!='PLAY' or not st[2] or not st[3]:fails.append('retry endless '+str(st))
    # 3 rush boss
    r=await die(pg,"toHub();startMode('rush');G.p.hp=1",30000)
    res['rush']=r;await pg.screenshot(path=f'{OUT}/death_{name}_rush.png')
    bn=await pg.evaluate("G.boss?G.boss.name:(G.lastHit&&G.lastHit.name)")
    if not r['dc'] or (bn and bn not in r['dc'] and '地火' not in r['dc']):fails.append('rush card '+str(r['dc'])+' '+str(bn))
    # 4 retreat: no card, single button
    await pg.evaluate("toHub();startMode('endless');G.pause()");await pg.wait_for_timeout(400);await pg.evaluate("document.getElementById('quit').click()");await pg.wait_for_timeout(800)
    r=await pg.evaluate(LAY);res['retreat']=r
    if r['dc'] is not None:fails.append('retreat shows card')
    for k in ['story','endless','rush','retreat']:
        R=res[k]
        if not R['vis']:fails.append(k+' over hidden')
        if R['bad'] or R['off'] or R['bo']:fails.append(k+' layout '+json.dumps([R['bad'],R['off'],R['bo']]))
        for bid,bw,bh in R['btn']:
            if bh<44 or bw<88:fails.append(f'{k} small button {bid} {bw}x{bh}')
    await ctx.close()
    return res,fails,errs
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--autoplay-policy=no-user-gesture-required'])
        ok=True
        for n,w,h in SIZES:
            res,f,e=await run(b,n,w,h)
            print(n,json.dumps({k:(v.get('dc') if isinstance(v,dict) else v) for k,v in res.items()},ensure_ascii=False))
            print(n,'FAIL' if f or e else 'OK',f,e[:3]);ok=ok and not f and not e
        await b.close()
        print('ALL OK' if ok else 'FAILED');sys.exit(0 if ok else 1)
asyncio.run(main())
