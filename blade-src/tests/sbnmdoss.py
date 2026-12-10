# v32 名将卷: the 5 open-world named elites get 首领卷 sheets — 图鉴「大世界 · 名将」cards (locked until met), and the pause
# screen shows「首领卷 · <name>」while a met named elite is near in the open world. usage: python3 tests/sbnmdoss.py <outdir>
import asyncio,sys,os,json
from playwright.async_api import async_playwright
OUT=sys.argv[1] if len(sys.argv)>1 else '/tmp/sbnmdoss';os.makedirs(OUT,exist_ok=True)
SIZES=[('se',667,375),('i14',844,390),('pm',932,430)]
URL=os.environ.get('SB','file://'+os.path.abspath('dist/index.html'))
FIT="""(()=>{const d=document.getElementById('doss');if(!d)return {open:false};const b=d.querySelector('.dbox').getBoundingClientRect(),x=document.getElementById('dossX').getBoundingClientRect();
 const rows=[...d.querySelectorAll('.dm')];const clip=rows.filter(r=>{const R=r.getBoundingClientRect();return R.bottom>innerHeight+1||R.right>innerWidth+1||R.left<0});
 const ov=rows.filter(r=>{const n=r.querySelector('b').getBoundingClientRect(),c=r.querySelector('.dc').getBoundingClientRect();return n.right>c.left+1});
 return {open:true,scroll:d.querySelector('.dbox').scrollHeight>d.querySelector('.dbox').clientHeight+1,box:[b.top,b.bottom,innerHeight],x:[x.width,x.height,x.top>=0,x.right<=innerWidth],rows:rows.length,clip:clip.length,ov:ov.map(r=>r.textContent),cur:[...d.querySelectorAll('.dcol.cur .dch')].map(e=>e.textContent)}})()"""
OV="""(()=>{const ids=['bSlash','bParry','bJump','bDash','bArt','bTool','bHeal','bAct'];const r=ids.map(i=>[i,document.getElementById(i)]).filter(([i,e])=>e&&e.offsetWidth&&!e.classList.contains('hide')).map(([i,e])=>[i,e.getBoundingClientRect()]);const bad=[];for(let a=0;a<r.length;a++)for(let c=a+1;c<r.length;c++){const A=r[a][1],B=r[c][1];const ox=Math.min(A.right,B.right)-Math.max(A.left,B.left),oy=Math.min(A.bottom,B.bottom)-Math.max(A.top,B.top);if(ox>6&&oy>6)bad.push(r[a][0]+'/'+r[c][0])}return bad})()"""
IDS=['onimaru','kongo','shuten','shirayuki','kurogane']
async def main():
  bad=[]
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
    for n,w,h in SIZES:
      ctx=await b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,is_mobile=True,has_touch=True)
      pg=await ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:m.type=='error' and errs.append(m.text))
      await pg.goto(URL);await pg.wait_for_timeout(2000)
      B=lambda *a:bad.append((n,)+a)
      # fresh save: 5 locked named cards with region hints, no dossier chips
      await pg.evaluate("SV.world=null;saveSV();openPanel('codex')");await pg.wait_for_timeout(400)
      r=await pg.evaluate("(()=>{const h=document.querySelector('.nmh');const g=h&&h.nextElementSibling;return {h:h&&h.textContent,n:g?g.children.length:0,lock:g?g.querySelectorAll('.lock').length:0,txt:g?g.textContent:''}})()")
      if r['h']!='大世界 · 名将' or r['n']!=5 or r['lock']!=5 or '出没于竹林小径' not in r['txt']:B('fresh',r)
      await pg.evaluate("document.querySelector('.nmh').scrollIntoView({block:'start'})");await pg.wait_for_timeout(150)
      await pg.screenshot(path=f'{OUT}/{n}_codex_locked.png')
      # met two, defeated one
      await pg.evaluate("WS().nmet={kongo:1,shirayuki:1};WS().named={kurogane:1};saveSV();openPanel('codex')");await pg.wait_for_timeout(400)
      r=await pg.evaluate("[...document.querySelectorAll('[data-nk]')].map(e=>e.dataset.nk)")
      if sorted(r)!=['kongo','kurogane','shirayuki']:B('met cards',r)
      await pg.evaluate("document.querySelector('[data-nk=kongo]').scrollIntoView({block:'center'})");await pg.wait_for_timeout(150);await pg.screenshot(path=f'{OUT}/{n}_codex_met.png')
      for nk in ['kongo','shirayuki','kurogane']:
        await pg.evaluate(f"document.querySelector('[data-nk={nk}]').scrollIntoView({{block:'center'}})");await pg.wait_for_timeout(150)
        await pg.locator(f'[data-nk={nk}]').tap();await pg.wait_for_timeout(250)
        r=await pg.evaluate(FIT)
        if not r['open'] or r['scroll'] or r['clip'] or r['ov'] or r['x'][0]<44 or r['x'][1]<44 or not r['x'][2] or not r['x'][3] or r['rows']<3:B(nk,r)
        t=await pg.evaluate("document.getElementById('doss').textContent")
        exp={'kongo':['金刚震·擒','三连斩','未讨伐'],'shirayuki':['雪隐·回身斩','二连斩','未讨伐'],'kurogane':['铁壁三连','盾击','已讨伐']}[nk]
        if any(x not in t for x in exp) or '看家招' not in t or '寻常招' not in t:B(nk,'text',t[:200])
        await pg.screenshot(path=f'{OUT}/{n}_{nk}.png')
        await pg.mouse.click(4,h-4);await pg.wait_for_timeout(150)
        if await pg.evaluate("!!document.getElementById('doss')"):B(nk,'backdrop')
      await pg.locator('[data-nk=kongo]').tap();await pg.wait_for_timeout(150);await pg.locator('#dossX').tap();await pg.wait_for_timeout(150)
      if await pg.evaluate("!!document.getElementById('doss')"):B('xbtn')
      # every named sheet renders (all 5)
      for nk in IDS:
        r=await pg.evaluate(f"(()=>{{showDossier('N_{nk}',0);const d=document.getElementById('doss');const n=d?d.querySelectorAll('.dm').length:0;const k=Object.keys(NAMEDK['{nk}'].mv).length;closeDossier();return [n,k]}})()")
        if r[0]!=r[1]:B(nk,'rows',r)
      # open world: walking up to 鬼丸 marks him met → pause shows 首领卷 · 鬼丸
      await pg.evaluate("SV.world=null;saveSV();toHub();openPanel('world')");await pg.wait_for_timeout(900);await pg.evaluate("TALK&&TALK.finish()");await pg.wait_for_timeout(300)
      await pg.evaluate("WS().main=6;WS().bd=5;for(const c of WORLD.camps)WS().camps[c.id]='done';W_.active={};G.en.length=0;G.p.inv=999;G.p.x=WORLD.named[0].x-450;G.camX=clamp(G.p.x-G.W*.45,0,WORLD.R-G.W);W_.spawnT=99");await pg.wait_for_timeout(1200)
      await pg.evaluate("G.pause()");await pg.wait_for_timeout(150)
      if await pg.evaluate("!!$('pDoss').offsetWidth"):B('btn before met')
      await pg.evaluate("G.resume()")
      for i in range(12):
        await pg.evaluate("G.p.inv=999;W_.spawnT=99;const e=G.en.find(e=>e.named);if(e&&Math.abs(e.x-G.p.x)>200)G.p.x+=60;TALK&&TALK.finish&&TALK.finish()");await pg.wait_for_timeout(200)
      r=await pg.evaluate("[!!(SV.world.nmet&&SV.world.nmet.onimaru),G.en.filter(e=>e.named).map(e=>[e.named,e.aggro,e.met])]")
      if not r[0]:B('met not saved',r)
      await pg.evaluate("G.pause()");await pg.wait_for_timeout(200)
      vis=await pg.evaluate("""(()=>{const b=$('pDoss');const r=b.getBoundingClientRect();const q=$('quit').getBoundingClientRect(),s=$('resume').getBoundingClientRect();const o=(A,B)=>Math.min(A.right,B.right)-Math.max(A.left,B.left)>1&&Math.min(A.bottom,B.bottom)-Math.max(A.top,B.top)>1;return {vis:!!b.offsetWidth,t:b.textContent,h:r.height,on:r.right<=innerWidth&&r.left>=0&&r.bottom<=innerHeight,ov:o(r,q)||o(r,s)}})()""")
      if not vis['vis'] or vis['t']!='首领卷 · 鬼丸' or vis['h']<44 or not vis['on'] or vis['ov']:B('pausebtn',vis)
      await pg.screenshot(path=f'{OUT}/{n}_pause.png')
      await pg.locator('#pDoss').tap();await pg.wait_for_timeout(200);r=await pg.evaluate(FIT)
      if not r['open'] or r['scroll'] or r['clip'] or r['ov']:B('pause sheet',r)
      if '野太刀·突进' not in await pg.evaluate("document.getElementById('doss').textContent"):B('pause sheet text')
      await pg.screenshot(path=f'{OUT}/{n}_pausedoss.png')
      await pg.evaluate("G.resume()");await pg.wait_for_timeout(150)
      if await pg.evaluate("!!document.getElementById('doss')||G.state!=='PLAY'"):B('resume')
      # codex now shows 鬼丸 card (met, saved over reload)
      await pg.evaluate("worldSave&&worldSave(G);saveSV();location.reload()");await pg.wait_for_timeout(2200)
      if not await pg.evaluate("(openPanel('codex'),!!document.querySelector('[data-nk=onimaru]'))"):B('met after reload')
      await pg.evaluate("toHub()")
      # walk away / kill him → no button
      await pg.evaluate("toHub();openPanel('world')");await pg.wait_for_timeout(900);await pg.evaluate("TALK&&TALK.finish()");await pg.wait_for_timeout(300)
      await pg.evaluate("G.en.length=0;G.p.x=2000;G.camX=clamp(G.p.x-G.W*.45,0,WORLD.R-G.W);W_.spawnT=99;G.pause()");await pg.wait_for_timeout(200)
      if await pg.evaluate("!!$('pDoss').offsetWidth"):B('btn without named')
      await pg.evaluate("G.resume()")
      # story boss stage still shows the boss sheet (boss first)
      await pg.evaluate("toHub();startMode('story',{ch:1,noTalk:1});G.si=2;G.startStage()");await pg.wait_for_timeout(900);await pg.evaluate("TALK&&TALK.finish()");await pg.wait_for_timeout(1200)
      await pg.evaluate("G.pause()");await pg.wait_for_timeout(150)
      t=await pg.evaluate("$('pDoss').offsetWidth?$('pDoss').textContent:''")
      if not t.startswith('首领卷') or '鬼丸' in t:B('story boss btn',t)
      await pg.evaluate("G.resume()")
      # play on: no button overlap
      ov=await pg.evaluate(OV)
      if ov:B('overlap',ov)
      if errs:B('errs',errs[:3])
      print(n,'ok' if not [x for x in bad if x[0]==n] else 'FAIL')
      await ctx.close()
  print('BAD',json.dumps(bad,ensure_ascii=False)[:3000]) if bad else print('ALL PASS')
  sys.exit(1 if bad else 0)
asyncio.run(main())
