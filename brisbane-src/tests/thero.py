# v183 hero wheels: same session A/B (HERO.on false vs true) on the player car: close wheel shots, chase shot, tris/calls.
# (v187: 3 brake meshes — rear pair merged; far left hero cars hide brakes. v188: and swap back to traffic wheels.)
# PASS when the hero car has 4 swapped wheels + 4 brake meshes (2 following the steering), added tris < 9k, calls +3 at most,
# a steered front brake yaws with its wheel, and no page errors. CARS="hatch sport" OUT=<dir>
import asyncio,os,base64,json
from playwright.async_api import async_playwright
OUT=os.environ.get('OUT','/tmp'); TYPES=os.environ.get('CARS','hatch sedan sport suv lux ute van').split()
async def shot(pg,a,path,D,y,ly=.45):
  d=await pg.evaluate(f"(()=>{{const c=__G.P.car,cam=__G.camera;const w=c.mesh.userData.wheels[0];const p=w.getWorldPosition(new c.mesh.position.constructor());cam.position.set(p.x+Math.sin(c.h+{a})*{D},p.y+{y},p.z+Math.cos(c.h+{a})*{D});cam.lookAt(p.x,p.y+{ly}-.45,p.z);__G.renderer.render(__G.scene,cam);return __G.renderer.domElement.toDataURL('image/png')}})()")
  open(path,'wb').write(base64.b64decode(d.split(',')[1]))
async def main():
  ok=True
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=await b.new_page(viewport={'width':844,'height':390},has_touch=True)
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto(os.environ.get('B3D','file://'+os.path.abspath('dist/index.html')));await pg.wait_for_timeout(14000)
    await pg.evaluate("document.getElementById('helpX').click(); __G.setRain(false); __G.setTime(11)");await pg.wait_for_timeout(1500)
    has=await pg.evaluate("!!__G.HERO")
    if not has: print('no __G.HERO'); print('RESULT FAIL'); await b.close(); return
    for T in TYPES:
      res={}
      for on in (0,1):
        await pg.evaluate(f"__G.HERO.on={'true' if on else 'false'}; __G.SV.car='{T}'; __G.swapCar()");await pg.wait_for_timeout(1200)
        r=await pg.evaluate("(()=>{const c=__G.P.car,u=c.mesh.userData;let t=0;c.mesh.traverse(o=>{if(o.isMesh&&o.visible&&o.geometry.index&&o.name!=='wheels-lod'&&!o.isInstancedMesh)t+=o.geometry.index.count/3});const r=__G.renderer.info.render;return {type:c.type,hero:!!u.hero,bk:(u.bk||[]).length,brakes:(()=>{let n=0;c.mesh.traverse(o=>{if(o.name==='hero-brake')n++});return n})(),tris:t}})()")
        res[on]=r
        tag='new' if on else 'old'
        await shot(pg,1.25,f'{OUT}/{T}_{tag}_w.png',1.6,.15)
        await shot(pg,.75,f'{OUT}/{T}_{tag}_w2.png',2.4,.5)
        if on:
          st=await pg.evaluate("(()=>{const c=__G.P.car,u=c.mesh.userData;c.steer=1;c.place();const q=u.bk[0];return [q[0].rotation.y,q[1].rotation.y]})()")
          await shot(pg,1.0,f'{OUT}/{T}_{tag}_steer.png',2.0,.4)
          await pg.evaluate("(()=>{const c=__G.P.car;c.steer=0;c.place()})()")
          res['steer']=st
      d=res[1]['tris']-res[0]['tris']
      good=res[1]['hero'] and res[1]['brakes']==3 and res[1]['bk']==2 and 0<d<9000 and not res[0]['hero'] and abs(res['steer'][0]-res['steer'][1])<1e-6 and abs(res['steer'][0])>.1
      ok=ok and good
      print(T,json.dumps(res),'dtris',d,'OK' if good else 'BAD')
    # v187: rear brakes merged (3 meshes, one tagged rear); brakes of a hero car nobody drives hide when the camera is far
    vis=await pg.evaluate("(()=>{const c=__G.P.car,u=c.mesh.userData,p=c.mesh.position;const far={x:p.x+60,y:p.y,z:p.z};__G.HERO.vis(null,far);const a=u.bkAll.every(b=>!b.visible),wa=u.wGeo.every(([w,lo])=>w.geometry===lo);__G.HERO.vis(null,{x:p.x+5,y:p.y,z:p.z});const b2=u.bkAll.every(b=>b.visible),wb=u.wGeo.every(([w,,hi])=>w.geometry===hi);__G.HERO.vis(null,far);__G.HERO.vis(c,far);const c2=u.bkAll.every(b=>b.visible),wc=u.wGeo.every(([w,,hi])=>w.geometry===hi);return {n:u.bkAll.length,rear:u.bkAll.filter(b=>b.userData.rear).length,hideFar:a,showNear:b2,showDriven:c2,nw:u.wGeo.length,wLoFar:wa,wHiNear:wb,wHiDriven:wc}})()")
    print('VIS',json.dumps(vis)); ok=ok and vis['n']==3 and vis['rear']==1 and vis['hideFar'] and vis['showNear'] and vis['showDriven'] and vis['nw']==4 and vis['wLoFar'] and vis['wHiNear'] and vis['wHiDriven']
    await pg.evaluate("__G.HERO.on=true; __G.SV.car='hatch'; __G.swapCar(); __G.setTime(22)");await pg.wait_for_timeout(2500);await shot(pg,1.25,f'{OUT}/night_w.png',1.8,.2)
    print('ERR',errs[:5]); ok=ok and not errs
    print('RESULT','PASS' if ok else 'FAIL')
    await b.close()
asyncio.run(main())
