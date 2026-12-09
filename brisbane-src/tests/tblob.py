# v80 car ground-shadow batch: same-session, same-frame A/B (BLOBS.on false vs true) at 3 spots x day/night.
# PASS when calls drop at every view, the batch holds exactly one instance per visible in-scene car blob,
# a hidden car gets no shadow, and the A/B pictures match (< 0.5% of pixels differ by > 24/255).
import asyncio,os,io
from playwright.async_api import async_playwright
URL=os.environ.get('B3D','file://'+os.path.abspath('dist/index.html'))
SPOTS=[('cbd',None),('wheel','-27.4762,153.0212,2.4'),('subs','-27.4835,153.0120,1.0')]
AB="""(()=>{const G=__G,R=G.renderer,c=G.camera,B=G.BLOBS,out={};const cars=[...G.traffic.cars,G.P.car].filter(Boolean);
for(const on of [false,true]){B.on=on;G.blobBatch(G.scene);G.FOGCULL.begin(G.scene,c,true);R.render(G.scene,c);G.FOGCULL.end();const i=R.info.render;
out[on?'on':'off']={calls:i.calls,tris:i.triangles,n:B.n,img:R.domElement.toDataURL('image/png')}}
let want=0;for(const m of B.set){let o=m.parent,v=true;while(o&&o!==G.scene){if(!o.visible)v=false;o=o.parent}if(o&&v)want++}out.want=want;out.set=B.set.size;return out})()"""
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=await b.new_page(viewport={'width':844,'height':390},has_touch=True)
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto(URL);await pg.wait_for_timeout(14000)
    await pg.evaluate("document.getElementById('helpX').click(); __G.setRain(false); __G.renderer.info.autoReset=true")
    ok=True
    from PIL import Image, ImageChops
    import base64
    for hr in (10,21):
     await pg.evaluate(f"__G.setTime({hr})")
     for name,s in SPOTS:
      if s:
        la,lo,h=map(float,s.split(','))
        await pg.evaluate(f"(()=>{{const c=__G.P.car;const x=({lo}-153.0251)*111320*Math.cos(-27.4698*Math.PI/180),z=-({la}+27.4698)*111320;c.x=x;c.z=z;c.h={h};c.vx=c.vz=0;c.y=0}})()")
      await pg.wait_for_timeout(3000)
      r=await pg.evaluate(AB)
      ims=[Image.open(io.BytesIO(base64.b64decode(r[k]['img'].split(',')[1]))).convert('RGB') for k in ('off','on')]
      d=ImageChops.difference(*ims).convert('L'); hist=d.histogram(); big=sum(hist[25:])/ (ims[0].size[0]*ims[0].size[1])
      ims[1].save(f'/tmp/tblob_{hr}_{name}.png')
      print(hr,name,'calls',r['off']['calls'],'->',r['on']['calls'],'tris',r['off']['tris'],'->',r['on']['tris'],'inst',r['on']['n'],'want',r['want'],'set',r['set'],'diff%',round(big*100,3))
      if r['on']['calls']>=r['off']['calls'] or r['on']['n']!=r['want'] or big>.005: ok=False
    # a hidden car must drop out of the batch
    h=await pg.evaluate("(()=>{const G=__G,v=G.traffic.cars.find(v=>v.mesh.visible);G.BLOBS.on=true;G.blobBatch(G.scene);const a=G.BLOBS.n;v.mesh.visible=false;G.blobBatch(G.scene);const b=G.BLOBS.n;v.mesh.visible=true;G.blobBatch(G.scene);return [a,b,G.BLOBS.n]})()")
    print('hide',h)
    if not(h[1]==h[0]-1 and h[2]==h[0]): ok=False
    print('ERR',errs[:5])
    print('RESULT','PASS' if ok and not errs else 'FAIL')
    await b.close()
asyncio.run(main())
