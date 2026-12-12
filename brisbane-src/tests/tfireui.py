# Car-fire UI on phones (hour 04, v101): when the car catches fire the player must see how long is left and where 「下车」 is.
# At phone sizes (touch emulation): set dmg=1, check #big does not cover 下车/HUD, the fire countdown is shown inside 「下车」 and ticks,
# 下车 is highlighted while burning, and both go away after getting out / repair. SHOT=prefix saves screenshots.
import os
from playwright.sync_api import sync_playwright
url=os.environ.get('B3D','file://'+os.path.abspath('dist/index.html'));shots=os.environ.get('SHOT')
fails=[]
def rect(pg,i): return pg.evaluate(f"(()=>{{const e=document.getElementById('{i}');if(!e)return null;const s=getComputedStyle(e);if(s.display=='none'||s.visibility=='hidden'||e.classList.contains('hide'))return null;const r=e.getBoundingClientRect();return r.width?[r.left,r.top,r.right,r.bottom]:null}})()")
def over(a,b): return a and b and a[0]<b[2] and b[0]<a[2] and a[1]<b[3] and b[1]<a[3]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    for name,w,h in [('844',844,390),('se',667,375),('i5',568,320),('740',740,300),('port',375,667)]:
        ctx=b.new_context(viewport={'width':w,'height':h},device_scale_factor=1,is_mobile=True,has_touch=True)
        pg=ctx.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        pg.goto(url); pg.wait_for_timeout(9000)
        pg.evaluate("document.getElementById('helpX').dispatchEvent(new MouseEvent('click',{bubbles:true}));__G.setRain(false);__G.setTime(11)"); pg.wait_for_timeout(600)
        pg.evaluate("__G.P.car.dmg=1"); pg.wait_for_timeout(900)
        en=rect(pg,'bEnter'); fc=t1=None; bg=rect(pg,'big')
        fc=rect(pg,'bEnter');t1=pg.evaluate("document.getElementById('bEnter').innerText")
        hot=pg.evaluate("document.getElementById('bEnter').classList.contains('hot')")
        if shots: pg.screenshot(path=f'{shots}_{name}_a.png')
        for k in range(40):  # game time runs slower than wall time under swiftshader / parallel gates
            pg.wait_for_timeout(250); t2=pg.evaluate("document.getElementById('bEnter').innerText")
            if t2!=t1 and k>=8: break
        fc2=rect(pg,'bEnter')
        if shots: pg.screenshot(path=f'{shots}_{name}_b.png')
        print(name,'enter',en,'cd',fc,repr(t1),'->',repr(t2),'hot',hot)
        if '🔥' not in t1 or '下车' not in t1: fails.append(name+' no countdown in 下车 '+repr(t1))
        elif t1==t2: fails.append(name+' countdown not ticking')
        if not hot: fails.append(name+' 下车 not highlighted')
        bg=rect(pg,'big')
        if pg.evaluate("getComputedStyle(document.getElementById('big')).pointerEvents")!='none': fails.append(name+' banner blocks taps')
        if en and (en[0]<0 or en[1]<0 or en[2]>w or en[3]>h): fails.append(name+' 下车 off-screen')
        # get out -> countdown + highlight gone
        pg.evaluate("(()=>{const c=__G.P.car;c.speed=0;c.vx=c.vz=0;__G.toggleCar();__G.P.x=c.x+20;__G.P.z=c.z})()"); pg.wait_for_timeout(500)
        g=[pg.evaluate("document.getElementById('bEnter').innerText"),pg.evaluate("document.getElementById('bEnter').classList.contains('hot')")]
        if g[0]!='上车' or g[1]: fails.append(name+' still shown on foot '+str(g))
        # repair case
        pg.wait_for_timeout(6000)
        pg.evaluate("__G.P.x=__G.myCar.x+2.5;__G.P.z=__G.myCar.z")
        ctx.close(); 
        if errs: fails.append(name+' pageerrors '+str(errs[:2]))
    # repair cancels the countdown
    ctx=b.new_context(viewport={'width':667,'height':375},is_mobile=True,has_touch=True);pg=ctx.new_page()
    pg.goto(url);pg.wait_for_timeout(9000);pg.evaluate("document.getElementById('helpX').dispatchEvent(new MouseEvent('click',{bubbles:true}))")
    pg.evaluate("__G.P.car.dmg=1");pg.wait_for_timeout(900);pg.evaluate("__G.P.car.dmg=0");pg.wait_for_timeout(600)
    g=[pg.evaluate("document.getElementById('bEnter').innerText"),pg.evaluate("document.getElementById('bEnter').classList.contains('hot')")];print('after repair',g)
    if g[0]!='下车' or g[1]: fails.append('repair leaves '+str(g))
    b.close()
print('RESULT','PASS' if not fails else 'FAIL '+str(fails))
