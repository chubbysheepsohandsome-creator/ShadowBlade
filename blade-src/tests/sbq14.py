# 支线 s14「踏头」（旧足轻·权六 x18330，白芒原·天守）：3 种手机尺寸；
# 「!」标记；首谈接任务→选择框（按钮在屏内 ≥36px）；敌人在侧拒绝；试炼中无敌人/不扣血；
# 木人、「危·下段」标签、「踩头」标签、权六都在屏内，标签不在按钮下、不压顶部 HUD；
# 真实点「跳」按钮：横扫前起跳、空中再点 → 十个全踏（core.js jump → stStomp，有「踏」字）→ 首通 1000 + 护符「鸦踏」；
# 不按 → 4 次「被扫中」提前结束无奖励；只跳一次 → 提示「只跳不踏」；每日首通 +250 只一次；
# 「鸦踏」：对真敌人踏头削架势 ×1.6 且回 1 灵符（无护符不触发）；六境图列出；无 pageerror / console.error。
# 用法：python3 tests/sbq14.py <outdir>  （环境变量 SB 可指向别的 index.html）
import asyncio,os,sys
from playwright.async_api import async_playwright
OUT=sys.argv[1] if len(sys.argv)>1 else '/tmp';os.makedirs(OUT,exist_ok=True)
URL=os.environ.get('SB','file://'+os.path.abspath('dist/index.html'))
CASES=[('se',667,375),('i14',844,390),('pm',932,430)]
if os.environ.get('ONLY'):CASES=[c for c in CASES if c[0] in os.environ['ONLY'].split(',')]
LVL="if(G.state==='LVL')document.querySelector('#cards .card')?.click();"
CLR="for(const e of G.en.slice())G.en.splice(G.en.indexOf(e),1);for(const k in W_.active)delete W_.active[k];"
AUTO="""((mode)=>{clearInterval(window.__bt);let last=-1;const tap=id=>{const b=$(id);b.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));setTimeout(()=>b.dispatchEvent(new PointerEvent('pointerup',{bubbles:true})),50)};
 window.__bt=setInterval(()=>{const T=W_.trial;if(!T||T.kind!=='stomp'||T.end||!T.s)return;const s=T.s;
  if(s.ph==='wind'&&T.cur.D-s.pt<.22&&last!==T.si&&G.p.ground){last=T.si;tap('bJump');if(mode==='perfect')setTimeout(()=>tap('bJump'),190)}
 },10)})"""
RECTS="""(()=>{const sx=innerWidth/G.W,sy=innerHeight/LH,X=x=>(x-G.camX)*sx;const out={};const T=W_.trial,s=T&&T.s;
 if(s){out.post=[X(s.x-14),(GY-ST.H-2)*sy,X(s.x+14),(GY-ST.H+20)*sy];out.danger=[X(s.x-40),(GY-ST.H-64)*sy,X(s.x+40),(GY-ST.H-16)*sy]}
 const gx=T&&T.kind==='stomp'&&typeof stGonPos==='function'?stGonPos(T):ST.x;const gy=T&&T.kind==='stomp'&&T.gy<GY?T.gy:GY,gx2=gy<GY?T.gx:gx;out.gon=[X(gx2-22),(gy-96)*sy,X(gx2+22),gy*sy];if(T&&T.clk>.8&&s){const g2=out.gon,p2=out.post;if(p2&&Math.min(g2[2],p2[2])-Math.max(g2[0],p2[0])>6)out.gonPost=1}
 const btn=['bSlash','bParry','bJump','bDash','bArt','bTool','bHeal','bSwap','stickBase'].map(i=>[i,$(i)]).filter(([i,e])=>e&&e.offsetWidth&&!e.classList.contains('hide')).map(([i,e])=>{const r=e.getBoundingClientRect();return[i,[r.left,r.top,r.right,r.bottom]]});
 const hit=[];for(const k of ['danger','post',...(T&&T.clk>.8?['gon']:[])])if(out[k])for(const[i,r]of btn){const a=out[k];let o;
  if(i==='stickBase'){const cx=(r[0]+r[2])/2,cy=(r[1]+r[3])/2,rad=(r[2]-r[0])/2,nx=Math.max(a[0],Math.min(cx,a[2])),ny=Math.max(a[1],Math.min(cy,a[3]));o=Math.hypot(nx-cx,ny-cy)<rad-4}
  else{const ox=Math.min(a[2],r[2])-Math.max(a[0],r[0]),oy=Math.min(a[3],r[3])-Math.max(a[1],r[1]);o=ox>4&&oy>4}
  if(o)hit.push(k+'/'+i)}
 const hud=['plRow','postRow','mid','stats','pauseB','bMap'].map(i=>$(i)).filter(e=>e&&e.offsetWidth).map(e=>[e.id,e.getBoundingClientRect()]);for(const k of ['danger']){const d=out[k];if(!d)continue;for(const[id,r]of hud){const ox=Math.min(d[2],r.right)-Math.max(d[0],r.left),oy=Math.min(d[3],r.bottom)-Math.max(d[1],r.top);if(ox>2&&oy>2)hit.push(k+'/hud:'+id)}}
 const off=Object.entries(out).filter(([k,a])=>a[0]<0||a[2]>innerWidth||a[1]<0||a[3]>innerHeight).map(([k])=>k);if(out.gonPost)hit.push('gon/post');delete out.gonPost;return{hit,off,btn:btn.length}})()"""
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
  await pg.evaluate(CLR+"G.p.x=ST.x+20;G.p.face=-1");await pg.wait_for_timeout(250)
  await pg.evaluate("worldInteract()");await choose(pg,bad,tag+'a','go',['go','chat','bye'])
  await choose(pg,bad,tag,'go',['go','bye'],shot)
  r=await pg.evaluate("[!!G.lock,!!(W_.trial&&W_.trial.kind==='stomp'),G.state]")
  if r!=[True,True,'PLAY']:bad.append(tag+' start %s'%r)
async def run(b,n,w,h):
  bad=[]
  ctx=await b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,is_mobile=True,has_touch=True)
  pg=await ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
  pg.on('console',lambda m:errs.append('console '+m.text) if m.type=='error' else None)
  await pg.goto(URL);await pg.wait_for_timeout(1500)
  await pg.evaluate("localStorage.clear();location.reload()");await pg.wait_for_timeout(1800)
  await pg.evaluate("SV.world={started:1,main:5,shr:{0:1,1:1,2:1,3:1,4:1,5:1},q:{},lastShr:5,pos:18250,camps:{c0:'done',c6:'done'},bossDone:{oboro:1,genmei:1,enki:1,hyoga:1},lvl:12,xp:0,xpNext:200,skills:[],inv:{charm:0,bead:0,steel:0}};saveSV();openPanel('world')");await pg.wait_for_timeout(900)
  await pg.evaluate("TALK&&TALK.finish()");await pg.wait_for_timeout(300)
  await pg.evaluate(LVL+CLR+"G.p.inv=99;G.p.x=ST.x+20;G.p.face=-1");await pg.wait_for_timeout(700)
  await pg.evaluate(LVL+CLR+"G.p.inv=0");await pg.wait_for_timeout(200)
  r=await pg.evaluate("[W_.near&&W_.near.o.id,$('bAct').textContent,!$('bAct').classList.contains('hide'),questMark('gon')]")
  if r!=['gon','交谈',True,'!']:bad.append('near %s'%r)
  await pg.evaluate("G.p.x=ST.x-120;G.p.face=1");await pg.wait_for_timeout(500);await pg.screenshot(path=f'{OUT}/q14_{n}_near.png');await pg.evaluate("G.p.x=ST.x+20");await pg.wait_for_timeout(200)
  await pg.evaluate(CLR+"worldInteract()");await pg.wait_for_timeout(300)
  await pg.screenshot(path=f'{OUT}/q14_{n}_talk0.png')
  await finish_talk(pg)
  await choose(pg,bad,'c0','bye',['go','bye'],f'{OUT}/q14_{n}_choice.png')
  if await pg.evaluate("[SV.world.q.s14,G.state,!!G.lock,questMark('gon')].join()")!='1,PLAY,false,':bad.append('accept')
  await pg.evaluate("worldInteract()");await choose(pg,bad,'chat','chat',['go','chat','bye']);await pg.wait_for_timeout(200)
  if await pg.evaluate("G.state")!='TALK' or '天守' not in await pg.evaluate("$('talk').textContent"):bad.append('chat')
  await finish_talk(pg)
  await pg.evaluate("worldMap()");await pg.wait_for_timeout(300)
  if not await pg.evaluate("$('wmap').textContent.includes('踏头')"):bad.append('map active')
  await pg.evaluate("$('wmClose').click()");await pg.wait_for_timeout(200)
  await pg.evaluate("const e=G.spawn('RONIN',{x:ST.x+200});e.aggro=true;e.in=1");await pg.wait_for_timeout(100)
  await pg.evaluate("G.p.x=ST.x+20;worldInteract()");await pg.wait_for_timeout(300)
  await choose(pg,bad,'ref','go',['go','chat','bye'])
  if await pg.evaluate("G.state")!='PLAY' or '敌人就在近旁' not in await pg.evaluate("$('toast').textContent"):bad.append('refuse')
  # run 1: perfect via real 跳 taps
  await pg.evaluate("G.soulRun=100;SV.charms.crow=0;window.__st=[];const os=G.stamp.bind(G);G.stamp=function(s,...a){window.__st.push(s);return os(s,...a)};0")
  hp0=await pg.evaluate("G.p.hp")
  await start(pg,bad,'c1',f'{OUT}/q14_{n}_choice2.png')
  await pg.evaluate(AUTO+"('perfect')")
  shots=set();lay=0
  for k in range(2000):
    st=await pg.evaluate("W_.trial?[W_.trial.s?W_.trial.s.ph:W_.trial.ph,W_.trial.ok,W_.trial.end,G.en.length,W_.trial.si,W_.trial.miss,W_.trial.s&&W_.trial.s.res]:null")
    if not st or st[2]:break
    if st[3]:bad.append('enemy in trial');break
    if st[0]=='wind':
      r=await pg.evaluate(RECTS);lay+=1
      if r['hit'] or r['off'] or r['btn']<6:bad.append('layout si%d %s'%(st[4],r));break
      if ('w%d'%(st[4]//4)) not in shots:shots.add('w%d'%(st[4]//4));await pg.screenshot(path=f'{OUT}/q14_{n}_wind{st[4]}.png')
    if st[0]=='down' and st[6]==1 and 'stomp' not in shots:shots.add('stomp');await pg.screenshot(path=f'{OUT}/q14_{n}_stomp.png')
    await pg.wait_for_timeout(25)
  r=await pg.evaluate("W_.trial?[W_.trial.ok,W_.trial.miss,W_.trial.end,W_.trial.ok2]:'gone'")
  if r!='gone' and not(r[0]==10 and r[1]==0 and r[2] and r[3]):bad.append('perfect %s'%r)
  if lay<5:bad.append('layout checks %d'%lay)
  if await pg.evaluate("G.p.hp")!=hp0:bad.append('hp changed')
  if await pg.evaluate("window.__st.filter(s=>s==='踏').length")<10:bad.append('stamps %s'%await pg.evaluate("window.__st"))
  for k in range(100):
    if await pg.evaluate("!W_.trial&&G.state==='TALK'"):break
    await pg.wait_for_timeout(100)
  await pg.screenshot(path=f'{OUT}/q14_{n}_result.png')
  await finish_talk(pg);await pg.wait_for_timeout(300)
  r=await pg.evaluate("[SV.world.q.s14,SV.charms.crow,Math.round(G.soulRun),!!G.lock,!!W_.trial,SV.world.stBest,$('toast').textContent,questMark('gon')]")
  if not(r[0]==2 and r[1]==1 and r[2]>=1100 and not r[3] and not r[4] and r[5]==10 and '鸦踏' in r[6] and r[7]==''):bad.append('win %s'%r)
  s0=r[2]
  # run 2: no presses
  await pg.evaluate("window.__tx=[];const o=G.text.bind(G);G.text=function(x,y,s,...a){window.__tx.push(s);return o(x,y,s,...a)};0")
  await start(pg,bad,'c2');await pg.evaluate("clearInterval(window.__bt)")
  for k in range(600):
    st=await pg.evaluate("W_.trial?[W_.trial.ph,W_.trial.miss]:null")
    if not st:break
    if st[1]==1 and 'miss' not in shots:shots.add('miss');await pg.wait_for_timeout(80);await pg.screenshot(path=f'{OUT}/q14_{n}_miss.png')
    await pg.wait_for_timeout(50)
  await wait_result(pg)
  r=await pg.evaluate("[Math.round(G.soulRun),!!G.lock,!!W_.trial,$('toast').textContent,G.state,SV.world.stBest,G.p.hp,window.__tx.filter(s=>s.startsWith('被扫中')).length]")
  if not(r[0]==s0 and not r[1] and not r[2] and '未成' in r[3] and r[4]=='PLAY' and r[5]==10 and r[6]==hp0 and r[7]==4):bad.append('fail %s'%r)
  # run 3: jump only once
  await pg.evaluate("window.__tx=[]")
  await start(pg,bad,'c3');await pg.evaluate(AUTO+"('jumponly')");await wait_result(pg)
  r=await pg.evaluate("[Math.round(G.soulRun),$('toast').textContent,window.__tx.join('|')]")
  if not(r[0]==s0 and '未成' in r[1] and '只跳不踏' in r[2] and '被扫中' not in r[2]):bad.append('jumponly %s'%r)
  # run 4: again same day, then next day
  await start(pg,bad,'c4');await pg.evaluate(AUTO+"('perfect')");await wait_result(pg)
  r=await pg.evaluate("[Math.round(G.soulRun),$('toast').textContent]")
  if not(r[0]==s0 and '已领' in r[1]):bad.append('again %s'%r)
  await pg.evaluate("SV.world.stD.d='x'")
  await start(pg,bad,'c5');await pg.evaluate(AUTO+"('perfect')");await wait_result(pg)
  r=await pg.evaluate("[Math.round(G.soulRun),$('toast').textContent]")
  if not(r[0]==s0+250 and '今日首通' in r[1]):bad.append('daily %s'%r)
  await pg.evaluate("clearInterval(window.__bt)")
  await pg.evaluate(CLR+"worldMap()");await pg.wait_for_timeout(300);await pg.screenshot(path=f'{OUT}/q14_{n}_map.png')
  await pg.evaluate("$('wmClose').click()");await pg.wait_for_timeout(200)
  # 鸦踏 charm on a real enemy stomp
  res=[]
  for eq in [0,1]:
    cs=["[]","['crow']"][eq]
    await pg.evaluate(CLR+f"G.CH=new Set({cs});G.p.x=ST.x-300;G.p.y=GY;G.p.ground=true;G.p.st='IDLE';G.p.em=0;const e=G.spawn('RONIN',{{x:ST.x-260}});e.post=0;e.aggro=false;window.__e=e;0")
    await pg.wait_for_timeout(100)
    await pg.evaluate("G.p.x=__e.x-30;G.p.y=GY-60;G.p.ground=false;G.p.jumps=1;G.p.st='IDLE';G.jump()")
    res.append(await pg.evaluate("[Math.round(__e.post),G.p.em]"))
  if not(res[1][0]>res[0][0]*1.4 and res[1][1]==1 and res[0][1]==0):bad.append('crow %s'%res)
  await pg.evaluate(CLR+"G.CH=new Set(SV.charmEq)")
  r=await pg.evaluate("CHARMS.some(c=>c.id==='crow')")
  if not r:bad.append('charm list')
  await ctx.close()
  return bad,errs
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
    ok=True
    for n,w,h in CASES:
      bad,errs=await run(b,n,w,h);print(n,'OK' if not bad and not errs else 'FAIL',bad,errs[:3]);ok=ok and not bad and not errs
    await b.close();print('PASS' if ok else 'FAILED');sys.exit(0 if ok else 1)
asyncio.run(main())
