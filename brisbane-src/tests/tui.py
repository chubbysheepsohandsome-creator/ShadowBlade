# Phone UI check: fixed HUD elements must not overlap each other, and when the big map / pause menu is open
# 2026-12-06: added short-landscape sizes (568x320 iPhone 5/SE1, 740x300 Android Chrome with URL bar).
# nothing from the HUD may draw on top of it (checked with elementFromPoint at the centre of every HUD element).
import os,json
from playwright.sync_api import sync_playwright
url=os.environ.get('B3D','file://'+os.path.abspath('dist/index.html'))
IDS="['hud','mini','topBtns','spdBox','bL','bR','bGas','bBrake','bHand','bHorn','bEnter','bFire','bGun','hpBar','job','propBox','dlg','mtext','mQuit','sbase','district','mpops']"
VIS="(e)=>{let p=e;while(p&&p!==document.body){const c=getComputedStyle(p);if(c.display=='none'||c.visibility=='hidden'||+c.opacity==0)return false;p=p.parentElement}const r=e.getBoundingClientRect();return r.width>2&&r.height>2}"
OV="(()=>{const vis="+VIS+";const R=[];for(const i of "+IDS+"){const e=document.getElementById(i);if(e&&vis(e))R.push([i,e.getBoundingClientRect()])}const o=[];for(let a=0;a<R.length;a++)for(let b=a+1;b<R.length;b++){const A=R[a][1],B=R[b][1];const w=Math.min(A.right,B.right)-Math.max(A.left,B.left),h=Math.min(A.bottom,B.bottom)-Math.max(A.top,B.top);if(w>2&&h>2)o.push(R[a][0]+'x'+R[b][0])}return o})()"
TOP="(ov=>{const vis="+VIS+";const O=document.getElementById(ov);const bad=[];for(const i of "+IDS+"){const e=document.getElementById(i);if(!e)continue;const r=e.getBoundingClientRect();if(r.width<2||r.height<2||getComputedStyle(e).display=='none')continue;const x=r.left+r.width/2,y=r.top+r.height/2;if(x<0||y<0||x>innerWidth||y>innerHeight)continue;const h=document.elementFromPoint(x,y);if(h&&!O.contains(h)&&h.id!=='cv')bad.push(i)}return bad})"
fail=0
with sync_playwright() as p:
  b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
  for name,w,h in [('se',667,375),('ip',844,390),('port',375,667),('i5',568,320),('and',740,300)]:
    ctx=b.new_context(viewport={'width':w,'height':h},device_scale_factor=1,is_mobile=True,has_touch=True)
    pg=ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto(url);pg.wait_for_timeout(12000)
    down=lambda i:pg.evaluate(f"document.getElementById('{i}').dispatchEvent(new PointerEvent('pointerdown',{{bubbles:true}}))")
    pg.evaluate("document.getElementById('helpX').click()");pg.wait_for_timeout(1500)
    res={'car':pg.evaluate(OV)}
    down('bEnter');pg.wait_for_timeout(1200);res['foot']=pg.evaluate(OV)
    down('bMap');pg.wait_for_timeout(1200);res['onMap']=pg.evaluate(TOP+"('map')")
    down('mapX');pg.evaluate("document.getElementById('mapX').click()");pg.wait_for_timeout(400)
    down('bMenu');pg.wait_for_timeout(800);res['onMenu']=pg.evaluate(TOP+"('panel')")
    ok=not any(res.values()) and not errs
    fail|=not ok
    print(name,'OK' if ok else 'FAIL',json.dumps(res),errs[:3])
    ctx.close()
  b.close()
print('RESULT','FAIL' if fail else 'PASS')
