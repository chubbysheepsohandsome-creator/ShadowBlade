import asyncio,json,sys,os
from playwright.async_api import async_playwright
# v47 神闪: dodging an attack inside the dash i-frames -> no damage, posture down, dash cooldown reset, once per dash; late/no dodge still hurts
OUT=sys.argv[1] if len(sys.argv)>1 else '/tmp'
SIZES=[('se',667,375),('i14',844,390),('pm',932,430)]
URL=os.environ.get('SB','file://'+os.path.abspath('dist/index.html'))
SETUP="""(()=>{G.en.forEach(e=>{e.hp=0});G.en=[];G.proj=[];G.hz=[];G.p.inv=0;G.p.dashCd=0;G.p.post=50;G.p.hp=G.p.maxHp;G.p.face=1;G.p.st='IDLE';G.p.y=GY;G.p.vy=0;G.p.ground=true;G.p.dashT=0;G.p.nmT=0;G.spawnT=99;return 1})()"""
async def run(b,name,w,h):
  ctx=await b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,is_mobile=True,has_touch=True)
  pg=await ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:m.type=='error' and errs.append('console:'+m.text))
  await pg.goto(URL);await pg.wait_for_timeout(2000)
  await pg.evaluate("localStorage.clear();location.reload()");await pg.wait_for_timeout(2200)
  R={}
  for school in ['PARRY','GALE']:
    await pg.evaluate(f"SV.school='{school}';saveSV();toHub();startMode('world')");await pg.wait_for_timeout(1200)
    for k in range(6):
      await pg.evaluate("TALK&&TALK.finish();document.querySelectorAll('.tch').length&&document.querySelectorAll('.tch')[document.querySelectorAll('.tch').length-1].dispatchEvent(new PointerEvent('pointerdown'))");await pg.wait_for_timeout(250)
    await pg.evaluate("G.p.x=720;G.camX=Math.max(0,G.p.x-G.W*.4)");await pg.wait_for_timeout(300)
    assert await pg.evaluate("G.state==='PLAY'&&G.school==='"+school+"'"),await pg.evaluate("G.state+' '+G.school")
    await pg.evaluate(SETUP);await pg.wait_for_timeout(100)
    # 1) bullet dodged during dash
    r=await pg.evaluate("""(()=>{const p=G.p,hp=p.hp,d0=SV.stats.dodge||0;G.proj.push({x:p.x+200,y:p.y-62,vx:-1500,vy:0,kind:'bullet',own:'e',rot:0,life:1});const ok=G.dash();return {ok,hp,d0}})()""")
    if name=='se' or school=='GALE':
      await pg.wait_for_timeout(90);await pg.screenshot(path=f'{OUT}/dodge_{name}_{school}.png')
    await pg.wait_for_timeout(500)
    r1=await pg.evaluate("JSON.stringify({hp:G.p.hp,d:SV.stats.dodge||0,post:G.p.post,cd:G.p.dashCd,nmT:G.p.nmT})");r1=json.loads(r1)
    R[school+'_bullet']=r1
    assert r['ok'],'dash failed'
    assert r1['hp']==r['hp'],('hit through dodge',r1)
    assert r1['d']==r['d0']+1,('no 神闪',r,r1)
    assert r1['post']<=40,('posture not recovered',r1)
    # 2) GALE: slash right after a 神闪 (dash already over) still gives 拔刀突斩
    if school=='GALE':
      await pg.evaluate(SETUP)
      g=await pg.evaluate("""(()=>{let n=0;const o=G.galeSlash.bind(G);G.galeSlash=(...a)=>{n++;return o(...a)};const p=G.p;G.dash();G.damage(1,'NORMAL',{x:p.x+60});p.dashT=0;p.inv=0;G.attack();G.galeSlash=o;return n})()""")
      R['gale_after']=g;assert g==1,('gale slash after 神闪',g)
      await pg.wait_for_timeout(700)
    # 3) melee twice in one dash -> counted once, no damage
    await pg.evaluate(SETUP);await pg.wait_for_timeout(50)
    m=await pg.evaluate("""(()=>{const p=G.p,hp=p.hp,d0=SV.stats.dodge;G.dash();G.damage(1,'NORMAL',{x:p.x+60});G.damage(1,'THRUST',{x:p.x+60});return {dhp:hp-p.hp,dd:SV.stats.dodge-d0}})()""")
    R[school+'_twice']=m;assert m['dhp']==0 and m['dd']==1,m
    # 4) fire hazard never counts
    await pg.wait_for_timeout(700);await pg.evaluate(SETUP)
    f=await pg.evaluate("""(()=>{const d0=SV.stats.dodge;G.dash();G.damage(1,'FIRE',{x:G.p.x});return SV.stats.dodge-d0})()""")
    R[school+'_fire']=f;assert f==0,f
    # 5) late dodge (i-frames over) still hurts, no 神闪
    await pg.wait_for_timeout(700);await pg.evaluate(SETUP)
    await pg.evaluate("G.dash()");await pg.wait_for_timeout(600)
    l=await pg.evaluate("""(()=>{const p=G.p,hp=p.hp,d0=SV.stats.dodge;p.inv=0;G.damage(1,'NORMAL',{x:p.x+60});return {dhp:hp-p.hp,dd:SV.stats.dodge-d0}})()""")
    R[school+'_late']=l;assert l['dhp']>0 and l['dd']==0,l
    # 6) no dash: bullet hurts
    await pg.wait_for_timeout(1300);await pg.evaluate(SETUP)
    n=await pg.evaluate("""(()=>{const p=G.p;p.inv=0;G.proj.push({x:p.x+300,y:p.y-62,vx:-1500,vy:0,kind:'bullet',own:'e',rot:0,life:1});return p.hp})()""")
    await pg.wait_for_timeout(700)
    n2=await pg.evaluate("[G.p.hp,SV.stats.dodge]");R[school+'_nodash']=[n,n2];assert n2[0]<n,('bullet without dash did not hurt',n,n2)
  # 7) real enemy: gunner aims and fires, player dodges with the real button
  await pg.evaluate("startMode('world');");await pg.wait_for_timeout(1200)
  await pg.evaluate("TALK&&TALK.finish()");await pg.wait_for_timeout(200)
  await pg.evaluate("G.p.x=900;G.camX=G.p.x-G.W*.4;G.p.face=1");await pg.wait_for_timeout(600)
  await pg.evaluate(SETUP)
  await pg.evaluate("const e=G.spawn('GUNNER',{x:G.p.x+300});e.aggro=1;window._gn=e")
  hit=None
  for i in range(200):
    st=await pg.evaluate("(()=>{const e=_gn;return e.st==='AIM'?e.wT/e.wD:-1})()")
    if st>.86:
      bx=await pg.evaluate("(()=>{const r=$('bDash').getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()")
      await pg.touchscreen.tap(bx[0],bx[1]);hit=st;break
    await pg.wait_for_timeout(20)
  if hit is None:print('gunner',await pg.evaluate("JSON.stringify({st:_gn.st,x:_gn.x,px:G.p.x,hp:_gn.hp,gs:G.state,en:G.en.length})"))
  await pg.wait_for_timeout(120);await pg.screenshot(path=f'{OUT}/dodge_{name}_world.png');await pg.wait_for_timeout(500)
  R['world']=await pg.evaluate("JSON.stringify({hp:G.p.hp,max:G.p.maxHp,d:SV.stats.dodge})")
  R['world_bulletdist']=hit;wd=json.loads(R['world'])
  assert hit is not None,'gunner never fired'
  assert wd['hp']==wd['max'] and wd['d']==6,('real dodge of a real gunner shot failed',wd)
  print(name,json.dumps(R,ensure_ascii=False))
  print(name,'ERR',errs)
  assert not errs
  await ctx.close()
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
    for s in SIZES:await run(b,*s)
    await b.close()
asyncio.run(main())
