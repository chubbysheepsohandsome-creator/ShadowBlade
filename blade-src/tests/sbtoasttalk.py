# 提示条与对话框：提示条先出现、随后打开对话 / 选项框（#talk）时，同一帧内挪开，不压选项标题、按钮、人名、台词、立绘；
# 对话中直接弹出的提示也避开；对话结束回到战斗位置不压 HUD；三种手机尺寸；无 pageerror / console.error。
# 用法: python3 tests/sbtoasttalk.py <outdir>   （环境变量 SB 可指向别的 index.html）
import asyncio,sys,os
from playwright.async_api import async_playwright
OUT=sys.argv[1] if len(sys.argv)>1 else '/tmp/sbtoasttalk';os.makedirs(OUT,exist_ok=True)
SIZES=[('se',667,375),('i14',844,390),('pm',932,430)]
URL=os.environ.get('SB','file://'+os.path.abspath('dist/index.html'))
OVL="""()=>{const t=$('toast');if(!t.classList.contains('on')||getComputedStyle(t).opacity<.05&&!t.classList.contains('on'))return null;const a=t.getBoundingClientRect();const bad=[];
if(a.left<-1||a.right>innerWidth+1||a.top<-1||a.bottom>innerHeight+1)bad.push('offscreen');
for(const e of $('talk').querySelectorAll('*')){if(!e.offsetWidth)continue;if(e.tagName!=='CANVAS'&&e.tagName!=='BUTTON'&&!e.textContent.trim())continue;
 if(e.childElementCount&&e.tagName!=='BUTTON'&&![...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim()))continue;const b=e.getBoundingClientRect();
 const ox=Math.min(a.right,b.right)-Math.max(a.left,b.left),oy=Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top);if(ox>2&&oy>2)bad.push(e.tagName+'#'+e.id+':'+e.textContent.trim().slice(0,8))}return bad}"""
HUDO="""()=>{const t=$('toast');const a=t.getBoundingClientRect();const bad=[];for(const e of document.querySelectorAll('#wave,#obj,#pl,#rt,#boss,#ctl button')){if(!e.offsetWidth||e.closest('.hide'))continue;const b=e.getBoundingClientRect();const ox=Math.min(a.right,b.right)-Math.max(a.left,b.left),oy=Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top);if(ox>2&&oy>2)bad.push(e.id||e.textContent.trim().slice(0,8))}return bad}"""
async def run(b,name,w,h):
    ctx=await b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,is_mobile=True,has_touch=True)
    pg=await ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:m.type=='error' and errs.append('console '+m.text))
    await pg.goto(URL);await pg.wait_for_timeout(2500);bad=[]
    def need(c,m):
        if not c:bad.append(m)
    async def chk(tag):
        await pg.wait_for_timeout(30);o=await pg.evaluate(OVL)
        need(o is not None and not o,f'{tag} t+30 {o}')
        await pg.screenshot(path=f'{OUT}/{name}_{tag}.png')
        await pg.wait_for_timeout(1200);o2=await pg.evaluate(OVL);need(o2 is None or not o2,f'{tag} t+1.2s {o2}')
    await pg.evaluate("toHub();openPanel('world')");await pg.wait_for_timeout(700);await pg.evaluate("TALK&&TALK.finish()");await pg.wait_for_timeout(400)
    # 1. 战斗中的提示条 → 随即弹出选项框（如十藏「拔刀·听枪」）
    await pg.evaluate("toast('支线完成：灵符上限 +1 · +800 魂玉');G.state='TALK';$('ctl').classList.add('hide');talkChoice('十藏：要比划比划吗？',[['拔刀 · 听枪','a'],['闲谈','b'],['离开','c']],v=>{$('talk').classList.add('hide');G.state='PLAY';$('ctl').classList.remove('hide')})")
    await chk('choice')
    # 2. 两行提示（新旧并排）→ 选项框
    await pg.evaluate("$('talk').classList.add('hide');$('talk').classList.remove('choice');toast('🏆 成就达成：<b>雪岭行者</b> · +300 魂玉');toast('获得护符「听风」');talkChoice('最后的选择——',[['以命斩断妖核','a'],['以身为鞘，一同活下去','b']],v=>{})")
    await chk('choice2')
    # 3. 普通对话（立绘 + 人名 + 台词）中直接弹出的提示
    await pg.evaluate("$('talk').classList.add('hide');$('talk').classList.remove('choice');talk([['p','这里的风，和渔村完全不一样。雪落在刀上，一下就化了。'],['nar','远处传来钟声。']],()=>{})")
    await pg.wait_for_timeout(1500);await pg.evaluate("toast('获得 <b>止血药</b> ×2')");await chk('talk')
    # 4. 选项框关闭后回到战斗：提示条不压 HUD
    await pg.evaluate("TALK&&TALK.finish();$('talk').classList.add('hide');$('talk').classList.remove('choice');G.state='PLAY';$('hud').classList.remove('hide');$('ctl').classList.remove('hide');toast('前往 雪岭关隘')")
    await pg.wait_for_timeout(300);hu=await pg.evaluate(HUDO);need(not hu,f'hud {hu}');await pg.screenshot(path=f'{OUT}/{name}_hud.png')
    need(not errs,f'errs {errs[:3]}')
    print(name,'OK' if not bad else 'FAIL',bad);await ctx.close();return not bad
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--autoplay-policy=no-user-gesture-required'])
        ok=all([await run(b,*s) for s in SIZES]);await b.close()
    print('ALL OK' if ok else 'SOME FAIL');sys.exit(0 if ok else 1)
asyncio.run(main())
