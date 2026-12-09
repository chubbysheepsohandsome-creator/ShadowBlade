# Slide-between-buttons test: a thumb pressed on 左 slides onto 右 (and 油门 onto 刹车) without lifting;
# drifting off onto empty screen keeps the button held; lifting releases; a second finger is independent.
# Real touch events via CDP (pointerType touch, implicit capture), at phone sizes incl. rotated portrait.
import os
from playwright.sync_api import sync_playwright
url=os.environ.get('B3D','file://'+os.path.abspath('dist/index.html'))
ok=True
def ctr(pg,i): return pg.evaluate(f"(()=>{{const r=document.getElementById('{i}').getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]}})()")
def on(pg): return pg.evaluate("['bL','bR','bGas','bBrake'].filter(i=>document.getElementById(i).classList.contains('on')).join(',')")
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=swiftshader','--enable-unsafe-swiftshader'])
    for name,w,h in [('se',667,375),('i5',568,320),('port',375,667)]:
        ctx=b.new_context(viewport={'width':w,'height':h},device_scale_factor=1,is_mobile=True,has_touch=True)
        pg=ctx.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        pg.goto(url); pg.wait_for_timeout(5000)
        pg.evaluate("document.getElementById('helpX').dispatchEvent(new MouseEvent('click',{bubbles:true}))"); pg.wait_for_timeout(800)
        cdp=ctx.new_cdp_session(pg)
        def T(typ,pts):
            cdp.send('Input.dispatchTouchEvent',{'type':typ,'touchPoints':[{'x':x,'y':y,'id':i} for i,(x,y) in pts]}); pg.wait_for_timeout(120)
        L,R,G,B=[ctr(pg,i) for i in ['bL','bR','bGas','bBrake']]
        res=[]
        T('touchStart',[(1,L)]); res.append(('press L',on(pg),'bL'))
        mid=[(L[0]+R[0])/2,(L[1]+R[1])/2]
        for f in (.25,.5,.75,1):
            T('touchMove',[(1,[L[0]+(R[0]-L[0])*f,L[1]+(R[1]-L[1])*f])])
        res.append(('slide to R',on(pg),'bR'))
        T('touchMove',[(1,[R[0],R[1]-90 if not name=='port' else R[1]])] if name!='port' else [(1,[R[0]+90,R[1]])]); res.append(('drift off R',on(pg),'bR'))
        T('touchEnd',[]); res.append(('lift',on(pg),''))
        T('touchStart',[(2,G)]); res.append(('press gas',on(pg),'bGas'))
        T('touchStart',[(2,G),(3,L)]); res.append(('2nd finger L',on(pg),'bL,bGas'))
        for f in (.33,.66,1): T('touchMove',[(2,G),(3,[L[0]+(R[0]-L[0])*f,L[1]+(R[1]-L[1])*f])])
        res.append(('2nd slides to R',on(pg),'bR,bGas'))
        for f in (.33,.66,1): T('touchMove',[(2,[G[0]+(B[0]-G[0])*f,G[1]+(B[1]-G[1])*f]),(3,R)])
        res.append(('1st slides to brake',on(pg),'bR,bBrake'))
        T('touchEnd',[]); res.append(('lift all',on(pg),''))
        for n,got,want in res:
            good=got==want; ok&=good; print(name,n,repr(got),'ok' if good else 'WANT '+want)
        if errs: ok=False; print(name,'pageerror',errs)
        ctx.close()
    b.close()
print('RESULT','PASS' if ok else 'FAIL')
