# 支线追踪：六境图里点一条支线 → 目标栏 ◇ 指向它的下一步；3 种手机尺寸，真实触摸点击，按钮尺寸/不重叠/不出屏，持久化
import asyncio,os,sys
from playwright.async_api import async_playwright
OUT=sys.argv[1] if len(sys.argv)>1 else '/tmp'
OBJ="(()=>{const o=document.getElementById('obj');const r=o.getBoundingClientRect();return {t:o.textContent,h:Math.round(r.height),split:o.classList.contains('split')}})()"
GEOM="""(()=>{const el=document.getElementById('wmap'),bs=[...el.querySelectorAll('.sqr')].map(b=>{const r=b.getBoundingClientRect(),e=b.querySelector('em').getBoundingClientRect();return {k:b.dataset.k,h:r.height,l:r.left,r:r.right,t:r.top,b:r.bottom,eh:e.height,el:e.left,er:e.right}});const bad=[];
 for(const b of bs){if(b.h<36)bad.push('short '+b.k+' '+b.h);if(b.l<0||b.r>innerWidth)bad.push('off '+b.k);if(b.el<b.l||b.er>b.r)bad.push('em '+b.k)}
 for(let i=0;i<bs.length;i++)for(let j=i+1;j<bs.length;j++){const A=bs[i],B=bs[j];if(Math.min(A.r,B.r)-Math.max(A.l,B.l)>2&&Math.min(A.b,B.b)-Math.max(A.t,B.t)>2)bad.push('ov '+A.k+'/'+B.k)}
 const c=document.getElementById('wmClose').getBoundingClientRect();if(c.bottom>innerHeight+1)bad.push('close below');return {n:bs.length,bad}})()"""
async def tap(pg,sel):
  await pg.evaluate(f"document.querySelector('{sel}').scrollIntoView({{block:'center'}})");await pg.wait_for_timeout(250)
  r=await pg.evaluate(f"(()=>{{const r=document.querySelector('{sel}').getBoundingClientRect();return [r.left+r.width*.4,r.top+r.height/2]}})()")
  await pg.touchscreen.tap(r[0],r[1]);await pg.wait_for_timeout(250)
async def main():
  bad=[]
  def chk(c,m):
    if not c:bad.append(m);print('  FAIL',m)
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
    for n,w,h in [('se',667,375),('i14',844,390),('pm',932,430)]:
      ctx=await b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,is_mobile=True,has_touch=True)
      pg=await ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
      await pg.goto('file://'+os.path.abspath('dist/index.html'));await pg.wait_for_timeout(1500)
      await pg.evaluate("localStorage.clear();location.reload()");await pg.wait_for_timeout(1800)
      await pg.evaluate("SV.school='PARRY';SV.world={started:1,main:1,shr:{0:1},q:{s1:1,s3:1,s4:1,s5:1,s9:1},inv:{charm:1,bead:2,steel:0,flute:0},camps:{c0:'done'},lastShr:0,pos:1200};saveSV();openPanel('world')");await pg.wait_for_timeout(900)
      await pg.evaluate("TALK&&TALK.finish()");await pg.wait_for_timeout(300)
      await pg.evaluate("G.p.x=1200;G.p.inv=99");await pg.wait_for_timeout(700)
      o=await pg.evaluate(OBJ);print(n,'start',o);chk(o['t'].startswith('◆'),n+' main tracked at start')
      await pg.evaluate("worldMap()");await pg.wait_for_timeout(500)
      g=await pg.evaluate(GEOM);print(n,'map',g);chk(g['n']==6 and not g['bad'],n+' map geom '+str(g))
      await pg.evaluate("document.getElementById('wmap').scrollTop=0");await pg.wait_for_timeout(200)
      await pg.screenshot(path=f'{OUT}/trk_{n}_map0.png')
      await tap(pg,'.sqr[data-k=s1]')
      st=await pg.evaluate("[WS().trk,document.querySelector('.sqr[data-k=s1] em').textContent,document.querySelector('.sqr[data-k=\"\"] em').textContent,!!document.querySelector('#wmap .m.qs'),!!document.querySelector('#wmap .m.qt'),G.state]")
      print(n,'after tap',st);chk(st[:5]==['s1','追踪中','追踪',True,False] and st[5]=='PAUSE',n+' tap s1')
      await pg.screenshot(path=f'{OUT}/trk_{n}_map1.png')
      await tap(pg,'#wmClose');await pg.wait_for_timeout(500)
      o=await pg.evaluate(OBJ);print(n,'s1',o);chk(o['t'].startswith('◇ 小夜的护身符 1/3') and '▶' in o['t'] and o['h']<=24,n+' s1 tracker')
      await pg.screenshot(path=f'{OUT}/trk_{n}_hud.png')
      ov=await pg.evaluate("(()=>{const a=document.getElementById('obj').getBoundingClientRect();const hit=[];for(const id of ['stats','bMap','pauseB','wave']){const e=document.getElementById(id);if(!e||!e.offsetWidth)continue;const r=e.getBoundingClientRect();if(Math.min(a.right,r.right)-Math.max(a.left,r.left)>1&&Math.min(a.bottom,r.bottom)-Math.max(a.top,r.top)>1)hit.push(id)}return hit})()")
      chk(not ov,n+' obj overlaps '+str(ov))
      await pg.evaluate("WS().inv.charm=3");await pg.wait_for_timeout(400)
      o=await pg.evaluate(OBJ);chk('回村交给小夜' in o['t'],n+' s1 return '+o['t'])
      await pg.evaluate("WS().q.s1=2");await pg.wait_for_timeout(400)
      o=await pg.evaluate(OBJ);chk(o['t'].startswith('◆') and not (await pg.evaluate("WS().trk")),n+' back to main '+o['t'])
      await pg.evaluate("WS().trk='s9'");await pg.wait_for_timeout(400)
      o=await pg.evaluate(OBJ);chk('鬼门石灯笼 0/3' in o['t'] and '结界封路' in o['t'],n+' s9 gated '+o['t'])
      await pg.evaluate("WS().trk='s4'");await pg.wait_for_timeout(400)
      o=await pg.evaluate(OBJ);chk(o['t'].startswith('◇ 玉钢 0/3') and not o['split'] and o['h']<=24,n+' s4 no-pos '+str(o))
      await pg.evaluate("Object.assign(WS().bossDone,{oboro:1});WS().trk='s3';G.p.x=7400");await pg.wait_for_timeout(400)
      o=await pg.evaluate(OBJ);chk('散落的佛珠 2/5' in o['t'] and '▶' in o['t'] and '结界' not in o['t'],n+' s3 nearest bead '+o['t'])
      # 持久化
      await pg.evaluate("worldSave(G);saveSV()");await pg.evaluate("location.reload()");await pg.wait_for_timeout(1800)
      chk(await pg.evaluate("WS().trk")=='s3',n+' persist')
      await pg.evaluate("openPanel('world')");await pg.wait_for_timeout(900);await pg.evaluate("TALK&&TALK.finish()");await pg.wait_for_timeout(500)
      o=await pg.evaluate(OBJ);chk(o['t'].startswith('◇ 散落的佛珠'),n+' persist tracker '+o['t'])
      # 点主线回到主线
      await pg.evaluate("worldMap()");await pg.wait_for_timeout(400)
      await tap(pg,'.sqr[data-k=""]');chk(await pg.evaluate("WS().trk")is None,n+' tap main')
      await tap(pg,'#wmClose');await pg.wait_for_timeout(400)
      o=await pg.evaluate(OBJ);chk(o['t'].startswith('◆'),n+' main again '+o['t'])
      # 主线全部完成：自动追踪第一条支线，地图没有主线按钮
      await pg.evaluate("WS().main=MAINQ.length;WS().trk=null");await pg.wait_for_timeout(400)
      o=await pg.evaluate(OBJ);chk(o['t'].startswith('◇ 散落的佛珠'),n+' auto side '+o['t'])
      await pg.evaluate("worldMap()");await pg.wait_for_timeout(400)
      g=await pg.evaluate(GEOM);chk(not g['bad'] and not (await pg.evaluate("!!document.querySelector('.sqr[data-k=\"\"]')")),n+' map main-done '+str(g))
      on=await pg.evaluate("[...document.querySelectorAll('.sqr.on')].map(b=>b.dataset.k)");chk(on==['s3'],n+' auto on '+str(on))
      await pg.screenshot(path=f'{OUT}/trk_{n}_done.png')
      await tap(pg,'#wmClose')
      # 世界按钮不重叠
      ov=await pg.evaluate("""(()=>{const ids=['bSlash','bParry','bJump','bDash','bArt','bTool','bHeal','bAct'];const r=ids.map(i=>[i,document.getElementById(i)]).filter(([i,e])=>e&&e.offsetWidth&&!e.classList.contains('hide')).map(([i,e])=>[i,e.getBoundingClientRect()]);const bad=[];for(let a=0;a<r.length;a++)for(let c=a+1;c<r.length;c++){const A=r[a][1],B=r[c][1];if(Math.min(A.right,B.right)-Math.max(A.left,B.left)>6&&Math.min(A.bottom,B.bottom)-Math.max(A.top,B.top)>6)bad.push(r[a][0]+'/'+r[c][0])}return bad})()""")
      chk(not ov,n+' buttons '+str(ov))
      print(n,'errs',errs[:3]);chk(not errs,n+' pageerror')
      await ctx.close()
    await b.close()
  print('FAIL' if bad else 'PASS',bad)
asyncio.run(main())
