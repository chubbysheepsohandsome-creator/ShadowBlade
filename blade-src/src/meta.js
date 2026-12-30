/* ================= 大厅与界面 ================= */
const MODS=[{id:'elite',n:'全员精锐',d:'所有敌人都是精锐'},{id:'fast',n:'疾风',d:'敌人移动与出招更快'},{id:'onehit',n:'一击必杀',d:'你受到任何伤害都会倒下'},{id:'tools',n:'忍者之道',d:'灵符无限，但刀的伤害减半'},{id:'guns',n:'铁炮雨',d:'额外不断出现铁炮足轻'}];
function seeded(n){let s=n%2147483647;return()=>(s=s*16807%2147483647)/2147483647}
function dailyCfg(){const r=seeded(todayKey());const m=MODS[Math.floor(r()*MODS.length)];const w=WEAPONS[Math.floor(r()*WEAPONS.length)];const tl=TOOLS.slice().sort(()=>r()-.5).slice(0,3).map(t=>t.id);return{mod:m,weapon:w,tools:tl}}
// toast：大厅放底部；结算/暂停/升级等覆盖层上自动避开标题与按钮；战斗中放在顶栏下方（暂时让出挑战行），不压目标与 HUD。
// 短时间内的上一条仍在时并排成两行（新的在上），不再互相顶掉。
// #talk（对话 / 选项框，z-index 60，最上层）放最前：对话中提示条避开人名、台词、立绘与选项。
const TOASTOV=['talk','over','lvl','pause','wmap','panel','story'];
function toastVis(e){return !!(e&&e.offsetWidth&&e.offsetHeight&&!e.classList.contains('hide'))}
function toastCx(){return toastVis($('hub'))?'hub':(TOASTOV.find(i=>toastVis($(i)))||'game')}
// 覆盖层上：逐 4px 扫描纵向位置 × 居中/靠左/靠右三列，按「按钮 ×6、标题 ×4、其他文字 ×1」加权求重叠，取最小；
// 返回剩下的重叠量（0 = 找到完全空白处）。
function toastOvPlace(t,ov,H,W){const cs=getComputedStyle(ov);
 const rs=[];for(const e of ov.querySelectorAll('*')){if(!e.offsetWidth||e.childElementCount&&e.tagName!=='BUTTON'&&![...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim()))continue;const tg=e.tagName,btn=tg==='BUTTON'||e.getAttribute('role')==='button'||!!e.closest('button,[role=button],.card');if(!btn&&tg!=='CANVAS'&&!e.textContent.trim())continue;const b=e.getBoundingClientRect();if(!b.width||b.bottom<=0||b.top>=H)continue;rs.push([b.left,b.top,b.right,b.bottom,btn?6:/^H[1-3]$/.test(tg)||e.closest('h2,h3')?4:1])}
 t.style.margin='0';t.style.left='0';t.style.right='auto';const h=t.offsetHeight,w=t.offsetWidth,m=Math.max(12,parseFloat(cs.paddingLeft)||0,parseFloat(cs.paddingRight)||0);
 const xs=[[(W-w)/2,0],[m,1],[W-w-m,1]];let best=null,bs=1e15;
 for(let y=6;y<=H-h-6;y+=4)for(const[x,pen]of xs){let a=0;for(const r of rs){const ox=Math.min(x+w,r[2])-Math.max(x,r[0]),oy=Math.min(y+h,r[3])-Math.max(y,r[1]);if(ox>2&&oy>2)a+=ox*oy*r[4]}
  const sc=a+pen*40+y*.05;if(sc<bs){bs=sc;best=[x,y,a]}}
 if(!best)best=[(W-w)/2,6,1];t.style.left=Math.round(best[0])+'px';t.style.top=Math.round(best[1])+'px';return best[2]}
function toastPlace(t){const H=innerHeight,W=innerWidth,hb=$('hub'),hub=toastVis(hb),hud=$('hud');
 const ov=hub?null:TOASTOV.map(i=>$(i)).find(toastVis);
 t.classList.toggle('low',hub);t.classList.toggle('ig',!hub&&!ov&&toastVis(hud));t.style.top='';t.style.bottom='';t.style.left='';t.style.right='';t.style.margin='';t.classList.remove('sm');if(hud)hud.classList.remove('toasting');if(hub)return 0;
 const h=t.offsetHeight,w=t.offsetWidth,l=(W-w)/2,r=(W+w)/2;
 if(ov){t.classList.remove('sm');let a=toastOvPlace(t,ov,H,W);if(a>0){t.classList.add('sm');const a2=toastOvPlace(t,ov,H,W);if(a2<a)a=a2;else{t.classList.remove('sm');a=toastOvPlace(t,ov,H,W)}}return a}
 if(toastVis(hud)){let y=0;for(const id of ['wave','obj','boss','pl','rt']){const e=$(id);if(toastVis(e)){const b=e.getBoundingClientRect();if(b.right>l&&b.left<r)y=Math.max(y,b.bottom)}}
  if(y){hud.classList.add('toasting');t.style.top=Math.min(y+6,H*.45)+'px'}}return 0}
// v54：战斗/大世界里提示条按「目标栏底边 + 6」定位，但它常在目标栏还没填字时就出现（进入大世界瞬间解锁成就、换区刷新目标……），
// 之后目标栏长出一两行，提示条就压在「◇ 目标 / ▶ 步数」上整整 2.6 秒。每 200ms 量一次 HUD 中栏底边，变了就重新定位。
function toastHudY(){const hud=$('hud');if(!toastVis(hud))return -1;const t=$('toast'),W=innerWidth,w=t.offsetWidth,l=(W-w)/2,r=(W+w)/2;let y=0;
 for(const id of ['wave','obj','boss','pl','rt']){const e=$(id);if(toastVis(e)){const b=e.getBoundingClientRect();if(b.right>l&&b.left<r)y=Math.max(y,b.bottom)}}return y?Math.round(Math.min(y+6,innerHeight*.45)):0}
function toastHudFit(t){const y=toastHudY();if(y<0)return;const cur=t.style.top?Math.round(parseFloat(t.style.top)):0;if(Math.abs(y-cur)>1)toastPlace(t)}
// v54：提示条淡出要 0.25 秒；以前一淡出就让目标栏下的军令行（#bnt）立刻显形，半透明的提示条叠在它上面闪一下。等淡出结束再放出来。
function toastHide(){const t=$('toast');clearInterval(t._w);clearTimeout(t._t);clearTimeout(t._hd);t.classList.remove('on');const hud=$('hud');if(hud&&hud.classList.contains('toasting'))t._hd=setTimeout(()=>{if(!t.classList.contains('on'))hud.classList.remove('toasting')},280)}
// 提示条出现后才打开的覆盖层（六境图、参悟秘卷、暂停……）：立刻（同一帧）挪位，不等 200ms 轮询；
// 若这张覆盖层上实在没有空处，这条旧提示提前淡出，不挡住刚打开的内容。
function toastRe(){const t=$('toast');if(!t||!t.classList.contains('on'))return;const c2=toastCx(),ch=c2!==t._cx,now=performance.now();if(!ch&&now-(t._rp||0)<250)return;t._rp=now;t._cx=c2;
 let left=toastPlace(t);if(ch&&left>0&&c2!=='game'&&c2!=='hub'&&t._ocx!==c2){
  // v53：两行（新 + 上一条）找不到空处时，先收起旧的那一行再找一次（单行常能放进标题栏下的空隙）；
  // 仍然没有空处就立刻淡出，不再在刚打开的面板中间停留 0.65 秒挡住卡片。
  const tp=t.querySelector('.tp');if(tp){tp.remove();left=toastPlace(t)}
  if(left>0){clearTimeout(t._t);toastHide()}}}
function toastObs(){if(toastObs.on||typeof MutationObserver!=='function')return;toastObs.on=1;let q=0;const mo=new MutationObserver(()=>{if(q)return;q=1;Promise.resolve().then(()=>{q=0;toastRe()})});
 for(const id of ['hub',...TOASTOV]){const e=$(id);if(e)mo.observe(e,{attributes:true,attributeFilter:['class'],childList:true,subtree:true})}}
function toast(html){const t=$('toast'),now=performance.now();toastObs();
 const cx=toastCx();
 const prev=t.classList.contains('on')&&now-(t._at||0)<1400&&t._h&&t._h!==html&&t._cx===cx?t._h:null;t._cx=cx;t._ocx=cx;
 t.innerHTML=`<div>${html}</div>`+(prev?`<div class="tp">${prev}</div>`:'');t._h=html;t._at=now;
 t.classList.add('on');toastPlace(t);clearInterval(t._w);t._w=setInterval(()=>{if(toastCx()!==t._cx)toastRe();else if(t._cx==='game')toastHudFit(t)},200);clearTimeout(t._t);t._t=setTimeout(toastHide,2600)}
// 同一次检查解锁多个成就（如老存档首次进入 v52 的六境成就）时合成一条提示，不连弹几条互相顶掉。
function checkAch(){const got=[];for(const a of ACH){if(SV.ach[a.id])continue;let ok=false;try{ok=a.f(SV.stats,SV)}catch(e){}if(ok){SV.ach[a.id]=1;SV.soul+=a.r;got.push(a)}}
 if(got.length){const r=got.reduce((t,a)=>t+a.r,0);toast(got.length===1?`🏆 成就达成：<b>${got[0].n}</b> · +${r} 魂玉`:`🏆 成就达成 ×${got.length}：<b>${got.slice(0,2).map(a=>a.n).join('、')}</b>${got.length>2?' 等':''} · +${r} 魂玉`);AU.awaken()}saveSV();return got.length}
// 大世界里每秒查一次六境成就（只算 g:'w' 的几条，有新解锁才走 checkAch 存档）；试炼/对决/首领战中不弹，免得盖住试炼。
function worldAchTick(g,dt){if(typeof W_==='undefined')return;W_.achT=(W_.achT||0)-dt;if(W_.achT>0)return;W_.achT=1;if(g.lock||g.boss||W_.trial||W_.duel||W_.lair||g.state!=='PLAY')return;
 for(const a of ACH){if(a.g!=='w'||SV.ach[a.id])continue;let ok=false;try{ok=a.f(SV.stats,SV)}catch(e){}if(ok){checkAch();return}}}
const soulTxt=()=>`<span class="soul">${icon('gems')} ${SV.soul}</span>`;
function hideAll(){['hub','panel','story','over','pause','lvl','wmap'].forEach(i=>$(i).classList.add('hide'))}
function toHub(){hideAll();if(window.worldExit)worldExit();G.mode=null;G.camX=0;G.lock=null;G.state='TITLE';G.en=[];G.clearStage();G.wd=SCENES[9];G.p=Object.assign(G.p,{x:G.W*.62,y:GY,face:-1,st:'IDLE',vx:0,dead:false,inv:0,smoke:0,umb:0});$('hud').classList.add('hide');$('ctl').classList.add('hide');renderHub();$('hub').classList.remove('hide')}
function renderHub(){const h=$('hub');const W=WEAPONS.find(w=>w.id===SV.weapon);
 dailyRoll();const dl=SV.dt.list.filter(x=>x.prog>=x.goal&&!x.claimed).length;const WS=SV.world||{};const rec=hubRec();
 const tiles=[['story','scroll-unfurled','战 役',CHAPTERS.length+'章'+CHAPTERS.reduce((a,C)=>a+C.stages.length,0)+'关 · 剧情'],['world','treasure-map','大 世 界',WS.started?'继续游历 · '+(WS.bossDone?Object.keys(WS.bossDone).length:0)+'/6 首领':'开放地图 · 自由闯荡'],['endless','infinity','无尽血战','最高 '+SV.endless+' 阵'],['rush','daemon-skull','首领连战',SV.rush?'最佳 '+SV.rush+' 秒':'五大首领'],
  ['school','yin-yang','流 派',SV.school?PATHS[SV.school].name:'未选择'],['orders','scroll-quill','军令状',dl?dl+' 条可领赏':'每日三令'],['forge','anvil-impact','锻刀铺',W.n],['tools','shuriken','忍具铺',SV.toolsEq.length+'/3 已装备'],
  ['charms','charm','护 符',SV.charmEq.length+'/2 已装备'],['perm','meditation','修 行','永久强化'],['daily','calendar','每日试炼',SV.daily[todayKey()]?'今日 '+SV.daily[todayKey()]:'今日挑战'],['codex','open-book','图 鉴','敌人与首领']];
 h.innerHTML=`<div class="hl"><h1 class="serif">影刃<em>·</em>血月</h1><div class="sub serif">SHADOW BLADE · 战国暗夜录</div>${soulTxt()}<div class="hint">魂玉在每局结束后获得（失败也保留六成），用来锻刀、买忍具、修行。</div><div class="loadout">${icon(W.icon)} ${W.n} +${SV.weapons[W.id]||0}　${SV.toolsEq.map(t=>icon(TOOLS.find(x=>x.id===t).icon)).join('')}　${SV.charmEq.map(t=>icon(CHARMS.find(x=>x.id===t).icon,'color:#fbbf24')).join('')}</div><button class="goal${rec.length?' go':''}" id="goalB">${hubGoal()}${SV.ch<=1&&!WS.started?'<span class="gtip">提示：敌人刀光一闪时按「弹刀」</span>':''}</button><div class="row2" style="margin-top:8px;gap:6px;flex-wrap:wrap"><button class="smallbtn" data-x="ach">🏆 成就 ${Object.keys(SV.ach).length}/${ACH.length}</button><button class="smallbtn" data-x="set">⚙ 设置</button><button class="smallbtn" data-x="inst">📲 安装</button><button class="smallbtn" id="credB">素材鸣谢</button></div></div>
 <div class="tiles">${tiles.map(([id,ic,n,s])=>`<button class="tile${['story','world','endless','rush'].includes(id)?' main':''}${rec.includes(id)?' rec':''}" data-id="${id}">${rec.includes(id)?'<i class="rtag">推荐</i>':''}<span class="ti">${icon(ic)}</span><b class="serif">${n}</b><small>${s}</small></button>`).join('')}</div>`;
 h.querySelectorAll('.tile').forEach(b=>b.onclick=()=>{AU.init();AU.tone(600,.05,'triangle',.08);openPanel(b.dataset.id)});h.querySelectorAll('[data-x]').forEach(b=>b.onclick=()=>{AU.init();openPanel(b.dataset.x)});$('credB').onclick=()=>$('cred').classList.remove('hide');$('goalB').onclick=()=>{if(!rec.length)return;AU.init();AU.tone(600,.05,'triangle',.08);openPanel(rec[0])}}
function panel(title,body,after){const p=$('panel');p.innerHTML=`<div class="ph"><button class="ib" id="pBack">←</button><h2 class="serif">${title}</h2>${soulTxt()}</div><div class="pb">${body}</div>`;$('hub').classList.add('hide');p.classList.remove('hide');$('pBack').onclick=()=>{closeDossier();p.classList.add('hide');renderHub();$('hub').classList.remove('hide')};if(after)after(p)}
function buy(cost){if(SV.soul<cost){toast('魂玉不足');AU.tone(150,.15,'square',.08);return false}SV.soul-=cost;AU.forge();setTimeout(()=>AU.forge(),180);saveSV();return true}
const bars=(v,m,c)=>`<span class="sb"><i style="width:${Math.min(100,v/m*100)}%;background:${c}"></i></span>`;
function openPanel(id){
 if(id==='story'){const unlocked=SV.ch;panel('战 役',`<div class="diff">难度：${DIFFS.map((d,i)=>`<button class="smallbtn${SV.diff===i?' on':''}" data-d="${i}" ${i>0&&!SV.cleared[i-1]?'disabled':''}>${d.n}${i>0&&!SV.cleared[i-1]?' 🔒':''}</button>`).join('')}<small>修罗：敌人更快更硬，魂玉×1.5；无间：伤害翻倍，魂玉×2.2</small></div>
  <div class="chs">${CHAPTERS.map((C,i)=>{const lock=i+1>unlocked;return`<div class="ch${lock?' lock':''}"><div class="chn serif">${C.sub}</div><b class="serif">${C.n}</b>${C.stages.map((s,j)=>`<div class="stg">${j+1}. ${s.n} <span class="stars">${i+1<unlocked?'✓':''}</span></div>`).join('')}<button class="bigbtn s" data-c="${i}" ${lock?'disabled':''}>${lock?'🔒 未解锁':'出阵'}</button></div>`}).join('')}</div><div class="hint">唯一的失败是死亡。无伤、护住村人、限时内清剿会让魂玉奖励更多。</div>`,p=>{
  p.querySelectorAll('[data-d]').forEach(b=>b.onclick=()=>{SV.diff=+b.dataset.d;saveSV();openPanel('story')});p.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>showStory(+b.dataset.c))});return}
 if(id==='endless'||id==='rush'){startMode(id);return}
 if(id==='world'){if(window.startWorld)startWorld();return}
 if(id==='school'){panel('流 派 · 选择你的刀道',`<div class="school">${Object.keys(SCHOOL).map(k=>{const P=PATHS[k],S=SCHOOL[k],on=SV.school===k;return`<div class="item${on?' sel':''}" data-k="${k}" style="border-color:${P.color};--sc:${P.color}"><div class="sh"><span class="it" style="color:${P.color}">${icon(P.icon)}</span><b class="serif" style="color:${P.color}">${P.name}</b></div><small>${S.style}</small><div class="art">奥义「${S.art}」：${S.artD}</div><p>${S.pas}</p>${smCard(k)}<button class="smallbtn pick${on?' on':''}" data-s="${k}">${on?'✓ 已修此道':'修习此道'}</button></div>`}).join('')}</div>`,p=>{const pick=k=>{if(!SCHOOL[k])return;if(SV.school===k){AU.play('clash',.25,1.6);return}SV.school=k;saveSV();AU.play('draw',.9);openPanel('school');const c=document.querySelector(`.school .item[data-k="${k}"]`);if(c){c.classList.add('just');c.scrollIntoView&&c.scrollIntoView({block:'nearest'})}};p.querySelectorAll('.school .item').forEach(c=>c.onclick=()=>pick(c.dataset.k))});return}
 if(id==='orders'){dailyRoll();panel('军令状 · 每日三令',`<div class="achs">${SV.dt.list.map((x,i)=>{const B=BOUNTIES.find(b=>b.id===x.id);const ok=x.prog>=x.goal;return`<div class="ach${x.claimed?' done':''}">${icon('scroll-quill')}<div><b>${B.n} ${Math.min(x.prog,x.goal)}/${x.goal}</b><small>任意模式累计 · 每日刷新</small></div>${x.claimed?'<span>✓</span>':ok?`<button class="smallbtn gold" data-cl="${i}">领赏 ${x.r}</button>`:`<span>+${x.r}</span>`}</div>`}).join('')}</div><div class="hint">每局开打时还会额外抽三条「随身军令」，完成立刻得魂玉。</div>`,p=>{p.querySelectorAll('[data-cl]').forEach(b=>b.onclick=()=>{const x=SV.dt.list[+b.dataset.cl];if(x.claimed||x.prog<x.goal)return;x.claimed=1;SV.soul+=x.r;saveSV();AU.forge();toast('领取军令赏金 +'+x.r);openPanel('orders')})});return}
 if(id==='daily'){const d=dailyCfg();panel('每日试炼',`<div class="daily"><div class="big serif">今日规则：<b style="color:#fbbf24">${d.mod.n}</b></div><p>${d.mod.d}</p><p>指定武器：${icon(d.weapon.icon)} ${d.weapon.n}　忍具：${d.tools.map(t=>icon(TOOLS.find(x=>x.id===t).icon)).join(' ')}</p><p>共 10 阵，比拼战功。今日最佳：<b>${SV.daily[todayKey()]||0}</b></p><button class="bigbtn" id="dGo">开始试炼</button></div>`,p=>{$('dGo').onclick=()=>startMode('daily')});return}
 if(id==='forge'){panel('锻刀铺',`<div class="grid3">${WEAPONS.map(w=>{const own=SV.weapons[w.id]!=null,lv=SV.weapons[w.id]||0,up=Math.round(180*Math.pow(lv+1,1.6));return`<div class="item${SV.weapon===w.id?' sel':''}"><div class="it">${icon(w.icon)}</div><b class="serif">${w.n}${own?' +'+lv:''}</b><p>${w.desc}</p><div class="st">伤害${bars(w.dmg*(1+.12*lv),2.2,'#ef4444')}速度${bars(w.spd,1.7,'#22d3ee')}距离${bars(w.reach,170,'#a3e635')}削韧${bars(w.post,1.8,'#fbbf24')}</div>
   ${own?`<div class="row2"><button class="smallbtn" data-eq="${w.id}" ${SV.weapon===w.id?'disabled':''}>${SV.weapon===w.id?'装备中':'装备'}</button>${lv<5?`<button class="smallbtn gold" data-up="${w.id}" data-cost="${up}">锻造 +${lv+1}（${up}）</button>`:'<span class="max">已满级</span>'}</div>`:`<button class="smallbtn gold" data-buy="${w.id}" data-cost="${w.price}">购买 ${w.price}</button>`}</div>`}).join('')}</div>`,p=>{
  p.querySelectorAll('[data-eq]').forEach(b=>b.onclick=()=>{SV.weapon=b.dataset.eq;saveSV();openPanel('forge')});p.querySelectorAll('[data-buy]').forEach(b=>b.onclick=()=>{if(buy(+b.dataset.cost)){SV.weapons[b.dataset.buy]=0;SV.weapon=b.dataset.buy;saveSV();checkAch();openPanel('forge')}});p.querySelectorAll('[data-up]').forEach(b=>b.onclick=()=>{if(buy(+b.dataset.cost)){SV.weapons[b.dataset.up]++;saveSV();openPanel('forge')}})});return}
 if(id==='tools'){panel('忍具铺 · 最多装备 3 件',`<div class="grid4">${TOOLS.map(t=>{const own=SV.tools[t.id],eq=SV.toolsEq.includes(t.id);return`<div class="item${eq?' sel':''}"><div class="it">${icon(t.icon)}</div><b class="serif">${t.n}</b><small>消耗 ${t.cost} 灵符</small><p>${t.desc}</p>${own?`<button class="smallbtn" data-t="${t.id}">${eq?'卸下':'装备'}</button>`:`<button class="smallbtn gold" data-b="${t.id}" data-cost="${t.price}">购买 ${t.price}</button>`}</div>`}).join('')}</div>`,p=>{
  p.querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>{const id=b.dataset.t;if(SV.toolsEq.includes(id)){if(SV.toolsEq.length>1)SV.toolsEq=SV.toolsEq.filter(x=>x!==id)}else{if(SV.toolsEq.length>=3)SV.toolsEq.shift();SV.toolsEq.push(id)}saveSV();openPanel('tools')});p.querySelectorAll('[data-b]').forEach(b=>b.onclick=()=>{if(buy(+b.dataset.cost)){SV.tools[b.dataset.b]=1;if(SV.toolsEq.length<3)SV.toolsEq.push(b.dataset.b);saveSV();checkAch();openPanel('tools')}})});return}
 if(id==='charms'){panel('护符 · 最多装备 2 个',`<div class="grid4">${CHARMS.map(t=>{const own=SV.charms[t.id],eq=SV.charmEq.includes(t.id);return`<div class="item${eq?' sel':''}"><div class="it gold">${icon(t.icon)}</div><b class="serif">${t.n}</b><p>${t.desc}</p>${own?`<button class="smallbtn" data-t="${t.id}">${eq?'卸下':'装备'}</button>`:`<button class="smallbtn gold" data-b="${t.id}" data-cost="${t.price}">购买 ${t.price}</button>`}</div>`}).join('')}</div>`,p=>{
  p.querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>{const id=b.dataset.t;if(SV.charmEq.includes(id))SV.charmEq=SV.charmEq.filter(x=>x!==id);else{if(SV.charmEq.length>=2)SV.charmEq.shift();SV.charmEq.push(id)}saveSV();openPanel('charms')});p.querySelectorAll('[data-b]').forEach(b=>b.onclick=()=>{if(buy(+b.dataset.cost)){SV.charms[b.dataset.b]=1;if(SV.charmEq.length<2)SV.charmEq.push(b.dataset.b);saveSV();openPanel('charms')}})});return}
 if(id==='perm'){panel('修 行',`<div class="grid4">${PERMS.map(t=>{const lv=SV.perm[t.id]||0,cost=t.cost[lv];return`<div class="item"><div class="it cyan">${icon(t.icon)}</div><b class="serif">${t.n}</b><div class="pips">${Array.from({length:t.max},(_,i)=>`<i class="${i<lv?'on':''}"></i>`).join('')}</div><p>${t.desc}（每级）</p>${lv<t.max?`<button class="smallbtn gold" data-p="${t.id}" data-cost="${cost}">修行 ${cost}</button>`:'<span class="max">已圆满</span>'}</div>`}).join('')}</div>`,p=>{
  p.querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>{if(buy(+b.dataset.cost)){SV.perm[b.dataset.p]=(SV.perm[b.dataset.p]||0)+1;saveSV();openPanel('perm')}})});return}
 if(id==='codex'){const prev=(v,fr,sc)=>{const f=F[fr];const cv=frameCv(fr,v);return`<img src="${cv.toDataURL()}" style="height:${56*Math.min(1.3,sc)}px">`};
  const list=Object.entries(ETYPES).map(([k,e])=>({k,n:e.n,tip:e.tip,v:e.v,sc:e.sc,c:SV.codex[k]})).concat(Object.entries(BOSSES).map(([k,b])=>({k:'B_'+k,n:b.n,tip:b.tip,v:b.v,sc:1.2,c:SV.codex['B_'+k],boss:1})));
  const nmc=WORLD.named.map(nm=>{const T=ETYPES[nm.type]||{},K=NAMEDK[nm.id]||{},done=SV.world&&SV.world.named&&SV.world.named[nm.id],reg=WORLD.regions[nm.r];return namedMet(nm.id)?`<div class="item boss nmd" data-nk="${nm.id}" role="button">${prev(T.v,'_1',(T.sc||1)*1.1)}<b class="serif">${nm.n}</b><small>大世界名将 · ${done?'已讨伐':'未讨伐'}</small><p>${K.tip||''}</p><span class="dgo">首领卷 · 招式拆解 ›</span></div>`:`<div class="item lock"><div class="it">?</div><b>？？？</b><p>名将 · 出没于${reg?reg.n:'大世界'}</p></div>`}).join('');
  panel('图 鉴',`<div class="grid4">${list.map(e=>e.c?`<div class="item${e.boss?' boss':''}"${e.boss?` data-bk="${e.k.slice(2)}" role="button"`:''}>${prev(e.v,e.boss?'_24':'_1',e.sc)}<b class="serif">${e.n}</b><small>击杀 ${e.c.k}</small><p>${e.tip}</p>${e.boss?'<span class="dgo">首领卷 · 招式拆解 ›</span>':''}</div>`:`<div class="item lock"><div class="it">?</div><b>？？？</b><p>尚未遭遇</p></div>`).join('')}</div><div class="nmh serif">大世界 · 名将</div><div class="grid4">${nmc}</div>`,p=>{p.querySelectorAll('[data-bk]').forEach(b=>b.onclick=()=>showDossier(b.dataset.bk,0));p.querySelectorAll('[data-nk]').forEach(b=>b.onclick=()=>showDossier('N_'+b.dataset.nk,0))});return}
 if(id==='ach'){checkAch();const one=a=>{let pr='';if(a.p&&!SV.ach[a.id]){try{const[c,m]=a.p(SV.stats,SV);pr=`<i>${Math.min(c,m)}/${m}</i>`}catch(e){}}return`<div class="ach${SV.ach[a.id]?' done':''}">${icon(SV.ach[a.id]?'trophy':'achievement')}<div><b>${a.n}</b><small>${a.d}${pr}</small></div><span>${SV.ach[a.id]?'✓':'+'+a.r}</span></div>`};
  const grp=(g,t)=>{const L=ACH.filter(a=>(a.g||'')===g);return`<div class="achg">${t}<em>${L.filter(a=>SV.ach[a.id]).length}/${L.length}</em></div>`+L.map(one).join('')};
  panel('成 就',`<div class="achs">${grp('','刀道 · 战绩')}${grp('w','六境 · 大世界')}</div>`);return}
 if(id==='set'){const T=(k,n,opts)=>`<div class="setrow"><span>${n}</span>${opts.map((o,i)=>`<button class="smallbtn${(SV.set[k]??(k==='vol'?2:1))===i?' on':''}" data-k="${k}" data-v="${i}">${o}</button>`).join('')}</div>`;
  panel('设 置',T('snd','声音',['关','开'])+T('vol','音量',['轻','中','响'])+T('amb','环境音',['关','开'])+T('vib','震动',['关','开'])+T('fx','特效粒子',['精简','华丽'])+T('nums','伤害数字',['隐藏','显示'])+T('btn','按键大小',['小','中','大'])+T('fps','帧率',['省电 30','流畅 60'])+`<div class="setrow"><small>高刷屏自动限 60 帧；暂停、菜单和对话时自动降帧，更省电不发烫。</small></div>`+`<div class="setrow"><span>键盘操作（电脑）</span><small>A/D 移动 · W 跳 · J 斩 · K 弹刀 · L 闪 · I 奥义 · U 忍具 · O 切换 · H 药</small></div><div class="setrow"><span>存档</span><button class="smallbtn" id="wipe">清空存档</button></div>`,p=>{
   p.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{SV.set[b.dataset.k]=+b.dataset.v;saveSV();if(b.dataset.k==='btn'&&window.layoutCtl)layoutCtl();AU.init();AU.setVol();openPanel('set')});$('wipe').onclick=()=>{if(confirm('确定清空全部存档？')){localStorage.removeItem('sb2_save');location.reload()}}});return}
 if(id==='inst'){$('inst').classList.remove('hide');return}}
function dailyRoll(){const d=todayKey();if(!SV.dt||SV.dt.d!==d){const r=seeded(d*7+3);const pool=BOUNTIES.slice().sort(()=>r()-.5).slice(0,3);SV.dt={d,list:pool.map(b=>({id:b.id,goal:b.g[2]*2,prog:0,r:b.r*3,claimed:0}))};saveSV()}}
function dailyAdd(rc){dailyRoll();for(const x of SV.dt.list){const B=BOUNTIES.find(b=>b.id===x.id);if(!B)continue;x.prog+=B.k==='maxc'?0:(rc[B.k]||0);if(B.k==='maxc')x.prog=Math.max(x.prog,rc.maxc||0)}}
function hubRec(){const WS=SV.world;if(!SV.school)return['school'];if(SV.ch<=1&&!(WS&&WS.started))return['story'];if(WS&&WS.started&&!(WS.bossDone&&Object.keys(WS.bossDone).length>=6))return['world'];if(SV.ch<=CHAPTERS.length)return['story'];return[]}
function hubGoal(){const WS=SV.world;if(!SV.school)return'当前目标：先去「<b>流派</b>」选一条刀道，开局就有专属奥义。';if(SV.ch<=1&&!(WS&&WS.started))return'当前目标：「<b>战役</b>」第一章 · 残火，或进入「<b>大世界</b>」自由闯荡。';
 if(WS&&WS.started&&window.worldGoalText)return'大世界：'+worldGoalText();if(SV.ch<=CHAPTERS.length)return`当前目标：战役第 <b>${SV.ch}</b> 章 · ${CHAPTERS[Math.min(SV.ch,CHAPTERS.length)-1].n}`;return'当前目标：挑战更高难度，或在大世界讨伐全部首领。'}
function showStory(ci){startMode('story',{ch:ci})}
function startMode(mode,opt={}){AU.init();hideAll();if(mode==='daily'){const d=dailyCfg();opt={weapon:d.weapon.id,tools:d.tools,mod:d.mod.id}}$('hud').classList.remove('hide');$('ctl').classList.remove('hide');G.startRun(mode,opt);if(window.layoutCtl)layoutCtl();G.hud()}
function smLine(stage){const k=G.school;if(!k||!PATHS[k])return'';const tot=G.smRun||0,n=stage?tot-(G.smShown||0):tot;G.smShown=tot;if(!(n>0))return'';const r=smRank(k),v=smXP(k),nx=SMR[r+1],c=PATHS[k].color,r0=stage?(G.smRS??G.smR0??0):(G.smR0||0);if(stage)G.smRS=r;
 return `<div class="smg" style="--sc:${c}"><b>${PATHS[k].name}</b> 修为 +${n} · ${SMR[r].n} ${nx?v+'/'+nx.x:'已臻化境'}${r>r0?` · <em>新境「${SMR[r].n}」：${smGift(k,r)}（下一局起）</em>`:''}</div>`}
function smCard(k){const r=smRank(k),v=smXP(k),nx=SMR[r+1],c=PATHS[k].color,pc=nx?Math.round((v-SMR[r].x)/(nx.x-SMR[r].x)*100):100;
 return `<div class="sm"><div class="smh"><span>修为 · <b>${SMR[r].n}</b></span><em>${nx?v+'/'+nx.x:'圆满'}</em></div><i class="smb"><b style="width:${pc}%;background:${c}"></b></i><p class="smn">${nx?'下一境「'+nx.n+'」'+smGift(k,r+1):'宗师 · 集齐三卷即觉醒'}</p></div>`}
/* v49 死因卡：死亡结算写明是谁、哪一招打出的致命一击，并给出一句对应的破法 */
const DC_HOW={NORMAL:'刀击',THRUST:'突刺「危」',SWEEP:'下段横扫「危」',GRAB:'擒拿',GUN:'铁炮弹',BOOM:'爆炸',FIRE:'地火',bullet:'铁炮弹',arrow:'冷箭',shuri:'手里剑',ewave:'刀气',shock:'震地波',charge:'冲锋'};
const DC_TIP={NORMAL:'刀光一闪的瞬间按「弹刀」：弹开后对方架势上升，架势崩坏就能处决。',THRUST:'突刺挡不住：在刺来的一瞬按「弹刀」触发见切，或按「闪」躲开。',SWEEP:'下段贴地而来，看到「危」立刻「跳」起。',GRAB:'擒拿无法弹刀，看到抓取动作就按「闪」。',GUN:'铁炮瞄准时有红线，子弹弹不开：红线将满时「闪」或「跳」。',BOOM:'爆弹忍点燃前先斩杀它，来不及就「闪」出爆炸范围。',FIRE:'地面冒出火光就立刻离开。',
 bullet:'铁炮瞄准时有红线，子弹弹不开：红线将满时「闪」或「跳」。',arrow:'冷箭可以用「弹刀」挡下；贴近后弓足轻很脆。',shuri:'手里剑能用「弹刀」反弹回去。',ewave:'刀气可以用「弹刀」挡开，或「闪」穿过去。',shock:'震地波沿地面推进，「跳」起越过。',charge:'冲锋来不及挡，直接「跳」过去。'};
function deathCard(){const h=G&&G.lastHit;if(!h)return'';const k=DC_HOW[h.pk]?h.pk:h.type,how=DC_HOW[k]||'一击',tip=DC_TIP[k]||'';
 const who=h.name&&h.type!=='FIRE'?h.name:'';
 return `<div class="dcause"><div class="dk">致命一击 · <b>${who?who+'的':''}${how}</b></div>${tip?`<div class="dt">破法：${tip}</div>`:''}</div>`}
function showResult(r,next){const o=$('over');hideAll();$('hud').classList.add('hide');$('ctl').classList.add('hide');
 const icons=[...(G.skills||[])].map(id=>{const s=SKILLS.find(x=>x.id==id);return s?`<span style="color:${PATHS[s.path].color}">${icon(s.icon)}</span>`:''}).join('');
 if(r.stage){o.innerHTML=`<h2 class="serif" style="color:#fbbf24;text-shadow:0 0 24px #f59e0b">${r.title}</h2><div class="sub2 serif">${r.sub}</div><div class="conds"><span class="on">✓ 通关</span>${r.took?'<span class="on">✓ 无伤 +30%</span>':''}${r.saved?'<span class="on">✓ 护住村人 +25%</span>':''}${r.fast?'<span class="on">✓ 限时达成 +25%</span>':''}<span class="on">最高 ${r.combo} 连斩</span></div><div class="gain">${icon('gems')} +${r.bonus} 魂玉（结算时发放）</div>${smLine(1)}<div id="buildIcons">${icons}</div><div class="row2"><button class="bigbtn" id="rNext">${r.last?'领取奖励':'下一关'}</button></div>`}
 else{o.innerHTML=`<h2 class="serif" style="color:${r.win?'#fbbf24':'#e11d48'};text-shadow:0 0 24px ${r.win?'#f59e0b':'#e11d48'}">${r.title}</h2><div class="sub2 serif">${r.sub}</div><div class="st"><div>战功<b>${r.score}</b></div><div>完美弹刀<b>${r.parries}</b></div><div>见切/踏头<b>${r.counters}</b></div><div>${G.mode==='story'?'关卡':G.mode==='rush'?'首领':'阵数'}<b>${G.mode==='story'?(G.ci+1)+'-'+(G.si+1):G.mode==='rush'?G.rushI+'/5':G.wave}</b></div></div><div class="gain">${icon('gems')} 获得 ${r.earned} 魂玉${r.win?'':'（失败保留 60%）'}</div>${smLine(0)}<div id="buildIcons">${icons}</div>${!r.win&&r.sub==='刀 折 魂 散'?deathCard():''}<div class="row2 orow">${!r.win&&['story','endless','rush','daily'].includes(G.mode)?`<button class="bigbtn" id="rRetry">${G.mode==='story'?'重来本章':'再来一局'}</button>`:''}<button class="bigbtn${!r.win&&['story','endless','rush','daily'].includes(G.mode)?' ghost':''}" id="rNext">返回大厅</button></div>`}
 o.classList.remove('hide');$('rNext').onclick=()=>{o.classList.add('hide');if(r.stage){$('hud').classList.remove('hide');$('ctl').classList.remove('hide')}next()};if($('rRetry'))$('rRetry').onclick=()=>{o.classList.add('hide');const m=G.mode;if(m==='story'){const ci=G.ci;startMode('story',{ch:ci})}else startMode(m)}}
async function boot(){IMG.atlas=await loadImg(ASSETS.atlas);for(const k in ASSETS.bg)IMG[k]=await loadImg(ASSETS.bg[k]);
 try{await document.fonts.load('900 20px SBSerif')}catch(e){}
 G=new Game();window.G=G;bindControls();
 $('resume').onclick=()=>G.resume();$('quit').onclick=()=>{closeDossier();if(G.mode==='drill'){drillLeave();return}if(G.mode==='world'){G.state='PLAY';worldLeave();return}$('pause').classList.add('hide');G.state='PLAY';G.loseWhy='撤退';G.state='WAIT';G.runEnd(false)};$('pauseB').onclick=()=>G.pause();
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&G.state==='PLAY')G.pause();saveSV()});document.addEventListener('gesturestart',e=>e.preventDefault());
 $('loading').classList.add('hide');checkAch();toHub();if(!SV.seen.intro){SV.seen.intro=1;saveSV()}
 let last=performance.now();window.FPSN=0;const fpsCap=()=>{const st=G.state;if(st==='PLAY'||st==='WAIT')return (SV.set.fps??1)?60:30;if(st==='PAUSE'||st==='OVER')return 15;return 30};const loop=now=>{requestAnimationFrame(loop);if(now-last<1000/fpsCap()-3.5)return;const dt=(now-last)/1000;last=now;FPSN++;try{G.update(dt);G.render()}catch(err){console.error(err)}};requestAnimationFrame(loop);
 if('serviceWorker' in navigator&&location.protocol.startsWith('http'))navigator.serviceWorker.register('sw.js').catch(()=>{})}
boot();

/* ============ 对话（点击推进）============ */
function portrait(cv,who){const c=cv.getContext('2d');const W=cv.width,H=cv.height;c.clearRect(0,0,W,H);if(who==='nar')return;
 const t=performance.now()/1000,S=H/68;c.save();
 const map={p:['_1','base'],sayo:['_1','villager~'],elder:['_1','villager~'],soldier:['_27','spear'],father:['_1','#a5b4fc'],smith:['_1','n_smith~'],merchant:['_1','villager~'],hermit:['_1','monk~'],fox:['_1','#fdba74'],jubei:['_1','n_jubei'],mumei:['_1','n_mumei'],okiku:['_1','n_okiku~'],take:['_1','n_take'],kane:['_1','monk~'],teppo:['_1','n_teppo~'],gon:['_1','n_gon~'],shoan:['_1','n_shoan']};
 if(BOSSES[who]){const B=BOSSES[who];drawFrame(c,'_1',B.v,W*.5,H*1.55,1,S);drawBossDeco(c,{x:W*.5,y:H*1.55,sc:S,face:1,bk:who,t,p2:false})}
 else{const[fr,v]=map[who]||map.p;if(typeof npcProp==='function'&&fr==='_1')npcProp(c,who,W*.5,H*1.55,1,S,t);drawFrame(c,fr,v,W*.5,H*1.55,1,S,who==='father'?.75:1);
  if(who==='sayo'){const s=S,hx=W*.5,hy=H*1.55-92*s;c.fillStyle='#e11d48';c.beginPath();c.ellipse(hx-6*s,hy-8*s,5*s,3*s,.6,0,7);c.ellipse(hx-12*s,hy-6*s,5*s,3*s,-.6,0,7);c.fill()}}
 c.restore()}
let TALK=null;
function talk(lines,done){const el=$('talk');$('hud').classList.add('hide');el.classList.remove('hide','choice');let i=0,typing=null,full='';const nm=$('tName'),tx=$('tText'),pc=$('tPort');
 const show=()=>{const[who,text]=lines[i];const C=CAST[who]||CAST.nar;nm.textContent=C.n;nm.style.color=C.c;nm.style.display=C.n?'':'none';el.classList.toggle('nar',who==='nar');pc.style.display=who==='nar'?'none':'';el.dataset.side=who==='p'?'l':'r';portrait(pc,who);
  full=text;tx.textContent='';let k=0;clearInterval(typing);typing=setInterval(()=>{k++;tx.textContent=full.slice(0,k);if(k%2===0)AU.tone(rand(520,640),.03,'triangle',.025);if(k>=full.length){clearInterval(typing);typing=null}},28)};
 const next=()=>{if(typing){clearInterval(typing);typing=null;tx.textContent=full;return}i++;if(i>=lines.length){finish();return}show()};
 const finish=()=>{clearInterval(typing);el.classList.add('hide');el.onpointerdown=null;$('tSkip').onpointerdown=null;TALK=null;if(G&&G.state!=='TITLE')$('hud').classList.remove('hide');done&&done()};
 el.onpointerdown=e=>{e.preventDefault();AU.init();next()};$('tSkip').onpointerdown=e=>{e.preventDefault();e.stopPropagation();finish()};TALK={next,finish};show()}
function talkChoice(q,opts,cb){const el=$('talk');el.classList.remove('hide','nar');el.classList.add('choice');$('tName').style.display='none';$('tPort').style.display='none';$('tText').innerHTML=`<div class="tq serif">${q}</div>`+opts.map(([t,v,c])=>`<button class="bigbtn tch${c?' '+c:''}" data-v="${v}">${t}</button>`).join('');
 el.onpointerdown=null;el.querySelectorAll('.tch').forEach(b=>b.onpointerdown=e=>{e.stopPropagation();el.classList.remove('choice');AU.play('draw',.8);cb(b.dataset.v)})}
function bossP2Talk(bk){const L={enki:'业火，烧尽一切！',oboro:'……我不会再手下留情。',hyoga:'吼——！！',genmei:'血月啊，赐我不死！',saint:'很好。那老夫也拿出真本事。'};if(L[bk]&&G)G.text(G.boss?G.boss.x:G.W/2,GY-180,L[bk],(CAST[bk]||{}).c||'#fff',2.2)}
/* ===== 首领卷：每一招拆成应对节拍（弹/见切/跳/闪/离/回/绕/斩），图鉴里点首领、首领战暂停时都能看 ===== */
const DOSS_ACT={fire:['离','av'],ice:['离','av'],bolt:['离','av'],tele:['回','tl'],fan:['弹','pa'],wave:['弹','pa'],clones:['斩','sl'],bombers:['斩','sl'],breath:['绕','av']};
function dossStep(s){if(s.k==='ACT')return DOSS_ACT[s.act]||['避','av'];if(s.k==='SWEEP')return['跳','jp'];if(s.k==='THRUST')return['见切','mk'];if(s.k==='GRAB')return['闪','dg'];
 return['弹','pa'+(s.flash?' q':'')+(s.dmg>1||s.act==='shock'?' h':'')]}
// v71 终之型：一行横跨两栏（最后一命的「终式」），可演武
function dossFin(bk,F,cur,lastT){const m=bk+'_fin';return`<div class="dcol dfin${cur?' cur':''}"><div class="dm" data-mv="${m}" aria-label="${F.n}：${F.h}"><span class="dfl">终之型${cur?'<i>当前</i>':''}<small>${lastT}</small></span><b>${F.n}</b><span class="dc">${(MOVES[m]||[]).map(s=>{const[t,c]=dossStep(s);return`<i class="${c}">${t}</i>`}).join('<u>›</u>')}</span><small class="dfz">不中招 → 破式</small><span class="dgo2">演武</span></div></div>`}
function dossCol(bk,set,other,cur,title,names){names=names||MN[bk];const B=BOSSES[bk],ks=Object.keys(set).sort((a,b)=>set[b]-set[a]),top=set[ks[0]];
 return`<div class="dcol${cur?' cur':''}"><div class="dch">${title}${cur?'<i>当前</i>':''}</div>${ks.map(m=>{const seq=MOVES[m]||[];const tags=(other&&!(m in other)?'<em class="nw">新</em>':'')+(set[m]>=top&&set[m]>=2?'<em>常用</em>':'');
  return`<div class="dm${other&&m in other?' dup':''}" data-mv="${m}"><b>${(names&&names[m])||m}</b>${tags}<span class="dc">${seq.map(s=>{const[t,c]=dossStep(s);return`<i class="${c}">${t}</i>`}).join('<u>›</u>')}</span><span class="dgo2">演武</span></div>`}).join('')}${other&&ks.some(m=>m in other)?`<div class="dsame">其余 ${ks.filter(m=>m in other).length} 招与一之型相同，在左栏选</div>`:''}</div>`}
function namedDossHTML(id){const nm=WORLD.named.find(o=>o.id===id),K=NAMEDK[id];if(!nm||!K)return'';const T=ETYPES[nm.type]||{},w=SV.world||{},done=w.named&&w.named[id];let img='';try{img=`<img src="${frameCv('_1',T.v).toDataURL()}">`}catch(e){}
 const names=Object.assign({},NMG,K.mn),sig={},rest={};for(const m in K.mv)(m in K.mn?sig:rest)[m]=K.mv[m];const reg=WORLD.regions[nm.r];
 return`<div class="dbox nm" role="dialog"><div class="dhd">${img}<div class="dti"><b class="serif">${nm.n}</b><small>大世界名将 · ${reg?reg.n:''} · ${done?'已讨伐':'未讨伐'}</small></div><button class="ib dx" id="dossX" aria-label="关闭">✕</button></div>
 <div class="dlg"><span><i class="pa">弹</i>弹刀</span><span><i class="pa q">弹</i>刀光极快</span><span><i class="pa h">弹</i>重击·伤架势</span><span><i class="mk">见切</i>突刺</span><span><i class="jp">跳</i>下段</span><span><i class="dg">闪</i>擒拿</span><span><i class="av">离</i>离开/绕背</span><span><i class="tl">回</i>回身</span><span><i class="sl">斩</i>先斩</span></div>
 <div class="dcols">${dossCol(id,sig,null,false,'看家招',names)}${dossCol(id,rest,null,false,'寻常招',names)}</div>
 <p class="dtip">${K.tip}<br><span>名将不会复活；讨伐后得玄铁与魂玉。看家招出手时头上会写出招名。</span></p></div>`}
function dossierHTML(bk,cur){if(String(bk).startsWith('N_'))return namedDossHTML(bk.slice(2));const B=BOSSES[bk];if(!B)return'';const c=SV.codex&&SV.codex['B_'+bk],w=SV.world||{},bt=w.remBest&&w.remBest[bk];let img='';try{img=`<img src="${frameCv('_24',B.v).toDataURL()}">`}catch(e){}
 const FZ=typeof FINALE!=='undefined'&&FINALE[bk]&&MOVES[bk+'_fin']?FINALE[bk]:null,lastT=bk==='saint'?'最后两命':'最后一命';const rec=[c?`击杀 ${c.k}`:'',c&&c.fz?`破式 ${c.fz}`:'',w.bossDone&&w.bossDone[bk]?'大世界已讨伐':'',bt?`血月再战最佳 ${bt}s`:''].filter(Boolean).join(' · ');
 return`<div class="dbox" role="dialog"><div class="dhd">${img}<div class="dti"><b class="serif">${B.n}</b><small>${rec||'首领卷'}</small></div>${drillOK()?'<button class="ib dd" id="dossDrill">演 武</button>':''}<button class="ib dx" id="dossX" aria-label="关闭">✕</button></div>
 <p class="dpk">选一招演武：首领只出这一招 · 打不倒、也伤不死 · 暂停可换招或返回</p>
 <div class="dlg"><span><i class="pa">弹</i>弹刀</span><span><i class="pa q">弹</i>刀光极快</span><span><i class="pa h">弹</i>重击·伤架势</span><span><i class="mk">见切</i>突刺</span><span><i class="jp">跳</i>下段</span><span><i class="dg">闪</i>擒拿</span><span><i class="av">离</i>离开/绕背</span><span><i class="tl">回</i>回身</span><span><i class="sl">斩</i>先斩</span></div>
 <div class="dcols">${dossCol(bk,B.moves,null,cur===1,'一之型')}${dossCol(bk,B.p2||{},B.moves,cur===2,'二之型')}${FZ?dossFin(bk,FZ,cur===3,lastT):''}</div>
 <p class="dtip">${B.tip}${FZ?'':'<br>'}${FZ?'':'<span>最后一命：二之型招式首尾相接，连成「修罗连环」。</span>'}</p></div>`}
function showDossier(bk,cur){closeDossier();const d=document.createElement('div');d.id='doss';d.className='doss';d.innerHTML=dossierHTML(bk,cur);document.body.appendChild(d);
 d.addEventListener('click',ev=>{if(ev.target===d)closeDossier()});$('dossX').onclick=closeDossier;
 const db=$('dossDrill');if(db&&!String(bk).startsWith('N_')){db.onclick=()=>{const on=d.classList.toggle('pick');db.textContent=on?'取 消':'演 武';db.classList.toggle('on',on);try{AU.tone(on?620:480,.06,'sine',.03,on?740:400)}catch(e){}};
  d.querySelectorAll('.dm[data-mv]').forEach(r=>{r.setAttribute('role','button');if(G.mode==='drill'&&G.opt&&G.opt.bk===bk&&G.opt.mv===r.dataset.mv)r.classList.add('now');r.onclick=()=>{if(d.classList.contains('pick'))startDrill(bk,r.dataset.mv)}})}try{AU.tone(520,.08,'sine',.03,660)}catch(e){}}
function closeDossier(){const d=$('doss');if(d)d.remove()}

/* ---------- 首领卷 · 演武：只练一招 ---------- */
function drillMvName(bk,mv){return(MN[bk]&&MN[bk][mv])||mv||''}
function drillOK(){return!G.mode||G.mode==='drill'}
function drillRestore(){if(G.drSV){try{const o=JSON.parse(G.drSV);SV.stats=o.stats;SV.codex=o.codex}catch(e){}G.drSV=null}}
function startDrill(bk,mv){if(!BOSSES[bk]||!MOVES[mv])return;closeDossier();if(G.mode==='drill'){drillRestore();$('pause').classList.add('hide')}G.state='PLAY';startMode('drill',{bk,mv})}
function drillLeave(){const bk=G.opt&&G.opt.bk;drillRestore();G.dr=null;$('pause').classList.add('hide');G.state='PLAY';toHub();openPanel('codex');if(bk)showDossier(bk,0)}

/* v76 暂停快捷设置：手机上想调小声音、关震动、换省电帧率或按键大小，不用退出到标题。
   声音合成一组（关/轻/中/响 = snd 0 或 snd 1 + vol 0..2），与设置面板同一份 SV.set。 */
function pauseSetUI(){const el=$('pauseSet');if(!el)return;const S=SV.set,cur={snd:S.snd?(S.vol??2)+1:0,vib:S.vib??1,fps:S.fps??1,btn:S.btn??1};
 const grp=(n,k,opts)=>`<div class="pg"><span>${n}</span>${opts.map((o,i)=>`<button type="button" data-pk="${k}" data-v="${i}" class="${i===cur[k]?'on':''}" aria-pressed="${i===cur[k]}">${o}</button>`).join('')}</div>`;
 el.innerHTML=grp('声音','snd',['关','轻','中','响'])+grp('震动','vib',['关','开'])+grp('帧率','fps',['省电','流畅'])+grp('按键','btn',['小','中','大']);
 el.querySelectorAll('button').forEach(b=>b.onclick=e=>{e.stopPropagation();const k=b.dataset.pk,v=+b.dataset.v;if(k==='snd'){S.snd=v?1:0;if(v)S.vol=v-1}else S[k]=v;saveSV();AU.init();AU.setVol();
  if(k==='snd'&&v)AU.tone(587,.14,'sine',.16);if(k==='vib'&&v)vib(18);if(k==='btn'&&window.layoutCtl)layoutCtl();pauseSetUI()})}
