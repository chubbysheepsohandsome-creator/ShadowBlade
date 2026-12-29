# v76 暂停快捷设置（#pauseSet）：3 种手机尺寸 × 剧情首领关（16 个秘卷图标 + 首领卷键，最挤的暂停页）与大世界；
# 暂停页所有元素在屏内、互不重叠，快捷键 ≥44×42；真实点按：声音 轻/关/响（SV.set.snd/vol + 总线音量 .3/0/.85）、
# 震动 关、帧率 省电、按键 大（斩键变大，继续后按键不重叠不出屏）→ 中；高亮与状态一致；设置面板的「音量」行同步；刷新后保留；
# 无 pageerror / console.error。
# 用法：python3 tests/sbpauseset.py <outdir> [html]  （或环境变量 SB 指向别的 index.html；ONLY=se,i14 只跑部分尺寸）
import asyncio,os,sys,json
from playwright.async_api import async_playwright
OUT=sys.argv[1] if len(sys.argv)>1 else '/tmp';os.makedirs(OUT,exist_ok=True)
URL=('file://'+os.path.abspath(sys.argv[2])) if len(sys.argv)>2 else os.environ.get('SB','file://'+os.path.abspath('dist/index.html'))
CASES=[('se',667,375),('i14',844,390),('pm',932,430)]
if os.environ.get('ONLY'):CASES=[c for c in CASES if c[0] in os.environ['ONLY'].split(',')]
LAY="""(()=>{const P=document.getElementById('pause');const els=[...P.querySelectorAll('h2,#pauseBuild,#pauseIcons span,button')].filter(e=>e.offsetWidth&&getComputedStyle(e).visibility!=='hidden');
const R=els.map(e=>[e.id||e.dataset.pk&&(e.dataset.pk+e.dataset.v)||e.tagName+':'+e.textContent.slice(0,3),e.getBoundingClientRect(),e]);const bad=[],off=[],small=[];
for(let a=0;a<R.length;a++){const A=R[a][1];if(A.top<0||A.left<0||A.bottom>innerHeight+.5||A.right>innerWidth+.5)off.push(R[a][0]);
 for(let c=a+1;c<R.length;c++){const B=R[c][1];if(R[a][2].contains(R[c][2])||R[c][2].contains(R[a][2]))continue;const ox=Math.min(A.right,B.right)-Math.max(A.left,B.left),oy=Math.min(A.bottom,B.bottom)-Math.max(A.top,B.top);if(ox>1&&oy>1)bad.push(R[a][0]+'/'+R[c][0])}}
const qs=[...P.querySelectorAll('#pauseSet button')];for(const b of qs){const r=b.getBoundingClientRect();if(r.width<44||r.height<42)small.push(b.dataset.pk+b.dataset.v)}
return {n:qs.length,bad,off,small,scroll:P.scrollHeight>P.clientHeight+1}})()"""
OV="""(()=>{const ids=['bSlash','bParry','bJump','bDash','bArt','bTool','bHeal','bAct'];const r=ids.map(i=>[i,document.getElementById(i)]).filter(([i,e])=>e&&e.offsetWidth&&!e.classList.contains('hide')).map(([i,e])=>[i,e.getBoundingClientRect()]);const bad=[];for(let a=0;a<r.length;a++)for(let c=a+1;c<r.length;c++){const A=r[a][1],B=r[c][1];const ox=Math.min(A.right,B.right)-Math.max(A.left,B.left),oy=Math.min(A.bottom,B.bottom)-Math.max(A.top,B.top);if(ox>6&&oy>6)bad.push(r[a][0]+'/'+r[c][0])}const off=r.filter(([i,R])=>R.left<0||R.top<0||R.right>innerWidth+1||R.bottom>innerHeight+1).map(x=>x[0]);return {bad,off}})()"""
ST="JSON.stringify({snd:SV.set.snd,vol:SV.set.vol,vib:SV.set.vib,fps:SV.set.fps,btn:SV.set.btn,on:[...document.querySelectorAll('#pauseSet button.on')].map(b=>b.dataset.pk+b.dataset.v),g:AU.master?Math.round(AU.master.gain.value*100)/100:null})"
async def tap(pg,sel):
  r=await pg.evaluate(f"(()=>{{const e=document.querySelector({json.dumps(sel)});if(!e||!e.offsetWidth)return null;const r=e.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]}})()")
  assert r,('missing',sel)
  await pg.touchscreen.tap(r[0],r[1]);await pg.wait_for_timeout(350)
async def run(b,name,w,h,fails):
  ctx=await b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,is_mobile=True,has_touch=True)
  pg=await ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:m.type=='error'and errs.append('console:'+m.text))
  await pg.goto(URL);await pg.wait_for_timeout(2200)
  await pg.evaluate("localStorage.clear();location.reload()");await pg.wait_for_timeout(2200)
  def chk(c,msg):
    if not c:fails.append(f'{name}: {msg}')
  # 1) 剧情首领关 + 16 秘卷：最挤的暂停页
  await pg.evaluate("SV.school='PARRY';saveSV();toHub();startMode('story',{ch:0,noTalk:1});G.si=2;G.startStage()");await pg.wait_for_timeout(1200)
  await pg.evaluate("TALK&&TALK.finish();for(const s of SKILLS)G.skills.add(s.id);G.pause()");await pg.wait_for_timeout(400)
  L=json.loads(json.dumps(await pg.evaluate(LAY)));print(name,'boss',L)
  chk(L['n']==11,'11 quick buttons');chk(not L['bad'],f"overlap {L['bad']}");chk(not L['off'],f"off {L['off']}");chk(not L['small'],f"small {L['small']}");chk(not L['scroll'],'pause scrolls')
  chk(await pg.evaluate("!$('pDoss').classList.contains('hide')"),'首领卷 key shown in boss stage')
  await pg.screenshot(path=f'{OUT}/{name}_pause_boss.png')
  s=json.loads(await pg.evaluate(ST));chk(sorted(s['on'])==['btn1','fps1','snd3','vib1'],f'default highlight {s}')
  # 2) 声音 轻 / 关 / 响
  await tap(pg,'#pauseSet [data-pk=snd][data-v="1"]');await pg.wait_for_timeout(300);s=json.loads(await pg.evaluate(ST));print(name,'轻',s)
  chk(s['snd']==1 and s['vol']==0 and 'snd1' in s['on'] and 'snd3' not in s['on'],f'轻 {s}');chk(s['g'] is not None and abs(s['g']-.3)<.05,f"轻 gain {s['g']}")
  await tap(pg,'#pauseSet [data-pk=snd][data-v="0"]');await pg.wait_for_timeout(300);s=json.loads(await pg.evaluate(ST))
  chk(s['snd']==0 and 'snd0' in s['on'],f'关 {s}');chk(s['g'] is not None and s['g']<.03,f"关 gain {s['g']}")
  chk(await pg.evaluate("G.state")=='PAUSE','still paused after taps')
  await tap(pg,'#pauseSet [data-pk=snd][data-v="3"]');await pg.wait_for_timeout(300);s=json.loads(await pg.evaluate(ST))
  chk(s['snd']==1 and s['vol']==2 and 'snd3' in s['on'],f'响 {s}');chk(s['g'] is not None and abs(s['g']-.85)<.05,f"响 gain {s['g']}")
  await tap(pg,'#pauseSet [data-pk=snd][data-v="2"]')
  # 3) 震动 / 帧率
  await tap(pg,'#pauseSet [data-pk=vib][data-v="0"]');await tap(pg,'#pauseSet [data-pk=fps][data-v="0"]');s=json.loads(await pg.evaluate(ST))
  chk(s['vib']==0 and s['fps']==0 and 'vib0' in s['on'] and 'fps0' in s['on'],f'vib/fps {s}')
  # 4) 按键 大 → 斩键变大，继续后按键不重叠
  w0=await pg.evaluate("$('bSlash').getBoundingClientRect().width")
  await tap(pg,'#pauseSet [data-pk=btn][data-v="2"]');w1=await pg.evaluate("$('bSlash').getBoundingClientRect().width")
  chk(w1>w0+3,f'btn big {w0}->{w1}');L=await pg.evaluate(LAY);chk(not L['bad'] and not L['off'],f'layout after btn {L}')
  await pg.screenshot(path=f'{OUT}/{name}_pause_set.png')
  await tap(pg,'#resume');chk(await pg.evaluate("G.state")=='PLAY','resume');o=await pg.evaluate(OV);chk(not o['bad'] and not o['off'],f'ctl big {o}')
  await pg.screenshot(path=f'{OUT}/{name}_ctl_big.png')
  await pg.evaluate("G.pause()");await pg.wait_for_timeout(300);s=json.loads(await pg.evaluate(ST))
  chk(sorted(s['on'])==['btn2','fps0','snd2','vib0'],f're-pause highlight {s}')
  await tap(pg,'#pauseSet [data-pk=btn][data-v="1"]');await tap(pg,'#resume');o=await pg.evaluate(OV);chk(not o['bad'] and not o['off'],f'ctl mid {o}')
  # 5) 大世界暂停
  await pg.evaluate("toHub();openPanel('world')");await pg.wait_for_timeout(900);await pg.evaluate("TALK&&TALK.finish()");await pg.wait_for_timeout(400)
  await pg.evaluate("G.pause()");await pg.wait_for_timeout(400);L=await pg.evaluate(LAY);print(name,'world',L)
  chk(L['n']==11 and not L['bad'] and not L['off'] and not L['small'] and not L['scroll'],f'world pause {L}')
  await pg.screenshot(path=f'{OUT}/{name}_pause_world.png')
  await tap(pg,'#resume')
  # 6) 设置面板同步 + 刷新保留
  await pg.evaluate("G.state='PLAY';worldLeave()");await pg.wait_for_timeout(500)
  await pg.evaluate("openPanel('set')");await pg.wait_for_timeout(400)
  v=await pg.evaluate("[...document.querySelectorAll('#panel [data-k=vol]')].map(b=>b.classList.contains('on')?1:0).join('')");chk(v=='010',f'settings vol row {v}')
  await pg.evaluate("document.querySelector('#panel [data-k=vol][data-v=\"0\"]').click()");await pg.wait_for_timeout(300)
  g=await pg.evaluate("AU.master?Math.round(AU.master.gain.value*100)/100:null");chk(g is not None and abs(g-.3)<.05,f'panel 轻 gain {g}')
  await pg.reload();await pg.wait_for_timeout(2200);s=json.loads(await pg.evaluate(ST))
  chk(s['vol']==0 and s['vib']==0 and s['fps']==0 and s['btn']==1 and s['snd']==1,f'persist {s}')
  chk(not errs,f'errors {errs[:3]}')
  await ctx.close()
async def main():
  fails=[]
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
    for c in CASES:await run(b,*c,fails)
    await b.close()
  print('FAIL' if fails else 'PASS',fails)
  sys.exit(1 if fails else 0)
asyncio.run(main())
