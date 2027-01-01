# Big map drag / pinch stay inside the city (2027-01-02 hour 05, open item from v218).
# Before: a drag could pan the view up to the city edge as centre, so half the canvas showed the dark #1d2618 fill.
# Checks at 844x390 / 667x375 / 375x667: open 🗺 at spawn, drag 900 px (old: 667x375 only) in each of 4 directions (mouse = pointer events),
# measure the fraction of canvas pixels that are exactly the outside fill. ?mapkeep=0 (old) must show dark area on
# at least one drag; default must stay < 1 % on every drag, and the arrow/zoom/tap-to-navigate still work (tmapdrag/tmapme).
import os,sys
from playwright.sync_api import sync_playwright
url=os.environ.get('B3D','file://'+os.path.abspath('dist/index.html'))
DARK="""(()=>{const c=document.getElementById('mapc'),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let n=0,t=0;
for(let i=0;i<d.length;i+=4*7){t++;if(d[i]===29&&d[i+1]===38&&d[i+2]===24)n++}return n/t})()"""
fail=0;res={}
with sync_playwright() as p:
  b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
  for q in ['?mapkeep=0','']:
    for name,w,h in ([('se',667,375)] if q else [('ip',844,390),('se',667,375),('port',375,667)]):
      ctx=b.new_context(viewport={'width':w,'height':h},device_scale_factor=1,is_mobile=True,has_touch=True)
      pg=ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
      pg.goto(url+q);pg.wait_for_timeout(11000)
      pg.evaluate("document.getElementById('helpX').click()");pg.wait_for_timeout(600)
      out=[]
      for dx,dy in [(900,0),(-900,0),(0,900),(0,-900)]:
        pg.evaluate("document.getElementById('map').classList.add('hide')")
        pg.evaluate("document.getElementById('bMap').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}))");pg.wait_for_timeout(700)
        bb=pg.locator('#mapc').bounding_box();x0=bb['x']+bb['width']/2;y0=bb['y']+bb['height']/2
        pg.mouse.move(x0,y0);pg.mouse.down()
        for k in range(1,6): pg.mouse.move(x0+dx*k/5,y0+dy*k/5)
        pg.mouse.up();pg.wait_for_timeout(150)
        pg.wait_for_timeout(300);out.append(round(pg.evaluate(DARK),3))
        if name=='se': pg.screenshot(path=f'/tmp/mapkeep_{"old" if q else "new"}_{dx}_{dy}.png')
      res[(q,name)]=out;print(q or 'default',name,out,errs[:2]);fail|=bool(errs)
      ctx.close()
  b.close()
old=max(max(v) for k,v in res.items() if k[0]);new=max(max(v) for k,v in res.items() if not k[0])
print('old max dark %.3f new max dark %.3f'%(old,new))
print('RESULT','PASS' if not fail and old>.05 and new<.01 else 'FAIL')
