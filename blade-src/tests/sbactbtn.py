# v62 「交谈」键是 64 px 圆键（不再是 34x50 的扁椭圆）、不压别的按钮/顶部战功框；NPC/残碑/遗魂/首领名牌（含头顶 !）不被触控按钮挡住，被挤开的名牌也不互相叠住
# 用法: python3 tests/sbactbtn.py [html]   （3 种手机尺寸 × 标准/大按钮）
import asyncio,os,sys
from playwright.async_api import async_playwright
HTML=sys.argv[1] if len(sys.argv)>1 else 'dist/index.html'
SIZES=[('se',667,375),('i14',844,390),('pm',932,430)]
OV="""(()=>{const g=G,S=g.S,ids=['bSlash','bParry','bJump','bDash','bArt','bTool','bHeal','bAct','bSwap'];const B=ids.map(i=>[i,$(i)]).filter(([i,e])=>e&&e.offsetWidth&&!e.classList.contains('hide')).map(([i,e])=>{const r=e.getBoundingClientRect();return [i,r.left,r.top,r.right,r.bottom]});
const out=[];for(const r of (g._tagR||[])){const L=r[0]*S,T=r[1]*S,R=r[2]*S,D=r[3]*S;for(const b of B){const ox=Math.min(R,b[3])-Math.max(L,b[1]),oy=Math.min(D,b[4])-Math.max(T,b[2]);if(ox>2&&oy>2)out.push(b[0]+':'+Math.round(ox*oy/((R-L)*(D-T))*100)+'%')}}const T=g._tagR||[];for(let i=0;i<T.length;i++)for(let j=i+1;j<T.length;j++){const a=T[i],c=T[j];if(Math.min(a[2],c[2])-Math.max(a[0],c[0])>2&&Math.min(a[3],c[3])-Math.max(a[1],c[1])>2)out.push('plate/plate')}return out})()"""
BTN="""(()=>{const q=i=>{const e=$(i);if(!e||!e.offsetWidth||e.classList.contains('hide'))return null;const r=e.getBoundingClientRect();return [r.left,r.top,r.right,r.bottom]};const a=q('bAct');if(!a)return {err:'no bAct'};const k=+getComputedStyle(document.documentElement).getPropertyValue('--bk')||1;
const bad=[];const w=a[2]-a[0],h=a[3]-a[1];if(Math.abs(w-h)>1.5)bad.push('notRound '+w+'x'+h);if(w<60*k-1)bad.push('small '+w);
for(const i of ['bSlash','bParry','bJump','bDash','bArt','bTool','bHeal','bSwap','stats','pauseB','bMap','obj','wave']){const b=q(i);if(!b)continue;if(Math.min(a[2],b[2])-Math.max(a[0],b[0])>0&&Math.min(a[3],b[3])-Math.max(a[1],b[1])>0)bad.push('overlap '+i)}
if(a[0]<0||a[1]<0||a[2]>innerWidth||a[3]>innerHeight)bad.push('offscreen');return {bad,w,h}})()"""
async def main():
  fail=0
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
    for n,w,h in SIZES:
      for bk in [0,1,2]:
        ctx=await b.new_context(viewport={'width':w,'height':h},is_mobile=True,has_touch=True);pg=await ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto('file://'+os.path.abspath(HTML));await pg.wait_for_timeout(1800)
        await pg.evaluate(f"SV.set.btn={bk};saveSV();startMode('world',{{}})");await pg.wait_for_timeout(1200)
        await pg.evaluate("G.p.x=1450;G.p.inv=99");await pg.wait_for_timeout(500)
        r=await pg.evaluate(BTN)
        ovs=[]
        if bk==1:
          for x in list(range(300,2000,50))+[5320,7550,10850]:
            await pg.evaluate(f"G.p.x={x};G.p.inv=99");await pg.wait_for_timeout(700)
            o=await pg.evaluate(OV)
            if o:ovs.append((x,o))
        ok=not r.get('bad') and not r.get('err') and not ovs and not errs
        if not ok:fail+=1
        print(n,'btn',bk,'OK' if ok else 'FAIL',r,'plateOverlap',ovs[:6],errs[:2])
        await ctx.close()
    await b.close()
  print('RESULT','PASS' if not fail else 'FAIL '+str(fail));sys.exit(1 if fail else 0)
asyncio.run(main())
