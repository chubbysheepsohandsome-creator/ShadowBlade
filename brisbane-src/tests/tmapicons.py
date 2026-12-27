# Big map icons (2026-12-28 hour 04). The big map showed no properties / spray shops / police / chase target (only the minimap did).
# PASS = at 844x390 / 568x320 / portrait 390x844, after raising wanted to 2 and waiting for police: the canvas pixel at a property
# is the property ring teal; at a police car moved 260 m away the upper half is blue (property/cop markers under the player arrow are skipped); screenshot per size; no page errors.
import os,json
from playwright.sync_api import sync_playwright
url=os.environ.get('B3D','file://'+os.path.abspath('dist/index.html'))
OUT=os.environ.get('OUT','/tmp/tmapicons');os.makedirs(OUT,exist_ok=True)
PD="(id)=>document.getElementById(id).dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,cancelable:true}))"
PX="""()=>{const c=document.getElementById('mapc');const x=c.getContext('2d');const [MZ,MCX,MCZ]=__G.mapView();const k=__G.mapS();
const t0=__G.P.mode=='car'?__G.P.car:__G.P;const T=(o,dx,dy,m=60)=>{if(Math.hypot(o.x-t0.x,o.z-t0.z)*k<m)return null;const px=c.width/2+(o.x-MCX)*k,pz=c.height/2+(o.z-MCZ)*k;if(px<20||pz<20||px>c.width-20||pz>c.height-20)return null;
 return Array.from(x.getImageData(Math.round(px+dx),Math.round(pz+dy),1,1).data)};
return {props:__G.PROPS.map(p=>T(p,-19,0)),cops:__G.police.map(v=>T(v,0,-6,40)),n:__G.police.length,k,cv:__G.police.map(v=>[v.x|0,v.z|0]),t:[t0.x|0,t0.z|0],mv:[MZ,MCX|0,MCZ|0]}}"""
near=lambda p,c,t=60:p is not None and all(abs(p[i]-c[i])<t for i in range(3))
fail=0
with sync_playwright() as p:
  b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
  for name,w,h in [('ip',844,390),('i5',568,320),('port',390,844)]:
    ctx=b.new_context(viewport={'width':w,'height':h},device_scale_factor=1,is_mobile=True,has_touch=True)
    pg=ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto(url);pg.wait_for_timeout(9000);pg.evaluate("document.getElementById('helpX').click()");pg.wait_for_timeout(500)
    pg.evaluate("__G.addHeat(2.2)")
    for i in range(40):
      pg.wait_for_timeout(500)
      if pg.evaluate("__G.police.length"): break
      if i%10==9: pg.evaluate("__G.addHeat(1)")  # spawn can miss under load; raise heat again
    # park the first cop 260 m east of the player so its marker is clear of the player arrow
    pg.evaluate("()=>{const t=__G.P.mode=='car'?__G.P.car:__G.P;const v=__G.police[0];if(v){v.x=t.x+260;v.z=t.z+40}document.getElementById('bMap').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,cancelable:true}))}");pg.wait_for_timeout(700)
    rc=pg.evaluate(PX);pg.screenshot(path=f'{OUT}/{name}_cop.png')
    # zoom out so the properties are in view
    pg.evaluate("()=>{for(let i=0;i<3;i++)document.getElementById('mapZo').click()}");pg.wait_for_timeout(400)
    r=pg.evaluate(PX)
    pg.screenshot(path=f'{OUT}/{name}.png')
    pg.evaluate(PD,'mapX');pg.wait_for_timeout(300)
    pv=[q for q in r['props'] if q is not None]
    okp=len(pv)>0 and all(near(q,(14,116,144)) or near(q,(34,211,238)) for q in pv)
    cv=[q for q in rc['cops'] if q is not None]
    okc=len(cv)>0 and any(near(q,(59,130,246),70) or near(q,(239,68,68),70) for q in cv)
    ok=okp and okc and not errs
    fail|=not ok
    print(name,'OK' if ok else 'FAIL','props',okp,'cops',okc,json.dumps(r)[:200],json.dumps(rc)[:200],errs[:1],flush=True)
    ctx.close()
  b.close()
print('RESULT','FAIL' if fail else 'PASS')
