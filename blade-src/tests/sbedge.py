# 屏外来敌指示 + 远程敌人不在画面外开火。用法: python3 tests/sbedge.py <outdir>
import asyncio,os,sys,json
from playwright.async_api import async_playwright
OUT=sys.argv[1] if len(sys.argv)>1 else '/tmp/sbedge';os.makedirs(OUT,exist_ok=True)
SIZES=[('se',667,375),('i14',844,390),('pm',932,430)]
PLATE="""(()=>{const E=G._eg,S=G.S,W=G.W,r=[];for(const sd of['l','r']){const o=E[sd];if(o.a<.5)continue;const m=14,pw=36,x0=sd==='l'?m:(E.xr!=null?E.xr*S:W*S-m-pw);const cy=(sd==='l'?E.yl:E.y)*S;r.push({sd,a:o.a,n:o.n,aim:!!o.aim,rect:[x0-12,cy-E.h*S/2,x0+pw+12,cy+E.h*S/2]})}return r})()"""
BAD="""(r)=>{const ids=['bSlash','bParry','bJump','bDash','bArt','bTool','bHeal','bAct','pl','rt','mid','stickBase','combo'];const out=[];for(const p of r){const[l,t,rr,b]=p.rect;if(l<0||rr>innerWidth||t<0||b>innerHeight)out.push(p.sd+' off-screen');for(const id of ids){const e=document.getElementById(id);if(!e||!e.offsetWidth||e.classList.contains('hide'))continue;const R=e.getBoundingClientRect();if(id==='combo'&&!(G.combo>0))continue;if(R.left<rr-2&&R.right>l+2&&R.top<b-2&&R.bottom>t+2)out.push(p.sd+'/'+id)}}return out}"""
async def run(b,name,w,h):
    ctx=await b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,is_mobile=True,has_touch=True)
    pg=await ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:m.type=='error' and errs.append(m.text))
    await pg.goto('file://'+os.path.abspath('dist/index.html'));await pg.wait_for_timeout(2200)
    await pg.evaluate("SV.school='GALE';saveSV();toHub();startMode('world')");await pg.wait_for_timeout(1200)
    await pg.evaluate("TALK&&TALK.finish()");await pg.wait_for_timeout(500)
    fails=[]
    # 清场，站在两个营地之间的空地
    setup="""(()=>{const g=G;g.en.length=0;g.proj.length=0;g.p.x=%d;g.p.face=1;g.p.vx=0;g.p.inv=99;g.camX=Math.max(0,g.p.x-g.W*.37);})()"""
    await pg.evaluate(setup%1500);await pg.wait_for_timeout(400)
    # 1) 身后（左侧）画面外的铁炮 + 浪人
    await pg.evaluate("""(()=>{const g=G,L=g.camX;for(const[t,dx] of [['GUNNER',-160],['RONIN',-90]]){const e=g.spawn(t,{x:L+dx});e.aggro=true;e.in=1;e.rcd=0}})()""")
    await pg.wait_for_timeout(250)
    pl=await pg.evaluate(PLATE)
    if not any(p['sd']=='l' and p['n']==2 for p in pl):fails.append('no left plate x2: '+json.dumps(pl))
    bad=await pg.evaluate(BAD,pl)
    if bad:fails.append('overlap '+str(bad))
    await pg.screenshot(path=f'{OUT}/{name}_left.png')
    # 2) 画面外的铁炮不开火，而是走进画面后再瞄准
    shots=[];seen_on=False
    for i in range(40):
        st=await pg.evaluate("""(()=>{const g=G;g.p.inv=99;g.p.x=1500;g.p.vx=0;g.p.face=1;const e=g.en.find(e=>e.ranged==='gun');if(!e)return null;const off=e.x<g.camX||e.x>g.camX+g.W;return {off,st:e.st,x:e.x-g.camX,b:g.proj.filter(p=>p.kind==='bullet'&&p.own==='e').length}})()""")
        if st is None:break
        if st['st']=='AIM' and st['off']:shots.append(st)
        if not st['off']:seen_on=True
        await pg.wait_for_timeout(100)
    if shots:fails.append('gunner aimed while off-screen '+json.dumps(shots[:2]))
    if not seen_on:fails.append('gunner never came on-screen')
    # 3) 右侧画面外正在瞄准的弓手（强制 AIM）→ 红框
    await pg.evaluate("""(()=>{const g=G;g.en.length=0;g.proj.length=0;g.p.x=1500;g.p.face=-1;g.camX=Math.max(0,g.p.x-g.W*.63);const e=g.spawn('ARCHER',{x:g.camX+g.W+120});e.aggro=true;e.in=1;e.st='AIM';e.wT=0;e.wD=9;e.face=-1})()""")
    await pg.wait_for_timeout(350)
    await pg.evaluate("(()=>{const e=G.en.find(e=>e.ranged==='arrow');if(e){e.x=G.camX+G.W+120;e.st='AIM';e.wT=4}})()");await pg.wait_for_timeout(120)
    pl=await pg.evaluate(PLATE)
    if not any(p['sd']=='r' and p['aim'] for p in pl):fails.append('no right aim plate: '+json.dumps(pl))
    bad=await pg.evaluate(BAD,pl)
    if bad:fails.append('overlap R '+str(bad))
    await pg.evaluate("G.combo=7;G.comboT=3");await pg.wait_for_timeout(150)
    bad=await pg.evaluate(BAD,await pg.evaluate(PLATE))
    if bad:fails.append('overlap with combo '+str(bad))
    await pg.screenshot(path=f'{OUT}/{name}_right_aim.png')
    # 3b) 左侧画面外 3 个敌人（含瞄准中的铁炮）→ 红框 + 计数
    await pg.evaluate("""(()=>{const g=G;g.en.length=0;g.proj.length=0;g.p.x=1500;g.p.face=1;g.camX=Math.max(0,g.p.x-g.W*.37);for(const[t,dx] of [['GUNNER',-220],['RONIN',-300],['SPEAR',-360]]){const e=g.spawn(t,{x:g.camX+dx});e.aggro=true;e.in=1;e.sp=0;if(t==='GUNNER'){e.st='AIM';e.wT=0;e.wD=9}}})()""")
    await pg.wait_for_timeout(400)
    pl=await pg.evaluate(PLATE)
    if not any(p['sd']=='l' and p['aim'] and p['n']==3 for p in pl):fails.append('no left aim x3: '+json.dumps(pl))
    await pg.screenshot(path=f'{OUT}/{name}_left3.png')
    # 4) 暂停时不显示；非仇恨（营地里闲着）的敌人不显示
    await pg.evaluate("G.state='PAUSE'");await pg.wait_for_timeout(600)
    a=await pg.evaluate("Math.max(G._eg.l.a,G._eg.r.a)")
    if a>.05:fails.append('plate visible while paused %.2f'%a)
    await pg.evaluate("G.state='PLAY';G.en.length=0;(()=>{const g=G;const e=g.spawn('RONIN',{x:g.camX-260});e.aggro=false})()");await pg.wait_for_timeout(700)
    a=await pg.evaluate("G._eg.l.a")
    if a>.05:fails.append('idle enemy shown %.2f'%a)
    # 5) 敌人进入画面后指示消失
    await pg.evaluate("(()=>{const g=G;g.en.length=0;const e=g.spawn('RONIN',{x:g.camX+g.W*.3});e.aggro=true;e.in=1})()");await pg.wait_for_timeout(700)
    a=await pg.evaluate("Math.max(G._eg.l.a,G._eg.r.a)")
    if a>.05:fails.append('plate for on-screen enemy %.2f'%a)
    # 6) 剧情模式冒烟
    await pg.evaluate("toHub();startMode('story',{ch:0,noTalk:1})");await pg.wait_for_timeout(1500)
    for i in range(10):
        await pg.evaluate("G.p.inv=9;G.attack();if(G.state==='LVL')document.querySelector('#cards .card').click()");await pg.wait_for_timeout(120)
    await pg.screenshot(path=f'{OUT}/{name}_story.png')
    if errs:fails.append('errors '+str(errs[:3]))
    print(name,'PASS' if not fails else 'FAIL',fails)
    await ctx.close();return not fails
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        ok=[await run(b,*s) for s in SIZES];await b.close()
        sys.exit(0 if all(ok) else 1)
asyncio.run(main())
