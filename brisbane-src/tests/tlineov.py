# v190: road markings must not run across another road's carriageway (shallow merges / forks outside a junction
# drew one road's edge / centre lines diagonally over the other's asphalt, e.g. Ann St near (-605,1405)).
# Counts line triangles whose centre lies > .3 m inside the carriageway of a road other than the one(s) it can belong to
# Only thin (< .2 m) line triangles are counted (lane / edge / centre lines); zebra stripes and stop lines are left alone.
# (i.e. inside >= 2 carriageways at the same height). Live v189: many; new: ~0. Also a top-down shot of the Ann St spot.
import asyncio,os,base64
from playwright.async_api import async_playwright
JS="""(()=>{const G=__G,W=G.W,N=G.nodes;let tot=0,bad=0,ex=[],stripes=0;const inside=(f,x,z,y)=>{const A=N[f.a],B=N[f.b];const dx=B.x-A.x,dz=B.z-A.z,L=f.L;const t=((x-A.x)*dx+(z-A.z)*dz)/(L*L);if(t<0||t>1)return false;const d=Math.abs(((x-A.x)*-dz+(z-A.z)*dx)/L);if(d>f.w/2-.3)return false;const fy=A.y+(B.y-A.y)*t;return Math.abs(fy-y)<1};
 G.scene.traverse(m=>{if(!m.isMesh||m.userData.ck!=='line')return;const g=m.geometry,p=g.attributes.position,ix=g.index;const s=g.drawRange.start||0,cnt=Math.min(g.drawRange.count,ix?ix.count:p.count);const v=k=>ix?ix.getX(k):k;
  for(let k=s;k+2<s+cnt;k+=3){const a=v(k),b=v(k+1),c=v(k+2);const D=(i,j)=>Math.hypot(p.getX(i)-p.getX(j),p.getZ(i)-p.getZ(j));if(Math.min(D(a,b),D(b,c),D(c,a))>.2)continue; /* zebra stripes / stop lines are not clipped */const x=(p.getX(a)+p.getX(b)+p.getX(c))/3,y=(p.getY(a)+p.getY(b)+p.getY(c))/3-.085,z=(p.getZ(a)+p.getZ(b)+p.getZ(c))/3;tot++;
   let n=0;for(const f of W.edgesNear(x,z)){if(f.c===8)continue;if(inside(f,x,z,y))n++}if(n>=2){bad++;if(ex.length<6)ex.push([x|0,z|0])}}});
 return JSON.stringify({tot,bad,ex,ov:W.LINEOV})})()"""
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=await b.new_page(viewport={'width':640,'height':300})
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto(os.environ.get('B3D','file://'+os.path.abspath('dist/index.html')));await pg.wait_for_timeout(14000)
    await pg.evaluate("document.getElementById('helpX').click(); __G.setRain(false); __G.setTime(12)")
    r=await pg.evaluate(JS);print(r)
    d=await pg.evaluate("__TOP(-605,1405,60,700)");open('/tmp/tlineov.jpg','wb').write(base64.b64decode(d.split(',')[1]))
    import json;j=json.loads(r);ok=j['tot']>10000 and j['bad']<=max(20,j['tot']//2000) and not errs
    print('ERR',errs[:3]);print('RESULT','PASS' if ok else 'FAIL')
    await b.close()
asyncio.run(main())
