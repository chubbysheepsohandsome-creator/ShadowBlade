# v58 叠在一起的「危」：首领与杂兵（或几名杂兵）同一位置同时出招时，各自的「危」+招式标签与首领招式名互不重叠
# 用法 python3 tests/sbdgstack.py <outdir> [html]
import asyncio,os,sys
from playwright.async_api import async_playwright
OUT=sys.argv[1] if len(sys.argv)>1 else '/tmp';HTML=sys.argv[2] if len(sys.argv)>2 else 'dist/index.html'
RECTS="""(()=>{const out=[];for(const e of G.en){if(e._dgR&&e._dgT>G.time-.15)out.push({id:G.en.indexOf(e),k:'dg',r:e._dgR.slice(0,4),boss:!!e.boss});if(e._mvR&&e.mvT>0)out.push({id:G.en.indexOf(e),k:'mv',r:e._mvR.slice(0,4),boss:!!e.boss})}return out})()"""
def overl(L):
  bad=[]
  for i in range(len(L)):
    for j in range(i+1,len(L)):
      a,b=L[i],L[j]
      if a['id']==b['id']:continue
      A,B=a['r'],b['r'];ox=min(A[2],B[2])-max(A[0],B[0]);oy=min(A[3],B[3])-max(A[1],B[1])
      if ox>6 and oy>6:bad.append((a['k'],a['id'],b['k'],b['id'],round(ox),round(oy)))
  return bad
SET="""((n,atk,dx)=>{for(const e of G.en.slice()){if(!e.boss)G.en.splice(G.en.indexOf(e),1)}G.spawnT=99;const b=G.boss;const bx=b?b.x:G.p.x+150;const L=[];if(b)L.push(b);for(let i=0;i<n;i++){const e=G.spawn('SHINOBI',{x:bx+i*dx});L.push(e)}
 for(const e of L){e.x=bx+(e.boss?0:(L.indexOf(e))*dx);e.seq=[{k:atk,wd:99}];e.si=0;G.beginStep(e);e.face=-1;e.vx=0}if(b){b.mvName='乌羽·下段';b.mvT=99}G.p.x=bx-170;G.p.inv=99;G.paused=false;return L.length})"""
async def main():
  ok=True
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
    for name,w,h in [('se',667,375),('i14',844,390),('pm',932,430)]:
      ctx=await b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,is_mobile=True,has_touch=True)
      pg=await ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:m.type=='error' and errs.append(m.text[:160]))
      await pg.goto('file://'+os.path.abspath(HTML));await pg.wait_for_timeout(1800)
      cases=[('boss1',9,1,'SWEEP',8),('boss2',9,2,'THRUST',14),('mob3',0,3,'SWEEP',10)]
      for tag,ch,n,atk,dx in cases:
        st=3 if ch==9 else 0
        await pg.evaluate(f"toHub();startMode('story',{{ch:{ch},noTalk:1}});G.si={st};G.startStage()");await pg.wait_for_timeout(900)
        await pg.evaluate("TALK&&TALK.finish()");await pg.wait_for_timeout(300)
        cnt=await pg.evaluate(SET+f"({n},'{atk}',{dx})")
        # hold the windup for a while (keep setting, enemies' AI might move)
        for i in range(6):
          await pg.evaluate(f"(()=>{{const b=G.boss;let i=0;for(const e of G.en){{e.vx=0;if(b&&!e.boss)e.x=b.x+(++i)*{dx}}}if(b)b.mvT=99}})()")
          await pg.wait_for_timeout(120)
        st_=await pg.evaluate("JSON.stringify(G.en.map(e=>[e.type,e.st,e.atk,Math.round(e.x)]))")
        L=await pg.evaluate(RECTS);bad=overl(L)
        await pg.screenshot(path=f'{OUT}/dg_{name}_{tag}.png')
        cov=await pg.evaluate("(()=>{let need=0,got=0;for(const e of G.en){const d=(e.st==='WINDUP'&&(e.atk==='THRUST'||e.atk==='SWEEP'||e.atk==='GRAB'));if(!d||e.x<G.camX||e.x>G.camX+G.W)continue;need++;if(e._dgSk)continue;if(e._dgR&&e._dgT>G.time-.15)got+=(e._dgN>1?e._dgN:1)}return [need,got]})()")
        good=cov[0]>=cnt-1 and cov[0]==cov[1] and not bad
        if tag=='mob3': good&=len([x for x in L if x['k']=='dg'])==1
        print(name,tag,st_,'enemies',cnt,'labels',len(L),'overlap',bad,'cover',cov,'OK' if good else 'FAIL')
        ok&=good
      print(name,'ERR',errs[:3]);ok&=not errs
      await ctx.close()
    await b.close()
  print('PASS' if ok else 'FAIL');sys.exit(0 if ok else 1)
asyncio.run(main())
