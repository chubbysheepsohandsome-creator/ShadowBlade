# 外卖 job: pick up at a real OSM restaurant, deliver to a waiting customer; crashes spill food, late = less pay.
import asyncio,os,json
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    pg=await b.new_page(viewport={'width':844,'height':390},has_touch=True)
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto(os.environ.get('B3D','file://'+os.path.abspath('dist/index.html')));await pg.wait_for_timeout(15000)
    print('shops',await pg.evaluate("(()=>{const F=__G.foodShops();const k={};F.forEach(s=>k[s.k]=(k[s.k]||0)+1);return JSON.stringify(k)})()"))
    await pg.evaluate("document.getElementById('helpX').click(); __G.setRain(false); __G.setTime(11); __G.startJob(__G.JOBS.find(j=>j.id==='deliv'))")
    go="(([x,z])=>{const c=__G.P.car;c.x=x;c.z=z;c.vx=c.vz=0;c.speed=0;c.place&&c.place()})"
    async def to(expr,w=700): await pg.evaluate(go+"("+expr+")"); await pg.wait_for_timeout(w)
    st=lambda: pg.evaluate("JSON.stringify({st:__G.mission&&__G.mission.stage,shop:__G.mission&&__G.mission.shop&&__G.mission.shop.n,food:__G.mission&&__G.mission.food,left:__G.mission&&Math.round(__G.mission.left),n:__G.mission&&__G.mission.n,money:__G.SV.money,mt:document.getElementById('mtext').textContent})")
    print('start',await st()); bad=[]
    # 1: clean, quick
    await to("[__G.mission.shop.x,__G.mission.shop.z]"); s=json.loads(await st()); print('picked',s); bad+= [] if s['st']=='drop' else ['no pickup']
    await pg.screenshot(path='/tmp/deliv_hud.png')
    await to("[__G.mission.px+3,__G.mission.pz]",300); await pg.screenshot(path='/tmp/deliv_cust.png')
    m0=await pg.evaluate("__G.SV.money"); await to("[__G.mission.px,__G.mission.pz]"); m1=await pg.evaluate("__G.SV.money"); s=json.loads(await st()); print('clean pay',m1-m0,s); clean=m1-m0
    bad+= [] if s['n']==1 and s['st']=='shop' else ['no drop']
    # 2: two crashes
    await to("[__G.mission.shop.x,__G.mission.shop.z]")
    await pg.evaluate("(__G.mission.hitT=-9,__G.delivHit(25))");await pg.wait_for_timeout(300);await pg.evaluate("(__G.mission.hitT=-9,__G.delivHit(25))")
    s=json.loads(await st()); print('after 2 hits',s); bad+= [] if s['food']<60 else ['no spill']
    m0=await pg.evaluate("__G.SV.money"); await to("[__G.mission.px,__G.mission.pz]"); m1=await pg.evaluate("__G.SV.money"); print('spilled pay',m1-m0)
    # 3: late, delivered on foot
    await to("[__G.mission.shop.x,__G.mission.shop.z]"); await pg.evaluate("__G.mission.left=-5")
    await pg.evaluate("document.getElementById('bEnter').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}))");await pg.wait_for_timeout(500)
    m0=await pg.evaluate("__G.SV.money"); await pg.evaluate("(()=>{__G.P.x=__G.mission.px+1;__G.P.z=__G.mission.pz})()");await pg.wait_for_timeout(900); m1=await pg.evaluate("__G.SV.money"); s=json.loads(await st()); print('late on-foot pay',m1-m0,s)
    bad+= [] if s['n']==3 and s['st']=='shop' else ['no foot drop']
    # finish the rest
    for i in range(3):
      await pg.evaluate("(()=>{const m=__G.mission;__G.P.x=m.shop.x;__G.P.z=m.shop.z})()");await pg.wait_for_timeout(600)
      await pg.evaluate("(()=>{const m=__G.mission;__G.P.x=m.px;__G.P.z=m.pz})()");await pg.wait_for_timeout(600)
    s=json.loads(await st()); print('end',s); bad+= [] if s['st'] is None else ['not finished']
    f=await pg.evaluate("__G.renderer.info.render.frame"); await pg.wait_for_timeout(1000); f2=await pg.evaluate("__G.renderer.info.render.frame"); bad+= [] if f2>f else ['frozen']
    print('ERR',errs[:5]); print('PASS' if not bad and not errs else 'FAIL '+str(bad));await b.close()
asyncio.run(main())
