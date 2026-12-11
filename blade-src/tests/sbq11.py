# 支线 s11「弹钟」（小沙弥·了然 x6830，废寺钟楼 x6900）：3 种手机尺寸；
# 名牌/「交谈」在屏内、接任务、选择框按钮在屏内 ≥36px、敌人在侧拒绝；试刀中无敌人/不扣血/营地名将不刷；
# 钟、撞木全程、站位都不在任何按钮/摇杆下；真实点「弹刀」按钮（刀上一亮时）十二声全响 → 首通 900 + 暮钟、
# 不按 → 5 次失手提前结束无奖励、乱按不算；每日首通 +250 只一次；暮钟护符：弹刀 3 次回 1 灵符；
# 护符栏在 SE 上第 9 个护符可见；六境图列出；重载后保留最多声数；无 pageerror / console.error。
# 用法：python3 tests/sbq11.py <outdir>  （环境变量 SB 可指向别的 index.html）
import asyncio,os,sys
from playwright.async_api import async_playwright
OUT=sys.argv[1] if len(sys.argv)>1 else '/tmp'
URL=os.environ.get('SB','file://'+os.path.abspath('dist/index.html'))
CASES=[('se',667,375),('i14',844,390),('pm',932,430)]
if os.environ.get('ONLY'):CASES=[c for c in CASES if c[0] in os.environ['ONLY'].split(',')]
LVL="if(G.state==='LVL')document.querySelector('#cards .card')?.click();"
CLR="for(const e of G.en.slice())G.en.splice(G.en.indexOf(e),1);for(const k in W_.active)delete W_.active[k];"
# 页面内自动按键：每一荡在刀上一亮时真的按一次「弹刀」按钮（mode: perfect / none / spam）
AUTO="""((mode)=>{clearInterval(window.__bt);let last=-9;const b=$('bParry');const tap=()=>{b.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));setTimeout(()=>b.dispatchEvent(new PointerEvent('pointerup',{bubbles:true})),50)};
 window.__bt=setInterval(()=>{const T=W_.trial;if(!T||T.kind!=='bell'||T.end)return;if(mode==='perfect'&&T.glint&&T.si!==last){last=T.si;tap()}if(mode==='spam'&&T.ph==='fall')tap()},mode==='spam'?90:12)})"""
RECTS="""(()=>{const sx=innerWidth/G.W,sy=innerHeight/LH,X=x=>(x-G.camX)*sx;const out={};
 out.bell=[X(KB.bx-28),(KB.top+2)*sy,X(KB.bx+28),(KB.top+80)*sy];
 for(const[k,th]of[['logRest',0],['logPulled',-KB.A],['logBell',-KB.B],['logHit',KB.H]]){const L=bellLog(th);out[k]=[X(L.x-29),(L.y-8)*sy,X(L.x+29),(L.y+8)*sy]}
 out.player=[X(KB.P-16),(GY-78)*sy,X(KB.P+16),GY*sy];
 const btn=['bSlash','bParry','bJump','bDash','bArt','bTool','bHeal','bSwap','stickBase'].map(i=>[i,$(i)]).filter(([i,e])=>e&&e.offsetWidth&&!e.classList.contains('hide')).map(([i,e])=>{const r=e.getBoundingClientRect();return[i,[r.left,r.top,r.right,r.bottom]]});
 const hit=[];for(const k in out)for(const[i,r]of btn){const a=out[k];let o;
  if(i==='stickBase'){const cx=(r[0]+r[2])/2,cy=(r[1]+r[3])/2,rad=(r[2]-r[0])/2,nx=Math.max(a[0],Math.min(cx,a[2])),ny=Math.max(a[1],Math.min(cy,a[3]));o=Math.hypot(nx-cx,ny-cy)<rad-4}
  else{const ox=Math.min(a[2],r[2])-Math.max(a[0],r[0]),oy=Math.min(a[3],r[3])-Math.max(a[1],r[1]);o=ox>4&&oy>4}
  if(o)hit.push(k+'/'+i)}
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
async def choose(pg,bad,tag,v,shot=None):
  await pg.wait_for_timeout(300)
  if shot:await pg.screenshot(path=shot)
  if not await pg.evaluate("!!document.querySelector('#talk .tch')"):
    raise Exception(tag+' no choice %s'%await pg.evaluate("[G.state,$('toast').textContent,$('talk').textContent.slice(0,60),Math.round(G.p.x),W_.near&&W_.near.o.id]"))
  r=await pg.evaluate("[...document.querySelectorAll('#talk .tch')].map(b=>{const r=b.getBoundingClientRect();return [b.dataset.v,r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight,r.height]})")
  if [x[0] for x in r]!=['go','bye'] or not all(x[1] and x[2]>=36 for x in r):bad.append(tag+' choice %s'%r)
  await pg.evaluate("document.querySelector('#talk .tch[data-v=%s]').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}))"%v);await pg.wait_for_timeout(300)
async def start(pg,bad,tag,shot=None):
  await pg.evaluate(CLR+"G.p.x=6840;G.p.face=-1");await pg.wait_for_timeout(250)
  await pg.evaluate("worldInteract()");await choose(pg,bad,tag,'go',shot)
  r=await pg.evaluate("[!!G.lock,!!(W_.trial&&W_.trial.kind==='bell'),G.state]")
  if r!=[True,True,'PLAY']:bad.append(tag+' start %s'%r)
async def run(b,n,w,h):
  bad=[]
  ctx=await b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,is_mobile=True,has_touch=True)
  pg=await ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
  pg.on('console',lambda m:errs.append('console '+m.text) if m.type=='error' else None)
  await pg.goto(URL);await pg.wait_for_timeout(1500)
  await pg.evaluate("localStorage.clear();location.reload()");await pg.wait_for_timeout(1800)
  await pg.evaluate("SV.world={started:1,main:2,shr:{0:1,1:1,2:1},q:{},lastShr:2,pos:6760,camps:{c0:'done'},bossDone:{oboro:1},lvl:4,xp:0,xpNext:200,skills:[],inv:{charm:0,bead:0,steel:0}};saveSV();openPanel('world')");await pg.wait_for_timeout(900)
  await pg.evaluate("TALK&&TALK.finish()");await pg.wait_for_timeout(300)
  await pg.evaluate(LVL+CLR+"G.p.inv=99;G.p.x=6845;G.p.face=-1");await pg.wait_for_timeout(700)
  await pg.evaluate(CLR);await pg.wait_for_timeout(200)
  await pg.screenshot(path=f'{OUT}/q11_{n}_near.png')
  r=await pg.evaluate("[W_.near&&W_.near.o.id,$('bAct').textContent,!$('bAct').classList.contains('hide'),questMark('kane')]")
  if r!=['kane','交谈',True,'!']:bad.append('near %s'%r)
  # accept, then leave
  await pg.evaluate("worldInteract()");await pg.wait_for_timeout(300)
  await pg.screenshot(path=f'{OUT}/q11_{n}_talk0.png')
  await finish_talk(pg)
  await choose(pg,bad,'c0','bye',f'{OUT}/q11_{n}_choice.png')
  if await pg.evaluate("[SV.world.q.s11,G.state,!!G.lock].join()")!='1,PLAY,false':bad.append('accept')
  # 六境图 lists it as active
  await pg.evaluate("worldMap()");await pg.wait_for_timeout(300)
  if not await pg.evaluate("$('wmap').textContent.includes('弹钟')"):bad.append('map active')
  await pg.evaluate("$('wmClose').click()");await pg.wait_for_timeout(200)
  # enemy beside -> refused
  await pg.evaluate("const e=G.spawn('MONK',{x:6990});e.aggro=true;e.in=1");await pg.wait_for_timeout(100)
  await pg.evaluate("G.p.x=6840;worldInteract()");await pg.wait_for_timeout(200)
  if await pg.evaluate("G.state")!='PLAY' or '敌人就在近旁' not in await pg.evaluate("$('toast').textContent"):bad.append('refuse')
  # run 1: perfect via real 弹刀 taps
  await pg.evaluate("G.soulRun=100;SV.charms.bell=0")
  hp0=await pg.evaluate("G.p.hp")
  await start(pg,bad,'c1')
  await pg.evaluate(AUTO+"('perfect')")
  await pg.wait_for_timeout(600)
  r=await pg.evaluate(RECTS)
  if r['hit'] or r['off'] or r['btn']<6:bad.append('layout %s'%r)
  shots=set()
  for k in range(900):
    st=await pg.evaluate("W_.trial?[W_.trial.ph,W_.trial.glint,W_.trial.bellA,W_.trial.rang,W_.trial.end,G.en.length,W_.trial.si]:null")
    if not st or st[4]:break
    if st[5]:bad.append('enemy in trial');break
    if st[0]=='fall' and st[1] and 'glint' not in shots:shots.add('glint');await pg.screenshot(path=f'{OUT}/q11_{n}_glint.png')
    if st[2]>.8 and 'ring' not in shots and st[3]>=2:shots.add('ring');await pg.screenshot(path=f'{OUT}/q11_{n}_ring.png')
    if st[6]>=5 and st[0]=='pull' and 'pull' not in shots:shots.add('pull');await pg.screenshot(path=f'{OUT}/q11_{n}_pull.png');r=await pg.evaluate(RECTS)
    await pg.wait_for_timeout(40)
  r=await pg.evaluate("W_.trial?[W_.trial.rang,W_.trial.miss,W_.trial.end,W_.trial.ok]:'gone'")
  if r!='gone' and not(r[0]==12 and r[1]==0 and r[2] and r[3]):bad.append('perfect %s'%r)
  await pg.wait_for_timeout(300);await pg.screenshot(path=f'{OUT}/q11_{n}_end.png')
  if await pg.evaluate("G.p.hp")!=hp0:bad.append('hp changed')
  for k in range(100):
    if await pg.evaluate("!W_.trial&&G.state==='TALK'"):break
    await pg.wait_for_timeout(100)
  await pg.screenshot(path=f'{OUT}/q11_{n}_result.png')
  await finish_talk(pg);await pg.wait_for_timeout(300)
  r=await pg.evaluate("[SV.world.q.s11,SV.charms.bell,Math.round(G.soulRun),!!G.lock,!!W_.trial,SV.world.bellBest,$('toast').textContent,questMark('kane')]")
  if not(r[0]==2 and r[1]==1 and r[2]==1000 and not r[3] and not r[4] and r[5]==12 and '暮钟' in r[6] and r[7]==''):bad.append('win %s'%r)
  await pg.screenshot(path=f'{OUT}/q11_{n}_after.png')
  s0=r[2]
  # run 2: no presses -> 5 misses, ends early, no reward
  await start(pg,bad,'c2');await pg.evaluate(AUTO+"('none')")
  for k in range(500):
    st=await pg.evaluate("W_.trial?[W_.trial.ph,W_.trial.miss,W_.trial.si]:null")
    if not st:break
    if st[0]=='miss' and 'miss' not in shots:shots.add('miss');await pg.wait_for_timeout(120);await pg.screenshot(path=f'{OUT}/q11_{n}_miss.png')
    await pg.wait_for_timeout(60)
  await wait_result(pg)
  r=await pg.evaluate("[Math.round(G.soulRun),!!G.lock,!!W_.trial,$('toast').textContent,G.state,SV.world.bellBest]")
  if not(r[0]==s0 and not r[1] and not r[2] and '未成' in r[3] and r[4]=='PLAY' and r[5]==12):bad.append('fail %s'%r)
  # run 3: spamming 弹刀 does not ring
  await start(pg,bad,'c3');await pg.evaluate(AUTO+"('spam')");await wait_result(pg)
  r=await pg.evaluate("[Math.round(G.soulRun),$('toast').textContent]")
  if not(r[0]==s0 and '未成' in r[1]):bad.append('spam %s'%r)
  # run 4: same day perfect again -> daily already claimed
  await start(pg,bad,'c4');await pg.evaluate(AUTO+"('perfect')");await wait_result(pg)
  r=await pg.evaluate("[Math.round(G.soulRun),$('toast').textContent]")
  if not(r[0]==s0 and '已领' in r[1]):bad.append('again %s'%r)
  # next day -> +250 once
  await pg.evaluate("SV.world.bellD.d='x'");await pg.evaluate(CLR+"G.p.x=6840");await pg.evaluate("worldInteract()");await pg.wait_for_timeout(300)
  if '+250' not in await pg.evaluate("$('talk').textContent"):bad.append('choice daily text')
  await choose(pg,bad,'c5','go');await pg.evaluate(AUTO+"('perfect')");await wait_result(pg)
  r=await pg.evaluate("[Math.round(G.soulRun),$('toast').textContent]")
  if not(r[0]==s0+250 and '今日首通' in r[1]):bad.append('daily %s'%r)
  await pg.evaluate("clearInterval(window.__bt)")
  # map lists finished quest, 返回 on screen
  await pg.evaluate(CLR+"worldMap()");await pg.wait_for_timeout(300);await pg.screenshot(path=f'{OUT}/q11_{n}_map.png')
  r=await pg.evaluate("[$('wmap').textContent.includes('弹钟'),(()=>{const r=$('wmClose').getBoundingClientRect();return r.bottom<=innerHeight&&r.top>=0})()]")
  if r!=[True,True]:bad.append('map %s'%r)
  await pg.evaluate("$('wmClose').click()")
  await pg.evaluate("worldSave(G);location.reload()");await pg.wait_for_timeout(1800)
  if not await pg.evaluate("SV.world.bellBest===12&&SV.world.q.s11===2&&SV.charms.bell===1"):bad.append('persist')
  # charm panel on SE etc: 暮钟 card reachable, equip it
  await pg.evaluate("openPanel('charms')");await pg.wait_for_timeout(500)
  await pg.screenshot(path=f'{OUT}/q11_{n}_charms.png')
  r=await pg.evaluate("""(()=>{const it=[...document.querySelectorAll('.item')].find(e=>e.textContent.includes('暮钟'));if(!it)return 'none';it.scrollIntoView({block:'center'});const r=it.getBoundingClientRect();const bt=it.querySelector('button');return [r.top>=0&&r.bottom<=innerHeight,bt?bt.getBoundingClientRect().height:0]})()""")
  if r=='none' or not r[0] or r[1]<30:bad.append('charm card %s'%r)
  await pg.wait_for_timeout(200);await pg.screenshot(path=f'{OUT}/q11_{n}_charms2.png')
  # charm effect: in a story stage, 3 parries -> +1 灵符
  await pg.evaluate("SV.charmEq=['bell'];saveSV();toHub();startMode('story',{ch:0,noTalk:1})");await pg.wait_for_timeout(700)
  r=await pg.evaluate("(()=>{G.p.em=1;const e0=G.p.em;for(let i=0;i<3;i++)G.parryFx(G.p.x+40,GY-58,'弾',1);return [e0,G.p.em,G.CH.has('bell')]})()")
  if r!=[1,2,True]:bad.append('charm effect %s'%r)
  await pg.evaluate("SV.charmEq=[];saveSV();toHub();startMode('story',{ch:0,noTalk:1})");await pg.wait_for_timeout(700)
  r=await pg.evaluate("(()=>{G.p.em=1;for(let i=0;i<3;i++)G.parryFx(G.p.x+40,GY-58,'弾',1);return G.p.em})()")
  if r!=1:bad.append('no charm still adds %s'%r)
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
