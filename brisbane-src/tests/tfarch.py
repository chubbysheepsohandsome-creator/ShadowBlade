# v88 gate: far-chunk merge (world.js FARCH); v94 adds the 4x4 level (mode 'g2' = 2x2 only, for comparison). Same frame rendered with the merge off and on (traffic hidden):
# PASS when the merge saves draw calls, triangles rise < max(5%, 20k) (v108: absolute floor, FARCH.xb is an absolute 15k budget and v108 cut ~75k lamp tris from the base), and the two images are (near) pixel-identical.
import asyncio,os,base64
from playwright.async_api import async_playwright
URL=os.environ.get('B3D','file://'+os.path.abspath('dist/index.html'))
SPOTS=[('cbd',None),('wheel','-27.4762,153.0212,2.4'),('story','-27.4648,153.0352,0.4'),('subs','-27.4835,153.0120,1.0')]
AB="""(async()=>{const G=__G,R=G.renderer,c=G.camera,F=G.W.FARCH,out={},img={};for(const md of ['off','g2','on']){const on=md!=='off';F.on=on;F.big=md==='on';G.W.farChunks(c,G.scene.fog.far);
G.FOGCULL.begin(G.scene,c,false);R.render(G.scene,c);G.FOGCULL.end();const i=R.info.render;out[md]={calls:i.calls,tris:i.triangles,merged:F.merged,big4:F.big4};if(md!=='g2')img[on]=R.domElement.toDataURL('image/png')}
F.on=true;F.big=true;const ld=s=>new Promise(r=>{const m=new Image();m.onload=()=>r(m);m.src=s});const [a,b]=[await ld(img[false]),await ld(img[true])];const w=a.width,h=a.height;
const px=m=>{const cv=document.createElement('canvas');cv.width=w;cv.height=h;const x=cv.getContext('2d');x.drawImage(m,0,0);return x.getImageData(0,0,w,h).data};const A=px(a),B=px(b);let d=0;for(let k=0;k<A.length;k+=4)if(Math.abs(A[k]-B[k])+Math.abs(A[k+1]-B[k+1])+Math.abs(A[k+2]-B[k+2])>24)d++;
out.diff=+(100*d/(w*h)).toFixed(3);out.shot=img[true];return out})()"""
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=await b.new_page(viewport={'width':844,'height':390},has_touch=True)
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto(URL);await pg.wait_for_timeout(14000)
    await pg.evaluate("document.getElementById('helpX').click(); __G.setRain(false); __G.renderer.info.autoReset=true")
    ok=True;saved=0
    for hr in (10,21):
     await pg.evaluate(f"__G.setTime({hr})")
     for name,s in SPOTS:
      if s:
        la,lo,h=map(float,s.split(','))
        await pg.evaluate(f"(()=>{{const c=__G.P.car;const x=({lo}-153.0251)*111320*Math.cos(-27.4698*Math.PI/180),z=-({la}+27.4698)*111320;c.x=x;c.z=z;c.h={h};c.vx=c.vz=0;c.y=0;__G.snapCam&&__G.snapCam()}})()")  # v182: snap the chase cam, else the view after 3 s depends on frame rate (camera still flying in from spawn)
      await pg.wait_for_timeout(3000)
      await pg.evaluate("__G.traffic.cars.forEach(v=>v.mesh&&(v.mesh.visible=false))")
      r=await pg.evaluate(AB); shot=r.pop('shot')
      if os.environ.get('SHOTS'): open(f"{os.environ['SHOTS']}/farch_{hr}_{name}.png",'wb').write(base64.b64decode(shot.split(',')[1]))
      print(hr,name,r)
      if r['on']['calls']>r['off']['calls'] or r['on']['tris']-r['off']['tris']>max(r['off']['tris']*.05,20000) or r['diff']>0.5: ok=False
      saved+=r['off']['calls']-r['on']['calls']
    print('ERR',errs[:5])
    print('RESULT','PASS' if ok and saved>0 and not errs else 'FAIL','saved calls total',saved)
    await b.close()
asyncio.run(main())
