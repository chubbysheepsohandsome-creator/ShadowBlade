# 流派修为：卡片上修为条与下一境好处在三种手机尺寸都不压按钮、不用滚动；打怪/弹刀/奥义/处决涨修为；
# 升境有提示；小成灵符 +1、大成开局自带首卷、宗师本流派三卷觉醒（他流派仍四卷）；结算页显示修为且不压按钮；存档保留
import asyncio,json,sys,os
from playwright.async_api import async_playwright
SIZES=[('se',667,375),('i14',844,390),('pm',932,430)]
OUT=sys.argv[1] if len(sys.argv)>1 else '/tmp'
URL=os.environ.get('SB','file://'+os.path.abspath('dist/index.html'))
CHK="""(()=>{const pb=document.querySelector('#panel .pb');const P=pb.getBoundingClientRect();const cards=[...document.querySelectorAll('.school .item')];
const r=cards.map(c=>{const b=c.querySelector('.pick').getBoundingClientRect();const ps=[...c.querySelectorAll('p,.art,small,.sm')].map(e=>e.getBoundingClientRect().bottom);
const sm=c.querySelector('.sm');const smh=c.querySelector('.smh');const n=c.querySelector('.smn');
const lines=n?(()=>{const g=document.createRange();g.selectNodeContents(n);return new Set([...g.getClientRects()].map(x=>Math.round(x.top))).size})():0;
return {k:c.dataset.k,btop:b.top,bbot:b.bottom,h:b.height,txt:Math.max(...ps),vis:b.top>=P.top-1&&b.bottom<=Math.min(P.bottom,innerHeight)+1&&b.left>=0&&b.right<=innerWidth+1,
 sm:sm?sm.textContent:'',smOw:smh?smh.scrollWidth>smh.clientWidth+1:true,lines,cardR:c.getBoundingClientRect().right,smR:sm?sm.getBoundingClientRect().right:0}});
return {scroll:pb.scrollTop,sh:pb.scrollHeight-pb.clientHeight,r}})()"""
def chk(c,fails,tag):
    if c['sh']>2:fails.append(f'{tag} panel scrolls {c["sh"]}')
    for x in c['r']:
        if not x['vis']:fails.append(f"{tag} {x['k']} button hidden")
        if x['h']<36:fails.append(f"{tag} {x['k']} button {x['h']:.0f}px")
        if x['txt']>x['btop']+1:fails.append(f"{tag} {x['k']} text under button")
        if '修为' not in x['sm']:fails.append(f"{tag} {x['k']} no mastery")
        if x['smOw']:fails.append(f"{tag} {x['k']} mastery head overflows")
        if x['lines']>2:fails.append(f"{tag} {x['k']} next-reward {x['lines']} lines")
        if x['smR']>x['cardR']+1:fails.append(f"{tag} {x['k']} mastery past card")
async def run(b,name,w,h):
    ctx=await b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,is_mobile=True,has_touch=True,user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1')
    pg=await ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:errs.append('console.error '+m.text) if m.type=='error' else None)
    await pg.goto(URL);await pg.wait_for_timeout(2000)
    await pg.evaluate("localStorage.clear()");await pg.reload();await pg.wait_for_timeout(2000)
    fails=[]
    if await pg.evaluate("JSON.stringify(SV.sm)")!='{}':fails.append('fresh sm not empty')
    await pg.evaluate("toHub();openPanel('school')");await pg.wait_for_timeout(400)
    c=await pg.evaluate(CHK);chk(c,fails,'fresh')
    if not all('入门' in x['sm'] and '0/120' in x['sm'] and '小成' in x['sm'] for x in c['r']):fails.append('fresh text '+str([x['sm'] for x in c['r']]))
    await pg.screenshot(path=f'{OUT}/mast_{name}_fresh.png')
    # 各境界显示
    await pg.evaluate("SV.sm={PARRY:130,GALE:450,SHURA:1200,LIGHTNING:60};saveSV();openPanel('school')");await pg.wait_for_timeout(300)
    c=await pg.evaluate(CHK);chk(c,fails,'ranks');d={x['k']:x['sm'] for x in c['r']}
    if '小成' not in d['PARRY'] or '130/400' not in d['PARRY'] or '大成' not in d['PARRY']:fails.append('PARRY '+d['PARRY'])
    if '大成' not in d['GALE'] or '450/1000' not in d['GALE'] or '宗师' not in d['GALE']:fails.append('GALE '+d['GALE'])
    if '宗师' not in d['SHURA'] or '圆满' not in d['SHURA']:fails.append('SHURA '+d['SHURA'])
    # 真实触摸选卡依然有效
    box=await pg.evaluate("(()=>{const r=document.querySelector('.school .item[data-k=LIGHTNING] .sm').getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()")
    await pg.touchscreen.tap(box[0],box[1]);await pg.wait_for_timeout(350)
    if await pg.evaluate("SV.school")!='LIGHTNING':fails.append('tap on mastery row did not pick')
    c=await pg.evaluate(CHK);chk(c,fails,'picked')
    await pg.screenshot(path=f'{OUT}/mast_{name}_ranks.png')
    # 入门：无加成
    await pg.evaluate("toHub();startMode('story',{ch:0,noTalk:1})");await pg.wait_for_timeout(500)
    base=await pg.evaluate("JSON.stringify({em:G.p.maxEm,sk:[...G.skills],awk:G.awkN})");b0=json.loads(base)
    if b0['sk'] or b0['awk']!=4:fails.append('rank0 bonus '+base)
    # 涨修为：杀敌/弹刀/奥义
    x0=await pg.evaluate("SV.sm.LIGHTNING")
    await pg.evaluate("(()=>{const g=G;g.p.inv=99;for(let i=0;i<3;i++){const e=g.spawn('RONIN',{x:g.p.x+80});g.hitEnemy(e,{force:1,mul:99})};const e2=g.spawn('RONIN',{x:g.p.x+60});g.parry(e2);g.p.em=3;g.schoolArt()})()");await pg.wait_for_timeout(300)
    x1=await pg.evaluate("SV.sm.LIGHTNING");run1=await pg.evaluate("G.smRun")
    if not(x1>=x0+5):fails.append(f'gain {x0}->{x1}')
    if run1!=x1-x0:fails.append(f'smRun {run1} vs {x1-x0}')
    # 升境：差 1 点到小成
    await pg.evaluate("SV.sm.LIGHTNING=119;G.smAdd(1)");await pg.wait_for_timeout(250)
    t=await pg.evaluate("(()=>{const t=document.getElementById('toast');return {on:t.classList.contains('on'),txt:t.textContent}})()")
    if not t['on'] or '小成' not in t['txt'] or '灵符上限' not in t['txt']:fails.append('rankup toast '+str(t))
    if await pg.evaluate("store.get('save',{}).sm.LIGHTNING")<120:fails.append('rankup not saved')
    await pg.screenshot(path=f'{OUT}/mast_{name}_rankup.png')
    # 结算页
    await pg.evaluate("G.en.slice().forEach(e=>G.poof(e));G.orbs=[];if(G.state==='LVL')document.querySelector('#cards .card').click()");await pg.wait_for_timeout(200)
    st=await pg.evaluate("G.state")
    if st!='PLAY':fails.append('state before win '+st)
    await pg.evaluate("G.stageWin()");await pg.wait_for_timeout(2200);await pg.evaluate("TALK&&TALK.finish()");await pg.wait_for_timeout(400)
    r=await pg.evaluate("(()=>{const s=document.querySelector('#over .smg'),b=document.getElementById('rNext');if(!s)return null;const S=s.getBoundingClientRect(),B=b.getBoundingClientRect();return {t:s.textContent,ov:S.bottom>B.top-2,off:S.left<0||S.right>innerWidth||S.bottom>innerHeight,bb:B.bottom<=innerHeight}})()")
    if not r:fails.append('no mastery line on result')
    else:
        if '雷鸣' not in r['t'] or '修为 +' not in r['t'] or '新境「小成」' not in r['t']:fails.append('result text '+r['t'])
        if r['ov'] or r['off'] or not r['bb']:fails.append('result layout '+str(r))
    await pg.screenshot(path=f'{OUT}/mast_{name}_result.png')
    nb=await pg.evaluate("(()=>{const r=document.getElementById('rNext').getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()")
    await pg.touchscreen.tap(nb[0],nb[1]);await pg.wait_for_timeout(600)
    if await pg.evaluate("G.state")!='PLAY':fails.append('next tap failed')
    # 第二关结算只算本关增量
    await pg.evaluate("G.smAdd(2);G.stageWin()");await pg.wait_for_timeout(2200);await pg.evaluate("TALK&&TALK.finish()");await pg.wait_for_timeout(400)
    t2=await pg.evaluate("(document.querySelector('#over .smg')||{}).textContent||''")
    if '修为 +2 ' not in t2 or '新境' in t2:fails.append('stage2 line '+t2)
    # 小成：灵符 +1
    await pg.evaluate("document.getElementById('over').classList.add('hide');toHub();startMode('story',{ch:0,noTalk:1})");await pg.wait_for_timeout(500)
    if await pg.evaluate("G.p.maxEm")!=b0['em']+1:fails.append('xiaocheng em')
    # 大成：开局自带首卷（计入觉醒）
    await pg.evaluate("SV.sm.LIGHTNING=400;toHub();startMode('story',{ch:0,noTalk:1})");await pg.wait_for_timeout(500)
    s=await pg.evaluate("JSON.stringify({sk:[...G.skills],pc:G.pc.LIGHTNING,em:G.p.maxEm,awk:G.awkN})");s=json.loads(s)
    if s['sk']!=['light_1'] or s['pc']!=1 or s['em']!=b0['em']+1 or s['awk']!=4:fails.append('dacheng '+str(s))
    # 宗师：本流派三卷觉醒，卡片显示 /3
    await pg.evaluate("SV.sm.LIGHTNING=1000;toHub();startMode('story',{ch:0,noTalk:1})");await pg.wait_for_timeout(500)
    await pg.evaluate("G.levelUp()");await pg.wait_for_timeout(300)
    cards=await pg.evaluate("[...document.querySelectorAll('#cards .card .path')].map(e=>e.textContent)")
    if not any('雷鸣' in c and '/3' in c for c in cards):fails.append('card /3 '+str(cards))
    if any('雷鸣' not in c and '/3' in c for c in cards):fails.append('other path /3 '+str(cards))
    hn=await pg.evaluate("document.querySelector('#lvl .hint').textContent")
    if '3 卷' not in hn:fails.append('lvl hint '+hn)
    await pg.screenshot(path=f'{OUT}/mast_{name}_cards.png')
    await pg.evaluate("G.pickSkill(SKILLS.find(s=>s.id==='light_2'))");aw1=await pg.evaluate("G.awaken")
    await pg.evaluate("G.pickSkill(SKILLS.find(s=>s.id==='light_3'))");aw2=await pg.evaluate("G.awaken")
    if aw1 or aw2!='LIGHTNING':fails.append(f'zongshi awaken {aw1} {aw2}')
    await pg.evaluate("SV.sm.LIGHTNING=0;toHub();startMode('story',{ch:0,noTalk:1});G.levelUp()");await pg.wait_for_timeout(300)
    hn=await pg.evaluate("document.querySelector('#lvl .hint').textContent")
    if '4 卷' not in hn or '宗师' in hn:fails.append('lvl hint rank0 '+hn)
    await pg.evaluate("G.pickSkill(EXTRA[0]);SV.sm.LIGHTNING=1000")
    await pg.evaluate("toHub();startMode('story',{ch:0,noTalk:1})");await pg.wait_for_timeout(500)
    await pg.evaluate("['gale_1','gale_2','gale_3'].forEach(i=>G.pickSkill(SKILLS.find(s=>s.id===i)))")
    if await pg.evaluate("G.awaken"):fails.append('other path awakened at 3')
    await pg.evaluate("G.pickSkill(SKILLS.find(s=>s.id==='gale_4'))")
    if await pg.evaluate("G.awaken")!='GALE':fails.append('other path no awaken at 4')
    # 暂停页显示 /3
    await pg.evaluate("toHub();startMode('story',{ch:0,noTalk:1})");await pg.wait_for_timeout(500);await pg.evaluate("G.pause()")
    pb=await pg.evaluate("document.getElementById('pauseBuild').textContent")
    if '1/3' not in pb:fails.append('pause build '+pb)
    await pg.evaluate("G.resume()")
    # 游戏中按钮不重叠（与 sbfull 同一判定）
    ov=await pg.evaluate("""(()=>{const ids=['bSlash','bParry','bJump','bDash','bArt','bTool','bHeal','bAct'];const r=ids.map(i=>[i,document.getElementById(i)]).filter(([i,e])=>e&&e.offsetWidth&&!e.classList.contains('hide')).map(([i,e])=>[i,e.getBoundingClientRect()]);const bad=[];for(let a=0;a<r.length;a++)for(let c=a+1;c<r.length;c++){const A=r[a][1],B=r[c][1];const ox=Math.min(A.right,B.right)-Math.max(A.left,B.left),oy=Math.min(A.bottom,B.bottom)-Math.max(A.top,B.top);if(ox>6&&oy>6)bad.push(r[a][0]+'/'+r[c][0])}return bad})()""")
    if ov:fails.append('button overlap '+str(ov))
    # 无流派：不涨、不报错
    await pg.evaluate("SV.school=null;toHub();startMode('endless')");await pg.wait_for_timeout(400)
    snap=await pg.evaluate("JSON.stringify(SV.sm)");await pg.evaluate("(()=>{const e=G.spawn('RONIN',{x:G.p.x+80});G.hitEnemy(e,{force:1,mul:99})})()")
    if await pg.evaluate("JSON.stringify(SV.sm)")!=snap:fails.append('no-school gained')
    # 存档保留
    await pg.evaluate("SV.school='LIGHTNING';saveSV()");await pg.reload();await pg.wait_for_timeout(1800)
    if await pg.evaluate("SV.sm.LIGHTNING")!=1000:fails.append('not persisted')
    print(name,'OK' if not fails and not errs else 'FAIL',fails,errs[:3])
    await ctx.close();return not fails and not errs
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
    ok=[await run(b,*s) for s in SIZES];await b.close()
    print('ALL OK' if all(ok) else 'FAILED');sys.exit(0 if all(ok) else 1)
asyncio.run(main())
