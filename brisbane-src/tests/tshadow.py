# 阴影门 A/B：同一会话里比较 门关(旧行为, 永远画阴影) vs 门开；夜里无月时应省掉阴影 pass，白天/满月高悬时影子照旧
import asyncio,os,json
from playwright.async_api import async_playwright
URL=os.environ.get('B3D','file://'+os.path.abspath('dist/index.html'))
CNT="""(async()=>{const shc=async()=>{const r=__G.renderer;let n=0;const o0=r.renderBufferDirect;r.renderBufferDirect=function(cam,...a){if(cam.isOrthographicCamera)n++;return o0.call(this,cam,...a)};await new Promise(res=>requestAnimationFrame(()=>requestAnimationFrame(res)));r.renderBufferDirect=o0;return n};return """
CASES=[('day',10,.25,False),('dayrain',10,.25,True),('night_new',22,.0,False),('night_full',0,.5,False),('night_rain',0,.5,True),('dusk',18.75,.25,False)]
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=await b.new_page(viewport={'width':844,'height':390},has_touch=True)
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto(URL);await pg.wait_for_timeout(14000)
    await pg.evaluate("document.getElementById('helpX').click(); __G.traffic.cars.forEach(v=>v.mesh&&(v.mesh.visible=false))")
    bad=[]
    for name,t,ph,rain in CASES:
      await pg.evaluate(f"__G.MOON.phase={ph}; __G.setRain({str(rain).lower()}); __G.setTime({t})"); await pg.wait_for_timeout(5000 if rain else 2500)
      r={}
      for mode in ('old','new'):
        await pg.evaluate("__G.SHADOW_W.lo="+("-2;__G.SHADOW_W.hi=-1" if mode=='old' else ".09;__G.SHADOW_W.hi=.16")); await pg.wait_for_timeout(900)
        await pg.evaluate("__G.setTime(%s)"%t); await pg.wait_for_timeout(300)
        r[mode]=json.loads(await pg.evaluate(CNT+"JSON.stringify({...__G.renderer.info.render,sh:await shc(),w:__G.SHADOW_W.w,sun:+__G.scene.children.find(o=>o.isDirectionalLight).intensity.toFixed(3),au:__G.renderer.shadowMap.autoUpdate})})()"))
        await pg.screenshot(path=f'/tmp/tshadow_{name}_{mode}.png')
      o,n=r['old'],r['new'];print(name,'old',o['calls'],o['triangles'],'sh',o['sh'],'new',n['calls'],n['triangles'],'sh',n['sh'],'w',n['w'],'sun',n['sun'],'shadowUpdate',n['au'])
      if name in('day','dayrain','night_full') and n['w']<.99: bad.append(name+' lost shadows')
      if name in('night_new','night_rain') and (n['w']>0 or n['sh']>0 or o['sh']==0): bad.append(name+' shadow pass not skipped')
    print('ERR',errs[:3]); print('FAIL' if bad or errs else 'PASS',bad)
    await b.close()
asyncio.run(main())
