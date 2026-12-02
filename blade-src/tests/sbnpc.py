# NPC 名牌 / 主线追踪行 / 六境图：3 种手机尺寸截图 + 检查 #obj 不换行
import asyncio,os,sys
from playwright.async_api import async_playwright
OUT=sys.argv[1] if len(sys.argv)>1 else '/tmp'
async def main():
  bad=0
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
    for n,w,h in [('se',667,375),('i14',844,390),('pm',932,430)]:
      ctx=await b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,is_mobile=True,has_touch=True)
      pg=await ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
      await pg.goto('file://'+os.path.abspath('dist/index.html'));await pg.wait_for_timeout(1500)
      await pg.evaluate("localStorage.clear();location.reload()");await pg.wait_for_timeout(1800)
      await pg.evaluate("SV.world={started:1,main:0,shr:{0:1},q:{},lastShr:0,pos:1200};saveSV();openPanel('world')");await pg.wait_for_timeout(800)
      await pg.evaluate("TALK&&TALK.finish()");await pg.wait_for_timeout(300)
      await pg.evaluate("G.p.x=1240;G.p.face=1;G.p.inv=99");await pg.wait_for_timeout(1500)
      await pg.screenshot(path=f'{OUT}/npc_{n}_village.png')
      ob=await pg.evaluate("(()=>{const o=document.getElementById('obj');const r=o.getBoundingClientRect();return {h:r.height,w:r.width,split:o.classList.contains('split'),t:o.textContent}})()")
      if ob['h']>24 or not ob['split']:bad+=1
      await pg.evaluate("const w=WS();w.camps.c0='done';Object.assign(w.bossDone,{oboro:1,genmei:1,enki:1});w.main=4;G.p.x=13290;G.camX=13290-G.W*.45;worldRegion(G,true)");await pg.wait_for_timeout(1200)
      await pg.screenshot(path=f'{OUT}/npc_{n}_snow.png')
      await pg.evaluate("worldMap()");await pg.wait_for_timeout(500)
      await pg.screenshot(path=f'{OUT}/npc_{n}_map.png')
      await pg.evaluate("worldExit&&worldExit();toHub();startMode('story',{ch:0,noTalk:1})");await pg.wait_for_timeout(900)
      st=await pg.evaluate("document.getElementById('obj').className")
      if 'split' in st:bad+=1
      print(n,ob,'story obj class:',repr(st),'errs',errs[:2]);bad+=len(errs)
      await ctx.close()
    await b.close()
  print('FAIL' if bad else 'PASS')
asyncio.run(main())
