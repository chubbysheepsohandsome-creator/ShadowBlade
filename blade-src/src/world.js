/* ================= 大世界模式 · 苇名六境 ================= */
const RW=3200;
const WORLD={L:0,R:RW*6,
 regions:[
  {n:'苇名渔村',sc:5,pool:['RONIN','SHINOBI'],wave:1},
  {n:'竹林小径',sc:1,pool:['SHINOBI','ARCHER','RONIN','SPEAR'],wave:3},
  {n:'废寺山门',sc:2,pool:['MONK','SPEAR','SHINOBI','ARCHER'],wave:6},
  {n:'赤鬼之门',sc:4,pool:['ONI','BOMBER','GUNNER','RONIN','MONK'],wave:9},
  {n:'雪岭关隘',sc:3,pool:['SHIELD','GUNNER','SPEAR','ONI'],wave:12},
  {n:'白芒原·天守',sc:9,pool:['ONI','MONK','SHIELD','GUNNER','SHINOBI'],wave:15}],
 shrines:[{id:0,x:260,n:'渔村地藏'},{id:1,x:3500,n:'竹林地藏'},{id:2,x:6700,n:'山门地藏'},{id:3,x:9900,n:'鬼门地藏'},{id:4,x:13100,n:'雪岭地藏'},{id:5,x:16300,n:'天守地藏'}],
 houses:[620,820,1340,1560,1760],
 npcs:[{id:'elder',x:950,n:'村长'},{id:'smith',x:1180,n:'铁匠·源五郎'},{id:'merchant',x:1450,n:'行商·阿竹'},{id:'sayo',x:1650,n:'小夜'},{id:'hermit',x:7150,n:'隐僧·空也'},{id:'fox',x:5050,n:'妖狐祠'},{id:'board',x:1300,n:'悬赏告示'},{id:'jubei',x:13330,n:'逃兵·十藏'},{id:'mumei',x:16450,n:'剑冢守·无名'},{id:'okiku',x:9760,n:'灯守·阿菊'},{id:'take',x:3800,n:'竹取翁·伊作'},{id:'kane',x:6830,n:'小沙弥·了然'}],
 lamps:[{id:'l1',x:10330,n:'鬼门石灯笼·一'},{id:'l2',x:11050,n:'鬼门石灯笼·二'},{id:'l3',x:12100,n:'鬼门石灯笼·三'}],
 steles:[{id:'t0',x:430,n:'残碑·渔村'},{id:'t1',x:5320,n:'残碑·竹林'},{id:'t2',x:7550,n:'残碑·山门'},{id:'t3',x:10850,n:'残碑·鬼门'},{id:'t4',x:14100,n:'残碑·雪岭'},{id:'t5',x:16850,n:'残碑·白芒原'}],
 camps:[{id:'c0',x:2500,n:'野武士营地',types:['RONIN','RONIN','SHINOBI','RONIN','SPEAR'],r:0},{id:'c1',x:4450,n:'忍者伏兵',types:['SHINOBI','SHINOBI','ARCHER','ARCHER'],r:1},{id:'c2',x:7950,n:'僧兵寺',types:['MONK','MONK','SPEAR','SHINOBI','ARCHER'],r:2},
  {id:'c3',x:10600,n:'赤备前哨',types:['ONI','RONIN','BOMBER','GUNNER'],r:3},{id:'c4',x:11400,n:'炮台',types:['GUNNER','GUNNER','SHIELD','BOMBER'],r:3},{id:'c5',x:13850,n:'雪岭关所',types:['SHIELD','SHIELD','GUNNER','SPEAR','ONI'],r:4},{id:'c6',x:17150,n:'天守近卫',types:['ONI','MONK','SHIELD','GUNNER','SHINOBI','SPEAR'],r:5}],
 lairs:[{bk:'oboro',x:6000,r:1},{bk:'genmei',x:9150,r:2},{bk:'enki',x:12350,r:3},{bk:'hyoga',x:15550,r:4},{bk:'saint',x:18650,r:5}],
 gates:[{x:3200,need:'c0'},{x:6400,need:'oboro'},{x:9600,need:'genmei'},{x:12800,need:'enki'},{x:16000,need:'hyoga'}],
 items:[{id:'ch1',k:'charm',x:2050},{id:'ch2',k:'charm',x:3900},{id:'ch3',k:'charm',x:5600},
  {id:'b1',k:'bead',x:8400},{id:'b2',k:'bead',x:10200},{id:'b3',k:'bead',x:11900},{id:'b4',k:'bead',x:13500},{id:'b5',k:'bead',x:15050},
  {id:'g1',k:'cache',x:4750},{id:'g2',k:'cache',x:8800},{id:'g3',k:'cache',x:11150},{id:'g4',k:'cache',x:14350},{id:'g5',k:'cache',x:17600},{id:'g6',k:'cache',x:18100},{id:'fl',k:'flute',x:14740}],
 named:[{id:'onimaru',x:4250,n:'浪人头目·鬼丸',type:'ONI',r:1},{id:'kongo',x:8550,n:'破戒力士·金刚',type:'MONK',r:2},{id:'shuten',x:11850,n:'赤鬼·酒吞',type:'ONI',r:3},{id:'shirayuki',x:14650,n:'雪女·白雪',type:'SHINOBI',r:4},{id:'kurogane',x:17850,n:'黑铁武者',type:'SHIELD',r:5}]};
// 名将绝技：五名名将各有独门招式（出招时显示招名），初遇时提示破解方法
Object.assign(MOVES,{nm_rush:[{k:'SWEEP',wd:1.05,act:'charge'},{k:'NORMAL',wd:.5}],nm_quake:[{k:'NORMAL',wd:1.2,dmg:2,post:2,act:'shock'},{k:'GRAB',wd:.75}],
 nm_flame:[{k:'NORMAL'},{k:'ACT',wd:.8,act:'breath'},{k:'THRUST',wd:.6}],nm_blink:[{k:'ACT',wd:.3,act:'tele'},{k:'NORMAL',wd:.42},{k:'ACT',wd:.3,act:'tele'},{k:'SWEEP',wd:.55}],
 nm_wall:[{k:'NORMAL',post:1.6},{k:'NORMAL',wd:.45,post:1.6},{k:'THRUST',wd:.65}]});
const NAMEDK={
 onimaru:{mv:{combo2:2,sweep:1,nm_rush:1.3,slam:.8},mn:{nm_rush:'野太刀·突进',slam:'碎地斩'},tip:'突进与横扫是下段「危」，看到就跳'},
 kongo:{mv:{combo3:2,thrust:1,nm_quake:1.2,grab:.6},mn:{nm_quake:'金刚震·擒',grab:'金刚擒',thrust:'金刚杵'},tip:'震地之后必接投技，冲刺闪开；突刺可看破'},
 shuten:{mv:{combo2:1.5,sweep:1,nm_flame:1.3,firepillars:.8},mn:{nm_flame:'酒吞吐焰',firepillars:'赤火柱'},tip:'吐焰前先挥一刀，弹开后立刻拉开距离'},
 shirayuki:{melee:1,mv:{combo2:1.4,nm_blink:1.4,icespikes:.9,shurifan:.7},mn:{nm_blink:'雪隐·回身斩',icespikes:'冰华',shurifan:'雪华三连'},tip:'消失后会从背后现身，收尾一击是下段'},
 kurogane:{mv:{bash:1.4,nm_wall:1.3,slam:.8,thrust:.6},mn:{nm_wall:'铁壁三连',slam:'铁山崩',thrust:'破甲突'},tip:'每刀都重削架势，稳住弹刀；突刺用看破'}};
// v32 名将卷: names for the named elites' ordinary moves (their signature moves are in NAMEDK.mn)
const NMG={combo2:'二连斩',combo3:'三连斩',combo4:'四连斩',sweep:'横扫',slam:'碎地斩',thrust:'突刺',grab:'擒拿',bash:'盾击',firepillars:'赤火柱',icespikes:'冰华',shurifan:'雪华三连'};
function namedMet(id){const w=SV.world||{};return!!((w.nmet&&w.nmet[id])||(w.named&&w.named[id]))}
// 剑冢问刀：无名按玩家的流派换招，专考那一流的看家本领；赢了传授本流派下一式
Object.assign(MOVES,{mu_tsubame:[{k:'NORMAL',wd:.8},{k:'NORMAL',wd:.34},{k:'NORMAL',wd:.34},{k:'NORMAL',wd:.5,post:1.5}],mu_ken:[{k:'NORMAL'},{k:'THRUST',wd:.45}],
 mu_kasumi:[{k:'SWEEP',wd:.9},{k:'SWEEP',wd:.5}],mu_iai:[{k:'NORMAL',wd:1.1,flash:1,dmg:2,post:1.6}]});
const DUELK={PARRY:{mv:{combo3:1.2,mu_tsubame:1.6,iai:.8,mu_iai:.7},say:'铁壁流……只会挡的刀，挡得住我的燕返么？',tip:'连斩一刀接一刀，稳住弹刀，他的架势会先崩'},
 GALE:{mv:{combo2:1,mu_ken:1.7,thrust:1,mu_kasumi:.5},say:'疾风流。快是好事——看你快得过我的突刺么。',tip:'突刺用看破（朝他冲刺）；横扫跳开'},
 SHURA:{mv:{combo3:1.2,slam:1,grab:.6,mu_iai:1.1},say:'业火流？满身血气。拿命来换，我奉陪。',tip:'一之太刀重削架势，弹开或闪开后立刻反砍'},
 LIGHTNING:{mv:{combo2:1,mu_kasumi:1.7,sweep:1,thrust:.5},say:'雷鸣流，爱往人头上跳。我的下段刈，正等着你跳。',tip:'下段「危」接二连三：跳起来踩他的头'},
 none:{mv:{combo3:1,mu_ken:1,mu_kasumi:1,mu_tsubame:1},say:'连流派都没有？也罢，刀会替你回答。',tip:'看清起手：刀光弹刀、突刺看破、下段跳'}};
const DUELN={mu_tsubame:'无名·燕返四连',mu_ken:'无名·见突',mu_kasumi:'无名·霞刈',mu_iai:'无名·一之太刀',iai:'居合',slam:'碎地斩',grab:'擒',thrust:'突刺',sweep:'横扫'};
function duelPath(g){if(g.school)return g.school;let b=null,m=0;for(const k in PATHS)if((g.pc[k]||0)>m){m=g.pc[k];b=k}return b}
function duelStart(g,n,spar){const w=WS(),p=g.p,K=DUELK[g.school]||DUELK.none;w.q.s7=w.q.s7||1;W_.spar=spar?1:0;const x0=clamp(n.x-g.W*.34,0,WORLD.R-g.W);g.lock=[x0,x0+g.W];W_.duel=1;W_.hold=[];
 for(const e of g.en.slice()){if(e.boss||Math.abs(e.x-n.x)>g.W*1.6)continue;const id=e.camp||e.named;if(id&&!W_.hold.includes(id))W_.hold.push(id);g.en.splice(g.en.indexOf(e),1)}
 p.x=n.x-110;p.face=1;p.vx=0;p.inv=1;g.camX=x0;W_.fade=.6;
 const e=g.spawn('RONIN',{x:n.x+100,elite:1});e.named='mumei';e.duel=1;e.name='剑冢守·无名';e.v='n_mumei';e.moves=K.mv;e.mvn=DUELN;e.ntip=K.tip;e.ranged=null;e.face=-1;
 e.hp*=2.4;e.maxHp=e.hp;e.maxPost*=1.4;e.lives=e.maxLives=2;e.sp*=1.08;e.home=e.x;e.aggro=false;e.in=1;e.sc*=1.06;g.stamp(spar?'切磋':'問刀',g.cx(),LH*.3,'#cbd5e1',56);AU.play('draw',.9);saveSV();g.hud()}
// 二之型：第一次被处决后起身，招更快、一之太刀更常出
function duelP2(g,e){e.wd*=.85;e.sp*=1.12;e.moves=Object.assign({},e.moves,{mu_iai:1.4,mu_tsubame:1.2});g.stamp('二之型',g.cx(),LH*.4,'#cbd5e1',56);g.text(e.x,GY-e.h-60,'……再来。','#e2e8f0',1.6);AU.danger();g.flash=.25;g.flashC='#cbd5e1';g.ring(e.x,GY-e.h*.5,'#e2e8f0',180,5)}
function duelEnd(){if(W_.calm)W_.spawnT=Math.max(W_.spawnT,8);W_.calm=0;W_.duel=0;for(const id of W_.hold||[])delete W_.active[id];W_.hold=[]}
function duelWin(g,e){const w=WS();W_.duel=0;W_.calm=1;g.lock=null;if(W_.spar){sparWin(g);return}w.q.s7=2;setTimeout(()=>{g.corpses=g.corpses.filter(c=>c.v!=='n_mumei')},0);g.soulRun+=600;g.stamp('一本',g.cx(),LH*.36,'#e2e8f0',60);worldSave(g);
 const path=duelPath(g),P=path&&PATHS[path],sk=path&&SKILLS.find(s=>s.path===path&&!g.skills.has(s.id));
 const lines=[['mumei','……好刀。'],['mumei','我和白鬓同门学剑。他成了剑圣，我守着这座刀冢，替输给我的人看着他们的刀。'],
  sk?['mumei',`这一式是${P.name}的真传「${sk.name}」，我替死人保管了很多年。拿去吧。`]:['mumei','我能教你的，你已经全会了。这些魂玉，算是刀冢的供奉。'],
  ['mumei','去天守。替我问他一句——当年那一刀，他后悔过没有。']];
 if(w.bossDone.saint)lines.push(...s8Lines(1));
 const give=()=>{if(sk){g.pickSkill(sk);w.skills=[...g.skills];g.text(g.p.x,GY-140,'真传 · '+sk.name,P.color,1.6)}else g.soulRun+=1500;worldSave(g);g.hud();toast(`支线完成：剑冢问刀 · ${sk?'习得「'+sk.name+'」':'+1500 魂玉'} · +600 魂玉`)};
 const go=()=>{if(g.mode!=='world')return;if(g.state==='LVL'||g.state==='TALK'||g.state==='PAUSE'){setTimeout(go,400);return}g.state='TALK';$('ctl').classList.add('hide');const n=WORLD.npcs.find(o=>o.id==='mumei');g.p.x=n.x-70;g.p.face=1;g.p.vx=0;g.camX=clamp(g.p.x-g.W*.45,0,WORLD.R-g.W);W_.fade=.5;
  talk(lines,()=>{g.state='PLAY';$('ctl').classList.remove('hide');give();duelEnd();if(s8Ready())setTimeout(()=>s8Done(g),1600)})};setTimeout(go,1300)}
// 半寸（s8）：剑冢问刀 + 问剑剑圣 两者都完成后，把白鬓的回答带回剑冢；之后可随时与无名切磋
const SAINT_ASK=[['p','剑冢的无名托我问你一句——当年那一刀，你后悔过没有？'],['saint','……无名。他还守着那座冢啊。'],['saint','那一刀，我收了半寸。我赢了剑圣的名号，却再没敢回去见他。'],['saint','把这个刀穗还给他。告诉他——是我输了。'],['nar','获得「白鬓的刀穗」· 支线：半寸（把它带回剑冢）']];
function s8Ready(){const w=WS();return w.q.s7===2&&w.q.s8!==2&&(w.q.s8===1||!!w.bossDone.saint)}
function s8Lines(late){const w=WS();return [...(late?[['mumei','……你身上有天守的刀气。你已经见过他了。']]:[['mumei','你从天守回来了。……他怎么说？']]),
 ...(w.q.s8===1?[['p','他说，那一刀他收了半寸。是他输了。'],['nar','你把白鬓的刀穗放在剑冢最高的那把刀上。']]:[['p','我没来得及问。他最后只说——我的刀，比他当年更干净。'],['mumei','……是么。他还是那样，从不说自己。']]),
 ['mumei','当年师父让我们比一场。赢的下山做剑圣，输的留下守冢。'],['mumei','我一直以为，是我输了。'],['mumei','刀冢我还会守下去。往后想练刀就来——不收你的命，只陪你过招。']]}
function s8Done(g){const w=WS();if(w.q.s8===2)return;w.q.s8=2;g.soulRun+=2000;worldSave(g);g.hud();AU.play('sheath',.8,1,0,.4);g.stamp('半寸',g.cx(),LH*.36,'#e2e8f0',54);toast('支线完成：半寸 · +2000 魂玉 · 可随时与无名切磋')}
const SPARL=['……好。今天的刀比昨天稳。','刀慢了半拍。不过，赢了就是赢了。','白鬓要是看见，也会点头的。','再来。刀要磨，人也要磨。'];
function sparWin(g){setTimeout(()=>{g.corpses=g.corpses.filter(c=>c.v!=='n_mumei')},0);g.soulRun+=400;g.stamp('一本',g.cx(),LH*.36,'#e2e8f0',60);worldSave(g);
 const go=()=>{if(g.mode!=='world')return;if(g.state==='LVL'||g.state==='TALK'||g.state==='PAUSE'){setTimeout(go,400);return}g.state='TALK';$('ctl').classList.add('hide');const n=WORLD.npcs.find(o=>o.id==='mumei');g.p.x=n.x-70;g.p.face=1;g.p.vx=0;g.camX=clamp(g.p.x-g.W*.45,0,WORLD.R-g.W);W_.fade=.5;
  talk([['mumei',SPARL[Math.floor(Math.random()*SPARL.length)]]],()=>{g.state='PLAY';$('ctl').classList.remove('hide');W_.spar=0;g.hud();toast('切磋获胜 · +400 魂玉');duelEnd()})};setTimeout(go,1300)}
// 每境的场景物件（确定性随机）
const PROPS=(()=>{const out=[];const keep=[...WORLD.houses,...WORLD.shrines.map(s=>s.x),...WORLD.camps.map(c=>c.x),...WORLD.gates.map(g=>g.x),...WORLD.lairs.map(l=>l.x+130),...WORLD.npcs.map(n=>n.x),...WORLD.lamps.map(l=>l.x),...WORLD.steles.map(t=>t.x)];const sets=[['boat','post','toro','net'],['bamboo','bamboo','grave','bamboo'],['toro','pagoda','grave','sotoba'],['wreck','banner','burnt','wreck'],['pine','pine','tower','pine'],['wall','pine','banner','wall']];let s=7;const r=()=>(s=(s*16807)%2147483647)/2147483647;for(let reg=0;reg<6;reg++){for(let x=reg*RW+140;x<(reg+1)*RW-140;x+=180+r()*200){if(keep.some(k=>Math.abs(k-x)<150))continue;out.push({x,k:sets[reg][Math.floor(r()*4)],s:.8+r()*.5,v:r()})}}return out})();
const MAINQ=[{id:'m1',n:'清剿村外的野武士营地',t:'c0',r:300,x:2500},{id:'m2',n:'讨伐竹林之主·胧',t:'oboro',r:800,x:6000},{id:'m3',n:'讨伐破戒僧·玄冥',t:'genmei',r:1000,x:9150},{id:'m4',n:'讨伐赤备将·焰鬼',t:'enki',r:1200,x:12350},{id:'m5',n:'讨伐雪鬼·冰牙',t:'hyoga',r:1500,x:15550},{id:'m6',n:'问剑剑圣·白鬓',t:'saint',r:2500,x:18650}];
const SIDEQ={
 s1:{n:'找回小夜失落的三枚护身符',giver:'sayo',need:['charm',3],rw:'葫芦上限 +1'},
 s2:{n:'讨伐浪人头目·鬼丸',giver:'elder',rw:'600 魂玉 + 玉钢'},
 s3:{n:'为空也收集五颗佛珠',giver:'hermit',need:['bead',5],rw:'生命上限 +1'},
 s4:{n:'带回三块玉钢给源五郎',giver:'smith',need:['steel',3],rw:'当前武器免费锻造 +1'},
 s5:{n:'镇压妖狐祠的阳炎',giver:'hermit',rw:'1500 魂玉 + 护符「不屈之念」'},
 s6:{n:'雪岭的笛声：找回与一的竹笛',giver:'jubei',need:['flute',1],rw:'灵符上限 +1 + 800 魂玉'},
 s7:{n:'剑冢问刀：以本流派胜过无名',giver:'mumei',rw:'本流派真传一式 + 600 魂玉'},
 s8:{n:'半寸：把剑圣的回答带回剑冢',giver:'mumei',rw:'2000 魂玉 + 随时与无名切磋'},
 s9:{n:'鬼门的灯：点亮三盏石灯笼',giver:'okiku',need:['lamp',3],rw:'1000 魂玉 + 护符「明镜」· 灯下不再有伏击'},
 s10:{n:'斩竹：在伊作的试刀场斩断十竿青竹',giver:'take',rw:'800 魂玉 + 护符「风铃」· 之后每日首通 +250'},
 s11:{n:'弹钟：为废寺弹响八声晚钟',giver:'kane',rw:'900 魂玉 + 护符「暮钟」· 之后每日首通 +250'},
 s12:{n:'听枪：接住十藏的八记稽古枪',giver:'jubei',rw:'1000 魂玉 + 护符「听风」· 之后每日首通 +250'}};
CAST.board={n:'悬赏告示',c:'#fde68a'};CAST.smith={n:'铁匠 · 源五郎',c:'#fdba74'};CAST.merchant={n:'行商 · 阿竹',c:'#86efac'};CAST.hermit={n:'隐僧 · 空也',c:'#fde68a'};CAST.fox={n:'妖狐祠',c:'#fca5a5'};CAST.jubei={n:'逃兵 · 十藏',c:'#fca5a5'};CAST.mumei={n:'剑冢守 · 无名',c:'#cbd5e1'};CAST.okiku={n:'灯守 · 阿菊',c:'#fdba74'};CAST.take={n:'竹取翁 · 伊作',c:'#bef264'};CAST.kane={n:'小沙弥 · 了然',c:'#fcd34d'};
/* v41 五位 NPC 原本用纯色剪影（'#rrggbb' 整块填色：没有面罩、头巾、腰带与明暗），在大世界和对话立绘里都像一团色块。改为各自的衣色/布带配色（同敌人的 VARS 规则：深色→衣色带明暗，红布→布带色，脸与眼保留） */
VARS.n_smith={body:[150,98,62],band:[222,128,54]};VARS.n_jubei={body:[98,112,134],band:[186,66,50]};VARS.n_mumei={body:[188,194,208],band:[236,240,246]};VARS.n_okiku={body:[160,136,130],band:[232,150,112]};VARS.n_take={body:[146,130,84],band:[132,184,74]};
const WV={mumei:'n_mumei',jubei:'n_jubei',smith:'n_smith~',merchant:'villager~',hermit:'monk~',elder:'villager~',sayo:'villager~',okiku:'n_okiku~',take:'n_take',kane:'monk~'};
/* v38 平民 NPC 手中之物（画在人物之前，手压在柄上）：了然 竹扫帚、空也 锡杖、村长 手杖、源五郎 锻锤、阿竹 背上包袱。坐标为 '_1' 帧像素（锚点 40.2,188） */
function npcProp(c,id,x,y,face,sc,t){const P=NPCP[id];if(!P)return;c.save();c.translate(x,y);c.scale(face*sc*SPR,sc*SPR);c.translate(-40.2,-188);c.lineCap='round';c.lineJoin='round';P(c,t||0);c.restore()}
const NPCP={
 kane(c,t){const sw=Math.sin(t*1.6)*3;c.strokeStyle='#4a3a22';c.lineWidth=6;c.beginPath();c.moveTo(94,38);c.lineTo(24+sw,170);c.stroke();
  c.fillStyle='#7c6a3e';c.beginPath();c.moveTo(30+sw,160);c.lineTo(2+sw*1.4,190);c.lineTo(46+sw*1.4,192);c.closePath();c.fill();c.strokeStyle='rgba(30,22,12,.7)';c.lineWidth=1.6;for(let i=0;i<5;i++){c.beginPath();c.moveTo(29+sw,163);c.lineTo(6+i*9+sw*1.4,191);c.stroke()}c.strokeStyle='#2c2214';c.lineWidth=3;c.beginPath();c.moveTo(24+sw,164);c.lineTo(36+sw,168);c.stroke()},
 hermit(c,t){c.strokeStyle='#3a2a1a';c.lineWidth=6;c.beginPath();c.moveTo(22,188);c.lineTo(108,10);c.stroke();const hx=111,hy=2,sw=Math.sin(t*1.2)*1.5;c.strokeStyle='#c9a44c';c.lineWidth=3.2;c.beginPath();c.ellipse(hx,hy-4,9,12,.45,0,7);c.stroke();c.beginPath();c.moveTo(hx-2,hy-16);c.lineTo(hx+2,hy+8);c.stroke();
  c.lineWidth=2.2;for(const k of[-1,1])for(const j of[0,1]){c.beginPath();c.arc(hx+k*(9+j*3)+sw,hy+2+j*7,4,0,7);c.stroke()}},
 elder(c){c.strokeStyle='#3d2c1c';c.lineWidth=6;c.beginPath();c.moveTo(70,90);c.lineTo(86,187);c.stroke();c.beginPath();c.arc(64,92,7,-.3,Math.PI*1.1,true);c.stroke()},
 smith(c){c.strokeStyle='#4a3524';c.lineWidth=6;c.beginPath();c.moveTo(60,110);c.lineTo(86,56);c.stroke();c.save();c.translate(87,54);c.rotate(Math.atan2(-54,26)+Math.PI/2);c.fillStyle='#2b2d33';c.fillRect(-16,-9,32,17);c.fillStyle='rgba(200,205,215,.35)';c.fillRect(-16,-9,32,4);c.restore()},
 merchant(c){c.fillStyle='#2f4a34';c.beginPath();c.ellipse(16,86,19,24,-.2,0,7);c.fill();c.fillStyle='rgba(180,210,170,.22)';for(let i=0;i<3;i++){c.beginPath();c.arc(10+i*7,80+(i%2)*10,3,0,7);c.fill()}c.strokeStyle='#1e2e21';c.lineWidth=4;c.beginPath();c.moveTo(24,66);c.lineTo(44,60);c.stroke()}};
let W_={near:null,regI:-1,fade:0,lair:null,spawnT:4,saveT:0,active:{}};
function WS(){if(!SV.world)SV.world={};const w=SV.world;w.q=w.q||{};w.items=w.items||{};w.inv=w.inv||{charm:0,bead:0,steel:0};w.camps=w.camps||{};w.bossDone=w.bossDone||{};w.shr=w.shr||{0:1};w.main=w.main??0;w.named=w.named||{};w.lamps=w.lamps||{};w.steles=w.steles||{};return w}
function itemLive(it,w){return !w.items[it.id]&&(it.k!=='flute'||(w.q.s6===1&&!!w.named.shirayuki))}
function lampsLit(w){return WORLD.lamps.filter(l=>w.lamps[l.id]).length}
/* 血月再战：已讨平的五境首领，可在其巢穴前的「残魂」处再战（强化：开场即第二形态、出手更快、血更厚；每名首领每日首胜给魂玉；落败不失魂玉，在巢穴前醒来） */
const REMR=L=>300+L.r*150;
function remDay(w){const d=todayKey();if(!w.rem||w.rem.d!==d)w.rem={d,won:{}};w.remBest=w.remBest||{};return w.rem}
function remFmt(s){s=Math.max(0,Math.round(s));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')}
function remObj(L){return L.o||(L.o={n:'残魂 · '+(BOSSES[L.bk].n.split('·').pop()),L})}
function remStart(g,L){const gx=WORLD.gates.find(q=>q.x>L.x),p=g.p;const x0=Math.min(clamp(p.x-g.W*.3,0,WORLD.R-g.W),(gx?gx.x:WORLD.R)-g.W-10);g.lock=[x0,x0+g.W];W_.lair=Object.assign({},L,{re:1});
 for(const e of g.en.slice())if(!e.boss&&Math.abs(e.x-p.x)>g.W)g.en.splice(g.en.indexOf(e),1);
 W_.lairStarted=1;g.stTime=0;g.spawnBoss(L.bk,1.25,1);const b=g.boss,BB=BOSSES[L.bk];if(b){b.x=g.lock[1]-60;b.in=1;b.aggro=true;if(BB.p2){b.phase2=true;b.moves=BB.p2}b.wd*=.9;b.sp*=1.08;$('bossName').textContent='血月 · '+BB.n}
 g.stamp('再战',g.cx(),LH*.3,'#f87171',44);AU.tone(98,1.2,'sine',.05,73);setTimeout(()=>{if(g.boss&&window.bossP2Talk)bossP2Talk(L.bk)},900)}
function remWin(g,L){const w=WS(),R=remDay(w),t=g.stTime,B=BOSSES[L.bk],best=w.remBest[L.bk],nb=!best||t<best;if(nb)w.remBest[L.bk]=Math.round(t*10)/10;
 let msg=`血月再战 · 讨平「${B.n}」· 用时 ${remFmt(t)}${nb?'（新纪录）':''}`;if(!R.won[L.bk]){R.won[L.bk]=1;const v=REMR(L);g.soulRun+=v;g.soul(g.p.x,GY-40,30);msg+=`<br>今日首胜 +${v} 魂玉`}else msg+='<br>今日奖励已领过';
 AU.awaken();toast(msg);worldSave(g)}
/* 六境残碑：每境一块，读碑得魂玉；六块读尽，补全十五年前的旧事（故事收集，不挡路，可重读） */
const STELE={t0:{n:'渔村 · 摆渡碑',L:[['nar','海风磨平了碑面，只剩几行浅浅的刻痕。'],['nar','「苇名渔人，世代为月守一族摆渡。月不明之夜，渔火不熄。」'],['nar','碑脚压着一束新换的稻穗。村里还有人记得这个约定。']]},
 t1:{n:'竹林 · 学堂名册',L:[['nar','竹根缠住了半截石碑，碑上刻满了小小的名字——是忍者学堂的名册。'],['nar','大火那夜之后，再没人来添过一笔。'],['nar','名册最末，两个名字挨在一起：「影丸」「胧」。'],['nar','胧的名字上有一道刀痕，像是想划掉，刻到一半又停住了。']]},
 t2:{n:'山门 · 戒碑',L:[['nar','「不杀、不盗、不妄语……」戒条被人用刀一条条划去。'],['nar','只剩最后一条「不求长生」。下面有人用血补了一行字：'],['nar','「师兄以人命续封印，我以血月破生死。孰为魔道，后人自辨。——玄冥」']]},
 t3:{n:'鬼门 · 赤备誓碑',L:[['nar','赤备军的誓碑，被火熏得漆黑。'],['nar','「吾等以赤甲为誓，愿为血月前驱，死不归乡。」'],['nar','誓文下刻满了名字，大多已被划去。最后一个是「焰鬼」——他原来的名字，被他自己凿掉了。']]},
 t4:{n:'雪岭 · 山神祠碑',L:[['nar','积雪掩住了半块碑。拂开雪，露出古老的祝词：'],['nar','「山神冰牙，守岭千年。不食人，不饮血，护过岭之人平安。」'],['nar','碑侧有几道新爪痕，深可见石。是血月升起以后留下的。']]},
 t5:{n:'白芒原 · 封月碑',L:[['nar','十五年前封印血月时立下的碑。碑上只有两个名字。'],['nar','一个是「白鬓」。另一个被血浸得发黑——你拂去灰，认出那是父亲的名字。'],['nar','碑背面还有一行小字，刀痕很旧，一笔不乱：'],['nar','「若吾儿至此：刀不是用来守誓的，是用来守人的。」']]}};
const STELE_END=[['nar','六块残碑，六段旧事。'],['nar','渔人摆渡，少年学刀，僧人破戒，武士立誓，山神守岭——还有一个父亲，自己走上了祭坛。'],['nar','血月下的苇名，每个人都在守着什么。'],['p','……我也一样。']];
const STELE_RW=200,STELE_ALL=1200;
function stelesRead(w){return WORLD.steles.filter(t=>w.steles&&w.steles[t.id]).length}
function steleRead(g,T,S){const w=WS();w.steles=w.steles||{};if(g.en.some(e=>e.hp>0&&e.aggro&&Math.abs(e.x-g.p.x)<380)){toast('敌人就在近旁……先解决他们，再静心读碑');AU.tone(180,.25,'triangle',.04,140);return}const first=!w.steles[S.id],D=STELE[S.id];AU.play('sheath',.5,1.2,0,.3);AU.tone(392,1.1,'sine',.03,null,.05);
 const lines=[['nar','【'+D.n+'】'],...D.L];
 if(first){w.steles[S.id]=1;(W_.steleFx=W_.steleFx||{})[S.id]=g.time;worldSave(g)}
 const n=stelesRead(w),all=first&&n>=WORLD.steles.length;if(all)lines.push(...STELE_END);
 T(lines,()=>{if(!first)return;g.soulRun+=STELE_RW;g.soul(S.x,GY-60,16);let msg=`读碑 · 残碑 ${n}/${WORLD.steles.length} · +${STELE_RW} 魂玉`;
  if(all){g.soulRun+=STELE_ALL;g.soul(S.x,GY-60,30);g.stamp('碑',g.cx(),LH*.36,'#e7e5e4',50);AU.awaken();msg=`六境残碑尽读 · +${STELE_RW+STELE_ALL} 魂玉`}else if(n===1)msg+='<br>六境各有一块残碑';
  [[392,0],[523,.14]].forEach(([f,o])=>AU.tone(f,.8,'sine',.035,f*1.002,o));toast(msg);if(all&&typeof checkAch==='function')checkAch();worldSave(g);g.hud()})}
// v75 第六块碑读完时「拓碑人」成就当场一起结算：成就那条和「六境残碑尽读」叠成两行同时显示（以前成就在一秒后单独弹出，把尽读那条顶掉）
// 残碑：石座 + 上窄下宽的碑身（月光下的冷灰石面、青苔、草绳纸垂）；未读时刻字里有一缕金光缓缓流下（柔和，不闪）
function stele(c,S,t,read){const x=S.x,b=GY+4,fx=W_.steleFx&&W_.steleFx[S.id],fl=fx?Math.max(0,1-(t-fx)/1.6):0,H=112,top=b-14-H;
 if(!read||fl>0){c.save();c.globalCompositeOperation='lighter';const a=read?fl:.8+.2*Math.sin(t*1.3+x);const g=c.createRadialGradient(x,b-70,6,x,b-70,120);g.addColorStop(0,`rgba(253,230,170,${.17*a})`);g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(x-120,b-190,240,200);c.restore()}
 // 石座（两层）
 c.fillStyle='#17141c';c.fillRect(x-36,b-8,72,8);c.fillStyle='#211d27';c.fillRect(x-30,b-15,60,8);c.fillStyle='rgba(180,175,195,.16)';c.fillRect(x-30,b-15,60,1.5);
 // 碑身：左暗右亮的石面（月光从右上来）
 const path=()=>{c.beginPath();c.moveTo(x-22,b-15);c.lineTo(x-19,top+14);c.quadraticCurveTo(x-18,top,x,top-2);c.quadraticCurveTo(x+18,top,x+19,top+14);c.lineTo(x+22,b-15);c.closePath()};
 const sg=c.createLinearGradient(x-22,0,x+22,0);sg.addColorStop(0,'#1a1720');sg.addColorStop(.55,'#2c2833');sg.addColorStop(1,'#3d3946');c.fillStyle=sg;path();c.fill();
 c.save();path();c.clip();
 // 风化的缺口与裂纹
 c.strokeStyle='rgba(10,8,14,.7)';c.lineWidth=1.2;c.beginPath();c.moveTo(x+19,top+30);c.lineTo(x+9,top+40);c.lineTo(x+12,top+52);c.stroke();c.beginPath();c.moveTo(x-20,b-46);c.lineTo(x-11,b-40);c.stroke();
 // 青苔（碑脚与碑顶）
 c.fillStyle='rgba(74,93,62,.55)';c.beginPath();c.ellipse(x-10,b-16,16,7,0,0,7);c.ellipse(x+14,b-17,9,5,0,0,7);c.ellipse(x-12,top+6,10,5,-.3,0,7);c.fill();
 // 右缘月光
 c.fillStyle='rgba(200,205,230,.22)';c.fillRect(x+17,top+8,3,H-6);c.restore();
 c.strokeStyle='rgba(205,210,235,.28)';c.lineWidth=1;c.beginPath();c.moveTo(x-17,top+12);c.quadraticCurveTo(x-16,top+1,x,top-1);c.quadraticCurveTo(x+17,top+1,x+18,top+13);c.stroke();
 // 刻字：两列；未读时一缕金光自上而下流过
 const k=read?-1:(t*.3+x*.001)%1.25;for(let col=0;col<2;col++)for(let i=0;i<8;i++){const y=top+26+i*8.5,cx=x-5+col*10,lit=k>=0?Math.max(0,1-Math.abs(i/8-k)*4):0;c.fillStyle=lit>0?`rgba(253,224,150,${.3+.65*lit})`:read?'rgba(10,8,14,.45)':'rgba(12,10,16,.6)';c.fillRect(cx-2.5,y,5,4.5);if(!lit){c.fillStyle='rgba(200,200,220,.1)';c.fillRect(cx-2.5,y+4.5,5,1)}}
 // 草绳 + 纸垂
 c.strokeStyle='rgba(196,170,120,.8)';c.lineWidth=2.2;c.beginPath();c.moveTo(x-20,top+18);c.quadraticCurveTo(x,top+25,x+20,top+18);c.stroke();for(const dx of[-9,0,9]){const sw=Math.sin(t*1.4+dx)*1.2;c.fillStyle='rgba(236,230,215,.75)';c.beginPath();c.moveTo(x+dx-2,top+22);c.lineTo(x+dx+2,top+22);c.lineTo(x+dx+3+sw,top+31);c.lineTo(x+dx-1+sw,top+31);c.fill()}
 c.fillStyle=WCOL;c.beginPath();c.moveTo(x-46,b);c.quadraticCurveTo(x-38,b-12,x-30,b);c.moveTo(x+32,b);c.quadraticCurveTo(x+40,b-10,x+48,b);c.fill()}
function lampSafe(x,w){return WORLD.lamps.some(l=>w.lamps[l.id]&&Math.abs(l.x-x)<240)}
function regAt(x){return clamp(Math.floor(x/RW),0,5)}
function gateOpen(g){const w=WS();return !!(w.camps[g.need]==='done'||w.bossDone[g.need])}
function worldRight(){for(const g of WORLD.gates)if(!gateOpen(g))return g.x;return WORLD.R}
function worldGoalText(){const w=WS();const m=MAINQ[w.main];return m?'主线 · '+m.n:'六境首领尽数讨平。'}
function worldWaveText(){return WORLD.regions[regAt(G.p.x)].n+(W_.lair?' · 首领之地':'')}
function startWorld(){const w=WS();AU.init();hideAll();$('hud').classList.remove('hide');$('ctl').classList.remove('hide');$('bMap').classList.remove('hide');G.startRun('world',{});if(window.layoutCtl)layoutCtl();G.hud();
 if(!w.started){w.started=1;saveSV();G.state='TALK';$('ctl').classList.add('hide');talk([['nar','血月之下的苇名，六境相连。'],['nar','村子、竹林、废寺、鬼门、雪岭、天守——每一境都有一名首领盘踞。'],['elder','你醒了。村外的野武士营地每晚都来劫掠……若你还握得住刀，先替我们清了它。'],['nar','【大世界】自由行走 · 地藏处可休息存档、存入魂玉、传送 · 靠近人物按「交互」']],()=>{G.state='PLAY';$('ctl').classList.remove('hide')})}}
function worldBegin(g){const w=WS();g.clearStage();g.lock=null;W_={near:null,regI:-1,fade:0,lair:null,spawnT:4,saveT:0,active:{}};
 const p=g.p;p.x=clamp(w.pos||WORLD.shrines[w.lastShr||0].x+60,40,worldRight()-60);p.y=GY;p.hp=p.maxHp;p.gourd=p.maxGourd;p.st='IDLE';p.inv=1;
 // 世界成长继承
 p.maxHp+=w.hpB||0;p.hp=p.maxHp;p.maxGourd+=w.gourdB||0;p.gourd=p.maxGourd;p.maxEm+=w.emB||0;p.em=p.maxEm;
 if(w.lvl){g.level=w.lvl;g.xp=w.xp||0;g.xpNext=w.xpNext||80;for(const id of w.skills||[]){const s=SKILLS.find(x=>x.id===id);if(!s)continue;g.skills.add(id);g.pc[s.path]++;if(id==='shura_1')p.fire=true;if(id==='shura_3'){p.maxHp++;p.hp=p.maxHp}if(id==='light_4')p.shield=true;if(id==='parry_3')p.maxPost+=40;if(id==='gale_4')p.maxEm+=3}g.awaken=w.awaken||null}
 if(w.sharp)g.dmgMul*=1.2;g.stTime=0;g.killed=0;g.obj=null;g.camX=clamp(p.x-g.W*.45,0,WORLD.R-g.W);g.state='PLAY';AU.play('draw',.7);worldRegion(g,true);g.hud()}
function worldRegion(g,force,quiet){const r=regAt(g.p.x);if(r===W_.regI&&!force)return;W_.regI=r;const R=WORLD.regions[r];g.wd=SCENES[R.sc];g.wave=R.wave;W_.fade=.7;if(!quiet)g.banner(R.n);g.hud()}
function worldSave(g){const w=WS();w.lvl=g.level;w.xp=g.xp;w.xpNext=g.xpNext;w.skills=[...g.skills];w.awaken=g.awaken;w.pos=g.p.x;saveSV()}
function worldExit(){if(!G||G.mode!=='world')return;const w=WS();if(G.soulRun>0){SV.soul+=Math.round(G.soulRun);G.soulRun=0}worldSave(G);$('bMap').classList.add('hide');$('bAct').classList.add('hide');G.lock=null}
function worldLeave(){$('pause').classList.add('hide');const banked=Math.round(G.soulRun);worldExit();toast(`已离开大世界 · 携带的 ${banked} 魂玉已存入`);toHub()}
function worldDeath(g){const w=WS();const sp=W_.spar,re=W_.lair&&W_.lair.re?W_.lair:null;W_.spar=0;const lost=sp||re?0:Math.round(g.soulRun*.5);g.soulRun-=lost;let gone=0;if(!sp&&!re){const old=w.drop;w.drop=null;if(old&&old.v>0)gone=old.v;if(lost>0)w.drop={x:Math.round(clamp(W_.lair?W_.lair.x-80:g.p.x,60,WORLD.R-60)),v:lost};saveSV()}g.state='WAIT';W_.trial=null;W_.bamRest=null;setTimeout(()=>{g.clearStage();g.lock=null;W_.lair=null;duelEnd();$('boss').classList.add('hide');w.pos=sp?16380:re?re.x-60:wakeX(w);
  const p=g.p;p.dead=false;p.x=w.pos;if(!sp&&!re&&w.drop)p.face=w.drop.x>=p.x?1:-1;p.y=GY;p.hp=p.maxHp;p.gourd=p.maxGourd;p.post=0;p.inv=2;p.st='IDLE';p.vx=0;p.vy=0;g.camX=clamp(p.x-g.W*.45,0,WORLD.R-g.W);for(const id in W_.active)delete W_.active[id];
  g.state='PLAY';worldRegion(g,true,!!(sp||re));if(sp){g.stamp('負',g.cx(),LH*.42,'#cbd5e1',80);toast('切磋落败 · 无名收了刀（魂玉无损）')}else if(re){g.stamp('負',g.cx(),LH*.42,'#fca5a5',80);toast(`再战落败 · ${BOSSES[re.bk].n}的残魂散去（魂玉无损）`)}else{g.stamp('死',g.cx(),LH*.42,'#e11d48',90);if(gone)toast(`上一处遗魂无人拾回，散去了 · −${gone} 魂玉`);toast(w.drop?`刀折魂散……在${WORLD.shrines[w.lastShr||0].n}醒来 · ${lost} 魂玉留在倒下处（遗魂），${stepStr(w.drop.x-p.x)}`:`刀折魂散……在${WORLD.shrines[w.lastShr||0].n}醒来`)};g.hud()},1300)}
/* 在地藏旁醒来：遗魂若就落在醒来处附近（地藏旁倒下），换到地藏另一侧醒来，免得一睁眼就自动拾回、死亡毫无代价 */
function wakeX(w){const S=WORLD.shrines[w.lastShr||0];const D=w.drop;if(D&&Math.abs(D.x-(S.x+60))<150)return D.x>=S.x?S.x-60:S.x+60;return S.x+60}
/* 遗魂：死亡时遗失的魂玉留在倒下之处，走回去拾回；再死一次就散了 */
function dropTake(g,w){const D=w.drop;w.drop=null;g.soulRun+=D.v;g.soul(D.x,GY-34,60);g.ring(D.x,GY-34,'#5eead4',70,3);g.stamp('魂归',g.cx(),LH*.36,'#5eead4',44);toast(`拾回遗魂 · +${D.v} 魂玉`);[[523,0],[659,.12],[784,.26]].forEach(([f,o])=>AU.tone(f,.9,'sine',.045,f*1.002,o));saveSV();g.hud()}
function soulDrop(c,D,t){const x=D.x,b=GY+4,fy=GY-34+Math.sin(t*1.8)*4,fl=.85+.15*Math.sin(t*7.3)*Math.sin(t*3.1);c.save();
 // 插在地上的断刀
 c.translate(x+18,b);c.rotate(.22);c.fillStyle='rgba(148,163,184,.55)';c.fillRect(-1.5,-34,3,30);c.fillStyle='rgba(30,41,59,.95)';c.fillRect(-1.8,-44,3.6,11);c.fillRect(-5,-34,10,2.4);c.restore();
 c.save();c.globalCompositeOperation='lighter';const top=GY-140,sh=c.createLinearGradient(0,top,0,b);sh.addColorStop(0,'rgba(94,234,212,0)');sh.addColorStop(1,`rgba(94,234,212,${.13+.04*Math.sin(t*2)})`);c.fillStyle=sh;c.fillRect(x-10,top,20,b-top);
 const g=c.createRadialGradient(x,fy,2,x,fy,34);g.addColorStop(0,`rgba(153,246,228,${.42*fl})`);g.addColorStop(.45,`rgba(20,184,166,${.14*fl})`);g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(x-34,fy-34,68,68);
 // 魂火：泪滴形，轻轻摇曳
 const sw=Math.sin(t*2.6)*2.2,fg=c.createLinearGradient(0,fy-16,0,fy+7);fg.addColorStop(0,'rgba(94,234,212,0)');fg.addColorStop(.5,`rgba(153,246,228,${.75*fl})`);fg.addColorStop(1,`rgba(240,253,250,${.9*fl})`);c.fillStyle=fg;c.beginPath();c.moveTo(x+sw,fy-17);c.quadraticCurveTo(x+7,fy-3,x+5.5,fy+2);c.arc(x,fy+2,5.5,0,Math.PI);c.quadraticCurveTo(x-7,fy-3,x+sw,fy-17);c.fill();
 // 升起的小魂点
 for(let i=0;i<3;i++){const k=(t*.45+i/3)%1,mx=x+Math.sin(t*1.7+i*2.1)*9,my=fy-6-k*58;c.fillStyle=`rgba(153,246,228,${.5*(1-k)})`;c.beginPath();c.arc(mx,my,1.6*(1-k*.5),0,7);c.fill()}
 c.restore()}
function worldBty(){const w=WS();const d=todayKey();if(!w.bty||w.bty.d!==d){const r=seeded(d*13+5);const reg=Math.min(5,Math.max(1,Object.keys(w.bossDone).length+1));const L=[{k:'kill',reg:Math.floor(r()*reg),goal:8,rw:500},{k:'camp',goal:1,rw:600},{k:'elite',goal:3,rw:700},{k:'ambush',goal:1,rw:450}];let S=L.sort(()=>r()-.5).slice(0,3);/* v78 名将再临：讨平过的名将里每天挑一位回到原处，占悬赏一格 */const dn=WORLD.named.filter(n=>w.named[n.id]);if(dn.length){const nm=dn[Math.floor(r()*dn.length)];S=S.slice(0,2).concat([{k:'named',id:nm.id,goal:1,rw:700+nm.r*100}])}w.bty={d,list:S.map(x=>Object.assign(x,{prog:0,claimed:0}))};saveSV()}return w.bty}
function nmShort(n){return n.split('·').pop()}
function revNm(w){const B=w.bty;if(!B||B.d!==todayKey())return null;const b=B.list.find(b=>b.k==='named'&&b.prog<b.goal);return b?b.id:null}
function btyName(b){if(b.k==='named'){const nm=WORLD.named.find(n=>n.id===b.id)||{n:'?',r:0};return `讨伐「再临·${nmShort(nm.n)}」· ${WORLD.regions[nm.r].n}`}return b.k==='kill'?`在「${WORLD.regions[b.reg].n}」斩敌 ${b.goal} 人`:b.k==='camp'?'制压任意营地 1 处':b.k==='elite'?`斩杀精锐 ${b.goal} 名`:'击退一次伏击'}
function btyAdd(k,x,id){const B=worldBty();for(const b of B.list){if(b.claimed||b.prog>=b.goal||b.k!==k)continue;if(k==='named'&&b.id!==id)continue;if(k==='kill'&&regAt(x)!==b.reg)continue;b.prog++;if(b.prog>=b.goal)toast(`📜 悬赏达成：${btyName(b)}<br>回村子告示板领赏`)}}
function questDone(id){return WS().q[id]===2}
function giveMain(g){const w=WS();const m=MAINQ[w.main];if(!m)return;toast(`◆ 新的主线：<b>${m.n}</b>`)}
function mainAdvance(g,target){const w=WS();const m=MAINQ[w.main];if(!m||m.t!==target)return;g.soulRun+=m.r;w.main++;g.stamp('任务完成',g.cx(),LH*.33,'#fbbf24',36);toast(`◆ 主线完成：${m.n} · +${m.r} 魂玉`);AU.awaken();if(w.main<MAINQ.length)setTimeout(()=>giveMain(g),1800);else setTimeout(()=>{g.state='TALK';$('ctl').classList.add('hide');talk([['saint','……你的刀，比我当年更干净。'],...(w.q.s7===2&&!w.q.s8?(w.q.s8=1,saveSV(),SAINT_ASK):[]),['nar','六境首领尽数讨平。血月渐渐褪去了颜色。'],['nar','【大世界通关】你可以继续游历、清剿营地、完成支线。']],()=>{g.state='PLAY';$('ctl').classList.remove('hide')})},2600);worldSave(g)}
function worldGive(g,what){const w=WS();if(what==='steel'){w.inv.steel++;toast('获得 <b>玉钢</b>（'+w.inv.steel+'）')}}
/* ---------- 每帧逻辑 ---------- */
function worldUpdate(g,dt){const p=g.p,w=WS();g.stTime+=dt;worldAchTick(g,dt);worldRegion(g);W_.fade=Math.max(0,W_.fade-dt);if(W_.trial||W_.bamRest)bamUpdate(g,dt);
 // 镜头
 if(g.lock)g.camX=lerp(g.camX,g.lock[0],Math.min(1,dt*6));else{const tx=clamp(p.x-g.W*.45+p.face*g.W*.08,0,WORLD.R-g.W);g.camX=lerp(g.camX,tx,Math.min(1,dt*4.5))}
 // 营地激活
 for(const c of WORLD.camps){const st=w.camps[c.id];if(st==='done'||W_.active[c.id]||W_.duel||W_.calm||W_.trial)continue;if(Math.abs(c.x-p.x)<g.W*1.2){W_.active[c.id]={left:c.types.length};c.types.forEach((t,i)=>{const e=g.spawn(t,{x:c.x+(i-(c.types.length-1)/2)*70,side:-1});e.camp=c.id;e.home=e.x;e.aggro=false;e.in=1;e.face=Math.random()<.5?1:-1})}}
 // 命名精锐
 const rv=revNm(w);for(const nm of WORLD.named){if(W_.duel||W_.calm||W_.trial||(w.named[nm.id]&&rv!==nm.id)||W_.active[nm.id]||Math.abs(nm.x-p.x)>g.W*1.1)continue;W_.active[nm.id]=1;const e=g.spawn(nm.type,{x:nm.x,elite:1}),rev=!!w.named[nm.id];e.named=nm.id;e.name=rev?'再临·'+nmShort(nm.n):nm.n;e.rev=rev;const K=NAMEDK[nm.id];if(K){e.moves=K.mv;e.mvn=K.mn;e.ntip=K.tip;if(K.melee)e.ranged=null}e.hp*=rev?2.7:2.2;if(rev)e.maxPost*=1.15;e.maxHp=e.hp;e.maxPost*=1.4;e.home=e.x;e.aggro=false;e.in=1;e.sc*=1.1}
 // 游荡巡逻
 const safe=p.x<1900||WORLD.shrines.some(s=>Math.abs(s.x-p.x)<260)||lampSafe(p.x,w)||Math.abs(p.x-3800)<220||Math.abs(p.x-KB.bx-60)<240||Math.abs(p.x-JB.x-40)<240;W_.spawnT-=dt;const roam=g.en.filter(e=>e.roam).length;
 if(W_.spawnT<=0&&!safe&&!g.lock&&!W_.calm&&roam<2&&!g.en.some(e=>e.amb)&&Math.random()<.14){W_.spawnT=rand(14,20);const R=WORLD.regions[regAt(p.x)];g.stamp('伏击',g.cx(),LH*.34,'#ef4444',40);AU.danger();for(const dx of[-150,150,-260]){const e=g.spawn(regAt(p.x)>=3?pick(R.pool):'SHINOBI',{x:clamp(p.x+dx,40,worldRight()-40)});e.amb=1;e.roam=1;e.aggro=true;e.in=1;e.y=GY;g.dust(e.x,10)}}
 if(W_.spawnT<=0&&!safe&&!g.lock&&!W_.calm&&roam<2){W_.spawnT=rand(7,12);const R=WORLD.regions[regAt(p.x)];const side=p.face||1;const n=Math.random()<.4?2:1;for(let i=0;i<n;i++){const x=side>0?g.camX+g.W+60+i*60:g.camX-60-i*60;if(x>worldRight()-40||x<40)continue;const e=g.spawn(pick(R.pool),{x,side:-side});e.roam=1;e.home=x;e.aggro=Math.random()<.5;e.in=1}}
 // 远处清理
 for(const e of g.en.slice()){if(e.boss||e.camp||e.named)continue;if(Math.abs(e.x-p.x)>g.W*2.2){const i=g.en.indexOf(e);if(i>=0)g.en.splice(i,1)}}
 // 首领之地
 if(!g.lock)for(const L of WORLD.lairs){if(w.bossDone[L.bk])continue;if(p.x>L.x&&p.x<L.x+260){const gx=WORLD.gates.find(q=>q.x>L.x);const x0=Math.min(clamp(p.x-g.W*.3,0,WORLD.R-g.W),(gx?gx.x:WORLD.R)-g.W-10);g.lock=[x0,x0+g.W];W_.lair=L;for(const e of g.en.slice())if(!e.boss&&Math.abs(e.x-p.x)>g.W)g.en.splice(g.en.indexOf(e),1);bossIntro(g,L.bk,()=>{g.spawnBoss(L.bk,1,1);const b=g.boss;if(b){b.x=g.lock[1]-60;b.in=1;b.aggro=true}});break}}
 if(g.lock&&W_.lair&&g.stTime>0&&!g.en.some(e=>e.boss)&&W_.lairStarted){const L=W_.lair;W_.lair=null;W_.lairStarted=0;g.lock=null;$('boss').classList.add('hide');g.slowmo(1.2,.3);g.stamp('勝',g.cx(),LH*.42,'#fbbf24',80);if(L.re)remWin(g,L);else{w.bossDone[L.bk]=1;g.soulRun+=600+L.r*200;AU.awaken();
  if(L.bk==='kagero'){w.q.s5=2;g.soulRun+=1500;SV.charms.undying=1;toast('支线完成：镇压阳炎 · +1500 魂玉 · 获得护符「不屈之念」')}
  mainAdvance(g,L.bk);const okOut=STORY['B_'+L.bk+'_out'];if(okOut){setTimeout(()=>{g.state='TALK';$('ctl').classList.add('hide');talk(okOut,()=>{g.state='PLAY';$('ctl').classList.remove('hide')})},1500)}worldSave(g)}}
 // 物品拾取
 for(const it of WORLD.items){if(!itemLive(it,w)||Math.abs(it.x-p.x)>26||p.y<GY-40)continue;w.items[it.id]=1;
  if(it.k==='cache'){const v=250+regAt(it.x)*120;g.soulRun+=v;g.soul(it.x,GY-30,40);toast(`拾得魂玉匣 · +${v}`)}else{w.inv[it.k]=(w.inv[it.k]||0)+1;toast(it.k==='charm'?`拾得小夜的护身符（${w.inv.charm}/3）`:it.k==='flute'?'拾得与一的竹笛 · 带回给雪岭地藏旁的十藏':`拾得佛珠（${w.inv.bead}/5）`)}AU.play('clash',.4,1.6,0,.6);g.ring(it.x,GY-30,'#fde68a',60,3);saveSV()}
 // 遗魂：走到倒下处自动拾回
 if(w.drop&&Math.abs(w.drop.x-p.x)<30&&p.y>GY-60&&!p.dead)dropTake(g,w);
 // 交互对象
 let near=null,nd=60;const cand=WORLD.npcs.map(n=>({k:'npc',o:n,x:n.x})).concat(WORLD.shrines.map(s=>({k:'shrine',o:s,x:s.x})));if(w.q.s9===1)for(const L of WORLD.lamps)if(!w.lamps[L.id])cand.push({k:'lamp',o:L,x:L.x});for(const L of WORLD.lairs)if(w.bossDone[L.bk])cand.push({k:'lair',o:remObj(L),x:L.x+130});for(const S of WORLD.steles)cand.push({k:'stele',o:S,x:S.x});for(const c of cand){const d=Math.abs(c.x-p.x);if(d<nd){nd=d;near=c}}
 W_.near=near;const b=$('bAct');if(near&&!g.lock){if(b._k!==near.o.n){b._k=near.o.n;b.innerHTML=icon(near.k==='shrine'?'shinto-shrine':near.k==='lamp'?'paper-lantern':near.k==='lair'?'crossed-swords':near.k==='stele'?'tied-scroll':'conversation')+`<span>${near.k==='shrine'?'参拜':near.k==='lamp'?'点灯':near.k==='lair'?'再战':near.k==='stele'?'读碑':'交谈'}</span>`}b.classList.remove('hide')}else b.classList.add('hide');
 // 任务追踪
 const m=MAINQ[w.main];let s='';const tk=g.lock?null:sqTrack(w,p,!m);W_.tk=tk;if(g.lock)s=W_.trial?bamTrack():W_.duel?(W_.spar?'切磋 · 剑冢守·无名（不失魂玉）':'問刀 · 击败剑冢守·无名'):'击败首领';else if(tk){s=tk.x==null?'◇ '+tk.t:`◇ ${tk.t}|${sqReach(p.x,tk.x)?stepStr(tk.x-p.x):'结界封路'}`}else if(m){const gx=m.x,dx=gx-p.x;s=`◆ ${m.n}|${Math.abs(dx)<80?'就在附近':(dx>0?'▶ ':'◀ ')+Math.round(Math.abs(dx)/10)+' 步'}`;const gate=WORLD.gates.find(q=>!gateOpen(q));if(gate&&p.x>gate.x-300&&m.x>gate.x)s='结界封路 · 先完成本境的主线'}else if(w.q.s8===1){const dx=16450-p.x;s=`◇ 白鬓的刀穗 · 带回剑冢|${Math.abs(dx)<80?'就在附近':(dx>0?'▶ ':'◀ ')+Math.round(Math.abs(dx)/10)+' 步'}`}else s='自由游历 · 支线与营地';
 {const fl=WORLD.items.find(i=>i.k==='flute');if(!g.lock&&!tk&&itemLive(fl,w)&&Math.abs(fl.x-p.x)<900){const d=fl.x-p.x;s=`◇ 与一的竹笛|${Math.abs(d)<60?'就在脚下':(d>0?'▶ ':'◀ ')+Math.round(Math.abs(d)/10)+' 步'}`}}
 if(!g.lock&&!tk&&w.q.s9===1&&regAt(p.x)===3){const un=WORLD.lamps.filter(l=>!w.lamps[l.id]);if(un.length){const L=un.reduce((a,b)=>Math.abs(b.x-p.x)<Math.abs(a.x-p.x)?b:a),d=L.x-p.x;if(Math.abs(d)<700)s=`◇ 鬼门石灯笼 ${3-un.length}/3|${Math.abs(d)<60?'就在身边':(d>0?'▶ ':'◀ ')+Math.round(Math.abs(d)/10)+' 步'}`}else if(!m||regAt(m.x)!==3){const d=9760-p.x;s=`◇ 灯都亮了 · 回去找阿菊|${Math.abs(d)<80?'就在附近':(d>0?'▶ ':'◀ ')+Math.round(Math.abs(d)/10)+' 步'}`}}
 if(!g.lock&&w.drop)s=`◇ 拾回遗魂 · ${w.drop.v} 魂玉|${stepStr(w.drop.x-p.x)}`;
 const ob=$('obj');if(ob._s!==s){ob._s=s;const k=s.indexOf('|');if(k<0)ob.textContent=s;else{ob.innerHTML='<span class="on"></span><span class="od"></span>';ob.firstChild.textContent=s.slice(0,k);ob.lastChild.textContent=s.slice(k+1)}ob.classList.toggle('split',k>=0);ob.classList.remove('warn')}
 W_.saveT-=dt;if(W_.saveT<=0){W_.saveT=10;worldSave(g)}}
function bossIntro(g,bk,go){const L=STORY['B_'+bk+'_in']||STORY['B_'+bk];W_.lairStarted=0;const start=()=>{go();W_.lairStarted=1;g.stTime=0};if(L&&Array.isArray(L)){g.state='TALK';$('ctl').classList.add('hide');talk(L,()=>{g.state='PLAY';$('ctl').classList.remove('hide');start()})}else start()}
/* 敌人：未发现玩家时巡逻 */
function worldEnemyIdle(g,e,dt){if(g.mode!=='world'||e.aggro||e.boss)return false;const p=g.p,d=Math.abs(p.x-e.x);
 if(d<(e.ranged?430:340)||e.hc>0||e.post>0){e.aggro=true;if(e.ntip&&!e.met){e.met=1;{const w2=WS();(w2.nmet||(w2.nmet={}))[e.named]=1}e.st='RECOVER';e.stT=2.2;e.face=p.x>=e.x?1:-1;g.stamp('将',g.cx(),LH*.36,'#fdba74',46);AU.play('sheath',.7,.8);toast(e.rev?`<b>名将再临 · ${WORLD.named.find(n=>n.id===e.named).n}</b><br>${e.ntip}`:`<b>名将 · ${e.name}</b><br>${e.ntip}`)}g.text(e.x,GY-e.h-30,'！','#fbbf24',.8);for(const o of g.en)if(o.camp&&o.camp===e.camp)o.aggro=true;return false}
 e.pt=(e.pt||rand(1,3))-dt;if(e.pt<=0){e.pt=rand(2,4);e.pdir=Math.random()<.5?-1:Math.random()<.5?1:0}const tx=(e.home||e.x)+(e.pdir||0)*90;if(Math.abs(tx-e.x)>6){e.face=tx>e.x?1:-1;e.x+=e.face*e.sp*.3*dt}return true}
function worldKill(g,e){const w=WS();btyAdd('kill',e.x);if(e.duel){btyAdd('elite',e.x);duelWin(g,e);return}if(e.elite)btyAdd('elite',e.x);if(e.amb&&!g.en.some(o=>o.amb)){btyAdd('ambush',e.x);g.stamp('破',g.cx(),LH*.36,'#86efac',44);g.soulRun+=150}if(e.rev){btyAdd('named',e.x,e.named);const v=150+regAt(e.x)*50;g.soulRun+=v;g.stamp('讨',g.cx(),LH*.36,'#fca5a5',50);g.text(e.x,GY-e.h-30,'+'+v+' 魂玉','#67e8f9',.9);worldSave(g);return}if(e.named&&e.named!=='onimaru'){w.named[e.named]=1;worldGive(g,'steel');const v=400+regAt(e.x)*120;g.soulRun+=v;g.stamp('讨',g.cx(),LH*.36,'#fca5a5',50);toast(`讨伐「${e.name}」· +${v} 魂玉 · 玉钢`);worldSave(g);return}if(e.camp&&W_.active[e.camp]){const a=W_.active[e.camp];a.left--;if(a.left<=0){w.camps[e.camp]='done';(w.campsEver=w.campsEver||{})[e.camp]=1;btyAdd('camp',e.x);const c=WORLD.camps.find(c=>c.id===e.camp);g.stamp('制压',g.cx(),LH*.36,'#86efac',40);const v=200+c.r*120;g.soulRun+=v;toast(`营地「${c.n}」已制压 · +${v} 魂玉`);mainAdvance(g,e.camp);worldSave(g)}}
 if(e.named){w.named[e.named]=1;if(e.named==='onimaru'){worldGive(g,'steel');if(w.q.s2===1){w.q.s2=3}toast('讨伐「浪人头目·鬼丸」！回去告诉村长')}}
 if(e.elite&&!e.named&&Math.random()<.35)worldGive(g,'steel')}
/* ---------- 交互 ---------- */
function worldInteract(){const g=G;if(g.mode!=='world'||g.state!=='PLAY'||!W_.near)return;const n=W_.near,w=WS();g.p.vx=0;
 const T=(lines,cb)=>{g.state='TALK';$('ctl').classList.add('hide');talk(lines,()=>{g.state='PLAY';$('ctl').classList.remove('hide');cb&&cb()})};
 const C=(q,opts,cb)=>{g.state='TALK';$('ctl').classList.add('hide');talkChoice(q,opts,v=>{$('talk').classList.add('hide');g.state='PLAY';$('ctl').classList.remove('hide');cb(v)})};
 if(n.k==='shrine'){const s=n.o;w.shr[s.id]=1;w.lastShr=s.id;const p=g.p;p.hp=p.maxHp;p.gourd=p.maxGourd;p.em=p.maxEm;p.post=0;const banked=Math.round(g.soulRun);SV.soul+=banked;g.soulRun=0;
  for(const c in w.camps)if(w.camps[c]==='done'&&c!=='c0')delete w.camps[c];for(const id in W_.active)delete W_.active[id];for(const e of g.en.slice())if(!e.boss)g.en.splice(g.en.indexOf(e),1);
  AU.play('sheath',.9,1,0,.4);g.ring(s.x,GY-40,'#fde68a',120,4);worldSave(g);g.hud();
  const tp=WORLD.shrines.filter(x=>w.shr[x.id]&&x.id!==s.id);C(`${s.n} · 已休息${banked?`，存入 ${banked} 魂玉`:''}（营地敌人复活）`,[['继续上路','stay'],...tp.map(x=>['传送：'+x.n,'t'+x.id])],v=>{if(v[0]==='t'){const x=WORLD.shrines[+v.slice(1)];g.p.x=x.x+60;g.camX=clamp(g.p.x-g.W*.45,0,WORLD.R-g.W);w.lastShr=x.id;for(const e of g.en.slice())if(!e.boss)g.en.splice(g.en.indexOf(e),1);for(const id in W_.active)delete W_.active[id];worldRegion(g,true);AU.whoosh()}});return}
 if(n.k==='lamp'){lampLight(g,n.o);return}
 if(n.k==='stele'){steleRead(g,T,n.o);return}
 if(n.k==='lair'){const L=n.o.L,B=BOSSES[L.bk],R=remDay(w),bt=w.remBest[L.bk];if(g.en.some(e=>e.hp>0&&e.aggro&&Math.abs(e.x-g.p.x)<380)){toast('敌人就在近旁……先解决他们，再唤残魂');AU.tone(180,.25,'triangle',.04,140);return}
  C(`血月再战 · ${B.n}<div class="tsub">开场即第二形态 · 出手更快 · 血更厚<br>${R.won[L.bk]?'今日奖励已领':`今日首胜 +${REMR(L)} 魂玉`} · 落败不失魂玉${bt?`<br>最快 ${remFmt(bt)}`:''}</div>`,[['拔刀','go'],['离开','bye']],v=>{if(v==='go')remStart(g,L)});return}
 const id=n.o.id;
 if(id==='okiku'){okikuTalk(g,T);return}
 if(id==='take'){takeTalk(g,T,C);return}
 if(id==='kane'){kaneTalk(g,T,C);return}
 if(id==='teppo'){tpTalk(g,T,C);return}
 if(id==='gon'){gonTalk(g,T,C);return}
 if(id==='shoan'){shoanTalk(g,T,C);return}
 if(id==='elder'){if(w.main===0)T([['elder','营地就在村子东边，过了那片破船。清了它，结界才会散开。']]);
  else if(!w.q.s2)T([['elder','多亏了你……可还有个叫「鬼丸」的浪人头目，在竹林里拦路抢劫。'],['elder','他身强体壮，你要小心。'],['nar','接受支线：'+SIDEQ.s2.n]],()=>{w.q.s2=1;saveSV()});
  else if(w.q.s2===3)T([['elder','鬼丸死了？好，好啊！这是村里凑的谢礼。']],()=>{w.q.s2=2;g.soulRun+=600;toast('支线完成：讨伐鬼丸 · +600 魂玉');saveSV()});
  else T([['elder',MAINQ[w.main]?'继续往东走吧。'+MAINQ[w.main].n+'……苇名的命运就交给你了。':'血月退了。孩子们终于敢在晚上出门了。']]);return}
 if(id==='smith'){if(!w.q.s4){T([['smith','好刀！可惜钢不行。给我弄来三块玉钢，我替你重锻。'],['smith','玉钢？那些精锐武者身上偶尔会带着。'],['nar','接受支线：'+SIDEQ.s4.n]],()=>{w.q.s4=1;saveSV()});return}
  const opts=[['磨刀（本次游历攻击 +20%）· 300 携带魂玉','sharp'],['离开','bye']];if(w.q.s4===1&&w.inv.steel>=3)opts.unshift(['交出三块玉钢 · 重锻武器','steel']);
  C(`源五郎的锻炉（玉钢 ${w.inv.steel}/3）`,opts,v=>{if(v==='steel'){w.inv.steel-=3;w.q.s4=2;SV.weapons[SV.weapon]=Math.min(5,(SV.weapons[SV.weapon]||0)+1);g.wlvl=SV.weapons[SV.weapon];g.dmgMul*=1.12;AU.forge();setTimeout(()=>AU.forge(),220);setTimeout(()=>AU.forge(),440);toast('支线完成：武器锻造 +1');saveSV()}
   else if(v==='sharp'){if(w.sharp){toast('刀已经磨过了');return}if(g.soulRun<300){toast('携带的魂玉不足');return}g.soulRun-=300;w.sharp=1;g.dmgMul*=1.2;AU.forge();setTimeout(()=>AU.forge(),200);toast('刀刃锋利 · 攻击 +20%');saveSV()}});return}
 if(id==='merchant'){C(`阿竹的货摊（携带魂玉 ${Math.round(g.soulRun)}）`,[['补满回生葫芦 · 120','gourd'],['补满灵符 · 100','em'],['离开','bye']],v=>{const cost=v==='gourd'?120:v==='em'?100:0;if(!cost)return;if(g.soulRun<cost){toast('携带的魂玉不足（在地藏处存入的不能用）');return}g.soulRun-=cost;if(v==='gourd')g.p.gourd=g.p.maxGourd;else g.p.em=g.p.maxEm;AU.play('clash',.3,1.8);g.hud()});return}
 if(id==='sayo'){if(!w.q.s1)T([['sayo','哥哥……我把娘留给我的三枚护身符弄丢了。'],['sayo','好像是逃难时掉在村外和竹林里了……'],['nar','接受支线：'+SIDEQ.s1.n]],()=>{w.q.s1=1;saveSV()});
  else if(w.q.s1===1&&w.inv.charm>=3)T([['sayo','找到了！谢谢你……这个葫芦给你，是爹以前用的。']],()=>{w.q.s1=2;w.inv.charm-=3;w.gourdB=(w.gourdB||0)+1;g.p.maxGourd++;g.p.gourd=g.p.maxGourd;toast('支线完成：回生葫芦上限 +1');saveSV();g.hud()});
  else T([['sayo',w.q.s1===2?'有护身符陪着，我不怕了。':'还差 '+(3-w.inv.charm)+' 枚……拜托了。']]);return}
 if(id==='hermit'){if(!w.q.s3)T([['hermit','南无……施主身上杀气太重。'],['hermit','寺里的五颗佛珠散落在山门、鬼门、雪岭一带。若你带回来，我为你加持。'],['hermit','还有，竹林深处的妖狐祠里封着一只妖物「阳炎」。有胆量就去看看吧。'],['nar','接受支线：'+SIDEQ.s3.n+' / '+SIDEQ.s5.n]],()=>{w.q.s3=1;w.q.s5=w.q.s5||1;saveSV()});
  else if(w.q.s3===1&&w.inv.bead>=5)T([['hermit','五颗都回来了。好，这份加持你收下。']],()=>{w.q.s3=2;w.inv.bead-=5;w.hpB=(w.hpB||0)+1;g.p.maxHp++;g.p.hp=g.p.maxHp;toast('支线完成：生命上限 +1');saveSV();g.hud()});
  else T([['hermit',w.q.s3===2?'去吧。刀要斩的是心魔。':'佛珠还差 '+(5-w.inv.bead)+' 颗。']]);return}
 if(id==='board'){const B=worldBty();/* v79 告示行：任务名在左、进度+赏金在右，一行一条；可领赏的发金光，已领的变暗 */const opts=B.list.map((b,i)=>{const st=b.claimed?'done':b.prog>=b.goal?'rdy':'';return [`<span class="bn">${b.claimed?'✓':b.prog>=b.goal?'★':'◇'} ${btyName(b)}</span><span class="br">${b.claimed?'已领取':b.prog>=b.goal?`领赏 +${b.rw}`:`${Math.min(b.prog,b.goal)}/${b.goal} · ${b.rw} 魂玉`}</span>`,'x'+i,'bty'+(st?' '+st:'')]});opts.push(['离开','bye','bty bye']);C('悬赏告示 · 每日刷新（赏金直接存入）',opts,v=>{if(v[0]!=='x')return;const b=B.list[+v.slice(1)];if(b.claimed||b.prog<b.goal){toast('还没完成');return}b.claimed=1;SV.soul+=b.rw;saveSV();AU.forge();toast(`领取悬赏 +${b.rw} 魂玉（已存入）`)});return}
 if(id==='jubei'){if(!w.q.s6)T([['jubei','……别过来。我早就不是赤备的人了。'],['jubei','我和弟弟与一逃出焰鬼的军营，想翻过雪岭回家。'],['jubei','就在东边的雪原上，那个女人——雪女白雪——把与一埋进了风雪里。'],['jubei','我这条腿断了，走不动。他的竹笛还落在那里……那是娘留给他的。'],['jubei','求你，替我把它带回来。'],['nar','接受支线：'+SIDEQ.s6.n+' · 竹笛在白雪盘踞的雪原（东边），须先斩杀白雪']],()=>{w.q.s6=1;saveSV()});
  else if(w.q.s6===1&&w.inv.flute>=1)T([['jubei','这是……与一的笛子。'],['jubei','让我吹一次吧。他总说我吹得比他难听。']],()=>{w.q.s6=2;w.inv.flute=0;w.emB=(w.emB||0)+1;g.p.maxEm++;g.p.em=g.p.maxEm;g.soulRun+=800;saveSV();g.hud();g.state='WAIT';fluteSong(g,n.o.x);
   setTimeout(()=>{if(g.mode!=='world'||g.state!=='WAIT'){toast('支线完成：灵符上限 +1 · +800 魂玉');return}T([['nar','笛声顺着雪岭飘远。风雪，像是停了一瞬。'],['jubei','……谢谢你。这些灵符是我从军营里带出来的，留给用得上的人吧。'],['jubei','等腿好了，我就回家，替与一看看娘。']],()=>toast('支线完成：灵符上限 +1 · +800 魂玉'))},3400)});
  else if(!w.q.s12)jbIntro(g,T,C);
  else C('十藏拨了拨火，把稽古枪横在膝上。',[['拔刀 · 听枪','go'],['闲谈','chat'],['离开','bye']],v=>{if(v==='go')jbAsk(g,C);else if(v==='chat')T([['jubei',w.q.s6===2?'笛子我收好了。等雪停了就动身。':w.named.shirayuki?'白雪死了？那笛子应该就落在她盘踞的雪地上……再往东一点。':'白雪就在东边的雪原上。小心她的刀，比风雪还冷。']])});return}
 if(id==='mumei'){const K=DUELK[g.school]||DUELK.none,pn=g.school?PATHS[g.school].name:'';
   if(s8Ready()){T(s8Lines(),()=>s8Done(g));return}
   if(w.q.s8===2){C('无名坐在剑冢前擦刀。「想练刀？」',[['切磋 · 无名（胜 +400 魂玉）','go'],['改日再来','bye']],v=>{if(v==='go')duelStart(g,n.o,1)});return}
   if(w.q.s7===2){T([['mumei','刀冢里多了一把空鞘——是我的。去天守吧。']]);return}
   const ask=()=>C('无名按住刀柄，等你拔刀。',[['拔刀 · 问刀','go'],['改日再来','bye']],v=>{if(v==='go')duelStart(g,n.o);else{w.q.s7=w.q.s7||1;saveSV()}});
   if(!w.q.s7)T([['mumei','……又一个提着刀的人。'],['mumei','这里是剑冢。插在这里的每一把刀，主人都输给了我。'],['mumei',(pn?`你修的是${pn}。`:'')+K.say],['nar','支线：'+SIDEQ.s7.n+' · 胜者可得本流派真传一式']],ask);
   else T([['mumei','刀磨好了？那就再来。']],ask);return}
 if(id==='fox'){if(w.bossDone.kagero){T([['nar','祠里只剩一缕余烬。']]);return}C('妖狐祠里传来笑声……要拔刀进去吗？',[['拔刀','go'],['离开','bye']],v=>{if(v!=='go')return;const x0=clamp(g.p.x-g.W*.3,0,WORLD.R-g.W);g.lock=[x0,x0+g.W];W_.lair={bk:'kagero',x:g.p.x,r:1};for(const e of g.en.slice())if(!e.boss)g.en.splice(g.en.indexOf(e),1);bossIntro(g,'kagero',()=>{g.spawnBoss('kagero',.9,1);if(g.boss){g.boss.x=g.lock[1]-60;g.boss.in=1}})});return}}
/* 剑冢：土丘上斜插着输家的刀，刀穗随风摆动 */
function swordMound(c,x,t){const b=GY+4;c.fillStyle=WCOL;c.beginPath();c.moveTo(x-40,b);c.quadraticCurveTo(x+60,b-46,x+160,b);c.fill();
 const sw=[[-10,-.32,64],[18,-.12,72],[44,.08,80],[70,-.2,66],[96,.22,74],[122,.34,58],[30,.4,50],[84,-.4,52]];for(const[dx,a,h]of sw){const bx=x+dx,by=b-Math.max(4,30-Math.abs(dx-60)*.45);c.save();c.translate(bx,by);c.rotate(a);
  c.fillStyle='rgba(150,160,180,.55)';c.fillRect(-1.5,-h,3,h);c.fillStyle=WCOL;c.fillRect(-7,-h-2,14,4);c.fillRect(-2,-h-18,4,16);c.fillStyle=`rgba(190,30,40,${.55+.1*Math.sin(t*2+dx)})`;c.fillRect(1,-h-14+Math.sin(t*2.2+dx)*2,2+Math.sin(t*1.7+dx)*1.5,10);if(dx===44&&WS().q.s8===2){c.fillStyle='rgba(241,245,249,.9)';c.beginPath();c.shadowColor='rgba(226,232,240,.8)';c.shadowBlur=8;c.moveTo(3,-h-15);c.quadraticCurveTo(10+Math.sin(t*1.6)*3,-h,6+Math.sin(t*2.1)*5,-h+22);c.lineTo(0,-h+20);c.quadraticCurveTo(4,-h-2,-2,-h-14);c.fill();c.shadowBlur=0;c.fillStyle='#f8fafc';c.fillRect(-2,-h-18,7,4)}c.restore()}
 c.fillStyle=WCOL;c.fillRect(x-58,b-44,16,44);c.fillRect(x-62,b-48,24,6);c.fillStyle='rgba(203,213,225,.5)';c.font='900 10px SBSerif,serif';c.textAlign='center';c.fillText('剑',x-50,b-30);c.fillText('冢',x-50,b-17)}
/* 十藏的笛声：尺八式五声音阶，轻柔不刺耳 */
function fluteSong(g,x){const N=[[587,0,.55],[698,.55,.4],[784,.95,.8],[698,1.8,.35],[587,2.15,.5],[523,2.65,1.1]];for(const[f,d,l]of N){AU.tone(f,l+.15,'sine',.07,f*.985,d);AU.tone(f/2,l+.1,'triangle',.025,null,d);setTimeout(()=>{if(g.mode==='world')g.text(x+rand(-18,18),GY-118,'〜','#bae6fd',1.4)},d*1000)}}
function emberFire(c,x,t){const b=GY+4;c.fillStyle=WCOL;c.fillRect(x-12,b-4,24,4);c.save();c.globalCompositeOperation='lighter';const f=.75+.25*Math.sin(t*9+x);const gr=c.createRadialGradient(x,b-8,2,x,b-8,54);gr.addColorStop(0,`rgba(255,140,50,${.32*f})`);gr.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=gr;c.fillRect(x-54,b-62,108,66);c.fillStyle=`rgba(255,180,80,${.8*f})`;c.beginPath();c.moveTo(x-6,b-3);c.quadraticCurveTo(x,b-20*f,x+6,b-3);c.fill();c.restore()}
/* ---------- 支线追踪 ----------
 六境图里点一条进行中的支线即可追踪：目标栏改为 ◇ 指向它的下一步（找物品 / 打谁 / 回去交给谁），完成或失效后自动回到主线。
 主线全部完成后，若未选择，默认追踪第一条进行中的支线。物品优先指向不被结界挡住的那一个。 */
function stepStr(dx){return Math.abs(dx)<80?'就在附近':(dx>0?'▶ ':'◀ ')+Math.round(Math.abs(dx)/10)+' 步'}
function sqReach(a,b){const lo=Math.min(a,b),hi=Math.max(a,b);return !WORLD.gates.some(q=>!gateOpen(q)&&q.x>lo&&q.x<hi)}
function sqActive(w){return Object.keys(SIDEQ).filter(k=>w.q[k]&&w.q[k]!==2)}
function sqTarget(w,k,px){const q=w.q[k];if(!q||q===2)return null;const inv=w.inv;
 const near=(xs)=>{if(!xs.length)return null;const r=xs.filter(x=>sqReach(px,x)),L=r.length?r:xs;return L.reduce((a,b)=>Math.abs(b-px)<Math.abs(a-px)?b:a)};
 const item=kd=>near(WORLD.items.filter(i=>i.k===kd&&itemLive(i,w)).map(i=>i.x));
 switch(k){
  case's1':return inv.charm>=3?{t:'护身符齐了 · 回村交给小夜',x:1650}:{t:`小夜的护身符 ${inv.charm}/3`,x:item('charm')};
  case's2':return q===3?{t:'鬼丸已死 · 回报村长',x:950}:{t:'讨伐浪人头目·鬼丸',x:4250};
  case's3':return inv.bead>=5?{t:'佛珠齐了 · 回寺交给空也',x:7150}:{t:`散落的佛珠 ${inv.bead}/5`,x:item('bead')};
  case's4':return inv.steel>=3?{t:'玉钢齐了 · 回去找源五郎',x:1180}:{t:`玉钢 ${inv.steel}/3 · 精锐掉落`,x:null};
  case's5':return{t:'镇压妖狐祠的阳炎',x:5050};
  case's6':{if(inv.flute>=1)return{t:'竹笛带回给十藏',x:13330};const f=item('flute');return f!=null?{t:'与一的竹笛',x:f}:{t:'先讨伐雪女·白雪 · 竹笛在她身边',x:14650}}
  case's7':return{t:'剑冢问刀 · 胜过无名',x:16450};
  case's8':return{t:'白鬓的刀穗 · 带回剑冢',x:16450};
  case's9':{const un=WORLD.lamps.filter(l=>!w.lamps[l.id]);return un.length?{t:`鬼门石灯笼 ${3-un.length}/3`,x:near(un.map(l=>l.x))}:{t:'灯都亮了 · 回去找阿菊',x:9760}}
  case's10':return{t:'斩竹 · 伊作的试刀场',x:3800};
  case's11':return{t:'弹钟 · 废寺钟楼',x:6830};
  case's12':return{t:'听枪 · 雪岭篝火旁的十藏',x:JB.x};
  case's13':return{t:'避弹 · 鬼门物见橹下的铁斋',x:TP.x};
  case's14':return{t:'踏头 · 天守下的权六',x:ST.x};
  case's15':return{t:'试奥义 · 渔村的老剑士松庵',x:AO.x}}
 return null}
// 当前追踪的支线目标；追踪的支线已完成/失效时清掉，回到主线
function sqTrack(w,p,mainDone){if(w.trk&&(!w.q[w.trk]||w.q[w.trk]===2))w.trk=null;const k=w.trk||(mainDone?sqActive(w)[0]:null);return k?sqTarget(w,k,p.x):null}
/* ---------- 地图 ---------- */
function worldMap(){const g=G;if(g.mode!=='world'||g.state!=='PLAY')return;g.state='PAUSE';const w=WS();const el=$('wmap');const pct=x=>(x/WORLD.R*100).toFixed(2)+'%';
 const mk=[];WORLD.shrines.forEach(s=>mk.push(`<i class="m sh${w.shr[s.id]?' on':''}" style="left:${pct(s.x)}" title="${s.n}">⛩</i>`));WORLD.camps.forEach(c=>mk.push(`<i class="m cp${w.camps[c.id]==='done'?' done':''}" style="left:${pct(c.x)}">⚑</i>`));WORLD.lairs.forEach(L=>mk.push(`<i class="m bs${w.bossDone[L.bk]?' done':''}" style="left:${pct(L.x)}">☠</i>`));// 手机上一格只有约 100 px：挨得近的人物（渔村四五个）合成一个标记，取最要紧的（? > ! > ●），多人时右下角标人数
 {const bw=Math.min(760,innerWidth*.92),gap=14/bw*WORLD.R,ns=WORLD.npcs.map(n=>({x:n.x,q:questMark(n.id)})).sort((a,b)=>a.x-b.x),cl=[];
  for(const n of ns){const L=cl[cl.length-1];if(L&&n.x-L.x1<gap){L.a.push(n);L.x1=n.x}else cl.push({a:[n],x1:n.x})}
  for(const C of cl){const x=(C.a[0].x+C.x1)/2,q=C.a.some(n=>n.q==='?')?'?':C.a.some(n=>n.q==='!')?'!':'',nq=q?C.a.filter(n=>n.q).length:C.a.length;
   mk.push(`<i class="m np${q?' q':''}" style="left:${pct(x)}">${q||'●'}${nq>1?`<sub>${nq}</sub>`:''}</i>`)}}
 const m=MAINQ[w.main];const tk=sqTrack(w,g.p,!m),trk=w.trk||(!m&&sqActive(w)[0])||null;if(tk&&tk.x!=null)mk.push(`<i class="m qs" style="left:${pct(tk.x)}">◇</i>`);else if(m)mk.push(`<i class="m qt" style="left:${pct(m.x)}">◆</i>`);if(w.drop){const qx=tk&&tk.x!=null?tk.x:m?m.x:-1e9,hi=Math.abs(qx-w.drop.x)<16/Math.min(760,innerWidth*.92)*WORLD.R;mk.push(`<i class="m sl${hi?' hi':''}" style="left:${pct(w.drop.x)}">魂</i>`)}{const rv=revNm(w),nm=rv&&WORLD.named.find(n=>n.id===rv);if(nm){const qx=tk&&tk.x!=null?tk.x:m?m.x:-1e9,G2=16/Math.min(760,innerWidth*.92)*WORLD.R,hi=Math.abs(qx-nm.x)<G2||(w.drop&&Math.abs(w.drop.x-nm.x)<G2);mk.push(`<i class="m nm${hi?' hi':''}" style="left:${pct(nm.x)}">将</i>`)}}mk.push(`<i class="m me" style="left:${pct(g.p.x)}">▲</i>`);
 const sqE=Object.entries(SIDEQ),sqD=sqE.filter(([k])=>w.q[k]===2).map(([,q])=>q.n.split('：')[0]);
 // 进行中的支线逐条列出；已完成的收成一行（最多两行），支线多了也不会把「返回」挤出手机屏幕
 const sq=(sqE.filter(([k])=>w.q[k]&&w.q[k]!==2).map(([k,q])=>`<button class="sqr${trk===k?' on':''}" data-k="${k}">◇ ${q.n}${q.need?`（${Math.min(w.inv[q.need[0]]||0,q.need[1])}/${q.need[1]}）`:''}<small>奖励：${q.rw}</small><em>${trk===k?'追踪中':'追踪'}</em></button>`).join('')+(sqD.length?`<div class="okl">✓ 已完成 ${sqD.length} 条 <span>· ${sqD.join(' · ')}</span></div>`:''))||'<div style="color:#888">与图上标「!」的人交谈来接取支线。</div>';
 const anyTp=WORLD.shrines.some(x=>w.shr[x.id]);
 el.innerHTML=`<h2 class="serif">苇名 · 六境图</h2><div class="wtph">${anyTp?'点选亮着 <b>⛩</b> 的地域，可传送到那里的地藏':'在地藏处歇息过，就能从这张图传送过去'}</div><div class="wbar">${WORLD.regions.map((r,i)=>`<div class="rg${regAt(g.p.x)===i?' cur':''}${w.shr[i]?' tp':''}" data-i="${i}" role="button"><span>${r.n}</span></div>`).join('')}${mk.join('')}</div>
 <div class="wq"><div><b class="serif">主线</b>${m?`<button class="sqr${trk?'':' on'}" data-k="">◆ ${m.n}<em>${trk?'追踪':'追踪中'}</em></button>`:'<div>✓ 六境首领尽数讨平</div>'}<div style="color:#aaa;font-size:11px">首领 ${Object.keys(w.bossDone).length}/6 · 营地制压 ${Object.values(w.camps).filter(v=>v==='done').length}/${WORLD.camps.length}</div></div><div><b class="serif">支线</b>${sq}</div>
 <div><b class="serif">行囊</b><div>护身符 ${w.inv.charm} · 佛珠 ${w.inv.bead} · 玉钢 ${w.inv.steel}${w.inv.flute?' · 与一的竹笛':''}${w.q.s8===1?' · 白鬓的刀穗':''}</div><div>携带魂玉 ${Math.round(g.soulRun)}（死亡会遗失一半，到地藏处存入）</div><div class="stl">残碑 ${stelesRead(w)}/${WORLD.steles.length}${stelesRead(w)<WORLD.steles.length?' · 六境各有一块，走近按「读碑」':' · 碑文已读尽'}</div>${w.drop?`<div class="sld">遗魂 ${w.drop.v} 魂玉 · 在${WORLD.regions[regAt(w.drop.x)].n}（图上「魂」）· 走过去即可拾回，再倒下就散了</div>`:''}</div></div>
 <div class="row2"><button class="bigbtn" id="wmClose">返回</button><button class="smallbtn" id="wmLeave">离开大世界</button></div>`;
 el.querySelectorAll('.sqr').forEach(b=>b.onclick=()=>{const k=b.dataset.k||null;if(!k&&!m)return;w.trk=k;saveSV();AU.play('clash',.25,1.8,0,.3);const cur=w.trk||(!m&&sqActive(w)[0])||'';el.querySelectorAll('.sqr').forEach(o=>{const on=(o.dataset.k||'')===cur;o.classList.toggle('on',on);o.querySelector('em').textContent=on?'追踪中':'追踪'});const t2=sqTrack(w,g.p,!m),qs=el.querySelector('.m.qs'),qt=el.querySelector('.m.qt');if(qs)qs.remove();if(qt)qt.remove();const bar=el.querySelector('.wbar'),i=document.createElement('i');if(t2&&t2.x!=null){i.className='m qs';i.textContent='◇';i.style.left=pct(t2.x)}else if(m){i.className='m qt';i.textContent='◆';i.style.left=pct(m.x)}if(i.className)bar.appendChild(i);$('obj')._s=null});
 el.querySelectorAll('.wbar .rg').forEach(c=>c.onclick=()=>wmTpAsk(g,el,+c.dataset.i));
 el.classList.remove('hide');$('wmClose').onclick=()=>{el.classList.add('hide');g.state='PLAY'};$('wmLeave').onclick=()=>{el.classList.add('hide');g.state='PLAY';worldLeave()}}
/* 六境图传送：点选已歇息过的地藏所在地域 → 确认 → 传送（不休息、不存魂玉、不复活营地；战斗中/封锁时不可） */
function wmTpBlock(g){const p=g.p;if(g.lock||g.boss||W_.lair||W_.trial||W_.duel||W_.bamRest)return '此地正被封锁，打完再走';if(g.en.some(e=>e.hp>0&&e.aggro&&Math.abs(e.x-p.x)<380))return '敌人就在近旁，先解决眼前的人';return ''}
function wmTpAsk(g,el,i){const w=WS(),s=WORLD.shrines[i],R=WORLD.regions[i];let sh=el.querySelector('.wtps');if(!sh){sh=document.createElement('div');sh.className='wtps';el.appendChild(sh)}
 const close=()=>{sh.remove()},near=Math.abs(g.p.x-(s.x+60))<300,why=!w.shr[s.id]?`尚未在「${s.n}」歇息过<br><small>先走到${R.n}的地藏处歇息一次</small>`:near?`你就在「${s.n}」附近`:wmTpBlock(g);
 sh.innerHTML=`<div class="box"><b class="serif">${why?R.n:'传送至 · '+s.n}</b><p>${why||`<small>只是赶路：不会歇息，营地不复活，携带的魂玉仍在身上</small>`}</p><div class="row2">${why?'':'<button class="bigbtn" id="wmTpGo">传送</button>'}<button class="smallbtn" id="wmTpNo">${why?'知道了':'取消'}</button></div></div>`;
 AU.play('clash',.2,1.8,0,.3);sh.onclick=e=>{if(e.target===sh)close()};sh.querySelector('#wmTpNo').onclick=close;const go=sh.querySelector('#wmTpGo');if(go)go.onclick=()=>{close();el.classList.add('hide');g.state='PLAY';wmTpGo(g,s)}}
function wmTpGo(g,s){const p=g.p,w=WS();if(wmTpBlock(g))return;p.x=s.x+60;p.y=GY;p.vx=0;p.vy=0;p.face=1;g.camX=clamp(p.x-g.W*.45,0,WORLD.R-g.W);
 for(const e of g.en.slice())if(!e.boss)g.en.splice(g.en.indexOf(e),1);for(const id in W_.active)delete W_.active[id];W_.spawnT=Math.max(W_.spawnT||0,5);W_.near=null;
 worldRegion(g,true);AU.whoosh();g.ring(p.x,GY-40,'#fde68a',90,3);w.pos=p.x;worldSave(g);toast(`传送 · ${s.n}`)}
/* ---------- 绘制 ---------- */
const WCOL='rgba(8,6,12,.92)';
function house(c,x,t,lit){const b=GY+4;c.fillStyle=WCOL;c.fillRect(x-70,b-70,140,70);c.beginPath();c.moveTo(x-95,b-66);c.quadraticCurveTo(x,b-84,x+95,b-66);c.lineTo(x+70,b-112);c.lineTo(x-70,b-112);c.closePath();c.fill();c.fillRect(x-74,b-118,148,8);
 c.fillStyle='rgba(60,40,30,.6)';for(let i=-3;i<=3;i++)c.fillRect(x+i*20-1,b-108,2,40);c.strokeStyle='rgba(180,190,230,.28)';c.lineWidth=1.2;c.beginPath();c.moveTo(x-95,b-66);c.quadraticCurveTo(x,b-84,x+95,b-66);c.moveTo(x-74,b-118);c.lineTo(x+74,b-118);c.moveTo(x+70,b-70);c.lineTo(x+70,b);c.stroke();
 if(lit){const f=.55+.12*Math.sin(t*3+x);c.fillStyle=`rgba(255,170,80,${f})`;c.fillRect(x-48,b-52,26,22);c.fillRect(x+22,b-52,26,22);c.fillStyle='rgba(20,10,8,.9)';c.fillRect(x-36,b-52,2,22);c.fillRect(x+34,b-52,2,22);const g=c.createRadialGradient(x,b-40,4,x,b-40,90);g.addColorStop(0,`rgba(255,150,60,${f*.22})`);g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(x-90,b-130,180,140)}
 c.fillStyle=WCOL;c.fillRect(x+86,b-56,4,56);c.fillRect(x+80,b-72,16,16);c.fillStyle=`rgba(255,120,60,${.5+.15*Math.sin(t*7+x)})`;c.fillRect(x+83,b-69,10,10)}
function shrine(c,x,t,on){const b=GY+4;c.fillStyle=WCOL;c.fillRect(x-30,b-58,6,58);c.fillRect(x+24,b-58,6,58);c.beginPath();c.moveTo(x-44,b-58);c.quadraticCurveTo(x,b-64,x+44,b-58);c.lineTo(x+40,b-50);c.lineTo(x-40,b-50);c.fill();c.fillRect(x-36,b-44,72,5);
 c.beginPath();c.ellipse(x,b-14,10,14,0,0,7);c.fill();c.beginPath();c.arc(x,b-32,7,0,7);c.fill();c.fillStyle='rgba(160,30,40,.8)';c.fillRect(x-9,b-24,18,6);
 const f=.6+.2*Math.sin(t*5+x);c.fillStyle=`rgba(255,200,100,${f})`;c.fillRect(x-20,b-12,3,6);c.fillRect(x+17,b-12,3,6);const g=c.createRadialGradient(x,b-20,2,x,b-20,on?120:70);g.addColorStop(0,on?`rgba(255,210,120,${.3*f})`:`rgba(255,180,90,${.15*f})`);g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(x-120,b-140,240,150)}
function camp(c,x,t,done,r){const b=GY+4;c.fillStyle=WCOL;for(const dx of[-150,-110,110,150]){c.beginPath();c.moveTo(dx+x-6,b);c.lineTo(dx+x,b-46);c.lineTo(dx+x+6,b);c.fill()}
 c.beginPath();c.moveTo(x-90,b);c.lineTo(x-55,b-56);c.lineTo(x-20,b);c.fill();c.beginPath();c.moveTo(x+30,b);c.lineTo(x+70,b-64);c.lineTo(x+110,b);c.fill();
 const col=['#b91c1c','#7c3aed','#ca8a04','#dc2626','#1d4ed8','#e11d48'][r];for(const dx of[-128,128]){c.fillStyle=WCOL;c.fillRect(x+dx,b-110,3,110);c.fillStyle=col;c.globalAlpha=done?.35:.85;c.beginPath();c.moveTo(x+dx+3,b-108);c.lineTo(x+dx+22+Math.sin(t*3+dx)*3,b-104);c.lineTo(x+dx+20+Math.sin(t*3+dx)*3,b-60);c.lineTo(x+dx+3,b-62);c.fill();c.globalAlpha=1}
 if(!done){const f=.7+.3*Math.sin(t*11+x);c.save();c.globalCompositeOperation='lighter';const g=c.createRadialGradient(x,b-10,2,x,b-10,70);g.addColorStop(0,`rgba(255,140,40,${.45*f})`);g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(x-70,b-80,140,90);c.fillStyle=`rgba(255,190,80,${f})`;c.beginPath();c.moveTo(x-8,b);c.quadraticCurveTo(x,b-26*f,x+8,b);c.fill();c.restore()}}
function gateFx(c,x,t,open,q){const b=GY+4;c.fillStyle=WCOL;c.fillRect(x-62,b-150,12,150);c.fillRect(x+50,b-150,12,150);c.beginPath();c.moveTo(x-92,b-152);c.quadraticCurveTo(x,b-140,x+92,b-152);c.lineTo(x+88,b-138);c.quadraticCurveTo(x,b-128,x-88,b-138);c.fill();c.fillRect(x-70,b-122,140,8);
 if(!open){c.save();c.globalCompositeOperation='lighter';for(let i=0;i<3;i++){const a=.18+.08*Math.sin(t*2+i);const g=c.createLinearGradient(x-50,0,x+50,0);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(.5,`rgba(168,85,247,${a})`);g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(x-50,b-140,100,140)}c.strokeStyle='rgba(216,180,254,.6)';c.lineWidth=1;for(let i=0;i<6;i++){const y=b-((t*40+i*24)%140);c.beginPath();c.moveTo(x-40,y);c.lineTo(x+40,y);c.stroke()}c.restore();c.save();c.globalAlpha=gateLblA(c,q||{},x,b-160);c.fillStyle='#e9d5ff';c.font='900 11px SBSerif,serif';c.textAlign='center';c.fillText('结 界',x,b-160);c.restore()}}
/* v55 区域横幅（「赤鬼之门」等，约 2 秒）的文字带与金红线正好横过「结 界」字样时，字样淡到很浅，横幅读得清；横幅淡出后再淡回来。q._lr 记下本帧字样的屏幕矩形（测试用） */
function gateLblA(c,q,x,y){const m=c.getTransform(),k=(G.dpr||1)*(G.S||1),X=(m.a*x+m.c*y+m.e)/k,Y=(m.b*x+m.d*y+m.f)/k,z=m.a/k,r=[X-18*z,Y-11*z,X+18*z,Y+3*z];let hit=false;for(const st of G.stamps||[]){const R=st._r;if(st.banner&&R&&st.life>0&&Math.min(R[2],r[2])-Math.max(R[0],r[0])>1&&Math.min(R[3],r[3])-Math.max(R[1],r[1])>1){hit=true;break}}
 const to=hit?.12:1,a0=q._la===undefined?1:q._la,K=G._tagK||.3;q._la=a0+(to-a0)*K;if(Math.abs(q._la-to)<.01)q._la=to;q._lr=r.concat([q._la,hit?1:0]);return q._la}
function lairFx(c,L,t,done){const b=GY+4,x=L.x+130;if(done){if(G.lock)return;const fy=b-46+Math.sin(t*1.6+x)*5,a=.55+.12*Math.sin(t*1.1+x);c.save();c.globalCompositeOperation='lighter';const g=c.createRadialGradient(x,fy,2,x,fy,54);g.addColorStop(0,`rgba(248,113,113,${.30*a})`);g.addColorStop(.4,`rgba(190,18,60,${.12*a})`);g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(x-54,fy-54,108,108);c.fillStyle=`rgba(254,202,202,${.7*a})`;c.beginPath();c.ellipse(x,fy,4,7,0,0,7);c.fill();c.restore();return}c.save();c.globalCompositeOperation='lighter';const g=c.createRadialGradient(x,b-60,10,x,b-60,260);g.addColorStop(0,`rgba(225,29,72,${.12+.05*Math.sin(t*2)})`);g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(x-260,b-300,520,320);c.restore();
 c.fillStyle='rgba(30,4,8,.9)';c.font='900 13px SBSerif,serif';c.textAlign='center';if(!G.lock){c.fillStyle='#fca5a5';c.fillText('☠ '+(BOSSES[L.bk]?BOSSES[L.bk].n:'')+' 之地',L.x,b-150)}}
const ITN={charm:'护身符',bead:'佛珠',cache:'魂玉匣',flute:'竹笛'},ITC={charm:'#fda4af',bead:'#fde68a',cache:'#5eead4',flute:'#bae6fd'},ITR={charm:'253,164,175',bead:'253,230,138',cache:'94,234,212',flute:'186,230,253'};
function item(c,it,t){const b=GY-24+Math.sin(t*3+it.x)*4,x=it.x,col=ITC[it.k],rgb=ITR[it.k],top=GY-(it.k==='flute'?230:170);
 // 光柱：从地面升起，高过底部按钮区，手机小屏上也能远远看见
 c.save();c.globalCompositeOperation='lighter';const sh=c.createLinearGradient(0,top,0,GY+4);sh.addColorStop(0,`rgba(${rgb},0)`);sh.addColorStop(1,`rgba(${rgb},${.14+.05*Math.sin(t*2+x)})`);c.fillStyle=sh;c.fillRect(x-12,top,24,GY+4-top);c.fillStyle=`rgba(${rgb},.35)`;c.fillRect(x-.75,top+20,1.5,GY-top-40);
 const g=c.createRadialGradient(x,b,1,x,b,26);g.addColorStop(0,col);g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.globalAlpha=.7+.3*Math.sin(t*5+x);c.fillRect(x-26,b-26,52,52);c.restore();
 c.fillStyle=col;c.beginPath();if(it.k==='cache')c.rect(x-7,b-5,14,10);else if(it.k==='flute'){c.save();c.translate(x,b);c.rotate(-.5);c.rect(-11,-1.5,22,3);c.restore()}else c.arc(x,b,4,0,7);c.fill();
 // 浮空名牌（近身时淡出，免得挡住人物）
 const d=Math.abs(G.p.x-x),a=clamp((d-40)/80,0,1);if(a>0){const ly=GY-156+Math.sin(t*2.4+x)*3;c.save();c.globalAlpha=a;c.fillStyle=col;c.beginPath();c.moveTo(x,ly-7);c.lineTo(x+5,ly-2);c.lineTo(x,ly+3);c.lineTo(x-5,ly-2);c.fill();c.font='900 10px SBSerif,serif';c.textAlign='center';c.lineWidth=3;c.strokeStyle='rgba(0,0,0,.85)';c.strokeText(ITN[it.k],x,ly-11);c.fillStyle='#f5f5f4';c.fillText(ITN[it.k],x,ly-11);c.restore()}}
function prop(c,o,t){const x=o.x,b=GY+4,s=o.s,F=WCOL;c.fillStyle=F;c.strokeStyle=F;
 switch(o.k){
 case'bamboo':for(let i=0;i<4;i++){const bx=x+(i-1.5)*14*s,h=(220+o.v*120+i*25)*s,sw=Math.sin(t*.8+i+x)*5;c.lineWidth=5-i*.6;c.beginPath();c.moveTo(bx,b);c.quadraticCurveTo(bx,b-h*.6,bx+sw,b-h);c.stroke();for(let k=1;k<6;k++){const ky=b-h*k/6;c.fillRect(bx-3+sw*k/6,ky,7,2)}c.beginPath();c.ellipse(bx+sw+8,b-h+6,12,3,-.4,0,7);c.ellipse(bx+sw-8,b-h+14,12,3,.4,0,7);c.fill()}break;
 case'toro':c.fillRect(x-4*s,b-34*s,8*s,34*s);c.fillRect(x-12*s,b-46*s,24*s,12*s);c.beginPath();c.moveTo(x-17*s,b-46*s);c.lineTo(x,b-58*s);c.lineTo(x+17*s,b-46*s);c.fill();c.fillRect(x-10*s,b-6,20*s,6);{const f=.5+.15*Math.sin(t*4+x);c.fillStyle=`rgba(255,190,100,${f})`;c.fillRect(x-5*s,b-43*s,10*s,6*s)}break;
 case'grave':for(let i=0;i<3;i++){const gx=x+(i-1)*22*s,h=(26+((i*7+o.v*10)%12))*s;c.fillRect(gx-6*s,b-h,12*s,h);c.beginPath();c.arc(gx,b-h,6*s,Math.PI,0);c.fill()}break;
 case'sotoba':for(let i=0;i<5;i++){const gx=x+(i-2)*7*s,h=(40+i%2*12)*s;c.beginPath();c.moveTo(gx-2.5,b);c.lineTo(gx-2.5,b-h);c.lineTo(gx,b-h-5);c.lineTo(gx+2.5,b-h);c.lineTo(gx+2.5,b);c.fill()}break;
 case'pagoda':for(let k=0;k<3;k++){const y=b-k*46*s,wd=(70-k*14)*s;c.fillRect(x-wd*.35,y-40*s,wd*.7,40*s);c.beginPath();c.moveTo(x-wd*.7,y-36*s);c.quadraticCurveTo(x,y-46*s,x+wd*.7,y-36*s);c.lineTo(x+wd*.45,y-48*s);c.lineTo(x-wd*.45,y-48*s);c.fill()}c.fillRect(x-1.5,b-160*s,3,30*s);break;
 case'boat':c.beginPath();c.moveTo(x-60*s,b-18*s);c.quadraticCurveTo(x,b+4,x+60*s,b-22*s);c.lineTo(x+48*s,b-8);c.lineTo(x-48*s,b-6);c.fill();c.fillRect(x-2,b-80*s,3,64*s);c.globalAlpha=.6;c.beginPath();c.moveTo(x,b-78*s);c.lineTo(x+34*s,b-30*s);c.lineTo(x,b-28*s);c.fill();c.globalAlpha=1;break;
 case'post':case'net':c.fillRect(x-30*s,b-60*s,4,60*s);c.fillRect(x+30*s,b-60*s,4,60*s);if(o.k==='net'){c.strokeStyle='rgba(60,50,45,.8)';c.lineWidth=1;for(let i=0;i<6;i++){c.beginPath();c.moveTo(x-28*s,b-56*s+i*8*s);c.quadraticCurveTo(x,b-48*s+i*8*s,x+30*s,b-56*s+i*8*s);c.stroke()}for(let i=0;i<7;i++){c.beginPath();c.moveTo(x-28*s+i*9*s,b-56*s);c.lineTo(x-28*s+i*9*s,b-12*s);c.stroke()}}break;
 case'wreck':c.save();c.translate(x,b);c.rotate(-.12);c.fillRect(-40*s,-22*s,80*s,14*s);c.restore();c.beginPath();c.arc(x-30*s,b-8*s,12*s,0,7);c.fill();{c.save();c.globalCompositeOperation='lighter';const f=.6+.4*Math.sin(t*9+x);const gr=c.createRadialGradient(x+10,b-10,2,x+10,b-10,60*s);gr.addColorStop(0,`rgba(255,120,30,${.4*f})`);gr.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=gr;c.fillRect(x-60*s,b-80*s,140*s,90*s);c.fillStyle=`rgba(255,170,60,${f})`;c.beginPath();c.moveTo(x+2,b-10);c.quadraticCurveTo(x+10,b-36*s*f,x+18,b-10);c.fill();c.restore()}break;
 case'burnt':c.fillRect(x-38*s,b-110*s,8*s,110*s);c.fillRect(x+30*s,b-90*s,8*s,90*s);c.save();c.translate(x,b-112*s);c.rotate(.15);c.fillRect(-56*s,-6*s,112*s,10*s);c.restore();break;
 case'banner':c.fillRect(x,b-120*s,3,120*s);c.fillStyle=o.v<.5?'#7f1d1d':'#1e1b4b';c.beginPath();c.moveTo(x+3,b-118*s);c.lineTo(x+24*s+Math.sin(t*3+x)*3,b-114*s);c.lineTo(x+22*s+Math.sin(t*3+x)*3,b-64*s);c.lineTo(x+3,b-66*s);c.fill();break;
 case'pine':{const h=(130+o.v*80)*s;c.fillRect(x-3,b-h*.25,6,h*.25);for(let k=0;k<4;k++){const y=b-h*.2-k*h*.2,wd=(48-k*10)*s;c.beginPath();c.moveTo(x-wd,y);c.lineTo(x,y-h*.32);c.lineTo(x+wd,y);c.fill();c.fillStyle='rgba(230,236,248,.55)';c.beginPath();c.moveTo(x-wd*.5,y-h*.16);c.lineTo(x,y-h*.32);c.lineTo(x+wd*.5,y-h*.16);c.fill();c.fillStyle=F}}break;
 case'tower':c.fillRect(x-30*s,b-150*s,5,150*s);c.fillRect(x+25*s,b-150*s,5,150*s);c.fillRect(x-36*s,b-150*s,72*s,8*s);c.fillRect(x-32*s,b-188*s,64*s,36*s);c.beginPath();c.moveTo(x-42*s,b-186*s);c.lineTo(x,b-210*s);c.lineTo(x+42*s,b-186*s);c.fill();c.lineWidth=2;c.beginPath();c.moveTo(x-28*s,b);c.lineTo(x+28*s,b-140*s);c.moveTo(x+28*s,b);c.lineTo(x-28*s,b-140*s);c.stroke();{const f=.5+.2*Math.sin(t*5+x);c.fillStyle=`rgba(255,180,90,${f})`;c.fillRect(x-8*s,b-178*s,16*s,10*s)}break;
 case'wall':c.fillRect(x-90*s,b-70*s,180*s,70*s);c.fillStyle='rgba(40,36,48,.9)';for(let i=0;i<9;i++)for(let j=0;j<3;j++)c.fillRect(x-88*s+i*20*s+(j%2)*10*s,b-66*s+j*22*s,18*s,20*s);c.fillStyle=F;c.beginPath();c.moveTo(x-100*s,b-70*s);c.quadraticCurveTo(x,b-82*s,x+100*s,b-70*s);c.lineTo(x+92*s,b-84*s);c.lineTo(x-92*s,b-84*s);c.fill();c.strokeStyle='rgba(180,190,230,.25)';c.lineWidth=1;c.beginPath();c.moveTo(x-100*s,b-70*s);c.quadraticCurveTo(x,b-82*s,x+100*s,b-70*s);c.stroke();break}}
/* v61 近景道具的不透明 mask：把同样放大 1.5 倍的道具画到离屏画布上（x=FGPX 处），按真实像素判断它是否挡住人 */
const FGPX=400,FGPM={};function fgPropMask(k){if(FGPM[k])return FGPM[k];const cw=800,ch=LH+60,cv=document.createElement('canvas');cv.width=cw;cv.height=ch;const x=cv.getContext('2d');x.translate(FGPX,LH+30);x.scale(1.5,1.5);x.translate(-FGPX,-(GY+4));try{prop(x,{x:FGPX,k,s:1,v:.5},0)}catch(e){}const m=Game.prototype.fgMask(cv);return FGPM[k]=Object.assign({},m,{cw,ch})}
function drawWorld(c,g,layer){const t=g.time,w=WS(),x0=g.camX-200,x1=g.camX+g.W+200,vis=x=>x>x0&&x<x1;
 if(layer===false){for(const o of PROPS)if(vis(o.x))prop(c,o,t);for(const x of WORLD.houses)if(vis(x))house(c,x,t,true);for(const s of WORLD.shrines)if(vis(s.x))shrine(c,s.x,t,w.lastShr===s.id);for(const k of WORLD.camps)if(vis(k.x))camp(c,k.x,t,w.camps[k.id]==='done',k.r);
  for(const q of WORLD.gates)if(vis(q.x))gateFx(c,q.x,t,gateOpen(q),q);for(const L of WORLD.lairs)if(vis(L.x))lairFx(c,L,t,w.bossDone[L.bk]);
  if(vis(16450))swordMound(c,16450,t);if(vis(3800))bamYard(c,3800,t);if(vis(KB.bx+40))bellTower(c,g,t);
  for(const S of WORLD.steles)if(vis(S.x))stele(c,S,t,!!w.steles[S.id]);for(const L of WORLD.lamps)if(vis(L.x))stoneLamp(c,L,t,!!w.lamps[L.id],w.q.s9===1);if(W_.wispT&&vis(9760))lampWisps(c,t);
  const fx=5050;if(vis(fx)){const b=GY+4;c.fillStyle=WCOL;c.fillRect(fx-22,b-48,44,48);c.beginPath();c.moveTo(fx-32,b-46);c.lineTo(fx,b-70);c.lineTo(fx+32,b-46);c.fill();if(!w.bossDone.kagero){c.save();c.globalCompositeOperation='lighter';c.fillStyle=`rgba(253,186,116,${.25+.15*Math.sin(t*4)})`;c.beginPath();c.arc(fx,b-30,9,0,7);c.fill();c.restore()}}
  return}
 if(layer==='mid'){if(W_.trial||W_.bamRest)bamDraw(c,g,t);if(w.drop&&vis(w.drop.x))soulDrop(c,w.drop,t);for(const it of WORLD.items)if(vis(it.x)&&itemLive(it,w)&&!(W_.trial&&(W_.trial.kind==='spear'||W_.trial.kind==='gun'||W_.trial.kind==='stomp'||W_.trial.kind==='ao')))item(c,it,t);
  for(const n of WORLD.npcs){if(n.id==='board'&&vis(n.x)){const b=GY+4,x=n.x;c.fillStyle=WCOL;c.fillRect(x-30,b-70,4,70);c.fillRect(x+26,b-70,4,70);c.fillRect(x-40,b-78,80,8);c.fillStyle='rgba(70,52,36,.95)';c.fillRect(x-28,b-66,56,38);c.fillStyle='rgba(240,220,180,.8)';for(let i=0;i<3;i++)c.fillRect(x-24+i*17,b-62,13,17+(i%2)*6);continue}if(n.id==='fox'||!vis(n.x)||n.id==='mumei'&&W_.duel||n.id==='hermit'&&W_.trial&&W_.trial.kind==='bell')continue;if(n.id==='jubei'&&W_.trial&&W_.trial.kind==='spear'){jbDraw(c,g,t);continue}if(n.id==='teppo'){tpDraw(c,g,t);continue}if(n.id==='gon'){stDraw(c,g,t);continue}if(n.id==='shoan'){aoDraw(c,g,t);continue}if(n.id==='jubei')emberFire(c,n.x+46,t);const face=g.p.x>=n.x?1:-1,nsc=n.id==='sayo'?.82:n.id==='kane'?.78:.95;c.fillStyle='rgba(0,0,0,.5)';c.beginPath();c.ellipse(n.x,GY+2,20,4,0,0,7);c.fill();npcProp(c,n.id,n.x,GY,face,nsc,t);drawFrame(c,'_1',WV[n.id]||'villager~',n.x,GY,face,nsc);if(n.id==='okiku')handLamp(c,n.x-face*26,t);}
  return}
 if(layer===true&&SV.set.fx&&!W_.trial){const reg=regAt(g.cx()),fk=['post','bamboo','bamboo','burnt','pine','pine'][reg];const m=fgPropMask(fk),bd=g.fgBodies(true);c.save();for(let i=-1;i<4;i++){const base=Math.floor(g.camX*1.35/700)*700+i*700+((i*131)%3)*90,xw=base-g.camX*.35;if(xw<g.camX-200||xw>g.camX+g.W+200)continue;c.globalAlpha=.9*g.fgOcc('w'+base,m,xw-FGPX,0,m.cw,m.ch,false,bd);c.save();c.translate(xw,LH+30);c.scale(1.5,1.5);c.translate(-xw,-(GY+4));prop(c,{x:xw,k:fk,s:1,v:.5},t);c.restore()}c.restore()}
 if(layer===true&&W_.fade>0){c.fillStyle=`rgba(0,0,0,${W_.fade*.5})`;c.fillRect(g.camX-20,0,g.W+40,LH)}}
function questMark(id){const w=WS();if(id==='board'){const B=w.bty;return B&&B.d===todayKey()&&B.list.some(b=>b.prog>=b.goal&&!b.claimed)?'?':(!B||B.d!==todayKey())?'!':''}if(id==='elder')return w.main>=1&&!w.q.s2?'!':w.q.s2===3?'?':'';if(id==='sayo')return!w.q.s1?'!':w.q.s1===1&&w.inv.charm>=3?'?':'';if(id==='hermit')return!w.q.s3?'!':w.q.s3===1&&w.inv.bead>=5?'?':'';if(id==='smith')return!w.q.s4?'!':w.q.s4===1&&w.inv.steel>=3?'?':'';if(id==='jubei')return!w.q.s6?'!':w.q.s6===1&&w.inv.flute>=1?'?':!w.q.s12?'!':'';if(id==='mumei')return w.q.s7!==2?'!':s8Ready()?'?':'';if(id==='okiku')return!w.q.s9?'!':w.q.s9===1&&lampsLit(w)>=3?'?':'';if(id==='take')return w.main>=1&&!w.q.s10?'!':'';if(id==='kane')return!w.q.s11?'!':'';if(id==='teppo')return!w.q.s13?'!':'';if(id==='gon')return!w.q.s14?'!':'';if(id==='shoan')return!w.q.s15&&G.school?'!':'';return''}
/* NPC 名牌：画在前景竹影之上（屏幕坐标），带底板，靠近时金边高亮，不再被竹子/按钮遮住 */
/* v48 浮字（神闪/架势回复/伤害数…）正好落在名牌上时（v50 起大字印章「神闪/斩/崩…」也算），名牌平滑淡到很浅，字读得清；字飘走后名牌再淡回来。返回透明度系数，并记下本帧名牌（屏幕坐标） */
function tagR(g,o,sx,y,tw,h,up){const r=[sx-tw/2,y-h/2-(up||0),sx+tw/2,y+h/2];let hit=false;for(const t of g.texts){const q=t._r;if(q&&t.l>0&&Math.min(q[2],r[2])-Math.max(q[0],r[0])>1&&Math.min(q[3],r[3])-Math.max(q[1],r[1])>1){hit=true;break}}
 if(!hit)for(const st of g.stamps){const q=st._r;if(q&&!st.banner&&st.life>0&&Math.min(q[2],r[2])-Math.max(q[0],r[0])>1&&Math.min(q[3],r[3])-Math.max(q[1],r[1])>1){hit=true;break}}
 /* v66 名牌（残碑/NPC/首领旧地/遗魂）画在敌人之后：敌人站在名牌下时，它的血条/架势条和「危」/招式名会被名牌盖住。
    现在名牌与本帧任一活着的敌人血条（_vbR）或警示标签（_lbF）相交时，名牌淡到 0.15，敌人信息永远看得清；
    已淡出的名牌要等敌人再离开 6 px 才回来（回差，敌人在边上踱步时不闪）。 */
 if(!hit){const m=o._te?6:0,ov=(q,dx)=>Math.min(q[2]-dx,r[2])-Math.max(q[0]-dx,r[0])>1-m&&Math.min(q[3],r[3])-Math.max(q[1],r[1])>1-m;let e2=false;
  for(const q of g._lbF||[])if(ov(q,0)){e2=true;break}
  if(!e2)for(const e of g.en){const q=e._vbR;if(q&&q[4]===g.time&&e.hp>0&&!e.dead&&ov(q,g.camX-(g.kx||0))){e2=true;break}}
  o._te=e2;hit=e2}else o._te=false;
 const to=hit?.15:1,a0=o._tf===undefined?1:o._tf;o._tf=a0+(to-a0)*g._tagK;if(Math.abs(o._tf-to)<.01)o._tf=to;(g._tagR||(g._tagR=[])).push(r.concat([o._tf,hit?1:0]));return o._tf}
/* v62 名牌（含头顶「!」「?」）落在右下触控按钮或「交谈」键后面时，平滑左移到按钮左边，字不再被按钮压住；离开后滑回原位
   被挤开的名牌也算障碍（g._tagM），它左边的名牌跟着让开，不会叠在一起（人物名牌从右往左排）
   v74 镜头在动时，要往左让开的名牌直接到位（缓动追不上平移中的镜头，名牌会在「交谈」键下压着近一秒）；一帧超过 10 步（传送/复活）时全部直接就位；镜头不动时仍平滑滑开 */
let NPCX=null;
/* v83 屏外来敌牌（g._egR，上一帧 drawEdge 记下，含箭头与人数角标）也算障碍：右侧牌子（含 v81 让到「交谈」左边的那块）压着名牌时，名牌往左让开；左侧牌子压着时往右让开。
   之前右牌常盖住「铁匠·源五郎」「村长」等名牌与「！」，两样都看不清 */
function tagDx(g,o,sx,y,tw,h,up){const EG=g.zoom<1.01?g._egR||[]:[],R=(g.ctlRects?g.ctlRects():[]).concat(g._tagM||[],EG.filter(q=>q[0]>g.W/2)),L=sx-tw/2,T=y-h/2-(up||0),Rt=sx+tw/2,B=y+h/2;let dx=0;
 for(const q of EG)if(q[0]<=g.W/2&&L<q[2]+3&&Rt>q[0]-3&&T<q[3]+3&&B>q[1]-3)dx=Math.max(dx,q[2]+3-L);
 for(let i=0;i<6;i++){const q=R.find(r=>L+dx<r[2]+3&&Rt+dx>r[0]-3&&T<r[3]+3&&B>r[1]-3);if(!q)break;dx=q[0]-3-Rt}
 dx=Math.max(dx,Math.min(0,4-L));if(dx!==0)(g._tagM||(g._tagM=[])).push([L+dx,T,Rt+dx,B]);const a0=o._tdx===undefined||o._tdN!==g._tagN0||g._tagSnap?dx:o._tdx;o._tdx=g._tagMv&&dx<a0?dx:a0+(dx-a0)*g._tagK;if(Math.abs(o._tdx-dx)<.3)o._tdx=dx;o._tdN=g._tagN;return sx+o._tdx}
function drawNpcTags(c,g){g._tagR=[];g._tagM=[];if(g.zoom>1.01||g.state==='TALK')return;{const now=performance.now();g._tagK=1-Math.exp(-Math.min(.1,(now-(g._tagN||now-16))/1000)*18);g._tagN0=g._tagN;g._tagN=now;const cm=g._tagC!=null?Math.abs(g.camX-g._tagC):0;g._tagSnap=cm>10;g._tagMv=cm>.5;g._tagC=g.camX}const t=g.time,ox=g.kx||0;c.save();c.textAlign='center';c.textBaseline='middle';
 if(!g.lock){const w=WS();for(const L of WORLD.lairs){if(!w.bossDone[L.bk])continue;let o=remObj(L),sx=L.x+130-g.camX+ox;if(sx<-60||sx>g.W+60)continue;const y=GY-112,near=W_.near&&W_.near.o===o;
  c.font='900 11px SBSerif,serif';const tw=c.measureText(o.n).width+14,h=17;sx=tagDx(g,o,sx,y,tw,h);c.globalAlpha=(near?1:.88)*tagR(g,o,sx,y,tw,h);c.fillStyle=near?'rgba(48,10,14,.85)':'rgba(10,8,14,.66)';c.beginPath();if(c.roundRect)c.roundRect(sx-tw/2,y-h/2,tw,h,8);else c.rect(sx-tw/2,y-h/2,tw,h);c.fill();c.lineWidth=1;c.strokeStyle=near?'rgba(248,113,113,.9)':'rgba(248,113,113,.3)';c.stroke();
  c.fillStyle=near?'#fecaca':'#fca5a5';c.fillText(o.n,sx,y+.5)}c.globalAlpha=1}
 {const D=WS().drop;if(D&&!g.lock){let sx=D.x-g.camX+ox,a=clamp((Math.abs(g.p.x-D.x)-30)/70,0,1);if(a>0&&sx>-60&&sx<g.W+60){const y=GY-134+Math.sin(t*2.2)*2,txt='遗魂 · '+D.v;c.font='900 11px SBSerif,serif';const tw=c.measureText(txt).width+14,h=17;sx=tagDx(g,D,sx,y,tw,h);c.globalAlpha=a*.95*tagR(g,D,sx,y,tw,h);c.fillStyle='rgba(6,20,22,.72)';c.beginPath();if(c.roundRect)c.roundRect(sx-tw/2,y-h/2,tw,h,8);else c.rect(sx-tw/2,y-h/2,tw,h);c.fill();c.lineWidth=1;c.strokeStyle='rgba(94,234,212,.55)';c.stroke();c.fillStyle='#99f6e4';c.fillText(txt,sx,y+.5);c.globalAlpha=1}}}
 {const w=WS();for(const S of WORLD.steles){let sx=S.x-g.camX+ox;if(sx<-60||sx>g.W+60)continue;const rd=!!(w.steles&&w.steles[S.id]),near=W_.near&&W_.near.o===S,y=GY-112,txt=rd?'残碑 · 已读':'残碑';
  c.font='900 11px SBSerif,serif';const tw=c.measureText(txt).width+14,h=17;sx=tagDx(g,S,sx,y,tw,h);c.globalAlpha=(near?1:rd?.62:.9)*tagR(g,S,sx,y,tw,h);c.fillStyle=near?'rgba(40,32,18,.84)':'rgba(10,8,14,.66)';c.beginPath();if(c.roundRect)c.roundRect(sx-tw/2,y-h/2,tw,h,8);else c.rect(sx-tw/2,y-h/2,tw,h);c.fill();c.lineWidth=1;c.strokeStyle=near?'rgba(253,230,170,.85)':rd?'rgba(255,255,255,.12)':'rgba(253,230,170,.4)';c.stroke();
  c.fillStyle=near?'#fef3c7':rd?'#a8a29e':'#f5e6c4';c.fillText(txt,sx,y+.5)}c.globalAlpha=1}
 const foxDone=WS().bossDone.kagero;for(const n of NPCX||(NPCX=WORLD.npcs.slice().sort((a,b)=>b.x-a.x))){const fox=n.id==='fox';if(fox&&(foxDone||g.lock)||n.id==='mumei'&&W_.duel||(n.id==='hermit'||n.id==='kane')&&W_.trial&&W_.trial.kind==='bell'||n.id==='jubei'&&W_.trial&&W_.trial.kind==='spear'||n.id==='teppo'&&W_.trial&&W_.trial.kind==='gun'||n.id==='gon'&&W_.trial&&W_.trial.kind==='stomp'||n.id==='shoan'&&W_.trial&&W_.trial.kind==='ao')continue;let sx=n.x-g.camX+ox;if(sx<-60||sx>g.W+60)continue;const y=GY-112,near=W_.near&&W_.near.o===n,mark=fox?null:questMark(n.id);
  c.font='900 11px SBSerif,serif';const tw=c.measureText(n.n).width+14,h=17;sx=tagDx(g,n,sx,y,tw,h,mark?32:0);c.globalAlpha=(near?1:.92)*tagR(g,n,sx,y,tw,h,mark?32:0);c.fillStyle=fox?(near?'rgba(48,10,14,.85)':'rgba(10,8,14,.66)'):near?'rgba(40,28,6,.82)':'rgba(10,8,14,.66)';c.beginPath();if(c.roundRect)c.roundRect(sx-tw/2,y-h/2,tw,h,8);else c.rect(sx-tw/2,y-h/2,tw,h);c.fill();c.lineWidth=1;c.strokeStyle=fox?(near?'rgba(248,113,113,.9)':'rgba(248,113,113,.3)'):near?'rgba(253,224,71,.85)':'rgba(255,255,255,.14)';c.stroke();
  c.fillStyle=fox?(near?'#fecaca':'#fca5a5'):near?'#fde68a':'#e7e5e4';c.fillText(n.n,sx,y+.5);
  if(mark){const my=y-21+Math.sin(t*4)*2;c.font='900 20px SBSerif,serif';c.lineWidth=3;c.strokeStyle='rgba(0,0,0,.85)';c.strokeText(mark,sx,my);c.fillStyle=mark==='!'?'#fbbf24':'#86efac';c.fillText(mark,sx,my)}}
 c.restore()}
/* 底部小地图 */
function drawWorldHUD(c,g){const w=WS(),W=g.W,bw=Math.min(300,W*.36),x0=(W-bw)/2,y=LH-12;c.save();c.globalAlpha=.85;c.fillStyle='rgba(10,8,14,.6)';c.fillRect(x0-4,y-6,bw+8,12);
 for(let i=0;i<6;i++){c.fillStyle=i===regAt(g.p.x)?'rgba(251,191,36,.35)':'rgba(255,255,255,.08)';c.fillRect(x0+bw*i/6+1,y-3,bw/6-2,6)}
 const X=x=>x0+x/WORLD.R*bw;for(const q of WORLD.gates)if(!gateOpen(q)){c.fillStyle='#a855f7';c.fillRect(X(q.x)-1,y-6,2,12)}for(const s of WORLD.shrines){c.fillStyle=w.shr[s.id]?'#fde68a':'#57534e';c.fillRect(X(s.x)-1.5,y-1.5,3,3)}for(const L of WORLD.lairs)if(!w.bossDone[L.bk]){c.fillStyle='#ef4444';c.beginPath();c.arc(X(L.x),y,2.2,0,7);c.fill()}if(!g.lock){c.strokeStyle='rgba(248,113,113,.55)';c.lineWidth=1;for(const L of WORLD.lairs)if(w.bossDone[L.bk]){c.beginPath();c.arc(X(L.x),y,2,0,7);c.stroke()}}
 for(const it of WORLD.items){if(!itemLive(it,w))continue;if(it.k==='charm'&&w.q.s1!==1||it.k==='bead'&&w.q.s3!==1)continue;if(it.k!=='cache'&&it.k!=='flute'&&it.k!=='charm'&&it.k!=='bead')continue;c.fillStyle=ITC[it.k];c.globalAlpha=it.k==='cache'?.55:.95;c.fillRect(X(it.x)-1,y+2,2,3)}if(w.q.s9===1){c.fillStyle='#fdba74';c.globalAlpha=.95;for(const L of WORLD.lamps)if(!w.lamps[L.id])c.fillRect(X(L.x)-1,y+2,2,3)}if(w.drop){const dx=X(w.drop.x);c.globalAlpha=.35+.2*Math.sin(g.time*2.4);c.fillStyle='#5eead4';c.beginPath();c.arc(dx,y,5,0,7);c.fill();c.globalAlpha=1;c.fillStyle='#ccfbf1';c.beginPath();c.arc(dx,y,2.2,0,7);c.fill()}c.globalAlpha=.85;const m=MAINQ[w.main],tk=!g.lock&&W_.tk;if(tk&&tk.x!=null){const qx=X(tk.x);c.strokeStyle='#67e8f9';c.lineWidth=1.4;c.beginPath();c.moveTo(qx,y-8);c.lineTo(qx+3,y-5);c.lineTo(qx,y-2);c.lineTo(qx-3,y-5);c.closePath();c.stroke()}else if(m){c.fillStyle='#fbbf24';c.beginPath();c.moveTo(X(m.x),y-6);c.lineTo(X(m.x)+3,y-2);c.lineTo(X(m.x)-3,y-2);c.fill()}c.fillStyle='#fff';c.beginPath();c.moveTo(X(g.p.x),y-1);c.lineTo(X(g.p.x)+3.5,y+5);c.lineTo(X(g.p.x)-3.5,y+5);c.fill();c.restore()}
/* 支线 s9 · 鬼门的灯：灯守阿菊托你点亮三盏石灯笼，给死在鬼门的孩子照路 */
function okikuTalk(g,T){const w=WS(),n=lampsLit(w);
 if(!w.q.s9)T([['okiku','……你也看得见那些青火吗？'],['okiku','鬼门这三盏石灯笼，本是给死人照路的。焰鬼的兵把它们一盏盏踩灭了。'],['okiku','村里被拉去当赤备的孩子，死在这一带的……灯不亮，他们就找不到回家的路。'],['okiku','我这腿脚，走不到营地那头了。替我把三盏灯点上吧。'],['nar','接受支线：'+SIDEQ.s9.n+' · 走到石灯笼旁按「点灯」（附近有敌人时点不着）']],()=>{w.q.s9=1;saveSV();g.hud()});
 else if(w.q.s9===1&&n>=3)T([['okiku','……三盏都亮了。'],['nar','一团团青火离开鬼门，慢慢朝西边的村子飘去。'],...(w.q.s6===2?[['okiku','听说雪岭有个逃兵，吹笛子送了弟弟一程。这世道，总还有人记得回家的路。']]:[]),['okiku','我儿子从前说，镜子照得见人心。这面明镜你拿去吧——刀快的人，心更要静。'],['okiku','往后在灯下歇脚，赤备的人不敢近前。']],()=>s9Done(g));
 else if(w.q.s9===2)T([['okiku','灯亮着呢。那些孩子，应该都到家了。']]);
 else{const un=WORLD.lamps.filter(l=>!w.lamps[l.id]).map(l=>l.id==='l1'?'营地前那盏':l.id==='l2'?'炮台西边那盏':'焰鬼之地跟前那盏');T([['okiku',`还差 ${3-n} 盏……${un.join('、')}。`]])}}
function s9Done(g){const w=WS();if(w.q.s9===2)return;w.q.s9=2;g.soulRun+=1000;let got;if(!SV.charms.mirror){SV.charms.mirror=1;got='护符「明镜」（回村外在护符栏装备）'}else{g.soulRun+=800;got='+800 魂玉（明镜已有）'}
 worldSave(g);g.hud();W_.wispT=g.time;lampChime(0);g.stamp('灯',g.cx(),LH*.36,'#fdba74',54);toast(`支线完成：鬼门的灯 · +1000 魂玉 · ${got}`)}
function lampChime(d){[[392,0],[494,.35],[587,.7],[784,1.15]].forEach(([f,o])=>{AU.tone(f,1.1,'sine',.05,f*.995,d+o);AU.tone(f*2,.6,'sine',.012,null,d+o+.02)})}
function lampLight(g,L){const w=WS();if(w.lamps[L.id]||w.q.s9!==1)return;
 if(g.en.some(e=>e.hp>0&&e.aggro&&Math.abs(e.x-L.x)<380)){toast('敌人就在近旁……先解决他们，火才点得着');AU.tone(180,.25,'triangle',.04,140);return}
 w.lamps[L.id]=1;const k=lampsLit(w);w.inv.lamp=k;(W_.lampFx=W_.lampFx||{})[L.id]=g.time;
 AU.tone(260,.5,'sine',.05,390);AU.tone(523,.9,'sine',.03,null,.12);AU.tone(784,.8,'sine',.015,null,.2);g.ring(L.x,GY-50,'#fdba74',80,3);g.text(L.x,GY-120,'灯','#fde68a',1.4);
 toast(k>=3?'三盏石灯笼都亮了 · 回鬼门地藏旁找灯守阿菊':`点亮鬼门石灯笼（${k}/3）· 灯下不会再有伏击`);worldSave(g)}
function stoneLamp(c,L,t,lit,active){const x=L.x,b=GY+4,s=1.35,fx=W_.lampFx&&W_.lampFx[L.id],fl=fx?Math.max(0,1-(t-fx)/1.4):0;
 // 光晕先画（在石身后面），柔和缓慢地摇曳，不闪
 if(lit){const f=.86+.08*Math.sin(t*2.3+x)+.04*Math.sin(t*5.1+x*.7)+fl*.6;c.save();c.globalCompositeOperation='lighter';
  let g=c.createRadialGradient(x,b-50*s,3,x,b-50*s,150);g.addColorStop(0,`rgba(255,180,90,${.5*f})`);g.addColorStop(.35,`rgba(255,140,60,${.2*f})`);g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(x-150,b-50*s-150,300,300);
  g=c.createRadialGradient(x,b,4,x,b,90);g.addColorStop(0,`rgba(255,170,80,${.38*f})`);g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.save();c.translate(x,b);c.scale(1,.22);c.translate(-x,-b);c.fillRect(x-90,b-90,180,180);c.restore();c.restore()}
 c.fillStyle=WCOL;c.fillRect(x-14*s,b-8*s,28*s,8*s);c.fillRect(x-5*s,b-34*s,10*s,26*s);c.fillRect(x-11*s,b-38*s,22*s,5*s);c.fillRect(x-10*s,b-56*s,20*s,18*s);
 c.beginPath();c.moveTo(x-19*s,b-55*s);c.quadraticCurveTo(x,b-62*s,x+19*s,b-55*s);c.lineTo(x+8*s,b-66*s);c.lineTo(x-8*s,b-66*s);c.closePath();c.fill();c.beginPath();c.arc(x,b-69*s,3.2*s,0,7);c.fill();
 c.strokeStyle='rgba(180,190,230,.22)';c.lineWidth=1;c.beginPath();c.moveTo(x-19*s,b-55*s);c.quadraticCurveTo(x,b-62*s,x+19*s,b-55*s);c.stroke();
 if(lit){const f=.8+.12*Math.sin(t*2.3+x)+fl*.2;c.fillStyle=`rgba(255,196,110,${Math.min(1,f)})`;c.fillRect(x-6*s,b-53*s,12*s,11*s);c.fillStyle='rgba(20,10,8,.85)';c.fillRect(x-.8*s,b-53*s,1.6*s,11*s)}
 else{c.fillStyle='rgba(30,34,48,.9)';c.fillRect(x-6*s,b-53*s,12*s,11*s);
  // 鬼火：青白色，缓慢浮动
  const wx=x+16*Math.sin(t*.9+x),wy=b-96+7*Math.sin(t*1.7+x),a=active?.75:.35;c.save();c.globalCompositeOperation='lighter';const g=c.createRadialGradient(wx,wy,1,wx,wy,16);g.addColorStop(0,`rgba(186,230,253,${a})`);g.addColorStop(.4,`rgba(56,189,248,${a*.35})`);g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(wx-16,wy-16,32,32);c.restore()}
 if(active&&!lit){const d=Math.abs(G.p.x-x),a=clamp((d-40)/80,0,1);if(a>0){const ly=GY-156+Math.sin(t*2.4+x)*3;c.save();c.globalAlpha=a;c.fillStyle='#fdba74';c.beginPath();c.moveTo(x,ly-7);c.lineTo(x+5,ly-2);c.lineTo(x,ly+3);c.lineTo(x-5,ly-2);c.fill();c.font='900 10px SBSerif,serif';c.textAlign='center';c.lineWidth=3;c.strokeStyle='rgba(0,0,0,.85)';c.strokeText('石灯笼',x,ly-11);c.fillStyle='#f5f5f4';c.fillText('石灯笼',x,ly-11);c.restore()}}}
/* 完成后：青火从阿菊身边升起，向西（村子方向）飘走 */
function lampWisps(c,t){const age=t-W_.wispT;if(age<0||age>7){W_.wispT=0;return}c.save();c.globalCompositeOperation='lighter';
 for(let i=0;i<9;i++){const st=i*.28,a0=age-st;if(a0<0)continue;const x=9760+60-(i%3)*50-a0*(55+i*9),y=GY-50-(i%4)*16-a0*(14+i*3)+6*Math.sin(a0*2+i),a=Math.min(1,a0*1.5)*clamp((6.5-a0)/2,0,1)*.7;if(a<=0)continue;
  const g=c.createRadialGradient(x,y,1,x,y,13);g.addColorStop(0,`rgba(224,242,254,${a})`);g.addColorStop(.45,`rgba(56,189,248,${a*.35})`);g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(x-13,y-13,26,26)}c.restore()}
/* 阿菊手里的纸灯笼：暖光，慢慢摇 */
function handLamp(c,x,t){const sw=Math.sin(t*1.3+x)*2,y=GY-40,f=.88+.08*Math.sin(t*2.1);c.save();c.globalCompositeOperation='lighter';const g=c.createRadialGradient(x+sw,y,2,x+sw,y,46);g.addColorStop(0,`rgba(255,180,90,${.4*f})`);g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(x+sw-46,y-46,92,92);c.restore();
 c.fillStyle=WCOL;c.fillRect(x-10,y-30,3,GY+4-(y-30));c.fillRect(x-10,y-30,12,2.5);c.strokeStyle=WCOL;c.lineWidth=1.5;c.beginPath();c.moveTo(x,y-28);c.lineTo(x+sw,y-9);c.stroke();c.fillStyle=`rgba(255,200,120,${f})`;c.beginPath();c.ellipse(x+sw,y,6,9,0,0,7);c.fill();c.fillStyle=WCOL;c.fillRect(x+sw-5,y-10,10,2.5);c.fillRect(x+sw-5,y+8,10,2.5)}
/* 支线 s10 · 斩竹：竹林入口的竹取翁伊作，用青竹试刀。只用「斩」：30 息内斩断三波共 10 竿，粗竹要两刀（连斩收尾一刀即断）。首通给风铃，之后每日首通 +250，记最快 */
const BAMW=[[.56,.72,.88],[.14,.4,.66,.9],[.26,.52,.8]],BAM_LIM=30,BAM_GOOD=14,BAM_CH=58,BAM_TOT=10;
function bamDay(w){const d=todayKey();if(!w.bamD||w.bamD.d!==d)w.bamD={d,won:0};return w.bamD}
function bamStart(g,n){const p=g.p,x0=clamp(n.x-90,0,WORLD.R-g.W);g.lock=[x0,x0+g.W];
 for(const e of g.en.slice())if(!e.boss){const id=e.camp||e.named;if(id)delete W_.active[id];g.en.splice(g.en.indexOf(e),1)}g.proj=[];g.hz=[];
 p.x=x0+g.W*.3;p.face=1;p.vx=0;p.st='IDLE';g.camX=x0;W_.fade=.5;W_.bamRest=null;
 W_.trial={x0,t:0,go:-1.4,wave:-1,next:0,st:[],fall:[],cut:0,end:0};g.stamp('斩竹',g.cx(),LH*.3,'#bef264',50);AU.play('draw',.8);g.hud()}
function bamWave(g,T,i){const p=g.p;T.wave=i;T.next=0;BAMW[i].forEach((f,j)=>{let x=T.x0+g.W*f;if(Math.abs(x-p.x)<60){x+=x>=p.x?70:-70;if(x<T.x0+30||x>T.x0+g.W-30)x=p.x+(x<p.x?80:-80)}x=clamp(x,T.x0+30,T.x0+g.W-30);
  const th=i===2&&j===1;T.st.push({x,hp:th?2:1,th,up:0,cut:0,h:112+((i*3+j)*23)%34+(th?10:0),nt:-9,sd:j*1.7+i})});
 AU.tone(170,.25,'sine',.025,250);AU.tone(340,.12,'triangle',.012,null,.05)}
function bamUpdate(g,dt){if(W_.trial&&W_.trial.kind==='bell'){bellUpdate(g,dt);return}if(W_.trial&&W_.trial.kind==='spear'){jbUpdate(g,dt);return}if(W_.trial&&W_.trial.kind==='gun'){tpUpdate(g,dt);return}if(W_.trial&&W_.trial.kind==='stomp'){stUpdate(g,dt);return}if(W_.trial&&W_.trial.kind==='ao'){aoUpdate(g,dt);return}const R=W_.bamRest;if(R&&g.time-R.t0>2.6)W_.bamRest=null;const T=W_.trial;
 const FL=(T||R||{fall:[]});for(const f of FL.fall){if(f.rest){f.rl-=dt;continue}f.vy+=900*dt;f.x+=f.vx*dt;f.y+=f.vy*dt;f.r+=f.vr*dt;
  // 断竿倒地：先撞地弹一下，再平躺
  const tip=f.y+Math.cos(f.r)*-f.h;if(f.y>=GY||tip>=GY){f.vy=-Math.abs(f.vy)*.22;f.vx*=.55;f.vr*=.4;if(!f.land){f.land=1;AU.tone(300,.1,'triangle',.022,200)}if(Math.abs(f.vy)<30){f.rest=1;f.rl=1.6;f.r=Math.sign(f.r||1)*Math.PI/2;f.y=GY-2}}}
 if(T)T.fall=T.fall.filter(f=>!f.rest||f.rl>0);if(!T)return;for(const s of T.st)if(s.up<1)s.up=Math.min(1,s.up+dt*4.5);
 if(T.end){T.endT-=dt;if(T.endT<=0)bamFinish(g);return}
 if(T.go<0){T.go+=dt;if(T.go>=0)bamWave(g,T,0);return}
 T.t+=dt;
 if(T.st.every(s=>s.cut)){if(T.wave>=BAMW.length-1){T.end=1;T.ok=1;T.endT=1.2;g.stamp('見事',g.cx(),LH*.36,'#d9f99d',60);AU.play('sheath',.9,1,0,.4);g.slowmo&&g.slowmo(.5,.45);return}T.next+=dt;if(T.next>=.3)bamWave(g,T,T.wave+1)}
 if(T.t>=BAM_LIM){T.t=BAM_LIM;T.end=1;T.ok=0;T.endT=1.2;g.stamp('時',g.cx(),LH*.36,'#a8a29e',70);AU.tone(196,.6,'sine',.04,150)}}
function bamHit(g,reach,fin){const T=W_.trial;if(!T||T.kind||T.end||T.go<0)return false;const p=g.p;let any=false,n=0;
 for(const s of T.st){if(s.cut||s.up<.6)continue;const dx=(s.x-p.x)*p.face;if(dx<-24||dx>reach+10)continue;any=true;s.hp-=fin&&s.th?2:1;
  if(s.hp>0){s.nt=g.time;AU.tone(880,.07,'triangle',.04,560);g.sparks(s.x,GY-BAM_CH,'#ecfccb',5,200);g.text(s.x,GY-s.h-18,'再一刀','#d9f99d',.7);g.hitstop=Math.max(g.hitstop,.03);continue}
  s.cut=g.time;s.dir=p.face;T.cut++;n++;const y=GY-BAM_CH;T.fall.push({x:s.x,y,h:s.h-BAM_CH,w:s.th?13:9,vx:p.face*rand(70,120),vy:-rand(70,130),r:0,vr:p.face*rand(2.4,3.6),sd:s.sd});
  g.sparks(s.x,y,'#bef264',8,300);g.ring(s.x,y,'#ecfccb',26,2)}
 if(n){AU.tone(1250,.08,'triangle',.05,760);AU.tone(520,.22,'sine',.035,380,.02);g.hitstop=Math.max(g.hitstop,.04);g.shake=Math.max(g.shake,2);if(n>=2)g.text(p.x+p.face*60,GY-150,`一刀 ${n} 竿`,'#fde68a',1)}
 return any}
function bamTrack(){const T=W_.trial;if(T.kind==='bell')return bellTrack();if(T.kind==='spear')return jbTrack();if(T.kind==='gun')return tpTrack();if(T.kind==='stomp')return stTrack();if(T.kind==='ao')return aoTrack();if(T.go<0)return '斩竹 · 握好刀……';return `斩竹 · ${T.cut}/${BAM_TOT}|余 ${Math.max(0,Math.ceil(BAM_LIM-T.t))} 息`}
function bamFinish(g){const T=W_.trial,w=WS();W_.trial=null;W_.bamRest={t0:g.time,st:T.st,fall:T.fall};g.lock=null;W_.spawnT=Math.max(W_.spawnT,8);
 // 回到伊作身旁再说话：试刀场东边就是鬼丸和忍者伏兵，解锁后别让玩家站在他们眼前
 const n=WORLD.npcs.find(o=>o.id==='take'),p=g.p;p.x=n.x+70;p.face=-1;p.vx=0;g.camX=clamp(p.x-g.W*.45,0,WORLD.R-g.W);
 const t=Math.round(T.t*10)/10,first=T.ok&&w.q.s10!==2,best=w.bamBest,nb=T.ok&&(!best||t<best);if(nb)w.bamBest=t;let msg,lines;
 if(!T.ok){lines=[['take',`斩断了 ${T.cut} 竿，还有 ${BAM_TOT-T.cut} 竿站着。`],['take','别急。刀要先正，再求快。']];msg=`斩竹 · 时间到（${T.cut}/${BAM_TOT}）`}
 else if(first){w.q.s10=2;bamDay(w).won=1;g.soulRun+=800;let got;if(!SV.charms.chime){SV.charms.chime=1;got='护符「风铃」（回村外在护符栏装备）'}else{g.soulRun+=600;got='+600 魂玉（风铃已有）'}
  lines=[['take','……好。竿竿都断在绳结上。'],['take','师父要是还在，会说你的刀是正的。'],['take','这串风铃是他留下的。竹林里起风的时候，它会先响——往后你闪得会比风快。'],['take','想再试刀，随时来。竹子我天天砍，不缺。']];msg=`支线完成：斩竹 · 用时 ${t} 秒 · +800 魂玉 · ${got}`}
 else{const D=bamDay(w);lines=[['take',t<=BAM_GOOD?'快得像风。':'刀是正的，脚还慢了些。']];msg=`斩竹 · 用时 ${t} 秒${nb?'（新纪录）':''}`;if(!D.won){D.won=1;g.soulRun+=250;msg+='<br>今日首通 +250 魂玉'}else msg+='<br>今日奖励已领过'}
 if(T.ok&&first&&nb)msg+='（新纪录）';worldSave(g);g.hud();
 const go=()=>{if(g.mode!=='world')return;if(g.state==='LVL'||g.state==='TALK'||g.state==='PAUSE'){setTimeout(go,400);return}g.state='TALK';$('ctl').classList.add('hide');g.p.vx=0;
  talk(lines,()=>{g.state='PLAY';$('ctl').classList.remove('hide');g.hud();toast(msg)})};setTimeout(go,300)}
function takeTalk(g,T,C){const w=WS(),D=bamDay(w),bt=w.bamBest;
 const ask=()=>{if(g.en.some(e=>e.hp>0&&e.aggro&&Math.abs(e.x-g.p.x)<380)){toast('敌人就在近旁……先解决他们，再来试刀');AU.tone(180,.25,'triangle',.04,140);return}
  C(`伊作的试刀场<div class="tsub">${BAM_LIM} 息内斩断 ${BAM_TOT} 竿青竹 · 只用「斩」<br>粗竹要两刀（连斩收尾一刀即断）· 一刀可断数竿<br>${w.q.s10!==2?'首通：800 魂玉 + 护符「风铃」':D.won?'今日奖励已领':'今日首通 +250 魂玉'}${bt?` · 最快 ${bt} 秒`:''}</div>`,[['拔刀 · 试刀','go'],['离开','bye']],v=>{if(v==='go')bamStart(g,WORLD.npcs.find(o=>o.id==='take'))})};
 if(!w.q.s10)T([['take','……当心脚下，别踩着笋。'],['take','我叫伊作，在这片竹林砍了一辈子竹子。年轻时跟一位浪人师父学过几天刀。'],['take','师父教刀从不拿人试——只用竹子。竹子不会还手，可它会告诉你，刀正不正。'],['take',`来试试：${BAM_LIM} 息之内，斩断我立起来的十竿竹子。`],['nar','接受支线：'+SIDEQ.s10.n+' · 只用「斩」，粗竹要两刀']],()=>{w.q.s10=1;saveSV();ask()});
 else ask()}
/* 青竹：竹身带节、绳结标出下刀处；粗竹两刀（第一刀留白痕）；断后留斜口竹桩，上半截翻倒落地 */
function bamSeg(c,x0,y0,y1,wd,sd,top){const h=y0-y1;c.fillStyle='#5f7d3c';c.fillRect(x0-wd/2,y1,wd,h);c.fillStyle='rgba(217,249,157,.38)';c.fillRect(x0-wd/2+1.5,y1,Math.max(1.5,wd*.22),h);c.fillStyle='rgba(20,30,12,.55)';c.fillRect(x0+wd/2-2,y1,2,h);
 c.fillStyle='rgba(28,40,16,.85)';for(let y=y0-24-(sd%3)*4;y>y1+4;y-=24)c.fillRect(x0-wd/2-.5,y,wd+1,2);
 if(top){c.fillStyle='rgba(54,83,20,.95)';for(let k=0;k<3;k++){c.beginPath();c.ellipse(x0+(k-1)*8,y1+4+k*5,11,2.6,(k-1)*.5,0,7);c.fill()}}}
function bamStalk(c,s,t,a){const x=s.x,b=GY+4,k=s.up<1?1-Math.pow(1-s.up,3):1,wd=s.th?13:9,ch=GY-BAM_CH;c.save();c.globalAlpha=a;
 if(s.cut){// 竹桩：斜切口
  c.fillStyle='#5f7d3c';c.beginPath();c.moveTo(x-wd/2,b);c.lineTo(x-wd/2,ch+(s.dir>0?-3:3));c.lineTo(x+wd/2,ch+(s.dir>0?3:-3));c.lineTo(x+wd/2,b);c.fill();c.fillStyle='#ecfccb';c.beginPath();c.ellipse(x,ch,wd/2+.5,2,s.dir>0?.35:-.35,0,7);c.fill();c.restore();return}
 const y1=b-s.h*k,sw=Math.sin(t*1.2+s.sd)*2.5*k;c.translate(sw*.0,0);
 // 下方淡淡的光，让目标在夜色里一眼可见（不闪）
 c.save();c.globalCompositeOperation='lighter';const gr=c.createRadialGradient(x,b,2,x,b,40);gr.addColorStop(0,'rgba(190,242,100,.16)');gr.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=gr;c.fillRect(x-40,b-40,80,44);c.restore();
 bamSeg(c,x,b,y1,wd,s.sd,true);
 if(k>.9){c.fillStyle='#e7d7a0';c.fillRect(x-wd/2-1.5,ch-2,wd+3,4);c.fillStyle='#fafaf9';c.beginPath();c.moveTo(x+wd/2+1,ch);c.lineTo(x+wd/2+6,ch+3);c.lineTo(x+wd/2+3,ch+6);c.lineTo(x+wd/2+8,ch+10);c.lineTo(x+wd/2+2,ch+9);c.closePath();c.fill();
  if(s.th){c.fillStyle='#e7d7a0';c.fillRect(x-wd/2-1.5,ch+5,wd+3,2)}
  if(s.hp<(s.th?2:1)){c.strokeStyle='rgba(255,255,255,.9)';c.lineWidth=1.6;c.beginPath();c.moveTo(x-wd/2,ch-4);c.lineTo(x+wd/2,ch+2);c.stroke()}}
 c.restore()}
function bamDraw(c,g,t){const T=W_.trial||W_.bamRest;if(!T||T.kind)return;const a=W_.trial?1:clamp(1-(t-W_.bamRest.t0)/2.6,0,1);for(const s of T.st)bamStalk(c,s,t,a);
 for(const f of T.fall){c.save();c.globalAlpha=a*(f.rest?clamp(f.rl/.6,0,1):1);c.translate(f.x,f.y);c.rotate(f.r);bamSeg(c,0,0,-f.h,f.w,f.sd,true);c.fillStyle='#ecfccb';c.beginPath();c.ellipse(0,0,f.w/2+.5,2,0,0,7);c.fill();c.restore()}}
/* 伊作的试刀场：几根短竹桩 + 一捆靠着的竹竿 */
function bamYard(c,x,t){const b=GY+4;c.fillStyle=WCOL;for(const[dx,h]of[[34,26],[48,18],[62,30]]){c.fillRect(x+dx-3,b-h,6,h)}c.save();c.translate(x-46,b);c.rotate(-.22);for(let i=0;i<5;i++)c.fillRect(-10+i*4,-96+i*3,3,96-i*3);c.restore();c.fillStyle='rgba(231,215,160,.55)';c.fillRect(x-64,b-46,26,3)}
/* 支线 s11 · 弹钟：废寺山门的小沙弥了然拉起撞木，撞木荡到身前、刀光一闪时「弹刀」把它弹回去撞响晚钟。
   十二荡（三轮，越来越快；后两轮钟会把撞木弹回来再荡一次、了然有时憋一口气才放手），响满八声通关；乱按（0.7 秒内按 3 次以上）不算。
   不伤血、不计修为。首通给护符「暮钟」（每弹刀 3 次回 1 枚灵符），之后每日首通 +250，记最多几声 */
// 几何按 iPhone SE 横屏量过：站位在摇杆与「药」之间，撞木静止/拉起/撞钟时、钟身都不压在摇杆和按钮上
const KB={bx:6900,R:92,A:40,H:18.4,B:47.4};KB.pv=KB.bx+121;KB.P=KB.bx+193;KB.top=GY-150;
const BELLW=[[{D:1.05},{D:1.05},{D:1.05}],[{D:.85},{D:.85},{D:.6,reb:1},{D:.85}],[{D:.8,hold:.7},{D:.55,reb:1},{D:.95,hold:.2},{D:.75,hold:1},{D:.5,reb:1}]],BELL_NEED=8,BELL_TOT=12,BELL_MISS=BELL_TOT-BELL_NEED+1;
function bellWin(g){return .24*g.eyeMul*(g.skills&&g.skills.has('parry_1')?1.3:1)}
function bellDay(w){const d=todayKey();if(!w.bellD||w.bellD.d!==d)w.bellD={d,won:0};return w.bellD}
function bellLog(th){const a=th*Math.PI/180;return{x:KB.pv+KB.R*Math.sin(a),y:KB.top+KB.R*Math.cos(a)}}
function bellStart(g){const p=g.p,x0=clamp(KB.P-250,0,WORLD.R-g.W);g.lock=[x0,x0+g.W];
 for(const e of g.en.slice())if(!e.boss){const id=e.camp||e.named;if(id)delete W_.active[id];g.en.splice(g.en.indexOf(e),1)}g.proj=[];g.hz=[];
 p.x=KB.P;p.face=-1;p.vx=0;p.st='IDLE';g.camX=x0;W_.fade=.5;W_.bamRest=null;
 W_.trial={kind:'bell',x0,st:[],fall:[],clk:0,go:-1.4,wi:0,si:-1,ph:'wait',pt:0,th:0,th0:0,bellA:0,rang:0,miss:0,n:0,run:0,best:0,prevRang:0,pr:[],dw:0,end:0,glint:0};
 g.stamp('弹钟',g.cx(),LH*.3,'#fcd34d',50);AU.play('draw',.8);g.hud()}
function bellSwing(T){let k=T.si+1,wi=0;for(;wi<BELLW.length&&k>=BELLW[wi].length;wi++)k-=BELLW[wi].length;return wi<BELLW.length?{wi,k,s:BELLW[wi][k]}:null}
function bellNext(g,T){const nx=bellSwing(T);if(!nx){bellEnd(g,T);return}const nw=nx.wi!==T.wi;T.si++;T.wi=nx.wi;T.cur=nx.s;
 if(nx.s.reb){if(T.prevRang){T.ph='fall';T.pt=0;T.A=KB.B;T.th=-KB.B;return}T.cur={D:.75}}
 T.ph=nw?'gap':'pull';T.pt=0;T.th0=T.th;if(nw){g.text(KB.P-60,GY-170,nx.wi===1?'第二轮 · 撞木回荡':'第三轮 · 了然憋着气','#fcd34d',1.1);AU.tone(392,.5,'sine',.02,null)}}
function bellRing(g,T){const b={x:KB.bx,y:KB.top+44};T.bellA=1;T.rang++;T.run++;T.best=Math.max(T.best,T.run);T.prevRang=1;
 [[98,3.4,.05],[196,2.8,.055],[235,2,.03],[294,1.6,.024],[392,1.2,.018]].forEach(([f,d,v],i)=>AU.tone(f,d,'sine',v,null,i*.004));AU.thump(60,.35,.5);
 g.ring(b.x,b.y,'#fcd34d',150,5);g.ring(b.x,b.y,'#fef3c7',80,3);g.sparks(b.x+24,bellLog(-KB.B).y,'#fde68a',14,320);g.shake=Math.max(g.shake,5);
 g.text(KB.bx+64,GY-118,T.rang>=BELL_NEED?`钟 ${T.rang}`:`钟 ${T.rang}/${BELL_NEED}`,'#fde68a',1)}
function bellImpact(g,T){const p=g.p,lp=T.pr.length?T.pr[T.pr.length-1]:-9,spam=T.pr.filter(t=>T.clk-t<.7).length>=3,away=Math.abs(p.x-KB.P)>34||p.y<GY-30,
 ok=!spam&&!away&&T.clk-lp<=bellWin(g);const lg=bellLog(KB.H),cx=lg.x+29,cy=lg.y;
 if(ok){T.ph='back';T.pt=0;g.hitstop=Math.max(g.hitstop,.08);g.shake=Math.max(g.shake,6);AU.parry(Math.min(T.run,4));vib([20,15,40]);
  g.ring(cx,cy,'#fbbf24',90,4);g.sparks(cx,cy,'#ffd36e',18,420);g.stamp('弾',cx,cy-40,'#fbbf24',40);T.pr=[]}
 else{T.ph='miss';T.pt=0;T.miss++;T.run=0;T.prevRang=0;AU.play('thud',.7,.9);AU.thump(80,.4,.25);g.shake=Math.max(g.shake,4);p.x=Math.min(KB.P+30,p.x+22);p.vx=0;vib([30]);
  g.text(p.x,GY-150,spam?'乱弹不算 · 看准刀光':away?'脚下要稳':T.clk-lp<.8?'早了':'慢了','#cbd5e1',1);g.sparks(cx,cy,'#a8a29e',6,200)}}
function bellUpdate(g,dt){const T=W_.trial,p=g.p;if(!T||T.kind!=='bell')return;T.clk+=dt;T.bellA=Math.max(0,T.bellA-dt*.45);
 if(p.defW>T.dw+.05)T.pr.push(T.clk);T.dw=p.defW;if(T.pr.length>6)T.pr.shift();
 if(!T.end&&p.st!=='DASH'){p.x=clamp(p.x,KB.P-30,KB.P+30);if(p.st==='IDLE'||p.st==='RUN')p.face=-1}
 if(T.end){T.endT-=dt;T.th*=Math.max(0,1-dt*3);if(T.endT<=0)bellFinish(g);return}
 if(T.go<0){T.go+=dt;if(T.go>=0)bellNext(g,T);return}
 T.pt+=dt;const S=T.cur||{D:1};T.glint=0;
 switch(T.ph){
  case'gap':if(T.pt>=1.1){T.ph='pull';T.pt=0;T.th0=T.th}break;
  case'pull':{const u=Math.min(1,T.pt/.9),e=u*u*(3-2*u);T.th=T.th0+(-KB.A-T.th0)*e;if(u>=1){T.ph=S.hold?'hold':'fall';T.pt=0;T.A=KB.A;if(!S.hold)AU.tone(150,.18,'triangle',.02,110)}break}
  case'hold':T.th=-KB.A+Math.sin(T.clk*40)*.6;if(T.pt>=S.hold){T.ph='fall';T.pt=0;T.A=KB.A;AU.tone(150,.18,'triangle',.02,110)}break;
  case'fall':{const ph=Math.acos(-KB.H/T.A),w=ph/S.D;T.th=-T.A*Math.cos(w*Math.min(T.pt,S.D));T.glint=S.D-T.pt<=bellWin(g)*.9?1:0;if(T.pt>=S.D){T.th=KB.H;bellImpact(g,T)}break}
  case'back':{const u=Math.min(1,T.pt/.26);T.th=KB.H+(-KB.B-KB.H)*(1-(1-u)*(1-u));if(u>=1){bellRing(g,T);const nx=bellSwing(T);if(nx&&nx.s.reb){bellNext(g,T)}else{T.ph='settle';T.pt=0;T.th0=T.th}}break}
  case'miss':{T.th=KB.H*Math.cos(T.pt*3.4)*Math.exp(-T.pt*2.2);if(T.pt>=1.1){T.th=0;if(T.miss>=BELL_MISS){bellEnd(g,T)}else{T.ph='rest';T.pt=0}}break}
  case'settle':{T.th=T.th0*Math.cos(T.pt*3.2)*Math.exp(-T.pt*2.6);if(T.pt>=1){T.th=0;T.ph='rest';T.pt=0}break}
  case'rest':if(T.pt>=.35)bellNext(g,T);break}}
function bellEnd(g,T){if(T.end)return;T.end=1;T.ok=T.rang>=BELL_NEED;T.endT=1.4;if(T.ok){g.stamp(T.rang>=BELL_TOT?'十二声':'鳴',g.cx(),LH*.36,'#fde68a',T.rang>=BELL_TOT?54:64);AU.play('sheath',.9,1,0,.4)}else{g.stamp('止',g.cx(),LH*.36,'#a8a29e',70);AU.tone(196,.6,'sine',.04,150)}}
function bellTrack(){const T=W_.trial;if(T.go<0)return '弹钟 · 了然拉起撞木……';return `弹钟 · 钟声 ${T.rang}/${BELL_NEED}|失手 ${T.miss}/${BELL_MISS-1}`}
function bellFinish(g){const T=W_.trial,w=WS();W_.trial=null;g.lock=null;W_.spawnT=Math.max(W_.spawnT,8);const p=g.p;p.x=KB.bx-10;p.face=-1;p.vx=0;g.camX=clamp(p.x-g.W*.45,0,WORLD.R-g.W);
 const n=T.rang,first=T.ok&&w.q.s11!==2,nb=n>(w.bellBest||0);if(nb)w.bellBest=n;let msg,lines;
 if(!T.ok){lines=[['kane',`……响了 ${n} 声。`],['kane','别急。撞木荡到身前，刀上一亮再弹——早了晚了都不响。']];msg=`弹钟 · ${n}/${BELL_NEED} 声，未成`}
 else if(first){w.q.s11=2;bellDay(w).won=1;g.soulRun+=900;let got;if(!SV.charms.bell){SV.charms.bell=1;got='护符「暮钟」（回村外在护符栏装备）'}else{g.soulRun+=600;got='+600 魂玉（暮钟已有）'}
  lines=[['kane','……响了。'],['kane',`${n} 声，一声不少。山下的灯，一盏一盏亮起来了。`],...(w.bossDone.genmei?[['kane','玄冥不在了……今晚的钟，就当是敲给师父们听的。']]:[]),['kane','这是师父留下的小钟坠。他说，刀和钟一样——弹得正，才响得远。'],['kane','想再撞，随时来。我天天都在这儿拉绳。']];msg=`支线完成：弹钟 · ${n} 声 · +900 魂玉 · ${got}`}
 else{const D=bellDay(w);lines=[['kane',n>=BELL_TOT?'十二声……师父在的时候，也没人撞得这么齐。':'钟声稳了。山下听得见。']];msg=`弹钟 · ${n} 声${nb?'（新纪录）':''}`;if(!D.won){D.won=1;g.soulRun+=250;msg+='<br>今日首通 +250 魂玉'}else msg+='<br>今日奖励已领过'}
 if(first&&nb&&n>BELL_NEED)msg+='（新纪录）';worldSave(g);g.hud();
 const go=()=>{if(g.mode!=='world')return;if(g.state==='LVL'||g.state==='TALK'||g.state==='PAUSE'){setTimeout(go,400);return}g.state='TALK';$('ctl').classList.add('hide');g.p.vx=0;
  talk(lines,()=>{g.state='PLAY';$('ctl').classList.remove('hide');g.hud();toast(msg)})};setTimeout(go,300)}
function kaneTalk(g,T,C){const w=WS(),D=bellDay(w),bt=w.bellBest;
 const ask=()=>{if(g.en.some(e=>e.hp>0&&e.aggro&&Math.abs(e.x-g.p.x)<380)){toast('敌人就在近旁……先解决他们，再来撞钟');AU.tone(180,.25,'triangle',.04,140);return}
  C(`废寺晚钟<div class="tsub">撞木荡到身前、刀上一亮时按「弹刀」<br>十二荡中响满 ${BELL_NEED} 声 · 乱按不算 · 不伤血<br>${w.q.s11!==2?'首通：900 魂玉 + 护符「暮钟」':D.won?'今日奖励已领':'今日首通 +250 魂玉'}${bt?` · 最多 ${bt} 声`:''}</div>`,[['拔刀 · 弹钟','go'],['离开','bye']],v=>{if(v==='go')bellStart(g)})};
 if(!w.q.s11)T([['kane','……施主，是来上香的吗？寺里已经没有香火了。'],['kane','我叫了然。玄冥占了寺，师兄们都走了，这口晚钟再也没响过。'],['kane','我力气小，推不动撞木。师父说，寺里的僧兵是用刀「接」钟的——撞木荡过来，一刀弹回去，钟就响了。'],['kane','我来拉绳，您来弹。响满八声，山下的人就知道，寺还在。'],['nar','接受支线：'+SIDEQ.s11.n+' · 撞木荡到身前、刀上一亮时按「弹刀」']],()=>{w.q.s11=1;saveSV();ask()});
 else ask()}
/* 钟楼：四柱（后柱压暗）、瓦顶、梵钟（龙头、袈裟襷纹、乳、撞座）、两绳吊着的撞木；撞钟后钟身轻晃 */
function bellTower(c,g,t){const x=KB.bx,b=GY+4,T=W_.trial&&W_.trial.kind==='bell'?W_.trial:null,top=KB.top;
 c.save();c.fillStyle='rgba(0,0,0,.45)';c.beginPath();c.ellipse(x+45,GY+3,120,6,0,0,7);c.fill();
 c.fillStyle='#2b2620';c.fillRect(x-70,b-8,240,8);c.fillStyle='#1c1915';for(const px of[x-52,x+150])c.fillRect(px-4,top-6,8,b-top-2);c.fillStyle='#14110e';for(const px of[x-64,x+162])c.fillRect(px-5,top-6,10,b-top-2);
 c.fillStyle='#231d17';c.fillRect(x-78,top-8,256,9);c.fillStyle='#17130f';c.beginPath();c.moveTo(x-96,top-6);c.quadraticCurveTo(x+40,top-20,x+188,top-6);c.lineTo(x+168,top-30);c.quadraticCurveTo(x+40,top-42,x-76,top-30);c.closePath();c.fill();
 c.beginPath();c.moveTo(x-60,top-32);c.quadraticCurveTo(x+40,top-58,x+150,top-32);c.lineTo(x+120,top-44);c.lineTo(x-30,top-44);c.closePath();c.fill();c.fillStyle='rgba(180,140,90,.14)';c.fillRect(x-80,top-9,260,2);
 // 梵钟
 const sw=T?Math.sin(t*7)*T.bellA*.05:0;c.save();c.translate(x,top+2);c.rotate(sw);c.fillStyle='#2a221a';c.fillRect(-3,-2,6,5);c.beginPath();c.ellipse(0,3,8,3.5,0,0,7);c.fill();
 const h=74,y0=4;const gr=c.createLinearGradient(-28,0,28,0);gr.addColorStop(0,'#2c2a22');gr.addColorStop(.35,'#5b4a32');gr.addColorStop(.55,'#4a3c2a');gr.addColorStop(1,'#1f1c17');c.fillStyle=gr;
 c.beginPath();c.moveTo(-20,y0);c.quadraticCurveTo(0,y0-8,20,y0);c.lineTo(25,y0+h-6);c.quadraticCurveTo(27,y0+h,28,y0+h);c.lineTo(-28,y0+h);c.quadraticCurveTo(-27,y0+h,-25,y0+h-6);c.closePath();c.fill();
 c.fillStyle='rgba(62,98,86,.28)';c.fillRect(-22,y0+6,10,h-12);c.strokeStyle='rgba(20,16,12,.8)';c.lineWidth=1.4;for(const yy of[y0+8,y0+34,y0+h-14]){c.beginPath();c.moveTo(-24,yy);c.lineTo(24,yy);c.stroke()}c.beginPath();c.moveTo(0,y0+8);c.lineTo(0,y0+h-14);c.stroke();
 c.fillStyle='rgba(120,98,66,.7)';for(let r=0;r<3;r++)for(let k=0;k<3;k++){c.beginPath();c.arc(-17+k*5,y0+13+r*6,1.4,0,7);c.fill()}
 c.fillStyle='rgba(150,120,80,.55)';c.beginPath();c.arc(13,y0+h-20,5.5,0,7);c.fill();c.fillStyle='rgba(30,24,18,.8)';c.beginPath();c.arc(13,y0+h-20,2.4,0,7);c.fill();
 if(T&&T.bellA>0){c.save();c.globalCompositeOperation='lighter';const gg=c.createRadialGradient(0,y0+h*.6,4,0,y0+h*.6,70);gg.addColorStop(0,`rgba(253,211,77,${.4*T.bellA})`);gg.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=gg;c.fillRect(-70,y0-20,140,h+60);c.restore()}
 c.restore();
 // 撞木（两绳平行吊着，始终水平）
 const th=T?T.th:Math.sin(t*.9)*1.2,L=bellLog(th);c.strokeStyle='rgba(214,190,150,.75)';c.lineWidth=1.3;c.beginPath();c.moveTo(KB.pv-20,top);c.lineTo(L.x-20,L.y);c.moveTo(KB.pv+20,top);c.lineTo(L.x+20,L.y);c.stroke();
 if(T&&T.ph==='fall'&&T.A){c.save();c.strokeStyle='rgba(253,230,138,.10)';c.lineWidth=14;c.beginPath();const a0=-T.A,a1=th;for(let k=0;k<=8;k++){const P=bellLog(a0+(a1-a0)*k/8);k?c.lineTo(P.x,P.y):c.moveTo(P.x,P.y)}c.stroke();c.restore()}
 const lw=58,lr=8;const lgd=c.createLinearGradient(0,L.y-lr,0,L.y+lr);lgd.addColorStop(0,'#9a7a54');lgd.addColorStop(.45,'#76583a');lgd.addColorStop(1,'#3e2d1e');c.fillStyle=lgd;c.fillRect(L.x-lw/2,L.y-lr,lw,lr*2);
 c.fillStyle='#b9996c';c.beginPath();c.ellipse(L.x+lw/2,L.y,3,lr,0,0,7);c.fill();c.beginPath();c.ellipse(L.x-lw/2,L.y,3,lr,0,0,7);c.fill();c.fillStyle='rgba(214,190,150,.85)';c.fillRect(L.x-22,L.y-lr,3,lr*2);c.fillRect(L.x+19,L.y-lr,3,lr*2);
 if(T&&T.glint){c.save();c.globalCompositeOperation='lighter';c.fillStyle='rgba(253,230,138,.85)';c.fillRect(L.x-lw/2,L.y-2,lw,3);const g2=c.createRadialGradient(L.x+lw/2,L.y,1,L.x+lw/2,L.y,26);g2.addColorStop(0,'rgba(255,244,200,.9)');g2.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g2;c.fillRect(L.x+lw/2-26,L.y-26,52,52);c.restore()}
 if(T&&!T.end&&T.go>=0){c.fillStyle='rgba(253,211,77,.22)';c.beginPath();c.ellipse(KB.P,GY+3,22,4,0,0,7);c.fill()}
 c.restore()}
/* v39 雪岭 · 十藏的稽古枪（支线 s12「听枪」）：十二枪三轮，看兆头应对——刀上一亮→弹刀、危·突刺→弹刀见切、危·下段→跳。接住八枪过关，第五次失手结束；不伤血 */
const JB={x:13330,L:90};JB.x0=JB.x-174;JB.P=JB.x0+246;
const JBW=[[{k:'N',D:1.25},{k:'T',D:1.25},{k:'S',D:1.25}],[{k:'T',D:1},{k:'N',D:.95},{k:'S',D:1},{k:'T',D:.85}],[{k:'S',D:.8},{k:'T',D:.75},{k:'N',D:.8},{k:'T',D:1.05},{k:'S',D:.7}]],JBS=JBW.flat(),JB_NEED=8,JB_TOT=JBS.length,JB_MISS=JB_TOT-JB_NEED+1;
const JBR=[0,JBW[0].length,JBW[0].length+JBW[1].length];
function jbWinN(g){return .24*g.eyeMul*(g.skills&&g.skills.has('parry_1')?1.3:1)}
function jbWinT(g){return .45*g.eyeMul*(g.CH&&g.CH.has('wind')?1.4:1)}
function jbDay(w){const d=todayKey();if(!w.jbD||w.jbD.d!==d)w.jbD={d,won:0};return w.jbD}
function jbStart(g){const p=g.p,x0=JB.x0;g.lock=[x0,x0+g.W];
 for(const e of g.en.slice())if(!e.boss){const id=e.camp||e.named;if(id)delete W_.active[id];g.en.splice(g.en.indexOf(e),1)}g.proj=[];g.hz=[];
 p.x=JB.P;p.y=GY;p.vy=0;p.face=-1;p.vx=0;p.st='IDLE';g.camX=x0;W_.fade=.5;W_.bamRest=null;
 W_.trial={kind:'spear',x0,st:[],clk:0,go:-1.5,si:-1,ph:'wait',pt:0,cur:null,ok:0,miss:0,run:0,best:0,pr:[],dw:0,end:0,res:null,early:0,wrong:0};
 g.stamp('听枪',g.cx(),LH*.3,'#e2e8f0',50);AU.play('draw',.8);g.hud()}
function jbNext(g,T){T.si++;if(T.si>=JB_TOT){jbEnd(g,T);return}T.cur=JBS[T.si];T.early=0;T.wrong=0;T.res=null;const r=JBR.indexOf(T.si);
 if(r>0){T.ph='gap';T.pt=0;g.text(JB.x+50,GY-170,r===1?'第二轮 · 枪快了':'第三轮 · 十藏不再留手','#e2e8f0',1.1);AU.tone(330,.5,'sine',.02,null)}else{T.ph='guard';T.pt=0}}
function jbHit(g,T,ok,why){const p=g.p,k=T.cur.k,tx=p.x-12,ty=k==='S'?GY-8:k==='N'?GY-70:GY-48;T.ph='rec';T.pt=0;T.res=ok?'ok':'miss';
 if(ok){T.ok++;T.run++;T.best=Math.max(T.best,T.run);g.shake=Math.max(g.shake,k==='T'?9:5);
  if(k==='T'){AU.counter();vib([40,20,60]);g.hitstop=Math.max(g.hitstop,.12);g.flash=.22;g.flashC='#22d3ee';g.ring(tx,ty,'#22d3ee',110,4);g.sparks(tx,ty,'#a5f3fc',16,380);g.stamp('見切',tx-10,ty-46,'#67e8f9',38)}
  else if(k==='N'){AU.parry(Math.min(T.run,4));vib([20,15,40]);g.hitstop=Math.max(g.hitstop,.08);g.ring(tx,ty,'#fbbf24',90,4);g.sparks(tx,ty,'#ffd36e',18,420);g.stamp('弾',tx-10,ty-40,'#fbbf24',40)}
  else{AU.whoosh();g.dust(p.x,14);g.stamp('跳',tx-10,GY-150,'#fbbf24',34)}
  g.text(JB.x+40,GY-152,T.ok>=JB_NEED?`接 ${T.ok}`:`接 ${T.ok}/${JB_NEED}`,'#e2e8f0',.9)}
 else{T.miss++;T.run=0;AU.play('thud',.7,.9);AU.thump(80,.4,.25);vib([30]);g.shake=Math.max(g.shake,4);p.x=Math.min(JB.P+6,p.x+14);p.vx=0;g.sparks(tx,ty,'#d6d3d1',8,200);g.text(p.x-20,GY-118,why,'#cbd5e1',1.1)}}
function jbUpdate(g,dt){const T=W_.trial,p=g.p;if(!T||T.kind!=='spear')return;T.clk+=dt;
 const press=p.defW>T.dw+.05;T.dw=p.defW;if(press){T.pr.push(T.clk);if(T.pr.length>6)T.pr.shift()}
 if(!T.end){if(p.st!=='DASH')p.x=clamp(p.x,JB.P-8,JB.P+6);else p.x=clamp(p.x,JB.P-14,JB.P+8);if(p.st==='IDLE'||p.st==='RUN')p.face=-1}
 if(T.end){T.endT-=dt;if(T.endT<=0)jbFinish(g);return}
 if(T.go<0){T.go+=dt;if(T.go>=0)jbNext(g,T);return}
 T.pt+=dt;const S=T.cur;
 switch(T.ph){
  case'gap':if(T.pt>=1.1){T.ph='guard';T.pt=0}break;
  case'guard':if(T.pt>=.4){T.ph='wind';T.pt=0;T.pr=press?[T.clk]:[];if(S.k!=='N')AU.tone(S.k==='T'?520:260,.14,'triangle',.018,S.k==='T'?660:200)}break;
  case'wind':{const left=S.D-T.pt,air=p.y<GY-24;
   if(press){if(T.pr.filter(t=>T.clk-t<.7).length>=3){jbHit(g,T,0,'乱按不算 · 看兆头');break}
    if(S.k==='S')T.wrong=1;else if(left<=(S.k==='T'?jbWinT(g):jbWinN(g))&&!air){jbHit(g,T,1);break}else T.early=1}
   if(T.pt>=S.D){if(S.k==='S')jbHit(g,T,air,T.wrong?'下段 · 要跳，不是弹刀':'慢了 · 枪扫脚要跳');else jbHit(g,T,0,air?'不是下段 · 别跳':S.k==='T'?(T.early?'早了 · 枪尖一沉再见切':'慢了 · 突刺要弹刀见切'):(T.early?'早了 · 等刀光':'慢了 · 刀光一亮就弹'))}break}
  case'rec':if(T.pt>=.7){if(T.miss>=JB_MISS)jbEnd(g,T);else jbNext(g,T)}break}}
function jbEnd(g,T){if(T.end)return;T.end=1;T.ok2=T.ok>=JB_NEED;T.endT=1.4;T.ph='done';if(T.ok2){g.stamp(T.ok>=JB_TOT?'十二枪':'过',g.cx(),LH*.36,'#e2e8f0',T.ok>=JB_TOT?54:64);AU.play('sheath',.9,1,0,.4)}else{g.stamp('止',g.cx(),LH*.36,'#a8a29e',70);AU.tone(196,.6,'sine',.04,150)}}
function jbTrack(){const T=W_.trial;if(T.go<0)return '听枪 · 十藏端起稽古枪……';return `听枪 · 接住 ${T.ok}/${JB_NEED}|失手 ${T.miss}/${JB_MISS-1}`}
function jbFinish(g){const T=W_.trial,w=WS();W_.trial=null;g.lock=null;W_.spawnT=Math.max(W_.spawnT,8);const p=g.p;p.x=JB.x+70;p.face=-1;p.vx=0;g.camX=clamp(p.x-g.W*.45,0,WORLD.R-g.W);
 const n=T.ok,first=T.ok2&&w.q.s12!==2,nb=n>(w.jbBest||0);if(nb)w.jbBest=n;let msg,lines;
 if(!T.ok2){lines=[['jubei',`……接住 ${n} 枪。`],['jubei','别光盯着枪。刀上一亮就弹；枪尖一沉、亮出「突刺」，弹刀见切；腰一低扫脚，跳起来。'],['jubei','火还旺着。歇口气再来。']];msg=`听枪 · ${n}/${JB_NEED}，未成`}
 else if(first){w.q.s12=2;jbDay(w).won=1;g.soulRun+=1000;let got;if(!SV.charms.wind){SV.charms.wind=1;got='护符「听风」（回村外在护符栏装备）'}else{g.soulRun+=600;got='+600 魂玉（听风已有）'}
  lines=[['jubei','……好。'],['jubei',`${n} 枪，你接住了。焰鬼帐下的枪足轻，十个里也没一个能接满八枪。`],...(w.bossDone.hyoga?[['jubei','冰牙也是你斩的吧。雪岭的风，往后会小些。']]:[]),['jubei','这是军里发给斥候的护符「听风」。戴着它，枪尖还没递出来，你就听得见。'],['jubei','腿好之前我都在这儿烤火。想练枪，随时来。']];msg=`支线完成：听枪 · ${n} 枪 · +1000 魂玉 · ${got}`}
 else{const D=jbDay(w);lines=[['jubei',n>=JB_TOT?'十二枪，一枪不漏……这要是在战场上，我已经死了十二回。':'稳了。再快一点，就能在焰鬼的阵前活下来。']];msg=`听枪 · ${n} 枪${nb?'（新纪录）':''}`;if(!D.won){D.won=1;g.soulRun+=250;msg+='<br>今日首通 +250 魂玉'}else msg+='<br>今日奖励已领过'}
 if(first&&nb&&n>JB_NEED)msg+='（新纪录）';worldSave(g);g.hud();
 const go=()=>{if(g.mode!=='world')return;if(g.state==='LVL'||g.state==='TALK'||g.state==='PAUSE'){setTimeout(go,400);return}g.state='TALK';$('ctl').classList.add('hide');g.p.vx=0;
  talk(lines,()=>{g.state='PLAY';$('ctl').classList.remove('hide');g.hud();toast(msg)})};setTimeout(go,300)}
function jbAsk(g,C){const w=WS(),D=jbDay(w),bt=w.jbBest;
 if(g.en.some(e=>e.hp>0&&e.aggro&&Math.abs(e.x-g.p.x)<380)){toast('敌人就在近旁……先解决他们，再来练枪');AU.tone(180,.25,'triangle',.04,140);return}
 C(`雪岭稽古 · 十藏的稽古枪<div class="tsub">刀上一亮→弹刀 · 危·突刺→弹刀见切 · 危·下段→跳<br>十二枪中接住 ${JB_NEED} 枪 · 乱按不算 · 不伤血<br>${w.q.s12!==2?'首通：1000 魂玉 + 护符「听风」':D.won?'今日奖励已领':'今日首通 +250 魂玉'}${bt?` · 最多 ${bt} 枪`:''}</div>`,[['拔刀 · 听枪','go'],['离开','bye']],v=>{if(v==='go')jbStart(g)})}
function jbIntro(g,T,C){const w=WS();T([['jubei','……你的刀，赤备那些人教不出来。'],['jubei','我在焰鬼帐下是枪足轻。腿是断了，枪还拿得动。'],['jubei','焰鬼的兵也好，雪岭的鬼也好，出手前都有兆头——刀上一亮，枪尖一沉，腰一低。'],['jubei','我用稽古枪——枪头裹了布——出十二枪。你来接：一亮就弹刀；亮出「突刺」，弹刀见切；扫脚，就跳。'],['jubei','接住八枪，我把军里带出来的一件好东西给你。'],['nar','接受支线：'+SIDEQ.s12.n+' · 刀光→弹刀，突刺→弹刀见切，下段→跳']],()=>{w.q.s12=1;saveSV();jbAsk(g,C)})}
/* 十藏持稽古枪（tampo 枪：枪头裹布成球）。姿势：sh 沿枪身前后、ang 绕手转（正值枪尖下沉）、lg 身体前探 */
function jbPose(T,g){const G0={sh:0,ang:.12,lg:0};if(!T||T.go<0||T.end||!T.cur)return G0;const S=T.cur,k=S.k,ez=u=>{u=clamp(u,0,1);return u*u*(3-2*u)};
 const W=k==='N'?{sh:-12,ang:-.95,lg:-3}:k==='T'?{sh:-48,ang:0,lg:-6}:{sh:-30,ang:.62,lg:-4};
 if(T.ph==='wind'){const e=ez(T.pt/S.D),tr=S.D-T.pt<.3?Math.sin(T.clk*60)*.012:0;return{sh:G0.sh+(W.sh-G0.sh)*e,ang:G0.ang+(W.ang-G0.ang)*e+tr,lg:W.lg*e}}
 if(T.ph==='rec'){const ok=T.res==='ok',H=k==='N'?(ok?{sh:4,ang:-1.25,lg:2}:{sh:14,ang:-.22,lg:10}):k==='T'?(ok?{sh:30,ang:.55,lg:10}:{sh:42,ang:.04,lg:14}):{sh:46,ang:.62,lg:10};
  if(T.pt<.1){const e=ez(T.pt/.1);return{sh:W.sh+(H.sh-W.sh)*e,ang:W.ang+(H.ang-W.ang)*e,lg:W.lg+(H.lg-W.lg)*e}}const e=ez((T.pt-.28)/.4);return{sh:H.sh+(G0.sh-H.sh)*e,ang:H.ang+(G0.ang-H.ang)*e,lg:H.lg*(1-e)}}
 return G0}
const JBH={x:66,y:96};
function jbTip(x,face,P){const s=.95*SPR,L=JB.L+P.sh,px=JBH.x+Math.cos(P.ang)*L,py=JBH.y+Math.sin(P.ang)*L;return{x:x+face*s*(px-40.2),y:GY+s*(py-188)}}
function jbDraw(c,g,t){const T=W_.trial&&W_.trial.kind==='spear'?W_.trial:null,n=WORLD.npcs.find(o=>o.id==='jubei'),P=jbPose(T,g),face=1,x=n.x+P.lg,s=.95*SPR;
 c.fillStyle='rgba(0,0,0,.5)';c.beginPath();c.ellipse(x,GY+2,20,4,0,0,7);c.fill();
 c.save();c.translate(x,GY);c.scale(face*s,s);c.translate(-40.2,-188);c.translate(JBH.x,JBH.y);c.rotate(P.ang);c.lineCap='round';
 const a=-80+P.sh,b=JB.L+P.sh;c.strokeStyle='#4a3826';c.lineWidth=6;c.beginPath();c.moveTo(a,0);c.lineTo(b-8,0);c.stroke();c.strokeStyle='rgba(190,160,120,.35)';c.lineWidth=1.6;c.beginPath();c.moveTo(a+4,-1.6);c.lineTo(b-10,-1.6);c.stroke();
 c.fillStyle='#2a2018';c.fillRect(a-4,-4,8,8);c.fillStyle='#d8d2c4';c.beginPath();c.arc(b,0,11,0,7);c.fill();c.strokeStyle='#8a7f6a';c.lineWidth=2.4;c.beginPath();c.moveTo(b-9,-6);c.lineTo(b-9,6);c.stroke();c.strokeStyle='rgba(120,110,90,.6)';c.lineWidth=1.4;c.beginPath();c.arc(b,0,11,0,7);c.stroke();c.restore();
 drawFrame(c,'_1','n_jubei~',x,GY,face,.95);
 if(!T||T.end||T.go<0)return;const S=T.cur,tip=jbTip(x,face,P);
 if(T.ph==='wind'&&S.k==='N'&&S.D-T.pt<=jbWinN(g)){c.save();c.globalCompositeOperation='lighter';const sz=20+Math.sin(t*40)*4;c.strokeStyle='#fde68a';c.lineWidth=3;c.beginPath();c.moveTo(tip.x-sz,tip.y);c.lineTo(tip.x+sz,tip.y);c.moveTo(tip.x,tip.y-sz);c.lineTo(tip.x,tip.y+sz);c.stroke();c.restore()}
 if(T.ph==='wind'&&S.k!=='N'){const sc=1+Math.sin(t*30)*.06,y=GY-128,lab=S.k==='S'?'下段 · 跳起':'突刺 · 弹刀见切';c.save();c.translate(n.x,y);c.scale(sc,sc);c.font='900 30px SBSerif,serif';c.textAlign='center';c.lineWidth=5;c.strokeStyle='#1a0003';c.strokeText('危',0,0);c.fillStyle='#ff2a2a';c.fillText('危',0,0);
  c.font='900 11px SBSerif,serif';const tw=c.measureText(lab).width+10;c.fillStyle='rgba(16,4,8,.82)';c.beginPath();c.roundRect?c.roundRect(-tw/2,2,tw,14,4):c.rect(-tw/2,2,tw,14);c.fill();c.fillStyle=S.k==='S'?'#fbbf24':'#67e8f9';c.lineWidth=3;c.strokeText(lab,0,13);c.fillText(lab,0,13);c.restore();
  if(S.k==='S'){c.strokeStyle='rgba(251,191,36,.7)';c.lineWidth=3;c.setLineDash([8,6]);c.beginPath();c.moveTo(n.x+20,GY-6);c.lineTo(JB.P+24,GY-6);c.stroke();c.setLineDash([])}}
 if(!T.end){c.fillStyle='rgba(226,232,240,.2)';c.beginPath();c.ellipse(JB.P,GY+3,22,4,0,0,7);c.fill()}}
/* v51 赤鬼之门 · 老炮手铁斋的蜡丸（支线 s13「避弹」）：铁斋爬上物见橹，用装蜡丸的铁炮打十二发（三轮，第三轮有二连发）。
   红线将满、枪口一亮时按「闪」，让蜡丸落在闪避的无敌帧里 = 神闪（真实 nearMiss：架势回复、闪避冷却清零，所以二连发的第二发也来得及再闪）。
   神闪 8 发过关，第五次失手提前结束；跳开、铁伞挡下不算；不伤血。首通 1000 魂玉 + 护符「硝烟」（神闪后 1.5 秒内下一刀必定会心）。 */
const TP={x:10020};TP.tx=TP.x-30;TP.x0=TP.tx-70;TP.P=TP.tx+176;TP.ph=90;
const TPW=[[{D:1.5,v:900},{D:1.4,v:900},{D:1.5,v:900}],[{D:1.15,v:1500},{D:1,v:1500},{D:1.25,v:1500},{D:.95,v:1500}],[{D:1.05,v:1500,n:2},{D:.85,v:1500},{D:.95,v:1500,n:2}]],TPS=TPW.flat(),TP_TOT=TPS.reduce((a,s)=>a+(s.n||1),0),TP_NEED=8,TP_MISS=TP_TOT-TP_NEED+1,TP_GAP2=.42;
const TPR=[0,TPW[0].length,TPW[0].length+TPW[1].length];
VARS.n_teppo={body:[104,80,56],band:[196,78,52]};CAST.teppo={n:'老炮手 · 铁斋',c:'#fdba74'};WV.teppo='n_teppo~';
WORLD.npcs.push({id:'teppo',x:TP.x,n:'老炮手·铁斋'});
SIDEQ.s13={n:'避弹：在铁斋的蜡丸下神闪八次',giver:'teppo',rw:'1000 魂玉 + 护符「硝烟」· 之后每日首通 +250'};
CHARMS.splice(CHARMS.findIndex(c=>c.id==='undying'),0,{id:'smoke',n:'硝烟',icon:'powder',desc:'神闪后 1.5 秒内，下一刀必定会心。',price:1000});
function tpDay(w){const d=todayKey();if(!w.tpD||w.tpD.d!==d)w.tpD={d,won:0};return w.tpD}
// 枪口（物见橹上举枪）与瞄准点（玩家胸口）
function tpMuz(){const fy=GY-TP.ph,ty=GY-58,a=Math.atan2(ty-(fy-61),TP.P-(TP.tx+8));return{x:TP.tx+8+Math.cos(a)*34,y:fy-61+Math.sin(a)*34,a,ty}}
function tpStart(g){const p=g.p,x0=TP.x0;g.lock=[x0,x0+g.W];
 for(const e of g.en.slice())if(!e.boss){const id=e.camp||e.named;if(id)delete W_.active[id];g.en.splice(g.en.indexOf(e),1)}g.proj=[];g.hz=[];
 p.x=TP.P;p.y=GY;p.vy=0;p.face=-1;p.vx=0;p.st='IDLE';g.camX=x0;W_.fade=.5;W_.bamRest=null;
 W_.trial={kind:'gun',x0,st:[],fall:[],clk:0,go:-1.6,si:-1,ph:'wait',pt:0,cur:null,ok:0,miss:0,run:0,best:0,b:[],fired:0,end:0,res:null,mf:0,smk:[],shot:0};
 g.stamp('避弹',g.cx(),LH*.3,'#fde68a',50);AU.play('draw',.8);g.hud()}
function tpNext(g,T){T.si++;if(T.si>=TPS.length){T.ph='fly';T.last=1;return}T.cur=TPS[T.si];T.fired=0;const r=TPR.indexOf(T.si);
 if(r>0){T.ph='gap';T.pt=0;g.text(TP.tx+120,GY-176,r===1?'第二轮 · 换真弹速':'第三轮 · 二连发','#fde68a',1.1);AU.tone(330,.5,'sine',.02,null)}else{T.ph='load';T.pt=0}}
function tpFire(g,T){const M=tpMuz(),v=T.cur.v;T.b.push({x:M.x,y:M.y,vx:Math.cos(M.a)*v,vy:Math.sin(M.a)*v,res:0});T.fired++;T.shot++;T.mf=.09;
 AU.play('boom',.42,1.9);AU.hiss(.14,2400,300,.18,'lowpass');g.shake=Math.max(g.shake,3);g.sparks(M.x,M.y,'#fde68a',7,260);for(let i=0;i<4;i++)T.smk.push({x:M.x+rand(-4,6),y:M.y+rand(-4,4),r:rand(6,10),a:.5,vx:rand(10,40),vy:rand(-30,-12)})}
function tpRes(g,T,b,ok,why){const p=g.p;b.res=ok?1:-1;if(T.end)return;
 if(ok){T.ok++;T.run++;T.best=Math.max(T.best,T.run);}
 else{T.miss++;T.run=0;AU.play('thud',.6,1.2);AU.thump(90,.35,.2);vib([30]);g.shake=Math.max(g.shake,3);p.vx=0;for(let i=0;i<10;i++)g.parts.push({x:b.x,y:b.y,vx:rand(-160,160),vy:rand(-220,-40),l:rand(.3,.6),ml:.6,c:'#f5f5f4',g:900});g.text(p.x-10,GY-118,why,'#cbd5e1',1.1)}}
function tpUpdate(g,dt){const T=W_.trial,p=g.p;if(!T||T.kind!=='gun')return;T.clk+=dt;T.mf=Math.max(0,T.mf-dt);
 for(const s of T.smk){s.x+=s.vx*dt;s.y+=s.vy*dt;s.r+=dt*16;s.a-=dt*.45}T.smk=T.smk.filter(s=>s.a>0);
 if(!T.end){if(p.st!=='DASH')p.x=clamp(p.x,TP.P-8,TP.P+6);else p.x=clamp(p.x,TP.P-14,TP.P+8);if(p.st==='IDLE'||p.st==='RUN')p.face=-1}
 // 蜡丸：逐段扫过本帧路径（避免慢帧时穿身而过）
 for(const b of T.b){const ox=b.x,oy=b.y;b.x+=b.vx*dt;b.y+=b.vy*dt;if(b.res)continue;let hit=false;
  for(let i=1;i<=8&&!hit;i++){const x=ox+(b.x-ox)*i/8,y=oy+(b.y-oy)*i/8;if(Math.abs(x-p.x)<22&&y>p.y-100&&y<p.y-4)hit=true}
  if(hit){if(p.dashT>0||p.inv>0){const n0=p.nmAt;g.nearMiss('GUN',{x:b.x-b.vx*.1});if(p.nmAt!==n0)tpRes(g,T,b,1);else tpRes(g,T,b,0,'一次闪只躲一发 · 神闪后再闪')}
   else if(p.umb>0){AU.block();b.x=p.x;tpRes(g,T,b,0,'铁伞挡下不算 · 这里练「闪」')}
   else tpRes(g,T,b,0,p.dodgeAt!=null&&g.time-p.dodgeAt<.9?'早了 · 等红线将满再闪':'慢了 · 红线将满、枪口一亮就闪');if(b.res<0)b.dead=1}
  else if(b.y>=GY||b.x>p.x+60){tpRes(g,T,b,0,p.y<GY-24?'跳开不算 · 这里练「闪」':'慢了 · 红线将满、枪口一亮就闪');b.dead=1;g.dust(b.x,4)}}
 T.b=T.b.filter(b=>!b.dead&&b.y<GY+20&&b.x<T.x0+g.W+80);
 if(T.end){T.endT-=dt;if(T.endT<=0)tpFinish(g);return}
 if(T.go<0){T.go+=dt;if(T.go>=0)tpNext(g,T);return}
 T.pt+=dt;const S=T.cur;
 switch(T.ph){
  case'gap':if(T.pt>=1.1){T.ph='load';T.pt=0}break;
  case'load':if(T.pt>=.5){T.ph='aim';T.pt=0;AU.tone(240,.12,'triangle',.014,300)}break;
  case'aim':if(T.pt>=S.D){tpFire(g,T);if((S.n||1)>1){T.ph='aim2';T.pt=0}else{T.ph='fly';T.pt=0}}break;
  case'aim2':if(T.pt>=TP_GAP2){tpFire(g,T);T.ph='fly';T.pt=0}break;
  case'fly':if(!T.b.some(b=>!b.res)){if(T.last||T.miss>=TP_MISS){tpEnd(g,T);break}T.ph='rec';T.pt=0}break;
  case'rec':if(T.pt>=.6)tpNext(g,T);break}}
function tpEnd(g,T){if(T.end)return;T.end=1;T.ok2=T.ok>=TP_NEED;T.endT=1.4;T.ph='done';if(T.ok2){g.stamp(T.ok>=TP_TOT?'十二发':'过',g.cx(),LH*.36,'#fde68a',T.ok>=TP_TOT?54:64);AU.play('sheath',.9,1,0,.4)}else{g.stamp('止',g.cx(),LH*.36,'#a8a29e',70);AU.tone(196,.6,'sine',.04,150)}}
function tpTrack(){const T=W_.trial;if(T.go<0)return '避弹 · 铁斋爬上物见橹……';return `避弹 · 神闪 ${T.ok}/${TP_NEED}|失手 ${T.miss}/${TP_MISS-1}`}
function tpFinish(g){const T=W_.trial,w=WS();W_.trial=null;g.lock=null;W_.spawnT=Math.max(W_.spawnT,8);const p=g.p;p.x=TP.x+70;p.face=-1;p.vx=0;g.camX=clamp(p.x-g.W*.45,0,WORLD.R-g.W);
 const n=T.ok,first=T.ok2&&w.q.s13!==2,nb=n>(w.tpBest||0);if(nb)w.tpBest=n;let msg,lines;
 if(!T.ok2){lines=[['teppo',`……躲过 ${n} 发。`],['teppo','别盯着我的手，盯着红线。红线将满、枪口一亮就闪——早了，闪完蜡丸才到；晚了，蜡丸已经在你身上了。'],['teppo','火绳还长着。再来。']];msg=`避弹 · ${n}/${TP_NEED}，未成`}
 else if(first){w.q.s13=2;tpDay(w).won=1;g.soulRun+=1000;let got;if(!SV.charms.smoke){SV.charms.smoke=1;got='护符「硝烟」（回村外在护符栏装备）'}else{g.soulRun+=600;got='+600 魂玉（硝烟已有）'}
  lines=[['teppo','……好。'],['teppo',`${n} 发。赤备的铁炮组一轮齐射，也就十二发。`],...(w.bossDone.enki?[['teppo','焰鬼一死，东边炮台的号令也乱了。可那些铁炮还在，你记着这个节奏。']]:[]),['teppo','这是我当年的火药袋，护符「硝烟」。神闪之后，敌人还在烟里找你——那一刀，必中要害。'],['teppo','我在这儿守着火绳。想练，随时来。']];msg=`支线完成：避弹 · ${n} 发 · +1000 魂玉 · ${got}`}
 else{const D=tpDay(w);lines=[['teppo',n>=TP_TOT?'十二发，一发没沾身……当年炮台前要有你这样的人，焰鬼的铁炮早就哑了。':'闪得稳了。到了炮台前，就是这个节奏。']];msg=`避弹 · ${n} 发${nb?'（新纪录）':''}`;if(!D.won){D.won=1;g.soulRun+=250;msg+='<br>今日首通 +250 魂玉'}else msg+='<br>今日奖励已领过'}
 if(first&&nb&&n>TP_NEED)msg+='（新纪录）';worldSave(g);g.hud();
 const go=()=>{if(g.mode!=='world')return;if(g.state==='LVL'||g.state==='TALK'||g.state==='PAUSE'){setTimeout(go,400);return}g.state='TALK';$('ctl').classList.add('hide');g.p.vx=0;
  talk(lines,()=>{g.state='PLAY';$('ctl').classList.remove('hide');g.hud();toast(msg)})};setTimeout(go,300)}
function tpAsk(g,C){const w=WS(),D=tpDay(w),bt=w.tpBest;
 if(g.en.some(e=>e.hp>0&&e.aggro&&Math.abs(e.x-g.p.x)<380)){toast('敌人就在近旁……先解决他们，再来练闪');AU.tone(180,.25,'triangle',.04,140);return}
 C(`鬼门铁炮 · 铁斋的蜡丸<div class="tsub">红线将满、枪口一亮→闪 · 二连发：神闪后立刻再闪<br>十二发中神闪 ${TP_NEED} 发 · 跳开/铁伞不算 · 不伤血<br>${w.q.s13!==2?'首通：1000 魂玉 + 护符「硝烟」':D.won?'今日奖励已领':'今日首通 +250 魂玉'}${bt?` · 最多 ${bt} 发`:''}</div>`,[['站定 · 避弹','go'],['离开','bye']],v=>{if(v==='go')tpStart(g)})}
function tpTalk(g,T,C){const w=WS();
 if(!w.q.s13)T([['teppo','……站住。再往前一步，就进了我的射程。'],['teppo','别紧张，这杆铁炮里装的是蜡丸——打在身上只疼，不见血。'],['teppo','我叫铁斋，从前是焰鬼帐下的铁炮组头。他叫我们朝村子开枪，我把火绳掐了。'],['teppo','铁炮的子弹，刀弹不开。红线一亮就是在瞄你；红线将满、枪口一亮——那一瞬按「闪」，子弹就从你身上穿过去。这叫「神闪」。'],['teppo','神闪之后架势回来，闪也立刻能再用。第三轮我打二连发：第一发闪准了，第二发才来得及。'],['teppo','十二发里神闪八发，我把当年的火药袋给你。'],['nar','接受支线：'+SIDEQ.s13.n+' · 红线将满→闪（跳开、铁伞都不算）']],()=>{w.q.s13=1;saveSV();tpAsk(g,C)});
 else C('铁斋往火绳上吹了口气，火星一亮。',[['站定 · 避弹','go'],['闲谈','chat'],['离开','bye']],v=>{if(v==='go')tpAsk(g,C);else if(v==='chat')T([['teppo',w.bossDone.enki?'焰鬼死了？……那这杆枪，往后就只打蜡丸了。':'东边炮台那几杆铁炮，瞄人的红线比我的还长。别站着等，红线将满就闪。'],['teppo',w.q.s9===2?'阿菊把灯点亮了。夜里看得见路，我也睡得着了。':'阿菊每晚都去看那三盏灯笼。灯灭着，她就不肯回来。']])})}
/* 物见橹 + 铁斋（平时站在橹下，试炼时站上橹台举枪）；红线、枪口火光、蜡丸、硝烟 */
function tpTower(c,x){const b=GY+4,top=GY-TP.ph;c.fillStyle=WCOL;c.fillRect(x-34,top,5,b-top);c.fillRect(x+29,top,5,b-top);c.fillRect(x-40,top-4,80,7);c.fillRect(x-38,top-22,4,18);c.fillRect(x+34,top-22,4,18);c.fillRect(x-38,top-24,76,4);
 c.strokeStyle=WCOL;c.lineWidth=4;c.beginPath();c.moveTo(x-31,top+6);c.lineTo(x+31,b-36);c.moveTo(x+31,top+6);c.lineTo(x-31,b-36);c.moveTo(x-31,b-36);c.lineTo(x+31,b-36);c.stroke();
 c.strokeStyle='rgba(120,96,70,.5)';c.lineWidth=1.4;c.beginPath();for(let y=top+18;y<b-6;y+=14){c.moveTo(x-30,y);c.lineTo(x-24,y)}c.stroke()}
function tpGun(c,x,y,a){c.save();c.translate(x,y);c.rotate(a);c.fillStyle='#3b2a1a';c.fillRect(-18,-3,44,6);c.fillRect(-18,-1,8,6);c.fillStyle='#1f1a17';c.fillRect(14,-2,28,3.4);c.fillStyle='#8a6a3a';c.fillRect(30,-2.4,2,4.2);c.fillStyle='#b45309';c.fillRect(2,-4.5,3,2);c.fillStyle='rgba(214,190,150,.35)';c.fillRect(-18,-3,44,1.2);c.restore()}
function tpDraw(c,g,t){const T=W_.trial&&W_.trial.kind==='gun'?W_.trial:null,n=WORLD.npcs.find(o=>o.id==='teppo');tpTower(c,TP.tx);
 const on=T&&!T.end||T&&T.end&&T.endT>.2;
 if(!on){const face=g.p.x>=n.x?1:-1;c.fillStyle='rgba(0,0,0,.5)';c.beginPath();c.ellipse(n.x,GY+2,20,4,0,0,7);c.fill();const ga=face>0?Math.PI+.8:-.8,gx=n.x-face*4,gy=GY-58;tpGun(c,gx,gy,ga);drawFrame(c,'_1','n_teppo~',n.x,GY,face,.95);
  const fx=gx+Math.cos(ga)*3+Math.sin(ga)*5,fy=gy+Math.sin(ga)*3-Math.cos(ga)*5;c.fillStyle=`rgba(251,146,60,${.6+.4*Math.sin(t*9)})`;c.beginPath();c.arc(fx,fy,1.8,0,7);c.fill();return}
 const fy=GY-TP.ph,M=tpMuz(),aim=T.ph==='aim'||T.ph==='aim2'||T.mf>0;drawFrame(c,aim?'_14':'_1','n_teppo~',TP.tx,fy,1,.95);tpGun(c,TP.tx+8,fy-61,aim?M.a:.55);
 if(T.ph==='aim'||T.ph==='aim2'){const k=T.ph==='aim'?T.pt/T.cur.D:.55+.45*T.pt/TP_GAP2,full=k>.86,L=Math.hypot(TP.P-M.x,M.ty-M.y)*(.25+.75*k);c.strokeStyle=full&&Math.floor(t*24)%2?'rgba(255,240,220,.95)':`rgba(255,30,30,${.3+k*.6})`;c.lineWidth=1+k*2;c.beginPath();c.moveTo(M.x,M.y);c.lineTo(M.x+Math.cos(M.a)*L,M.y+Math.sin(M.a)*L);c.stroke();
  if(full){c.save();c.globalCompositeOperation='lighter';c.fillStyle='rgba(255,200,120,.55)';c.beginPath();c.arc(M.x,M.y,5+Math.sin(t*50)*2,0,7);c.fill();c.restore()}
  if((T.cur.n||1)>1){const lab=T.ph==='aim'?'二连 · 神闪后再闪':'第二发！',y=fy-90;c.save();c.font='900 12px SBSerif,serif';c.textAlign='center';const tw=c.measureText(lab).width+12;c.fillStyle='rgba(16,4,8,.82)';c.beginPath();c.roundRect?c.roundRect(TP.tx+70-tw/2,y-11,tw,16,4):c.rect(TP.tx+70-tw/2,y-11,tw,16);c.fill();c.lineWidth=3;c.strokeStyle='#1a0003';c.strokeText(lab,TP.tx+70,y+2);c.fillStyle='#fbbf24';c.fillText(lab,TP.tx+70,y+2);c.restore()}}
 if(T.mf>0){c.save();c.globalCompositeOperation='lighter';const r=14*T.mf/.09+6;const gr=c.createRadialGradient(M.x,M.y,1,M.x,M.y,r*2);gr.addColorStop(0,'rgba(255,250,220,.95)');gr.addColorStop(.4,'rgba(255,170,60,.6)');gr.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=gr;c.fillRect(M.x-r*2,M.y-r*2,r*4,r*4);c.restore()}
 for(const s of T.smk){c.fillStyle=`rgba(200,196,190,${s.a*.5})`;c.beginPath();c.arc(s.x,s.y,s.r,0,7);c.fill()}
 for(const b of T.b){const sp=Math.hypot(b.vx,b.vy),ux=b.vx/sp,uy=b.vy/sp;c.save();c.globalCompositeOperation='lighter';c.strokeStyle='rgba(255,236,200,.5)';c.lineWidth=3;c.beginPath();c.moveTo(b.x-ux*26,b.y-uy*26);c.lineTo(b.x,b.y);c.stroke();c.restore();c.fillStyle='#f5f0e6';c.beginPath();c.arc(b.x,b.y,4,0,7);c.fill();c.fillStyle='rgba(120,100,80,.6)';c.beginPath();c.arc(b.x+1.2,b.y+1.2,1.6,0,7);c.fill()}
 if(!T.end){c.fillStyle='rgba(226,232,240,.2)';c.beginPath();c.ellipse(TP.P,GY+3,22,4,0,0,7);c.fill()}}
/* v56 白芒原·天守 · 旧足轻权六的回旋木人（支线 s14「踏头」）：六境里唯一没有试炼的一境，也是唯一没人教「踏头」的地方（军令里却要「踏头 0/4」）。
   木人从地里升起，横杆往后一拧、头上亮「危·下段」→ 跳起躲过贴地横扫 → 人在半空再按「跳」踩在木人头上 = 踏头（core.js jump() 里调用 stStomp，与真踏头同一套手感：弹起、踏 字、震屏）。
   十个木人三轮（第二轮起有从背后升起的，第三轮更快），踏中 7 个过关，第四次失手提前结束；被扫中、只跳不踏、离得太远各有提示；不伤血。
   首通 1000 魂玉 + 护符「鸦踏」（踏头削架势 +60%，并回复 1 枚灵符）；之后每日首通 +250。 */
const ST={x:18330,H:100,L:118};ST.x0=ST.x-90;
const STW=[[{D:1.35,O:1.3},{D:1.3,O:1.25},{D:1.3,O:1.2}],[{D:1.05,O:1.05},{D:1,O:1,b:1},{D:.95,O:1},{D:.95,O:.95,b:1}],[{D:.8,O:.85,b:1},{D:.75,O:.8},{D:.75,O:.8,b:1}]],STS=STW.flat(),ST_TOT=STS.length,ST_NEED=7,ST_MISS=ST_TOT-ST_NEED+1;
const STR=[0,STW[0].length,STW[0].length+STW[1].length];
VARS.n_gon={body:[112,104,92],band:[176,150,92]};CAST.gon={n:'旧足轻 · 权六',c:'#d6d3d1'};WV.gon='n_gon~';
WORLD.npcs.push({id:'gon',x:ST.x,n:'旧足轻·权六'});
SIDEQ.s14={n:'踏头：在权六的回旋木人上踏中七次',giver:'gon',rw:'1000 魂玉 + 护符「鸦踏」· 之后每日首通 +250'};
CHARMS.splice(CHARMS.findIndex(c=>c.id==='undying'),0,{id:'crow',n:'鸦踏',icon:'crow-dive',desc:'踏头削架势 +60%，并回复 1 枚灵符。',price:900});
function stDay(w){const d=todayKey();if(!w.stD||w.stD.d!==d)w.stD={d,won:0};return w.stD}
function stStart(g){const p=g.p,x0=ST.x0;g.lock=[x0,x0+g.W];
 for(const e of g.en.slice())if(!e.boss){const id=e.camp||e.named;if(id)delete W_.active[id];g.en.splice(g.en.indexOf(e),1)}g.proj=[];g.hz=[];
 const bd=stBounds(g,x0),gp=stGonSpot(g,x0,bd),gx=gp.x,gy=gp.y;p.x=(bd[0]+bd[1])/2;p.y=GY;p.vy=0;p.face=1;p.vx=0;p.st='IDLE';g.camX=x0;W_.fade=.5;W_.bamRest=null;
 W_.trial={kind:'stomp',x0,bd,gx,gy,gx0:ST.x,st:[],clk:0,go:-1.5,si:-1,ph:'wait',pt:0,cur:null,s:null,ok:0,miss:0,run:0,best:0,end:0,bits:[]};
 g.stamp('踏头',g.cx(),LH*.3,'#fbbf24',50);AU.play('draw',.8);g.hud()}
// 木人能升起的范围：摇杆右边到右侧按钮群左边之间（手机上木人不会藏在按钮/摇杆下面）；按真实按钮位置算，按钮布局不对时退回整屏
function stBounds(g,x0){let lo=x0+70,hi=x0+g.W-70;try{const sx=innerWidth/g.W,sy=innerHeight/LH,y0=(GY-ST.H-66)*sy,y1=(GY-ST.H+24)*sy,R=id=>{const e=$(id);if(!e||!e.offsetWidth||e.classList.contains('hide'))return null;const r=e.getBoundingClientRect();return r.top<y1&&r.bottom>y0?r:null};
 // 只看与木人头部、「危」字同高的按钮：身子在小屏上难免被按钮挡一点，头和「危」必须露出来
 const st=R('stickBase'),bl=['bHeal','bArt','bParry','bSlash','bTool','bDash','bJump','bSwap'].map(R).filter(Boolean);const a=st?x0+st.right/sx+46:lo,b=bl.length?x0+Math.min(...bl.map(r=>r.left))/sx-46:hi;if(b-a>=190){lo=Math.max(lo,a);hi=Math.min(hi,b)}}catch(e){}return[lo,hi]}
// 试炼中权六不再站在原地（会整个藏在摇杆下面）：摇杆右侧有空地就退到那里看着（场地左界相应右移），
// 屏幕太窄（SE）就站上摇杆上方的木台；找不到摇杆就留在原地
function stGonSpot(g,x0,bd){const no={x:ST.x,y:GY};try{const e=$('stickBase');if(!e||!e.offsetWidth||e.classList.contains('hide'))return no;const r=e.getBoundingClientRect(),sx=innerWidth/g.W,sy=innerHeight/LH;if(r.right<=0||r.right>innerWidth*.5)return no;
 const gx=x0+r.right/sx+24;if(bd[1]-Math.max(bd[0],gx+38)>=190){bd[0]=Math.max(bd[0],gx+38);return{x:gx,y:GY}}
 const top=r.top/sy-6,x=clamp(Math.min(bd[0]-38,x0+(r.left+r.right)/2/sx),x0+26,x0+g.W*.4);if(top<GY-150||top>GY-30)return no;return{x,y:top,stand:1}}catch(e){return no}}
function stGonPos(T){if(!T||T.gx==null)return ST.x;const k=clamp(T.clk/.7,0,1),e=k*k*(3-2*k);return T.gx0+(T.gx-T.gx0)*e}
function stStand(c,x,y){const b=GY+4;c.fillStyle='#3b2a1c';c.fillRect(x-26,y,4,b-y);c.fillRect(x+22,y,4,b-y);c.save();c.strokeStyle='#3b2a1c';c.lineWidth=3;c.beginPath();c.moveTo(x-24,y+8);c.lineTo(x+24,b-6);c.moveTo(x+24,y+8);c.lineTo(x-24,b-6);c.stroke();c.restore();c.fillStyle='#5b4330';c.fillRect(x-32,y,64,6);c.fillStyle='#7a5c40';c.fillRect(x-32,y,64,2)}
// 木人升起的位置：玩家面前（b:1 时在背后）约 95 px；出界就翻到另一侧；太贴身就放到另一头
function stSpot(g,T,back){const p=g.p,lo=T.bd[0],hi=T.bd[1];let d=(back?-1:1)*p.face;let x=p.x+d*95;if(x<lo||x>hi){d=-d;x=p.x+d*95}x=clamp(x,lo,hi);if(Math.abs(x-p.x)<60)x=p.x-lo>hi-p.x?lo:hi;return x}
function stNext(g,T){T.si++;if(T.si>=ST_TOT){stEnd(g,T);return}T.cur=STS[T.si];const r=STR.indexOf(T.si);
 if(r>0){T.ph='gap';T.pt=0;g.text(g.cx(),GY-176,r===1?'第二轮 · 背后也会升起':'第三轮 · 横扫更快','#fde68a',1.1);AU.tone(330,.5,'sine',.02,null)}else stRise(g,T)}
function stRise(g,T){const x=stSpot(g,T,T.cur.b);T.s={x,ph:'rise',pt:0,up:0,dir:g.p.x>=x?1:-1,res:0,jumped:0,arm:0,sink:0};T.ph='post';T.pt=0;g.dust(x,10);AU.thump(70,.3,.18)}
function stRes(g,T,ok,why){const s=T.s,p=g.p;if(!s||s.res)return;s.res=ok?1:-1;s.ph='down';s.pt=0;
 if(ok){T.ok++;T.run++;T.best=Math.max(T.best,T.run);for(let i=0;i<16;i++)T.bits.push({x:s.x+rand(-10,10),y:GY-ST.H+rand(-6,6),vx:rand(-200,200),vy:rand(-320,-80),r:rand(0,6),l:rand(.5,.9)})}
 else{T.miss++;T.run=0;AU.play('thud',.6,1.2);AU.thump(90,.35,.2);vib([30]);g.shake=Math.max(g.shake,3);if(why.startsWith('被扫中')||why.startsWith('闪不算')){g.dust(p.x,10);g.sparks(p.x,GY-10,'#fde68a',8,260);p.vx=s.dir*180}g.text(p.x,GY-128,why,'#cbd5e1',1.2)}}
// core.js jump()：空中二段跳时若靠近活着的木人 → 当作踏头（返回木人的位置与高度）
function stStomp(g){const T=W_.trial,p=g.p;if(!T||T.kind!=='stomp'||T.end)return null;const s=T.s;if(!s||s.res||s.ph==='rise'&&s.up<.6||s.ph==='down')return null;if(Math.abs(s.x-p.x)>=110)return null;stRes(g,T,1);return{x:s.x,h:ST.H}}
function stUpdate(g,dt){const T=W_.trial,p=g.p;if(!T||T.kind!=='stomp')return;T.clk+=dt;
 for(const b of T.bits){b.x+=b.vx*dt;b.y+=b.vy*dt;b.vy+=900*dt;b.r+=dt*8;b.l-=dt}T.bits=T.bits.filter(b=>b.l>0);
 const s=T.s;if(s){s.pt+=dt;
  if(s.ph==='rise'){s.up=Math.min(1,s.pt/.4);if(s.pt>=.4){s.ph='wind';s.pt=0;s.dir=p.x>=s.x?1:-1;AU.danger()}}
  else if(s.ph==='wind'){s.dir=p.x>=s.x?1:-1;s.arm=-Math.min(1,s.pt/(T.cur.D*.6));if(p.y<GY-14)s.jumped=1;if(s.pt>=T.cur.D){s.ph='sweep';s.pt=0;s.hitC=0;AU.play('swing2',.7,.62);AU.hiss(.2,900,260,.2,'lowpass')}}
  else if(s.ph==='sweep'){s.arm=-1+2*Math.min(1,s.pt/.16);if(p.y<GY-14)s.jumped=1;
   if(!s.hitC&&s.pt>=.08){s.hitC=1;const dx=Math.abs(p.x-s.x);if(dx<ST.L+12&&p.y>GY-26)stRes(g,T,0,p.dashT>0?'闪不算 · 下段「危」→ 跳':'被扫中 · 看到下段「危」就跳');else if(dx<ST.L+12)g.text(s.x,GY-ST.H-20,'再按「跳」· 踩头！','#fde68a',.7)}
   if(s.pt>=.16&&!s.res){s.ph='open';s.pt=0}}
  else if(s.ph==='open'){s.arm=Math.cos(s.pt*7)*.5;if(p.y<GY-14)s.jumped=1;if(s.pt>=T.cur.O)stRes(g,T,0,Math.abs(p.x-s.x)>=110?'离太远 · 跳过下段，落在它身边再踩':s.jumped?'只跳不踏 · 人在半空再按一次「跳」':'它在等你 · 跳起来，空中再按「跳」')}
  else if(s.ph==='down'){s.sink=Math.min(1,s.pt/.45);if(s.pt>=.8){T.s=null;if(T.miss>=ST_MISS||T.si>=ST_TOT-1){stEnd(g,T)}else{T.ph='rec';T.pt=0}}}}
 if(T.end){T.endT-=dt;if(T.endT<=0)stFinish(g);return}
 if(T.go<0){T.go+=dt;if(T.go>=0)stNext(g,T);return}
 T.pt+=dt;
 if(T.ph==='gap'&&T.pt>=1.1)stRise(g,T);else if(T.ph==='rec'&&T.pt>=.25)stNext(g,T)}
function stEnd(g,T){if(T.end)return;T.end=1;T.ok2=T.ok>=ST_NEED;T.endT=1.4;T.ph='done';if(T.ok2){g.stamp(T.ok>=ST_TOT?'十踏':'過',g.cx(),LH*.36,'#fbbf24',T.ok>=ST_TOT?56:64);AU.play('sheath',.9,1,0,.4)}else{g.stamp('止',g.cx(),LH*.36,'#a8a29e',70);AU.tone(196,.6,'sine',.04,150)}}
function stTrack(){const T=W_.trial;if(T.go<0)return '踏头 · 权六拧紧了木人……';return `踏头 · 木人 ${T.ok}/${ST_NEED}|失手 ${T.miss}/${ST_MISS-1}`}
function stFinish(g){const T=W_.trial,w=WS();W_.trial=null;g.lock=null;W_.spawnT=Math.max(W_.spawnT,8);const p=g.p;p.x=ST.x+70;p.y=GY;p.face=-1;p.vx=0;g.camX=clamp(p.x-g.W*.45,0,WORLD.R-g.W);
 const n=T.ok,first=T.ok2&&w.q.s14!==2,nb=n>(w.stBest||0);if(nb)w.stBest=n;let msg,lines;
 if(!T.ok2){lines=[['gon',`……踏中 ${n} 个。`],['gon','先跳，躲过贴地那一扫；人还在半空，再按一次「跳」。别等落地——落了地，就只是躲开而已。'],['gon','木人不会累。再来。']];msg=`踏头 · ${n}/${ST_NEED}，未成`}
 else if(first){w.q.s14=2;stDay(w).won=1;g.soulRun+=1000;let got;if(!SV.charms.crow){SV.charms.crow=1;got='护符「鸦踏」（回村外在护符栏装备）'}else{g.soulRun+=600;got='+600 魂玉（鸦踏已有）'}
  lines=[['gon','……好脚力。'],['gon',`十个里踏中 ${n} 个。当年天守的新兵，要练一整个冬天。`],['gon','天守近卫的枪足轻、铁棒鬼，扫下段扫惯了——你就踩他们的头。'],['gon','这枚护符是我那队的旗印，一只踩着枪尖的乌鸦，叫「鸦踏」。戴上它，踏头削的架势更深，还能顺手摸回一枚灵符。'],['gon','木人我留着。腿脚生了，随时回来。']];msg=`支线完成：踏头 · ${n} 个 · +1000 魂玉 · ${got}`}
 else{const D=stDay(w);lines=[['gon',n>=ST_TOT?'十个全踏，一个没漏……天守的近卫要是有你一半的脚力，城也不会丢。':'脚下稳了。到了天守前，就是这个节奏。']];msg=`踏头 · ${n} 个${nb?'（新纪录）':''}`;if(!D.won){D.won=1;g.soulRun+=250;msg+='<br>今日首通 +250 魂玉'}else msg+='<br>今日奖励已领过'}
 if(first&&nb&&n>ST_NEED)msg+='（新纪录）';worldSave(g);g.hud();
 const go=()=>{if(g.mode!=='world')return;if(g.state==='LVL'||g.state==='TALK'||g.state==='PAUSE'){setTimeout(go,400);return}g.state='TALK';$('ctl').classList.add('hide');g.p.vx=0;
  talk(lines,()=>{g.state='PLAY';$('ctl').classList.remove('hide');g.hud();toast(msg)})};setTimeout(go,300)}
function stAsk(g,C){const w=WS(),D=stDay(w),bt=w.stBest;
 if(g.en.some(e=>e.hp>0&&e.aggro&&Math.abs(e.x-g.p.x)<380)){toast('敌人就在近旁……先解决他们，再来练踏头');AU.tone(180,.25,'triangle',.04,140);return}
 C(`天守下 · 权六的回旋木人<div class="tsub">危·下段→跳 · 人在半空再按「跳」踩头<br>十个木人踏中 ${ST_NEED} 个 · 第二轮起会从背后升起 · 不伤血<br>${w.q.s14!==2?'首通：1000 魂玉 + 护符「鸦踏」':D.won?'今日奖励已领':'今日首通 +250 魂玉'}${bt?` · 最多 ${bt} 个`:''}</div>`,[['上场 · 踏头','go'],['离开','bye']],v=>{if(v==='go')stStart(g)})}
function gonTalk(g,T,C){const w=WS();
 if(!w.q.s14)T([['gon','……又一个往天守去的。先别急，过我这关。'],['gon','我叫权六，从前是天守的足轻。新兵都是我用这几根回旋木人练出来的。'],['gon','天守近卫爱用下段：枪杆、铁棒贴着地扫过来。看到「危 · 下段」，跳。'],['gon','光跳还不够。人在半空，再按一次「跳」——踩在他头上，这叫「踏头」。架势一下就塌。'],['gon','十个木人里踏中七个，我把那队的旗印给你。'],['nar','接受支线：'+SIDEQ.s14.n+' · 危·下段→跳，空中再按「跳」']],()=>{w.q.s14=1;saveSV();stAsk(g,C)});
 else C('权六拍了拍木人的横杆，木头吱呀一响。',[['上场 · 踏头','go'],['闲谈','chat'],['离开','bye']],v=>{if(v==='go')stAsk(g,C);else if(v==='chat')T([['gon',w.bossDone.saint?'剑圣走了……天守的灯，今晚是谁点的呢。':'天守里那位白鬓的剑圣，从不扫下段。他的刀，你得自己去看。'],['gon',w.q.s7===2?'剑冢那个无名，前几天来过，盯着木人看了一下午，一句话没说。':'剑冢那边住着个怪人，叫无名。他说「刀会替人回答」——我只会教人跳。']])})}
/* 回旋木人：木桩 + 草扎的头 + 红鉢卷；贴地的横杆往后一拧（危·下段）再横扫过来；被踏中时草屑四散、木人沉回地里 */
function stPost(c,x,up,sink,arm,dir,t,warn){const H=ST.H*up*(1-sink*.9),b=GY+4,top=b-H;if(H<4)return;c.save();
 c.fillStyle='rgba(0,0,0,.45)';c.beginPath();c.ellipse(x,GY+2,18,4,0,0,7);c.fill();
 c.fillStyle='#5b4330';c.fillRect(x-5,top+16,10,H-16);c.fillStyle='rgba(255,230,190,.12)';c.fillRect(x-5,top+16,2,H-16);
 c.fillStyle='#a18452';for(const k of[.35,.62])c.fillRect(x-6,top+H*k,12,3);
 if(H>40){const ay=b-18,ext=ST.L*arm*dir,ax=x+ext;c.strokeStyle=warn?'#7f1d1d':'#4a3626';c.lineWidth=6;c.lineCap='round';c.beginPath();c.moveTo(x,ay);c.lineTo(ax,ay);c.stroke();
  c.fillStyle='#a18452';c.fillRect(x-7,ay-4,14,8);
  if(warn){c.save();c.globalCompositeOperation='lighter';c.strokeStyle=`rgba(255,40,40,${.35+.25*Math.sin(t*24)})`;c.lineWidth=10;c.beginPath();c.moveTo(x,ay);c.lineTo(ax,ay);c.stroke();c.restore()}}
 c.fillStyle='#c8a85a';c.beginPath();c.ellipse(x,top+9,13,11-sink*3,0,0,7);c.fill();c.strokeStyle='rgba(120,90,40,.7)';c.lineWidth=1;c.beginPath();for(let i=-2;i<=2;i++){c.moveTo(x+i*4,top+1);c.lineTo(x+i*5,top+18)}c.stroke();
 c.fillStyle='#b91c1c';c.fillRect(x-13,top+6,26,3);c.restore()}
function stSweepFx(c,x,dir,k){const ay=GY-14;c.save();c.globalCompositeOperation='lighter';c.strokeStyle=`rgba(255,220,180,${.5*(1-k)})`;c.lineWidth=14;c.beginPath();c.moveTo(x-dir*ST.L*.6,ay);c.quadraticCurveTo(x,ay+10,x+dir*ST.L,ay);c.stroke();c.restore()}
function stDraw(c,g,t){const T=W_.trial&&W_.trial.kind==='stomp'?W_.trial:null,n=WORLD.npcs.find(o=>o.id==='gon'),stand=T&&T.gy<GY,nx=T?stand?T.gx:stGonPos(T):n.x,ny=stand?T.gy:GY;if(stand)stStand(c,nx,ny);
 // 平时：权六身旁立着两根歇着的木人
 if(!T){stPost(c,n.x+56,1,0,.35*Math.sin(t*.7),1,t,0);stPost(c,n.x+104,.86,0,-.3,1,t,0)}
 const face=T?1:g.p.x>=nx?1:-1;c.fillStyle='rgba(0,0,0,.5)';c.beginPath();c.ellipse(nx,ny+2,20,4,0,0,7);c.fill();
 c.strokeStyle='#4a3626';c.lineWidth=3;c.beginPath();c.moveTo(nx-face*12,ny);c.lineTo(nx-face*16,ny-92);c.stroke();drawFrame(c,'_1','n_gon~',nx,ny,face,.95);
 if(!T)return;const s=T.s;
 if(s){const warn=s.ph==='wind';stPost(c,s.x,s.up,s.sink,s.ph==='rise'?0:s.arm,s.dir,t,warn);if(s.ph==='sweep')stSweepFx(c,s.x,s.dir,s.pt/.16);
  if(warn||s.ph==='sweep'){const y=GY-ST.H-34,sc=1+Math.sin(t*30)*.06;c.save();c.translate(s.x,y);c.scale(sc,sc);c.font='900 30px SBSerif,serif';c.textAlign='center';c.lineWidth=5;c.strokeStyle='#1a0003';c.strokeText('危',0,0);c.fillStyle='#ff2a2a';c.fillText('危',0,0);
   const lab='下段 · 跳起';c.font='900 11px SBSerif,serif';const tw=c.measureText(lab).width+10;c.fillStyle='rgba(16,4,8,.82)';c.beginPath();c.roundRect?c.roundRect(-tw/2,2,tw,14,4):c.rect(-tw/2,2,tw,14);c.fill();c.lineWidth=3;c.strokeText(lab,0,13);c.fillStyle='#fbbf24';c.fillText(lab,0,13);c.restore()}
  else if(s.ph==='open'&&!s.res){const y=GY-ST.H-26+Math.sin(t*8)*2;c.save();c.font='900 12px SBSerif,serif';c.textAlign='center';const lab='踩头 · 空中再按「跳」',tw=c.measureText(lab).width+12;c.fillStyle='rgba(16,4,8,.82)';c.beginPath();c.roundRect?c.roundRect(s.x-tw/2,y-12,tw,17,4):c.rect(s.x-tw/2,y-12,tw,17);c.fill();c.lineWidth=3;c.strokeStyle='#1a0003';c.strokeText(lab,s.x,y+1);c.fillStyle='#fde68a';c.fillText(lab,s.x,y+1);c.restore()}}
 for(const b of T.bits){c.save();c.globalAlpha=clamp(b.l/.4,0,1);c.translate(b.x,b.y);c.rotate(b.r);c.fillStyle='#d6b96a';c.fillRect(-5,-1,10,2);c.restore()}}
/* v74 苇名渔村 · 老剑士松庵的卷藁阵（x600，支线 s15「试奥义」）：渔村是唯一没有试炼的一境，也没有人教「流派奥义」该用在哪里（军令里却要「施展流派奥义」）。
   按你所修的刀道出题，三关、每关只给一枚灵符（不伤血，献的血也还你）：
   明镜止水 = 卷藁接连打来，在「危」亮起后放出，一次弹开全部（普通弹刀只接一记）；天龙闪 = 卷藁排成一列，一刀穿过全部；
   雷落 = 落在地上的紫圈里，震倒全部；修罗血祭 = 七息之内把散在四处的卷藁全部斩断。
   钩子在 core.js：schoolArt → aoArt，galeSlash → aoGale，thunderDrop → aoSlam，斩击 → aoHit。失手三次提前结束。
   首通 800 魂玉 + 本流派修为 +80；换一条刀道首通各 +300 魂玉、修为 +80；之后每日首通 +200 魂玉、修为 +20。 */
const AO={x:600,H:84,miss:3,K:{PARRY:[2,3,4],GALE:[2,3,4],LIGHTNING:[2,3,4],SHURA:[3,4,5]}};
VARS.n_shoan={body:[96,92,104],band:[226,222,214]};CAST.shoan={n:'老剑士 · 松庵',c:'#e7e5e4'};WV.shoan='n_shoan';
WORLD.npcs.push({id:'shoan',x:AO.x,n:'老剑士·松庵'});
SIDEQ.s15={n:'试奥义：在松庵的卷藁阵以本流派奥义连过三关',giver:'shoan',rw:'800 魂玉 + 本流派修为 +80 · 换刀道首通再得 · 之后每日首通 +200'};
const AOH={PARRY:'危亮起再放',GALE:'站近 · 一刀穿过',LIGHTNING:'落进紫圈',SHURA:'七息内斩尽'};
const AOT={PARRY:'卷藁接连打来 · 「危」亮起后放「明镜止水」，一次弹开全部',GALE:'卷藁排成一列 · 站近、朝着它们放「天龙闪」，一刀穿过',LIGHTNING:'放「雷落」跳起 · 落进地上的紫圈，震倒全部',SHURA:'放「修罗血祭」· 七息之内斩断全部卷藁'};
function aoDay(w){const d=todayKey();if(!w.aoD||w.aoD.d!==d)w.aoD={d,won:0};return w.aoD}
function aoT(){const T=W_.trial;return T&&T.kind==='ao'&&!T.end?T:null}
function aoStart(g){const p=g.p,sc=g.school;if(!sc||!SCHOOL[sc])return;const x0=clamp(AO.x-90,0,WORLD.R-g.W);g.lock=[x0,x0+g.W];
 for(const e of g.en.slice())if(!e.boss){const id=e.camp||e.named;if(id)delete W_.active[id];g.en.splice(g.en.indexOf(e),1)}g.proj=[];g.hz=[];
 const bd=stBounds(g,x0),gp=aoSpot(g,x0,bd),z=aoZone(g,x0);p.y=GY;p.vy=0;p.face=1;p.vx=0;p.st='IDLE';g.camX=x0;W_.fade=.5;W_.bamRest=null;
 W_.trial={kind:'ao',sc,x0,bd,z,gx:gp.x,gy:gp.y,gx0:AO.x,st:[],fall:[],bits:[],clk:0,go:-1.5,ri:-1,ph:'wait',pt:0,posts:[],ok:0,miss:0,end:0,used:0,ut:0,hp0:p.hp,em0:p.em,tip:0};
 p.x=clamp((z[0]+z[1])/2-30,z[0],z[1]);p.hp=p.maxHp;g.shuraT=0;if(!g.skills.has('shura_1'))p.fire=false;
 g.stamp('奥義',g.cx(),LH*.3,PATHS[sc].color,50);AU.play('draw',.8);g.hud()}
// 卷藁站的空地（世界坐标）：摇杆右边到「与卷藁头同高」的按钮左边；太窄就退回整屏（按钮是半透明的）
function aoZone(g,x0){let lo=x0+60,hi=x0+g.W-60;try{const sx=innerWidth/g.W,sy=innerHeight/LH,y0=(GY-AO.H-40)*sy,y1=(GY-AO.H+24)*sy,R=id=>{const e=$(id);if(!e||!e.offsetWidth||e.classList.contains('hide'))return null;const r=e.getBoundingClientRect();return r.top<y1&&r.bottom>y0?r:null};
 const st=$('stickBase'),sr=st&&st.offsetWidth&&!st.classList.contains('hide')?st.getBoundingClientRect():null,bl=['bHeal','bArt','bParry','bSlash','bTool','bDash','bJump','bSwap'].map(R).filter(Boolean);
 const a=sr?x0+sr.right/sx+10:lo,b=bl.length?x0+Math.min(...bl.map(r=>r.left))/sx-10:hi;if(b-a>=120){lo=Math.max(lo,a);hi=Math.min(hi,b)}}catch(e){}return[lo,hi]}
// 试炼中松庵不站在摇杆下面：同权六（stGonSpot），摇杆右侧有空地就退到那里，屏幕太窄就站上摇杆上方的木台
function aoSpot(g,x0,bd){const no={x:AO.x,y:GY};try{const e=$('stickBase');if(!e||!e.offsetWidth||e.classList.contains('hide'))return no;const r=e.getBoundingClientRect(),sx=innerWidth/g.W,sy=innerHeight/LH;if(r.right<=0||r.right>innerWidth*.5)return no;
 const gx=x0+r.right/sx+24;if(bd[1]-Math.max(bd[0],gx+38)>=190){bd[0]=Math.max(bd[0],gx+38);return{x:gx,y:GY}}
 const top=r.top/sy-6,x=clamp(Math.min(bd[0]-38,x0+(r.left+r.right)/2/sx),x0+26,x0+g.W*.4);if(top<GY-150||top>GY-30)return no;return{x,y:top,stand:1}}catch(e){return no}}
function aoPos(T){if(!T||T.gx==null)return AO.x;const k=clamp(T.clk/.7,0,1),e=k*k*(3-2*k);return T.gx0+(T.gx-T.gx0)*e}
// 一关的卷藁位置（世界坐标）：按刀道摆，留在 bd（摇杆与按钮群之间）里，不贴在玩家身上
function aoLayout(g,T,K){const p=g.p,lo=T.z[0],hi=T.z[1],zc=(lo+hi)/2,sc=T.sc,out=[];
 if(sc==='GALE'){const L=lo-50,H2=hi+50,rR=H2-p.x,rL=p.x-L,d=rR>=rL?1:-1,room=Math.min(230,Math.max(rR,rL)),a=Math.min(60,room-24),step=K>1?Math.max(30,(room-a)/(K-1)):0;for(let i=0;i<K;i++)out.push(p.x+d*(a+i*step));T.dir=d}
 else if(sc==='LIGHTNING'){const c=clamp(zc+[0,-40,40][T.ri]||0,lo,hi);T.c=c;const O={2:[-80,80],3:[-100,-20,90],4:[-105,-45,45,105]}[K]||[-80,80];for(const o of O)out.push(c+o)}
 else if(sc==='SHURA'){const L=lo-40,R2=hi+40;for(let i=0;i<K;i++){let x=L+(R2-L)*(i+.5)/K;if(Math.abs(x-p.x)<40)x+=x>=p.x?44:-44;out.push(x)}}
 else{const O={2:[-66,66],3:[-66,66,-90],4:[-62,62,-90,90]}[K]||[-66,66];O.forEach(o=>out.push(zc+o));T.at=zc;if(Math.abs(p.x-zc)>40){p.x=zc;g.dust(p.x,6)}}
 return out.map(x=>clamp(x,T.x0+24,T.x0+g.W-24))}
function aoRound(g,T){const K=AO.K[T.sc][T.ri],p=g.p;T.posts=aoLayout(g,T,K).map((x,i)=>({x,i,up:0,cut:0,ct:0,h:AO.H-((i*17)%14),arm:0,dir:1,res:0,hit:0,fire:0}));T.st=T.posts;T.ph='ready';T.pt=0;T.used=0;T.ut=0;T.res=0;T.tip=0;
 p.em=1;g.shuraT=0;if(!g.skills.has('shura_1'))p.fire=false;g.dust(p.x,4);AU.thump(70,.3,.18);AU.tone(220,.2,'sine',.02,330);g.hud()}
// 每次放奥义（core.js schoolArt 开头）：记一次出手；修罗献的血立刻还回；试炼里的奥义不算军令「施展流派奥义」
function aoArt(g,sc){const T=aoT();if(!T)return;if(g.rc&&g.rc.art>0)g.rc.art--;if(T.ph!=='ready'||T.res)return;T.used=1;T.ut=0;if(sc==='SHURA')setTimeout(()=>{if(W_.trial===T){g.p.hp=Math.min(g.p.maxHp,g.p.hp+1);g.hud()}},0)}
function aoCut(g,T,s,delay){if(s.cut)return;s.cut=1;s.ct=-(delay||0)}
function aoBreak(g,T,s){const y=GY-s.h*.55;T.fall.push({x:s.x,y,vx:rand(-60,60)+(g.p.x<s.x?90:-90),vy:rand(-260,-160),r:0,vr:rand(-6,6),h:s.h*.45,l:1.6});for(let i=0;i<14;i++)T.bits.push({x:s.x+rand(-8,8),y:y+rand(-6,6),vx:rand(-200,200),vy:rand(-300,-60),r:rand(0,6),l:rand(.5,.9)});
 g.sparks(s.x,y,s.fire?'#fb923c':'#fde68a',8,240);AU.play('clash',.35,1.5);AU.thump(110,.2,.12)}
// 天龙闪（core.js galeSlash）：只算这一关的那一刀
function aoGale(g,lo,hi){const T=aoT();if(!T||T.sc!=='GALE'||!T.used||T.res||T.ut>.1)return;let k=0;for(const s of T.posts){if(s.x>=lo&&s.x<=hi){aoCut(g,T,s,.07*(++k))}}
 const n=T.posts.filter(s=>s.cut).length;T.res=1;setTimeout(()=>{if(W_.trial===T)aoRes(g,T,n===T.posts.length,n?`只斩中 ${n}/${T.posts.length} · 站近一些，朝着整列卷藁再冲`:'没斩中 · 先朝向卷藁（推摇杆），再放天龙闪')},380+70*k)}
// 雷落落地（core.js thunderDrop）：紫圈 = 落点 180 步内
function aoSlam(g,x){const T=aoT();if(!T||T.sc!=='LIGHTNING'||!T.used||T.res)return;let n=0;for(const s of T.posts)if(Math.abs(s.x-x)<=150){aoCut(g,T,s,.04*(++n))}T.res=1;
 setTimeout(()=>{if(W_.trial===T)aoRes(g,T,n===T.posts.length,`震倒 ${n}/${T.posts.length} · 跳起后推摇杆，落进紫圈里`)},500)}
// 斩击（core.js 普通斩）：修罗只有在血祭（业火）中才斩得断；其他刀道提示用奥义
function aoHit(g,reach){const T=aoT();if(!T||T.ph!=='ready'||T.res)return false;const p=g.p;let any=false;
 for(const s of T.posts){if(s.cut||s.up<.6)continue;const dx=(s.x-p.x)*p.face;if(dx<-30||dx>reach+12)continue;any=true;
  if(T.sc==='SHURA'&&g.shuraT>0){s.fire=1;aoCut(g,T,s,0)}else if(g.time-T.tip>1.2){T.tip=g.time;g.text(s.x,GY-s.h-30,T.sc==='SHURA'?'先放「修罗血祭」· 业火之刃才斩得断':'卷藁太硬 · 用奥义「'+SCHOOL[T.sc].art+'」','#cbd5e1',1)}}
 if(T.sc==='SHURA'&&T.posts.every(s=>s.cut)){T.res=1;setTimeout(()=>{if(W_.trial===T)aoRes(g,T,1)},450)}return any}
function aoRes(g,T,ok,why){if(T.end||T.ph!=='ready')return;T.ph=ok?'clear':'fail';T.pt=0;const p=g.p;
 if(ok){T.ok++;g.text(g.cx(),GY-170,T.ok>=3?'三关皆过':'第 '+T.ok+' 关 · 過','#fde68a',1.1);AU.play('sheath',.6,1.2,0,.3)}
 else{T.miss++;for(const s of T.posts)if(!s.cut){s.res=1;s.gone=1}AU.play('thud',.6,1.2);AU.thump(90,.35,.2);vib([30]);g.text(p.x,GY-128,why||'未成','#cbd5e1',1.3)}}
function aoUpdate(g,dt){const T=W_.trial;if(!T||T.kind!=='ao')return;const p=g.p;T.clk+=dt;T.ut+=dt;
 for(const b of T.bits){b.x+=b.vx*dt;b.y+=b.vy*dt;b.vy+=900*dt;b.r+=dt*8;b.l-=dt}T.bits=T.bits.filter(b=>b.l>0);
 for(const f of T.fall){f.vy+=900*dt;f.x+=f.vx*dt;f.y+=f.vy*dt;f.r+=f.vr*dt;if(f.y>GY-4){f.y=GY-4;f.vy*=-.2;f.vx*=.5;f.vr*=.4}f.l-=dt}T.fall=T.fall.filter(f=>f.l>0);
 for(const s of T.posts){if(s.cut&&s.ct<1){const was=s.ct;s.ct+=dt;if(was<0&&s.ct>=0)aoBreak(g,T,s)}else if(!s.cut)s.up=Math.min(1,s.up+dt*3.5);if(s.gone&&!s.cut)s.sink=Math.min(1,(s.sink||0)+dt*2.2)}
 if(T.end){T.endT-=dt;if(T.endT<=0)aoFinish(g);return}
 if(T.go<0){T.go+=dt;if(T.go>=0){T.ri=0;aoRound(g,T)}return}
 T.pt+=dt;
 if(T.ph==='ready'){
  if(T.sc==='PARRY'){// 卷藁 1.3 息后起刀，每 0.22 息打一记；打中时身上要有明镜止水（p.stance）
   for(const s of T.posts){if(s.res)continue;const at=1.3+s.i*.22;s.dir=p.x>=s.x?1:-1;s.arm=T.pt<at?Math.min(1,T.pt/(at*.7)):1;
    if(T.pt>=at){s.res=1;s.hit=1;const dx=Math.abs(p.x-s.x);
     if(dx>140){aoRes(g,T,0,'躲开不算 · 站住，用明镜止水接下');break}
     if(p.stance>0){s.def=1;g.sparks(p.x+(s.x-p.x)*.4,p.y-62,'#fbbf24',10,300);g.stamp('弾',s.x,GY-s.h-14,'#fbbf24',24);AU.parry(s.i);g.ring(s.x,GY-s.h*.6,'#fbbf24',40,3)}
     else{const why=p.defW>0?'弹刀只接一记 · 要用奥义「明镜止水」一次接下全部':T.used?'放早了 · 明镜止水只有一息，等「危」亮起再放':'被打中 · 「危」亮起时放「明镜止水」';g.sparks(p.x,p.y-60,'#e2e8f0',6,200);aoRes(g,T,0,why);break}}}
   if(T.ph==='ready'&&T.posts.every(s=>s.res)){if(T.posts.every(s=>s.def)){for(const s of T.posts)aoCut(g,T,s,.08*s.i+.05);aoRes(g,T,1)}}}
  else if(!T.used&&T.pt>=12)aoRes(g,T,0,'时机已过 · 用奥义「'+SCHOOL[T.sc].art+'」');
  else if(T.used&&!T.res){if(T.sc==='SHURA'){if(T.ut>.3&&g.shuraT<=0){const n=T.posts.filter(s=>!s.cut).length;T.res=1;aoRes(g,T,0,`血祭已尽 · 还剩 ${n} 根 · 七息里要一路斩过去`)}}
   else if(T.ut>2.6)aoRes(g,T,0,T.sc==='LIGHTNING'?'还没落地 · 雷落要落回地面才震得倒':'未成')}}
 else if(T.ph==='clear'&&T.pt>=1){if(T.ok>=3){aoEnd(g,T)}else{T.ri++;aoRound(g,T)}}
 else if(T.ph==='fail'&&T.pt>=1.1){if(T.miss>=AO.miss)aoEnd(g,T);else aoRound(g,T)}}
function aoEnd(g,T){if(T.end)return;T.end=1;T.ok2=T.ok>=3;T.endT=1.4;T.ph='done';if(T.ok2){g.stamp('過',g.cx(),LH*.36,PATHS[T.sc].color,64);AU.play('sheath',.9,1,0,.4)}else{g.stamp('止',g.cx(),LH*.36,'#a8a29e',70);AU.tone(196,.6,'sine',.04,150)}}
function aoTrack(){const T=W_.trial,A=SCHOOL[T.sc].art;if(T.go<0)return '试奥义 · 松庵摆好了卷藁……';if(T.end)return `试奥义 · ${A} · ${T.ok}/3 关`;return `${A} · 第 ${Math.min(3,T.ri+1)}/3 关|${AOH[T.sc]}${T.miss?` · 失手 ${T.miss}/${AO.miss-1}`:''}`}
function aoFinish(g){const T=W_.trial,w=WS(),sc=T.sc;W_.trial=null;g.lock=null;W_.spawnT=Math.max(W_.spawnT,8);const p=g.p;p.hp=Math.min(p.maxHp,T.hp0);p.em=Math.min(p.maxEm,T.em0);g.shuraT=0;if(!g.skills.has('shura_1'))p.fire=false;
 p.x=AO.x+70;p.y=GY;p.face=-1;p.vx=0;g.camX=clamp(p.x-g.W*.45,0,WORLD.R-g.W);
 const A=SCHOOL[sc].art,S=w.aoS||(w.aoS={}),first=T.ok2&&w.q.s15!==2,newSc=T.ok2&&!first&&!S[sc];let msg,lines,sm=0;
 if(!T.ok2){lines=[['shoan',`……过了 ${T.ok} 关。`],['shoan',{PARRY:'明镜止水只有一息。早了，刀还没来；晚了，刀已经到了。等「危」亮起再架。',GALE:'天龙闪冲得再快，朝错了方向也只是逃。先看清卷藁在哪一边，再站近。',LIGHTNING:'跳起来以后，人还能挪。落点要选——别落在原地。',SHURA:'业火只烧七息。献了血，就别停下来看。'}[sc]],['shoan','卷藁我再扎。再来。']];msg=`试奥义 · ${T.ok}/3 关，未成`}
 else if(first){w.q.s15=2;aoDay(w).won=1;S[sc]=1;g.soulRun+=800;sm=80;
  lines=[['shoan','……嗯。'],['shoan',`「${A}」，用在了该用的地方。`],['shoan','奥义靠灵符，灵符靠处决和弹刀攒。别在一个浪人身上用完——留给围上来的那一群，留给首领起刀的那一瞬。'],['shoan','我年轻时只修过一条刀道。你若换了别的流派，再来这里试试；每一条，我都另有一份心得。'],['nar',`支线完成 · +800 魂玉 · ${PATHS[sc].name} 修为 +80`]];msg=`支线完成：试奥义 · ${A} · +800 魂玉 · 修为 +80`}
 else if(newSc){S[sc]=1;g.soulRun+=300;sm=80;const D=aoDay(w);D.won=1;lines=[['shoan',`换了刀道……「${A}」，也过了。`],['shoan','刀道不同，道理一样：先看清对面，再出手。']];msg=`试奥义 · 新刀道「${PATHS[sc].name}」首通 · +300 魂玉 · 修为 +80`}
 else{const D=aoDay(w);lines=[['shoan',T.miss?'过是过了，失手了 '+T.miss+' 次。真打起来，没有第二枚灵符。':'一次都没失手。去吧——外面的人可不会排成一列等你。']];msg=`试奥义 · ${A} · 三关皆过`;if(!D.won){D.won=1;g.soulRun+=200;sm=20;msg+='<br>今日首通 +200 魂玉 · 修为 +20'}else msg+='<br>今日奖励已领过'}
 worldSave(g);g.hud();
 const go=()=>{if(g.mode!=='world')return;if(g.state==='LVL'||g.state==='TALK'||g.state==='PAUSE'){setTimeout(go,400);return}g.state='TALK';$('ctl').classList.add('hide');g.p.vx=0;
  talk(lines,()=>{g.state='PLAY';$('ctl').classList.remove('hide');if(sm)g.smAdd(sm);g.hud();toast(msg)})};setTimeout(go,300)}
function aoAsk(g,C){const w=WS(),D=aoDay(w),sc=g.school,S=w.aoS||{};
 if(g.en.some(e=>e.hp>0&&e.aggro&&Math.abs(e.x-g.p.x)<380)){toast('敌人就在近旁……先解决他们，再来试奥义');AU.tone(180,.25,'triangle',.04,140);return}
 const rw=w.q.s15!==2?'首通：800 魂玉 + 本流派修为 +80':!S[sc]?'这条刀道首通：300 魂玉 + 修为 +80':D.won?'今日奖励已领':'今日首通 +200 魂玉 · 修为 +20';
 C(`渔村 · 松庵的卷藁阵 · <span style="color:${PATHS[sc].color}">${SCHOOL[sc].art}</span><div class="tsub">${AOT[sc]}<br>三关 · 每关一枚灵符 · 失手 ${AO.miss} 次结束 · 不伤血<br>${rw}</div>`,[['上场 · 试奥义','go'],['离开','bye']],v=>{if(v==='go')aoStart(g)})}
function shoanTalk(g,T,C){const w=WS(),sc=g.school;
 if(!sc||!SCHOOL[sc]){T([['shoan','……拔刀的样子还算端正。你修的是哪一流？'],['shoan','还没有自己的刀道？回村外，在「流派」里选一条，再来找我。奥义是刀道给的，没有刀道，就没有奥义。']]);return}
 if(!w.q.s15)T([['shoan','……拔刀的样子还算端正。'+PATHS[sc].name+'？'],['shoan','我叫松庵。年轻时在城下开过道场，如今只剩这几捆卷藁。'],['shoan','流派的奥义不是拿来乱放的。一枚灵符，一次出手——要用在它最该用的那一瞬。'],['shoan',{PARRY:'明镜止水，一息之间接下所有的刀。卷藁会一根接一根打来——等「危」亮起再架，一次全部弹开。普通的弹刀，只接得住一记。',GALE:'天龙闪一冲二百六十步，路上的都要断。卷藁排成一列——站近，朝着它们，一刀穿过去。',LIGHTNING:'雷落从天上砸下来，落点一圈都要倒。地上画了紫圈——跳起来，落进圈里。',SHURA:'修罗血祭让刀染上业火，只烧七息。卷藁散在四处——七息之内全部斩断。在这里献的血，我还给你。'}[sc]],['shoan','三关，每关只给你一枚灵符。过了，我把道场的心得说给你听。'],['nar','接受支线：'+SIDEQ.s15.n]],()=>{w.q.s15=1;saveSV();aoAsk(g,C)});
 else C('松庵把一捆新扎的卷藁插进土里，拍了拍。',[['上场 · 试奥义','go'],['闲谈','chat'],['离开','bye']],v=>{if(v==='go')aoAsk(g,C);else if(v==='chat')T([['shoan',w.bossDone&&w.bossDone.saint?'剑圣走了……我当年也想上天守，向他讨一刀。如今只能扎卷藁了。':'天守里那位白鬓的剑圣，据说一刀能断九捆卷藁。我只断过五捆。'],['shoan',w.q.s10===2?'竹林的伊作说你斩竹斩得干净。斩竹靠刀，斩卷藁靠心——差不多。':'竹林口有个伊作，用青竹试刀。去那儿练练「斩」，再回来练奥义。']])})}
/* 卷藁：木桩 + 草卷 + 草绳；被斩断时上半截飞出去、草屑四散；修罗的业火斩会留火星。明镜关的卷藁带一根木刀臂，起刀时亮「危」 */
function aoMaki(c,s,t){const b=GY+4,up=s.up*(1-(s.sink||0)*.95),H=s.h*up;if(H<4)return;const x=s.x,top=b-H,cutY=b-s.h*.55,broken=s.cut&&s.ct>=0;c.save();
 c.fillStyle='rgba(0,0,0,.45)';c.beginPath();c.ellipse(x,GY+2,15,4,0,0,7);c.fill();
 c.fillStyle='#4a3626';c.fillRect(x-3,top,6,H);
 const sTop=broken?Math.max(top+16,cutY):top+4,sBot=b-24;if(sBot>sTop){c.fillStyle=s.fire&&broken?'#a16207':'#c8a85a';c.beginPath();c.roundRect?c.roundRect(x-8,sTop,16,sBot-sTop,broken?2:6):c.rect(x-8,sTop,16,sBot-sTop);c.fill();
  c.fillStyle='rgba(255,240,200,.18)';c.fillRect(x-7,sTop+2,3,sBot-sTop-4);c.strokeStyle='rgba(110,82,36,.6)';c.lineWidth=1;c.beginPath();for(let i=-1;i<=1;i++){c.moveTo(x+i*4,sTop+3);c.lineTo(x+i*4,sBot-2)}c.stroke();
  c.fillStyle='#6b4f2a';for(const k of[.25,.6,.9]){const y=sTop+(sBot-sTop)*k;if(y<sBot-3)c.fillRect(x-9,y,18,2.5)}
  if(broken){c.fillStyle=s.fire?'#fb923c':'#e9d8a6';c.beginPath();c.moveTo(x-8,sTop+3);c.lineTo(x+8,sTop-2);c.lineTo(x+8,sTop+2);c.lineTo(x-8,sTop+6);c.fill();if(s.fire){c.save();c.globalCompositeOperation='lighter';c.fillStyle=`rgba(251,146,60,${.35+.2*Math.sin(t*18+x)})`;c.beginPath();c.arc(x,sTop,7,0,7);c.fill();c.restore()}}}
 if(s.arm!=null&&s.parry&&!broken&&up>.6){const ay=top+12,a=-Math.PI*.5+s.dir*(s.hit?1.6:-.9*s.arm),L=46;c.strokeStyle=s.warn?'#7f1d1d':'#5b4330';c.lineWidth=5;c.lineCap='round';c.beginPath();c.moveTo(x,ay);c.lineTo(x+Math.cos(a)*L,ay+Math.sin(a)*L);c.stroke();
  if(s.warn){c.save();c.globalCompositeOperation='lighter';c.strokeStyle=`rgba(255,40,40,${.3+.25*Math.sin(t*24)})`;c.lineWidth=9;c.beginPath();c.moveTo(x,ay);c.lineTo(x+Math.cos(a)*L,ay+Math.sin(a)*L);c.stroke();c.restore()}}
 c.restore()}
function aoLabel(c,x,y,lab,col){c.save();c.font='900 11px SBSerif,serif';c.textAlign='center';const tw=c.measureText(lab).width+12;c.fillStyle='rgba(16,4,8,.82)';c.beginPath();c.roundRect?c.roundRect(x-tw/2,y-11,tw,16,4):c.rect(x-tw/2,y-11,tw,16);c.fill();c.lineWidth=3;c.strokeStyle='#1a0003';c.strokeText(lab,x,y+1);c.fillStyle=col;c.fillText(lab,x,y+1);c.restore()}
function aoDraw(c,g,t){const T=W_.trial&&W_.trial.kind==='ao'?W_.trial:null,n=WORLD.npcs.find(o=>o.id==='shoan'),stand=T&&T.gy<GY,nx=T?stand?T.gx:aoPos(T):n.x,ny=stand?T.gy:GY;if(stand)stStand(c,nx,ny);
 // 平时：松庵身旁插着两捆卷藁
 if(!T){aoMaki(c,{x:n.x+52,up:1,h:AO.H,cut:0},t);aoMaki(c,{x:n.x+92,up:1,h:AO.H-10,cut:1,ct:1},t)}
 const face=T?1:g.p.x>=nx?1:-1;c.fillStyle='rgba(0,0,0,.5)';c.beginPath();c.ellipse(nx,ny+2,20,4,0,0,7);c.fill();drawFrame(c,'_1','n_shoan',nx,ny,face,.92);
 if(!T)return;const sc=T.sc,col=PATHS[sc].color;
 if(sc==='LIGHTNING'&&T.c!=null&&T.ph==='ready'&&!T.res){c.save();c.globalCompositeOperation='lighter';c.strokeStyle=`rgba(192,132,252,${.45+.15*Math.sin(t*4)})`;c.lineWidth=3;c.setLineDash([10,7]);c.beginPath();c.ellipse(T.c,GY+3,150,11,0,0,7);c.stroke();c.setLineDash([]);c.fillStyle='rgba(192,132,252,.10)';c.beginPath();c.ellipse(T.c,GY+3,150,11,0,0,7);c.fill();c.restore();if(!T.used)aoLabel(c,T.c,GY-AO.H-26,'雷落 · 落在圈里',col)}
 if(sc==='GALE'&&T.ph==='ready'&&!T.used&&T.posts.length){const d=T.dir||1,a=T.posts[0].x-d*40,y=GY-AO.H-22;c.save();c.strokeStyle='rgba(34,211,238,.55)';c.lineWidth=2;c.setLineDash([6,6]);c.beginPath();c.moveTo(a,y);c.lineTo(T.posts[T.posts.length-1].x+d*20,y);c.stroke();c.setLineDash([]);c.restore();aoLabel(c,(a+T.posts[T.posts.length-1].x)/2,y-10,'一刀穿过',col)}
 const LB=[];W_.aoLb={t:g.time,L:LB};for(const s of T.posts){s.parry=sc==='PARRY';const at=1.3+s.i*.22;s.warn=s.parry&&T.ph==='ready'&&!s.res&&T.pt>at-.75;aoMaki(c,s,t);
  if(s.warn){const y=GY-s.h-30-(s.i>=2?26:0),k=1+Math.sin(t*30)*.06;LB.push([s.x-g.camX-17,y-25,s.x-g.camX+17,y+7]);c.save();c.translate(s.x,y);c.scale(k,k);c.font='900 26px SBSerif,serif';c.textAlign='center';c.lineWidth=5;c.strokeStyle='#1a0003';c.strokeText('危',0,0);c.fillStyle='#ff2a2a';c.fillText('危',0,0);c.restore()}}
 if(sc==='PARRY'&&T.ph==='ready'&&!T.used&&T.posts.some(s=>s.warn))aoLabel(c,T.at||g.p.x,GY-AO.H-62,'明镜止水 · 一次接下',col);
 if(sc==='SHURA'&&T.ph==='ready'&&g.shuraT>0){const k=clamp(g.shuraT/7,0,1),x=g.p.x,y=GY-150;LB.push([x-g.camX-15,y-15,x-g.camX+15,y+15]);c.save();c.strokeStyle='rgba(0,0,0,.5)';c.lineWidth=5;c.beginPath();c.arc(x,y,11,0,7);c.stroke();c.strokeStyle=col;c.lineWidth=3;c.beginPath();c.arc(x,y,11,-Math.PI/2,-Math.PI/2+k*Math.PI*2);c.stroke();c.font='900 11px SBSerif,serif';c.textAlign='center';c.fillStyle='#fecaca';c.fillText(Math.ceil(g.shuraT),x,y+4);c.restore()}
 for(const f of T.fall){c.save();c.globalAlpha=clamp(f.l/.5,0,1);c.translate(f.x,f.y);c.rotate(f.r);c.fillStyle='#c8a85a';c.fillRect(-8,-f.h,16,f.h);c.fillStyle='#6b4f2a';c.fillRect(-9,-f.h*.5,18,2.5);c.restore()}
 for(const b of T.bits){c.save();c.globalAlpha=clamp(b.l/.4,0,1);c.translate(b.x,b.y);c.rotate(b.r);c.fillStyle='#d6b96a';c.fillRect(-5,-1,10,2);c.restore()}}
