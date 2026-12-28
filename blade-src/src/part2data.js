/* 第二部数据（Gemini 原创稿，已接入并校准伤害）*/
const CHAPTERS2 = [
  {
    n: '蜃楼幻影',
    sub: '六 · 焦土余烬',
    story: '血月未散，赤蚀教团残党借蜃气楼幻术重燃战火，影丸与小夜踏入迷雾荒城。',
    stages: [
      { n: '灰烬驿道', sc: 0, obj: 'clear', n_: 18, pool: ['RONIN', 'SHINOBI', 'ARCHER'], elite: 0.15 },
      { n: '赤雾钟楼', sc: 1, obj: 'survive', t: 45, pool: ['SHINOBI', 'BOMBER', 'GUNNER'], elite: 0.2, hazard: 'fire' },
      { n: '焦土祠堂', sc: 1, obj: 'defend', t: 50, pool: ['RONIN', 'SPEAR', 'SHIELD', 'ARCHER'], elite: 0.25 },
      { n: '镜花水月', sc: 2, obj: 'boss', boss: 'kagero', pool: ['SHINOBI', 'BOMBER'] }
    ]
  },
  {
    n: '地脉虫巢',
    sub: '七 · 幽冥深渊',
    story: '沿幻术师留下的血契印记深入废矿地底，被古代妖血侵蚀的土蜘蛛一族正在苏醒。',
    stages: [
      { n: '垂死矿道', sc: 3, obj: 'clear', n_: 22, pool: ['RONIN', 'SPEAR', 'BOMBER'], elite: 0.25 },
      { n: '千丝祭坛', sc: 3, obj: 'timed', n_: 24, t: 55, pool: ['SHINOBI', 'MONK', 'ARCHER'], elite: 0.3 },
      { n: '熔岩裂谷', sc: 4, obj: 'survive', t: 55, pool: ['ONI', 'SHIELD', 'BOMBER'], elite: 0.3, hazard: 'fire' },
      { n: '八足蛛王', sc: 4, obj: 'boss', boss: 'tsuchigumo', pool: ['SHINOBI', 'ONI'] }
    ]
  },
  {
    n: '雷鸣千叠',
    sub: '八 · 怒海天雷',
    story: '地底封印破损引动天象异变，掌控雷鼓的巨汉率领铁炮众封锁了通往神山的海岸栈道。',
    stages: [
      { n: '断浪栈桥', sc: 5, obj: 'clear', n_: 26, pool: ['SPEAR', 'GUNNER', 'SHIELD'], elite: 0.3 },
      { n: '黑船炮台', sc: 5, obj: 'timed', n_: 28, t: 55, pool: ['GUNNER', 'BOMBER', 'RONIN'], elite: 0.35, hazard: 'fire' },
      { n: '雷云石阶', sc: 6, obj: 'defend', t: 60, pool: ['ONI', 'MONK', 'SPEAR', 'GUNNER'], elite: 0.4 },
      { n: '万钧鼓音', sc: 6, obj: 'boss', boss: 'raijin', pool: ['MONK', 'GUNNER'] }
    ]
  },
  {
    n: '永夜霜华',
    sub: '九 · 冻骨哀歌',
    story: '重返极北冰原的月神古殿，被血月复活的亡灵与永冻舞姬在此守卫着月守之血的真正起源。',
    stages: [
      { n: '冰封旧径', sc: 7, obj: 'clear', n_: 30, pool: ['SHINOBI', 'SPEAR', 'ARCHER', 'MONK'], elite: 0.4 },
      { n: '霜骸回廊', sc: 7, obj: 'survive', t: 60, pool: ['ONI', 'SHIELD', 'GUNNER', 'SHINOBI'], elite: 0.45 },
      { n: '月影冰湖', sc: 8, obj: 'duo', bosses: ['hyoga', 'oboro'], pool: ['SHINOBI', 'ARCHER'] },
      { n: '雪舞绝唱', sc: 8, obj: 'boss', boss: 'yukihime', pool: ['SHINOBI', 'MONK'] }
    ]
  },
  {
    n: '血月真源',
    sub: '十 · 宿命终章',
    story: '天狗羽扇掀起通天飓风，真凶在血月核心现身——所谓“月守之血”，竟是当年天狗一族被夺走的妖核。',
    stages: [
      { n: '风切云梯', sc: 9, obj: 'clear', n_: 35, pool: ['SHINOBI', 'MONK', 'GUNNER', 'ONI'], elite: 0.45 },
      { n: '赤蚀祭殿', sc: 9, obj: 'timed', n_: 32, t: 60, pool: ['ONI', 'SHIELD', 'BOMBER', 'MONK'], elite: 0.5, hazard: 'fire' },
      { n: '英灵挽歌', sc: 9, obj: 'duo', bosses: ['enki', 'genmei'], pool: ['MONK', 'SPEAR'] },
      { n: '天狗陨月', sc: 9, obj: 'duo', bosses: ['tengu', 'saint'], pool: ['SHINOBI', 'ONI'], elite: 0.6 }
    ]
  }
];

const STORY2 = {
  ch5_0: [
    ['nar', '天守一战已过三月，可夜空中的血月非但未褪，反而渗出诡异的紫雾。'],
    ['sayo', '影丸，我胸口的月印又开始发烫了……这股气息和赤备军不一样。'],
    ['p', '前面是荒废的鬼哭驿，雾气浓得连刀锋都看不清。'],
    ['elder', '咳咳……快走吧年轻人！雾里走出来的不是活人，是“赤蚀众”的幻鬼！'],
    ['p', '老丈退后。小夜，跟紧我的脚步，别看雾里的影子。']
  ],
  ch5_1: [
    ['sayo', '钟楼顶上有人在吹笛子！雾气正顺着笛声往这边涌！'],
    ['p', '火油桶被点着了，他们想把我们逼进死角。'],
    ['soldier', '奉阳炎大人之命，将“月容器”完整带回！放箭！'],
    ['p', '撑过这波火攻，我就能摸清吹笛人的位置！']
  ],
  ch5_2: [
    ['elder', '那是村里最后的避难祠堂，孩子们都在里面！'],
    ['sayo', '我来用月印结界护住大门，影丸，拜托你守住台阶！'],
    ['p', '刀在手，一步不退。来多少，斩多少。']
  ],
  ch5_3: [
    ['kagero', '呵呵，能斩破我三百重幻雾的忍者，世上可不多见。'],
    ['p', '戴着狐面的幻术师……你就是赤蚀众的头目？'],
    ['kagero', '我乃“阳炎”，专司为真神收集祭品。小姑娘体内的可不是什么守护之血。'],
    ['sayo', '胡说！这是母亲传给我的月守之力！'],
    ['kagero', '那就用你的血，来映照我的铜镜吧！']
  ],
  B_kagero_out: [
    ['kagero', '咳啊……铜镜竟碎了……影丸，你真以为你父亲当年是英雄？'],
    ['p', '闭嘴！休想再用幻术动摇我！'],
    ['kagero', '看看我袖中的地脉血契吧……去地底问问土蜘蛛，十五年前到底是谁盗走了神核……'],
    ['sayo', '他化作灰烬了……可这张血契上的家徽，为什么和父亲的刀鞘一模一样？'],
    ['p', '……不管真相如何，我们必须去一趟地底矿渊。']
  ],

  ch6_0: [
    ['nar', '顺着血契指引，二人深入废弃百年的黑曜石矿坑，岩壁上布满粘稠的白色蛛丝。'],
    ['sayo', '好冷……这里的黑暗好像有呼吸一样。'],
    ['p', '是妖气。这些矿工的骸骨全被抽干了精血，小心脚下。'],
    ['tsuchigumo', '嘶嘶……又来两只送上门的飞蛾……']
  ],
  ch6_1: [
    ['sayo', '前面有一座古代祭坛，石碑上刻着“镇妖”二字！'],
    ['p', '蛛卵正在孵化，必须在它们彻底苏醒前清光这批守卫！'],
    ['tsuchigumo', '撕碎他们！用他们的血唤醒沉睡的母巢！']
  ],
  ch6_2: [
    ['nar', '地脉崩裂，滚烫的岩浆从地底翻涌而出，退路已被巨石封死。'],
    ['p', '别靠近岩浆边缘！这群重甲鬼武者是靠地火驱动的！'],
    ['sayo', '我用月华替你降温，撑到岩浆退潮！']
  ],
  ch6_3: [
    ['tsuchigumo', '吼——！六只巨螯踏碎山岩，半人半蛛的巨影从深渊爬出。'],
    ['p', '你就是守护血契的古妖·土蜘蛛？'],
    ['tsuchigumo', '十五年前，有个独臂武士闯进这里，剜走了封印在祭坛里的“天狗妖核”！'],
    ['p', '独臂武士……难道是师父，还是父亲？！'],
    ['tsuchigumo', '凡人皆是窃贼！今日便将你们连同那颗妖核一起吞入腹中！']
  ],
  B_tsuchigumo_out: [
    ['tsuchigumo', '轰隆……想不到……我竟败在窃贼之子的刀下……'],
    ['sayo', '等一下！你说的“天狗妖核”，到底在哪里？！'],
    ['tsuchigumo', '就在你胸口跳动啊，愚蠢的少女……凡人之躯根本承受不住妖核，血月一圆，你就会爆体而亡……'],
    ['p', '什么？！小夜不是月守一族，她是妖核的容器？！'],
    ['sayo', '难怪……难怪每次血月升起，我都觉得身体要被撕裂……']
  ],

  ch7_0: [
    ['nar', '冲出地底后，天空已降下紫黑色的雷暴，通往北海神山的栈道被铁炮重兵封锁。'],
    ['sayo', '影丸，如果我真是灾厄的容器，你现在杀了我，血月是不是就会消失？'],
    ['p', '别说傻话。我答应过要护你周全，哪怕与全天下的神魔为敌。'],
    ['soldier', '发现目标！举盾结阵，铁炮队准备齐射！']
  ],
  ch7_1: [
    ['nar', '海岸边停泊着三艘漆黑的南蛮巨舰，炮口正对准狭长的木制栈桥。'],
    ['p', '必须在下一轮舰炮齐射前冲过火线！'],
    ['sayo', '我跟得上！影丸，别回头！']
  ],
  ch7_2: [
    ['raijin', '哈哈哈！好一对亡命鸳鸯，竟能闯过本大爷的铁炮阵！'],
    ['p', '背负六面雷鼓的巨人……你也是赤蚀众？'],
    ['raijin', '赤蚀众？那种装神弄鬼的鼠辈怎配与我相提并论！先过我亲卫这一关吧！'],
    ['sayo', '雷电正在往石碑聚集，绝不能让他毁掉引雷阵！']
  ],
  ch7_3: [
    ['raijin', '咚——！双槌敲响天鼓，紫电如巨蟒般劈落石阶。'],
    ['p', '雷声震得五脏都在颤抖……必须贴身打断他的鼓点！'],
    ['raijin', '我奉神山之主密令在此守关，妖核必须归还天狗一族，谁也别想带走她！'],
    ['p', '那就看看，是你的雷快，还是我的影刃快！']
  ],
  B_raijin_out: [
    ['raijin', '咳哈哈……痛快！多少年没受过这么重的伤了！'],
    ['p', '说！神山之主究竟是谁？为什么知道父亲当年的事？'],
    ['raijin', '上去看看吧，小子……那个把妖核塞进女娃体内的“大善人”，此刻正在雪山旧殿等着你们呢！'],
    ['sayo', '把妖核塞进我体内的人……影丸，你的手在抖。'],
    ['p', '……走吧，去冰原古殿，我要亲口问个明白。']
  ],

  ch8_0: [
    ['nar', '极北雪原狂风怒号，曾经倒下的冰牙遗骸旁，竟立着无数双泛着红光的亡灵武士。'],
    ['sayo', '血月的力量已经强到能唤醒死人了吗……'],
    ['p', '拔刀吧。对亡灵而言，再斩一次才是真正的超度。']
  ],
  ch8_1: [
    ['nar', '古殿回廊结满万年玄冰，冰壁之中隐约映出十五年前那个血夜的残影。'],
    ['father', '（幻影）对不起……只有把妖核封进刚出生的婴儿体内，才能瞒过天狗的耳目……'],
    ['p', '那是……父亲的声音？！真的是他把妖核封进了小夜体内？！'],
    ['sayo', '所以他当年用血封印血月，其实是为了压制我体内的妖核反噬……']
  ],
  ch8_2: [
    ['hyoga', '吼——！白毛巨兽破冰而出，身旁竟站着一道熟悉的纤细身影。'],
    ['p', '冰牙……还有……胧？！不可能，你明明已经死在竹林里了！'],
    ['oboro', '师兄……血月赐予了我永恒的痛苦，只有斩断你的喉咙，我才能安息……'],
    ['sayo', '他们被血月怨念操控了，影丸，别手下留情！']
  ],
  ch8_3: [
    ['yukihime', '在如此凄美的雪夜里舞剑，真是再合适不过了。'],
    ['p', '手持双冰扇的舞姬……你就是此地的守墓人？'],
    ['yukihime', '妾身“雪姬”，曾是侍奉天狗大人的巫女。千年来，妾身一直在等妖核归位。'],
    ['sayo', '我不会把这股力量交给任何用来毁灭人间的怪物！'],
    ['yukihime', '那就请二位，在妾身的暴风雪中永眠吧。']
  ],
  B_yukihime_out: [
    ['yukihime', '雪……融化了……原来凡人的执念，竟比万年玄冰还要滚烫……'],
    ['p', '告诉我，天狗一族到底想用妖核做什么？'],
    ['yukihime', '血月并非天灾，而是天狗大人被斩断翅膀后流出的怨血……妖核归位之日，便是人间化作炼狱之时……'],
    ['sayo', '原来父亲不是窃贼，他是为了拯救苍生，才背负了十五年的骂名！'],
    ['p', '嗯。剩下的路，由我们替他走完。']
  ],

  ch9_0: [
    ['nar', '神山之巅，血月巨大得仿佛触手可及，通往核心祭殿的云梯在狂风中摇摇欲坠。'],
    ['p', '风刃越来越密了，小夜，抓紧我的衣襟！'],
    ['sayo', '嗯！不管前面是什么，我都不会再害怕了！']
  ],
  ch9_1: [
    ['nar', '祭殿四周燃起不灭的紫焰，赤蚀教团最后的死士已将退路彻底封死。'],
    ['soldier', '血月已至中天！阻拦者杀无赦！'],
    ['p', '杀出一条血路！时间不多了！']
  ],
  ch9_2: [
    ['enki', '哈哈哈哈！影丸小儿，老夫又从地狱爬回来找你算账了！'],
    ['genmei', '阿弥陀佛……贫僧此番堕入魔道，只为送施主一程。'],
    ['p', '焰鬼和玄冥……血月竟然把最强的两股怨念融在了一起！'],
    ['sayo', '让我用全部的月华为你加持，一口气冲过去！']
  ],
  ch9_3: [
    ['tengu', '狂风骤停，长着漆黑双翼的男人轻摇羽扇，而他身旁静立着那道熟悉的白发身影。'],
    ['p', '剑圣白鬓？！你也沦为天狗的傀儡了吗！'],
    ['saint', '并非傀儡，影丸。老夫只是看清了真相——只要杀掉这女孩，血月便能立刻平息。'],
    ['tengu', '哈哈哈！听见了吗？你的师父想救天下人，而本座只要拿回属于我的心脏！'],
    ['sayo', '影丸，别管我，按你的心意挥刀吧！'],
    ['p', '无论是神明还是剑圣，谁想动她，先踏过我的尸体！']
  ],

  end2_a: [
    ['nar', '【结局一：月陨归尘】'],
    ['tengu', '不可能……区区凡人之刃，竟能斩碎天狗的羽扇与妖核……'],
    ['saint', '老夫败了……原来守护一人的决心，真的能超越剑道的极致……'],
    ['sayo', '妖核正在消散，血月也开始褪色了！可是影丸，你的刀……你的生命力也在流失！'],
    ['p', '咳……这样一来，你就不再是任何人的容器，只是普通的小夜了……'],
    ['sayo', '不要！我不要一个人活下去！影丸，睁开眼睛看看我——'],
    ['nar', '黎明的第一缕阳光刺破云层，血月彻底化作飞灰。山巅之上，少女紧紧抱着逐渐冰冷的忍者，直到春风吹绿了整座雪山。']
  ],
  end2_b: [
    ['nar', '【结局二：双影伴月】'],
    ['p', '我不会毁掉妖核，也不会让它吞噬你——这一刀，斩断的是天狗与血月的因果！'],
    ['tengu', '啊——！你竟把妖核的力量强行分流进了自己的影刃之中？！凡人之躯会疯掉的！'],
    ['saint', '好小子……竟以自身为鞘，锁住了妖星的锋芒！老夫替你护法，斩！'],
    ['sayo', '影丸！握紧我的手，我们一起把这股力量压下去！'],
    ['nar', '双刃合璧，紫电与银辉直冲云霄，将血月劈作两半。天狗在风中消散，剑圣收刀转身，微笑着隐入晨雾。'],
    ['sayo', '天亮了，影丸。以后换我来守护你，好不好？'],
    ['p', '……嗯，走吧，回家。']
  ]
};
const VARS2 = {
  fox_amber: { body: [196, 98, 42], band: [245, 214, 128] },
  abyss_chitin: { body: [56, 44, 68], band: [178, 52, 74] },
  thunder_indigo: { body: [52, 68, 128], band: [242, 194, 58] },
  frost_jade: { body: [148, 206, 224], band: [238, 248, 255] },
  crow_obsidian: { body: [34, 38, 46], band: [164, 42, 48] },
};

const BOSSES2 = {
  kagero: {
    n: '阳炎·幻术师',
    hp: 36,
    post: 280,
    sp: 230,
    range: 105,
    wd: 0.62,
    h: 132,
    v: 'fox_amber',
    sc: 1.18,
    set: 'sword',
    moves: {
      kg_mirage_slash: 3,
      kg_delay_iaido: 3,
      kg_clone_ambush: 2,
      kg_ember_veil: 2,
      kg_fan_feint: 2,
      kg_shadow_step: 2,
    },
    p2: {
      kg_clone_ambush: 3,
      kg_twin_mirage: 3,
      kg_fox_fire_dance: 2,
      kg_delay_iaido: 2,
      kg_bomber_trap: 2,
    },
    tip: '蓄力极长的是延迟居合，看准闪光再弹；瞬移背刺后必接下段扫腿，及时起跳；真身出招时才会亮起刀光。',
  },
  tsuchigumo: {
    n: '土蜘蛛·地底巨蛛武者',
    hp: 58,
    post: 440,
    sp: 98,
    range: 148,
    wd: 0.86,
    h: 205,
    v: 'abyss_chitin',
    sc: 2.05,
    set: 'spear',
    moves: {
      ts_venom_sweep: 3,
      ts_spire_eruption: 3,
      ts_maw_grab: 2,
      ts_tunnel_charge: 2,
      ts_heavy_crush: 3,
      ts_brood_call: 1,
    },
    p2: {
      ts_venom_sweep: 3,
      ts_abyss_quake: 3,
      ts_maw_grab: 3,
      ts_tunnel_charge: 2,
      ts_spire_eruption: 2,
    },
    tip: '体型庞大前摇极长，张开螯肢的红光擒拿只能侧闪；冲锋横扫必须二段跳躲避；地刺喷发后有巨大硬直可全力削架势。',
  },
  raijin: {
    n: '雷神·双鼓巨人',
    hp: 52,
    post: 400,
    sp: 135,
    range: 136,
    wd: 0.74,
    h: 192,
    v: 'thunder_indigo',
    sc: 1.85,
    set: 'sword',
    moves: {
      rj_drum_slam: 3,
      rj_heaven_bolt: 3,
      rj_triple_smash: 3,
      rj_thunder_rush: 2,
      rj_shock_stomp: 2,
      rj_spark_wave: 2,
    },
    p2: {
      rj_triple_smash: 3,
      rj_sky_wrath: 3,
      rj_thunder_rush: 2,
      rj_drum_slam: 2,
      rj_chain_bolt: 3,
    },
    tip: '重砸落地会扩散贴地震波，跳起躲波同时可空中下劈；连续敲鼓召唤落雷光柱时保持横向移动，近身连弹重击可快速打满架势。',
  },
  yukihime: {
    n: '雪姬·冰之舞姬',
    hp: 42,
    post: 310,
    sp: 255,
    range: 112,
    wd: 0.44,
    h: 138,
    v: 'frost_jade',
    sc: 1.24,
    set: 'sword',
    moves: {
      yk_petal_flurry: 3,
      yk_frost_needle: 3,
      yk_crescent_wave: 2,
      yk_glacial_bloom: 2,
      yk_mirror_waltz: 2,
      yk_winter_thrust: 2,
    },
    p2: {
      yk_petal_flurry: 3,
      yk_blizzard_ring: 3,
      yk_mirror_waltz: 3,
      yk_glacial_bloom: 2,
      yk_winter_thrust: 2,
    },
    tip: '连斩频率极高但单次削韧低，按节奏连续弹刀收益极大；后撤挥扇发出飞刃与地刺时贴身前冲，注意连段末尾的突刺见切。',
  },
  tengu: {
    n: '天狗·羽扇剑客',
    hp: 48,
    post: 360,
    sp: 275,
    range: 128,
    wd: 0.50,
    h: 158,
    v: 'crow_obsidian',
    sc: 1.42,
    set: 'spear',
    moves: {
      tg_gale_thrust: 3,
      tg_feather_storm: 3,
      tg_sky_ambush: 2,
      tg_wind_slash: 2,
      tg_crow_sweep: 2,
      tg_tempest_combo: 2,
    },
    p2: {
      tg_tempest_combo: 3,
      tg_sky_ambush: 3,
      tg_feather_storm: 2,
      tg_divine_wind: 3,
      tg_gale_thrust: 2,
    },
    tip: '瞬移升空抛出扇形飞镖后必接高速突刺，落地瞬间按弹刀触发见切可重创架势；二阶段三连变招末尾固定为下段横扫，切记起跳。',
  },
};

const MOVES2 = {
  // ===== 阳炎·幻术师 =====
  kg_mirage_slash: [
    { k: 'ACT', act: 'tele', wd: 0.7 },
    { k: 'NORMAL', wd: 0.85,  post: 1.0 },
    { k: 'NORMAL', wd: 0.75,  post: 1.1 },
    { k: 'SWEEP', wd: 1.1,  post: 1.3 },
  ],
  kg_delay_iaido: [
    { k: 'NORMAL', wd: 0.8,  post: 0.9 },
    { k: 'NORMAL', wd: 1.85, dmg: 2, post: 1.8, flash: 1 },
    { k: 'THRUST', wd: 0.9,  post: 1.5 },
  ],
  kg_clone_ambush: [
    { k: 'ACT', act: 'clones', wd: 0.8 },
    { k: 'ACT', act: 'tele', wd: 0.65 },
    { k: 'NORMAL', wd: 1.4,  post: 1.4, flash: 1 },
    { k: 'SWEEP', wd: 0.95,  post: 1.2 },
  ],
  kg_ember_veil: [
    { k: 'ACT', act: 'fire', wd: 0.9 },
    { k: 'ACT', act: 'tele', wd: 0.6 },
    { k: 'THRUST', wd: 1.05,  post: 1.4 },
  ],
  kg_fan_feint: [
    { k: 'ACT', act: 'fan', wd: 0.8 },
    { k: 'NORMAL', wd: 1.55,  post: 1.6, flash: 1 },
    { k: 'NORMAL', wd: 0.7,  post: 1.0 },
  ],
  kg_shadow_step: [
    { k: 'NORMAL', wd: 0.75,  post: 1.0 },
    { k: 'ACT', act: 'tele', wd: 0.6 },
    { k: 'GRAB', wd: 1.25, dmg: 2, post: 1.6 },
  ],
  kg_twin_mirage: [
    { k: 'ACT', act: 'clones', wd: 0.75 },
    { k: 'ACT', act: 'fan', wd: 0.7 },
    { k: 'ACT', act: 'tele', wd: 0.55 },
    { k: 'NORMAL', wd: 1.5, dmg: 2, post: 1.7, flash: 1 },
    { k: 'THRUST', wd: 0.85,  post: 1.5 },
  ],
  kg_fox_fire_dance: [
    { k: 'ACT', act: 'fire', wd: 0.8 },
    { k: 'NORMAL', wd: 0.75,  post: 1.1 },
    { k: 'SWEEP', wd: 0.95,  post: 1.3 },
    { k: 'ACT', act: 'tele', wd: 0.6 },
    { k: 'NORMAL', wd: 1.6, dmg: 2, post: 1.8, flash: 1 },
  ],
  kg_bomber_trap: [
    { k: 'ACT', act: 'bombers', wd: 0.9 },
    { k: 'ACT', act: 'tele', wd: 0.65 },
    { k: 'NORMAL', wd: 0.8,  post: 1.1 },
    { k: 'THRUST', wd: 0.95,  post: 1.5 },
  ],

  // ===== 土蜘蛛·地底巨蛛武者 =====
  ts_venom_sweep: [
    { k: 'NORMAL', wd: 1.15,  post: 1.4 },
    { k: 'SWEEP', wd: 1.25, dmg: 2, post: 1.6 },
    { k: 'THRUST', wd: 1.1, dmg: 2, post: 1.5 },
  ],
  ts_spire_eruption: [
    { k: 'NORMAL', wd: 1.2,  post: 1.5, act: 'shock' },
    { k: 'ACT', act: 'ice', wd: 1.0 },
    { k: 'SWEEP', wd: 1.15, dmg: 2, post: 1.4 },
  ],
  ts_maw_grab: [
    { k: 'NORMAL', wd: 1.05,  post: 1.3 },
    { k: 'GRAB', wd: 1.4, dmg: 2, post: 1.9 },
    { k: 'ACT', act: 'ice', wd: 0.95 },
  ],
  ts_tunnel_charge: [
    { k: 'SWEEP', wd: 1.3, dmg: 2, post: 1.7, act: 'charge' },
    { k: 'NORMAL', wd: 1.0,  post: 1.4 },
    { k: 'THRUST', wd: 1.15, dmg: 2, post: 1.6 },
  ],
  ts_heavy_crush: [
    { k: 'NORMAL', wd: 1.25, dmg: 2, post: 1.6 },
    { k: 'NORMAL', wd: 1.1,  post: 1.5 },
    { k: 'NORMAL', wd: 1.35, dmg: 2, post: 1.9, act: 'shock' },
  ],
  ts_brood_call: [
    { k: 'ACT', act: 'bombers', wd: 1.1 },
    { k: 'ACT', act: 'ice', wd: 0.95 },
    { k: 'SWEEP', wd: 1.2, dmg: 2, post: 1.5 },
  ],
  ts_abyss_quake: [
    { k: 'NORMAL', wd: 1.2, dmg: 2, post: 1.7, act: 'shock' },
    { k: 'ACT', act: 'ice', wd: 0.85 },
    { k: 'SWEEP', wd: 1.15, dmg: 2, post: 1.6, act: 'charge' },
    { k: 'GRAB', wd: 1.35, dmg: 2, post: 2.0 },
  ],

  // ===== 雷神·双鼓巨人 =====
  rj_drum_slam: [
    { k: 'NORMAL', wd: 1.1,  post: 1.5, act: 'shock' },
    { k: 'NORMAL', wd: 0.95,  post: 1.4, act: 'shock' },
    { k: 'SWEEP', wd: 1.15, dmg: 2, post: 1.5 },
  ],
  rj_heaven_bolt: [
    { k: 'ACT', act: 'bolt', wd: 0.95 },
    { k: 'NORMAL', wd: 1.0,  post: 1.4 },
    { k: 'ACT', act: 'bolt', wd: 0.85 },
    { k: 'THRUST', wd: 1.05, dmg: 2, post: 1.6 },
  ],
  rj_triple_smash: [
    { k: 'NORMAL', wd: 1.05,  post: 1.4 },
    { k: 'NORMAL', wd: 0.9,  post: 1.5 },
    { k: 'NORMAL', wd: 1.25, dmg: 2, post: 1.9, act: 'shock' },
    { k: 'ACT', act: 'bolt', wd: 0.8 },
  ],
  rj_thunder_rush: [
    { k: 'SWEEP', wd: 1.15, dmg: 2, post: 1.6, act: 'charge' },
    { k: 'NORMAL', wd: 0.95,  post: 1.5, act: 'shock' },
    { k: 'GRAB', wd: 1.3, dmg: 2, post: 1.8 },
  ],
  rj_shock_stomp: [
    { k: 'NORMAL', wd: 1.15, dmg: 2, post: 1.6, act: 'shock' },
    { k: 'ACT', act: 'wave', wd: 0.85 },
    { k: 'NORMAL', wd: 1.0,  post: 1.4 },
  ],
  rj_spark_wave: [
    { k: 'ACT', act: 'wave', wd: 0.9 },
    { k: 'ACT', act: 'bolt', wd: 0.85 },
    { k: 'NORMAL', wd: 1.1, dmg: 2, post: 1.6, act: 'shock' },
  ],
  rj_sky_wrath: [
    { k: 'ACT', act: 'bolt', wd: 0.85 },
    { k: 'NORMAL', wd: 1.05, dmg: 2, post: 1.6, act: 'shock' },
    { k: 'ACT', act: 'bolt', wd: 0.8 },
    { k: 'NORMAL', wd: 1.15, dmg: 2, post: 1.8, act: 'shock' },
    { k: 'SWEEP', wd: 1.05, dmg: 2, post: 1.6 },
  ],
  rj_chain_bolt: [
    { k: 'SWEEP', wd: 1.1, dmg: 2, post: 1.6, act: 'charge' },
    { k: 'ACT', act: 'bolt', wd: 0.8 },
    { k: 'NORMAL', wd: 0.9,  post: 1.5 },
    { k: 'NORMAL', wd: 1.2, dmg: 2, post: 1.9, act: 'shock' },
  ],

  // ===== 雪姬·冰之舞姬 =====
  yk_petal_flurry: [
    { k: 'NORMAL', wd: 0.75,  post: 0.8 },
    { k: 'NORMAL', wd: 0.65,  post: 0.8 },
    { k: 'NORMAL', wd: 0.65,  post: 0.9 },
    { k: 'THRUST', wd: 0.95,  post: 1.4 },
  ],
  yk_frost_needle: [
    { k: 'ACT', act: 'ice', wd: 0.85 },
    { k: 'NORMAL', wd: 0.7,  post: 0.9 },
    { k: 'NORMAL', wd: 0.7,  post: 1.0 },
    { k: 'SWEEP', wd: 0.95,  post: 1.3 },
  ],
  yk_crescent_wave: [
    { k: 'ACT', act: 'wave', wd: 0.8 },
    { k: 'ACT', act: 'wave', wd: 0.7 },
    { k: 'THRUST', wd: 1.0,  post: 1.5 },
  ],
  yk_glacial_bloom: [
    { k: 'NORMAL', wd: 0.75,  post: 0.9 },
    { k: 'ACT', act: 'ice', wd: 0.8 },
    { k: 'NORMAL', wd: 1.25,  post: 1.6, flash: 1 },
  ],
  yk_mirror_waltz: [
    { k: 'ACT', act: 'tele', wd: 0.6 },
    { k: 'NORMAL', wd: 0.68,  post: 0.85 },
    { k: 'NORMAL', wd: 0.68,  post: 0.85 },
    { k: 'SWEEP', wd: 0.9,  post: 1.3 },
  ],
  yk_winter_thrust: [
    { k: 'NORMAL', wd: 0.72,  post: 0.9 },
    { k: 'ACT', act: 'fan', wd: 0.75 },
    { k: 'THRUST', wd: 0.95,  post: 1.5 },
  ],
  yk_blizzard_ring: [
    { k: 'ACT', act: 'ice', wd: 0.75 },
    { k: 'NORMAL', wd: 0.65,  post: 0.85 },
    { k: 'NORMAL', wd: 0.65,  post: 0.85 },
    { k: 'ACT', act: 'wave', wd: 0.7 },
    { k: 'NORMAL', wd: 1.2,  post: 1.7, flash: 1 },
    { k: 'THRUST', wd: 0.9,  post: 1.5 },
  ],

  // ===== 天狗·羽扇剑客 =====
  tg_gale_thrust: [
    { k: 'ACT', act: 'tele', wd: 0.6 },
    { k: 'THRUST', wd: 0.95,  post: 1.5 },
    { k: 'NORMAL', wd: 0.75,  post: 1.1 },
    { k: 'THRUST', wd: 0.9,  post: 1.6 },
  ],
  tg_feather_storm: [
    { k: 'ACT', act: 'tele', wd: 0.6 },
    { k: 'ACT', act: 'fan', wd: 0.75 },
    { k: 'ACT', act: 'fan', wd: 0.7 },
    { k: 'THRUST', wd: 0.95,  post: 1.5 },
  ],
  tg_sky_ambush: [
    { k: 'ACT', act: 'tele', wd: 0.55 },
    { k: 'NORMAL', wd: 0.8,  post: 1.2 },
    { k: 'SWEEP', wd: 0.95,  post: 1.4 },
    { k: 'ACT', act: 'wave', wd: 0.75 },
  ],
  tg_wind_slash: [
    { k: 'ACT', act: 'wave', wd: 0.75 },
    { k: 'NORMAL', wd: 0.75,  post: 1.1 },
    { k: 'NORMAL', wd: 1.25, dmg: 2, post: 1.7, flash: 1 },
  ],
  tg_crow_sweep: [
    { k: 'SWEEP', wd: 1.0,  post: 1.4, act: 'charge' },
    { k: 'NORMAL', wd: 0.75,  post: 1.1 },
    { k: 'THRUST', wd: 0.9,  post: 1.5 },
  ],
  tg_tempest_combo: [
    { k: 'ACT', act: 'tele', wd: 0.55 },
    { k: 'ACT', act: 'fan', wd: 0.7 },
    { k: 'NORMAL', wd: 0.72,  post: 1.1 },
    { k: 'THRUST', wd: 0.9,  post: 1.6 },
    { k: 'SWEEP', wd: 0.95,  post: 1.5 },
  ],
  tg_divine_wind: [
    { k: 'ACT', act: 'wave', wd: 0.7 },
    { k: 'ACT', act: 'tele', wd: 0.55 },
    { k: 'NORMAL', wd: 1.2, dmg: 2, post: 1.7, flash: 1 },
    { k: 'THRUST', wd: 0.85,  post: 1.6 },
    { k: 'ACT', act: 'fan', wd: 0.7 },
    { k: 'SWEEP', wd: 0.95,  post: 1.5 },
  ],
};

const MN2 = {
  kagero: {
    kg_mirage_slash: '蜃楼三影斩',
    kg_delay_iaido: '狐火·迟疑居合',
    kg_clone_ambush: '百鬼分身袭',
    kg_ember_veil: '赤雾火柱阵',
    kg_fan_feint: '虚实苦无闪',
    kg_shadow_step: '鬼影锁喉手',
    kg_twin_mirage: '镜花水月·双绝',
    kg_fox_fire_dance: '狐嫁火舞',
    kg_bomber_trap: '烟玉爆忍阵',
  },
  tsuchigumo: {
    ts_venom_sweep: '毒螯横扫枪',
    ts_spire_eruption: '地脉岩刺突',
    ts_maw_grab: '八足噬魂缚',
    ts_tunnel_charge: '崩山蛛车冲',
    ts_heavy_crush: '千钧震地锤',
    ts_brood_call: '地穴爆虫唤',
    ts_abyss_quake: '幽冥地裂葬',
  },
  raijin: {
    rj_drum_slam: '震天双鼓击',
    rj_heaven_bolt: '九霄落雷柱',
    rj_triple_smash: '雷公三连轰',
    rj_thunder_rush: '奔雷战车突',
    rj_shock_stomp: '怒踏地鸣波',
    rj_spark_wave: '紫电裂空斩',
    rj_sky_wrath: '万钧天鼓灭',
    rj_chain_bolt: '狂雷连环锤',
  },
  yukihime: {
    yk_petal_flurry: '六花疾风舞',
    yk_frost_needle: '冰华绽地刺',
    yk_crescent_wave: '霜月双飞刃',
    yk_glacial_bloom: '永冻瞬华斩',
    yk_mirror_waltz: '雪影回旋舞',
    yk_winter_thrust: '寒霜穿心刺',
    yk_blizzard_ring: '极夜暴风雪',
  },
  tengu: {
    tg_gale_thrust: '疾风双连突',
    tg_feather_storm: '黑羽暴雨扇',
    tg_sky_ambush: '天狗神隐斩',
    tg_wind_slash: '烈空真空刃',
    tg_crow_sweep: '乌羽贴地扫',
    tg_tempest_combo: '暴岚五连式',
    tg_divine_wind: '神风陨月破',
  },
};

// v72 终式（第二部）：五位第二部首领最后一命各有看家连招（取代通用「修罗连环」）。只用已有招式种类；整套化解不中招 = 破式
const FINALE2 = {
  kagero: { n: '终式·蜃气楼', h: '离开火柱 › 影渡后回身 › 迟一拍的居合看刀光弹 › 再渡回身 › 下段跳 › 穿心见切',
    s: [{ k: 'ACT', wd: 0.8, act: 'fire' }, { k: 'ACT', wd: 0.55, act: 'tele' }, { k: 'NORMAL', wd: 1.6, dmg: 2, flash: 1, post: 1.6 }, { k: 'ACT', wd: 0.5, act: 'tele' }, { k: 'SWEEP', wd: 0.85, post: 1.3 }, { k: 'THRUST', wd: 0.8, dmg: 2, post: 1.5 }] },
  tsuchigumo: { n: '终式·千丝冥府', h: '震地重锤硬弹 › 躲开地刺 › 蛛车冲阵跳过 › 螯肢擒拿只能闪 › 毒螯横扫再跳 › 最后一锤',
    s: [{ k: 'NORMAL', wd: 1.15, dmg: 2, post: 1.7, act: 'shock' }, { k: 'ACT', wd: 0.85, act: 'ice' }, { k: 'SWEEP', wd: 1.05, dmg: 2, post: 1.6, act: 'charge' }, { k: 'GRAB', wd: 1.2, dmg: 2, post: 1.9 }, { k: 'SWEEP', wd: 0.95, dmg: 2, post: 1.5 }, { k: 'NORMAL', wd: 1.1, dmg: 2, post: 1.9, act: 'shock' }] },
  raijin: { n: '终式·万雷天鼓', h: '离开落雷 › 双鼓重击硬弹 › 再离落雷 › 弹回鼓波 › 奔雷冲阵跳过 › 最后一鼓',
    s: [{ k: 'ACT', wd: 0.8, act: 'bolt' }, { k: 'NORMAL', wd: 1, dmg: 2, post: 1.6, act: 'shock' }, { k: 'ACT', wd: 0.7, act: 'bolt' }, { k: 'ACT', wd: 0.75, act: 'wave' }, { k: 'SWEEP', wd: 1, dmg: 2, post: 1.6, act: 'charge' }, { k: 'NORMAL', wd: 1.05, dmg: 2, post: 1.9, act: 'shock' }] },
  yukihime: { n: '终式·雪月花', h: '六花三连按节奏弹 › 躲开冰华 › 回旋到背后回身 › 下段跳 › 寒霜穿心见切',
    s: [{ k: 'NORMAL', wd: 0.62, post: 0.85 }, { k: 'NORMAL', wd: 0.5, post: 0.85 }, { k: 'NORMAL', wd: 0.45, post: 0.9 }, { k: 'ACT', wd: 0.7, act: 'ice' }, { k: 'ACT', wd: 0.5, act: 'tele' }, { k: 'SWEEP', wd: 0.75, post: 1.3 }, { k: 'THRUST', wd: 0.8, dmg: 2, post: 1.5 }] },
  tengu: { n: '终式·黑羽神风', h: '神隐回身 › 弹回羽扇 › 疾风突见切 › 弹开真空刃 › 再隐回身 › 一闪看刀光弹 › 乌羽扫跳',
    s: [{ k: 'ACT', wd: 0.5, act: 'tele' }, { k: 'ACT', wd: 0.65, act: 'fan' }, { k: 'THRUST', wd: 0.8, post: 1.6 }, { k: 'ACT', wd: 0.65, act: 'wave' }, { k: 'ACT', wd: 0.45, act: 'tele' }, { k: 'NORMAL', wd: 1.1, dmg: 2, flash: 1, post: 1.7 }, { k: 'SWEEP', wd: 0.8, post: 1.5 }] },
};
