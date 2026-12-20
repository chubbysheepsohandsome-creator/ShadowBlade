# v53：大世界里的两行提示条带回大厅后再打开面板（成就）——先收起旧的一行，单行放进标题栏下的空隙，不压卡片；
# 实在放不下的长提示立刻淡出（≤0.35 秒），不在面板中间停 0.65 秒。3 种手机尺寸，无 pageerror。
import asyncio,os,sys
from playwright.async_api import async_playwright
URL='file://'+os.path.abspath(sys.argv[2] if len(sys.argv)>2 else 'dist/index.html')
OUT=sys.argv[1] if len(sys.argv)>1 else '/tmp/sbtoastpanel';os.makedirs(OUT,exist_ok=True)
OV="""(()=>{const t=document.getElementById('toast'),a=t.getBoundingClientRect(),hit=[];if(!t.classList.contains('on'))return {on:false,op:+getComputedStyle(t).opacity,hit};
 for(const e of document.querySelectorAll('#panel .ach,#panel h2,#panel button,#panel .achg')){const r=e.getBoundingClientRect();if(!r.width)continue;if(Math.min(a.right,r.right)-Math.max(a.left,r.left)>2&&Math.min(a.bottom,r.bottom)-Math.max(a.top,r.top)>2)hit.push(e.className||e.tagName)}
 return {on:true,op:+getComputedStyle(t).opacity,hit,tp:!!t.querySelector('.tp'),txt:t.textContent,top:a.top,bot:a.bottom}})()"""
async def main():
  bad=[]
  def chk(c,m):
    if not c:bad.append(m);print('  FAIL',m)
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
    for n,w,h in [('se',667,375),('i14',844,390),('pm',932,430)]:
      ctx=await b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,is_mobile=True,has_touch=True)
      pg=await ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
      await pg.goto(URL);await pg.wait_for_timeout(1500);await pg.evaluate("localStorage.clear();location.reload()");await pg.wait_for_timeout(2000)
      await pg.evaluate("SV.school='PARRY';SV.world={started:1,main:1,shr:{0:1},q:{},inv:{},camps:{},lastShr:0,pos:1200};saveSV();openPanel('world')");await pg.wait_for_timeout(900)
      await pg.evaluate("TALK&&TALK.finish()");await pg.wait_for_timeout(500)
      # 1) 两行提示（成就 + 离开）→ 大厅 → 成就面板
      await pg.evaluate("toast('🏆 成就达成 ×5：<b>拔营、名将录</b> 等 · +5300 魂玉')");await pg.wait_for_timeout(400)
      await pg.evaluate("G.soulRun=345;worldLeave()");await pg.wait_for_timeout(600)
      hb=await pg.evaluate("[!!document.querySelector('#toast .tp'),document.getElementById('toast').classList.contains('low')]")
      chk(hb==[True,True],n+' hub two-line low '+str(hb))
      await pg.evaluate("openPanel('ach')");await pg.wait_for_timeout(120)
      r=await pg.evaluate(OV);print(n,'panel',r);await pg.screenshot(path=f'{OUT}/{n}_ach.png')
      chk(r['on'] and not r['tp'] and r['txt'].startswith('已离开大世界') and not r['hit'],n+' newest line kept, no overlap '+str(r))
      await pg.wait_for_timeout(700);r2=await pg.evaluate(OV);chk(r2['on'] and not r2['hit'],n+' still readable after 0.8s '+str(r2))
      # 2) 放不下的长提示 → 打开面板立刻淡出
      await pg.evaluate("document.getElementById('pBack').click()");await pg.wait_for_timeout(400)
      await pg.evaluate("toast('一条很长很长的提示：'+'刀折魂散，在地藏处醒来，携带的魂玉留在倒下处，'.repeat(6))");await pg.wait_for_timeout(300)
      await pg.evaluate("openPanel('ach')");await pg.wait_for_timeout(350)
      r=await pg.evaluate(OV);print(n,'long',r);await pg.screenshot(path=f'{OUT}/{n}_long.png')
      chk((not r['on'] and r['op']<.05) or (r['on'] and not r['hit']),n+' long toast gone or clear '+str(r))
      # 3) 大厅里的提示本身不受影响（仍在底部、2.6 秒）
      await pg.evaluate("document.getElementById('pBack').click()");await pg.wait_for_timeout(400)
      await pg.evaluate("toast('领取军令赏金 +150')");await pg.wait_for_timeout(1500)
      r=await pg.evaluate("[document.getElementById('toast').classList.contains('on'),document.getElementById('toast').classList.contains('low')]");chk(r==[True,True],n+' hub toast '+str(r))
      chk(not errs,n+' pageerror '+str(errs));await ctx.close()
    await b.close()
  print('PASS' if not bad else 'FAIL '+str(bad));sys.exit(1 if bad else 0)
asyncio.run(main())
