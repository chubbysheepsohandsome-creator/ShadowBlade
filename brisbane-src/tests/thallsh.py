# v149 City Hall shadow proxy A/B (same session, traffic hidden): hall casting itself (old) vs simplified proxy (new).
# PASS: proxy built and < 45 % of the hall's tris, triangles per frame drop, calls not up, pixel diff <= 0.5 % at every view, no page errors.
import asyncio,os,math,json
from playwright.async_api import async_playwright
from PIL import Image
import numpy as np
URL=os.environ.get('B3D','file://'+os.path.abspath('dist/index.html'))
HX,HZ,RY=-157.6,-92.4,2.285
# renderer.info is reset after the shadow pass, so count every draw (shadow + colour) of one frame with a renderBufferDirect hook
CNT="""(async()=>{const r=__G.renderer;let c=0,t=0,sc=0,st=0;const o0=r.renderBufferDirect;r.renderBufferDirect=function(cam,sc_,geo,mat,obj,grp){const dr=geo.drawRange;let n=Math.min(geo.index?geo.index.count:geo.attributes.position.count,dr.count);if(grp)n=Math.min(n,grp.count);if(n>0){n=n/3*(obj.isInstancedMesh?obj.count:1);c++;t+=n;if(cam.isOrthographicCamera){sc++;st+=n}}return o0.apply(this,arguments)};
await new Promise(res=>requestAnimationFrame(res));r.renderBufferDirect=o0;return JSON.stringify({calls:c,triangles:Math.round(t),shc:sc,sht:Math.round(st)})})()"""
VIEWS=[('near',0,58,9),('side',80,60,15.5),('sq',-30,45,8),('tower',120,40,17.3)]
OLD="(()=>{const h=__G.scene.getObjectByName('brisbane-city-hall');h.castShadow=true;__G.HALLSH.proxy.castShadow=false})()"
NEW="(()=>{const h=__G.scene.getObjectByName('brisbane-city-hall');h.castShadow=false;__G.HALLSH.proxy.castShadow=true})()"
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=await b.new_page(viewport={'width':844,'height':390},has_touch=True)
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto(URL);await pg.wait_for_timeout(14000)
    await pg.evaluate("document.getElementById('helpX').click(); __G.setRain(false); __G.traffic.cars.forEach(v=>v.mesh&&(v.mesh.visible=false))");await pg.wait_for_timeout(800)
    st=json.loads(await pg.evaluate("JSON.stringify({tris:__G.HALLSH.tris,p:!!__G.HALLSH.proxy})")); print('proxy',st)
    bad=[] if st['p'] and st['tris'][1]<st['tris'][0]*.45 else ['proxy not built']
    for name,da,dist,t in VIEWS if not bad else []:
      a=RY+math.radians(da); nx,nz=math.sin(a),math.cos(a); x,z=HX+nx*dist,HZ+nz*dist; h=math.atan2(-nx,-nz)
      await pg.evaluate(f"(()=>{{__G.setRain(false);__G.setTime({t});const c=__G.P.car;c.x={x};c.z={z};c.h={h};c.vx=c.vz=0;c.speed=0;c.y=0;__G.snapCam()}})()")
      await pg.wait_for_timeout(3000); r={}
      for mo in ('old','new','old'):
        await pg.evaluate(OLD if mo=='old' else NEW); await pg.evaluate("__G.setTime(%s)"%t); await pg.wait_for_timeout(1500)
        await pg.screenshot(path=f'/tmp/thallsh_{name}_{mo}.png'); r[mo]=json.loads(await pg.evaluate(CNT))
      A=np.asarray(Image.open(f'/tmp/thallsh_{name}_old.png').convert('RGB')).astype(int); B=np.asarray(Image.open(f'/tmp/thallsh_{name}_new.png').convert('RGB')).astype(int)
      d=float((np.abs(A-B).sum(2)>30).mean()); o,n=r['old'],r['new']
      print(name,'old',o,'new',n,'diff %.4f'%d)
      if d>.005: bad.append(name+' diff')
      if n['calls']>o['calls'] or n['triangles']>=o['triangles']: bad.append(name+' no saving')
    print('ERR',errs[:3]); print('RESULT','FAIL' if bad or errs else 'PASS',bad)
    await b.close()
asyncio.run(main())
