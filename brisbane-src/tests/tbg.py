# v73 gate: going to the background (call / app switch / lock) must release every held control and,
# when playing, leave the pause menu open on return. Also: no auto-pause while help (start page) or the map is open.
# Hidden state is simulated (headless pages never become hidden): document.hidden/visibilityState overridden + event.
from playwright.sync_api import sync_playwright
import os
url = os.environ.get('B3D', 'file://' + os.path.abspath('dist/index.html'))
HIDE = """v=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>v});Object.defineProperty(document,'visibilityState',{configurable:true,get:()=>v?'hidden':'visible'});document.dispatchEvent(new Event('visibilitychange'))}"""
ok = True
def chk(name, c, info=''):
    global ok
    print(('PASS ' if c else 'FAIL ') + name, info); ok = ok and bool(c)
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader'])
    for name, w, h in [('land', 844, 390), ('port', 390, 844)]:
        ctx = b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=1, is_mobile=True, has_touch=True)
        pg = ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto(url); pg.wait_for_timeout(5000)
        # start page (help) open: hiding must not open the menu on top of it
        pg.evaluate(HIDE, True); pg.evaluate(HIDE, False)
        chk(name + ' no pause over help', pg.evaluate("document.getElementById('panel').classList.contains('hide')"))
        pg.evaluate("document.getElementById('helpX').dispatchEvent(new MouseEvent('click',{bubbles:true}))")
        pg.wait_for_timeout(2500)
        inCar = pg.evaluate("__G.P.mode==='car'")
        # hold gas + steer right, push the joystick (stick scheme elements exist in every scheme)
        pg.evaluate("""()=>{for(const id of ['bGas','bR'])document.getElementById(id).dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerId:7}));
          document.getElementById('knob').style.transform='translate(30px,0px)';document.getElementById('bFire').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerId:8}))}""")
        pg.wait_for_timeout(1500)
        sp0 = pg.evaluate("Math.abs(__G.P.car?__G.P.car.speed:0)")
        chk(name + ' gas held moves car', (not inCar) or sp0 > 1, 'speed %.1f' % sp0)
        pg.evaluate(HIDE, True); pg.wait_for_timeout(300)
        st = pg.evaluate("""()=>({menu:!document.getElementById('panel').classList.contains('hide'),
          on:['bGas','bBrake','bHand','bL','bR'].filter(i=>document.getElementById(i).classList.contains('on')),
          knob:document.getElementById('knob').style.transform})""")
        pg.evaluate(HIDE, False); pg.wait_for_timeout(800)
        chk(name + ' menu open after return', st['menu'])
        chk(name + ' buttons released', st['on'] == [] and st['knob'] == '', str(st))
        x0 = pg.evaluate("__G.P.car?__G.P.car.x:__G.P.x"); pg.wait_for_timeout(1500)
        x1 = pg.evaluate("__G.P.car?__G.P.car.x:__G.P.x")
        chk(name + ' game paused while menu open', abs(x1 - x0) < 0.05, '%.2f' % (x1 - x0))
        pg.screenshot(path=f'/tmp/tbg_{name}.png')
        pg.evaluate("document.getElementById('gX')?.click()"); pg.wait_for_timeout(2500)
        sp1 = pg.evaluate("Math.abs(__G.P.car?__G.P.car.speed:0)")
        # no gas any more: car coasts down, never speeds up again
        pg.wait_for_timeout(1500); sp2 = pg.evaluate("Math.abs(__G.P.car?__G.P.car.speed:0)")
        chk(name + ' no stuck gas after resume', sp2 <= sp1 + 0.2, '%.1f -> %.1f' % (sp1, sp2))
        shots = pg.evaluate("__G.SV.guns&&__G.SV.guns[__G.SV.gun]")
        # map open: hiding must not stack the menu on the map
        pg.evaluate("document.getElementById('bMap').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}))"); pg.wait_for_timeout(500)
        pg.evaluate(HIDE, True); pg.evaluate(HIDE, False)
        chk(name + ' no pause over map', pg.evaluate("document.getElementById('panel').classList.contains('hide')"))
        chk(name + ' no page errors', not errs, str(errs[:2]))
        ctx.close()
    b.close()
print('RESULT', 'PASS' if ok else 'FAIL')
