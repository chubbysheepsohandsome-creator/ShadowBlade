# v136 gate: map-wide merged small props (traffic-light poles+heads, boundary barriers, sign posts, non-Kenney lamp poles; world.js NEARGB)
# v156: also the lamp heads (radius fog.far+30, they glow at night) and the street-name sign plates (12 vertices per name, k.vn).
# only draw the boxes within NEARKIT.R / fog.far+30 of the camera. Same frame rendered with NEARGB off and on (traffic hidden):
# PASS when calls never rise, triangles drop in total, images near-identical (diff <= 0.3 %), every box within 200 m is still drawn, no page errors.
import asyncio,os,base64
from playwright.async_api import async_playwright
URL=os.environ.get('B3D','file://'+os.path.abspath('dist/index.html'))
SPOTS=[('cbd',None),('mall','-27.4689,153.0235,1.2'),('valley','-27.4570,153.0345,0.6'),('southbank','-27.4790,153.0225,2.0'),('edge','-27.4390,153.0480,0.6')]
AB="""(async()=>{const G=__G,R=G.renderer,c=G.camera,B=G.NEARGB,out={},img={};for(const on of [false,true]){B.on=on;G.W.nearKit(c,G.scene.fog.far);G.W.farChunks(c,G.scene.fog.far);
G.FOGCULL.begin(G.scene,c,false);R.render(G.scene,c);G.FOGCULL.end();const i=R.info.render;out[on?'on':'off']={calls:i.calls,tris:i.triangles};img[on]=R.domElement.toDataURL('image/png')}
let miss=0,near=0;const cx=c.position.x,cz=c.position.z;for(const m of B.list){const k=m.userData.ng,it=k.it,a=m.geometry.index.array,dr=m.geometry.drawRange.count,inc=new Set();for(let j=0;j<dr;j+=k.vn)inc.add(a[j]);
 for(let i=0;i<it.length;i+=5){if(Math.hypot(it[i]-cx,it[i+2]-cz)<200){near++;if(!inc.has(it[i+4]))miss++}}}
out.near=near;out.miss=miss;out.drawn=B.list.map(m=>m.userData.ng.n+'/'+m.userData.ng.all).join(' ');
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
    for hr,rain in ((11,0),(21,0),(21,1)):
     await pg.evaluate(f"__G.setTime({hr}); __G.setRain({'true' if rain else 'false'})")
     for name,s in SPOTS:
      if s:
        la,lo,h=map(float,s.split(','))
        await pg.evaluate(f"(()=>{{const P=__G.P;const x=({lo}-153.0251)*111320*Math.cos(-27.4698*Math.PI/180),z=-({la}+27.4698)*111320;P.x=x;P.z=z;P.h={h};if(P.mode==='car'){{const c=P.car;c.x=x;c.z=z;c.h={h};c.vx=c.vz=0}}}})()")
      await pg.wait_for_timeout(3500)
      await pg.evaluate("__G.traffic.cars.forEach(v=>v.mesh&&(v.mesh.visible=false))")
      r=await pg.evaluate(AB); shot=r.pop('shot'); shot0=r.pop('shot0')
      if os.environ.get('SHOTS'):
        for t,sh in (('on',shot),('off',shot0)): open(f"{os.environ['SHOTS']}/neargb_{hr}{'r' if rain else ''}_{name}_{t}.png",'wb').write(base64.b64decode(sh.split(',')[1]))
      print(hr,'rain' if rain else '',name,r)
      if r['on']['calls']>r['off']['calls'] or r['diff']>0.3 or r['miss']: ok=False
      saved+=r['off']['tris']-r['on']['tris']
    await pg.wait_for_timeout(3000)
    print('ERR',errs[:5])
    print('RESULT','PASS' if ok and saved>0 and not errs else 'FAIL','saved tris total',saved)
    await b.close()
asyncio.run(main())
