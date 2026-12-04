# 血月再战（首领残魂）：3 种手机尺寸；残魂名牌/「再战」按钮在屏内不重叠、敌人在侧拒绝、选择框按钮在屏内、强化首领（第二形态/血月名）、
# 落败不失魂玉且在巢穴前醒来、获胜不改主线、每日首胜奖励只给一次、最快纪录；无 pageerror / console.error
import asyncio,os,sys
from playwright.async_api import async_playwright
OUT=sys.argv[1] if len(sys.argv)>1 else '/tmp'
CASES=[('se',667,375,'genmei',9150),('i14',844,390,'oboro',6000),('pm',932,430,'genmei',9150)]
LVL="if(G.state==='LVL')document.querySelector('#cards .card')?.click();"
CLR="for(const e of G.en.slice())G.en.splice(G.en.indexOf(e),1);"
OVL="""(()=>{const a=$('bAct').getBoundingClientRect();return [...document.querySelectorAll('#ctl button,#ctl .btn,#ctl [id^=b]')].filter(e=>e.id!=='bAct'&&e.offsetParent&&!e.classList.contains('hide')).filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&!(r.right<=a.left||r.left>=a.right||r.bottom<=a.top||r.top>=a.bottom)}).map(e=>e.id)})()"""
async def finish_talk(pg):
  for k in range(40):
    if await pg.evaluate("G.state")!='TALK':break
    await pg.evaluate("TALK&&TALK.next()");await pg.wait_for_timeout(120)
async def start(pg,bad,tag,shot=None):
  await pg.evaluate(LVL+CLR);await pg.evaluate("worldInteract()");await pg.wait_for_timeout(400)
  if shot:await pg.screenshot(path=shot)
  r=await pg.evaluate("[...document.querySelectorAll('#talk .tch')].map(b=>{const r=b.getBoundingClientRect();return [b.dataset.v,r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight,r.height]})")
  if [x[0] for x in r]!=['go','bye'] or not all(x[1] and x[2]>=36 for x in r):bad.append(tag+' choice %s'%r)
  await pg.evaluate("document.querySelector('#talk .tch[data-v=go]').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}))");await pg.wait_for_timeout(600)
async def run(b,n,w,h,bk,lx):
  bad=[]
  ctx=await b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,is_mobile=True,has_touch=True)
  pg=await ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
  pg.on('console',lambda m:errs.append('console '+m.text) if m.type=='error' else None)
  await pg.goto('file://'+os.path.abspath('dist/index.html'));await pg.wait_for_timeout(1500)
  await pg.evaluate("localStorage.clear();location.reload()");await pg.wait_for_timeout(1800)
  await pg.evaluate("SV.world={started:1,main:3,shr:{0:1,1:1,2:1,3:1},q:{s1:2},lastShr:3,pos:%d,camps:{c0:'done'},bossDone:{oboro:1,genmei:1},lvl:6,xp:0,xpNext:300,skills:[],inv:{charm:0,bead:0,steel:0}};saveSV();openPanel('world')"%(lx+60));await pg.wait_for_timeout(900)
  await pg.evaluate("TALK&&TALK.finish()");await pg.wait_for_timeout(300)
  await pg.evaluate(LVL+CLR+"G.p.inv=99;W_.calm=1;G.p.x=%d;G.p.face=1"%(lx+125));await pg.wait_for_timeout(700)
  await pg.evaluate(CLR);await pg.wait_for_timeout(200)
  await pg.screenshot(path=f'{OUT}/rem_{n}_near.png')
  r=await pg.evaluate("[W_.near&&W_.near.k,$('bAct').textContent,!$('bAct').classList.contains('hide')]")
  if r!=['lair','再战',True]:bad.append('near %s'%r)
  if ov:=await pg.evaluate(OVL):bad.append('bAct overlap %s'%ov)
  if await pg.evaluate("(()=>{const r=$('bAct').getBoundingClientRect();return r.left<0||r.right>innerWidth||r.top<0||r.bottom>innerHeight})()"):bad.append('bAct offscreen')
  # far view: ember + tag visible
  await pg.evaluate("G.p.x=%d;G.p.face=1"%(lx-120));await pg.wait_for_timeout(500);await pg.screenshot(path=f'{OUT}/rem_{n}_far.png')
  await pg.evaluate("G.p.x=%d"%(lx+125));await pg.wait_for_timeout(300)
  # enemy beside -> refused
  await pg.evaluate("const e=G.spawn('RONIN',{x:%d});e.aggro=true;e.in=1"%(lx+300))
  await pg.evaluate("worldInteract()");await pg.wait_for_timeout(200)
  if await pg.evaluate("G.state")!='PLAY' or '敌人就在近旁' not in await pg.evaluate("$('toast').textContent"):bad.append('refuse')
  # rematch 1 -> die
  await pg.evaluate("G.soulRun=1000")
  await start(pg,bad,'c1',f'{OUT}/rem_{n}_choice.png')
  r=await pg.evaluate("[!!G.lock,!!G.boss&&G.boss.bk,!!G.boss&&!!G.boss.phase2,$('bossName').textContent,W_.lair&&W_.lair.re]")
  if not(r[0] and r[1]==bk and r[2] and '血月' in r[3] and r[4]==1):bad.append('start %s'%r)
  await pg.evaluate("G.p.inv=0");await pg.wait_for_timeout(2200);await pg.evaluate(LVL);await pg.screenshot(path=f'{OUT}/rem_{n}_fight.png')
  await pg.evaluate("worldDeath(G)");await pg.wait_for_timeout(1700)
  r=await pg.evaluate("[Math.round(G.soulRun),Math.round(G.p.x),!!G.lock,!!G.boss,G.state,$('toast').textContent]")
  if not(r[0]>=1000 and r[1]==lx-60 and not r[2] and r[4]=='PLAY' and '魂玉无损' in r[5]):bad.append('death %s'%r)
  await pg.screenshot(path=f'{OUT}/rem_{n}_lose.png')
  # rematch 2 -> win (reward)
  await pg.evaluate(CLR+"G.p.inv=99;G.p.x=%d"%(lx+125));await pg.wait_for_timeout(400)
  main0=await pg.evaluate("SV.world.main")
  await start(pg,bad,'c2')
  await pg.evaluate(LVL+"G.stTime=95");await pg.wait_for_timeout(200)
  for k in range(6):
    await pg.evaluate(LVL+"if(G.boss){G.boss.lives=1;G.boss.hp=.01;G.hitEnemy(G.boss,{force:1})}");await pg.wait_for_timeout(500)
    if not await pg.evaluate("G.en.some(e=>e.boss)"):break
  await pg.wait_for_timeout(900)
  r=await pg.evaluate("[!!G.lock,SV.world.main,Math.round(G.soulRun),!!(SV.world.rem&&SV.world.rem.won.%s),SV.world.remBest&&SV.world.remBest.%s,$('toast').textContent]"%(bk,bk))
  rw=300+{'oboro':1,'genmei':2}[bk]*150
  if not(not r[0] and r[1]==main0 and r[2]>=1000+rw and r[3] and r[4] and '今日首胜' in r[5]):bad.append('win %s'%r)
  s1=r[2]
  await pg.screenshot(path=f'{OUT}/rem_{n}_win.png')
  await finish_talk(pg)
  # rematch 3 -> win again: no reward
  await pg.evaluate(CLR+"G.p.x=%d"%(lx+125));await pg.wait_for_timeout(400)
  await start(pg,bad,'c3')
  await pg.evaluate(LVL+"G.stTime=120")
  for k in range(6):
    await pg.evaluate(LVL+"if(G.boss){G.boss.lives=1;G.boss.hp=.01;G.hitEnemy(G.boss,{force:1})}");await pg.wait_for_timeout(500)
    if not await pg.evaluate("G.en.some(e=>e.boss)"):break
  await pg.wait_for_timeout(900)
  r=await pg.evaluate("[Math.round(G.soulRun),$('toast').textContent,SV.world.remBest.%s]"%bk)
  if '已领' not in r[1] or not(90<r[2]<100):bad.append('win2 %s'%r)
  # choice text now shows best time + reward claimed
  for k in range(5):
    await pg.evaluate(LVL+CLR+"G.p.x=%d"%(lx+125));await pg.wait_for_timeout(400)
  await pg.evaluate("worldInteract()");await pg.wait_for_timeout(400)
  t=await pg.evaluate("$('talk').textContent")
  if '最快' not in t or '已领' not in t:bad.append('choice2 %s'%t)
  await pg.screenshot(path=f'{OUT}/rem_{n}_choice2.png')
  await pg.evaluate("document.querySelector('#talk .tch[data-v=bye]').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}))");await pg.wait_for_timeout(300)
  if await pg.evaluate("[G.state,!!G.lock].join()")!='PLAY,false':bad.append('bye')
  # persistence
  await pg.evaluate("worldSave(G);location.reload()");await pg.wait_for_timeout(1800)
  if not await pg.evaluate("!!(SV.world.remBest&&SV.world.remBest.%s)"%bk):bad.append('persist')
  bad+=errs;await ctx.close();return bad
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
    tot=0
    for n,w,h,bk,lx in CASES:
      bad=await run(b,n,w,h,bk,lx);tot+=len(bad);print(n,'OK' if not bad else 'FAIL',bad)
    await b.close();print('ALL OK' if not tot else 'FAILED')
asyncio.run(main())
