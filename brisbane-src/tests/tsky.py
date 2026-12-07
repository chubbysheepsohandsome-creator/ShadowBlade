# Sky/cloud shots: camera at the player looking up 25 deg toward and away from the sun, several hours, dry. OUT=<dir> B3D=<url>
import asyncio,os,base64
from playwright.async_api import async_playwright
OUT=os.environ.get('OUT','/tmp')
COV=[float(x) for x in os.environ.get('COV','.25').split(',')]
TIMES=[float(x) for x in os.environ.get('TIMES','7,12,17.9,18.6').split(',')]
SHOT="""(s=>{const c=__G.P.car||__G.P,cam=__G.camera;const sk=__G.scene.children.find(o=>o.material&&o.material.uniforms&&o.material.uniforms.sunPosition);const sd=sk.material.uniforms.sunPosition.value;const l=Math.hypot(sd.x,sd.z)||1;const dx=s*sd.x/l,dz=s*sd.z/l;cam.position.set(c.x,(c.y||0)+2.2,c.z);cam.lookAt(c.x+dx*100,(c.y||0)+2.2+46,c.z+dz*100);__G.renderer.render(__G.scene,cam);return __G.renderer.domElement.toDataURL('image/png')})"""
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=await b.new_page(viewport={'width':844,'height':390},has_touch=True)
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto(os.environ.get('B3D','file://'+os.path.abspath('dist/index.html')));await pg.wait_for_timeout(14000)
    await pg.evaluate("document.getElementById('helpX').click(); __G.setRain(false)")
    for cv in COV:
     for t in TIMES:
      await pg.evaluate(f"__G.setTime({t});__G.setRain(false);__G.setCloud&&__G.setCloud({cv})");await pg.wait_for_timeout(4000)
      for s in (1,-1):
        d=await pg.evaluate(SHOT+f"({s})");open(f'{OUT}/sky_{cv}_{t}_{"sun" if s>0 else "away"}.png','wb').write(base64.b64decode(d.split(',')[1]))
    print('ERR',errs[:5])
    await b.close()
asyncio.run(main())
