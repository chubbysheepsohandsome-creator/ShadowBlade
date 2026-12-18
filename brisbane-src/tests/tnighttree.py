# v114 gate: night street-lamp light on tree crowns (world.js LAMP_LIT + foliageMat 'foliage2'/'foliage3').
# Same frame rendered with __G.W.LAMP_LIT.on 0 and 1 (traffic hidden) at spawn + 4 lamps that have a tree crown within 12 m, at 11:00 / 21:00 / 21:00 rain.
# PASS: day diff 0 (night-only term), night diff > 0 at >= 3 spots, no page errors. SHOTS=<dir> saves ntree_<t>_<spot>_<on|off>.png
import asyncio,os,base64
from playwright.async_api import async_playwright
URL=os.environ.get('B3D','file://'+os.path.abspath('dist/index.html'))
AB="""(async()=>{const G=__G,R=G.renderer,c=G.camera,L=G.W.LAMP_LIT,img={};for(const on of [0,1]){L.on.value=on;G.FOGCULL.begin(G.scene,c,false);R.render(G.scene,c);G.FOGCULL.end();img[on]=R.domElement.toDataURL('image/png')}
const ld=s=>new Promise(r=>{const m=new Image();m.onload=()=>r(m);m.src=s});const [a,b]=[await ld(img[0]),await ld(img[1])];const w=a.width,h=a.height;
const px=m=>{const cv=document.createElement('canvas');cv.width=w;cv.height=h;const x=cv.getContext('2d');x.drawImage(m,0,0);return x.getImageData(0,0,w,h).data};const A=px(a),B=px(b);let d=0,s=0;for(let k=0;k<A.length;k+=4){const q=B[k]+B[k+1]+B[k+2]-A[k]-A[k+1]-A[k+2];if(Math.abs(q)>9)d++;s+=q}
return {diff:+(100*d/(w*h)).toFixed(3),gain:+(s/(w*h)).toFixed(3),shot:img[1],shot0:img[0]}})()"""
SP="""(()=>{const G=__G,c=G.P.car,o=[['spawn',c.x,c.z,c.h]];const T=[];G.scene.traverse(m=>{if(m.isInstancedMesh&&m.material&&m.material.customProgramCacheKey&&m.material.customProgramCacheKey().startsWith('foliage')){const a=m.instanceMatrix.array;for(let i=0;i<m.count;i++)T.push([a[i*16+12],a[i*16+14]])}});
const L=G.W.LAMPS.filter(l=>l[1]<.5);let k=0;for(let i=0;i<L.length&&o.length<5;i+=23){const [x,,z]=L[i];if(!T.some(t=>Math.hypot(t[0]-x,t[1]-z)<12))continue;let best=null,bd=1e9;for(const e of G.edges){if(!e.car)continue;const A=G.nodes[e.a],B=G.nodes[e.b];const d=Math.hypot((A.x+B.x)/2-x,(A.z+B.z)/2-z);if(d<bd){bd=d;best=e}}if(!best||bd>40)continue;const A=G.nodes[best.a],B=G.nodes[best.b];const h=Math.atan2(B.x-A.x,B.z-A.z);o.push(['l'+(k++),x-Math.sin(h)*16,z-Math.cos(h)*16,h])}return [o,T.length,L.length]})()"""
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=await b.new_page(viewport={'width':844,'height':390},has_touch=True); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto(URL);await pg.wait_for_timeout(14000)
    await pg.evaluate("document.getElementById('helpX').click()")
    if not await pg.evaluate("!!(__G.W&&__G.W.LAMP_LIT)"): print('RESULT FAIL no LAMP_LIT'); await b.close(); return
    spots,nt,nl=await pg.evaluate(SP); print('crowns',nt,'lamps',nl,'spots',[(s[0],int(s[1]),int(s[2])) for s in spots])
    fail=0;lit=0
    for t,r in ((11,0),(21,0),(21,1)):
      await pg.evaluate(f"__G.setTime({t});__G.setRain({r})")
      for name,x,z,h in spots:
        await pg.evaluate(f"(()=>{{const c=__G.P.car;c.x={x};c.z={z};c.h={h};c.vx=c.vz=0;c.speed=0;c.y=0;__G.snapCam()}})()")
        await pg.wait_for_timeout(2500)
        await pg.evaluate("__G.traffic.cars.forEach(v=>v.mesh&&(v.mesh.visible=false))")
        o=await pg.evaluate(AB); sh=o.pop('shot'); sh0=o.pop('shot0')
        if os.environ.get('SHOTS'):
          for k,v in (('on',sh),('off',sh0)): open(f"{os.environ['SHOTS']}/ntree_{t}{'r' if r else ''}_{name}_{k}.png",'wb').write(base64.b64decode(v.split(',')[1]))
        print(t,'rain' if r else 'dry',name,o)
        if t==11 and o['diff']>0: fail=1
        if t==21 and not r and o['diff']>0.05 and o['gain']>0: lit+=1
    if lit<3: fail=1
    print('ERR',errs[:3]); fail|=bool(errs)
    print('RESULT','FAIL' if fail else 'PASS','night spots lit',lit)
    await b.close()
asyncio.run(main())
