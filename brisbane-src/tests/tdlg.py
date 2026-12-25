# Story / pedestrian dialog (#dlg) on phones (2026-12-26 hour 04). On short screens it used to sit at the bottom centre over
# the handbrake / horn / gun buttons and the top 🗺/⏸ row (i5 568x320 also the HUD, HP bar and minimap) and swallowed their taps.
# Opens a real 2-line dialog via story.G.dialog (the GAPI path the story missions use), in the car and on foot, at 8 sizes:
# PASS = dialog fully on screen and overlapping no visible control or HUD box (allowed: district banner, objective pill,
# quit button, toast, and the invisible on-foot stick touch zone), and two taps close it and call done.
import os,json
from playwright.sync_api import sync_playwright
url=os.environ.get('B3D','file://'+os.path.abspath('dist/index.html'))
IDS=['hud','mini','topBtns','spdBox','bL','bR','bGas','bBrake','bHand','bHorn','bEnter','bFire','bGun','hpBar','job','propBox','sbase']
OV="""(ids)=>{const d=document.getElementById('dlg');const a=d.getBoundingClientRect();const r={dlg:[a.left|0,a.top|0,a.right|0,a.bottom|0],hit:[]};
for(const id of ids){const e=document.getElementById(id);if(!e)continue;const cs=getComputedStyle(e);if(cs.display=='none'||cs.visibility=='hidden'||+cs.opacity<.05)continue;const b=e.getBoundingClientRect();if(b.width<2||b.height<2)continue;
const ox=Math.min(a.right,b.right)-Math.max(a.left,b.left),oy=Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top);if(ox>2&&oy>2)r.hit.push(id+':'+(ox|0)+'x'+(oy|0))}
if(a.left<-1||a.right>innerWidth+1||a.top<-1||a.bottom>innerHeight+1)r.hit.push('offscreen');return r}"""
OPEN="""()=>{window.__dlgDone=0;__G.story.G.dialog([['老王','嘿，你就是新来的司机吧？我这儿有批货要在二十分钟内送到南岸公园，路上可能会有警察盯着，你得小心一点。'],['你','没问题，交给我。']],()=>{window.__dlgDone=1})}"""
TAP="document.getElementById('dlg').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,cancelable:true}))"
fail=0
with sync_playwright() as p:
  b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
  for name,w,h in [('i5',568,320),('se',667,375),('ip',844,390),('and',740,300),('pm',932,430),('port',375,667),('p320',320,568),('tab',1024,768)]:
    ctx=b.new_context(viewport={'width':w,'height':h},device_scale_factor=1,is_mobile=True,has_touch=True)
    pg=ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto(url);pg.wait_for_timeout(9000)
    pg.evaluate("document.getElementById('helpX').click()");pg.wait_for_timeout(600)
    for mode in ['car','foot']:
      pg.evaluate("__G.P.mode=='car'&&__G.toggleCar()" if mode=='foot' else "__G.P.mode!='car'&&__G.toggleCar()");pg.wait_for_timeout(1200)
      pg.evaluate(OPEN);pg.wait_for_timeout(500)
      r=pg.evaluate(OV,IDS)
      if os.environ.get('SHOT'): pg.screenshot(path=f"{os.environ['SHOT']}/tdlg_{name}_{mode}.png")
      pg.evaluate(TAP);pg.wait_for_timeout(150);pg.evaluate(TAP);pg.wait_for_timeout(300)
      closed=pg.evaluate("[document.getElementById('dlg').classList.contains('hide'),window.__dlgDone]")
      ok=not r['hit'] and closed==[True,1] and not errs
      fail|=not ok
      print(name,mode,'OK' if ok else 'FAIL',json.dumps(r),closed,errs[:1],flush=True)
    ctx.close()
  b.close()
print('RESULT','FAIL' if fail else 'PASS')
