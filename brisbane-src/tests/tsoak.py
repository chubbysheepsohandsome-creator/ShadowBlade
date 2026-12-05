# Long-session soak (week item 12): hops the car 400-900 m N times (env N, default 24) with random rain/time/heat; prints JS heap, GPU geometries/textures vs geometries referenced by the scene. Leak = geo above sg or heap/tex climbing. Not in gates.sh (slow).
import asyncio,os,json
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--enable-precise-memory-info','--js-flags=--expose-gc'])
    pg=await b.new_page(viewport={'width':844,'height':390},has_touch=True)
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto(os.environ.get('B3D','file://'+os.path.abspath('dist/index.html')));await pg.wait_for_timeout(14000)
    await pg.evaluate("document.getElementById('helpX').click()")
    out=[]
    for i in range(int(os.environ.get('N','24'))):
      # hop car to a random drivable node 400-900 m away, toggle rain/time, add heat sometimes
      await pg.evaluate("""(()=>{const G=__G,c=G.P.car,N=G.nodes.filter(n=>!n.oob&&n.out&&n.out.length);for(let k=0;k<200;k++){const n=N[Math.floor(Math.random()*N.length)];const d=Math.hypot(n.x-c.x,n.z-c.z);if(d>400&&d<900){c.x=n.x;c.z=n.z;c.y=n.y||0;c.speed=8;G.snapCam&&G.snapCam();break}}
       G.setRain(Math.random()<.4);G.setTime(Math.random()*24); if(Math.random()<.3)G.addHeat(1); })()""")
      await pg.wait_for_timeout(2500)
      r=await pg.evaluate("(()=>{window.gc&&gc();const m=__G.renderer.info.memory;const U=new Set();__G.scene.traverse(o=>{if(o.geometry)U.add(o.geometry.uuid)});return {sg:U.size,heap:Math.round(performance.memory.usedJSHeapSize/1e6),geo:m.geometries,tex:m.textures,kids:__G.scene.children.length,cops:__G.police.length,peds:__G.peds.list?__G.peds.list.length:-1}})()")
      out.append(r); print(i,json.dumps(r),flush=True)
    print('ERR',errs[:5])
    await b.close()
asyncio.run(main())
