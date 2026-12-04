# Wet-road reflections at night: WET_OUT=<prefix>. Puts the car on long lit major roads (c<=3) and shoots dry vs rain at 22:30.
import asyncio,os
from playwright.async_api import async_playwright
OUT=os.environ.get('WET_OUT','/tmp/wet')
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=await b.new_page(viewport={'width':844,'height':390},has_touch=True); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto(os.environ.get('B3D','file://'+os.path.abspath('dist/index.html')));await pg.wait_for_timeout(14000)
    await pg.evaluate("document.getElementById('helpX').click(); __G.setTime(22.5)")
    js="""(k)=>{const G=__G;const X=G.edges.filter(e=>e.car&&e.c>=1&&e.c<=3&&e.L>45&&!e.br&&G.nodes[e.a].y<.3&&!G.nodes[e.a].oob&&!G.nodes[e.b].oob).sort((a,b)=>b.L-a.L||a.id-b.id);const e=X[k*11%X.length];const A=G.nodes[e.a],B=G.nodes[e.b];
      const h=Math.atan2(B.x-A.x,B.z-A.z),c=G.P.car;c.x=A.x+Math.sin(h)*8+Math.cos(h)*2;c.z=A.z+Math.cos(h)*8-Math.sin(h)*2;c.y=A.y;c.h=h;c.vx=c.vz=0;c.speed=0;G.snapCam();return [X.length,e.name,A.x|0,A.z|0]}"""
    for k in range(3):
      print('edge',await pg.evaluate(js,k))
      for rain in (0,1):
        await pg.evaluate(f"__G.setRain({rain})");await pg.wait_for_timeout(6000 if rain else 2500)
        await pg.screenshot(path=f'{OUT}{k}_{"rain" if rain else "dry"}.png')
        print(k,rain,await pg.evaluate("JSON.stringify({c:__G.renderer.info.render.calls,t:__G.renderer.info.render.triangles})"))
    print('ERR',errs)
    await b.close()
asyncio.run(main())
