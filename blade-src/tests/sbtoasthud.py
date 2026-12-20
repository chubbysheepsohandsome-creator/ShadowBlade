# v54 提示条不压目标栏：进入大世界的瞬间解锁成就（目标栏此时还没填字），提示条之后要挪到目标栏下面，不能压住「◇ 目标 / ▶ 步数」。
# 用法: python3 tests/sbtoasthud.py <outdir> [html]；SE/i14/PM 三种手机尺寸
import asyncio,os,sys
from playwright.async_api import async_playwright
OUT=sys.argv[1] if len(sys.argv)>1 else '/tmp';SRC=os.path.abspath(sys.argv[2] if len(sys.argv)>2 else 'dist/index.html')
SAVE="SV.school='GALE';SV.world={started:1,main:6,shr:{0:1,1:1,2:1,3:1,4:1,5:1},q:{s1:2,s7:2,s6:2},lastShr:5,pos:16330,camps:{c0:1},bossDone:{oboro:1,genmei:1,enki:1,hyoga:1,saint:1},lvl:6,xp:0,xpNext:400,skills:[],inv:{charm:0,bead:0,steel:0}};saveSV()"
GEO="""(()=>{const t=document.getElementById('toast');if(!t.classList.contains('on')||getComputedStyle(t).opacity<.5)return null;const T=t.getBoundingClientRect();const hit=[];
 for(const id of ['wave','obj','pl','rt','boss']){const e=document.getElementById(id);if(!e||!e.offsetWidth||!e.offsetHeight||e.classList.contains('hide')||!e.textContent.trim())continue;const r=e.getBoundingClientRect();if(Math.min(T.right,r.right)-Math.max(T.left,r.left)>2&&Math.min(T.bottom,r.bottom)-Math.max(T.top,r.top)>2)hit.push(id)}
 return {hit,top:Math.round(T.top),bot:Math.round(T.bottom),txt:t.textContent.slice(0,24),off:T.left<0||T.right>innerWidth}})()"""
async def main():
  bad=[]
  def chk(c,m):
    if not c:bad.append(m);print('  FAIL',m)
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
    for n,w,h in [('se',667,375),('i14',844,390),('pm',932,430)]:
      ctx=await b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,is_mobile=True,has_touch=True)
      pg=await ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
      await pg.goto('file://'+SRC);await pg.wait_for_timeout(1500)
      await pg.evaluate("localStorage.clear();location.reload()");await pg.wait_for_timeout(1800)
      # 1) 进入大世界瞬间解锁「血月褪色」
      await pg.evaluate(SAVE+";openPanel('world')")
      seen=0;late=[]
      for i in range(16):
        await pg.wait_for_timeout(150);g=await pg.evaluate(GEO)
        if g is None:continue
        seen+=1
        if i>=3 and g['hit']:late.append((i,g))
        if i==6:await pg.screenshot(path=f'{OUT}/thud_{n}_enter.png');print(n,'enter',g)
      chk(seen>=8,n+' toast shown on entry '+str(seen));chk(not late,n+' toast over HUD after 0.6s '+str(late[:2]))
      # 2) 提示条出现时目标栏正好是空的（换区/换追踪的那一帧），下一帧才填字
      await pg.wait_for_timeout(2500)
      await pg.evaluate("(()=>{const o=document.getElementById('obj');o.textContent='';o._s='-';toast('🏆 成就达成：测试 · +100 魂玉')})()")
      await pg.wait_for_timeout(900);g=await pg.evaluate(GEO);print(n,'retrack',g)
      chk(g and not g['hit'] and not g['off'],n+' toast after obj refill '+str(g))
      ok=await pg.evaluate("document.getElementById('obj').textContent");chk(len(ok.strip())>0,n+' obj refilled')
      await pg.screenshot(path=f'{OUT}/thud_{n}_retrack.png')
      # 3) 普通提示仍然 2.6 秒后消失、目标栏恢复显示
      # 3) 淡出期间军令行（#bnt）不在半透明提示条下面露出；淡出后恢复；提示 2.6 秒后消失
      fade=[]
      for i in range(120):
        st=await pg.evaluate("""(()=>{const t=document.getElementById('toast'),b=document.getElementById('bnt'),T=t.getBoundingClientRect(),B=b.getBoundingClientRect();const ov=b.textContent.trim()&&Math.min(T.right,B.right)-Math.max(T.left,B.left)>2&&Math.min(T.bottom,B.bottom)-Math.max(T.top,B.top)>2;
          return [t.classList.contains('on'),+getComputedStyle(t).opacity,+getComputedStyle(b).opacity,!!ov]})()""")
        if not st[0]:fade.append(st)
        if len(fade)>12:break
        await pg.wait_for_timeout(25)
      clash=[f for f in fade if f[1]>.05 and f[2]>.05 and f[3]]
      print(n,'fade',fade[:3],'clash',len(clash));chk(fade and not clash,n+' bnt under fading toast '+str(clash[:2]))
      await pg.wait_for_timeout(400);on=await pg.evaluate("document.getElementById('toast').classList.contains('on')+'|'+document.getElementById('hud').classList.contains('toasting')")
      chk(on=='false|false',n+' toast gone '+on)
      chk(not errs,n+' pageerror '+str(errs));await ctx.close()
    await b.close()
  print('BAD',bad) if bad else print('ALL OK')
  sys.exit(1 if bad else 0)
asyncio.run(main())
