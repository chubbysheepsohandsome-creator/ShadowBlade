# 遗魂 × 地藏醒来：在地藏旁倒下时，醒来不应立刻踩到自己的遗魂（死亡不能毫无代价）
#   3 种手机尺寸；地藏右侧倒下 / 左侧倒下 / 远处倒下；用真实摇杆走回去拾回；无 pageerror / console.error
import asyncio,os,sys,json
from playwright.async_api import async_playwright
OUT=sys.argv[1] if len(sys.argv)>1 else '/tmp'
URL=os.environ.get('SB','file://'+os.path.abspath('dist/index.html'))
CASES=[('se',667,375),('i14',844,390),('pm',932,430)]
async def setup(pg):
  await pg.evaluate("for(const e of G.en.slice())G.en.splice(G.en.indexOf(e),1);G.p.inv=99;G.p.hp=G.p.maxHp")
async def die(pg,x,soul=1000,keep=0):
  await setup(pg)
  await pg.evaluate(("" if keep else "WS().drop=null;")+"G.p.x=%d;G.soulRun=%d;worldDeath(G)"%(x,soul));await pg.wait_for_timeout(1900)
  await setup(pg)
  return await pg.evaluate("({s:G.soulRun,drop:WS().drop,x:Math.round(G.p.x),face:G.p.face,st:G.state,toast:$('toast').textContent})")
async def walk(pg,w,h,dirn,ms):
  z=await pg.evaluate("(()=>{const r=$('stickZone').getBoundingClientRect();return[r.left+r.width*.4,r.top+r.height*.6]})()")
  await pg.mouse.move(z[0],z[1]);await pg.mouse.down()
  for k in range(1,6):await pg.mouse.move(z[0]+dirn*12*k,z[1]);await pg.wait_for_timeout(20)
  t=0
  while t<ms:
    await setup(pg);await pg.wait_for_timeout(100);t+=100
    if await pg.evaluate("!WS().drop"):break
  await pg.mouse.up();await pg.wait_for_timeout(300)
async def run(b,n,w,h):
  bad=[]
  ctx=await b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,is_mobile=True,has_touch=True)
  pg=await ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
  pg.on('console',lambda m:errs.append('console '+m.text) if m.type=='error' else None)
  await pg.goto(URL);await pg.wait_for_timeout(1500)
  await pg.evaluate("localStorage.clear();location.reload()");await pg.wait_for_timeout(1800)
  await pg.evaluate("SV.school='GALE';SV.world={started:1,main:6,shr:{0:1,1:1,2:1,3:1,4:1,5:1},q:{s1:2,s7:2,s6:2},lastShr:5,pos:16330,camps:{c0:'done'},bossDone:{oboro:1,genmei:1,enki:1,hyoga:1,saint:1},lvl:6,xp:0,xpNext:400,skills:['gale_1'],inv:{charm:0,bead:0,steel:0}};saveSV();openPanel('world')");await pg.wait_for_timeout(900)
  await pg.evaluate("TALK&&TALK.finish()");await pg.wait_for_timeout(300)
  S=16300
  # 1) right next to the shrine, right side (where you wake) -> wake on the left side, soul not auto-taken
  r=await die(pg,S+80)
  if not(r['s']==500 and r['drop'] and r['drop']['v']==500 and r['drop']['x']==S+80 and r['x']==S-60 and r['face']==1 and r['st']=='PLAY'):bad.append('right %s'%json.dumps(r,ensure_ascii=False))
  if '遗魂' not in r['toast']:bad.append('right toast %s'%r['toast'])
  await pg.wait_for_timeout(400);await pg.screenshot(path=f'{OUT}/wake_{n}_right.png')
  # walk to it with the real stick -> picked up
  await walk(pg,w,h,1,4000)
  r2=await pg.evaluate("({s:G.soulRun,drop:WS().drop,toast:$('toast').textContent})")
  if not(r2['s']==1000 and r2['drop'] is None and '拾回遗魂' in r2['toast']):bad.append('right pickup %s'%json.dumps(r2,ensure_ascii=False))
  await pg.screenshot(path=f'{OUT}/wake_{n}_pick.png')
  # 2) on the shrine itself -> wake on the left, drop still there
  r=await die(pg,S)
  if not(r['s']==500 and r['drop'] and r['x']==S-60 and abs(r['drop']['x']-r['x'])>=60):bad.append('on %s'%json.dumps(r,ensure_ascii=False))
  # 3) left side of the shrine -> normal right-side wake
  r=await die(pg,S-80)
  if not(r['s']==500 and r['drop'] and r['x']==S+60 and r['face']==-1):bad.append('left %s'%json.dumps(r,ensure_ascii=False))
  await walk(pg,w,h,-1,4000)
  if await pg.evaluate("G.soulRun")!=1000:bad.append('left pickup')
  # 4) far away -> normal wake at shrine+60
  r=await die(pg,S+1400)
  if not(r['s']==500 and r['drop'] and r['drop']['x']==S+1400 and r['x']==S+60):bad.append('far %s'%json.dumps(r,ensure_ascii=False))
  # 5) dying again before pickup: old soul gone, new one at the new place
  await pg.evaluate("WS().drop={x:%d,v:777}"%(S+1400))
  r=await die(pg,S+75,600,1)
  if not(r['s']==300 and r['drop']['v']==300 and r['x']==S-60 and '无人拾回' in r['toast']+''):bad.append('again %s'%json.dumps(r,ensure_ascii=False))
  await pg.evaluate("WS().drop=null")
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
