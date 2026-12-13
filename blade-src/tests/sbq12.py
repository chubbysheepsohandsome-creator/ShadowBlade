# 支线 s12「听枪」（逃兵·十藏 x13330，雪岭篝火旁）：3 种手机尺寸；
# 首次交谈仍是 s6（竹笛）、再谈才接 s12；「!」标记；选择框按钮在屏内 ≥36px；敌人在侧拒绝；试炼中无敌人/不扣血/营地名将不刷；
# 十藏、枪（静止/蓄势/出枪各姿势）、危字与标签、站位都不在任何按钮/摇杆下且在屏内；
# 真实点「弹刀」「跳」按钮按兆头应对 → 十二枪全接 → 首通 1000 + 护符「听风」；不按 → 5 次失手提前结束无奖励；乱按不算；
# 反着来（下段按弹刀、突刺提前按）给出对应提示；每日首通 +250 只一次；「听风」使见切窗口 ×1.4（无护符不变）；
# 六境图列出；重载后保留；护符栏在 SE 上可见；无 pageerror / console.error。
# 用法：python3 tests/sbq12.py <outdir>  （环境变量 SB 可指向别的 index.html）
import asyncio,os,sys
from playwright.async_api import async_playwright
OUT=sys.argv[1] if len(sys.argv)>1 else '/tmp'
URL=os.environ.get('SB','file://'+os.path.abspath('dist/index.html'))
CASES=[('se',667,375),('i14',844,390),('pm',932,430)]
if os.environ.get('ONLY'):CASES=[c for c in CASES if c[0] in os.environ['ONLY'].split(',')]
LVL="if(G.state==='LVL')document.querySelector('#cards .card')?.click();"
CLR="for(const e of G.en.slice())G.en.splice(G.en.indexOf(e),1);for(const k in W_.active)delete W_.active[k];"
AUTO="""((mode)=>{clearInterval(window.__bt);let last=-9;const tap=id=>{const b=$(id);b.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));setTimeout(()=>b.dispatchEvent(new PointerEvent('pointerup',{bubbles:true})),60)};
 window.__bt=setInterval(()=>{const T=W_.trial;if(!T||T.kind!=='spear'||T.end||T.ph!=='wind')return;const S=T.cur,left=S.D-T.pt;
  if(mode==='spam'){tap('bParry');return}
  if(T.si===last)return;
  if(mode==='perfect'){if(S.k==='N'&&left<=jbWinN(G)*.5||S.k==='T'&&left<=jbWinT(G)*.5){last=T.si;tap('bParry')}else if(S.k==='S'&&left<=.16){last=T.si;tap('bJump')}}
  if(mode==='wrong'){if(S.k==='S'&&left<=.15){last=T.si;tap('bParry')}else if(S.k==='T'&&left<=S.D*.75&&left>jbWinT(G)+.1){last=T.si;tap('bParry')}else if(S.k==='N'&&left<=.16){last=T.si;tap('bJump')}}
 },mode==='spam'?90:10)})"""
RECTS="""(()=>{const sx=innerWidth/G.W,sy=innerHeight/LH,X=x=>(x-G.camX)*sx;const out={};
 out.jubei=[X(JB.x-22),(GY-92)*sy,X(JB.x+22),GY*sy];
 const P0={sh:0,ang:.12,lg:0};for(const[k,P]of[['rest',P0],['wN',{sh:-12,ang:-.95,lg:-3}],['wT',{sh:-48,ang:0,lg:-6}],['wS',{sh:-30,ang:.62,lg:-4}],['hT',{sh:42,ang:.04,lg:14}],['hN',{sh:14,ang:-.22,lg:10}],['hS',{sh:46,ang:.62,lg:10}]]){const tp=jbTip(JB.x+P.lg,1,P);out['tip_'+k]=[X(tp.x-12),(tp.y-12)*sy,X(tp.x+12),(tp.y+12)*sy]}
 out.danger=[X(JB.x-52),(GY-160)*sy,X(JB.x+52),(GY-112)*sy];
 out.player=[X(JB.P-24),(GY-78)*sy,X(JB.P+22),GY*sy];
 const btn=['bSlash','bParry','bJump','bDash','bArt','bTool','bHeal','bSwap','stickBase'].map(i=>[i,$(i)]).filter(([i,e])=>e&&e.offsetWidth&&!e.classList.contains('hide')).map(([i,e])=>{const r=e.getBoundingClientRect();return[i,[r.left,r.top,r.right,r.bottom]]});
 const hit=[];for(const k in out)for(const[i,r]of btn){const a=out[k];let o;
  if(i==='stickBase'){const cx=(r[0]+r[2])/2,cy=(r[1]+r[3])/2,rad=(r[2]-r[0])/2,nx=Math.max(a[0],Math.min(cx,a[2])),ny=Math.max(a[1],Math.min(cy,a[3]));o=Math.hypot(nx-cx,ny-cy)<rad-4}
  else{const ox=Math.min(a[2],r[2])-Math.max(a[0],r[0]),oy=Math.min(a[3],r[3])-Math.max(a[1],r[1]);o=ox>4&&oy>4}
  if(o)hit.push(k+'/'+i)}
 const hud=['hudTop','mid','stats','pauseB','bMap'].map(i=>$(i)).filter(e=>e&&e.offsetWidth).map(e=>e.getBoundingClientRect());const d=out.danger;for(const r of hud){const ox=Math.min(d[2],r.right)-Math.max(d[0],r.left),oy=Math.min(d[3],r.bottom)-Math.max(d[1],r.top);if(ox>2&&oy>2)hit.push('danger/hud')}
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
  await pg.evaluate(CLR+"G.p.x=13380;G.p.face=-1");await pg.wait_for_timeout(250)
  await pg.evaluate("worldInteract()");await choose(pg,bad,tag+'a','go',['go','chat','bye'])
  await choose(pg,bad,tag,'go',['go','bye'],shot)
  r=await pg.evaluate("[!!G.lock,!!(W_.trial&&W_.trial.kind==='spear'),G.state]")
  if r!=[True,True,'PLAY']:bad.append(tag+' start %s'%r)
async def run(b,n,w,h):
  bad=[]
  ctx=await b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,is_mobile=True,has_touch=True)
  pg=await ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
  pg.on('console',lambda m:errs.append('console '+m.text) if m.type=='error' else None)
  await pg.goto(URL);await pg.wait_for_timeout(1500)
  await pg.evaluate("localStorage.clear();location.reload()");await pg.wait_for_timeout(1800)
  await pg.evaluate("SV.world={started:1,main:5,shr:{0:1,1:1,2:1,3:1,4:1},q:{},lastShr:4,pos:13200,camps:{c0:'done',c5:'done'},bossDone:{oboro:1,genmei:1,enki:1},lvl:6,xp:0,xpNext:200,skills:[],inv:{charm:0,bead:0,steel:0}};saveSV();openPanel('world')");await pg.wait_for_timeout(900)
  await pg.evaluate("TALK&&TALK.finish()");await pg.wait_for_timeout(300)
  await pg.evaluate(LVL+CLR+"G.p.inv=99;G.p.x=13380;G.p.face=-1");await pg.wait_for_timeout(700)
  await pg.evaluate(CLR);await pg.wait_for_timeout(200)
  r=await pg.evaluate("[W_.near&&W_.near.o.id,$('bAct').textContent,!$('bAct').classList.contains('hide'),questMark('jubei')]")
  if r!=['jubei','交谈',True,'!']:bad.append('near %s'%r)
  # first talk = s6 (flute), not s12
  await pg.evaluate("worldInteract()");await pg.wait_for_timeout(300);await finish_talk(pg)
  r=await pg.evaluate("[SV.world.q.s6,SV.world.q.s12||0,G.state,questMark('jubei')]")
  if r!=[1,0,'PLAY','!']:bad.append('s6 first %s'%r)
  await pg.screenshot(path=f'{OUT}/q12_{n}_near.png')
  # second talk = s12 intro -> choice; leave
  await pg.evaluate(CLR+"worldInteract()");await pg.wait_for_timeout(300)
  await pg.screenshot(path=f'{OUT}/q12_{n}_talk0.png')
  await finish_talk(pg)
  await choose(pg,bad,'c0','bye',['go','bye'],f'{OUT}/q12_{n}_choice.png')
  if await pg.evaluate("[SV.world.q.s12,G.state,!!G.lock,questMark('jubei')].join()")!='1,PLAY,false,':bad.append('accept')
  # chat still works
  await pg.evaluate("worldInteract()");await choose(pg,bad,'chat','chat',['go','chat','bye']);await pg.wait_for_timeout(200)
  if await pg.evaluate("G.state")!='TALK' or '白雪' not in await pg.evaluate("$('talk').textContent"):bad.append('chat')
  await finish_talk(pg)
  await pg.evaluate("worldMap()");await pg.wait_for_timeout(300)
  if not await pg.evaluate("$('wmap').textContent.includes('听枪')"):bad.append('map active')
  await pg.evaluate("$('wmClose').click()");await pg.wait_for_timeout(200)
  # enemy beside -> refused
  await pg.evaluate("const e=G.spawn('SPEAR',{x:13520});e.aggro=true;e.in=1");await pg.wait_for_timeout(100)
  await pg.evaluate("G.p.x=13380;worldInteract()");await pg.wait_for_timeout(300)
  await choose(pg,bad,'ref','go',['go','chat','bye'])
  if await pg.evaluate("G.state")!='PLAY' or '敌人就在近旁' not in await pg.evaluate("$('toast').textContent"):bad.append('refuse')
  # run 1: perfect via real button taps
  await pg.evaluate("G.soulRun=100;SV.charms.wind=0")
  hp0=await pg.evaluate("G.p.hp")
  await start(pg,bad,'c1',f'{OUT}/q12_{n}_choice2.png')
  await pg.evaluate(AUTO+"('perfect')")
  await pg.wait_for_timeout(500)
  r=await pg.evaluate(RECTS)
  if r['hit'] or r['off'] or r['btn']<6:bad.append('layout %s'%r)
  shots=set();res=[]
  for k in range(1200):
    st=await pg.evaluate("W_.trial?[W_.trial.ph,W_.trial.cur&&W_.trial.cur.k,+(W_.trial.cur?W_.trial.cur.D-W_.trial.pt:9).toFixed(2),W_.trial.ok,W_.trial.end,G.en.length,W_.trial.si,W_.trial.res,W_.trial.miss]:null")
    if not st or st[4]:break
    if st[5]:bad.append('enemy in trial');break
    if st[0]=='wind' and st[2]<.3 and ('w'+st[1]) not in shots:shots.add('w'+st[1]);await pg.screenshot(path=f'{OUT}/q12_{n}_wind{st[1]}.png')
    if st[0]=='rec' and ('r'+st[1]) not in shots:shots.add('r'+st[1]);await pg.screenshot(path=f'{OUT}/q12_{n}_ok{st[1]}.png')
    await pg.wait_for_timeout(30)
  r=await pg.evaluate("W_.trial?[W_.trial.ok,W_.trial.miss,W_.trial.end,W_.trial.ok2]:'gone'")
  if r!='gone' and not(r[0]==12 and r[1]==0 and r[2] and r[3]):bad.append('perfect %s'%r)
  await pg.wait_for_timeout(300);await pg.screenshot(path=f'{OUT}/q12_{n}_end.png')
  if await pg.evaluate("G.p.hp")!=hp0:bad.append('hp changed')
  for k in range(100):
    if await pg.evaluate("!W_.trial&&G.state==='TALK'"):break
    await pg.wait_for_timeout(100)
  await pg.screenshot(path=f'{OUT}/q12_{n}_result.png')
  await finish_talk(pg);await pg.wait_for_timeout(300)
  r=await pg.evaluate("[SV.world.q.s12,SV.charms.wind,Math.round(G.soulRun),!!G.lock,!!W_.trial,SV.world.jbBest,$('toast').textContent,questMark('jubei')]")
  if not(r[0]==2 and r[1]==1 and r[2]==1100 and not r[3] and not r[4] and r[5]==12 and '听风' in r[6] and r[7]==''):bad.append('win %s'%r)
  await pg.screenshot(path=f'{OUT}/q12_{n}_after.png')
  s0=r[2]
  # run 2: no presses -> 5 misses, early end, no reward
  await start(pg,bad,'c2');await pg.evaluate(AUTO+"('none')")
  for k in range(600):
    st=await pg.evaluate("W_.trial?[W_.trial.ph,W_.trial.miss,W_.trial.si,W_.trial.res]:null")
    if not st:break
    if st[0]=='rec' and st[3]=='miss' and 'miss' not in shots:shots.add('miss');await pg.wait_for_timeout(60);await pg.screenshot(path=f'{OUT}/q12_{n}_miss.png')
    await pg.wait_for_timeout(50)
  await wait_result(pg)
  r=await pg.evaluate("[Math.round(G.soulRun),!!G.lock,!!W_.trial,$('toast').textContent,G.state,SV.world.jbBest,G.p.hp]")
  if not(r[0]==s0 and not r[1] and not r[2] and '未成' in r[3] and r[4]=='PLAY' and r[5]==12 and r[6]==hp0):bad.append('fail %s'%r)
  # run 3: spamming 弹刀 does not count
  await start(pg,bad,'c3');await pg.evaluate(AUTO+"('spam')");await wait_result(pg)
  r=await pg.evaluate("[Math.round(G.soulRun),$('toast').textContent]")
  if not(r[0]==s0 and '未成' in r[1]):bad.append('spam %s'%r)
  # run 4: wrong answers -> hints
  await pg.evaluate("window.__tx=[];const o=G.text.bind(G);G.text=function(x,y,s,...a){window.__tx.push(s);return o(x,y,s,...a)};0")
  await start(pg,bad,'c4');await pg.evaluate(AUTO+"('wrong')");await wait_result(pg)
  r=await pg.evaluate("[Math.round(G.soulRun),$('toast').textContent,window.__tx.join('|')]")
  if not(r[0]==s0 and '未成' in r[1] and '下段 · 要跳' in r[2] and '早了 · 枪尖' in r[2] and '不是下段' in r[2]):bad.append('wrong %s'%r)
  # run 5: same day perfect again -> daily already claimed
  await start(pg,bad,'c5');await pg.evaluate(AUTO+"('perfect')");await wait_result(pg)
  r=await pg.evaluate("[Math.round(G.soulRun),$('toast').textContent]")
  if not(r[0]==s0 and '已领' in r[1]):bad.append('again %s'%r)
  # next day -> +250 once
  await pg.evaluate("SV.world.jbD.d='x'");await pg.evaluate(CLR+"G.p.x=13380");await pg.evaluate("worldInteract()");await pg.wait_for_timeout(300)
  await choose(pg,bad,'c6a','go',['go','chat','bye'])
  if '+250' not in await pg.evaluate("$('talk').textContent"):bad.append('choice daily text')
  await choose(pg,bad,'c6','go',['go','bye']);await pg.evaluate(AUTO+"('perfect')");await wait_result(pg)
  r=await pg.evaluate("[Math.round(G.soulRun),$('toast').textContent]")
  if not(r[0]==s0+250 and '今日首通' in r[1]):bad.append('daily %s'%r)
  await pg.evaluate("clearInterval(window.__bt)")
  await pg.evaluate(CLR+"worldMap()");await pg.wait_for_timeout(300);await pg.screenshot(path=f'{OUT}/q12_{n}_map.png')
  r=await pg.evaluate("[$('wmap').textContent.includes('听枪'),(()=>{const r=$('wmClose').getBoundingClientRect();return r.bottom<=innerHeight&&r.top>=0})()]")
  if r!=[True,True]:bad.append('map %s'%r)
  await pg.evaluate("$('wmClose').click()")
  await pg.evaluate("worldSave(G);location.reload()");await pg.wait_for_timeout(1800)
  if not await pg.evaluate("SV.world.jbBest===12&&SV.world.q.s12===2&&SV.charms.wind===1"):bad.append('persist')
  await pg.evaluate("openPanel('charms')");await pg.wait_for_timeout(500)
  r=await pg.evaluate("""(()=>{const it=[...document.querySelectorAll('.item')].find(e=>e.textContent.includes('听风'));if(!it)return 'none';it.scrollIntoView({block:'center'});const r=it.getBoundingClientRect();const bt=it.querySelector('button');return [r.top>=0&&r.bottom<=innerHeight,bt?bt.getBoundingClientRect().height:0]})()""")
  if r=='none' or not r[0] or r[1]<30:bad.append('charm card %s'%r)
  await pg.wait_for_timeout(200);await pg.screenshot(path=f'{OUT}/q12_{n}_charms.png')
  # charm effect: 见切 window x1.4 in a real stage
  T="""(()=>{const e=G.spawn('SPEAR',{x:G.p.x+90});e.in=1;e.face=-1;e.atk='THRUST';e.st='WINDUP';e.wD=1;e.wT=1-.55*G.eyeMul;e.range=80;const m0=SV.stats.mikiri;G.p.st='IDLE';G.deflect();return SV.stats.mikiri-m0})()"""
  await pg.evaluate("SV.charmEq=['wind'];saveSV();toHub();startMode('story',{ch:0,noTalk:1})");await pg.wait_for_timeout(700)
  await pg.evaluate(CLR)
  r1=await pg.evaluate(T)
  await pg.evaluate("SV.charmEq=[];saveSV();toHub();startMode('story',{ch:0,noTalk:1})");await pg.wait_for_timeout(700)
  await pg.evaluate(CLR)
  r2=await pg.evaluate(T)
  if [r1,r2]!=[1,0]:bad.append('charm effect %s'%[r1,r2])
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
