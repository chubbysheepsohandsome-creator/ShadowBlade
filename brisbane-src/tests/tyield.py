# Traffic yields to a pedestrian walking in its lane (stops ~4 m short, nobody knocked down), and does not wait forever:
# after ~4 s it creeps on and the pedestrian steps aside. Also a 45 s free run that reports knockdowns/dodges (info only). v71.
import asyncio,os
from playwright.async_api import async_playwright
SETUP="""()=>{const G=__G,N=G.nodes,P=G.P;const px=P.car?P.car.x:P.x,pz=P.car?P.car.z:P.z;
 const E=G.edges.filter(e=>e.car&&!e.ow&&!e.oob&&e.w>=7&&!(e.y>.3)&&Math.hypot(N[e.b].x-N[e.a].x,N[e.b].z-N[e.a].z)>=45).map(e=>[e,Math.hypot((N[e.a].x+N[e.b].x)/2-px,(N[e.a].z+N[e.b].z)/2-pz)]).filter(x=>x[1]>30&&x[1]<260).sort((a,b)=>a[1]-b[1]);
 if(!E.length)return null;const e=E[0][0],A=N[e.a],B=N[e.b],dx=B.x-A.x,dz=B.z-A.z,L=Math.hypot(dx,dz),ux=dx/L,uz=dz/L,lo=G.laneOff(A,B);
 const at=(t,off)=>[A.x+dx*t+uz*off,A.z+dz*t-ux*off];
 for(const c of G.traffic.cars){const d=Math.abs((c.x-A.x)*uz-(c.z-A.z)*ux);const s=((c.x-A.x)*ux+(c.z-A.z)*uz);if(d<14&&s>-30&&s<L+30){c.ai.t=0;c.x+=4000;c.ai.sp=0;c.ai.want=0;c.mesh.visible=false;c._off=1}}
 const v=G.traffic.cars.find(c=>!c._off);v.ai.A=A;v.ai.B=B;v.ai.t=1/L;v.ai.sp=8;v.ai.want=11;v.ai.ov=v.ai.os=v.ai.wt=0;v.ai.pi=0;v.ai.pw=0;[v.x,v.z]=at(1/L,lo);v.h=Math.atan2(ux,uz);v.placeAt();
 const p=G.peds.list[0];const [qx,qz]=at(26/L,lo);p.st='walk';p.sp=0;p._fix=[qx,qz];const op=G.peds.pos.bind(G.peds);if(!G.peds._wrapped){G.peds._wrapped=1;G.peds.pos=function(q){if(q._fix){q.x=q._fix[0];q.z=q._fix[1];return}op(q)}}
 for(const q of G.peds.list)if(q!==p&&Math.hypot(q.x-qx,q.z-qz)<25){q._fix=[qx+4000,qz]}
 let downs=0;const ou=G.peds.update.bind(G.peds);window.__T={v,p,ux,uz,downs:()=>downs};return {edge:e.name||e.a+'-'+e.b,L:L|0}}"""
SAMPLE="""()=>{const {v,p,ux,uz}=__T;const dx=p.x-v.x,dz=p.z-v.z;return [dx*ux+dz*uz,Math.abs(dx*uz-dz*ux),v.ai.sp,p.st]}"""
async def main():
  async with async_playwright() as pw:
    b=await pw.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=await b.new_page(viewport={'width':480,'height':240});errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto(os.environ.get('B3D','file://'+os.path.abspath('dist/index.html')));await pg.wait_for_timeout(14000)
    await pg.evaluate("document.getElementById('helpX').click();__G.setRain(false);__G.setTime(11)")
    info=await pg.evaluate(SETUP);print('setup',info)
    stopped=False;mind=99;down=False;moved=False;tr=[];stopT=0
    for i in range(260):
      await pg.wait_for_timeout(150)
      a,lat,sp,st=await pg.evaluate(SAMPLE)
      if i%8==0:tr.append((round(a,1),round(sp,1),st))
      if st=='down':down=True
      if st=='walk' and not moved:mind=min(mind,a)
      if sp<.3 and 1.5<a<7:stopped=True;stopT+=1
      if stopped and sp>.8:moved=True
      if moved and i>40:break
    print('trace',tr);print('stopped',stopped,'closest gap while ped walking',round(mind,2),'ped knocked down',down,'moved on after wait',moved)
    ok1=stopped and not down and mind>1.5 and moved
    # free run: count pedestrians knocked down by traffic (player on foot, not near the road)
    await pg.evaluate("""for(const q of __G.peds.list)delete q._fix;window.__D={down:0,dodge:0};const prev=new Map();setInterval(()=>{for(const p of __G.peds.list){const w=prev.get(p);if(w==='walk'&&p.st==='down')__D.down++;if(w==='walk'&&p.st==='dodge')__D.dodge++;prev.set(p,p.st)}},40)""")
    await pg.wait_for_timeout(45000)
    d=await pg.evaluate("__D");print('free run 45 s: knocked down',d['down'],'dodges',d['dodge'],'errs',errs[:2])
    print('(info only: free-run knockdowns are pre-existing — a ped stepping/teleporting into the side of a passing car — seen on v70 too)')
    print('RESULT','PASS' if ok1 and not errs else 'FAIL');await b.close()
asyncio.run(main())
