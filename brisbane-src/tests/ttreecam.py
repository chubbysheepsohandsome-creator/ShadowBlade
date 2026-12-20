# Tree crowns vs the chase camera (on foot, where street trees stand on the footpath).
# Samples 300 footpath spots (fixed seed), keeps the ones where the camera is inside / within .4 m of a crown or a crown
# cuts the camera->player line, then for up to 10 of them renders with and without the tree crowns and measures
#   occ  = share of pixels that change in a box round the player (crown hiding the player)
#   blob = share of the whole screen that changes (crown filling the view)
# PASS = mean occ <= .25 and no spot with blob > .35. Shots: /tmp/ttreecam<k>.jpg
import asyncio,os,json,base64
from playwright.async_api import async_playwright
FIND=open(os.path.join(os.path.dirname(__file__),'ttreecam.js')).read()
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=await b.new_page(viewport={'width':844,'height':390},has_touch=True)
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto(os.environ.get('B3D','file://'+os.path.abspath('dist/index.html')));await pg.wait_for_timeout(15000)
    await pg.evaluate("document.getElementById('helpX').click(); __G.setRain(false); __G.setTime(11); __G.toggleCar()")
    await pg.wait_for_timeout(800)
    r=await pg.evaluate(FIND)
    print('mode',r['mode'],'samples',r['n'],'inside',r['inside'],'lt.4',r['lt'],'occl',r['occl'])
    occs=[];blobs=[]
    for k,s in enumerate(r['bad'][:10]):
      m=await pg.evaluate("""(s)=>new Promise(res=>{const G=__G,W=G.W,c=G.P;c.x=s[0];c.z=s[1];c.h=s[2];G.snapCam();
        const shot=()=>{G.renderer.render(G.scene,G.camera);const gl=G.renderer.getContext();const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight;const px=new Uint8Array(w*h*4);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,px);return [px,w,h]};
        setTimeout(()=>{W.treeLOD(G.camera.position.x,G.camera.position.z,true);const [A,w,h]=shot();const hid=[];for(const t of W.TREE_LOD){hid.push(t.hi.visible,t.lo.visible);t.hi.visible=t.lo.visible=false}const [B]=shot();let i=0;for(const t of W.TREE_LOD){t.hi.visible=hid[i++];t.lo.visible=hid[i++]}
          const v=new G.camera.position.constructor(c.x,(c.y||W.ground(c.x,c.z))+.9,c.z).project(G.camera);const cx=(v.x*.5+.5)*w,cy=(v.y*.5+.5)*h;const bw=w*.05,bh=h*.17;
          let nd=0,nb=0,na=0,nt=0;for(let y=0;y<h;y+=2)for(let x=0;x<w;x+=2){const o=(y*w+x)*4;const d=Math.abs(A[o]-B[o])+Math.abs(A[o+1]-B[o+1])+Math.abs(A[o+2]-B[o+2])>40;nt++;if(d)nd++;if(Math.abs(x-cx)<bw&&Math.abs(y-cy)<bh){nb++;if(d)na++}}
          G.renderer.render(G.scene,G.camera);res([+(na/Math.max(1,nb)).toFixed(2),+(nd/nt).toFixed(2),G.renderer.domElement.toDataURL('image/jpeg',.8)])},1500)})""",s)
      occs.append(m[0]);blobs.append(m[1]);open(f'/tmp/ttreecam{k}.jpg','wb').write(base64.b64decode(m[2].split(',')[1]))
      print(k,'spot',[round(v,1) for v in s[:3]],s[3:],'occ',m[0],'blob',m[1])
    mo=sum(occs)/max(1,len(occs));mb=max(blobs or [0])
    print('mean occ',round(mo,2),'max blob',mb,'ERR',errs[:3])
    print('RESULT','PASS' if mo<=.25 and mb<=.35 and not errs else 'FAIL')
    await b.close()
asyncio.run(main())
