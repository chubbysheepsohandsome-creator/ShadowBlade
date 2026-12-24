# Big map opening view on phones (2026-12-25 hour 04, v156). On wide short screens the 2.2x opening zoom left dark empty
# bands (outside the city, fill #1d2618) left and right of the map. At open the canvas must be filled (empty columns < 2 %)
# and the player marker must be on the canvas, also when the player stands near the edge of the city.
import os,json
from playwright.sync_api import sync_playwright
url=os.environ.get('B3D','file://'+os.path.abspath('dist/index.html'))
CHK="""(()=>{const c=document.getElementById('mapc'),x=c.getContext('2d'),d=x.getImageData(0,0,c.width,c.height).data,W=c.width,H=c.height;let emp=0;
for(let i=0;i<W;i+=4){let e=1;for(let j=0;j<H;j+=8){const k=(j*W+i)*4;if(Math.abs(d[k]-29)+Math.abs(d[k+1]-38)+Math.abs(d[k+2]-24)>6){e=0;break}}emp+=e}
const [mz,cx,cz]=__G.mapView(),t=__G.P.mode==='car'?__G.P.car:__G.P;return {emp:+(emp/(W/4)).toFixed(3),mz:+mz.toFixed(2),cx:Math.round(cx),px:Math.round(t.x),pz:Math.round(t.z),W,H}})()"""
MARK="""(()=>{const c=document.getElementById('mapc'),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let n=0;for(let k=0;k<d.length;k+=4)if(d[k]>230&&d[k+1]<80&&d[k+2]<80)n++;return n})()"""
fail=0
with sync_playwright() as p:
  b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
  for name,w,h in [('and',740,300),('ip',844,390),('i5',568,320),('se',667,375),('port',375,667),('tab',1024,768)]:
    ctx=b.new_context(viewport={'width':w,'height':h},device_scale_factor=1,is_mobile=True,has_touch=True)
    pg=ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto(url);pg.wait_for_timeout(11000)
    pg.evaluate("document.getElementById('helpX').click()");pg.wait_for_timeout(800)
    down=lambda i:pg.evaluate(f"document.getElementById('{i}').dispatchEvent(new PointerEvent('pointerdown',{{bubbles:true}}))")
    res=[]
    for spot in [None,(-2450,0),(2550,-2150)]:
      if spot: pg.evaluate(f"(()=>{{const c=__G.P.car;c.x={spot[0]};c.z={spot[1]}}})()")
      down('bMap');pg.wait_for_timeout(900)
      r=pg.evaluate(CHK);r['mark']=pg.evaluate(MARK)
      if spot is None: pg.screenshot(path=f'/tmp/mapfill_{name}.png')
      ok=r['emp']<.02 and r['mark']>20
      res.append(('ok' if ok else 'BAD',r));fail|=not ok
      down('mapX');pg.evaluate("document.getElementById('mapX').click()");pg.wait_for_timeout(300)
    print(name,json.dumps(res),errs[:2]);fail|=bool(errs)
    ctx.close()
  b.close()
print('RESULT','FAIL' if fail else 'PASS')
