# 浮字画在前景竹林/前景道具之上（大世界竹林、雪岭，剧情竹林关）。用法: python3 tests/sbtextfg.py [outdir]
import asyncio,json,sys,os
from playwright.async_api import async_playwright
SIZES=[('se',667,375),('i14',844,390),('pm',932,430)]
OUT=sys.argv[1] if len(sys.argv)>1 else '/tmp'
URL=os.environ.get('SB','file://'+os.path.abspath('dist/index.html'))
# 9 green texts; during the next frames every green fillText must come after the last foreground pass (drawFront / drawWorld layer true)
SP="""(()=>{G.p.inv=1;G.en.length=0;G.texts.length=0;const X=G.camX,W=G.W;for(let i=0;i<9;i++)G.text(X+W*(.06+i*.11),GY-70-(i%3)*40,'一'+i+'一','#00ff00',1.4);})()"""
MEAS="""new Promise(res=>{const cx=document.getElementById('cv').getContext('2d');const log=[];const oF=cx.fillText,oFr=G.drawFront,oW=window.drawWorld,oR=G.render;G.render=function(){log.push('|');return oR.apply(this,arguments)};
 cx.fillText=function(t,x,y){if(this.fillStyle==='#00ff00')log.push('T');return oF.apply(this,arguments)};G.drawFront=function(c){log.push('F');return oFr.apply(this,arguments)};
 if(oW)window.drawWorld=function(c,g,l){if(l===true)log.push('W');return oW.apply(this,arguments)};
 requestAnimationFrame(()=>requestAnimationFrame(()=>{cx.fillText=oF;G.drawFront=oFr;G.render=oR;if(oW)window.drawWorld=oW;const s=log.join('');let tA=0,tB=0;for(const fr of s.split('|')){if(!fr)continue;const last=Math.max(fr.lastIndexOf('F'),fr.lastIndexOf('W'));for(let i=0;i<fr.length;i++)if(fr[i]==='T'){if(i>last&&last>=0)tA++;else tB++}}
  res([tA,tB,s.slice(0,60)])}))})"""
async def run(b,name,w,h):
    ctx=await b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,is_mobile=True,has_touch=True)
    pg=await ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:m.type=='error' and errs.append(m.text))
    await pg.goto(URL);await pg.wait_for_timeout(2500);res={};ok=True
    async def probe(tag):
        mins=[]
        for k in range(4):  # foreground sways / parallax: probe a few camera spots
            await pg.evaluate(f"G.p.x+= {k*130}");await pg.wait_for_timeout(450)
            await pg.evaluate(SP);await pg.wait_for_timeout(60)
            v=await pg.evaluate(MEAS);mins.append(v)
            if k==0:await pg.screenshot(path=f'{OUT}/tf_{name}_{tag}.png')
        return mins
    await pg.evaluate("toHub();openPanel('world')");await pg.wait_for_timeout(900);await pg.evaluate("TALK&&TALK.finish();for(const q of WORLD.gates)WS().bossDone[q.need]=1")
    for tag,x in [('bamboo',4300),('snow',13600),('village',1500)]:
        await pg.evaluate(f"G.p.x={x};G.en.length=0");await pg.wait_for_timeout(1500)
        res[tag]=await probe(tag)
    await pg.evaluate("toHub();startMode('story',{ch:1,noTalk:1})");await pg.wait_for_timeout(900);await pg.evaluate("TALK&&TALK.finish()");await pg.wait_for_timeout(300)
    res['story']=await probe('story')
    for k,v in res.items():
        if any(a<9 or b2>0 for a,b2,_ in v): ok=False
    print(name,'OK' if ok and not errs else 'FAIL',json.dumps({k:[x[:2] for x in v] for k,v in res.items()}),'ERR',errs[:3]);await ctx.close();return ok and not errs
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--autoplay-policy=no-user-gesture-required'])
        ok=all([await run(b,*s) for s in SIZES]);await b.close();print('ALL','OK' if ok else 'FAIL');sys.exit(0 if ok else 1)
asyncio.run(main())
