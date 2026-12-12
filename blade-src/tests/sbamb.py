# 大世界环境音（v37）：各地域底噪层/点缀、交界交叉淡化、交战压低、暂停/离开/关闭后停止；设置面板「环境音」行在 3 种手机尺寸上不重叠
import asyncio,json,os,sys
from playwright.async_api import async_playwright
SIZES=[('se',667,375),('i14',844,390),('pm',932,430)]
OUT=sys.argv[1] if len(sys.argv)>1 else '/tmp'
URL=os.environ.get('SB','file://'+os.path.abspath('dist/index.html'))
ST="""(()=>{const A=AU.amb;if(!A)return null;return {w:A.w.map(v=>+v.toFixed(2)),lv:A.lv,out:+A.out.gain.value.toFixed(3),L:A.L.map(l=>+l.ga.gain.value.toFixed(4))}})()"""
RMS="""(()=>{const a=window.__an;const d=new Float32Array(a.fftSize);a.getFloatTimeDomainData(d);let s=0;for(const v of d)s+=v*v;return 20*Math.log10(Math.sqrt(s/d.length)+1e-9)})()"""
async def run(b,name,w,h):
  ctx=await b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,is_mobile=True,has_touch=True)
  pg=await ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:m.type=='error' and errs.append(m.text))
  await pg.goto(URL);await pg.wait_for_timeout(2500)
  await pg.evaluate("SV.set.snd=1;saveSV();AU.init()");await pg.wait_for_timeout(600)
  r={'ctx':await pg.evaluate("AU.ctx&&AU.ctx.state")}
  # settings panel row
  await pg.evaluate("openPanel('set')");await pg.wait_for_timeout(400)
  await pg.screenshot(path=f'{OUT}/amb_{name}_set.png')
  r['setrow']=await pg.evaluate("""(()=>{const bs=[...document.querySelectorAll('[data-k="amb"]')];if(bs.length!==2)return 'missing';const R=bs.map(b=>b.getBoundingClientRect());const all=[...document.querySelectorAll('.setrow button')].filter(b=>!bs.includes(b)).map(b=>b.getBoundingClientRect());const bad=[];for(const A of R){if(A.height<30)bad.push('small');for(const B of all){const ox=Math.min(A.right,B.right)-Math.max(A.left,B.left),oy=Math.min(A.bottom,B.bottom)-Math.max(A.top,B.top);if(ox>2&&oy>2)bad.push('ov')}}return bad.join(',')||'ok'})()""")
  r['hubAmb']=await pg.evaluate("!!AU.amb")
  await pg.evaluate("SV.school='GALE';saveSV();toHub();openPanel('world')");await pg.wait_for_timeout(800);await pg.evaluate("TALK&&TALK.finish()");await pg.wait_for_timeout(300)
  await pg.evaluate("const a=AU.ctx.createAnalyser();a.fftSize=8192;window.__an=a;AU.ambTick();AU.amb.out.connect(a)")
  # 交战压低（新档：村外营地的野武士）
  await pg.evaluate("G.p.x=2350;G.camX=G.p.x-300");await pg.wait_for_timeout(900)
  await pg.evaluate("for(const e of G.en)if(e.hp>0&&Math.abs(e.x-G.p.x)<600){e.aggro=true}")
  await pg.wait_for_timeout(600);s0=await pg.evaluate(ST);r['fightLv']=s0['lv'] if await pg.evaluate("G.en.some(e=>e.hp>0&&e.aggro)") else 'noenemy'
  await pg.evaluate("G.p.x=1000;G.camX=G.p.x-300;for(const e of G.en)e.aggro=false");await pg.wait_for_timeout(400)
  await pg.evaluate("const w=WS();for(const c of WORLD.camps)w.camps[c.id]='done';for(const n of WORLD.named)w.named[n.id]=1;for(const b of ['oboro','genmei','enki','hyoga'])w.bossDone[b]=1;w.main=5;w.shr={0:1,1:1,2:1,3:1,4:1,5:1}")
  reg=[]
  for i,x in enumerate([1600,4800,8000,11200,14400,17600]):
    await pg.evaluate(f"G.p.x={x};G.camX=G.p.x-300;for(const e of G.en)if(!e.boss&&!e.named)e.hp=0;G.en=G.en.filter(e=>e.hp>0&&Math.abs(e.x-G.p.x)>900);G.boss=null");await pg.wait_for_timeout(3200)
    s=await pg.evaluate(ST);db=await pg.evaluate(RMS)
    reg.append({'x':x,'w':s['w'],'lv':s['lv'],'L':s['L'],'db':round(db,1)})
  r['reg']=reg
  await pg.screenshot(path=f'{OUT}/amb_{name}_world.png')
  # 交界淡化
  await pg.evaluate("G.p.x=3200;G.camX=G.p.x-300");await pg.wait_for_timeout(700);r['edge']=(await pg.evaluate(ST))['w']
  # 暂停 -> 停止
  for _ in range(4):
    await pg.evaluate("if(G.state==='LVL')document.querySelector('#cards .card').click()");await pg.wait_for_timeout(400)
  await pg.evaluate("G.pause()");await pg.wait_for_timeout(3000);r['pausedAmb']=await pg.evaluate("!!AU.amb||G.state!=='PAUSE'&&G.state")
  await pg.evaluate("G.resume?G.resume():($('pResume')&&$('pResume').click())");await pg.wait_for_timeout(1200);r['resumedAmb']=await pg.evaluate("!!AU.amb+' '+G.state")
  # 关闭环境音
  await pg.evaluate("SV.set.amb=0");await pg.wait_for_timeout(3000);r['offAmb']=await pg.evaluate("!!AU.amb")
  await pg.evaluate("SV.set.amb=1");await pg.wait_for_timeout(800);r['onAgain']=await pg.evaluate("!!AU.amb")
  # 剧情模式不播
  await pg.evaluate("toHub();startMode('story',{ch:0,noTalk:1})");await pg.wait_for_timeout(3000);r['storyAmb']=await pg.evaluate("!!AU.amb")
  await pg.screenshot(path=f'{OUT}/amb_{name}_story.png')
  r['errs']=errs;await ctx.close();return r
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--autoplay-policy=no-user-gesture-required'])
    ok=True
    for n,w,h in SIZES:
      r=await run(b,n,w,h);print(n,json.dumps(r,ensure_ascii=False))
      good=r['ctx']=='running' and r['setrow']=='ok' and not r['hubAmb'] and not r['errs'] and not r['pausedAmb'] and r['resumedAmb'].startswith('true') and not r['offAmb'] and r['onAgain'] and not r['storyAmb'] and r['edge'][0]>0.3 and r['edge'][1]>0.3 and r['fightLv']==0.4
      for i,g in enumerate(r['reg']):
        good=good and g['w'][i]==1 and ((-46<g['db']<-24 and g['lv']==1) or (g['lv']==0.4 and -58<g['db']<-24))
      if not good:print(n,'why',{k:r[k] for k in ['ctx','setrow','hubAmb','pausedAmb','resumedAmb','offAmb','onAgain','storyAmb','edge','fightLv']},[(g['w'],g['lv'],g['db']) for g in r['reg']])
      print(n,'PASS' if good else 'FAIL');ok=ok and good
    await b.close();print('ALL','PASS' if ok else 'FAIL')
asyncio.run(main())
