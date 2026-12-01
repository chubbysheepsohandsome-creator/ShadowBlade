/* ============ 首领外形（原创装饰层）============ */
function drawBossDeco(c,o){if(!['enki','oboro','hyoga','genmei','saint'].includes(o.bk)){if(typeof drawBossDeco2==='function')drawBossDeco2(c,o);return}const{x,y,sc,face,bk,t,p2,st}=o;const H=y-92*sc,C=y-62*sc,f=face,s=sc;c.save();
 const L=(w,col)=>{c.lineWidth=w;c.strokeStyle=col;c.lineCap='round';c.lineJoin='round'};
 if(bk==='enki'){// 背旗两面 + 金色弦月前立 + 鬼面
  for(const k of[0,1]){const bx=x-f*(10+k*9)*s,by=C-6*s,top=by-62*s-k*6*s,wv=Math.sin(t*5+k)*4*s;L(2*s,'#3b2416');c.beginPath();c.moveTo(bx,by);c.lineTo(bx,top);c.stroke();
   c.fillStyle=k?'#991b1b':'#dc2626';c.strokeStyle='#fbbf24';c.lineWidth=1.2*s;c.beginPath();c.moveTo(bx,top);c.lineTo(bx-f*24*s+wv,top+3*s);c.lineTo(bx-f*22*s+wv,top+36*s);c.lineTo(bx,top+32*s);c.closePath();c.fill();c.stroke();c.fillStyle='#fde68a';c.font=`900 ${11*s}px SBSerif,serif`;c.textAlign='center';c.fillText(k?'焰':'赤',bx-f*10*s+wv*.5,top+21*s)}
  c.fillStyle='#1c0a0a';c.beginPath();c.ellipse(x+f*2*s,H-2*s,13*s,6*s,0,Math.PI,0);c.fill();
  L(3.2*s,'#fbbf24');c.beginPath();c.arc(x+f*3*s,H-10*s,13*s,Math.PI*1.1,Math.PI*1.9);c.stroke();
  c.fillStyle='#ef4444';c.shadowColor='#ff3b1f';c.shadowBlur=8;c.fillRect(x+f*6*s-2*s,H+3*s,3.5*s,2*s);c.shadowBlur=0;
  if(p2){c.globalCompositeOperation='lighter';for(let i=0;i<5;i++){const a=t*8+i;c.fillStyle=`rgba(255,${100+i*25},30,.5)`;c.beginPath();c.arc(x+Math.sin(a)*14*s,C-((t*60+i*20)%60)*s,(4-i*.5)*s,0,7);c.fill()}}}
 else if(bk==='oboro'){// 白狐面 + 长围巾
  const sx=x-f*4*s,sy=H+12*s;c.fillStyle='#6d28d9';L(5*s,'#7c3aed');c.beginPath();c.moveTo(sx,sy);for(let i=1;i<=8;i++){c.lineTo(sx-f*i*9*s,sy+i*3*s+Math.sin(t*7-i*.8)*(3+i)*s)}c.stroke();
  L(2.5*s,'#c4b5fd');c.beginPath();c.moveTo(sx,sy+2*s);for(let i=1;i<=6;i++){c.lineTo(sx-f*i*8*s,sy+i*4*s+Math.sin(t*7-i*.9+1)*(2+i)*s)}c.stroke();
  const mx=x+f*5*s,my=H+1*s;c.fillStyle='#f5f5f4';c.beginPath();c.moveTo(mx-f*7*s,my-6*s);c.lineTo(mx-f*4*s,my-14*s);c.lineTo(mx,my-6*s);c.lineTo(mx+f*4*s,my-13*s);c.lineTo(mx+f*7*s,my-5*s);c.lineTo(mx+f*9*s,my+2*s);c.lineTo(mx,my+8*s);c.lineTo(mx-f*7*s,my+2*s);c.fill();
  c.fillStyle='#dc2626';c.fillRect(mx-f*5*s-1*s,my-2*s,4*s,1.4*s);c.fillRect(mx+f*3*s-1*s,my-2*s,4*s,1.4*s);c.fillRect(mx-.7*s,my+4*s,1.4*s,3*s);
  if(p2){c.globalAlpha=.35;c.fillStyle='#a78bfa';for(let i=1;i<=2;i++){c.beginPath();c.ellipse(x-f*i*14*s,C,10*s,32*s,0,0,7);c.fill()}c.globalAlpha=1}}
 else if(bk==='hyoga'){// 冰角 + 肩甲冰晶 + 冰棍
  c.fillStyle='#e0f2fe';c.strokeStyle='#7dd3fc';c.lineWidth=1.5*s;for(const d of[-1,1]){c.beginPath();c.moveTo(x+d*6*s,H-6*s);c.quadraticCurveTo(x+d*20*s,H-18*s,x+d*14*s,H-34*s);c.lineTo(x+d*10*s,H-12*s);c.fill();c.stroke()}
  for(const d of[-1,1]){const bx=x+d*16*s,by=C-14*s;c.fillStyle='rgba(186,230,253,.9)';c.beginPath();c.moveTo(bx-6*s,by+4*s);c.lineTo(bx-2*s,by-14*s);c.lineTo(bx+2*s,by-4*s);c.lineTo(bx+5*s,by-11*s);c.lineTo(bx+8*s,by+4*s);c.fill();c.stroke()}
  c.fillStyle='#38bdf8';c.shadowColor='#7dd3fc';c.shadowBlur=10;c.beginPath();c.arc(x+f*5*s,H+1*s,2.2*s,0,7);c.fill();c.shadowBlur=0;
  if(Math.random()<.3){c.globalAlpha=.4;c.fillStyle='#f0f9ff';c.beginPath();c.arc(x+f*14*s+Math.random()*8*s,H+6*s,(3+Math.random()*4)*s,0,7);c.fill();c.globalAlpha=1}
  if(p2){c.globalCompositeOperation='lighter';c.strokeStyle='rgba(125,211,252,.5)';c.lineWidth=2;for(let i=0;i<6;i++){const a=t*2+i*1.05;c.beginPath();c.moveTo(x+Math.cos(a)*30*s,C+Math.sin(a)*40*s);c.lineTo(x+Math.cos(a)*36*s,C+Math.sin(a)*48*s);c.stroke()}}}
 else if(bk==='genmei'){// 背后火轮 + 念珠
  const cx=x-f*6*s,cy=H+4*s,R=22*s;c.save();c.globalCompositeOperation='lighter';L(2.5*s,'rgba(251,146,60,.85)');c.beginPath();c.arc(cx,cy,R,0,7);c.stroke();
  for(let i=0;i<8;i++){const a=t*(p2?3:1.4)+i*Math.PI/4,fx=cx+Math.cos(a)*R,fy=cy+Math.sin(a)*R,fl=(6+Math.sin(t*12+i)*2)*s;const g=c.createRadialGradient(fx,fy,1,fx,fy,fl);g.addColorStop(0,'rgba(255,240,150,.95)');g.addColorStop(.5,'rgba(249,115,22,.7)');g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.beginPath();c.arc(fx,fy,fl,0,7);c.fill()}c.restore();
  c.fillStyle='#3f2a1a';for(let i=0;i<11;i++){const a=Math.PI*.15+i*Math.PI*.07;c.beginPath();c.arc(x+Math.cos(a)*14*s*f,C-14*s+Math.sin(a)*16*s,2.4*s,0,7);c.fill()}
  c.fillStyle='#fbbf24';c.beginPath();c.arc(x+f*1*s,C+3*s,3.2*s,0,7);c.fill()}
 else if(bk==='saint'){// 长白发 + 白色羽织下摆
  c.fillStyle='#f8fafc';c.strokeStyle='rgba(203,213,225,.9)';c.lineWidth=1.2*s;for(let i=0;i<5;i++){const off=i*2.2*s,wv=Math.sin(t*3+i*.7)*4*s;c.beginPath();c.moveTo(x-f*(2+i)*s,H-6*s+off*.3);c.quadraticCurveTo(x-f*(18+i*2)*s,H+8*s+off+wv*.5,x-f*(24+i*4)*s+wv,H+30*s+off);c.lineTo(x-f*(20+i*4)*s+wv,H+31*s+off);c.quadraticCurveTo(x-f*(12+i)*s,H+10*s,x-f*(i)*s,H-3*s);c.fill();c.stroke()}
  c.fillStyle='#e2e8f0';c.beginPath();c.ellipse(x,H-5*s,9*s,5*s,0,Math.PI,0);c.fill();
  c.fillStyle='rgba(241,245,249,.85)';const hw=Math.sin(t*4)*3*s;c.beginPath();c.moveTo(x-10*s,C+10*s);c.lineTo(x+10*s,C+10*s);c.lineTo(x+12*s-f*hw,y-18*s);c.lineTo(x-f*14*s-f*hw*2,y-14*s);c.fill();
  L(2*s,'#1e293b');c.beginPath();c.moveTo(x-f*10*s,C+16*s);c.lineTo(x-f*34*s,C+4*s);c.stroke();L(1.2*s,'#cbd5e1');c.beginPath();c.moveTo(x-f*12*s,C+15*s);c.lineTo(x-f*30*s,C+6*s);c.stroke();
  if(p2){c.save();c.globalCompositeOperation='lighter';c.strokeStyle='rgba(147,197,253,.9)';c.lineWidth=1.5;for(let k=0;k<3;k++){let px=x+(Math.random()-.5)*50*s,py=y-Math.random()*90*s;c.beginPath();c.moveTo(px,py);for(let i=0;i<4;i++){px+=(Math.random()-.5)*14*s;py+=8*s;c.lineTo(px,py)}c.stroke()}c.restore()}}
 c.restore()}
