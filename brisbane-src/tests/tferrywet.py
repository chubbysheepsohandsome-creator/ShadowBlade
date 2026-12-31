# v211 rain on the river ferries / speed boats (world.js WET_FERRY: each cloned Kenney boat's materials -> wetProp(clone)).
# PASS = no page/shader errors, all ferry meshes wetprop-wrapped (0 with ?wetferry=0), shared Kenney materials untouched,
# rain shot of a ferry darker with wetProp on (>= .5 mean), dry pair ~identical. Usage: B3D=url OUT=/tmp/ferrywet python3 tests/tferrywet.py
import asyncio,os,base64
from playwright.async_api import async_playwright
URL=os.environ.get('B3D','file://'+os.path.abspath('dist/index.html'))
FER="(__G.scene.children.filter(o=>o.isGroup&&o.userData.dir!==undefined&&o.userData.t!==undefined&&o.children.length))"
INFO="""(()=>{const F=%s;let n=0,w=0,sh=0;const mine=new Set();F.forEach(f=>f.traverse(o=>{if(o.isMesh){n++;const ms=[].concat(o.material);ms.forEach(m=>mine.add(m));if(ms.every(m=>m.customProgramCacheKey&&String(m.customProgramCacheKey()).endsWith('|wetprop')))w++}}));
 const K=__G.W.KIT&&__G.W.KIT.models;if(K)['boat_ship-small','boat_boat-speed-a'].forEach(k=>K[k]&&K[k].traverse(o=>{if(o.isMesh&&[].concat(o.material).some(m=>mine.has(m)))sh++}));return [F.length,n,w,sh]})()"""%FER
SHOT="""(async()=>{const f=%s[0];f.userData.t=.37;f.userData.dir=0;__G.setTime(13);__G.traffic.cars.forEach(v=>v.mesh&&(v.mesh.visible=false));f.updateMatrixWorld();const p=f.getWorldPosition(new (__G.camera.position.constructor)());
 const c=__G.P.car;c.x=p.x+25;c.z=p.z+25;__G.snapCam();await new Promise(r=>setTimeout(r,1500));f.updateMatrixWorld();f.getWorldPosition(p);const cam=__G.camera;cam.position.set(p.x+14,p.y+7,p.z+14);cam.lookAt(p.x,p.y+1.5,p.z);__G.renderer.render(__G.scene,cam);
 const cv=__G.renderer.domElement;const g=document.createElement('canvas');g.width=cv.width;g.height=cv.height;const x2=g.getContext('2d');x2.drawImage(cv,0,0);const W=cv.width,H=cv.height,d=x2.getImageData(W*.4|0,H*.35|0,W*.2|0,H*.3|0).data;let s=0;for(let i=0;i<d.length;i+=4)s+=.3*d[i]+.59*d[i+1]+.11*d[i+2];return [cv.toDataURL('image/png'),s/(d.length/4)]})()"""%FER
async def run(b,q,out,errs):
  pg=await b.new_page(viewport={'width':844,'height':390},has_touch=True)
  pg.on('pageerror',lambda e:errs.append(str(e)))
  pg.on('console',lambda m: errs.append(m.text[:200]) if m.type=='error' and 'Shader' in m.text else None)
  await pg.goto(URL+q);await pg.wait_for_timeout(14000)
  await pg.evaluate("document.getElementById('helpX').click(); __G.setRain(false); 0")
  info=await pg.evaluate(INFO); L={}
  for rain in (0,1):
    await pg.evaluate(f"__G.setRain({'true' if rain else 'false'})"); await pg.wait_for_timeout(7000)
    d,l=await pg.evaluate(SHOT); open(f'{out}/ferry_{"wet" if rain else "dry"}_{"off" if q else "on"}.png','wb').write(base64.b64decode(d.split(',')[1])); L[rain]=round(l,1)
  await pg.close(); return info,L
async def main():
  out=os.environ.get('OUT','/tmp/ferrywet');os.makedirs(out,exist_ok=True)
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    errs=[]; ioff,off=await run(b,'?wetferry=0',out,errs); ion,on=await run(b,'',out,errs)
    print('boats/meshes/wet/sharedTouched off',ioff,'on',ion); print('lum dry off/on',off[0],on[0],'wet off/on',off[1],on[1])
    ok=not errs and ion[0]==6 and ion[1]>0 and ion[2]==ion[1] and ioff[2]==0 and ion[3]==0 and off[1]-on[1]>=.5 and abs(off[0]-on[0])<3
    print('errors',errs); print('RESULT','PASS' if ok else 'FAIL'); await b.close()
asyncio.run(main())
