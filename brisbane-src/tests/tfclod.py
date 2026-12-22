# v143 gate: far-car batches draw a meshopt-simplified copy of each part (vehicles.js FCLOD). Same frame rendered with the LOD off and on:
# PASS when the simplifier came up, calls never rise, triangles drop in total, images near-identical (diff <= 0.3 %), no page errors.
import asyncio,os,base64
from playwright.async_api import async_playwright
URL=os.environ.get('B3D','file://'+os.path.abspath('dist/index.html'))
SPOTS=[('cbd',None),('mall','-27.4689,153.0235,1.2'),('valley','-27.4570,153.0345,0.6'),('southbank','-27.4790,153.0225,2.0')]
AB="""(async()=>{const G=__G,R=G.renderer,c=G.camera,B=G.FARCAR,L=G.FCLOD,out={},img={};G.farCarSync(G.scene,c,G.inShadowBox);G.peds.sync(c,G.scene.fog.far);
for(const on of [false,true]){L.on=on;for(const b of B.B.values()){if(on){L.map.delete(b.src.uuid)}}for(const b of B.B.values())b.im.geometry=on?G.fcLodOf(b.src):b.src;
G.FOGCULL.begin(G.scene,c,false);R.render(G.scene,c);G.FOGCULL.end();const i=R.info.render;out[on?'on':'off']={calls:i.calls,tris:i.triangles};img[on]=R.domElement.toDataURL('image/png')}
out.n=B.n;out.ready=L.ready;
const ld=s=>new Promise(r=>{const m=new Image();m.onload=()=>r(m);m.src=s});const [a,b]=[await ld(img[false]),await ld(img[true])];const w=a.width,h=a.height;
const px=m=>{const cv=document.createElement('canvas');cv.width=w;cv.height=h;const x=cv.getContext('2d');x.drawImage(m,0,0);return x.getImageData(0,0,w,h).data};const A=px(a),Bb=px(b);let d=0;for(let k=0;k<A.length;k+=4)if(Math.abs(A[k]-Bb[k])+Math.abs(A[k+1]-Bb[k+1])+Math.abs(A[k+2]-Bb[k+2])>24)d++;
out.diff=+(100*d/(w*h)).toFixed(3);out.shot=img[true];out.shot0=img[false];return out})()"""
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=await b.new_page(viewport={'width':844,'height':390},has_touch=True)
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto(URL);await pg.wait_for_timeout(14000)
    await pg.evaluate("document.getElementById('helpX').click(); __G.setRain(false); __G.renderer.info.autoReset=true; __G.toggleCar()")
    ok=True;saved=0
    for hr in (11,21):
     await pg.evaluate(f"__G.setTime({hr})")
     for name,s in SPOTS:
      if s:
        la,lo,h=map(float,s.split(','))
        await pg.evaluate(f"(()=>{{const P=__G.P;const x=({lo}-153.0251)*111320*Math.cos(-27.4698*Math.PI/180),z=-({la}+27.4698)*111320;P.x=x;P.z=z;P.h={h};if(P.mode==='car'){{const c=P.car;c.x=x;c.z=z;c.h={h};c.vx=c.vz=0}}}})()")
      await pg.wait_for_timeout(3500)
      r=await pg.evaluate(AB); shot=r.pop('shot'); shot0=r.pop('shot0')
      if os.environ.get('SHOTS'):
        for t,sh in (('on',shot),('off',shot0)): open(f"{os.environ['SHOTS']}/fclod_{hr}_{name}_{t}.png",'wb').write(base64.b64decode(sh.split(',')[1]))
      print(hr,name,r)
      if not r['ready'] or r['on']['calls']>r['off']['calls'] or r['diff']>0.3: ok=False
      saved+=r['off']['tris']-r['on']['tris']
    await pg.wait_for_timeout(4000)
    st=await pg.evaluate("[__G.FCLOD.tris.map(Math.round),__G.FCLOD.map.size]")
    print('lod parts tris before/after, parts',st)
    print('ERR',errs[:5])
    print('RESULT','PASS' if ok and saved>0 and not errs else 'FAIL','saved tris total',saved)
    await b.close()
asyncio.run(main())
