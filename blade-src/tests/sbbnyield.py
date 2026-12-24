# v60 关卡开场横幅给「危」让路：开场 2 秒内若有「危」/首领招式名压在横幅上，横幅 0.3 秒内淡出；没有危险时横幅照常显示
# 用法 python3 tests/sbbnyield.py <outdir> [html]
import asyncio,os,sys
from playwright.async_api import async_playwright
OUT=sys.argv[1] if len(sys.argv)>1 else '/tmp';HTML=sys.argv[2] if len(sys.argv)>2 else 'dist/index.html'
HOOK="""(()=>{const P=CanvasRenderingContext2D.prototype;if(!P._ft0)P._ft0=P.fillText;window._bnF=0;window._dgF=0;window._both=0;window._bnTxt=null;
 P.fillText=function(t,x,y){if(window._bnTxt&&t===window._bnTxt)window._bnF++;if(t==='危')window._dgF++;return P._ft0.apply(this,arguments)}})()"""
FORCE="""(()=>{const b=G.boss;if(!b)return 0;G.spawnT=99;const bx=G.camX+G.W*.5;b.x=bx;b.vx=0;b.seq=[{k:'SWEEP',wd:99}];b.si=0;G.beginStep(b);b.face=-1;b.mvName='乌羽·下段';b.mvT=99;G.p.x=bx-90;G.p.inv=99;return 1})()"""
async def run(pg,ch,st,force):
  await pg.evaluate(f"toHub();startMode('story',{{ch:{ch},noTalk:1}});G.si={st};G.startStage();TALK&&TALK.finish&&TALK.finish()")
  await pg.wait_for_timeout(250)
  bt=await pg.evaluate("(G.stamps.find(s=>s.banner)||{}).t||null")
  await pg.evaluate(HOOK);await pg.evaluate(f"window._bnTxt={bt!r}".replace("None","null"))
  f=0
  if force:f=await pg.evaluate(FORCE)
  await pg.wait_for_timeout(120)
  r0=await pg.evaluate("({bn:window._bnF,dg:window._dgF,alive:G.stamps.some(s=>s.banner)})")
  await pg.wait_for_timeout(500)
  await pg.evaluate("window._bnF=0;window._dgF=0");await pg.wait_for_timeout(200)
  r1=await pg.evaluate("({bn:window._bnF,dg:window._dgF,alive:G.stamps.some(s=>s.banner),life:(G.stamps.find(s=>s.banner)||{}).life||0})")
  return bt,f,r0,r1
async def main():
  ok=True
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
    for name,w,h in [('se',667,375),('i14',844,390),('pm',932,430)]:
      ctx=await b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,is_mobile=True,has_touch=True)
      pg=await ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:m.type=='error' and errs.append(m.text[:160]))
      await pg.goto('file://'+os.path.abspath(HTML));await pg.wait_for_timeout(1800)
      bt,f,r0,r1=await run(pg,9,3,True)
      await pg.screenshot(path=f'{OUT}/bny_{name}_danger.png')
      g1=bool(bt) and f==1 and r1['dg']>0 and r1['bn']==0 and not r1['alive']
      print(name,'danger',bt,r0,r1,'OK' if g1 else 'FAIL');ok&=g1
      bt,f,r0,r1=await run(pg,0,0,False)
      await pg.screenshot(path=f'{OUT}/bny_{name}_calm.png')
      g2=bool(bt) and r1['alive'] and r1['bn']>0
      print(name,'calm',bt,r0,r1,'OK' if g2 else 'FAIL');ok&=g2
      print(name,'ERR',errs[:3]);ok&=not errs
      await ctx.close()
    await b.close()
  print('PASS' if ok else 'FAIL');sys.exit(0 if ok else 1)
asyncio.run(main())
