# v81 浮字不压屏外来敌牌：SE/i14/PM。用法 python3 tests/sbedgetx.py [outdir] [html]
# （数字与提示互压只在连续两次采样都压着时算错：刚冒出来那一帧由下一帧 textSep 分开）
# 左/右画面外有敌人 → 边缘牌亮；在牌子的位置连续冒「被格开！先弹刀」与伤害数字 → 每一帧浮字都不压在牌子（含箭头、人数角标）上，也不进顶部 HUD、不出屏
import asyncio,sys,os,json
from playwright.async_api import async_playwright
OUT=sys.argv[1] if len(sys.argv)>1 else '/tmp/sbedgetx';os.makedirs(OUT,exist_ok=True)
HTML=os.path.abspath(sys.argv[2] if len(sys.argv)>2 else 'dist/index.html')
SIZES=[('se',667,375),('i14',844,390),('pm',932,430)]
# 另查牌子不被按钮（交谈/读碑 bAct、跳、闪…）盖住。牌子矩形按 drawEdge 的画法自己算（逻辑坐标），不依赖新代码里的 _egR
PLATE="""(()=>{const E=G._eg,S=G.S,W=G.W,r=[];if(!E)return r;for(const sd of['l','r']){const o=E[sd];if(!o||o.a<.3)continue;const m=14/S,pw=36/S,x0=sd==='l'?m:(E.xr!=null?E.xr:W-m-pw),cy=sd==='l'?E.yl:E.y;r.push({sd,n:o.n,r:[x0-11/S,cy-E.h/2-8/S,x0+pw+11/S,cy+E.h/2]})}return r})()"""
CHK="""(()=>{const P=%s,W=G.W,H=G.hudRects(),bad=[],T=G.texts.filter(o=>o.l>.3&&o._r);for(const o of T){const[a,b,c,d]=o._r;for(const p of P){const q=p.r;if(Math.min(c,q[2])-Math.max(a,q[0])>2&&Math.min(d,q[3])-Math.max(b,q[1])>2)bad.push(o.t+'@'+p.sd)}if(a<-1||c>W+1)bad.push(o.t+' off');}for(let i=0;i<T.length;i++)for(let j=i+1;j<T.length;j++){const A=T[i]._r,B=T[j]._r;if((T[i].num||T[j].num)&&Math.min(A[2],B[2])-Math.max(A[0],B[0])-10>3&&Math.min(A[3],B[3])-Math.max(A[1],B[1])>3)bad.push('pair:'+T[i].t+'/'+T[j].t)}return {n:T.length,hint:T.filter(o=>!o.num).length,plates:P.map(p=>p.sd+p.n),bad}})()"""%PLATE
SETUP="""(sd)=>{const g=G;g.en.length=0;g.proj.length=0;g.texts.length=0;g.p.x=1500;g.p.vx=0;g.p.inv=99;g.p.face=sd==='l'?1:-1;g.camX=Math.max(0,g.p.x-g.W*(sd==='l'?.37:.63));
 const X=sd==='l'?g.camX-120:g.camX+g.W+120;for(const[t,dx] of [['RONIN',0],['SHIELD',-60*(sd==='l'?1:-1)]]){const e=g.spawn(t,{x:X+dx});e.aggro=true;e.in=1;e.sp=0}}"""
HOLD="""(sd)=>{const g=G;g.p.x=1500;g.p.vx=0;g.p.inv=99;for(const e of g.en){e.sp=0;e.vx=0;e.wd=99;const L=g.camX,R=g.camX+g.W;if(sd==='l'&&e.x>L-40)e.x=L-120;if(sd==='r'&&e.x<R+40)e.x=R+120}}"""
EMIT="""(sd)=>{const g=G,E=g._eg,cy=sd==='l'?E.yl:E.y,x=sd==='l'?g.camX-80:g.camX+g.W+80;g.text(x,cy+6,'被格开！先弹刀','#e5e7eb');const nx=sd==='l'?g.camX+26:g.camX+g.W-26;g.num(nx,cy+4,10+((Math.random()*20)|0),Math.random()<.4)}"""
BTN="""(P)=>{const S=G.S,out=[];for(const p of P){const[l,t,rr,b]=p.r.map(v=>v*S);for(const id of ['bSlash','bParry','bJump','bDash','bArt','bTool','bHeal','bAct','pl','rt','mid','stickBase']){const e=document.getElementById(id);if(!e||!e.offsetWidth||e.classList.contains('hide'))continue;const R=e.getBoundingClientRect();if(R.left<rr-2&&R.right>l+2&&R.top<b-2&&R.bottom>t+2)out.push(p.sd+'/'+id)}}return out}"""
async def run(b,name,w,h):
    ctx=await b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,is_mobile=True,has_touch=True)
    pg=await ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto('file://'+HTML);await pg.wait_for_timeout(2500)
    await pg.evaluate("SV.set.nums=1;SV.school='GALE';saveSV();toHub();startMode('world')");await pg.wait_for_timeout(1200)
    await pg.evaluate("TALK&&TALK.finish()");await pg.wait_for_timeout(500)
    r={};ok=True
    for sd in ['l','r']:
        await pg.evaluate(SETUP,sd)
        for i in range(6):await pg.evaluate(HOLD,sd);await pg.wait_for_timeout(80)
        pl=await pg.evaluate(PLATE)
        if not any(p['sd']==sd for p in pl):r[sd]={'err':'no plate','pl':pl};ok=False;continue
        btn=await pg.evaluate(BTN,pl)
        if btn:r[sd+'_btn']=btn;ok=False
        worst=[];frames=0;hints=0;prev=set()
        for k in range(18):
            await pg.evaluate(HOLD,sd)
            if k%3==0:await pg.evaluate(EMIT,sd)
            await pg.wait_for_timeout(70);o=await pg.evaluate(CHK);frames+=1;hints=max(hints,o['hint'])
            # 牌子被压、出屏：任何一帧都不行；数字与提示互压：刚冒出来的一帧可以（下一帧 textSep 分开），连续两次采样都压着才算
            hard=[x for x in o['bad'] if not x.startswith('pair:')];pairs=set(x for x in o['bad'] if x.startswith('pair:'))
            if hard:worst.append(hard)
            if pairs&prev:worst.append(sorted(pairs&prev))
            prev=pairs
            if k==7:await pg.screenshot(path=f'{OUT}/edgetx_{name}_{sd}.png')
        r[sd]={'badFrames':len(worst),'ex':worst[:2],'hint':hints}
        if worst or hints<1:ok=False
    ok=ok and not errs
    print(name,'OK' if ok else 'FAIL',json.dumps(r,ensure_ascii=False),'ERR',errs[:3]);await ctx.close();return ok
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome');ok=True
    for n,w,h in SIZES:ok=await run(b,n,w,h) and ok
    await b.close();print('ALL OK' if ok else 'SOME FAIL');sys.exit(0 if ok else 1)
asyncio.run(main())
