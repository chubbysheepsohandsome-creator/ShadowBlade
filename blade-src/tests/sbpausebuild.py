# v77 暂停页「秘卷」行（#pauseBuild）：按实际持有的秘卷逐流派计数（流派色），写明离觉醒还差几卷；觉醒后写「★ 已觉醒 · 奥义」。
# 3 种手机尺寸 × 大世界 + 剧情：无秘卷 / 两流派 / 宗师 3 卷觉醒 / 已觉醒 / 16 卷直接放入（图标一排时不再写「尚未参悟」）；
# 这一行单行、在屏内、不与暂停页其它元素重叠；无 pageerror。
# 用法：python3 tests/sbpausebuild.py <outdir> [html]
import asyncio,os,sys,json
from playwright.async_api import async_playwright
OUT=sys.argv[1] if len(sys.argv)>1 else '/tmp';os.makedirs(OUT,exist_ok=True)
URL=('file://'+os.path.abspath(sys.argv[2])) if len(sys.argv)>2 else os.environ.get('SB','file://'+os.path.abspath('dist/index.html'))
CASES=[('se',667,375),('i14',844,390),('pm',932,430)]
LAY="""(()=>{const P=document.getElementById('pause');const els=[...P.querySelectorAll('h2,#pauseBuild,#pauseIcons span,button')].filter(e=>e.offsetWidth&&getComputedStyle(e).visibility!=='hidden');
const R=els.map(e=>[e.id||e.tagName+':'+e.textContent.slice(0,3),e.getBoundingClientRect(),e]);const bad=[],off=[];
for(let a=0;a<R.length;a++){const A=R[a][1];if(A.top<0||A.left<0||A.bottom>innerHeight+.5||A.right>innerWidth+.5)off.push(R[a][0]);
 for(let c=a+1;c<R.length;c++){const B=R[c][1];if(R[a][2].contains(R[c][2])||R[c][2].contains(R[a][2]))continue;const ox=Math.min(A.right,B.right)-Math.max(A.left,B.left),oy=Math.min(A.bottom,B.bottom)-Math.max(A.top,B.top);if(ox>1&&oy>1)bad.push(R[a][0]+'/'+R[c][0])}}
const b=document.getElementById('pauseBuild'),r=b.getBoundingClientRect();return {bad,off,h:r.height,w:r.width,t:b.textContent,html:b.innerHTML,scroll:P.scrollHeight>P.clientHeight+1}})()"""
async def run(b,name,w,h,fails):
  ctx=await b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,is_mobile=True,has_touch=True)
  pg=await ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
  await pg.goto(URL);await pg.wait_for_timeout(2200)
  await pg.evaluate("localStorage.clear();location.reload()");await pg.wait_for_timeout(2200)
  async def shot(tag,setup,want=(),nowant=()):
    await pg.evaluate("if(G.state==='PAUSE')G.resume()");await pg.wait_for_timeout(150)
    await pg.evaluate("TALK&&TALK.finish();"+setup+";G.pause()");await pg.wait_for_timeout(350)
    L=await pg.evaluate(LAY)
    for k in want:
      if k not in L['t']:fails.append(f"{name}/{tag}: missing {k!r} in {L['t']!r}")
    for k in nowant:
      if k in L['t']:fails.append(f"{name}/{tag}: unwanted {k!r} in {L['t']!r}")
    if L['bad'] or L['off'] or L['scroll']:fails.append(f"{name}/{tag}: layout {L['bad']} {L['off']} scroll={L['scroll']}")
    if L['h']>22:fails.append(f"{name}/{tag}: build line wraps h={L['h']}")
    await pg.screenshot(path=f'{OUT}/pb_{name}_{tag}.png');return L
  await pg.evaluate("SV.school='GALE';saveSV();openPanel('world')");await pg.wait_for_timeout(900)
  await shot('none',"",['尚未参悟秘卷'])
  await shot('two',"['gale_1','gale_2','parry_3'].forEach(i=>G.pickSkill(SKILLS.find(s=>s.id===i)))",['疾风流 2/4','铁壁流 1/4','疾风流再得 2 卷觉醒'],['尚未'])
  L=await shot('color',"",[]);
  if '#22d3ee' not in L['html'] and 'rgb(34, 211, 238)' not in L['html']:fails.append(f'{name}: no 流派 colour in {L["html"]}')
  await shot('awk3',"G.awkN=3",['疾风流 2/3','再得 1 卷觉醒'])
  await shot('awaken',"G.pickSkill(SKILLS.find(s=>s.id==='gale_3'))",['★ 已觉醒 · 秘剑·天龙闪'],['再得'])
  await pg.evaluate("if(G.state==='PAUSE')G.resume();toHub();startMode('story',{ch:0,noTalk:1})");await pg.wait_for_timeout(700)
  await shot('all16',"for(const s of SKILLS)if(s.path)G.skills.add(s.id)",['疾风流 4/4','铁壁流 4/4','业火流 4/4','体术流 4/4'],['尚未','再得'])
  if errs:fails.append(f'{name}: pageerror {errs[:3]}')
  await ctx.close()
async def main():
  fails=[]
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
    for c in CASES:await run(b,*c,fails)
    await b.close()
  print('FAIL' if fails else 'PASS');[print(' ',f) for f in fails]
  sys.exit(1 if fails else 0)
asyncio.run(main())
