# v65 浮字（「被格开！先弹刀」等提示、伤害数）不再压住敌人的「危」/招式名标签：重叠时往上/左右/下让开
# 用法 python3 tests/sbtxdg.py <outdir> [html]
import asyncio,os,sys
from playwright.async_api import async_playwright
OUT=sys.argv[1] if len(sys.argv)>1 else '/tmp';HTML=sys.argv[2] if len(sys.argv)>2 else 'dist/index.html'
# n 名敌人在你右边出招（atk），保持不动
SET="""((n,atk,dx)=>{for(const e of G.en.slice())G.en.splice(G.en.indexOf(e),1);G.spawnT=99;G.p.inv=99;const L=[];
 for(let i=0;i<n;i++){const e=G.spawn(i%2?'SHINOBI':'RONIN',{x:G.p.x+dx*(i+1)});L.push(e)}
 for(const e of L){e.seq=[{k:atk,wd:99}];e.si=0;G.beginStep(e);e.face=-1;e.vx=0}return L.length})"""
HOLD="""((dx)=>{let i=0;for(const e of G.en){e.vx=0;e.x=G.p.x+dx*(++i);if(e.wT!==undefined)e.wT=Math.max(e.wT||0,5)}})"""
# 在第一名敌人「危」的位置放一句提示（和真实的「被格开」同位置：GY-e.h-30）
TXT="""((t)=>{const e=G.en[0];G.text(e.x,GY-e.h-30,t,'#cbd5e1',.8)})"""
OV="""(()=>{const L=(G._lbF||[]).filter(r=>r[4]&&r[4].hp!==undefined&&!r[4].dead);const bad=[];let n=0;for(const t of G.texts){if(!t._r||t.l<.3)continue;n++;for(const R of L){const ox=Math.min(R[2],t._r[2])-Math.max(R[0],t._r[0]),oy=Math.min(R[3],t._r[3])-Math.max(R[1],t._r[1]);if(ox>3&&oy>3)bad.push(t.t+':'+Math.round(ox)+'x'+Math.round(oy))}}
 const top=G.texts.filter(t=>t._r).map(t=>Math.round(t._r[1]));return {bad,n,lb:L.length,top}})()"""
async def main():
  ok=True
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
    for name,w,h in [('se',667,375),('i14',844,390),('pm',932,430)]:
      ctx=await b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,is_mobile=True,has_touch=True)
      pg=await ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:m.type=='error' and errs.append(m.text[:160]))
      await pg.goto('file://'+os.path.abspath(HTML));await pg.wait_for_timeout(1800)
      for tag,mode,n,atk,dx,txt in [('st_thr','story',1,'THRUST',90,'被格开！先弹刀'),('st_swp2','story',2,'SWEEP',60,'被格开！先弹刀'),('w_thr','world',2,'THRUST',80,'被格开！先弹刀'),('st_num','story',1,'THRUST',90,'38')]:
        if mode=='story':
          await pg.evaluate("toHub();startMode('story',{ch:0,noTalk:1});G.si=0;G.startStage()")
        else:
          await pg.evaluate("toHub();openPanel('world')")
        await pg.wait_for_timeout(2600);await pg.evaluate("TALK&&TALK.finish();G.p.x=Math.max(G.p.x,G.camX+G.W*.3)");await pg.wait_for_timeout(300)
        await pg.evaluate(SET+f"({n},'{atk}',{dx})")
        bad=[];r=None;nn=0;lbn=0
        for i in range(10):
          await pg.evaluate(HOLD+f"({dx})")
          if i in (2,5):
            if txt=='38':await pg.evaluate("(()=>{const e=G.en[0];G.num(e.x,GY-e.h-26,38)})()")
            else:await pg.evaluate(TXT+f"('{txt}')")
          await pg.wait_for_timeout(90)
          r=await pg.evaluate(OV)
          nn+=r['n'];lbn+=r['lb']
          if i>=2:bad+=r['bad']
        await pg.screenshot(path=f'{OUT}/txdg_{name}_{tag}.png')
        good=not bad and lbn>0 and nn>0
        print(name,tag,r,'bad',bad[:3],'OK' if good else 'FAIL');ok&=good
      # no danger nearby: text stays where it was put (no needless move)
      await pg.evaluate("toHub();startMode('story',{ch:0,noTalk:1});G.si=0;G.startStage()");await pg.wait_for_timeout(2600);await pg.evaluate("TALK&&TALK.finish()")
      await pg.evaluate("for(const e of G.en.slice())G.en.splice(G.en.indexOf(e),1);G.spawnT=99;G.texts.length=0;G.text(G.p.x,GY-110,'被格开！先弹刀','#cbd5e1',.8)");await pg.wait_for_timeout(250)
      r=await pg.evaluate("G.texts.map(t=>[Math.round(t.ox||0),Math.round(t.oy||0)])")
      good=r and all(abs(a)<1 and abs(c)<1 for a,c in r);print(name,'calm',r,'OK' if good else 'FAIL');ok&=bool(good)
      print(name,'ERR',errs[:3]);ok&=not errs
      await ctx.close()
    await b.close()
  print('PASS' if ok else 'FAIL');sys.exit(0 if ok else 1)
asyncio.run(main())
