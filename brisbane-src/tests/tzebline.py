# v198: lane / edge / centre lines must not be painted over zebra crossings (lines of short junction edges, the other half
# of a dual carriageway and the road's own lane lines ran across the stripes, e.g. near (1854,1058) and (1136,579)).
# Counts thin (< .2 m) line-triangle centroids that lie on a zebra stripe (wide line triangle) at the same height.
# Live v197: hundreds; new: ~0. Also a top-down shot of the (1854,1058) crossing -> /tmp/tzebline.jpg
import asyncio,os,base64,json
from playwright.async_api import async_playwright
JS="""(()=>{const G=__G,W=G.W;const wide=[],thin=[];
 G.scene.traverse(m=>{if(!m.isMesh||m.userData.ck!=='line')return;const g=m.geometry,p=g.attributes.position,ix=g.index;const s=g.drawRange.start||0,cnt=Math.min(g.drawRange.count,ix?ix.count:p.count);const v=k=>ix?ix.getX(k):k;
  for(let k=s;k+2<s+cnt;k+=3){const a=v(k),b=v(k+1),c=v(k+2);const D=(i,j)=>Math.hypot(p.getX(i)-p.getX(j),p.getZ(i)-p.getZ(j));const T=[a,b,c].map(i=>[p.getX(i),p.getY(i),p.getZ(i)]);
   if(Math.min(D(a,b),D(b,c),D(c,a))>.2)wide.push(T);else thin.push(T)}});
 const H=new Map();wide.forEach((T,i)=>{const xs=T.map(q=>q[0]),zs=T.map(q=>q[2]);for(let gx=Math.floor(Math.min(...xs)/4);gx<=Math.floor(Math.max(...xs)/4);gx++)for(let gz=Math.floor(Math.min(...zs)/4);gz<=Math.floor(Math.max(...zs)/4);gz++){const k=gx*100000+gz;if(!H.has(k))H.set(k,[]);H.get(k).push(i)}});
 const inT=(T,x,z)=>{const s=(A,B)=>(B[0]-A[0])*(z-A[2])-(B[2]-A[2])*(x-A[0]);const d1=s(T[0],T[1]),d2=s(T[1],T[2]),d3=s(T[2],T[0]);return (d1>=0&&d2>=0&&d3>=0)||(d1<=0&&d2<=0&&d3<=0)};
 let bad=0;const ex=[];for(const T of thin){const x=(T[0][0]+T[1][0]+T[2][0])/3,y=(T[0][1]+T[1][1]+T[2][1])/3,z=(T[0][2]+T[1][2]+T[2][2])/3;for(const i of H.get(Math.floor(x/4)*100000+Math.floor(z/4))||[]){const Q=wide[i];if(Math.abs(Q[0][1]-y)<1&&inT(Q,x,z)){bad++;if(ex.length<8)ex.push([x|0,z|0]);break}}}
 return JSON.stringify({wide:wide.length,thin:thin.length,bad,ex,zb:W.ZEBOV})})()"""
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=await b.new_page(viewport={'width':640,'height':300})
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto(os.environ.get('B3D','file://'+os.path.abspath('dist/index.html')));await pg.wait_for_timeout(14000)
    await pg.evaluate("document.getElementById('helpX').click(); __G.setRain(false); __G.setTime(12)")
    r=await pg.evaluate(JS);print(r)
    d=await pg.evaluate("__TOP(1854,1058,14,700)");open('/tmp/tzebline.jpg','wb').write(base64.b64decode(d.split(',')[1]))
    j=json.loads(r);ok=j['wide']>10000 and j['thin']>50000 and j['bad']<=20 and not errs
    print('ERR',errs[:3]);print('RESULT','PASS' if ok else 'FAIL')
    await b.close()
asyncio.run(main())
