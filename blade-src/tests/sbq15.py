# 支线 s15「试奥义」（老剑士·松庵 x600，苇名渔村）：3 种手机尺寸 × 4 条刀道；
# 「!」标记（无流派时没有、交谈只叫你去选流派）；首谈接任务→选择框（按钮在屏内 ≥36px）；敌人在侧拒绝；试炼中无敌人/不扣血（修罗献的血还回）；
# 真实点「奥义/斩」按钮：明镜止水（危亮起后放）/ 天龙闪（朝向一列）/ 雷落（落进紫圈）/ 修罗血祭（七息斩尽）三关全过 → 首通 800 魂玉 + 修为 +80；
# 换刀道首通 +300 + 修为 +80；同日再过无奖励；次日首通 +200 + 修为 +20；明镜不按 → 3 次失手提前结束无奖励；普通弹刀 → 「弹刀只接一记」；
# 天龙闪朝错方向 → 「没斩中」；卷藁、「危」、松庵都在屏内，不压顶部 HUD，松庵不在摇杆下；六境图列出；无 pageerror / console.error。
# 用法：python3 tests/sbq15.py <outdir> [html]  （或环境变量 SB 指向别的 index.html；ONLY=se,i14 只跑部分尺寸）
import asyncio,os,sys
from playwright.async_api import async_playwright
OUT=sys.argv[1] if len(sys.argv)>1 else '/tmp';os.makedirs(OUT,exist_ok=True)
URL=('file://'+os.path.abspath(sys.argv[2])) if len(sys.argv)>2 else os.environ.get('SB','file://'+os.path.abspath('dist/index.html'))
CASES=[('se',667,375),('i14',844,390),('pm',932,430)]
if os.environ.get('ONLY'):CASES=[c for c in CASES if c[0] in os.environ['ONLY'].split(',')]
LVL="if(G.state==='LVL')document.querySelector('#cards .card')?.click();"
CLR="for(const e of G.en.slice())G.en.splice(G.en.indexOf(e),1);for(const k in W_.active)delete W_.active[k];"
AUTO="""((mode)=>{clearInterval(window.__bt);let lt=0;const tap=id=>{const b=$(id);b.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));setTimeout(()=>b.dispatchEvent(new PointerEvent('pointerup',{bubbles:true})),40)};
 window.__bt=setInterval(()=>{const T=W_.trial;if(!T||T.kind!=='ao'||T.end||T.ph!=='ready')return;const p=G.p,now=performance.now();
  if(mode==='none')return;
  if(mode==='deflect'){if(T.pt>=1.24&&now-lt>500){lt=now;tap('bParry')}return}
  if(T.sc==='PARRY'){if(!T.used&&T.pt>=1.12)tap('bArt');return}
  if(T.sc==='GALE'){if(!T.used&&T.pt>.5){p.face=mode==='wrong'?-T.dir:T.dir;tap('bArt')}return}
  if(T.sc==='LIGHTNING'){if(!T.used&&T.pt>.5&&p.ground){p.x=T.c;tap('bArt')}return}
  if(T.sc==='SHURA'){if(!T.used){if(T.pt>.5)tap('bArt');return}if(G.shuraT<=0||now-lt<330||p.st!=='IDLE'&&p.st!=='RUN')return;const s=T.posts.filter(s=>!s.cut).sort((a,b)=>Math.abs(a.x-p.x)-Math.abs(b.x-p.x))[0];if(!s)return;const d=s.x>=p.x?1:-1;p.x=s.x-d*50;p.face=d;lt=now;tap('bSlash')}
 },20)})"""
RECTS="""(()=>{const sx=innerWidth/G.W,sy=innerHeight/LH,X=x=>(x-G.camX)*sx;const T=W_.trial,out={};
 T.posts.forEach((s,i)=>{if(s.cut||s.up<.9)return;out['post'+i]=[X(s.x-9),(GY-s.h)*sy,X(s.x+9),(GY-s.h+18)*sy];if(s.warn)out['danger'+i]=[X(s.x-16),(GY-s.h-54)*sy,X(s.x+16),(GY-s.h-24)*sy]});
 const gx=T.gy<GY?T.gx:aoPos(T),gy=T.gy<GY?T.gy:GY;out.npc=[X(gx-18),(gy-90)*sy,X(gx+18),gy*sy];
 const hud=['plRow','postRow','mid','stats','pauseB','bMap'].map(i=>$(i)).filter(e=>e&&e.offsetWidth).map(e=>[e.id,e.getBoundingClientRect()]);const hit=[];
 for(const k in out){const d=out[k];if(k.startsWith('post'))continue;for(const[id,r]of hud){const ox=Math.min(d[2],r.right)-Math.max(d[0],r.left),oy=Math.min(d[3],r.bottom)-Math.max(d[1],r.top);if(ox>2&&oy>2)hit.push(k+'/hud:'+id)}}
 const st=$('stickBase');if(st&&st.offsetWidth&&T.clk>.8){const r=st.getBoundingClientRect(),a=out.npc,cx=(r.left+r.right)/2,cy=(r.top+r.bottom)/2,rad=(r.right-r.left)/2,nx=Math.max(a[0],Math.min(cx,a[2])),ny=Math.max(a[1],Math.min(cy,a[3]));if(Math.hypot(nx-cx,ny-cy)<rad-4&&a[1]>r.top-30)hit.push('npc/stick')}
 const off=Object.entries(out).filter(([k,a])=>a[0]<-1||a[2]>innerWidth+1||a[1]<0||a[3]>innerHeight).map(([k])=>k);return{hit,off}})()"""
async def finish_talk(pg):
  for k in range(40):
    if await pg.evaluate("G.state")!='TALK':break
    await pg.evaluate("TALK&&TALK.next()");await pg.wait_for_timeout(120)
async def wait_result(pg,limit=900):
  for k in range(limit):
    if await pg.evaluate("!W_.trial&&G.state==='TALK'"):break
    await pg.wait_for_timeout(100)
  await finish_talk(pg);await pg.wait_for_timeout(300)
async def choose(pg,bad,tag,v,want,shot=None):
  await pg.wait_for_timeout(300)
  if shot:await pg.screenshot(path=shot)
  if not await pg.evaluate("!!document.querySelector('#talk .tch')"):
    raise Exception(tag+' no choice %s'%await pg.evaluate("[G.state,$('toast').textContent,$('talk').textContent.slice(0,60),Math.round(G.p.x),W_.near&&W_.near.o.id]"))
  r=await pg.evaluate("[...document.querySelectorAll('#talk .tch')].map(b=>{const r=b.getBoundingClientRect();return [b.dataset.v,r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight,r.height]})")
  if [x[0] for x in r]!=want or not all(x[1] and x[2]>=36 for x in r):bad.append(tag+' choice %s'%r)
  await pg.evaluate("document.querySelector('#talk .tch[data-v=%s]').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}))"%v);await pg.wait_for_timeout(300)
async def start(pg,bad,tag,shot=None):
  await pg.evaluate(CLR+"G.p.x=AO.x+20;G.p.face=-1");await pg.wait_for_timeout(250)
  await pg.evaluate("worldInteract()");await choose(pg,bad,tag+'a','go',['go','chat','bye'])
  await choose(pg,bad,tag,'go',['go','bye'],shot)
  r=await pg.evaluate("[!!G.lock,!!(W_.trial&&W_.trial.kind==='ao'),G.state]")
  if r!=[True,True,'PLAY']:bad.append(tag+' start %s'%r)
async def enter(pg,sc):
  await pg.evaluate(f"if(G.mode)toHub();SV.school={sc};saveSV();openPanel('world')");await pg.wait_for_timeout(900)
  await pg.evaluate("TALK&&TALK.finish()");await pg.wait_for_timeout(300)
  await pg.evaluate(LVL+CLR+"G.p.inv=99;G.p.x=AO.x+20;G.p.face=-1");await pg.wait_for_timeout(500)
  await pg.evaluate(LVL+CLR+"G.p.inv=0");await pg.wait_for_timeout(200)
async def play(pg,bad,n,sc,mode,tag,shots):
  await pg.evaluate(AUTO+"('%s')"%mode);lay=0
  for k in range(3000):
    st=await pg.evaluate("W_.trial?[W_.trial.ph,W_.trial.ok,W_.trial.end,G.en.length,W_.trial.ri,W_.trial.miss,W_.trial.used,W_.trial.pt]:null")
    if not st or st[2]:break
    if st[3]:bad.append(tag+' enemy in trial');break
    if st[0]=='ready' and st[7]>.45:
      r=await pg.evaluate(RECTS);lay+=1
      if r['hit'] or r['off']:bad.append(tag+' layout r%d %s'%(st[4],r));break
      key='%s%d%d'%(sc,st[4],1 if st[6] else 0)
      if mode=='perfect' and key not in shots and (sc!='PARRY' or st[7]>1.0):shots.add(key);await pg.screenshot(path=f'{OUT}/q15_{n}_{sc}_r{st[4]}_{"u" if st[6] else "a"}.png')
    await pg.wait_for_timeout(25)
  await pg.evaluate("clearInterval(window.__bt)")
  r=await pg.evaluate("W_.trial?[W_.trial.ok,W_.trial.miss,W_.trial.end,W_.trial.ok2]:'gone'")
  return r,lay
async def run(b,n,w,h):
  bad=[];shots=set()
  ctx=await b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,is_mobile=True,has_touch=True)
  pg=await ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
  pg.on('console',lambda m:errs.append('console '+m.text) if m.type=='error' else None)
  await pg.goto(URL);await pg.wait_for_timeout(1500)
  await pg.evaluate("localStorage.clear();location.reload()");await pg.wait_for_timeout(1800)
  await pg.evaluate("SV.world={started:1,main:1,shr:{0:1},q:{},lastShr:0,pos:600,camps:{c0:'done'},bossDone:{},lvl:3,xp:0,xpNext:200,skills:[],inv:{charm:0,bead:0,steel:0}};saveSV()")
  # 无流派：没有「!」，交谈只说去选流派
  await enter(pg,'null')
  r=await pg.evaluate("[W_.near&&W_.near.o.id,questMark('shoan'),G.school]")
  if r!=['shoan','',None]:bad.append('noschool near %s'%r)
  await pg.evaluate("worldInteract()");await pg.wait_for_timeout(300);tx=''
  for k in range(10):
    if await pg.evaluate("G.state")!='TALK':break
    await pg.evaluate("TALK&&TALK.next()");tx+=await pg.evaluate("$('talk').textContent");await pg.evaluate("TALK&&TALK.next()");await pg.wait_for_timeout(150)
  if '「流派」' not in tx:bad.append('noschool talk %s'%tx[:80])
  await finish_talk(pg)
  if await pg.evaluate("[SV.world.q.s15||0,!!W_.trial,G.state].join()")!='0,false,PLAY':bad.append('noschool state')
  for sc in ['PARRY','GALE','LIGHTNING','SHURA']:
    await enter(pg,"'%s'"%sc)
    if sc=='PARRY':
      r=await pg.evaluate("[W_.near&&W_.near.o.id,$('bAct').textContent,!$('bAct').classList.contains('hide'),questMark('shoan')]")
      if r!=['shoan','交谈',True,'!']:bad.append('near %s'%r)
      await pg.evaluate("G.p.x=AO.x-150;G.p.face=1");await pg.wait_for_timeout(500);await pg.screenshot(path=f'{OUT}/q15_{n}_near.png');await pg.evaluate("G.p.x=AO.x+20")
      await pg.wait_for_timeout(200);await pg.evaluate(CLR+"worldInteract()");await pg.wait_for_timeout(300)
      await pg.screenshot(path=f'{OUT}/q15_{n}_talk0.png');await finish_talk(pg)
      await choose(pg,bad,'c0','bye',['go','bye'],f'{OUT}/q15_{n}_choice.png')
      if await pg.evaluate("[SV.world.q.s15,G.state,!!G.lock,questMark('shoan')].join()")!='1,PLAY,false,':bad.append('accept')
      await pg.evaluate("worldInteract()");await choose(pg,bad,'chat','chat',['go','chat','bye']);await pg.wait_for_timeout(200)
      await pg.evaluate("TALK&&TALK.next()")
      if await pg.evaluate("G.state")!='TALK' or '剑圣' not in await pg.evaluate("$('talk').textContent"):bad.append('chat')
      await finish_talk(pg)
      await pg.evaluate("worldMap()");await pg.wait_for_timeout(300)
      if not await pg.evaluate("$('wmap').textContent.includes('试奥义')"):bad.append('map active')
      await pg.evaluate("$('wmClose').click()");await pg.wait_for_timeout(200)
      await pg.evaluate("const e=G.spawn('RONIN',{x:AO.x+200});e.aggro=true;e.in=1");await pg.wait_for_timeout(100)
      await pg.evaluate("G.p.x=AO.x+20;worldInteract()");await pg.wait_for_timeout(300)
      await choose(pg,bad,'ref','go',['go','chat','bye'])
      if await pg.evaluate("G.state")!='PLAY' or '敌人就在近旁' not in await pg.evaluate("$('toast').textContent"):bad.append('refuse')
      # 失败：不按 → 3 次被打中提前结束
      await pg.evaluate("window.__tx=[];const o=G.text.bind(G);G.text=function(x,y,s,...a){window.__tx.push(s);return o(x,y,s,...a)};0")
      s0=await pg.evaluate("G.soulRun=100;100");hp0=await pg.evaluate("G.p.hp")
      await start(pg,bad,'f1');r,_=await play(pg,bad,n,sc,'none','none',shots);await wait_result(pg)
      r=await pg.evaluate("[Math.round(G.soulRun),!!G.lock,!!W_.trial,$('toast').textContent,G.state,SV.world.q.s15,G.p.hp,window.__tx.filter(s=>s.startsWith('被打中')).length]")
      if not(r[0]==s0 and not r[1] and not r[2] and '未成' in r[3] and r[4]=='PLAY' and r[5]==1 and r[6]==hp0 and r[7]==3):bad.append('fail %s'%r)
      # 普通弹刀 → 只接一记
      await pg.evaluate("window.__tx=[]");await start(pg,bad,'f2');await play(pg,bad,n,sc,'deflect','defl',shots);await wait_result(pg)
      if await pg.evaluate("window.__tx.filter(s=>s.startsWith('弹刀只接一记')).length")<1:bad.append('deflect msg %s'%await pg.evaluate("window.__tx"))
    if sc=='GALE':
      await pg.evaluate("window.__tx=[]");await start(pg,bad,'g0');await play(pg,bad,n,sc,'wrong','wrong',shots);await wait_result(pg)
      if await pg.evaluate("window.__tx.filter(s=>s.startsWith('没斩中')).length")<3:bad.append('wrong msg %s'%await pg.evaluate("window.__tx"))
    # 三关全过
    s0=await pg.evaluate("Math.round(G.soulRun)");sm0=await pg.evaluate(f"smXP('{sc}')");hp0=await pg.evaluate("G.p.hp")
    await pg.evaluate("window.__st=[];const os=G.stamp.bind(G);G.stamp=function(s,...a){window.__st.push(s);return os(s,...a)};0")
    await start(pg,bad,'p'+sc,f'{OUT}/q15_{n}_{sc}_choice.png')
    r,lay=await play(pg,bad,n,sc,'perfect','perf'+sc,shots)
    if r!='gone' and not(r[0]==3 and r[1]==0 and r[2] and r[3]):bad.append('perfect %s %s'%(sc,r))
    if lay<3:bad.append('layout checks %s %d'%(sc,lay))
    if sc=='PARRY' and await pg.evaluate("window.__st.filter(s=>s==='弾').length")<9:bad.append('parry stamps %s'%await pg.evaluate("window.__st"))
    for k in range(100):
      if await pg.evaluate("!W_.trial&&G.state==='TALK'"):break
      await pg.wait_for_timeout(100)
    if sc=='PARRY':await pg.screenshot(path=f'{OUT}/q15_{n}_result.png')
    await finish_talk(pg);await pg.wait_for_timeout(400)
    r=await pg.evaluate(f"[SV.world.q.s15,Math.round(G.soulRun),!!G.lock,!!W_.trial,$('toast').textContent,questMark('shoan'),smXP('{sc}'),G.p.hp,G.p.em<=G.p.maxEm]")
    gain=800 if sc=='PARRY' else 300
    if not(r[0]==2 and r[1]==s0+gain and not r[2] and not r[3] and '修为 +80' in r[4] and r[5]=='' and r[6]>=sm0+80 and r[7]==hp0 and r[8]):bad.append('win %s %s s0=%s sm0=%s hp0=%s'%(sc,r,s0,sm0,hp0))
  # 同日再过（SHURA）无奖励；次日 +200 / 修为 +20
  s0=await pg.evaluate("Math.round(G.soulRun)")
  await start(pg,bad,'a1');await play(pg,bad,n,'SHURA','perfect','again',shots);await wait_result(pg)
  r=await pg.evaluate("[Math.round(G.soulRun),$('toast').textContent]")
  if not(r[0]==s0 and '已领' in r[1]):bad.append('again %s'%r)
  await pg.evaluate("SV.world.aoD.d='x'");sm0=await pg.evaluate("smXP('SHURA')")
  await start(pg,bad,'a2');await play(pg,bad,n,'SHURA','perfect','daily',shots);await wait_result(pg)
  r=await pg.evaluate("[Math.round(G.soulRun),$('toast').textContent,smXP('SHURA')]")
  if not(r[0]==s0+200 and '今日首通' in r[1] and r[2]>=sm0+20):bad.append('daily %s'%r)
  await pg.evaluate(CLR+"worldMap()");await pg.wait_for_timeout(300);await pg.screenshot(path=f'{OUT}/q15_{n}_map.png')
  await pg.evaluate("$('wmClose').click()");await pg.wait_for_timeout(200)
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
