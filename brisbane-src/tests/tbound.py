# Play-area boundary: roadblocks where roads cross the 20 m edge wall, no traffic / lights / routes outside.
import asyncio,os
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=await b.new_page(viewport={'width':844,'height':390},has_touch=True); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto(os.environ.get('B3D','file://'+os.path.abspath('dist/index.html')));await pg.wait_for_timeout(14000)
    await pg.evaluate("document.getElementById('helpX').click(); __G.setRain(false); __G.setTime(11)")
    js="""(k)=>{const G=__G;const X=G.edges.filter(e=>e.car&&G.nodes[e.a].oob!==G.nodes[e.b].oob&&e.c<=6).sort((a,b)=>b.w-a.w);const e=X[k*7%X.length];let A=G.nodes[e.a],B=G.nodes[e.b];if(A.oob)[A,B]=[B,A];
      const h=Math.atan2(B.x-A.x,B.z-A.z),c=G.P.car;c.x=A.x-Math.sin(h)*12;c.z=A.z-Math.cos(h)*12;c.y=A.y;c.h=h;c.vx=c.vz=0;c.speed=0;G.snapCam();return [X.length,e.name,A.x|0,A.z|0]}"""
    bad=0
    for k in range(3):
      print('edge',await pg.evaluate(js,k))
      # drive at it: hold throttle via keyboard
      await pg.keyboard.down('ArrowUp');await pg.wait_for_timeout(5000);await pg.keyboard.up('ArrowUp');await pg.wait_for_timeout(1500)
      r=await pg.evaluate("(()=>{const G=__G,W=G.W,c=G.P.car;return [+c.x.toFixed(1),+c.z.toFixed(1),+Math.abs(c.speed).toFixed(1),W.inPlay?1:0]})()")
      print('car',r);await pg.screenshot(path=f'/tmp/bound{k}.png')
    await pg.wait_for_timeout(20000)
    r=await pg.evaluate("(()=>{const G=__G;const cars=G.traffic.cars;let o=0;for(const v of cars){const a=v.ai;if(a&&(a.A.oob||a.B.oob))o++}return [cars.length,o,G.nodes.filter(n=>n.light&&n.oob).length,G.nodes.filter(n=>n.oob&&n.out.length).length]})()")
    print('traffic',r[0],'onOOB',r[1],'oobLights',r[2],'oobOut',r[3])
    if r[1] or r[2] or r[3]: bad=1
    print('ERR',errs); print('PASS' if not bad and not errs else 'FAIL')
    await b.close()
asyncio.run(main())
