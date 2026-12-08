# HUD DOM writes (2026-12-09, v72): the HUD must only touch the DOM when a value changes (battery on phones), and still work.
# Checks, at 844x390 phone: (1) mutations per rendered frame while driving / standing next to a job and a property stay low;
# (2) speed readout follows the car; (3) wanted stars light up; (4) job box shows the right job and its button starts it;
# (5) property box shows, 买下 buys it (money drops, text switches to 你的房产); (6) no page errors.
# Usage: B3D=http://localhost:8766/index.html python3 tests/thud.py
import os,json
from playwright.sync_api import sync_playwright
url=os.environ.get('B3D','file://'+os.path.abspath('dist/index.html'))
# elements whose value does not change while we just drive / stand still; before v72 each was rewritten every HUD tick or every frame
QUIET=['job','propBox','bGun','bFire','flash','mtext','ctlCar','steerBtns','bEnter','mQuit','cash','stars','dmg']
OBS="""(()=>{window.__MC={};window.__MT=0;window.__FR=0;const f=()=>{__FR++;requestAnimationFrame(f)};requestAnimationFrame(f);
new MutationObserver(l=>{for(const m of l){let k=m.target.nodeType==1?m.target:m.target.parentElement;while(k&&!k.id)k=k.parentElement;const id=(k?k.id:'?');__MC[id]=(__MC[id]||0)+1;__MT++}}).observe(document.body,{subtree:true,childList:true,attributes:true,characterData:true})})()"""
TP="""(([x,z])=>{const c=__G.P.car;c.x=x;c.z=z;c.vx=c.vz=0;c.speed=0;c.place&&c.place()})"""
bad=[]
with sync_playwright() as p:
  b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
  ctx=b.new_context(viewport={'width':844,'height':390},device_scale_factor=1,is_mobile=True,has_touch=True)
  pg=ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
  pg.goto(url);pg.wait_for_timeout(11000)
  pg.evaluate("document.getElementById('helpX').click();__G.setRain(false);__G.setTime(11)");pg.wait_for_timeout(800)
  pg.evaluate(OBS)
  def rate(name,ms=6000):
    pg.evaluate("__MT=0;__MC={};__FR=0");pg.wait_for_timeout(ms)
    r=pg.evaluate("[__MT,__FR,__MC]");mpf=r[0]/max(1,r[1])
    print(name,'frames',r[1],'mut',r[0],'per frame %.2f'%mpf,sorted(r[2].items(),key=lambda x:-x[1])[:6])
    noisy={k:v for k,v in r[2].items() if k in QUIET and v>2}
    if noisy: bad.append(f'{name}: quiet HUD elements rewritten {noisy}')
  # (1)+(2) driving
  pg.evaluate("window.dispatchEvent(new KeyboardEvent('keydown',{key:'w',code:'KeyW'}))")
  rate('drive')
  s=pg.evaluate("[Math.round(Math.abs(__G.P.car.speed)*3.6),parseInt(document.getElementById('spd').textContent)]")
  pg.evaluate("window.dispatchEvent(new KeyboardEvent('keyup',{key:'w',code:'KeyW'}))")
  print('speed car/hud',s)
  if not (s[0]>5 and abs(s[0]-s[1])<=12): bad.append(f'speed readout {s}')
  # (3) stars
  pg.evaluate("__G.addHeat(60)");pg.wait_for_timeout(1500)
  n=pg.evaluate("document.querySelectorAll('#stars i.on').length");print('stars on',n)
  if n<1: bad.append('stars not lit')
  pg.evaluate("(()=>{try{__G.addHeat(-999)}catch(e){}})()");pg.wait_for_timeout(1500)
  # (4) job box
  j=pg.evaluate("(()=>{const j=__G.JOBS.find(j=>j.id==='taxi');return [j.x,j.z,j.n]})()")
  pg.evaluate(TP+"(%s)"%json.dumps(j[:2]));pg.wait_for_timeout(1500)
  rate('at job',4000)
  jt=pg.evaluate("(()=>{const e=document.getElementById('job');return [e.classList.contains('hide'),e.textContent]})()");print('job box',jt)
  if jt[0] or j[2] not in jt[1]: bad.append(f'job box {jt}')
  pg.evaluate("document.getElementById('jGo').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}))");pg.wait_for_timeout(1500)
  m=pg.evaluate("__G.mission&&__G.mission.id");print('mission',m)
  if m!='taxi': bad.append(f'job button did not start taxi ({m})')
  pg.evaluate("document.getElementById('mQuit').click()");pg.wait_for_timeout(1200)
  # (5) property box
  if not pg.evaluate("!!__G.PROPS"): bad.append('no __G.PROPS (pre-v72 build)'); b.close(); print('bad',bad); print('RESULT FAIL'); raise SystemExit
  pr=pg.evaluate("(()=>{const p=__G.PROPS.find(p=>!__G.SV.props.includes(p.i));__G.SV.money=p.price+5000;return [p.x,p.z,p.n,p.price]})()")
  pg.evaluate(TP+"(%s)"%json.dumps(pr[:2]));pg.wait_for_timeout(1500)
  rate('at property',4000)
  pt=pg.evaluate("(()=>{const e=document.getElementById('propBox');return [e.classList.contains('hide'),e.textContent,!!document.getElementById('pBuy')]})()");print('prop box',pt)
  if pt[0] or pr[2] not in pt[1] or not pt[2]: bad.append(f'prop box {pt}')
  m0=pg.evaluate("__G.SV.money")
  pg.evaluate("document.getElementById('pBuy').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}))");pg.wait_for_timeout(1500)
  pt2=pg.evaluate("[document.getElementById('propBox').textContent,!!document.getElementById('pBuy'),__G.SV.money]");print('after buy',pt2)
  if '你的房产' not in pt2[0] or pt2[1] or m0-pt2[2]<pr[3]: bad.append(f'buy failed {pt2}')
  pg.screenshot(path='/tmp/claude-0/s/hud_prop.png')
  pg.evaluate(TP+"(%s)"%json.dumps([pr[0]+60,pr[1]]));pg.wait_for_timeout(1500)
  if not pg.evaluate("document.getElementById('propBox').classList.contains('hide')"): bad.append('prop box did not hide')
  if errs: bad.append('pageerror '+errs[0][:120])
  b.close()
print('bad',bad)
print('RESULT','FAIL' if bad else 'PASS')
