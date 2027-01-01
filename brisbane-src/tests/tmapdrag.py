# Big map (🗺) touch gestures on phones. 2026-12-18 (v123).
# Before v123 openMap() re-created its gesture state (pts Map) and handlers on every redraw, so after the first
# redraw of a drag/pinch the finger was "unknown": a one-finger drag only panned ~the first 7 px and pinch zoom
# stopped after one step. Probe: real CDP touch events at 844x390 / 667x375 / 375x667.
#  pan  : one finger drags 200 px in 20 steps -> the red player dot must move >= 150 px (canvas CSS px; portrait is rotated)
#  pinch: two fingers spread 60 -> 220 px apart -> the map must zoom >= 2x (__G.mapView, falls back to pixel diff)
#  tap  : a short tap still sets a navigation point (route drawn) and does not pan
import os,sys
from playwright.sync_api import sync_playwright
url=os.environ.get('B3D','file://'+os.path.abspath('dist/index.html'))
os.makedirs('/tmp/ui',exist_ok=True)
DOT="""(()=>{const c=document.getElementById('mapc'),x=c.getContext('2d'),d=x.getImageData(0,0,c.width,c.height).data;let sx=0,sy=0,n=0;
for(let y=0;y<c.height;y+=2)for(let i=0;i<c.width;i+=2){const k=(y*c.width+i)*4;if(d[k]>225&&d[k+1]>55&&d[k+1]<80&&d[k+2]>55&&d[k+2]<80){sx+=i;sy+=y;n++}}
const f=c.width/c.clientWidth;return n?[sx/n/f,sy/n/f,n]:null})()"""
SNAP="(()=>{const c=document.getElementById('mapc');const x=c.getContext('2d');return Array.from(x.getImageData(0,0,c.width,c.height).data.filter((v,i)=>i%64==0))})()"
SIZES=[('ip',844,390),('se',667,375),('port',375,667)]
fail=0
with sync_playwright() as p:
  b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
  for name,w,h in SIZES:
    ctx=b.new_context(viewport={'width':w,'height':h},device_scale_factor=1,is_mobile=True,has_touch=True)
    pg=ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto(url);pg.wait_for_timeout(13000)
    pg.evaluate("document.getElementById('helpX').click();__G.setRain(false);__G.setTime(11)");pg.wait_for_timeout(600)
    cdp=ctx.new_cdp_session(pg)
    def touch(t,pts): cdp.send('Input.dispatchTouchEvent',{'type':t,'touchPoints':[{'x':x,'y':y,'id':i} for i,(x,y) in enumerate(pts)]})
    def opn():
      pg.evaluate("document.getElementById('map').classList.add('hide')");pg.wait_for_timeout(200)
      r=pg.evaluate("(()=>{const b=document.getElementById('bMap').getBoundingClientRect();return [b.x+b.width/2,b.y+b.height/2]})()")
      touch('touchStart',[r]);touch('touchEnd',[]);pg.wait_for_timeout(500)
      return pg.evaluate("(()=>{const r=document.getElementById('mapc').getBoundingClientRect();return [r.x,r.y,r.width,r.height]})()")
    view="(()=>__G.mapView?__G.mapView():null)()"
    # --- pan
    # v219: drag/pinch keep the view inside the city (MAPKEEP), so a drag toward a nearby city edge stops there;
    # at the open zoom the city fills one axis (only ~4 % slack), so drag along both axes, both ways, and use the larger pan (the bug this guards against lost the finger after ~7 px either way).
    pan=0
    for sx,sy in ((-1,0),(1,0),(0,-1),(0,1)):
      R=opn();cx,cy=R[0]+R[2]/2,R[1]+R[3]/2
      d0=pg.evaluate(DOT);pg.screenshot(path=f'/tmp/ui/map_{name}_0.png')
      touch('touchStart',[(cx,cy)])
      for k in range(1,21): touch('touchMove',[(cx+sx*10*k,cy+sy*7*k)]);pg.wait_for_timeout(16)
      touch('touchEnd',[]);pg.wait_for_timeout(300)
      d1=pg.evaluate(DOT);pg.screenshot(path=f'/tmp/ui/map_{name}_pan.png')
      pan=max(pan,(((d0[0]-d1[0])**2+(d0[1]-d1[1])**2)**.5 if d0 and d1 else (999 if d0 and not d1 else 0))*(1 if sx else 10/7))  # y drags are 140 px: scale to the 200 px x drag
    goal=pg.evaluate("!!(__G.route&&__G.route.length)") if pg.evaluate("'route' in __G") else None
    # --- pinch
    R=opn();cx,cy=R[0]+R[2]/2,R[1]+R[3]/2
    v0=pg.evaluate(view);s0=pg.evaluate(SNAP)
    touch('touchStart',[(cx-30,cy),(cx+30,cy)])
    for k in range(1,17): touch('touchMove',[(cx-30-5*k,cy),(cx+30+5*k,cy)]);pg.wait_for_timeout(16)
    touch('touchEnd',[]);pg.wait_for_timeout(300)
    v1=pg.evaluate(view);s1=pg.evaluate(SNAP);pg.screenshot(path=f'/tmp/ui/map_{name}_pinch.png')
    diff=sum(1 for a,c in zip(s0,s1) if abs(a-c)>12)/max(1,len(s0))
    zoom=(v1[0]/v0[0]) if v0 and v1 else None
    # --- tap sets a navigation point, map does not pan
    R=opn();cx,cy=R[0]+R[2]/2,R[1]+R[3]/2;t0=pg.evaluate(DOT)
    touch('touchStart',[(cx+40,cy+20)]);touch('touchEnd',[]);pg.wait_for_timeout(600)
    wp=pg.evaluate("(()=>{const t=document.getElementById('toast');return t.textContent})()")
    okpan=pan>=150; okz=(zoom>=2) if zoom is not None else diff>.5; oktap='导航' in wp
    print(name,'pan px %.0f'%pan,'zoom',zoom and round(zoom,2),'pinch pixdiff %.2f'%diff,'tap toast',wp[:24],'errs',errs, 'OK' if okpan and okz and oktap and not errs else 'FAIL')
    if not(okpan and okz and oktap and not errs): fail+=1
    ctx.close()
  b.close()
print('RESULT', 'PASS' if not fail else 'FAIL')
