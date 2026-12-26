# v66 世界名牌（残碑/NPC/首领旧地/遗魂）不再盖住敌人的血条与「危」：相交时名牌淡到 0.15，敌人走开后恢复
# 用法 python3 tests/sbtagbar.py <outdir> [html]
import asyncio,os,sys
from playwright.async_api import async_playwright
OUT=sys.argv[1] if len(sys.argv)>1 else '/tmp';HTML=sys.argv[2] if len(sys.argv)>2 else 'dist/index.html'
SET="""((k,atk,ex)=>{for(const e of G.en.slice())G.en.splice(G.en.indexOf(e),1);G.spawnT=99;G.p.inv=99;const e=G.spawn(k,{x:ex});
 if(atk){e.seq=[{k:atk,wd:99}];e.si=0;G.beginStep(e)}e.face=-1;e.vx=0;return 1})"""
# 敌人位置钉住（测试用：x 的 setter 忽略 AI 的移动，截图时敌人还在碑上）
HOLD="""((ex,px)=>{G.p.x=px;G.p.vx=0;G.p.inv=99;for(const e of G.en){e.vx=0;e._px=ex;if(!e._pin){e._pin=1;Object.defineProperty(e,'x',{get(){return this._px},set(v){},configurable:true})}if(e.wT!==undefined)e.wT=Math.max(e.wT||0,5)}})"""
# 返回：与敌人血条/警示相交的名牌中最大的 alpha、敌人血条/警示是否被不透明名牌覆盖
CK="""(()=>{const g=G,R=g._tagR||[];const bars=[];for(const e of g.en){const q=e._vbR;if(q&&q[4]===g.time)bars.push([q[0]-g.camX+(g.kx||0),q[1],q[2]-g.camX+(g.kx||0),q[3]])}for(const q of g._lbF||[])bars.push(q);
 let mx=0,n=0;for(const r of R){for(const q of bars){if(Math.min(q[2],r[2])-Math.max(q[0],r[0])>1&&Math.min(q[3],r[3])-Math.max(q[1],r[1])>1){n++;mx=Math.max(mx,r[4])}}}
 return {mx,n,tags:R.length,alphas:R.map(r=>+r[4].toFixed(2)),bars:bars.length}})()"""
async def main():
  ok=True
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
    for name,w,h in [('se',667,375),('i14',844,390),('pm',932,430)]:
      ctx=await b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,is_mobile=True,has_touch=True)
      pg=await ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:m.type=='error' and errs.append(m.text[:160]))
      await pg.goto('file://'+os.path.abspath(HTML));await pg.wait_for_timeout(1800)
      await pg.evaluate("toHub();openPanel('world')");await pg.wait_for_timeout(2600);await pg.evaluate("TALK&&TALK.finish()")
      # 残碑·渔村 x=430；敌人站在碑上（RONIN 无招 / SHINOBI 出突刺），你在左边 150 px
      for tag,k,atk in [('ronin','RONIN',None),('shin_thr','SHINOBI','THRUST'),('ronin_swp','RONIN','SWEEP')]:
        sx=430;px=sx-150
        await pg.evaluate(HOLD+f"({sx+300},{px})");await pg.wait_for_timeout(400)
        await pg.evaluate(SET+f"('{k}',{('null' if not atk else repr(atk))},{sx})")
        rs=[]
        for i in range(12):
          await pg.evaluate(HOLD+f"({sx},{px})");await pg.wait_for_timeout(60);rs.append(await pg.evaluate(CK))
        r=rs[-1]
        await pg.screenshot(path=f'{OUT}/tagbar_{name}_{tag}.png')
        if r['n']==0 or r['mx']>.2:ok=False;print('FAIL',name,tag,'tag over enemy bar not faded',r)
        else:print('ok',name,tag,'faded',r['mx'],'n',r['n'])
        # 敌人走开 220 px → 名牌回来
        for i in range(10):
          await pg.evaluate(HOLD+f"({sx+220},{px})");await pg.wait_for_timeout(60)
        r2=await pg.evaluate(CK);await pg.evaluate("(()=>{for(const e of G.en.slice())G.en.splice(G.en.indexOf(e),1)})()");await pg.wait_for_timeout(120)
        st=await pg.evaluate("(()=>{const R=G._tagR||[];return R.map(r=>+r[4].toFixed(2))})()")
        if r2['n']!=0 or not st or min(st)<.5:ok=False;print('FAIL',name,tag,'not restored',r2,st)
        else:print('ok',name,tag,'restored',st)
      # 平静时（无敌人）名牌不淡
      await pg.screenshot(path=f'{OUT}/tagbar_{name}_calm.png')
      if errs:ok=False;print('FAIL',name,'errors',errs[:3])
      await ctx.close()
    await b.close()
  print('PASS' if ok else 'FAIL');sys.exit(0 if ok else 1)
asyncio.run(main())
