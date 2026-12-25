# v162 City Hall colour-pass LOD (extras.js HALLLOD). PASS: LOD built with < 45 % of the hall's tris; the game loop shows the
# full hall from the spawn (~110 m) and from 120 m, the LOD from 320 m, and full again when driving back; and at 8 views
# 200–400 m away (day 10:00 + night 21:00, full and LOD rendered back to back in one task, same camera, so peds don't move) pixel diff <= 0.5 %.
# No page errors. THALLLOD_NEG=1 = negative control (LOD error x10 -> the diff check must FAIL).
import asyncio,os,math,json,base64,io
from playwright.async_api import async_playwright
from PIL import Image
import numpy as np
URL=os.environ.get('B3D','file://'+os.path.abspath('dist/index.html'))
HX,HZ=-157.6,-92.4
VIEWS=[(0,200,2),(60,200,25),(150,210,2),(-100,230,10),(30,260,2),(200,220,40),(100,320,3),(-30,400,60)]
R="""((a,d,y)=>{const L=__G.HALLLOD,h=L.h,cam=__G.camera.clone();cam.aspect=844/390;cam.fov=62;cam.updateProjectionMatrix();
cam.position.set(%f+Math.sin(a)*d,y,%f+Math.cos(a)*d);cam.lookAt(%f,22,%f);cam.updateMatrixWorld();const g0=h.geometry,o=[];
for(const m of [0,1]){h.geometry=m?L.g:L.full;__G.renderer.render(__G.scene,cam);o.push(__G.renderer.domElement.toDataURL('image/png'))}h.geometry=g0;return o})"""%(HX,HZ,HX,HZ)
img=lambda u:np.asarray(Image.open(io.BytesIO(base64.b64decode(u.split(',')[1]))).convert('RGB')).astype(int)
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=await b.new_page(viewport={'width':844,'height':390},has_touch=True)
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto(URL);await pg.wait_for_timeout(14000)
    await pg.evaluate("document.getElementById('helpX').click(); __G.setRain(false); __G.traffic.cars.forEach(v=>v.mesh&&(v.mesh.visible=false))");await pg.wait_for_timeout(1000)
    if os.environ.get('THALLLOD_NEG'): await pg.evaluate("__G.HALLLOD.rebuild(__G.HALLLOD.err*10)")
    st=json.loads(await pg.evaluate("JSON.stringify({t:__G.HALLLOD.tris,g:!!__G.HALLLOD.g,why:__G.HALLLOD.why||''})"));print('lod',st)
    bad=[] if st['g'] and st['t'][1]<st['t'][0]*.45 else ['lod not built']
    isl="__G.HALLLOD.h.geometry===__G.HALLLOD.g"
    if not bad:
      sp=await pg.evaluate(isl); print('spawn lod?',sp)
      if sp: bad.append('lod at spawn')
      for d,want in ((120,False),(320,True),(150,False)):
        await pg.evaluate(f"(()=>{{const c=__G.P.car;c.x={HX}+{d};c.z={HZ};c.h=Math.PI/2;c.vx=c.vz=0;c.speed=0;c.y=0;__G.snapCam()}})()");await pg.wait_for_timeout(2500)
        got=await pg.evaluate(isl);print('car at',d,'m lod?',got)
        if got!=want: bad.append(f'switch {d}')
      for t in (10,21):
        await pg.evaluate(f"__G.setTime({t})");await pg.wait_for_timeout(2500)
        for i,(a,d,y) in enumerate(VIEWS):
          A,B=map(img,await pg.evaluate(R+"(%f,%f,%f)"%(math.radians(a),d,y)))
          df=float((np.abs(A-B).sum(2)>30).mean());print(t,i,(a,d,y),'diff %.4f'%df)
          if i in (1,2): sx='_neg' if os.environ.get('THALLLOD_NEG') else '';Image.fromarray(A.astype('uint8')).save(f'/tmp/thalllod_{t}_{i}_full{sx}.png');Image.fromarray(B.astype('uint8')).save(f'/tmp/thalllod_{t}_{i}_lod{sx}.png')
          if df>.005: bad.append(f'diff {t}/{i}')
    print('ERR',errs[:3]); print('RESULT','FAIL' if bad or errs else 'PASS',bad)
    await b.close()
asyncio.run(main())
