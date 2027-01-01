const $=id=>document.getElementById(id);
const clamp=(v,a,b)=>v<a?a:v>b?b:v,rand=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.floor(Math.random()*a.length)],lerp=(a,b,t)=>a+(b-a)*t;
// v80 浮字在屏上的框（世界坐标，含 HUD 避让的偏移），与 render.js 画字的位置一致；v81 也含提示被夹回屏内的横移（kx），屏外敌人的「被格开！」不再被当成在屏外
const tBox=o=>{const k=(o.s||1)*(1+(o.pop||0)),fs=15*k,hw=numW(o.t,k)/2,x=o.x+(o.kx||0)+(o.ox||0),y=o.y+(o.oy||0);return {o,x0:x-hw,x1:x+hw,y0:y-fs*.85,y1:y+fs*.3}};
// v80 浮字宽度估算：汉字 15px、数字/字母约 9px（×字号），用于浮字/伤害数字互相避让
const numW=(t,s)=>{let w=0;for(const ch of String(t))w+=ch.charCodeAt(0)>255?15:ch===' '?5:9;return w*s};
const store={get(k,d){try{const v=localStorage.getItem('sb2_'+k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem('sb2_'+k,JSON.stringify(v))}catch(e){}}};
const icon=(n,s)=>`<svg class="ic" viewBox="0 0 512 512"${s?` style="${s}"`:''}>${ASSETS.icons[n]||''}</svg>`;
const F=ASSETS.frames;const IMG={};
const loadImg=src=>new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.onerror=()=>r(null);i.src=src});
const wpick=o=>{let t=0;for(const k in o)t+=o[k];let r=Math.random()*t;for(const k in o){r-=o[k];if(r<=0)return k}return Object.keys(o)[0]};
VARS.villager={body:[150,120,90],band:[90,140,200]};
const SAVE0={soul:0,ch:1,stars:{},diff:0,cleared:{},weapons:{katana:0},weapon:'katana',tools:{shuriken:1},toolsEq:['shuriken'],charms:{},charmEq:[],perm:{},ach:{},stats:{parry:0,mikiri:0,stomp:0,exec:0,kills:0,maxCombo:0,awaken:0,awakenAll:0,awakenSet:[]},codex:{},endless:0,rush:0,daily:{},set:{snd:1,vib:1,fx:1,nums:1,btn:1},seen:{},sm:{}};
let SV=Object.assign(JSON.parse(JSON.stringify(SAVE0)),store.get('save',{}));for(const k of['stats','set','perm'])SV[k]=Object.assign({},SAVE0[k],SV[k]||{});
const saveSV=()=>store.set('save',SV);
if(!SV.sm||typeof SV.sm!=='object')SV.sm={};
/* ============ 流派修为：用哪条刀道打，哪条刀道就涨修为；四境各有一份常驻好处（下一局起生效） ============ */
const SMR=[{n:'入门',x:0},{n:'小成',x:120},{n:'大成',x:400},{n:'宗师',x:1000}];
function smXP(k){return Math.max(0,+((SV.sm||{})[k])||0)}
function smRank(k){const v=smXP(k);let r=0;for(let i=0;i<SMR.length;i++)if(v>=SMR[i].x)r=i;return r}
function smFirst(k){return SKILLS.find(s=>s.path===k)}
function smGift(k,r){if(r===1)return'灵符上限 +1';if(r===2){const f=smFirst(k);return'开局自带「'+(f?f.name:'首卷')+'」'}if(r===3)return'集齐三卷即觉醒';return''}
/* ============ 精灵着色 ============ */
const vcache={};
function frameCv(name,variant){const key=name+'|'+variant;let c=vcache[key];if(c)return c;const f=F[name];c=document.createElement('canvas');c.width=f[2];c.height=f[3];const x=c.getContext('2d');x.drawImage(IMG.atlas,f[0],f[1],f[2],f[3],0,0,f[2],f[3]);
 /* v38: 变体名以 ~ 结尾 = 去刀（村民/僧人/铁匠等平民 NPC 不再人人持刀）：刀身是帧里最大的一块亮色连通区，整块抹掉，手中只剩刀柄，再由 npcProp 画扫帚/锡杖/手杖/锤 */
 if(variant.endsWith('~')){variant=variant.slice(0,-1);stripBlade(x,c.width,c.height)}
 if(variant!=='base'){const d=x.getImageData(0,0,c.width,c.height),p=d.data;let tint=null,v=VARS[variant];if(variant[0]=='#'){tint=[parseInt(variant.slice(1,3),16),parseInt(variant.slice(3,5),16),parseInt(variant.slice(5,7),16)]}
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
function stripBlade(x,W,H){const d=x.getImageData(0,0,W,H),p=d.data,br=new Uint8Array(W*H),lab=new Int32Array(W*H);
 for(let i=0,j=0;i<p.length;i+=4,j++){if(!p[i+3])continue;const r=p[i],g=p[i+1],b=p[i+2];if(Math.max(r,g,b)>=75&&!(r>110&&r-g>55&&r-b>55))br[j]=1}
 let best=0,bestN=0,id=0;const st=[];for(let s=0;s<br.length;s++){if(!br[s]||lab[s])continue;id++;let n=0;lab[s]=id;st.push(s);while(st.length){const q=st.pop();n++;const qx=q%W,qy=(q/W)|0;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const nx=qx+dx,ny=qy+dy;if(nx<0||ny<0||nx>=W||ny>=H)continue;const k=ny*W+nx;if(br[k]&&!lab[k]){lab[k]=id;st.push(k)}}}if(n>bestN){bestN=n;best=id}}
 if(bestN<300)return;for(let j=0;j<lab.length;j++)if(lab[j]===best)p[j*4+3]=0;x.putImageData(d,0,0)}
const SPR=.5;const RIMO=[[-1.3,.3,.36],[1.3,0,.3],[0,-1.3,.3]];
function drawFrame(ctx,name,variant,x,y,face,sc,alpha,rot){const f=F[name];if(!f)return;const c=frameCv(name,variant);ctx.save();ctx.translate(x,y);if(rot)ctx.rotate(rot);ctx.scale(face*sc*SPR,sc*SPR);if(alpha!=null)ctx.globalAlpha=alpha;ctx.drawImage(c,-f[4],-f[3]);ctx.restore()}
function vib(p){if(!SV.set.vib)return;try{navigator.vibrate&&navigator.vibrate(p)}catch(e){}}

/* ============ 声音（真实刀剑采样 · CC0 Medieval Weapon Impacts）============ */
const AU={ctx:null,get on(){return!!SV.set.snd},buf:{},grp:{},master:null,bgmT:null,step:0,chain:0,last:{},
 ALIAS:{block:'guard',heavyclash:'heavy',swing1:'swing',swing2:'swing',swing3:'swing',swing4:'swing',parry1:'clash',parry2:'clash',parry3:'clash',parry4:'clash'},
 init(){if(!this.ctx){const A=window.AudioContext||window.webkitAudioContext;if(!A)return;const C=this.ctx=new A();
   // 主总线：轻度高频衰减 + 柔和压缩，避免刺耳
   this.master=C.createGain();this.master.gain.value=.85;const hs=C.createBiquadFilter();hs.type='highshelf';hs.frequency.value=6500;hs.gain.value=-5;const lp=C.createBiquadFilter();lp.type='lowpass';lp.frequency.value=11000;lp.Q.value=.5;
   const comp=C.createDynamicsCompressor();comp.threshold.value=-18;comp.knee.value=12;comp.ratio.value=4;comp.attack.value=.004;comp.release.value=.2;this.master.connect(hs);hs.connect(lp);lp.connect(comp);comp.connect(C.destination);this.setVol(1);
   // 混响发送（短厅堂，让弹刀有余韵）
   const len=Math.floor(C.sampleRate*1.3),ir=C.createBuffer(2,len,C.sampleRate);for(let ch=0;ch<2;ch++){const d=ir.getChannelData(ch);for(let i=0;i<len;i++){const t=i/len;d[i]=(Math.random()*2-1)*Math.pow(1-t,3.2)*(i<C.sampleRate*.012?i/(C.sampleRate*.012):1)}}
   this.verb=C.createConvolver();this.verb.buffer=ir;const vg=C.createGain();vg.gain.value=.55;const vlp=C.createBiquadFilter();vlp.type='lowpass';vlp.frequency.value=4200;this.verb.connect(vlp);vlp.connect(vg);vg.connect(this.master);
   const nl=C.sampleRate;this.noise=C.createBuffer(1,nl,C.sampleRate);const d=this.noise.getChannelData(0);for(let i=0;i<nl;i++)d[i]=Math.random()*2-1;
   for(const k in ASSETS.snd){const base=k.replace(/\d+$/,'');(this.grp[base]=this.grp[base]||[]).push(k);const bin=atob(ASSETS.snd[k]);const u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);try{C.decodeAudioData(u.buffer,buf=>this.buf[k]=buf,()=>{})}catch(e){}}}
  if(this.ctx.state==='suspended')this.ctx.resume();if(!this.bgmT)this.bgm();if(!this.ambT)this.ambT=setInterval(()=>{try{this.ambTick()}catch(e){}},250)},
 // v76 音量三档（轻/中/响）+ 关声音时总线立刻静音（暂停快捷设置与设置面板共用）
 setVol(now){if(!this.master)return;const v=this.on?[.3,.55,.85][SV.set.vol??2]||.85:0,g=this.master.gain;if(now){g.value=v;return}try{g.cancelScheduledValues(this.ctx.currentTime);g.setTargetAtTime(v,this.ctx.currentTime,.04)}catch(e){g.value=v}},
 pickK(k){if(this.buf[k])return k;const g=this.grp[this.ALIAS[k]||k];if(!g||!g.length)return null;let c=g[Math.floor(Math.random()*g.length)];if(g.length>1&&c===this.last[k])c=g[(g.indexOf(c)+1)%g.length];this.last[k]=c;return c},
 play(k,vol=1,rate=1,delay=0,wet=0){if(!this.on||!this.ctx)return;const kk=this.pickK(k);if(!kk||!this.buf[kk])return;const C=this.ctx,s=C.createBufferSource();s.buffer=this.buf[kk];s.playbackRate.value=rate;const g=C.createGain();g.gain.value=vol;s.connect(g);g.connect(this.master);if(wet){const w=C.createGain();w.gain.value=wet;g.connect(w);w.connect(this.verb)}s.start(C.currentTime+delay)},
 tone(f,d,type='sine',v=.3,f2,delay=0){if(!this.on||!this.ctx)return;const t=this.ctx.currentTime+delay,o=this.ctx.createOscillator(),g=this.ctx.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0008,t+d);o.connect(g);g.connect(this.master);o.start(t);o.stop(t+d+.02)},
 hiss(d,f1,f2,v=.3,type='bandpass'){if(!this.on||!this.ctx)return;const t=this.ctx.currentTime,s=this.ctx.createBufferSource();s.buffer=this.noise;const fl=this.ctx.createBiquadFilter();fl.type=type;fl.frequency.setValueAtTime(Math.min(f1,5000),t);fl.frequency.exponentialRampToValueAtTime(Math.min(f2,5000),t+d);fl.Q.value=1.2;const g=this.ctx.createGain();g.gain.setValueAtTime(v*.6,t);g.gain.exponentialRampToValueAtTime(.001,t+d);s.connect(fl);fl.connect(g);g.connect(this.master);s.start(t);s.stop(t+d+.05)},
 thump(f=70,v=.5,d=.22){this.tone(f,d,'sine',v,Math.max(28,f*.45))},
 // 弹刀 = 真实刀身相击（打铁）+ 低频身体感 + 余韵
 parry(chain){const r=1+Math.min(chain,6)*.025+rand(-.03,.03);this.play('clash',1,r,0,.5);this.thump(95,.35,.18);if(chain>=3)this.play('clash',.35,r*1.06,.05,.6)},
 swing(step){this.play('swing',.55,rand(.95,1.08)+step*.03)},
 hit(crit){this.play('flesh',.75,rand(.92,1.08));this.play('thud',.55,rand(.85,1));this.thump(75,.35,.16);if(crit)this.play('heavy',.28,1.25,0,.25)},
 block(){this.play('guard',.8,rand(.94,1.06),0,.2)},
 danger(){this.thump(62,.5,.45);this.play('swing',.25,.55)},
 counter(){this.play('heavy',.95,.95,0,.45);this.play('clash',.5,.9,.02,.4);this.thump(58,.6,.3)},
 exec(){this.play('draw',.9,1);this.play('flesh',1,.85,.06);this.play('thud',.8,.8,.06);this.thump(48,.8,.6);this.play('sheath',.9,1,.48,.3)},
 forge(){this.play('forge',.8,rand(.95,1.05),0,.5)},
 thunder(){this.play('thunder',.75,rand(.9,1.1))},
 boom(){this.play('boom',.7,rand(.85,1.05))},
 gun(){this.play('boom',.8,1.5);this.hiss(.2,3000,300,.35,'lowpass')},
 bang(){[0,.06,.12,.2].forEach(d=>this.tone(rand(220,520),.08,'triangle',.1,80,d));this.hiss(.35,3000,400,.3,'lowpass')},
 whoosh(){this.play('swing',.5,.75)},
 awaken(){[523,659,784,1046].forEach((f,i)=>this.tone(f,1.2,'sine',.14,null,i*.07));this.thump(55,.6,1.2)},
 hurt(){this.play('thud',.9,.8);this.play('flesh',.5,.75);this.thump(80,.6,.3)},
 // 大世界环境音：每个地域一层柔和的底噪（海浪/竹风/山门风与远钟/鬼火噼啪/雪岭风啸/草原虫鸣），跨地域交叉淡化，交战时压低
 AMBW:[[1,.25,0,0,0],[0,1,0,0,.25],[0,.45,.12,0,.3],[0,.12,1,0,0],[0,.2,0,1,0],[0,.35,.1,.12,1]],
 ambOK(){return this.on&&(SV.set.amb??1)&&this.ctx&&this.ctx.state==='running'&&G&&(G.state==='PLAY'||G.state==='TALK'||G.state==='LVL')&&G.mode==='world'&&!document.hidden},
 ambStart(){const C=this.ctx;if(this.amb)return;if(!this.ambN){const n=Math.floor(C.sampleRate*7.3);this.ambN=C.createBuffer(1,n,C.sampleRate);const d=this.ambN.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1;const f=Math.floor(C.sampleRate*.05);for(let i=0;i<f;i++){const m=i/f;d[i]=d[i]*m+d[n-f+i]*(1-m)}}const src=C.createBufferSource();src.buffer=this.ambN;src.loop=true;const out=C.createGain();out.gain.value=0;out.connect(this.master);
  const mk=(type,f,q,g)=>{const fl=C.createBiquadFilter();fl.type=type;fl.frequency.value=f;fl.Q.value=q;const ga=C.createGain();ga.gain.value=0;src.connect(fl);fl.connect(ga);ga.connect(out);return{fl,ga,k:g}};
  // 0 海浪 1 风 2 低沉火声 3 风啸 4 草风
  const L=[mk('lowpass',420,.4,.5),mk('bandpass',850,.6,.16),mk('lowpass',170,.5,.7),mk('bandpass',600,3.2,.5),mk('bandpass',2600,.7,.06)];
  src.start();this.amb={src,out,L,ev:{},w:[0,0,0,0,0,0],lv:0,off:0}},
 ambStop(){const A=this.amb;if(!A)return;try{A.src.stop();A.src.disconnect();A.out.disconnect()}catch(e){}this.amb=null},
 ambTick(){if(!this.ctx)return;const ok=this.ambOK(),A=this.amb;if(!ok){if(A){A.out.gain.setTargetAtTime(0,this.ctx.currentTime,.25);if(++A.off>8)this.ambStop()}return}
  if(!A)this.ambStart();const B=this.amb;B.off=0;const C=this.ctx,t=C.currentTime,RWd=3200,x=G.p.x,r=Math.max(0,Math.min(5,Math.floor(x/RWd))),fx=x-r*RWd;
  // 交界 ±320 px 内交叉淡化
  const w=[0,0,0,0,0,0];let n=-1,a=0;if(fx<320&&r>0){n=r-1;a=.5-fx/640}else if(fx>RWd-320&&r<5){n=r+1;a=.5-(RWd-fx)/640}w[r]=1-Math.max(0,a);if(n>=0)w[n]=Math.max(0,a);B.w=w;
  const fight=!!G.boss||G.en.some(e=>e.hp>0&&(e.aggro||e.boss)&&Math.abs(e.x-x)<700),lv=fight?.4:1;B.lv=lv;B.out.gain.setTargetAtTime(.9*lv,t,fight?.35:1.2);
  const sw=.55+.45*Math.sin(t*.9),gust=.7+.3*Math.sin(t*.31)*Math.sin(t*.73+1);
  B.L.forEach((l,i)=>{let v=0;for(let k=0;k<6;k++)v+=w[k]*this.AMBW[k][i];let m=1;if(i===0)m=.35+.65*sw;else if(i===1||i===4)m=gust;else if(i===3)m=.6+.4*Math.sin(t*.47);l.ga.gain.setTargetAtTime(v*l.k*m,t,.6)});
  B.L[3].fl.frequency.setTargetAtTime(520+260*Math.sin(t*.37)+90*Math.sin(t*1.3),t,.5);B.L[0].fl.frequency.setTargetAtTime(300+260*sw,t,.5);
  // 点缀：竹节相碰 / 远处寺钟 / 鬼火噼啪 / 虫鸣
  const E=B.ev,now=performance.now(),due=(k,a2,b2)=>{if(!E[k])E[k]=now+rand(a2,b2)*500;if(now>=E[k]){E[k]=now+rand(a2,b2)*1000;return true}return false},sc=lv*(fight?.5:1);
  if(w[1]>.3&&due('bam',5,11)){const f=rand(330,420);[0,rand(.09,.16)].forEach((d,j)=>this.ambTone(f*(j?1.22:1),.22,'triangle',.05*w[1]*sc,d,.35))}
  if(w[2]>.3&&due('bell',16,26))this.ambBell(.06*w[2]*sc);
  if(w[3]>.3&&due('crk',.25,1.1)){const k=1+Math.floor(Math.random()*3);for(let j=0;j<k;j++)this.ambClick(.05*w[3]*sc,j*rand(.02,.07))}
  if(w[5]>.3&&due('cri',1.6,3.4)){const f=rand(3900,4500),k=3+Math.floor(Math.random()*3);for(let j=0;j<k;j++)this.ambTone(f,.045,'sine',.012*w[5]*sc,j*.07,0)}
  if(w[0]>.3&&due('wood',9,16))this.ambTone(rand(95,125),.5,'sine',.05*w[0]*sc,0,.3,.7)},
 ambTone(f,d,type,v,delay=0,wet=0,f2){if(v<=.0005)return;const C=this.ctx,t=C.currentTime+delay,o=C.createOscillator(),g=C.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f*f2,t+d);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+.006);g.gain.exponentialRampToValueAtTime(.0005,t+d);o.connect(g);g.connect(this.master);if(wet){const wg=C.createGain();wg.gain.value=wet;g.connect(wg);wg.connect(this.verb)}o.start(t);o.stop(t+d+.03)},
 ambBell(v){if(v<=.0005)return;[[98,4.5,1],[196,3.5,.5],[262,2.6,.3],[331,2,.22],[523,1.2,.1]].forEach(([f,d,m])=>this.ambTone(f,d,'sine',v*m,0,.8))},
 ambClick(v,delay){if(v<=.0005)return;const C=this.ctx,t=C.currentTime+delay,s=C.createBufferSource();s.buffer=this.noise;const fl=C.createBiquadFilter();fl.type='bandpass';fl.frequency.value=rand(1400,2600);fl.Q.value=1.5;const g=C.createGain();g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0005,t+.035);s.connect(fl);fl.connect(g);g.connect(this.master);s.start(t,Math.random()*.9);s.stop(t+.05)},
 bgm(){this.bgmT=setInterval(()=>{if(!this.on||!this.ctx||this.ctx.state!=='running'||!G||G.state!=='PLAY')return;const s=this.step%32,t=this.ctx.currentTime,boss=!!G.boss;
   if(s%8==0||s==14||s==30||(boss&&s%4==2)){const o=this.ctx.createOscillator(),g=this.ctx.createGain();o.frequency.setValueAtTime(s%8==0?88:70,t);o.frequency.exponentialRampToValueAtTime(30,t+.2);g.gain.setValueAtTime(boss?.3:.2,t);g.gain.exponentialRampToValueAtTime(.001,t+.22);o.connect(g);g.connect(this.master);o.start(t);o.stop(t+.24)}
   if([0,3,6,10,16,19,22,26].includes(s)){const sc=[110,130.8,146.8,164.8,196,220];const f=sc[(this.step*7+s)%sc.length];const o=this.ctx.createOscillator(),fl=this.ctx.createBiquadFilter(),g=this.ctx.createGain();o.type='triangle';o.frequency.value=f;fl.type='lowpass';fl.frequency.setValueAtTime(700,t);fl.frequency.exponentialRampToValueAtTime(160,t+.18);g.gain.setValueAtTime(.07,t);g.gain.exponentialRampToValueAtTime(.001,t+.2);o.connect(fl);fl.connect(g);g.connect(this.master);o.start(t);o.stop(t+.22)}
   this.step++},125)}};

/* ============ 输入 ============ */
const IN={ax:0,jumpQ:0,dashQ:0,stick:null,keys:{}};
function bindControls(){
 const zone=$('stickZone'),base=$('stickBase'),knob=$('stickKnob'),hint=$('stickHint');
 const rest=()=>{const r=zone.getBoundingClientRect();if(!r.width)return;const x=Math.min(130,r.width*.45),y=r.height-95;base.style.left=x+'px';base.style.top=y+'px';knob.style.left='60px';knob.style.top='60px';hint.style.left=x+'px';hint.style.top=y+'px';base.style.opacity=.45};rest();window.addEventListener('resize',rest);
 zone.addEventListener('pointerdown',e=>{e.preventDefault();AU.init();if(IN.stick)return;zone.setPointerCapture(e.pointerId);const r=zone.getBoundingClientRect();IN.stick={id:e.pointerId,x0:e.clientX,y0:e.clientY,x:e.clientX,y:e.clientY,up:false};base.style.left=(e.clientX-r.left)+'px';base.style.top=(e.clientY-r.top)+'px';base.style.opacity=1;hint.style.display='none'});
 zone.addEventListener('pointermove',e=>{const s=IN.stick;if(!s||s.id!==e.pointerId)return;s.x=e.clientX;s.y=e.clientY;let dx=s.x-s.x0,dy=s.y-s.y0;const d=Math.hypot(dx,dy),R=48;if(d>R){s.x0+=dx*(1-R/d)*.5;s.y0+=dy*(1-R/d)*.5;const r=zone.getBoundingClientRect();base.style.left=(s.x0-r.left)+'px';base.style.top=(s.y0-r.top)+'px';dx=s.x-s.x0;dy=s.y-s.y0}
  knob.style.left=60+clamp(dx,-R,R)+'px';knob.style.top=60+clamp(dy,-R,R)+'px';const ax=dx/40;IN.ax=Math.abs(ax)<.18?0:clamp(ax,-1,1);if(dy<-32&&!s.up){s.up=true;IN.jumpQ=.15}if(dy>-12)s.up=false});
 const end=e=>{if(!IN.stick||IN.stick.id!==e.pointerId)return;IN.stick=null;IN.ax=0;rest()};zone.addEventListener('pointerup',end);zone.addEventListener('pointercancel',end);
 const B=(id,ic,label,fn)=>{const b=$(id);b.innerHTML=icon(ic)+`<span>${label}</span>`+(id=='bArt'?'<i id="artN">0</i>':id=='bTool'?'<i id="toolN">1</i>':id=='bHeal'?'<i id="healN">3</i>':'');b.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();AU.init();b.classList.add('on');if(G&&G.state==='PLAY')fn()});const off=()=>b.classList.remove('on');b.addEventListener('pointerup',off);b.addEventListener('pointercancel',off);b.addEventListener('pointerleave',off)};
 B('bSlash','katana','斩',()=>G.attack());B('bParry','sword-clash','弹刀',()=>G.deflect());B('bJump','jump-across','跳',()=>{IN.jumpQ=.15});B('bDash','running-ninja','闪',()=>{IN.dashQ=.15});B('bArt','scroll-unfurled','奥义',()=>G.art());B('bTool','shuriken','忍具',()=>G.useTool());B('bHeal','health-potion','药',()=>G.heal());B('bAct','conversation','交谈',()=>worldInteract());$('bMap').addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();worldMap()});
 $('bSwap').addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();if(G&&G.state==='PLAY')G.swapTool()});
 const probe=document.createElement('div');probe.style.cssText='position:fixed;visibility:hidden;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)';document.body.appendChild(probe);
 const layout=()=>{const cs=getComputedStyle(probe);const sr=parseFloat(cs.paddingRight)||0,sb=parseFloat(cs.paddingBottom)||0;const W=innerWidth,H=innerHeight;const k=[.85,1,1.15][SV.set.btn??1];document.documentElement.style.setProperty('--bk',k);const R=W-Math.max(12,sr)-8,Bt=H-Math.max(10,sb)-4;
  const put=(id,cx,cy)=>{const b=$(id),w=b.offsetWidth||(id==='bAct'?Math.round(64*k):0);if(!w)return;b.style.left=(cx-w/2)+'px';b.style.top=(cy-w/2)+'px'};
  put('bSlash',R-48*k,Bt-50*k);put('bParry',R-142*k,Bt-36*k);put('bJump',R-40*k,Bt-150*k);put('bDash',R-122*k,Bt-122*k);put('bArt',R-214*k,Bt-58*k);put('bTool',R-206*k,Bt-140*k);put('bSwap',R-252*k,Bt-176*k);put('bHeal',R-286*k,Bt-34*k);put('bAct',R-58*k,Bt-226*k)};
 window.layoutCtl=()=>{if(!$('bSlash').offsetWidth)return;layout();rest()};new MutationObserver(()=>{if(!$('ctl').classList.contains('hide'))requestAnimationFrame(()=>window.layoutCtl())}).observe($('ctl'),{attributes:true,attributeFilter:['class']});layout();window.addEventListener('resize',()=>setTimeout(window.layoutCtl,80));
 window.addEventListener('keydown',e=>{const k=e.key.toLowerCase();IN.keys[k]=1;if(!G||G.state!=='PLAY')return;AU.init();if(k==='j')G.attack();else if(k==='k')G.deflect();else if(k==='w'||k===' '||k==='arrowup')IN.jumpQ=.15;else if(k==='shift'||k==='l')IN.dashQ=.15;else if(k==='i')G.art();else if(k==='u')G.useTool();else if(k==='o')G.swapTool();else if(k==='h')G.heal();else if(k==='e')worldInteract();else if(k==='m')worldMap();else if(k==='escape')G.pause()});
 window.addEventListener('keyup',e=>{IN.keys[e.key.toLowerCase()]=0})}

/* ============ 游戏核心 ============ */
const LH=300,GY=246;
let G=null;
class Game{
 constructor(){this.camX=0;this.cuts=[];this.kx=0;this.cv=$('cv');this.ctx=this.cv.getContext('2d');this.state='TITLE';this.time=0;this.resize();window.addEventListener('resize',()=>this.resize());this.wd=SCENES[9];this.newPlayer();this.clearStage();
  this.ambient=[];for(let i=0;i<70;i++)this.ambient.push({x:Math.random()*2000,y:Math.random()*LH,s:Math.random(),r:Math.random()*6});
  this.grass=[];for(let i=0;i<220;i++)this.grass.push({x:Math.random(),h:rand(4,16),w:rand(.6,1.6)});this.p.x=this.W*.62;this.p.face=-1}
 L(){return this.lock?this.lock[0]:0}
 R(){return this.lock?this.lock[1]:this.mode==='world'?worldRight():this.W}
 cx(){return this.camX+this.W/2}
 resize(){const dpr=Math.min(2,devicePixelRatio||1);this.dpr=dpr;this.cw=innerWidth;this.ch=innerHeight;this.cv.width=Math.round(this.cw*dpr);this.cv.height=Math.round(this.ch*dpr);this.S=this.ch/LH;this.W=this.cw/this.S;this.vig=null;if(this.p&&this.mode!=='world')this.p.x=clamp(this.p.x,30,this.W-30)}
 newPlayer(){const W=this.W;this.p={x:W*.3,y:GY,vx:0,vy:0,face:1,hp:5,maxHp:5,post:0,maxPost:100,em:5,maxEm:5,inv:0,st:'IDLE',stT:0,stD:.2,defW:0,cstep:0,cT:0,jumps:0,ground:true,coyote:0,dashT:0,dashCd:0,fire:false,phantom:0,shield:false,shieldCd:0,hurtT:0,runD:0,pendHit:0,airAtk:false,parryStreak:0,art:0,gourd:3,maxGourd:3,healT:0,umb:0,smoke:0,flame:0,hookT:0,undying:0,hits:0}}
 clearStage(){if(typeof $==='function'&&$('boss'))$('boss').classList.add('hide');this.en=[];this.corpses=[];this.proj=[];this.waves=[];this.orbs=[];this.bolts=[];this.parts=[];this.rings=[];this.texts=[];this.decals=[];this.slashes=[];this.after=[];this.stamps=[];this.blood=[];this.hz=[];this.clouds=[];this.vill=null;
  this.spawnT=.8;this.boss=null;this.hitstop=0;this.slow=0;this.ts=1;this.shake=0;this.flash=0;this.flashC='#fff';this.zoom=1;this.zx=0;this.zy=0;this.cine=0;this.dangerV=0;this.combo=0;this.comboT=0}

 /* ---------- 局开始 ---------- */
 startRun(mode,opt={}){this.mode=mode;this.opt=opt;this.lastHit=null;this.diff=DIFFS[mode==='story'?SV.diff:mode==='daily'?1:Math.min(SV.diff,1)];
  this.rc={};this.shuraT=0;this.school=SCHOOL[SV.school]?SV.school:null;this.score=0;this.parries=0;this.counters=0;this.maxCombo=0;this.level=1;this.xp=0;this.xpNext=80;this.skills=new Set();this.pc={PARRY:0,GALE:0,SHURA:0,LIGHTNING:0};this.awaken=null;this.soulRun=0;this.runKills=0;this.smRun=0;this.smShown=0;this.smRS=null;this.smR0=this.school?smRank(this.school):0;this.awkN=4;
  this.newPlayer();const p=this.p,pm=SV.perm,CH=this.CH=new Set(SV.charmEq);
  const wid=opt.weapon||SV.weapon;this.W_=Object.assign({},WEAPONS.find(w=>w.id===wid)||WEAPONS[0]);this.wlvl=SV.weapons[wid]||0;
  p.maxHp=5+(pm.hp||0)+(CH.has('kongo')?2:0);p.hp=p.maxHp;p.maxPost=100*(1+.2*(pm.post||0));p.maxEm=5+(pm.emb||0);p.em=p.maxEm;p.maxGourd=3+(pm.gourd||0);p.gourd=p.maxGourd;
  this.tools=(opt.tools||SV.toolsEq).filter(t=>TOOLS.find(x=>x.id===t));if(!this.tools.length)this.tools=['shuriken'];this.ti=0;
  this.dmgMul=this.W_.dmg*(1+.12*this.wlvl)*(1+.1*(pm.dmg||0))*(CH.has('onimask')?1.25:1)*(opt.mod==='blade'?.5:1);this.eyeMul=(1+.12*(pm.eye||0))*(CH.has('mirror')?1.35:1);this.xpMul=1+.2*(pm.wis||0);
  if(opt.mod==='tools'){p.maxEm=99;p.em=99}
  if(this.school){const r=this.smR0;if(r>=1&&opt.mod!=='tools'){p.maxEm++;p.em=p.maxEm}if(r>=2){const f=smFirst(this.school);if(f&&!this.skills.has(f.id)){this.skills.add(f.id);this.pc[f.path]++;if(f.id==='shura_1')p.fire=true}}if(r>=3)this.awkN=3}
  if(this.school==='PARRY')this.eyeMul*=1.25;if(this.school==='SHURA')this.dmgMul*=1.1;
  {const tier=Math.min(2,Math.floor((this.mode==='story'?(opt.ch??0):this.mode==='world'?2:1)/2));const pool=BOUNTIES.slice().sort(()=>Math.random()-.5).slice(0,3);this.bounties=pool.map(b=>({b,goal:b.g[tier],done:false}))}
  this.stageCfg=null;this.dr=null;this.drSV=mode==='drill'?JSON.stringify({stats:SV.stats,codex:SV.codex}):null;this.ci=opt.ch??0;this.si=0;this.wave=1;this.rushI=0;this.lock=null;this.camX=0;if(mode==='world')worldBegin(this);else this.startStage();
  if(pm.start&&mode==='story')setTimeout(()=>{if(this.state==='PLAY')this.levelUp()},900)}
 startStage(){this.clearStage();const p=this.p;p.x=this.W*.3;p.y=GY;p.vx=p.vy=0;p.hp=p.maxHp;p.post=0;p.gourd=p.maxGourd;p.em=Math.max(p.em,Math.min(p.maxEm,3));p.undying=this.CH.has('undying')?1:0;p.st='IDLE';p.inv=1;
  this.stTime=0;this.stTook=0;this.stMaxCombo=0;this.killed=0;
  let sc=9,cfg;
  if(this.mode==='story'){cfg=CHAPTERS[this.ci].stages[this.si];sc=cfg.sc;this.stageCfg=cfg;this.obj={type:cfg.obj,n:cfg.n_||0,t:cfg.t||0,left:cfg.t||0};
   if(cfg.obj==='defend')this.vill={x:this.W*.55,hp:15,max:15,flash:0};
   if(cfg.obj==='boss')this.spawnBoss(cfg.boss,1);if(cfg.obj==='duo'){cfg.bosses.forEach((b,i)=>this.spawnBoss(b,.6,i?-1:1))}
   this.banner(CHAPTERS[this.ci].n+' · '+(this.si+1)+' · '+cfg.n)}
  else if(this.mode==='drill'){const keys=Object.keys(BOSSES),bk=this.opt.bk,mv=this.opt.mv;sc=[4,2,7,8,9,1,3,5,6,0][Math.max(0,keys.indexOf(bk))%10];this.obj={type:'drill'};this.bounties=[];const e=this.spawnBoss(bk,1);e.drill=mv;e.moves={[mv]:1};e.lives=e.maxLives=1;this.dr={bk,mv,n:0,ok:0,hit:0,brk:0,cur:0,h0:0,str:0,best:0};this.banner('演武 · '+drillMvName(bk,mv))}
  else if(this.mode==='rush'){const keys=Object.keys(BOSSES);sc=[4,2,7,8,9,1,3,5,6,0][this.rushI%10];this.obj={type:'rush'};this.spawnBoss(keys[this.rushI],1);this.banner('首领连战 '+(this.rushI+1)+'/'+Object.keys(BOSSES).length);if(!this.rushT)this.rushT=0}
  else{sc=(this.wave-1)%10;this.obj={type:'wave',n:3+Math.floor(this.wave*.7)};this.banner(this.mode==='daily'?'每日试炼 · 第'+this.wave+'阵':'无尽血战 · 第'+this.wave+'阵')}
  this.wd=SCENES[sc];this.state='PLAY';AU.play('draw',.7);this.hud();
  if(this.mode==='story'&&!this.opt.noTalk){const k='ch'+this.ci+'_'+this.si;if(STORY[k]){this.state='TALK';$('ctl').classList.add('hide');talk(STORY[k],()=>{this.state='PLAY';$('ctl').classList.remove('hide');this.p.inv=1})}}}
 spawnBoss(key,hpMul,side){const b=BOSSES[key];const e=this.spawn('BOSS',{bk:key,hpMul,side});e.name=b.n;if(!this.boss){this.boss=e;$('bossName').textContent=b.n;$('boss').classList.remove('hide')}this.stamp(b.n.split('·')[1]||b.n,this.cx(),LH*.42,'#e11d48',52);AU.danger();this.shake=14;this.see('B_'+key);return e}
 see(k){if(!SV.codex[k])SV.codex[k]={seen:1,k:0}}
 pause(){if(this.state!=='PLAY')return;this.state='PAUSE';$('pause').classList.remove('hide');$('quit').textContent=this.mode==='drill'?'返回图鉴':'返回标题';pauseBuildUI(this);{const pb=this.en.filter(e=>e.boss&&!e.clone&&e.hp>0&&BOSSES[e.bk]).sort((a,b)=>Math.abs(a.x-this.p.x)-Math.abs(b.x-this.p.x))[0],bd=$('pDoss');if(bd){const nb=!pb&&this.mode==='world'&&this.en.filter(e=>e.named&&NAMEDK[e.named]&&e.hp>0&&!e.dead&&(e.aggro||e.met)&&Math.abs(e.x-this.p.x)<this.W).sort((a,b)=>Math.abs(a.x-this.p.x)-Math.abs(b.x-this.p.x))[0];bd.classList.toggle('hide',!pb&&!nb);if(pb){bd.innerHTML=`首领卷 · ${BOSSES[pb.bk].n.split('·').pop()}`;bd.onclick=()=>showDossier(pb.bk,this.mode==='drill'?0:pb.phase3&&pb.fin?3:pb.phase2?2:1)}else if(nb){bd.innerHTML=`首领卷 · ${nb.name.split('·').pop()}`;bd.onclick=()=>showDossier('N_'+nb.named,0)}}}$('pauseIcons').innerHTML=[...this.skills].map(id=>{const s=SKILLS.find(x=>x.id==id);return s?`<span style="color:${PATHS[s.path].color}">${icon(s.icon)}</span>`:''}).join('');if(typeof pauseSetUI==='function')pauseSetUI()}
 resume(){closeDossier();if(this.state==='PAUSE'){this.state='PLAY';$('pause').classList.add('hide')}}
 banner(t){this.stamps.push({t,x:this.cx(),y:LH*.36,life:2,max:2,size:30,c:'#f5d38a',banner:true})}

 /* ---------- 目标判定 ---------- */
 objUpdate(dt){if(this.mode==='world'){worldUpdate(this,dt);return}const o=this.obj;if(!o)return;this.stTime+=dt;
  if(o.type==='survive'||o.type==='defend'){o.left-=dt;if(o.left<=0){this.stageWin();return}}
  if(o.type==='timed'){o.left-=dt;if(o.left<=0){o.type='clear';this.text(this.p.x,GY-150,'限时奖励已错过 · 继续清剿','#94a3b8',1.4)}else if(this.killed>=o.n){this.fast=1;this.stageWin();return}}
  if(o.type==='clear'&&this.killed>=o.n){this.stageWin();return}
  if((o.type==='boss'||o.type==='duo')&&!this.en.some(e=>e.boss)&&this.stTime>1){this.stageWin();return}
  if(o.type==='drill')this.drTick();
  if(o.type==='rush'){this.rushT+=dt;if(!this.en.some(e=>e.boss)&&this.stTime>1){this.rushI++;if(this.rushI>=Object.keys(BOSSES).length){this.runEnd(true);return}this.state='WAIT';setTimeout(()=>{this.startStage();this.levelUp()},1100);return}}
  if(o.type==='wave'&&this.killed>=o.n&&!this.en.some(e=>e.boss)){this.wave++;if(this.mode==='daily'&&this.wave>10){this.runEnd(true);return}this.killed=0;this.obj.n=3+Math.floor(this.wave*.7);this.wd=SCENES[(this.wave-1)%10];this.banner((this.mode==='daily'?'每日试炼':'无尽血战')+' · 第'+this.wave+'阵');AU.tone(98,1.2,'sine',.6,40);this.spawnT=1.5;this.hud();
   if(this.wave%5===0){const keys=Object.keys(BOSSES);this.spawnBoss(keys[(this.wave/5-1)%keys.length],1+Math.floor(this.wave/25)*.6)}}
  if(this.vill&&this.vill.hp<=0&&!this.vill.dead){this.vill.dead=1;this.text(this.vill.x,GY-140,'村人遇害……守住阵地','#fca5a5',1.6)}
  // 刷怪
  this.spawnT-=dt;const alive=this.en.filter(e=>!e.boss&&!e.clone).length;let maxA=Math.min(2+Math.floor((this.ci||0)/2)+(this.mode!=='story'?Math.floor(this.wave/4):0),5),want=false;
  if(o.type==='clear'||o.type==='timed')want=this.killed+alive<o.n;else if(o.type==='survive'||o.type==='defend'||o.type==='wave')want=o.type!=='wave'||this.killed+alive<o.n;else if(o.type==='boss'){want=this.stageCfg.pool.length&&this.stTime>8;maxA=1}
  if(this.spawnT<=0&&want&&alive<maxA){this.spawn();this.spawnT=o.type==='survive'?rand(.9,1.6):rand(1.2,2)}
  if(this.stageCfg&&this.stageCfg.hazard==='fire'&&this.mode==='story'){this.hzT=(this.hzT||4)-dt;if(this.hzT<=0){this.hzT=rand(4,7);this.hazard(this.p.x+rand(-60,60),'fire',1.1)}}
  if(this.opt.mod==='guns'&&Math.random()<dt*.15&&alive<maxA)this.spawn('GUNNER')}
 stageWin(){if(this.state!=='PLAY')return;this.state='WAIT';this.slowmo(1,.3);for(const e of this.en.slice())if(!e.boss){this.bloodFx(e.x,GY-50,1,.6);this.kill(e,false,true)}
  const took=this.stTook===0,saved=this.vill&&!this.vill.dead,fast=!!this.fast;this.fast=0;
  const isBossSt=this.stageCfg&&(this.stageCfg.obj==='boss'||this.stageCfg.obj==='duo');if(isBossSt&&took)SV.stats.nohitBoss=(SV.stats.nohitBoss||0)+1;
  const bonus=Math.round((80+this.ci*40+(isBossSt?260:0))*this.diff.soul*(took?1.3:1)*(saved?1.25:1)*(fast?1.25:1));this.soulRun+=bonus;const stars=0,combo=this.stMaxCombo;
  AU.awaken();this.stamp('勝',this.cx(),LH*.42,'#fbbf24',80);
  const bk=this.stageCfg&&(this.stageCfg.obj==='boss'?this.stageCfg.boss:this.stageCfg.obj==='duo'?this.stageCfg.bosses[this.stageCfg.bosses.length-1]:null);
  const res=()=>{const last=this.si>=CHAPTERS[this.ci].stages.length-1;showResult({win:true,stage:true,last,took,saved,fast,combo,bonus,title:last?'章节完成':'关卡完成',sub:CHAPTERS[this.ci].n+' · '+this.stageCfg.n},()=>{if(last){this.runEnd(true)}else{this.si++;this.startStage()}})};
  setTimeout(()=>{const lastCh=this.ci===CHAPTERS.length-1&&CHAPTERS.length>5&&this.si===CHAPTERS[this.ci].stages.length-1;
   if(this.mode==='story'&&!this.opt.noTalk&&lastCh&&STORY.end2_a){$('ctl').classList.add('hide');talkChoice('最后的选择——',[['以命斩断妖核','a'],['以身为鞘，一同活下去','b']],ch=>{SV.endings=SV.endings||{};SV.endings['2'+ch]=1;saveSV();talk(STORY['end2_'+ch],res)});return}
   const okOut=bk&&STORY['B_'+bk+'_out']&&(this.ci<5||(typeof BOSSES2!=='undefined'&&BOSSES2[bk]));
   if(this.mode==='story'&&!this.opt.noTalk&&okOut){$('ctl').classList.add('hide');talk(STORY['B_'+bk+'_out'],()=>{if(this.ci===CHAPTERS.length-1&&CHAPTERS.length>5&&STORY.end2_a){talkChoice('最后的选择——',[['斩断轮回','a'],['守住此刻','b']],ch=>{SV.endings=SV.endings||{};SV.endings['2'+ch]=1;saveSV();talk(STORY['end2_'+ch],res)})}else if(bk==='saint'){talkChoice('血月就要升到天顶——',[['以我之血，洗净月亮','a'],['活下去，永远守着它','b']],ch=>{SV.endings=SV.endings||{};SV.endings[ch]=1;saveSV();talk(STORY['end_'+ch],res)})}else res()})}else res()},1400)}
 stageLose(why){if(this.state!=='PLAY')return;if(this.mode==='world'){worldDeath(this);return}this.state='WAIT';this.loseWhy=why;setTimeout(()=>this.runEnd(false),1200)}
 runEnd(win){this.state='OVER';const keep=win?1:.6;const lucky=this.CH&&this.CH.has('lucky')?1.35:1;const earned=Math.round(this.soulRun*keep*lucky);SV.soul+=earned;SV.stats.maxCombo=Math.max(SV.stats.maxCombo,this.maxCombo);
  if(this.mode==='story'&&win){const n=this.ci+2;if(n>SV.ch)SV.ch=n;if(this.ci===4){SV.cleared[SV.diff]=1}if(this.ci===CHAPTERS.length-1&&CHAPTERS.length>5){SV.cleared2=SV.cleared2||{};SV.cleared2[SV.diff]=1}}
  if(this.mode==='endless')SV.endless=Math.max(SV.endless,this.wave-(win?0:1));if(this.mode==='rush'&&win){SV.rush=SV.rush?Math.min(SV.rush,Math.round(this.rushT)):Math.round(this.rushT)}
  if(this.mode==='daily'){const d=todayKey();SV.daily[d]=Math.max(SV.daily[d]||0,this.score)}
  this.rushT=0;if(window.dailyAdd)dailyAdd(this.rc);saveSV();checkAch();
  showResult({win,stage:false,earned,title:win?(this.mode==='story'&&this.ci===4?'斩神 · 剑圣陨落':this.mode==='story'&&this.ci===CHAPTERS.length-1?'第二部 · 完':'凯旋'):'死',sub:win?'':(this.loseWhy||'刀 折 魂 散'),score:this.score,parries:this.parries,counters:this.counters,wave:this.wave},()=>toHub());this.loseWhy=null}

 /* ---------- 玩家动作 ---------- */
 nearest(maxD=1e9){let b=null,m=maxD;for(const e of this.en){if(e.tele)continue;const d=Math.abs(e.x-this.p.x);if(d<m){m=d;b=e}}return b}
 busy(){const s=this.p.st;return s==='EXECUTE'||s==='MIKIRI'||s==='HEAL'||this.p.umb>0}
 deflect(){const p=this.p;if(p.st==='EXECUTE'||p.st==='HEAL')return;const n=this.nearest(260);if(n)p.face=n.x>=p.x?1:-1;
  for(const e of this.en){const d=Math.abs(e.x-p.x);if(e.atk==='THRUST'&&(e.st==='WINDUP'||e.st==='STRIKE')&&!e.parried&&d<e.range+60&&e.wT>=e.wD-.45*this.eyeMul*(this.CH.has('wind')?1.4:1)){this.mikiri(e);return}}
  p.st='DEFLECT';p.stD=p.stT=.32;p.defW=(.2+(this.skills.has('parry_1')?.06:0))*this.eyeMul;let any=false;
  for(const e of this.en){const d=Math.abs(e.x-p.x);if((e.atk==='NORMAL')&&d<e.range+40&&e.st==='WINDUP'&&e.wT>=e.wD-.22*this.eyeMul&&!e.parried&&e.tgt!=='v'){this.parry(e);any=true}}
  for(const pr of this.proj){if(pr.own==='e'&&pr.parry&&Math.abs(pr.x-p.x)<80&&Math.abs(pr.y-(p.y-50))<70){this.reflect(pr);any=true}}
  if(!any)AU.play('swing3',.4,1.3)}
 reflect(pr){pr.own='p';pr.vx=-pr.vx*1.6;pr.vy=0;pr.ref=true;this.parryFx(pr.x,pr.y,'弾',1)}
 parry(e){if(e.parried)return;e.parried=true;const last=!e.seq||e.si>=e.seq.length-1;if(last){e.st='STUN';e.stT=.55}else{e.st='STRIKE';e.stT=.12}e.vx=-e.face*(e.boss?120:240);let pd=(e.boss?30:55)*(e.step&&e.step.post||1);if(this.skills.has('parry_1'))pd*=1.45;this.posture(e,pd);
  const cx=(this.p.x+e.x)/2,cy=GY-58;this.parryFx(cx,cy,e.broken?'崩':'弾',e.boss?1.3:1);SV.stats.parry++;this.smAdd(1);
  if(this.skills.has('parry_2')){this.ring(this.p.x,GY-50,'#fbbf24',190,6);for(const o of this.en)if(o!==e&&Math.abs(o.x-this.p.x)<190)this.posture(o,35)}
  this.p.parryStreak++;if(this.skills.has('parry_3')&&this.p.parryStreak%3===0)this.wave_(this.p.face,'#fbbf24',1.5);
  if(this.awaken==='PARRY'){this.wave_(this.p.face,'#fbbf24',1.8);if(this.parries%4===0&&this.p.hp<this.p.maxHp)this.p.hp++}
  if(this.awaken==='LIGHTNING')this.bolt(e.x);
  if(this.p.stance>0&&!e.clone){const pp=this.p;pp.stance=0;pp.defW=.25;setTimeout(()=>{if(this.en.includes(e)){pp.cstep=this.W_.combo;this.hitEnemy(e,{force:1,mul:1.6,post:e.boss?60:110});this.stamp('一心',e.x,GY-e.h-40,PATHS.PARRY.color,34)}},90)}}
 parryFx(x,y,kanji,big){this.parries++;this.addCombo();AU.chain++;AU.parry(AU.chain-1);const rec=(this.skills.has('parry_4')?45:22)*(this.school==='PARRY'?1.6:1);this.p.post=Math.max(0,this.p.post-rec);this.p.inv=Math.max(this.p.inv,.25);this.score+=(this.skills.has('parry_4')?300:150)+this.combo*20;
  this.hitstop=.11*big;this.slowmo(.3,.35);this.flash=.25;this.flashC='#fbbf24';this.shake=Math.max(this.shake,8*big);this.kx-=this.p.face*5*big;this.punch(x,y,1.06);vib([20,15,40]);this.rc.parry=(this.rc.parry||0)+1;
  if(this.CH.has('bell')&&this.parries%3===0&&this.p.em<this.p.maxEm){this.p.em++;this.text(this.p.x,this.p.y-130,'暮钟 · 灵符 +1','#fcd34d',.9)}this.ring(x,y,'#fbbf24',130*big,5);this.ring(x,y,'#fff',70*big,3);this.sparks(x,y,'#ffd36e',30,520);this.sparks(x,y,'#fff',12,700);this.star(x,y,'#fde68a',big);this.stamp(kanji,x,y-40,'#fbbf24',48*big);this.hud()}
 mikiri(e){const p=this.p;e.parried=true;e.st='STUN';e.stT=1;e.vx=-e.face*140;p.x=clamp(e.x-e.face*48,this.L()+30,this.R()-30);p.face=e.x>=p.x?1:-1;p.st='MIKIRI';p.stD=p.stT=.42;p.inv=.55;
  let pd=e.boss?55:90;if(this.skills.has('light_1'))pd*=1.7;if(this.skills.has('gale_3'))p.phantom=3.5;this.posture(e,pd);this.counters++;SV.stats.mikiri++;this.addCombo();this.score+=300;
  AU.counter();vib([40,20,60]);this.hitstop=.13;this.slowmo(.5,.25);this.flash=.3;this.flashC='#22d3ee';this.shake=14;this.rc.mikiri=(this.rc.mikiri||0)+1;const cx=(p.x+e.x)/2;this.punch(cx,GY-30,1.1);
  this.ring(cx,GY-24,'#22d3ee',160,6);this.sparks(cx,GY-24,'#a5f3fc',30,600);this.stamp('見切',cx,GY-110,'#22d3ee',52);this.dust(cx,8);
  if(this.skills.has('light_1')||this.awaken==='LIGHTNING')this.bolt(e.x);this.hud()}
 jump(){const p=this.p;if(this.busy())return false;if(p.ground||p.coyote>0){p.vy=-660;p.ground=false;p.coyote=0;p.jumps=1;p.inv=Math.max(p.inv,.18);AU.play('swing4',.5,1.3);this.dust(p.x,8);if(this.awaken==='LIGHTNING'){const t=this.nearest();if(t)this.bolt(t.x)}return true}
  if(p.jumps===1){p.jumps=2;const t=this.en.find(e=>Math.abs(e.x-p.x)<110&&p.y<GY-10&&!e.tele);
   // v56 权六的回旋木人（world.js stStomp）：试炼里空中二段跳靠近木人 = 踏头，同一套弹起/踏字/震屏
   const tq=!t&&this.mode==='world'&&p.y<GY-10&&typeof stStomp==='function'?stStomp(this):null;
   if(tq){p.x=tq.x;p.y=GY-tq.h-4;p.vy=-560;p.vx=-p.face*200;p.st='STOMP';p.stD=p.stT=.38;p.inv=.5;SV.stats.stomp++;this.addCombo();this.score+=280;
    AU.counter();this.hitstop=.09;this.shake=14;this.punch(tq.x,GY-tq.h,1.06);this.sparks(tq.x,GY-tq.h,'#fde68a',24,500);this.ring(tq.x,GY-tq.h,'#fbbf24',90,4);this.stamp('踏',tq.x,GY-tq.h-50,'#fbbf24',50)}
   else if(t){p.x=t.x;p.y=GY-t.h-4;p.vy=-560;p.vx=-p.face*200;p.st='STOMP';p.stD=p.stT=.38;p.inv=.5;t.parried=true;if(t.st==='WINDUP'&&t.atk==='SWEEP')this.score+=200;if(!t.broken){t.st='STUN';t.stT=.9}
    let sp=t.boss?50:85;if(this.skills.has('light_1'))sp*=1.7;if(this.skills.has('gale_3'))p.phantom=3.5;if(this.school==='LIGHTNING')sp*=1.4;if(this.CH.has('crow')){sp*=1.6;p.em=Math.min(p.maxEm,p.em+1)}this.posture(t,sp);this.counters++;SV.stats.stomp++;this.rc.stomp=(this.rc.stomp||0)+1;this.addCombo();this.score+=280;
    AU.counter();this.hitstop=.09;this.shake=18;this.punch(t.x,GY-t.h,1.06);this.sparks(t.x,GY-t.h,'#fde68a',24,500);this.ring(t.x,GY-t.h,'#fbbf24',90,4);this.stamp('踏',t.x,GY-t.h-50,'#fbbf24',50);
    if(this.skills.has('light_1')||this.skills.has('light_2')||this.awaken==='LIGHTNING')this.bolt(t.x)}
   else{p.vy=-560;AU.play('swing4',.45,1.5);for(let i=0;i<10;i++){const a=i/10*Math.PI*2;this.parts.push({x:p.x,y:p.y-10,vx:Math.cos(a)*120,vy:Math.sin(a)*40,l:.35,ml:.35,c:'rgba(220,230,255,.6)',s:3,g:0})}
    if(this.skills.has('light_3')){this.ring(p.x,p.y-20,'#c084fc',130,4);this.zapArea(p.x,130,1.2)}}
   this.hud();return true}return false}
 dash(){const p=this.p;if(p.dashCd>0||this.busy())return false;const dir=IN.ax?Math.sign(IN.ax):p.face;p.face=dir;p.dashT=(this.skills.has('light_3')?.22:.17)*(this.CH.has('chime')?1.25:1);p.dashCd=.5*(this.CH.has('chime')?.6:1)*(this.school==='GALE'?.7:1);p.inv=Math.max(p.inv,.25);p.dodgeAt=this.time;p.galeCut=0;AU.play('swing2',.6,.8);AU.hiss(.25,1200,300,.25);if(p.ground)this.dust(p.x,10);if(this.skills.has('light_3'))this.zapArea(p.x,90,.8);return true}
 attack(){const p=this.p;if(this.busy())return;if(this.school==='GALE'&&(p.dashT>0||p.nmT>0)&&!p.galeCut){p.nmT=0;p.galeCut=1;this.galeSlash(140,1.2);return}const br=this.en.find(e=>e.broken&&Math.abs(e.x-p.x)<280);if(br){this.execute(br);return}
  if(p.st==='ATTACK'&&p.stT>p.stD*.45){p.atkBuf=.25;return}const t=this.nearest(240);if(t)p.face=t.x>=p.x?1:-1;else if(IN.ax)p.face=Math.sign(IN.ax);const W=this.W_;
  p.cstep=p.cstep%W.combo+1;p.cT=.85;const spd=(this.skills.has('gale_1')?.8:1)/W.spd;const fin=p.cstep===W.combo;p.st='ATTACK';p.stD=p.stT=(fin?.32:.24)*spd;p.vx+=p.face*(fin?300:200)*(W.set==='spear'?.7:1);p.pendHit=.05*spd;p.airAtk=!p.ground;
  AU.swing(Math.min(4,p.cstep-1));if(W.id==='odachi')AU.tone(90,.2,'sine',.4,50);for(let i=0;i<3;i++)this.after.push({x:p.x-p.face*i*14,y:p.y,f:'_12',face:p.face,a:.35-i*.1,c:this.pathCol()});
  this.slashes.push({x:p.x,y:p.y,face:p.face,step:W.set==='spear'&&!fin?5:(p.cstep-1)%3+1,t:0,d:Math.max(.26,p.stD*1.1),col:p.fire?'#fb923c':this.pathCol(),big:fin||W.id==='odachi',R:W.reach*.72});
  if(W.sweepBack)this.slashes.push({x:p.x,y:p.y,face:-p.face,step:2,t:0,d:.26,col:this.pathCol(),big:false,R:W.reach*.5});
  if(this.awaken==='GALE')this.wave_(p.face,'#22d3ee',2);else if(this.skills.has('gale_2'))this.wave_(p.face,'#22d3ee',1)}
 doHit(){const p=this.p,W=this.W_,fin=p.cstep===W.combo,reach=W.reach*(fin?1.15:1);let any=false;for(const e of this.en.slice()){if(e.tele)continue;const dx=(e.x-p.x)*p.face;if((dx>=-30&&dx<=reach+e.w*.5)||(W.sweepBack&&dx<0&&dx>=-reach*.6)){any=true;this.hitEnemy(e)}}if(this.mode==='world'&&typeof bamHit==='function'&&bamHit(this,reach,fin))any=true;if(this.mode==='world'&&typeof aoHit==='function'&&aoHit(this,reach))any=true;if(!any)this.shake=Math.max(this.shake,2)}
 hitEnemy(e,o={}){const p=this.p,W=this.W_,fin=p.cstep===W.combo;if(e.clone){this.poof(e);return}
  const back=e.face===p.face;
  if(e.shield&&!e.broken&&e.st!=='STUN'&&!back&&!o.force){this.ring(e.x-e.face*-14,GY-55,'#c9a36a',40,3);this.sparks(e.x+e.face*14,GY-55,'#ffd9a0',10,350);AU.block();this.posture(e,6*W.post);this.text(e.x,GY-e.h-30,'被盾挡住','#d6b98a',.8);return}
  if(e.boss&&e.st==='WINDUP'&&!e.broken&&Math.random()<.3&&e.atk==='NORMAL'){this.ring(e.x,GY-60,'#94a3b8',50,3);this.sparks(e.x-e.face*10,GY-60,'#fff',12,400);AU.block();this.posture(e,8);return}
  e.hc=(e.hc||0)+1;e.hcT=1.3;
  if(!o.force&&!e.broken&&e.st!=='STUN'&&!e.clone&&(e.guardT>0||e.hc>=(e.boss?(e.phase3?1:2):3))){if(!(e.guardT>0))e.guardT=.9;e.hc=0;this.sparks(e.x-e.face*-12,GY-60,'#e5e7eb',14,420);this.ring(e.x,GY-60,'#cbd5e1',46,3);AU.block();AU.tone(1800,.08,'triangle',.06);p.post=Math.min(p.maxPost,p.post+10);p.vx=-p.face*160;this.text(e.x,GY-e.h-30,'被格开！先弹刀','#cbd5e1',.8);
   if(e.st==='APPROACH'||e.st==='HURT'||e.st==='RECOVER'){e.face=p.x>=e.x?1:-1;const mk=e.moves&&(Array.isArray(e.moves)?e.moves.length&&pick(e.moves):wpick(e.moves));if(mk&&MOVES[mk]&&MOVES[mk][0].k!=='ACT'){e.seq=MOVES[mk];e.si=0;this.beginStep(e);e.wD*=e.phase3?.55:e.boss?.65:.75;if(e.boss)this.text(e.x,GY-e.h-40,'反击！','#fca5a5',.8)}}return}
  let crit=(fin&&this.skills.has('gale_1'))||p.phantom>0||Math.random()<.2+(W.crit||0);if(p.smkT>this.time){p.smkT=0;if(!crit){crit=true;this.text(e.x,GY-e.h-44,'硝烟 · 会心','#fdba74',.8)}}let dmg=(fin?1.5:1)*this.dmgMul*(o.mul||1);if(crit)dmg*=fin&&this.skills.has('gale_1')?2.2:1.8;if(back&&W.back)dmg*=W.back;if(this.skills.has('shura_3')&&p.hp<=2)dmg*=1.6;if(p.airAtk&&this.skills.has('shura_4'))dmg*=2;if(this.shuraT>0)dmg*=1.5;if(this.school==='SHURA'&&p.hp<=Math.ceil(p.maxHp/2))dmg*=1.2;if(p.phantom>0)dmg*=1.5;
  e.flash=.07;e.hp-=dmg;let pd=(e.boss?12:26)*(fin?1.4:1)*W.post*(p.airAtk&&this.school==='LIGHTNING'?1.4:1)+(o.post||0);if(this.skills.has('shura_3')&&p.hp<=2)pd*=1.6;this.posture(e,pd);e.vx=p.face*(e.boss?80:200);if(!e.boss&&e.st!=='WINDUP'&&!e.broken){e.st='HURT';e.stT=.22}
  if(p.fire)e.burn=3.5;this.addCombo();this.score+=Math.floor((80+this.combo*10)*(crit?1.5:1));p.hits++;if(this.CH.has('thunder')&&p.hits%8===0)this.bolt(e.x);
  AU.hit(crit||e.broken);this.hitstop=Math.max(this.hitstop,(fin?.1:crit?.08:.06)*(W.id==='odachi'?1.35:1));this.shake=Math.max(this.shake,fin?9:5);this.kx+=p.face*(fin?7:4)*(W.id==='odachi'?1.4:1);if(fin||crit)this.punch(e.x,GY-50,fin?1.05:1.03);vib(fin?[18]:[8]);
  this.cuts.push({x:e.x,y:GY-e.h*.55,a:(p.cstep%2?-.55:.55)+rand(-.2,.2),L:e.h*.42,l:.16,ml:.16,c:p.fire?'#fb923c':this.pathCol()});if(!e.boss)e.vx=p.face*(fin?320:200);this.rc.hits=(this.rc.hits||0)+1;
  const hx=e.x-p.face*8,hy=GY-e.h*.55;this.bloodFx(hx,hy,p.face,crit?1.2:.85);this.sparks(hx,hy,p.fire?'#fb923c':this.pathCol(),crit?16:9,450);if(SV.set.nums)this.num(e.x,GY-e.h-14,Math.round(dmg*10),crit);
  if(p.phantom>0)this.after.push({x:e.x-p.face*40,y:GY,f:'_25',face:p.face,a:.5,c:'#22d3ee'});
  if(e.hp<=0)this.kill(e,false);else if(e.broken)this.text(e.x,GY-e.h-40,'架势崩坏！按「斩」处决','#ef4444',1)}
 posture(e,v){if(e.clone)return;e.post=Math.min(e.maxPost,e.post+v);if(e.post>=e.maxPost&&!e.broken){e.broken=true;e.st='BROKEN';e.stT=4.5;e.brkD=4.5;e.vx=0;e.tele=false;e.alpha=1;AU.tone(70,.5,'sine',.8,30);AU.play('heavyclash',.7,.7);this.stamp('崩',e.x,GY-e.h-30,'#ef4444',40)}}
 art(){const p=this.p;if(this.busy())return;if(this.school){this.schoolArt();return}if(p.em<=0){this.text(p.x,p.y-120,'灵符不足（处决可补充）','#94a3b8',.9);return}p.em--;const n=this.nearest();p.face=IN.ax?Math.sign(IN.ax):(n?Math.sign(n.x-p.x)||p.face:p.face);p.st='ATTACK';p.cstep=this.W_.combo;p.stD=p.stT=.34;p.pendHit=.06;p.art=.4;
  const col=this.awaken?PATHS[this.awaken].color:'#f43f5e';AU.play('draw',.9,1.2);AU.swing(2);this.shake=10;this.flash=.18;this.flashC=col;this.wave_(p.face,col,2.6,true);this.slashes.push({x:p.x,y:p.y,face:p.face,step:4,t:0,d:.4,col,big:true,R:120});this.stamp('奥義',p.x,p.y-130,col,36);
  if(this.skills.has('light_2')||this.awaken==='LIGHTNING'){const t=this.nearest();if(t)this.bolt(t.x)}if(this.awaken==='SHURA'||this.skills.has('shura_1'))this.fireRing(p.x+p.face*60);this.hud()}
 schoolArt(){const p=this.p,sc=this.school,col=PATHS[sc].color;if(p.em<=0){this.text(p.x,p.y-120,'灵符不足（处决可补充）','#94a3b8',.9);return}
  if(sc==='SHURA'&&p.hp<=1){this.text(p.x,p.y-120,'血不足以献祭','#fca5a5',.9);return}
  p.em--;this.rc.art=(this.rc.art||0)+1;this.smAdd(1);const n=this.nearest(400);if(IN.ax)p.face=Math.sign(IN.ax);else if(n)p.face=n.x>=p.x?1:-1;
  this.stamp(SCHOOL[sc].art,p.x,p.y-140,col,30);if(this.mode==='world'&&typeof aoArt==='function')aoArt(this,sc);
  if(sc==='PARRY'){p.st='DEFLECT';p.stD=p.stT=1.1;p.defW=1.1;p.stance=1.1;p.inv=Math.max(p.inv,.2);AU.play('draw',.8,.85,0,.3);this.ring(p.x,p.y-50,col,90,4);for(const pr of this.proj)if(pr.own==='e'&&pr.parry&&Math.abs(pr.x-p.x)<260)this.reflect(pr)}
  else if(sc==='GALE'){this.galeSlash(260,1.6)}
  else if(sc==='SHURA'){p.hp--;this.shuraT=7;AU.play('heavy',.8,.7,0,.4);AU.thump(50,.7,.8);this.ring(p.x,p.y-50,col,160,8);for(let i=0;i<30;i++)this.parts.push({x:p.x+rand(-30,30),y:p.y-rand(0,100),vx:rand(-60,60),vy:rand(-200,-60),l:.8,ml:.8,c:pick(['#f43f5e','#fb923c','#7f1d1d']),s:rand(2,5),g:-40,add:1})}
  else if(sc==='LIGHTNING'){p.vy=-820;p.ground=false;p.jumps=2;p.plunge=1;p.inv=Math.max(p.inv,.6);AU.whoosh();this.dust(p.x,10)}
  this.hud()}
 galeSlash(dist,mul){const p=this.p,sx=p.x,tx=clamp(p.x+p.face*dist,this.L()+30,this.R()-30);AU.play('draw',.9,1.15);AU.swing(3);p.inv=Math.max(p.inv,.45);p.cstep=this.W_.combo;
  for(let i=0;i<9;i++){const t=i/9;this.after.push({x:sx+(tx-sx)*t,y:p.y,f:'_12',face:p.face,a:.7*(1-t*.6),c:PATHS.GALE.color})}
  const lo=Math.min(sx,tx)-20,hi=Math.max(sx,tx)+20;if(this.mode==='world'&&typeof aoGale==='function')aoGale(this,lo,hi);let k=0;for(const e of this.en.slice()){if(e.tele||e.x<lo||e.x>hi)continue;k++;setTimeout(()=>{if(this.en.includes(e))this.hitEnemy(e,{force:1,mul,post:40})},70*k)}
  p.x=tx;p.st='ATTACK';p.stD=p.stT=.28;this.slashes.push({x:p.x,y:p.y,face:p.face,step:4,t:0,d:.32,col:PATHS.GALE.color,big:true,R:110});this.kx+=p.face*6}
 /* --- 忍具 & 药 --- */
 swapTool(){if(this.tools.length<2)return;this.ti=(this.ti+1)%this.tools.length;AU.tone(800,.05,'square',.05);this.hud()}
 useTool(){const p=this.p;if(this.busy()&&p.umb<=0)return;const T=TOOLS.find(t=>t.id===this.tools[this.ti]);if(!T)return;if(p.em<T.cost){this.text(p.x,p.y-120,'灵符不足','#94a3b8',.9);return}p.em-=T.cost;const n=this.nearest(500);if(n&&T.id!=='smoke')p.face=n.x>=p.x?1:-1;const f=p.face;
  switch(T.id){
   case'shuriken':this.proj.push({x:p.x+f*20,y:p.y-60,vx:f*700,vy:0,kind:'pshur',own:'p',dmg:.7,rot:0});AU.play('swing3',.6,1.7);break;
   case'kunai':for(let i=-2;i<=2;i++)this.proj.push({x:p.x+f*20,y:p.y-60,vx:f*650*Math.cos(i*.12),vy:650*Math.sin(i*.12),kind:'kunai',own:'p',dmg:.55,rot:0});AU.play('swing3',.7,1.9);break;
   case'firecracker':AU.bang();for(let i=0;i<40;i++)this.parts.push({x:p.x+f*60,y:p.y-50,vx:f*rand(50,400),vy:rand(-300,100),l:rand(.3,.7),ml:.7,c:pick(['#fde047','#f43f5e','#22d3ee','#a3e635','#fff']),s:rand(2,4),g:300,add:1});this.flash=.15;this.flashC='#fde68a';
    for(const e of this.en)if((e.x-p.x)*f>-30&&Math.abs(e.x-p.x)<190&&!e.broken){e.st='STUN';e.stT=e.boss?.6:1.5;e.parried=true;this.text(e.x,GY-e.h-20,'惊!','#fde047',.9)}break;
   case'hook':if(n){p.hookT=.16;p.hookTgt=n;p.inv=.4;AU.whoosh();p.face=n.x>=p.x?1:-1}else p.em+=T.cost;break;
   case'smoke':p.smoke=2.2;p.inv=Math.max(p.inv,2.2);AU.hiss(.8,300,100,.5,'lowpass');for(let i=0;i<40;i++)this.parts.push({x:p.x+rand(-40,40),y:p.y-rand(0,90),vx:rand(-40,40),vy:rand(-30,10),l:rand(1,2),ml:2,c:'rgba(180,180,190,.5)',s:rand(10,20),g:0,smoke:1});break;
   case'umbrella':p.umb=1.5;p.st='IDLE';AU.play('block',.8,.7);break;
   case'poison':this.clouds.push({x:p.x+f*80,life:5,r:80});AU.hiss(.6,800,200,.4);break;
   case'flame':p.flame=1;AU.play('boom',.5,.6);break}
  this.hud()}
 heal(){const p=this.p;if(this.busy()||p.gourd<=0||p.hp>=p.maxHp)return;p.gourd--;p.st='HEAL';p.stD=p.stT=.7;p.healT=.7;AU.tone(500,.4,'sine',.15,900);this.hud()}

 /* --- 远程/范围 --- */
 wave_(dir,col,pow,big){this.waves.push({x:this.p.x+dir*30,y:this.p.y-52,vx:dir*(big?760:880),dir,col,pow,life:big?.8:.6,hit:new Set(),big})}
 bolt(x){AU.thunder();this.shake=Math.max(this.shake,10);this.flash=Math.max(this.flash,.2);this.flashC='#e9d5ff';const pts=[];let cx=x+rand(-30,30);for(let y=-10;y<=GY;y+=22){cx+=rand(-18,18);pts.push([cx,y])}pts.push([x,GY]);this.bolts.push({x,pts,life:.35});this.ring(x,GY,'#c084fc',110,5);this.sparks(x,GY-6,'#e9d5ff',22,500);
  for(const e of this.en.slice())if(Math.abs(e.x-x)<85){if(e.clone){this.poof(e);continue}e.hp-=2.2;this.posture(e,45);if(!e.broken){e.st='STUN';e.stT=.75}e.flash=.15;if(e.hp<=0)this.kill(e,false)}}
 thunderDrop(x){if(this.mode==='world'&&typeof aoSlam==='function')aoSlam(this,x);AU.thunder();AU.thump(45,.9,.7);this.shake=Math.max(this.shake,14);this.flash=.22;this.flashC='#e9d5ff';for(const d of[-110,0,110]){const bx=x+d;const pts=[];let cx=bx;for(let y=-10;y<=GY;y+=22){cx+=rand(-14,14);pts.push([cx,y])}pts.push([bx,GY]);this.bolts.push({x:bx,pts,life:.4})}this.ring(x,GY-10,'#c084fc',180,8);this.dust(x,18);
  for(const e of this.en.slice())if(Math.abs(e.x-x)<180){if(e.clone){this.poof(e);continue}e.hp-=2.6*this.dmgMul;this.posture(e,e.boss?40:70);if(!e.broken){e.st='STUN';e.stT=e.boss?.7:1.3}e.flash=.1;if(e.hp<=0)this.kill(e,false)}}
 zapArea(x,r,dmg){for(const e of this.en.slice())if(Math.abs(e.x-x)<r){if(e.clone){this.poof(e);continue}e.hp-=dmg;this.posture(e,20);e.flash=.1;this.sparks(e.x,GY-40,'#c084fc',8,300);if(e.hp<=0)this.kill(e,false)}}
 fireRing(x){AU.boom();this.ring(x,GY-30,'#fb923c',150,8);for(let i=0;i<30;i++)this.parts.push({x:x+rand(-40,40),y:GY-rand(0,40),vx:rand(-200,200),vy:rand(-300,-50),l:rand(.4,.8),ml:.8,c:pick(['#fb923c','#f97316','#fde047','#ef4444']),s:rand(3,7),g:-80,add:1});for(const e of this.en.slice())if(Math.abs(e.x-x)<150){if(e.clone){this.poof(e);continue}e.hp-=1.5;e.burn=3;this.posture(e,25);if(e.hp<=0)this.kill(e,false)}}
 hazard(x,type,delay,track){this.hz.push({x,type,delay,track,w:type==='breath'?170:type==='ice'?60:type==='bolt'?70:80,life:type==='breath'?1.2:.5,erupt:false,tick:0})}
 execute(e){const p=this.p;const sx=p.x,dir=e.x>=p.x?1:-1,dx=clamp(e.x+dir*80,this.L()+40,this.R()-40);for(let i=0;i<7;i++){const t=i/7;this.after.push({x:sx+(dx-sx)*t,y:GY,f:'_12',face:dir,a:.7*(1-t),c:'#e11d48'})}
  p.x=dx;p.y=GY;p.face=-dir;p.st='EXECUTE';p.stD=p.stT=.55;p.inv=.8;p.hp=Math.min(p.maxHp,p.hp+(this.CH.has('blood')?2:1));p.post=0;p.em=Math.min(p.maxEm,p.em+(this.skills.has('gale_4')?2:1));SV.stats.exec++;this.smAdd(1);
  AU.exec();vib([50,30,90]);this.hitstop=.16;this.slowmo(.6,.2);this.flash=.35;this.flashC='#e11d48';this.shake=16;this.kx+=dir*9;this.rc.exec=(this.rc.exec||0)+1;if(e.elite)this.rc.elite=(this.rc.elite||0)+1;this.cuts.push({x:e.x,y:GY-e.h*.6,a:-.4,L:e.h*.8,l:.3,ml:.3,c:'#e11d48'});this.punch(e.x,GY-50,1.14);this.cine=.55;
  this.stamp(e.boss?'絶命斬':'斬',e.x,GY-150,'#e11d48',e.boss?64:78);for(let k=0;k<3;k++)this.bloodFx(e.x,GY-e.h*.6,dir,1.6,true);this.decal(e.x,2.2);
  if(this.awaken==='SHURA'){this.ring(e.x,GY-45,'#f43f5e',this.W*.7,10);AU.boom();for(const o of this.en.slice())if(o!==e){o.hp-=4;o.burn=4;if(o.hp<=0)this.kill(o,false)}}
  if(!(e.boss&&e.lives>1))this.score+=e.boss?3000:550;this.kill(e,true);this.hud()}
 poof(e){const i=this.en.indexOf(e);if(i>=0)this.en.splice(i,1);for(let k=0;k<20;k++)this.parts.push({x:e.x+rand(-20,20),y:GY-rand(10,100),vx:rand(-60,60),vy:rand(-60,10),l:.8,ml:.8,c:'rgba(160,140,220,.5)',s:rand(6,12),g:0,smoke:1});AU.hiss(.3,900,300,.3)}
 kill(e,exec,silent){const i=this.en.indexOf(e);if(i<0)return;
  if(e.drill&&!silent){e.broken=false;e.post=0;e.hp=e.maxHp;e.st='STUN';e.stT=1.3;e.vx=-e.face*200;if(this.dr)this.dr.brk++;this.text(e.x,GY-e.h-70,'演武 · 气力复原','#fde68a',1.3);this.hud();return}
  if(e.duel&&e.lives>1&&!silent&&window.duelP2){e.lives--;e.broken=false;e.post=0;e.st='STUN';e.stT=1.6;e.hp=e.maxHp;e.vx=-e.face*200;duelP2(this,e);this.hud();return}
  if(e.boss&&e.lives>1&&!silent){e.lives--;e.broken=false;e.post=0;e.st='STUN';e.stT=1.4;e.hp=e.maxHp;e.vx=-e.face*200;const BB=BOSSES[e.bk];const ph=(e.maxLives||2)-e.lives+1;e.phase=ph;if(BB&&BB.p2&&!e.phase2){e.phase2=true;e.moves=BB.p2;e.wd*=.88;e.sp*=1.12;if(e.bk==='saint')this.wd=Object.assign({},this.wd,{moon:'red'});if(window.bossP2Talk)bossP2Talk(e.bk)}
   else if(ph>=3&&!e.phase3){e.phase3=true;const FZ=typeof FINALE!=='undefined'&&FINALE[e.bk]&&MOVES[e.bk+'_fin']?e.bk+'_fin':null;e.fin=FZ;if(!FZ&&!MOVES[e.bk+'_chain']){const p2k=Object.keys(BB&&BB.p2||{});const A=MOVES[p2k[0]]||MOVES.combo3,Bm=MOVES[p2k[1]]||MOVES.thrust;MOVES[e.bk+'_chain']=A.concat(Bm.map(st=>Object.assign({},st,{wd:(st.wd||1)*.75})),[{k:'THRUST',wd:.5,dmg:2}]);if(MN[e.bk])MN[e.bk][e.bk+'_chain']='终式·修罗连环'}const pm=BB&&BB.p2||e.moves;e.moves=Object.assign({},Array.isArray(pm)?Object.fromEntries(pm.map(m=>[m,1])):pm,{[FZ||e.bk+'_chain']:3});e.wd*=.86;e.sp*=1.15;e.maxPost*=1.12;e.stT=1.8;this.text(e.x,GY-e.h-60,'——怒——','#ff3b3b',1.6);for(let i=0;i<3;i++)this.ring(e.x,GY-e.h*.5,'#ef4444',160+i*60,6)}
   this.stamp(e.lives<=1?'终之型':ph>=3?'三之型':'二之型',this.cx(),LH*.4,'#e11d48',56);AU.danger();this.flash=.3;this.flashC='#e11d48';this.score+=1500;this.hud();return}
this.en.splice(i,1);if(e.clone)return;if(!silent)this.smAdd(e.boss?10:e.named?6:e.elite?3:1);this.killed++;this.runKills++;this.rc.kills=(this.rc.kills||0)+1;if(this.shuraT>0&&Math.random()<.5&&this.p.hp<this.p.maxHp){this.p.hp++;this.text(this.p.x,this.p.y-120,'+1 血祭','#f43f5e',1)}if(this.mode==='world')worldKill(this,e);AU.chain=0;this.corpses.push({x:e.x,face:e.face,v:e.v,sc:e.sc,t:0,exec,vx:-e.face*(exec?60:140)});
  SV.stats.kills++;const ck=e.boss?'B_'+e.bk:e.type;SV.codex[ck]=SV.codex[ck]||{seen:1,k:0};SV.codex[ck].k++;
  if(silent)return;
  this.soul(e.x,GY-50,(e.boss?160:exec?48:32)*(e.elite?1.6:1));this.soulRun+=Math.round((e.boss?150:exec?14:9)*(e.elite?2:1)*this.diff.soul);if(!exec){this.bloodFx(e.x,GY-e.h*.5,-e.face,1.1);this.decal(e.x,1.2)}
  if(e.bomb)this.explode(e.x,true);
  if(this.skills.has('shura_2')){this.ring(e.x,GY-45,'#fb923c',150,6);AU.boom();for(const o of this.en.slice())if(Math.abs(o.x-e.x)<150){o.hp-=1.8;this.posture(o,35);if(o.hp<=0)this.kill(o,false)}}
  if(e===this.boss){this.boss=this.en.find(x=>x.boss)||null;if(this.boss)$('bossName').textContent=this.boss.name;else $('boss').classList.add('hide');this.slowmo(1.2,.25)}
  this.hud()}
 explode(x,enemyOnly){AU.boom();this.shake=Math.max(this.shake,14);this.ring(x,GY-30,'#fb923c',110,8);for(let i=0;i<40;i++)this.parts.push({x:x+rand(-20,20),y:GY-rand(10,60),vx:rand(-300,300),vy:rand(-400,-50),l:rand(.4,.9),ml:.9,c:pick(['#fb923c','#f97316','#fde047','#444']),s:rand(3,8),g:400,add:1});
  for(const o of this.en.slice())if(Math.abs(o.x-x)<100&&!o.bomb){o.hp-=2;this.posture(o,30);if(o.hp<=0)this.kill(o,false)}if(!enemyOnly&&Math.abs(this.p.x-x)<95)this.damage(1,'BOOM',{x});if(this.vill&&Math.abs(this.vill.x-x)<95){this.vill.hp-=2;this.vill.flash=.3}}
 /* v47 神闪：闪避的无敌帧里恰好躲过一次真实攻击（刀、枪、铁炮、擒拿、下段、爆炸；不含地火）→ 短暂慢动作 + 白色残影，架势回复、闪避冷却清零；疾风流随后 0.6 秒内按斩仍可拔刀突斩。每次闪避最多触发一次 */
 nearMiss(type,from){const p=this.p;if(type==='FIRE'||p.dodgeAt==null||p.nmAt===p.dodgeAt||this.time-p.dodgeAt>.36||p.dead)return;p.nmAt=p.dodgeAt;
  p.post=Math.max(0,p.post-25);p.dashCd=0;if(this.CH.has('smoke'))p.smkT=this.time+1.5;p.nmT=this.school==='GALE'?.6:0;if(p.nmT)p.galeCut=0;this.score+=120;this.addCombo();SV.stats.dodge=(SV.stats.dodge||0)+1;this.rc.dodge=(this.rc.dodge||0)+1;
  this.slowmo(.3,.35);this.hitstop=Math.max(this.hitstop,.05);this.shake=Math.max(this.shake,4);AU.whoosh();AU.tone(1180,.22,'sine',.025,1560);vib([12,20,12]);
  const fx=from&&from.x!=null?from.x:p.x+p.face*60,dir=Math.sign(p.x-fx)||-p.face;for(let i=1;i<=3;i++)this.after.push({x:p.x+dir*i*-16,y:p.y,f:'_12',face:p.face,a:.75-i*.15,c:'#e0f2fe'});
  this.ring(p.x,p.y-55,'#e0f2fe',70,3);this.stamp('神闪',p.x,p.y-150,'#e0f2fe',34);this.text(p.x,p.y-118,this.school==='GALE'?'架势回复 · 斩！':'架势回复 · 闪避就绪','#bae6fd',.9);
  if(SV.stats.dodge===1&&typeof toast==='function')toast('<b style="color:#bae6fd">神闪</b> · 闪避恰好躲过攻击：架势回复，闪避冷却清零'+(this.school==='GALE'?'，随后按斩拔刀突斩':''));this.hud()}
 damage(dmg,type,from){const p=this.p;if(p.inv>0||p.dashT>0||p.hookT>0){this.nearMiss(type,from);return}
  if(p.umb>0){AU.block();this.sparks(p.x+p.face*20,p.y-60,'#fca5a5',14,400);this.ring(p.x+p.face*20,p.y-60,'#ef4444',50,4);p.vx=-p.face*120;return}
  if(p.shield){p.shield=false;p.shieldCd=6;p.inv=.8;const n=this.nearest();if(n)this.bolt(n.x);this.text(p.x,p.y-120,'雷神护体！','#c084fc',1.1);return}
  if(p.st==='DEFLECT'&&(type==='NORMAL'||type==='THRUST')){AU.block();p.post+=30;p.vx=-p.face*220;this.shake=Math.max(this.shake,8);this.sparks(p.x+p.face*22,p.y-55,'#cbd5e1',10,350);this.text(p.x,p.y-115,'格挡（架势上升）','#94a3b8',.85);
   if(p.post>=p.maxPost){p.post=0;this.text(p.x,p.y-140,'架势崩坏！','#ef4444',1.2);p.st='IDLE';p.hurtT=.6}else{this.hud();return}}
  dmg=dmg*this.diff.dmg+(this.CH.has('onimask')?1:0);if(this.opt.mod==='onehit')dmg=99;
  p.hp-=dmg;this.lastHit={type,name:(from&&from.name)||'',pk:(from&&from.pk)||(from&&from.charge>0?'charge':''),boss:!!(from&&from.boss)};this.stTook+=dmg;this.rc.took=(this.rc.took||0)+dmg;p.inv=1.1;p.hurtT=.32;p.healT=0;if(p.st==='HEAL')p.st='IDLE';p.vx=(from?Math.sign(p.x-from.x)||-p.face:-p.face)*300;p.vy=p.ground?-180:p.vy;if(p.st!=='EXECUTE')p.st='IDLE';this.combo=0;AU.chain=0;AU.hurt();vib([70,40,90]);this.flash=.4;this.flashC='#b91c1c';this.shake=12;this.hitstop=Math.max(this.hitstop,.07);this.bloodFx(p.x,p.y-60,from?Math.sign(p.x-from.x)||1:-p.face,1);
  const msg={SWEEP:'下段！要跳起来',GRAB:'被擒拿！只能闪开',GUN:'铁炮！要闪避或跳起',BOOM:'被炸到了',FIRE:'被烧到了'}[type]||'受创';this.text(p.x,p.y-120,msg,type==='SWEEP'?'#fbbf24':'#ef4444',1.1);
  this.pHitN=(this.pHitN||0)+1;if(this.dr&&this.mode==='drill'){this.dr.hit++;if(p.hp<=0){p.hp=p.maxHp;p.inv=1.8;p.post=0;this.text(p.x,p.y-150,'演武 · 气血复原','#86efac',1.3)}}
  if(p.hp<=0&&p.undying){p.undying=0;p.hp=1;p.inv=2;this.stamp('不屈',p.x,p.y-120,'#fde68a',48);AU.awaken()}
  this.hud();if(p.hp<=0){p.hp=0;p.dead=true;this.slowmo(1.2,.25);this.stageLose('刀 折 魂 散')}}
 addCombo(){this.combo++;this.comboT=2.5;if(this.rc&&this.combo>(this.rc.maxc||0))this.rc.maxc=this.combo;if(this.combo>this.maxCombo)this.maxCombo=this.combo;if(this.combo>this.stMaxCombo)this.stMaxCombo=this.combo}
 pathCol(){return this.awaken?PATHS[this.awaken].color:this.school?PATHS[this.school].color:'#e9f5ff'}

 /* ---------- 经验与升级 ---------- */
 smAdd(n){const k=this.school;if(!k||!(n>0)||this.mode==='hub'||this.mode==='drill')return;const r0=smRank(k);SV.sm[k]=smXP(k)+n;this.smRun=(this.smRun||0)+n;const r1=smRank(k);
  if(r1>r0){saveSV();AU.awaken();const c=PATHS[k].color;this.text(this.p.x,this.p.y-150,'修为 · '+SMR[r1].n,c,1.4);if(typeof toast==='function')toast(`<b style="color:${c}">${PATHS[k].name} · 修为「${SMR[r1].n}」</b> · ${smGift(k,r1)}（下一局起）`)}}
 soul(x,y,xp){const n=Math.min(8,Math.max(3,Math.floor(xp/12)));for(let i=0;i<n;i++){const a=-Math.PI/2+rand(-.9,.9),s=rand(140,340);this.orbs.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,xp:xp/n*this.xpMul,age:0})}}
 gain(x){if(this.mode==='drill')return;this.xp+=x;if(this.xp>=this.xpNext&&this.state==='PLAY'){this.xp-=this.xpNext;this.level++;this.xpNext=Math.floor(this.xpNext*1.27);this.levelUp()}this.hud()}
 levelUp(){const pool=SKILLS.filter(s=>!this.skills.has(s.id)).sort(()=>Math.random()-.5);let ch=pool.slice(0,3);if(this.school){const mine=pool.filter(s=>s.path===this.school),oth=pool.filter(s=>s.path!==this.school);ch=mine.slice(0,2).concat(oth).slice(0,3)}let k=0;while(ch.length<3)ch.push(EXTRA[k++%3]);
  this.state='LVL';const box=$('cards');box.innerHTML='';{const hn=document.querySelector('#lvl .hint');if(hn)hn.textContent=this.school&&(this.awkN||4)<4?'宗师修为：本流派集齐 '+this.awkN+' 卷即觉醒（他流派仍需 4 卷）':'同一流派集齐 4 卷，觉醒终极奥义'}
  ch.forEach(s=>{const P=s.path?PATHS[s.path]:{color:'#94e2b8',name:'补给',ult:''};const tier=s.path?this.pc[s.path]:0;const AN=s.path===this.school?this.awkN||4:4,will=s.path&&tier+1===AN&&!this.awaken;const c=document.createElement('button');c.className='card';c.style.setProperty('--c',P.color);
   c.innerHTML=`<div class="top"><div class="big">${icon(s.icon)}</div><div><h3 class="serif">${s.name}</h3><div class="path">${s.path?icon(P.icon,'font-size:13px'):''}${P.name}${s.path?' '+(tier+1)+'/'+AN:''}</div>${s.path?`<div class="pips">${[...Array(AN).keys()].map(i=>`<i class="${i<=tier?'on':''}"></i>`).join('')}</div>`:''}</div></div><p>${s.desc}</p>${will?`<div class="ult">★ 选择即觉醒【${P.ult}】：${P.desc}</div>`:s.path?`<div style="font-size:10px;color:#888">终极奥义：${P.ult}</div>`:''}`;
   c.onclick=()=>this.pickSkill(s);box.appendChild(c)});$('lvl').classList.remove('hide');AU.awaken()}
 pickSkill(s){const p=this.p;if(s.id==='heal'){p.hp=p.maxHp;p.gourd++}else if(s.id==='emb')p.em=p.maxEm;else if(s.id==='soul')this.soulRun+=120;else{this.skills.add(s.id);this.pc[s.path]++;
  if(s.id==='parry_3')p.maxPost+=40;if(s.id==='gale_4'){p.maxEm+=3;p.em=p.maxEm}if(s.id==='shura_1')p.fire=true;if(s.id==='shura_3'){p.maxHp++;p.hp++}if(s.id==='light_4')p.shield=true;
  if(this.pc[s.path]>=(s.path===this.school?this.awkN||4:4)&&!this.awaken){this.awaken=s.path;SV.stats.awaken++;if(!SV.stats.awakenSet.includes(s.path)){SV.stats.awakenSet.push(s.path);SV.stats.awakenAll=SV.stats.awakenSet.length}const c=PATHS[s.path].color;AU.awaken();this.flash=.4;this.flashC=c;this.shake=12;this.ring(p.x,p.y-50,c,this.W*.6,10);this.ring(p.x,p.y-50,'#fff',200,4);this.stamp('覚醒',this.cx(),LH*.4,c,70);this.text(this.cx(),LH*.55,PATHS[s.path].ult,c,1.6)}}
  $('lvl').classList.add('hide');this.state='PLAY';AU.parry(3);this.hud()}

 /* ---------- 敌人 ---------- */
 spawn(type,o={}){const side=o.side||(Math.random()<.65?1:-1);const x=o.x!=null?o.x:side>0?this.camX+this.W+50:this.camX-50;
  if(!type){const pool=this.mode==='story'?this.stageCfg.pool:(()=>{const w=this.wave,l=['RONIN'];if(w>=2)l.push('SHINOBI','ARCHER');if(w>=3)l.push('SPEAR','SHIELD');if(w>=4)l.push('ONI','BOMBER');if(w>=6)l.push('GUNNER','MONK');return l})();type=pick(pool.length?pool:['RONIN'])}
  const isB=type==='BOSS';const B=isB?BOSSES[o.bk]:ETYPES[type];const k=(isB?2.5:1+((this.mode==='story'?this.ci*3+this.si:this.wave)-1)*.08)*this.diff.hp*(o.hpMul||1);
  const elite=!isB&&(o.elite||Math.random()<((this.stageCfg&&this.stageCfg.elite)||(this.mode!=='story'?Math.min(.35,this.wave*.02):0))||this.opt.mod==='elite');
  const e={type,bk:o.bk,x,face:-side,vx:0,hp:Math.ceil(B.hp*k*(elite?1.8:1)),post:0,maxPost:B.post*(elite?1.6:1),sp:B.sp*(elite?1.1:1)*(this.opt.mod==='fast'?1.4:1),range:B.range,wd:B.wd*(this.opt.mod==='fast'?.75:1),h:B.h,w:50*B.sc,v:B.v,sc:B.sc*(elite?1.08:1),set:B.set,name:B.n,
   st:'APPROACH',stT:0,atk:'NORMAL',parried:false,broken:false,flash:0,burn:0,poison:0,rcd:rand(.8,2),boss:isB,anim:Math.random()*10,moves:B.moves,ranged:B.ranged,keep:B.keep,shield:B.shield,bomb:B.bomb,elite,lives:isB?(o.bk==='saint'?4:3):1,alpha:1,y:GY};
  e.maxHp=e.hp;e.maxLives=e.lives;if(isB)e.maxPost*=1.15;if(isB&&o.bk==='saint')e.hp=e.maxHp;
  if(!isB&&this.vill&&Math.random()<.45)e.tgt='v';this.see(type);this.en.push(e);return e}
 beginStep(e){if(e.drill&&e.si===0&&this.dr&&e.seq===MOVES[e.drill])this.drNew(e);const s=e.seq[e.si];e.step=s;e.atk=s.k;e.parried=false;e.wT=0;e.wD=e.wd*(s.wd||1)*this.diff.wd*(e.phase2?.85:1);
  if(e.fin&&!e.drill&&e.si===0&&e.seq===MOVES[e.fin])this.fzStart(e);
  if(s.act==='tele'){e.st='TELE';e.stT=.35;e.tele=true;AU.whoosh();return}e.st='WINDUP';e.feint=0;if(e.boss&&s.k!=='ACT'&&Math.random()<(e.phase2?.35:.18)+SV.diff*.08){e.feint=rand(.22,.42);e.feintAt=e.wD*rand(.4,.6)}
  if(s.k==='THRUST'||s.k==='SWEEP'||s.k==='GRAB'){AU.danger();this.dangerV=.6}if(s.flash)AU.tone(2200,.2,'sine',.08)}
 doAct(e,a){const p=this.p;
  if(a==='fire'){const n=3+(e.phase2?1:0);for(let i=0;i<n;i++)this.hazard(p.x+(i-(n-1)/2)*95+rand(-15,15),'fire',1+i*.12)}
  else if(a==='ice'){for(const d of[-80,0,80])this.hazard(p.x+d,'ice',.85+Math.abs(d)/400)}
  else if(a==='bolt'){for(let i=0;i<3;i++)this.hazard(p.x,'bolt',.9+i*.55,true)}
  else if(a==='fan'){for(const an of[-.18,0,.18]){const dx=p.x-e.x,dy=p.y-55-(GY-70),A=Math.atan2(dy,dx)+an;this.proj.push({x:e.x,y:GY-70,vx:Math.cos(A)*480,vy:Math.sin(A)*480,kind:'shuri',own:'e',src:e.name,parry:1,rot:0})}AU.play('swing3',.6,1.6)}
  else if(a==='clones'){for(const s of[-1,1]){const c=this.spawn('SHINOBI',{side:s});c.clone=true;c.v='clone';c.hp=1;c.life=8;c.ranged=null;c.moves=['combo2'];c.sc=1.1}AU.whoosh()}
  else if(a==='breath'){this.hazard(e.x+e.face*95,'breath',0);AU.play('boom',.6,.5)}
  else if(a==='bombers'){this.spawn('BOMBER',{side:1});this.spawn('BOMBER',{side:-1})}
  else if(a==='wave'){this.proj.push({x:e.x+e.face*30,y:GY-60,vx:e.face*560,vy:0,kind:'ewave',own:'e',src:e.name,parry:1,rot:0});AU.swing(2)}}
 strike(e){const s=e.step,p=this.p;e.st='STRIKE';e.stT=.22;
  if(s.k==='ACT'){this.doAct(e,s.act);e.stT=.35;return}
  e.vx=e.face*(s.k==='THRUST'?320:120);AU.play(e.set==='spear'?'swing4':'swing1',.55,rand(.85,1));if(s.flash){this.flash=Math.max(this.flash,.12);this.flashC='#cbd5e1'}
  if(s.act==='charge'){e.charge=.45;e.chargeHit=false;AU.whoosh();return}
  if(s.act==='shock'){this.shake=16;this.dust(e.x+e.face*60,16);for(const d of[-1,1])this.proj.push({x:e.x+d*40,y:GY-8,vx:d*380,vy:0,kind:'shock',own:'e',src:e.name,rot:0,life:1.4})}
  if(e.tgt==='v'&&this.vill){if(Math.abs(this.vill.x-e.x)<=e.range+26){this.vill.hp-=1;this.vill.flash=.3;this.bloodFx(this.vill.x,GY-55,e.face,.6);AU.hit(false)}return}
  if(e.parried||Math.abs(p.x-e.x)>e.range+26)return;
  if(s.k==='SWEEP'){if(p.y>=GY-24)this.damage(s.dmg||(e.boss?2:1),'SWEEP',e)}
  else if(s.k==='GRAB'){if(p.umb<=0&&p.inv<=0&&p.dashT<=0){this.damage(2,'GRAB',e);p.vx=-p.face*400}else if(p.umb<=0)this.nearMiss('GRAB',e)}
  else if(p.defW>0&&p.umb<=0){s.k==='THRUST'?this.mikiri(e):this.parry(e)}
  else this.damage(s.dmg||(e.boss&&s.k==='THRUST'?2:1),s.k,e)}
 // v31 群战轮攻：普通近战敌人轮流出手（同时最多 2 名，无间 3 名；有首领/名将在场时再少 1），其余在外圈持刀等候、按远近排开，不再挤成一团
 crowdy(e){return !e.boss&&!e.named&&!e.clone&&!e.ranged&&!e.bomb&&e.tgt!=='v'&&!(this.mode==='world'&&!e.aggro)}
 crowdPre(dt){const lord=this.en.some(o=>(o.boss||o.named)&&!o.clone&&o.hp>0);this.tokCap=Math.max(1,(this.diff===DIFFS[2]?3:2)-(lord?1:0));let busy=0,nx=null,nh=-1;
  for(const o of this.en){o.crowd=this.crowdy(o);const act=o.st==='WINDUP'||o.st==='STRIKE'||o.st==='TELE';if(o.tok&&!act&&o.st!=='RECOVER')o.tok=0;if(!o.crowd){o.hold=0;o.go=0;continue}
   if(o.st!=='APPROACH'){o.hold=0;o.holdT=0;o.go=0}if(act||o.tok||o.go)busy++;if(o.st==='APPROACH'&&o.hold&&o.holdT>nh){nh=o.holdT;nx=o}}
  this.tokBusy=busy;this.tokNext=nx}
 crowdHold(e,dist,spd,dt){const p=this.p;if(!e.crowd||p.smoke>0||p.dead){e.hold=0;e.go=0;return false}
  if(dist>e.range+150){e.hold=0;e.go=0;e.holdMv=0;return false}
  if(e.go){e.goT=(e.goT||0)+dt;e.holdMv=0;if(e.goT<2.5)return false;e.go=0}
  const full=this.tokBusy>=this.tokCap,nx=this.tokNext;
  if(!full){if(e.hold&&(!nx||nx===e||(nx.holdT-e.holdT)<=.25)){e.hold=0;e.holdT=0;e.go=1;e.goT=0;e.holdMv=0;this.tokBusy++;this.tokNext=null;return false}if(!e.hold&&!nx){e.holdMv=0;return false}}
  const sd=Math.sign(e.x-p.x)||1;let rk=0;for(const o of this.en)if(o!==e&&o.hold&&(Math.sign(o.x-p.x)||1)===sd&&Math.abs(o.x-p.x)<dist)rk++;
  const hd=e.range+46+rk*62;e.hold=1;e.holdT=(e.holdT||0)+dt;e.face=p.x>=e.x?1:-1;e.holdMv=0;
  if(dist>hd+10){e.x+=e.face*spd*dt;e.holdMv=1}else if(dist<hd-10){const nx=e.x-e.face*spd*.55*dt;if(nx>this.camX+30&&nx<this.camX+this.W-30){e.x=nx;e.holdMv=-1}}
  return true}
 updEnemies(dt){const p=this.p;this.crowdPre(dt);for(const e of this.en.slice()){e.flash-=dt;e.anim+=dt;
  if(e.clone){e.life-=dt;if(e.life<=0){this.poof(e);continue}}
  if(e.burn>0){e.burn-=dt;e.hp-=.65*dt;if(Math.random()<dt*20)this.parts.push({x:e.x+rand(-15,15),y:GY-rand(20,e.h),vx:rand(-20,20),vy:rand(-90,-40),l:.5,ml:.5,c:pick(['#fb923c','#f97316','#fde047']),s:rand(2,5),g:-60,add:1});if(e.hp<=0){this.kill(e,false);continue}}
  else if(!e.broken&&e.post>0&&e.st!=='STUN')e.post=Math.max(0,e.post-dt*(e.boss?(e.phase3?16:12):5)*Math.max(.15,e.hp/e.maxHp));if(e.mvT>0)e.mvT-=dt;
  let slow=1;for(const cl of this.clouds)if(Math.abs(cl.x-e.x)<cl.r){slow=.5;e.hp-=.45*dt;if(Math.random()<dt*6)this.parts.push({x:e.x+rand(-10,10),y:GY-rand(20,80),vx:0,vy:-30,l:.5,ml:.5,c:'#86efac',s:2,g:0,add:1});if(e.hp<=0){this.kill(e,false);break}}if(!this.en.includes(e))continue;
  if(e.charge>0){e.charge-=dt;e.x+=e.face*720*dt;if(!e.chargeHit&&Math.abs(e.x-p.x)<40&&p.y>=GY-30){e.chargeHit=true;this.damage(1,'SWEEP',e)}if(Math.random()<.6)this.dust(e.x,1)}
  e.hcT-=dt;if(e.hcT<=0)e.hc=0;e.guardT-=dt;
  e.x+=e.vx*dt;e.vx*=Math.pow(.02,dt);if(e.x>this.L()+24&&e.x<this.R()-24)e.in=1;e.x=e.in?clamp(e.x,this.L()+24,this.R()-24):clamp(e.x,this.L()-80,this.R()+80);
  for(const o of this.en)if(o!==e&&!o.tele&&!e.go&&!o.go){const d=e.x-o.x,m=(e.w+o.w)*.38;if(Math.abs(d)<m){e.x+=Math.sign(d||1)*(m-Math.abs(d))*.5}}
  const tx=e.tgt==='v'&&this.vill?this.vill.x:(p.smoke>0?e.x+Math.sin(e.anim)*80:p.x);const dx=tx-e.x,dist=Math.abs(dx);
  if(e.fz)this.fzTick(e);
  switch(e.st){
   case'APPROACH':{if(this.mode==='world'&&worldEnemyIdle(this,e,dt))break;e.face=dx>=0?1:-1;const spd=e.sp*slow;
    if(e.bomb){e.x+=e.face*spd*dt;if(dist<e.range+20){e.st='FUSE';e.stT=1;AU.danger();this.dangerV=.5}break}
    if(e.ranged&&e.tgt!=='v'){const vL=this.camX+28,vR=this.camX+this.W-28,offV=e.x<vL||e.x>vR,edge=e.in&&(e.x<=this.L()+30||e.x>=this.R()-30||e.x<vL+20||e.x>vR-20);if(!e.in)e.x+=Math.sign(this.cx()-e.x)*spd*dt;else if(dist>e.range||offV)e.x+=e.face*spd*dt;else if(dist<(e.keep||100)-60&&!edge)e.x-=e.face*spd*.7*dt;else{e.rcd-=dt;if(e.rcd<=0&&p.smoke<=0){e.st='AIM';e.wT=0;e.wD=(e.ranged==='gun'?1.3:e.ranged==='arrow'?.85:.5)*this.diff.wd;if(e.ranged==='gun'){AU.danger();this.dangerV=.6}}}
     if(dist<70&&e.rcd<1){e.vx=-e.face*320;e.rcd=.6}break}
    if(e.boss&&!e.clone){e.farT=dist>e.range*2.2?(e.farT||0)+dt:0;
     if(p.healT>0&&dist<300&&!e.punished&&!e.drill){e.punished=1;e.seq=dist>e.range?MOVES.charge.concat(MOVES.thrust):MOVES.thrust.concat(MOVES.slash);e.si=0;this.text(e.x,GY-e.h-40,'趁你喝药！','#fca5a5',1);this.beginStep(e);e.wD*=.7;break}if(p.healT<=0)e.punished=0;
     if(e.farT>1.6){e.farT=0;const m=e.drill&&MOVES[e.drill]?e.drill:e.moves&&(e.moves.teleport||e.moves.oboro_shadow)?'teleport':(e.moves&&(e.moves.charge||e.moves.enki_rush))?'charge':'wave';e.seq=MOVES[m]||MOVES.wave;e.si=0;this.beginStep(e);break}
     if(dist>e.range*2.5&&e.post>0)e.post=Math.max(0,e.post-dt*e.maxPost*.08)}
    if(this.crowdHold(e,dist,spd,dt))break;
    if(dist>e.range)e.x+=e.face*spd*dt;else if(p.smoke<=0||e.tgt==='v'){if(e.crowd){if(!e.go)this.tokBusy++;e.tok=1;e.go=0}const mk=Array.isArray(e.moves)?pick(e.moves):wpick(e.moves);e.seq=MOVES[mk]||MOVES.slash;const mn=e.boss?MN[e.bk]:e.mvn;if(mn&&mn[mk]){e.mvName=mn[mk];e.mvT=1.3}e.si=0;this.beginStep(e)}break}
   case'WINDUP':if(e.feint>0&&e.wT>=e.feintAt){e.feint-=dt}else e.wT+=dt;if(e.step.k!=='ACT'&&e.step.act!=='charge')e.face=dx>=0?1:-1;if(e.wT>=e.wD)this.strike(e);break;
   case'TELE':e.stT-=dt;e.alpha=Math.max(0,e.stT/.35);if(e.stT<=0){e.tele=false;e.alpha=1;e.x=clamp(p.x-p.face*70,this.L()+30,this.R()-30);e.face=p.x>=e.x?1:-1;this.ring(e.x,GY-60,'#a78bfa',60,3);AU.hiss(.2,3000,600,.3);e.si++;if(e.si<e.seq.length)this.beginStep(e);else{e.st='RECOVER';e.stT=.4}}break;
   case'STRIKE':e.stT-=dt;if(e.stT<=0){if(e.seq&&e.si+1<e.seq.length&&!e.broken){e.si++;this.beginStep(e)}else{e.st='RECOVER';e.stT=rand(.35,.7)*(e.boss?.45:1)}}break;
   case'RECOVER':e.stT-=dt;if(e.stT<=0)e.st='APPROACH';break;
   case'AIM':e.wT+=dt;e.face=dx>=0?1:-1;if(e.wT>=e.wD){const y=GY-62;if(e.ranged==='gun'){this.proj.push({x:e.x+e.face*40,y,vx:e.face*1500,vy:0,kind:'bullet',own:'e',src:e.name,rot:0});AU.gun();this.sparks(e.x+e.face*44,y,'#fde68a',10,300);this.shake=Math.max(this.shake,5)}
     else if(e.ranged==='arrow'){this.proj.push({x:e.x+e.face*20,y,vx:e.face*560,vy:0,kind:'arrow',own:'e',src:e.name,parry:1,rot:0});AU.play('swing3',.5,1.2)}
     else{this.proj.push({x:e.x+e.face*20,y,vx:e.face*450,vy:0,kind:'shuri',own:'e',src:e.name,parry:1,rot:0});AU.play('swing3',.5,1.6)}
     e.st='RECOVER';e.stT=.5;e.rcd=rand(1.8,3)}break;
   case'FUSE':e.stT-=dt;if(e.stT<=0){const i=this.en.indexOf(e);if(i>=0)this.en.splice(i,1);this.explode(e.x,false);this.killed++}break;
   case'STUN':case'HURT':e.stT-=dt;if(e.stT<=0){e.st='APPROACH';e.atk='NORMAL'}break;
   case'BROKEN':e.stT-=dt;if(e.stT<=0){e.broken=false;e.post=e.maxPost*.6;e.st='APPROACH'}break}}}

 /* ---------- 特效工具 ---------- */
 slowmo(d,s){this.slow=Math.max(this.slow,d);this.ts=Math.min(this.ts,s)}
 punch(x,y,z){this.zoom=Math.max(this.zoom,z);this.zx=x;this.zy=y}
 ring(x,y,c,r,w){this.rings.push({x,y,c,r:6,mr:r,l:1,w:w||4})}
 sparks(x,y,c,n,sp){n=SV.set.fx?n:Math.ceil(n/3);for(let i=0;i<n;i++){const a=Math.random()*Math.PI*2,s=rand(sp*.3,sp);this.parts.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s-100,l:rand(.25,.55),ml:.55,c,line:1,g:900,add:1})}}
 star(x,y,c,big){this.parts.push({x,y,vx:0,vy:0,l:.25,ml:.25,c,star:1,s:70*big,add:1})}
 dust(x,n){for(let i=0;i<n;i++)this.parts.push({x:x+rand(-14,14),y:GY-2,vx:rand(-90,90),vy:rand(-60,-10),l:.5,ml:.5,c:'rgba(160,150,140,.45)',s:rand(3,7),g:60,smoke:1})}
 bloodFx(x,y,dir,k,big){this.blood.push({x,y,dir,t:0,set:big?['b17','b18','b19','b20']:['b11','b12','b13','b14','b15'],sc:k*(big?.9:.55)});const n=Math.round(14*k*(SV.set.fx?1:.4));for(let i=0;i<n;i++){const a=(dir>0?0:Math.PI)+rand(-.9,.9);const s=rand(120,420)*k;this.parts.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s-rand(80,200),l:rand(.4,.9),ml:.9,c:pick(['#7f0a14','#b3122e','#e11d48','#5a0510']),s:rand(2,4.5)*k,g:1100,blood:1})}}
 decal(x,k){this.decals.push({x,w:rand(30,60)*k,h:rand(4,8)*k,l:8,a:rand(.5,.8)});if(this.decals.length>30)this.decals.shift()}
 num(x,y,v,crit){const L=this.texts,cr=!!crit;
  // v80 伤害数字不再叠成一团：同一个敌人 0.25 秒内的连击并成一个数（轻弹一下），旁边的数字/提示往上错开一行
  for(const o of L)if(o.num&&o.cr===cr&&o.l>.55&&Math.abs(o.x0-x)<26&&Math.abs(o.y0-y)<30){o.v+=v;o.t=(cr?'会心 ':'')+o.v;o.pop=.25;return}
  const s=cr?1.3:.95,t=(cr?'会心 ':'')+v,w=numW(t,s),h=19*s,H=this.hudRects(),cx=this.camX;let X=x+rand(-10,10),Y=y;
  // 找最近的空处：原处、上一两行、左右错开（不进顶部 HUD，不出屏）；都占满就留在原处，由 textSep 让旧数字淡掉
  // v81 也不生在屏外来敌牌上（牌子位置取上一帧 drawEdge 记下的 _egR）
  const EG=this.zoom<1.01?this._egR||[]:[],okE=(X,Y)=>!EG.some(r=>X-cx+w/2+6>r[0]&&X-cx-w/2-6<r[2]&&Y+fs*.3>r[1]&&Y-fs*.85<r[3]);
  const fs=15*s,free=(X,Y)=>!L.some(o=>{if(o.l<=.15)return false;const b=tBox(o);return b.y0<Y+fs*.3+2&&b.y1>Y-fs*.85-2&&b.x0<X+w/2+4&&b.x1>X-w/2-4}),ok=(X,Y)=>X-cx-w/2>2&&X-cx+w/2<this.W-2&&Y-fs*.85>4&&!H.some(r=>X-cx+w/2>r[0]&&X-cx-w/2<r[2]&&Y-fs*.85<r[3])&&okE(X,Y);
  // v81 屏幕边上的敌人：数字先夹回屏内（不再半个字在屏外）
  if(w+16<this.W)X=clamp(X,cx+w/2+8,cx+this.W-w/2-8);
  if(!free(X,Y)||!okE(X,Y)){let best=null;for(const dy of [0,-(fs*1.15+3),-(fs*1.15+3)*2])for(const dx of [0,-40,40,-80,80,-120,120]){const c=Math.abs(dx)+Math.abs(dy)*1.3;if(best&&c>=best[2])continue;if(ok(X+dx,Y+dy)&&free(X+dx,Y+dy))best=[dx,dy,c]}if(best){X+=best[0];Y+=best[1]}}
  L.push({x:X,y:Y,x0:x,y0:y,v,cr,vy:-90,t,c:cr?'#fde047':'#fff',s,l:.8,num:1})}
 text(x,y,t,c,s){s=s||1;const L=this.texts;
  // 同一句提示（如连续「被格开！先弹刀」）在原处刷新并轻弹一下，不再叠成一团糊字
  for(const o of L)if(!o.num&&o.t===t&&o.l>.2&&Math.abs(o.x-x)<140){o.x=x;o.y=Math.max(y-12,Math.min(o.y,y));o.vy=-50;o.l=1;o.pop=.22;return}
  // 不同的提示互相避让：与仍在屏上的文字重叠时往上错开一行
  const w=numW(t,s),fs=15*s;for(let k=0;k<5;k++){const hit=L.map(o=>o.l>.15&&tBox(o)).find(b=>b&&b.y0<y+fs*.3+2&&b.y1>y-fs*.85-2&&b.x0<x+w/2&&b.x1>x-w/2);if(!hit)break;y=hit.y0-2-fs*.3}
  L.push({x,y,vy:-50,t,c,s,l:1});if(L.length>28){const i=L.findIndex(o=>o.num);L.splice(i>=0?i:0,1)}}
 // v80 浮字逐帧分开：后出的数字升得快，会追上先出、已减速的那一个。按屏上位置自下而上：压在上面的数字往上让一行；
 // 让进顶部 HUD 的旧数字 0.15 秒内淡掉（最旧的让路）；提示（被格开！先弹刀…）比数字要紧：数字顶到提示下沿时数字留在提示下面（压得深、或下面也没地方就淡掉），提示不动
 textSep(){const A=this.texts.filter(o=>o.l>.15);if(A.length<2)return;const H=this.hudRects(),cx=this.camX;
  const B=A.map(tBox).sort((a,b)=>b.y1-a.y1),inHud=b=>b.y0<4||H.some(r=>b.x1-cx>r[0]&&b.x0-cx<r[2]&&b.y0<r[3]);
  for(let i=0;i<B.length;i++){const a=B[i];if(a.o.l<=.15)continue;for(let j=i+1;j<B.length;j++){const b=B[j];if(b.o.l<=.15||Math.min(a.x1,b.x1)-Math.max(a.x0,b.x0)<=-4)continue;const d=b.y1-a.y0+2;if(d<=0)continue;
   if(!a.o.num&&!b.o.num)continue;if(!b.o.num&&a.o.num){if(d<=12&&!B.slice(0,i).some(c=>c.o.l>.15&&Math.min(a.x1,c.x1)-Math.max(a.x0,c.x0)>2&&c.y0<a.y1+d&&c.y1>a.y0+d)){a.o.y+=d;a.y0+=d;a.y1+=d;continue}a.o.l=Math.min(a.o.l,.15);break}b.o.y-=d;b.y0-=d;b.y1-=d;if(b.o.num&&inHud(b))b.o.l=Math.min(b.o.l,.15)}}}
 stamp(t,x,y,c,size){this.stamps.push({t,x,y,c,size,life:.9,max:.9})}

 /* ---------- 更新 ---------- */
 update(rdt){const dt0=Math.min(rdt,.05);this.time+=dt0;
  this.flash=Math.max(0,this.flash-dt0*3.2);this.shake=Math.max(0,this.shake-dt0*70);this.kx*=Math.pow(.00002,dt0);for(const k of this.cuts)k.l-=dt0;this.cuts=this.cuts.filter(k=>k.l>0);this.zoom=lerp(this.zoom,1,Math.min(1,dt0*6));this.cine=Math.max(0,this.cine-dt0);this.dangerV=Math.max(0,this.dangerV-dt0);
  for(const a of this.ambient){a.x-=(this.wd.wx==='rain'?220:this.wd.wx==='snow'?25:40)*dt0*(.5+a.s);a.y+=(this.wd.wx==='rain'?700:this.wd.wx==='embers'?-30:35)*dt0*(.5+a.s);if(a.y>LH+10){a.y=-10;a.x=Math.random()*(this.W+200)}if(a.y<-10){a.y=LH+10;a.x=Math.random()*(this.W+200)}if(a.x<-20)a.x=this.W+20}
  this.stamps.forEach(s=>s.life-=dt0);this.stamps=this.stamps.filter(s=>s.life>0);
  if(this.state==='TITLE')return;if(this.state==='TALK'&&!TALK&&$('talk').classList.contains('hide')){this.state='PLAY';$('ctl').classList.remove('hide');$('hud').classList.remove('hide')}
  if(this.state!=='PLAY'&&this.state!=='OVER'&&this.state!=='WAIT')return;
  if(this.hitstop>0){this.hitstop-=dt0;return}
  if(this.slow>0){this.slow-=dt0;if(this.slow<=0)this.ts=1}const dt=dt0*this.ts;
  this.particles(dt);if(this.state!=='PLAY'){this.corpseUpd(dt);return}
  const p=this.p;p.inv-=dt0;p.defW-=dt0;p.stance=(p.stance||0)-dt0;if(this.shuraT>0){this.shuraT-=dt;p.fire=true;if(this.shuraT<=0&&!this.skills.has('shura_1'))p.fire=false}p.phantom-=dt;p.dashCd-=dt;p.hurtT-=dt;p.art-=dt;p.umb-=dt;p.smoke-=dt;IN.jumpQ-=dt0;IN.dashQ-=dt0;this.comboT-=dt;if(this.comboT<=0)this.combo=0;
  if(p.cT>0){p.cT-=dt;if(p.cT<=0)p.cstep=0}
  if(p.healT>0){p.healT-=dt;if(Math.random()<.5)this.parts.push({x:p.x+rand(-15,15),y:p.y-rand(10,90),vx:0,vy:-40,l:.6,ml:.6,c:'#86efac',s:2.5,g:0,add:1});if(p.healT<=0){p.hp=Math.min(p.maxHp,p.hp+2);this.text(p.x,p.y-120,'+2','#86efac',1.2);this.ring(p.x,p.y-50,'#86efac',70,3);this.hud()}}
  if(p.flame>0){p.flame-=dt;for(let i=0;i<3;i++)this.parts.push({x:p.x+p.face*30,y:p.y-58,vx:p.face*rand(250,420),vy:rand(-60,40),l:.35,ml:.35,c:pick(['#fb923c','#f97316','#fde047','#ef4444']),s:rand(4,9),g:-50,add:1});p.flTick=(p.flTick||0)-dt;if(p.flTick<=0){p.flTick=.12;for(const e of this.en.slice()){const d=(e.x-p.x)*p.face;if(d>0&&d<160){if(e.clone){this.poof(e);continue}e.hp-=.3*this.dmgMul;e.burn=2.5;this.posture(e,6);e.flash=.06;if(e.hp<=0)this.kill(e,false)}}}}
  if(p.hookT>0){p.hookT-=dt;const t=p.hookTgt;if(t&&this.en.includes(t)){const gx=t.x-p.face*50;p.x=lerp(p.x,gx,Math.min(1,dt*18));this.after.push({x:p.x,y:p.y,f:'_12',face:p.face,a:.4,c:'#a5f3fc'});if(p.hookT<=0){p.x=gx;p.cstep=this.W_.combo;this.hitEnemy(t,{post:35,force:1,mul:1.2});if(this.en.includes(t)&&!t.broken&&!t.boss){t.st='STUN';t.stT=.8}}}else p.hookT=0}
  if(this.skills.has('light_4')&&!p.shield){p.shieldCd-=dt;if(p.shieldCd<=0)p.shield=true}
  if(p.post>0)p.post=Math.max(0,p.post-dt*(6+10*p.hp/p.maxHp));
  if(p.stT>0){p.stT-=dt;if(p.stT<=0)p.st='IDLE'}
  if(p.pendHit>0){p.pendHit-=dt;if(p.pendHit<=0)this.doHit()}
  if(p.atkBuf>0){p.atkBuf-=dt;if(!(p.st==='ATTACK'&&p.stT>p.stD*.45)){p.atkBuf=0;this.attack()}}
  let ax=IN.ax;if(IN.keys['a']||IN.keys['arrowleft'])ax=-1;if(IN.keys['d']||IN.keys['arrowright'])ax=1;
  if(IN.jumpQ>0){if(this.jump())IN.jumpQ=0}
  if(IN.dashQ>0){if(this.dash())IN.dashQ=0}
  const busy=this.busy();
  if(p.nmT>0)p.nmT-=dt;if(p.dashT>0){p.dashT-=dt;if(p.dashT<=0&&!(p.nmT>0))p.galeCut=0;p.vx=p.face*(this.skills.has('light_3')?720:620);if(Math.random()<.7)this.after.push({x:p.x,y:p.y,f:'_12',face:p.face,a:.45,c:this.pathCol()})}
  else if(!busy&&p.hookT<=0){let tgt=ax*270*(this.school==='GALE'?1.12:1);if(p.st==='ATTACK'||p.st==='DEFLECT')tgt*=.25;if(p.hurtT>0)tgt=p.vx;const acc=p.ground?2800:1700;p.vx+=clamp(tgt-p.vx,-acc*dt,acc*dt);if(ax&&p.st!=='ATTACK'&&p.st!=='DEFLECT'&&p.hurtT<=0)p.face=Math.sign(ax)}
  else p.vx*=Math.pow(.01,dt);
  // v85 自己不跳出屏幕顶：视野只有 LH=300 高，二段跳/雷落/跳+雷落 曾把人送到 y<0（整个人看不见）。上升速度按离天花板 PCEIL 的剩余高度封顶（v²=2gd），顶点最高到脚 y=96、头约 y=10，单跳（顶点 ~127）不受影响
  if(p.vy<0){const mx=Math.sqrt(3500*Math.max(0,p.y-96));if(-p.vy>mx)p.vy=-mx}
  if(!p.ground||p.vy<0){p.vy+=1750*dt;if(p.st==='ATTACK'&&p.vy>0)p.vy*=.9;p.y+=p.vy*dt;if(p.y>=GY){p.y=GY;p.vy=0;p.ground=true;p.jumps=0;this.dust(p.x,6);if(p.plunge){p.plunge=0;this.thunderDrop(p.x)}AU.tone(90,.1,'sine',.3,50);if(this.skills.has('shura_4')&&(p.st==='STOMP'||p.airAtk)){this.fireRing(p.x);p.airAtk=false}}}
  else p.coyote=.1;if(!p.ground)p.coyote-=dt;
  p.x+=p.vx*dt;p.x=clamp(p.x,this.L()+26,this.R()-26);if(p.ground&&Math.abs(p.vx)>20){p.runD+=Math.abs(p.vx)*dt;if(Math.floor(p.runD/60)!==Math.floor((p.runD-Math.abs(p.vx)*dt)/60))AU.tone(rand(70,90),.05,'sine',.15,40)}
  for(const a of this.after)a.a-=dt0*2.4;this.after=this.after.filter(a=>a.a>0);
  for(const o of this.orbs.slice()){o.age+=dt;if(o.age<.3){o.vy+=500*dt;o.x+=o.vx*dt;o.y+=o.vy*dt}else{const dx=p.x-o.x,dy=p.y-55-o.y,d=Math.hypot(dx,dy)||1;const sp=500+o.age*600;o.x+=dx/d*sp*dt;o.y+=dy/d*sp*dt;if(d<24){this.orbs.splice(this.orbs.indexOf(o),1);AU.tone(rand(900,1300),.06,'sine',.06);this.gain(o.xp)}}}
  for(const cl of this.clouds){cl.life-=dt;if(Math.random()<dt*10)this.parts.push({x:cl.x+rand(-cl.r,cl.r),y:GY-rand(0,60),vx:rand(-10,10),vy:-10,l:1.2,ml:1.2,c:'rgba(120,200,110,.35)',s:rand(10,18),g:0,smoke:1})}this.clouds=this.clouds.filter(c=>c.life>0);
  if(this.vill){this.vill.flash-=dt}
  this.updEnemies(dt);this.updProj(dt);this.updHazards(dt);
  for(const w of this.waves.slice()){w.x+=w.vx*dt;w.life-=dt;for(const e of this.en.slice())if(!w.hit.has(e)&&Math.abs(e.x-w.x)<44&&!e.tele){w.hit.add(e);if(e.clone){this.poof(e);continue}e.hp-=w.pow*this.dmgMul*.8;this.posture(e,24*w.pow);e.flash=.1;this.sparks(e.x,GY-50,w.col,10,380);this.bloodFx(e.x,GY-50,w.dir,.6);AU.hit(false);if(e.hp<=0)this.kill(e,false)}if(w.life<=0)this.waves.splice(this.waves.indexOf(w),1)}
  this.corpseUpd(dt);if(this.state==='PLAY')this.objUpdate(dt);this.hudTick()}
 updProj(dt){const p=this.p;for(const pr of this.proj.slice()){const ox=pr.x;pr.x+=pr.vx*dt;pr.y+=pr.vy*dt;pr.rot+=dt*24;if(pr.life!=null){pr.life-=dt;if(pr.life<=0){this.proj.splice(this.proj.indexOf(pr),1);continue}}
   if(pr.own==='e'){const hitY=pr.kind==='shock'?p.y>=GY-28:(pr.y>p.y-100&&pr.y<p.y-4);if(p.x>Math.min(ox,pr.x)-22&&p.x<Math.max(ox,pr.x)+22&&hitY){
     if(pr.parry&&p.defW>0&&p.umb<=0){this.reflect(pr);continue}
     if(p.umb>0){AU.block();this.sparks(pr.x,pr.y,'#fca5a5',10,300);this.proj.splice(this.proj.indexOf(pr),1);continue}
     if(p.inv>0||p.dashT>0){this.nearMiss(pr.kind==='bullet'?'GUN':pr.kind==='shock'?'SWEEP':'NORMAL',{x:pr.x-pr.vx});continue}this.proj.splice(this.proj.indexOf(pr),1);this.damage(pr.kind==='bullet'?2:1,pr.kind==='bullet'?'GUN':pr.kind==='shock'?'SWEEP':'NORMAL',{x:pr.x-pr.vx,name:pr.src,pk:pr.kind});continue}
    if(this.vill&&Math.abs(pr.x-this.vill.x)<20&&pr.kind!=='shock'){this.vill.hp-=1;this.vill.flash=.3;this.proj.splice(this.proj.indexOf(pr),1);continue}}
   else{const e=this.en.find(e=>!e.tele&&Math.abs(pr.x-e.x)<e.w*.5&&pr.y>GY-e.h-10&&pr.y<GY);if(e){this.proj.splice(this.proj.indexOf(pr),1);if(e.clone){this.poof(e);continue}
     const dmg=pr.ref?(pr.kind==='bullet'?4:2.5):pr.dmg||.6;if(!pr.ref)this.rc.tool=(this.rc.tool||0)+1;e.hp-=dmg*this.dmgMul;e.flash=.1;this.posture(e,pr.ref?40:12);this.sparks(pr.x,pr.y,'#fde68a',8,300);AU.hit(pr.ref);if(SV.set.nums)this.num(e.x,GY-e.h-14,Math.round(dmg*10),pr.ref);
     if(!e.boss&&e.st==='WINDUP'&&!e.broken){e.st='STUN';e.stT=.5;this.text(e.x,GY-e.h-30,'打断!','#fde047',.9)}if(pr.ref&&!e.boss&&e.hp>0&&Math.random()<.5)this.kill(e,true);else if(e.hp<=0)this.kill(e,false);continue}}
   if(pr.x<this.camX-80||pr.x>this.camX+this.W+80||pr.y<-50||pr.y>LH+20)this.proj.splice(this.proj.indexOf(pr),1)}}
 updHazards(dt){const p=this.p;for(const h of this.hz){h.delay-=dt;if(h.track&&h.delay>.45)h.x=p.x;
   if(h.delay<=0){if(!h.erupt){h.erupt=true;if(h.type==='fire'){AU.boom();for(let i=0;i<20;i++)this.parts.push({x:h.x+rand(-h.w/2,h.w/2),y:GY,vx:rand(-30,30),vy:rand(-500,-200),l:.6,ml:.6,c:pick(['#fb923c','#f97316','#fde047']),s:rand(4,8),g:-100,add:1})}
     else if(h.type==='ice'){AU.play('heavyclash',.6,1.4);for(let i=0;i<12;i++)this.parts.push({x:h.x+rand(-25,25),y:GY-rand(0,60),vx:rand(-120,120),vy:rand(-300,-50),l:.6,ml:.6,c:'#e0f2fe',s:rand(2,4),g:700,add:1})}
     else if(h.type==='bolt'){this.bolts.push({x:h.x,pts:(()=>{const a=[];let cx=h.x;for(let y=-10;y<=GY;y+=22){cx+=rand(-14,14);a.push([cx,y])}a.push([h.x,GY]);return a})(),life:.35});AU.thunder();this.flash=Math.max(this.flash,.15);this.flashC='#e9d5ff';this.shake=Math.max(this.shake,7)}
     if(h.type!=='breath'&&Math.abs(p.x-h.x)<h.w/2&&p.y>GY-130)this.damage(1,'FIRE',{x:h.x})}
    h.life-=dt;if(h.type==='breath'){h.tick-=dt;for(let i=0;i<3;i++)this.parts.push({x:h.x-h.w/2+rand(0,h.w),y:GY-rand(20,90),vx:rand(-60,60),vy:rand(-90,-20),l:.4,ml:.4,c:pick(['#fb923c','#f97316','#fde047','#ef4444']),s:rand(5,10),g:-40,add:1});if(h.tick<=0&&Math.abs(p.x-h.x)<h.w/2){h.tick=.45;this.damage(1,'FIRE',{x:h.x})}}}}
  this.hz=this.hz.filter(h=>h.life>0)}
 corpseUpd(dt){for(const c of this.corpses){c.t+=dt;c.x+=c.vx*dt;c.vx*=Math.pow(.05,dt)}this.corpses=this.corpses.filter(c=>c.t<2.6)}
 particles(dt){for(const q of this.parts){q.vy+=(q.g||0)*dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.l-=dt;if(q.blood&&q.y>GY+4&&q.vy>0){q.l=0;if(Math.random()<.3)this.decals.push({x:q.x,w:rand(4,10),h:rand(1.5,3),l:6,a:.6})}if(q.smoke){q.vx*=.96;q.s+=dt*8}}this.parts=this.parts.filter(q=>q.l>0);if(this.parts.length>600)this.parts.splice(0,this.parts.length-600);
  for(const r of this.rings){r.l-=dt*3;r.r+=(r.mr-r.r)*Math.min(1,dt*10)}this.rings=this.rings.filter(r=>r.l>0);
  for(const t of this.texts){t.y+=t.vy*dt;t.vy*=.96;t.l-=dt;if(t.pop)t.pop=Math.max(0,t.pop-dt*1.2)}this.textSep();this.texts=this.texts.filter(t=>t.l>0);
  for(const b of this.bolts)b.life-=dt;this.bolts=this.bolts.filter(b=>b.life>0);
  for(const b of this.blood)b.t+=dt;this.blood=this.blood.filter(b=>b.t<b.set.length*.05);
  for(const s of this.slashes)s.t+=dt;this.slashes=this.slashes.filter(s=>s.t<s.d);
  for(const d of this.decals)d.l-=dt;this.decals=this.decals.filter(d=>d.l>0)}

 /* ---------- 渲染 ---------- */
 render(){const c=this.ctx,S=this.S,W=this.W;c.setTransform(this.dpr*S,0,0,this.dpr*S,0,0);
  let ox=this.kx,oy=0;if(this.shake>0){const k=SV.set.fx?.32:.2;ox+=rand(-1,1)*this.shake*k;oy+=rand(-1,1)*this.shake*k*.7}
  this.drawBG(c);c.save();c.translate(ox,oy);
  if(this.zoom>1.001){const zx=this.zx-this.camX;c.translate(zx,this.zy);c.scale(this.zoom,this.zoom);c.translate(-zx,-this.zy)}
  c.translate(-this.camX,0);
  this.drawGround(c);if(this.mode==='world'&&window.drawWorld)drawWorld(c,this,false);this.drawHazards(c,false);
  for(const cl of this.clouds){const g=c.createRadialGradient(cl.x,GY-30,5,cl.x,GY-30,cl.r*1.2);g.addColorStop(0,`rgba(90,200,90,${.25*Math.min(1,cl.life)})`);g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(cl.x-cl.r*1.2,GY-130,cl.r*2.4,140)}
  for(const k of this.corpses){const fr=k.t<.12?'_31':k.t<.3?'_38':k.t<.5?'_32':'_33';drawFrame(c,fr,k.v,k.x,GY,k.face,k.sc,k.t>1.8?Math.max(0,1-(k.t-1.8)/.8):1)}
  if(this.vill){const v=this.vill;drawFrame(c,'_1',v.flash>0?'flash~':'villager~',v.x,GY,-1,.9)}
  c.globalCompositeOperation='lighter';for(const a of this.after)drawFrame(c,a.f,a.c,a.x,a.y,a.face,1,a.a*.6);c.globalCompositeOperation='source-over';
  if(this.mode==='world'&&window.drawWorld)drawWorld(c,this,'mid');this._lbF=[];this.dgGroup();this.barLay();this._dQ=[];this._zQ=[];if(this.vill)this.villTag(c);for(const e of this.en)this.drawEnemy(c,e);
  /* v68 斬 处决标记在所有敌人和玩家之后、在「危」/招式名之前绘制：人群里后一个敌人的身体不再盖住它 */
  this.drawPlayer(c);{const z=this._zQ;this._zQ=null;for(const f of z)f()}{const q=this._dQ;this._dQ=null;for(const f of q)f()}
  this.drawFX(c);this.drawCuts(c);this.drawHazards(c,true);if(this.mode==='world'&&window.drawWorld)drawWorld(c,this,true);c.restore();
  this.drawFront(c);if(this.mode==='world'&&window.drawNpcTags)drawNpcTags(c,this);if(this.texts.length){c.save();c.translate(ox,oy);if(this.zoom>1.001){const zx=this.zx-this.camX;c.translate(zx,this.zy);c.scale(this.zoom,this.zoom);c.translate(-zx,-this.zy)}c.translate(-this.camX,0);this.drawTexts(c);c.restore()}this.drawOverlay(c);if(this.drawEdge)this.drawEdge(c);if(this.mode==='world')drawWorldHUD(c,this);if(this.ghostBtns)this.ghostBtns()}
 drawHazards(c,top){const t=this.time;for(const h of this.hz){if(!top&&!h.erupt){const k=1-Math.max(0,h.delay)/1.2;const col=h.type==='ice'?'147,197,253':h.type==='bolt'?'192,132,252':'251,146,60';c.fillStyle=`rgba(${col},${.25+.35*Math.abs(Math.sin(t*18))})`;c.beginPath();c.ellipse(h.x,GY+2,h.w/2,6+k*4,0,0,7);c.fill();c.strokeStyle=`rgba(${col},.9)`;c.lineWidth=1.5;c.stroke()}
   if(top&&h.erupt){const a=Math.min(1,h.life*3);if(h.type==='fire'){c.save();c.globalCompositeOperation='lighter';const g=c.createLinearGradient(0,GY,0,GY-160);g.addColorStop(0,`rgba(255,200,80,${a})`);g.addColorStop(1,'rgba(255,60,0,0)');c.fillStyle=g;c.fillRect(h.x-h.w/2,GY-160,h.w,160);c.restore()}
    else if(h.type==='ice'){c.fillStyle=`rgba(220,240,255,${a})`;c.strokeStyle=`rgba(120,180,240,${a})`;for(let i=-2;i<=2;i++){const hh=90-Math.abs(i)*22;c.beginPath();c.moveTo(h.x+i*12-8,GY);c.lineTo(h.x+i*12,GY-hh);c.lineTo(h.x+i*12+8,GY);c.fill();c.stroke()}}
    else if(h.type==='breath'){c.save();c.globalCompositeOperation='lighter';const g=c.createRadialGradient(h.x,GY-50,10,h.x,GY-50,h.w*.6);g.addColorStop(0,`rgba(255,150,40,${.5*a})`);g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(h.x-h.w*.6,GY-140,h.w*1.2,150);c.restore()}}}}
 drawProj(c,pr){c.save();c.translate(pr.x,pr.y);
  if(pr.kind==='shuri'||pr.kind==='pshur'){c.rotate(pr.rot);c.drawImage(frameCv('_42',pr.own==='p'?(pr.ref?'#fbbf24':'base'):'base'),-12,-12,24,24)}
  else if(pr.kind==='kunai'){c.rotate(Math.atan2(pr.vy,pr.vx));c.fillStyle='#cbd5e1';c.beginPath();c.moveTo(12,0);c.lineTo(-2,-3);c.lineTo(-2,3);c.fill();c.fillStyle='#7f1d1d';c.fillRect(-10,-1.5,8,3)}
  else if(pr.kind==='arrow'){c.rotate(pr.vx<0?Math.PI:0);c.strokeStyle=pr.ref?'#fbbf24':'#d6c7a1';c.lineWidth=2;c.beginPath();c.moveTo(-18,0);c.lineTo(12,0);c.stroke();c.fillStyle='#e5e7eb';c.beginPath();c.moveTo(16,0);c.lineTo(10,-3);c.lineTo(10,3);c.fill()}
  else if(pr.kind==='bullet'){c.globalCompositeOperation='lighter';c.fillStyle=pr.ref?'#fbbf24':'#fde68a';c.fillRect(-14,-1.5,28,3);c.globalCompositeOperation='source-over'}
  else if(pr.kind==='ewave'){c.scale(Math.sign(pr.vx)||1,1);c.globalCompositeOperation='lighter';c.strokeStyle=pr.ref?'#fbbf24':'#93c5fd';c.lineWidth=7;c.beginPath();c.arc(-10,0,34,-1.1,1.1);c.stroke();c.strokeStyle='#fff';c.lineWidth=2;c.stroke();c.globalCompositeOperation='source-over'}
  else if(pr.kind==='shock'){c.globalCompositeOperation='lighter';c.fillStyle='rgba(200,230,255,.7)';c.beginPath();c.ellipse(0,6,26,10,0,Math.PI,0);c.fill();c.globalCompositeOperation='source-over'}
  c.restore()}
 drawPlayer(c){const p=this.p,t=this.time,W=this.W_||WEAPONS[0];if(this.state==='OVER'&&p.dead){drawFrame(c,'_33','base',p.x,GY,p.face,1);return}const sp=W.set==='spear';
  let fr='_1',rot=0;const prog=p.stD?1-p.stT/p.stD:1;
  if(p.st==='EXECUTE')fr=prog<.4?'_22':'_26';else if(p.st==='MIKIRI')fr='_37';else if(p.st==='STOMP')fr='_21';else if(p.st==='HEAL')fr='_36';else if(p.umb>0)fr='_8';
  else if(p.st==='ATTACK'){let seq;if(sp)seq=p.cstep===1?['_27','_28','_28']:p.cstep===2?['_27','_2','_2']:['_19','_20','_21','_22'];else if(W.id==='dual')seq=[['_24','_25'],['_11','_12'],['_25','_26'],['_19','_20'],['_21','_22']][(p.cstep-1)%5];else seq=p.cstep===1?['_24','_25','_26']:p.cstep===2?['_11','_12','_12']:['_19','_20','_21','_22'];fr=seq[Math.min(seq.length-1,Math.floor(prog*seq.length))]}
  else if(p.st==='DEFLECT')fr=sp?'_27':'_8';else if(p.hurtT>0)fr='_31';else if(p.dashT>0||p.hookT>0)fr='_12';else if(!p.ground){fr=p.jumps>=2?'_21':'_30';if(p.jumps>=2)rot=(t*14)%(Math.PI*2)*p.face}
  else if(Math.abs(p.vx)>30){const run=sp?['_3','_4','_5','_6']:['_15','_16','_17','_18'];fr=run[Math.floor(p.runD/34)%4]}else fr=sp?'_27':(Math.floor(t*1.4)%2?'_1':'_0');
  const blink=p.inv>0&&p.st!=='EXECUTE'&&p.dashT<=0&&p.smoke<=0&&p.hurtT>-0.9;
  const hh=Math.max(0,GY-p.y);c.fillStyle='rgba(0,0,0,.55)';c.beginPath();c.ellipse(p.x,GY+2,26*Math.max(.4,1-hh/250),5,0,0,7);c.fill();
  if(this.awaken){const col=PATHS[this.awaken].color;c.save();c.globalCompositeOperation='lighter';const g=c.createRadialGradient(p.x,p.y-50,5,p.x,p.y-50,70);g.addColorStop(0,col+'55');g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(p.x-70,p.y-120,140,140);c.strokeStyle=col;c.globalAlpha=.6;c.lineWidth=1.5;c.setLineDash([6,5]);c.beginPath();c.ellipse(p.x,GY,36,8,0,t*2,t*2+6);c.stroke();c.setLineDash([]);c.restore()}
  if(p.fire&&Math.random()<.5)this.parts.push({x:p.x+p.face*rand(10,40),y:p.y-rand(40,70),vx:rand(-20,20),vy:rand(-80,-30),l:.35,ml:.35,c:pick(['#fb923c','#fde047']),s:rand(2,4),g:-40,add:1});
  const sq=p.ground&&p.st==='IDLE'&&Math.abs(p.vx)<30?1+Math.sin(t*4)*.012:1;const sc=W.id==='odachi'?1.06:1;
  this.ribbon(c,p,t);c.save();if(blink)c.globalAlpha=.62+.12*Math.sin(t*9);if(p.smoke>0)c.globalAlpha=.35;c.translate(p.x,p.y);c.scale(1,sq);if(SV.set.fx){const rc=this.rimCol(),ga=c.globalAlpha;/* v84: 全身细描边（左/右/上各 1.3 px，淡）+ 原月光侧主轮廓：暗地面、暗背景上也能看清自己的腿和背 */for(const o of RIMO)drawFrame(c,fr,rc,o[0],o[1],p.face,sc,o[2]*ga,rot);drawFrame(c,fr,rc,1.6,-1.2,p.face,sc,.5*ga,rot)}drawFrame(c,fr,'base',0,0,p.face,sc,null,rot);c.restore();
  if(p.umb>0){c.save();c.translate(p.x+p.face*22,p.y-70);c.fillStyle='#7f1d1d';c.strokeStyle='#fca5a5';c.lineWidth=2;c.beginPath();c.ellipse(0,0,14,48,0,0,7);c.fill();c.stroke();c.strokeStyle='rgba(252,165,165,.6)';for(let i=-3;i<=3;i++){c.beginPath();c.moveTo(0,0);c.lineTo(Math.sign(p.face)*6,i*14);c.stroke()}c.restore()}
  if(p.defW>0){c.save();c.globalCompositeOperation='lighter';c.strokeStyle='#fbbf24';c.lineWidth=4;c.globalAlpha=Math.min(1,p.defW*6);c.beginPath();c.arc(p.x+p.face*16,p.y-56,40,p.face>0?-1.2:Math.PI-1.2,(p.face>0?1.2:Math.PI+1.2));c.stroke();c.restore()}
  if(p.shield){c.save();c.globalCompositeOperation='lighter';c.globalAlpha=.35+.1*Math.sin(t*6);c.drawImage(frameCv('_39','#9b6bff'),p.x-55,p.y-110,110,110);c.restore()}}
 rimCol(){const m=this.wd&&this.wd.moon;return m==='red'?'#ff7a68':m==='none'?'#ffb070':'#b4c8ff'}
 ribbon(c,p,t){if(p.dead)return;const hx=p.x-p.face*6,hy=p.y-84+(p.st==='ATTACK'?4:0);const sp=clamp(-p.vx/300,-1.4,1.4)-p.face*.55;c.save();c.strokeStyle='#c81e3a';c.lineCap='round';for(let k=0;k<2;k++){const L=26+k*8,ph=t*(9+k*2)+k;c.lineWidth=3-k;c.beginPath();c.moveTo(hx,hy);const x1=hx+sp*L*.5,y1=hy+4+Math.sin(ph)*3,x2=hx+sp*L,y2=hy+8+k*4+Math.sin(ph+1.3)*5+(Math.abs(p.vx)<40?10:0);c.quadraticCurveTo(x1,y1,x2,y2);c.stroke()}c.restore()}
 // v59 敌人的「危」与招式名在玩家之后再画：挤在一起时避让出来的标签不会被玩家身体挡住
 dq(f){if(this._dQ)this._dQ.push(f);else f()}
 /* v63 护送村人：村人的名牌 + 血条放进本帧标签表（_lbF），敌人的「危」/招式名会让开，不再盖住你要保护的人；
    名牌改在敌人和玩家之后绘制（_dQ 队列最前），不会被冲上来的足轻身体挡住。挨打时血条闪红 + 轻微抖动，♥≤5 时名牌变红。 */
 villTag(c){const v=this.vill,cx=v.x-this.camX,r=[cx-29,GY-130,cx+29,GY-101,v];if(!v.dead)this._lbF.push(r);v._tgR=r;
  this.dq(()=>{if(v.dead)return;c.save();const hf=v.flash>0?Math.min(1,v.flash/.3):0,j=hf?Math.sin(this.time*70)*1.6*hf:0,low=v.hp<=5;c.translate(j,0);
   c.fillStyle='rgba(10,8,14,.88)';c.beginPath();c.roundRect?c.roundRect(v.x-28,GY-129,56,27,5):c.rect(v.x-28,GY-129,56,27);c.fill();
   c.strokeStyle=hf?`rgba(248,113,113,${.5+.5*hf})`:low?'rgba(248,113,113,.55)':'rgba(134,239,172,.45)';c.lineWidth=1;c.stroke();
   c.fillStyle='rgba(255,255,255,.12)';c.fillRect(v.x-24,GY-110,48,4);c.fillStyle=hf?'#fca5a5':low?'#f87171':'#86efac';c.fillRect(v.x-24,GY-110,48*Math.max(0,v.hp/v.max),4);
   c.fillStyle=low?'#fecaca':'#f0fdf4';c.font='900 11px SBSerif,serif';c.textAlign='center';c.textBaseline='alphabetic';c.fillText('村人 ❤'+Math.max(0,v.hp),v.x,GY-114);c.restore()})}
 /* v64 护送关：站在村人身边的敌人，头顶血条/架势条原本正好落在村人名牌（GY-130…GY-101）的高度，被名牌盖住一半。
    现在敌人血条与名牌横向相交时，平滑（约 0.15 秒）抬到名牌上方；离开后平滑落回（进 54 / 出 62 的回差，站在边上不会上下抖）。精锐/名号字随血条一起走。 */
 vlBarY(e,y,bw){const v=this.vill;let to=0;e._vlOn=!!(v&&!v.dead&&Math.abs(e.x-v.x)<bw/2+(e._vlOn?39:31)&&y+9>GY-131&&y-1<GY-100);if(e._vlOn)to=(GY-142)-y;
  const t=this.time,dt=e._vlT==null?1:Math.max(0,Math.min(.1,t-e._vlT));e._vlT=t;const o=e._vlO||0;e._vlO=o+(to-o)*(1-Math.exp(-dt*22));if(Math.abs(e._vlO-to)<.4)e._vlO=to;const yy=y+e._vlO;e._vbR=[e.x-bw/2-1,yy-1,e.x+bw/2+1,yy+8,t];return yy}
 /* v70 危标让位：相邻敌人的血条被抬到第二排时，会钻进「危 · 招式」牌底下被盖住；现在危牌按其他敌人血条（_vbR）整体上移让出（跟随血条自身的缓动）；若上移会顶到 HUD，则不上移，改为横移刚好让开那条血条（不超过半个牌宽+16）；被危牌压住的精锐/名号小字暂时隐去（血条本身是金色，仍看得出精锐） */
 dgLift(e,hx,y,hw,up,dn){let to=0;const bot=y+dn,ob=[],cz=[];for(const o of this.en){if(o===e||o.boss||o.clone)continue;const q=o._vbR;if(!q||q[4]<this.time-.1||o.hp<=0||o.dead)continue;const tp=q[1]+Math.min(0,(o._bLT||0)-(o._bL||0));ob.push([q[0],tp,q[2],q[3]]);if(!(q[0]<hx+hw&&q[2]>hx-hw))continue;const tx=o.elite?(o.named?14:12):0;if(tx&&q[1]-tx<bot-1.5&&q[3]>y-up)o._dgHt=this.time;if(tp<bot-1.5&&q[3]>y-up){to=Math.min(to,tp-2-bot);cz.push(q)}}
  to=Math.max(-24,to);let dx=0,dy=to;if(to<0&&this.zoom<1.01){const H=this.hudRects(),cx=this.camX,hh=(x,yy)=>H.some(r=>x-hw-cx<r[2]&&x+hw-cx>r[0]&&yy-up<r[3]&&yy+dn>r[1]);if(hh(hx,y+to)){const bb=(x)=>ob.some(q=>x-hw<q[2]&&x+hw>q[0]&&q[1]<bot-1.5&&q[3]>y-up),okx=x=>x-hw-cx>=2&&x+hw-cx<=this.W-2&&!hh(x,y)&&!bb(x);let L=Infinity,R=-Infinity;for(const q of cz){L=Math.min(L,q[0]);R=Math.max(R,q[2])}const C=[L-6-hw-hx,R+6+hw-hx].filter(d=>Math.abs(d)<=hw+16&&okx(hx+d)).sort((a,b)=>Math.abs(a)-Math.abs(b));if(C.length){dx=C[0];dy=0}}}
  const t2=performance.now()/1000,fr=e._dlT==null||t2-e._dlT>.25,k=fr?1:1-Math.exp(-Math.min(.1,Math.max(0,t2-e._dlT))*22);e._dlT=t2;const v=e._dlV&&!fr?e._dlV:[dx,dy];if(dx*v[0]<0||Math.abs(dx)>Math.abs(v[0]))v[0]=dx;else v[0]+=(dx-v[0])*k;v[1]=dy<v[1]?dy:v[1]+(dy-v[1])*k;if(Math.abs(v[0]-dx)<.4)v[0]=dx;if(Math.abs(v[1]-dy)<.4)v[1]=dy;e._dlV=v;return [Math.round(v[0]),Math.round(v[1])]}
 drawEnemy(c,e){const t=this.time;let fr;const sp=e.set==='spear';
  if(e.st==='BROKEN')fr='_8';else if(e.st==='STUN'||e.st==='HURT')fr='_31';
  else if(e.st==='WINDUP'){const k=e.atk;fr=k==='ACT'?(sp?'_27':'_37'):sp?(k==='SWEEP'?'_8':'_27'):k==='SWEEP'?'_8':k==='THRUST'?'_37':k==='GRAB'?'_14':'_24'}
  else if(e.st==='STRIKE'){const k=e.atk;fr=k==='ACT'?'_26':sp?(k==='SWEEP'?'_2':'_28'):k==='SWEEP'?'_20':k==='THRUST'?'_12':k==='GRAB'?'_12':(e.stT>.11?'_25':'_26')}
  else if(e.st==='AIM'||e.st==='FUSE')fr='_14';else{const run=sp?['_3','_4','_5','_6']:['_15','_16','_17','_18'];const moving=e.st==='APPROACH'&&!(e.ranged&&Math.abs(this.p.x-e.x)<=e.range)&&!(e.hold&&!e.holdMv);fr=moving?run[Math.floor(e.anim*9)%4]:(sp?'_27':'_1')}
  const alpha=e.clone?.55*e.alpha:e.alpha;if(alpha<=.02)return;
  c.fillStyle='rgba(0,0,0,.55)';c.beginPath();c.ellipse(e.x,GY+2,24*e.sc,5,0,0,7);c.fill();
  if(e.boss||e.elite){c.save();c.globalCompositeOperation='lighter';if(e.phase3&&Math.random()<.6)this.parts.push({x:e.x+rand(-40,40),y:GY-rand(0,e.h*1.1),vx:rand(-20,20),vy:rand(-120,-50),l:.7,ml:.7,c:pick(['#ff3b3b','#f97316','#7f1d1d']),s:rand(2,4),g:0,add:1});const col=e.elite?'rgba(251,191,36,':e.v==='saint'?'rgba(120,200,255,':e.v==='iceoni'?'rgba(150,210,255,':'rgba(255,40,40,';const g=c.createRadialGradient(e.x,GY-e.h*.5,5,e.x,GY-e.h*.5,e.h*.75);g.addColorStop(0,col+(e.elite?'.18)':e.phase3?'.42)':'.25)'));g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(e.x-e.h,GY-e.h*1.3,e.h*2,e.h*1.4);c.restore();if(e.boss&&Math.random()<.4)this.parts.push({x:e.x+rand(-30,30),y:GY-rand(0,e.h),vx:rand(-10,10),vy:rand(-60,-20),l:.6,ml:.6,c:e.v==='saint'?'#bfe8ff':e.v==='iceoni'?'#e0f2fe':'#ff4a3a',s:rand(1.5,3),g:0,add:1})}
  if(e.st==='WINDUP'&&e.atk!=='ACT'){const k=e.wT/e.wD;c.save();c.globalCompositeOperation='lighter';c.globalAlpha=(.25+k*.5)*alpha;drawFrame(c,fr,e.atk==='NORMAL'?'#ff3040':e.atk==='GRAB'?'#ff00aa':'#ff0000',e.x,GY,e.face,e.sc*1.04);c.restore()}
  if(e.st==='FUSE'&&Math.floor(t*12)%2){c.save();c.globalCompositeOperation='lighter';drawFrame(c,fr,'#ff6000',e.x,GY,e.face,e.sc*1.05);c.restore()}
  if(SV.set.fx&&e.flash<=0)drawFrame(c,fr,this.rimCol(),e.x+1.6,GY-1.2,e.face,e.sc,alpha*.45);drawFrame(c,fr,e.flash>0?'flash':e.v,e.x,GY,e.face,e.sc,alpha);
  if(e.boss&&e.bk&&alpha>.3)drawBossDeco(c,{x:e.x,y:GY,sc:e.sc,face:e.face,bk:e.bk,t,p2:e.phase2,st:e.st});
  if((e.boss||e.mvn)&&e.mvT>0){const a=Math.min(1,e.mvT*3);let y=e.boss?Math.max(112,GY-e.h-30):GY-e.h+8,x=e.x;c.save();c.globalAlpha=a;c.font='900 16px SBSerif,serif';c.textAlign='center';{const hw=c.measureText(e.mvName).width/2+3;if(hw*2<this.W)x=clamp(x,this.camX+hw+2,this.camX+this.W-hw-2);const LF=this._lbF||(this._lbF=[]),ex=LF.filter(r=>r[4]!==e);if(e._dgR&&e._dgT>this.time-.1)ex.push(e._dgR);const o=this.hudDodge(e,'_mvD',x-this.camX,y,hw,15,6,ex);x+=o[0];y+=o[1];e._mvR=[x-this.camX-hw,y-15,x-this.camX+hw,y+6];LF.push([e._mvR[0]-2,e._mvR[1]-2,e._mvR[2]+2,e._mvR[3]+2,e])}c.restore();const mn=e.mvName,mc=e.fz?'#fbbf24':e.phase2?'#fda4af':e.mvn?'#fdba74':'#fde68a';this.dq(()=>{c.save();c.globalAlpha=a;c.font='900 16px SBSerif,serif';c.textAlign='center';c.lineWidth=4;c.strokeStyle='#0a0508';c.strokeText(mn,x,y);c.fillStyle=mc;c.fillText(mn,x,y);c.restore()})}else if(e._mvD){e._mvD=null;e._mvR=null}
  if(e.burn>0){c.save();c.globalCompositeOperation='lighter';c.globalAlpha=.25;drawFrame(c,fr,'#ff7020',e.x,GY,e.face,e.sc);c.restore()}
  // 装备
  if(e.shield&&!e.broken){c.save();c.translate(e.x+e.face*16*e.sc,GY-52*e.sc);c.fillStyle='#6b4423';c.strokeStyle='#2a1a0c';c.lineWidth=2;c.fillRect(-6,-32,12,60);c.strokeRect(-6,-32,12,60);c.fillStyle='#b91c1c';c.beginPath();c.arc(0,-2,4,0,7);c.fill();c.restore()}
  if(e.ranged==='arrow'){c.save();c.translate(e.x+e.face*14,GY-62);c.strokeStyle='#8b5a2b';c.lineWidth=2.5;c.beginPath();c.arc(0,0,24,e.face>0?-1.3:Math.PI-1.3+0,e.face>0?1.3:Math.PI+1.3);c.stroke();c.strokeStyle='rgba(255,255,255,.6)';c.lineWidth=1;c.beginPath();c.moveTo(Math.cos(1.3)*24*e.face,-Math.sin(1.3)*24);c.lineTo(e.st==='AIM'?-e.face*10*Math.min(1,e.wT/e.wD):0,0);c.lineTo(Math.cos(1.3)*24*e.face,Math.sin(1.3)*24);c.stroke();c.restore()}
  if(e.ranged==='gun'){c.save();c.translate(e.x+e.face*8,GY-64);c.fillStyle='#3b2a1a';c.fillRect(e.face>0?-6:-40,-3,46,5);c.fillStyle='#222';c.fillRect(e.face>0?18:-40,-2,22,3);c.restore();
   if(e.st==='AIM'){const k=e.wT/e.wD;c.strokeStyle=`rgba(255,30,30,${.3+k*.6})`;c.lineWidth=1+k*2;c.beginPath();c.moveTo(e.x+e.face*40,GY-64);c.lineTo(e.x+e.face*900,GY-64);c.stroke()}}
  if(e.bomb){c.fillStyle='#1c1917';c.beginPath();c.arc(e.x-e.face*10,GY-72,10,0,7);c.fill();c.fillStyle=Math.floor(t*10)%2?'#fde047':'#f97316';c.beginPath();c.arc(e.x-e.face*10,GY-84,3,0,7);c.fill()}
  const danger=(e.st==='WINDUP'&&(e.atk==='THRUST'||e.atk==='SWEEP'||e.atk==='GRAB'))||(e.st==='AIM'&&e.ranged==='gun')||e.st==='FUSE';
  if(!e.boss&&!e.clone){{const t2=performance.now()/1000,dt=e._blT==null?1:Math.max(0,Math.min(.1,t2-e._blT)),k=1-Math.exp(-dt*18);e._blT=t2;const wT=e._bwT||46,lT=e._bLT||0;e._bw=e._bw==null?wT:e._bw+(wT-e._bw)*k;e._bL=e._bL==null?lT:e._bL+(lT-e._bL)*k;if(Math.abs(e._bw-wT)<.4)e._bw=wT;if(Math.abs(e._bL-lT)<.4)e._bL=lT}const bw=Math.round(e._bw),y=this.vlBarY(e,Math.round(GY-e.h-20+e._bL),bw);c.fillStyle='rgba(10,8,14,.85)';c.fillRect(e.x-bw/2-1,y-1,bw+2,9);c.fillStyle=e.elite?'#fbbf24':'#e11d48';c.fillRect(e.x-bw/2,y,bw*Math.max(0,e.hp/e.maxHp),3);const r=e.post/e.maxPost;c.fillStyle=r>=1?'#ef4444':r>.7?'#fb923c':'#fbbf24';c.fillRect(e.x-bw*r/2,y+4,bw*r,3);if(e.elite&&!danger&&!(e._dgHt>=this.time-.12)){c.fillStyle=e.named?'#fdba74':'#fbbf24';c.font=e.named?'900 11px SBSerif,serif':'900 9px SBSerif,serif';c.textAlign='center';if(e.named){c.lineWidth=3;c.strokeStyle='#0a0508';c.strokeText(e.name,e.x,y-5)}c.fillText(e.named?e.name:'精锐',e.x,y-(e.named?5:4))}}
  /* v67 处决时限环：金环随剩余处决时间收拢，最后 1.2 秒转红；脉动放缓（原 3 Hz 快闪） */
  if(e.broken){const bf=e.st==='BROKEN'?clamp(e.stT/(e.brkD||4.5),0,1):1,late=e.st==='BROKEN'&&e.stT<1.2,s=1+Math.sin(t*(late?11:5.5))*(late?.07:.045),y=GY-e.h*.62,ex=e.x;e._bf=bf;const zf=()=>{c.save();c.translate(ex,y);c.scale(s,s);c.globalCompositeOperation='lighter';const g=c.createRadialGradient(0,0,4,0,0,40);g.addColorStop(0,'rgba(255,40,60,.9)');g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(-40,-40,80,80);c.globalCompositeOperation='source-over';c.fillStyle='#b3122e';c.beginPath();c.arc(0,0,15,0,7);c.fill();c.strokeStyle='#fbbf24';c.lineWidth=1.5;c.stroke();c.fillStyle='#fff';c.font='900 13px SBSerif,serif';c.textAlign='center';c.textBaseline='middle';c.fillText('斬',0,1);c.lineCap='round';c.lineWidth=3.5;c.strokeStyle='rgba(10,5,8,.7)';c.beginPath();c.arc(0,0,21,0,7);c.stroke();c.lineWidth=2.5;c.strokeStyle=late?'#f87171':'#fbbf24';c.beginPath();c.arc(0,0,21,-Math.PI/2,-Math.PI/2+bf*Math.PI*2);c.stroke();c.restore()};if(this._zQ)this._zQ.push(zf);else zf()}
  if(!danger&&e._dgD)e._dgD=null;
  if(danger&&e._dgSk&&e._dgD)e._dgD=null;if(danger&&!e._dgSk){const s=1+Math.sin(t*30)*.06,ov=!e.boss&&!e.clone;let y=ov?GY-e.h-37:GY-e.h-48;const lab=this.dgLab(e)+(e._dgN>1?' ×'+e._dgN:'');const em=(e.x<this.camX||e.x>this.camX+this.W)?96:48;c.font='900 11px SBSerif,serif';const dhw=Math.max(19,c.measureText(lab).width/2+6)*1.06,hx0=ov?clamp(e._dgN>1?e._dgX:e.x,this.camX+em,this.camX+this.W-em):clamp(e.x,this.camX+dhw+2,this.camX+this.W-dhw-2),dup=31*(ov?.9:1),ddn=(ov?17:19),lf=ov?this.dgLift(e,hx0,y,dhw,dup,ddn):[0,0],LF=this._lbF||(this._lbF=[]),dg=this.hudDodge(e,'_dgD',hx0+lf[0]-this.camX,y+=lf[1],dhw,dup,ddn,LF.filter(r=>r[4]!==e)),hx=hx0+lf[0]+dg[0];y+=dg[1];e._dgR=[hx-this.camX-dhw,y-dup,hx-this.camX+dhw,y+ddn];e._dgT=this.time;LF.push([e._dgR[0]-2,e._dgR[1]-2,e._dgR[2]+2,e._dgR[3]+2,e]);const lc=e.atk==='SWEEP'?'#fbbf24':e.atk==='THRUST'?'#67e8f9':'#f9a8d4';this.dq(()=>{c.save();c.globalAlpha=1;c.translate(hx,y);c.scale(s,s);c.font=ov?'900 30px SBSerif,serif':'900 34px SBSerif,serif';c.textAlign='center';c.lineWidth=5;c.strokeStyle='#1a0003';c.strokeText('危',0,0);c.fillStyle='#ff2a2a';c.fillText('危',0,0);c.font='900 11px SBSerif,serif';const ly=ov?13:15;if(ov){const tw=c.measureText(lab).width+10;c.fillStyle='rgba(16,4,8,.82)';c.beginPath();c.roundRect?c.roundRect(-tw/2,ly-11,tw,14,4):c.rect(-tw/2,ly-11,tw,14);c.fill()}c.fillStyle=lc;c.lineWidth=3;c.strokeText(lab,0,ly);c.fillText(lab,0,ly);c.restore()});
   if(e.st==='WINDUP'&&e.atk==='SWEEP'){c.strokeStyle='rgba(251,191,36,.7)';c.lineWidth=3;c.setLineDash([8,6]);c.beginPath();c.moveTo(e.x,GY-6);c.lineTo(e.x+e.face*(e.step&&e.step.act==='charge'?400:e.range+30),GY-6);c.stroke();c.setLineDash([])}}
  if(e.st==='WINDUP'&&e.atk==='NORMAL'){const ready=e.wT>=e.wD-.22;if(ready){c.save();c.globalCompositeOperation='lighter';const x=e.x+e.face*30*e.sc,y=GY-80*e.sc,s=22+Math.sin(t*40)*4;c.strokeStyle='#fde68a';c.lineWidth=3;c.beginPath();c.moveTo(x-s,y);c.lineTo(x+s,y);c.moveTo(x,y-s);c.lineTo(x,y+s);c.stroke();c.restore()}}}

 /* ---------- 军令（每局三条小目标）---------- */
 bountyTick(){if(!this.bounties||this.time-(this._bt||0)<.35)return;this._bt=this.time;let h='';for(const x of this.bounties){const v=Math.min(x.goal,this.rc[x.b.k]||0);if(!x.done&&v>=x.goal){x.done=true;this.soulRun+=x.b.r;toast(`📜 军令完成：<b>${x.b.n} ${x.goal}</b> · +${x.b.r} 魂玉`);AU.forge()}h+=`<div class="${x.done?'ok':''}">${x.done?'✓':'◇'} ${x.b.n} ${v}/${x.goal}</div>`}const el=$('bnt');if(el&&el._h!==h){el._h=h;el.innerHTML=h}}
 /* ---------- HUD ---------- */
 drNew(e){const d=this.dr;this.drEnd();d.n++;d.cur=1;d.h0=d.hit;this.hud()}
 drEnd(){const d=this.dr;if(!d||!d.cur)return;d.cur=0;const p=this.p;if(d.hit===d.h0){d.ok++;d.str++;d.best=Math.max(d.best,d.str);this.text(p.x,p.y-150,d.str>=3?'化解 · 连 '+d.str:'化解 ✓','#86efac',1);try{AU.tone(660,.12,'sine',.035,880)}catch(_){}}else d.str=0;this.hud()}
 /* v71 终式：开招时金色招名 + 蓄势环，整套化解不中招 = 破式 */
 fzStart(e){const n=MN[e.bk]&&MN[e.bk][e.fin];e.fz={seq:e.seq,h0:this.pHitN||0,lv:e.lives};if(n){e.mvName=n;e.mvT=1.3}e.wD+=.3;this.ring(e.x,GY-e.h*.5,'#fbbf24',120,4);try{AU.tone(392,.45,'sine',.045,262)}catch(_){}}
 fzTick(e){const z=e.fz;if(e.seq!==z.seq||e.lives!==z.lv||e.hp<=0){e.fz=null;return}const end=['RECOVER','STUN','BROKEN','APPROACH'].includes(e.st);if(!end){e.mvT=Math.max(e.mvT,.4);return}e.fz=null;const h=(this.pHitN||0)-z.h0;
  if(h>0){this.text(e.x,GY-e.h-62,'终式 · 中了 '+h+' 招','#fca5a5',1.1);return}
  if(e.st==='RECOVER'||e.st==='APPROACH'||e.parried||e.broken){if(!e.broken)this.posture(e,e.maxPost*.45);if(e.st!=='BROKEN'){e.st='STUN';e.stT=Math.max(e.stT||0,1.2)}this.stamp('破式',this.cx(),LH*.42,'#fbbf24',52);this.text(this.p.x,this.p.y-150,'终式化解 · 架势大损','#fde68a',1.3);this.hitstop=Math.max(this.hitstop||0,.08);this.shake=Math.max(this.shake,8);try{AU.tone(523,.35,'sine',.045,784)}catch(_){}
   if(this.mode!=='drill'){const ck='B_'+e.bk;SV.codex[ck]=SV.codex[ck]||{seen:1,k:0};SV.codex[ck].fz=(SV.codex[ck].fz||0)+1}this.rc.fz=(this.rc.fz||0)+1}}
 drTick(){const d=this.dr;if(!d||!d.cur)return;const e=this.en.find(x=>x.drill);if(!e){d.cur=0;return}if(e.seq!==MOVES[d.mv]||['RECOVER','STUN','APPROACH','HURT','BROKEN'].includes(e.st))this.drEnd()}
 hud(){const p=this.p;if(!this.W_)return;$('title').textContent=(this.awaken?PATHS[this.awaken].ult:this.school?PATHS[this.school].name.split('·')[1]:'影武者')+' Lv.'+this.level;$('artN').parentElement.querySelector('span').textContent=this.school?SCHOOL[this.school].art:'奥义';let h='';for(let i=0;i<p.maxHp;i++)h+=`<i class="${i<p.hp?'on':''}"></i>`;$('hp').innerHTML=h;
  $('em').innerHTML=icon('tied-scroll','font-size:13px')+' '+p.em;$('artN').textContent=p.em;$('bArt').classList.toggle('dis',p.em<=0);
  const T=TOOLS.find(t=>t.id===this.tools[this.ti]);if(T){const b=$('bTool');if(b._t!==T.id){b._t=T.id;b.innerHTML=icon(T.icon)+`<span>${T.n}</span><i id="toolN">${T.cost}</i>`}$('bTool').classList.toggle('dis',p.em<T.cost);$('bSwap').classList.toggle('hide',this.tools.length<2)}
  $('healN').textContent=p.gourd;$('bHeal').classList.toggle('dis',p.gourd<=0);
  $('build').innerHTML=this.awaken?`<span style="color:${PATHS[this.awaken].color}">★ ${PATHS[this.awaken].ult}</span>`:Object.entries(this.pc).filter(e=>e[1]).map(([k,v])=>`<span style="color:${PATHS[k].color}">${icon(PATHS[k].icon,'font-size:12px')}${v}</span>`).join(' ');
  $('wave').textContent=this.mode==='world'?worldWaveText():this.mode==='story'?CHAPTERS[this.ci].n+' '+(this.ci+1)+'-'+(this.si+1)+' · '+this.stageCfg.n:this.mode==='rush'?'首领连战 '+(this.rushI+1)+'/5':this.mode==='drill'?'首领卷 · 演武 · '+((BOSSES[this.opt.bk]||{n:''}).n.split('·').pop()):(this.mode==='daily'?'每日试炼':'无尽血战')+' · 第 '+this.wave+' 阵';
  $('sParry').textContent=this.parries;$('sCounter').textContent=this.counters;$('sScore').textContent=this.score;$('xp').firstChild.style.width=Math.min(100,this.xp/this.xpNext*100)+'%'}
 hudTick(){const p=this.p;this.bountyTick();const r=p.post/p.maxPost;$('ppost').firstChild.style.width=Math.min(100,r*100)+'%';$('ppost').classList.toggle('hot',r>.7);$('sScore').textContent=this.score;
  const cb=$('combo');if(this.combo>=3){cb.style.opacity=1;$('comboN').textContent=this.combo}else cb.style.opacity=0;
  const xe=this.en.find(e=>e.broken&&Math.abs(e.x-p.x)<280),ex=!!xe;const bs=$('bSlash');if(ex!==bs._ex){bs._ex=ex;bs.classList.toggle('exec',ex);bs.innerHTML=icon(ex?'bloody-sword':(this.W_?this.W_.icon:'katana'))+`<span>${ex?'处决':'斩'}</span>`}
  /* v67 处决键上的时限环（与敌人头上的 斬 环同步；按 2% 取整，少写样式） */
  if(ex){const f=xe.st==='BROKEN'?clamp(xe.stT/(xe.brkD||4.5),0,1):1,q=Math.round(f*50)/50,lt=xe.st==='BROKEN'&&xe.stT<1.2;if(q!==bs._exq){bs._exq=q;bs.style.setProperty('--ex',q)}if(lt!==bs._lt){bs._lt=lt;bs.classList.toggle('late',lt)}}else if(bs._lt){bs._lt=false;bs.classList.remove('late')}
  const o=this.obj,ob=$('obj');if(o){let s='';if(o.type==='clear')s=`清剿 ${this.killed}/${o.n}`;else if(o.type==='survive')s=`坚守 ${Math.ceil(o.left)}s`;else if(o.type==='defend')s=`护送村人 ❤${Math.max(0,this.vill?this.vill.hp:0)} · ${Math.ceil(o.left)}s`;else if(o.type==='timed')s=`限时清剿 ${this.killed}/${o.n} · ${Math.ceil(o.left)}s`;else if(o.type==='boss'||o.type==='duo')s='击败首领';else if(o.type==='rush')s=`用时 ${Math.floor(this.rushT||0)}s`;else if(o.type==='drill'){const d=this.dr||{};s=`${drillMvName(d.bk,d.mv)} · 出招 ${d.n||0} · 化解 ${d.ok||0}${d.str>=2?' · 连 '+d.str:''}`}else s=`本阵 ${this.killed}/${o.n}`;ob.textContent=s;ob.classList.remove('split');ob.classList.toggle('warn',(o.left!=null&&o.left<10&&(o.type==='timed'))||(this.vill&&this.vill.hp<=3))}
  if(this.boss){const b=this.boss;$('bhp').firstChild.style.width=Math.max(0,b.hp/b.maxHp*100)+'%';$('bpost').firstChild.style.width=Math.min(100,b.post/b.maxPost*100)+'%';$('bpost').classList.toggle('hot',b.post/b.maxPost>.7);$('bLives').textContent=b.lives>1?'◆'.repeat(b.lives):''}}
}
const todayKey=()=>{const d=new Date();return d.getFullYear()*10000+(d.getMonth()+1)*100+d.getDate()};

/* v77 暂停页「秘卷」行：按下方图标实际列出的秘卷逐流派计数（各流派用自己的颜色），写明离觉醒还差几卷；
   以前只读 G.pc，图标一排却写着「尚未参悟秘卷」（如直接放入秘卷时）；觉醒后写明已觉醒的奥义。 */
function pauseBuildUI(g){const el=$('pauseBuild');if(!el)return;const n={};for(const id of g.skills){const s=SKILLS.find(x=>x.id==id);if(s&&s.path&&PATHS[s.path])n[s.path]=(n[s.path]||0)+1}
 for(const k in g.pc)if(PATHS[k]&&(g.pc[k]||0)>(n[k]||0))n[k]=g.pc[k];
 const sh=k=>PATHS[k].name.split('·').pop(),AN=k=>k===g.school?g.awkN||4:4,ks=Object.keys(PATHS).filter(k=>n[k]);
 if(g.awaken&&PATHS[g.awaken]){el.innerHTML=`<span style="color:${PATHS[g.awaken].color}">★ 已觉醒 · ${PATHS[g.awaken].ult}</span>`;return}
 if(!ks.length){el.textContent='尚未参悟秘卷 · 升级时选秘卷';return}
 const best=ks.reduce((a,k)=>AN(k)-n[k]<AN(a)-n[a]?k:a,ks[0]),left=AN(best)-n[best];
 el.innerHTML=ks.map(k=>`<span style="color:${PATHS[k].color}">${sh(k)} ${Math.min(n[k],AN(k))}/${AN(k)}</span>`).join('　')+(left>0?`<span>　· ${sh(best)}再得 ${left} 卷觉醒</span>`:'')}
