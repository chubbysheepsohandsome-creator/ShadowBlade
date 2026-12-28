# v186: toasts vs overlays. (1) first visit: the welcome toast must not show on top of the help page, and must show after 开车出发.
# (2) a toast fired with the garage panel open (e.g. 钱不够) sits at the bottom, above the panel (z), not over the cards at 30 % height.
import os
from playwright.sync_api import sync_playwright
url=os.environ.get('B3D','file://'+os.path.abspath('dist/index.html'))
sizes=[('se1',568,320),('land',844,390),('port',390,844)]
clk="(id=>document.getElementById(id).dispatchEvent(new MouseEvent('click',{bubbles:true})))"
ok=True
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=swiftshader','--enable-unsafe-swiftshader'])
    for name,w,h in sizes:
        ctx=b.new_context(viewport={'width':w,'height':h},device_scale_factor=1,is_mobile=True,has_touch=True)
        pg=ctx.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        pg.goto(url); pg.wait_for_selector('#loading.hide',state='attached',timeout=90000)
        st=[True,False]
        for i in range(20):  # 4 s with the help page open: the welcome toast (1.5 s) must not appear over it
            pg.wait_for_timeout(200); s2=pg.evaluate("[!document.getElementById('help').classList.contains('hide'), document.getElementById('toast').classList.contains('on')]")
            st=[st[0] and s2[0], st[1] or s2[1]]
        pg.screenshot(path=f'/tmp/ttoastov_{name}_help.png')
        pg.evaluate(clk+"('helpX')"); pg.wait_for_timeout(1300)
        after=pg.evaluate("document.getElementById('toast').classList.contains('on')")
        pg.wait_for_timeout(3000)
        pg.evaluate("__G.openGarage()"); pg.wait_for_timeout(400); pg.evaluate("__G.toast('钱不够')"); pg.wait_for_timeout(500)
        r=pg.evaluate("""(()=>{const t=document.getElementById('toast'),b=t.getBoundingClientRect(),c=getComputedStyle(t);
          const R=document.body.classList.contains('rot');const vb=R?innerWidth:innerHeight; // rotated: the app's bottom is the screen's left/right edge
          return {z:+c.zIndex, pz:+getComputedStyle(document.getElementById('panel')).zIndex, top:b.top,left:b.left,bottom:b.bottom,right:b.right,rot:R}})()""")
        pg.screenshot(path=f'/tmp/ttoastov_{name}_garage.png')
        # with the panel open, the toast must be above it and in the bottom quarter of the (possibly rotated) app
        if r['rot']: low = min(r['left'], w-r['right']) < w*.25
        else: low = r['top'] > h*.7
        good = st[0] and not st[1] and after and r['z']>r['pz'] and low and not errs
        ok = ok and good
        print(name,'help-open',st[0],'toast-during-help',st[1],'toast-after',after,'garage',r,'low',low,'errs',errs,'OK' if good else 'BAD')
        ctx.close()
    b.close()
print('RESULT','PASS' if ok else 'FAIL')
