# Phone HUD check DURING jobs: with each job running (+ wanted stars + a toast) no fixed HUD element may overlap another.
# 2026-12-07 (+ v109 job cards): tui only checks the idle HUD; mission text / quit button / timers / toasts were never checked on phones.
import os,json,sys
from playwright.sync_api import sync_playwright
url=os.environ.get('B3D','file://'+os.path.abspath('dist/index.html'))
# 'big' (full-width start/finish banner) and 'mpops' (money pops next to the cash) are transient overlays by design and are not checked.
IDS="['hud','mini','topBtns','spdBox','bL','bR','bGas','bBrake','bHand','bHorn','bEnter','bFire','bGun','hpBar','job','propBox','dlg','mtext','mQuit','sbase','district','toast']"
VIS="(e)=>{let p=e;while(p&&p!==document.body){const c=getComputedStyle(p);if(c.display=='none'||c.visibility=='hidden'||+c.opacity<0.05)return false;p=p.parentElement}const r=e.getBoundingClientRect();return r.width>2&&r.height>2}"
OV="(()=>{const vis="+VIS+";const R=[];for(const i of "+IDS+"){const e=document.getElementById(i);if(e&&vis(e))R.push([i,e.getBoundingClientRect()])}const o=[];for(let a=0;a<R.length;a++){const A=R[a][1];if(A.left<-1||A.top<-1||A.right>innerWidth+1||A.bottom>innerHeight+1)o.push(R[a][0]+'@offscreen');for(let b=a+1;b<R.length;b++){const B=R[b][1];const w=Math.min(A.right,B.right)-Math.max(A.left,B.left),h=Math.min(A.bottom,B.bottom)-Math.max(A.top,B.top);if(w>2&&h>2)o.push(R[a][0]+'x'+R[b][0])}}return o})()"
SIZES=[('se',667,375),('ip',844,390),('port',375,667),('i5',568,320),('and',740,300),('p320',320,568)]
only=os.environ.get('SZ')
fail=0
with sync_playwright() as p:
  b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
  for name,w,h in SIZES:
    if only and name not in only.split(','): continue
    ctx=b.new_context(viewport={'width':w,'height':h},device_scale_factor=1,is_mobile=True,has_touch=True)
    pg=ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto(url);pg.wait_for_timeout(13000)
    pg.evaluate("document.getElementById('helpX').click();__G.setRain(false);__G.setTime(11)");pg.wait_for_timeout(800)
    res={}
    for jid in ['taxi','deliv','race1','steal']:
      pg.evaluate(f"__G.startJob(__G.JOBS.find(j=>j.id==='{jid}'))");pg.wait_for_timeout(2500)
      if jid=='deliv': pg.evaluate("(()=>{const c=__G.P.car;c.x=__G.mission.shop.x;c.z=__G.mission.shop.z;c.vx=c.vz=0;c.speed=0;c.place&&c.place()})()");pg.wait_for_timeout(900)
      pg.evaluate("__G.addHeat(60)");pg.wait_for_timeout(700)
      o=pg.evaluate(OV)
      if o: res[jid]=o
      if jid=='deliv':
        # worst-case toast during the delivery (longest street name seen; v74: on 568x320 the 4-line toast covered 🔫/📯)
        pg.evaluate("(()=>{const t=document.getElementById('toast');clearTimeout(t._t);t.textContent='取到餐了！送到 Melbourne Street Overpass 的顾客手里 · 79 秒';t.classList.add('on');t._t=setTimeout(()=>t.classList.remove('on'),4000)})()");pg.wait_for_timeout(500)
        o=pg.evaluate(OV)
        if o: res['longtoast']=o
        pg.screenshot(path=f'/tmp/ui/{name}_longtoast.png')
      pg.screenshot(path=f'/tmp/ui/{name}_{jid}.png')
      pg.evaluate("document.getElementById('mQuit')&&document.getElementById('mQuit').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));document.getElementById('mQuit')&&document.getElementById('mQuit').click()");pg.wait_for_timeout(900)
      pg.evaluate("(()=>{try{__G.addHeat(-999)}catch(e){}})()")
    # v109: the job card itself (stopped at a job zone in a car / on foot, and the 🚓 duty card in a stopped police car)
    # covered 🔫 📯 手刹 (and 🗺🎥📻⏸ on short screens) and swallowed their taps.
    J="__G.JOBS.find(j=>j.id==='taxi')"
    cards=[('card_car',f"(()=>{{const j={J},c=__G.P.car;c.x=j.x;c.z=j.z;c.vx=c.vz=0;c.speed=0;c.place&&c.place()}})()"),
           ('card_foot',f"(()=>{{__G.toggleCar();const j={J};__G.P.x=j.x+1;__G.P.z=j.z}})()"),
           ('card_cop',"(()=>{__G.toggleCar();__G.SV.car='police';__G.swapCar()})()")]
    for cn,js in cards:
      pg.evaluate(js);pg.wait_for_timeout(1500)
      shown=pg.evaluate("!document.getElementById('job').classList.contains('hide')")
      o=pg.evaluate(OV)
      if not shown: o=o+['job@notshown']
      if o: res[cn]=o
      pg.screenshot(path=f'/tmp/ui/{name}_{cn}.png')
    ok=not res and not errs
    fail|=not ok
    print(name,'OK' if ok else 'FAIL',json.dumps(res,ensure_ascii=False),errs[:3])
    ctx.close()
  b.close()
print('RESULT','FAIL' if fail else 'PASS')
