# v217 visual gate for FCBM: a zoomed telephoto camera ~75 m from far traffic cars (still on the far path), same frame with FCBM off
# vs on. PASS when the cars are in frame (car pixels differ from an empty frame), off/on diff <= 0.5 %, no page errors.
import asyncio,os,base64
from playwright.async_api import async_playwright
URL=os.environ.get('B3D','file://'+os.path.abspath('dist/index.html'))
AB="""(async(k)=>{const G=__G,R=G.renderer,c=G.camera,B=G.FCBM,F=G.FARCAR;const cars=[...F.set].filter(g=>g.parent&&g.userData.wl&&g.userData.wl.visible);if(cars.length<=k)return null;
const g=cars[k],p=g.position;const sv={p:c.position.clone(),q:c.quaternion.clone(),f:c.fov};const a=Math.atan2(c.position.x-p.x,c.position.z-p.z);
c.position.set(p.x+Math.sin(a+.6)*75,p.y+7,p.z+Math.cos(a+.6)*75);c.lookAt(p.x,p.y+.8,p.z);c.fov=5;c.updateProjectionMatrix();c.updateMatrixWorld();
const img={},out={};const vis=cars.map(x=>x.visible);for(const v of ['none','off','on']){B.on=v==='on';cars.forEach((x,i)=>x.visible=v==='none'?false:vis[i]);for(let w=0;w<2;w++)G.farCarSync(G.scene,c,null);R.render(G.scene,c);out[v]=R.info.render.calls;img[v]=R.domElement.toDataURL('image/png')}
B.on=true;c.position.copy(sv.p);c.quaternion.copy(sv.q);c.fov=sv.f;c.updateProjectionMatrix();
const ld=s=>new Promise(r=>{const m=new Image();m.onload=()=>r(m);m.src=s});const L=[await ld(img.none),await ld(img.off),await ld(img.on)];const w=L[0].width,h=L[0].height;
const px=m=>{const cv=document.createElement('canvas');cv.width=w;cv.height=h;const x=cv.getContext('2d');x.drawImage(m,0,0);return x.getImageData(0,0,w,h).data};const [N,A,Bb]=L.map(px);
const df=(X,Y)=>{let d=0;for(let i=0;i<X.length;i+=4)if(Math.abs(X[i]-Y[i])+Math.abs(X[i+1]-Y[i+1])+Math.abs(X[i+2]-Y[i+2])>24)d++;return +(100*d/(w*h)).toFixed(3)};
out.car=df(N,A);out.diff=df(A,Bb);out.groups=B.groups;out.shot=img.on;out.shot0=img.off;return out})"""
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=await b.new_page(viewport={'width':844,'height':390},has_touch=True)
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto(URL);await pg.wait_for_timeout(14000)
    await pg.evaluate("document.getElementById('helpX').click(); __G.setRain(false); __G.toggleCar()")
    ok=True;seen=0
    for hr in (11,21):
      await pg.evaluate(f"__G.setTime({hr})"); await pg.wait_for_timeout(6000)
      for k in range(3):
        r=await pg.evaluate(AB+f"({k})")
        if not r: continue
        shot=r.pop('shot');shot0=r.pop('shot0')
        if os.environ.get('SHOTS'):
          for t,sh in (('on',shot),('off',shot0)): open(f"{os.environ['SHOTS']}/zoom_{hr}_{k}_{t}.png",'wb').write(base64.b64decode(sh.split(',')[1]))
        print(hr,k,r)
        if r['car']>0.3: seen+=1
        if r['diff']>0.5: ok=False
    print('ERR',errs[:5])
    print('RESULT','PASS' if ok and seen>=2 and not errs else 'FAIL','frames with cars',seen)
    await b.close()
asyncio.run(main())
