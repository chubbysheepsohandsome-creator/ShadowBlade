# v203 rain on the river-bank gravel strip (world.js WET_BANK: bank planarMat wrapped by wetProp).
# Same spots rendered in rain with ?wetbank=0 and with the default build, plus a dry pair.
# PASS = no page/shader errors, rain spots on average >= .8 darker with wetProp on (none brighter by > .5), dry pair ~identical (crop noise: peds/clouds). Usage: B3D=url OUT=/tmp/bankwet python3 tests/tbankwet.py
import asyncio,os,base64
from playwright.async_api import async_playwright
URL=os.environ.get('B3D','file://'+os.path.abspath('dist/index.html'))
PICK = """(()=>{const out=[];let m=null;__G.scene.traverse(o=>{if(!m&&o.isMesh&&o.userData.ck==='bank'&&o.geometry.attributes.position.count>600)m=o});if(!m)return out;
 const p=m.geometry.attributes.position;m.updateMatrixWorld();const v=new (__G.camera.position.constructor)();for(let k=0;k<3;k++){v.fromBufferAttribute(p,((k*0.31+0.1)*p.count|0));v.applyMatrix4(m.matrixWorld);out.push(['bank',v.x,v.z,v.y])}
 return out})()"""
SHOT = """(async()=>{{__G.setTime(13);const c=__G.P.car;c.x={x}+30;c.z={z}+30;c.vx=c.vz=0;c.speed=0;__G.snapCam();
 await new Promise(r=>setTimeout(r,2200));__G.traffic.cars.forEach(v=>v.mesh&&(v.mesh.visible=false));const cam=__G.camera;
 cam.position.set({x}+5,{y}+3.5,{z}+5);cam.lookAt({x},{y},{z});__G.renderer.render(__G.scene,cam);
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
  out=os.environ.get('OUT','/tmp/bankwet');os.makedirs(out,exist_ok=True)
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    errs=[]
    pts,off=await run(b,'?wetbank=0',out,errs); _,on=await run(b,'',out,errs)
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
