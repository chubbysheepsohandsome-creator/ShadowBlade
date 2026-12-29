# v75 印章大字给「危」让路：试奥义（s15）明镜止水关里，奥义名「明镜止水」/「弾」等印章与亮着的卷藁「危」相交时淡到 ≤0.35（危照常画出），
# 不相交时恢复到 ≥0.9；修罗血祭的计时环同理。另：普通战斗里玩家奥义印章压到敌人「危」（_lbF）时也会淡。SE/i14/PM，无 pageerror。
# 用法：python3 tests/sbstyield.py <outdir> [html]
import asyncio,os,sys,types
from playwright.async_api import async_playwright
OUT=sys.argv[1] if len(sys.argv)>1 else '/tmp';os.makedirs(OUT,exist_ok=True)
HTML=os.path.abspath(sys.argv[2]) if len(sys.argv)>2 else os.path.abspath('dist/index.html')
q=types.ModuleType('q');src=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'sbq15.py')).read().rsplit('asyncio.run(main())',1)[0]
sys_argv=sys.argv;sys.argv=['x',OUT,HTML];exec(compile(src,'sbq15','exec'),q.__dict__);sys.argv=sys_argv
# 每帧：印章矩形（与 render.js 同算法）对「危」矩形（卷藁 / 计时环 / _lbF）是否相交 + 印章当前淡出系数 _yk
PROBE="""(()=>{const T=W_.trial;if(!T)return null;const c=document.querySelector('canvas').getContext('2d');const L=(W_.aoLb&&W_.aoLb.t===G.time?W_.aoLb.L:[]).concat(G._lbF||[]);
 return G.stamps.filter(s=>!s.banner&&s.life>.05&&s._yk!=null||!s.banner&&s.life>.05&&s._yn===undefined).map(s=>{const k=s.life/s.max,sc=1+Math.max(0,(k-.75))*2.4,sx=s.x-G.camX;c.save();c.font=`900 ${s.size}px SBSerif,serif`;const hw=c.measureText(s.t).width*.5*sc+2,hh=s.size*.5*sc;c.restore();
  const hit=L.some(r=>r[2]>sx-hw&&r[0]<sx+hw&&r[3]>s.y-hh&&r[1]<s.y+hh);return [s.t,hit,s._yk==null?1:s._yk,L.length]})})()"""
async def trial(pg,bad,n,sc):
  await q.enter(pg,"'%s'"%sc);await q.start(pg,bad,n+sc)
  await pg.evaluate(q.AUTO+"('perfect')");fadeHit=0;fadeOk=0;clear=0;clrOk=0;shot=0;prev={}
  for k in range(2500):
    st=await pg.evaluate("W_.trial?[W_.trial.end,W_.trial.ri]:null")
    if not st or st[0]:break
    for t,hit,yk,nl in (await pg.evaluate(PROBE) or []):
      # 只看已持续两帧以上的状态（淡入淡出约 0.1 秒）
      if prev.get(t)==hit:
        if hit:fadeHit+=1;fadeOk+=yk<=.35
        else:clear+=1;clrOk+=yk>=.9
        if hit and shot<2 and t==q_art(sc):shot+=1;await pg.screenshot(path=f'{OUT}/sty_{n}_{sc}_{shot}.png')
      prev[t]=hit
    await pg.wait_for_timeout(16)
  await pg.evaluate("clearInterval(window.__bt)");await q.wait_result(pg)
  return fadeHit,fadeOk,clear,clrOk
def q_art(sc):return {'PARRY':'明镜止水','SHURA':'修罗血祭'}[sc]
async def run(b,n,w,h):
  bad=[];ctx=await b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,is_mobile=True,has_touch=True);pg=await ctx.new_page();errs=[]
  pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:errs.append('console '+m.text) if m.type=='error' else None)
  await pg.goto('file://'+HTML);await pg.wait_for_timeout(1500);await pg.evaluate("localStorage.clear();location.reload()");await pg.wait_for_timeout(1800)
  await pg.evaluate("SV.world={started:1,main:1,shr:{0:1},q:{s15:1},lastShr:0,pos:600,camps:{c0:'done'},bossDone:{},lvl:3,xp:0,xpNext:200,skills:[],inv:{charm:0,bead:0,steel:0}};saveSV()")
  fh,fo,cl,co=await trial(pg,bad,n,'PARRY')
  print(n,'PARRY overlap frames',fh,'faded',fo,'clear frames',cl,'full',co)
  if fh<1:bad.append('PARRY: art stamp never met a lit 危 (%d) — test setup?'%fh)
  if fo<fh*.9:bad.append('PARRY: stamp not faded over 危 %d/%d'%(fo,fh))
  if cl and co<cl*.9:bad.append('PARRY: stamp faded with nothing under it %d/%d'%(co,cl))
  fh,fo,cl,co=await trial(pg,bad,n,'SHURA')
  print(n,'SHURA overlap frames',fh,'faded',fo,'clear frames',cl,'full',co)
  if fh and fo<fh*.9:bad.append('SHURA: stamp not faded over ring %d/%d'%(fo,fh))
  # 普通战斗：敌人「危」标签（_lbF）正压在玩家头顶印章处 → 印章淡
  await pg.evaluate("toHub()");await pg.evaluate("SV.school='PARRY';saveSV();startMode('story',{ch:0,noTalk:1});G.si=0;G.startStage();TALK&&TALK.finish&&TALK.finish()");await pg.wait_for_timeout(600)
  await pg.evaluate(q.LVL+"G.p.inv=99;G.p.em=3;G.spawnT=99;G.stamps.length=0")
  r=None
  for k in range(12):
    await pg.evaluate("G.stamp('测试印章',G.p.x,G.p.y-140,'#fbbf24',30);G._lbF&&G._lbF.length;window.__fk=[G.p.x-G.camX-30,GY-160,G.p.x-G.camX+30,GY-120];G._lbFx=1")
    await pg.evaluate("(()=>{const o=G.drawOverlay;if(!o._w){G.drawOverlay=function(c){(this._lbF=this._lbF||[]).push(window.__fk);return o.call(this,c)};G.drawOverlay._w=1}})()")
    await pg.wait_for_timeout(300)
    r=await pg.evaluate("(G.stamps.find(s=>s.t==='测试印章')||{})._yk")
    if r is not None:break
  print(n,'combat _lbF fade',r)
  if r is None or r>.35:bad.append('combat stamp over 危 not faded %s'%r)
  await pg.screenshot(path=f'{OUT}/sty_{n}_combat.png')
  await ctx.close();return bad,errs
async def main():
  ok=True
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
    for n,w,h in q.CASES:
      bad,errs=await run(b,n,w,h);print(n,'OK' if not bad and not errs else 'FAIL',bad,errs[:3]);ok=ok and not bad and not errs
    await b.close();print('PASS' if ok else 'FAILED');sys.exit(0 if ok else 1)
asyncio.run(main())
