# v137 camera wall clip. Player car (and then on foot) parked ~3 m in front of a building wall, facing AWAY from it,
# so the chase camera's normal spot is inside the building. PASS = at every spot the camera is not inside a building
# (raster) and the line car->camera crosses no wall taller than the camera; no page errors.
# The raster test is coarse (2.5 m cells, edge cells count as building), so PASS only needs: no wall crossed and camera >=1.2 m away.
# SHOT=1 saves /tmp/camclip_<i>.png. Spots are found automatically near fixed lat/lon (rays from the nearest node).
import asyncio,os,json
from playwright.async_api import async_playwright
SPOTS=[(-27.4689,153.0235),(-27.4710,153.0260),(-27.4575,153.0345),(-27.4810,153.0330),(-27.4655,153.0285),(-27.4750,153.0190),(-27.4610,153.0390),(-27.4840,153.0270)]
FIND="""((la,lo)=>{const W=__G.W;const q=W.LL(la,lo);const n=W.nearestNode(q.x,q.z);
 for(let r0=0;r0<3;r0++)for(let a=0;a<24;a++){const b=a/24*Math.PI*2+r0*.13;const sx=n.x+Math.sin(b)*r0*6,sz=n.z+Math.cos(b)*r0*6;if(W.inBuilding(sx,sz))continue;
  for(let d=2;d<30;d+=.5){const x=sx+Math.sin(b)*d,z=sz+Math.cos(b)*d;if(W.inBuilding(x,z)){if(d<6)break;const px=sx+Math.sin(b)*(d-3.2),pz=sz+Math.cos(b)*(d-3.2);
   // building must be deep enough behind (camera at ~7-8 m)
   let deep=0;for(let e=0;e<10;e+=1)if(W.inBuilding(x+Math.sin(b)*e,z+Math.cos(b)*e))deep++;if(deep<8)break;
   return {x:px,z:pz,h:b+Math.PI,y:n.y}}}}return null})"""
MEAS="""(()=>{const W=__G.W,c=__G.camera.position,t=__G.P.mode==='car'?__G.P.car:__G.P;const y=t.y||0;
 const clip=W.camClip?W.camClip(t.x,t.z,c.x,c.z,c.y-y-.3):-1;return {inB:W.inBuilding(c.x,c.z),clip:clip,d:Math.hypot(c.x-t.x,c.z-t.z),cy:c.y-y,mode:__G.P.mode}})()"""
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    pg=await b.new_page(viewport={'width':844,'height':390},has_touch=True)
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto(os.environ.get('B3D','file://'+os.path.abspath('dist/index.html')));await pg.wait_for_timeout(15000)
    await pg.evaluate("document.getElementById('helpX').click(); __G.setRain(false); __G.setTime(11)")
    bad=0;n=0
    for i,(la,lo) in enumerate(SPOTS):
      s=await pg.evaluate(FIND+f"({la},{lo})")
      if not s: print('spot',i,'no wall found');continue
      res={}
      for mode in ['car','foot']:
        if mode=='car':
          await pg.evaluate(f"(()=>{{if(__G.P.mode!=='car')__G.toggleCar();__G.respawnCar({s['x']},{s['z']},{s['h']},{s['y']});const c=__G.P.car;c.speed=0;c.vx=c.vz=0;__G.snapCam()}})()")
        else:
          await pg.evaluate("window._cc=__G.P.car;__G.P.car.speed=0;__G.P.car.vx=__G.P.car.vz=0;__G.toggleCar()")
          await pg.wait_for_timeout(300)
          await pg.evaluate(f"(()=>{{const P=__G.P;P.x={s['x']};P.z={s['z']};P.h={s['h']};P.sp=0;const c=window._cc;c.x-=Math.sin({s['h']})*12;c.z-=Math.cos({s['h']})*12;c.place()}})()")
        await pg.wait_for_timeout(2500)
        m=json.loads(await pg.evaluate("JSON.stringify("+MEAS+")"))
        ok=m['clip']>=1 and m['d']>=1.2
        res[mode]=(ok,round(m['d'],1),round(m['cy'],1),m['inB'],round(m['clip'],2),m['mode'])
        n+=1;bad+=0 if ok else 1
        if os.environ.get('SHOT'): await pg.screenshot(path=f"/tmp/camclip_{i}_{mode}.png")
      await pg.evaluate("(()=>{const c=window._cc;if(c){c.x=__G.P.x;c.z=__G.P.z;c.place()}if(__G.P.mode!=='car')__G.toggleCar()})()")
      await pg.wait_for_timeout(300)
      print('spot',i,json.dumps(res),flush=True)
    print('checked',n,'bad',bad,'ERR',errs[:3])
    print('RESULT','PASS' if bad==0 and n>=8 and not errs else 'FAIL');await b.close()
asyncio.run(main())
