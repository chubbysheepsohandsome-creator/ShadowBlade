# (27) Ram damage cooldown: one ram with throttle held through the contact must count as ONE hit, not one per contact frame.
# Forces a street event, stops the event car, drives the player car into it from 6 m at 16 m/s and keeps the gas held
# for 2.5 s (pushing it), counting how often the event car's damage, crash sound and player damage go up.
# PASS: damage rises in one step per push and by at most 40% (also for a 32 m/s hit), crash sound at most 2x, car not
# broken by one hit; a second separate ram (after the 0.7 s cooldown) still adds damage.
import asyncio,os
from playwright.async_api import async_playwright
SETUP="""()=>{const G=__G;if(!G.ev)return 0;const c=G.P.car,v=G.ev.v;if(v.ai){v.ai.want=0;v.ai.sp=0}v.vx=v.vz=0;v.speed=0;v.flee=0;v.dmg=0;v.dmgK=1;v._ramT=-9;const fx=Math.sin(v.h),fz=Math.cos(v.h);
 c.x=v.x-fx*6;c.z=v.z-fz*6;c.y=v.y;c.h=v.h;c.speed=16;c.vx=fx*16;c.vz=fz*16;c.dmg=0;c.place&&c.place();G.snapCam&&G.snapCam();
 window.__crash=0;if(!G.AU._c0){G.AU._c0=G.AU.crash;G.AU.crash=(...a)=>{window.__crash++;return G.AU._c0(...a)}}
 window.__steps=[];let last=0;clearInterval(window.__iv);window.__iv=setInterval(()=>{const e=G.ev;if(!e)return;const d=e.v.dmg||0;if(d!==last){window.__steps.push(+d.toFixed(3));last=d}},5);return 1}"""
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=await b.new_page(viewport={'width':844,'height':390})
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto(os.environ.get('B3D','file://'+os.path.abspath('dist/index.html')));await pg.wait_for_timeout(14000)
    await pg.evaluate("document.getElementById('helpX').click();__G.setRain(false);__G.setTime(11)")
    await pg.wait_for_timeout(800)
    k=None
    for tr in range(12):
      await pg.evaluate("__G.setEvT(0)");await pg.wait_for_timeout(700)
      k=await pg.evaluate("__G.ev&&__G.ev.k")
      if k=='rob':break
      await pg.evaluate("__G.ev&&(__G.ev.t=0)");await pg.wait_for_timeout(400)
    print('event',k)
    res=[]
    for push in range(2):
      await pg.evaluate(SETUP)
      await pg.keyboard.down('w');await pg.wait_for_timeout(2500);await pg.keyboard.up('w')
      await pg.wait_for_timeout(300)
      r=await pg.evaluate("({steps:window.__steps,crash:window.__crash,my:+__G.P.car.dmg.toFixed(3),broken:!!(__G.ev&&__G.ev.v.broken),ev:!!__G.ev})")
      print('push',push,r);res.append(r)
    # second, separate ram on a car that already has damage: must still add damage
    await pg.evaluate(SETUP);await pg.evaluate("__G.ev&&(__G.ev.v.dmg=.2)");await pg.wait_for_timeout(2500)
    sec=await pg.evaluate("__G.ev?__G.ev.v.dmg:-1");print('separate ram dmg .2 ->',sec)
    # hard 32 m/s ram: capped at 40%, does not stop the robber in one hit
    await pg.evaluate(SETUP);await pg.evaluate("(()=>{const c=__G.P.car,v=__G.ev.v,fx=Math.sin(v.h),fz=Math.cos(v.h);c.x=v.x-fx*9;c.z=v.z-fz*9;c.speed=32;c.vx=fx*32;c.vz=fz*32;c.place()})()")
    await pg.wait_for_timeout(1500);hard=await pg.evaluate("__G.ev?[__G.ev.v.dmg,!!__G.ev.v.broken]:'none'");print('hard 32 m/s ram',hard)
    good=all(len(r['steps'])<=1 and r['steps'] and r['steps'][-1]<=.401 and r['crash']<=2 and not r['broken'] for r in res) and .2<sec<=.601 and hard!='none' and hard[0]<=.401 and not hard[1] and not errs
    print('errs',errs[:3]);print('RESULT','PASS' if good else 'FAIL')
    await b.close()
asyncio.run(main())
