# Big map "you are here" (2026-12-27 hour 04). It was a 6 CSS-px red dot with no heading, lost among the 17 px job icons on phones.
# PASS = at 844x390 / 568x320 / portrait 390x844, in the car and on foot, for two headings: the pixel 16 canvas px ahead of the
# player along the heading is the arrow red, the pixel 16 px behind is not, and no page errors.
import os,json,math
from playwright.sync_api import sync_playwright
url=os.environ.get('B3D','file://'+os.path.abspath('dist/index.html'))
PD="(id)=>document.getElementById(id).dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,cancelable:true}))"
PX="""(h)=>{const t=__G.P.mode=='car'?__G.P.car:__G.P;const c=document.getElementById('mapc');const x=c.getContext('2d');const [MZ,MCX,MCZ]=__G.mapView();
const k=__G.mapS(),cx=c.width/2+(t.x-MCX)*k,cz=c.height/2+(t.z-MCZ)*k;const g=(px,pz)=>Array.from(x.getImageData(Math.round(px),Math.round(pz),1,1).data);
const fx=Math.sin(t.h),fz=Math.cos(t.h);return {c:[cx|0,cz|0],ahead:g(cx+fx*16,cz+fz*16),behind:g(cx-fx*16,cz-fz*16)}}"""
red=lambda p:p[0]>200 and p[1]<110 and p[2]<110
fail=0
with sync_playwright() as p:
  b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
  for name,w,h in [('ip',844,390),('i5',568,320),('port',390,844)]:
    ctx=b.new_context(viewport={'width':w,'height':h},device_scale_factor=1,is_mobile=True,has_touch=True)
    pg=ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto(url);pg.wait_for_timeout(9000);pg.evaluate("document.getElementById('helpX').click()");pg.wait_for_timeout(500)
    for mode in ['car','foot']:
      pg.evaluate("__G.P.mode!='car'&&__G.toggleCar()" if mode=='car' else "__G.P.mode=='car'&&__G.toggleCar()");pg.wait_for_timeout(800)
      for hd in [0.9,-2.2]:
        pg.evaluate("h=>{const t=__G.P.mode=='car'?__G.P.car:__G.P;t.h=h}",hd)
        pg.evaluate(PD,'bMap');pg.wait_for_timeout(700)
        r=pg.evaluate(PX,hd)
        pg.evaluate(PD,'mapX');pg.wait_for_timeout(300)
        ok=red(r['ahead']) and not red(r['behind']) and not errs
        fail|=not ok
        print(name,mode,hd,'OK' if ok else 'FAIL',json.dumps(r),errs[:1],flush=True)
    ctx.close()
  b.close()
print('RESULT','FAIL' if fail else 'PASS')
