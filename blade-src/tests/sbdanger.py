# 危 警示：名将/精锐出招前，「危」+ 招式标签不与头顶名字/军令行重叠，屏幕边缘不被裁；用法 python3 tests/sbdanger.py <outdir> <tag>
import asyncio,os,sys
from playwright.async_api import async_playwright
OUT=sys.argv[1];TAG=sys.argv[2]
NAMED=[('onimaru',4250),('kongo',8550),('kurogane',17850)]
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
    for n,w,h in [('se',667,375),('i14',844,390),('pm',932,430)]:
      ctx=await b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,is_mobile=True,has_touch=True)
      pg=await ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
      await pg.goto('file://'+os.path.abspath('dist/index.html'));await pg.wait_for_timeout(1500)
      await pg.evaluate("localStorage.clear();location.reload()");await pg.wait_for_timeout(1800)
      await pg.evaluate("SV.world={started:1,main:5,shr:{0:1,1:1,2:1,3:1,4:1,5:1},q:{},lastShr:0,pos:1200,camps:{c0:'done'},items:Object.fromEntries(WORLD.items.map(i=>[i.id,1])),bossDone:{oboro:1,genmei:1,enki:1,hyoga:1}};saveSV();openPanel('world')");await pg.wait_for_timeout(800)
      await pg.evaluate("TALK&&TALK.finish()");await pg.wait_for_timeout(300)
      for nid,x in NAMED:
        await pg.evaluate(f"if(G.state==='LVL')document.querySelector('#cards .card').click();for(const e of G.en.slice())G.en.splice(G.en.indexOf(e),1);for(const k in W_.active)delete W_.active[k];G.p.x={x-300};G.p.face=1;G.p.inv=99;G.camX={x-300}-G.W*.45;worldRegion(G,true)")
        await pg.wait_for_timeout(2600)
        for atk in ['SWEEP','THRUST']:
          info=await pg.evaluate(f"(()=>{{if(G.state==='LVL')document.querySelector('#cards .card').click();const e=G.en.find(o=>o.named==='{nid}');if(!e)return null;G.p.x=e.x-160;e.st='WINDUP';e.atk='{atk}';e.wT=0;e.wD=99;e.mvT=0;G.paused=false;return {{h:e.h,sc:e.sc}}}})()")
          await pg.wait_for_timeout(250)
          await pg.screenshot(path=f'{OUT}/{TAG}_{n}_{nid}_{atk}.png')
        print(n,nid,info)
      print(n,'ERR',errs[:3])
      await ctx.close()
asyncio.run(main())
