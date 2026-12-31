Object.assign(Game.prototype,{
// 顶部 HUD 元素在画布逻辑坐标中的矩形（上沿延伸到屏外：浮字升过 HUD 顶部也算压住；每 0.25 s 重新量一次，连斩数出现/消失时立即重量）
 hudRects(){const cbOn=$('combo').style.opacity==='1';if(this._hudR&&this.time-this._hudT<.25&&this._hudCb===cbOn)return this._hudR;this._hudT=this.time;this._hudCb=cbOn;const S=this.S,out=[];
  if($('hud').classList.contains('hide'))return this._hudR=out;
  for(const id of ['pl','stats','bMap','pauseB','wave','obj','bnt','boss','combo']){const e=$(id);if(!e||!e.offsetWidth||e.classList.contains('hide'))continue;if(id==='combo'&&!cbOn)continue;if((id==='wave'||id==='obj'||id==='bnt')&&!e.textContent.trim())continue;const r=e.getBoundingClientRect();if(r.width<2||r.height<2)continue;out.push([r.left/S-2,-999,r.right/S+2,r.bottom/S+2])}
  return this._hudR=out},
 // v62 触控按钮（含「交谈」）在画布上的矩形 [l,t,r,b]（画布单位），给名牌避让用；.25 秒缓存，按钮显隐立即生效
 ctlRects(){const ids=['bSlash','bParry','bJump','bDash','bArt','bTool','bHeal','bAct','bSwap'],k=ids.map(i=>{const e=$(i);return e&&e.offsetWidth&&!e.classList.contains('hide')?1:0}).join('');
  if(this._ctR&&this.time-this._ctT<.25&&this._ctK===k)return this._ctR;this._ctT=this.time;this._ctK=k;const S=this.S,out=[];
  if(!$('ctl').classList.contains('hide'))ids.forEach((i,n)=>{if(k[n]!=='1')return;const r=$(i).getBoundingClientRect();if(r.width>2)out.push([r.left/S,r.top/S,r.right/S,r.bottom/S])});return this._ctR=out},
 // 敌人头顶的提示（首领招式名、「危」警示）避开顶部 HUD：矩形 [sx-hw,y-up,sx+hw,y+dn]（画布单位，sx 为屏幕横坐标）压住 HUD 时下移到它下方
 // （小幅横移 ≤64 也可），不越过 GY-20；extra 为还要避开的矩形；结果按对象/键缓和移动并粘住，返回 [dx,dy]
 // v58 同一种「危」叠在一起：几名杂兵（不含首领与分身）同时出同一类招、头顶标签会互相压住时，只画一个「危」，放在他们中间，标签后加「×N」（不同类的标签、首领的「危」与招式名在 drawEnemy 里经 _lbF 互相避让）
 dgLab(e){return e.st==='FUSE'?'自爆 · 快闪开':e.st==='AIM'?'铁炮 · 闪避/跳':e.atk==='SWEEP'?'下段 · 跳起':e.atk==='GRAB'?'擒拿 · 闪开':'突刺 · 弹刀见切'},
 /* v69 并排血条：两个敌人靠得近时，血条按间距收窄（最窄 26 px），贴得太近就把其中一条抬高 11 px，不再首尾相压 */
 barLay(){const L=[];for(const e of this.en){e._bLp=e._bLT||0;e._bwT=46;e._bLT=0;if(e.boss||e.clone||e.hp<=0||e.dead)continue;if(e.x<this.camX-80||e.x>this.camX+this.W+80)continue;L.push(e)}
  for(const e of L){let d=1e9;for(const o of L)if(o!==e&&Math.abs(o.h-e.h)<12)d=Math.min(d,Math.abs(o.x-e.x));e._bwT=d>=50?46:Math.max(26,Math.round(d-4))}
  const DG=e=>(e.st==='WINDUP'&&(e.atk==='THRUST'||e.atk==='SWEEP'||e.atk==='GRAB'))||(e.st==='AIM'&&e.ranged==='gun')||e.st==='FUSE';for(const e of L)e._bDg=DG(e);L.sort((a,b)=>(b._bDg-a._bDg)||((a._bLp?1:0)-(b._bLp?1:0))||(a.x-b.x));const P=[];for(const e of L){const w=e._bwT,y0=GY-e.h-20,dg=e._bDg,tx=e.elite?(e.named?14:12):0;
   const m=e._bLp?7:2,R=c=>[e.x-w/2-m,y0+c-2-tx,e.x+w/2+m,y0+c+9],hit=r=>P.some(q=>r[0]<q[2]&&r[2]>q[0]&&r[1]<q[3]&&r[3]>q[1]);let lc=0;
   if(hit(R(0))&&!dg&&!hit(R(-11)))lc=-11;e._bLT=lc;P.push(R(lc))}},
 dgGroup(){const L=[];for(const e of this.en){e._dgSk=0;e._dgN=0;const d=(e.st==='WINDUP'&&(e.atk==='THRUST'||e.atk==='SWEEP'||e.atk==='GRAB'))||(e.st==='AIM'&&e.ranged==='gun')||e.st==='FUSE';if(d&&!e.boss&&!e.clone&&e.x>this.camX-20&&e.x<this.camX+this.W+20)L.push(e)}if(L.length<2)return;
  const used=new Set();for(const a of L){if(used.has(a))continue;const lab=this.dgLab(a),g=[a];used.add(a);let grow=true;while(grow){grow=false;for(const b of L){if(used.has(b)||this.dgLab(b)!==lab)continue;if(g.some(o=>Math.abs(o.x-b.x)<84&&Math.abs(o.h-b.h)<40)){g.push(b);used.add(b);grow=true}}}
   if(g.length>1){a._dgN=g.length;a._dgX=g.reduce((m,o)=>m+o.x,0)/g.length;for(const o of g)if(o!==a)o._dgSk=1}}},
 hudDodge(o,k,sx,y,hw,up,dn,extra){if(this.zoom>=1.01){o[k]=null;return [0,0]}const R=extra&&extra.length?this.hudRects().concat(extra):this.hudRects(),now=performance.now(),st=o[k]||(o[k]={x:0,y:0,tg:null,n:now});
  const hit=(dx,dy)=>R.find(r=>sx+dx+hw>r[0]&&sx+dx-hw<r[2]&&y+dy+dn>r[1]&&y+dy-up<r[3]),ok=(dx,dy)=>!(sx+dx-hw<0||sx+dx+hw>this.W||y+dy+dn>GY-20||hit(dx,dy));let tx=0,ty=0;
  if(R.length&&hit(0,0)){let best=st.tg&&(st.tg[0]||st.tg[1])&&ok(st.tg[0],st.tg[1])?[st.tg[0],st.tg[1],0]:null,dy0=0;
   if(!best)for(let i=0;i<5;i++){const h=hit(0,dy0);if(!h){best=[0,dy0];break}const dn2=h[3]+up+3-y;const C=[[h[0]-hw-3-sx,dy0],[h[2]+hw+3-sx,dy0],[0,dn2]];if(h.length>4&&!dy0)C.push([0,h[1]-dn-3-y,1]);for(const [dx,dy,u] of C){if(Math.abs(dx)>64||!ok(dx,dy)||u&&y+dy-up<4)continue;const d=Math.abs(dx)+Math.abs(dy)*(u?1:1.3);if(!best||d<best[2])best=[dx,dy,d]}if(best)break;dy0=dn2}
   if(best){tx=best[0];ty=best[1]}else{ty=Math.max(0,Math.min(GY-20-dn-y,R.reduce((m,r)=>sx+hw>r[0]&&sx-hw<r[2]&&y-up<r[3]?Math.max(m,r[3]+up+3-y):m,0)))}}
  st.tg=[tx,ty];const a=1-Math.exp(-Math.min(.1,(now-st.n)/1000)*16);st.n=now;if(st.fresh!==false){st.x=tx;st.y=ty;st.fresh=false}else{st.x+=(tx-st.x)*a;st.y+=(ty-st.y)*a}return [st.x,st.y]},
 drawBG(c){const W=this.W,t=this.time,wd=this.wd;const sky=c.createLinearGradient(0,0,0,GY);const pal={'meadow-day':['#07030a','#2a0710','#3d0c14'],'forest-dusk':['#05040c','#160c22','#24112a'],'snow-mountains':['#04060c','#0d1424','#1a2236']}[wd.sc];sky.addColorStop(0,pal[0]);sky.addColorStop(.6,pal[1]);sky.addColorStop(1,pal[2]);c.fillStyle=sky;c.fillRect(0,0,W,LH);
  // 星
  c.fillStyle='rgba(255,255,255,.5)';for(let i=0;i<40;i++){const x=(i*137.5)%W,y=(i*71.3)%(GY*.6);if((i+Math.floor(t*2))%7)c.fillRect(x,y,1,1)}
  // 月
  if(wd.moon!=='none'&&F.moon){const red=wd.moon==='red'||this.mode!=='world'&&this.wave>=10;const mx=W*.74,my=LH*.24,mr=LH*.17;const g=c.createRadialGradient(mx,my,mr*.6,mx,my,mr*2.6);g.addColorStop(0,red?'rgba(225,40,50,.35)':'rgba(200,210,255,.18)');g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(mx-mr*3,my-mr*3,mr*6,mr*6);
   const mc=frameCv('moon',red?'redmoon':'palemoon');c.drawImage(mc,mx-mr,my-mr,mr*2,mr*2);
   c.fillStyle=red?'rgba(40,0,6,.5)':'rgba(10,12,24,.45)';for(let i=0;i<3;i++){const cy=my+mr*(-.4+i*.45)+Math.sin(t*.2+i)*4;c.beginPath();c.ellipse(mx+Math.sin(t*.1+i*2)*mr*.6,cy,mr*1.4,mr*.09,0,0,7);c.fill()}}
  const par=this.mode==='world'?this.camX/W*.5:(this.p.x-W/2)/W;const sp=[.04,.09,.16,.26];
  for(let k=0;k<4;k++){const im=IMG[wd.sc+'-'+(k+2)];if(!im)continue;const h=GY+60,w=h*16/9,y=GY+60-h+ (k==0?-20:0);let x0=-par*sp[k]*W*2-((t*(k==0?2:0))%w);x0=((x0%w)-w)%w;for(let x=x0;x<W;x+=w)c.drawImage(im,x,y,w+1,h);
   if(k==1&&this.mode!=='world')this.drawDeco(c,par);
   const fg=c.createLinearGradient(0,GY-150+k*20,0,GY+20);fg.addColorStop(0,'rgba(0,0,0,0)');fg.addColorStop(1,wd.moon==='red'?'rgba(60,8,14,.28)':'rgba(30,34,56,.25)');c.fillStyle=fg;c.fillRect(0,GY-150+k*20,W,170)}
  // 雾带
  for(let i=0;i<2;i++){const y=GY-30-i*50,x=((t*(10+i*6))%(W+400))-200;const g=c.createRadialGradient(x,y,10,x,y,260);g.addColorStop(0,'rgba(180,170,200,.08)');g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(x-260,y-80,520,160)}},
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
  c.restore()},
 drawGround(c){const W=this.W,t=this.time,X0=this.camX;const g=c.createLinearGradient(0,GY,0,LH);g.addColorStop(0,'#0b080e');g.addColorStop(1,'#020103');c.fillStyle=g;c.fillRect(X0-60,GY,W+120,LH-GY+40);
  c.strokeStyle=this.wd.moon==='red'?'rgba(225,29,72,.45)':'rgba(170,190,230,.3)';c.lineWidth=1.2;c.beginPath();c.moveTo(X0-60,GY+.5);c.lineTo(X0+W+60,GY+.5);c.stroke();
  // 地面反光（雨夜/雪地有倒影，更有质感）
  if(this.wd.wx==='rain'||this.wd.wx==='snow'){c.save();c.globalAlpha=this.wd.wx==='rain'?.16:.08;c.translate(0,GY*2+4);c.scale(1,-1);for(const e of this.en)if(Math.abs(e.x-this.cx())<W)drawFrame(c,'_1',e.v,e.x,GY,e.face,e.sc);drawFrame(c,'_1','base',this.p.x,GY,this.p.face,1);c.restore()}
  for(const d of this.decals){c.fillStyle=`rgba(110,6,16,${Math.min(d.a,d.l/2)})`;c.beginPath();c.ellipse(d.x,GY+3,d.w,d.h,0,0,7);c.fill()}
  c.fillStyle='#0b080e';const reeds=this.wd.deco.includes('reeds');for(const gr of this.grass){const x=X0+(((gr.x*W-X0)%W)+W)%W,sw=Math.sin(t*1.8+gr.x*20)*(reeds?6:2);c.beginPath();c.moveTo(x-gr.w,GY+1);c.quadraticCurveTo(x+sw*.5,GY-gr.h*.5,x+sw,GY-gr.h*(reeds?2.2:1));c.lineTo(x+gr.w,GY+1);c.fill();if(reeds&&gr.h>11){c.fillStyle='rgba(225,220,205,.55)';c.beginPath();c.ellipse(x+sw,GY-gr.h*2.2,2,6,sw*.05,0,7);c.fill();c.fillStyle='#0b080e'}}},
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
  for(const pr of this.proj)this.drawProj(c,pr);
  },
 // 浮字（伤害数、弹刀/见切/处决…）放在前景竹林与世界前景之后再画，竹竿不再挡字
 drawTexts(c){
  // 暂停/世界图/升级卡时不画画布上的大字与浮字：它们的计时已停，否则会冻结在「暂 停」等标题后面
  const holdTx=this.state==='PAUSE'||this.state==='LVL';
  c.textAlign='center';const hudR=holdTx||!this.texts.length?[]:this.hudRects().concat((this._lbF||[]).map(r=>{const q=[r[0],r[1],r[2],r[3]];q.lb=1;return q}),this.zoom<1.01&&this.state==='PLAY'?(this._egR||[]):[]),txNow=performance.now(),txA=1-Math.exp(-Math.min(.1,(txNow-(this._txN||txNow-16))/1000)*16);this._txN=txNow;const txDim=this.mode==='world'&&typeof W_!=='undefined'&&W_.fade>0?1-W_.fade*.5:1;if(!holdTx)for(const tx of this.texts){c.globalAlpha=Math.min(1,tx.l*2)*txDim;c.font=`900 ${Math.round(15*tx.s*(1+(tx.pop||0)))}px SBSerif,serif`;let X=tx.x,Y=tx.y;if(this.zoom<1.01){const hw=c.measureText(tx.t).width/2+6;if(!tx.num)X=hw*2<this.W?clamp(X,this.camX+hw,this.camX+this.W-hw):this.camX+this.W/2;tx.kx=X-tx.x;
    // 浮字避开顶部 HUD（连斩数、战功栏、关卡/目标条、首领血条…）：重叠时横移或下移到最近的空处，平滑过去不跳动
    // v65 也避开本帧敌人的「危」/招式名标签与护送村人名牌（_lbF）：「被格开！先弹刀」等浮字压在警示上时，往上或左右挪到最近的空处（不往下压到敌人身上，除非别处都没地方），警示永远看得清
    const fs=15*tx.s*(1+(tx.pop||0)),R=hudR,sx=X-this.camX;let ox=0,oy=0;if(R.length){const hitAt=(dx,dy)=>R.find(r=>sx+dx+hw>r[0]&&sx+dx-hw<r[2]&&Y+dy+fs*.3>r[1]&&Y+dy-fs*.85<r[3]);const okAt=(dx,dy)=>!(sx+dx-hw<0||sx+dx+hw>this.W||Y+dy>GY-20||hitAt(dx,dy));if(hitAt(0,0)){let best=tx.tg&&(tx.tg[0]||tx.tg[1])&&okAt(tx.tg[0],tx.tg[1])?[tx.tg[0],tx.tg[1],0]:null,dy0=0;if(!best)for(let k=0;k<4;k++){const h=hitAt(0,dy0);if(!h){if(Y+dy0<=GY-20)best=[0,dy0];break}const dn=h[3]+fs*.85+3-Y;const up=h.lb?h[1]-fs*.3-3-Y:null,cs=[[h[0]-hw-3-sx,dy0],[h[2]+hw+3-sx,dy0]];if(up!==null&&Y+up-fs*.85>2)cs.push([0,up]);if(!h.lb||!cs.some(q=>okAt(q[0],q[1])))cs.push([0,dn]);for(const [dx,dy] of cs){if(!okAt(dx,dy))continue;const d=Math.abs(dx)+Math.abs(dy)*1.3;if(!best||d<best[2])best=[dx,dy,d]}if(best)break;dy0=dn}if(best){ox=best[0];oy=best[1]}}}tx.tg=[ox,oy];
    tx.ox=tx.ox===undefined?ox:tx.ox+(ox-tx.ox)*txA;tx.oy=tx.oy===undefined?oy:tx.oy+(oy-tx.oy)*txA;if(R.length&&(ox||oy)){const lbAt=(dx,dy)=>R.some(r=>r.lb&&sx+dx+hw>r[0]&&sx+dx-hw<r[2]&&Y+dy+fs*.3>r[1]&&Y+dy-fs*.85<r[3]);if(lbAt(tx.ox,tx.oy)&&!lbAt(ox,oy)){tx.ox=ox;tx.oy=oy}}X+=tx.ox;Y+=tx.oy;tx._r=[X-this.camX-hw,Y-fs*.85,X-this.camX+hw,Y+fs*.3]}
   c.lineWidth=4;c.strokeStyle='rgba(0,0,0,.85)';c.strokeText(tx.t,X,Y);c.fillStyle=tx.c;c.fillText(tx.t,X,Y)}c.globalAlpha=1},
 /* v61 前景遮挡淡出：前景竹林（关卡左右两侧的大竹影）和大世界的近景道具（竹/松/木桩，1.5 倍视差）挡住自己或敌人身体时，
  那一块前景平滑淡到很浅（约 0.25 s），人走开 0.35 s 后再淡回来。只按精灵真实不透明的像素算（不是整块外框），竹缝里站着不会误淡。 */
 fgMask(cv){if(cv._am)return cv._am;const w=cv.width,h=cv.height,s=4,mw=Math.ceil(w/s),mh=Math.ceil(h/s),a=new Uint8Array(mw*mh);
  try{const d=cv.getContext('2d').getImageData(0,0,w,h).data;for(let y=0;y<mh;y++)for(let x=0;x<mw;x++)a[y*mw+x]=d[((y*s)*w+x*s)*4+3]>110?1:0}catch(e){}
  return cv._am={w:mw,h:mh,s,a}},
 // 本帧要露出来的身体（自己 + 活着的敌人）。world=true 给世界坐标，否则给屏幕逻辑坐标（含镜头推近）
 fgBodies(world){const out=[],z=this.zoom>1.001?this.zoom:1,zx=(this.zx||0)-this.camX,zy=this.zy||0;
  const T=(x,y)=>{if(world)return[x,y];let X=x-this.camX,Y=y;if(z>1){X=zx+(X-zx)*z;Y=zy+(Y-zy)*z}return[X,Y]};
  const add=(x,y,hw,hh,me)=>{if(x+hw<this.camX||x-hw>this.camX+this.W)return;const a=T(x-hw,y-hh),b=T(x+hw,y);out.push([a[0],a[1],b[0],b[1],me])};
  const p=this.p;if(p&&!p.dead&&this.state!=='TITLE')add(p.x,Math.min(GY,p.y||GY),18,92,1);
  for(const e of this.en||[]){if(e.dead||e.hp<=0)continue;add(e.x,GY,Math.max(16,(e.w||40)*.42),(e.h||100)*.92,0)}
  return out},
 // 一块前景（精灵 mask 以 (dx,dy) 起、宽 dw 高 dh 画；flip=画时 scale(-1,1)）挡住身体的比例 ≥ 18% 就算遮挡。返回透明度系数（平滑、带滞后）
 fgOcc(key,m,dx,dy,dw,dh,flip,bodies){const now=this.time,F=this._fo||(this._fo={}),o=F[key]||(F[key]={a:1,h:0,t:now});let dt=now-o.t;o.t=now;if(!(dt>=0&&dt<.2))dt=.016;
  let hit=false;if(m&&m.w&&bodies.length){for(const r of bodies){let n=0,k=0;for(let i=0;i<4;i++)for(let j=0;j<7;j++){const sx=r[0]+(r[2]-r[0])*(i+.5)/4,sy=r[1]+(r[3]-r[1])*(j+.5)/7;const lx=flip?-sx:sx,u=(lx-dx)/dw,v=(sy-dy)/dh;n++;if(u<0||u>=1||v<0||v>=1)continue;if(m.a[Math.floor(v*m.h)*m.w+Math.floor(u*m.w)])k++}if(k/n>=.18){hit=true;break}}}
  if(hit)o.h=.35;else o.h-=dt;const tg=o.h>0?.26:1;o.a+=(tg-o.a)*Math.min(1,dt*(tg<o.a?12:5));if(Math.abs(o.a-tg)<.01)o.a=tg;o.hit=hit;return o.a},
 drawFront(c){const W=this.W,t=this.time,wd=this.wd;
  // 贴地薄雾（远近层次）
  if(SV.set.fx){for(let i=0;i<3;i++){const x=((t*(14+i*7)+i*400-this.camX*.3)%(W+600))-300,y=GY-6+i*4;const g=c.createRadialGradient(x,y,10,x,y,320);g.addColorStop(0,this.wd.moon==='red'?'rgba(120,40,50,.13)':'rgba(150,160,190,.11)');g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(x-320,y-60,640,90)}}
  // 天气
  for(const a of this.ambient){const x=a.x%(W+40),y=a.y;if(wd.wx==='rain'){c.strokeStyle=`rgba(170,190,230,${.15+a.s*.25})`;c.lineWidth=1;c.beginPath();c.moveTo(x,y);c.lineTo(x-6,y+16);c.stroke()}
   else if(wd.wx==='snow'){c.fillStyle=`rgba(230,235,255,${.4+a.s*.4})`;c.beginPath();c.arc(x+Math.sin(t+a.r)*10,y,1+a.s*1.8,0,7);c.fill()}
   else if(wd.wx==='embers'){c.fillStyle=`rgba(255,${110+a.s*90},40,${.4+.4*Math.sin(t*4+a.r)})`;c.fillRect(x,y,1.5+a.s*1.5,1.5+a.s*1.5)}
   else{c.save();c.translate(x+Math.sin(t+a.r)*20,y);c.rotate(t*2+a.r);c.fillStyle=wd.wx==='leaves'?`rgba(120,140,90,${.5+a.s*.3})`:`rgba(255,160,180,${.45+a.s*.35})`;c.beginPath();c.ellipse(0,0,3+a.s*2,1.5+a.s,0,0,7);c.fill();c.restore()}}
  // 前景竹林
  if(F.bamboo&&(wd.deco.includes('bamboo')||wd.wx==='leaves'||wd.deco.includes('lantern'))){const f=F.bamboo,cv=frameCv('bamboo','base'),m=this.fgMask(cv),bd=this.fgBodies(false);const h=LH*1.05,w=h*f[2]/f[3];
   {const dx=-w*.35+Math.sin(t*.7)*3,dy=LH-h+20;c.globalAlpha=.95*this.fgOcc('bL',m,dx,dy,w,h,false,bd);c.drawImage(cv,dx,dy,w,h)}
   {const dx=-W-w*.4+Math.sin(t*.6)*3,dy=LH-h+30;c.globalAlpha=.95*this.fgOcc('bR',m,dx,dy,w*.9,h*.95,true,bd);c.save();c.scale(-1,1);c.drawImage(cv,dx,dy,w*.9,h*.95);c.restore()}c.globalAlpha=1}
  else if(F.bamboo){const f=F.bamboo,cv=frameCv('bamboo','base'),m=this.fgMask(cv);const h=LH*.8,w=h*f[2]/f[3],dx=-w*.55,dy=LH-h+40;c.globalAlpha=.9*this.fgOcc('bS',m,dx,dy,w,h,false,this.fgBodies(false));c.drawImage(cv,dx,dy,w,h);c.globalAlpha=1}},
 drawCuts(c){if(!this.cuts.length)return;c.save();c.globalCompositeOperation='lighter';for(const k of this.cuts){const a=k.l/k.ml,L=k.L*(1.15-a*.4);c.strokeStyle=k.c;c.globalAlpha=a;c.lineWidth=5*a+1;c.beginPath();c.moveTo(k.x-Math.cos(k.a)*L,k.y-Math.sin(k.a)*L);c.lineTo(k.x+Math.cos(k.a)*L,k.y+Math.sin(k.a)*L);c.stroke();c.strokeStyle='#fff';c.lineWidth=1.5*a;c.stroke()}c.restore()},
 // v60 关卡开场横幅给「危」让路：横幅（如「血月真源·4·天狗陨月」）约 2 秒，若这一帧有敌人的「危」/首领招式名（_lbF）压在横幅范围里，横幅在 0.3 秒内淡出、不再回来，免得开场就出招时看不清
 // v75 印章大字（奥义名「明镜止水」、弾、一心……）压在「危」/招式名（_lbF）或试奥义卷藁的「危」、修罗计时环（W_.aoLb）上时，在 0.1 秒内淡到 0.22，离开后再回来：警示永远看得清，印章仍隐约可见
 stYield(c,s,sx,sc){let L=this._lbF||[];const A=typeof W_!=='undefined'&&W_&&W_.aoLb&&W_.aoLb.t===this.time?W_.aoLb.L:null;if(A&&A.length)L=L.concat(A);let hit=false;
  if(L.length){c.save();c.font=`900 ${s.size}px SBSerif,serif`;const hw=c.measureText(s.t).width*.5*sc+2,hh=s.size*.5*sc;c.restore();const y0=s.y-hh,y1=s.y+hh;hit=L.some(r=>r[2]>sx-hw&&r[0]<sx+hw&&r[3]>y0&&r[1]<y1)}
  const tg=hit?.22:1,now=this.time;if(s._yk==null)s._yk=tg;else s._yk+=(tg-s._yk)*Math.min(1,Math.max(0,now-(s._yn??now))*16);s._yn=now;return s._yk},
 bnYield(c,s,sx){if(s._yt==null){const L=this._lbF;if(L&&L.length){c.save();c.font=`900 ${s.size}px SBSerif,serif`;const hw=Math.max(this.W*.3,c.measureText(s.t).width*.5+8)+6,hh=s.size*.85+6;c.restore();const y0=s.y-hh,y1=s.y+hh;if(this.zoom>=1.01||L.some(r=>r[2]>sx-hw&&r[0]<sx+hw&&r[3]>y0&&r[1]<y1))s._yt=this.time}}if(s._yt==null)return 1;const k=Math.max(0,1-(this.time-s._yt)/.3);if(k<=0)s.life=Math.min(s.life,.01);return k},
 drawOverlay(c){const W=this.W,t=this.time;
  if(this.cine>0){const k=this.cine/.55;c.fillStyle=`rgba(0,0,0,${.55*Math.sin(k*Math.PI)})`;c.fillRect(0,0,W,LH);c.save();c.globalCompositeOperation='lighter';c.strokeStyle='#ff2040';c.lineWidth=3+10*(1-k);c.globalAlpha=k;c.beginPath();c.moveTo(-20,LH*.75);c.lineTo(W+20,LH*.25);c.stroke();c.strokeStyle='#fff';c.lineWidth=1.5;c.stroke();c.restore()}
  // 印章大字
  if(!(this.state==='PAUSE'||this.state==='LVL'))for(const s of this.stamps){const k=s.life/s.max,sx=s.x-this.camX;let a=s.banner?Math.min(1,s.life*2,(s.max-s.life)*4):Math.min(1,s.life*3);if(s.banner){a*=this.bnYield(c,s,sx);if(a<=.01){s._r=null;continue}}const sc=s.banner?1:1+Math.max(0,(k-.75))*2.4;if(!s.banner)a*=this.stYield(c,s,sx,sc);c.save();c.translate(sx,s.y);c.scale(sc,sc);c.globalAlpha=a;c.font=`900 ${s.size}px SBSerif,serif`;c.textAlign='center';c.textBaseline='middle';
   if(s.banner){const g=c.createLinearGradient(-W/2,0,W/2,0);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(.5,'rgba(0,0,0,.7)');g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(-W/2,-s.size*.85,W,s.size*1.7);c.fillStyle='rgba(225,29,72,.8)';c.fillRect(-W*.3,-s.size*.85,W*.6,1.5);c.fillRect(-W*.3,s.size*.85-1.5,W*.6,1.5);c.lineWidth=3;c.strokeStyle='#000';c.strokeText(s.t,0,0);c.fillStyle=s.c;c.fillText(s.t,0,0);c.restore();{const hw=Math.max(W*.3,c.measureText(s.t).width*.5+8),hh=s.size*.85+2;s._r=a>.2?[sx-hw,s.y-hh,sx+hw,s.y+hh]:null}continue}
   {const hw=c.measureText(s.t).width*.5*sc+4,hh=s.size*.62*sc;s._r=a>.2?[sx-hw,s.y-hh,sx+hw,s.y+hh]:null}c.lineWidth=s.size*.14;c.strokeStyle='rgba(10,0,2,.9)';c.strokeText(s.t,0,0);c.fillStyle=s.c;c.fillText(s.t,0,0);c.restore()}
  if(this.flash>0){const a=Math.min(.32,this.flash*.45);const g=c.createRadialGradient(W/2,LH/2,LH*.35,W/2,LH/2,W*.72);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,this.flashC);c.globalAlpha=a;c.globalCompositeOperation='lighter';c.fillStyle=g;c.fillRect(0,0,W,LH);c.globalCompositeOperation='source-over';c.globalAlpha=1}
  if(!this.vig||this.vigW!==W){this.vigW=W;const v=document.createElement('canvas');v.width=256;v.height=128;const x=v.getContext('2d');const g=x.createRadialGradient(128,64,30,128,64,150);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,.85)');x.fillStyle=g;x.fillRect(0,0,256,128);this.vig=v}
  c.drawImage(this.vig,0,0,W,LH);
  const low=this.state==='PLAY'&&this.p.hp<=2&&this.p.maxHp>2;if(low||this.dangerV>0){const a=low?.22+.08*Math.sin(t*3):this.dangerV*.35;const g=c.createRadialGradient(W/2,LH/2,LH*.3,W/2,LH/2,W*.7);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,`rgba(200,0,20,${a})`);c.fillStyle=g;c.fillRect(0,0,W,LH)}
}

 /* ---------- HUD ---------- */

 /* ---------- 透视按钮 ----------
  敌人、它的「危」预警、敌方飞镖或地面危险落在某个按钮后面时，那个按钮变成半透明（仍可点），
  手机小屏上不再被按钮挡住看不到出招。带滞后：离开后 .35 秒才恢复，不会闪烁。 */
 ,ghostBtns(){const now=performance.now(),dt=Math.min(.1,((now-(this._gbN||now))/1000));this._gbN=now;
  if(!this._gb)this._gb=['bSlash','bParry','bJump','bDash','bArt','bTool','bHeal','bAct','bSwap'].map(id=>({el:$(id),t:0,g:0,r:null})).filter(o=>o.el);
  const live=this.state==='PLAY'&&!$('ctl').classList.contains('hide');this._gbR=(this._gbR||0)-dt;
  if(live&&this._gbR<=0){this._gbR=.5;for(const b of this._gb){const R=b.el.getBoundingClientRect();b.r=b.el.offsetWidth&&!b.el.classList.contains('hide')?[R.left,R.top,R.right,R.bottom]:null}}
  const S=this.S,ox=this.kx||0,box=[];
  if(live){const X=x=>(x-this.camX+ox)*S;
   for(const e of this.en){if(e.dead||e.hp<=0)continue;const hw=Math.max(18,(e.w||40)*.5),wu=e.st==='WINDUP'||e.st==='FUSE'||e.st==='AIM';box.push([X(e.x-hw),(GY-(e.h||100)-(wu?62:14))*S,X(e.x+hw),GY*S])}
   {const p=this.p;if(p&&p.hp>0)box.push([X(p.x-17),(p.y-86)*S,X(p.x+17),(p.y-4)*S])}
   for(const pr of this.proj)if(pr.own!=='p')box.push([X(pr.x-16),(pr.y-16)*S,X(pr.x+16),(pr.y+16)*S]);
   if(this.vill&&!this.vill.dead){const v=this.vill,thr=v.flash>0||this.en.some(e=>e.tgt==='v'&&!e.dead&&Math.abs(e.x-v.x)<160);box.push([X(v.x-28),(GY-130)*S,X(v.x+28),(GY-(thr?0:101))*S])}
   for(const h of this.hz)box.push([X(h.x-h.w/2),(GY-(h.erupt?150:24))*S,X(h.x+h.w/2),(GY+8)*S])
   if(this.mode==='world'&&typeof W_!=='undefined'&&W_.trial)for(const s of W_.trial.st)if(!s.cut&&s.up>.3)box.push([X(s.x-10),(GY-s.h)*S,X(s.x+10),GY*S])}
  for(const b of this._gb){let hit=false;if(live&&b.r){const[l,t,r,d]=b.r,m=6;for(const q of box)if(q[0]<r-m&&q[2]>l+m&&q[1]<d-m&&q[3]>t+m){hit=true;break}}
   if(hit)b.t=.35;else b.t=Math.max(0,b.t-dt);const g=b.t>0?1:0;if(g!==b.g){b.g=g;b.el.classList.toggle('gh',!!g)}}},
 // 屏外来敌指示：画面外（尤其身后）逼近的敌人在屏幕边缘显示小剪影牌；远程=琥珀框，正在瞄准=红框柔和呼吸
 drawEdge(c){const now=performance.now(),dt=Math.min(.1,(now-(this._egN||now))/1000);this._egN=now;
  const E=this._eg||(this._eg={l:{a:0},r:{a:0},t:0,y:0,h:0});const S=this.S,W=this.W;
  const live=this.state==='PLAY'&&this.zoom<=1.01&&!$('ctl').classList.contains('hide');
  E.t-=dt;if(live&&(E.t<=0||!E.h)){E.t=.5;const ht=$('hudTop'),bj=$('bJump');const top=(ht&&ht.offsetHeight?ht.getBoundingClientRect().bottom:90)+40;
   const bot=bj&&bj.offsetWidth&&!bj.classList.contains('hide')?bj.getBoundingClientRect().top-6:innerHeight*.5;const h=Math.max(32,Math.min(46,bot-top));E.h=h/S;E.y=(bot-top>=h?(top+bot)/2:top+h/2)/S;
   const pl=$('pl');E.yl=pl&&pl.offsetHeight?Math.min(E.y,(pl.getBoundingClientRect().bottom+12+h/2)/S):E.y;
   // v81 右侧牌子与「交谈/读碑…」(bAct) 同高时会被按钮盖住：横移到按钮左边（箭头仍朝右）
   const ba=$('bAct');E.xr=null;if(ba&&ba.offsetWidth&&!ba.classList.contains('hide')){const B=ba.getBoundingClientRect(),cy=E.y*S;if(B.top<cy+h/2+4&&B.bottom>cy-h/2-4&&B.left<innerWidth-14-36-12)E.xr=(B.left-14-36)/S}}
  const L=this.camX,R=this.camX+W,far=560,best={l:null,r:null},cnt={l:0,r:0};const egR=this._egR=[];
  if(live)for(const e of this.en){if(e.dead||e.hp<=0||e.tele||(e.alpha!=null&&e.alpha<.3))continue;if(this.mode==='world'&&!e.aggro)continue;
   const hw=(e.w||40)*.3;let sd,d;if(e.x+hw<L){sd='l';d=L-e.x}else if(e.x-hw>R){sd='r';d=e.x-R}else continue;if(d>far)continue;cnt[sd]++;
   const sc=(e.st==='AIM'?1e4:0)+(e.ranged?2e3:0)+(e.boss||e.elite||e.named?1e3:0)-d;if(!best[sd]||sc>best[sd].sc)best[sd]={sc,d,v:e.v,aim:e.st==='AIM',k:e.st==='AIM'?Math.min(1,e.wT/(e.wD||1)):0,rg:!!e.ranged,el:!!(e.boss||e.elite||e.named)}}
  for(const sd of['l','r']){const o=E[sd],b=best[sd];if(b){Object.assign(o,b);o.n=cnt[sd]}const tgt=b?1:0;o.a+=(tgt-o.a)*Math.min(1,dt*(tgt?10:6));if(o.a<.02||!o.v)continue;
   const dir=sd==='l'?-1:1,m=14/S,pw=36/S,ph=E.h,x0=sd==='l'?m:E.xr!=null?E.xr:W-m-pw,cy=sd==='l'?E.yl:E.y,y0=cy-ph/2,cx=x0+pw/2,t=this.time;
   const near=o.d<200?1:.6+.4*Math.max(0,1-(o.d-200)/360);c.save();c.globalAlpha=o.a*near;
   // v81 记下本帧牌子（含外侧箭头与人数角标）的位置：下一帧浮字（「被格开！先弹刀」、伤害数）当它是警示牌，挪到旁边或上方，不再压在牌子上
   if(o.a*near>.08){const q=[x0-12/S,y0-9/S,x0+pw+12/S,y0+ph+2/S];q.lb=1;q.eg=1;egR.push(q)}
   const col=o.aim?'248,113,113':o.rg?'251,191,36':o.el?'252,211,77':'226,232,240';
   if(o.aim){const pu=.35+.25*Math.sin(t*6.3)+.3*o.k;const g=c.createRadialGradient(cx,cy,4,cx,cy,ph*.9);g.addColorStop(0,`rgba(248,80,80,${pu*.55})`);g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(cx-ph,cy-ph,ph*2,ph*2)}
   c.fillStyle='rgba(10,8,14,.74)';c.strokeStyle=`rgba(${col},${o.aim?.95:.8})`;c.lineWidth=(o.aim?2:1.4)/S*1.25;c.beginPath();c.roundRect?c.roundRect(x0,y0,pw,ph,6/S):c.rect(x0,y0,pw,ph);c.fill();const bg=c.createLinearGradient(0,y0,0,y0+ph);bg.addColorStop(0,`rgba(${col},.06)`);bg.addColorStop(1,`rgba(${col},.26)`);c.fillStyle=bg;c.fill();c.stroke();
   // 外侧箭头
   const ax=sd==='l'?x0-2/S:x0+pw+2/S,aw=9/S,ah=9/S;c.fillStyle=`rgba(${col},.95)`;c.beginPath();c.moveTo(ax+dir*aw,cy);c.lineTo(ax,cy-ah);c.lineTo(ax,cy+ah);c.closePath();c.fill();
   // 小剪影（面朝玩家）
   c.save();c.beginPath();c.rect(x0+1,y0+1,pw-2,ph-2);c.clip();drawFrame(c,o.aim?'_14':'_1',o.v,cx-dir*2/S,y0+ph-2/S,-dir,(ph-4/S)/84);c.restore();
   if(o.n>1){c.font=`900 ${10/S*1.25}px SBSerif,serif`;c.textAlign='center';c.textBaseline='middle';const bx=sd==='l'?x0+pw-2/S:x0+2/S,by=y0+1/S;c.fillStyle=`rgba(${col},.95)`;c.beginPath();c.arc(bx,by,7.5/S,0,7);c.fill();c.fillStyle='#120a0e';c.fillText(o.n>9?'9+':''+o.n,bx,by+.5/S)}
   c.restore()}}

});
