# 首领卷：图鉴首领卡 → 招式拆解；首领战暂停 → 首领卷（当前形态高亮）。用法: python3 tests/sbdoss.py <outdir>
import asyncio,sys,os,json
from playwright.async_api import async_playwright
OUT=sys.argv[1] if len(sys.argv)>1 else '/tmp/sbdoss';os.makedirs(OUT,exist_ok=True)
SIZES=[('se',667,375),('i14',844,390),('pm',932,430)]
URL=os.environ.get('SB','file://'+os.path.abspath('dist/index.html'))
FIT="""(()=>{const d=document.getElementById('doss');if(!d)return {open:false};const b=d.querySelector('.dbox').getBoundingClientRect(),x=document.getElementById('dossX').getBoundingClientRect();
 const rows=[...d.querySelectorAll('.dm')];const clip=rows.filter(r=>{const R=r.getBoundingClientRect();return R.bottom>innerHeight+1||R.right>innerWidth+1||R.left<0});
 const ov=rows.filter(r=>{const n=r.querySelector('b').getBoundingClientRect(),c=r.querySelector('.dc').getBoundingClientRect();return n.right>c.left+1});
 return {open:true,scroll:d.querySelector('.dbox').scrollHeight>d.querySelector('.dbox').clientHeight+1,box:[b.top,b.bottom,innerHeight],x:[x.width,x.height,x.top>=0,x.right<=innerWidth],rows:rows.length,clip:clip.length,ov:ov.map(r=>r.textContent),cur:[...d.querySelectorAll('.dcol.cur .dch')].map(e=>e.textContent)}})()"""
async def main():
  bad=[]
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
    for n,w,h in SIZES:
      ctx=await b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,is_mobile=True,has_touch=True)
      pg=await ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
      await pg.goto(URL);await pg.wait_for_timeout(2000)
      await pg.evaluate("for(const k in ETYPES)SV.codex[k]={k:3};for(const k in BOSSES)SV.codex['B_'+k]={k:2};SV.world=SV.world||{};SV.world.remBest={hyoga:41.3};saveSV();openPanel('codex')");await pg.wait_for_timeout(400)
      for bk in ['enki','oboro','hyoga','genmei','saint']:
        await pg.evaluate(f"document.querySelector('[data-bk={bk}]').scrollIntoView({{block:'center'}})");await pg.wait_for_timeout(150)
        await pg.locator(f'[data-bk={bk}]').tap();await pg.wait_for_timeout(250)
        r=await pg.evaluate(FIT)
        if not r['open'] or r['scroll'] or r['clip'] or r['ov'] or r['x'][0]<44 or r['x'][1]<44 or not r['x'][2] or not r['x'][3]:bad.append((n,bk,r))
        await pg.screenshot(path=f'{OUT}/{n}_{bk}.png')
        # backdrop tap closes
        await pg.touchscreen.tap(3,3) if False else await pg.mouse.click(4,h-4);await pg.wait_for_timeout(150)
        if await pg.evaluate("!!document.getElementById('doss')"):bad.append((n,bk,'backdrop'))
      # close button
      await pg.locator('[data-bk=saint]').tap();await pg.wait_for_timeout(150);await pg.locator('#dossX').tap();await pg.wait_for_timeout(150)
      if await pg.evaluate("!!document.getElementById('doss')"):bad.append((n,'xbtn'))
      await pg.locator('[data-bk=saint]').tap();await pg.wait_for_timeout(150);await pg.evaluate("$('pBack').click()");await pg.wait_for_timeout(150)
      if await pg.evaluate("!!document.getElementById('doss')"):bad.append((n,'back'))
      # boss fight pause
      await pg.evaluate("toHub();startMode('story',{ch:1,noTalk:1});G.si=2;G.startStage()");await pg.wait_for_timeout(900)
      await pg.evaluate("TALK&&TALK.finish()");await pg.wait_for_timeout(1200)
      await pg.evaluate("G.pause()");await pg.wait_for_timeout(200)
      vis=await pg.evaluate("(()=>{const b=$('pDoss');const r=b.getBoundingClientRect();const q=$('quit').getBoundingClientRect(),s=$('resume').getBoundingClientRect();const o=(A,B)=>Math.min(A.right,B.right)-Math.max(A.left,B.left)>1&&Math.min(A.bottom,B.bottom)-Math.max(A.top,B.top)>1;return {vis:!!b.offsetWidth,t:b.textContent,h:r.height,on:r.right<=innerWidth&&r.left>=0&&r.bottom<=innerHeight,ov:o(r,q)||o(r,s)}})()")
      if not vis['vis'] or vis['h']<44 or not vis['on'] or vis['ov']:bad.append((n,'pausebtn',vis))
      await pg.screenshot(path=f'{OUT}/{n}_pause.png')
      await pg.locator('#pDoss').tap();await pg.wait_for_timeout(200);r=await pg.evaluate(FIT)
      if r.get('cur')!=['一之型当前']:bad.append((n,'cur1',r))
      await pg.screenshot(path=f'{OUT}/{n}_pausedoss.png')
      await pg.mouse.click(4,h-4);await pg.wait_for_timeout(100)
      await pg.evaluate("G.resume()");await pg.wait_for_timeout(100)
      # phase 2 → highlight 二之型; resume closes sheet
      await pg.evaluate("G.boss.hp=.01;G.hitEnemy(G.boss,{force:1})");await pg.wait_for_timeout(1800);await pg.evaluate("TALK&&TALK.finish()");await pg.wait_for_timeout(300)
      await pg.evaluate("G.pause()");await pg.wait_for_timeout(150);await pg.locator('#pDoss').tap();await pg.wait_for_timeout(150);r=await pg.evaluate(FIT)
      if r.get('cur')!=['二之型当前']:bad.append((n,'cur2',r,await pg.evaluate("G.boss&&G.boss.phase2")))
      await pg.evaluate("G.resume()");await pg.wait_for_timeout(100)
      if await pg.evaluate("!!document.getElementById('doss')||G.state!=='PLAY'"):bad.append((n,'resume'))
      # non-boss stage: no button
      await pg.evaluate("toHub();startMode('story',{ch:0,noTalk:1})");await pg.wait_for_timeout(800);await pg.evaluate("TALK&&TALK.finish();G.pause()");await pg.wait_for_timeout(150)
      if await pg.evaluate("!!$('pDoss').offsetWidth"):bad.append((n,'nonboss-btn'))
      await pg.evaluate("G.resume()")
      if errs:bad.append((n,'errs',errs))
      print(n,'ok' if not [x for x in bad if x[0]==n] else 'FAIL')
      await ctx.close()
  print('BAD',json.dumps(bad,ensure_ascii=False)[:3000]) if bad else print('ALL PASS')
asyncio.run(main())
