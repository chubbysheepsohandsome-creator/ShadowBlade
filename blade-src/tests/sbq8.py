# 半寸（支线 s8）+ 无名切磋：3 种手机尺寸 × 3 种完成顺序；剑圣结局对白、刀穗、追踪栏、六境图、交还、切磋胜/负；无 pageerror / console.error
#   se : 先剑冢问刀，后斩剑圣（结局对白里转达 → 带刀穗回剑冢）
#   i14: 先斩剑圣，后剑冢问刀（问刀胜利对白里接上 → 直接完成）
#   pm : 旧存档（两者都已完成、没有 s8）→ 无名头顶 「?」 → 交谈完成
import asyncio,os,sys,json
from playwright.async_api import async_playwright
OUT=sys.argv[1] if len(sys.argv)>1 else '/tmp'
CASES=[('se',667,375,'A'),('i14',844,390,'B'),('pm',932,430,'C')]
LVL="if(G.state==='LVL')document.querySelector('#cards .card')?.click();"
KILL="G.p.inv=99;(()=>{const e=G.en.find(o=>o.duel);if(e){e.hp=.01;G.hitEnemy(e,{force:1})}})()"
async def run(b,n,w,h,mode):
  bad=[]
  ctx=await b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,is_mobile=True,has_touch=True)
  pg=await ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
  pg.on('console',lambda m:errs.append('console '+m.text) if m.type=='error' else None)
  await pg.goto('file://'+os.path.abspath('dist/index.html'));await pg.wait_for_timeout(1500)
  await pg.evaluate("localStorage.clear();location.reload()");await pg.wait_for_timeout(1800)
  q={'A':"{s1:2,s2:2,s3:2,s4:2,s5:2,s6:2,s7:2}",'B':"{s1:2,s2:2,s3:1,s6:2}",'C':"{s1:2,s7:2,s6:2}"}[mode]
  main=5 if mode=='A' else 6
  bd="{oboro:1,genmei:1,enki:1,hyoga:1%s}"%('' if mode=='A' else ',saint:1')
  await pg.evaluate("SV.school='GALE';SV.world={started:1,main:%d,shr:{0:1,1:1,2:1,3:1,4:1,5:1},q:%s,lastShr:5,pos:16330,camps:{c0:'done'},bossDone:%s,lvl:6,xp:0,xpNext:400,skills:['gale_1'],inv:{charm:0,bead:0,steel:0}};saveSV();openPanel('world')"%(main,q,bd));await pg.wait_for_timeout(900)
  await pg.evaluate("TALK&&TALK.finish()");await pg.wait_for_timeout(300)
  await pg.evaluate(LVL+"for(const e of G.en.slice())G.en.splice(G.en.indexOf(e),1);G.p.inv=99")
  soul0=await pg.evaluate("G.soulRun")
  if mode=='A':
    if await pg.evaluate("questMark('mumei')")!='':bad.append('A mark before saint')
    # the last main-quest step (saint) fires the ending talk
    await pg.evaluate("G.p.x=18500;mainAdvance(G,'saint')");await pg.wait_for_timeout(3200)
    txt=[]
    for k in range(16):
      txt.append(await pg.evaluate("$('talk').textContent"))
      if k==5:await pg.screenshot(path=f'{OUT}/q8_{n}_saint.png')
      await pg.evaluate("TALK&&TALK.next()");await pg.wait_for_timeout(450)
    await pg.evaluate("TALK&&TALK.finish()");await pg.wait_for_timeout(500)
    j=' '.join(txt)
    if '半寸' not in j or '刀穗' not in j:bad.append('A ending lines %s'%j[:200])
    st=await pg.evaluate("({s8:WS().q.s8,st:G.state,mark:questMark('mumei')})")
    if st!={'s8':1,'st':'PLAY','mark':'?'}:bad.append('A after ending %s'%st)
    await pg.evaluate("G.p.x=18000");await pg.wait_for_timeout(700)
    obj=await pg.evaluate("$('obj').textContent")
    if '刀穗' not in obj or '◀' not in obj:bad.append('A tracker %s'%obj)
    await pg.screenshot(path=f'{OUT}/q8_{n}_tracker.png')
    ov=await pg.evaluate("(()=>{const r=$('obj').getBoundingClientRect();return r.right<=innerWidth+1&&r.left>=0&&r.height<40})()")
    if not ov:bad.append('A tracker box')
    await pg.evaluate("worldMap()");await pg.wait_for_timeout(500)
    mp=await pg.evaluate("$('wmap')?$('wmap').textContent:document.body.textContent")
    if '白鬓的刀穗' not in mp or '半寸' not in mp:bad.append('A map')
    await pg.screenshot(path=f'{OUT}/q8_{n}_map.png')
    await pg.evaluate("$('wmClose').click()");await pg.wait_for_timeout(300)
  if mode in('A','C'):
    await pg.evaluate("G.p.x=16400;G.p.face=1");await pg.wait_for_timeout(900)
    if await pg.evaluate("questMark('mumei')")!='?':bad.append('mark ?')
    await pg.screenshot(path=f'{OUT}/q8_{n}_npc.png')
    await pg.evaluate("worldInteract()");await pg.wait_for_timeout(400)
    txt=[]
    for k in range(14):
      txt.append(await pg.evaluate("$('talk').textContent"))
      if k==3:await pg.screenshot(path=f'{OUT}/q8_{n}_return.png')
      await pg.evaluate("TALK&&TALK.next()");await pg.wait_for_timeout(450)
    await pg.evaluate("TALK&&TALK.finish()");await pg.wait_for_timeout(500)
    j=' '.join(txt)
    if mode=='A' and '收了半寸' not in j:bad.append('A return lines')
    if mode=='C' and '没来得及问' not in j:bad.append('C return lines')
  if mode=='B':
    if await pg.evaluate("questMark('mumei')")!='!':bad.append('B mark !')
    await pg.evaluate("G.p.x=16400;G.p.face=1");await pg.wait_for_timeout(600)
    await pg.evaluate("worldInteract()");await pg.wait_for_timeout(400);await pg.evaluate("TALK&&TALK.finish()");await pg.wait_for_timeout(400)
    await pg.locator('#talk .tch[data-v=go]').tap();await pg.wait_for_timeout(900)
    await pg.evaluate(KILL);await pg.wait_for_timeout(700);await pg.evaluate(KILL)
    for k in range(8):
      await pg.evaluate(LVL);await pg.wait_for_timeout(300)
    txt=[]
    for k in range(22):
      txt.append(await pg.evaluate("$('talk').textContent"))
      await pg.evaluate("TALK&&TALK.next()");await pg.wait_for_timeout(400)
    await pg.evaluate("TALK&&TALK.finish()");await pg.wait_for_timeout(2200)
    j=' '.join(txt)
    if '天守的刀气' not in j or '没来得及问' not in j:bad.append('B late lines %s'%j[-200:])
    await pg.screenshot(path=f'{OUT}/q8_{n}_bdone.png')
  r=await pg.evaluate("({s7:WS().q.s7,s8:WS().q.s8,st:G.state,mark:questMark('mumei'),soul:G.soulRun,toast:$('toast').textContent})")
  exp=2000+(2100 if mode=='B' else 0)  # B: 600 duel + (skill or 1500) ... checked loosely below
  if not(r['s7']==2 and r['s8']==2 and r['st']=='PLAY' and r['mark']=='' and r['soul']-soul0>=2000):bad.append('done %s'%json.dumps(r,ensure_ascii=False))
  if mode!='B' and '半寸' not in r['toast']:bad.append('toast %s'%r['toast'])
  # mound tassel visible
  await pg.evaluate("for(const e of G.en.slice())G.en.splice(G.en.indexOf(e),1);G.p.x=16300;G.p.face=1");await pg.wait_for_timeout(700)
  await pg.screenshot(path=f'{OUT}/q8_{n}_mound.png')
  # spar: win
  await pg.evaluate("G.p.x=16420");await pg.wait_for_timeout(400)
  await pg.evaluate("worldInteract()");await pg.wait_for_timeout(400)
  ch=await pg.evaluate("[...document.querySelectorAll('#talk .tch')].map(b=>{const r=b.getBoundingClientRect();return[b.textContent,r.left,r.top,r.right,r.bottom]})")
  if len(ch)!=2 or '切磋' not in ch[0][0]:bad.append('spar choice %s'%ch)
  for c in ch:
    if c[1]<0 or c[2]<0 or c[3]>w or c[4]>h:bad.append('spar choice offscreen %s'%c)
  await pg.screenshot(path=f'{OUT}/q8_{n}_sparask.png')
  await pg.locator('#talk .tch[data-v=go]').tap();await pg.wait_for_timeout(900)
  s=await pg.evaluate("({spar:W_.spar,duel:W_.duel,lock:!!G.lock,obj:$('obj').textContent,e:G.en.filter(o=>o.duel).length})")
  if not(s['spar']==1 and s['duel'] and s['lock'] and '切磋' in s['obj'] and s['e']==1):bad.append('spar start %s'%s)
  await pg.screenshot(path=f'{OUT}/q8_{n}_spar.png')
  for k in range(14):
    await pg.evaluate(LVL+"G.p.inv=0;if(G.p.hp<3)G.p.hp=G.p.maxHp;if(Math.random()<.5)G.deflect();else G.attack()");await pg.wait_for_timeout(150)
  s1=await pg.evaluate("G.soulRun")
  await pg.evaluate(KILL);await pg.wait_for_timeout(700);await pg.evaluate(KILL)
  for k in range(8):
    await pg.evaluate(LVL);await pg.wait_for_timeout(300)
  await pg.evaluate("TALK&&TALK.finish()");await pg.wait_for_timeout(600)
  r=await pg.evaluate("({s7:WS().q.s7,s8:WS().q.s8,spar:W_.spar,duel:W_.duel,lock:G.lock,st:G.state,d:G.soulRun-%s,toast:$('toast').textContent,corpse:G.corpses.filter(c=>c.v==='#cbd5e1').length})"%s1)
  if not(r['s7']==2 and r['s8']==2 and not r['spar'] and not r['duel'] and r['lock'] is None and r['st']=='PLAY' and r['d']>=400 and '切磋获胜' in r['toast'] and r['corpse']==0):bad.append('spar win %s'%json.dumps(r,ensure_ascii=False))
  # spar: lose -> no soul lost, wake next to the mound
  await pg.evaluate("for(const e of G.en.slice())G.en.splice(G.en.indexOf(e),1);G.p.x=16420");await pg.wait_for_timeout(400)
  await pg.evaluate("worldInteract()");await pg.wait_for_timeout(400)
  await pg.locator('#talk .tch[data-v=go]').tap();await pg.wait_for_timeout(600)
  s2=await pg.evaluate("G.soulRun")
  await pg.evaluate("worldDeath(G)");await pg.wait_for_timeout(1900)
  r=await pg.evaluate("({spar:W_.spar,duel:W_.duel,lock:G.lock,st:G.state,soul:G.soulRun,x:Math.round(G.p.x),toast:$('toast').textContent,en:G.en.filter(o=>o.duel).length})")
  if not(not r['spar'] and not r['duel'] and r['lock'] is None and r['st']=='PLAY' and r['soul']==s2 and abs(r['x']-16380)<5 and '切磋落败' in r['toast'] and r['en']==0):bad.append('spar lose %s'%json.dumps(r,ensure_ascii=False))
  await pg.screenshot(path=f'{OUT}/q8_{n}_lose.png')
  # a real death afterwards still costs half
  await pg.evaluate("G.soulRun=1000;worldDeath(G)");await pg.wait_for_timeout(1900)
  if await pg.evaluate("G.soulRun")!=500:bad.append('real death soul')
  # map with 8 side quests fits
  await pg.evaluate("worldMap()");await pg.wait_for_timeout(500)
  fit=await pg.evaluate("(()=>{const b=$('wmClose').getBoundingClientRect();return{b:b.bottom,h:innerHeight}})()")
  await pg.screenshot(path=f'{OUT}/q8_{n}_map2.png')
  await pg.evaluate("$('wmClose').click()")
  if errs:bad.append('errors %s'%errs[:3])
  print(n,mode,'OK' if not bad else 'FAIL',bad,'map',fit);await ctx.close();return len(bad)
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
    t=0
    for c in CASES:t+=await run(b,*c)
    await b.close()
  print('ALL OK' if t==0 else 'FAILURES %d'%t);sys.exit(1 if t else 0)
asyncio.run(main())
