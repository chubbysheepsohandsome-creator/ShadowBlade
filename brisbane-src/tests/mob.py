from playwright.sync_api import sync_playwright
url=''+__import__('os').environ.get('B3D','file://'+__import__('os').path.abspath('dist/index.html'))+''
sizes=[('port',390,844),('se',667,375)]
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=swiftshader','--enable-unsafe-swiftshader'])
    for name,w,h in sizes:
        ctx=b.new_context(viewport={'width':w,'height':h},device_scale_factor=1,is_mobile=True,has_touch=True)
        pg=ctx.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        pg.goto(url); pg.wait_for_timeout(5000)
        pg.evaluate("document.getElementById('helpX').dispatchEvent(new MouseEvent('click',{bubbles:true}))")
        pg.wait_for_timeout(2500)
        pg.screenshot(path=f'/tmp/m_{name}.png',timeout=90000)
        print(name,errs, pg.evaluate("[ROT,VW(),VH(),document.getElementById('cv').width,document.getElementById('help').className]"))
        ctx.close()
    b.close()
