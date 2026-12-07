# Pause menu on phones (2026-12-08): every menu button and the stats lines must be on screen without scrolling,
# and buttons stay >= 44 px tall (layout px, so it also works when the app is rotated for portrait).
# Usage: B3D=http://localhost:8766/index.html python3 tests/tmenu.py [shotTag]
import os,sys,json
from playwright.sync_api import sync_playwright
url=os.environ.get('B3D','file://'+os.path.abspath('dist/index.html'))
tag=sys.argv[1] if len(sys.argv)>1 else ''
CHK="""(()=>{const o=document.getElementById('panel');const r=[];const bad=[];
const els=[...o.querySelectorAll('.menu button, .ph button, .stats')];
for(const e of els){const b=e.getBoundingClientRect();
 if(b.left<-1||b.top<-1||b.right>innerWidth+1||b.bottom>innerHeight+1)bad.push('off:'+e.textContent.slice(0,6));
 if(e.tagName=='BUTTON'&&e.offsetHeight<44&&e.closest('.menu'))bad.push('small:'+e.textContent.slice(0,6)+':'+e.offsetHeight)}
if(o.scrollHeight>o.clientHeight+1)bad.push('scroll:'+o.scrollHeight+'>'+o.clientHeight);
return {n:els.length,bad}})()"""
fail=0
with sync_playwright() as p:
  b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
  for name,w,h in [('se',667,375),('ip',844,390),('port',375,667),('i5',568,320),('and',740,300),('p320',320,568),('pm',932,430)]:
    ctx=b.new_context(viewport={'width':w,'height':h},device_scale_factor=1,is_mobile=True,has_touch=True)
    pg=ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto(url);pg.wait_for_timeout(9000)
    pg.evaluate("document.getElementById('helpX').click()");pg.wait_for_timeout(800)
    pg.evaluate("document.getElementById('bMenu').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}))");pg.wait_for_timeout(800)
    r=pg.evaluate(CHK)
    if tag: pg.screenshot(path=f'/tmp/claude-0/s/menu_{tag}_{name}.png')
    ok=not r['bad'] and r['n']>=9 and not errs
    fail|=not ok
    print(name,'OK' if ok else 'FAIL',json.dumps(r),errs[:2])
    ctx.close()
  b.close()
print('RESULT','FAIL' if fail else 'PASS')
