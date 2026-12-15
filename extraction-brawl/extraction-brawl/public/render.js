// 自動抽出: 地形スプライトと描画 (editor.html と共通)
const M=350;let sc=1,S=1,spr={};let T=new Uint8Array(M*M);let ctx=null,W=0,H=0;
const hs=(x,y)=>(((x*73856093)^(y*19349663))>>>0)>>>3;
function mkSprites(){S=Math.ceil(sc)+1;
 const c=(w,h,f)=>{const e=document.createElement('canvas');e.width=w;e.height=h;f(e.getContext('2d'));return e};
 const rn=s=>()=>(s=s*16807%2147483647)/2147483647,lw=Math.max(1.5,S*.07);
 const gr=(a,b,mk,fn)=>[0,1,2,3].map(i=>c(S,S,x=>{x.fillStyle=i&1?a:b;x.fillRect(0,0,S,S);const r=rn(i*7+3);x.fillStyle=mk;for(let j=0;j<3;j++)x.fillRect(r()*S*.8,r()*S*.8,S*.14+1,S*.1+1);if(i>1)fn(x,r)}));
 spr.g=gr('#72d04b','#68c843','#52ad37',x=>{x.fillStyle='#fff';x.fillRect(S*.3,S*.55,S*.14+1,S*.14+1);x.fillStyle='#ffd93a';x.fillRect(S*.32,S*.57,S*.08+1,S*.08+1);x.fillStyle='#ff7fb5';x.fillRect(S*.7,S*.2,S*.12+1,S*.12+1)});
 spr.s=gr('#f4dc8e','#eed184','#dcb766',x=>{x.fillStyle='#c9a24f';x.fillRect(S*.6,S*.6,S*.12+1,S*.08+1);x.fillRect(S*.2,S*.25,S*.1+1,S*.08+1)});
 spr.l=gr('#c9a24a','#c09a42','#a98234',(x,r)=>{for(let j=0;j<4;j++){x.fillStyle=['#e07b2a','#b8561d','#e8b03c'][j%3];x.beginPath();x.ellipse(r()*S,r()*S,S*.16,S*.08,r()*3,0,7);x.fill()}});
 spr.w=[0,1,2,3].map(i=>c(S,S,x=>{const sh=i&1;x.fillStyle=sh?'#3cb0f2':'#1f72e2';x.fillRect(0,0,S,S);x.fillStyle=sh?'#a6e4ff':'#5c9cf5';const o=(i>>1)*S*.5;x.fillRect((S*.1+o)%S,S*.3,S*.32,S*.08+1);x.fillRect((S*.55+o)%S,S*.72,S*.32,S*.08+1)}));
 spr.k=c(S,S,x=>{const o=Math.max(1,S*.07);x.fillStyle='rgba(0,0,0,.25)';x.fillRect(S*.08,S*.14,S*.9,S*.88);x.fillStyle='#1f2744';x.fillRect(0,0,S,S*.94);x.fillStyle='#6d7db8';x.fillRect(o,S*.55,S-2*o,S*.39-o);x.fillStyle='#b9c6f2';x.fillRect(o,o,S-2*o,S*.5);x.fillStyle='#d8e0ff';x.fillRect(o*1.5,o*1.5,S*.5,S*.12+1);x.fillStyle='#8e9ccf';x.fillRect(S*.65,S*.25,S*.2,S*.12)});
 spr.r=[0,1].map(i=>c(S,S,x=>{x.fillStyle='rgba(0,0,0,.25)';x.beginPath();x.ellipse(S*.5,S*.85,S*.48,S*.16,0,0,7);x.fill();const p=i?[[.05,.8],[.12,.35],[.4,.08],[.78,.15],[.95,.55],[.88,.85]]:[[.03,.75],[.18,.25],[.55,.05],[.9,.3],[.97,.8],[.5,.92]];
  x.beginPath();p.forEach(([a,b],j)=>j?x.lineTo(a*S,b*S):x.moveTo(a*S,b*S));x.closePath();x.fillStyle='#9a9fb0';x.fill();x.lineWidth=lw;x.strokeStyle='#2a2e40';x.lineJoin='round';x.stroke();x.fillStyle='#c8ccda';x.beginPath();x.ellipse(S*.4,S*.32,S*.2,S*.1,-.4,0,7);x.fill();x.fillStyle='#7c8194';x.fillRect(S*.45,S*.65,S*.4,S*.12)}));
 spr.n=[0,1].map(i=>{const H=Math.round(S*1.5);return c(S,H,x=>{x.fillStyle='rgba(0,0,0,.22)';x.beginPath();x.ellipse(S*.5,H*.92,S*.4,S*.14,0,0,7);x.fill();x.lineWidth=lw;x.strokeStyle='#0f4a22';
  const rr=(a,b,w,h)=>{x.beginPath();const r=w/2;x.moveTo(a+r,b);x.arcTo(a+w,b,a+w,b+h,r);x.arcTo(a+w,b+h,a,b+h,r);x.arcTo(a,b+h,a,b,r);x.arcTo(a,b,a+w,b,r);x.closePath();x.fillStyle='#35b84f';x.fill();x.stroke()};
  rr(S*.08,H*.28+i*H*.08,S*.18,H*.34);rr(S*.08,H*.5,S*.36,S*.16);rr(S*.74,H*.22,S*.18,H*.34);rr(S*.56,H*.46,S*.36,S*.16);rr(S*.36,H*.1,S*.28,H*.8);
  x.fillStyle='#6fe07c';x.fillRect(S*.42,H*.2,S*.06,H*.5);x.fillStyle='#ff6fa8';x.beginPath();x.arc(S*.5,H*.1,S*.1,0,7);x.fill()})});
 spr.t=[0,1,2,3].map(i=>c(S*2,S*2,x=>{x.fillStyle='rgba(0,0,0,.22)';x.beginPath();x.ellipse(S,S*1.6,S*.8,S*.28,0,0,7);x.fill();x.lineWidth=Math.max(1.5,S*.08);x.strokeStyle='#0d4a1e';x.fillStyle=['#2fae42','#35b947','#29a53c','#3bc04d'][i];x.beginPath();x.arc(S,S,S*.82,0,7);x.fill();x.stroke();x.fillStyle='#57d764';x.beginPath();x.arc(S*.78,S*.74,S*.32,0,7);x.fill();x.fillStyle='#1f8a33';x.beginPath();x.arc(S*1.2,S*1.28,S*.3,0,7);x.fill()}));
 spr.f=[0,1].map(i=>c(S,S,x=>{x.fillStyle=i?'#c18c52':'#b98450';x.fillRect(0,0,S,S);x.fillStyle='#8a5a2e';x.fillRect(0,0,S,Math.max(1,S*.06));x.fillRect(0,S*.5,S,Math.max(1,S*.06));x.fillRect(i?S*.3:S*.7,0,Math.max(1,S*.05),S*.5);x.fillRect(i?S*.7:S*.3,S*.5,Math.max(1,S*.05),S*.5);x.fillStyle='#d9a56c';x.fillRect(S*.1,S*.15,S*.3,S*.05+1)}));
 spr.q=[0,1].map(i=>c(S,S,x=>{x.fillStyle=i?'#bcbfce':'#b3b6c6';x.fillRect(0,0,S,S);x.fillStyle='#8e92a8';x.fillRect(0,0,S,Math.max(1,S*.07));x.fillRect(0,0,Math.max(1,S*.07),S);x.fillStyle='#d3d6e4';x.fillRect(S*.12,S*.12,S*.3,S*.1)}));
 spr.c=[0,1].map(i=>c(S,S,x=>{x.fillStyle='rgba(0,0,0,.25)';x.beginPath();x.ellipse(S*.5,S*.9,S*.45,S*.12,0,0,7);x.fill();x.lineWidth=lw;x.strokeStyle='#3a210b';x.lineJoin='round';
  if(i){x.fillStyle='#ffe27a';x.fillRect(S*.15,S*.28,S*.7,S*.3)}
  x.fillStyle='#9a5b25';x.fillRect(S*.1,S*.48,S*.8,S*.42);x.strokeRect(S*.1,S*.48,S*.8,S*.42);
  const ly=i?S*.05:S*.22;x.fillStyle='#b6732f';x.fillRect(S*.1,ly,S*.8,S*.28);x.strokeRect(S*.1,ly,S*.8,S*.28);
  x.fillStyle='#f2c230';x.fillRect(S*.2,ly,S*.08,S*.28);x.fillRect(S*.72,ly,S*.08,S*.28);x.fillRect(S*.2,S*.48,S*.08,S*.42);x.fillRect(S*.72,S*.48,S*.08,S*.42);x.fillRect(S*.43,S*.52,S*.14,S*.16)}));
 spr.m=[0,1,2,3].map(i=>c(S*2,S*2,x=>{const r=rn(i+21);x.fillStyle='rgba(226,220,240,.8)';for(let j=0;j<6;j++){x.beginPath();x.arc(S*(.6+r()*.8),S*(.6+r()*.8),S*(.35+r()*.2),0,7);x.fill()}x.fillStyle='rgba(255,255,255,.5)';for(let j=0;j<3;j++){x.beginPath();x.arc(S*(.7+r()*.6),S*(.6+r()*.5),S*.2,0,7);x.fill()}}));
}
function drawWorld(cx,cy,vw,vh,now){
 const x0=Math.max(0,Math.floor(cx)),y0=Math.max(0,Math.floor(cy)),x1=Math.min(M-1,Math.ceil(cx+vw)),y1=Math.min(M-1,Math.ceil(cy+vh)),fr=Math.floor(now/500)&1;
 const at=(x,y)=>x<0||y<0||x>=M||y>=M?2:T[y*M+x],X=v=>Math.floor((v-cx)*sc),Y=v=>Math.floor((v-cy)*sc),ig=t=>t==0||t==1||t==6||t==9||t==10;
 const gnd=(x,y)=>{for(const [a,b] of [[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[1,1]]){const t=at(x+a,y+b);if(ig(t))return t}return 0};
 const house=(x,y,px,py)=>{const s=S,o=Math.max(1,s*.08),dn=at(x,y+1)==11,up=at(x,y-1)==11,lf=at(x-1,y)==11,rt=at(x+1,y)==11;
  if(dn){ctx.fillStyle='#d8403a';ctx.fillRect(px,py,s,s);ctx.fillStyle='#b32e2a';ctx.fillRect(px,py+s*.45,s,o);ctx.fillRect(px,py+s*.92,s,o);ctx.fillStyle='#4a1512';if(!lf)ctx.fillRect(px,py,o,s);if(!rt)ctx.fillRect(px+s-o,py,o,s);if(!up){ctx.fillRect(px,py,s,o);ctx.fillStyle='#ef7468';ctx.fillRect(px+o,py+o,s-2*o,o)}}
  else{let l=0,r=0;while(l<40&&at(x-1-l,y)==11)l++;while(r<40&&at(x+1+r,y)==11)r++;ctx.fillStyle='#f1e6cf';ctx.fillRect(px,py,s,s);ctx.fillStyle='#d3c19a';ctx.fillRect(px,py+s*.88,s,s*.12);
   if(l==(l+r)>>1&&l+r>=1){ctx.fillStyle='#5a3a20';ctx.fillRect(px+s*.2,py+s*.2,s*.6,s*.8);ctx.fillStyle='#f2c230';ctx.fillRect(px+s*.62,py+s*.6,s*.1,s*.1)}else if(l&1){ctx.fillStyle='#6fc3ff';ctx.fillRect(px+s*.25,py+s*.2,s*.5,s*.45);ctx.fillStyle='#5a3a20';ctx.fillRect(px+s*.25,py+s*.42,s*.5,o/2+1)}
   ctx.fillStyle='#4a1512';ctx.fillRect(px,py+s-o,s,o);if(!lf)ctx.fillRect(px,py,o,s);if(!rt)ctx.fillRect(px+s-o,py,o,s)}};
 for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const t=T[y*M+x],h=hs(x,y),k=(x+y)&1;let s;
  if(t==2)s=spr.w[(at(x-1,y)!=2||at(x+1,y)!=2||at(x,y-1)!=2||at(x,y+1)!=2?1:0)+2*fr];
  else{const g=t==13?10:ig(t)?t:gnd(x,y);s=g==1?spr.s[k+2*(h%7==0)]:g==6?spr.l[k+2*(h&1)]:g==9?spr.f[k]:g==10?spr.q[k]:spr.g[k+2*(h%9==0)]}
  ctx.drawImage(s,X(x),Y(y))}
 for(let y=y0-1;y<=y1+2;y++)for(let x=x0-1;x<=x1+1;x++){if(x<0||y<0||x>=M||y>=M)continue;const t=T[y*M+x],h=hs(x,y);
  if(t==3)ctx.drawImage(spr.t[h&3],X(x)-S/2,Y(y)-S/2);else if(t==4)ctx.drawImage(spr.k,X(x),Y(y));else if(t==5)ctx.drawImage(spr.r[h&1],X(x),Y(y));else if(t==7)ctx.drawImage(spr.n[h&1],X(x),Y(y)-S*.5);else if(t==11)house(x,y,X(x),Y(y));else if(t==12)ctx.drawImage(spr.c[0],X(x),Y(y));else if(t==13&&at(x-1,y)!=13&&at(x,y-1)!=13){GATEDRAW(x,y,X(x),Y(y),now)}}
 ctx.globalAlpha=.85;for(let y=y0-1;y<=y1+1;y++)for(let x=x0-1;x<=x1+1;x++){if(x<0||y<0||x>=M||y>=M||T[y*M+x]!=8)continue;ctx.drawImage(spr.m[hs(x,y)&3],X(x)-S/2+Math.sin(now/1200+x*.7)*S*.1,Y(y)-S/2+Math.cos(now/1500+y*.6)*S*.08)}ctx.globalAlpha=1;
}
