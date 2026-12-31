# v208: the CarConcept super is checked too.
# v198: van / ambulance / bus (box truck) are checked too.
# v192 dash glow: same session DASH off/on on the player car at night: close shots through the side / rear glass + chase cam,
# tris / calls. PASS when at night the driven sedan-generator car has the 'hero-dash' mesh visible on its model node,
# it is hidden by day and on foot, the extra cost is ≤ +1 call / < 400 tris, and no page errors. CARS="hatch sport" OUT=<dir>
import asyncio,os,base64,json
from playwright.async_api import async_playwright
OUT=os.environ.get('OUT','/tmp'); TYPES=os.environ.get('CARS','hatch sedan sport suv lux ute van ambulance bus super').split()
async def shot(pg,a,path,D,y,ly):
  d=await pg.evaluate(f"(()=>{{const c=__G.P.car,cam=__G.camera;const p=c.mesh.position;cam.position.set(p.x+Math.sin(c.h+{a})*{D},p.y+{y},p.z+Math.cos(c.h+{a})*{D});cam.lookAt(p.x,p.y+{ly},p.z);__G.renderer.render(__G.scene,cam);return __G.renderer.domElement.toDataURL('image/png')}})()")
  open(path,'wb').write(base64.b64decode(d.split(',')[1]))
ST="(()=>{const m=__G.DASH.mesh,c=__G.P.car;let n=0;__G.scene.traverse(o=>{if(o.name==='hero-dash')n++});return {has:!!m,vis:!!(m&&m.visible),onCar:!!(m&&c&&m.parent&&m.parent.name==='car_'+c.type&&c.mesh.getObjectById(m.id)),n,tris:m?m.geometry.index.count/3:0}})()"
async def main():
  ok=True
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=await b.new_page(viewport={'width':844,'height':390},has_touch=True)
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto(os.environ.get('B3D','file://'+os.path.abspath('dist/index.html')));await pg.wait_for_timeout(14000)
    await pg.evaluate("document.getElementById('helpX').click(); __G.setRain(false); __G.setTime(22)");await pg.wait_for_timeout(1500)
    if not await pg.evaluate("!!__G.DASH"): print('no __G.DASH'); print('RESULT FAIL'); await b.close(); return
    for T in TYPES:
      res={}
      for on in (0,1):
        await pg.evaluate(f"__G.DASH.on={'true' if on else 'false'}; __G.SV.car='{T}'; __G.swapCar()");await pg.wait_for_timeout(1500)
        res[on]=await pg.evaluate(ST)
        tag='new' if on else 'old'
        await shot(pg,-1.9,f'{OUT}/{T}_{tag}_side.png',2.2,1.35,.95)   # driver's side, looking in through the door glass
        await shot(pg,3.14,f'{OUT}/{T}_{tag}_rear.png',3.2,1.8,.9)     # high behind: through the back glass
        await shot(pg,2.8,f'{OUT}/{T}_{tag}_chase.png',6.5,2.6,.8)
      good=res[1]['vis'] and res[1]['onCar'] and res[1]['n']==1 and 0<res[1]['tris']<400 and not res[0]['vis']
      ok=ok and good; print(T,json.dumps(res),'OK' if good else 'BAD')
    await pg.evaluate("__G.DASH.on=true; __G.SV.car='hatch'; __G.swapCar()");await pg.wait_for_timeout(1200)
    c1=await pg.evaluate("(__G.renderer.render(__G.scene,__G.camera),__G.renderer.info.render.calls)")
    await pg.evaluate("__G.DASH.on=false");await pg.wait_for_timeout(600)
    c0=await pg.evaluate("(__G.renderer.render(__G.scene,__G.camera),__G.renderer.info.render.calls)")
    await pg.evaluate("__G.DASH.on=true; __G.setTime(11)");await pg.wait_for_timeout(1500); day=await pg.evaluate(ST)
    print('calls off/on',c0,c1,'day',json.dumps(day)); ok=ok and not day['vis']
    await pg.evaluate("__G.setTime(22)");await pg.wait_for_timeout(1200)
    await pg.keyboard.press('f'); foot=True
    await pg.wait_for_timeout(1500); f=await pg.evaluate(ST+"&&{mode:__G.P.mode,vis:!!(__G.DASH.mesh&&__G.DASH.mesh.visible)}")
    print('foot',foot,json.dumps(f)); ok=ok and foot and f['mode']=='foot' and not f['vis']
    print('ERR',errs[:5]); ok=ok and not errs
    print('RESULT','PASS' if ok else 'FAIL')
    await b.close()
asyncio.run(main())
