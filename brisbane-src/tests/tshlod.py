# v203 gate: tree-crown shadow LOD (world.js TREE_SHLOD: near 320-tri crowns draw their 80-tri twin in the shadow pass only). Same session, same frame, on=false vs true, traffic hidden:
# renderer.info normally resets AFTER the shadow pass, so here autoReset is off for the measured frame: calls / tris = shadow pass + main pass.
# PASS when draw calls are equal, triangles drop >= 2 % at 2+ spots, and the images differ <= DIFF % of pixels (only shadow edges can move).
# SHOTS=<dir> writes shlod_<hr>_<spot>_{off,on}.png for a visual check.
import asyncio,os,base64
from playwright.async_api import async_playwright
URL=os.environ.get('B3D','file://'+os.path.abspath('dist/index.html'))
SPOTS=[('spawn',None),('park','-27.4648,153.0352,0.4'),('subs','-27.4835,153.0120,1.0'),('roma','-27.4627,153.0190,2.0'),('botanic','-27.4747,153.0300,1.2'),('victoria','-27.4560,153.0130,0.8')]
DIFF=float(os.environ.get('DIFF','2.0'))
AB="""(async()=>{const G=__G,R=G.renderer,c=G.camera,C=G.W.TREE_SHLOD,out={},img={};for(const md of ['off','on']){C.on=md==='on';
G.FOGCULL.begin(G.scene,c,false);R.info.autoReset=false;R.info.reset();R.render(G.scene,c);R.info.autoReset=true;G.FOGCULL.end();const i=R.info.render;let hi=0;for(const t of G.W.TREE_LOD)hi+=t.hi.visible?t.hi.count:0;out[md]={calls:i.calls,tris:i.triangles,hi};img[md]=R.domElement.toDataURL('image/png')}
C.on=true;const ld=s=>new Promise(r=>{const m=new Image();m.onload=()=>r(m);m.src=s});const [a,b]=[await ld(img.off),await ld(img.on)];const w=a.width,h=a.height;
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
        for k,v in img.items(): open(f"{os.environ['SHOTS']}/shlod_{hr}_{name}_{k}.png",'wb').write(base64.b64decode(v.split(',')[1]))
      sv=1-r['on']['tris']/max(1,r['off']['tris']); print(hr,name,r,'saved %.1f%%'%(100*sv))
      if r['on']['calls']!=r['off']['calls'] or r['diff']>DIFF: ok=False
      if sv>=.02: good+=1
    print('ERR',errs[:5])
    print('RESULT','PASS' if ok and good>=2 and not errs else 'FAIL','spots saving >=2%:',good)
    await b.close()
asyncio.run(main())
