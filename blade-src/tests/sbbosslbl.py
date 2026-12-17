# 首领招式名避开顶部 HUD（首领血条等）。用法: python3 tests/sbbosslbl.py [outdir]
import asyncio,json,sys,os
from playwright.async_api import async_playwright
SIZES=[('se',667,375),('i14',844,390),('pm',932,430)]
OUT=sys.argv[1] if len(sys.argv)>1 else '/tmp'
URL=os.environ.get('SB','file://'+os.path.abspath('dist/index.html'))
# label rect in canvas units: prefer the game's own e._mvR, else the old formula
CHECK="""(()=>{const e=G.boss;if(!e)return {err:'noboss'};const c=G.cv?G.cv.getContext('2d'):document.querySelector('canvas').getContext('2d');c.save();c.font='900 16px SBSerif,serif';const w=c.measureText(e.mvName||'').width;c.restore();
 let r=e._mvR;if(!r){const y=Math.max(112,GY-e.h-30),sx=e.x-G.camX;r=[sx-w/2,y-16*.85,sx+w/2,y+16*.3]}
 G._hudT=-9;const R=G.hudRects();const bad=[];for(const h of R){const ox=Math.min(r[2],h[2])-Math.max(r[0],h[0]),oy=Math.min(r[3],h[3])-Math.max(r[1],h[1]);if(ox>1&&oy>1)bad.push(h.map(v=>v|0))}
 const D=e.st==='WINDUP'&&e._dgR&&e._dgT>G.time-.1?e._dgR:null;if(D){for(const h of R){const ox=Math.min(D[2],h[2])-Math.max(D[0],h[0]),oy=Math.min(D[3],h[3])-Math.max(D[1],h[1]);if(ox>1&&oy>1)bad.push('危@'+h.map(v=>v|0))}
  const ox=Math.min(D[2],r[2])-Math.max(D[0],r[0]),oy=Math.min(D[3],r[3])-Math.max(D[1],r[1]);if(e._mvR&&ox>1&&oy>1)bad.push('危x招式名')}
 return {bad,r:r.map(v=>v|0),D:D&&D.map(v=>v|0),zoom:G.zoom,on:r[1]>=0&&r[3]<=GY-10&&r[0]>=-2&&r[2]<=G.W+2&&(!D||D[3]<=GY-10)}})()"""
async def run(b,name,w,h):
    ctx=await b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,is_mobile=True,has_touch=True)
    pg=await ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:m.type=='error' and errs.append(m.text))
    await pg.goto(URL);await pg.wait_for_timeout(2500);res={};ok=True
    for bk,(ch,si) in {'enki':(0,2)}.items():
        await pg.evaluate(f"toHub();startMode('story',{{ch:{ch},noTalk:1}});G.si={si};G.startStage()");await pg.wait_for_timeout(1500)
        for _ in range(3):
            await pg.evaluate("TALK&&TALK.finish()");await pg.wait_for_timeout(600)
        await pg.evaluate("G.p.inv=99")
        for pos in ['mid','left','right']:
            await pg.evaluate(f"""(()=>{{const e=G.boss;const fx={{mid:.5,left:.12,right:.88}}['{pos}'];e.x=G.camX+G.W*fx;e.mvName='赤枪·穿心';e.mvT=1.3}})()""")
            await pg.wait_for_timeout(120)
            await pg.evaluate("G.boss.x=G.camX+G.W*%s;G.boss.mvT=1.3"%{'mid':.5,'left':.12,'right':.88}[pos])
            await pg.wait_for_timeout(200)
            r=await pg.evaluate(CHECK)
            if r.get('bad'):  # 刚好开始「危」时招式名还在缓动（~60 ms），再看一次
                await pg.wait_for_timeout(300);r=await pg.evaluate(CHECK)
            res[pos]=r
            if pos=='mid':await pg.screenshot(path=f'{OUT}/bl_{name}_{pos}.png')
            if r.get('err') or r['bad'] or not r['on']:ok=False
            # 同时出现「危」（突刺蓄力）
            await pg.evaluate("(()=>{const e=G.boss;e.st='WINDUP';e.atk='THRUST';e.wT=0;e.wD=4;e.mvName='赤枪·穿心';e.mvT=1.3})()")
            await pg.wait_for_timeout(250)
            r=await pg.evaluate(CHECK)
            if r.get('bad'):
                await pg.wait_for_timeout(300);r=await pg.evaluate(CHECK)
            res[pos+'+危']=r
            if pos=='mid':await pg.screenshot(path=f'{OUT}/bl_{name}_{pos}_danger.png')
            if r.get('err') or r['bad'] or not r['on'] or not r['D']:ok=False
    print(name,'OK' if ok and not errs else 'FAIL',json.dumps(res,ensure_ascii=False),'ERR',errs[:3]);await ctx.close();return ok and not errs
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--autoplay-policy=no-user-gesture-required'])
        ok=all([await run(b,*s) for s in SIZES]);await b.close();print('ALL','OK' if ok else 'FAIL');sys.exit(0 if ok else 1)
asyncio.run(main())
