# v73 演武选招在横屏手机上不用滚动：每位首领的首领卷进入「演武」选招后，整卷不滚动、每个不同的招都有一行可点（≥42px，在框内）、演武键不与招牌重叠；
# 二之型中与一之型相同的招只隐藏重复行；退出选招后两栏照旧完整。用法: python3 tests/sbpickfit.py <outdir> [html]
import asyncio,sys,os
from playwright.async_api import async_playwright
OUT=sys.argv[1] if len(sys.argv)>1 else '/tmp/sbpickfit';os.makedirs(OUT,exist_ok=True)
URL='file://'+os.path.abspath(sys.argv[2] if len(sys.argv)>2 else 'dist/index.html')
M="""(()=>{const d=document.querySelector('#doss .dbox');if(!d)return null;const B=d.getBoundingClientRect();const all=[...d.querySelectorAll('.dm[data-mv]')];const vis=all.filter(r=>r.offsetWidth);
 const bad=vis.filter(r=>{const R=r.getBoundingClientRect(),g=r.querySelector('.dgo2'),G=g&&g.getBoundingClientRect(),c=r.querySelector('.dc').getBoundingClientRect(),b=r.querySelector('b').getBoundingClientRect();
  return R.height<42||R.bottom>B.bottom+1||R.top<B.top-1||R.right>B.right+1||!G||!G.width||G.right>B.right-2||(G.top<c.bottom-1&&G.left<c.right-1)||(b.right>c.left+1&&b.bottom>c.top+1)});
 return {scroll:d.scrollHeight>d.clientHeight+1,keys:[...new Set(all.map(r=>r.dataset.mv))].sort().join(),vkeys:[...new Set(vis.map(r=>r.dataset.mv))].sort().join(),nvis:vis.length,nall:all.length,bad:bad.map(r=>r.dataset.mv)}})()"""
async def main():
  bad=[]
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
    for n,w,h in [('se',667,375),('i14',844,390),('pm',932,430)]:
      ctx=await b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,is_mobile=True,has_touch=True)
      pg=await ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
      await pg.goto(URL);await pg.wait_for_timeout(1800)
      bks=await pg.evaluate("for(const k in BOSSES)SV.codex['B_'+k]={seen:1,k:2};saveSV();openPanel('codex');Object.keys(BOSSES)")
      await pg.wait_for_timeout(300)
      for bk in bks:
        await pg.evaluate(f"document.querySelector('[data-bk={bk}]').scrollIntoView({{block:'center'}})");await pg.wait_for_timeout(80)
        await pg.locator(f'[data-bk={bk}]').tap();await pg.wait_for_timeout(200)
        r0=await pg.evaluate(M)
        await pg.locator('#dossDrill').tap();await pg.wait_for_timeout(200)
        r=await pg.evaluate(M)
        if not r or r['scroll'] or r['bad'] or r['keys']!=r['vkeys'] or r['nvis']!=len(r['keys'].split(',')):bad.append((n,bk,'pick',r))
        await pg.screenshot(path=f'{OUT}/{n}_{bk}.png')
        await pg.locator('#dossDrill').tap();await pg.wait_for_timeout(150)
        r2=await pg.evaluate(M)
        if r2['nvis']!=r2['nall'] or r2['nall']!=r0['nall'] or r2['scroll']!=r0['scroll']:bad.append((n,bk,'unpick',r0,r2))
        await pg.evaluate("closeDossier()");await pg.wait_for_timeout(80)
      # a hidden-duplicate move is still drillable from 一之型
      await pg.locator('[data-bk=enki]').tap();await pg.wait_for_timeout(150);await pg.locator('#dossDrill').tap();await pg.wait_for_timeout(150)
      await pg.locator('.dcol:first-child .dm[data-mv=spear3]').tap();await pg.wait_for_timeout(900)
      dr=await pg.evaluate("({m:G.mode,mv:G.opt&&G.opt.mv})")
      if dr['m']!='drill' or dr['mv']!='spear3':bad.append((n,'drill',dr))
      if errs:bad.append((n,'pageerror',errs))
      await ctx.close()
    await b.close()
  print('FAIL' if bad else 'PASS',bad)
  sys.exit(1 if bad else 0)
asyncio.run(main())
