# Haptics check: navigator.vibrate is stubbed to record calls. Damage buzzes when 震动反馈 is on, stays silent
# when it is off, WASTED buzzes a pattern, and the menu shows the toggle only when vibrate exists.
import os,json
from playwright.sync_api import sync_playwright
url=os.environ.get('B3D','file://'+os.path.abspath('dist/index.html'))
STUB="window.__vib=[];navigator.vibrate=function(p){window.__vib.push(p);return true}"
fail=0
with sync_playwright() as p:
  b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
  for stub in (1,0):
    ctx=b.new_context(viewport={'width':667,'height':375},device_scale_factor=1,is_mobile=True,has_touch=True)
    if stub: ctx.add_init_script(STUB)
    else: ctx.add_init_script("delete Navigator.prototype.vibrate")
    pg=ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto(url);pg.wait_for_timeout(12000)
    pg.evaluate("document.getElementById('helpX').click()");pg.wait_for_timeout(800)
    pg.evaluate("document.getElementById('bMenu').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}))");pg.wait_for_timeout(600)
    has=pg.evaluate("!!document.querySelector('#panel [data-k=vib]')")
    pg.evaluate("document.getElementById('gX').click()")
    if stub:
      pg.evaluate("__G.hurt(5)"); a=pg.evaluate("__vib.slice()")
      pg.wait_for_timeout(300); pg.evaluate("__G.SV.set.vib=0; __G.hurt(5)"); bb=pg.evaluate("__vib.length")
      pg.evaluate("__G.SV.set.vib=1"); pg.wait_for_timeout(300); pg.evaluate("__G.hurt(500)"); c=pg.evaluate("__vib.slice()")
      ok=has and len(a)==1 and a[0]==25 and bb==1 and any(isinstance(x,list) for x in c) and not errs
      print('stub',json.dumps({'menu':has,'hurt':a,'offLen':bb,'all':c}),errs[:2])
    else:
      pg.evaluate("__G.hurt(5)")
      ok=(not has) and not errs
      print('novib',json.dumps({'menu':has}),errs[:2])
    fail|=not ok; ctx.close()
  b.close()
print('RESULT','FAIL' if fail else 'PASS')
