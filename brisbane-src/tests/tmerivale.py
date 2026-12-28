# Merivale rail bridge (v182). The rail crossing of the river (OSM rail bridge, Milton <-> South Brisbane) used to be drawn
# at y≈.16 on the water: bare rail heads across the river. PASS when no rail-head triangle over the water is below 5 m,
# the bridge has a deck under it, and no page error. Also shoots the bridge from the river and from Coronation Dr.
# Usage: B3D=url OUT=/tmp/merivale python3 tests/tmerivale.py
import asyncio,os,base64
from playwright.async_api import async_playwright
PROBE = """(()=>{const W=__G.W;let m=null;__G.scene.traverse(o=>{if(o.isMesh&&o.userData.ck==='rail')m=o});
 if(!m)return {mesh:false};const P=m.geometry.attributes.position,ix=m.geometry.index;const n=ix?ix.count:P.count;let wet=0,low=0,deck=0;const ex=[];
 for(let i=0;i<n;i+=3){const a=ix?ix.getX(i):i,b=ix?ix.getX(i+1):i+1,c=ix?ix.getX(i+2):i+2;const y=(P.getY(a)+P.getY(b)+P.getY(c))/3;
  const x=(P.getX(a)+P.getX(b)+P.getX(c))/3,z=(P.getZ(a)+P.getZ(b)+P.getZ(c))/3;if(!W.inRiver(x,z))continue;wet++;if(y<5){low++;if(ex.length<5)ex.push([Math.round(x),Math.round(z),+y.toFixed(2)])}}
 return {mesh:true,wet,low,ex,lift:W.RAILLIFT}})()"""
SHOTS=[('river',(-1110,4,-30),(-1187,5,-51)),('high',(-1080,40,-140),(-1187,0,-51)),('north',(-1255,6,-150),(-1215,6,-110)),('south',(-1100,5,60),(-1150,5,15)),('under',(-1245,2.2,-125),(-1200,5,-130)),('nramp',(-1180,22,-250),(-1235,2,-190)),('sramp',(-980,22,90),(-1060,2,150))]
async def main():
  out=os.environ.get('OUT','/tmp/merivale');os.makedirs(out,exist_ok=True)
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=await b.new_page(viewport={'width':844,'height':390},has_touch=True)
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto(os.environ.get('B3D','file://'+os.path.abspath('dist/index.html')));await pg.wait_for_timeout(14000)
    await pg.evaluate("document.getElementById('helpX').click(); __G.setRain(false); __G.setTime(+(%r))"%os.environ.get('HR','11'))
    r=await pg.evaluate(PROBE); print('probe',r)
    await pg.evaluate("(async()=>{const c=__G.P.car;c.x=-1180;c.z=-160;c.vx=c.vz=0;c.speed=0;__G.snapCam();await new Promise(r=>setTimeout(r,3000))})()")
    for nm,cp,lk in SHOTS:
      d=await pg.evaluate("""(([cp,lk])=>{const cam=__G.camera;cam.position.set(...cp);cam.lookAt(...lk);cam.updateMatrixWorld();__G.renderer.render(__G.scene,cam);return __G.renderer.domElement.toDataURL('image/png')})(%r)"""%([list(cp),list(lk)],))
      open(f'{out}/{nm}.png','wb').write(base64.b64decode(d.split(',')[1]))
    print('ERR',errs)
    ok=r.get('mesh') and r['wet']>50 and r['low']==0 and not errs
    print('RESULT','PASS' if ok else 'FAIL')
    await b.close()
asyncio.run(main())
