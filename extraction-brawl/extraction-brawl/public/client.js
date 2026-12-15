'use strict';
// ===== エクストラクション・バトロワ クライアント =====
const $=id=>document.getElementById(id);
const CH=Shared.CHARS,ITEM=Shared.ITEM;
const SKI=[['⚡','🚁'],['👻','🌀'],['🛡','💫'],['🎲','💣'],['🪤','🔥'],['🌿','🔁'],['☁️','📡'],['🏹','🍙']];
const RC=['','#e8eef6','#5ee37a','#4aa3ff','#b46bff','#ffd23a'];
const SLOTN={head:'頭',chest:'胸',feet:'足',weapon:'武器'};
const COL=['#68c43c','#f0d58a','#1c6fe0','#1c822e','#8e98b8','#8a8f9c','#c9a04a','#3aa84a','#cfc9e6','#b8814a','#a9aab8','#d8403a','#f0b030','#b48cff'];
const RGB=COL.map(h=>[1,3,5].map(i=>parseInt(h.substr(i,2),16)));
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const fmt=s=>{s=Math.max(0,Math.ceil(s));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
const imgs={};function icon(id){if(!imgs[id]){const i=new Image();i.src='img/'+id+'.png';imgs[id]=i}return imgs[id]}
// ---- 状態 ----
let scr='home',ws=null,myId=0,code='',room=null,isHost=false,deadline=0;
let mapName='',fin=null,gatesDef=[],gateAt={},players={},matchDur=900,stormDur=720;
const gateState={};let gdone=false;
let myChar=-1,selChar=-1,page=0,picked=false;
let me={x:0,y:0,fx:0,fy:1,fn:0},you=null,dro=null,snapT=0,mtBase=0,mtAt=0,lastHp=0;
let others=new Map(),dronesO=[],projs=[],ground=[],boxes=[],smokes=[],traps=[],zones=[],marks=[],srect=[0,0,M,M],alive=0,fxs=[];
let inv={eq:{},tr:[],it:[],mhp:0,msta:0,spd:0,atk:0,mass:0,val:0},offerIt=null,swapMode=null,boxId=0,pin=null;
let cur=null,chBtn=false,chState=null,spec={z:1,x:M/2,y:M/2,ps:[]};
const MM=document.createElement('canvas');MM.width=MM.height=M;
function buildMM(){const x=MM.getContext('2d'),im=x.createImageData(M,M);for(let i=0;i<M*M;i++)im.data.set([...RGB[T[i]],255],i*4);x.putImageData(im,0,0)}
// ---- 画面 ----
function show(id){scr=id;document.querySelectorAll('.scr').forEach(e=>e.classList.toggle('on',e.id===id));if(id==='game')resize();if(id==='mapscr'||id==='spawnscr')sizeMapCv()}
let toastT=0;function toast(t,ms){const e=$('toast');e.textContent=t;e.style.opacity=1;clearTimeout(toastT);toastT=setTimeout(()=>e.style.opacity=0,ms||1800)}
function feed(t){const d=document.createElement('div');d.textContent=t;$('feed').appendChild(d);setTimeout(()=>d.remove(),5000);while($('feed').children.length>4)$('feed').firstChild.remove()}
// ---- 保存 ----
$('gname').value=localStorage.getItem('gname')||'エクストラクション';$('gname').onchange=e=>localStorage.setItem('gname',e.target.value.trim()||'エクストラクション');
$('pname').value=localStorage.getItem('pname')||'';$('pname').onchange=e=>localStorage.setItem('pname',e.target.value.trim());
document.title=$('gname').value;
const pName=()=>{const n=$('pname').value.trim()||'プレイヤー';localStorage.setItem('pname',n);return n};
// ---- 通信 ----
function connect(ok){if(ws&&ws.readyState===1){ok();return}
 const url=window.SERVER_URL||((location.protocol==='https:'?'wss://':'ws://')+location.host);const t0=Date.now();
 $('conn').classList.add('on');$('connTxt').textContent='サーバーに接続中…(しばらく使っていないと、起動に1分ほどかかります)';$('connBtn').style.display='none';
 const once=()=>{let w;try{w=new WebSocket(url)}catch(e){return retry()}
  w.onopen=()=>{ws=w;$('conn').classList.remove('on');w.onmessage=e=>{try{onMsg(JSON.parse(e.data))}catch(err){console.error(err)}};w.onclose=()=>{if(ws===w){ws=null;onLost()}};ok()};
  w.onerror=()=>{};w.onclose=()=>{if(ws!==w)retry()}};
 const retry=()=>{if(Date.now()-t0<75000)setTimeout(once,2500);else{$('connTxt').textContent='サーバーにつながりませんでした。時間をおいてもう一度お試しください。';$('connBtn').style.display=''}};
 once()}
function onLost(){if(scr==='home')return;$('connTxt').textContent='サーバーとの接続が切れました';$('connBtn').style.display='';$('conn').classList.add('on')}
$('connBtn').onclick=()=>location.reload();
const send=o=>{if(ws&&ws.readyState===1)ws.send(JSON.stringify(o))};
// ---- ホーム/参加 ----
$('bCreate').onclick=()=>connect(()=>send({t:'create',name:pName()}));
$('bJoin').onclick=()=>{$('joinMsg').textContent='';show('join')};
$('bJoinBack').onclick=()=>show('home');
$('bEdit').onclick=()=>location.href='editor.html';
$('jcode').oninput=e=>e.target.value=e.target.value.replace(/\D/g,'').slice(0,4);
$('bJoinGo').onclick=()=>{const c=$('jcode').value;if(c.length!==4){$('joinMsg').textContent='4けたの数字を入力してください';return}connect(()=>send({t:'join',code:c,name:pName()}))};
// ---- ロビー ----
function savedMaps(){try{return JSON.parse(localStorage.getItem('exmaps')||'[]')}catch(e){return[]}}
function fillMapSel(sel){const s=$('mapsel');s.innerHTML='<option value="original">オリジナル</option>'+savedMaps().map((m,i)=>`<option value="${i}">${esc(m.name)}</option>`).join('');if(sel)s.value=sel}
$('mapsel').onchange=e=>{const v=e.target.value;if(v==='original')send({t:'setmap',id:'original'});else{const m=savedMaps()[+v];if(m)send({t:'setmap',name:m.name,rle:m.rle})}};
function renderLobby(){if(!room)return;isHost=room.host===myId;$('codebox').textContent=room.code;
 let h='';const ps=room.players;for(let i=0;i<8;i++){const p=ps[i];h+=p?`<div class="pl ${p.id===myId?'me':''}">${p.id===room.host?'👑':'👤'} ${esc(p.name)}</div>`:`<div class="pl empty">あき</div>`}
 $('plist').innerHTML=h;
 $('mapsel').style.display=isHost?'':'none';$('mapname').textContent=isHost?'':room.map;
 if(isHost){const cur=[...$('mapsel').options].find(o=>o.text===room.map);if(cur)$('mapsel').value=cur.value}
 $('bStart').style.display=isHost&&ps.length>=2?'':'none';
 $('waitHost').textContent=isHost?(ps.length<2?'2人以上でスタートできます(友だちに部屋コードを教えよう)':''):'ホストの開始を待っています…'}
$('bLeave').onclick=()=>{send({t:'leave'})};
$('bStart').onclick=()=>send({t:'start'});
// ---- キャラ ----
function drawChar(c,x,y,u,idx,fx,fy,alpha){const ch=CH[idx]||CH[0];c.save();c.globalAlpha=alpha==null?1:alpha;c.lineJoin='round';c.lineWidth=Math.max(1.5,u*.07);c.strokeStyle='#1a1230';
 c.fillStyle='rgba(0,0,0,.28)';c.beginPath();c.ellipse(x,y+.42*u,.5*u,.2*u,0,0,7);c.fill();
 c.fillStyle=ch.color;c.beginPath();c.roundRect?c.roundRect(x-.36*u,y-.08*u,.72*u,.62*u,.22*u):c.rect(x-.36*u,y-.08*u,.72*u,.62*u);c.fill();c.stroke();
 c.fillStyle='#f6d2b0';c.beginPath();c.arc(x,y-.3*u,.34*u,0,7);c.fill();c.stroke();
 c.fillStyle=ch.hair;c.beginPath();c.arc(x,y-.34*u,.35*u,Math.PI*1.02,Math.PI*1.98);c.closePath();c.fill();c.stroke();
 const ex=fx*.1*u,ey=fy*.05*u;c.fillStyle='#222';for(const s of[-1,1]){c.beginPath();c.arc(x+s*.12*u+ex,y-.26*u+ey,.045*u,0,7);c.fill()}
 c.restore()}
function drawAvatar(cv,idx){const c=cv.getContext('2d');c.clearRect(0,0,cv.width,cv.height);drawChar(c,cv.width/2,cv.height*.55,cv.width*.9,idx,0,1)}
function renderCards(){let h='';for(let i=page*4;i<page*4+4;i++){const c=CH[i];h+=`<div class="card ${selChar===i?'sel':''}" data-i="${i}"><div class="chead"><canvas width="40" height="40" data-av="${i}"></canvas><b>${c.name}</b></div>
 <div class="stats">HP ${c.hp} / スタミナ ${c.sta}<br>速さ ${c.spd} / 攻撃 ${c.atk}</div>
 <div class="pas">★ ${c.passive.n}<small>${c.passive.d}</small></div>
 <div><b class="sk">${SKI[i][0]} ${c.sk[0].n}</b><small>${c.sk[0].d}</small></div>
 <div><b class="sk">${SKI[i][1]} ${c.sk[1].n}</b><small>${c.sk[1].d}</small></div></div>`}
 $('cards').innerHTML=h;document.querySelectorAll('[data-av]').forEach(cv=>drawAvatar(cv,+cv.dataset.av));$('cPage').textContent=(page+1)+'/2';
 $('cOk').disabled=picked||selChar<0;$('cOk').textContent=picked?'選択ずみ - ほかの人を待っています':selChar<0?'キャラをタップして選ぼう':CH[selChar].name+' に決定'}
$('cards').onclick=e=>{if(picked)return;const c=e.target.closest('.card');if(!c)return;selChar=+c.dataset.i;renderCards()};
$('cPrev').onclick=()=>{page=0;renderCards()};$('cNext').onclick=()=>{page=1;renderCards()};
$('cOk').onclick=()=>{if(selChar<0||picked)return;picked=true;myChar=selChar;send({t:'pick',c:selChar});renderCards()};
// ---- マップ概観 ----
function sizeMapCv(){const s=Math.floor(Math.min(innerHeight-96,innerWidth-40));for(const id of['mapcv','spcv']){const c=$(id);c.style.width=c.style.height=s+'px';c.width=c.height=s}}
function stormAt(mt){const f=Math.max(0,Math.min(1,mt/stormDur)),F=fin;return[F.x*f,F.y*f,M-(M-(F.x+F.w))*f,M-(M-(F.y+F.h))*f]}
function mtNow(){return mtBase+(performance.now()-mtAt)/1000}
function drawOver(g,x0,y0,s,o){o=o||{};const k=s/M,now=performance.now();g.save();g.imageSmoothingEnabled=false;g.drawImage(MM,x0,y0,s,s);
 if(o.storm){const r=o.storm;g.strokeStyle='#ff4dd8';g.lineWidth=Math.max(2,s/160);g.strokeRect(x0+r[0]*k,y0+r[1]*k,(r[2]-r[0])*k,(r[3]-r[1])*k);g.fillStyle='rgba(200,40,200,.16)';g.beginPath();g.rect(x0,y0,s,s);g.rect(x0+r[0]*k,y0+r[1]*k,(r[2]-r[0])*k,(r[3]-r[1])*k);g.fill('evenodd')}
 if(fin&&o.fin!==false){const p=.6+.4*Math.sin(now/250);g.strokeStyle=`rgba(255,255,255,${p})`;g.lineWidth=Math.max(2,s/140);g.setLineDash([s/50,s/80]);g.strokeRect(x0+fin.x*k,y0+fin.y*k,fin.w*k,fin.h*k);g.setLineDash([]);g.fillStyle='rgba(255,70,70,.15)';g.fillRect(x0+fin.x*k,y0+fin.y*k,fin.w*k,fin.h*k)}
 gatesDef.forEach((gd,i)=>{const st=(gateState[i]||{}).st||0,gx=x0+gd[0]*k,gy=y0+gd[1]*k,w=Math.max(4,gd[2]*k),h=Math.max(5,gd[3]*k);
  g.shadowColor=st===2?'#7dffc8':st===1?'#ffd23a':'#c9a0ff';g.shadowBlur=Math.max(6,s/50);g.fillStyle=st===2?'rgba(120,255,200,.95)':st===1?'rgba(255,215,60,.95)':'rgba(190,130,255,.95)';g.fillRect(gx,gy,w,h);g.shadowBlur=0});
 if(o.chests){g.fillStyle='#ffb340';for(const c of o.chests){g.beginPath();g.arc(x0+c[0]*k,y0+c[1]*k,Math.max(2,s/90),0,7);g.fill()}}
 if(o.marks)for(const m of o.marks){g.strokeStyle=m[2]==='g'?'#ffa030':'#ff4040';g.lineWidth=2;g.beginPath();g.arc(x0+m[0]*k,y0+m[1]*k,Math.max(5,s/40)*(1+.2*Math.sin(now/150)),0,7);g.stroke()}
 if(o.tp){g.fillStyle='#b48cff';g.beginPath();g.arc(x0+o.tp.x*k,y0+o.tp.y*k,Math.max(3,s/80),0,7);g.fill()}
 if(o.me){g.fillStyle='#4af';g.strokeStyle='#fff';g.lineWidth=2;g.beginPath();g.arc(x0+o.me.x*k,y0+o.me.y*k,Math.max(4,s/55),0,7);g.fill();g.stroke()}
 if(o.pin){g.font=Math.max(16,s/14)+'px sans-serif';g.textAlign='center';g.fillText('📍',x0+o.pin.x*k,y0+o.pin.y*k)}
 g.restore()}
// ---- スポーン選択 ----
let spMode='first';
$('spcv').onpointerdown=e=>{if($('spOk').disabled)return;const r=e.target.getBoundingClientRect();pin={x:Math.max(1,Math.min(M-1,(e.clientX-r.left)/r.width*M)),y:Math.max(1,Math.min(M-1,(e.clientY-r.top)/r.height*M))};send({t:'spawnpin',x:pin.x,y:pin.y})};
$('spOk').onclick=()=>{send({t:'spawnok'});$('spOk').disabled=true;$('spOk').textContent='確定ずみ - ほかの人を待っています'};
function enterSpawn(left,mode){spMode=mode;deadline=Date.now()+left*1000;pin=null;$('spOk').disabled=false;$('spOk').textContent='確定';$('spTitle').textContent=mode==='re'?'もう一度出撃!降りる場所を選ぼう':'出撃する場所を選ぼう';show('spawnscr')}
// ---- メッセージ処理 ----
function onMsg(m){switch(m.t){
 case'hello':myId=m.id;break;
 case'joined':code=m.code;fillMapSel();show('lobby');break;
 case'room':room=m;if(scr==='lobby'||scr==='resscr')renderLobby();if(scr==='resscr'&&m.phase==='lobby')show('lobby');if(['lobby'].includes(scr))renderLobby();break;
 case'err':if(scr==='join')$('joinMsg').textContent=m.msg;else toast(m.msg,2600);break;
 case'abort':toast(m.msg,2600);show('lobby');renderLobby();break;
 case'left':room=null;show('home');break;
 case'phase':onPhase(m);break;
 case'map':{const t=Shared.rleDec(m.rle);if(t){T=t;buildMM();mapName=m.name;gatesDef=m.gates;gateAt={};gatesDef.forEach((g,i)=>gateAt[g[0]+','+g[1]]=i)}break}
 case'spawned':show('game');cur=null;break;
 case's':onSnap(m);break;
 case'inv':inv=m;renderBag();break;
 case'got':toast('📦 '+ITEM[m.it].n+' を手に入れた');break;
 case'offer':offerIt=m.it;showOffer();break;
 case'box':showBox(m);break;
 case'kill':toast('⚔ KILL! +50円 ('+m.name+')',2200);break;
 case'feed':feed(m.txt);break;
 case'toast':toast(m.txt,2600);break;
 case'detect':toast('📡 探知: 範囲内に '+m.n+' 人',2600);break;
 case'chest':{const x=m.i%M,y=(m.i/M)|0;T[m.i]=Shared.gAt(T,x,y);const c=MM.getContext('2d');c.fillStyle=COL[T[m.i]];c.fillRect(x,y,1,1);break}
 case'gate':{const g=gateState[m.i]=gateState[m.i]||{};g.st=m.st;g.end=performance.now()+(m.left||0)*1000;break}
 case'clock':mtBase=m.mt;mtAt=performance.now();break;
 case'chg':onChg(m);break;
 case'chgbtn':chBtn=true;if(chState)chState.canRe=m.canRe;renderChg();break;
 case'spawnsel':enterSpawn(m.left,'re');break;
 case'spec':startSpec();break;
 case'result':onResult(m);break;
 }}
function onPhase(m){
 if(m.p==='char'){picked=false;selChar=-1;page=0;deadline=Date.now()+m.left*1000;renderCards();show('charscr')}
 else if(m.p==='mapview'){fin=m.fin;players={};m.players.forEach(p=>players[p.id]=p);myChar=players[myId]?players[myId].char:myChar;deadline=Date.now()+m.left*1000;$('mapTitle').textContent='マップ: '+(mapName||'');show('mapscr')}
 else if(m.p==='spawn'){deadline=Date.now()+m.left*1000;enterSpawn(m.left,'first')}
 else if(m.p==='match'){players={};m.players.forEach(p=>players[p.id]=p);myChar=players[myId].char;fin=m.fin;gatesDef=m.gates;gateAt={};gatesDef.forEach((g,i)=>gateAt[g[0]+','+g[1]]=i);for(const k in gateState)delete gateState[k];matchDur=m.dur;stormDur=m.storm;mtBase=0;mtAt=performance.now();
  others=new Map();fxs=[];you=null;dro=null;resetUi();setupSkillBtns();mkSprites()}}
function resetUi(){$('bag').classList.remove('on');$('offer').classList.remove('on');$('boxp').classList.remove('on');$('bigmap').style.display='none';swapMode=null;offerIt=null;inv={eq:{},tr:[],it:[],mhp:0,msta:0,spd:0,atk:0,mass:0,val:0}}
function setupSkillBtns(){const c=CH[myChar];[$('sk1'),$('sk2')].forEach((b,i)=>{b.children[0].textContent=SKI[myChar][i];b.children[1].textContent=c.sk[i].n})}
// ---- ゲーム入力 ----
let jx=0,jy=0,dashHeld=false,atkHeld=false;const keys={};
const st=$('stick'),kn=$('knob');let jid=null;
function jm(e){const r=st.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2,mx=r.width/2;let dx=e.clientX-cx,dy=e.clientY-cy;const l=Math.hypot(dx,dy);if(l>mx){dx*=mx/l;dy*=mx/l}jx=dx/mx;jy=dy/mx;kn.style.transform=`translate(${dx}px,${dy}px)`}
st.addEventListener('pointerdown',e=>{jid=e.pointerId;st.setPointerCapture(jid);jm(e)});
st.addEventListener('pointermove',e=>{if(e.pointerId===jid)jm(e)});
const jend=e=>{if(e.pointerId===jid){jid=null;jx=jy=0;kn.style.transform=''}};st.addEventListener('pointerup',jend);st.addEventListener('pointercancel',jend);
function hold(id,set){const el=$(id);el.addEventListener('pointerdown',e=>{el.setPointerCapture(e.pointerId);set(1);el.classList.add('on')});const up=()=>{set(0);el.classList.remove('on')};el.addEventListener('pointerup',up);el.addEventListener('pointercancel',up)}
hold('dash',v=>dashHeld=!!v);hold('atk',v=>{atkHeld=!!v;if(v)send({t:'atk'})});
$('sk1').addEventListener('pointerdown',()=>send({t:'sk',n:0}));$('sk2').addEventListener('pointerdown',()=>send({t:'sk',n:1}));
$('act').addEventListener('pointerdown',()=>send({t:'act'}));
$('bagb').addEventListener('pointerdown',()=>openBag());
addEventListener('keydown',e=>{keys[e.code]=1;if(scr!=='game')return;if(e.code==='KeyQ')send({t:'sk',n:0});if(e.code==='KeyE')send({t:'sk',n:1});if(e.code==='KeyF')send({t:'act'});if(e.code==='KeyB')openBag();if(e.code==='Space'){atkHeld=true;send({t:'atk'})}});
addEventListener('keyup',e=>{keys[e.code]=0;if(e.code==='Space')atkHeld=false});
setInterval(()=>{if(scr==='game'&&atkHeld&&!you?.dr)send({t:'atk'})},110);
$('mini').addEventListener('pointerdown',()=>{if(scr==='game'){$('bigmap').style.display='block';sizeBig()}});
$('bigmap').addEventListener('pointerdown',()=>$('bigmap').style.display='none');
function sizeBig(){const c=$('bigmap');c.width=innerWidth;c.height=innerHeight}
// ---- 移動(クライアント予測。サーバーが検証) ----
const hitB=(x,y,r)=>Shared.hitBox(T,x,y,r);
function updateSelf(dt){if(!you)return;
 let ix=jx,iy=jy;if(keys.KeyA||keys.ArrowLeft)ix-=1;if(keys.KeyD||keys.ArrowRight)ix+=1;if(keys.KeyW||keys.ArrowUp)iy-=1;if(keys.KeyS||keys.ArrowDown)iy+=1;
 let l=Math.hypot(ix,iy);if(l>1){ix/=l;iy/=l;l=1}const mv=l>.12;
 if(mv){me.fx=ix/l;me.fy=iy/l}
 me.mv=mv;me.dash=false;
 if(you.dr){if(!dro||Math.hypot(dro.x-you.dr.x,dro.y-you.dr.y)>4)dro={x:you.dr.x,y:you.dr.y};
  if(mv){dro.x=Math.max(.5,Math.min(M-.5,dro.x+ix*12*dt));dro.y=Math.max(.5,Math.min(M-.5,dro.y+iy*12*dt))}return}
 dro=null;
 if(!mv||you.spd<=0)return;
 const dash=(dashHeld||keys.ShiftLeft||keys.ShiftRight)&&you.sta>0;me.dash=dash;
 const tx=Math.floor(me.x),ty=Math.floor(me.y),water=tx>=0&&ty>=0&&tx<M&&ty<M&&T[ty*M+tx]===2;
 const v=(you.spd/10)*(dash?1.5:1)*(water&&!you.fin?.5:1),dx=ix*v*dt,dy=iy*v*dt;
 if(!hitB(me.x+dx,me.y,.32))me.x+=dx;if(!hitB(me.x,me.y+dy,.32))me.y+=dy;
 me.x=Math.max(.4,Math.min(M-.4,me.x));me.y=Math.max(.4,Math.min(M-.4,me.y))}
setInterval(()=>{if(scr!=='game'||!you)return;const c=you.dr&&dro?dro:me;send({t:'in',fn:me.fn,x:+c.x.toFixed(2),y:+c.y.toFixed(2),fx:+me.fx.toFixed(2),fy:+me.fy.toFixed(2),mv:!!me.mv,dash:!!me.dash})},50);
// ---- スナップショット ----
function onSnap(s){
 mtBase=s.mt;mtAt=performance.now();snapT=performance.now();
 if(scr==='specscr'){spec.ps=s.ps;srect=s.sr;alive=s.al;spec.mk=s.mk;applyGates(s);$('specInfo').textContent='残り '+s.al+' 人 / '+fmt(matchDur-s.mt);return}
 if(scr!=='game'||!s.you)return;
 const y=s.you;if(y.fn!==me.fn){me.x=y.x;me.y=y.y;me.fn=y.fn}
 if(lastHp&&y.hp<lastHp){flash=1}lastHp=y.hp;you=y;alive=s.al;srect=s.sr;
 const seen=new Set();
 for(const p of s.ps){seen.add(p[0]);let o=others.get(p[0]);if(!o){o={x:p[1],y:p[2]};others.set(p[0],o)}o.tx=p[1];o.ty=p[2];o.fx=p[3];o.fy=p[4];o.hp=p[5];o.mhp=p[6];o.ch=p[7];o.fl=p[8]}
 for(const k of [...others.keys()])if(!seen.has(k))others.delete(k);
 dronesO=s.ds;projs=s.pr.map(p=>({x:p[0],y:p[1],dx:p[2],dy:p[3],sp:p[4],k:p[5]}));ground=s.gi;boxes=s.bx;smokes=s.sm;traps=s.tr;zones=s.zn;marks=s.mk;applyGates(s);
 for(const e of s.ev)addFx(e);
 updateHud()}
function applyGates(s){const on=new Set();for(const g of s.gt){const i=g[0];on.add(i);const o=gateState[i]=gateState[i]||{};o.st=g[1];o.end=performance.now()+g[2]*1000}for(const k in gateState)if(!on.has(+k))gateState[k].st=0}
let flash=0;
function addFx(e){e.t0=performance.now();fxs.push(e)}
// ---- HUD ----
function updateHud(){if(!you)return;const y=you;
 $('hud').innerHTML=`👥 のこり ${alive} 人 　⚔ ${y.kills} キル 　❤ 残機 ${y.lives}<br><span class="tm" id="tmv">⏱ ${fmt(matchDur-mtNow())}</span>`;
 $('hpt').textContent=`HP ${y.hp} / ${y.mhp}`;$('hpb').firstChild.style.width=Math.max(0,y.hp/y.mhp*100)+'%';$('stb').firstChild.style.width=Math.max(0,y.sta/y.msta*100)+'%';$('yen').textContent='💰 '+y.yen+'円';
 const b=[$('sk1'),$('sk2')];
 for(let i=0;i<2;i++){let cd=y.cd[i],tx=cd>0?Math.ceil(cd):'';let sm=CH[myChar].sk[i].n;
  if(myChar===0&&i===1&&y.dr){tx='';sm='停止';b[i].classList.remove('cd')}
  else if(myChar===5&&i===1&&y.tp){sm='戻る '+Math.ceil(y.tp.l)+'s';tx=cd>1.1?Math.ceil(cd):''}
  b[i].classList.toggle('cd',!!tx);b[i].children[2].textContent=tx;b[i].children[1].textContent=sm}
 const outside=me.x<srect[0]||me.x>srect[2]||me.y<srect[1]||me.y>srect[3];
 let msg='';
 if(y.st&1)msg='⚡ スタン中!';else if(y.st&2)msg='💤 動けない…';else if(y.dr)msg='🚁 ドローン操縦中 '+Math.ceil(y.dr.l)+'秒(⚡で停止)';
 else if(y.gp>0)msg='🌀 脱出中 '+Math.ceil(15-y.gp)+'秒';else if(outside)msg='⚠ ストームの中!';else if(y.st&4)msg='🛡 無敵';else if(y.st&8)msg='👻 透明';
 $('msg').textContent=msg}
setInterval(()=>{const e=$('tmv');if(e&&scr==='game')e.textContent='⏱ '+fmt(matchDur-mtNow())},250);
// ---- インタラクト判定(見た目用。実際の判定はサーバー) ----
let itAct=null;
function findInteract(){if(!you)return null;const o=you.dr&&dro?dro:me;let best=null,bd=2.2;const px=Math.floor(o.x),py=Math.floor(o.y);
 for(let y=py-3;y<=py+3;y++)for(let x=px-3;x<=px+3;x++){if(x<0||y<0||x>=M||y>=M||T[y*M+x]!==12)continue;const d=Math.hypot(o.x-x-.5,o.y-y-.5);if(d<bd){bd=d;best={l:'📦 開ける'}}}
 if(!you.dr){for(const g of ground){const d=Math.hypot(o.x-g[1],o.y-g[2]);if(d<bd){bd=d;best={l:'✋ '+ITEM[g[3]].n}}}for(const b of boxes){const d=Math.hypot(o.x-b[1],o.y-b[2]);if(d<bd+.3){bd=d;best={l:'🎒 漁る'}}}}
 gatesDef.forEach((g,i)=>{if(((gateState[i]||{}).st||0)===0&&o.x>=g[0]-1&&o.x<=g[0]+g[2]+1&&o.y>=g[1]-1&&o.y<=g[1]+g[3]+1)best={l:'🌀 ゲートを開く'}});
 return best}
setInterval(()=>{if(scr!=='game'){return}const b=findInteract(),a=$('act');a.classList.toggle('show',!!b&&!offerIt);if(b)a.lastChild.textContent=b.l;itAct=b},120);
// ---- バックパック ----
function slotHtml(k,i,id,s,hl){const d=id?ITEM[id]:null;return`<div class="slot ${d?'r'+d.r:''} ${hl?'hl':''}" data-k="${k}" data-i="${i}" ${s?`data-s="${s}"`:''}>${s?`<small>${SLOTN[s]}</small>`:''}${d?`<img src="img/${id}.png">`:''}</div>`}
function renderBag(){const sw=swapMode,d=sw?ITEM[sw.it]:null;
 $('bagstats').innerHTML=`HP ${Math.round(you?you.hp:inv.mhp)} / ${inv.mhp}<br>スタミナ ${inv.msta}<br>スピード ${inv.spd}${inv.mass?'<br><span class="sub">(宝の重さ '+inv.mass+'g)</span>':''}<br>攻撃力 ${inv.atk}`;
 $('eqgrid').innerHTML=['head','chest','feet','weapon'].map(s=>slotHtml('eq',s,inv.eq[s],s,sw&&d.type==='armor'&&d.slot===s)).join('');
 let h='';for(let i=0;i<10;i++)h+=slotHtml('tr',i,inv.tr[i],null,sw&&d.type==='treasure'&&inv.tr[i]);$('trgrid').innerHTML=h;
 h='';for(let i=0;i<10;i++)h+=slotHtml('it',i,inv.it[i],null,sw&&d.type==='item'&&inv.it[i]);$('itgrid').innerHTML=h;
 $('trcnt').textContent=inv.tr.length+'/10';$('itcnt').textContent=inv.it.length+'/10';$('trsum').textContent=`合計価値 ${inv.val}円 / 合計質量 ${inv.mass}g`;
 $('bagTitle').textContent=sw?'交換するスロットを選んでください(光っているところ)':'バックパック'}
function openBag(){renderBag();$('detail').classList.remove('on');$('bag').classList.add('on')}
$('bagClose').onclick=()=>{$('bag').classList.remove('on');$('detail').classList.remove('on');if(swapMode){swapMode=null;renderBag()}};
$('bag').addEventListener('click',e=>{const s=e.target.closest('.slot');if(!s){if(!e.target.closest('#detail'))$('detail').classList.remove('on');return}
 const k=s.dataset.k,i=s.dataset.i,id=k==='eq'?inv.eq[i]:k==='tr'?inv.tr[+i]:inv.it[+i];
 if(swapMode){const d=ITEM[swapMode.it];if(!s.classList.contains('hl'))return;send({t:'offerres',a:'swap',i:k==='eq'?0:+i});swapMode=null;offerIt=null;$('offer').classList.remove('on');$('bag').classList.remove('on');return}
 if(!id)return;const d=ITEM[id];
 $('detail').innerHTML=`<img src="img/${id}.png"><div class="rn${d.r}" style="font-weight:900;font-size:16px">${d.n}</div><div class="sub">${'★'.repeat(d.r)}　${d.type==='armor'?'防具':d.type==='treasure'?'宝':'アイテム'}</div><div style="margin:6px 0;font-size:13px">${d.d}</div><div class="row" style="justify-content:center">${k==='it'?`<button class="pri" id="dUse">使う</button>`:''}<button class="warn" id="dDrop">捨てる</button><button id="dClose">とじる</button></div>`;
 $('detail').classList.add('on');
 $('dClose').onclick=()=>$('detail').classList.remove('on');
 $('dDrop').onclick=()=>{send({t:'drop',k,i:+i||0,s:k==='eq'?i:undefined});$('detail').classList.remove('on')};
 if($('dUse'))$('dUse').onclick=()=>{send({t:'use',i:+i});$('detail').classList.remove('on')}});
// ---- 交換/捨てる ----
function showOffer(){const o=$('offer');if(!offerIt){o.classList.remove('on');return}const d=ITEM[offerIt];$('offImg').src='img/'+offerIt+'.png';$('offTxt').innerHTML=`バックパックがいっぱい<br><span class="rn${d.r}">${d.n}</span>`;o.classList.add('on')}
$('offSwap').onclick=()=>{if(!offerIt)return;swapMode={it:offerIt};openBag()};
$('offDrop').onclick=()=>{send({t:'offerres',a:'drop'});offerIt=null;swapMode=null;$('offer').classList.remove('on')};
// ---- 持ち物ボックス ----
function showBox(m){boxId=m.id;const p=$('boxp');if(!m.items.length){p.classList.remove('on');return}
 $('boxgrid').innerHTML=m.items.map((id,i)=>`<div class="slot r${ITEM[id].r}" data-i="${i}" title="${ITEM[id].n}"><img src="img/${id}.png"></div>`).join('');p.classList.add('on')}
$('boxgrid').onclick=e=>{const s=e.target.closest('.slot');if(s)send({t:'take',id:boxId,i:+s.dataset.i})};
$('boxClose').onclick=()=>$('boxp').classList.remove('on');
// ---- 変更画面 ----
function onChg(m){if(m.why==='buff'){chState=m;if(scr==='changescr')renderChg();return}
 chState=m;chBtn=false;resetUi();show('changescr');
 $('chTitle').textContent=m.why==='extract'?'🌀 脱出成功!':'💀 倒れてしまった…';
 $('chSub').textContent=m.why==='extract'?`宝を売って +${m.gain}円(脱出 ${m.ex}/2回目)`:(m.by?m.by+' に倒された / ':'')+'-50円 / 持ち物はすべて落とした';
 chStart=Date.now();renderChg()}
let chStart=0;
function renderChg(){const m=chState;if(!m)return;$('chYen').textContent='💰 所持金 '+m.yen+'円 　❤ 残機 '+m.lives;
 const rows=[['hp','❤ HP'],['sta','🏃 スタミナ'],['spd','👟 スピード'],['atk','⚔ 攻撃力']];
 $('chRows').innerHTML=rows.map(([k,n])=>`<div class="srow"><span>${n}</span><b>${m.base[k]+m.buy[k]} <span class="sub">(+${m.buy[k]})</span></b><button data-b="${k}" ${m.yen<2?'disabled':''}>+1 (2円)</button></div>`).join('');
 const b=$('chBtns');
 if(chBtn){b.innerHTML=(m.canRe?'<button class="pri" id="bRe" style="font-size:16px">もう一度出撃</button>':'')+'<button id="bQuit" style="font-size:16px">終了</button>';
  if($('bRe'))$('bRe').onclick=()=>send({t:'redeploy'});$('bQuit').onclick=()=>send({t:'quit'})}
 else b.innerHTML='<span class="sub" id="chWait"></span>'}
$('chRows').onclick=e=>{const k=e.target.dataset.b;if(k)send({t:'buff',s:k})};
// ---- 観戦 ----
function startSpec(){resetUi();spec={z:1,x:M/2,y:M/2,ps:[],mk:[]};show('specscr');resizeSpec()}
$('specHome').onclick=()=>send({t:'leave'});
const spc=$('spc');let spPts=new Map(),spDist=0;
function resizeSpec(){spc.width=innerWidth;spc.height=innerHeight}
spc.addEventListener('pointerdown',e=>{spc.setPointerCapture(e.pointerId);spPts.set(e.pointerId,[e.clientX,e.clientY]);spDist=0});
spc.addEventListener('pointermove',e=>{const o=spPts.get(e.pointerId);if(!o)return;const s=Math.min(spc.width,spc.height)*spec.z/M;
 if(spPts.size===1){spec.x-=(e.clientX-o[0])/s;spec.y-=(e.clientY-o[1])/s;spPts.set(e.pointerId,[e.clientX,e.clientY])}
 else{spPts.set(e.pointerId,[e.clientX,e.clientY]);const a=[...spPts.values()],d=Math.hypot(a[0][0]-a[1][0],a[0][1]-a[1][1]);if(spDist)spec.z=Math.max(1,Math.min(12,spec.z*d/spDist));spDist=d}});
const spUp=e=>{spPts.delete(e.pointerId);spDist=0};spc.addEventListener('pointerup',spUp);spc.addEventListener('pointercancel',spUp);
spc.addEventListener('wheel',e=>{e.preventDefault();spec.z=Math.max(1,Math.min(12,spec.z*(e.deltaY<0?1.2:1/1.2)))},{passive:false});
function renderSpec(now){const g=spc.getContext('2d'),w=spc.width,h=spc.height,s=Math.min(w,h)*spec.z,k=s/M;g.fillStyle='#05101e';g.fillRect(0,0,w,h);
 const ox=w/2-spec.x*k,oy=h/2-spec.y*k;drawOver(g,ox,oy,s,{storm:srect,marks:spec.mk});
 g.font='bold 12px sans-serif';g.textAlign='center';
 for(const p of spec.ps){const px=ox+p[1]*k,py=oy+p[2]*k,pl=players[p[0]]||{name:'?'};g.fillStyle=CH[p[7]].color;g.strokeStyle='#000';g.lineWidth=2;g.beginPath();g.arc(px,py,Math.max(5,k*.9),0,7);g.fill();g.stroke();
  g.fillStyle='#fff';g.strokeText(pl.name,px,py-Math.max(8,k*1.2));g.fillText(pl.name,px,py-Math.max(8,k*1.2))}}
// ---- 結果 ----
function onResult(m){resetUi();$('resWhy').textContent=m.why;$('rank').innerHTML=m.rank.map((r,i)=>`<div class="rk ${r.id===myId?'me':''}"><b>${i===0?'👑':i+1}</b><span>${esc(r.name)} <span class="sub">${CH[r.char]?CH[r.char].name:''}</span></span><b style="color:var(--acc2)">${r.yen}円</b><span class="sub">${r.kills}キル</span></div>`).join('');show('resscr')}
$('resBack').onclick=()=>{send({t:'tolobby'});renderLobby();show('lobby')};
// ---- ゲート描画 ----
function GATEDRAW(x,y,px,py,now){const i=gateAt[x+','+y],g=i!==undefined?gatesDef[i]:[x,y,7,10],o=i!==undefined?gateState[i]||{}:{},st=o.st||0,w=g[2]*sc,h=g[3]*sc,left=o.end?Math.max(0,(o.end-now)/1000):0;
 const gx=px+w/2,gy=py+h/2,pu=1+.05*Math.sin(now/300);
 const c1=st===2?'150,255,215':st===1?'255,210,80':'170,120,255';
 const gr=ctx.createRadialGradient(gx,gy,0,gx,gy,h*.8*pu);gr.addColorStop(0,`rgba(${c1},${st?.85:.45})`);gr.addColorStop(.5,`rgba(${c1},${st?.4:.22})`);gr.addColorStop(1,`rgba(${c1},0)`);ctx.fillStyle=gr;ctx.fillRect(gx-h*.8,gy-h*.8,h*1.6,h*1.6);
 ctx.fillStyle=`rgba(${c1},${st===2?.35:.18})`;ctx.fillRect(px,py,w,h);
 ctx.strokeStyle=`rgb(${c1})`;ctx.lineWidth=Math.max(2,sc*.25);ctx.strokeRect(px+sc*.15,py+sc*.15,w-sc*.3,h-sc*.3);
 ctx.lineWidth=Math.max(1,sc*.1);ctx.strokeRect(px+sc*.9,py+sc*.9,w-sc*1.8,h-sc*1.8);
 if(st===2){ctx.fillStyle='rgba(230,255,245,.8)';for(let k=0;k<7;k++){const t2=(now/1500+k/7)%1;ctx.beginPath();ctx.arc(px+w*(.15+.7*((k*37%10)/10)),py+h-t2*h*.9,sc*.2,0,7);ctx.fill()}}
 ctx.fillStyle='#fff';ctx.strokeStyle='#000';ctx.lineWidth=3;ctx.font=`bold ${Math.max(11,sc*.9)}px sans-serif`;ctx.textAlign='center';
 const tx=st===2?`脱出ゲート OPEN ${Math.ceil(left)}s`:st===1?`開門まで ${Math.ceil(left)}s`:'脱出ゲート';ctx.strokeText(tx,gx,py+sc*1.2);ctx.fillText(tx,gx,py+sc*1.2)}
// ---- 描画 ----
function resize(){const gc=$('gc'),dpr=Math.min(devicePixelRatio||1,2);W=gc.width=Math.round(innerWidth*dpr);H=gc.height=Math.round(innerHeight*dpr);ctx=gc.getContext('2d');ctx.imageSmoothingEnabled=false;sc=Math.max(W/48,H/27);mkSprites();sizeMapCv();resizeSpec();if($('bigmap').style.display==='block')sizeBig()}
addEventListener('resize',()=>{if(scr==='game'||scr==='specscr')resize();else sizeMapCv()});
function camPos(){return you&&you.dr&&dro?dro:me}
function renderGame(now,dt){
 const vw=W/sc,vh=H/sc,cam=camPos(),cx=Math.max(0,Math.min(M-vw,cam.x-vw/2)),cy=Math.max(0,Math.min(M-vh,cam.y-vh/2)),sx=x=>(x-cx)*sc,sy=y=>(y-cy)*sc,u=sc;
 drawWorld(cx,cy,vw,vh,now);
 ctx.lineJoin='round';
 // 回復地帯・トラップ・TP
 for(const z of zones){ctx.fillStyle='rgba(90,255,140,.25)';ctx.strokeStyle='#5dff90';ctx.lineWidth=2;ctx.beginPath();ctx.arc(sx(z[0]),sy(z[1]),z[2]*u,0,7);ctx.fill();ctx.stroke();ctx.font=`${u*1.4}px sans-serif`;ctx.textAlign='center';ctx.fillText('🌿',sx(z[0]),sy(z[1])+u*.5)}
 for(const t of traps){ctx.font=`${u*1.1}px sans-serif`;ctx.textAlign='center';ctx.fillText('🪤',sx(t[0]),sy(t[1])+u*.4);ctx.strokeStyle='rgba(255,120,120,.4)';ctx.lineWidth=1;ctx.beginPath();ctx.arc(sx(t[0]),sy(t[1]),4*u,0,7);ctx.stroke()}
 if(you&&you.tp){ctx.strokeStyle='#c9a0ff';ctx.lineWidth=3;ctx.beginPath();ctx.arc(sx(you.tp.x),sy(you.tp.y),.9*u*(1+.1*Math.sin(now/200)),0,7);ctx.stroke();ctx.font=`bold ${u*.8}px sans-serif`;ctx.fillStyle='#e8d9ff';ctx.textAlign='center';ctx.fillText('TP',sx(you.tp.x),sy(you.tp.y)+u*.3)}
 // 落ちているもの
 for(const g of ground){const d=ITEM[g[3]],x=sx(g[1]),y=sy(g[2]),p=.7+.3*Math.sin(now/260+g[0]);
  const gr=ctx.createRadialGradient(x,y,0,x,y,u*1.3);gr.addColorStop(0,RC[d.r]+'cc');gr.addColorStop(.5,RC[d.r]+'55');gr.addColorStop(1,RC[d.r]+'00');ctx.globalAlpha=p;ctx.fillStyle=gr;ctx.beginPath();ctx.arc(x,y,u*1.3,0,7);ctx.fill();ctx.globalAlpha=1;
  const im=icon(g[3]);if(im.complete&&im.naturalWidth)ctx.drawImage(im,x-u*.55,y-u*.55,u*1.1,u*1.1)}
 for(const b of boxes){const x=sx(b[1]),y=sy(b[2]);const gr=ctx.createRadialGradient(x,y,0,x,y,u*1.5);gr.addColorStop(0,'rgba(255,220,100,.7)');gr.addColorStop(1,'rgba(255,220,100,0)');ctx.fillStyle=gr;ctx.beginPath();ctx.arc(x,y,u*1.5,0,7);ctx.fill();ctx.font=`${u*1.2}px sans-serif`;ctx.textAlign='center';ctx.fillText('🎒',x,y+u*.4)}
 // マーク
 for(const m of marks){const x=sx(m[0]),y=sy(m[1]),p=1+.2*Math.sin(now/150);ctx.strokeStyle=m[2]==='g'?'#ffa030':'#ff3b3b';ctx.lineWidth=3;ctx.beginPath();ctx.arc(x,y,1.3*u*p,0,7);ctx.stroke();ctx.fillStyle=ctx.strokeStyle;ctx.font=`bold ${u*.8}px sans-serif`;ctx.textAlign='center';ctx.fillText('!',x,y-1.6*u)}
 // 弾
 for(const p of projs){p.x+=p.dx*p.sp*dt;p.y+=p.dy*p.sp*dt;const x=sx(p.x),y=sy(p.y);ctx.strokeStyle=p.k==='cupid'?'#ff7ac8':p.k==='stone'?'#ccc':'#f4e4b0';ctx.lineWidth=Math.max(2,u*.14);ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-p.dx*u*(p.k==='cupid'?1.6:.9),y-p.dy*u*(p.k==='cupid'?1.6:.9));ctx.stroke();
  ctx.fillStyle=p.k==='cupid'?'#ff2f9e':'#fff';ctx.beginPath();ctx.arc(x,y,u*.16,0,7);ctx.fill()}
 // プレイヤー
 const list=[];
 for(const [id,o] of others){const k=Math.min(1,dt*14);o.x+=(o.tx-o.x)*k;o.y+=(o.ty-o.y)*k;list.push({id,x:o.x,y:o.y,fx:o.fx,fy:o.fy,ch:o.ch,hp:o.hp,mhp:o.mhp,fl:o.fl,me:false})}
 if(you)list.push({id:myId,x:me.x,y:me.y,fx:me.fx,fy:me.fy,ch:myChar,fl:0,me:true,st:you.st});
 list.sort((a,b)=>a.y-b.y);
 for(const p of list){const x=sx(p.x),y=sy(p.y);if(x<-3*u||x>W+3*u||y<-3*u||y>H+3*u)continue;
  if(p.me){ctx.strokeStyle='rgba(90,200,255,.9)';ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(x,y+.35*u,.75*u,.4*u,0,0,7);ctx.stroke()}
  const al=p.me&&(you.st&8)?.45:1;drawChar(ctx,x,y,u*1.1,p.ch,p.fx,p.fy,al);
  const fl=p.fl||0,stt=p.me?you.st:0;let ic='';if(fl&2||stt&3)ic='💫';else if(fl&4)ic='🐌';else if(fl&8||stt&4)ic='🛡';else if(fl&32||stt&16)ic='🔥';
  if(ic){ctx.font=`${u*.9}px sans-serif`;ctx.textAlign='center';ctx.fillText(ic,x,y-u*1.15)}
  if(!p.me){const pl=players[p.id]||{name:'?'};ctx.font=`bold ${Math.max(10,u*.6)}px sans-serif`;ctx.textAlign='center';ctx.fillStyle='#fff';ctx.strokeStyle='#000';ctx.lineWidth=3;ctx.strokeText(pl.name,x,y-u*1.25);ctx.fillText(pl.name,x,y-u*1.25);
   const bw=u*1.4;ctx.fillStyle='#000a';ctx.fillRect(x-bw/2,y-u*1.12,bw,u*.2);ctx.fillStyle='#e8453c';ctx.fillRect(x-bw/2,y-u*1.12,bw*Math.max(0,p.hp/p.mhp),u*.2)}}
 // ドローン
 const dl=[...dronesO.map(d=>[d[1],d[2]])];if(you&&you.dr&&dro)dl.push([dro.x,dro.y]);
 for(const d of dl){const x=sx(d[0]),y=sy(d[1]);ctx.fillStyle='rgba(0,0,0,.25)';ctx.beginPath();ctx.ellipse(x,y+u*.5,.4*u,.16*u,0,0,7);ctx.fill();ctx.fillStyle='#d9e2f2';ctx.strokeStyle='#223';ctx.lineWidth=2;ctx.beginPath();ctx.arc(x,y,.3*u,0,7);ctx.fill();ctx.stroke();
  for(const[a,b]of[[-1,-1],[1,-1],[-1,1],[1,1]]){ctx.beginPath();ctx.ellipse(x+a*.45*u,y+b*.45*u,.28*u,.1*u,now/40,0,7);ctx.fillStyle='rgba(255,255,255,.6)';ctx.fill()}}
 // 煙
 for(const s of smokes){const x=sx(s[0]),y=sy(s[1]),r=s[2]*u,a=Math.min(1,s[3]/1.5);ctx.globalAlpha=.72*a;ctx.fillStyle='#d8d4e6';ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.fill();
  ctx.globalAlpha=.5*a;ctx.fillStyle='#fff';for(let i=0;i<9;i++){const an=i*.7+now/3000,rr=r*(.35+.4*((i*13)%7)/7);ctx.beginPath();ctx.arc(x+Math.cos(an)*rr,y+Math.sin(an)*rr,r*.28,0,7);ctx.fill()}ctx.globalAlpha=1}
 // エフェクト
 for(let i=fxs.length-1;i>=0;i--){const e=fxs[i],a=Math.max(0,(now-e.t0)/1000);let life=.6;
  if(e.k==='hit'){life=.8;const x=sx(e.x),y=sy(e.y)-a*u*2.2-u;ctx.globalAlpha=1-a/life;ctx.font=`900 ${u*.95}px sans-serif`;ctx.textAlign='center';ctx.lineWidth=4;ctx.strokeStyle='#000';ctx.fillStyle=e.id===myId?'#ff5a5a':'#fff';ctx.strokeText('-'+e.v,x,y);ctx.fillText('-'+e.v,x,y);ctx.globalAlpha=1}
  else if(e.k==='miss'){life=.7;ctx.globalAlpha=1-a/life;ctx.font=`bold ${u*.8}px sans-serif`;ctx.fillStyle='#fff';ctx.textAlign='center';ctx.fillText('MISS',sx(e.x),sy(e.y)-u-a*u*2);ctx.globalAlpha=1}
  else if(e.k==='slash'){life=.18;const an=Math.atan2(e.fy,e.fx),k=a/life;ctx.globalAlpha=1-k;ctx.fillStyle='rgba(255,255,255,.55)';ctx.beginPath();ctx.moveTo(sx(e.x),sy(e.y));ctx.arc(sx(e.x),sy(e.y),3.5*u*(.6+.4*k),an-1.1,an+1.1);ctx.closePath();ctx.fill();ctx.globalAlpha=1}
  else if(e.k==='cone'){life=.4;const an=Math.atan2(e.fy,e.fx);ctx.globalAlpha=(1-a/life)*.6;ctx.fillStyle='#a46bff';ctx.beginPath();ctx.moveTo(sx(e.x),sy(e.y));ctx.arc(sx(e.x),sy(e.y),e.r*u*Math.min(1,a/.15),an-.8,an+.8);ctx.closePath();ctx.fill();ctx.globalAlpha=1}
  else if(e.k==='blast'){life=.6;ctx.globalAlpha=(1-a/life)*.8;ctx.strokeStyle=`rgb(${e.c})`;ctx.lineWidth=Math.max(3,u*.3);ctx.fillStyle=`rgba(${e.c},.15)`;ctx.beginPath();ctx.arc(sx(e.x),sy(e.y),e.r*u*Math.min(1,a/.25),0,7);ctx.fill();ctx.stroke();ctx.globalAlpha=1}
  else if(e.k==='flash'){life=.4;ctx.globalAlpha=1-a/life;ctx.strokeStyle='#8fe3ff';ctx.lineWidth=u*.5;ctx.beginPath();ctx.moveTo(sx(e.x),sy(e.y));ctx.lineTo(sx(e.x2),sy(e.y2));ctx.stroke();ctx.globalAlpha=1}
  else if(e.k==='poof'){life=.5;ctx.globalAlpha=(1-a/life)*.7;ctx.fillStyle='#ddd';ctx.beginPath();ctx.arc(sx(e.x),sy(e.y),u*(.6+a*3),0,7);ctx.fill();ctx.globalAlpha=1}
  else if(e.k==='stun'){life=1;ctx.globalAlpha=1-a/life;ctx.font=`${u*1.2}px sans-serif`;ctx.textAlign='center';ctx.fillText('💫',sx(e.x),sy(e.y)-u*1.2);ctx.globalAlpha=1}
  else if(e.k==='trap'){life=.5;ctx.globalAlpha=1-a/life;ctx.fillStyle='#ff6a4a';ctx.beginPath();ctx.arc(sx(e.x),sy(e.y),u*(.5+a*6),0,7);ctx.fill();ctx.globalAlpha=1}
  else if(e.k==='heal'){life=.8;ctx.globalAlpha=1-a/life;ctx.font=`bold ${u*1.2}px sans-serif`;ctx.fillStyle='#6dff9a';ctx.textAlign='center';ctx.fillText('+',sx(e.x),sy(e.y)-u-a*u*2);ctx.globalAlpha=1}
  else if(e.k==='chestfx'){life=.6;ctx.globalAlpha=1-a/life;ctx.fillStyle='#ffe27a';for(let j=0;j<8;j++){const an=j*.8;ctx.beginPath();ctx.arc(sx(e.x)+Math.cos(an)*a*u*3,sy(e.y)+Math.sin(an)*a*u*3-a*u,u*.15,0,7);ctx.fill()}ctx.globalAlpha=1}
  else life=0;
  if(a>life)fxs.splice(i,1)}
 // ストーム
 ctx.save();ctx.fillStyle='rgba(190,40,210,.30)';ctx.beginPath();ctx.rect(0,0,W,H);ctx.rect(sx(srect[0]),sy(srect[1]),(srect[2]-srect[0])*u,(srect[3]-srect[1])*u);ctx.fill('evenodd');
 ctx.strokeStyle='#ff4dd8';ctx.lineWidth=Math.max(3,u*.2);ctx.strokeRect(sx(srect[0]),sy(srect[1]),(srect[2]-srect[0])*u,(srect[3]-srect[1])*u);ctx.restore();
 if(flash>0){ctx.fillStyle=`rgba(255,0,0,${flash*.35})`;ctx.fillRect(0,0,W,H);flash=Math.max(0,flash-dt*3)}
 // ミニマップ
 drawMini(now)}
let miniT=0;
function drawMini(now){if(now-miniT<100)return;miniT=now;const c=$('mini'),g=c.getContext('2d'),s=c.width;g.clearRect(0,0,s,s);
 let ch=null;if(myChar===0&&you){ch=[];const px=Math.floor(me.x),py=Math.floor(me.y);for(let y=py-40;y<=py+40;y++)for(let x=px-40;x<=px+40;x++){if(x<0||y<0||x>=M||y>=M||T[y*M+x]!==12)continue;if(Math.hypot(x-me.x,y-me.y)<=40)ch.push([x+.5,y+.5])}}
 drawOver(g,0,0,s,{storm:srect,me,marks,tp:you&&you.tp,chests:ch});
 if($('bigmap').style.display==='block'){const b=$('bigmap'),bg=b.getContext('2d'),S2=Math.min(b.width,b.height)*.94;bg.clearRect(0,0,b.width,b.height);drawOver(bg,(b.width-S2)/2,(b.height-S2)/2,S2,{storm:srect,me,marks,tp:you&&you.tp,chests:ch})}}
// ---- メインループ ----
let lastT=performance.now();
function frame(now){requestAnimationFrame(frame);const dt=Math.min(.05,(now-lastT)/1000);lastT=now;
 if(scr==='game'&&ctx&&T){updateSelf(dt);renderGame(now,dt)}
 else if(scr==='specscr'&&T)renderSpec(now);
 else if(scr==='mapscr'&&fin){const c=$('mapcv'),g=c.getContext('2d');g.clearRect(0,0,c.width,c.height);drawOver(g,0,0,c.width,{});$('timer2').textContent=Math.max(0,Math.ceil((deadline-Date.now())/1000))}
 else if(scr==='spawnscr'&&fin){const c=$('spcv'),g=c.getContext('2d');g.clearRect(0,0,c.width,c.height);drawOver(g,0,0,c.width,{pin,storm:spMode==='re'?stormAt(mtNow()):null});$('timer3').textContent=Math.max(0,Math.ceil((deadline-Date.now())/1000))}
 else if(scr==='charscr')$('timer').textContent=Math.max(0,Math.ceil((deadline-Date.now())/1000));
 else if(scr==='changescr'&&!chBtn){const w=$('chWait');if(w)w.textContent='「もう一度出撃」「終了」ボタンは '+Math.max(0,Math.ceil(30-(Date.now()-chStart)/1000))+' 秒後に表示されます'}}
requestAnimationFrame(frame);
window.__dbg={get state(){return{scr,you,others:others.size,myChar,fin,gatesDef:gatesDef.length}}};
