# Traffic-light bulbs: pair colours consistent (only the near slots 0..count, v100+) + GPU upload size per frame (old build ~32 KB/frame, v32+ <1 KB).
import asyncio,os,sys
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=await b.new_page(viewport={'width':844,'height':390})
    await pg.add_init_script("(()=>{window.__bsd={n:0,b:0};const f=WebGL2RenderingContext.prototype.bufferSubData;WebGL2RenderingContext.prototype.bufferSubData=function(t,o,a,so,len){window.__bsd.n++;window.__bsd.b+=(len!==undefined?len*(a.BYTES_PER_ELEMENT||1):(a.byteLength||0));return f.apply(this,arguments)}})()")
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto(os.environ.get('B3D','file://'+os.path.abspath('dist/index.html')));await pg.wait_for_timeout(14000)
    await pg.evaluate("document.getElementById('helpX').click()");await pg.wait_for_timeout(3000)
    await pg.evaluate("__G.scene.traverse(o=>{if(o.userData&&o.userData.tl&&o.isInstancedMesh)window.__BU=o})")
    has=await pg.evaluate("!!window.__BU")
    print('bulbs found',has)
    if not has:
      print(await pg.evaluate("Object.keys(__G).join(',')"));await b.close();return
    await pg.evaluate("__bsd.n=0;__bsd.b=0;window.__f0=__G.renderer.info.render.frame");v0=await pg.evaluate("[__BU.instanceColor.version, performance.now()]")
    mism_tot=0
    for i in range(6):
      await pg.wait_for_timeout(1500)
      r=await pg.evaluate("""(()=>{const B=__BU,tl=B.userData.tl,a=B.instanceColor.array;let bad=0;
       // sample state at last rendered time is unknown; accept states matching either colour code of current or previous phase
       for(let k=0;k<B.count/2;k++){const g=a[k*6+1],r=a[k*6];const s=r<.2&&g>.9?'G':r>.9&&g>.7?'Y':'R';const g2=a[k*6+4],r2=a[k*6+3];const s2=r2<.2&&g2>.9?'G':r2>.9&&g2>.7?'Y':'R';
        const ok={'G':['R'],'Y':['Y'],'R':['G','R']};if(!(ok[s]||[]).includes(s2))bad++}
       return [bad,(B.count/2)+"/"+tl.length,B.instanceColor.version]})()""")
      mism_tot+=r[0]
    v1=await pg.evaluate("[__BU.instanceColor.version, performance.now()]")
    # pg.evaluate("__G.renderer?__G.renderer.info.render.frame:0")
    bs=await pg.evaluate('[__bsd.n,__bsd.b,__G.renderer.info.render.frame-__f0]');print('frames',bs[2],'bufferSubData calls/frame',round(bs[0]/bs[2],1),'KB/frame',round(bs[1]/bs[2]/1024,1))
    print('lights',r[1],'inconsistent pairs',mism_tot,'uploads',v1[0]-v0[0],'in',round((v1[1]-v0[1])/1000,1),'s','ERR',errs[:3])
    await b.close()
asyncio.run(main())
