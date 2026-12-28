# 首领卷 · 演武：图鉴首领卷 → 演武 → 选一招 → 首领只出这一招、打不倒、伤不死；暂停换招 / 返回图鉴；不计入战绩。用法: python3 tests/sbdrill.py <outdir>
import asyncio,sys,os,json
from playwright.async_api import async_playwright
OUT=sys.argv[1] if len(sys.argv)>1 else '/tmp/sbdrill';os.makedirs(OUT,exist_ok=True)
SIZES=[('se',667,375),('i14',844,390),('pm',932,430)]
URL=os.environ.get('SB','file://'+os.path.abspath('dist/index.html'))
SHEET="""(()=>{const d=document.getElementById('doss');if(!d)return {open:false};const bx=d.querySelector('.dbox'),R=e=>e&&e.getBoundingClientRect();
 const dd=R(document.getElementById('dossDrill')),x=R(document.getElementById('dossX'));
 const rows=[...d.querySelectorAll('.dm')].filter(r=>!(d.classList.contains('pick')&&r.classList.contains('dup'))).map(r=>{const a=R(r),c=R(r.querySelector('.dgo2')),dc=R(r.querySelector('.dc')),b=R(r.querySelector('b'));return {h:a.height,w:a.width,ovf:r.scrollWidth>r.clientWidth+1,chip:c.width>0,chipIn:c.right<=a.right+1,nameHit:b.right>dc.left+1,dcHit:dc.right>c.left+1&&c.top<dc.bottom-1&&c.width>0}});
 const o=(A,B)=>A&&B&&Math.min(A.right,B.right)-Math.max(A.left,B.left)>1&&Math.min(A.bottom,B.bottom)-Math.max(A.top,B.top)>1;
 return {open:true,pick:d.classList.contains('pick'),dd:dd?[dd.width,dd.height,dd.left>=0&&dd.right<=innerWidth&&dd.top>=0]:null,ddx:o(dd,x),x:x?[x.width,x.height]:null,rows,hint:getComputedStyle(d.querySelector('.dpk')||document.body).display,legend:d.querySelector('.dlg')?getComputedStyle(d.querySelector('.dlg')).display:''}})()"""
OV="""(()=>{const ids=['bSlash','bParry','bJump','bDash','bArt','bTool','bHeal','bAct'];const r=ids.map(i=>[i,document.getElementById(i)]).filter(([i,e])=>e&&e.offsetWidth&&!e.classList.contains('hide')).map(([i,e])=>[i,e.getBoundingClientRect()]);const bad=[];for(let a=0;a<r.length;a++)for(let c=a+1;c<r.length;c++){const A=r[a][1],B=r[c][1];const ox=Math.min(A.right,B.right)-Math.max(A.left,B.left),oy=Math.min(A.bottom,B.bottom)-Math.max(A.top,B.top);if(ox>6&&oy>6)bad.push(r[a][0]+'/'+r[c][0])}const off=r.filter(([i,R])=>R.left<0||R.top<0||R.right>innerWidth+1||R.bottom>innerHeight+1).map(x=>x[0]);return {bad,off}})()"""
async def main():
  bad=[]
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
    for n,w,h in SIZES:
      ctx=await b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,is_mobile=True,has_touch=True)
      pg=await ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:m.type=='error' and errs.append(m.text))
      await pg.goto(URL);await pg.wait_for_timeout(2000)
      await pg.evaluate("localStorage.clear();location.reload()");await pg.wait_for_timeout(2200)
      await pg.evaluate("SV.school='PARRY';for(const k in BOSSES)SV.codex['B_'+k]={seen:1,k:1};saveSV();openPanel('codex')");await pg.wait_for_timeout(400)
      snap=await pg.evaluate("JSON.stringify({s:SV.stats,c:SV.codex,sm:SV.sm,soul:SV.soul})")
      # 1. sheet with 演武 button (real tap on the codex card)
      await pg.evaluate("document.querySelector('[data-bk=oboro]').scrollIntoView({block:'center'})");await pg.wait_for_timeout(150)
      await pg.locator('[data-bk=oboro]').tap();await pg.wait_for_timeout(300)
      r=await pg.evaluate(SHEET)
      if not r['open'] or not r['dd'] or r['dd'][0]<44 or r['dd'][1]<44 or not r['dd'][2] or r['ddx'] or r['pick'] or r['hint']!='none' or any(x['chip'] for x in r['rows']):bad.append((n,'sheet',r))
      await pg.screenshot(path=f'{OUT}/{n}_1sheet.png')
      # tapping a row before pick mode does nothing
      await pg.locator('.dm[data-mv=oboro_shadow]').first.tap();await pg.wait_for_timeout(200)
      if await pg.evaluate("G.mode==='drill'||!document.getElementById('doss')"):bad.append((n,'tap-without-pick'))
      # 2. pick mode
      await pg.locator('#dossDrill').tap();await pg.wait_for_timeout(250)
      r=await pg.evaluate(SHEET)
      rb=[x for x in r['rows'] if x['h']<40 or x['ovf'] or not x['chip'] or not x['chipIn'] or x['nameHit'] or x['dcHit']]
      if not r['pick'] or r['hint']!='block' or r['legend']!='none' or rb:bad.append((n,'pick',r['pick'],r['hint'],rb[:3]))
      await pg.screenshot(path=f'{OUT}/{n}_2pick.png')
      # toggle off and on again
      await pg.locator('#dossDrill').tap();await pg.wait_for_timeout(150)
      if (await pg.evaluate(SHEET))['pick']:bad.append((n,'untoggle'))
      await pg.locator('#dossDrill').tap();await pg.wait_for_timeout(150)
      # 3. start drill by real tap on a move row
      await pg.evaluate("document.querySelector('.dm[data-mv=oboro_shadow]').scrollIntoView({block:'center'})")
      await pg.locator('.dm[data-mv=oboro_shadow]').first.tap();await pg.wait_for_timeout(600)
      st=await pg.evaluate("({mode:G.mode,st:G.state,doss:!!document.getElementById('doss'),panel:!$('panel').classList.contains('hide'),boss:!!G.boss&&G.boss.bk,mv:G.boss&&JSON.stringify(G.boss.moves),lives:$('bLives').textContent,wave:$('wave').textContent,obj:$('obj').textContent,bnt:$('bnt')?$('bnt').textContent:''})")
      if st['mode']!='drill' or st['st']!='PLAY' or st['doss'] or st['panel'] or st['boss']!='oboro' or st['mv']!='{"oboro_shadow":1}' or st['lives'] or '演武' not in st['wave'] or '影渡·背斩' not in st['obj'] or st['bnt'].strip():bad.append((n,'start',st))
      await pg.evaluate("G._sq=[];G._bs=G.beginStep;G.beginStep=function(e){if(e===G.boss&&e.si===0)G._sq.push(e.seq===MOVES.oboro_shadow);return G._bs.call(this,e)};0")
      await pg.wait_for_timeout(2600);await pg.screenshot(path=f'{OUT}/{n}_3fight.png')
      # 4. let the boss attack an idle player for a while; keep HP low so it would die
      dead=[]
      for k in range(14):
        s=await pg.evaluate("(()=>{if(G.p.hp>1)G.p.hp=1;G.p.inv=0;if(G.boss)G.boss.x=G.p.x+G.p.face*70;return [G.state,G.p.hp,G.p.dead,G.mode,!!G.boss]})()")
        if s[0] not in ('PLAY','PAUSE') or s[2] or s[3]!='drill' or not s[4]:dead.append(s)
        await pg.wait_for_timeout(500)
      dr=await pg.evaluate("({...G.dr,sq:G._sq,lv:G.level,obj:$('obj').textContent})")
      if dead or dr['n']<2 or dr['hit']<1 or not dr['sq'] or not all(dr['sq']) or dr['lv']!=1 or ('出招 '+str(dr['n'])) not in dr['obj']:bad.append((n,'fight',dead[:3],dr))
      await pg.screenshot(path=f'{OUT}/{n}_4hit.png')
      # 5. clean dodge counts as 化解: make player invulnerable, finish attempts
      ok0=dr['ok']
      # move cycle is ~3-4 s: poll up to 10 s and stop at the first 化解 (5 s fixed was flaky)
      for k in range(20):
        okn=await pg.evaluate("(()=>{G.p.inv=9;G.p.hp=G.p.maxHp;if(G.boss)G.boss.x=G.p.x+G.p.face*70;return G.dr.ok})()");await pg.wait_for_timeout(500)
        if okn>ok0 and k>=9:break
      dr2=await pg.evaluate("({...G.dr,obj:$('obj').textContent})")
      if dr2['ok']<=ok0 or ('化解 '+str(dr2['ok'])) not in dr2['obj']:bad.append((n,'ok',dr2))
      await pg.screenshot(path=f'{OUT}/{n}_5ok.png')
      # 6. "kill" / deathblow never ends it, never phase 2
      for k in range(3):
        await pg.evaluate("if(G.boss){G.boss.hp=.01;G.hitEnemy(G.boss,{force:1})}");await pg.wait_for_timeout(700)
      await pg.evaluate("if(G.boss){G.boss.broken=true;G.boss.post=G.boss.maxPost;G.kill(G.boss,true)}");await pg.wait_for_timeout(500)
      k6=await pg.evaluate("({boss:!!G.boss&&G.en.includes(G.boss),hp:G.boss&&G.boss.hp/G.boss.maxHp,p2:G.boss&&!!G.boss.phase2,mv:G.boss&&JSON.stringify(G.boss.moves),st:G.state,mode:G.mode,brk:G.dr.brk,talk:!$('story').classList.contains('hide')})")
      if not k6['boss'] or k6['p2'] or k6['mv']!='{"oboro_shadow":1}' or k6['st']!='PLAY' or k6['mode']!='drill' or k6['brk']<3 or k6['talk']:bad.append((n,'nokill',k6))
      ov=await pg.evaluate(OV)
      if ov['bad'] or ov['off']:bad.append((n,'ov',ov))
      # 7. pause → 首领卷 → 演武 → switch move
      await pg.evaluate("G.pause()");await pg.wait_for_timeout(200)
      pv=await pg.evaluate("(()=>{const b=$('pDoss'),r=b.getBoundingClientRect();return {vis:!!b.offsetWidth,h:r.height,on:r.right<=innerWidth&&r.bottom<=innerHeight,quit:$('quit').textContent}})()")
      if pv['quit']!='返回图鉴' or not pv['vis'] or pv['h']<44 or not pv['on']:bad.append((n,'pausebtn',pv))
      await pg.screenshot(path=f'{OUT}/{n}_6pause.png')
      await pg.locator('#pDoss').tap();await pg.wait_for_timeout(250)
      r=await pg.evaluate(SHEET)
      if not r['open'] or not r['dd']:bad.append((n,'pausesheet',r))
      await pg.locator('#dossDrill').tap();await pg.wait_for_timeout(150)
      await pg.evaluate("document.querySelector('.dm[data-mv=teleport]').scrollIntoView({block:'center'})")
      await pg.screenshot(path=f'{OUT}/{n}_7pausepick.png')
      await pg.locator('.dm[data-mv=teleport]').first.tap();await pg.wait_for_timeout(700)
      s7=await pg.evaluate("({mode:G.mode,st:G.state,pause:!$('pause').classList.contains('hide'),mv:G.boss&&JSON.stringify(G.boss.moves),n:G.dr.n,obj:$('obj').textContent})")
      if s7['mode']!='drill' or s7['st']!='PLAY' or s7['pause'] or s7['mv']!='{"teleport":1}' or s7['n']>1 or '影渡' not in s7['obj']:bad.append((n,'switch',s7))
      await pg.wait_for_timeout(2500)
      # 8. quit → back to 图鉴 with the same sheet; nothing counted
      await pg.evaluate("G.pause()");await pg.wait_for_timeout(150)
      await pg.locator('#quit').tap();await pg.wait_for_timeout(600)
      s8=await pg.evaluate("({mode:G.mode,st:G.state,hub:!$('hub').classList.contains('hide'),panel:!$('panel').classList.contains('hide'),over:!$('over').classList.contains('hide'),doss:!!document.getElementById('doss'),title:document.querySelector('#doss .dti b')&&document.querySelector('#doss .dti b').textContent,hud:!$('hud').classList.contains('hide'),snap:JSON.stringify({s:SV.stats,c:SV.codex,sm:SV.sm,soul:SV.soul})})")
      if s8['mode'] is not None or s8['over'] or not s8['panel'] or not s8['doss'] or '胧' not in (s8['title'] or '') or s8['hud'] or s8['snap']!=snap:bad.append((n,'quit',{k:v for k,v in s8.items() if k!='snap'},s8['snap']==snap))
      await pg.screenshot(path=f'{OUT}/{n}_8back.png')
      saved=await pg.evaluate("JSON.stringify((()=>{const o=JSON.parse(localStorage.getItem('sb2_sv')||'null')||{};return {s:o.stats,sm:o.sm}})())")
      # close sheet with ✕
      await pg.locator('#dossX').tap();await pg.wait_for_timeout(150)
      if await pg.evaluate("!!document.getElementById('doss')"):bad.append((n,'xclose'))
      # 9. in a story boss fight the sheet has no 演武; named sheet neither
      await pg.evaluate("toHub();startMode('story',{ch:1,noTalk:1});G.si=2;G.startStage()");await pg.wait_for_timeout(900)
      await pg.evaluate("TALK&&TALK.finish()");await pg.wait_for_timeout(1000)
      await pg.evaluate("G.pause()");await pg.wait_for_timeout(150);await pg.locator('#pDoss').tap();await pg.wait_for_timeout(200)
      if await pg.evaluate("!!document.getElementById('dossDrill')"):bad.append((n,'story-has-drill'))
      await pg.evaluate("G.resume()");await pg.wait_for_timeout(100)
      await pg.evaluate("toHub();showDossier('N_onimaru',0)");await pg.wait_for_timeout(150)
      if await pg.evaluate("!!document.getElementById('dossDrill')||!document.getElementById('doss')"):bad.append((n,'named-has-drill'))
      await pg.evaluate("closeDossier()")
      # 10. every lord / move can be drilled (spawn + one attack each, no errors)
      fails=await pg.evaluate("""(async()=>{const f=[];for(const bk of Object.keys(BOSSES)){const ks=[...new Set(Object.keys(BOSSES[bk].moves||{}).concat(Object.keys(BOSSES[bk].p2||{})))];for(const mv of ks){if(!MOVES[mv]){f.push(bk+':'+mv+':nomove');continue}try{startDrill(bk,mv);await new Promise(r=>setTimeout(r,60));if(G.mode!=='drill'||!G.boss||G.boss.bk!==bk)f.push(bk+':'+mv)}catch(e){f.push(bk+':'+mv+':'+e.message)}}}drillLeave();closeDossier();return f})()""")
      if fails:bad.append((n,'all',fails[:8]))
      if errs:bad.append((n,'errs',errs[:5]))
      print(n,'ok' if not [x for x in bad if x[0]==n] else 'FAIL')
      await ctx.close()
  print('BAD',json.dumps(bad,ensure_ascii=False)[:4000]) if bad else print('ALL PASS')
asyncio.run(main())
