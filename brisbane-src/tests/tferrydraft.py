# v213 ferry / speed-boat draught (world.js FERRY_DRAFT + main.js ferry update): the Kenney hulls used to sit with their lowest
# vertex at y=.10 on water y=.08, so the rounded hull bottom showed above the river and the boats looked like they hovered.
# PASS = no page errors; with the change every boat's lowest vertex is below the water (ships <= -.8, speed boats <= -.1) and
# its deck stays above it; ?draft=0 keeps the old y=.10. Usage: B3D=url python3 tests/tferrydraft.py
import asyncio,os
from playwright.async_api import async_playwright
URL=os.environ.get('B3D','file://'+os.path.abspath('dist/index.html'))
FER="(__G.scene.children.filter(o=>o.isGroup&&o.userData.dir!==undefined&&o.userData.t!==undefined&&o.children.length))"
JS="""(()=>{const V=__G.camera.position.constructor;return %s.map(f=>{f.updateMatrixWorld(true);let mn=1e9,mx=-1e9;const v=new V();f.traverse(o=>{if(o.isMesh){const pa=o.geometry.attributes.position;for(let j=0;j<pa.count;j++){v.fromBufferAttribute(pa,j).applyMatrix4(o.matrixWorld);mn=Math.min(mn,v.y);mx=Math.max(mx,v.y)}}});return [+mn.toFixed(2),+mx.toFixed(2)]})})()"""%FER
async def run(b,q,errs):
  pg=await b.new_page(viewport={'width':844,'height':390},has_touch=True); pg.on('pageerror',lambda e:errs.append(str(e)))
  await pg.goto(URL+q); await pg.wait_for_timeout(14000); await pg.evaluate("document.getElementById('helpX').click();0"); await pg.wait_for_timeout(3000)
  r=await pg.evaluate(JS); await pg.close(); return r
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    errs=[]; off=await run(b,'?draft=0',errs); on=await run(b,'',errs); await b.close()
  print('off',off); print('on',on); print('errors',errs)
  ok=not errs and len(on)==6 and all(abs(a-.1)<.02 for a,_ in off) and all((a<=-.8 if i%2==0 else a<=-.1) and c>1.5 for i,(a,c) in enumerate(on))
  print('RESULT','PASS' if ok else 'FAIL')
asyncio.run(main())
