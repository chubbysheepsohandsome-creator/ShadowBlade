# 剑冢问刀（支线 s7）：3 种手机尺寸 × 不同流派；接任务、决斗锁屏、按流派换招+招名、实战、胜利传授真传、死亡复位；无 pageerror
import asyncio,os,sys,json
from playwright.async_api import async_playwright
OUT=sys.argv[1] if len(sys.argv)>1 else '/tmp'
CASES=[('se',667,375,'GALE','mu_ken'),('i14',844,390,'LIGHTNING','mu_kasumi'),('pm',932,430,'PARRY','mu_tsubame')]
LVL="if(G.state==='LVL')document.querySelector('#cards .card')?.click();"
async def run(b,n,w,h,school,sig):
  bad=[]
  ctx=await b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,is_mobile=True,has_touch=True)
  pg=await ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
  await pg.goto('file://'+os.path.abspath('dist/index.html'));await pg.wait_for_timeout(1500)
  await pg.evaluate("localStorage.clear();location.reload()");await pg.wait_for_timeout(1800)
  await pg.evaluate("SV.school='%s';SV.world={started:1,main:5,shr:{0:1,1:1,2:1,3:1,4:1,5:1},q:{},lastShr:5,pos:16330,camps:{c0:'done'},bossDone:{oboro:1,genmei:1,enki:1,hyoga:1},lvl:6,xp:0,xpNext:400,skills:['%s']};saveSV();openPanel('world')"%(school,{'GALE':'gale_1','LIGHTNING':'light_1','PARRY':'parry_1'}[school]));await pg.wait_for_timeout(900)
  await pg.evaluate("TALK&&TALK.finish()");await pg.wait_for_timeout(300)
  if await pg.evaluate("questMark('mumei')")!='!':bad.append('mark0')
  sk0=await pg.evaluate("[...G.skills].filter(s=>SKILLS.find(x=>x.id===s).path==='%s').length"%school)
  await pg.evaluate(LVL+"G.p.x=16400;G.p.face=1;G.p.inv=99");await pg.wait_for_timeout(900)
  await pg.screenshot(path=f'{OUT}/duel_{n}_npc.png')
  if await pg.evaluate("W_.near&&W_.near.o.id")!='mumei':bad.append('near')
  # standing by 无名 must not pull the 天守近卫 camp (wait out a few patrol cycles)
  await pg.evaluate("G.p.x=16470");await pg.wait_for_timeout(3500)
  pre=await pg.evaluate("G.en.filter(o=>o.aggro).map(o=>o.name+Math.round(o.x)).join()")
  if pre:bad.append('camp pulled at npc: '+pre)
  await pg.evaluate("G.p.x=16400");await pg.wait_for_timeout(300)
  await pg.evaluate("worldInteract()");await pg.wait_for_timeout(500)
  for k in range(2):await pg.evaluate("TALK&&TALK.next()");await pg.wait_for_timeout(700)
  await pg.screenshot(path=f'{OUT}/duel_{n}_talk.png')
  await pg.evaluate("TALK&&TALK.finish()");await pg.wait_for_timeout(400)
  await pg.screenshot(path=f'{OUT}/duel_{n}_choice.png')
  # choice buttons must be on screen and not overlap
  bx=await pg.evaluate("[...document.querySelectorAll('#talk .tch')].map(b=>{const r=b.getBoundingClientRect();return[r.left,r.top,r.right,r.bottom]})")
  if len(bx)!=2:bad.append('choices %s'%bx)
  else:
    a,c=bx
    if not(a[3]<=c[1]+1 or c[3]<=a[1]+1 or a[2]<=c[0]+1 or c[2]<=a[0]+1):bad.append('choice overlap')
    for r in bx:
      if r[0]<0 or r[1]<0 or r[2]>w or r[3]>h:bad.append('choice offscreen %s'%r)
  await pg.locator('#talk .tch[data-v=go]').tap();await pg.wait_for_timeout(900)
  st=await pg.evaluate("(()=>{const e=G.en.find(o=>o.duel);return{lock:!!G.lock,duel:W_.duel,e:!!e,mv:e?Object.keys(e.moves):[],met:e&&e.met,toast:$('toast').textContent,obj:$('obj').textContent,s7:WS().q.s7,others:G.en.filter(o=>!o.duel).map(o=>o.name+Math.round(o.x)+(o.camp||'')).join()}})()")
  if not(st['lock'] and st['duel'] and st['e'] and sig in st['mv'] and st['met'] and '名将' in st['toast'] and st['s7']==1 and st['others']=='' and '問刀' in st['obj']):bad.append('start %s'%json.dumps(st,ensure_ascii=False))
  await pg.screenshot(path=f'{OUT}/duel_{n}_start.png')
  await pg.evaluate("(()=>{const e=G.en.find(o=>o.duel);e.moves={%s:1};e.st='RECOVER';e.stT=0;G.p.x=e.x-90})()"%sig)
  got=None
  for k in range(40):
    await pg.wait_for_timeout(60)
    got=await pg.evaluate("(()=>{const e=G.en.find(o=>o.duel);return e&&e.mvT>0.9?e.mvName:null})()")
    if got:break
  if not got or '无名' not in got:bad.append('signame %s'%got)
  await pg.screenshot(path=f'{OUT}/duel_{n}_sig.png')
  await pg.evaluate("(()=>{const e=G.en.find(o=>o.duel);e.moves=DUELK['%s'].mv})()"%school)
  for k in range(24):
    await pg.evaluate(LVL+"G.p.inv=0;if(G.p.hp<3)G.p.hp=G.p.maxHp;if(Math.random()<.5)G.deflect();else G.attack()");await pg.wait_for_timeout(150)
  inside=await pg.evaluate("G.lock?(G.p.x>=G.lock[0]-5&&G.p.x<=G.lock[1]+5&&G.en.some(o=>o.duel)):JSON.stringify({s7:WS().q.s7,d:W_.duel,hp:G.p.hp,st:G.state,e:G.en.map(o=>o.name+o.hp)})")
  if inside is not True:bad.append('arena %s'%inside)
  # win
  # first deathblow -> 二之型 (second life), then the real kill
  await pg.evaluate("G.p.inv=99;(()=>{const e=G.en.find(o=>o.duel);if(e&&e.lives>1){e.hp=.01;G.hitEnemy(e,{force:1})}})()");await pg.wait_for_timeout(700)
  p2=await pg.evaluate("(()=>{const e=G.en.find(o=>o.duel);return e?{l:e.lives,hp:e.hp>1,mi:!!e.moves.mu_iai,lock:!!G.lock,s7:WS().q.s7}:null})()")
  if not p2 or p2['l']!=1 or not p2['hp'] or not p2['mi'] or not p2['lock'] or p2['s7']!=1:bad.append('phase2 %s'%p2)
  await pg.screenshot(path=f'{OUT}/duel_{n}_p2.png')
  await pg.evaluate("G.p.inv=99;(()=>{const e=G.en.find(o=>o.duel);if(e){e.hp=.01;G.hitEnemy(e,{force:1})}})()")
  for k in range(10):
    await pg.evaluate(LVL);await pg.wait_for_timeout(300)
  await pg.screenshot(path=f'{OUT}/duel_{n}_win.png')
  for k in range(3):await pg.evaluate("TALK&&TALK.next()");await pg.wait_for_timeout(500)
  await pg.screenshot(path=f'{OUT}/duel_{n}_teach.png')
  await pg.evaluate("TALK&&TALK.finish()");await pg.wait_for_timeout(700)
  r=await pg.evaluate("({s7:WS().q.s7,lock:G.lock,duel:W_.duel,st:G.state,sk:[...G.skills].filter(s=>SKILLS.find(x=>x.id===s).path==='%s').length,saved:(WS().skills||[]).length,mark:questMark('mumei'),toast:$('toast').textContent})"%school)
  if not(r['s7']==2 and r['lock'] is None and not r['duel'] and r['st']=='PLAY' and r['sk']==sk0+1 and r['saved']>=sk0+1 and r['mark']=='' and '剑冢问刀' in r['toast']):bad.append('win %s'%json.dumps(r,ensure_ascii=False))
  await pg.wait_for_timeout(600);await pg.screenshot(path=f'{OUT}/duel_{n}_after.png')
  af=await pg.evaluate("({who:G.en.filter(o=>o.aggro).map(o=>o.name+Math.round(o.x)+'|'+(o.camp||'')+'|'+o.hc+'|'+Math.round(o.post)).join(),px:Math.round(G.p.x),agg:G.en.filter(o=>o.aggro).length,corpse:G.corpses.filter(c=>c.v==='#cbd5e1').length,hold:W_.hold.length})")
  if af['agg'] or af['corpse'] or af['hold']:bad.append('after %s'%af)
  # held camp/named respawn normally after the duel (no stuck W_.active)
  await pg.evaluate("G.p.x=16700");await pg.wait_for_timeout(600)
  # done-state talk
  await pg.evaluate("for(const e of G.en.slice())G.en.splice(G.en.indexOf(e),1);G.p.x=16420");await pg.wait_for_timeout(500)
  await pg.evaluate("worldInteract()");await pg.wait_for_timeout(300)
  if await pg.evaluate("G.state")!='TALK':bad.append('donetalk')
  await pg.evaluate("TALK&&TALK.finish()");await pg.wait_for_timeout(300)
  # death during a duel resets cleanly
  await pg.evaluate("WS().q.s7=1;G.p.x=16420");await pg.wait_for_timeout(400)
  await pg.evaluate("worldInteract()");await pg.wait_for_timeout(300);await pg.evaluate("TALK&&TALK.finish()");await pg.wait_for_timeout(300)
  await pg.locator('#talk .tch[data-v=go]').tap();await pg.wait_for_timeout(500)
  await pg.evaluate("worldDeath(G)");await pg.wait_for_timeout(1800)
  d=await pg.evaluate("({lock:G.lock,duel:W_.duel,st:G.state,s7:WS().q.s7,en:G.en.filter(o=>o.duel).length})")
  if not(d['lock'] is None and not d['duel'] and d['st']=='PLAY' and d['s7']==1 and d['en']==0):bad.append('death %s'%d)
  # re-enter world: skills restored
  await pg.evaluate("worldLeave()");await pg.wait_for_timeout(400);await pg.evaluate("openPanel('world')");await pg.wait_for_timeout(900)
  re_=await pg.evaluate("[...G.skills].filter(s=>SKILLS.find(x=>x.id===s).path==='%s').length"%school)
  if re_!=sk0+1:bad.append('reenter %s'%re_)
  if errs:bad.append('pageerror %s'%errs[:3])
  print(n,school,'OK' if not bad else 'FAIL',bad);await ctx.close();return len(bad)
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
    t=0
    for c in CASES:t+=await run(b,*c)
    await b.close()
  print('ALL OK' if t==0 else 'FAILURES %d'%t);sys.exit(1 if t else 0)
asyncio.run(main())
