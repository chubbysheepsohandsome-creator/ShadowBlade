# Big-map ＋/－ zoom buttons on phones (2026-12-31 hour 04). Before, ＋/－ zoomed around the map centre: after ＋ the player
# arrow drifted (often off the canvas) and － showed dark empty bands beside the city. Now ＋/－ keep the player arrow at the
# same screen spot (if it is on screen) and the view stays inside the city. Checks at 844x390 / 667x375 / 375x667, spawn and
# a spot near the west edge: 3x ＋ -> arrow moves < 4 canvas px and stays on canvas, empty columns < 2 %; 6x － -> view
# centred on the city along any axis where the city is narrower than the canvas and inside it along the others. MAPZA=0 env -> ?mapza=0.
import os,json
from playwright.sync_api import sync_playwright
url=os.environ.get('B3D','file://'+os.path.abspath('dist/index.html'))
if os.environ.get('MAPZA')=='0': url+=('&' if '?' in url else '?')+'mapza=0'
ST="""(()=>{const c=document.getElementById('mapc'),x=c.getContext('2d'),d=x.getImageData(0,0,c.width,c.height).data,W=c.width,H=c.height;
const emp=i=>{for(let j=0;j<H;j+=8){const k=(j*W+i)*4;if(Math.abs(d[k]-29)+Math.abs(d[k+1]-38)+Math.abs(d[k+2]-24)>6)return 0}return 1};
let L=0,R=0,n=0,e=0;for(let i=0;i<W;i+=4){const v=emp(i);e+=v;n++}for(let i=0;i<W&&emp(i);i+=4)L++;for(let i=W-4;i>=0&&emp(i);i-=4)R++;
const [mz,cx,cz]=__G.mapView(),S=__G.mapS(),t=__G.P.mode==='car'?__G.P.car:__G.P;const bx=__G.MAPZA.box?__G.MAPZA.box():[0,0,0,0],hw=W/2/S,hh=H/2/S,cen=(bx[1]-bx[0]>2*hw||Math.abs(cx-(bx[0]+bx[1])/2)<1)&&(bx[3]-bx[2]>2*hh||Math.abs(cz-(bx[2]+bx[3])/2)<1),ins=(bx[1]-bx[0]<=2*hw||(cx-hw>=bx[0]-1&&cx+hw<=bx[1]+1))&&(bx[3]-bx[2]<=2*hh||(cz-hh>=bx[2]-1&&cz+hh<=bx[3]+1));return {cen,ins,emp:+(e/n).toFixed(3),L,R,mz:+mz.toFixed(2),ax:Math.round(W/2+(t.x-cx)*S),ay:Math.round(H/2+(t.z-cz)*S),W,H}})()"""
fail=0
with sync_playwright() as p:
  b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
  for name,w,h in [('ip',844,390),('se',667,375),('port',375,667)]:
    ctx=b.new_context(viewport={'width':w,'height':h},device_scale_factor=1,is_mobile=True,has_touch=True)
    pg=ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto(url);pg.wait_for_timeout(11000)
    pg.evaluate("document.getElementById('helpX').click()");pg.wait_for_timeout(800)
    down=lambda i:pg.evaluate(f"document.getElementById('{i}').dispatchEvent(new PointerEvent('pointerdown',{{bubbles:true}}))")
    for spot in [None,(-2300,150)]:
      if spot: pg.evaluate(f"(()=>{{const c=__G.P.car;c.x={spot[0]};c.z={spot[1]}}})()")
      down('bMap');pg.wait_for_timeout(900)
      a=pg.evaluate(ST)
      for _ in range(3): pg.evaluate("document.getElementById('mapZi').click()");pg.wait_for_timeout(150)
      zi=pg.evaluate(ST)
      if spot is None: pg.screenshot(path=f'/tmp/mapzoom_{name}_in.png')
      for _ in range(6): pg.evaluate("document.getElementById('mapZo').click()");pg.wait_for_timeout(150)
      zo=pg.evaluate(ST)
      if spot is None: pg.screenshot(path=f'/tmp/mapzoom_{name}_out.png')
      drift=max(abs(zi['ax']-a['ax']),abs(zi['ay']-a['ay']))
      on=0<zi['ax']<zi['W'] and 0<zi['ay']<zi['H']
      ok=drift<4 and on and zi['emp']<.02 and zo['mz']==1 and zo['cen'] and zo['ins'] and zi['ins']
      print(name,spot,'ok' if ok else 'BAD',json.dumps({'open':a,'in':zi,'out':zo,'drift':drift}),errs[:2]);fail|=(not ok) or bool(errs)
      pg.evaluate("document.getElementById('mapX').click()");pg.wait_for_timeout(300)
    ctx.close()
  b.close()
print('RESULT','FAIL' if fail else 'PASS')
