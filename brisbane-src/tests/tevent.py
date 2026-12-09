# Street events (v79): the event car (armoured van / fleeing robber) gets a marker, a HUD line with distance and a
# minimap dot; ramming it damages it (van armour halves ram damage) until it stops; ramming/shooting the robber is not a crime.
# Forces events until both kinds are seen, rams each one with the player's car until it breaks, checks pay/heat.
import asyncio,os
from playwright.async_api import async_playwright
RAM="""()=>{const G=__G;if(!G.ev)return 0;const c=G.P.car,v=G.ev.v;if(v.ai){v.ai.want=0;v.ai.sp=0}v.vx=v.vz=0;v.speed=0;const fx=Math.sin(v.h),fz=Math.cos(v.h);
 c.x=v.x-fx*6;c.z=v.z-fz*6;c.y=v.y;c.h=v.h;c.speed=16;c.vx=fx*16;c.vz=fz*16;c.place&&c.place();G.snapCam&&G.snapCam();return 1}"""
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=await b.new_page(viewport={'width':844,'height':390})
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto(os.environ.get('B3D','file://'+os.path.abspath('dist/index.html')));await pg.wait_for_timeout(14000)
    await pg.evaluate("document.getElementById('helpX').click();__G.setRain(false);__G.setTime(11)")
    await pg.wait_for_timeout(800)
    ok={};shots=os.environ.get('SHOT')
    for tr in range(12):
      if len(ok)==2:break
      await pg.evaluate("__G.setEvT(0)");await pg.wait_for_timeout(600)
      k=await pg.evaluate("__G.ev&&__G.ev.k")
      if not k or k in ok:
        await pg.evaluate("__G.ev&&(__G.ev.t=0)");await pg.wait_for_timeout(400);continue
      await pg.wait_for_timeout(600)
      st=await pg.evaluate("({mark:__G.evMark.visible,mt:document.getElementById('mtext').textContent,type:__G.ev.v.type||__G.ev.v.T.n})")
      print(k,'start',st)
      m0,w0=await pg.evaluate("[__G.SV.money,__G.wanted??0]")
      if shots:
        print('shot ram',await pg.evaluate(RAM));await pg.wait_for_timeout(250);print(await pg.evaluate("__G.ev?[__G.ev.v.dmg,__G.ev.v.broken,__G.SV.money]:'none'"));await pg.screenshot(path=f'{shots}_{k}.png')
      hits=[]
      for i in range(10):
        d0=await pg.evaluate("__G.ev?(__G.ev.v.dmg||0):-1")
        await pg.evaluate(RAM)
        # wait for contact (slow swiftshader frames: dt is capped at .05 s, so 7 m can take >1 s of wall time)
        for _ in range(12):
          await pg.wait_for_timeout(300)
          s=await pg.evaluate("__G.ev?[__G.ev.v.dmg||0,!!__G.ev.v.broken]:'done'")
          if s=='done' or s[0]!=d0:break
        hits.append(s)
        if s=='done':break
      m1=await pg.evaluate("__G.SV.money");heat=await pg.evaluate("__G.search?0:0")
      stars=await pg.evaluate("document.querySelectorAll('#stars i.on').length")
      print(k,'rams',hits,'money',m0,'->',m1,'stars',stars,'mark after',await pg.evaluate("__G.evMark.visible"))
      good=st['mark'] and ('运钞车' if k=='van' else '劫匪车') in st['mt'] and hits[-1]=='done' and len(hits)>=2
      good=good and ((m1-m0>=1500 and stars>=1) if k=='van' else (m1-m0>=600 and stars==0))
      ok[k]=good
      await pg.evaluate("__G.SV.money=5000");await pg.wait_for_timeout(300)
      if k=='van':
        await pg.reload();await pg.wait_for_timeout(14000);await pg.evaluate("document.getElementById('helpX').click();__G.setRain(false);__G.setTime(11)");await pg.wait_for_timeout(800)
    print('kinds',ok,'errs',errs[:3])
    print('RESULT','PASS' if ok.get('van') and ok.get('rob') and not errs else 'FAIL')
    await b.close()
asyncio.run(main())
