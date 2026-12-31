# Plaza paver texture shots (planar_walk whose map is named 'pavers'): camera at eye height above footpath (planar_walk) faces, 5 spots >=300 m apart, day + dusk.
# Usage: B3D=url OUT=/tmp/sw python3 tests/tplaza.py   (prints page errors + texture stats; look at the PNGs yourself)
import asyncio,os,base64
from playwright.async_api import async_playwright
PICK = """(()=>{const out=[];
 __G.scene.traverse(o=>{if(!o.isMesh||!o.geometry||!o.geometry.attributes.position||!o.material||!o.material.customProgramCacheKey)return;if(o.material.customProgramCacheKey()!=='planar_walk'||!o.material.map||o.material.map.name!=='pavers')return;
  const g=o.geometry,P=g.attributes.position;o.updateMatrixWorld();const e=o.matrixWorld.elements;
  for(let i=0;i<P.count;i+=97){const px=P.getX(i),py=P.getY(i),pz=P.getZ(i);const v={x:e[0]*px+e[4]*py+e[8]*pz+e[12],y:e[1]*px+e[5]*py+e[9]*pz+e[13],z:e[2]*px+e[6]*py+e[10]*pz+e[14]};if(Math.hypot(v.x,v.z)>2500)continue;if(out.some(([u,y,w])=>Math.hypot(u-v.x,w-v.z)<300))continue;out.push([v.x,v.y,v.z]);if(out.length>=6)break}});
 return out})()"""
async def main():
  out=os.environ.get('OUT','/tmp/pz');os.makedirs(out,exist_ok=True)
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=await b.new_page(viewport={'width':844,'height':390},has_touch=True)
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto(os.environ.get('B3D','file://'+os.path.abspath('dist/index.html')));await pg.wait_for_timeout(14000)
    await pg.evaluate("document.getElementById('helpX').click(); __G.setRain(false);")
    pts=await pg.evaluate(PICK); print('spots',[[round(a) for a in q] for q in pts])
    for i,(x,y,z) in enumerate(pts[:6]):
      for tn,tm in [('d',10.5),('k',18.3)]:
        d=await pg.evaluate(f"""(async()=>{{__G.setTime({tm});const c=__G.P.car;c.x={x}+25;c.z={z}+25;c.vx=c.vz=0;c.speed=0;__G.snapCam();
          await new Promise(r=>setTimeout(r,2500));const cam=__G.camera;cam.position.set({x}+3.2,{y}+1.7,{z}+2.4);cam.lookAt({x}-1,{y},{z}-.8);__G.renderer.render(__G.scene,cam);
          return __G.renderer.domElement.toDataURL('image/png')}})()""")
        open(f'{out}/pz{i}_{tn}.png','wb').write(base64.b64decode(d.split(',')[1]))
    print('errors',errs)
    await b.close()
asyncio.run(main())
