# 鬼门的灯（支线 s9）：3 种手机尺寸；接取、「点灯」按钮、敌人在侧点不着、三盏点亮、追踪栏、灯下无伏击、交还得明镜、青火、六境图 9 条支线不溢出；无 pageerror / console.error
#   se : 新档（没有明镜）  i14: 已有明镜 → 改给 800 魂玉   pm: s6 已完成 → 多一句十藏的台词
import asyncio,os,sys,json
from playwright.async_api import async_playwright
OUT=sys.argv[1] if len(sys.argv)>1 else '/tmp'
CASES=[('se',667,375),('i14',844,390),('pm',932,430)]
LVL="if(G.state==='LVL')document.querySelector('#cards .card')?.click();"
CLR="for(const e of G.en.slice())G.en.splice(G.en.indexOf(e),1);"
async def finish_talk(pg,txt=None):
  for k in range(40):
    st=await pg.evaluate("G.state")
    if st!='TALK':break
    await pg.evaluate("TALK&&TALK.next()");await pg.wait_for_timeout(120)
    if txt is not None:txt.append(await pg.evaluate("$('tText').textContent"))
async def run(b,n,w,h):
  bad=[]
  ctx=await b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,is_mobile=True,has_touch=True)
  pg=await ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
  pg.on('console',lambda m:errs.append('console '+m.text) if m.type=='error' else None)
  await pg.goto('file://'+os.path.abspath('dist/index.html'));await pg.wait_for_timeout(1500)
  await pg.evaluate("localStorage.clear();location.reload()");await pg.wait_for_timeout(1800)
  q="{s1:2,s6:2}" if n=='pm' else "{s1:2}"
  if n=='i14':await pg.evaluate("SV.charms.mirror=1;saveSV()")
  await pg.evaluate("SV.world={started:1,main:3,shr:{0:1,1:1,2:1,3:1},q:%s,lastShr:3,pos:9830,camps:{c0:'done'},bossDone:{oboro:1,genmei:1},lvl:5,xp:0,xpNext:300,skills:[],inv:{charm:0,bead:0,steel:0}};saveSV();openPanel('world')"%q);await pg.wait_for_timeout(900)
  await pg.evaluate("TALK&&TALK.finish()");await pg.wait_for_timeout(300)
  await pg.evaluate(LVL+CLR+"G.p.inv=99")
  if await pg.evaluate("questMark('okiku')")!='!':bad.append('mark0')
  await pg.evaluate("G.p.x=9725;G.p.face=1");await pg.wait_for_timeout(700)
  await pg.screenshot(path=f'{OUT}/q9_{n}_npc.png')
  r=await pg.evaluate("[W_.near&&W_.near.o.id,$('bAct').textContent,!$('bAct').classList.contains('hide')]")
  if r!=['okiku','交谈',True]:bad.append('near okiku %s'%r)
  await pg.evaluate("worldInteract()");await pg.wait_for_timeout(500);await pg.screenshot(path=f'{OUT}/q9_{n}_talk.png')
  await finish_talk(pg)
  if await pg.evaluate("SV.world.q.s9")!=1:bad.append('accept')
  # lamp 1: tracker + button + tag
  await pg.evaluate(CLR+"G.p.x=9950;W_.calm=1");await pg.wait_for_timeout(600)
  await pg.evaluate(CLR);await pg.wait_for_timeout(200)
  ob=await pg.evaluate("$('obj').textContent")
  if '鬼门石灯笼 0/3' not in ob:bad.append('tracker %s'%ob)
  await pg.screenshot(path=f'{OUT}/q9_{n}_tag.png')
  await pg.evaluate(CLR+"G.p.x=10310;G.p.face=1");await pg.wait_for_timeout(600)
  r=await pg.evaluate("[W_.near&&W_.near.k,$('bAct').textContent,!$('bAct').classList.contains('hide')]")
  if r!=['lamp','点灯',True]:bad.append('near lamp %s'%r)
  await pg.screenshot(path=f'{OUT}/q9_{n}_unlit.png')
  # bAct must not overlap other visible buttons
  ov=await pg.evaluate("""(()=>{const a=$('bAct').getBoundingClientRect();return [...document.querySelectorAll('#ctl button,#ctl .btn,#ctl [id^=b]')].filter(e=>e.id!=='bAct'&&e.offsetParent&&!e.classList.contains('hide')).filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&!(r.right<=a.left||r.left>=a.right||r.bottom<=a.top||r.top>=a.bottom)}).map(e=>e.id)})()""")
  if ov:bad.append('bAct overlap %s'%ov)
  if a:=await pg.evaluate("(()=>{const r=$('bAct').getBoundingClientRect();return r.left<0||r.right>innerWidth||r.top<0||r.bottom>innerHeight})()"):bad.append('bAct offscreen')
  # enemy beside -> refused
  await pg.evaluate("const e=G.spawn('RONIN',{x:10450});e.aggro=true;e.in=1")
  await pg.evaluate("worldInteract()");await pg.wait_for_timeout(200)
  if await pg.evaluate("!!SV.world.lamps.l1"):bad.append('lit with enemy')
  if '敌人就在近旁' not in await pg.evaluate("$('toast').textContent"):bad.append('refuse toast')
  await pg.evaluate(CLR);await pg.wait_for_timeout(100)
  await pg.evaluate("worldInteract()");await pg.wait_for_timeout(300)
  if not await pg.evaluate("!!SV.world.lamps.l1"):bad.append('l1')
  await pg.screenshot(path=f'{OUT}/q9_{n}_lit.png')
  await pg.evaluate("G.p.x=10200;G.p.face=1");await pg.wait_for_timeout(1200);await pg.screenshot(path=f'{OUT}/q9_{n}_lit2.png')
  for L,x in [('l2',11040),('l3',12090)]:
    await pg.evaluate(CLR+"G.p.x=%d"%x);await pg.wait_for_timeout(500)
    await pg.evaluate(LVL+CLR);await pg.wait_for_timeout(100)
    await pg.evaluate("worldInteract()");await pg.wait_for_timeout(300)
    if not await pg.evaluate("!!SV.world.lamps.%s"%L):bad.append(L+' '+str(await pg.evaluate("[G.state,W_.near&&W_.near.k]")))
  if await pg.evaluate("SV.world.inv.lamp")!=3:bad.append('inv.lamp')
  if await pg.evaluate("[lampSafe(10330,WS()),lampSafe(10700,WS())].join()")!='true,false':bad.append('lampSafe')
  if await pg.evaluate("questMark('okiku')")!='?':bad.append('mark ?')
  # no ambush/roam spawns while standing at a lit lamp
  await pg.evaluate(CLR+"W_.calm=0;G.p.x=11050;W_.spawnT=0");await pg.wait_for_timeout(2500)
  if await pg.evaluate("G.en.filter(e=>e.roam).length")!=0:bad.append('spawn under lamp')
  # main quest m4 still in region 3 -> tracker shows main, not the return hint
  ob=await pg.evaluate("$('obj').textContent")
  if '焰鬼' not in ob:bad.append('tracker main %s'%ob)
  # hand in
  soul0=await pg.evaluate("G.soulRun")
  await pg.evaluate(CLR+"W_.calm=1;G.p.x=9725;G.p.face=1");await pg.wait_for_timeout(500)
  await pg.evaluate(LVL+CLR);await pg.evaluate("worldInteract()");await pg.wait_for_timeout(400)
  txt=[];await finish_talk(pg,txt)
  r=await pg.evaluate("({s9:SV.world.q.s9,mir:SV.charms.mirror,st:G.state,mark:questMark('okiku'),toast:$('toast').textContent})")
  gain=await pg.evaluate("G.soulRun")-soul0
  want=1800 if n=='i14' else 1000
  if r['s9']!=2 or r['mir']!=1 or r['st']!='PLAY' or r['mark']!='' or abs(gain-want)>1:bad.append('done %s gain %s'%(json.dumps(r,ensure_ascii=False),gain))
  has_flute=any('笛子' in t for t in txt)
  if has_flute!=(n=='pm'):bad.append('s6 line %s'%has_flute)
  await pg.wait_for_timeout(1500);await pg.screenshot(path=f'{OUT}/q9_{n}_wisps.png')
  # map with 9 side quests fits
  await pg.evaluate("Object.assign(SV.world.q,{s2:2,s3:1,s4:1,s5:1,s6:SV.world.q.s6||1,s7:1,s8:1});worldMap()");await pg.wait_for_timeout(500)
  fit=await pg.evaluate("(()=>{const m=$('wmap');m.scrollTop=0;const t=m.querySelector('h2').getBoundingClientRect().top;const b=$('wmClose').getBoundingClientRect();return{b:b.bottom,h:innerHeight,top:t,txt:m.textContent.includes('鬼门的灯')}})()")
  if fit['b']>fit['h'] or fit['top']<0 or not fit['txt']:bad.append('map %s'%fit)
  await pg.screenshot(path=f'{OUT}/q9_{n}_map_top.png')
  await pg.evaluate("$('wmap').scrollTop=9999");await pg.wait_for_timeout(200)
  b2=await pg.evaluate("$('wmClose').getBoundingClientRect().bottom")
  if b2>fit['h']:bad.append('map bottom %s'%b2)
  await pg.screenshot(path=f'{OUT}/q9_{n}_map.png')
  await pg.evaluate("$('wmClose').click()")
  # persistence
  await pg.evaluate("worldLeave()");await pg.wait_for_timeout(400);await pg.evaluate("openPanel('world')");await pg.wait_for_timeout(800)
  if await pg.evaluate("JSON.stringify(WS().lamps)")!='{"l1":1,"l2":1,"l3":1}':bad.append('persist')
  if errs:bad.append('errors %s'%errs[:3])
  print(n,'OK' if not bad else 'FAIL',bad);await ctx.close();return len(bad)
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
    t=0
    for c in CASES:t+=await run(b,*c)
    await b.close()
  print('ALL OK' if t==0 else 'FAILURES %d'%t);sys.exit(1 if t else 0)
asyncio.run(main())
