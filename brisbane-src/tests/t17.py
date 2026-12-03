import asyncio,sys
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=await b.new_page(viewport={'width':844,'height':390},has_touch=True)
    await pg.goto(''+__import__('os').environ.get('B3D','file://'+__import__('os').path.abspath('dist/index.html'))+'');await pg.wait_for_timeout(14000)
    await pg.evaluate("document.getElementById('helpX').click(); __G.setRain(false); __G.setTime(11)")
    # find light nodes with many edges near Skew St
    js="""(k)=>{const L=__G.nodes.filter(n=>n.light&&n.edges.length>=4);const n=L[k*37%L.length];const m=__G.nodes[(n.out&&n.out.length?n.out[0]:n.edges[0])];const c=__G.P.car;const h=Math.atan2(n.x-m.x,n.z-m.z);const D=Math.min(22,.8*Math.hypot(n.x-m.x,n.z-m.z));c.x=n.x-Math.sin(h)*D;c.z=n.z-Math.cos(h)*D;c.y=n.y+(m.y-n.y)*D/Math.max(1e-3,Math.hypot(n.x-m.x,n.z-m.z));c.h=h;c.vx=c.vz=0;c.speed=0;__G.snapCam&&__G.snapCam();return [n.x|0,n.z|0,L.length,+D.toFixed(1),__G.W.inBuilding(c.x,c.z)]}"""
    for k in range(4):
      print(await pg.evaluate(js,k));await pg.wait_for_timeout(2500);await pg.screenshot(path=f'/tmp/jn{k}.png')
    await b.close()
asyncio.run(main())
