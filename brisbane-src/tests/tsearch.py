# Line-of-sight police search: canSee occlusion, cop in view keeps the chase on, out of view -> search ring/blinking stars -> wanted drops.
import asyncio,os
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=await b.new_page(viewport={'width':844,'height':390},has_touch=True)
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto(os.environ.get('B3D','file://'+os.path.abspath('dist/index.html')));await pg.wait_for_timeout(14000)
    await pg.evaluate("document.getElementById('helpX').click(); __G.setRain(false); __G.setTime(22)");await pg.wait_for_timeout(1500)
    # occlusion unit check: scan for a pair 60 m apart with a building between, and a clear pair
    occ=await pg.evaluate("""(()=>{const W=__G.W,c=__G.P.car;let blocked=null,clear=null;for(let i=0;i<4000&&!(blocked&&clear);i++){const x=c.x+(Math.random()-.5)*600,z=c.z+(Math.random()-.5)*600,a=Math.random()*6.28,x2=x+Math.sin(a)*60,z2=z+Math.cos(a)*60;if(W.inBuilding(x,z)||W.inBuilding(x2,z2))continue;let hit=false,any=false,run=0;for(let s=1;s<60;s++){if(W.inBuilding(x+Math.sin(a)*s,z+Math.cos(a)*s)){any=true;if(++run>=4)hit=true}else run=0}if(any&&!hit)continue;const r=__G.canSee({x,z},{x:x2,z:z2});if(hit&&!blocked)blocked=r;if(!hit&&!clear)clear=r}return {blocked,clear}})()""")
    print('canSee blocked->',occ['blocked'],'clear->',occ['clear'])
    await pg.evaluate("__G.addHeat(2)")
    # under parallel load (gates.sh) game time runs slowly, so the first cop can take >10 s wall time to spawn;
    # without a cop nobody 'sees' the player and the search starts -> false FAIL. Wait up to 60 s, re-heat if needed.
    for i in range(120):
      await pg.wait_for_timeout(500)
      if await pg.evaluate("__G.police.some(v=>!v.broken&&!v.block)"): break
      if i==60: await pg.evaluate("__G.addHeat(.01)")
    print('cop spawned after ~s',(i+1)*.5)
    # cop parked 15 m away (always "sees") for 14 s: wanted must stay 2, no search
    w_seen=None;on_seen=False
    for i in range(46):
      await pg.evaluate("(()=>{const c=__G.P.car,v=__G.police.find(v=>!v.broken&&!v.block);if(!v)return;Object.assign(v,{dmg:0});Object.assign(v,{x:c.x+Math.sin(c.h)*15,z:c.z+Math.cos(c.h)*15,speed:0,vx:0,vz:0});c.speed=3})()")
      await pg.wait_for_timeout(300)
      if i>=5: on_seen=on_seen or await pg.evaluate("__G.search.on")
    w_seen=await pg.evaluate("__G.wanted")
    print('in view: wanted',w_seen,'search ever on',on_seen)
    # keep every cop 330 m away -> search on, stars blink, wanted drops
    # under gates.sh load game time runs ~3x slower: keep going (up to ~72 s wall) until wanted drops
    on=False;cls=False;drop=None
    for i in range(240):
      if drop is not None and i>=20: break
      await pg.evaluate("(()=>{const c=__G.P.car;__G.police.forEach((v,k)=>{const a=k*2.1;Object.assign(v,{x:c.x+Math.sin(a)*330,z:c.z+Math.cos(a)*330,speed:0,vx:0,vz:0})})})()")
      await pg.wait_for_timeout(300)
      s=await pg.evaluate("[__G.search.on,document.getElementById('stars').classList.contains('srch'),__G.wanted]")
      on=on or s[0];cls=cls or s[1]
      if s[2]<2 and drop is None: drop=round(await pg.evaluate("__G.search.seenT"),1)
      if i==12: await pg.screenshot(path=os.environ.get('OUT','/tmp')+'/search.png')
    print('hidden: search on',on,'stars blink',cls,'wanted dropped after ~s',drop,'now',await pg.evaluate("__G.wanted"))
    ok=occ['blocked'] is False and occ['clear'] is True and w_seen==2 and not on_seen and on and cls and drop is not None
    print('ERR',errs[:5]); print('PASS' if ok and not errs else 'FAIL')
    await b.close()
asyncio.run(main())
