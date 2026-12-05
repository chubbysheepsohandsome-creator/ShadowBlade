# Frame pacing / battery gate: PLAY ~60, 省电 ~30, PAUSE ~15, hub ~30; 120Hz rAF capped to 60; settings row fits phones.
import asyncio,sys,os
from playwright.async_api import async_playwright
OUT=sys.argv[1] if len(sys.argv)>1 else '/tmp'
HZ120="""(()=>{const q=[];let t0=performance.now();window.requestAnimationFrame=f=>{q.push(f);return q.length};
setInterval(()=>{const a=q.splice(0);const n=performance.now();a.forEach(f=>f(n))},1000/120)})()"""
async def rate(pg,ms=2000):
  a=await pg.evaluate("FPSN");await pg.wait_for_timeout(ms);b=await pg.evaluate("FPSN");return round((b-a)*1000/ms)
async def main():
  ok=True
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
    for name,w,h,hz in [('SE',667,375,0),('i14',844,390,1),('PM',932,430,1)]:
      pg=await b.new_page(viewport={'width':w,'height':h},device_scale_factor=2,has_touch=True)
      errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:m.type=='error' and errs.append(m.text))
      if hz: await pg.add_init_script(HZ120)
      await pg.goto('file://'+os.path.abspath('dist/index.html'));await pg.wait_for_timeout(2500)
      # headless software rendering cannot reach 60; stub draw cost to measure pacing only
      await pg.evaluate("G._r=G.render;G.render=function(){}")
      hub=await rate(pg)
      await pg.evaluate("SV.school='PARRY';startMode('story',{ch:0,noTalk:1})");await pg.wait_for_timeout(800)
      play=await rate(pg)
      await pg.evaluate("SV.set.fps=0");save=await rate(pg)
      await pg.evaluate("SV.set.fps=1;G.pause()");pause=await rate(pg)
      await pg.evaluate("$('resume')?$('resume').click():G.resume&&G.resume()");await pg.wait_for_timeout(300)
      st=await pg.evaluate("G.state")
      print(name,'hz120' if hz else 'hz60','hub',hub,'play',play,'save',save,'pause',pause,'after',st)
      c=(50<=play<=64) and (24<=save<=33) and (10<=pause<=17) and (24<=hub<=33)
      await pg.evaluate("G.render=G._r;toHub();openPanel('set')");await pg.wait_for_timeout(500)
      r=await pg.evaluate("""(()=>{const bs=[...document.querySelectorAll('[data-k=fps]')].map(b=>b.getBoundingClientRect());return bs.map(r=>[r.left,r.top,r.width,r.height,r.right<=innerWidth])})()""")
      await pg.evaluate("document.querySelector('[data-k=fps]').scrollIntoView({block:'center'})");await pg.wait_for_timeout(200)
      await pg.screenshot(path=f'{OUT}/fps_set_{name}.png')
      await pg.evaluate("document.querySelector('[data-k=fps][data-v=\"0\"]').click()");await pg.wait_for_timeout(200)
      sv=await pg.evaluate("SV.set.fps+' '+document.querySelector('[data-k=fps][data-v=\"0\"]').classList.contains('on')")
      print(' set btns',r,'click',sv,'errs',errs[:3])
      c=c and len(r)==2 and all(x[4] and x[3]>=28 for x in r) and sv=='0 true' and not errs
      ok=ok and c;await pg.close()
    await b.close()
  print('PASS' if ok else 'FAIL')
asyncio.run(main())
