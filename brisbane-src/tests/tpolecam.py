# v174: a street pole (traffic light / sign post / lamp pole) right beside the chase camera must not fill the screen as a black slab.
# For 8 traffic lights: camera 0.8 m from the pole looking past it -> hiding all NEARGB street furniture changes the centre pixel by < 12 (pole faded out);
# camera 3 m away -> the pole is still drawn (change > 20). Old builds fail the near check.
import asyncio,os,json
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=await b.new_page(viewport={'width':844,'height':390},has_touch=True)
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto(os.environ.get('B3D','file://'+os.path.abspath('dist/index.html')));await pg.wait_for_timeout(14000)
    await pg.evaluate("document.getElementById('helpX').click(); __G.setRain(false); __G.setTime(12)")
    res=[]
    for k in range(8):
      t=await pg.evaluate(f"(()=>{{const G=__G,L=G.scene.children.find(o=>o.userData&&o.userData.tl).userData.tl;const n=L[({k}*97)%L.length];const c=G.P.car;c.x=n.x;c.z=n.z;c.y=n.y;c.vx=c.vz=0;c.speed=0;G.snapCam();return [n.tlx,n.tlz,n.ax]}})()")
      await pg.wait_for_timeout(1500)
      r=await pg.evaluate("""(t)=>{const G=__G,R=G.renderer,gl=R.getContext(),C=G.camera,out=[];const [x,z,ax]=t;
        for(const D of [.8,3]){const dx=Math.sin(ax+.7),dz=Math.cos(ax+.7);C.position.set(x-dx*D,2.9,z-dz*D);C.lookAt(x+dx*20,2.4,z+dz*20);C.updateMatrixWorld();
          const X=gl.drawingBufferWidth>>1,Y=gl.drawingBufferHeight>>1;const rd=()=>{R.render(G.scene,C);const a=new Uint8Array(4);gl.readPixels(X,Y,1,1,gl.RGBA,gl.UNSIGNED_BYTE,a);return a};
          const a=rd();G.NEARGB.list.forEach(m=>m.userData.hv=m.visible);G.NEARGB.list.forEach(m=>m.visible=false);const b=rd();G.NEARGB.list.forEach(m=>m.visible=m.userData.hv);
          out.push(Math.abs(a[0]-b[0])+Math.abs(a[1]-b[1])+Math.abs(a[2]-b[2]))}return out}""",t)
      ok=r[0]<12 and r[1]>20; res.append(ok); print(k,[int(v) for v in t[:2]],'near/far diff',r,'OK' if ok else 'BAD')
    print('pageerrors',errs)
    print('RESULT', 'PASS' if all(res) and not errs else 'FAIL', sum(res),'/',len(res))
    await b.close()
asyncio.run(main())
