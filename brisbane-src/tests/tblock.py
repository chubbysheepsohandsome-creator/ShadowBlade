# Traffic must not drive through a car standing in its lane (player-left car, wreck, story car): it queues,
# honks, then goes round it when the oncoming lane is clear. Also a police roadblock car: traffic stops, does not pass. v68.
import asyncio,json,os
from playwright.async_api import async_playwright
SETUP="""(kind)=>{const G=__G,N=G.nodes,P=G.P;const px=P.car?P.car.x:P.x,pz=P.car?P.car.z:P.z;
 const E=G.edges.filter(e=>e.car&&!e.ow&&!e.oob&&e.w>=7&&!(e.y>.3)&&Math.hypot(N[e.b].x-N[e.a].x,N[e.b].z-N[e.a].z)>=40).map(e=>[e,Math.hypot((N[e.a].x+N[e.b].x)/2-px,(N[e.a].z+N[e.b].z)/2-pz)]).filter(x=>x[1]>30&&x[1]<260).sort((a,b)=>a[1]-b[1]);
 if(!E.length)return null;const e=E[0][0],A=N[e.a],B=N[e.b],dx=B.x-A.x,dz=B.z-A.z,L=Math.hypot(dx,dz),ux=dx/L,uz=dz/L,lo=G.laneOff(A,B);
 const at=(t,off)=>[A.x+dx*t+uz*off,A.z+dz*t-ux*off];
 // clear this edge of other traffic
 for(const c of G.traffic.cars){const d=Math.abs((c.x-A.x)*uz-(c.z-A.z)*ux);const s=((c.x-A.x)*ux+(c.z-A.z)*uz);if(d<12&&s>-30&&s<L+30){c.ai.A=N[e.a];c.ai.B=N[e.b];c.ai.t=0;c.x+=4000;c.ai.sp=0;c.ai.want=0;c.mesh.visible=false;c._off=1}}
 const v=G.traffic.cars.find(c=>!c._off)||G.traffic.cars[0];v.ai.A=A;v.ai.B=B;v.ai.t=1/L;v.ai.sp=7;v.ai.want=11;v.ai.ov=v.ai.os=v.ai.wt=0;[v.x,v.z]=at(1/L,lo);v.h=Math.atan2(ux,uz);v.mesh.visible=true;v._off=0;
 for(const c of G.traffic.cars)if(c._off&&c!==v){c.ai.want=0}
 let o;if(kind==='cop'){o=G.police[0];if(!o)return 'nocop';o.block=1e9}else{o=G.parked[0]}
 [o.x,o.z]=at(25/L,lo);o.h=v.h;o.vx=o.vz=0;o.speed=0;o.place();
 let hk=0;Object.defineProperty(v,'honked',{get(){return 0},set(x){if(x)hk++},configurable:true});
 if(window.__SHOT&&P.car){const [cx,cz]=at(-16/L,lo);P.car.x=cx;P.car.z=cz;P.car.h=v.h;P.car.vx=P.car.vz=0;P.car.speed=0;P.car.place();G.snapCam&&G.snapCam()}
 window.__T={v,o,ux,uz,B,hk:()=>hk};return {edge:e.name||e.a+'-'+e.b,L:L|0,w:e.w}}"""
# v96 (open item 22): the cop case keeps the player "seen" (addHeat(0)) and sends chasing cops away each sample, so
# the wanted level cannot decay and the parked player cannot be BUSTED (busted() clears wanted -> the roadblock car
# despawns -> traffic drives on = the old ~28 s flake). It also reports whether the roadblock car still exists.
SAMPLE="""(kind)=>{const {v,o,ux,uz}=__T;if(kind==='cop'){__G.addHeat(0);for(const c of __G.police)if(c!==o&&!c.block&&c.cop){c.x+=5000;c.place()}}const dx=v.x-o.x,dz=v.z-o.z;return [dx*ux+dz*uz,Math.abs(dx*uz-dz*ux),v.ai.sp,__T.hk(),v.ai.A===__T.B,kind!=='cop'||__G.police.includes(o)]}"""
async def run(b,kind):
  pg=await b.new_page(viewport={'width':844,'height':390} if os.environ.get('SHOT') else {'width':480,'height':240})
  errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
  await pg.goto(os.environ.get('B3D','file://'+os.path.abspath('dist/index.html')));await pg.wait_for_timeout(14000)
  await pg.evaluate("document.getElementById('helpX').click();__G.setRain(false);__G.setTime(11)")
  if kind=='cop':
    await pg.evaluate("__G.addHeat(3)");await pg.wait_for_timeout(1500)
  if os.environ.get('SHOT'):await pg.evaluate("window.__SHOT=1")
  info=await pg.evaluate(SETUP,kind);print(kind,'setup',info)
  if not isinstance(info,dict):
    await pg.close();return False
  gone=0;through=0;passed=False;minlat=9;stopped=False;hk=0;tr=[]
  for i in range(150):
    await pg.wait_for_timeout(200)
    a,lat,sp,hk,nxt,alive=await pg.evaluate(SAMPLE,kind)
    if not alive:gone+=1
    if os.environ.get('SHOT') and i%10==0:await pg.screenshot(path=os.environ['SHOT']+f'_{kind}_{i:03d}.png',clip={'x':302,'y':120,'width':240,'height':110})
    if i%10==0:tr.append((round(a,1),round(lat,1),round(sp,1)))
    if abs(a)<3.5:minlat=min(minlat,lat)
    if abs(a)<3.5 and lat<1.6:through+=1
    if -12<a<-5 and sp<.3:stopped=True
    if a>6 or nxt:passed=True
  print(kind,'trace',tr)
  print(kind,'stopped behind',stopped,'passed',passed,'min lateral when alongside',round(minlat,2),'overlap samples',through,'honks',hk,'roadblock gone samples',gone,'errs',errs[:2])
  await pg.close()
  return gone==0 and through==0 and stopped and (passed if kind=='car' else not passed) and not errs
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    r1=await run(b,'car');r2=await run(b,'cop')
    print('RESULT','PASS' if r1 and r2 else 'FAIL');await b.close()
asyncio.run(main())
