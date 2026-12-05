# 支线 s10「斩竹」（竹取翁·伊作 x3800）：3 种手机尺寸；名牌/「交谈」按钮在屏内不重叠、接任务、选择框按钮在屏内 ≥36px、
# 试刀中营地/名将不刷、真实「斩」砍断 10 竿（粗竹两刀）、首通给风铃 + 800、超时失败无奖励且解锁、每日首通 +250 只一次、敌人在侧拒绝、最快纪录持久化；
# 无 pageerror / console.error。用法：python3 tests/sbq10.py <outdir>
import asyncio,os,sys
from playwright.async_api import async_playwright
OUT=sys.argv[1] if len(sys.argv)>1 else '/tmp'
CASES=[('se',667,375),('i14',844,390),('pm',932,430)]
LVL="if(G.state==='LVL')document.querySelector('#cards .card')?.click();"
CLR="for(const e of G.en.slice())G.en.splice(G.en.indexOf(e),1);for(const k in W_.active)delete W_.active[k];"
OVL="""(()=>{const a=$('bAct').getBoundingClientRect();return [...document.querySelectorAll('#ctl button,#ctl .btn,#ctl [id^=b]')].filter(e=>e.id!=='bAct'&&e.offsetParent&&!e.classList.contains('hide')).filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&!(r.right<=a.left||r.left>=a.right||r.bottom<=a.top||r.top>=a.bottom)}).map(e=>e.id)})()"""
async def finish_talk(pg):
  for k in range(40):
    if await pg.evaluate("G.state")!='TALK':break
    await pg.evaluate("TALK&&TALK.next()");await pg.wait_for_timeout(120)
async def wait_result(pg):
  # 结束后：等试刀场收尾、伊作开口（无头浏览器帧率低，游戏时间比真实时间慢），再把对话点完
  for k in range(100):
    if await pg.evaluate("!W_.trial&&G.state==='TALK'"):break
    await pg.wait_for_timeout(100)
  await finish_talk(pg);await pg.wait_for_timeout(200)
async def choose(pg,bad,tag,v,shot=None):
  await pg.wait_for_timeout(300)
  if shot:await pg.screenshot(path=shot)
  if not await pg.evaluate("!!document.querySelector('#talk .tch')"):
    dbg=await pg.evaluate("[G.state,$('toast').textContent,$('talk').textContent.slice(0,60),G.en.map(e=>[e.type,Math.round(e.x),e.aggro,e.hp>0,e.camp||e.named||''])+'',Math.round(G.p.x),!!G.lock,!!W_.trial,W_.near&&W_.near.k]")
    raise Exception(tag+' no choice %s'%dbg)
  r=await pg.evaluate("[...document.querySelectorAll('#talk .tch')].map(b=>{const r=b.getBoundingClientRect();return [b.dataset.v,r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight,r.height]})")
  if [x[0] for x in r]!=['go','bye'] or not all(x[1] and x[2]>=36 for x in r):bad.append(tag+' choice %s'%r)
  await pg.evaluate("document.querySelector('#talk .tch[data-v=%s]').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}))"%v);await pg.wait_for_timeout(300)
async def cut_all(pg,bad,tag,shot=None,endshot=None):
  # 真实路径：走到竹子左侧、面朝右、按「斩」
  await pg.wait_for_timeout(1700)
  shot_done=False
  for k in range(160):
    st=await pg.evaluate("W_.trial?[W_.trial.end,W_.trial.cut,W_.trial.st.filter(s=>!s.cut&&s.up>=.6).map(s=>s.x)]:null")
    if not st or st[0]:
      if endshot:await pg.screenshot(path=endshot)
      break
    if not st[2]:
      await pg.wait_for_timeout(120);continue
    x=st[2][0]
    await pg.evaluate(LVL+"G.p.x=%f;G.p.face=1;G.p.vx=0;if(G.p.st!=='IDLE'&&G.p.st!=='RUN'&&G.p.st!=='ATTACK')G.p.st='IDLE'"%(x-45))
    await pg.evaluate("document.getElementById('bSlash').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));setTimeout(()=>document.getElementById('bSlash').dispatchEvent(new PointerEvent('pointerup',{bubbles:true})),60)")
    await pg.wait_for_timeout(260)
    if shot and not shot_done and st[1]>=4:
      shot_done=True;await pg.screenshot(path=shot)
  await pg.wait_for_timeout(200)
async def run(b,n,w,h):
  bad=[]
  ctx=await b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,is_mobile=True,has_touch=True)
  pg=await ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
  pg.on('console',lambda m:errs.append('console '+m.text) if m.type=='error' else None)
  await pg.goto('file://'+os.path.abspath('dist/index.html'));await pg.wait_for_timeout(1500)
  await pg.evaluate("localStorage.clear();location.reload()");await pg.wait_for_timeout(1800)
  await pg.evaluate("SV.world={started:1,main:1,shr:{0:1,1:1},q:{},lastShr:1,pos:3700,camps:{c0:'done'},bossDone:{},lvl:3,xp:0,xpNext:200,skills:[],inv:{charm:0,bead:0,steel:0}};saveSV();openPanel('world')");await pg.wait_for_timeout(900)
  await pg.evaluate("TALK&&TALK.finish()");await pg.wait_for_timeout(300)
  await pg.evaluate(LVL+CLR+"G.p.inv=99;G.p.x=3780;G.p.face=1");await pg.wait_for_timeout(700)
  await pg.evaluate(CLR);await pg.wait_for_timeout(200)
  await pg.screenshot(path=f'{OUT}/q10_{n}_near.png')
  r=await pg.evaluate("[W_.near&&W_.near.o.id,$('bAct').textContent,!$('bAct').classList.contains('hide'),questMark('take')]")
  if r!=['take','交谈',True,'!']:bad.append('near %s'%r)
  if ov:=await pg.evaluate(OVL):bad.append('bAct overlap %s'%ov)
  # enemy beside -> refused (after quest accepted)
  await pg.evaluate("worldInteract()");await pg.wait_for_timeout(300)
  await finish_talk(pg)
  await choose(pg,bad,'c0','bye')
  if await pg.evaluate("[SV.world.q.s10,G.state,!!G.lock].join()")!='1,PLAY,false':bad.append('accept')
  await pg.evaluate("const e=G.spawn('RONIN',{x:3950});e.aggro=true;e.in=1");await pg.wait_for_timeout(100)
  await pg.evaluate("G.p.x=3780;worldInteract()");await pg.wait_for_timeout(200)
  if await pg.evaluate("G.state")!='PLAY' or '敌人就在近旁' not in await pg.evaluate("$('toast').textContent"):bad.append('refuse')
  await pg.evaluate(CLR+"G.p.x=3780");await pg.wait_for_timeout(300)
  # run 1: success via real slashes
  await pg.evaluate("G.soulRun=100;SV.charms.chime=0");await pg.evaluate("worldInteract()")
  await choose(pg,bad,'c1','go',f'{OUT}/q10_{n}_choice.png')
  r=await pg.evaluate("[!!G.lock,!!W_.trial,G.state]")
  if r!=[True,True,'PLAY']:bad.append('start %s'%r)
  await pg.wait_for_timeout(1700);await pg.screenshot(path=f'{OUT}/q10_{n}_wave1.png')
  if await pg.evaluate("G.en.length"):bad.append('enemies in trial %s'%await pg.evaluate("G.en.map(e=>e.type)"))
  await cut_all(pg,bad,'r1',f'{OUT}/q10_{n}_mid.png',f'{OUT}/q10_{n}_end.png')
  r=await pg.evaluate("W_.trial?[W_.trial.cut,W_.trial.end,W_.trial.ok]:'gone'")
  if r!='gone' and not(r[0]==10 and r[1] and r[2]==1):bad.append('cut %s'%r)
  await pg.wait_for_timeout(300);await pg.screenshot(path=f'{OUT}/q10_{n}_done.png')
  for k in range(100):
    if await pg.evaluate("!W_.trial&&G.state==='TALK'"):break
    await pg.wait_for_timeout(100)
  await pg.screenshot(path=f'{OUT}/q10_{n}_talk.png')
  await finish_talk(pg);await pg.wait_for_timeout(300)
  r=await pg.evaluate("[SV.world.q.s10,SV.charms.chime,Math.round(G.soulRun),!!G.lock,!!W_.trial,SV.world.bamBest,$('toast').textContent,questMark('take')]")
  if not(r[0]==2 and r[1]==1 and r[2]>=900 and not r[3] and not r[4] and r[5] and r[5]<30 and '风铃' in r[6] and r[7]==''):bad.append('win %s'%r)
  await pg.screenshot(path=f'{OUT}/q10_{n}_after.png')
  # run 2: timeout -> fail, no reward
  s0=r[2]
  await pg.evaluate(CLR+"G.p.x=3780");await pg.wait_for_timeout(200)
  await pg.evaluate("worldInteract()");await choose(pg,bad,'c2','go')
  await pg.wait_for_timeout(1700);await pg.evaluate("if(W_.trial)W_.trial.t=%d-.05"%30);await pg.wait_for_timeout(400)
  await pg.screenshot(path=f'{OUT}/q10_{n}_timeout.png')
  await wait_result(pg)
  r=await pg.evaluate("[Math.round(G.soulRun),!!G.lock,!!W_.trial,$('toast').textContent,G.state]")
  if not(r[0]==s0 and not r[1] and not r[2] and '时间到' in r[3] and r[4]=='PLAY'):bad.append('fail %s'%r)
  # run 3: success again same day -> daily already claimed by first clear
  await pg.evaluate(CLR+"G.p.x=3780");await pg.evaluate("worldInteract()");await choose(pg,bad,'c3','go')
  await cut_all(pg,bad,'r3');await wait_result(pg)
  r=await pg.evaluate("[Math.round(G.soulRun),$('toast').textContent]")
  if not(r[0]==s0 and '已领' in r[1]):bad.append('again %s'%r)
  # next day -> +250 once
  await pg.evaluate("SV.world.bamD.d='x'")
  await pg.evaluate(CLR+"G.p.x=3780");await pg.evaluate("worldInteract()")
  await pg.wait_for_timeout(300)
  dbg=await pg.evaluate("[G.state,$('toast').textContent,G.en.map(e=>[e.type,Math.round(e.x),e.aggro,e.camp||e.named||''])+'',Math.round(G.p.x),!!G.lock,!!W_.trial,W_.near&&W_.near.k]")
  if dbg[0]!='TALK':bad.append('c4 dbg %s'%dbg);bad+=errs;await ctx.close();return bad
  if '+250' not in await pg.evaluate("$('talk').textContent"):bad.append('choice daily text')
  await choose(pg,bad,'c4','go')
  await cut_all(pg,bad,'r4');await wait_result(pg)
  r=await pg.evaluate("[Math.round(G.soulRun),$('toast').textContent]")
  if not(r[0]==s0+250 and '今日首通' in r[1]):bad.append('daily %s'%r)
  # after trial: camps/named come back normally
  await pg.wait_for_timeout(400)
  if not await pg.evaluate("G.en.some(e=>e.camp==='c1'||e.named==='onimaru')"):bad.append('camps not back')
  # map lists finished quest
  await pg.evaluate(CLR+"G.p.x=3780;worldMap()");await pg.wait_for_timeout(300);await pg.screenshot(path=f'{OUT}/q10_{n}_map.png')
  r=await pg.evaluate("[$('wmap').textContent.includes('斩竹'),(()=>{const r=$('wmClose').getBoundingClientRect();return r.bottom<=innerHeight&&r.top>=0})()]")
  if r!=[True,True]:bad.append('map %s'%r)
  await pg.evaluate("$('wmClose').click()")
  await pg.evaluate("worldSave(G);location.reload()");await pg.wait_for_timeout(1800)
  if not await pg.evaluate("!!SV.world.bamBest&&SV.world.q.s10===2"):bad.append('persist')
  bad+=errs;await ctx.close();return bad
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
    tot=0
    for n,w,h in CASES:
      try:bad=await run(b,n,w,h)
      except Exception as ex:bad=['EXC '+str(ex)[:600]]
      tot+=len(bad);print(n,'OK' if not bad else 'FAIL',bad)
    await b.close();print('ALL OK' if not tot else 'FAILED')
asyncio.run(main())
