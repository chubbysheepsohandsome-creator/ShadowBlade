# Rain on building walls (v183): street-level shots of brick / house / concrete / glass walls, dry vs rain, 13:00.
# PASS = no page/shader errors and the wall pixels get darker in rain (mean wall-centre luminance wet < dry at every spot).
# Usage: B3D=url OUT=/tmp/wallwet python3 tests/twallwet.py   (look at the PNGs)
import asyncio,os,base64,io
from playwright.async_api import async_playwright
PICK = """(()=>{const out=[];const seen=[];
 for(const ck of ['wall2','wall3','wall5','wall1','wall0']){let n=0;
 __G.scene.traverse(o=>{if(n>=1||!o.isMesh||!o.geometry||(o.userData.ck||'')!==ck)return;
  const g=o.geometry,P=g.attributes.position,N=g.attributes.normal,ix=g.index;const st=g.drawRange.start,cnt=Math.min(g.drawRange.count,(ix?ix.count:P.count)-st);
  for(let i=st;i<st+cnt;i+=3*17){const a=ix?ix.getX(i):i;if(a>=P.count||!N)continue;const x=P.getX(a),z=P.getZ(a),nx=N.getX(a),nz=N.getZ(a);
   if(Math.abs(N.getY(a))>.2||P.getY(a)>1)continue;if(seen.some(([u,v])=>Math.hypot(u-x,v-z)<300))continue;if(Math.hypot(x,z)>3000)continue;
   seen.push([x,z]);out.push([ck,x,z,nx,nz]);n++;break}});}
 return out})()"""
SHOT = """(async()=>{{__G.setTime(13);const c=__G.P.car;c.x={x}+{nx}*16;c.z={z}+{nz}*16;c.vx=c.vz=0;c.speed=0;__G.snapCam();
 await new Promise(r=>setTimeout(r,2200));const cam=__G.camera;
 cam.position.set({x}+{nx}*14,2.2,{z}+{nz}*14);cam.lookAt({x},4,{z});__G.renderer.render(__G.scene,cam);
 const cv=__G.renderer.domElement;const g=document.createElement('canvas');g.width=cv.width;g.height=cv.height;const x2=g.getContext('2d');x2.drawImage(cv,0,0);
 const W=cv.width,H=cv.height,d=x2.getImageData(W*.4|0,H*.3|0,W*.2|0,H*.3|0).data;let s=0;for(let i=0;i<d.length;i+=4)s+=.3*d[i]+.59*d[i+1]+.11*d[i+2];
 return [cv.toDataURL('image/png'),s/(d.length/4)]}})()"""
async def main():
  out=os.environ.get('OUT','/tmp/wallwet');os.makedirs(out,exist_ok=True)
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=await b.new_page(viewport={'width':844,'height':390},has_touch=True)
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.on('console',lambda m: errs.append(m.text[:200]) if m.type=='error' and 'Shader' in m.text else None)
    await pg.goto(os.environ.get('B3D','file://'+os.path.abspath('dist/index.html')));await pg.wait_for_timeout(14000)
    await pg.evaluate("document.getElementById('helpX').click(); __G.setRain(false);")
    pts=await pg.evaluate(PICK); print('spots',[(p[0],round(p[1]),round(p[2])) for p in pts])
    L={}
    for rain in (0,1):
      await pg.evaluate(f"__G.setRain({'true' if rain else 'false'})"); await pg.wait_for_timeout(7000)
      for i,(ck,x,z,nx,nz) in enumerate(pts):
        d,l=await pg.evaluate(SHOT.format(x=x,z=z,nx=nx,nz=nz))
        open(f'{out}/w{i}_{ck}_{"wet" if rain else "dry"}.png','wb').write(base64.b64decode(d.split(',')[1]))
        L.setdefault(i,[ck,0,0])[1+rain]=round(l,1)
    print('lum dry/wet',L); print('errors',errs)
    ok=not errs and pts and all(v[2]<v[1] for v in L.values())
    print('RESULT', 'PASS' if ok else 'FAIL')
    await b.close()
asyncio.run(main())
