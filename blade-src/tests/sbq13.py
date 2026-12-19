# 支线 s13「避弹」（老炮手·铁斋 x10020，赤鬼之门物见橹下）：3 种手机尺寸；
# 「!」标记；首谈接任务→选择框（按钮在屏内 ≥36px）；敌人在侧拒绝；试炼中无敌人/不扣血；
# 铁斋（橹台上）、枪口、红线终点、二连标签、玩家站位都不在任何按钮/摇杆下且在屏内，标签不压顶部 HUD；
# 真实点「闪」按钮：蜡丸一出膛就闪 → 十二发全部神闪（含二连发第二发，靠神闪清零闪避冷却）→ 首通 1000 + 护符「硝烟」；
# 不按 → 5 次失手提前结束无奖励（提示「慢了」）；提早闪 → 提示「早了」；每日首通 +250 只一次；
# 「硝烟」：神闪后下一刀必定会心且只一刀（无护符不触发）；六境图列出；重载后保留；护符栏卡片可见；无 pageerror / console.error。
# 用法：python3 tests/sbq13.py <outdir>  （环境变量 SB 可指向别的 index.html）
import asyncio,os,sys
from playwright.async_api import async_playwright
OUT=sys.argv[1] if len(sys.argv)>1 else '/tmp';os.makedirs(OUT,exist_ok=True)
URL=os.environ.get('SB','file://'+os.path.abspath('dist/index.html'))
CASES=[('se',667,375),('i14',844,390),('pm',932,430)]
if os.environ.get('ONLY'):CASES=[c for c in CASES if c[0] in os.environ['ONLY'].split(',')]
LVL="if(G.state==='LVL')document.querySelector('#cards .card')?.click();"
CLR="for(const e of G.en.slice())G.en.splice(G.en.indexOf(e),1);for(const k in W_.active)delete W_.active[k];"
AUTO="""((mode)=>{clearInterval(window.__bt);let last=-1;const tap=id=>{const b=$(id);b.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));setTimeout(()=>b.dispatchEvent(new PointerEvent('pointerup',{bubbles:true})),60)};
 window.__bt=setInterval(()=>{const T=W_.trial;if(!T||T.kind!=='gun'||T.end)return;
  if(mode==='perfect'){if(T.shot>last+0&&T.b.some(b=>!b.res)){last=T.shot;tap('bDash')}}
  if(mode==='early'){if(T.ph==='aim'&&T.cur.D-T.pt<.75&&T.cur.D-T.pt>.6&&last!==T.si){last=T.si;tap('bDash')}}
 },10)})"""
RECTS="""(()=>{const sx=innerWidth/G.W,sy=innerHeight/LH,X=x=>(x-G.camX)*sx;const out={};const fy=GY-TP.ph,M=tpMuz();
 out.teppo=[X(TP.tx-22),(fy-90)*sy,X(TP.tx+22),fy*sy];out.muzzle=[X(M.x-8),(M.y-8)*sy,X(M.x+8),(M.y+8)*sy];
 out.aimEnd=[X(TP.P-14),(M.ty-10)*sy,X(TP.P+14),(M.ty+10)*sy];out.lab2=[X(TP.tx+70-50),(fy-101)*sy,X(TP.tx+70+50),(fy-85)*sy];
 out.player=[X(TP.P-24),(GY-78)*sy,X(TP.P+22),GY*sy];
 const btn=['bSlash','bParry','bJump','bDash','bArt','bTool','bHeal','bSwap','stickBase'].map(i=>[i,$(i)]).filter(([i,e])=>e&&e.offsetWidth&&!e.classList.contains('hide')).map(([i,e])=>{const r=e.getBoundingClientRect();return[i,[r.left,r.top,r.right,r.bottom]]});
 const hit=[];for(const k in out)for(const[i,r]of btn){const a=out[k];let o;
  if(i==='stickBase'){const cx=(r[0]+r[2])/2,cy=(r[1]+r[3])/2,rad=(r[2]-r[0])/2,nx=Math.max(a[0],Math.min(cx,a[2])),ny=Math.max(a[1],Math.min(cy,a[3]));o=Math.hypot(nx-cx,ny-cy)<rad-4}
  else{const ox=Math.min(a[2],r[2])-Math.max(a[0],r[0]),oy=Math.min(a[3],r[3])-Math.max(a[1],r[1]);o=ox>4&&oy>4}
  if(o)hit.push(k+'/'+i)}
 const hud=['plRow','postRow','mid','stats','pauseB','bMap'].map(i=>$(i)).filter(e=>e&&e.offsetWidth).map(e=>[e.id,e.getBoundingClientRect()]);for(const k of ['teppo','lab2','muzzle']){const d=out[k];for(const[id,r]of hud){const ox=Math.min(d[2],r.right)-Math.max(d[0],r.left),oy=Math.min(d[3],r.bottom)-Math.max(d[1],r.top);if(ox>2&&oy>2)hit.push(k+'/hud:'+id)}}
 const off=Object.entries(out).filter(([k,a])=>a[0]<0||a[2]>innerWidth||a[1]<0||a[3]>innerHeight).map(([k])=>k);return{hit,off,btn:btn.length}})()"""
async def finish_talk(pg):
  for k in range(40):
    if await pg.evaluate("G.state")!='TALK':break
    await pg.evaluate("TALK&&TALK.next()");await pg.wait_for_timeout(120)
async def wait_result(pg,limit=900):
  for k in range(limit):
    if await pg.evaluate("!W_.trial&&G.state==='TALK'"):break
    await pg.wait_for_timeout(100)
  await finish_talk(pg);await pg.wait_for_timeout(200)
async def choose(pg,bad,tag,v,want,shot=None):
  await pg.wait_for_timeout(300)
  if shot:await pg.screenshot(path=shot)
  if not await pg.evaluate("!!document.querySelector('#talk .tch')"):
    raise Exception(tag+' no choice %s'%await pg.evaluate("[G.state,$('toast').textContent,$('talk').textContent.slice(0,60),Math.round(G.p.x),W_.near&&W_.near.o.id]"))
  r=await pg.evaluate("[...document.querySelectorAll('#talk .tch')].map(b=>{const r=b.getBoundingClientRect();return [b.dataset.v,r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight,r.height]})")
  if [x[0] for x in r]!=want or not all(x[1] and x[2]>=36 for x in r):bad.append(tag+' choice %s'%r)
  await pg.evaluate("document.querySelector('#talk .tch[data-v=%s]').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}))"%v);await pg.wait_for_timeout(300)
async def start(pg,bad,tag,shot=None):
  await pg.evaluate(CLR+"G.p.x=TP.x+20;G.p.face=-1");await pg.wait_for_timeout(250)
  await pg.evaluate("worldInteract()");await choose(pg,bad,tag+'a','go',['go','chat','bye'])
  await choose(pg,bad,tag,'go',['go','bye'],shot)
  r=await pg.evaluate("[!!G.lock,!!(W_.trial&&W_.trial.kind==='gun'),G.state]")
  if r!=[True,True,'PLAY']:bad.append(tag+' start %s'%r)
async def run(b,n,w,h):
  bad=[]
  ctx=await b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,is_mobile=True,has_touch=True)
  pg=await ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
  pg.on('console',lambda m:errs.append('console '+m.text) if m.type=='error' else None)
  await pg.goto(URL);await pg.wait_for_timeout(1500)
  await pg.evaluate("localStorage.clear();location.reload()");await pg.wait_for_timeout(1800)
  await pg.evaluate("SV.world={started:1,main:4,shr:{0:1,1:1,2:1,3:1},q:{},lastShr:3,pos:9960,camps:{c0:'done',c3:'done',c4:'done'},bossDone:{oboro:1,genmei:1},lvl:6,xp:0,xpNext:200,skills:[],inv:{charm:0,bead:0,steel:0}};saveSV();openPanel('world')");await pg.wait_for_timeout(900)
  await pg.evaluate("TALK&&TALK.finish()");await pg.wait_for_timeout(300)
  await pg.evaluate(LVL+CLR+"G.p.inv=99;G.p.x=TP.x+20;G.p.face=-1");await pg.wait_for_timeout(700)
  await pg.evaluate(CLR+"G.p.inv=0");await pg.wait_for_timeout(200)
  r=await pg.evaluate("[W_.near&&W_.near.o.id,$('bAct').textContent,!$('bAct').classList.contains('hide'),questMark('teppo')]")
  if r!=['teppo','交谈',True,'!']:bad.append('near %s'%r)
  await pg.evaluate("G.p.x=TP.x+56");await pg.wait_for_timeout(400);await pg.screenshot(path=f'{OUT}/q13_{n}_near.png');await pg.evaluate("G.p.x=TP.x+20");await pg.wait_for_timeout(200)
  # first talk = intro -> choice; leave
  await pg.evaluate(CLR+"worldInteract()");await pg.wait_for_timeout(300)
  await pg.screenshot(path=f'{OUT}/q13_{n}_talk0.png')
  await finish_talk(pg)
  await choose(pg,bad,'c0','bye',['go','bye'],f'{OUT}/q13_{n}_choice.png')
  if await pg.evaluate("[SV.world.q.s13,G.state,!!G.lock,questMark('teppo')].join()")!='1,PLAY,false,':bad.append('accept')
  await pg.evaluate("worldInteract()");await choose(pg,bad,'chat','chat',['go','chat','bye']);await pg.wait_for_timeout(200)
  if await pg.evaluate("G.state")!='TALK' or '炮台' not in await pg.evaluate("$('talk').textContent"):bad.append('chat')
  await finish_talk(pg)
  await pg.evaluate("worldMap()");await pg.wait_for_timeout(300)
  if not await pg.evaluate("$('wmap').textContent.includes('避弹')"):bad.append('map active')
  await pg.evaluate("$('wmClose').click()");await pg.wait_for_timeout(200)
  await pg.evaluate("const e=G.spawn('RONIN',{x:TP.x+200});e.aggro=true;e.in=1");await pg.wait_for_timeout(100)
  await pg.evaluate("G.p.x=TP.x+20;worldInteract()");await pg.wait_for_timeout(300)
  await choose(pg,bad,'ref','go',['go','chat','bye'])
  if await pg.evaluate("G.state")!='PLAY' or '敌人就在近旁' not in await pg.evaluate("$('toast').textContent"):bad.append('refuse')
  # run 1: perfect via real 闪 taps
  await pg.evaluate("G.soulRun=100;SV.charms.smoke=0")
  hp0=await pg.evaluate("G.p.hp")
  await start(pg,bad,'c1',f'{OUT}/q13_{n}_choice2.png')
  await pg.evaluate(AUTO+"('perfect')")
  await pg.wait_for_timeout(500)
  r=await pg.evaluate(RECTS)
  if r['hit'] or r['off'] or r['btn']<6:bad.append('layout %s'%r)
  shots=set()
  for k in range(1500):
    st=await pg.evaluate("W_.trial?[W_.trial.ph,W_.trial.cur&&(W_.trial.cur.n||1),+(W_.trial.cur?W_.trial.cur.D-W_.trial.pt:9).toFixed(2),W_.trial.ok,W_.trial.end,G.en.length,W_.trial.si,W_.trial.b.length,W_.trial.miss]:null")
    if not st or st[4]:break
    if st[5]:bad.append('enemy in trial');break
    if st[0]=='aim' and st[2]<.15 and ('a%d'%st[1]) not in shots:shots.add('a%d'%st[1]);await pg.screenshot(path=f'{OUT}/q13_{n}_aim{st[1]}.png')
    if st[0]=='aim2' and 'a2b' not in shots:shots.add('a2b');await pg.screenshot(path=f'{OUT}/q13_{n}_aim2.png')
    if st[7] and 'fly' not in shots:shots.add('fly');await pg.screenshot(path=f'{OUT}/q13_{n}_fly.png')
    await pg.wait_for_timeout(25)
  r=await pg.evaluate("W_.trial?[W_.trial.ok,W_.trial.miss,W_.trial.end,W_.trial.ok2]:'gone'")
  if r!='gone' and not(r[0]==12 and r[1]==0 and r[2] and r[3]):bad.append('perfect %s'%r)
  if await pg.evaluate("G.p.hp")!=hp0:bad.append('hp changed')
  for k in range(100):
    if await pg.evaluate("!W_.trial&&G.state==='TALK'"):break
    await pg.wait_for_timeout(100)
  await pg.screenshot(path=f'{OUT}/q13_{n}_result.png')
  await finish_talk(pg);await pg.wait_for_timeout(300)
  r=await pg.evaluate("[SV.world.q.s13,SV.charms.smoke,Math.round(G.soulRun),!!G.lock,!!W_.trial,SV.world.tpBest,$('toast').textContent,questMark('teppo')]")
  if not(r[0]==2 and r[1]==1 and r[2]>=1100 and not r[3] and not r[4] and r[5]==12 and '硝烟' in r[6] and r[7]==''):bad.append('win %s'%r)
  s0=r[2]
  # run 2: no presses
  await pg.evaluate("window.__tx=[];const o=G.text.bind(G);G.text=function(x,y,s,...a){window.__tx.push(s);return o(x,y,s,...a)};0")
  await start(pg,bad,'c2');await pg.evaluate("clearInterval(window.__bt)")
  for k in range(600):
    st=await pg.evaluate("W_.trial?[W_.trial.ph,W_.trial.miss]:null")
    if not st:break
    if st[1]==1 and 'miss' not in shots:shots.add('miss');await pg.wait_for_timeout(80);await pg.screenshot(path=f'{OUT}/q13_{n}_miss.png')
    await pg.wait_for_timeout(50)
  await wait_result(pg)
  r=await pg.evaluate("[Math.round(G.soulRun),!!G.lock,!!W_.trial,$('toast').textContent,G.state,SV.world.tpBest,G.p.hp,window.__tx.filter(s=>s.startsWith('慢了')).length]")
  if not(r[0]==s0 and not r[1] and not r[2] and '未成' in r[3] and r[4]=='PLAY' and r[5]==12 and r[6]==hp0 and r[7]==5):bad.append('fail %s'%r)
  # run 3: early dashes
  await pg.evaluate("window.__tx=[]")
  await start(pg,bad,'c3');await pg.evaluate(AUTO+"('early')");await wait_result(pg)
  r=await pg.evaluate("[Math.round(G.soulRun),$('toast').textContent,window.__tx.join('|')]")
  if not(r[0]==s0 and '未成' in r[1] and '早了' in r[2]):bad.append('early %s'%r)
  # run 4: again same day
  await start(pg,bad,'c4');await pg.evaluate(AUTO+"('perfect')");await wait_result(pg)
  r=await pg.evaluate("[Math.round(G.soulRun),$('toast').textContent]")
  if not(r[0]==s0 and '已领' in r[1]):bad.append('again %s'%r)
  await pg.evaluate("SV.world.tpD.d='x'")
  await start(pg,bad,'c5');await pg.evaluate(AUTO+"('perfect')");await wait_result(pg)
  r=await pg.evaluate("[Math.round(G.soulRun),$('toast').textContent]")
  if not(r[0]==s0+250 and '今日首通' in r[1]):bad.append('daily %s'%r)
  await pg.evaluate("clearInterval(window.__bt)")
  await pg.evaluate(CLR+"worldMap()");await pg.wait_for_timeout(300);await pg.screenshot(path=f'{OUT}/q13_{n}_map.png')
  r=await pg.evaluate("[$('wmap').textContent.includes('避弹'),(()=>{const r=$('wmClose').getBoundingClientRect();return r.bottom<=innerHeight&&r.top>=0})()]")
  if r!=[True,True]:bad.append('map %s'%r)
  await pg.evaluate("$('wmClose').click()")
  await pg.evaluate("worldSave(G);location.reload()");await pg.wait_for_timeout(1800)
  if not await pg.evaluate("SV.world.tpBest===12&&SV.world.q.s13===2&&SV.charms.smoke===1"):bad.append('persist')
  await pg.evaluate("openPanel('charms')");await pg.wait_for_timeout(500)
  r=await pg.evaluate("""(()=>{const it=[...document.querySelectorAll('.item')].find(e=>e.textContent.includes('硝烟'));if(!it)return 'none';it.scrollIntoView({block:'center'});const r=it.getBoundingClientRect();const bt=it.querySelector('button');return [r.top>=0&&r.bottom<=innerHeight,bt?bt.getBoundingClientRect().height:0]})()""")
  if r=='none' or not r[0] or r[1]<30:bad.append('charm card %s'%r)
  await pg.wait_for_timeout(200);await pg.screenshot(path=f'{OUT}/q13_{n}_charms.png')
  T="""(()=>{const R=Math.random;Math.random=()=>.99;const p=G.p;const e=G.spawn('RONIN',{x:p.x+40});e.in=1;e.hp=e.maxHp=999;e.maxPost=9999;e.face=-1;p.face=1;
   p.dashT=.1;p.inv=.2;p.dodgeAt=G.time;G.nearMiss('GUN',{x:p.x+60});const out=[];for(let i=0;i<2;i++){const h0=e.hp;e.guardT=0;e.hc=0;G.hitEnemy(e,{force:1});out.push(+(h0-e.hp).toFixed(3))}Math.random=R;return out})()"""
  await pg.evaluate("SV.charmEq=['smoke'];saveSV();toHub();startMode('story',{ch:0,noTalk:1})");await pg.wait_for_timeout(700)
  await pg.evaluate(CLR);r1=await pg.evaluate(T)
  await pg.evaluate("SV.charmEq=[];saveSV();toHub();startMode('story',{ch:0,noTalk:1})");await pg.wait_for_timeout(700)
  await pg.evaluate(CLR);r2=await pg.evaluate(T)
  if not(r1[0]>r1[1]*1.5 and abs(r2[0]-r2[1])<1e-6 and abs(r1[1]-r2[1])<1e-6):bad.append('charm effect %s %s'%(r1,r2))
  bad+=errs;await ctx.close();return bad
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
    tot=0
    for n,w,h in CASES:
      try:bad=await run(b,n,w,h)
      except Exception as ex:bad=['EXC '+str(ex)[:600]]
      tot+=len(bad);print(n,'OK' if not bad else 'FAIL',bad,flush=True)
    await b.close();print('ALL OK' if not tot else 'FAILED')
asyncio.run(main())
