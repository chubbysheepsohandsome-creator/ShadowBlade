# v212 plaza / mall pavers follow the mall direction (dirUV). Compares ?pavedir=0 (world-aligned) with the default:
# counts plaza (planar_walk 'pavers') vertices that carry a direction uv (x>5), and shoots a raised view over up to 4 angled malls.
# Usage: B3D=url OUT=/tmp/pd python3 tests/tpavedir.py   -> RESULT PASS/FAIL (look at the PNGs yourself)
import asyncio,os,base64
from playwright.async_api import async_playwright
CNT = """(()=>{let n=0,d=0;__G.scene.traverse(o=>{if(!o.isMesh||!o.material||!o.material.customProgramCacheKey||o.material.customProgramCacheKey()!=='planar_walk'||!o.material.map||o.material.map.name!=='pavers')return;const u=o.geometry.attributes.uv;if(!u)return;for(let i=0;i<u.count;i++){n++;if(u.getX(i)>5)d++}});return [n,d]})()"""
SPOTS = """(()=>{const out=[];for(const e of __G.edges){if(e.c!==8)continue;const A=__G.nodes[e.a],B=__G.nodes[e.b],dx=B.x-A.x,dz=B.z-A.z,L=Math.hypot(dx,dz);if(L<35)continue;
 let a=Math.abs(Math.atan2(dz,dx)*180/Math.PI)%90;a=Math.min(a,90-a);if(a<20)continue;const x=(A.x+B.x)/2,z=(A.z+B.z)/2,y=(A.y+B.y)/2;if(Math.hypot(x,z)>3000||out.some(q=>Math.hypot(q[0]-x,q[2]-z)<250))continue;out.push([x,y,z,dx/L,dz/L]);if(out.length>=4)break}return out})()"""
async def run(b,url,tag,out,pts=None):
  pg=await b.new_page(viewport={'width':844,'height':390},has_touch=True)
  errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
  await pg.goto(url);await pg.wait_for_timeout(14000)
  await pg.evaluate("document.getElementById('helpX').click(); __G.setRain(false); __G.setTime(10.5)")
  cnt=await pg.evaluate(CNT)
  if pts is None: pts=await pg.evaluate(SPOTS)
  for i,q in enumerate(pts):
    x,y,z,ux,uz=[f'({v})' for v in q]
    d=await pg.evaluate(f"""(async()=>{{const c=__G.P.car;c.x={x}+30;c.z={z}+30;c.vx=c.vz=0;c.speed=0;__G.snapCam();
      await new Promise(r=>setTimeout(r,2500));const cam=__G.camera;cam.position.set({x}-{ux}*7+{uz}*4,{y}+6,{z}-{uz}*7-{ux}*4);cam.lookAt({x}+{ux}*3,{y},{z}+{uz}*3);__G.renderer.render(__G.scene,cam);
      return __G.renderer.domElement.toDataURL('image/png')}})()""")
    open(f'{out}/pd{i}_{tag}.png','wb').write(base64.b64decode(d.split(',')[1]))
  await pg.close(); return cnt,pts,errs
async def main():
  out=os.environ.get('OUT','/tmp/pd');os.makedirs(out,exist_ok=True)
  url=os.environ.get('B3D','file://'+os.path.abspath('dist/index.html'))
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    c1,pts,e1=await run(b,url,'new',out)
    c0,_,e0=await run(b,url+('&' if '?' in url else '?')+'pavedir=0','old',out,pts)
    await b.close()
  print('spots',[[round(v) for v in q[:3]] for q in pts]); print('plaza verts / dir-uv  old',c0,' new',c1); print('errors',e0+e1)
  ok = c0[1]==0 and c1[0]==c0[0] and c1[1]>=.9*c1[0] and not (e0+e1) and len(pts)>0
  print('RESULT','PASS' if ok else 'FAIL')
asyncio.run(main())
