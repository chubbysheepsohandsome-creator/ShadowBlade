# v80 伤害数字避让/合并：SE/i14/PM。用法 python3 tests/sbnum.py [outdir] [html]
import asyncio,sys,os,json
from playwright.async_api import async_playwright
OUT=sys.argv[1] if len(sys.argv)>1 else '/tmp'
HTML=os.path.abspath(sys.argv[2] if len(sys.argv)>2 else 'dist/index.html')
SIZES=[('se',667,375),('i14',844,390),('pm',932,430)]
OV="""(()=>{const L=G.texts.filter(o=>o.l>.15&&o._r).map(o=>({t:o.t,num:!!o.num,x0:o._r[0],y0:o._r[1],x1:o._r[2],y1:o._r[3]}));let bad=[];for(let a=0;a<L.length;a++)for(let b=a+1;b<L.length;b++){const A=L[a],B=L[b];if(!A.num&&!B.num)continue;const ox=Math.min(A.x1,B.x1)-Math.max(A.x0,B.x0)-10,oy=Math.min(A.y1,B.y1)-Math.max(A.y0,B.y0);if(ox>3&&oy>3)bad.push(A.t+'/'+B.t)}return {n:L.filter(o=>o.num).length,hint:L.some(o=>!o.num),bad}})()"""
async def run(b,name,w,h):
    ctx=await b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,is_mobile=True,has_touch=True)
    pg=await ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto('file://'+HTML);await pg.wait_for_timeout(2500)
    await pg.evaluate("SV.set.nums=1;SV.school='GALE';saveSV();toHub();startMode('story',{ch:0,noTalk:1})");await pg.wait_for_timeout(700)
    await pg.evaluate("TALK&&TALK.finish();G.p.inv=99;G.en.forEach(e=>e.wd=99)")
    r={}
    # 1) 同一敌人 0.1 秒内两刀：合成一个数
    await pg.evaluate("G.texts=[];const x=G.p.x+120;G.num(x,GY-120,18,1);G.num(x,GY-120,18,1)")
    r['merge']=await pg.evaluate("G.texts.filter(o=>o.num).map(o=>o.t)")
    # 2) 五个挨着的敌人同时挨会心（天龙闪穿阵）+ 一句提示：数字不重叠；提示一直在；最多一个最旧的数字让路淡掉
    await pg.wait_for_timeout(900)
    await pg.evaluate("G.texts=[];const x=G.p.x+60;for(let i=0;i<5;i++)G.num(x+i*42,GY-120-(i%2)*6,10+i*4,i%2==0);G.text(x+80,GY-128,'被格开！先弹刀','#fff')")
    await pg.wait_for_timeout(120);r['crowd']=await pg.evaluate(OV)
    await pg.screenshot(path=f'{OUT}/num_{name}_crowd.png')
    # 3) 一段时间内连续的多段伤害（每 60ms 五个敌人各一下，持续 1 秒）：每帧都不重叠
    worst=0;bad=[]
    for k in range(16):
        await pg.evaluate("const x=G.p.x+60;for(let i=0;i<4;i++)G.num(x+i*46,GY-120,10+((Math.random()*20)|0),Math.random()<.4)")
        await pg.wait_for_timeout(60);o=await pg.evaluate(OV)
        if o['bad']:bad=o['bad'];worst=max(worst,len(o['bad']))
    r['stream']={'worst':worst,'ex':bad[:3]}
    await pg.screenshot(path=f'{OUT}/num_{name}_stream.png')
    ok=r['merge']==['会心 36'] and not r['crowd']['bad'] and r['crowd']['n']>=4 and r['crowd']['hint'] and worst==0 and not errs
    print(name,'OK' if ok else 'FAIL',json.dumps(r,ensure_ascii=False),'ERR',errs[:3]);await ctx.close();return ok
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome');ok=True
    for n,w,h in SIZES:ok=await run(b,n,w,h) and ok
    await b.close();print('ALL OK' if ok else 'SOME FAIL');sys.exit(0 if ok else 1)
asyncio.run(main())
