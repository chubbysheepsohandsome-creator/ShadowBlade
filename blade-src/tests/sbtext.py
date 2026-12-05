# 战斗飘字不再糊成一团：同一句提示连续触发只留一条（原处刷新）、不同提示互相错开、长提示在屏幕边缘不被切掉；
# 妖狐祠（未镇压时）有红色名牌，镇压后消失。3 种手机尺寸，无 pageerror / console.error。用法：python3 tests/sbtext.py <outdir>
import asyncio,os,sys
from playwright.async_api import async_playwright
OUT=sys.argv[1] if len(sys.argv)>1 else '/tmp'
CASES=[('se',667,375),('i14',844,390),('pm',932,430)]
async def main():
  bad=[]
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
    for n,w,h in CASES:
      ctx=await b.new_context(viewport={'width':w,'height':h},device_scale_factor=1,is_mobile=True,has_touch=True)
      pg=await ctx.new_page();errs=[]
      pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:m.type=='error' and errs.append(m.text))
      await pg.goto('file://'+os.path.abspath('dist/index.html'));await pg.wait_for_timeout(1500)
      await pg.evaluate("localStorage.clear();location.reload()");await pg.wait_for_timeout(1800)
      await pg.evaluate("startMode('story',{ch:0,noTalk:1})");await pg.wait_for_timeout(800)
      await pg.evaluate("TALK&&TALK.finish();G.p.inv=99")
      # 1) 同一句重复 4 次 → 只有 1 条
      r=await pg.evaluate("""(()=>{G.texts.length=0;const x=G.p.x+80;for(let i=0;i<4;i++)G.text(x+i*6,GY-120,'被格开！先弹刀','#cbd5e1',.8);return G.texts.filter(t=>t.t==='被格开！先弹刀').length})()""")
      if r!=1:bad.append(f'{n} dup count {r}')
      # 2) 不同提示同一位置 → 纵向错开
      r=await pg.evaluate("""(()=>{const x=G.p.x+80;G.text(x,GY-120,'反击！','#fca5a5',.8);G.text(x,GY-120,'架势崩坏！按「斩」处决','#ef4444',1);const L=G.texts.filter(t=>!t.num).map(t=>t.y);let m=1e9;for(let i=0;i<L.length;i++)for(let j=i+1;j<L.length;j++)m=Math.min(m,Math.abs(L[i]-L[j]));return [L.length,m]})()""")
      if r[0]!=3 or r[1]<14:bad.append(f'{n} stack {r}')
      await pg.wait_for_timeout(250);await pg.screenshot(path=f'{OUT}/{n}_stack.png')
      # 3) 一段时间后同一句再次出现，仍只有 1 条且会消失
      await pg.wait_for_timeout(1500)
      r=await pg.evaluate("G.texts.filter(t=>!t.num).length")
      if r!=0:bad.append(f'{n} not faded {r}')
      # 4) 屏幕右缘的长提示：截图检查
      await pg.evaluate("G.text(G.camX+G.W-10,GY-140,'架势崩坏！按「斩」处决','#ef4444',1);G.text(G.camX+8,GY-140,'灵符不足（处决可补充）','#94a3b8',.9)")
      await pg.wait_for_timeout(200);await pg.screenshot(path=f'{OUT}/{n}_edge.png')
      # 5) 妖狐祠名牌
      await pg.evaluate("toHub();SV.world={started:1,main:1,camps:{c0:'done'},bossDone:{oboro:1},shr:{0:1,1:1},q:{s5:1},lastShr:1,pos:4900};saveSV();openPanel('world')");await pg.wait_for_timeout(900)
      await pg.evaluate("TALK&&TALK.finish()");await pg.wait_for_timeout(200)
      await pg.evaluate("for(const e of G.en.slice())if(!e.boss)G.en.splice(G.en.indexOf(e),1);G.p.x=4880;G.p.face=1;G.p.inv=99");await pg.wait_for_timeout(1200)
      await pg.screenshot(path=f'{OUT}/{n}_fox.png')
      near=await pg.evaluate("W_.near&&W_.near.o&&W_.near.o.id")
      await pg.evaluate("WS().bossDone.kagero=1");await pg.wait_for_timeout(500)
      await pg.screenshot(path=f'{OUT}/{n}_fox_done.png')
      print(n,'near',near,errs[:3])
      if errs:bad.append(f'{n} errors {errs[:3]}')
      await ctx.close()
    await b.close()
  print('FAIL' if bad else 'PASS',bad)
asyncio.run(main())
