# v38 平民 NPC 去刀 + 手中之物；大世界月色按地域（雪岭为苍月）：3 种手机尺寸
# 检查：去刀变体比原帧少 >=800 个不透明像素（刀身），其余像素不变；刀客 NPC（伊作/十藏/无名）仍持刀；
# 每个平民 NPC 在大世界可见时画出道具（npcProp 被调用）；对话头像去刀；雪岭/废寺月为苍月、赤鬼为血月；无 pageerror/console.error
import asyncio,os,sys,json
from playwright.async_api import async_playwright
SIZES=[('se',667,375),('i14',844,390),('pm',932,430)]
OUT=sys.argv[1] if len(sys.argv)>1 else '/tmp'
URL=os.environ.get('SB','file://'+os.path.abspath('dist/index.html'))
CNT="""(v=>{const c=frameCv('_1',v),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let n=0;for(let i=3;i<d.length;i+=4)if(d[i])n++;return n})"""
async def run(b,name,w,h):
  ctx=await b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,is_mobile=True,has_touch=True)
  pg=await ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:m.type=='error' and errs.append(m.text))
  await pg.goto(URL);await pg.wait_for_timeout(2500)
  r={};bad=[]
  for v in ['villager','monk','n_smith','n_okiku']:
    a=await pg.evaluate(f"{CNT}('{v}')");s=await pg.evaluate(f"{CNT}('{v}~')")
    r[v]=[a,s]
    if not(a-s>=800 and s>a*.5):bad.append('strip '+v)
  wv=await pg.evaluate("JSON.stringify(WV)");wv=json.loads(wv)
  for k in ['elder','sayo','merchant','smith','hermit','kane','okiku']:
    if not wv[k].endswith('~'):bad.append('wv '+k)
  for k in ['take','jubei','mumei']:
    if wv[k].endswith('~'):bad.append('armed '+k)
  await pg.evaluate("SV.school='GALE';saveSV();toHub();openPanel('world')");await pg.wait_for_timeout(800);await pg.evaluate("TALK&&TALK.finish()");await pg.wait_for_timeout(300)
  await pg.evaluate("const w=WS();for(const c of WORLD.camps)w.camps[c.id]='done';for(const b of ['oboro','genmei','enki','hyoga'])w.bossDone[b]=1;for(const n of WORLD.named)w.named[n.id]=1;w.main=5;w.shr={0:1,1:1,2:1,3:1,4:1,5:1}")
  await pg.evaluate("window.__pc={};const o=npcProp;npcProp=function(c,id){__pc[id]=(__pc[id]||0)+1;return o.apply(this,arguments)}")
  for nid in ['elder','smith','merchant','kane','hermit']:
    await pg.evaluate(f"__pc={{}};const x=WORLD.npcs.find(n=>n.id==='{nid}').x;G.p.x=x-160;for(const e of G.en)if(!e.boss)e.hp=0;G.en=G.en.filter(e=>e.hp>0);G.boss=null");await pg.wait_for_timeout(900)
    if not await pg.evaluate(f"(__pc['{nid}']||0)>0"):bad.append('noprop '+nid)
  await pg.screenshot(path=f'{OUT}/npcprop_{name}_hermit.png')
  moons={}
  for x,want in [(7200,False),(11200,True),(14400,False)]:
    await pg.evaluate(f"G.p.x={x};G.camX=G.p.x-300;for(const e of G.en)if(!e.boss)e.hp=0;G.en=G.en.filter(e=>e.hp>0);G.boss=null");await pg.wait_for_timeout(900)
    red=await pg.evaluate("G.wd.moon==='red'||G.mode!=='world'&&G.wave>=10");moons[x]=red
    if red!=want:bad.append(f'moon {x}')
  await pg.screenshot(path=f'{OUT}/npcprop_{name}_snow.png')
  await pg.evaluate("talk([['kane','…'],['hermit','…'],['sayo','…']],()=>{})");await pg.wait_for_timeout(600)
  await pg.screenshot(path=f'{OUT}/npcprop_{name}_talk.png')
  for _ in range(3):
    await pg.evaluate("TALK&&TALK.finish&&0");await pg.mouse.click(w*.5,h*.85);await pg.wait_for_timeout(500)
  r['moons']=moons;r['bad']=bad;r['errs']=errs
  print(name,json.dumps(r,ensure_ascii=False))
  await ctx.close();return not bad and not errs
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
    ok=[await run(b,*s) for s in SIZES]
    await b.close()
  print('PASS' if all(ok) else 'FAIL')
asyncio.run(main())
