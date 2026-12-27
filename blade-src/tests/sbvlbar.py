# v64 护送关：村人身边敌人的血条不再被村人名牌盖住（抬到名牌上方，离开后落回）
# 用法 python3 tests/sbvlbar.py <outdir> [html]
import asyncio,os,sys
from playwright.async_api import async_playwright
OUT=sys.argv[1] if len(sys.argv)>1 else '/tmp';HTML=sys.argv[2] if len(sys.argv)>2 else 'dist/index.html'
SET="""((n,kinds,dx)=>{for(const e of G.en.slice())G.en.splice(G.en.indexOf(e),1);G.spawnT=99;const v=G.vill;
 for(let i=0;i<n;i++){const e=G.spawn(kinds[i%kinds.length],{x:v.x+dx*(i+1)});e.vx=0}G.p.x=v.x-220;G.p.inv=99;return G.en.length})"""
HOLD="""((dx)=>{const v=G.vill;let i=0;for(const e of G.en){e.vx=0;e.x=v.x+dx*(++i);e.st='IDLE';e.wT=0;e.cd=9}})"""
OV="""(()=>{const v=G.vill,P=[v.x-28,GY-129,v.x+28,GY-102];const out=[];for(const e of G.en){if(e.boss||e.clone)continue;
 const R=(e._vbR&&e._vbR[4]>G.time-.2)?e._vbR:[e.x-24,GY-e.h-21,e.x+24,GY-e.h-12];const ox=Math.min(R[2],P[2])-Math.max(R[0],P[0]),oy=Math.min(R[3],P[3])-Math.max(R[1],P[1]);
 out.push({k:e.type,h:Math.round(e.h),y:Math.round(R[1]-GY),ov:(ox>0&&oy>0)?Math.round(ox)+'x'+Math.round(oy):0,on:R[1]>4,gy:Math.round(GY)})}return out})()"""
async def main():
  ok=True
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
    for name,w,h in [('se',667,375),('i14',844,390),('pm',932,430)]:
      ctx=await b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,is_mobile=True,has_touch=True)
      pg=await ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:m.type=='error' and errs.append(m.text[:160]))
      await pg.goto('file://'+os.path.abspath(HTML));await pg.wait_for_timeout(1800)
      for tag,ch,si,n,kinds,dx in [('c1',1,1,2,"['RONIN','SHINOBI']",30),('c6',5,2,3,"['RONIN','SHINOBI','RONIN']",24)]:
        await pg.evaluate(f"toHub();startMode('story',{{ch:{ch},noTalk:1}});G.si={si};G.startStage()");await pg.wait_for_timeout(2600)
        await pg.evaluate("TALK&&TALK.finish()");await pg.wait_for_timeout(300)
        if await pg.evaluate("G.obj&&G.obj.type")!='defend':print(name,tag,'not defend');ok=False;continue
        await pg.evaluate(SET+f"({n},{kinds},{dx})")
        bad=[];r=None
        for i in range(8):
          await pg.evaluate(HOLD+f"({dx})");await pg.wait_for_timeout(100)
          r=await pg.evaluate(OV)
          if i>=3:bad+=[x for x in r if x['ov'] or not x['on']]
        await pg.screenshot(path=f'{OUT}/vlbar_{name}_{tag}.png')
        good=not bad
        print(name,tag,r,'bad',bad[:3],'OK' if good else 'FAIL');ok&=good
        # move enemies away: bar back at normal height (GY-h-21, or GY-h-32 when v69 lifts it above a neighbour's bar)
        far=[]
        for i in range(6):
          await pg.evaluate(HOLD+"(140)");await pg.wait_for_timeout(100)
        r=await pg.evaluate(OV);far=[x for x in r if min(abs(x['y']+x['h']+21),abs(x['y']+x['h']+32))>1]  # v69: a bar may sit 11 px higher when another enemy stands right beside it
        print(name,tag,'far',r,'OK' if not far else 'FAIL');ok&=not far
      print(name,'ERR',errs[:3]);ok&=not errs
      await ctx.close()
    await b.close()
  print('PASS' if ok else 'FAIL');sys.exit(0 if ok else 1)
asyncio.run(main())
