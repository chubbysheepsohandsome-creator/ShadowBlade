# v50: worst-case death screen on short phones — 8 秘卷 icons + a 修为 rank-up line (新境…) + 死因卡 with the longest tip.
# Every #over child must be on screen, no overlap, buttons >=44px, the 修为 line must stay on <=2 lines and the
# 死因卡 must stay readable (font >=12px). usage: python3 tests/sbdeathsm.py [outdir]
import asyncio,json,sys,os
from playwright.async_api import async_playwright
OUT=sys.argv[1] if len(sys.argv)>1 else '/tmp'
SIZES=[('se',667,375),('i14',844,390),('pm',932,430),('mini',812,375)]
URL=os.environ.get('SB','file://'+os.path.abspath('dist/index.html'))
LAY="""(()=>{const o=document.getElementById('over');const kids=[...o.children].filter(e=>e.offsetHeight);const R=kids.map(e=>[e.id||e.className,e.getBoundingClientRect()]);
const bad=[];for(let a=0;a<R.length;a++)for(let b=a+1;b<R.length;b++){const A=R[a][1],B=R[b][1];if(Math.min(A.bottom,B.bottom)-Math.max(A.top,B.top)>1&&Math.min(A.right,B.right)-Math.max(A.left,B.left)>1)bad.push(R[a][0]+'/'+R[b][0])}
const off=R.filter(([n,r])=>r.top<0||r.left<0||r.bottom>innerHeight+.5||r.right>innerWidth+.5).map(x=>x[0]);
const btn=[...o.querySelectorAll('button')].map(b=>{const r=b.getBoundingClientRect();return [b.id,Math.round(r.width),Math.round(r.height)]});
const sm=o.querySelector('.smg'),dc=o.querySelector('.dcause');const lh=e=>{const s=getComputedStyle(e);return Math.round(e.getBoundingClientRect().height/parseFloat(s.lineHeight))};
return {vis:!o.classList.contains('hide'),bad,off,btn,smLines:sm?lh(sm):0,sm:sm?sm.innerText:null,dcFont:dc?parseFloat(getComputedStyle(dc.querySelector('.dt')).fontSize):0,dc:dc?dc.innerText:null,
 top:Math.round(R[0][1].top),bottom:Math.round(R[R.length-1][1].bottom)}})()"""
async def run(b,name,w,h):
    ctx=await b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,is_mobile=True,has_touch=True)
    pg=await ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:m.type=='error' and errs.append(m.text))
    await pg.goto(URL);await pg.wait_for_timeout(2500);fails=[]
    await pg.evaluate("SV.school='PARRY';SV.sm=SV.sm||{};SV.sm.PARRY=110;saveSV()")
    await pg.evaluate("toHub();startMode('story',{ch:0,noTalk:1});TALK&&TALK.finish&&TALK.finish();G.en.length=0;G.spawnQ&&(G.spawnQ.length=0);G.stageCfg.pool=['SPEAR'];"
      "for(const s of SKILLS.slice(0,8)){G.skills.add(s.id)}G.smAdd(300);const e=G.spawn('SPEAR',{x:G.p.x+160});e.moves=['thrust'];G.p.hp=1")
    t=0
    while t<20000:
        await pg.wait_for_timeout(250);t+=250
        await pg.evaluate("if(G.p&&!G.p.dead){G.p.hp=Math.min(G.p.hp,1)}if(G.state==='LVL')document.querySelector('#cards .card').click();TALK&&TALK.finish&&TALK.finish()")
        if await pg.evaluate("!document.getElementById('over').classList.contains('hide')"):break
    await pg.wait_for_timeout(600)
    r=await pg.evaluate(LAY);await pg.screenshot(path=f'{OUT}/deathsm_{name}.png')
    if not r['vis']:fails.append('over hidden')
    if not r['sm'] or '新境' not in r['sm']:fails.append('no rank-up line '+str(r['sm']))
    if not r['dc']:fails.append('no death card')
    if r['bad'] or r['off']:fails.append('layout '+json.dumps([r['bad'],r['off']],ensure_ascii=False))
    if r['smLines']>2:fails.append('修为 line wraps to %d lines'%r['smLines'])
    if r['dcFont']<12:fails.append('death tip font %s'%r['dcFont'])
    for bid,bw,bh in r['btn']:
        if bh<44 or bw<88:fails.append(f'small button {bid} {bw}x{bh}')
    await ctx.close();return r,fails,errs
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--autoplay-policy=no-user-gesture-required'])
        ok=True
        for n,w,h in SIZES:
            r,f,e=await run(b,n,w,h)
            print(n,json.dumps({k:r[k] for k in ['smLines','dcFont','top','bottom','off','bad']},ensure_ascii=False))
            print(n,'FAIL' if f or e else 'OK',f,e[:3]);ok=ok and not f and not e
        await b.close();print('ALL OK' if ok else 'FAILED');sys.exit(0 if ok else 1)
asyncio.run(main())
