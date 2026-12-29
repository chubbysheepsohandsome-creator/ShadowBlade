# v194: the #big banner (被逮捕 / 第N章 · … / 车辆回收订单 …) must not cover the HUD, the minimap or any visible button on phone
# sizes (it was a full-width 40px line at 18 % and ran over 🎥 / 🗺 / the minimap), and must stay clear of the story dialog when one is open.
# Measures the text line boxes (Range rects), not the block. PASS = no overlap > 2 px at any size / case, no page errors.
import os,json
from playwright.sync_api import sync_playwright
url=os.environ.get('B3D','file://'+os.path.abspath('dist/index.html'))
sizes=[('se1',568,320),('i8',667,375),('and',800,360),('land',844,390),('port',390,844),('p320',320,568)]
cases=[('被逮捕','罚款 $350','#f87171'),('第3章 · 阳光海岸的兜风','街头赛车团伙“河湾飞车党”掌握着报关单下落，先去春山赢下他们的入门测试。','#fde047'),
       ('🗝️ 车辆回收订单','找到那辆意式超跑，开到码头仓库。车越完好赏金越高（$1200）','#fde047'),('🚑 急救班次完成','5 位伤员全部送达 · 共 $2400','#fde047')]
MEAS="""(()=>{const g=document.getElementById('big');const lines=[];for(const el of g.children){const r=document.createRange();r.selectNodeContents(el);for(const q of r.getClientRects())if(q.width>1)lines.push([q.left,q.top,q.right,q.bottom])}
 const obs=[];const add=(n,e)=>{if(!e)return;const cs=getComputedStyle(e);if(cs.display=='none'||cs.visibility=='hidden'||+cs.opacity==0||e.offsetWidth==0)return;let p=e;while(p&&p!==document.body){if(getComputedStyle(p).display=='none')return;p=p.parentElement}const b=e.getBoundingClientRect();obs.push([n,b.left,b.top,b.right,b.bottom])};
 for(const id of ['hud','mini','hpBar','dlg','spdBox'])add(id,document.getElementById(id));document.querySelectorAll('#app button').forEach(e=>{if(!e.closest('#panel,#help,#map,#journey,#loading,#dlg'))add(e.id||e.textContent.trim().slice(0,4),e)});
 const W=innerWidth,H=innerHeight,hits=[];let off=0;for(const l of lines){if(l[0]<-1||l[2]>W+1||l[1]<-1||l[3]>H+1)off++;for(const o of obs){const ox=Math.min(l[2],o[3])-Math.max(l[0],o[1]),oy=Math.min(l[3],o[4])-Math.max(l[1],o[2]);if(ox>2&&oy>2)hits.push(o[0]+':'+Math.round(ox)+'x'+Math.round(oy))}}
 return {n:lines.length,hits:[...new Set(hits)],off}})()"""
ok=True; shots=os.environ.get('SHOT','/tmp')
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=swiftshader','--enable-unsafe-swiftshader'])
    for name,w,h in sizes:
        ctx=b.new_context(viewport={'width':w,'height':h},device_scale_factor=1,is_mobile=True,has_touch=True)
        pg=ctx.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        pg.goto(url); pg.wait_for_selector('#loading.hide',state='attached',timeout=90000)
        pg.evaluate("document.getElementById('helpX').dispatchEvent(new MouseEvent('click',{bubbles:true}))"); pg.wait_for_timeout(1500)
        for dl in (0,1):
            if dl: pg.evaluate("(()=>{const d=document.getElementById('dlg');d.classList.remove('hide');d.innerHTML='<b>老王</b><p>码头那边有动静，跟上那辆改装皮卡，别让他发现你。</p><small>点击继续 ▶</small>'})()")
            for i,(t,s,c) in enumerate(cases):
                if dl and i!=1: continue
                pg.evaluate(f"(()=>{{const e=document.getElementById('big');e.innerHTML='<b style=\"color:{c}\">{t}</b><small>{s}</small>';e.style.animation='none';e.style.opacity=1}})()")
                pg.wait_for_timeout(250)
                r=pg.evaluate(MEAS); good=not r['hits'] and not r['off'] and r['n']>=(1 if dl else 2)
                ok=ok and good
                print(name,'dlg' if dl else '', i, json.dumps(r), 'OK' if good else 'BAD')
                if i==1: pg.screenshot(path=f'{shots}/tbigfit_{name}{"_dlg" if dl else ""}.png')
        if errs: ok=False; print(name,'pageerrors',errs[:2])
        ctx.close()
    b.close()
print('RESULT','PASS' if ok else 'FAIL')
