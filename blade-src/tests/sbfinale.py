# v71 终式：五位首领最后一命各有一套看家连招（取代通用「修罗连环」），整套化解不中招 = 破式。
# 用法: python3 tests/sbfinale.py <outdir> [html]
import asyncio,sys,os,json
from playwright.async_api import async_playwright
OUT=sys.argv[1] if len(sys.argv)>1 else '/tmp/sbfinale';os.makedirs(OUT,exist_ok=True)
URL=('file://'+os.path.abspath(sys.argv[2])) if len(sys.argv)>2 else os.environ.get('SB','file://'+os.path.abspath('dist/index.html'))
SIZES=[('se',667,375),('i14',844,390),('pm',932,430)]
LORDS=['enki','oboro','hyoga','genmei','saint']
SETUP="""(bk)=>{toHub();startMode('story',{ch:0,noTalk:1});G.si=2;G.startStage();try{TALK&&TALK.finish()}catch(e){}
 G.en.length=0;G.boss=null;const e=G.spawnBoss(bk,1);e.x=G.p.x+150;G.kill(e,false);G.kill(e,false);e.st='STUN';e.stT=.2;return e.phase3?1:0}"""
FORCE="""()=>{const e=G.boss;if(!e||!e.fin)return 'nofin';e.seq=MOVES[e.fin];e.si=0;e.st='APPROACH';G.beginStep(e);return e.fz?'ok':'nofz'}"""
async def run_until_done(pg,ms=9000,snap=None):
  t=0;mid=None
  while t<ms:
    await pg.wait_for_timeout(100);t+=100
    st=await pg.evaluate("(()=>{const e=G.boss;return e?{fz:!!e.fz,si:e.si,mv:e.mvT>0,name:e.mvName,st:e.st}:null})()")
    if st and st['fz'] and st['si']>=1 and mid is None:
      mid=st
      if snap:await pg.screenshot(path=snap)
    if not st or not st['fz']:break
  return t,mid
async def main():
  bad=[]
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
    for n,w,h in SIZES:
      ctx=await b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,is_mobile=True,has_touch=True)
      pg=await ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
      await pg.goto(URL);await pg.wait_for_timeout(2000)
      ok=await pg.evaluate("typeof FINALE!=='undefined'")
      if not ok:bad.append((n,'no FINALE'));print(n,'FAIL');await ctx.close();continue
      for bk in LORDS:
        ph3=await pg.evaluate(SETUP,bk);await pg.wait_for_timeout(300)
        info=await pg.evaluate("(()=>{const e=G.boss;return {fin:e.fin,w:e.moves[e.fin],chain:Object.keys(e.moves).filter(k=>k.endsWith('_chain')),name:MN[e.bk][e.fin],len:(MOVES[e.fin]||[]).length,lives:e.lives}})()")
        if not ph3 or info['fin']!=bk+'_fin' or info['w']!=3 or info['chain'] or not info['name'] or info['name']!=await pg.evaluate(f"FINALE['{bk}'].n") or info['len']<5:bad.append((n,bk,'phase3',info))
        # A. clean: everything misses (inv) -> 破式
        await pg.evaluate("G.p.inv=99;G.p.hp=G.p.maxHp")
        c0=await pg.evaluate(f"(SV.codex['B_{bk}']||{{}}).fz||0")
        r=await pg.evaluate(FORCE)
        if r!='ok':bad.append((n,bk,'force',r))
        t,mid=await run_until_done(pg,snap=f'{OUT}/{n}_{bk}_mid.png' if bk in('saint','enki') else None)
        res=await pg.evaluate(f"(()=>{{const e=G.boss;return {{fz:(SV.codex['B_{bk}']||{{}}).fz||0,post:e.post/e.maxPost,br:!!e.broken,st:e.st,stamp:(G.stamps||[]).map(s=>s.t||s.txt||s.s||'').join(',')}}}})()")
        if not mid or not mid['mv'] or mid['name']!=info['name']:bad.append((n,bk,'label kept',mid))
        if res['fz']!=c0+1 or not(res['post']>=.44 or res['br']):bad.append((n,bk,'clean',t,res))
        if bk=='saint':await pg.wait_for_timeout(120);await pg.screenshot(path=f'{OUT}/{n}_{bk}_win.png')
        # B. hit: player stands in it -> no reward
        await pg.wait_for_timeout(1500)
        await pg.evaluate("G.p.inv=0;G.boss.fz=null;G.p.maxHp=99;G.p.hp=99;G.p.x=G.boss.x-70;G.boss.broken=false;G.boss.post=0;G.boss.st='APPROACH'")
        c1=await pg.evaluate(f"(SV.codex['B_{bk}']||{{}}).fz||0")
        r=await pg.evaluate(FORCE);await pg.wait_for_timeout(250)
        await pg.evaluate("G.p.inv=0;G.damage(1,'NORMAL',G.boss)");t,mid=await run_until_done(pg)
        res2=await pg.evaluate(f"(SV.codex['B_{bk}']||{{}}).fz||0")
        hits=await pg.evaluate("G.pHitN||0")
        if res2!=c1 or r!='ok':bad.append((n,bk,'hit run rewarded',res2,c1,r))
        await pg.evaluate("G.p.inv=99")
      # fallback: part-2 boss keeps generic chain
      # v72: all ten bosses have their own 终式 now, so take tengu's away for this check only
      await pg.evaluate("window.__tgF=FINALE.tengu;delete FINALE.tengu")
      await pg.evaluate(SETUP,'tengu');await pg.wait_for_timeout(200)
      g=await pg.evaluate("(()=>{const e=G.boss;return {fin:e.fin,chain:Object.keys(e.moves).filter(k=>k.endsWith('_chain'))}})()")
      await pg.evaluate("FINALE.tengu=window.__tgF")
      if g['fin'] or g['chain']!=['tengu_chain']:bad.append((n,'tengu fallback',g))
      # dossier: pause at phase 3 -> 终之型 current, fits, pick mode row fits
      await pg.evaluate(SETUP,'saint');await pg.wait_for_timeout(300);await pg.evaluate("G.pause()");await pg.wait_for_timeout(200)
      await pg.locator('#pDoss').tap();await pg.wait_for_timeout(250)
      d=await pg.evaluate("""(()=>{const d=document.querySelector('#doss .dbox');const f=d.querySelector('.dfin');const r=f.getBoundingClientRect(),B=d.getBoundingClientRect();const k=[...f.querySelectorAll('.dm > *')].map(x=>x.getBoundingClientRect());let ov=0;for(let i=0;i<k.length;i++)for(let j=i+1;j<k.length;j++){const A=k[i],C=k[j];if(A.width&&C.width&&Math.min(A.right,C.right)-Math.max(A.left,C.left)>1)ov++}
        return {cur:[...d.querySelectorAll('.dcol.cur')].map(c=>c.classList.contains('dfin')),scroll:d.scrollHeight>d.clientHeight+1,in:r.right<=B.right&&r.left>=B.left,ov,rec:d.querySelector('.dti small').textContent}})()""")
      if d['cur']!=[True] or d['scroll'] or not d['in'] or d['ov']:bad.append((n,'doss',d))
      if '破式' not in d['rec']:bad.append((n,'doss rec',d['rec']))
      await pg.screenshot(path=f'{OUT}/{n}_doss.png')
      await pg.evaluate("$('dossDrill')?$('dossDrill').click():0");await pg.wait_for_timeout(1)
      await pg.mouse.click(4,h-4);await pg.wait_for_timeout(100);await pg.evaluate("G.resume();toHub();for(const k in BOSSES)SV.codex['B_'+k]=SV.codex['B_'+k]||{seen:1,k:1};openPanel('codex')");await pg.wait_for_timeout(300)
      await pg.locator('[data-bk=enki]').scroll_into_view_if_needed();await pg.locator('[data-bk=enki]').tap();await pg.wait_for_timeout(250)
      await pg.locator('#dossDrill').tap();await pg.wait_for_timeout(200)
      d2=await pg.evaluate("""(()=>{const d=document.querySelector('#doss .dbox');const f=d.querySelector('.dfin .dm');f.scrollIntoView({block:'nearest'});const g=f.querySelector('.dgo2').getBoundingClientRect(),B=d.getBoundingClientRect(),c=f.querySelector('.dc').getBoundingClientRect(),z=f.querySelector('.dfz').getBoundingClientRect();return {go:g.width>0&&g.right<=B.right-4,ov:(z.width&&z.left<c.right-1)||(g.left<Math.max(c.right,z.right)-1),h:f.getBoundingClientRect().height,vis:f.getBoundingClientRect().bottom<=B.bottom+1}})()""")
      if not d2['go'] or d2['ov'] or d2['h']<42 or not d2['vis']:bad.append((n,'pick',d2))
      await pg.screenshot(path=f'{OUT}/{n}_pick.png')
      await pg.locator('.dfin .dm').tap();await pg.wait_for_timeout(900)
      dr=await pg.evaluate("({m:G.mode,mv:G.opt&&G.opt.mv,fz:!!(G.boss&&G.boss.fz)})")
      if dr['m']!='drill' or dr['mv']!='enki_fin':bad.append((n,'drill',dr))
      await pg.wait_for_timeout(2500)
      if await pg.evaluate("!!(G.boss&&G.boss.fz)"):bad.append((n,'drill counts fz'))
      await pg.screenshot(path=f'{OUT}/{n}_drill.png')
      if errs:bad.append((n,'errs',errs))
      print(n,'ok' if not [x for x in bad if x[0]==n] else 'FAIL',json.dumps([x for x in bad if x[0]==n],ensure_ascii=False)[:1500],flush=True)
      await ctx.close()
  print('BAD',json.dumps(bad,ensure_ascii=False)[:3000]) if bad else print('ALL PASS')
asyncio.run(main())
