# Shop/story panels on phones (2026-12-12 hour 04): the 关闭 header must stay on screen when the list is scrolled
# (sticky .ph), and every panel must open scrolled to the top (no leftover scroll from the last panel).
import os
from playwright.sync_api import sync_playwright
url=os.environ.get('B3D','file://'+os.path.abspath('dist/index.html'))
IN="(()=>{const r=document.getElementById('gX').getBoundingClientRect();const x=r.left+r.width/2,y=r.top+r.height/2;return x>0&&y>0&&x<innerWidth&&y<innerHeight&&document.elementFromPoint(x,y)===document.getElementById('gX')})()"
fail=0
with sync_playwright() as p:
  b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
  for name,w,h in [('i5',568,320),('and',740,300),('se',667,375),('port',375,667)]:
    ctx=b.new_context(viewport={'width':w,'height':h},device_scale_factor=1,is_mobile=True,has_touch=True)
    pg=ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto(url);pg.wait_for_timeout(10000)
    pg.evaluate("document.getElementById('helpX').click()");pg.wait_for_timeout(600)
    bad=[]
    for f in ['openGarage','openStory','openGunShop','openMenu']:
      if f=='openMenu': pg.evaluate("document.getElementById('bMenu').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}))")
      else: pg.evaluate(f"__G.{f}()")
      pg.wait_for_timeout(400)
      if pg.evaluate("document.getElementById('panel').scrollTop")>0: bad.append(f+':opened scrolled')
      if not pg.evaluate(IN): bad.append(f+':close hidden at top')
      pg.evaluate("document.getElementById('panel').scrollTop=9999");pg.wait_for_timeout(300)
      if not pg.evaluate(IN): bad.append(f+':close hidden after scroll')
      pg.evaluate("document.getElementById('gX').click()");pg.wait_for_timeout(300)
    ok=not bad and not errs;fail|=not ok
    print(name,'OK' if ok else 'FAIL',bad,errs[:2]);ctx.close()
  b.close()
print('RESULT','FAIL' if fail else 'PASS')
