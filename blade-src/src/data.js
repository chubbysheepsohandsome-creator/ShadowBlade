'use strict';
/* ================= 数据 ================= */
const PATHS={
 PARRY:{name:'明镜·铁壁流',ult:'剑心·明镜止水',color:'#fbbf24',icon:'shield-reflect',desc:'弹刀即反击，觉醒后每次弹刀召唤剑影追斩'},
 GALE:{name:'居合·疾风流',ult:'秘剑·天龙闪',color:'#22d3ee',icon:'wind-slap',desc:'拔刀必带剑气，觉醒后每一刀都放出龙闪'},
 SHURA:{name:'修罗·业火流',ult:'修罗降世',color:'#f43f5e',icon:'fire-silhouette',desc:'刀附业火，觉醒后处决引爆全屏火海'},
 LIGHTNING:{name:'雷鸣·体术流',ult:'雷神降临',color:'#c084fc',icon:'lightning-helix',desc:'踏头见切引雷，觉醒后跳跃弹刀皆落雷'}};
// 流派：开局选择，决定奥义、被动与秘卷倾向
const SCHOOL={
 PARRY:{art:'明镜止水',artD:'架起一心之构 1.1 秒：此间任何刀、枪、暗器都会被自动弹开并立刻反斩，削去大量架势。',pas:'被动：弹刀判定 +25%，弹刀回复更多自身架势。',style:'以守为攻，等对方出手再一刀定胜负。'},
 GALE:{art:'天龙闪',artD:'瞬身突进 260 步，穿过路径上所有敌人并逐一暴击斩切。',pas:'被动：移动更快，闪避冷却 -30%；闪避中按斩会打出拔刀突斩。',style:'快进快出，用速度切开阵线。'},
 SHURA:{art:'修罗血祭',artD:'献出 1 点生命，7 秒内刀附业火：伤害 ×1.5，每杀一人有一半几率回 1 点生命。',pas:'被动：攻击 +10%，生命越低伤害越高。',style:'以血换血，越杀越强。'},
 LIGHTNING:{art:'雷落',artD:'腾空而起，携雷霆砸向地面：周围敌人受雷击并全部硬直。',pas:'被动：踏头与空中斩削韧 +40%，二段跳更高。',style:'在空中游走，从头顶落雷。'}};
const BOUNTIES=[{id:'parry',n:'完美弹刀',k:'parry',g:[10,18,28],r:150},{id:'mikiri',n:'见切',k:'mikiri',g:[2,4,6],r:160},{id:'exec',n:'处决',k:'exec',g:[3,6,10],r:150},{id:'kills',n:'斩敌',k:'kills',g:[12,25,40],r:120},{id:'elite',n:'处决精锐',k:'elite',g:[1,2,3],r:220},{id:'art',n:'施展流派奥义',k:'art',g:[3,6,9],r:130},{id:'tool',n:'忍具命中',k:'tool',g:[4,8,12],r:130},{id:'maxc',n:'达成连斩',k:'maxc',g:[12,20,32],r:180},{id:'stomp',n:'踏头',k:'stomp',g:[2,4,6],r:160}];
const SKILLS=[
 {id:'parry_1',path:'PARRY',name:'返刃·明镜',icon:'shield-impact',desc:'完美弹刀削架势 +45%，弹刀判定时间延长。'},
 {id:'parry_2',path:'PARRY',name:'金钟震波',icon:'sonic-boom',desc:'完美弹刀时放出金色震波，削减周围所有敌人架势。'},
 {id:'parry_3',path:'PARRY',name:'不动心法',icon:'meditation',desc:'自身架势上限 +40%；每 3 次完美弹刀自动放出居合斩。'},
 {id:'parry_4',path:'PARRY',name:'奥义·止水',icon:'wave-crest',desc:'完美弹刀大量恢复自身架势，并额外获得 150 战功。'},
 {id:'gale_1',path:'GALE',name:'一闪居合',icon:'sword-slice',desc:'连斩加速，最后一刀必定暴击（2.2 倍）。'},
 {id:'gale_2',path:'GALE',name:'真空刃风',icon:'whirlwind',desc:'每次挥刀额外向前飞出一道青色剑气。'},
 {id:'gale_3',path:'GALE',name:'胧影分身',icon:'shadow-follower',desc:'见切或踏头后 3.5 秒内，所有斩击附带残影追击。'},
 {id:'gale_4',path:'GALE',name:'奥义·灵符阵',icon:'tied-scroll',desc:'灵符上限 +3 并补满；每次处决回复 2 张灵符。'},
 {id:'shura_1',path:'SHURA',name:'缠火赤刃',icon:'burning-embers',desc:'刀刃永久附火：命中使敌人燃烧掉血，且无法恢复架势。'},
 {id:'shura_2',path:'SHURA',name:'怨鬼爆炎',icon:'explosion-rays',desc:'击杀敌人时引发爆炎，伤害并削减周围敌人架势。'},
 {id:'shura_3',path:'SHURA',name:'修罗血渴',icon:'heart-drop',desc:'生命上限 +1；生命 ≤2 时攻击与削韧提升 60%。'},
 {id:'shura_4',path:'SHURA',name:'奥义·堕天斩',icon:'oni',desc:'空中斩击威力翻倍，落地引发业火震荡。'},
 {id:'light_1',path:'LIGHTNING',name:'踏云脚',icon:'quake-stomp',desc:'踏头与见切的架势伤害 +70%，并使敌人感电硬直。'},
 {id:'light_2',path:'LIGHTNING',name:'落雷符',icon:'lightning-storm',desc:'每次放奥义或踏头，召唤落雷轰击最近的敌人。'},
 {id:'light_3',path:'LIGHTNING',name:'雷步',icon:'lightning-arc',desc:'闪避与二段跳时释放环形雷电，冲刺距离更远。'},
 {id:'light_4',path:'LIGHTNING',name:'奥义·雷神护体',icon:'lightning-shield',desc:'每 6 秒生成一层雷盾，抵挡一次伤害并反击落雷。'}];
const EXTRA=[{id:'heal',path:null,name:'回生药',icon:'health-potion',desc:'立即回满生命，葫芦 +1。'},{id:'emb',path:null,name:'灵符补给',icon:'tied-scroll',desc:'补满灵符。'},{id:'soul',path:null,name:'魂玉之袋',icon:'gems',desc:'立即获得 120 魂玉。'}];
const WEAPONS=[
 {id:'katana',n:'太刀·影打',icon:'katana',desc:'均衡的武士刀，三段连斩。',dmg:1,spd:1,reach:110,post:1,combo:3,set:'sword',price:0},
 {id:'tanto',n:'短刀·无声',icon:'stiletto',desc:'极快，暴击率 +25%，从背后攻击伤害翻倍。',dmg:.75,spd:1.45,reach:82,post:.65,combo:4,set:'sword',crit:.25,back:2,price:500},
 {id:'yari',n:'十文字枪',icon:'barbed-spear',desc:'攻击距离极长，突刺可贯穿多个敌人。',dmg:.95,spd:.9,reach:170,post:1.1,combo:3,set:'spear',price:700},
 {id:'dual',n:'双刀·燕返',icon:'crossed-sabres',desc:'五段连舞，削韧低但连斩飞快。',dmg:.62,spd:1.65,reach:98,post:.75,combo:5,set:'sword',price:900},
 {id:'odachi',n:'大太刀·斩马',icon:'broadsword',desc:'沉重巨刃，伤害和削韧极高，出刀慢。',dmg:1.75,spd:.68,reach:145,post:1.7,combo:2,set:'sword',price:1200},
 {id:'naginata',n:'薙刀·残月',icon:'sharp-halberd',desc:'横扫前后两侧，适合被包围时使用。',dmg:1.1,spd:.85,reach:150,post:1.2,combo:3,set:'spear',sweepBack:1,price:1500}];
const TOOLS=[
 {id:'shuriken',n:'手里剑',icon:'shuriken',cost:1,desc:'飞镖，可打断普通敌人的出招。',price:0},
 {id:'kunai',n:'苦无连射',icon:'thrown-daggers',cost:1,desc:'扇形掷出 5 枚苦无。',price:400},
 {id:'firecracker',n:'爆竹',icon:'firework-rocket',cost:1,desc:'巨响火花，使前方敌人长时间硬直。',price:500},
 {id:'hook',n:'钩绳',icon:'grapple',cost:1,desc:'瞬间飞向最近的敌人并重击架势。',price:600},
 {id:'smoke',n:'烟雾弹',icon:'smoke-bomb',cost:1,desc:'2 秒无敌并让敌人丢失目标。',price:600},
 {id:'umbrella',n:'铁伞',icon:'umbrella',cost:1,desc:'展开 1.5 秒，挡住一切攻击（含铁炮与擒拿）。',price:800},
 {id:'poison',n:'毒雾',icon:'poison-cloud',cost:1,desc:'留下一团毒雾，持续伤害并减速敌人。',price:700},
 {id:'flame',n:'火筒',icon:'flamethrower',cost:2,desc:'喷出烈焰 1 秒，持续灼烧前方敌人。',price:900}];
const CHARMS=[
 {id:'onimask',n:'鬼面',icon:'oni',desc:'攻击 +25%，但受到伤害时额外 -1。',price:600},
 {id:'kongo',n:'金刚护符',icon:'bell-shield',desc:'生命上限 +2。',price:700},
 {id:'mirror',n:'明镜',icon:'crystal-ball',desc:'弹刀判定窗口 +35%。',price:800},
 {id:'chime',n:'风铃',icon:'windchimes',desc:'闪避冷却 -40%，闪避距离增加。',price:500},
 {id:'blood',n:'血契',icon:'bleeding-heart',desc:'处决恢复 2 点生命（原为 1）。',price:600},
 {id:'lucky',n:'招财猫',icon:'coins',desc:'获得的魂玉 +35%。',price:900},
 {id:'thunder',n:'雷符',icon:'lightning-storm',desc:'每第 8 次命中自动召唤落雷。',price:1000},
 {id:'bell',n:'暮钟',icon:'ringing-bell',desc:'每弹刀 3 次，回复 1 枚灵符。',price:900},
 {id:'wind',n:'听风',icon:'wind-slap',desc:'见切判定窗口 +40%（突刺可更早见切）。',price:1000},
 {id:'undying',n:'不屈之念',icon:'lotus-flower',desc:'每关一次：受到致命伤时以 1 点生命复活。',price:1500}];
const PERMS=[
 {id:'hp',n:'体魄',icon:'muscle-up',desc:'生命上限 +1',max:3,cost:[300,700,1400]},
 {id:'dmg',n:'刀意',icon:'sword-brandish',desc:'攻击 +10%',max:5,cost:[250,500,900,1400,2000]},
 {id:'post',n:'不动',icon:'meditation',desc:'自身架势上限 +20%',max:3,cost:[300,600,1000]},
 {id:'gourd',n:'葫芦',icon:'health-potion',desc:'回生葫芦次数 +1',max:3,cost:[400,900,1600]},
 {id:'emb',n:'灵符',icon:'tied-scroll',desc:'灵符上限 +1',max:3,cost:[300,700,1200]},
 {id:'eye',n:'心眼',icon:'all-seeing-eye',desc:'弹刀判定窗口 +12%',max:3,cost:[500,1000,1800]},
 {id:'wis',n:'悟性',icon:'open-book',desc:'魂火经验 +20%',max:3,cost:[300,700,1200]},
 {id:'start',n:'先手秘卷',icon:'scroll-unfurled',desc:'每章开局立刻参悟一卷秘卷',max:1,cost:[2500]}];
const DIFFS=[{n:'初阵',hp:.85,dmg:1,wd:1.08,soul:1},{n:'修罗',hp:1.15,dmg:1,wd:.92,soul:1.5},{n:'无间',hp:1.45,dmg:2,wd:.8,soul:2.2}];
// 敌人
const VARS={ronin:{body:[70,62,56],band:[220,210,190]},shinobi:{body:[36,22,62],band:[150,80,255]},spear:{body:[26,44,78],band:[232,176,48]},oni:{body:[92,12,20],band:[255,150,30]},general:{body:[48,8,10],band:[255,50,40]},saint:{body:[205,210,226],band:[120,210,255]},
 archer:{body:[38,58,34],band:[200,220,120]},gunner:{body:[66,52,36],band:[90,90,90]},shield:{body:[56,42,30],band:[200,40,40]},monk:{body:[215,200,175],band:[255,140,20]},bomber:{body:[24,22,22],band:[255,70,0]},
 oboro:{body:[20,10,30],band:[240,240,255]},iceoni:{body:[120,170,210],band:[230,250,255]},monkboss:{body:[120,40,30],band:[255,210,60]},clone:{body:[80,60,140],band:[200,180,255]}};
const MOVES={slash:[{k:'NORMAL'}],sweep:[{k:'SWEEP'}],thrust:[{k:'THRUST'}],combo2:[{k:'NORMAL'},{k:'NORMAL',wd:.5}],combo3:[{k:'NORMAL'},{k:'NORMAL',wd:.45},{k:'NORMAL',wd:.45}],
 combo4:[{k:'NORMAL'},{k:'NORMAL',wd:.4},{k:'NORMAL',wd:.4},{k:'THRUST',wd:.6}],combo5:[{k:'NORMAL'},{k:'NORMAL',wd:.4},{k:'SWEEP',wd:.6},{k:'NORMAL',wd:.4},{k:'NORMAL',wd:.55,post:1.5}],
 spear3:[{k:'NORMAL'},{k:'NORMAL',wd:.5},{k:'THRUST',wd:.7}],bash:[{k:'NORMAL',post:1.6}],iai:[{k:'NORMAL',wd:.5,flash:1}],slam:[{k:'NORMAL',wd:1.3,dmg:2,post:2,act:'shock'}],
 grab:[{k:'GRAB',wd:1}],charge:[{k:'SWEEP',wd:1.1,act:'charge'}],firepillars:[{k:'ACT',wd:.8,act:'fire'}],icespikes:[{k:'ACT',wd:.8,act:'ice'}],lightning:[{k:'ACT',wd:.6,act:'bolt'}],
 teleport:[{k:'ACT',wd:.3,act:'tele'},{k:'NORMAL',wd:.45}],shurifan:[{k:'ACT',wd:.6,act:'fan'}],clones:[{k:'ACT',wd:.7,act:'clones'}],firebreath:[{k:'ACT',wd:.9,act:'breath'}],summonb:[{k:'ACT',wd:.7,act:'bombers'}],wave:[{k:'ACT',wd:.7,act:'wave'}],
 enki_rush:[{k:'SWEEP',wd:1,act:'charge'},{k:'THRUST',wd:.55},{k:'NORMAL',wd:.4}],enki_inferno:[{k:'ACT',wd:.7,act:'fire'},{k:'NORMAL',wd:.5},{k:'ACT',wd:.5,act:'fire'},{k:'THRUST',wd:.6}],
 oboro_shadow:[{k:'ACT',wd:.25,act:'tele'},{k:'NORMAL',wd:.38},{k:'NORMAL',wd:.36},{k:'ACT',wd:.25,act:'tele'},{k:'SWEEP',wd:.5}],oboro_rain:[{k:'ACT',wd:.45,act:'fan'},{k:'ACT',wd:.4,act:'fan'},{k:'ACT',wd:.4,act:'fan'}],
 hyoga_double:[{k:'NORMAL',wd:1.2,dmg:2,post:2,act:'shock'},{k:'NORMAL',wd:.75,dmg:2,post:2,act:'shock'}],hyoga_quake:[{k:'ACT',wd:.6,act:'ice'},{k:'NORMAL',wd:.9,dmg:2,post:2,act:'shock'},{k:'GRAB',wd:.7}],
 genmei_wheel:[{k:'NORMAL',wd:.7},{k:'NORMAL',wd:.32},{k:'NORMAL',wd:.32},{k:'NORMAL',wd:.32},{k:'THRUST',wd:.5}],genmei_storm:[{k:'NORMAL'},{k:'SWEEP',wd:.5},{k:'ACT',wd:.6,act:'breath'},{k:'ACT',wd:.5,act:'bombers'}],
 saint_iai3:[{k:'NORMAL',wd:.6,flash:1},{k:'NORMAL',wd:.45,flash:1},{k:'NORMAL',wd:.32,flash:1,post:1.5}],saint_storm:[{k:'ACT',wd:.5,act:'bolt'},{k:'NORMAL',wd:.45,flash:1},{k:'ACT',wd:.4,act:'wave'},{k:'THRUST',wd:.5}]};
const ETYPES={
 RONIN:{n:'浪人',hp:3,post:85,sp:150,range:78,wd:.62,h:100,v:'ronin',sc:1,set:'sword',moves:['slash','slash','sweep','combo2'],tip:'普通刀客。刀光闪烁时弹刀；红色「危」下段要跳。'},
 SHINOBI:{n:'乱波',hp:2.5,post:65,sp:220,range:72,wd:.5,h:96,v:'shinobi',sc:.95,set:'sword',moves:['slash','combo2'],ranged:'shuriken',tip:'会远程丢手里剑，弹刀可以反弹回去。'},
 SPEAR:{n:'枪足轻',hp:3.5,post:95,sp:140,range:112,wd:.68,h:100,v:'spear',sc:1,set:'spear',moves:['thrust','thrust','slash'],tip:'常用突刺「危」，按弹刀触发见切。'},
 ONI:{n:'赤鬼武者',hp:6,post:135,sp:105,range:100,wd:.78,h:128,v:'oni',sc:1.28,set:'sword',moves:['slash','sweep','combo2'],tip:'皮糙肉厚，常用下段横扫。'},
 ARCHER:{n:'弓足轻',hp:2,post:50,sp:120,range:330,keep:250,wd:.9,h:100,v:'archer',sc:1,set:'sword',moves:[],ranged:'arrow',tip:'远处放箭，弹刀可挡，靠近后很脆。'},
 GUNNER:{n:'铁炮足轻',hp:2.5,post:60,sp:100,range:360,keep:300,wd:1.3,h:100,v:'gunner',sc:1,set:'spear',moves:[],ranged:'gun',tip:'瞄准时有红线，子弹无法弹开——闪避、跳起或用铁伞。'},
 SHIELD:{n:'盾足轻',hp:4,post:120,sp:110,range:80,wd:.7,h:100,v:'shield',sc:1.05,set:'sword',moves:['slash','bash'],shield:1,tip:'正面攻击被木盾挡住，绕到背后或打崩架势。'},
 MONK:{n:'僧兵',hp:5,post:140,sp:120,range:108,wd:.65,h:110,v:'monk',sc:1.1,set:'spear',moves:['combo3','sweep','thrust'],tip:'棍法连击，需要连续弹刀。'},
 BOMBER:{n:'爆弹忍',hp:1.5,post:30,sp:260,range:50,wd:1,h:96,v:'bomber',sc:.95,set:'sword',moves:[],bomb:1,tip:'冲过来自爆，在它点燃前击杀，或者赶紧闪开。'}};
const BOSSES={
 enki:{n:'赤备将·焰鬼',hp:30,post:250,sp:150,range:122,wd:.6,h:158,v:'general',sc:1.55,set:'spear',moves:{thrust:3,spear3:3,sweep:2,charge:2,firepillars:1,enki_rush:2},p2:{enki_rush:3,enki_inferno:2,spear3:2,sweep:2,thrust:2,charge:1},tip:'突刺按弹刀见切、横扫要跳；冲锋直接跳过去；二阶段长枪带火，地面冒火光立刻离开。'},
 oboro:{n:'竹影·胧',hp:26,post:210,sp:260,range:86,wd:.46,h:118,v:'oboro',sc:1.2,set:'sword',moves:{combo4:2,teleport:2,shurifan:2,clones:1,thrust:1,oboro_shadow:1},p2:{oboro_shadow:3,oboro_rain:2,clones:1,combo4:2,teleport:2},tip:'听到风声就是瞬移，马上回身弹刀；分身一刀就散。二阶段飞镖雨三连，全部弹回去。'},
 hyoga:{n:'雪鬼·冰牙',hp:40,post:300,sp:95,range:140,wd:.8,h:200,v:'iceoni',sc:2,set:'sword',moves:{slam:3,sweep:2,grab:1,icespikes:2,combo2:1,hyoga_double:1},p2:{hyoga_double:3,hyoga_quake:2,grab:2,sweep:2,icespikes:1},tip:'重砸能弹但很伤架势；擒拿（粉色危）只能闪开。二阶段会连砸两次，再加地刺。'},
 genmei:{n:'破戒僧·玄冥',hp:36,post:280,sp:125,range:124,wd:.56,h:156,v:'monkboss',sc:1.55,set:'spear',moves:{combo5:2,firebreath:2,summonb:1,sweep:1,thrust:1,genmei_wheel:1},p2:{genmei_wheel:3,genmei_storm:2,combo5:2,firebreath:1,summonb:1},tip:'五连棍要沉住气连续弹刀；喷火时绕到他背后。二阶段火轮连斩后马上喷火。'},
 saint:{n:'剑圣·白鬓',hp:44,post:360,sp:175,range:124,wd:.5,h:156,v:'saint',sc:1.55,set:'sword',moves:{combo3:2,iai:2,thrust:1,sweep:1,wave:2,saint_iai3:1},p2:{saint_iai3:3,saint_storm:2,lightning:1,combo4:2,teleport:1,wave:1},tip:'居合极快，看到刀光就弹；三连居合节奏越来越快。二阶段会唤下月光柱，地面发亮时立刻离开。'}};
// 首领招式名（开招时显示在头上）
const MN={
 enki:{thrust:'赤枪·穿心',spear3:'三段枪',sweep:'薙払',charge:'赤备冲阵',firepillars:'地火柱',enki_rush:'冲阵·穿心',enki_inferno:'业火三柱'},
 oboro:{combo4:'竹影四连',teleport:'影渡',shurifan:'扇形手里剑',clones:'胧分身',thrust:'竹刺',oboro_shadow:'影渡·背斩',oboro_rain:'手里剑雨'},
 hyoga:{slam:'冰锤',sweep:'雪崩扫',grab:'雪鬼擒',icespikes:'冰牙阵',combo2:'双爪',hyoga_double:'双重冰锤',hyoga_quake:'冰狱震'},
 genmei:{combo5:'五连棍',firebreath:'焦热吐息',summonb:'唤爆弹',sweep:'扫棍',thrust:'锡杖突',genmei_wheel:'火轮连斩',genmei_storm:'业火曼荼罗'},
 saint:{combo3:'芒切三连',iai:'居合',thrust:'一文字突',sweep:'下段斩',wave:'飞刃',saint_iai3:'三连居合',saint_storm:'月蚀·一闪',lightning:'月光柱',combo4:'白鬓四连',teleport:'缩地'}};
// v71 终式：五位首领最后一命的看家连招（取代通用「修罗连环」）。整套化解不中招 = 破式，首领架势大损
const FINALE={
 enki:{n:'终式·赤备焚城',h:'冲阵跳过 › 离开火柱 › 突刺见切 › 再离火 › 穿心见切',s:[{k:'SWEEP',wd:1,act:'charge'},{k:'ACT',wd:.6,act:'fire'},{k:'THRUST',wd:.55},{k:'ACT',wd:.45,act:'fire'},{k:'THRUST',wd:.5,dmg:2}]},
 oboro:{n:'终式·千影无归',h:'影渡后回身弹刀 ×2 › 弹回手里剑 › 最后一渡是下段，回身就跳',s:[{k:'ACT',wd:.25,act:'tele'},{k:'NORMAL',wd:.36},{k:'ACT',wd:.22,act:'tele'},{k:'NORMAL',wd:.34},{k:'ACT',wd:.4,act:'fan'},{k:'ACT',wd:.22,act:'tele'},{k:'SWEEP',wd:.5}]},
 hyoga:{n:'终式·万年冰棺',h:'躲开冰牙 › 重锤硬弹 › 擒拿只能闪 › 再躲冰牙 › 最后一锤',s:[{k:'ACT',wd:.6,act:'ice'},{k:'NORMAL',wd:1.1,dmg:2,post:2,act:'shock'},{k:'GRAB',wd:.7},{k:'ACT',wd:.45,act:'ice'},{k:'NORMAL',wd:.7,dmg:2,post:2,act:'shock'}]},
 genmei:{n:'终式·焚身曼荼罗',h:'两棍弹刀 › 扫棍要跳 › 喷火绕背 › 一棍弹刀 › 锡杖见切',s:[{k:'NORMAL',wd:.6},{k:'NORMAL',wd:.32},{k:'SWEEP',wd:.45},{k:'ACT',wd:.6,act:'breath'},{k:'NORMAL',wd:.32},{k:'THRUST',wd:.5,dmg:2}]},
 saint:{n:'终式·一心',h:'三道居合越来越快，看刀光弹 › 下段跳 › 离开月光柱 › 一文字见切',s:[{k:'NORMAL',wd:.6,flash:1},{k:'NORMAL',wd:.45,flash:1},{k:'NORMAL',wd:.34,flash:1},{k:'SWEEP',wd:.45},{k:'ACT',wd:.5,act:'bolt'},{k:'THRUST',wd:.45,dmg:2,flash:1}]}};
for(const k in FINALE){MOVES[k+'_fin']=FINALE[k].s;if(MN[k])MN[k][k+'_fin']=FINALE[k].n}
// 战役
const CHAPTERS=[
 {n:'血月荒野',sub:'一 · 残火',story:'血月升起的那一夜，赤备军焚毁了你的村庄。你从尸山中爬出，只带着父亲留下的一把太刀。\n「去找剑圣……只有他能告诉你，那一夜的真相。」',
  stages:[{n:'残阵',sc:0,obj:'clear',n_:6,pool:['RONIN','SHINOBI']},{n:'夜袭',sc:0,obj:'survive',t:55,pool:['RONIN','SHINOBI','SPEAR']},{n:'焰鬼',sc:4,obj:'boss',boss:'enki',pool:['RONIN']}]},
 {n:'竹林小径',sub:'二 · 竹影',story:'穿过竹林的路上，箭矢从暗处飞来。\n传说竹林里住着一名不愿露面的忍者头领——胧。',
  stages:[{n:'竹影伏兵',sc:1,obj:'clear',n_:8,pool:['RONIN','SHINOBI','ARCHER']},{n:'护送村人',sc:1,obj:'defend',t:60,pool:['RONIN','SHINOBI','ARCHER','SPEAR']},{n:'胧',sc:2,obj:'boss',boss:'oboro',pool:['SHINOBI']}]},
 {n:'雪岭关隘',sub:'三 · 冰封',story:'雪岭的关隘被铁炮队占据。\n关隘尽头，冰封的洞窟里传来巨兽的咆哮。',
  stages:[{n:'盾阵',sc:3,obj:'clear',n_:10,pool:['SHIELD','SPEAR','RONIN']},{n:'铁炮阵',sc:3,obj:'timed',n_:8,t:120,pool:['GUNNER','SHIELD','SPEAR','ARCHER']},{n:'冰牙',sc:7,obj:'boss',boss:'hyoga',pool:['ONI']}]},
 {n:'炎上城下',sub:'四 · 业火',story:'城下町燃起大火，僧兵在火光中念着扭曲的经文。\n破戒僧玄冥，曾是剑圣的同门师兄。',
  stages:[{n:'火海',sc:8,obj:'survive',t:70,pool:['MONK','BOMBER','RONIN','ONI'],hazard:'fire'},{n:'僧兵寺',sc:6,obj:'clear',n_:11,pool:['MONK','BOMBER','SHINOBI','GUNNER']},{n:'玄冥',sc:8,obj:'boss',boss:'genmei',pool:['MONK']}]},
 {n:'天守·白芒原',sub:'五 · 剑圣',story:'天守之上，白鬓剑圣独立于血月之下。\n「你想要的真相，就在我的刀上。」',
  stages:[{n:'精锐',sc:7,obj:'clear',n_:12,pool:['ONI','MONK','SHIELD','GUNNER','SHINOBI'],elite:.4},{n:'连战',sc:5,obj:'duo',bosses:['enki','oboro'],pool:[]},{n:'剑圣',sc:9,obj:'boss',boss:'saint',pool:[]}]}];
const SCENES=[
 {name:'血月荒野',sc:'meadow-day',moon:'red',wx:'embers',deco:['grave']},
 {name:'竹林小径',sc:'forest-dusk',moon:'pale',wx:'leaves',deco:['bamboo']},
 {name:'废寺山门',sc:'forest-dusk',moon:'pale',wx:'petals',deco:['torii','pagoda']},
 {name:'雪岭关隘',sc:'snow-mountains',moon:'pale',wx:'snow',deco:['gate']},
 {name:'赤鬼之门',sc:'meadow-day',moon:'red',wx:'embers',deco:['torii','fire']},
 {name:'渔村夜雨',sc:'forest-dusk',moon:'none',wx:'rain',deco:['lantern']},
 {name:'枯山水庭',sc:'snow-mountains',moon:'pale',wx:'petals',deco:['pagoda','lantern']},
 {name:'冰封洞口',sc:'snow-mountains',moon:'pale',wx:'snow',deco:['castle']},
 {name:'炎上本丸',sc:'meadow-day',moon:'red',wx:'embers',deco:['castle','fire']},
 {name:'白芒原',sc:'snow-mountains',moon:'red',wx:'petals',deco:['reeds']}];
const ACH=[
 {id:'p1',n:'初次打铁',d:'完成第一次完美弹刀',f:s=>s.parry>=1,r:50},{id:'p100',n:'百炼',d:'累计完美弹刀 100 次',f:s=>s.parry>=100,r:300},{id:'p500',n:'铁壁',d:'累计完美弹刀 500 次',f:s=>s.parry>=500,r:1000},
 {id:'m30',n:'见切之眼',d:'累计见切 30 次',f:s=>s.mikiri>=30,r:300},{id:'s30',n:'踏云',d:'累计踏头 30 次',f:s=>s.stomp>=30,r:300},{id:'e50',n:'处刑人',d:'累计处决 50 次',f:s=>s.exec>=50,r:400},
 {id:'k500',n:'千人斩（半）',d:'累计击杀 500 名敌人',f:s=>s.kills>=500,r:600},{id:'c50',n:'五十连斩',d:'单局达成 50 连斩',f:s=>s.maxCombo>=50,r:400},
 {id:'ch1',n:'残火',d:'通关第一章',f:(s,v)=>v.ch>1,r:200},{id:'ch3',n:'冰封',d:'通关第三章',f:(s,v)=>v.ch>3,r:500},{id:'ch5',n:'斩神',d:'通关第五章（全剧情）',f:(s,v)=>v.ch>5,r:1500},
 {id:'d1',n:'修罗之路',d:'修罗难度通关第五章',f:(s,v)=>v.cleared&&v.cleared[1],r:2000},{id:'d2',n:'无间地狱',d:'无间难度通关第五章',f:(s,v)=>v.cleared&&v.cleared[2],r:4000},
 {id:'en20',n:'血战二十阵',d:'无尽血战达到第 20 阵',f:(s,v)=>v.endless>=20,r:800},{id:'rush',n:'首领克星',d:'通关首领连战',f:(s,v)=>v.rush>0,r:1200},
 {id:'aw',n:'觉醒',d:'觉醒任意流派终极奥义',f:s=>s.awaken>=1,r:300},{id:'aw4',n:'四道皆通',d:'四种流派都觉醒过',f:s=>s.awakenAll>=4,r:1500},
 {id:'wall',n:'武器收藏家',d:'拥有全部 6 种武器',f:(s,v)=>Object.keys(v.weapons).length>=6,r:800},{id:'tall',n:'忍具大师',d:'拥有全部 8 种忍具',f:(s,v)=>Object.keys(v.tools).length>=8,r:800},
 {id:'star',n:'完美主义',d:'无伤击败首领 3 次',f:s=>(s.nohitBoss||0)>=3,r:1000},
 // v52 六境（大世界）成就：给支线、名将、营地、残碑、首领和神闪一个可见的总目标；p 给出进度（成就页显示 x/y）。
 {id:'nm30',g:'w',n:'神闪',d:'累计神闪（完美闪避）30 次',f:s=>(s.dodge||0)>=30,p:s=>[s.dodge||0,30],r:400},
 {id:'wt6',g:'w',n:'拓碑人',d:'读遍六境的六块残碑',f:(s,v)=>achW(v,'t')>=6,p:(s,v)=>[achW(v,'t'),6],r:500},
 {id:'wc3',g:'w',n:'拔营',d:'制压过六境的每一处营地',f:(s,v)=>achW(v,'c')>=achW(v,'C'),p:(s,v)=>[achW(v,'c'),achW(v,'C')],r:400},
 {id:'wn5',g:'w',n:'名将录',d:'讨伐五名名将',f:(s,v)=>achW(v,'n')>=5,p:(s,v)=>[achW(v,'n'),5],r:800},
 {id:'wq6',g:'w',n:'行侠',d:'完成 6 条支线',f:(s,v)=>achW(v,'q')>=6,p:(s,v)=>[achW(v,'q'),6],r:600},
 {id:'wb5',g:'w',n:'血月褪色',d:'讨平六境五处首领之地',f:(s,v)=>achW(v,'b')>=5,p:(s,v)=>[achW(v,'b'),5],r:1500},
 {id:'wq13',g:'w',n:'六境无憾',d:'完成六境的全部支线',f:(s,v)=>achW(v,'q')>=achW(v,'Q'),p:(s,v)=>[achW(v,'q'),achW(v,'Q')],r:2000}];
// 六境进度计数（SIDEQ / WORLD 在 world.js 里定义；成就只在调用时求值）
function achW(v,k){const w=v&&v.world||{},W=typeof WORLD!=='undefined'?WORLD:null,Q=typeof SIDEQ!=='undefined'?SIDEQ:{};
 if(k==='Q')return Object.keys(Q).length||99;if(k==='C')return W?W.camps.length:99;
 if(k==='q')return Object.keys(Q).filter(i=>(w.q||{})[i]===2).length;
 if(k==='c')return W?W.camps.filter(c=>(w.camps||{})[c.id]==='done'||(w.campsEver||{})[c.id]).length:0; // 地藏歇脚会让营地重生，所以记「制压过」
 if(k==='t')return Object.keys(w.steles||{}).length;
 if(k==='n')return W?W.named.filter(n=>(w.named||{})[n.id]).length:0;
 if(k==='b')return W?W.lairs.filter(l=>(w.bossDone||{})[l.bk]).length:0;return 0}
