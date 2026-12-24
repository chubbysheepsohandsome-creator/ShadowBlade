# v59 敌人的「危」与首领招式名画在玩家之后：左边缘挤成一团时，避让出来的标签不会被玩家身体挡住
# 用法 python3 tests/sbdgfront.py <outdir> [html]
import asyncio,os,sys
from playwright.async_api import async_playwright
OUT=sys.argv[1] if len(sys.argv)>1 else '/tmp';HTML=sys.argv[2] if len(sys.argv)>2 else 'dist/index.html'
HOOK="""(()=>{if(window._dgH)return;window._dgH=1;const P=CanvasRenderingContext2D.prototype,ft=P.fillText;window._ord=[];
 const g=G.constructor.prototype,dp=g.drawPlayer,dgg=g.dgGroup;g.dgGroup=function(){window._ord.push('|');return dgg.apply(this,arguments)};g.drawPlayer=function(c){window._ord.push('P');return dp.apply(this,arguments)};
 P.fillText=function(t){if(t==='危'||(G.boss&&t===G.boss.mvName))window._ord.push(t==='危'?'D':'M');return ft.apply(this,arguments)}})()"""
SET="""((n,atk,dx)=>{for(const e of G.en.slice()){if(!e.boss)G.en.splice(G.en.indexOf(e),1)}G.spawnT=99;const b=G.boss;const bx=G.camX+40;const L=[];if(b)L.push(b);for(let i=0;i<n;i++){const e=G.spawn('SHINOBI',{x:bx+i*dx});L.push(e)}
 for(const e of L){e.x=bx+(e.boss?0:(L.indexOf(e))*dx);e.seq=[{k:atk,wd:99}];e.si=0;G.beginStep(e);e.face=1;e.vx=0}if(b){b.mvName='乌羽·下段';b.mvT=99}G.p.x=bx+60;G.p.inv=99;G.paused=false;return L.length})"""
async def main():
  ok=True
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
    for name,w,h in [('se',667,375),('i14',844,390),('pm',932,430)]:
      ctx=await b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,is_mobile=True,has_touch=True)
      pg=await ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:m.type=='error' and errs.append(m.text[:160]))
      await pg.goto('file://'+os.path.abspath(HTML));await pg.wait_for_timeout(1800)
      for tag,ch,n,atk,dx in [('bossL',9,3,'SWEEP',12),('mobL',0,3,'THRUST',30)]:
        st=3 if ch==9 else 0
        await pg.evaluate(f"toHub();startMode('story',{{ch:{ch},noTalk:1}});G.si={st};G.startStage()");await pg.wait_for_timeout(900)
        await pg.evaluate("TALK&&TALK.finish()");await pg.wait_for_timeout(300)
        await pg.evaluate(HOOK)
        cnt=await pg.evaluate(SET+f"({n},'{atk}',{dx})")
        for i in range(5):
          await pg.evaluate(f"(()=>{{const b=G.boss;const bx=G.camX+40;let i=0;for(const e of G.en){{e.vx=0;e.x=bx+(e.boss?0:(++i)*{dx})}}G.p.x=bx+60;if(b)b.mvT=99}})()")
          await pg.wait_for_timeout(120)
        await pg.evaluate("window._ord=[]");await pg.wait_for_timeout(250)
        o=await pg.evaluate("window._ord.join('')")
        seq=o;bad=0
        for f in o.split('|')[1:]:
          k=f.find('P')
          if k<0 or ('D' in f[:k]) or ('M' in f[:k]):bad+=1
        nd=seq.count('D')
        await pg.screenshot(path=f'{OUT}/dgf_{name}_{tag}.png')
        good=nd>0 and bad==0
        print(name,tag,'enemies',cnt,'seq',seq[:40],'D',nd,'bad',bad,'OK' if good else 'FAIL');ok&=good
      print(name,'ERR',errs[:3]);ok&=not errs
      await ctx.close()
    await b.close()
  print('PASS' if ok else 'FAIL');sys.exit(0 if ok else 1)
asyncio.run(main())
