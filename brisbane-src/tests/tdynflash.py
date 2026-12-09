# Dynamic resolution must change the pixel ratio BEFORE renderer.render in the same frame.
# setPixelRatio resizes (and so clears) the canvas; done after render, that frame is presented fully black (black flash on slow phones).
import asyncio,os
from playwright.async_api import async_playwright
U=os.environ.get('B3D','file://'+os.path.abspath('dist/index.html'))
HOOK="""(()=>{const r=__G.renderer;window.__seq=[];const R=r.render.bind(r),S=r.setPixelRatio.bind(r);r.render=(...a)=>{__seq.push('R');return R(...a)};r.setPixelRatio=(v)=>{__seq.push('P');return S(v)};
 const tick=()=>{__seq.push('|');requestAnimationFrame(tick)};requestAnimationFrame(tick);return r.getPixelRatio()})()"""
FORCE="(()=>{const d=__G.dynRes;d.fps=1;d.lowT=10;d.cap=__G.SV.set.fps||30;return d.pr})()"
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    ok=True
    for vp in [{'width':844,'height':390},{'width':667,'height':375}]:
      pg=await b.new_page(viewport=vp,has_touch=True,device_scale_factor=2)
      errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
      await pg.goto(U);await pg.wait_for_timeout(14000)
      await pg.evaluate("document.getElementById('helpX').click()")
      pr0=await pg.evaluate(HOOK)
      steps=0;bad=0
      for k in range(4):
        await pg.evaluate(FORCE);await pg.wait_for_timeout(1500)
      seq=''.join(await pg.evaluate("__seq"))
      pr1=await pg.evaluate("__G.renderer.getPixelRatio()")
      for seg in seq.split('|'):
        if 'P' in seg:
          steps+=1
          if seg.rfind('P')>seg.rfind('R'): bad+=1
      res= steps>0 and bad==0 and not errs
      ok=ok and res
      print(vp['width'],'pr',pr0,'->',pr1,'steps',steps,'after-render',bad,'errs',errs[:2],'PASS' if res else 'FAIL')
      await pg.close()
    print('RESULT','PASS' if ok else 'FAIL');await b.close()
asyncio.run(main())
