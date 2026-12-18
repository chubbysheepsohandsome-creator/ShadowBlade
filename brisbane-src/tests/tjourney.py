# 巡游 (scenic drives) panel on phones (2026-12-19 hour 04). Opened from the big map's 「巡游」 button.
# Checks per size: 返回 tappable at the top and after scrolling the list to the bottom, every route button can be
# scrolled into view and is the element under its centre, the map header buttons (巡游 ＋ － 清除导航 关闭) are all
# on screen and tappable, and no page errors. Shots in /tmp/ui/journey_<size>.png.
import os
from playwright.sync_api import sync_playwright
url=os.environ.get('B3D','file://'+os.path.abspath('dist/index.html'))
os.makedirs('/tmp/ui',exist_ok=True)
HIT="""(id=>{const e=typeof id=='string'?document.getElementById(id):id;const r=e.getBoundingClientRect();if(!r.width)return false;
const x=r.left+r.width/2,y=r.top+r.height/2;if(x<0||y<0||x>innerWidth||y>innerHeight)return false;const h=document.elementFromPoint(x,y);return !!h&&(h===e||e.contains(h))})"""
SIZES=[('i5',568,320),('and',740,300),('se',667,375),('ip',844,390),('port',375,667),('p320',320,568)]
fail=0
with sync_playwright() as p:
  b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
  for name,w,h in SIZES:
    ctx=b.new_context(viewport={'width':w,'height':h},device_scale_factor=1,is_mobile=True,has_touch=True)
    pg=ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto(url);pg.wait_for_timeout(11000)
    pg.evaluate("document.getElementById('helpX').click()");pg.wait_for_timeout(500)
    pg.evaluate("document.getElementById('bMap').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}))");pg.wait_for_timeout(700)
    bad=[]
    for id in ['tourBtn','mapZi','mapZo','mapClr','mapX']:
      if not pg.evaluate(HIT+f"('{id}')"): bad.append('map:'+id)
    pg.evaluate("document.getElementById('tourBtn').click()");pg.wait_for_timeout(500)
    pg.screenshot(path=f'/tmp/ui/journey_{name}.png')
    if not pg.evaluate(HIT+"('tripExit')"): bad.append('exit@top')
    n=pg.evaluate("document.querySelectorAll('#tripList button').length")
    for i in range(n):
      pg.evaluate(f"document.querySelectorAll('#tripList button')[{i}].scrollIntoView({{block:'center'}})");pg.wait_for_timeout(80)
      if not pg.evaluate(HIT+f"(document.querySelectorAll('#tripList button')[{i}])"): bad.append(f'route{i}')
    pg.evaluate("document.querySelector('#journey article').scrollTop=9999");pg.wait_for_timeout(200)
    pg.screenshot(path=f'/tmp/ui/journey_{name}_end.png')
    if not pg.evaluate(HIT+"('tripExit')"): bad.append('exit@bottom')
    pg.evaluate("document.getElementById('tripExit').click()");pg.wait_for_timeout(200)
    if not pg.evaluate("document.getElementById('journey').classList.contains('hide')"): bad.append('not closed')
    ok=not bad and not errs;fail|=not ok
    print(name,'OK' if ok else 'FAIL','routes',n,bad,errs[:2]);ctx.close()
  b.close()
print('RESULT','FAIL' if fail else 'PASS')
