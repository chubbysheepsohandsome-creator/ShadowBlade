# Traffic cars driving through each other (OBB overlap of every traffic pair, 0.9x car size), 8 spots x 30 samples x 0.5 s. v90.
# Live v89: ~110 overlap events (mostly junction merges + spawns on top of another car). v90 (junction yield + spawn check): ~12-18.
# Also checks traffic still flows (mean speed) and nothing waits forever. PASS: events < 50, mean speed > 8 m/s, no car still > 20 s.
import asyncio,os,json
from playwright.async_api import async_playwright
CHECK="""(()=>{const G=__G,C=G.traffic.cars;const out=[];const H=(v)=>[v.T.w*.45,v.T.len*.45];
 const ax=v=>[Math.sin(v.h),Math.cos(v.h)];
 for(let i=0;i<C.length;i++)for(let j=i+1;j<C.length;j++){const a=C[i],b=C[j];if(!a.mesh.visible||!b.mesh.visible)continue;const dx=b.x-a.x,dz=b.z-a.z;if(dx*dx+dz*dz>144||Math.abs(a.y-b.y)>2)continue;
  const A=[ax(a),[ax(a)[1],-ax(a)[0]]],B=[ax(b),[ax(b)[1],-ax(b)[0]]],ha=H(a),hb=H(b);let sep=false;
  for(const n of [A[0],A[1],B[0],B[1]]){const pa=ha[1]*Math.abs(A[0][0]*n[0]+A[0][1]*n[1])+ha[0]*Math.abs(A[1][0]*n[0]+A[1][1]*n[1]);const pb=hb[1]*Math.abs(B[0][0]*n[0]+B[0][1]*n[1])+hb[0]*Math.abs(B[1][0]*n[0]+B[1][1]*n[1]);if(Math.abs(dx*n[0]+dz*n[1])>pa+pb){sep=true;break}}
  if(!sep){const cos=A[0][0]*B[0][0]+A[0][1]*B[0][1];const fa=ax(a);const ah=(dx*fa[0]+dz*fa[1]);out.push([a.type+'/'+b.type,+ah.toFixed(1),(a.__j||0)+'/'+(b.__j||0),i,j,a.x|0,a.z|0,+cos.toFixed(2),a.ai.B.id===b.ai.B.id?'sameB':'',a.ai.B.light?'L':'', +a.ai.sp.toFixed(1),+b.ai.sp.toFixed(1), (a.ai.B.out||[]).length])}}
 for(const v of C){v.__s=v.ai.sp<.3?(v.__s||0)+1:0;window.__mx=Math.max(window.__mx||0,v.__s);window.__ssum=(window.__ssum||0)+v.ai.sp;window.__sn=(window.__sn||0)+1;if(v.__s==24)window.__stk=(window.__stk||0)+1;const q=v.__p;v.__j=q&&Math.hypot(q[0]-v.x,q[1]-v.z)>30?(v.__j||0)+1:(v.__j||0);v.__p=[v.x,v.z]}return out})()"""
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=await b.new_page(viewport={'width':640,'height':300})
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto(os.environ.get('B3D','file://'+os.path.abspath('dist/index.html')));await pg.wait_for_timeout(14000)
    await pg.evaluate("document.getElementById('helpX').click()")
    spots=[(-27.4698,153.0251),(-27.4640,153.0350),(-27.4770,153.0200),(-27.4580,153.0345),(-27.4850,153.0370),(-27.4700,153.0050),(-27.4660,153.0280),(-27.4740,153.0300)]
    pairs={};samples=0;evs=[]
    for la,lo in spots:
      await pg.evaluate(f"(()=>{{const c=__G.P.car;const p=__G.W.LL({la},{lo});const n=__G.W.nearestNode(p.x,p.z);c.x=n.x;c.z=n.z;c.y=n.y;c.vx=c.vz=0;c.speed=0;for(const v of __G.traffic.cars)v.__s=0}})()")
      for k in range(30):
        await pg.wait_for_timeout(500);samples+=1
        r=await pg.evaluate(CHECK)
        for x in r:
          key=(x[0],x[1]);pairs[key]=pairs.get(key,0)+1;evs.append(x)
    print('samples',samples,'overlap events',len(evs),'distinct pairs',len(pairs),'cars',await pg.evaluate("__G.traffic.cars.length"))
    from collections import Counter
    print('cos buckets',Counter(round(e[7]) for e in evs))
    print('sameB',sum(1 for e in evs if e[8]),'atLight',sum(1 for e in evs if e[9]))
    for e in evs[:8]:print(e)
    print('mean sp',await pg.evaluate('(window.__ssum/window.__sn).toFixed(2)'),'stuck>=12s',await pg.evaluate('window.__stk||0'),'max still samples',await pg.evaluate('window.__mx'));ms=float(await pg.evaluate('(window.__ssum/window.__sn)'));mx=await pg.evaluate('window.__mx')
    ok=len(evs)<50 and ms>8 and mx<40 and not errs
    print('ERR',errs[:3]);print('RESULT','PASS' if ok else 'FAIL');await b.close()
asyncio.run(main())
