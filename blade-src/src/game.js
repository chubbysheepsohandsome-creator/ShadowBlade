'use strict';
const $=id=>document.getElementById(id);
const clamp=(v,a,b)=>v<a?a:v>b?b:v,rand=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.floor(Math.random()*a.length)],lerp=(a,b,t)=>a+(b-a)*t;
const store={get(k,d){try{const v=localStorage.getItem('sb2_'+k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem('sb2_'+k,JSON.stringify(v))}catch(e){}}};
const icon=(n,s)=>`<svg class="ic" viewBox="0 0 512 512"${s?` style="${s}"`:''}>${ASSETS.icons[n]||''}</svg>`;
const F=ASSETS.frames;const IMG={};
const loadImg=src=>new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.onerror=()=>r(null);i.src=src});

/* ============ 数据：流派与秘卷（原创命名） ============ */
const PATHS={
 PARRY:{name:'明镜·铁壁流',ult:'剑心·明镜止水',color:'#fbbf24',icon:'shield-reflect',desc:'弹刀即反击，觉醒后每次弹刀召唤剑影追斩'},
 GALE:{name:'居合·疾风流',ult:'秘剑·天龙闪',color:'#22d3ee',icon:'wind-slap',desc:'拔刀必带剑气，觉醒后每一刀都放出龙闪'},
 SHURA:{name:'修罗·业火流',ult:'修罗降世',color:'#f43f5e',icon:'fire-silhouette',desc:'刀附业火，觉醒后处决引爆全屏火海'},
 LIGHTNING:{name:'雷鸣·体术流',ult:'雷神降临',color:'#c084fc',icon:'lightning-helix',desc:'踏头见切引雷，觉醒后跳跃弹刀皆落雷'}};
const SKILLS=[
 {id:'parry_1',path:'PARRY',name:'返刃·明镜',icon:'shield-impact',desc:'完美弹刀削架势 +45%，弹刀判定时间延长。'},
 {id:'parry_2',path:'PARRY',name:'金钟震波',icon:'sonic-boom',desc:'完美弹刀时放出金色震波，削减周围所有敌人架势。'},
 {id:'parry_3',path:'PARRY',name:'不动心法',icon:'meditation',desc:'自身架势上限 +40%；每 3 次完美弹刀自动放出居合斩。'},
 {id:'parry_4',path:'PARRY',name:'奥义·止水',icon:'wave-crest',desc:'完美弹刀大量恢复自身架势，并额外获得 150 战功。'},
 {id:'gale_1',path:'GALE',name:'一闪居合',icon:'sword-slice',desc:'连斩加速，第三刀必定暴击（2.2 倍）。'},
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
const EXTRA=[{id:'heal',path:null,name:'回生药',icon:'heart-drop',desc:'立即回满生命。',repeat:1},{id:'emb',path:null,name:'灵符补给',icon:'tied-scroll',desc:'补满灵符。',repeat:1}];
const WAVES=[
 {name:'血月荒野',sc:'meadow-day',moon:'red',wx:'embers',deco:['grave']},
 {name:'竹林小径',sc:'forest-dusk',moon:'pale',wx:'leaves',deco:['bamboo']},
 {name:'废寺山门',sc:'forest-dusk',moon:'pale',wx:'petals',deco:['torii','pagoda']},
 {name:'雪岭关隘',sc:'snow-mountains',moon:'pale',wx:'snow',deco:['gate']},
 {name:'赤鬼之门',sc:'meadow-day',moon:'red',wx:'embers',deco:['torii','fire']},
 {name:'渔村夜雨',sc:'forest-dusk',moon:'none',wx:'rain',deco:['lantern']},
 {name:'枯山水庭',sc:'snow-mountains',moon:'pale',wx:'petals',deco:['pagoda','lantern']},
 {name:'天守城下',sc:'snow-mountains',moon:'pale',wx:'snow',deco:['castle']},
 {name:'炎上本丸',sc:'meadow-day',moon:'red',wx:'embers',deco:['castle','fire']},
 {name:'白芒原·剑圣',sc:'snow-mountains',moon:'red',wx:'petals',deco:['reeds']}];

/* ============ 精灵着色 ============ */
const VAR={ronin:{body:[70,62,56],band:[220,210,190]},shinobi:{body:[36,22,62],band:[150,80,255]},spear:{body:[26,44,78],band:[232,176,48]},oni:{body:[92,12,20],band:[255,150,30]},general:{body:[48,8,10],band:[255,50,40]},saint:{body:[205,210,226],band:[120,210,255]}};
const vcache={};
function frameCv(name,variant){const key=name+'|'+variant;let c=vcache[key];if(c)return c;const f=F[name];c=document.createElement('canvas');c.width=f[2];c.height=f[3];const x=c.getContext('2d');x.drawImage(IMG.atlas,f[0],f[1],f[2],f[3],0,0,f[2],f[3]);
 if(variant!=='base'){const d=x.getImageData(0,0,c.width,c.height),p=d.data;let tint=null,v=VAR[variant];if(variant[0]=='#'){tint=[parseInt(variant.slice(1,3),16),parseInt(variant.slice(3,5),16),parseInt(variant.slice(5,7),16)]}
  for(let i=0;i<p.length;i+=4){if(!p[i+3])continue;const r=p[i],g=p[i+1],b=p[i+2];
   if(variant==='flash'){p[i]=p[i+1]=p[i+2]=255;continue}
   if(tint){p[i]=tint[0];p[i+1]=tint[1];p[i+2]=tint[2];continue}
   if(variant==='redmoon'){const l=(r+g+b)/3;p[i]=Math.min(255,l*1.15+30);p[i+1]=l*.32;p[i+2]=l*.3;continue}
   if(variant==='palemoon'){const l=(r+g+b)/3;p[i]=l*.86;p[i+1]=l*.9;p[i+2]=Math.min(255,l*1.02+8);continue}
   if(!v)continue;const mx=Math.max(r,g,b);
   if(r>110&&r-g>55&&r-b>55){const k=r/210;p[i]=Math.min(255,v.band[0]*k);p[i+1]=Math.min(255,v.band[1]*k);p[i+2]=Math.min(255,v.band[2]*k)}
   else if(mx<75){const k=.45+mx/75*.75;p[i]=Math.min(255,v.body[0]*k+mx*.2);p[i+1]=Math.min(255,v.body[1]*k+mx*.2);p[i+2]=Math.min(255,v.body[2]*k+mx*.2)}}
  x.putImageData(d,0,0)}
 vcache[key]=c;return c}
const SPR=.5;
function drawFrame(ctx,name,variant,x,y,face,sc,alpha,rot){const f=F[name];if(!f)return;const c=frameCv(name,variant);ctx.save();ctx.translate(x,y);if(rot)ctx.rotate(rot);ctx.scale(face*sc*SPR,sc*SPR);if(alpha!=null)ctx.globalAlpha=alpha;ctx.drawImage(c,-f[4],-f[3]);ctx.restore()}

/* ============ 声音 ============ */
const AU={ctx:null,on:store.get('snd',true),buf:{},master:null,bgmT:null,step:0,chain:0,
 init(){if(!this.ctx){const A=window.AudioContext||window.webkitAudioContext;if(!A)return;this.ctx=new A();this.master=this.ctx.createGain();this.master.gain.value=.9;const comp=this.ctx.createDynamicsCompressor();comp.threshold.value=-10;comp.ratio.value=6;this.master.connect(comp);comp.connect(this.ctx.destination);
   const len=this.ctx.sampleRate;this.noise=this.ctx.createBuffer(1,len,this.ctx.sampleRate);const d=this.noise.getChannelData(0);for(let i=0;i<len;i++)d[i]=Math.random()*2-1;
   for(const k in ASSETS.snd){const b64=ASSETS.snd[k];const bin=atob(b64);const u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);try{this.ctx.decodeAudioData(u.buffer,buf=>this.buf[k]=buf,()=>{})}catch(e){}}}
  if(this.ctx.state==='suspended')this.ctx.resume();if(!this.bgmT)this.bgm()},
 play(k,vol=1,rate=1,delay=0){if(!this.on||!this.ctx||!this.buf[k])return;const s=this.ctx.createBufferSource();s.buffer=this.buf[k];s.playbackRate.value=rate;const g=this.ctx.createGain();g.gain.value=vol;s.connect(g);g.connect(this.master);s.start(this.ctx.currentTime+delay)},
 tone(f,d,type='sine',v=.3,f2,delay=0){if(!this.on||!this.ctx)return;const t=this.ctx.currentTime+delay,o=this.ctx.createOscillator(),g=this.ctx.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0008,t+d);o.connect(g);g.connect(this.master);o.start(t);o.stop(t+d+.02)},
 hiss(d,f1,f2,v=.3,type='bandpass'){if(!this.on||!this.ctx)return;const t=this.ctx.currentTime,s=this.ctx.createBufferSource();s.buffer=this.noise;const fl=this.ctx.createBiquadFilter();fl.type=type;fl.frequency.setValueAtTime(f1,t);fl.frequency.exponentialRampToValueAtTime(f2,t+d);fl.Q.value=1.5;const g=this.ctx.createGain();g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);s.connect(fl);fl.connect(g);g.connect(this.master);s.start(t);s.stop(t+d+.05)},
 parry(chain){const k=['parry1','parry2','parry3','parry4'][chain%4];this.play(k,1,1+Math.min(chain,6)*.05);const m=[1,1.125,1.25,1.5,1.667,2][Math.min(chain,5)];this.tone(2400*m,.35,'triangle',.12,2200*m);this.tone(3900*m,.25,'sine',.06)},
 swing(step){this.play(['swing1','swing2','swing3','swing1'][step]||'swing1',.8,rand(.95,1.12)+step*.04)},
 hit(crit){this.tone(crit?170:140,.2,'sine',.7,30);this.hiss(.12,2600,600,.35);if(crit)this.play('heavyclash',.25,1.5)},
 block(){this.play('block',.9,rand(.95,1.05))},
 danger(){this.tone(95,.42,'sine',.7,32);this.tone(1480,.32,'sawtooth',.08,1150)},
 counter(){this.play('heavyclash',1,.85);this.tone(180,.28,'triangle',.8,36)},
 exec(){this.play('draw',1,1.05);this.tone(110,.6,'sine',.9,24);this.play('sheath',1,1,.42);this.hiss(.5,4000,200,.4)},
 thunder(){this.play('thunder',.9,rand(.9,1.1));this.hiss(.3,6000,800,.35,'highpass')},
 boom(){this.play('boom',.8,rand(.85,1.05))},
 awaken(){[523,659,784,1046].forEach((f,i)=>this.tone(f,1.2,'sine',.25,null,i*.07));this.tone(65,1.4,'sine',.7,40)},
 hurt(){this.tone(220,.25,'sawtooth',.25,90);this.tone(90,.3,'sine',.7,40)},
 bgm(){this.bgmT=setInterval(()=>{if(!this.on||!this.ctx||this.ctx.state!=='running'||!G||G.state!=='PLAY')return;const s=this.step%32,t=this.ctx.currentTime,boss=!!G.boss;
   if(s%8==0||s==14||s==30||(boss&&s%4==2)){const o=this.ctx.createOscillator(),g=this.ctx.createGain();o.frequency.setValueAtTime(s%8==0?88:70,t);o.frequency.exponentialRampToValueAtTime(30,t+.2);g.gain.setValueAtTime(boss?.32:.22,t);g.gain.exponentialRampToValueAtTime(.001,t+.22);o.connect(g);g.connect(this.master);o.start(t);o.stop(t+.24)}
   if([0,3,6,10,16,19,22,26].includes(s)){const sc=[110,130.8,146.8,164.8,196,220];const f=sc[(this.step*7+s)%sc.length]*(boss?1:1);const o=this.ctx.createOscillator(),fl=this.ctx.createBiquadFilter(),g=this.ctx.createGain();o.type='sawtooth';o.frequency.value=f;fl.type='lowpass';fl.frequency.setValueAtTime(900,t);fl.frequency.exponentialRampToValueAtTime(160,t+.18);g.gain.setValueAtTime(.08,t);g.gain.exponentialRampToValueAtTime(.001,t+.2);o.connect(fl);fl.connect(g);g.connect(this.master);o.start(t);o.stop(t+.22)}
   if(s==0&&this.step%64==0){const o=this.ctx.createOscillator(),g=this.ctx.createGain();o.type='sine';o.frequency.value=55;g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(.08,t+1.5);g.gain.linearRampToValueAtTime(.0001,t+4);o.connect(g);g.connect(this.master);o.start(t);o.stop(t+4.1)}
   this.step++},125)}};

/* ============ 输入 ============ */
const IN={ax:0,jumpQ:0,dashQ:0,stick:null,keys:{}};
function bindControls(){
 const zone=$('stickZone'),base=$('stickBase'),knob=$('stickKnob'),hint=$('stickHint');
 const rest=()=>{const r=zone.getBoundingClientRect();if(!r.width)return;const x=Math.min(130,r.width*.45),y=r.height-95;base.style.left=x+'px';base.style.top=y+'px';knob.style.left='60px';knob.style.top='60px';hint.style.left=x+'px';hint.style.top=y+'px';base.style.opacity=.45};rest();window.addEventListener('resize',rest);
 zone.addEventListener('pointerdown',e=>{e.preventDefault();AU.init();if(IN.stick)return;zone.setPointerCapture(e.pointerId);const r=zone.getBoundingClientRect();IN.stick={id:e.pointerId,x0:e.clientX,y0:e.clientY,x:e.clientX,y:e.clientY,t:performance.now(),up:false};base.style.left=(e.clientX-r.left)+'px';base.style.top=(e.clientY-r.top)+'px';base.style.opacity=1;hint.style.display='none'});
 zone.addEventListener('pointermove',e=>{const s=IN.stick;if(!s||s.id!==e.pointerId)return;s.x=e.clientX;s.y=e.clientY;let dx=s.x-s.x0,dy=s.y-s.y0;const d=Math.hypot(dx,dy),R=48;if(d>R){s.x0+=dx*(1-R/d)*.5;s.y0+=dy*(1-R/d)*.5;const r=zone.getBoundingClientRect();base.style.left=(s.x0-r.left)+'px';base.style.top=(s.y0-r.top)+'px';dx=s.x-s.x0;dy=s.y-s.y0}
  knob.style.left=60+clamp(dx,-R,R)+'px';knob.style.top=60+clamp(dy,-R,R)+'px';const ax=dx/40;IN.ax=Math.abs(ax)<.18?0:clamp(ax,-1,1);
  if(dy<-32&&!s.up){s.up=true;IN.jumpQ=.15}if(dy>-12)s.up=false});
 const end=e=>{if(!IN.stick||IN.stick.id!==e.pointerId)return;IN.stick=null;IN.ax=0;rest()};zone.addEventListener('pointerup',end);zone.addEventListener('pointercancel',end);
 const B=(id,ic,label,fn)=>{const b=$(id);b.innerHTML=icon(ic)+`<span>${label}</span>`+(id=='bArt'?'<i id="artN">0</i>':'');b.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();AU.init();b.classList.add('on');if(G&&G.state==='PLAY')fn()});const off=()=>b.classList.remove('on');b.addEventListener('pointerup',off);b.addEventListener('pointercancel',off);b.addEventListener('pointerleave',off)};
 B('bSlash','katana','斩',()=>G.attack());B('bParry','sword-clash','弹刀',()=>G.deflect());B('bJump','jump-across','跳',()=>{IN.jumpQ=.15});B('bDash','running-ninja','闪',()=>{IN.dashQ=.15});B('bArt','scroll-unfurled','奥义',()=>G.art());
 const probe=document.createElement('div');probe.style.cssText='position:fixed;visibility:hidden;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)';document.body.appendChild(probe);
 const layout=()=>{const cs=getComputedStyle(probe);const sr=parseFloat(cs.paddingRight)||0,sb=parseFloat(cs.paddingBottom)||0;const W=innerWidth,H=innerHeight;const R=W-Math.max(12,sr)-8,Bt=H-Math.max(10,sb)-4;
  const put=(id,cx,cy)=>{const b=$(id),w=b.offsetWidth;b.style.left=(cx-w/2)+'px';b.style.top=(cy-w/2)+'px'};
  put('bSlash',R-48,Bt-50);put('bParry',R-142,Bt-36);put('bJump',R-40,Bt-148);put('bDash',R-120,Bt-118);put('bArt',R-210,Bt-90)};
 window.layoutCtl=()=>{layout();rest()};layout();window.addEventListener('resize',()=>setTimeout(layout,80));
 window.addEventListener('keydown',e=>{const k=e.key.toLowerCase();IN.keys[k]=1;if(!G||G.state!=='PLAY')return;AU.init();if(k==='j')G.attack();else if(k==='k')G.deflect();else if(k==='w'||k===' '||k==='arrowup')IN.jumpQ=.15;else if(k==='shift'||k==='l')IN.dashQ=.15;else if(k==='i')G.art();else if(k==='escape')G.pause()});
 window.addEventListener('keyup',e=>{IN.keys[e.key.toLowerCase()]=0})}

/* ============ 游戏 ============ */
const LH=300,GY=246;
let G=null;
class Game{
 constructor(){this.cv=$('cv');this.ctx=this.cv.getContext('2d');this.state='TITLE';this.time=0;this.best=store.get('best',0);this.resize();window.addEventListener('resize',()=>this.resize());this.wave=1;this.scene='meadow-day';this.reset(true);
  this.ambient=[];for(let i=0;i<70;i++)this.ambient.push({x:Math.random()*2000,y:Math.random()*LH,s:Math.random(),r:Math.random()*6});
  this.grass=[];for(let i=0;i<220;i++)this.grass.push({x:Math.random(),h:rand(4,16),w:rand(.6,1.6)})}
 resize(){const dpr=Math.min(2,devicePixelRatio||1);this.dpr=dpr;this.cw=innerWidth;this.ch=innerHeight;this.cv.width=Math.round(this.cw*dpr);this.cv.height=Math.round(this.ch*dpr);this.S=this.ch/LH;this.W=this.cw/this.S;this.vig=null;if(this.p)this.p.x=clamp(this.p.x,30,this.W-30)}
 reset(title){const W=this.W||800;this.score=0;this.parries=0;this.counters=0;this.combo=0;this.comboT=0;this.maxCombo=0;this.wave=1;this.waveKills=0;this.quota=3;this.level=1;this.xp=0;this.xpNext=80;this.skills=new Set();this.pc={PARRY:0,GALE:0,SHURA:0,LIGHTNING:0};this.awaken=null;
  this.p={x:title?W*.47:W*.3,y:GY,vx:0,vy:0,face:title?-1:1,hp:5,maxHp:5,post:0,maxPost:100,em:5,maxEm:5,inv:0,st:'IDLE',stT:0,stD:.2,defW:0,cstep:0,cT:0,jumps:0,ground:true,coyote:0,dashT:0,dashCd:0,fire:false,phantom:0,shield:false,shieldCd:0,hurtT:0,runD:0,pendHit:0,airAtk:false,parryStreak:0,art:0};
  this.en=[];this.corpses=[];this.proj=[];this.waves=[];this.orbs=[];this.bolts=[];this.parts=[];this.rings=[];this.texts=[];this.decals=[];this.slashes=[];this.after=[];this.stamps=[];this.blood=[];
  this.spawnT=.8;this.boss=null;this.bossDown=false;this.hitstop=0;this.slow=0;this.ts=1;this.shake=0;this.flash=0;this.flashC='#fff';this.zoom=1;this.zx=0;this.zy=0;this.cine=0;this.dangerV=0;this.sceneFor(1)}
 sceneFor(w){const d=WAVES[w-1]||WAVES[9];this.wd=d}

 /* ---------- 流程 ---------- */
 start(){this.reset(false);this.state='PLAY';['start','over','lvl','pause'].forEach(i=>$(i).classList.add('hide'));$('hud').classList.remove('hide');$('ctl').classList.remove('hide');window.layoutCtl&&layoutCtl();$('boss').classList.add('hide');this.banner('第一阵 · '+this.wd.name);AU.play('draw',.8);this.spawn('RONIN');this.hud()}
 end(win){if(this.state==='OVER')return;this.state='OVER';if(this.score>this.best){this.best=this.score;store.set('best',this.best)}
  setTimeout(()=>{$('hud').classList.add('hide');$('ctl').classList.add('hide');const o=$('over');o.classList.remove('hide');$('ovT').textContent=win?'斩神 · 剑圣陨落':'死';$('ovT').style.color=win?'#fbbf24':'#e11d48';$('ovT').style.textShadow=win?'0 0 24px #f59e0b':'0 0 24px #e11d48';$('ovS').textContent=win?'血月之下 再无敌手':'刀 折 魂 散';
   $('oScore').textContent=this.score;$('oParry').textContent=this.parries;$('oCounter').textContent=this.counters;$('oWave').textContent=this.wave+'/10';$('oBuild').textContent=this.awaken?'已觉醒：'+PATHS[this.awaken].ult:'参悟秘卷 '+this.skills.size+' 卷';
   $('buildIcons').innerHTML=[...this.skills].map(id=>{const s=SKILLS.find(x=>x.id==id);return s?`<span style="color:${PATHS[s.path].color}">${icon(s.icon)}</span>`:''}).join('')},win?900:1300)}
 pause(){if(this.state!=='PLAY')return;this.state='PAUSE';$('pause').classList.remove('hide');$('pauseBuild').textContent=this.awaken?'★ '+PATHS[this.awaken].ult:Object.entries(this.pc).filter(e=>e[1]).map(([k,v])=>PATHS[k].name+' '+v+'/4').join('  ')||'尚未参悟秘卷';$('pauseIcons').innerHTML=[...this.skills].map(id=>{const s=SKILLS.find(x=>x.id==id);return s?`<span style="color:${PATHS[s.path].color}">${icon(s.icon)}</span>`:''}).join('')}
 resume(){if(this.state==='PAUSE'){this.state='PLAY';$('pause').classList.add('hide')}}
 banner(t){this.stamps.push({t,x:this.W/2,y:LH*.36,life:1.8,max:1.8,size:34,c:'#f5d38a',banner:true})}

 /* ---------- 玩家动作 ---------- */
 nearest(maxD=1e9){let b=null,m=maxD;for(const e of this.en){const d=Math.abs(e.x-this.p.x);if(d<m){m=d;b=e}}return b}
 deflect(){const p=this.p;if(p.st==='EXECUTE')return;const n=this.nearest(260);if(n)p.face=n.x>=p.x?1:-1;
  for(const e of this.en){const d=Math.abs(e.x-p.x);if(e.atk==='THRUST'&&(e.st==='WINDUP'||e.st==='STRIKE')&&!e.parried&&d<e.range+60&&e.wT>=e.wD-.45){this.mikiri(e);return}}
  p.st='DEFLECT';p.stD=p.stT=.32;p.defW=.2+(this.skills.has('parry_1')?.06:0);let any=false;
  for(const e of this.en){const d=Math.abs(e.x-p.x);if(e.atk!=='SWEEP'&&d<e.range+40&&e.st==='WINDUP'&&e.wT>=e.wD-.22&&!e.parried){this.parry(e);any=true}}
  for(const pr of this.proj){if(!pr.ref&&Math.abs(pr.x-p.x)<80&&Math.abs(pr.y-(p.y-50))<60){pr.ref=true;pr.vx=-pr.vx*1.8;any=true;this.parryFx(pr.x,pr.y,'弾',1)}}
  if(!any)AU.play('swing3',.4,1.3)}
 parry(e){if(e.parried)return;e.parried=true;e.st='STUN';e.stT=.6;e.vx=-e.face*240;let pd=e.boss?30:55;if(this.skills.has('parry_1'))pd*=1.45;this.posture(e,pd);
  const cx=(this.p.x+e.x)/2,cy=GY-58;this.parryFx(cx,cy,e.broken?'崩':'弾',e.boss?1.3:1);
  if(this.skills.has('parry_2')){this.ring(this.p.x,GY-50,'#fbbf24',190,6);for(const o of this.en)if(o!==e&&Math.abs(o.x-this.p.x)<190)this.posture(o,35)}
  this.p.parryStreak++;if(this.skills.has('parry_3')&&this.p.parryStreak%3===0)this.wave_(this.p.face,'#fbbf24',1.5);
  if(this.awaken==='PARRY'){this.wave_(this.p.face,'#fbbf24',1.8);if(this.parries%4===0&&this.p.hp<this.p.maxHp)this.p.hp++}
  if(this.awaken==='LIGHTNING')this.bolt(e.x)}
 parryFx(x,y,kanji,big){this.parries++;this.addCombo();AU.chain++;AU.parry(AU.chain-1);const rec=this.skills.has('parry_4')?45:22;this.p.post=Math.max(0,this.p.post-rec);this.p.inv=Math.max(this.p.inv,.25);this.score+=(this.skills.has('parry_4')?300:150)+this.combo*20;
  this.hitstop=.09*big;this.slowmo(.3,.3);this.flash=.35;this.flashC='#fbbf24';this.shake=Math.max(this.shake,12*big);this.punch(x,y,1.07);vib([20,15,40]);
  this.ring(x,y,'#fbbf24',130*big,5);this.ring(x,y,'#fff',70*big,3);this.sparks(x,y,'#ffd36e',30,520);this.sparks(x,y,'#fff',12,700);this.star(x,y,'#fde68a',big);this.stamp(kanji,x,y-40,'#fbbf24',48*big);this.hud()}
 mikiri(e){const p=this.p;e.parried=true;e.st='STUN';e.stT=1;e.vx=-e.face*140;p.x=clamp(e.x-e.face*48,30,this.W-30);p.face=e.x>=p.x?1:-1;p.st='MIKIRI';p.stD=p.stT=.42;p.inv=.55;
  let pd=e.boss?55:90;if(this.skills.has('light_1'))pd*=1.7;if(this.skills.has('gale_3'))p.phantom=3.5;this.posture(e,pd);this.counters++;this.addCombo();this.score+=300;
  AU.counter();vib([40,20,60]);this.hitstop=.11;this.slowmo(.5,.25);this.flash=.5;this.flashC='#22d3ee';this.shake=20;const cx=(p.x+e.x)/2;this.punch(cx,GY-30,1.1);
  this.ring(cx,GY-24,'#22d3ee',160,6);this.sparks(cx,GY-24,'#a5f3fc',30,600);this.stamp('見切',cx,GY-110,'#22d3ee',52);
  for(let i=0;i<8;i++)this.parts.push({x:cx+rand(-30,30),y:GY-2,vx:rand(-60,60),vy:rand(-120,-20),l:.6,ml:.6,c:'rgba(180,170,150,.6)',s:rand(3,6),g:200,smoke:1});
  if(this.skills.has('light_1')||this.awaken==='LIGHTNING')this.bolt(e.x);this.hud()}
 jump(){const p=this.p;if(p.ground||p.coyote>0){p.vy=-660;p.ground=false;p.coyote=0;p.jumps=1;p.inv=Math.max(p.inv,.18);AU.play('swing4',.5,1.3);this.dust(p.x,8);if(this.awaken==='LIGHTNING'){const t=this.nearest();if(t)this.bolt(t.x)}return true}
  if(p.jumps===1){p.jumps=2;const t=this.en.find(e=>Math.abs(e.x-p.x)<110&&p.y<GY-10);
   if(t){p.x=t.x;p.y=GY-t.h-4;p.vy=-560;p.vx=-p.face*200;p.st='STOMP';p.stD=p.stT=.38;p.inv=.5;t.parried=true;if(t.st==='WINDUP'&&t.atk==='SWEEP')this.score+=200;t.st='STUN';t.stT=.9;
    let sp=t.boss?50:85;if(this.skills.has('light_1'))sp*=1.7;if(this.skills.has('gale_3'))p.phantom=3.5;this.posture(t,sp);this.counters++;this.addCombo();this.score+=280;
    AU.counter();this.hitstop=.09;this.shake=18;this.punch(t.x,GY-t.h,1.06);this.sparks(t.x,GY-t.h,'#fde68a',24,500);this.ring(t.x,GY-t.h,'#fbbf24',90,4);this.stamp('踏',t.x,GY-t.h-50,'#fbbf24',50);
    if(this.skills.has('light_1')||this.skills.has('light_2')||this.awaken==='LIGHTNING')this.bolt(t.x)}
   else{p.vy=-560;AU.play('swing4',.45,1.5);for(let i=0;i<10;i++){const a=i/10*Math.PI*2;this.parts.push({x:p.x,y:p.y-10,vx:Math.cos(a)*120,vy:Math.sin(a)*40,l:.35,ml:.35,c:'rgba(220,230,255,.6)',s:3,g:0})}
    if(this.skills.has('light_3')){this.ring(p.x,p.y-20,'#c084fc',130,4);this.zapArea(p.x,130,1.2)}}
   this.hud();return true}return false}
 dash(){const p=this.p;if(p.dashCd>0||p.st==='EXECUTE')return false;const dir=IN.ax?Math.sign(IN.ax):p.face;p.face=dir;p.dashT=this.skills.has('light_3')?.22:.17;p.dashCd=.5;p.inv=Math.max(p.inv,.25);AU.play('swing2',.6,.8);AU.hiss(.25,1200,300,.25);if(p.ground)this.dust(p.x,10);if(this.skills.has('light_3'))this.zapArea(p.x,90,.8);return true}
 attack(){const p=this.p;if(p.st==='EXECUTE'||p.st==='MIKIRI')return;const br=this.en.find(e=>e.broken&&Math.abs(e.x-p.x)<280);if(br){this.execute(br);return}
  if(p.st==='ATTACK'&&p.stT>p.stD*.45){p.atkBuf=.25;return}const t=this.nearest(240);if(t)p.face=t.x>=p.x?1:-1;else if(IN.ax)p.face=Math.sign(IN.ax);
  p.cstep=p.cstep%3+1;p.cT=.85;const spd=this.skills.has('gale_1')?.8:1;p.st='ATTACK';p.stD=p.stT=(p.cstep===3?.32:.24)*spd;p.vx+=p.face*(p.cstep===3?300:200);p.pendHit=.05*spd;p.airAtk=!p.ground;
  AU.swing(p.cstep-1);for(let i=0;i<3;i++)this.after.push({x:p.x-p.face*i*14,y:p.y,f:'_12',face:p.face,a:.35-i*.1,c:this.pathCol()});
  this.slashes.push({x:p.x,y:p.y,face:p.face,step:p.cstep,t:0,d:p.stD*1.1,col:p.fire?'#fb923c':this.pathCol(),big:p.cstep===3});
  if(this.awaken==='GALE')this.wave_(p.face,'#22d3ee',2);else if(this.skills.has('gale_2'))this.wave_(p.face,'#22d3ee',1)}
 doHit(){const p=this.p,reach=p.cstep===3?128:110;let any=false;for(const e of this.en.slice()){const dx=(e.x-p.x)*p.face;if(dx>=-30&&dx<=reach+e.w*.5&&Math.abs((p.y)-(GY))<160){any=true;this.hitEnemy(e)}}if(!any)this.shake=Math.max(this.shake,2)}
 hitEnemy(e){const p=this.p,third=p.cstep===3;const crit=(third&&this.skills.has('gale_1'))||p.phantom>0||Math.random()<.2;let dmg=third?1.5:1;if(crit)dmg*=third&&this.skills.has('gale_1')?2.2:1.8;if(this.skills.has('shura_3')&&p.hp<=2)dmg*=1.6;if(p.airAtk&&this.skills.has('shura_4'))dmg*=2;if(p.phantom>0)dmg*=1.5;
  if(e.st==='WINDUP'&&e.boss&&!e.broken&&Math.random()<.35&&e.atk==='NORMAL'){this.ring(e.x,GY-60,'#94a3b8',50,3);this.sparks(e.x-e.face*10,GY-60,'#fff',12,400);AU.block();this.posture(e,8);return}
  e.flash=.1;e.hp-=dmg;let pd=(e.boss?12:26)*(third?1.4:1);if(this.skills.has('shura_3')&&p.hp<=2)pd*=1.6;this.posture(e,pd);e.vx=p.face*(e.boss?80:200);if(!e.boss&&e.st!=='WINDUP'){e.st='HURT';e.stT=.22}
  if(p.fire)e.burn=3.5;this.addCombo();this.score+=Math.floor((80+this.combo*10)*(crit?1.5:1));
  AU.hit(crit||e.broken);this.hitstop=Math.max(this.hitstop,third?.075:.05);this.shake=Math.max(this.shake,third?11:7);if(third)this.punch(e.x,GY-50,1.035);
  const hx=e.x-p.face*8,hy=GY-e.h*.55;this.bloodFx(hx,hy,p.face,crit?1.2:.85);this.sparks(hx,hy,p.fire?'#fb923c':this.pathCol(),crit?16:9,450);this.num(e.x,GY-e.h-14,Math.round(dmg*10),crit);
  if(p.phantom>0)this.after.push({x:e.x-p.face*40,y:GY,f:'_25',face:p.face,a:.5,c:'#22d3ee'});
  if(e.hp<=0)this.kill(e,false);else if(e.broken)this.text(e.x,GY-e.h-40,'架势崩坏！按「斩」处决','#ef4444',1)}
 posture(e,v){e.post=Math.min(e.maxPost,e.post+v);if(e.post>=e.maxPost&&!e.broken){e.broken=true;e.st='BROKEN';e.stT=4.5;e.vx=0;AU.tone(70,.5,'sine',.8,30);AU.play('heavyclash',.7,.7);this.stamp('崩',e.x,GY-e.h-30,'#ef4444',40)}}
 art(){const p=this.p;if(p.em<=0){this.text(p.x,p.y-120,'灵符不足（处决可补充）','#94a3b8',.9);return}p.em--;p.face=IN.ax?Math.sign(IN.ax):(this.nearest()?Math.sign(this.nearest().x-p.x)||p.face:p.face);p.st='ATTACK';p.cstep=3;p.stD=p.stT=.34;p.pendHit=.06;p.art=.4;
  const col=this.awaken?PATHS[this.awaken].color:'#f43f5e';AU.play('draw',.9,1.2);AU.swing(2);this.shake=14;this.flash=.3;this.flashC=col;this.wave_(p.face,col,2.6,true);this.slashes.push({x:p.x,y:p.y,face:p.face,step:4,t:0,d:.4,col,big:true});this.stamp('奥義',p.x,p.y-130,col,36);
  if(this.skills.has('light_2')||this.awaken==='LIGHTNING'){const t=this.nearest();if(t)this.bolt(t.x)}if(this.awaken==='SHURA'||this.skills.has('shura_1'))this.fireRing(p.x+p.face*60);this.hud()}
 wave_(dir,col,pow,big){this.waves.push({x:this.p.x+dir*30,y:this.p.y-52,vx:dir*(big?760:880),dir,col,pow,life:big?.8:.6,hit:new Set(),big})}
 bolt(x){AU.thunder();this.shake=Math.max(this.shake,16);this.flash=Math.max(this.flash,.4);this.flashC='#e9d5ff';const pts=[];let cx=x+rand(-30,30);for(let y=-10;y<=GY;y+=22){cx+=rand(-18,18);pts.push([cx,y])}pts.push([x,GY]);this.bolts.push({x,pts,life:.35});this.ring(x,GY,'#c084fc',110,5);this.sparks(x,GY-6,'#e9d5ff',22,500);
  for(const e of this.en.slice())if(Math.abs(e.x-x)<85){e.hp-=2.2;this.posture(e,45);if(!e.broken){e.st='STUN';e.stT=.75}e.flash=.15;if(e.hp<=0)this.kill(e,false)}}
 zapArea(x,r,dmg){for(const e of this.en.slice())if(Math.abs(e.x-x)<r){e.hp-=dmg;this.posture(e,20);e.flash=.1;this.sparks(e.x,GY-40,'#c084fc',8,300);if(e.hp<=0)this.kill(e,false)}}
 fireRing(x){AU.boom();this.ring(x,GY-30,'#fb923c',150,8);for(let i=0;i<30;i++)this.parts.push({x:x+rand(-40,40),y:GY-rand(0,40),vx:rand(-200,200),vy:rand(-300,-50),l:rand(.4,.8),ml:.8,c:pick(['#fb923c','#f97316','#fde047','#ef4444']),s:rand(3,7),g:-80,add:1});for(const e of this.en.slice())if(Math.abs(e.x-x)<150){e.hp-=1.5;e.burn=3;this.posture(e,25);if(e.hp<=0)this.kill(e,false)}}
 execute(e){const p=this.p;const sx=p.x,dx=clamp(e.x+p.face*80*(e.x>=p.x?1:-1),40,this.W-40);const dir=e.x>=p.x?1:-1;for(let i=0;i<7;i++){const t=i/7;this.after.push({x:sx+(dx-sx)*t,y:GY,f:'_12',face:dir,a:.7*(1-t),c:'#e11d48'})}
  p.x=dx;p.y=GY;p.face=-dir;p.st='EXECUTE';p.stD=p.stT=.55;p.inv=.8;if(p.hp<p.maxHp)p.hp++;p.post=0;p.em=Math.min(p.maxEm,p.em+(this.skills.has('gale_4')?2:1));
  AU.exec();vib([50,30,90]);this.hitstop=.13;this.slowmo(.6,.2);this.flash=.65;this.flashC='#e11d48';this.shake=26;this.punch(e.x,GY-50,1.14);this.cine=.55;this.cineX=e.x;
  this.stamp(e.boss?'絶命斬':'斬',e.x,GY-150,'#e11d48',e.boss?64:78);for(let k=0;k<3;k++)this.bloodFx(e.x,GY-e.h*.6,dir,1.6,true);this.decal(e.x,2.2);
  if(this.awaken==='SHURA'){this.ring(e.x,GY-45,'#f43f5e',this.W*.7,10);AU.boom();for(const o of this.en.slice())if(o!==e){o.hp-=4;o.burn=4;if(o.hp<=0)this.kill(o,false)}}
  this.score+=e.boss?3000:550;this.kill(e,true);this.hud()}
 kill(e,exec){const i=this.en.indexOf(e);if(i<0)return;this.en.splice(i,1);this.waveKills++;AU.chain=0;this.corpses.push({x:e.x,face:e.face,v:e.v,sc:e.sc,t:0,exec,vx:-e.face*(exec?60:140)});
  this.soul(e.x,GY-50,e.boss?160:exec?48:32);if(!exec){this.bloodFx(e.x,GY-e.h*.5,-e.face,1.1);this.decal(e.x,1.2)}
  if(this.skills.has('shura_2')){this.ring(e.x,GY-45,'#fb923c',150,6);AU.boom();for(const o of this.en.slice())if(Math.abs(o.x-e.x)<150){o.hp-=1.8;this.posture(o,35);if(o.hp<=0)this.kill(o,false)}}
  if(e===this.boss){this.boss=null;this.bossDown=true;$('boss').classList.add('hide');if(this.wave>=10){this.slowmo(1.5,.2);setTimeout(()=>this.end(true),900);return}}
  this.hud()}
 checkWave(){if(this.boss||this.wave>=10&&this.bossDown)return;const bw=this.wave===5||this.wave===10;if(bw?this.bossDown:this.waveKills>=this.quota){this.wave++;this.waveKills=0;this.bossDown=false;this.quota=3+Math.floor(this.wave*.7);this.sceneFor(this.wave);this.banner(['','一','二','三','四','五','六','七','八','九','十'][this.wave]+'阵 · '+this.wd.name);AU.tone(98,1.2,'sine',.6,40);this.spawnT=1.6;this.hud()}}
 damage(dmg,type,from){const p=this.p;if(p.inv>0||p.dashT>0)return;
  if(p.shield){p.shield=false;p.shieldCd=6;p.inv=.8;const n=this.nearest();if(n)this.bolt(n.x);this.text(p.x,p.y-120,'雷神护体！','#c084fc',1.1);return}
  if(p.st==='DEFLECT'&&type!=='SWEEP'){AU.block();p.post+=30;p.vx=-p.face*220;this.shake=Math.max(this.shake,8);this.sparks(p.x+p.face*22,p.y-55,'#cbd5e1',10,350);this.text(p.x,p.y-115,'格挡（架势上升）','#94a3b8',.85);
   if(p.post>=p.maxPost){p.post=0;this.text(p.x,p.y-140,'架势崩坏！','#ef4444',1.2);p.st='IDLE';p.hurtT=.6}else{this.hud();return}}
  p.hp-=dmg;p.inv=1.1;p.hurtT=.32;p.vx=(from?Math.sign(p.x-from.x)||-p.face:-p.face)*300;p.vy=p.ground?-180:p.vy;p.st='IDLE';this.combo=0;AU.chain=0;AU.hurt();vib([70,40,90]);this.flash=.55;this.flashC='#dc2626';this.shake=20;this.bloodFx(p.x,p.y-60,from?Math.sign(p.x-from.x):-p.face,1);
  this.text(p.x,p.y-120,type==='SWEEP'?'下段！要跳起来':'受创',type==='SWEEP'?'#fbbf24':'#ef4444',1.1);this.hud();if(p.hp<=0){p.hp=0;this.p.dead=true;this.slowmo(1.2,.25);this.end(false)}}
 addCombo(){this.combo++;this.comboT=2.5;if(this.combo>this.maxCombo)this.maxCombo=this.combo}
 pathCol(){return this.awaken?PATHS[this.awaken].color:'#e9f5ff'}

 /* ---------- 经验与升级 ---------- */
 soul(x,y,xp){const n=Math.min(8,Math.max(3,Math.floor(xp/12)));for(let i=0;i<n;i++){const a=-Math.PI/2+rand(-.9,.9),s=rand(140,340);this.orbs.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,xp:xp/n,age:0})}}
 gain(x){this.xp+=x;if(this.xp>=this.xpNext&&this.state==='PLAY'){this.xp-=this.xpNext;this.level++;this.xpNext=Math.floor(this.xpNext*1.27);this.levelUp()}this.hud()}
 levelUp(){let pool=SKILLS.filter(s=>!this.skills.has(s.id));if(this.awaken)pool.sort(()=>Math.random()-.5);const ch=pool.sort(()=>Math.random()-.5).slice(0,3);while(ch.length<3)ch.push(EXTRA[ch.length%2]);
  this.state='LVL';const box=$('cards');box.innerHTML='';
  ch.forEach(s=>{const P=s.path?PATHS[s.path]:{color:'#94e2b8',name:'补给',ult:''};const tier=s.path?this.pc[s.path]:0;const will=s.path&&tier+1===4&&!this.awaken;const c=document.createElement('button');c.className='card';c.style.setProperty('--c',P.color);
   c.innerHTML=`<div class="top"><div class="big">${icon(s.icon)}</div><div><h3 class="serif">${s.name}</h3><div class="path">${s.path?icon(P.icon,'font-size:13px'):''}${P.name}${s.path?' '+(tier+1)+'/4':''}</div>${s.path?`<div class="pips">${[0,1,2,3].map(i=>`<i class="${i<=tier?'on':''}"></i>`).join('')}</div>`:''}</div></div><p>${s.desc}</p>${will?`<div class="ult">★ 选择即觉醒【${P.ult}】：${P.desc}</div>`:s.path?`<div style="font-size:10px;color:#888">终极奥义：${P.ult}</div>`:''}`;
   c.onclick=()=>this.pickSkill(s);box.appendChild(c)});$('lvl').classList.remove('hide');AU.awaken()}
 pickSkill(s){const p=this.p;if(s.id==='heal')p.hp=p.maxHp;else if(s.id==='emb')p.em=p.maxEm;else{this.skills.add(s.id);this.pc[s.path]++;
  if(s.id==='parry_3')p.maxPost+=40;if(s.id==='gale_4'){p.maxEm+=3;p.em=p.maxEm}if(s.id==='shura_1')p.fire=true;if(s.id==='shura_3'){p.maxHp++;p.hp++}if(s.id==='light_4')p.shield=true;
  if(this.pc[s.path]>=4&&!this.awaken){this.awaken=s.path;const c=PATHS[s.path].color;AU.awaken();this.flash=.8;this.flashC=c;this.shake=24;this.ring(p.x,p.y-50,c,this.W*.6,10);this.ring(p.x,p.y-50,'#fff',200,4);this.stamp('覚醒',this.W/2,LH*.4,c,70);this.text(this.W/2,LH*.55,PATHS[s.path].ult,c,1.6)}}
  $('lvl').classList.add('hide');this.state='PLAY';AU.parry(3);this.hud()}

 /* ---------- 敌人 ---------- */
 spawn(type){const side=Math.random()<.68?1:-1;const x=side>0?this.W+50:-50;
    if(!type){const r=Math.random(),w=this.wave;type=w>=4&&r<.22?'ONI':w>=3&&r<.48?'SPEAR':w>=2&&r<.72?'SHINOBI':'RONIN'}
  const k=1+(this.wave-1)*.12;
  const C={RONIN:{name:'浪人',hp:3*k,post:85,sp:150,range:78,wd:.62,h:100,v:'ronin',sc:1,set:'sword',xp:32},SHINOBI:{name:'乱波',hp:2.5*k,post:65,sp:220,range:72,wd:.5,h:96,v:'shinobi',sc:.95,set:'sword',xp:32},SPEAR:{name:'枪足轻',hp:3.5*k,post:95,sp:140,range:112,wd:.68,h:100,v:'spear',sc:1,set:'spear',xp:36},ONI:{name:'赤鬼武者',hp:6*k,post:135,sp:105,range:100,wd:.78,h:128,v:'oni',sc:1.28,set:'sword',xp:48},
   BOSS:this.wave>=10?{name:'剑圣·白鬓',hp:36,post:300,sp:150,range:120,wd:.62,h:150,v:'saint',sc:1.5,set:'sword',xp:160}:{name:'赤备将·焰鬼',hp:24,post:210,sp:135,range:118,wd:.66,h:150,v:'general',sc:1.5,set:'spear',xp:160}};
  const c=C[type];const e={type,x,face:-side,vx:0,hp:Math.ceil(c.hp),maxHp:Math.ceil(c.hp),post:0,maxPost:c.post,sp:c.sp,range:c.range,wD:c.wd,wT:0,h:c.h,w:50*c.sc,v:c.v,sc:c.sc,set:c.set,name:c.name,st:'APPROACH',stT:0,atk:'NORMAL',parried:false,broken:false,flash:0,burn:0,shuri:1.5,boss:type==='BOSS',anim:Math.random()*10,xp:c.xp,y:GY};
  this.en.push(e);if(e.boss){this.boss=e;$('bossName').textContent=c.name;$('boss').classList.remove('hide');this.stamp(c.name.split('·')[1]||c.name,this.W/2,LH*.42,'#e11d48',58);AU.danger();this.shake=14}}
 updEnemies(dt){const p=this.p;for(const e of this.en.slice()){e.flash-=dt;e.anim+=dt;
  if(e.burn>0){e.burn-=dt;e.hp-=.65*dt;if(Math.random()<dt*20)this.parts.push({x:e.x+rand(-15,15),y:GY-rand(20,e.h),vx:rand(-20,20),vy:rand(-90,-40),l:.5,ml:.5,c:pick(['#fb923c','#f97316','#fde047']),s:rand(2,5),g:-60,add:1});if(e.hp<=0){this.kill(e,false);continue}}
  else if(!e.broken&&e.post>0&&e.st!=='STUN')e.post=Math.max(0,e.post-dt*5*Math.max(.15,e.hp/e.maxHp));
  e.x+=e.vx*dt;e.vx*=Math.pow(.02,dt);
  for(const o of this.en)if(o!==e){const d=e.x-o.x,m=(e.w+o.w)*.38;if(Math.abs(d)<m){e.x+=Math.sign(d||1)*(m-Math.abs(d))*.5}}
  const dx=p.x-e.x,dist=Math.abs(dx);
  if(e.st==='APPROACH'){e.face=dx>=0?1:-1;if(e.type==='SHINOBI'&&dist>170&&dist<460){e.shuri-=dt;if(e.shuri<=0){e.shuri=2.4;e.throwT=.25;this.proj.push({x:e.x+e.face*20,y:GY-60,vx:e.face*430,rot:0,ref:false});AU.play('swing3',.5,1.6)}}
   if(dist>e.range){e.x+=e.face*e.sp*dt*(e.throwT>0?0:1)}else{e.st='WINDUP';e.wT=0;e.parried=false;const r=Math.random();
    e.atk=e.type==='SPEAR'?(r<.62?'THRUST':'NORMAL'):e.type==='ONI'?(r<.5?'SWEEP':'NORMAL'):e.boss?(r<.32?'THRUST':r<.6?'SWEEP':'NORMAL'):(r<.2?'SWEEP':'NORMAL');
    if(e.boss&&this.wave>=10)e.wD=rand(.45,.8);if(e.atk!=='NORMAL'){AU.danger();this.dangerV=.6}}
   if(e.throwT>0)e.throwT-=dt}
  else if(e.st==='WINDUP'){e.wT+=dt;if(e.wT>=e.wD){e.st='STRIKE';e.stT=.22;e.vx=e.face*(e.atk==='THRUST'?320:120);AU.play(e.set==='spear'?'swing4':'swing1',.55,rand(.85,1));
    if(!e.parried&&Math.abs(p.x-e.x)<=e.range+26){if(e.atk==='SWEEP'){if(p.y>=GY-24)this.damage(1,'SWEEP',e)}else if(p.defW>0){e.atk==='THRUST'?this.mikiri(e):this.parry(e)}else this.damage(1,e.atk,e)}}}
  else if(e.st==='STRIKE'||e.st==='STUN'||e.st==='HURT'){e.stT-=dt;if(e.stT<=0){e.st='APPROACH';e.atk='NORMAL'}}
  else if(e.st==='BROKEN'){e.stT-=dt;if(e.stT<=0){e.broken=false;e.post=e.maxPost*.6;e.st='APPROACH'}}}}

 /* ---------- 特效工具 ---------- */
 slowmo(d,s){this.slow=Math.max(this.slow,d);this.ts=Math.min(this.ts,s)}
 punch(x,y,z){this.zoom=Math.max(this.zoom,z);this.zx=x;this.zy=y}
 ring(x,y,c,r,w){this.rings.push({x,y,c,r:6,mr:r,l:1,w:w||4})}
 sparks(x,y,c,n,sp){for(let i=0;i<n;i++){const a=Math.random()*Math.PI*2,s=rand(sp*.3,sp);this.parts.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s-100,l:rand(.25,.55),ml:.55,c,line:1,g:900,add:1})}}
 star(x,y,c,big){this.parts.push({x,y,vx:0,vy:0,l:.25,ml:.25,c,star:1,s:70*big,add:1})}
 dust(x,n){for(let i=0;i<n;i++)this.parts.push({x:x+rand(-14,14),y:GY-2,vx:rand(-90,90),vy:rand(-60,-10),l:.5,ml:.5,c:'rgba(160,150,140,.45)',s:rand(3,7),g:60,smoke:1})}
 bloodFx(x,y,dir,k,big){this.blood.push({x,y,dir,t:0,set:big?['b17','b18','b19','b20']:['b11','b12','b13','b14','b15'],sc:k*(big?.9:.55)});for(let i=0;i<Math.round(14*k);i++){const a=(dir>0?0:Math.PI)+rand(-.9,.9);const s=rand(120,420)*k;this.parts.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s-rand(80,200),l:rand(.4,.9),ml:.9,c:pick(['#7f0a14','#b3122e','#e11d48','#5a0510']),s:rand(2,4.5)*k,g:1100,blood:1})}}
 decal(x,k){this.decals.push({x,w:rand(30,60)*k,h:rand(4,8)*k,l:8,a:rand(.5,.8)});if(this.decals.length>30)this.decals.shift()}
 num(x,y,v,crit){this.texts.push({x:x+rand(-10,10),y,vy:-90,t:(crit?'会心 ':'')+v,c:crit?'#fde047':'#fff',s:crit?1.3:.95,l:.8,num:1})}
 text(x,y,t,c,s){this.texts.push({x,y,vy:-50,t,c,s,l:1})}
 stamp(t,x,y,c,size){this.stamps.push({t,x,y,c,size,life:.9,max:.9})}

 /* ---------- 更新 ---------- */
 update(rdt){const dt0=Math.min(rdt,.05);this.time+=dt0;
  this.flash=Math.max(0,this.flash-dt0*2.6);this.shake=Math.max(0,this.shake-dt0*60);this.zoom=lerp(this.zoom,1,Math.min(1,dt0*6));this.cine=Math.max(0,this.cine-dt0);this.dangerV=Math.max(0,this.dangerV-dt0);
  for(const a of this.ambient){a.x-=(this.wd.wx==='rain'?220:this.wd.wx==='snow'?25:40)*dt0*(.5+a.s);a.y+=(this.wd.wx==='rain'?700:this.wd.wx==='embers'?-30:35)*dt0*(.5+a.s);if(a.y>LH+10){a.y=-10;a.x=Math.random()*(this.W+200)}if(a.y<-10){a.y=LH+10;a.x=Math.random()*(this.W+200)}if(a.x<-20)a.x=this.W+20}
  this.stamps.forEach(s=>s.life-=dt0);this.stamps=this.stamps.filter(s=>s.life>0);
  if(this.state==='TITLE'){this.p.anim=(this.p.anim||0)+dt0;return}
  if(this.state!=='PLAY'&&this.state!=='OVER')return;
  if(this.hitstop>0){this.hitstop-=dt0;return}
  if(this.slow>0){this.slow-=dt0;if(this.slow<=0)this.ts=1}const dt=dt0*this.ts;
  this.particles(dt);if(this.state==='OVER'){this.corpseUpd(dt);return}
  const p=this.p;p.inv-=dt0;p.defW-=dt0;p.phantom-=dt;p.dashCd-=dt;p.hurtT-=dt;p.art-=dt;IN.jumpQ-=dt0;IN.dashQ-=dt0;this.comboT-=dt;if(this.comboT<=0)this.combo=0;
  if(p.cT>0){p.cT-=dt;if(p.cT<=0)p.cstep=0}
  if(this.skills.has('light_4')&&!p.shield){p.shieldCd-=dt;if(p.shieldCd<=0)p.shield=true}
  if(p.post>0)p.post=Math.max(0,p.post-dt*(6+10*p.hp/p.maxHp));
  if(p.stT>0){p.stT-=dt;if(p.stT<=0)p.st='IDLE'}
  if(p.pendHit>0){p.pendHit-=dt;if(p.pendHit<=0)this.doHit()}
  if(p.atkBuf>0){p.atkBuf-=dt;if(!(p.st==='ATTACK'&&p.stT>p.stD*.45)){p.atkBuf=0;this.attack()}}
  // 输入
  let ax=IN.ax;if(IN.keys['a']||IN.keys['arrowleft'])ax=-1;if(IN.keys['d']||IN.keys['arrowright'])ax=1;
  if(IN.jumpQ>0&&p.st!=='EXECUTE'&&p.st!=='MIKIRI'){if(this.jump())IN.jumpQ=0}
  if(IN.dashQ>0){if(this.dash())IN.dashQ=0}
  const busy=p.st==='EXECUTE'||p.st==='MIKIRI';
  if(p.dashT>0){p.dashT-=dt;p.vx=p.face*(this.skills.has('light_3')?720:620);if(Math.random()<.7)this.after.push({x:p.x,y:p.y,f:'_12',face:p.face,a:.45,c:this.pathCol()})}
  else if(!busy){let tgt=ax*270;if(p.st==='ATTACK'||p.st==='DEFLECT')tgt*=.25;if(p.hurtT>0)tgt=p.vx;const acc=p.ground?2800:1700;p.vx+=clamp(tgt-p.vx,-acc*dt,acc*dt);if(ax&&p.st!=='ATTACK'&&p.st!=='DEFLECT'&&p.hurtT<=0)p.face=Math.sign(ax)}
  else p.vx*=Math.pow(.01,dt);
  if(!p.ground||p.vy<0){p.vy+=1750*dt;if(p.st==='ATTACK'&&p.vy>0)p.vy*=.9;p.y+=p.vy*dt;if(p.y>=GY){p.y=GY;p.vy=0;p.ground=true;p.jumps=0;this.dust(p.x,6);AU.tone(90,.1,'sine',.3,50);if(this.skills.has('shura_4')&&(p.st==='STOMP'||p.airAtk)){this.fireRing(p.x);p.airAtk=false}}}
  else p.coyote=.1;if(!p.ground)p.coyote-=dt;
  p.x+=p.vx*dt;p.x=clamp(p.x,26,this.W-26);if(p.ground&&Math.abs(p.vx)>20){p.runD+=Math.abs(p.vx)*dt;if(Math.floor(p.runD/60)!==Math.floor((p.runD-Math.abs(p.vx)*dt)/60))AU.tone(rand(70,90),.05,'sine',.15,40)}
  for(const a of this.after)a.a-=dt0*2.4;this.after=this.after.filter(a=>a.a>0);
  // 灵魂球
  for(const o of this.orbs.slice()){o.age+=dt;if(o.age<.3){o.vy+=500*dt;o.x+=o.vx*dt;o.y+=o.vy*dt}else{const dx=p.x-o.x,dy=p.y-55-o.y,d=Math.hypot(dx,dy)||1;const sp=500+o.age*600;o.x+=dx/d*sp*dt;o.y+=dy/d*sp*dt;if(d<24){this.orbs.splice(this.orbs.indexOf(o),1);AU.tone(rand(900,1300),.06,'sine',.06);this.gain(o.xp)}}}
  // 刷怪
  this.checkWave();this.spawnT-=dt;const bw=this.wave===5||this.wave===10;if(this.spawnT<=0){if(bw){if(!this.boss&&!this.bossDown){this.spawn('BOSS');this.spawnT=1.4}}else if(this.en.length<Math.min(2+Math.floor(this.wave/3),4)&&(this.waveKills+this.en.length)<this.quota){this.spawn();this.spawnT=1.4}}
  this.updEnemies(dt);
  // 飞镖
  for(const pr of this.proj.slice()){pr.x+=pr.vx*dt;pr.rot+=dt*24;if(!pr.ref&&Math.abs(pr.x-p.x)<26&&Math.abs(pr.y-(p.y-55))<40){if(p.defW>0){pr.ref=true;pr.vx=-pr.vx*1.8;this.parryFx(pr.x,pr.y,'弾',1)}else{this.proj.splice(this.proj.indexOf(pr),1);this.damage(1,'NORMAL',{x:pr.x-pr.vx});continue}}
   else if(pr.ref){const e=this.en.find(e=>Math.abs(pr.x-e.x)<30);if(e){this.proj.splice(this.proj.indexOf(pr),1);AU.hit(true);this.text(e.x,GY-e.h-30,'反弹击杀！','#fbbf24',1.1);if(e.boss){e.hp-=3;this.posture(e,65)}else this.kill(e,true);continue}}
   if(pr.x<-60||pr.x>this.W+60)this.proj.splice(this.proj.indexOf(pr),1)}
  // 剑气
  for(const w of this.waves.slice()){w.x+=w.vx*dt;w.life-=dt;for(const e of this.en.slice())if(!w.hit.has(e)&&Math.abs(e.x-w.x)<44){w.hit.add(e);e.hp-=w.pow;this.posture(e,24*w.pow);e.flash=.1;this.sparks(e.x,GY-50,w.col,10,380);this.bloodFx(e.x,GY-50,w.dir,.6);AU.hit(false);if(e.hp<=0)this.kill(e,false)}if(w.life<=0)this.waves.splice(this.waves.indexOf(w),1)}
  this.corpseUpd(dt);this.hudTick()}
 corpseUpd(dt){for(const c of this.corpses){c.t+=dt;c.x+=c.vx*dt;c.vx*=Math.pow(.05,dt)}this.corpses=this.corpses.filter(c=>c.t<2.6)}
 particles(dt){for(const q of this.parts){q.vy+=(q.g||0)*dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.l-=dt;if(q.blood&&q.y>GY+4&&q.vy>0){q.l=0;if(Math.random()<.3)this.decals.push({x:q.x,w:rand(4,10),h:rand(1.5,3),l:6,a:.6})}if(q.smoke){q.vx*=.96;q.s+=dt*8}}this.parts=this.parts.filter(q=>q.l>0);if(this.parts.length>600)this.parts.splice(0,this.parts.length-600);
  for(const r of this.rings){r.l-=dt*3;r.r+=(r.mr-r.r)*Math.min(1,dt*10)}this.rings=this.rings.filter(r=>r.l>0);
  for(const t of this.texts){t.y+=t.vy*dt;t.vy*=.96;t.l-=dt}this.texts=this.texts.filter(t=>t.l>0);
  for(const b of this.bolts)b.life-=dt;this.bolts=this.bolts.filter(b=>b.life>0);
  for(const b of this.blood)b.t+=dt;this.blood=this.blood.filter(b=>b.t<b.set.length*.05);
  for(const s of this.slashes)s.t+=dt;this.slashes=this.slashes.filter(s=>s.t<s.d);
  for(const d of this.decals)d.l-=dt;this.decals=this.decals.filter(d=>d.l>0)}

 /* ---------- 渲染 ---------- */
 render(){const c=this.ctx,S=this.S,W=this.W;c.setTransform(this.dpr*S,0,0,this.dpr*S,0,0);
  let ox=0,oy=0;if(this.shake>0){ox=rand(-1,1)*this.shake*.5;oy=rand(-1,1)*this.shake*.5}
  this.drawBG(c);c.save();
  if(this.zoom>1.001){c.translate(this.zx,this.zy);c.scale(this.zoom,this.zoom);c.translate(-this.zx,-this.zy)}c.translate(ox,oy);
  this.drawGround(c);
  // 尸体
  for(const k of this.corpses){const fr=k.t<.12?'_31':k.t<.3?'_38':k.t<.5?'_32':'_33';drawFrame(c,fr,k.v,k.x,GY,k.face,k.sc,k.t>1.8?Math.max(0,1-(k.t-1.8)/.8):1)}
  // 残影
  c.globalCompositeOperation='lighter';for(const a of this.after)drawFrame(c,a.f,a.c,a.x,a.y,a.face,1,a.a*.6);c.globalCompositeOperation='source-over';
  for(const e of this.en)this.drawEnemy(c,e);
  this.drawPlayer(c);
  this.drawFX(c);c.restore();
  this.drawFront(c);this.drawOverlay(c)}
 drawBG(c){const W=this.W,t=this.time,wd=this.wd;const sky=c.createLinearGradient(0,0,0,GY);const pal={'meadow-day':['#07030a','#2a0710','#3d0c14'],'forest-dusk':['#05040c','#160c22','#24112a'],'snow-mountains':['#04060c','#0d1424','#1a2236']}[wd.sc];sky.addColorStop(0,pal[0]);sky.addColorStop(.6,pal[1]);sky.addColorStop(1,pal[2]);c.fillStyle=sky;c.fillRect(0,0,W,LH);
  // 星
  c.fillStyle='rgba(255,255,255,.5)';for(let i=0;i<40;i++){const x=(i*137.5)%W,y=(i*71.3)%(GY*.6);if((i+Math.floor(t*2))%7)c.fillRect(x,y,1,1)}
  // 月
  if(wd.moon!=='none'&&F.moon){const red=wd.moon==='red'||this.wave>=10;const mx=W*.74,my=LH*.24,mr=LH*.17;const g=c.createRadialGradient(mx,my,mr*.6,mx,my,mr*2.6);g.addColorStop(0,red?'rgba(225,40,50,.35)':'rgba(200,210,255,.18)');g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(mx-mr*3,my-mr*3,mr*6,mr*6);
   const mc=frameCv('moon',red?'redmoon':'palemoon');c.drawImage(mc,mx-mr,my-mr,mr*2,mr*2);
   c.fillStyle=red?'rgba(40,0,6,.5)':'rgba(10,12,24,.45)';for(let i=0;i<3;i++){const cy=my+mr*(-.4+i*.45)+Math.sin(t*.2+i)*4;c.beginPath();c.ellipse(mx+Math.sin(t*.1+i*2)*mr*.6,cy,mr*1.4,mr*.09,0,0,7);c.fill()}}
  const par=(this.p.x-W/2)/W;const sp=[.04,.09,.16,.26];
  for(let k=0;k<4;k++){const im=IMG[wd.sc+'-'+(k+2)];if(!im)continue;const h=GY+60,w=h*16/9,y=GY+60-h+ (k==0?-20:0);let x0=-par*sp[k]*W*2-((t*(k==0?2:0))%w);x0=((x0%w)-w)%w;for(let x=x0;x<W;x+=w)c.drawImage(im,x,y,w+1,h);
   if(k==1)this.drawDeco(c,par);
   const fg=c.createLinearGradient(0,GY-150+k*20,0,GY+20);fg.addColorStop(0,'rgba(0,0,0,0)');fg.addColorStop(1,wd.moon==='red'?'rgba(60,8,14,.28)':'rgba(30,34,56,.25)');c.fillStyle=fg;c.fillRect(0,GY-150+k*20,W,170)}
  // 雾带
  for(let i=0;i<2;i++){const y=GY-30-i*50,x=((t*(10+i*6))%(W+400))-200;const g=c.createRadialGradient(x,y,10,x,y,260);g.addColorStop(0,'rgba(180,170,200,.08)');g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(x-260,y-80,520,160)}}
 drawDeco(c,par){const W=this.W,d=this.wd.deco,col='rgba(8,6,12,.9)',t=this.time;c.save();c.translate(-par*W*.18,0);c.fillStyle=col;c.strokeStyle=col;
  for(const k of d){if(k==='torii'){const x=W*.28,b=GY+5,h=150;c.fillRect(x-58,b-h,10,h);c.fillRect(x+48,b-h,10,h);c.beginPath();c.moveTo(x-90,b-h-8);c.quadraticCurveTo(x,b-h+2,x+90,b-h-8);c.lineTo(x+86,b-h+6);c.quadraticCurveTo(x,b-h+14,x-86,b-h+6);c.fill();c.fillRect(x-70,b-h+28,140,8);c.fillStyle='rgba(120,16,24,.35)';c.fillRect(x-58,b-h+36,10,h-36);c.fillRect(x+48,b-h+36,10,h-36);c.fillStyle=col}
   if(k==='pagoda'){const x=W*.82,b=GY+5;for(let i=0;i<5;i++){const w=90-i*14,y=b-40-i*36;c.fillRect(x-w*.32,y,w*.64,36);c.beginPath();c.moveTo(x-w*.75,y+4);c.quadraticCurveTo(x,y-8,x+w*.75,y+4);c.lineTo(x+w*.45,y-6);c.lineTo(x-w*.45,y-6);c.fill()}c.fillRect(x-2,b-260,4,50)}
   if(k==='castle'){const x=W*.62,b=GY+5;c.beginPath();c.moveTo(x-150,b);c.lineTo(x-120,b-60);c.lineTo(x+120,b-60);c.lineTo(x+150,b);c.fill();const tiers=[[110,40],[90,36],[70,34],[50,32]];let y=b-60;tiers.forEach(([w,h])=>{c.fillRect(x-w*.7,y-h,w*1.4,h);c.beginPath();c.moveTo(x-w,y-h+6);c.quadraticCurveTo(x,y-h-16,x+w,y-h+6);c.lineTo(x+w*.7,y-h-6);c.lineTo(x-w*.7,y-h-6);c.fill();y-=h+6});
    if(d.includes('fire')){for(let i=0;i<4;i++){c.fillStyle=`rgba(255,${80+i*30},30,${.06+.03*Math.sin(t*6+i)})`;c.beginPath();c.ellipse(x+Math.sin(t*2+i)*20,b-120-i*20,160-i*30,100-i*16,0,0,7);c.fill()}c.fillStyle=col}
    c.fillStyle='rgba(255,180,80,.55)';for(let i=0;i<6;i++)c.fillRect(x-60+i*24,b-90,4,6);c.fillStyle=col}
   if(k==='gate'){const x=W*.3,b=GY+5;c.fillRect(x-80,b-110,20,110);c.fillRect(x+60,b-110,20,110);c.beginPath();c.moveTo(x-110,b-110);c.lineTo(x+110,b-110);c.lineTo(x+80,b-140);c.lineTo(x-80,b-140);c.fill()}
   if(k==='lantern'){for(const x of[W*.2,W*.55,W*.86]){const b=GY+5;c.fillRect(x-4,b-60,8,60);c.fillRect(x-14,b-82,28,22);c.beginPath();c.moveTo(x-20,b-82);c.lineTo(x,b-96);c.lineTo(x+20,b-82);c.fill();const fl=.5+.15*Math.sin(t*9+x);c.fillStyle=`rgba(255,170,60,${fl})`;c.fillRect(x-8,b-78,16,12);const g=c.createRadialGradient(x,b-72,2,x,b-72,50);g.addColorStop(0,`rgba(255,150,50,${fl*.35})`);g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(x-50,b-122,100,100);c.fillStyle=col}}
   if(k==='grave'){for(const [x,s] of [[W*.15,1],[W*.45,.8],[W*.7,1.1],[W*.9,.7]]){const b=GY+5;c.fillRect(x-8*s,b-40*s,16*s,40*s);c.beginPath();c.moveTo(x-12*s,b-40*s);c.lineTo(x,b-50*s);c.lineTo(x+12*s,b-40*s);c.fill()}}
   if(k==='fire'&&!d.includes('castle')){for(let i=0;i<5;i++){const x=W*(.1+i*.2);c.fillStyle=`rgba(255,90,20,${.05+.03*Math.sin(t*5+i)})`;c.beginPath();c.ellipse(x,GY,120,60+Math.sin(t*3+i)*10,0,0,7);c.fill()}c.fillStyle=col}}
  c.restore()}
 drawGround(c){const W=this.W,t=this.time;const g=c.createLinearGradient(0,GY,0,LH);g.addColorStop(0,'#0b080e');g.addColorStop(1,'#020103');c.fillStyle=g;c.fillRect(-60,GY,W+120,LH-GY+40);
  c.strokeStyle=this.wd.moon==='red'?'rgba(225,29,72,.45)':'rgba(170,190,230,.3)';c.lineWidth=1.2;c.beginPath();c.moveTo(-60,GY+.5);c.lineTo(W+60,GY+.5);c.stroke();
  for(const d of this.decals){c.fillStyle=`rgba(110,6,16,${Math.min(d.a,d.l/2)})`;c.beginPath();c.ellipse(d.x,GY+3,d.w,d.h,0,0,7);c.fill()}
  c.fillStyle='#0b080e';const reeds=this.wd.deco.includes('reeds');for(const gr of this.grass){const x=gr.x*W,sw=Math.sin(t*1.8+gr.x*20)*(reeds?6:2);c.beginPath();c.moveTo(x-gr.w,GY+1);c.quadraticCurveTo(x+sw*.5,GY-gr.h*.5,x+sw,GY-gr.h*(reeds?2.2:1));c.lineTo(x+gr.w,GY+1);c.fill();if(reeds&&gr.h>11){c.fillStyle='rgba(225,220,205,.55)';c.beginPath();c.ellipse(x+sw,GY-gr.h*2.2,2,6,sw*.05,0,7);c.fill();c.fillStyle='#0b080e'}}}
 drawPlayer(c){const p=this.p,t=this.time;if(this.state==='OVER'&&p.dead){drawFrame(c,'_33','base',p.x,GY,p.face,1);return}
  let fr='_1',rot=0;const prog=p.stD?1-p.stT/p.stD:1;
  if(p.st==='EXECUTE')fr=prog<.4?'_22':'_26';else if(p.st==='MIKIRI')fr='_37';else if(p.st==='STOMP')fr='_21';
  else if(p.st==='ATTACK'){const seq=p.cstep===1?['_24','_25','_26']:p.cstep===2?['_11','_12','_12']:['_19','_20','_21','_22'];fr=seq[Math.min(seq.length-1,Math.floor(prog*seq.length))]}
  else if(p.st==='DEFLECT')fr='_8';else if(p.hurtT>0)fr='_31';else if(p.dashT>0)fr='_12';else if(!p.ground){fr=p.jumps>=2?'_21':'_30';if(p.jumps>=2)rot=(t*14)%(Math.PI*2)*p.face}
  else if(Math.abs(p.vx)>30){const run=['_15','_16','_17','_18'];fr=run[Math.floor(p.runD/34)%4]}else fr=Math.floor(t*1.4)%2?'_1':'_0';
  const blink=p.inv>0&&p.st!=='EXECUTE'&&p.dashT<=0&&Math.floor(t*25)%2===0;
  // 影子
  const hh=Math.max(0,GY-p.y);c.fillStyle='rgba(0,0,0,.55)';c.beginPath();c.ellipse(p.x,GY+2,26*Math.max(.4,1-hh/250),5,0,0,7);c.fill();
  if(this.awaken){const col=PATHS[this.awaken].color;c.save();c.globalCompositeOperation='lighter';const g=c.createRadialGradient(p.x,p.y-50,5,p.x,p.y-50,70);g.addColorStop(0,col+'55');g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(p.x-70,p.y-120,140,140);c.strokeStyle=col;c.globalAlpha=.6;c.lineWidth=1.5;c.setLineDash([6,5]);c.beginPath();c.ellipse(p.x,GY,36,8,0,t*2,t*2+6);c.stroke();c.setLineDash([]);c.restore()}
  if(p.fire&&Math.random()<.5)this.parts.push({x:p.x+p.face*rand(10,40),y:p.y-rand(40,70),vx:rand(-20,20),vy:rand(-80,-30),l:.35,ml:.35,c:pick(['#fb923c','#fde047']),s:rand(2,4),g:-40,add:1});
  if(this.state==='TITLE'){c.save();c.globalCompositeOperation='lighter';const g=c.createRadialGradient(p.x,GY-60,5,p.x,GY-60,120);g.addColorStop(0,'rgba(225,29,72,.25)');g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(p.x-120,GY-180,240,200);c.restore()}
  const sq=p.ground&&p.st==='IDLE'&&Math.abs(p.vx)<30?1+Math.sin(t*4)*.012:1;
  c.save();if(blink)c.globalAlpha=.45;c.translate(p.x,p.y);c.scale(1,sq);drawFrame(c,fr,'base',0,0,p.face,1,null,rot);c.restore();
  if(p.defW>0){c.save();c.globalCompositeOperation='lighter';c.strokeStyle='#fbbf24';c.lineWidth=4;c.globalAlpha=Math.min(1,p.defW*6);c.beginPath();c.arc(p.x+p.face*16,p.y-56,40,p.face>0?-1.2:Math.PI-1.2+0,(p.face>0?1.2:Math.PI+1.2));c.stroke();c.restore()}
  if(p.shield){c.save();c.globalCompositeOperation='lighter';c.globalAlpha=.35+.1*Math.sin(t*6);const f=F['_39'];c.drawImage(frameCv('_39','#9b6bff'),p.x-55,p.y-110,110,110);c.restore()}}
 drawEnemy(c,e){const t=this.time;let fr,rot=0;const sp=e.set==='spear';
  if(e.st==='BROKEN')fr='_8';else if(e.st==='STUN'||e.st==='HURT')fr='_31';
  else if(e.st==='WINDUP'){fr=sp?'_27':e.atk==='SWEEP'?'_8':e.atk==='THRUST'?'_37':'_24'}
  else if(e.st==='STRIKE'){fr=sp?(e.atk==='SWEEP'?'_2':'_28'):e.atk==='SWEEP'?'_20':e.atk==='THRUST'?'_12':(e.stT>.11?'_25':'_26')}
  else if(e.throwT>0)fr='_14';else{const run=sp?['_3','_4','_5','_6']:['_15','_16','_17','_18'];fr=Math.abs(this.p.x-e.x)>e.range?run[Math.floor(e.anim*9)%4]:(sp?'_27':'_1')}
  c.fillStyle='rgba(0,0,0,.55)';c.beginPath();c.ellipse(e.x,GY+2,24*e.sc,5,0,0,7);c.fill();
  if(e.boss){c.save();c.globalCompositeOperation='lighter';const col=e.v==='saint'?'rgba(120,200,255,':'rgba(255,40,40,';const g=c.createRadialGradient(e.x,GY-70,5,e.x,GY-70,110);g.addColorStop(0,col+'.25)');g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(e.x-110,GY-180,220,200);c.restore();if(Math.random()<.4)this.parts.push({x:e.x+rand(-30,30),y:GY-rand(0,140),vx:rand(-10,10),vy:rand(-60,-20),l:.6,ml:.6,c:e.v==='saint'?'#bfe8ff':'#ff4a3a',s:rand(1.5,3),g:0,add:1})}
  if(e.st==='WINDUP'){const k=e.wT/e.wD;c.save();c.globalCompositeOperation='lighter';c.globalAlpha=.25+k*.5;drawFrame(c,fr,e.atk==='NORMAL'?'#ff3040':'#ff0000',e.x,GY,e.face,e.sc*1.04);c.restore()}
  drawFrame(c,fr,e.flash>0?'flash':e.v,e.x,GY,e.face,e.sc);
  if(e.burn>0){c.save();c.globalCompositeOperation='lighter';c.globalAlpha=.25;drawFrame(c,fr,'#ff7020',e.x,GY,e.face,e.sc);c.restore()}
  // 头顶条
  if(!e.boss){const bw=46,y=GY-e.h-20;c.fillStyle='rgba(10,8,14,.85)';c.fillRect(e.x-bw/2-1,y-1,bw+2,9);c.fillStyle='#e11d48';c.fillRect(e.x-bw/2,y,bw*Math.max(0,e.hp/e.maxHp),3);const r=e.post/e.maxPost;c.fillStyle=r>=1?'#ef4444':r>.7?'#fb923c':'#fbbf24';c.fillRect(e.x-bw*r/2,y+4,bw*r,3)}
  if(e.broken){const s=1+Math.sin(t*20)*.12,y=GY-e.h*.62;c.save();c.translate(e.x,y);c.scale(s,s);c.globalCompositeOperation='lighter';const g=c.createRadialGradient(0,0,4,0,0,40);g.addColorStop(0,'rgba(255,40,60,.9)');g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(-40,-40,80,80);c.globalCompositeOperation='source-over';c.fillStyle='#b3122e';c.beginPath();c.arc(0,0,15,0,7);c.fill();c.strokeStyle='#fbbf24';c.lineWidth=1.5;c.stroke();c.fillStyle='#fff';c.font='900 13px SBSerif,serif';c.textAlign='center';c.textBaseline='middle';c.fillText('斬',0,1);c.restore()}
  if(e.st==='WINDUP'&&e.atk!=='NORMAL'){const s=1+Math.sin(t*30)*.1,y=GY-e.h-48;c.save();c.translate(e.x,y);c.scale(s,s);c.font='900 34px SBSerif,serif';c.textAlign='center';c.lineWidth=5;c.strokeStyle='#1a0003';c.strokeText('危',0,0);c.fillStyle='#ff2a2a';c.fillText('危',0,0);c.font='900 10px SBSerif,serif';c.fillStyle=e.atk==='SWEEP'?'#fbbf24':'#67e8f9';c.strokeText(e.atk==='SWEEP'?'下段 · 跳起':'突刺 · 弹刀见切',0,15);c.fillText(e.atk==='SWEEP'?'下段 · 跳起':'突刺 · 弹刀见切',0,15);c.restore();
   if(e.atk==='SWEEP'){c.strokeStyle='rgba(251,191,36,.7)';c.lineWidth=3;c.setLineDash([8,6]);c.beginPath();c.moveTo(e.x,GY-6);c.lineTo(e.x+e.face*(e.range+30),GY-6);c.stroke();c.setLineDash([])}}
  if(e.st==='WINDUP'&&e.atk!=='SWEEP'){const k=e.wT/e.wD,ready=e.wT>=e.wD-.22;if(ready){c.save();c.globalCompositeOperation='lighter';const x=e.x+e.face*30*e.sc,y=GY-80*e.sc,s=22+Math.sin(t*40)*4;c.strokeStyle='#fde68a';c.lineWidth=3;c.beginPath();c.moveTo(x-s,y);c.lineTo(x+s,y);c.moveTo(x,y-s);c.lineTo(x,y+s);c.stroke();c.restore()}}}
 drawFX(c){const t=this.time;
  // 斩击弧光
  c.save();c.globalCompositeOperation='lighter';for(const s of this.slashes){const k=s.t/s.d,p=this.p;const cx=p.x+s.face*14,cy=p.y-54;const R=s.step===4?120:s.big?96:82;const a0=s.step===1?-1.6:s.step===2?1.2:s.step===3?-2.2:-1.8,sw=s.step===2?-2.6:2.9;const aS=a0,aE=a0+sw*Math.min(1,k*1.8);
   c.save();c.translate(cx,cy);c.scale(s.face,1);const alpha=1-k;const g=c.createRadialGradient(0,0,R*.4,0,0,R);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(.7,s.col);g.addColorStop(1,'#ffffff');c.fillStyle=g;c.globalAlpha=alpha;c.beginPath();c.arc(0,0,R,aS,aE,sw<0);c.arc(0,0,R*.62,aE,aS,sw>0);c.closePath();c.fill();c.strokeStyle='#fff';c.lineWidth=2;c.globalAlpha=alpha*.9;c.beginPath();c.arc(0,0,R,aS,aE,sw<0);c.stroke();c.restore()}
  for(const w of this.waves){c.save();c.translate(w.x,w.y);c.scale(w.dir,1);const R=w.big?70:36+w.pow*8;c.globalAlpha=Math.min(1,w.life*3);const g=c.createLinearGradient(-R,0,R*.4,0);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,w.col);c.strokeStyle=g;c.lineWidth=w.big?14:8+w.pow*2;c.beginPath();c.arc(-R*.3,0,R,-1.1,1.1);c.stroke();c.strokeStyle='#fff';c.lineWidth=2;c.stroke();c.restore()}
  for(const b of this.bolts){c.globalAlpha=Math.min(1,b.life*3);c.strokeStyle='#c084fc';c.lineWidth=12;c.beginPath();b.pts.forEach(([x,y],i)=>c[i?'lineTo':'moveTo'](x+rand(-3,3),y));c.stroke();c.strokeStyle='#fff';c.lineWidth=3;c.stroke()}
  c.globalAlpha=1;for(const r of this.rings){c.strokeStyle=r.c;c.globalAlpha=Math.max(0,r.l);c.lineWidth=r.w*r.l;c.beginPath();c.arc(r.x,r.y,r.r,0,7);c.stroke()}c.globalAlpha=1;
  for(const o of this.orbs){const g=c.createRadialGradient(o.x,o.y,0,o.x,o.y,12);g.addColorStop(0,'#ecfeff');g.addColorStop(.3,'#2dd4bf');g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(o.x-12,o.y-12,24,24)}
  for(const q of this.parts){if(!q.add)continue;const a=Math.max(0,q.l/q.ml);c.globalAlpha=a;if(q.star){const s=q.s*(1-a*.3);c.fillStyle=q.c;c.beginPath();for(let i=0;i<8;i++){const ang=i*Math.PI/4,r=i%2?s*.12:s;c.lineTo(q.x+Math.cos(ang)*r,q.y+Math.sin(ang)*r)}c.fill()}
   else if(q.line){c.strokeStyle=q.c;c.lineWidth=2;c.beginPath();c.moveTo(q.x,q.y);c.lineTo(q.x-q.vx*.03,q.y-q.vy*.03);c.stroke()}else{c.fillStyle=q.c;c.beginPath();c.arc(q.x,q.y,q.s*a+.5,0,7);c.fill()}}
  c.restore();c.globalAlpha=1;
  for(const q of this.parts){if(q.add)continue;c.globalAlpha=Math.max(0,q.l/q.ml)*(q.smoke?.6:1);c.fillStyle=q.c;c.beginPath();c.arc(q.x,q.y,q.s,0,7);c.fill()}c.globalAlpha=1;
  for(const b of this.blood){const fi=Math.min(b.set.length-1,Math.floor(b.t/.05));drawFrame(c,b.set[fi],'base',b.x+b.dir*20,b.y+F[b.set[fi]][3]*.5*b.sc*SPR,-b.dir,b.sc/SPR*.5)}
  for(const pr of this.proj){c.save();c.translate(pr.x,pr.y);c.rotate(pr.rot);const f=F['_42'];const cv=frameCv('_42',pr.ref?'#fbbf24':'base');c.drawImage(cv,-13,-13,26,26);c.restore()}
  c.textAlign='center';for(const tx of this.texts){c.globalAlpha=Math.min(1,tx.l*2);c.font=`900 ${Math.round(15*tx.s)}px SBSerif,serif`;c.lineWidth=4;c.strokeStyle='rgba(0,0,0,.85)';c.strokeText(tx.t,tx.x,tx.y);c.fillStyle=tx.c;c.fillText(tx.t,tx.x,tx.y)}c.globalAlpha=1}
 drawFront(c){const W=this.W,t=this.time,wd=this.wd;
  // 天气
  for(const a of this.ambient){const x=a.x%(W+40),y=a.y;if(wd.wx==='rain'){c.strokeStyle=`rgba(170,190,230,${.15+a.s*.25})`;c.lineWidth=1;c.beginPath();c.moveTo(x,y);c.lineTo(x-6,y+16);c.stroke()}
   else if(wd.wx==='snow'){c.fillStyle=`rgba(230,235,255,${.4+a.s*.4})`;c.beginPath();c.arc(x+Math.sin(t+a.r)*10,y,1+a.s*1.8,0,7);c.fill()}
   else if(wd.wx==='embers'){c.fillStyle=`rgba(255,${110+a.s*90},40,${.4+.4*Math.sin(t*4+a.r)})`;c.fillRect(x,y,1.5+a.s*1.5,1.5+a.s*1.5)}
   else{c.save();c.translate(x+Math.sin(t+a.r)*20,y);c.rotate(t*2+a.r);c.fillStyle=wd.wx==='leaves'?`rgba(120,140,90,${.5+a.s*.3})`:`rgba(255,160,180,${.45+a.s*.35})`;c.beginPath();c.ellipse(0,0,3+a.s*2,1.5+a.s,0,0,7);c.fill();c.restore()}}
  // 前景竹林
  if(F.bamboo&&(wd.deco.includes('bamboo')||wd.wx==='leaves'||wd.deco.includes('lantern'))){const f=F.bamboo,cv=frameCv('bamboo','base');const h=LH*1.05,w=h*f[2]/f[3];c.globalAlpha=.95;c.drawImage(cv,-w*.35+Math.sin(t*.7)*3,LH-h+20,w,h);c.save();c.scale(-1,1);c.drawImage(cv,-W-w*.4+Math.sin(t*.6)*3,LH-h+30,w*.9,h*.95);c.restore();c.globalAlpha=1}
  else if(F.bamboo){const f=F.bamboo,cv=frameCv('bamboo','base');const h=LH*.8,w=h*f[2]/f[3];c.globalAlpha=.9;c.drawImage(cv,-w*.55,LH-h+40,w,h);c.globalAlpha=1}}
 drawOverlay(c){const W=this.W,t=this.time;
  if(this.cine>0){const k=this.cine/.55;c.fillStyle=`rgba(0,0,0,${.55*Math.sin(k*Math.PI)})`;c.fillRect(0,0,W,LH);c.save();c.globalCompositeOperation='lighter';c.strokeStyle='#ff2040';c.lineWidth=3+10*(1-k);c.globalAlpha=k;c.beginPath();c.moveTo(-20,LH*.75);c.lineTo(W+20,LH*.25);c.stroke();c.strokeStyle='#fff';c.lineWidth=1.5;c.stroke();c.restore()}
  // 印章大字
  for(const s of this.stamps){const k=s.life/s.max,a=s.banner?Math.min(1,s.life*2,(s.max-s.life)*4):Math.min(1,s.life*3);const sc=s.banner?1:1+Math.max(0,(k-.75))*2.4;c.save();c.translate(s.x,s.y);c.scale(sc,sc);c.globalAlpha=a;c.font=`900 ${s.size}px SBSerif,serif`;c.textAlign='center';c.textBaseline='middle';
   if(s.banner){const g=c.createLinearGradient(-W/2,0,W/2,0);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(.5,'rgba(0,0,0,.7)');g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(-W/2,-s.size*.85,W,s.size*1.7);c.fillStyle='rgba(225,29,72,.8)';c.fillRect(-W*.3,-s.size*.85,W*.6,1.5);c.fillRect(-W*.3,s.size*.85-1.5,W*.6,1.5);c.lineWidth=3;c.strokeStyle='#000';c.strokeText(s.t,0,0);c.fillStyle=s.c;c.fillText(s.t,0,0);c.restore();continue}
   c.lineWidth=s.size*.14;c.strokeStyle='rgba(10,0,2,.9)';c.strokeText(s.t,0,0);c.fillStyle=s.c;c.fillText(s.t,0,0);c.restore()}
  if(this.flash>0){c.globalAlpha=Math.min(.75,this.flash);c.fillStyle=this.flashC;c.globalCompositeOperation='lighter';c.fillRect(0,0,W,LH);c.globalCompositeOperation='source-over';c.globalAlpha=1}
  if(!this.vig||this.vigW!==W){this.vigW=W;const v=document.createElement('canvas');v.width=256;v.height=128;const x=v.getContext('2d');const g=x.createRadialGradient(128,64,30,128,64,150);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,.85)');x.fillStyle=g;x.fillRect(0,0,256,128);this.vig=v}
  c.drawImage(this.vig,0,0,W,LH);
  const low=this.state==='PLAY'&&this.p.hp<=2;if(low||this.dangerV>0){const a=low?.25+.18*Math.sin(t*6):this.dangerV*.5;const g=c.createRadialGradient(W/2,LH/2,LH*.3,W/2,LH/2,W*.7);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,`rgba(200,0,20,${a})`);c.fillStyle=g;c.fillRect(0,0,W,LH)}
}

 /* ---------- HUD ---------- */
 hud(){const p=this.p;$('title').textContent=(this.awaken?PATHS[this.awaken].ult:'影武者')+' Lv.'+this.level;let h='';for(let i=0;i<p.maxHp;i++)h+=`<i class="${i<p.hp?'on':''}"></i>`;$('hp').innerHTML=h;
  $('em').innerHTML=icon('tied-scroll','font-size:13px')+' '+p.em;$('artN').textContent=p.em;$('bArt').classList.toggle('dis',p.em<=0);
  $('build').innerHTML=this.awaken?`<span style="color:${PATHS[this.awaken].color}">★ ${PATHS[this.awaken].ult}</span>`:Object.entries(this.pc).filter(e=>e[1]).map(([k,v])=>`<span style="color:${PATHS[k].color}">${icon(PATHS[k].icon,'font-size:12px')}${v}</span>`).join(' ');
  $('wave').textContent='第 '+this.wave+' / 10 阵 · '+this.wd.name;$('sParry').textContent=this.parries;$('sCounter').textContent=this.counters;$('sScore').textContent=this.score;$('xp').firstChild.style.width=Math.min(100,this.xp/this.xpNext*100)+'%'}
 hudTick(){const p=this.p;const r=p.post/p.maxPost;$('ppost').firstChild.style.width=Math.min(100,r*100)+'%';$('ppost').classList.toggle('hot',r>.7);$('sScore').textContent=this.score;
  const cb=$('combo');if(this.combo>=3){cb.style.opacity=1;$('comboN').textContent=this.combo}else cb.style.opacity=0;
  const ex=this.en.some(e=>e.broken&&Math.abs(e.x-p.x)<280);const bs=$('bSlash');if(ex!==bs._ex){bs._ex=ex;bs.classList.toggle('exec',ex);bs.innerHTML=icon(ex?'bloody-sword':'katana')+`<span>${ex?'处决':'斩'}</span>`}
  if(this.boss){const b=this.boss;$('bhp').firstChild.style.width=Math.max(0,b.hp/b.maxHp*100)+'%';$('bpost').firstChild.style.width=Math.min(100,b.post/b.maxPost*100)+'%';$('bpost').classList.toggle('hot',b.post/b.maxPost>.7)}}
}
function vib(p){try{navigator.vibrate&&navigator.vibrate(p)}catch(e){}}

/* ============ 启动 ============ */
async function boot(){IMG.atlas=await loadImg(ASSETS.atlas);for(const k in ASSETS.bg)IMG[k]=await loadImg(ASSETS.bg[k]);
 try{await document.fonts.load('900 20px SBSerif')}catch(e){}
 G=new Game();window.G=G;bindControls();
 $('guide').innerHTML=`<h3 class="serif">战法要诀</h3>
 <div class="row">${icon('sword-clash','color:#fde68a')}<span><b>弹刀</b>：敌人刀光闪烁瞬间按下，打铁削架势</span></div>
 <div class="row">${icon('jump-across','color:#cffafe')}<span><b>下段「危」</b>：跳起，空中再跳可<b>踏头</b></span></div>
 <div class="row">${icon('shield-reflect','color:#67e8f9')}<span><b>突刺「危」</b>：按弹刀触发<b>见切</b></span></div>
 <div class="row">${icon('bloody-sword','color:#fca5a5')}<span>架势崩坏后按「斩」<b>处决</b>，回血补灵符</span></div>
 <div class="row">${icon('running-ninja','color:#d1fae5')}<span>左手拖动移动，「闪」可无敌冲刺</span></div>
 <div class="paths">${Object.values(PATHS).map(P=>`<div style="border-color:${P.color}66;color:${P.color}">${icon(P.icon)}<span>${P.name}<br><small style="color:#bbb">${P.ult}</small></span></div>`).join('')}</div>`;
 $('best').textContent=G.best;$('start').classList.remove('hide');$('loading').classList.add('hide');
 $('go').onclick=()=>{AU.init();G.start()};$('again').onclick=()=>{AU.init();G.start()};
 const toTitle=()=>{G.state='TITLE';G.reset(true);['over','pause','lvl'].forEach(i=>$(i).classList.add('hide'));$('hud').classList.add('hide');$('ctl').classList.add('hide');$('best').textContent=G.best;$('start').classList.remove('hide')};
 $('toTitle').onclick=toTitle;$('quit').onclick=toTitle;$('pauseB').onclick=()=>G.pause();$('resume').onclick=()=>G.resume();
 $('instB').onclick=()=>$('inst').classList.remove('hide');$('credB').onclick=()=>$('cred').classList.remove('hide');
 const sb=$('sndB');const sv=()=>sb.textContent=AU.on?'🔊 声音：开':'🔇 声音：关';sv();sb.onclick=()=>{AU.on=!AU.on;store.set('snd',AU.on);sv();AU.init()};
 document.addEventListener('visibilitychange',()=>{if(document.hidden)G.pause()});
 document.addEventListener('gesturestart',e=>e.preventDefault());
 let last=performance.now();const loop=now=>{const dt=(now-last)/1000;last=now;try{G.update(dt);G.render()}catch(err){console.error(err)}requestAnimationFrame(loop)};requestAnimationFrame(loop);
 if('serviceWorker' in navigator&&location.protocol.startsWith('http'))navigator.serviceWorker.register('sw.js').catch(()=>{})}
boot();
