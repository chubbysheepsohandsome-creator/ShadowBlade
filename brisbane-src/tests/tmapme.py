# Big-map 📍 "back to me" button (2027-01-02 hour 04; first written 2027-01-01 04:20, lost to a rebase conflict).
# After dragging the big map far away the only way back was to close and reopen 🗺 (which also reset the zoom).
# Checks at 844x390 / 667x375 / 568x320 / 375x667, spawn and the west edge (-2300,150):
#  open -> drag twice -> 📍 : arrow back on its open spot (< 3 canvas px), zoom unchanged;
#  ＋＋ -> drag -> 📍 : arrow on canvas, zoom unchanged;
#  📍 inside the viewport, >= 30 px, no overlap with the other map header buttons, and the canvas is as tall as with 📍 hidden
#  (the extra button must not wrap the header to a second row).
import os,json
from playwright.sync_api import sync_playwright
url=os.environ.get('B3D','file://'+os.path.abspath('dist/index.html'))
AR="""(()=>{const c=document.getElementById('mapc'),W=c.width,H=c.height;const [mz,cx,cz]=__G.mapView(),S=__G.mapS(),t=__G.P.mode==='car'?__G.P.car:__G.P;
return {mz:+mz.toFixed(3),ax:Math.round(W/2+(t.x-cx)*S),ay:Math.round(H/2+(t.z-cz)*S),W,H,ch:c.clientHeight}})()"""
LAY="""(()=>{const m=document.getElementById('mapMe');if(!m)return {none:1};const r=m.getBoundingClientRect(),o=[];
for(const b of document.querySelectorAll('#map .mrow button')){if(b===m)continue;const q=b.getBoundingClientRect();if(q.width&&r.left<q.right-1&&r.right>q.left+1&&r.top<q.bottom-1&&r.bottom>q.top+1)o.push(b.id)}
return {w:Math.round(r.width),h:Math.round(r.height),inV:r.left>=0&&r.top>=0&&r.right<=innerWidth&&r.bottom<=innerHeight,ov:o}})()"""
fail=0
with sync_playwright() as p:
  b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
  for name,w,h in [('ip',844,390),('se',667,375),('s5',568,320),('port',375,667)]:
    ctx=b.new_context(viewport={'width':w,'height':h},device_scale_factor=1,is_mobile=True,has_touch=True)
    pg=ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto(url);pg.wait_for_timeout(11000)
    pg.evaluate("document.getElementById('helpX').click()");pg.wait_for_timeout(800)
    down=lambda i:pg.evaluate(f"document.getElementById('{i}').dispatchEvent(new PointerEvent('pointerdown',{{bubbles:true}}))")
    def drag(dx,dy):
      bb=pg.locator('#mapc').bounding_box();x0=bb['x']+bb['width']/2;y0=bb['y']+bb['height']/2
      pg.mouse.move(x0,y0);pg.mouse.down()
      for k in range(1,9): pg.mouse.move(x0+dx*k/8,y0+dy*k/8);pg.wait_for_timeout(30)
      pg.mouse.up();pg.wait_for_timeout(250)
    for spot in [None,(-2300,150)]:
      if spot: pg.evaluate(f"(()=>{{const c=__G.P.car;c.x={spot[0]};c.z={spot[1]}}})()")
      down('bMap');pg.wait_for_timeout(900)
      lay=pg.evaluate(LAY)
      if lay.get('none'): print(name,spot,'BAD no #mapMe');fail=1;pg.evaluate("document.getElementById('mapX').click()");continue
      a=pg.evaluate(AR)
      pg.evaluate("document.getElementById('mapMe').style.display='none'");pg.wait_for_timeout(100)
      chHidden=pg.evaluate("document.getElementById('mapc').clientHeight")
      pg.evaluate("document.getElementById('mapMe').style.display=''");pg.wait_for_timeout(100)
      drag(140,60);drag(120,-90);d=pg.evaluate(AR)
      if spot is None: pg.screenshot(path=f'/tmp/mapme_{name}_drag.png')
      pg.evaluate("document.getElementById('mapMe').click()");pg.wait_for_timeout(300);m=pg.evaluate(AR)
      if spot is None: pg.screenshot(path=f'/tmp/mapme_{name}_me.png')
      for _ in range(2): pg.evaluate("document.getElementById('mapZi').click()");pg.wait_for_timeout(150)
      z=pg.evaluate(AR);drag(-160,80)
      pg.evaluate("document.getElementById('mapMe').click()");pg.wait_for_timeout(300);m2=pg.evaluate(AR)
      moved=max(abs(d['ax']-a['ax']),abs(d['ay']-a['ay']));back=max(abs(m['ax']-a['ax']),abs(m['ay']-a['ay']))
      on2=0<m2['ax']<m2['W'] and 0<m2['ay']<m2['H']
      ok=moved>40 and back<3 and m['mz']==a['mz'] and on2 and m2['mz']==z['mz'] and lay['inV'] and not lay['ov'] and min(lay['w'],lay['h'])>=30 and a['ch']==chHidden
      print(name,spot,'ok' if ok else 'BAD',json.dumps({'lay':lay,'open':a,'drag':d,'me':m,'zoom':z,'me2':m2,'moved':moved,'back':back,'chHidden':chHidden}),errs[:2]);fail|=(not ok) or bool(errs)
      pg.evaluate("document.getElementById('mapX').click()");pg.wait_for_timeout(300)
    ctx.close()
  b.close()
print('RESULT','FAIL' if fail else 'PASS')
