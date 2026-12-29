# Rain on props (v191 extras.js wetProp): palms, Kenney lamp poles, traffic lights / street furniture.
# Same spots rendered in rain with ?wetprop=0 and with the default build, plus a dry pair.
# PASS = no page/shader errors, rain spots on average >= .8 darker with wetProp on (none brighter by > .5), dry pair ~identical (crop noise: peds/clouds). Usage: B3D=url OUT=/tmp/propwet python3 tests/tpropwet.py
import asyncio,os,base64
from playwright.async_api import async_playwright
URL=os.environ.get('B3D','file://'+os.path.abspath('dist/index.html'))
PICK = """(()=>{const out=[];const M=new __G.THREE_M();let n=0;
 __G.scene.traverse(o=>{if(n>=3||!o.isInstancedMesh||o.userData.ck!=='palm')return;for(let i=0;i<o.count&&n<3;i+=Math.max(1,o.count/3|0)){o.getMatrixAt(i,M);const x=M.elements[12],z=M.elements[14];if(Math.hypot(x,z)<4000){out.push(['palm',x,z,5]);n++}}});
 const L=__G.W.LAMPS.filter(l=>l[1]<.5);for(let k=0;k<3;k++){const l=L[(k*977+31)%L.length];out.push(['lamp',l[0],l[2],4.5])}
 return out})()"""
SHOT = """(async()=>{{__G.setTime(13);const c=__G.P.car;c.x={x}+30;c.z={z}+30;c.vx=c.vz=0;c.speed=0;__G.snapCam();
 await new Promise(r=>setTimeout(r,2200));__G.traffic.cars.forEach(v=>v.mesh&&(v.mesh.visible=false));const cam=__G.camera;
 cam.position.set({x}+6.5,2.6,{z}+6.5);cam.lookAt({x},{y},{z});__G.renderer.render(__G.scene,cam);
 const cv=__G.renderer.domElement;const g=document.createElement('canvas');g.width=cv.width;g.height=cv.height;const x2=g.getContext('2d');x2.drawImage(cv,0,0);
 const W=cv.width,H=cv.height,d=x2.getImageData(W*.46|0,H*.3|0,W*.08|0,H*.6|0).data;let s=0;for(let i=0;i<d.length;i+=4)s+=.3*d[i]+.59*d[i+1]+.11*d[i+2];
 return [cv.toDataURL('image/png'),s/(d.length/4)]}})()"""
async def run(b,q,out,errs):
  pg=await b.new_page(viewport={'width':844,'height':390},has_touch=True)
  pg.on('pageerror',lambda e:errs.append(str(e)))
  pg.on('console',lambda m: errs.append(m.text[:200]) if m.type=='error' and 'Shader' in m.text else None)
  await pg.goto(URL+q);await pg.wait_for_timeout(14000)
  await pg.evaluate("document.getElementById('helpX').click(); __G.setRain(false); __G.THREE_M=__G.camera.matrix.constructor; 0")
  pts=await pg.evaluate(PICK); L={}
  for rain in (0,1):
    await pg.evaluate(f"__G.setRain({'true' if rain else 'false'})"); await pg.wait_for_timeout(7000)
    for i,(k,x,z,y) in enumerate(pts):
      d,l=await pg.evaluate(SHOT.format(x=x,z=z,y=y))
      open(f'{out}/p{i}_{k}_{"wet" if rain else "dry"}_{"off" if q else "on"}.png','wb').write(base64.b64decode(d.split(',')[1]))
      L[(i,rain)]=round(l,1)
  await pg.close(); return pts,L
async def main():
  out=os.environ.get('OUT','/tmp/propwet');os.makedirs(out,exist_ok=True)
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    errs=[]
    pts,off=await run(b,'?wetprop=0',out,errs); _,on=await run(b,'',out,errs)
    print('spots',[(k,round(x),round(z)) for k,x,z,y in pts])
    ok=bool(pts) and not errs
    for i,(k,*_) in enumerate(pts):
      print(i,k,'dry off/on',off[(i,0)],on[(i,0)],'wet off/on',off[(i,1)],on[(i,1)])
      if on[(i,1)]>off[(i,1)]+.5 or abs(on[(i,0)]-off[(i,0)])>8: ok=False
    md=sum(off[(i,1)]-on[(i,1)] for i in range(len(pts)))/max(1,len(pts)); print('mean wet drop',round(md,2))
    if md<.8: ok=False
    print('errors',errs)
    print('RESULT', 'PASS' if ok else 'FAIL')
    await b.close()
asyncio.run(main())
