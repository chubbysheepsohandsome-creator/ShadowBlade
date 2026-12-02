# 名将绝技：5 名名将在大世界里出独门招式（招名显示）、初遇提示，3 种手机尺寸截图 + 无 pageerror
import asyncio,os,sys
from playwright.async_api import async_playwright
OUT=sys.argv[1] if len(sys.argv)>1 else '/tmp'
NAMED=[('onimaru',4250,'nm_rush'),('kongo',8550,'nm_quake'),('shuten',11850,'nm_flame'),('shirayuki',14650,'nm_blink'),('kurogane',17850,'nm_wall')]
async def main():
  bad=0
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
    for n,w,h in [('se',667,375),('i14',844,390),('pm',932,430)]:
      ctx=await b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,is_mobile=True,has_touch=True)
      pg=await ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
      await pg.goto('file://'+os.path.abspath('dist/index.html'));await pg.wait_for_timeout(1500)
      await pg.evaluate("localStorage.clear();location.reload()");await pg.wait_for_timeout(1800)
      await pg.evaluate("SV.world={started:1,main:5,shr:{0:1,1:1,2:1,3:1,4:1,5:1},q:{},lastShr:0,pos:1200,camps:{c0:'done'},items:Object.fromEntries(WORLD.items.map(i=>[i.id,1])),bossDone:{oboro:1,genmei:1,enki:1,hyoga:1}};saveSV();openPanel('world')");await pg.wait_for_timeout(800)
      await pg.evaluate("TALK&&TALK.finish()");await pg.wait_for_timeout(300)
      for i,(nid,x,sig) in enumerate(NAMED):
        await pg.evaluate(f"if(G.state==='LVL')document.querySelector('#cards .card').click();for(const e of G.en.slice())G.en.splice(G.en.indexOf(e),1);for(const k in W_.active)delete W_.active[k];G.p.x={x-420};G.p.face=1;G.p.inv=99;G.p.hp=G.p.maxHp;G.camX={x-420}-G.W*.45;worldRegion(G,true)")
        await pg.wait_for_timeout(700)
        await pg.evaluate(f"if(G.state==='LVL')document.querySelector('#cards .card').click();G.p.x={x-300}");await pg.wait_for_timeout(500)
        info=await pg.evaluate(f"(()=>{{const e=G.en.find(o=>o.named==='{nid}');return e?{{ag:e.aggro,met:e.met,mv:Object.keys(e.moves||{{}}),toast:document.getElementById('toast').textContent}}:null}})()")
        if not info or not info['met'] or sig not in info['mv'] or '名将' not in info['toast']:
          bad+=1;print('  FAIL meet',nid,info)
        if i in (0,3):await pg.screenshot(path=f'{OUT}/named_{n}_{nid}_meet.png')
        # force the signature move through the normal AI path and catch its name on screen
        await pg.evaluate(f"(()=>{{if(G.state==='LVL')document.querySelector('#cards .card').click();const e=G.en.find(o=>o.named==='{nid}');if(!e)return;e.moves={{{sig}:1}};e.st='RECOVER';e.stT=0;G.p.x=e.x-90}})()")
        got=None
        for k in range(30):
          await pg.wait_for_timeout(60)
          got=await pg.evaluate(f"(()=>{{if(G.state==='LVL')document.querySelector('#cards .card').click();const e=G.en.find(o=>o.named==='{nid}');return e&&e.mvT>0.9?e.mvName:null}})()")
          if got:break
        if not got:bad+=1;print('  FAIL sig name',nid)
        if i in (0,2,4):await pg.screenshot(path=f'{OUT}/named_{n}_{nid}_sig.png')
        # let the fight run with real damage for a while (exercise grab/charge/breath/tele), keep player alive
        await pg.evaluate(f"(()=>{{const e=G.en.find(o=>o.named==='{nid}');if(e)e.moves=NAMEDK['{nid}'].mv}})()")
        for k in range(20):
          await pg.evaluate("G.p.inv=0;if(G.p.hp<3)G.p.hp=G.p.maxHp;if(Math.random()<.5)G.deflect();else G.attack();if(G.state==='LVL')document.querySelector('#cards .card').click()");await pg.wait_for_timeout(150)
        await pg.evaluate(f"G.p.inv=99;(()=>{{const e=G.en.find(o=>o.named==='{nid}');if(e){{e.hp=.01;G.hitEnemy(e,{{force:1}})}}}})()");await pg.wait_for_timeout(900)
        dead=await pg.evaluate(f"!!WS().named['{nid}']")
        if not dead:bad+=1;print('  FAIL kill',nid,await pg.evaluate("G.state"))
        await pg.evaluate("if(G.state==='LVL')document.querySelector('#cards .card').click();if(G.state==='OVER'||G.state==='WAIT'){}");await pg.wait_for_timeout(200)
      print(n,'errs',errs[:3]);bad+=len(errs)
      await ctx.close()
    await b.close()
  print('FAIL' if bad else 'PASS')
asyncio.run(main())
