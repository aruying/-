'use strict';
// エクストラクション・バトロワ 対戦サーバー (HTTP静的配信 + WebSocket)
const http=require('http'),fs=require('fs'),path=require('path');
const {WebSocketServer}=require('ws');
const S=require('./public/shared.js');
const {M,ITEM,CHARS,hitBox,gAt,rollItem}=S;
const TS=+process.env.TS||1; // テスト用の時間短縮(本番は1)
const PORT=+process.env.PORT||3000;
const PUB=path.join(__dirname,'public');
const DUR={char:60/TS,mapview:10/TS,spawn:30/TS,respawn:15/TS,chgBtn:30/TS,chgAuto:60/TS,match:900/TS,storm:720/TS,gateOpen:30/TS,gateStay:60/TS,gateNeed:15/TS};
const MIME={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css','.png':'image/png','.json':'application/json','.svg':'image/svg+xml'};
const server=http.createServer((req,res)=>{
 let u=decodeURIComponent((req.url||'/').split('?')[0]);
 if(u==='/healthz'){res.writeHead(200);res.end('ok');return}
 if(u==='/')u='/index.html';
 const f=path.normalize(path.join(PUB,u));
 if(!f.startsWith(PUB)){res.writeHead(403);res.end();return}
 fs.readFile(f,(e,d)=>{if(e){res.writeHead(404);res.end('not found');return}res.writeHead(200,{'Content-Type':MIME[path.extname(f)]||'application/octet-stream','Cache-Control':'no-cache'});res.end(d)});
});
const wss=new WebSocketServer({server,maxPayload:1<<20,perMessageDeflate:{threshold:1024}});
const clock=()=>Number(process.hrtime.bigint())/1e9;
const send=(p,o)=>{const w=p&&p.ws;if(w&&w.readyState===1)w.send(JSON.stringify(o))};
const dist=(a,b,c,d)=>Math.hypot(a-c,b-d);
const SLOTS=['head','chest','feet','weapon'];
// ---- オリジナルマップ ----
const ORIG=(()=>{const T=S.genMap(S.ORIGINAL_SEED);return{name:'オリジナル',T,rle:S.rleEnc(T),gates:S.gatesOf(T)}})();
const rooms=new Map();let PID=0;
function newCode(){for(let i=0;i<200;i++){const c=String(Math.floor(Math.random()*10000)).padStart(4,'0');if(!rooms.has(c))return c}return null}
function roomInfo(r){return{t:'room',code:r.code,host:r.hostId,max:8,map:r.map.name,phase:r.phase,players:[...r.players.values()].filter(p=>!p.left).map(p=>({id:p.id,name:p.name,ok:p.charOk,ph:p.phase}))}}
function bcast(r,o,f){const s=JSON.stringify(o);for(const p of r.players.values())if(!p.left&&p.ws&&p.ws.readyState===1&&(!f||f(p)))p.ws.send(s)}
function pubPlayers(r){return[...r.players.values()].map(p=>({id:p.id,name:p.name,char:p.char}))}
// ---------- 接続 ----------
wss.on('connection',ws=>{
 const p={id:++PID,ws,name:'名無し',room:null,char:-1,charOk:false,phase:'lobby',left:false};
 ws.p=p;ws.isAlive=true;ws.on('pong',()=>ws.isAlive=true);
 send(p,{t:'hello',id:p.id});
 ws.on('message',d=>{let m;try{m=JSON.parse(d)}catch(e){return}try{onMsg(p,m)}catch(e){console.error('msg error',e)}});
 ws.on('close',()=>leave(p));
});
setInterval(()=>{for(const w of wss.clients){if(!w.isAlive){w.terminate();continue}w.isAlive=false;w.ping()}},25000);
const cleanName=s=>String(s||'').replace(/[<>]/g,'').trim().slice(0,10)||'名無し';
function leave(p){const r=p.room;if(!r)return;
 p.left=true;
 if(r.phase==='lobby'||r.phase==='result'&&!r.m||['char','mapview','spawn'].includes(r.phase)){r.players.delete(p.id)}
 else if(r.m&&p.phase==='alive'){killSilently(r,p)}
 if(r.phase==='match'||r.phase==='result'){p.phase=p.phase==='lobby'?'lobby':'spectate'}
 p.room=null;
 const live=[...r.players.values()].filter(x=>!x.left);
 if(!live.length){rooms.delete(r.code);return}
 if(r.hostId===p.id)r.hostId=live[0].id;
 if(['char','mapview','spawn'].includes(r.phase)){
  if(live.length<2){r.phase='lobby';bcast(r,{t:'abort',msg:'人数が足りなくなったためロビーに戻りました'})}
  else if(r.phase==='char')checkCharDone(r)}
 bcast(r,roomInfo(r));
 if(r.phase==='match')checkEnd(r);
}
// ---------- メッセージ ----------
function onMsg(p,m){
 const r=p.room;
 switch(m.t){
 case'create':{if(r)return;const code=newCode();if(!code)return send(p,{t:'err',msg:'部屋を作れませんでした'});
  p.name=cleanName(m.name);const room={code,hostId:p.id,players:new Map(),phase:'lobby',map:ORIG,m:null};room.players.set(p.id,p);p.room=room;rooms.set(code,room);
  send(p,{t:'joined',code});bcast(room,roomInfo(room));return}
 case'join':{if(r)return;const room=rooms.get(String(m.code||''));
  if(!room)return send(p,{t:'err',msg:'その部屋コードは見つかりません'});
  if(room.phase!=='lobby'&&!(room.phase==='result'))return send(p,{t:'err',msg:'この部屋はすでに試合中です'});
  if([...room.players.values()].filter(x=>!x.left).length>=8)return send(p,{t:'err',msg:'この部屋は満員です(最大8人)'});
  p.name=cleanName(m.name);room.players.set(p.id,p);p.room=room;p.phase='lobby';send(p,{t:'joined',code:room.code});bcast(room,roomInfo(room));return}
 }
 if(!r)return;
 switch(m.t){
 case'leave':leave(p);send(p,{t:'left'});return;
 case'setmap':{if(r.hostId!==p.id||!['lobby','result'].includes(r.phase))return;
  if(m.id==='original'){r.map=ORIG}
  else{const T=S.rleDec(String(m.rle||''));if(!T)return send(p,{t:'err',msg:'マップデータを読み込めませんでした'});
   const g=S.gatesOf(T);if(!g.length)return send(p,{t:'err',msg:'このマップにはゲートがありません。脱出できないので使えません'});
   r.map={name:cleanName(m.name)+'',T,rle:S.rleEnc(T),gates:g}}
  bcast(r,roomInfo(r));return}
 case'start':{if(r.hostId!==p.id||!['lobby','result'].includes(r.phase))return;
  for(const [id,x] of r.players)if(x.left)r.players.delete(id);
  if(r.players.size<2)return send(p,{t:'err',msg:'2人以上でスタートできます'});
  r.m=null;startChar(r);return}
 case'pick':{if(r.phase!=='char'||p.charOk)return;const c=m.c|0;if(c<0||c>7)return;p.char=c;p.charOk=true;bcast(r,roomInfo(r));checkCharDone(r);return}
 case'spawnpin':{if(r.phase==='spawn'||(r.m&&p.phase==='spawnsel')){const x=+m.x,y=+m.y;if(x>=0&&y>=0&&x<M&&y<M)p.pin={x,y}}return}
 case'spawnok':{if(r.phase==='spawn'){p.spawnOk=true;if([...r.players.values()].every(x=>x.spawnOk||x.left))startMatch(r)}
  else if(r.m&&p.phase==='spawnsel')spawnPlayer(r,p);return}
 case'tolobby':{p.phase='lobby';if(r.phase==='result'&&[...r.players.values()].every(x=>x.phase==='lobby'||x.left)){r.phase='lobby';r.m=null}
  for(const [id,x] of r.players)if(x.left)r.players.delete(id);bcast(r,roomInfo(r));return}
 }
 if(r.phase!=='match'||!r.m)return;
 const mt=r.m;
 if(process.env.DEBUG==='1'&&m.t==='dbg')return debug(r,p,m);
 switch(m.t){
 case'in':return onInput(r,p,m);
 case'atk':if(p.phase==='alive')doAttack(r,p);return;
 case'sk':if(p.phase==='alive')castSkill(r,p,m.n===1?1:0);return;
 case'act':if(p.phase==='alive')interact(r,p);return;
 case'use':if(p.phase==='alive')useItem(r,p,m.i|0);return;
 case'drop':if(p.phase==='alive')dropItem(r,p,m);return;
 case'offerres':if(p.phase==='alive')offerRes(r,p,m);return;
 case'take':if(p.phase==='alive')takeFromBox(r,p,m);return;
 case'buff':if(p.phase==='change'&&['hp','sta','spd','atk'].includes(m.s)&&p.yen>=2){p.yen-=2;p.buy[m.s]++;recalc(p);sendChg(r,p,'buff')}return;
 case'redeploy':if(p.phase==='change'&&p.canBtn&&p.extracts<2&&p.deaths<3){p.phase='spawnsel';p.spawnEnd=mt.t+DUR.respawn;p.pin=null;send(p,{t:'spawnsel',left:DUR.respawn})}return;
 case'quit':if(p.phase==='change'){p.phase='spectate';send(p,{t:'spec'});checkEnd(r)}return;
 }
}
function debug(r,p,m){const t=r.m.t;switch(m.a){
 case'tp':teleport(p,+m.x,+m.y);break;case'give':if(!tryAdd(p,m.id))giveOrOffer(r,p,m.id,{x:p.x,y:p.y});sendInv(p);break;case'char':p.char=m.c|0;recalc(p);p.hp=p.mhp;p.sta=p.msta;sendInv(p);break;
 case'cd0':p.cd=[0,0];break;case'time':r.m.t=+m.v;break;case'hp':p.hp=+m.v;break;case'die':die(r,p,null,'storm');break;
 case'fill':for(let i=0;i<10;i++)if(p.tr.length<10)p.tr.push(m.id);recalc(p);sendInv(p);break;case'yen':p.yen=+m.v;break;
 case'gate':{const g=r.m.gates[m.i|0];g.st=2;g.tEnd=t+DUR.gateStay;bcast(r,{t:'gate',i:m.i|0,st:2,left:DUR.gateStay});break}}}
// ---------- フェーズ進行 ----------
function startChar(r){r.phase='char';r.deadline=clock()+DUR.char;
 for(const p of r.players.values()){p.char=-1;p.charOk=false;p.phase='lobby';p.spawnOk=false;p.pin=null}
 bcast(r,{t:'phase',p:'char',left:DUR.char});bcast(r,roomInfo(r))}
function checkCharDone(r){if([...r.players.values()].every(p=>p.charOk||p.left))startMapView(r)}
function pickFinal(T){const W=90,tries=3000;let best=null,bs=-1;
 for(let i=0;i<tries;i++){const x=Math.floor(Math.random()*(M-W)),y=Math.floor(Math.random()*(M-W));let land=0,tot=0;
  for(let j=y;j<y+W;j+=3)for(let k=x;k<x+W;k+=3){tot++;const t=T[j*M+k];if(t!==2&&!S.SOLID[t])land++}
  const sc=land/tot;if(sc>bs){bs=sc;best={x,y,w:W,h:W}}if(sc>.85)return best}
 return best}
function startMapView(r){r.phase='mapview';r.deadline=clock()+DUR.mapview;
 for(const p of r.players.values())if(p.char<0)p.char=Math.floor(Math.random()*8);
 r.final=pickFinal(r.map.T);
 bcast(r,{t:'map',name:r.map.name,rle:r.map.rle,gates:r.map.gates.map(g=>[g.x,g.y,g.w,g.h])});
 bcast(r,{t:'phase',p:'mapview',left:DUR.mapview,fin:r.final,players:pubPlayers(r)})}
function startSpawn(r){r.phase='spawn';r.deadline=clock()+DUR.spawn;
 for(const p of r.players.values()){p.spawnOk=false;p.pin=null}
 bcast(r,{t:'phase',p:'spawn',left:DUR.spawn})}
// ---------- 試合 ----------
function initPlayer(p){
 p.buy={hp:0,sta:0,spd:0,atk:0};p.pot={sta:0,spd:0,atk:0};p.eq={head:null,chest:null,feet:null,weapon:null};p.tr=[];p.items=[];
 p.yen=0;p.kills=0;p.deaths=0;p.extracts=0;p.mhp=0;p.hp=0;p.sta=0;p.offer=null;
 recalc(p);p.hp=p.mhp;p.sta=p.msta;p.fixN=0}
function startMatch(r){
 r.phase='match';
 const m=r.m={t:0,fin:r.final,T:r.map.T.slice(),gates:r.map.gates.map(g=>({x:g.x,y:g.y,w:g.w,h:g.h,st:0,tEnd:0,op:null})),proj:[],ground:[],boxes:[],traps:[],zones:[],smokes:[],evq:[],id:0,lastClock:0,over:false,tick:0};
 for(const p of r.players.values()){initPlayer(p);p.alive=false}
 bcast(r,{t:'phase',p:'match',players:pubPlayers(r),fin:r.final,gates:m.gates.map(g=>[g.x,g.y,g.w,g.h]),dur:DUR.match,storm:DUR.storm});
 for(const p of r.players.values())spawnPlayer(r,p);
}
function freeNear(T,x,y){x=Math.max(1,Math.min(M-2,Math.floor(x)));y=Math.max(1,Math.min(M-2,Math.floor(y)));
 for(let R=0;R<80;R++)for(let dy=-R;dy<=R;dy++)for(let dx=-R;dx<=R;dx++){if(Math.max(Math.abs(dx),Math.abs(dy))!==R)continue;const X=x+dx,Y=y+dy;if(X<1||Y<1||X>=M-1||Y>=M-1)continue;const t=T[Y*M+X];if((t===0||t===1||t===6||t===9||t===10||t===8)&&!hitBox(T,X+.5,Y+.5,.4))return[X+.5,Y+.5]}
 return[M/2,M/2]}
function spawnPlayer(r,p){const m=r.m;let x,y;
 if(p.pin){x=p.pin.x;y=p.pin.y}else{x=20+Math.random()*(M-40);y=20+Math.random()*(M-40)}
 [x,y]=freeNear(m.T,x,y);
 Object.assign(p,{x,y,fx:0,fy:1,alive:true,phase:'alive',hp:0,sta:0,lastIn:m.t,lastDmg:-99,lastDash:-99,atkReady:0,cd:[0,0],stunUntil:0,slowUntil:0,froz0:0,froz1:0,invulnUntil:0,invisUntil:0,noDrainUntil:0,atkBoostUntil:0,revealUntil:0,drone:null,tpa:null,gateT:0,dashReq:false,dashing:false,mv:false,offer:null,canBtn:false});
 recalc(p);p.hp=p.mhp;p.sta=p.msta;p.fixN++;p.spawnOk=true;
 send(p,{t:'spawned'});sendInv(p)}
function killSilently(r,p){p.alive=false;p.phase='spectate'}
function recalc(p){const c=CHARS[p.char];if(!c)return;
 let hp=c.hp+p.buy.hp,sta=c.sta+p.buy.sta+p.pot.sta,spd=c.spd+p.buy.spd+p.pot.spd,atk=c.atk+p.buy.atk+p.pot.atk;p.fin=false;p.weap=null;
 for(const s of SLOTS){const id=p.eq[s];if(!id)continue;const it=ITEM[id];hp+=it.hp||0;spd+=it.spd||0;atk+=it.atk||0;if(it.fin)p.fin=true;if(it.bow)p.weap='bow';if(it.sling)p.weap='sling'}
 let mass=0;for(const id of p.tr)mass+=ITEM[id].m;p.mass=mass;
 const pen=Math.floor(mass/100)*(p.char===5?.5:1);
 const oh=p.mhp||hp;p.mhp=hp;p.msta=sta;p.baseSpd=Math.max(10,spd-pen);p.atkV=atk;
 if(p.mhp>oh)p.hp=(p.hp||0)+(p.mhp-oh);if(p.hp>p.mhp)p.hp=p.mhp;if(p.sta>p.msta)p.sta=p.msta}
function sendInv(p){recalc(p);send(p,{t:'inv',eq:p.eq,tr:p.tr,it:p.items,mhp:p.mhp,msta:p.msta,spd:p.baseSpd,atk:p.atkV,mass:p.mass,val:p.tr.reduce((a,id)=>a+ITEM[id].v,0)})}
const spdNow=(p,t)=>(t<p.stunUntil||(t>=p.froz0&&t<p.froz1))?0:(t<p.slowUntil?10:p.baseSpd);
const canAct=(p,t)=>p.phase==='alive'&&!(t<p.stunUntil)&&!(t>=p.froz0&&t<p.froz1);
function visibleTo(r,vw,tg,t){if(vw===tg)return true;if(tg.invisUntil>t)return false;
 const ss=r.m.smokes.filter(s=>dist(s.x,s.y,tg.x,tg.y)<s.r);if(!ss.length)return true;return ss.some(s=>dist(s.x,s.y,vw.x,vw.y)<s.r)}
const enemies=(r,p)=>[...r.players.values()].filter(o=>o!==p&&o.phase==='alive');
function emit(r,e){r.m.evq.push(e)}
// ---- 入力 ----
function onInput(r,p,m){if(p.phase!=='alive'||m.fn!==p.fixN)return;const mt=r.m,t=mt.t;
 const dt=Math.max(.02,Math.min(.5,t-p.lastIn));p.lastIn=t;
 let fx=+m.fx||0,fy=+m.fy||0;const l=Math.hypot(fx,fy);if(l>.01){p.fx=fx/l;p.fy=fy/l}
 p.mv=!!m.mv;const x=+m.x,y=+m.y;if(!isFinite(x)||!isFinite(y))return;
 if(p.drone&&p.drone.until>t){const d=p.drone,ok=dist(x,y,d.x,d.y)<=12*dt*1.5+1&&x>0&&y>0&&x<M&&y<M;if(ok){d.x=x;d.y=y}p.dashReq=false;return}
 const can=spdNow(p,t)>0;p.dashReq=!!m.dash&&p.mv&&can;
 const lim=(p.baseSpd/10)*1.5*dt*1.5+.9,d=dist(x,y,p.x,p.y);
 if(!can){if(d>1.2){p.fixN++}return}
 if(d<=lim&&x>.3&&y>.3&&x<M-.3&&y<M-.3&&!hitBox(mt.T,x,y,.33)){p.x=x;p.y=y}else if(d>.05){p.fixN++}}
// ---- 戦闘 ----
function aimDir(r,p,range,half){let bx=p.fx,by=p.fy;if(!bx&&!by)by=1;const t=r.m.t;let best=null,bd=1e9;
 for(const o of enemies(r,p)){if(!visibleTo(r,p,o,t))continue;const d=dist(p.x,p.y,o.x,o.y);if(d>range||d<.01)continue;
  const ang=Math.abs(Math.atan2(bx*(o.y-p.y)-by*(o.x-p.x),bx*(o.x-p.x)+by*(o.y-p.y)));if(ang<=half&&d<bd){bd=d;best=o}}
 if(best){const d=bd;return[(best.x-p.x)/d,(best.y-p.y)/d]}return[bx,by]}
function damage(r,v,amount,src,opt){opt=opt||{};const m=r.m,t=m.t;if(v.phase!=='alive')return 0;
 if(t<v.invulnUntil)return 0;
 if(v.char===1&&!opt.nododge&&Math.random()<.1){emit(r,{k:'miss',x:v.x,y:v.y});return 0}
 if(v.char===2)amount*=.8;
 v.hp-=amount;v.lastDmg=t;if(v.invisUntil>t)v.invisUntil=0;
 if(opt.slow)v.slowUntil=Math.max(v.slowUntil,t+opt.slow);
 if(!opt.quiet)emit(r,{k:'hit',x:v.x,y:v.y,v:Math.round(amount),id:v.id});
 if(v.hp<=0)die(r,v,src,opt.cause);
 return amount}
function die(r,v,killer,cause){const m=r.m;if(v.phase!=='alive')return;
 v.alive=false;v.deaths++;v.drone=null;v.tpa=null;m.zones=m.zones.filter(z=>z.o!==v.id);
 const its=[];for(const s of SLOTS)if(v.eq[s])its.push(v.eq[s]);its.push(...v.tr,...v.items);
 v.eq={head:null,chest:null,feet:null,weapon:null};v.tr=[];v.items=[];v.pot={sta:0,spd:0,atk:0};v.offer=null;recalc(v);v.hp=0;
 if(its.length)m.boxes.push({id:++m.id,x:v.x,y:v.y,items:its});
 if(killer===v)killer=null;
 if(cause!=='explode'){v.yen-=50;if(killer){killer.yen+=50;killer.kills++;send(killer,{t:'kill',name:v.name,yen:killer.yen})}}
 const why=cause==='storm'?'ストームに飲まれた':cause==='luck'?'運に見放された':'';
 bcast(r,{t:'feed',txt:killer?`${killer.name} が ${v.name} を倒した`:`${v.name} は${why||'倒れた'}`});
 emit(r,{k:'poof',x:v.x,y:v.y});
 v.phase='change';v.chgT=m.t;v.canBtn=false;v.gateT=0;
 sendChg(r,v,'death',{by:killer?killer.name:why});checkEnd(r)}
function sendChg(r,p,why,ex){const c=CHARS[p.char];send(p,Object.assign({t:'chg',why,yen:p.yen,buy:p.buy,base:{hp:c.hp,sta:c.sta,spd:c.spd,atk:c.atk},canRe:p.extracts<2&&p.deaths<3,lives:3-p.deaths,ex:p.extracts,kills:p.kills},ex||{}))}
function doAttack(r,p){const m=r.m,t=m.t;if(!canAct(p,t)||t<p.atkReady||(p.drone&&p.drone.until>t))return;
 const atk=p.atkV*(t<p.atkBoostUntil?2:1);if(p.invisUntil>t)p.invisUntil=0;
 if(p.weap==='bow'){p.atkReady=t+.8;const[dx,dy]=aimDir(r,p,15,.5);shoot(r,p,dx,dy,{sp:30,range:15,dmg:atk,r:.4,kind:'arrow'})}
 else if(p.weap==='sling'){p.atkReady=t+.6;const[dx,dy]=aimDir(r,p,15,.5);shoot(r,p,dx,dy,{sp:26,range:15,dmg:10,r:.4,kind:'stone',slow:2})}
 else{p.atkReady=t+.5;const[dx,dy]=aimDir(r,p,3.5,1.0);emit(r,{k:'slash',x:p.x,y:p.y,fx:dx,fy:dy});
  for(const o of enemies(r,p)){const d=dist(p.x,p.y,o.x,o.y);if(d>3.9)continue;const ang=Math.abs(Math.atan2(dx*(o.y-p.y)-dy*(o.x-p.x),dx*(o.x-p.x)+dy*(o.y-p.y)));if(d<.8||ang<=1.22)damage(r,o,atk,p)}}}
function shoot(r,p,dx,dy,o){r.m.proj.push({id:++r.m.id,o:p.id,x:p.x,y:p.y,dx,dy,sp:o.sp,left:o.range,dmg:o.dmg,r:o.r,kind:o.kind,slow:o.slow||0})}
const PBLOCK=[0,0,0,1,1,1,0,1,0,0,0,1,0,0];
function stepProj(r,dt){const m=r.m,out=[];
 for(const pr of m.proj){let alive=true;const total=Math.min(pr.left,pr.sp*dt),n=Math.max(1,Math.ceil(total/.25)),st=total/n;
  for(let i=0;i<n&&alive;i++){pr.x+=pr.dx*st;pr.y+=pr.dy*st;pr.left-=st;
   const tx=Math.floor(pr.x),ty=Math.floor(pr.y);if(tx<0||ty<0||tx>=M||ty>=M||PBLOCK[m.T[ty*M+tx]]){alive=false;break}
   for(const o of r.players.values()){if(o.id===pr.o||o.phase!=='alive')continue;if(dist(pr.x,pr.y,o.x,o.y)<pr.r+.35){const src=r.players.get(pr.o);damage(r,o,pr.dmg,src,{slow:pr.slow});alive=false;break}}}
  if(alive&&pr.left>0)out.push(pr)}
 m.proj=out}
// ---- スキル ----
function teleport(p,x,y){p.x=x;p.y=y;p.fixN++}
function endDrone(p){p.drone=null}
function castSkill(r,p,n){const m=r.m,t=m.t,ch=p.char;
 if(ch===0&&n===1&&p.drone&&p.drone.until>t){endDrone(p);return}
 if(!canAct(p,t)||(p.drone&&p.drone.until>t)||t<p.cd[n])return;
 const sk=CHARS[ch].sk[n];let used=true;
 switch(ch*2+n){
 case 0:{let nx=p.x,ny=p.y,d=0,fx=p.fx,fy=p.fy;if(!fx&&!fy)fy=1;const sx=nx,sy=ny;
  while(d<10){const x2=nx+fx*.25,y2=ny+fy*.25;if(hitBox(m.T,x2,y2,.33)||x2<.4||y2<.4||x2>M-.4||y2>M-.4)break;nx=x2;ny=y2;d+=.25}
  teleport(p,nx,ny);emit(r,{k:'flash',x:sx,y:sy,x2:nx,y2:ny});break}
 case 1:p.drone={x:p.x,y:p.y,until:t+20};break;
 case 2:p.invisUntil=t+10;emit(r,{k:'poof',x:p.x,y:p.y});break;
 case 3:{const[dx,dy]=aimDir(r,p,15,.5);emit(r,{k:'cone',x:p.x,y:p.y,fx:dx,fy:dy,r:15});
  for(const o of enemies(r,p)){const d=dist(p.x,p.y,o.x,o.y);if(d>15)continue;const ang=Math.abs(Math.atan2(dx*(o.y-p.y)-dy*(o.x-p.x),dx*(o.x-p.x)+dy*(o.y-p.y)));if(d<1||ang<=.8)damage(r,o,50,p,{slow:3})}break}
 case 4:p.invulnUntil=t+10;p.froz0=t+10;p.froz1=t+15;break;
 case 5:emit(r,{k:'blast',x:p.x,y:p.y,r:30,c:'255,230,90'});for(const o of enemies(r,p))if(dist(p.x,p.y,o.x,o.y)<=30){o.stunUntil=Math.max(o.stunUntil,t+7);emit(r,{k:'stun',x:o.x,y:o.y})}break;
 case 6:luck(r,p);break;
 case 7:emit(r,{k:'blast',x:p.x,y:p.y,r:20,c:'255,120,40'});for(const o of enemies(r,p))if(dist(p.x,p.y,o.x,o.y)<=20)damage(r,o,50,p);break;
 case 8:{const mine=m.traps.filter(x=>x.o===p.id);if(mine.length>=5)m.traps.splice(m.traps.indexOf(mine[0]),1);m.traps.push({id:++m.id,o:p.id,x:p.x,y:p.y,until:t+180});break}
 case 9:p.atkBoostUntil=t+8;p.revealUntil=t+8;break;
 case 10:m.zones=m.zones.filter(z=>z.o!==p.id);m.zones.push({o:p.id,x:p.x,y:p.y,r:5,until:t+180});break;
 case 11:if(p.tpa&&p.tpa.until>t){teleport(p,p.tpa.x,p.tpa.y);emit(r,{k:'flash',x:p.x,y:p.y,x2:p.x,y2:p.y});p.tpa=null;p.cd[1]=t+sk.cd}else{p.tpa={x:p.x,y:p.y,until:t+40};p.cd[1]=t+1}used=false;break;
 case 12:m.smokes.push({id:++m.id,x:p.x,y:p.y,r:20,until:t+10});break;
 case 13:{let c=0;emit(r,{k:'blast',x:p.x,y:p.y,r:100,c:'120,220,255'});for(const o of enemies(r,p))if(dist(p.x,p.y,o.x,o.y)<=100){c++;damage(r,o,5,p,{quiet:true})}send(p,{t:'detect',n:c});break}
 case 14:{const[dx,dy]=aimDir(r,p,30,.14);shoot(r,p,dx,dy,{sp:60,range:30,dmg:100,r:.2,kind:'cupid'});break}
 case 15:p.sta=p.msta;break;
 }
 if(used)p.cd[n]=t+sk.cd}
function luck(r,p){const t=r.m.t,x=Math.random();
 if(x<.03){const es=enemies(r,p);if(es.length){const v=es[Math.floor(Math.random()*es.length)];const stolen=[];
   for(const s of SLOTS)if(v.eq[s]&&ITEM[v.eq[s]].r===5){stolen.push(v.eq[s]);v.eq[s]=null}
   v.tr=v.tr.filter(id=>{if(ITEM[id].r===5){stolen.push(id);return false}return true});v.items=v.items.filter(id=>{if(ITEM[id].r===5){stolen.push(id);return false}return true});
   recalc(v);for(const id of stolen)if(!tryAdd(p,id))dropGround(r,id,p.x,p.y);recalc(p);sendInv(p);
   send(p,{t:'toast',txt:`💀 ${v.name} を倒した!★5を${stolen.length}個奪った`});die(r,v,p,'luck');return}}
 else if(x<.06){send(p,{t:'toast',txt:'💀 運が尽きた…'});die(r,p,null,'luck');return}
 giveOrOffer(r,p,rollItem(Math.random,0),{x:p.x,y:p.y})}
// ---- アイテム ----
function tryAdd(p,id){const d=ITEM[id];
 if(d.type==='armor'){if(!p.eq[d.slot]){p.eq[d.slot]=id;return true}return false}
 if(d.type==='treasure'){if(p.tr.length<10){p.tr.push(id);return true}return false}
 if(p.items.length<10){p.items.push(id);return true}return false}
function dropGround(r,id,x,y){const a=Math.random()*6.28,rr=.3+Math.random()*.7,m=r.m;let X=x+Math.cos(a)*rr,Y=y+Math.sin(a)*rr;if(hitBox(m.T,X,Y,.2)){X=x;Y=y}
 m.ground.push({id:++m.id,x:X,y:Y,it:id})}
function giveOrOffer(r,p,id,pos){if(tryAdd(p,id)){sendInv(p);send(p,{t:'got',it:id})}
 else{p.offer={it:id,x:pos.x,y:pos.y,until:r.m.t+30};send(p,{t:'offer',it:id})}}
function offerRes(r,p,m){const o=p.offer;if(!o)return;p.offer=null;
 if(m.a==='swap'){const d=ITEM[o.it];let old=null,ok=true;
  if(d.type==='armor'){old=p.eq[d.slot];p.eq[d.slot]=o.it}
  else{const arr=d.type==='treasure'?p.tr:p.items,i=m.i|0;if(i>=0&&i<arr.length){old=arr[i];arr[i]=o.it}else ok=false}
  if(ok){if(old)dropGround(r,old,p.x,p.y);sendInv(p);return}}
 dropGround(r,o.it,o.x,o.y);sendInv(p)}
function useItem(r,p,i){const id=p.items[i];if(!id)return;const t=r.m.t,k=p.char===6?1.25:1;
 const heal=v=>{p.hp=Math.min(p.mhp,p.hp+v*k)},stam=v=>{p.sta=Math.min(p.msta,p.sta+v*k)};
 switch(id){
 case'bandaid':heal(50);break;case'bandage':heal(100);break;case'medkit':heal(150);break;case'pabron':p.hp=p.mhp;break;
 case'redbull':p.noDrainUntil=t+20;break;case'pasta':heal(50);stam(50);break;
 case'nakamoto':p.sta=p.msta;p.noDrainUntil=t+10;break;case'wagyu':p.hp=p.mhp;p.sta=p.msta;break;case'gyudon':p.sta=p.msta;break;
 case'atkpot':p.pot.atk+=10;break;case'spdpot':p.pot.spd+=10;break;case'stapot':p.pot.sta+=10;recalc(p);p.sta=Math.min(p.msta,p.sta+10);break;}
 p.items.splice(i,1);sendInv(p);send(p,{t:'toast',txt:`${ITEM[id].n} を使った`})}
function dropItem(r,p,m){let id=null;
 if(m.k==='eq'&&SLOTS.includes(m.s)){id=p.eq[m.s];p.eq[m.s]=null}
 else if(m.k==='tr'){id=p.tr[m.i|0];if(id)p.tr.splice(m.i|0,1)}
 else if(m.k==='it'){id=p.items[m.i|0];if(id)p.items.splice(m.i|0,1)}
 if(id){dropGround(r,id,p.x,p.y);sendInv(p)}}
function takeFromBox(r,p,m){const b=r.m.boxes.find(x=>x.id===m.id);if(!b||p.offer||dist(p.x,p.y,b.x,b.y)>3.5)return;const i=m.i|0,id=b.items[i];if(!id)return;
 b.items.splice(i,1);if(!b.items.length)r.m.boxes=r.m.boxes.filter(x=>x!==b);
 giveOrOffer(r,p,id,{x:b.x,y:b.y});send(p,{t:'box',id:b.id,items:b.items})}
// ---- インタラクト ----
function interact(r,p){const m=r.m,t=m.t;if(p.offer||!canAct(p,t))return;
 const dr=p.drone&&p.drone.until>t,o=dr?p.drone:p;let best=null,bd=2.2;
 const px=Math.floor(o.x),py=Math.floor(o.y);
 for(let y=py-3;y<=py+3;y++)for(let x=px-3;x<=px+3;x++){if(x<0||y<0||x>=M||y>=M||m.T[y*M+x]!==12)continue;const d=dist(o.x,o.y,x+.5,y+.5);if(d<bd){bd=d;best={k:'chest',i:y*M+x,x:x+.5,y:y+.5}}}
 if(!dr){for(const g of m.ground){const d=dist(o.x,o.y,g.x,g.y);if(d<bd){bd=d;best={k:'ground',g}}}
  for(const b of m.boxes){const d=dist(o.x,o.y,b.x,b.y);if(d<bd+.3){bd=d;best={k:'box',b}}}}
 for(const g of m.gates){if(g.st===0&&o.x>=g.x-1&&o.x<=g.x+g.w+1&&o.y>=g.y-1&&o.y<=g.y+g.h+1){bd=-1;best={k:'gate',g}}}
 if(!best)return;
 if(best.k==='chest'){const T=m.T,x=best.i%M,y=(best.i/M)|0;T[best.i]=gAt(T,x,y);bcast(r,{t:'chest',i:best.i});
  const it=rollItem(Math.random,p.char===3?.25:0);emit(r,{k:'chestfx',x:best.x,y:best.y});
  if(dr){if(tryAdd(p,it)){sendInv(p);send(p,{t:'got',it})}else dropGround(r,it,best.x,best.y)}else giveOrOffer(r,p,it,{x:best.x,y:best.y})}
 else if(best.k==='ground'){m.ground=m.ground.filter(g=>g!==best.g);giveOrOffer(r,p,best.g.it,{x:best.g.x,y:best.g.y})}
 else if(best.k==='box'){send(p,{t:'box',id:best.b.id,items:best.b.items})}
 else if(best.k==='gate'){const g=best.g;g.st=1;g.tEnd=t+DUR.gateOpen;g.op=p.id;g.opDrone=dr;bcast(r,{t:'gate',i:m.gates.indexOf(g),st:1,left:DUR.gateOpen})}}
// ---- 脱出 ----
function extract(r,p){const m=r.m;const gain=p.tr.reduce((a,id)=>a+ITEM[id].v,0);p.yen+=gain;p.tr=[];p.extracts++;p.drone=null;p.tpa=null;p.offer=null;recalc(p);sendInv(p);
 p.phase='change';p.chgT=m.t;p.canBtn=false;p.gateT=0;p.alive=false;
 bcast(r,{t:'feed',txt:`${p.name} が脱出した!(+${gain}円)`});sendChg(r,p,'extract',{gain});checkEnd(r)}
// ---- ストーム ----
function stormRect(m){const f=r0(m.t/DUR.storm),F=m.fin;return[F.x*f,F.y*f,M-(M-(F.x+F.w))*f,M-(M-(F.y+F.h))*f]}
const r0=v=>Math.max(0,Math.min(1,v));
// ---- メインループ ----
setInterval(()=>{const now=clock();for(const r of rooms.values()){
 if(r.phase==='char'&&now>=r.deadline)startMapView(r);
 else if(r.phase==='mapview'&&now>=r.deadline)startSpawn(r);
 else if(r.phase==='spawn'&&now>=r.deadline)startMatch(r);
 else if(r.phase==='match'&&r.m&&!r.m.over)stepMatch(r,.05)}},50);
function stepMatch(r,dt){const m=r.m;m.t+=dt;m.tick++;const t=m.t;
 // 時間切れ
 if(t>=DUR.match){for(const p of r.players.values())if(p.phase==='alive'){p.alive=false;p.phase='spectate';p.hp=0}
  return endMatch(r,'島が爆発した…')}
 const sr=stormRect(m);
 for(const p of r.players.values()){
  if(p.phase==='alive'){
   const can=spdNow(p,t)>0,dash=p.dashReq&&p.mv&&p.sta>0&&can&&!(p.drone&&p.drone.until>t);p.dashing=dash;
   if(dash){if(t>=p.noDrainUntil)p.sta=Math.max(0,p.sta-10*(p.char===7?.8:1)*dt);p.lastDash=t;if(p.invisUntil>t)p.invisUntil=0}
   else if(t-p.lastDash>=5)p.sta=Math.min(p.msta,p.sta+5*dt);
   if(p.char===4&&t-p.lastDmg>=5&&p.hp<p.mhp)p.hp=Math.min(p.mhp,p.hp+2*dt);
   if(p.drone&&p.drone.until<=t)p.drone=null;
   if(p.tpa&&p.tpa.until<=t)p.tpa=null;
   if(p.offer&&p.offer.until<=t){dropGround(r,p.offer.it,p.offer.x,p.offer.y);p.offer=null;send(p,{t:'offer',it:null})}
   if(p.x<sr[0]||p.x>sr[2]||p.y<sr[1]||p.y>sr[3])damage(r,p,15*dt,null,{cause:'storm',nododge:true,quiet:true});
   if(p.phase==='alive'){let inG=false;for(const g of m.gates)if(g.st===2&&p.x>=g.x&&p.x<=g.x+g.w&&p.y>=g.y&&p.y<=g.y+g.h){inG=true;break}
    if(inG){p.gateT+=dt;if(p.gateT>=DUR.gateNeed)extract(r,p)}else p.gateT=0}
  }else if(p.phase==='change'){
   if(!p.canBtn&&t-p.chgT>=DUR.chgBtn){p.canBtn=true;send(p,{t:'chgbtn',canRe:p.extracts<2&&p.deaths<3})}
   if(t-p.chgT>=DUR.chgAuto){p.phase='spectate';send(p,{t:'spec'});checkEnd(r)}
  }else if(p.phase==='spawnsel'&&t>=p.spawnEnd){spawnPlayer(r,p)}
 }
 stepProj(r,dt);
 for(const tr of m.traps){for(const o of r.players.values()){if(o.id===tr.o||o.phase!=='alive')continue;if(dist(tr.x,tr.y,o.x,o.y)<4){tr.hit=true;emit(r,{k:'trap',x:tr.x,y:tr.y});damage(r,o,30,r.players.get(tr.o),{slow:10});break}}}
 m.traps=m.traps.filter(x=>!x.hit&&x.until>t);
 for(const z of m.zones){const o=r.players.get(z.o);if(o&&o.phase==='alive'&&dist(o.x,o.y,z.x,z.y)<z.r){o.hp=o.mhp;z.until=0;emit(r,{k:'heal',x:o.x,y:o.y})}}
 m.zones=m.zones.filter(z=>z.until>t);m.smokes=m.smokes.filter(s=>s.until>t);
 for(let i=0;i<m.gates.length;i++){const g=m.gates[i];
  if(g.st===1&&t>=g.tEnd){g.st=2;g.tEnd=t+DUR.gateStay;bcast(r,{t:'gate',i,st:2,left:DUR.gateStay})}
  else if(g.st===2&&t>=g.tEnd){g.st=0;bcast(r,{t:'gate',i,st:0})}}
 sendSnaps(r);m.evq=[];
 if(t-m.lastClock>=1){m.lastClock=t;for(const p of r.players.values())if(!p.left&&['change','spawnsel'].includes(p.phase))send(p,{t:'clock',mt:t})}
}
function sendSnaps(r){const m=r.m,t=m.t;let alive=0;for(const p of r.players.values())if(p.phase==='alive')alive++;
 const r1=v=>Math.round(v*10)/10,r2=v=>Math.round(v*100)/100,sr=stormRect(m).map(r1);
 const gs=[];m.gates.forEach((g,i)=>{if(g.st)gs.push([i,g.st,r1(g.tEnd-t)])});
 for(const v of r.players.values()){if(v.left||!v.ws||v.ws.readyState!==1)continue;
  const spec=v.phase==='spectate';if(v.phase!=='alive'&&!spec)continue;
  const dr=v.drone&&v.drone.until>t,cam=dr?v.drone:v,R=spec?1e9:42,near=(x,y,rr)=>dist(x,y,cam.x,cam.y)<=(rr||R);
  const ps=[],ds=[];
  for(const o of r.players.values()){if(o===v||o.phase!=='alive')continue;
   if(!spec&&(!near(o.x,o.y)||!visibleTo(r,v,o,t)))continue;
   const fl=(o.dashing?1:0)|(t<o.stunUntil||(t>=o.froz0&&t<o.froz1)?2:0)|(t<o.slowUntil?4:0)|(t<o.invulnUntil?8:0)|(o.invisUntil>t?16:0)|(t<o.atkBoostUntil?32:0);
   ps.push([o.id,r1(o.x),r1(o.y),r2(o.fx),r2(o.fy),Math.round(o.hp),o.mhp,o.char,fl]);
   if(o.drone&&o.drone.until>t&&(spec||near(o.drone.x,o.drone.y)))ds.push([o.id,r1(o.drone.x),r1(o.drone.y)])}
  const marks=[];
  for(const o of r.players.values()){if(o===v||o.phase!=='alive'||o.revealUntil<=t)continue;marks.push([r1(o.x),r1(o.y),'r'])}
  m.gates.forEach((g,i)=>{if(g.st!==1||g.op===v.id)return;const gx=g.x+g.w/2,gy=g.y+g.h/2;
   if(spec||dist(gx,gy,v.x,v.y)<=80){const op=r.players.get(g.op);if(op){const e=g.opDrone&&op.drone?op.drone:op;if(op.phase==='alive'||g.opDrone)marks.push([r1(e.x),r1(e.y),'g'])}}});
  const o={t:'s',mt:r1(t),al:alive,sr,ps,ds,
   pr:m.proj.filter(p=>near(p.x,p.y)).map(p=>[r1(p.x),r1(p.y),r2(p.dx),r2(p.dy),p.sp,p.kind]),
   gi:m.ground.filter(g=>near(g.x,g.y)).map(g=>[g.id,r1(g.x),r1(g.y),g.it]),
   bx:m.boxes.filter(b=>near(b.x,b.y)).map(b=>[b.id,r1(b.x),r1(b.y)]),
   sm:m.smokes.filter(s=>near(s.x,s.y,R+20)).map(s=>[r1(s.x),r1(s.y),s.r,r1(s.until-t)]),
   gt:gs,mk:marks,ev:m.evq.filter(e=>spec||near(e.x,e.y,R+15))};
  if(!spec){
   o.tr=m.traps.filter(x=>x.o===v.id).map(x=>[r1(x.x),r1(x.y)]);o.zn=m.zones.filter(x=>x.o===v.id).map(x=>[r1(x.x),r1(x.y),x.r]);
   o.you={fn:v.fixN,x:r2(v.x),y:r2(v.y),hp:Math.max(0,Math.round(v.hp)),mhp:v.mhp,sta:Math.round(v.sta*10)/10,msta:v.msta,spd:spdNow(v,t),fin:v.fin,
    cd:[r1(Math.max(0,v.cd[0]-t)),r1(Math.max(0,v.cd[1]-t))],cdm:[CHARS[v.char].sk[0].cd,CHARS[v.char].sk[1].cd],
    st:(t<v.stunUntil?1:0)|(t>=v.froz0&&t<v.froz1?2:0)|(t<v.invulnUntil?4:0)|(v.invisUntil>t?8:0)|(t<v.atkBoostUntil?16:0)|(t<v.noDrainUntil?32:0),
    dr:dr?{x:r1(v.drone.x),y:r1(v.drone.y),l:r1(v.drone.until-t)}:0,tp:v.tpa?{x:r1(v.tpa.x),y:r1(v.tpa.y),l:r1(v.tpa.until-t)}:0,
    gp:r1(v.gateT),yen:v.yen,kills:v.kills,lives:3-v.deaths,atk:v.atkV,wp:v.weap||'',rdy:r1(Math.max(0,v.atkReady-t))}}
  v.ws.send(JSON.stringify(o))}}
function checkEnd(r){const m=r.m;if(!m||m.over)return;
 if([...r.players.values()].every(p=>p.left||p.phase==='spectate'))endMatch(r,'全員が試合を終えた')}
function endMatch(r,why){const m=r.m;if(m.over)return;m.over=true;r.phase='result';
 const rank=[...r.players.values()].map(p=>({id:p.id,name:p.name,char:p.char,yen:p.yen,kills:p.kills,deaths:p.deaths,ex:p.extracts})).sort((a,b)=>b.yen-a.yen||b.kills-a.kills);
 for(const p of r.players.values())if(!p.left)p.phase='result';
 bcast(r,{t:'result',rank,why})}
// ---------- 起動 ----------
server.listen(PORT,()=>console.log(`server on :${PORT} (TS=${TS})`));
module.exports={server,wss,DUR,rooms};
