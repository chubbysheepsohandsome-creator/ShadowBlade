# v63 护送村人：敌人的「危」/招式名让开村人名牌；名牌在敌人身体之上；按钮压住村人时变透明
# 用法 python3 tests/sbvill.py <outdir> [html]
import asyncio,os,sys
from playwright.async_api import async_playwright
OUT=sys.argv[1] if len(sys.argv)>1 else '/tmp';HTML=sys.argv[2] if len(sys.argv)>2 else 'dist/index.html'
SET="""((n,atk,dx)=>{for(const e of G.en.slice())G.en.splice(G.en.indexOf(e),1);G.spawnT=99;const v=G.vill;const L=[];
 for(let i=0;i<n;i++){const e=G.spawn(i%2?'RONIN':'SHINOBI',{x:v.x+dx*(i+1)});L.push(e)}
 for(const e of L){e.tgt='v';e.seq=[{k:atk,wd:99}];e.si=0;G.beginStep(e);e.face=-1;e.vx=0}G.p.x=v.x-190;G.p.inv=99;return L.length})"""
HOLD="""((dx)=>{const v=G.vill;let i=0;for(const e of G.en){e.vx=0;e.x=v.x+dx*(++i)}})"""
OV="""(()=>{const v=G.vill,T=v._tgR||[v.x-G.camX-26,GY-127,v.x-G.camX+26,GY-106,0];const bad=[];for(const e of G.en){for(const k of ['_dgR','_mvR']){const R=e[k];if(!R)continue;if(k==='_dgR'&&!(e._dgT>G.time-.15))continue;if(k==='_mvR'&&!(e.mvT>0))continue;const ox=Math.min(R[2],T[2])-Math.max(R[0],T[0]),oy=Math.min(R[3],T[3])-Math.max(R[1],T[1]);if(ox>4&&oy>4)bad.push(k+':'+Math.round(ox)+'x'+Math.round(oy))}}
 const dg=G.en.filter(e=>e._dgR&&e._dgT>G.time-.15).length;return {bad,dg,tag:T.map(Math.round)}})()"""
GH="""((id)=>{const el=$(id);const R=el.getBoundingClientRect();return {gh:el.classList.contains('gh'),r:[R.left,R.top,R.right,R.bottom].map(Math.round)}})"""
async def main():
  ok=True
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
    for name,w,h in [('se',667,375),('i14',844,390),('pm',932,430)]:
      ctx=await b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,is_mobile=True,has_touch=True)
      pg=await ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:m.type=='error' and errs.append(m.text[:160]))
      await pg.goto('file://'+os.path.abspath(HTML));await pg.wait_for_timeout(1800)
      for tag,ch,si,n,atk,dx in [('c1_thr',1,1,2,'THRUST',34),('c1_swp',1,1,1,'SWEEP',30),('c6_thr',5,2,3,'THRUST',26)]:
        await pg.evaluate(f"toHub();startMode('story',{{ch:{ch},noTalk:1}});G.si={si};G.startStage()");await pg.wait_for_timeout(2600)
        await pg.evaluate("TALK&&TALK.finish()");await pg.wait_for_timeout(300)
        typ=await pg.evaluate("G.obj&&G.obj.type")
        if typ!='defend':print(name,tag,'not defend',typ);ok=False;continue
        cnt=await pg.evaluate(SET+f"({n},'{atk}',{dx})")
        res=None;worst=[]
        for i in range(8):
          await pg.evaluate(HOLD+f"({dx})");await pg.wait_for_timeout(110)
          r=await pg.evaluate(OV);worst+=r['bad'];res=r
        await pg.screenshot(path=f'{OUT}/vill_{name}_{tag}.png')
        good=not worst and res['dg']>=1
        print(name,tag,'enemies',cnt,res,'overlaps',worst[:4],'OK' if good else 'FAIL');ok&=good
      # hit flash + low hp colour must not throw
      await pg.evaluate("G.vill.hp=4;G.vill.flash=.3");await pg.wait_for_timeout(120);await pg.screenshot(path=f'{OUT}/vill_{name}_hit.png')
      # ghost: move the villager under 手里剑 (bTool), clear enemies -> the button must ghost; move away -> it restores
      await pg.evaluate("for(const e of G.en.slice())G.en.splice(G.en.indexOf(e),1);G.spawnT=99;G.vill.flash=0;G.vill.hp=10")
      br=await pg.evaluate(GH+"('bTool')")
      cx=(br['r'][0]+br['r'][2])/2
      await pg.evaluate(f"(()=>{{const S=G.S;G.vill.x=G.camX+{cx}/S-(G.kx||0)}})()")
      for i in range(6):
        await pg.evaluate("G.vill.flash=.3");await pg.wait_for_timeout(100)
      g1=await pg.evaluate(GH+"('bTool')")
      await pg.screenshot(path=f'{OUT}/vill_{name}_ghost.png')
      g0=await pg.evaluate("(()=>{G.vill.flash=0;return 1})()");await pg.wait_for_timeout(900);g3=await pg.evaluate(GH+"('bTool')")
      await pg.evaluate("G.vill.x=G.camX+G.W*.12");await pg.wait_for_timeout(900)
      g2=await pg.evaluate(GH+"('bTool')")
      good=g1['gh'] and not g2['gh'] and not g3['gh']
      print(name,'ghost under(hit)',g1,'calm',g3['gh'],'after',g2,'OK' if good else 'FAIL');ok&=good
      # dead villager: no tag rect pushed, no errors
      await pg.evaluate("G.vill.hp=0");await pg.wait_for_timeout(400)
      d=await pg.evaluate("G.vill.dead?G._lbF.filter(r=>r[4]===G.vill).length:-1")
      print(name,'dead tag rects',d);ok&=d==0
      print(name,'ERR',errs[:3]);ok&=not errs
      await ctx.close()
    await b.close()
  print('PASS' if ok else 'FAIL');sys.exit(0 if ok else 1)
asyncio.run(main())
