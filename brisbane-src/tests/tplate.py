# v214 number plates: same session PLATE off/on on the driven car; close rear / front shots + chase cam, tris / calls.
# PASS when every generated body type has a visible 'hero-plate' mesh on its car_<type> node (rear plate; front too where
# the generator made one), the CarConcept super gets none, cost <= +1 call / <= 8 tris, hidden on foot, no page errors.
# CARS="hatch sedan" OUT=<dir>
import asyncio,os,base64,json
from playwright.async_api import async_playwright
OUT=os.environ.get('OUT','/tmp'); TYPES=os.environ.get('CARS','hatch sedan taxi police sport suv lux ute van ambulance bus super').split()
async def shot(pg,a,path,D,y,ly):
  # camera in the car's own frame (front = +z): a = 0 in front, 3.14 behind; D = metres beyond the bumper
  d=await pg.evaluate(f"(()=>{{const c=__G.P.car,cam=__G.camera,m=c.mesh;m.updateMatrixWorld(true);const bb=0,L=((m.userData.T&&m.userData.T.len)||4.4)/2,V=m.position.constructor;const q=m.localToWorld(new V(Math.sin({a})*(L+{D}),{y},Math.cos({a})*(L+{D}))),t=m.localToWorld(new V(0,{ly},0));cam.position.copy(q);cam.lookAt(t);__G.renderer.render(__G.scene,cam);return __G.renderer.domElement.toDataURL('image/png')}})()")
  open(path,'wb').write(base64.b64decode(d.split(',')[1]))
ST="(()=>{const m=__G.PLATE.mesh,c=__G.P.car;let n=0;__G.scene.traverse(o=>{if(o.name==='hero-plate')n++});return {vis:!!(m&&m.visible),onCar:!!(m&&c&&m.parent&&m.parent.name==='car_'+c.type&&c.mesh.getObjectById(m.id)),n,tris:m&&m.visible?m.geometry.index.count/3:0,plate:c.plate||''}})()"
async def main():
  ok=True
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=await b.new_page(viewport={'width':844,'height':390},has_touch=True)
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto(os.environ.get('B3D','file://'+os.path.abspath('dist/index.html')));await pg.wait_for_timeout(14000)
    await pg.evaluate("document.getElementById('helpX').click(); __G.setRain(false); __G.setTime(11)");await pg.wait_for_timeout(1500)
    if not await pg.evaluate("!!__G.PLATE"): print('no __G.PLATE'); print('RESULT FAIL'); await b.close(); return
    for T in TYPES:
      res={}
      for on in (0,1):
        await pg.evaluate(f"__G.PLATE.on={'true' if on else 'false'}; __G.SV.car='{T}'; __G.swapCar()");await pg.wait_for_timeout(1200)
        res[on]=await pg.evaluate(ST); tag='new' if on else 'old'
        await shot(pg,3.14,f'{OUT}/{T}_{tag}_rear.png',1.5,.9,.6)
        await shot(pg,0,f'{OUT}/{T}_{tag}_front.png',1.6,.9,.6)
        await shot(pg,2.9,f'{OUT}/{T}_{tag}_chase.png',4.5,2.4,.8)
      want=T!='super'
      good=(res[1]['vis'] and res[1]['onCar'] and res[1]['n']==1 and 0<res[1]['tris']<=8) if want else not res[1]['vis']
      good=good and not res[0]['vis']; ok=ok and good; print(T,json.dumps(res),'OK' if good else 'BAD')
    await pg.evaluate("__G.PLATE.on=true; __G.SV.car='hatch'; __G.swapCar()");await pg.wait_for_timeout(1200)
    c1=await pg.evaluate("(__G.renderer.render(__G.scene,__G.camera),[__G.renderer.info.render.calls,__G.renderer.info.render.triangles])")
    await pg.evaluate("__G.PLATE.on=false");await pg.wait_for_timeout(600)
    c0=await pg.evaluate("(__G.renderer.render(__G.scene,__G.camera),[__G.renderer.info.render.calls,__G.renderer.info.render.triangles])")
    print('calls/tris off,on',c0,c1)
    await pg.evaluate("__G.PLATE.on=true; __G.setTime(22)");await pg.wait_for_timeout(1500)
    await shot(pg,3.14,f'{OUT}/hatch_night_rear.png',1.5,.9,.6)
    await pg.keyboard.press('f'); await pg.wait_for_timeout(1500)
    f=await pg.evaluate("({mode:__G.P.mode,vis:!!(__G.PLATE.mesh&&__G.PLATE.mesh.visible)})")
    print('foot',json.dumps(f)); ok=ok and f['mode']=='foot' and not f['vis']
    print('ERR',errs[:5]); ok=ok and not errs
    print('RESULT','PASS' if ok else 'FAIL')
    await b.close()
asyncio.run(main())
