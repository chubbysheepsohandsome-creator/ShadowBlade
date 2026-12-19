# Toast vs property box (v89): the "收到房租 · 已存档" / "已存档" toast sits at top 30%, the property box at top ~70 px,
# so on phones the toast covered the box (rent till, 买下 button) for 2.4 s on every visit. Checks that the toast
# rect does not overlap the property box (or any visible control button), that the box itself does not cover the
# top buttons (🗺🎥📻⏸) or controls, at phone sizes incl. rotated portrait, and that the toast still shows.
import asyncio,os,sys
from playwright.async_api import async_playwright
GO="""(i)=>{const G=__G,p=G.PROPS[0],c=G.P.car;c.x=p.x+i;c.z=p.z;c.vx=c.vz=0;c.speed=0;c.place&&c.place();G.snapCam&&G.snapCam();return 1}"""
OV="""()=>{const r=e=>e.getBoundingClientRect();const t=document.getElementById('toast'),tr=r(t);const out=[];
const vis=e=>{const s=getComputedStyle(e);if(s.display=='none'||s.visibility=='hidden'||+s.opacity<.05)return 0;const b=r(e);return b.width>0&&b.height>0};
const hit=(a,b)=>a.left<b.right-1&&b.left<a.right-1&&a.top<b.bottom-1&&b.top<a.bottom-1;
const pbE=document.getElementById('propBox'),pr=r(pbE);
for(const e of [pbE,...document.querySelectorAll('.cb,.sb,#hpBar,#spdBox')]){if(!e||!vis(e))continue;if(hit(tr,r(e)))out.push('toast/'+(e.id||e.className));if(e!==pbE&&vis(pbE)&&hit(pr,r(e)))out.push('box/'+(e.id||e.className))}
if(pr.left<0||pr.right>innerWidth+1&&!document.body.classList.contains('rot'))out.push('box offscreen');
return {txt:t.textContent,on:t.classList.contains('on'),op:+getComputedStyle(t).opacity,t:[tr.left|0,tr.top|0,tr.right|0,tr.bottom|0],pb:(b=>[b.left|0,b.top|0,b.right|0,b.bottom|0])(r(document.getElementById('propBox'))),out}}"""
# Polls OV until the expected toast is showing and nothing overlaps (up to `ms`), instead of one read after a fixed wait:
# under two parallel Chromes the toast was sometimes read mid-fade (op 0) or before --pbB updated (flake (28)).
# A real overlap persists for the whole window, so it still fails.
async def poll(pg,want,ms=3000):
  o=None
  for _ in range(ms//150):
    o=await pg.evaluate(OV)
    if want in o['txt'] and o['on'] and o['op']>.3 and not o['out']: return o
    await pg.wait_for_timeout(150)
  return o
SIZES=[(844,390),(667,375),(568,320),(740,300),(375,667),(320,568),(390,844)]
async def main():
  shots=os.environ.get('SHOT');fails=[]
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    url=os.environ.get('B3D','file://'+os.path.abspath('dist/index.html'))
    for (w,h) in SIZES:
      pg=await b.new_page(viewport={'width':w,'height':h},has_touch=True,is_mobile=True)
      errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
      await pg.goto(url);await pg.wait_for_timeout(12000)
      await pg.evaluate("document.getElementById('helpX').click();__G.setRain(false);__G.setTime(11);__G.SV.money=20000")
      await pg.evaluate(GO,30);await pg.wait_for_timeout(500);await pg.evaluate(GO,2);await pg.wait_for_timeout(1200)
      await pg.evaluate("__G.SV.money=100;document.getElementById('pBuy').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}))");await pg.wait_for_timeout(300)
      o0=await poll(pg,'钱不够')  # unowned box with the 买下 button + the '钱不够' toast
      if shots: await pg.screenshot(path=f'{shots}_{w}x{h}_buy.png')
      await pg.evaluate("__G.SV.money=20000")
      await pg.evaluate("document.getElementById('pBuy').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}))");await pg.wait_for_timeout(3500)
      await pg.evaluate("__G.SV.till[0]=500");await pg.evaluate(GO,40);await pg.wait_for_timeout(700);await pg.evaluate(GO,2);await pg.wait_for_timeout(200)
      o=await poll(pg,'房租')
      if shots: await pg.screenshot(path=f'{shots}_{w}x{h}.png')
      bad=o0['out'] or '钱不够' not in o0['txt'] or (not o['on']) or o['out'] or '房租' not in o['txt'] or errs
      print(w,h,'buy',o0['pb'],o0['t'],o0['out'],'visit',o,'errs',errs[:2],'BAD' if bad else 'ok')
      if bad: fails.append((w,h))
      await pg.close()
    await b.close()
  print('RESULT','PASS' if not fails else 'FAIL '+str(fails))
asyncio.run(main())
