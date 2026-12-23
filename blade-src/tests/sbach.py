# v52 六境成就：大世界里每秒检查（读残碑/神闪等真实状态变化后 ≤1.5s 弹出并入账）；试炼中不弹、结束后才弹；
# 老存档一次解锁多条 → 只弹一条合并提示（不出屏、不压 HUD）；成就页分「刀道 · 战绩 / 六境 · 大世界」两组并显示进度，
# 3 种手机尺寸无重叠、无出屏；单条解锁的旧格式不变；无 pageerror / console.error。
# 用法: python3 tests/sbach.py <outdir>   （环境变量 SB 可指向别的 index.html）
import asyncio,sys,os
from playwright.async_api import async_playwright
OUT=sys.argv[1] if len(sys.argv)>1 else '/tmp/sbach';os.makedirs(OUT,exist_ok=True)
SIZES=[('se',667,375),('i14',844,390),('pm',932,430)]
URL=os.environ.get('SB','file://'+os.path.abspath('dist/index.html'))
HUDO="""()=>{const t=$('toast');if(!t.classList.contains('on'))return ['off'];const a=t.getBoundingClientRect();const bad=[];if(a.left<-1||a.right>innerWidth+1||a.top<-1||a.bottom>innerHeight+1)bad.push('offscreen');
for(const e of document.querySelectorAll('#wave,#obj,#pl,#rt,#boss,#ctl button')){if(!e.offsetWidth||e.closest('.hide'))continue;const b=e.getBoundingClientRect();const ox=Math.min(a.right,b.right)-Math.max(a.left,b.left),oy=Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top);if(ox>2&&oy>2)bad.push(e.id||e.textContent.trim().slice(0,8))}return bad}"""
PANEL="""()=>{const P=$('panel');const els=[...P.querySelectorAll('.ach,.achg')];const bad=[];const R=els.map(e=>[e,e.getBoundingClientRect()]);
for(const[e,r]of R){if(r.left<-1||r.right>innerWidth+1)bad.push('off '+e.textContent.slice(0,6));for(const c of e.querySelectorAll('b,small,span,i')){const q=c.getBoundingClientRect();if(q.right>r.right+1||q.left<r.left-1)bad.push('spill '+c.textContent.slice(0,6))}}
for(let i=0;i<R.length;i++)for(let j=i+1;j<R.length;j++){const a=R[i][1],b=R[j][1];if(Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1)bad.push('ov '+R[i][0].textContent.slice(0,5)+'/'+R[j][0].textContent.slice(0,5))}
const g=[...P.querySelectorAll('.achg')].map(e=>e.textContent);const w=[...P.querySelectorAll('.ach')].filter(e=>/拓碑人|六境无憾|神闪/.test(e.textContent)).map(e=>e.textContent.replace(/\\s+/g,' ').trim());return {bad,g,w,n:P.querySelectorAll('.ach').length}}"""
async def run(b,name,w,h):
    ctx=await b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,is_mobile=True,has_touch=True)
    pg=await ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:m.type=='error' and errs.append('console '+m.text))
    await pg.goto(URL);await pg.wait_for_timeout(1500);await pg.evaluate("localStorage.clear();location.reload()");await pg.wait_for_timeout(2000);bad=[]
    def need(c,m):
        if not c:bad.append(m)
    async def world(sv):
        await pg.evaluate("toHub()");await pg.wait_for_timeout(300)
        await pg.evaluate(f"SV.school='PARRY';SV.world={sv};saveSV();openPanel('world')");await pg.wait_for_timeout(900)
        await pg.evaluate("TALK&&TALK.finish()");await pg.wait_for_timeout(400);await pg.evaluate("G.p.x=1200;G.p.inv=99;toastHide()");await pg.wait_for_timeout(1300)
    # 1) 新存档：六境成就一条都不该解锁
    await world("{started:1,main:1,shr:{0:1},q:{},inv:{},camps:{},lastShr:0,pos:1200}")
    a=await pg.evaluate("ACH.filter(a=>a.g==='w'&&SV.ach[a.id]).map(a=>a.id)");need(a==[],f'fresh unlocked {a}')
    # 2) 真读完六块残碑（第六块经 WORLD.steles 实际 id）→ ≤1.5s 弹「拓碑人」并 +500
    s0=await pg.evaluate("SV.soul");await pg.evaluate("const w=WS();WORLD.steles.slice(0,5).forEach(t=>w.steles[t.id]=1)");await pg.wait_for_timeout(1300)
    need(not await pg.evaluate("!!SV.ach.wt6"),'wt6 at 5 steles')
    await pg.evaluate("WS().steles[WORLD.steles[5].id]=1");await pg.wait_for_timeout(1500)
    t=await pg.evaluate("[!!SV.ach.wt6,SV.soul,$('toast').classList.contains('on')?$('toast').textContent:'']");print(name,'stele',t)
    need(t[0] and t[1]==s0+500 and '拓碑人' in t[2] and '×' not in t[2],f'wt6 unlock {t} s0={s0}')
    o=await pg.evaluate(HUDO);need(not o,f'single toast hud {o}')
    await pg.screenshot(path=f'{OUT}/{name}_one.png')
    # 3) 真神闪（nearMiss）凑满 30 次，但发生在试炼里（以占位试炼对象模拟，暂停试炼逻辑本身） → 试炼中不弹，结束后才弹
    await pg.evaluate("toastHide();SV.stats.dodge=29;window._bu=bamUpdate;bamUpdate=()=>{};W_.trial={kind:'probe',st:[],fall:[]}");await pg.wait_for_timeout(200)
    await pg.evaluate("const p=G.p;p.dodgeAt=G.time;p.nmAt=null;G.nearMiss('NORMAL',{x:p.x+40})");await pg.wait_for_timeout(1500)
    t=await pg.evaluate("[SV.stats.dodge,!!SV.ach.nm30]");print(name,'trial',t);need(t==[30,False],f'nm30 during trial {t}')
    await pg.evaluate("W_.trial=null;bamUpdate=window._bu");await pg.wait_for_timeout(1500)
    t=await pg.evaluate("[!!SV.ach.nm30,$('toast').classList.contains('on')?$('toast').textContent:'']");need(t[0] and '神闪' in t[1],f'nm30 after trial {t}')
    # 4) 老存档：其余五条一次全满足（最后一处营地经真实 worldKill 制压）→ 一条合并提示，金额 = 合计
    await pg.evaluate("toastHide()");s0=await pg.evaluate("SV.soul")
    await pg.evaluate("const w=WS();for(const k in SIDEQ)w.q[k]=2;WORLD.named.forEach(n=>w.named[n.id]=1);w.campsEver={};WORLD.camps.forEach(c=>{if(c.id!=='c1')w.campsEver[c.id]=1});WORLD.lairs.forEach(l=>w.bossDone[l.bk]=1);W_.active.c1={left:1};worldKill(G,{camp:'c1',x:4450})");await pg.wait_for_timeout(1500)
    t=await pg.evaluate("[ACH.filter(a=>a.g==='w'&&!SV.ach[a.id]).map(a=>a.id),SV.soul,$('toast').textContent,$('toast').firstElementChild.textContent.includes('×5')?1:0,ACH.filter(a=>['wc3','wn5','wq6','wb5','wq13'].includes(a.id)).reduce((t,a)=>t+a.r,0)]");print(name,'batch',t)
    need(t[0]==[] and t[1]==s0+t[4] and '×5' in t[2] and f'+{t[4]}' in t[2] and t[3]==1,f'batch {t}')
    o=await pg.evaluate(HUDO);need(not o,f'batch toast hud {o}')
    # 地藏歇脚会让营地重生：「制压过」的计数不回退
    c=await pg.evaluate("const w=WS();for(const k in w.camps)if(k!=='c0')delete w.camps[k];[achW(SV,'c'),achW(SV,'C'),!!w.campsEver.c1]");need(c==[7,7,True],f'campsEver {c}')
    await pg.screenshot(path=f'{OUT}/{name}_batch.png')
    # 5) 成就页：两组标题、进度、无重叠
    await pg.evaluate("worldExit&&worldExit();toHub()");await pg.wait_for_timeout(400)
    await pg.evaluate("toastHide();SV.ach={};SV.stats.dodge=12;const w=WS();w.q={s1:2,s2:2,s3:1};w.steles={t0:1};w.named={};w.camps={};w.campsEver={};w.bossDone={};saveSV();openPanel('ach')");await pg.wait_for_timeout(500)
    r=await pg.evaluate(PANEL);print(name,'panel',r)
    need(not r['bad'] and len(r['g'])==2 and r['g'][0].startswith('刀道') and r['g'][1].startswith('六境') and '0/7' in r['g'][1],f'panel {r}')
    nq=await pg.evaluate("Object.keys(SIDEQ).length")
    need(any('12/30' in x for x in r['w']) and any('1/6' in x for x in r['w']) and any('2/%d'%nq in x for x in r['w']),f'progress {r["w"]}')
    await pg.screenshot(path=f'{OUT}/{name}_panel.png')
    await pg.evaluate("const e=$('panel').querySelector('.achg:last-of-type')||[...$('panel').querySelectorAll('.achg')][1];e.scrollIntoView({block:'start'})");await pg.wait_for_timeout(300)
    await pg.screenshot(path=f'{OUT}/{name}_panel2.png')
    # 6) 单条旧成就（非六境）照旧格式
    await pg.evaluate("toastHide();SV.stats.parry=1;checkAch()");await pg.wait_for_timeout(300)
    t=await pg.evaluate("$('toast').textContent");need(t.startswith('🏆 成就达成：初次打铁 · +50') ,f'old format {t}')
    need(not errs,f'errors {errs}')
    await ctx.close();return bad
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome');allbad=[]
        for s in SIZES:
            bd=await run(b,*s);print(s[0],'BAD' if bd else 'OK',bd);allbad+=bd
        await b.close()
    print('FAIL' if allbad else 'PASS');sys.exit(1 if allbad else 0)
asyncio.run(main())
