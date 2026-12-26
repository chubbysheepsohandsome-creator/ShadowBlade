# v170 gate: far tree crowns (world.js TREE_LOD_CFG.d2). Same session, same frame, d2 = 0 (off) vs on, traffic hidden:
# PASS when the far swap saves triangles (>= 4 % at 2+ spots), draw calls do not rise, and the images differ <= 0.6 % of pixels.
# SHOTS=<dir> writes fartree_<hr>_<spot>_{off,on}.png for a visual check.
import asyncio,os,base64
from playwright.async_api import async_playwright
URL=os.environ.get('B3D','file://'+os.path.abspath('dist/index.html'))
SPOTS=[('spawn',None),('wheel','-27.4762,153.0212,2.4'),('park','-27.4648,153.0352,0.4'),('subs','-27.4835,153.0120,1.0')]
AB="""(async()=>{const G=__G,R=G.renderer,c=G.camera,C=G.W.TREE_LOD_CFG,d2=C.d2,out={},img={};for(const md of ['off','on']){C.d2=md==='on'?d2:0;G.W.treeLOD(c.position.x,c.position.z,true);
G.FOGCULL.begin(G.scene,c,false);R.render(G.scene,c);G.FOGCULL.end();const i=R.info.render;let far=0;for(const t of G.W.TREE_LOD)if(t.lo.geometry===t.g0&&t.lo.visible)far+=t.lo.count;out[md]={calls:i.calls,tris:i.triangles,far};img[md]=R.domElement.toDataURL('image/png')}
C.d2=d2;G.W.treeLOD(c.position.x,c.position.z,true);const ld=s=>new Promise(r=>{const m=new Image();m.onload=()=>r(m);m.src=s});const [a,b]=[await ld(img.off),await ld(img.on)];const w=a.width,h=a.height;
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
        for k,v in img.items(): open(f"{os.environ['SHOTS']}/fartree_{hr}_{name}_{k}.png",'wb').write(base64.b64decode(v.split(',')[1]))
      sv=1-r['on']['tris']/max(1,r['off']['tris']); print(hr,name,r,'saved %.1f%%'%(100*sv))
      if r['on']['calls']>r['off']['calls'] or r['diff']>0.6: ok=False
      if sv>=.04: good+=1
    print('ERR',errs[:5])
    print('RESULT','PASS' if ok and good>=2 and not errs else 'FAIL','spots saving >=4%:',good)
    await b.close()
asyncio.run(main())
