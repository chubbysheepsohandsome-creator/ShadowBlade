# v55 结界字样不压区域横幅：出生在关着的结界旁，进入大世界时的区域横幅（约 2 秒）横过「结 界」字样，字样要淡到很浅；横幅消失后字样恢复。
# 用法: python3 tests/sbgatelbl.py <outdir> [html]；SE/i14/PM 三种手机尺寸
import asyncio,os,sys
from playwright.async_api import async_playwright
OUT=sys.argv[1] if len(sys.argv)>1 else '/tmp';SRC=os.path.abspath(sys.argv[2] if len(sys.argv)>2 else 'dist/index.html')
SAVE="SV.school='GALE';SV.world={started:1,main:1,shr:{0:1},q:{},lastShr:0,pos:%d,camps:{},bossDone:{},lvl:1,xp:0,xpNext:100,skills:[],inv:{charm:0,bead:0,steel:0}};saveSV()"
GEO="""(()=>{const q=WORLD.gates[0],r=q._lr,ban=(G.stamps||[]).filter(s=>s.banner&&s.life>0&&s._r);let ov=false;if(r)for(const s of ban){const R=s._r;if(Math.min(R[2],r[2])-Math.max(R[0],r[0])>1&&Math.min(R[3],r[3])-Math.max(R[1],r[1])>1)ov=true}
 return {lr:r?r.map(v=>Math.round(v*100)/100):null,ban:ban.length,ov,a:q._la===undefined?null:Math.round(q._la*100)/100,open:gateOpen(q),px:Math.round(G.p.x)}})()"""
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
      await pg.evaluate(SAVE%3120+";openPanel('world')")
      ovs=[];dim=0;shot=0
      for i in range(14):
        await pg.wait_for_timeout(150);g=await pg.evaluate(GEO)
        if g['ov']:
          ovs.append(g)
          if i>=2 and g['a'] is not None and g['a']<=.2:dim+=1
          if not shot and i>=3:shot=1;await pg.screenshot(path=f'{OUT}/gate_{n}_banner.png');print(n,'banner',g)
      chk(len(ovs)>=3,n+' banner crosses the 结界 label on entry '+str(len(ovs)))
      chk(dim>=2,n+' label dimmed under banner '+str(ovs[:3]))
      await pg.wait_for_timeout(1800);g=await pg.evaluate(GEO);print(n,'after',g)
      chk(g['ban']==0 and g['a']==1,n+' label back after banner '+str(g))
      await pg.screenshot(path=f'{OUT}/gate_{n}_after.png')
      # 横幅不在时（手动打开暂停再回来不会出横幅）字样一直是满的；跑动中不闪
      al=[]
      for i in range(6):
        await pg.wait_for_timeout(120);al.append((await pg.evaluate(GEO))['a'])
      chk(all(a==1 for a in al),n+' label steady without banner '+str(al))
      chk(not errs,n+' pageerror '+str(errs[:2]))
      await ctx.close()
    await b.close()
  print('FAIL' if bad else 'PASS',len(bad));sys.exit(1 if bad else 0)
asyncio.run(main())
