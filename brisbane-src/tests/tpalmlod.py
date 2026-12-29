# v193 gate: palm LOD (world.js PALM_LOD_CFG: South Bank palms farther than d = 90 m use a ~160-tri low model, same material). Same session, same frame, d=0 (all full) vs d=90, traffic hidden:
# PASS when palms save triangles (>= 2 % at 1+ spot (palms are only seen around South Bank)), draw calls rise by <= 4, no palm within 80 m is low, and the images differ <= 0.3 % of pixels.
# SHOTS=<dir> writes palmlod_<hr>_<spot>_{off,on}.png for a visual check.
import asyncio,os,base64
from playwright.async_api import async_playwright
URL=os.environ.get('B3D','file://'+os.path.abspath('dist/index.html'))
SPOTS=[('spawn',None),('wheel','-27.4762,153.0212,2.4'),('w2','-27.4745,153.0200,2.8'),('w3','-27.4755,153.0225,3.6'),('w4','-27.4780,153.0190,2.0'),('w5','-27.4740,153.0215,2.6')]
AB="""(async()=>{const G=__G,R=G.renderer,c=G.camera,C=G.W.PALM_LOD_CFG,tf=C.d,out={},img={};for(const md of ['off','on']){C.d=md==='on'?tf:0;G.W.treeLOD(c.position.x,c.position.z,true);
G.FOGCULL.begin(G.scene,c,false);R.render(G.scene,c);G.FOGCULL.end();const i=R.info.render;let far=0,near=0;const cx=c.position.x,cz=c.position.z;for(const t of G.W.PALM_LOD){far+=t.lo.count;const a=t.lo.instanceMatrix.array;for(let j=0;j<t.lo.count;j++)if(Math.hypot(a[j*16+12]-cx,a[j*16+14]-cz)<80)near++}out[md]={calls:i.calls,tris:i.triangles,far,near};img[md]=R.domElement.toDataURL('image/png')}
C.d=tf;G.W.treeLOD(c.position.x,c.position.z,true);const ld=s=>new Promise(r=>{const m=new Image();m.onload=()=>r(m);m.src=s});const [a,b]=[await ld(img.off),await ld(img.on)];const w=a.width,h=a.height;
const px=m=>{const cv=document.createElement('canvas');cv.width=w;cv.height=h;const x=cv.getContext('2d');x.drawImage(m,0,0);return x.getImageData(0,0,w,h).data};const A=px(a),B=px(b);let d=0;for(let k=0;k<A.length;k+=4)if(Math.abs(A[k]-B[k])+Math.abs(A[k+1]-B[k+1])+Math.abs(A[k+2]-B[k+2])>24)d++;
out.diff=+(100*d/(w*h)).toFixed(3);out.img=img;return out})()"""
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=await b.new_page(viewport={'width':844,'height':390},has_touch=True)
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto(URL);await pg.wait_for_timeout(14000)
    await pg.evaluate("document.getElementById('helpX').click(); __G.setRain(false); __G.renderer.info.autoReset=true")
    ok=True;good=0
    for hr in (11,18.4):
     await pg.evaluate(f"__G.setTime({hr})")
     for name,s in SPOTS:
      if s:
        la,lo,h=map(float,s.split(','))
        await pg.evaluate(f"(()=>{{const c=__G.P.car;const x=({lo}-153.0251)*111320*Math.cos(-27.4698*Math.PI/180),z=-({la}+27.4698)*111320;c.x=x;c.z=z;c.h={h};c.vx=c.vz=0;c.y=0}})()")
      await pg.wait_for_timeout(3000)
      await pg.evaluate("__G.traffic.cars.forEach(v=>v.mesh&&(v.mesh.visible=false))")
      r=await pg.evaluate(AB); img=r.pop('img')
      if os.environ.get('SHOTS'):
        for k,v in img.items(): open(f"{os.environ['SHOTS']}/palmlod_{hr}_{name}_{k}.png",'wb').write(base64.b64decode(v.split(',')[1]))
      sv=1-r['on']['tris']/max(1,r['off']['tris']); print(hr,name,r,'saved %.1f%%'%(100*sv))
      if r['on']['calls']>r['off']['calls']+4 or r['diff']>0.3 or r['on']['near']>0: ok=False
      if sv>=.02: good+=1
    print('ERR',errs[:5])
    print('RESULT','PASS' if ok and good>=1 and not errs else 'FAIL','spots saving >=2%:',good)
    await b.close()
asyncio.run(main())
