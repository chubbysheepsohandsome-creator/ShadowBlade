# Roof texture shots: camera above hip/tin roofs (houses) and flat gravel roofs (CBD), day + dusk.
# Usage: B3D=url OUT=/tmp/roof python3 tests/troof.py   (prints page errors; look at the PNGs yourself)
import asyncio,os,base64
from playwright.async_api import async_playwright
PICK = """(()=>{const out={tin:[],flat:[]};const seen={tin:[],flat:[]};
 __G.scene.traverse(o=>{if(!o.isMesh||!o.geometry||!o.geometry.attributes.position)return;const nm=o.userData.ck||'';const k=nm==='tin'?'tin':nm==='flat'?'flat':null;if(!k)return;
  const g=o.geometry,P=g.attributes.position,N=g.attributes.normal,ix=g.index;const st=g.drawRange.start,cnt=Math.min(g.drawRange.count,(ix?ix.count:P.count)-st);
  for(let i=st;i<st+cnt;i+=3*7){const a=ix?ix.getX(i):i;if(a>=P.count)continue;const x=P.getX(a),y=P.getY(a),z=P.getZ(a),ny=N?N.getY(a):1;
   if(k==='tin'&&(ny>.97||ny<.5||y<3))continue; if(k==='flat'&&(ny<.99||y<18))continue;
   if(seen[k].some(([u,v])=>Math.hypot(u-x,v-z)<500))continue;if(Math.hypot(x,z)>4000)continue;seen[k].push([x,z]);out[k].push([x,y,z]);if(seen[k].length>=5)break}});
 return out})()"""
async def main():
  out=os.environ.get('OUT','/tmp/roof');os.makedirs(out,exist_ok=True)
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=await b.new_page(viewport={'width':844,'height':390},has_touch=True)
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto(os.environ.get('B3D','file://'+os.path.abspath('dist/index.html')));await pg.wait_for_timeout(14000)
    await pg.evaluate("document.getElementById('helpX').click(); __G.setRain(false);")
    pts=await pg.evaluate(PICK); print('spots',pts)
    for k,dist,up in [('tin',9,7),('flat',22,16)]:
      for i,(x,y,z) in enumerate(pts[k][:5]):
        for tn,tm in [('d',10.5),('k',18.3)]:
          d=await pg.evaluate(f"""(async()=>{{__G.setTime({tm});const c=__G.P.car;c.x={x}+30;c.z={z}+30;c.vx=c.vz=0;c.speed=0;__G.snapCam();
            await new Promise(r=>setTimeout(r,2500));const cam=__G.camera;cam.position.set({x}+{dist}*.8,{y}+{up},{z}+{dist}*.6);cam.lookAt({x},{y},{z});__G.renderer.render(__G.scene,cam);
            return __G.renderer.domElement.toDataURL('image/png')}})()""")
          open(f'{out}/{k}{i}_{tn}.png','wb').write(base64.b64decode(d.split(',')[1]))
    print('errors',errs)
    await b.close()
asyncio.run(main())
