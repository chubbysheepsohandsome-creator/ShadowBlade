# 回到出生点 / WASTED respawn: car on the spawn lane at ground height, speed 0, camera right behind it
# (not flying in from the old place), a jacked car is left parked where it was (not stacked on myCar).
import asyncio,os,sys,json
from playwright.async_api import async_playwright
ST="(()=>{const G=__G,c=G.P.car,cam=G.camera.position;return {mode:G.P.mode,mine:!!c.mine,x:+c.x.toFixed(1),z:+c.z.toFixed(1),y:+c.y.toFixed(2),g:+G.W.ground(c.x,c.z).toFixed(2),sp:+Math.abs(c.speed||0).toFixed(1),inBld:G.W.inBuilding(c.x,c.z),camD:+Math.hypot(cam.x-c.x,cam.z-c.z).toFixed(1)}})()"
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=await b.new_page(viewport={'width':844,'height':390},has_touch=True)
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto(os.environ.get('B3D','file://'+os.path.abspath('dist/index.html')));await pg.wait_for_timeout(12000)
    tap=lambda i:pg.evaluate(f"document.getElementById('{i}').dispatchEvent(new PointerEvent('pointerdown',{{bubbles:true}}))")
    await pg.evaluate("document.getElementById('helpX').click();__G.setRain(false);__G.setTime(11)")
    s0=await pg.evaluate(ST);fails=[]
    def chk(name,r,home=None):
      if not r['mine'] or r['mode']!='car':fails.append((name,'not in own car'))
      if r['sp']>0.5:fails.append((name,'speed',r['sp']))
      if r['inBld']:fails.append((name,'in building'))
      if r['camD']>12:fails.append((name,'camera far',r['camD']))
      if abs(r['y']-r['g'])>1.0:fails.append((name,'height',r['y'],r['g']))
      if home and abs(r['x']-home['x'])+abs(r['z']-home['z'])>3:fails.append((name,'not at spawn',r['x'],r['z']))
    # 1) drive far away at speed, then menu reset
    await pg.evaluate("(()=>{const c=__G.P.car;const q=__G.W.LL(-27.4640,153.0350);const n=__G.W.nearestNode(q.x,q.z);c.x=n.x;c.z=n.z;c.y=n.y+6;c.h=1;c.speed=20;c.vx=Math.sin(1)*20;c.vz=Math.cos(1)*20})()")
    await pg.wait_for_timeout(1500)
    await tap('bMenu');await pg.wait_for_timeout(300);await pg.evaluate("document.getElementById('mReset').click()")
    r1=await pg.evaluate(ST);chk('reset',r1,s0)
    await pg.screenshot(path=os.environ.get('SHOT','/tmp/treset.png'))
    # 2) jack a traffic car, then reset: jacked car stays where it was, parked
    await tap('bEnter');await pg.wait_for_timeout(400)
    await pg.evaluate("(()=>{const m=__G.P.car||__G.parked[0];const cs=__G.traffic.cars.filter(v=>!v.knock&&Math.hypot(v.x-__G.P.x,v.z-__G.P.z)>25);const v=cs[0]||__G.traffic.cars[0];v.speed=0;v.vx=v.vz=0;__G.P.x=v.x+1.5;__G.P.z=v.z+1;document.getElementById('bEnter').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}))})()");await pg.wait_for_timeout(500)
    j=await pg.evaluate("(()=>{const c=__G.P.car;window.__J=c;return {mine:!!c.mine,x:c.x,z:c.z}})()")
    if j['mine']:fails.append(('jack','could not jack'))
    await tap('bMenu');await pg.wait_for_timeout(300);await pg.evaluate("document.getElementById('mReset').click()")
    r2=await pg.evaluate(ST);chk('reset-jacked',r2,s0)
    jj=await pg.evaluate("(()=>{const J=__J,m=__G.P.car;return {d:Math.hypot(J.x-m.x,J.z-m.z),parked:!!J.parked}})()")
    if not j['mine'] and (jj['d']<4 or not jj['parked']):fails.append(('reset-jacked','jacked car stacked/not parked',jj))
    # 3) WASTED far away -> hospital, camera behind car
    await pg.evaluate("(()=>{const c=__G.P.car;c.x+=400;c.y+=5})()");await pg.wait_for_timeout(300)
    await pg.evaluate("__G.hurt(999)");await pg.wait_for_timeout(200)
    r3=await pg.evaluate(ST);chk('wasted',r3)
    print('spawn',s0);print('reset',r1);print('reset-jacked',r2,jj);print('wasted',r3)
    print('fails',fails,'ERR',errs[:3],'RESULT','FAIL' if fails or errs else 'PASS')
    await b.close();sys.exit(1 if fails or errs else 0)
asyncio.run(main())
