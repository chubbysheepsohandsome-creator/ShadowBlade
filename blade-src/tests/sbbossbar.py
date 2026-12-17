# 矮屏首领血条变薄：高度、名字与命数同一行、血条/架势条可见、不与其他 HUD 重叠、首领站中间时头部不被挡。用法: python3 tests/sbbossbar.py [outdir]
import asyncio,json,sys,os
from playwright.async_api import async_playwright
SIZES=[('se',667,375),('i14',844,390),('pm',932,430)]
OUT=sys.argv[1] if len(sys.argv)>1 else '/tmp'
URL=os.environ.get('SB','file://'+os.path.abspath('dist/index.html'))
MEAS="""(()=>{const q=id=>{const e=document.getElementById(id);if(!e||!e.offsetWidth||e.classList.contains('hide'))return null;const r=e.getBoundingClientRect();return [r.left,r.top,r.right,r.bottom].map(v=>Math.round(v))};
 const B=q('boss'),N=q('bossName'),L=q('bLives'),P=q('bpost'),H=q('bhp');const ov=[];
 for(const id of ['pl','stats','bMap','pauseB','wave','obj','bnt']){const r=q(id);if(!r||!B)continue;if((id==='wave'||id==='obj'||id==='bnt')&&!document.getElementById(id).textContent.trim())continue;const ox=Math.min(r[2],B[2])-Math.max(r[0],B[0]),oy=Math.min(r[3],B[3])-Math.max(r[1],B[1]);if(ox>1&&oy>1)ov.push(id)}
 const e=G.boss;let head=null;if(e&&B){const S=G.S;const top=(GY-e.h)*S,bot=(GY-e.h*.75)*S;head=Math.max(0,Math.min(bot,B[3])-Math.max(top,B[1]))/(bot-top)}
 return {B,N,L,P,H,h:B&&B[3]-B[1],ov,head,lives:document.getElementById('bLives').textContent,vh:innerHeight,vw:innerWidth}})()"""
async def run(b,name,w,h):
    ctx=await b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,is_mobile=True,has_touch=True)
    pg=await ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:m.type=='error' and errs.append(m.text))
    await pg.goto(URL);await pg.wait_for_timeout(2500);res={};ok=True;why=[]
    for tag,ch,si in [('enki',0,2),('duo',4,1)]:
        await pg.evaluate(f"toHub();startMode('story',{{ch:{ch},noTalk:1}});G.si={si};G.startStage()");await pg.wait_for_timeout(1500)
        for _ in range(3):
            await pg.evaluate("TALK&&TALK.finish()");await pg.wait_for_timeout(600)
        await pg.evaluate("G.p.inv=99;G.en.forEach(e=>{if(e.boss&&e!==G.boss)e.x=G.camX+G.W*.9});G.boss.x=G.camX+G.W*.5;G.boss.post=G.boss.maxPost*.5;G.boss.hp=G.boss.maxHp*.6")
        await pg.wait_for_timeout(300);await pg.evaluate("G.boss.x=G.camX+G.W*.5");await pg.wait_for_timeout(150)
        r=await pg.evaluate(MEAS);res[tag]=r
        await pg.screenshot(path=f'{OUT}/bb_{name}_{tag}.png')
        if not r['B']:why.append(tag+':no bar');ok=False;continue
        if r['vh']<=440 and r['h']>46:why.append(f"{tag}:tall {r['h']}");ok=False
        if r['ov']:why.append(f"{tag}:overlap {r['ov']}");ok=False
        if r['B'][0]<0 or r['B'][2]>r['vw']:why.append(tag+':offscreen');ok=False
        for k in 'NPH':
            if not r[k] or r[k][2]-r[k][0]<(40 if k=='N' else 180):why.append(f'{tag}:{k} small');ok=False
        for k in 'PH':
            if r[k] and (r[k][0]<r['B'][0] or r[k][2]>r['B'][2]):why.append(f'{tag}:{k} outside panel');ok=False
        if r['lives'] and r['L'] and r['vh']<=440 and abs(r['L'][1]-r['N'][1])>8:why.append(tag+':lives not inline');ok=False
        if r['head'] is not None and r['vh']<=440 and r['head']>.35:why.append(f"{tag}:head covered {r['head']:.2f}");ok=False
    print(name,'OK' if ok and not errs else 'FAIL',why,json.dumps(res,ensure_ascii=False),'ERR',errs[:3]);await ctx.close();return ok and not errs
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--autoplay-policy=no-user-gesture-required'])
        ok=all([await run(b,*s) for s in SIZES]);await b.close();print('ALL','OK' if ok else 'FAIL');sys.exit(0 if ok else 1)
asyncio.run(main())
