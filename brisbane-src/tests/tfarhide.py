# v210 gate: far tree trunks hidden (world.js TREE_LOD_CFG.th: a 400 m tree tile wholly beyond d2 = 260 m draws no trunks — they are < 1 px wide
# there and fogged; -1 draw call per far tile). Same session, same frame, th off vs on, traffic hidden. 'far' = tiles whose trunk mesh is hidden.
# PASS when draw calls drop at 2+ spots, never rise, triangles do not rise, and the images differ <= 0.3 % of pixels (also from a raised camera).
# SHOTS=<dir> writes farhide_<hr>_<spot>_{off,on}.png for a visual check.
import asyncio,os,base64
from playwright.async_api import async_playwright
URL=os.environ.get('B3D','file://'+os.path.abspath('dist/index.html'))
SPOTS=[('spawn',None),('wheel','-27.4762,153.0212,2.4'),('park','-27.4648,153.0352,0.4'),('subs','-27.4835,153.0120,1.0'),('roma','-27.4627,153.0190,2.0')]
AB="""(async()=>{const G=__G,R=G.renderer,c=G.camera,C=G.W.TREE_LOD_CFG,th=C.th,out={},img={};for(const md of ['off','on']){C.th=md==='on';G.W.treeLOD(c.position.x,c.position.z,true);
G.FOGCULL.begin(G.scene,c,false);R.render(G.scene,c);G.FOGCULL.end();const i=R.info.render;let far=0;for(const t of G.W.TREE_LOD)if(t.tr&&!t.tr.visible)far++;out[md]={calls:i.calls,tris:i.triangles,far};img[md]=R.domElement.toDataURL('image/png')}
C.th=th;G.W.treeLOD(c.position.x,c.position.z,true);const ld=s=>new Promise(r=>{const m=new Image();m.onload=()=>r(m);m.src=s});const [a,b]=[await ld(img.off),await ld(img.on)];const w=a.width,h=a.height;
const px=m=>{const cv=document.createElement('canvas');cv.width=w;cv.height=h;const x=cv.getContext('2d');x.drawImage(m,0,0);return x.getImageData(0,0,w,h).data};const A=px(a),B=px(b);let d=0;for(let k=0;k<A.length;k+=4)if(Math.abs(A[k]-B[k])+Math.abs(A[k+1]-B[k+1])+Math.abs(A[k+2]-B[k+2])>24)d++;
out.diff=+(100*d/(w*h)).toFixed(3);out.img=img;return out})()"""
UP=AB.replace("out={},img={};","out={},img={};c.position.y+=70;c.lookAt(c.position.x+Math.sin(G.P.car.h)*300,0,c.position.z+Math.cos(G.P.car.h)*300);c.updateMatrixWorld();",1)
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
      for vw,q in (('eye',AB),('up',UP)):
       r=await pg.evaluate(q); img=r.pop('img')
       if os.environ.get('SHOTS'):
        for k,v in img.items(): open(f"{os.environ['SHOTS']}/farhide_{hr}_{name}_{vw}_{k}.png",'wb').write(base64.b64decode(v.split(',')[1]))
       sv=r['off']['calls']-r['on']['calls']; print(hr,name,vw,r,'calls saved',sv)
       if sv<0 or r['on']['tris']>r['off']['tris'] or r['diff']>0.3: ok=False
       if sv>=2 and vw=='eye': good+=1
    print('ERR',errs[:5])
    print('RESULT','PASS' if ok and good>=2 and not errs else 'FAIL','eye spots saving >=2 calls:',good)
    await b.close()
asyncio.run(main())
