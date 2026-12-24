# (30) Job card alone (no property box) + a 2-line toast on phones: the toast must sit clear of the job card and of every control.
# 2026-12-23: a 2-line toast at top:30% covered the job card's top edge on 844x390 (and slid across it when the property box appeared).
import os,json
from playwright.sync_api import sync_playwright
url=os.environ.get('B3D','file://'+os.path.abspath('dist/index.html'))
IDS="['hud','mini','topBtns','spdBox','bL','bR','bGas','bBrake','bHand','bHorn','bEnter','bFire','bGun','hpBar','job','propBox','mtext','sbase','toast']"
VIS="(e)=>{let p=e;while(p&&p!==document.body){const c=getComputedStyle(p);if(c.display=='none'||c.visibility=='hidden'||+c.opacity<0.05)return false;p=p.parentElement}const r=e.getBoundingClientRect();return r.width>2&&r.height>2}"
OV="(()=>{const vis="+VIS+";const R=[];for(const i of "+IDS+"){const e=document.getElementById(i);if(e&&vis(e))R.push([i,e.getBoundingClientRect()])}const o=[];for(let a=0;a<R.length;a++){const A=R[a][1];if(A.left<-1||A.top<-1||A.right>innerWidth+1||A.bottom>innerHeight+1)o.push(R[a][0]+'@offscreen');for(let b=a+1;b<R.length;b++){const B=R[b][1];const w=Math.min(A.right,B.right)-Math.max(A.left,B.left),h=Math.min(A.bottom,B.bottom)-Math.max(A.top,B.top);if(w>2&&h>2)o.push(R[a][0]+'x'+R[b][0])}}return o})()"
SHOWN="(()=>{const v="+VIS+";return [v(document.getElementById('job')),v(document.getElementById('toast'))]})()"
SIZES=[('se',667,375),('ip',844,390),('port',375,667),('i5',568,320),('and',740,300),('p320',320,568),('tall',390,844),('tab',1024,768)]
MSG='欢迎来到布里斯班！黄色光圈是工作，粉色是赛车，蓝色是车行'
only=os.environ.get('SZ');fail=0
with sync_playwright() as p:
  b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
  for name,w,h in SIZES:
    if only and name not in only.split(','): continue
    ctx=b.new_context(viewport={'width':w,'height':h},device_scale_factor=1,is_mobile=True,has_touch=True)
    pg=ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto(url);pg.wait_for_timeout(13000)
    pg.evaluate("document.getElementById('helpX').click();__G.setRain(false);__G.setTime(11)");pg.wait_for_timeout(3000)
    res={}
    # stopped car right at the taxi job marker, away from any property
    pg.evaluate("(()=>{const j=__G.JOBS.find(j=>j.id==='taxi');const c=__G.P.car;c.x=j.x+1;c.z=j.z;c.vx=c.vz=0;c.speed=0;c.place&&c.place()})()");pg.wait_for_timeout(1200)
    for sn in ('car','foot'):
      if sn=='foot': pg.evaluate("__G.toggleCar()");pg.wait_for_timeout(1200)
      # poll (150 ms steps, up to 3 s) until job card + toast are both visible: under swiftshader at big viewports the .3 s
      # opacity fade can still be < .05 after a fixed 700 ms wait (2026-12-25 'tab toast@notshown' flake, also on live v156)
      pg.evaluate(f"__G.toast('{MSG}',6000)");pg.wait_for_timeout(700)
      for _ in range(16):
        sh=pg.evaluate(SHOWN)
        if all(sh): break
        pg.wait_for_timeout(150)
      o=pg.evaluate(OV);sh=pg.evaluate(SHOWN)
      if not sh[0]: o=o+['job@notshown']
      if not sh[1]: o=o+['toast@notshown']
      if pg.evaluate("document.getElementById('propBox').classList.contains('hide')")==False: o=o+['propBox@shown(test spot not clean)']
      if o: res[sn]=o
      pg.screenshot(path=f'/tmp/ui/jt_{name}_{sn}.png')
    ok=not res and not errs;fail|=not ok
    print(name,'OK' if ok else 'FAIL',json.dumps(res,ensure_ascii=False),errs[:3])
    ctx.close()
  b.close()
print('RESULT','FAIL' if fail else 'PASS')
