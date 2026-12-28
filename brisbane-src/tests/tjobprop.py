# (29) Property box + job card at the same time on phones: a stopped duty car (🚓 治安出勤) parked at a for-sale property,
# and a taxi job marker moved onto a property (car + on foot). Neither card may overlap the other or any control, both must show.
import os,json
from playwright.sync_api import sync_playwright
url=os.environ.get('B3D','file://'+os.path.abspath('dist/index.html'))
IDS="['hud','mini','topBtns','spdBox','bL','bR','bGas','bBrake','bHand','bHorn','bEnter','bFire','bGun','hpBar','job','propBox','mtext','sbase','toast']"
VIS="(e)=>{let p=e;while(p&&p!==document.body){const c=getComputedStyle(p);if(c.display=='none'||c.visibility=='hidden'||+c.opacity<0.05)return false;p=p.parentElement}const r=e.getBoundingClientRect();return r.width>2&&r.height>2}"
OV="(()=>{const vis="+VIS+";const R=[];for(const i of "+IDS+"){const e=document.getElementById(i);if(e&&vis(e))R.push([i,e.getBoundingClientRect()])}const o=[];for(let a=0;a<R.length;a++){const A=R[a][1];if(A.left<-1||A.top<-1||A.right>innerWidth+1||A.bottom>innerHeight+1)o.push(R[a][0]+'@offscreen');for(let b=a+1;b<R.length;b++){const B=R[b][1];const w=Math.min(A.right,B.right)-Math.max(A.left,B.left),h=Math.min(A.bottom,B.bottom)-Math.max(A.top,B.top);if(w>2&&h>2)o.push(R[a][0]+'x'+R[b][0])}}return o})()"
SHOWN="(()=>{const v="+VIS+";return [v(document.getElementById('job')),v(document.getElementById('propBox'))]})()"
SIZES=[('se',667,375),('ip',844,390),('port',375,667),('i5',568,320),('and',740,300),('p320',320,568),('tall',390,844),('tab',1024,768)]
only=os.environ.get('SZ');fail=0
with sync_playwright() as p:
  b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
  for name,w,h in SIZES:
    if only and name not in only.split(','): continue
    ctx=b.new_context(viewport={'width':w,'height':h},device_scale_factor=1,is_mobile=True,has_touch=True)
    pg=ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto(url);pg.wait_for_timeout(13000)
    pg.evaluate("document.getElementById('helpX').click();__G.setRain(false);__G.setTime(11)");pg.wait_for_timeout(800)
    # v188: the welcome toast now shows after 开车出发 (not over the help page); on <=330 px screens a toast takes the property box's slot,
    # so wait for it to come and go (timers run seconds late under swiftshader load)
    try: pg.wait_for_function("document.getElementById('toast').classList.contains('on')",timeout=8000)
    except Exception: pass
    pg.wait_for_function("!document.body.classList.contains('tst')",timeout=20000)
    res={}
    # pick a property that is not owned
    pg.evaluate("window.__pp=__G.PROPS.find(q=>!__G.SV.props.includes(q.i))||__G.PROPS[0]")
    J="__G.JOBS.find(j=>j.id==='taxi')"
    steps=[('car',f"(()=>{{const p=__pp,j={J};j._ox=j.x;j._oz=j.z;j.x=p.x;j.z=p.z;const c=__G.P.car;c.x=p.x+1;c.z=p.z;c.vx=c.vz=0;c.speed=0;c.place&&c.place()}})()"),
           ('foot',"(()=>{__G.toggleCar();__G.P.x=__pp.x+1.5;__G.P.z=__pp.z})()"),
           ('cop',f"(()=>{{const j={J};j.x=j._ox;j.z=j._oz;__G.toggleCar();__G.SV.car='police';__G.swapCar();const c=__G.P.car;c.x=__pp.x+1;c.z=__pp.z;c.vx=c.vz=0;c.speed=0;c.place&&c.place()}})()")]
    for sn,js in steps:
      pg.evaluate(js);pg.wait_for_timeout(1500)
      o=pg.evaluate(OV);sh=pg.evaluate(SHOWN)
      if not sh[0]: o=o+['job@notshown']
      if not sh[1]: o=o+['propBox@notshown']
      if o: res[sn]=o
      pg.screenshot(path=f'/tmp/ui/jp_{name}_{sn}.png')
    ok=not res and not errs;fail|=not ok
    print(name,'OK' if ok else 'FAIL',json.dumps(res,ensure_ascii=False),errs[:3])
    ctx.close()
  b.close()
print('RESULT','FAIL' if fail else 'PASS')
