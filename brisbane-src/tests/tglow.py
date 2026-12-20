# v141 gate: street-lamp night glow (extras.js lampGlow / LAMP_GLOW, driven by world.js setNight).
# At 11:00 the glow material is hidden (0 draw calls); at 21:30 dry and rain, the same frame rendered with the 'lamp-glow' mesh off/on
# (traffic hidden) brightens the image at >= 2 of 3 lamp spots, adds exactly 1 draw call, and there are no page errors.
# SHOTS=<dir> saves glow_<t>_<spot>_<on|off>.png
import asyncio,os,base64
from playwright.async_api import async_playwright
URL=os.environ.get('B3D','file://'+os.path.abspath('dist/index.html'))
AB="""(async()=>{const G=__G,R=G.renderer,c=G.camera,m=G.scene.getObjectByName('lamp-glow'),img={},calls={};R.info.autoReset=false;for(const on of [0,1]){m.visible=!!on;R.info.reset();G.FOGCULL.begin(G.scene,c,false);R.render(G.scene,c);G.FOGCULL.end();calls[on]=R.info.render.calls;img[on]=R.domElement.toDataURL('image/png')}m.visible=true;R.info.autoReset=true;
const ld=s=>new Promise(r=>{const q=new Image();q.onload=()=>r(q);q.src=s});const [a,b]=[await ld(img[0]),await ld(img[1])];const w=a.width,h=a.height;
const px=q=>{const cv=document.createElement('canvas');cv.width=w;cv.height=h;const x=cv.getContext('2d');x.drawImage(q,0,0);return x.getImageData(0,0,w,h).data};const A=px(a),B=px(b);let d=0,s=0;for(let k=0;k<A.length;k+=4){const q=B[k]+B[k+1]+B[k+2]-A[k]-A[k+1]-A[k+2];if(Math.abs(q)>9)d++;s+=q}
return {diff:+(100*d/(w*h)).toFixed(3),gain:+(s/(w*h)).toFixed(3),dcalls:calls[1]-calls[0],vis:m.material.visible,shot:img[1],shot0:img[0]}})()"""
SP="""(()=>{const G=__G,o=[];const L=G.W.LAMPS.filter(l=>l[1]<.5);for(let i=7;i<L.length&&o.length<3;i+=97){const [x,,z]=L[i];let best=null,bd=1e9;for(const e of G.edges){if(!e.car)continue;const A=G.nodes[e.a],B=G.nodes[e.b];const d=Math.hypot((A.x+B.x)/2-x,(A.z+B.z)/2-z);if(d<bd){bd=d;best=e}}if(!best||bd>30)continue;const A=G.nodes[best.a],B=G.nodes[best.b];const h=Math.atan2(B.x-A.x,B.z-A.z);o.push(['l'+o.length,x-Math.sin(h)*28,z-Math.cos(h)*28,h])}return [o,G.W.LAMPS.length]})()"""
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=await b.new_page(viewport={'width':844,'height':390},has_touch=True); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto(URL);await pg.wait_for_timeout(14000)
    await pg.evaluate("document.getElementById('helpX').click()")
    if not await pg.evaluate("!!__G.scene.getObjectByName('lamp-glow')"): print('RESULT FAIL no lamp-glow mesh'); await b.close(); return
    spots,nl=await pg.evaluate(SP); print('lamps',nl,'spots',[(s[0],int(s[1]),int(s[2])) for s in spots])
    fail=0;lit={0:0,1:0}
    await pg.evaluate("__G.setTime(11);__G.setRain(0)");await pg.wait_for_timeout(2500)
    if await pg.evaluate("__G.scene.getObjectByName('lamp-glow').material.visible"): print('day: glow visible'); fail=1
    for t,r in ((21.5,0),(21.5,1)):
      await pg.evaluate(f"__G.setTime({t});__G.setRain({r})")
      for name,x,z,h in spots:
        await pg.evaluate(f"(()=>{{const c=__G.P.car;c.x={x};c.z={z};c.h={h};c.vx=c.vz=0;c.speed=0;c.y=0;__G.snapCam()}})()")
        await pg.wait_for_timeout(2500)
        await pg.evaluate("__G.traffic.cars.forEach(v=>v.mesh&&(v.mesh.visible=false))")
        o=await pg.evaluate(AB); sh=o.pop('shot'); sh0=o.pop('shot0')
        if os.environ.get('SHOTS'):
          for k,v in (('on',sh),('off',sh0)): open(f"{os.environ['SHOTS']}/glow_{t}{'r' if r else ''}_{name}_{k}.png",'wb').write(base64.b64decode(v.split(',')[1]))
        print(t,'rain' if r else 'dry',name,o)
        if not o['vis'] or o['dcalls']!=1: fail=1
        if o['diff']>0.02 and o['gain']>0: lit[r]+=1
    if lit[0]<2 or lit[1]<2: fail=1
    print('ERR',errs[:3]); fail|=bool(errs)
    print('RESULT','FAIL' if fail else 'PASS','lit dry/rain',lit[0],lit[1])
    await b.close()
asyncio.run(main())
