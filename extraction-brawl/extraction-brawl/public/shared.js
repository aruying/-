(function(root){
'use strict';
const M=350;
const TILE={GRASS:0,SAND:1,WATER:2,TREE:3,WALL:4,ROCK:5,LEAF:6,CACTUS:7,SMOKE:8,WOOD:9,STONE:10,HOUSE:11,CHEST:12,GATE:13};
const SOLID=[0,0,0,1,1,1,0,1,0,0,0,1,1,0];
const ITEMS=[{"id": "plhelm", "n": "プラスチックヘルメット", "r": 1, "type": "armor", "slot": "head", "hp": 20, "d": "最大HP+20(頭)"}, {"id": "irhelm", "n": "鉄ヘルメット", "r": 2, "type": "armor", "slot": "head", "hp": 30, "d": "最大HP+30(頭)"}, {"id": "dihelm", "n": "ダイヤヘルメット", "r": 4, "type": "armor", "slot": "head", "hp": 50, "d": "最大HP+50(頭)"}, {"id": "plchest", "n": "プラスチックチェスト", "r": 1, "type": "armor", "slot": "chest", "hp": 20, "d": "最大HP+20(胸)"}, {"id": "irchest", "n": "鉄チェスト", "r": 2, "type": "armor", "slot": "chest", "hp": 30, "d": "最大HP+30(胸)"}, {"id": "dichest", "n": "ダイヤチェスト", "r": 4, "type": "armor", "slot": "chest", "hp": 50, "d": "最大HP+50(胸)"}, {"id": "plboots", "n": "プラスチックブーツ", "r": 1, "type": "armor", "slot": "feet", "hp": 10, "d": "最大HP+10(足)"}, {"id": "irboots", "n": "鉄ブーツ", "r": 2, "type": "armor", "slot": "feet", "hp": 20, "d": "最大HP+20(足)"}, {"id": "fin", "n": "ヒレ", "r": 3, "type": "armor", "slot": "feet", "fin": 1, "d": "水上で移動速度が低下しない(足)"}, {"id": "spike", "n": "スパイク", "r": 4, "type": "armor", "slot": "feet", "spd": 30, "d": "スピード+30(足)"}, {"id": "woodsw", "n": "木の剣", "r": 1, "type": "armor", "slot": "weapon", "atk": 10, "d": "攻撃力+10(武器)"}, {"id": "ironsw", "n": "鉄の剣", "r": 2, "type": "armor", "slot": "weapon", "atk": 20, "d": "攻撃力+20(武器)"}, {"id": "diasw", "n": "ダイヤの剣", "r": 4, "type": "armor", "slot": "weapon", "atk": 30, "d": "攻撃力+30(武器)"}, {"id": "bow", "n": "弓", "r": 3, "type": "armor", "slot": "weapon", "bow": 1, "d": "前方15mに攻撃力と同じダメージの矢を放つ(武器)"}, {"id": "sling", "n": "パチンコ", "r": 3, "type": "armor", "slot": "weapon", "sling": 1, "d": "前方15mに10ダメージとスロー効果(武器)"}, {"id": "mud", "n": "泥の塊", "r": 1, "type": "treasure", "v": 1, "m": 80, "d": "価値1円 / 質量80g"}, {"id": "paper", "n": "紙切れ", "r": 1, "type": "treasure", "v": 2, "m": 1, "d": "価値2円 / 質量1g"}, {"id": "corn", "n": "とうもろこしのタネ", "r": 1, "type": "treasure", "v": 2, "m": 2, "d": "価値2円 / 質量2g"}, {"id": "shell", "n": "貝殻", "r": 1, "type": "treasure", "v": 3, "m": 8, "d": "価値3円 / 質量8g"}, {"id": "bone", "n": "骨", "r": 1, "type": "treasure", "v": 4, "m": 35, "d": "価値4円 / 質量35g"}, {"id": "coal", "n": "石炭", "r": 1, "type": "treasure", "v": 5, "m": 150, "d": "価値5円 / 質量150g"}, {"id": "hairpin", "n": "髪留め", "r": 1, "type": "treasure", "v": 5, "m": 6, "d": "価値5円 / 質量6g"}, {"id": "coin500", "n": "500円玉", "r": 1, "type": "treasure", "v": 6, "m": 7, "d": "価値6円 / 質量7g"}, {"id": "magnet", "n": "磁石", "r": 1, "type": "treasure", "v": 7, "m": 15, "d": "価値7円 / 質量15g"}, {"id": "urchin", "n": "ウニ", "r": 1, "type": "treasure", "v": 8, "m": 30, "d": "価値8円 / 質量30g"}, {"id": "copper", "n": "銅", "r": 2, "type": "treasure", "v": 10, "m": 100, "d": "価値10円 / 質量100g"}, {"id": "kurutoga", "n": "クルトガ", "r": 2, "type": "treasure", "v": 12, "m": 12, "d": "価値12円 / 質量12g"}, {"id": "ironlump", "n": "鉄塊", "r": 2, "type": "treasure", "v": 13, "m": 180, "d": "価値13円 / 質量180g"}, {"id": "abalone", "n": "アワビ", "r": 2, "type": "treasure", "v": 15, "m": 45, "d": "価値15円 / 質量45g"}, {"id": "gizaju", "n": "ギザ十", "r": 2, "type": "treasure", "v": 16, "m": 5, "d": "価値16円 / 質量5g"}, {"id": "watch", "n": "腕時計", "r": 2, "type": "treasure", "v": 18, "m": 25, "d": "価値18円 / 質量25g"}, {"id": "wallet", "n": "財布", "r": 2, "type": "treasure", "v": 20, "m": 40, "d": "価値20円 / 質量40g"}, {"id": "cobalt", "n": "コバルト", "r": 3, "type": "treasure", "v": 25, "m": 100, "d": "価値25円 / 質量100g"}, {"id": "mouse", "n": "ゲーミングマウス", "r": 2, "type": "treasure", "v": 28, "m": 90, "d": "価値28円 / 質量90g"}, {"id": "ammonite", "n": "アンモナイト", "r": 3, "type": "treasure", "v": 30, "m": 60, "d": "価値30円 / 質量60g"}, {"id": "keyboard", "n": "ゲーミングキーボード", "r": 2, "type": "treasure", "v": 32, "m": 130, "d": "価値32円 / 質量130g"}, {"id": "pearl", "n": "真珠", "r": 3, "type": "treasure", "v": 35, "m": 3, "d": "価値35円 / 質量3g"}, {"id": "fossil", "n": "化石", "r": 3, "type": "treasure", "v": 40, "m": 200, "d": "価値40円 / 質量200g"}, {"id": "bible", "n": "聖書", "r": 3, "type": "treasure", "v": 45, "m": 110, "d": "価値45円 / 質量110g"}, {"id": "glowstone", "n": "光っている石", "r": 3, "type": "treasure", "v": 50, "m": 50, "d": "価値50円 / 質量50g"}, {"id": "goldbar", "n": "金塊", "r": 4, "type": "treasure", "v": 65, "m": 120, "d": "価値65円 / 質量120g"}, {"id": "emerald", "n": "エメラルド", "r": 4, "type": "treasure", "v": 75, "m": 5, "d": "価値75円 / 質量5g"}, {"id": "ruby", "n": "ルビーの指輪", "r": 4, "type": "treasure", "v": 85, "m": 8, "d": "価値85円 / 質量8g"}, {"id": "mummy", "n": "ミイラ", "r": 4, "type": "treasure", "v": 90, "m": 300, "d": "価値90円 / 質量300g"}, {"id": "diamond", "n": "ダイヤモンド", "r": 5, "type": "treasure", "v": 100, "m": 4, "d": "価値100円 / 質量4g"}, {"id": "phantom", "n": "幻の宝石", "r": 5, "type": "treasure", "v": 150, "m": 6, "d": "価値150円 / 質量6g"}, {"id": "bandaid", "n": "絆創膏", "r": 1, "type": "item", "d": "HPを50回復"}, {"id": "bandage", "n": "包帯", "r": 2, "type": "item", "d": "HPを100回復"}, {"id": "medkit", "n": "医療キット", "r": 3, "type": "item", "d": "HPを150回復"}, {"id": "pabron", "n": "早めのパブロン", "r": 4, "type": "item", "d": "HPを全回復"}, {"id": "redbull", "n": "レッドブル", "r": 3, "type": "item", "d": "20秒間スタミナの減少なし"}, {"id": "pasta", "n": "パスタ", "r": 2, "type": "item", "d": "HPとスタミナを50回復"}, {"id": "nakamoto", "n": "蒙古タンメン中本", "r": 5, "type": "item", "d": "スタミナを全回復し、10秒間スタミナの減少なし"}, {"id": "wagyu", "n": "黒毛和牛", "r": 5, "type": "item", "d": "HPとスタミナを全回復"}, {"id": "gyudon", "n": "牛丼", "r": 3, "type": "item", "d": "スタミナを全回復"}, {"id": "atkpot", "n": "攻撃強化ポーション", "r": 2, "type": "item", "d": "攻撃力+10"}, {"id": "spdpot", "n": "移動速度増加ポーション", "r": 3, "type": "item", "d": "スピード+10"}, {"id": "stapot", "n": "スタミナ強化ポーション", "r": 2, "type": "item", "d": "スタミナ+10"}];
const ITEM={};for(const it of ITEMS)ITEM[it.id]=it;
const BYGR={armor:[],treasure:[],item:[]};for(const it of ITEMS)BYGR[it.type].push(it);
const RARITY_P=[40,30,18,9,3];
function rollRarity(rng){let x=rng()*100,a=0;for(let i=0;i<5;i++){a+=RARITY_P[i];if(x<a)return i+1}return 1}
function rollItem(rng,luck){let r=rollRarity(rng);if(luck&&rng()<luck)r=Math.max(r,rollRarity(rng));
 const gs=['armor','treasure','item'].filter(g=>BYGR[g].some(it=>it.r===r)),g=gs[Math.floor(rng()*gs.length)],pool=BYGR[g].filter(it=>it.r===r);return pool[Math.floor(rng()*pool.length)].id}
// キャラ: cd=クールダウン秒
const CHARS=[
{name:'ユンラー',hp:150,sta:75,spd:80,atk:21,color:'#ff9f43',hair:'#6b3410',
 passive:{n:'索敵眼',d:'40m以内の宝箱がミニマップに映る'},
 sk:[{n:'フラッシュ',cd:12,d:'向いている方向10m先へ瞬間移動。障害物は越えられず手前で止まる'},{n:'ドローン',cd:60,d:'20秒間ドローン(速度120)を操縦。宝箱とゲートを開けられる。攻撃と脱出は不可。もう一度押すと操縦をやめる'}]},
{name:'オットモウ',hp:150,sta:60,spd:100,atk:23,color:'#a29bfe',hair:'#2d2060',
 passive:{n:'ひらり',d:'受けるダメージを10%の確率で無効にする'},
 sk:[{n:'隠密',cd:40,d:'10秒間透明になる。ダメージを受ける・ダッシュ・攻撃で解除'},{n:'ゴースクール',cd:15,d:'前方15mの扇形の敵に50ダメージと3秒スロー(速度10)'}]},
{name:'マッサーヤ',hp:120,sta:40,spd:50,atk:20,color:'#55efc4',hair:'#0c5c48',
 passive:{n:'石頭',d:'受けるダメージを20%軽減する'},
 sk:[{n:'マッサマン',cd:60,d:'10秒間無敵。終了後5秒間、動けず攻撃もできない'},{n:'スタン',cd:45,d:'半径30mの敵を7秒間スタン(移動も攻撃も不可)'}]},
{name:'ヒロ民',hp:175,sta:80,spd:75,atk:25,color:'#ff7675',hair:'#5c1010',
 passive:{n:'強運',d:'宝箱のレアリティ判定が25%の確率でやり直され、高いほうを採用'},
 sk:[{n:'運試し',cd:30,d:'宝・アイテム・防具のどれかを1つ入手。3%で誰かを倒して★5を全て奪い、3%で自分が死ぬ'},{n:'爆弾魔',cd:25,d:'半径20mの敵に50ダメージ'}]},
{name:'ヨシアーサー',hp:200,sta:40,spd:70,atk:21,color:'#74b9ff',hair:'#1a3a6b',
 passive:{n:'再生',d:'5秒間ダメージを受けないとHPが毎秒2回復'},
 sk:[{n:'インポート',cd:20,d:'敵に見えないトラップを設置。半径4mに入った敵に30ダメージと10秒スロー。3分で消える'},{n:'覚醒',cd:60,d:'8秒間攻撃力2倍。ただし全員に自分の位置が表示される'}]},
{name:'マッツ草',hp:120,sta:60,spd:100,atk:17,color:'#b8e994',hair:'#2f6b1a',
 passive:{n:'軽業',d:'宝の質量による速度低下が半分になる'},
 sk:[{n:'ブッシュ',cd:45,d:'自分だけが使える半径5mの回復地帯を作る。乗るとHP全回復。1回か3分で消える'},{n:'リフラクト',cd:20,d:'1回目でTP元を設置、40秒以内の2回目でそこへ戻る'}]},
{name:'キクカイ',hp:180,sta:200,spd:100,atk:27,color:'#dfe6e9',hair:'#444b55',
 passive:{n:'大食い',d:'回復アイテムの効果が25%アップ'},
 sk:[{n:'煙幕',cd:40,d:'半径20mの煙幕を10秒間作る。中にいる人は外から見えない'},{n:'探知',cd:30,d:'半径100mの人数を確認し、範囲内の敵に5ダメージ'}]},
{name:'矢血改聖',hp:150,sta:70,spd:150,atk:20,color:'#fdcb6e',hair:'#7a5a10',
 passive:{n:'疾風',d:'ダッシュ時のスタミナ消費が20%減る'},
 sk:[{n:'キューピット',cd:8,d:'向いている方向30mに素早い細い矢を放つ。当たった敵に100ダメージ'},{n:'お食事',cd:45,d:'スタミナを全回復する'}]}
];
// ---- RLE ----
const b64e=typeof Buffer!=='undefined'?(a=>Buffer.from(a).toString('base64')):(a=>{let s='';for(let i=0;i<a.length;i+=8192)s+=String.fromCharCode.apply(null,a.subarray(i,i+8192));return btoa(s)});
const b64d=typeof Buffer!=='undefined'?(s=>new Uint8Array(Buffer.from(s,'base64'))):(s=>{const b=atob(s),a=new Uint8Array(b.length);for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return a});
function rleEnc(T){const o=[];let i=0;while(i<T.length){let j=i;while(j<T.length&&T[j]===T[i]&&j-i<255)j++;o.push(T[i],j-i);i=j}return b64e(Uint8Array.from(o))}
function rleDec(s){try{const b=b64d(s),T=new Uint8Array(M*M);let p=0;for(let i=0;i+1<b.length;i+=2){if(b[i]>13)return null;if(p+b[i+1]>M*M)return null;T.fill(b[i],p,p+b[i+1]);p+=b[i+1]}return p===M*M?T:null}catch(e){return null}}
// ---- 衝突 ----
function solidAt(T,x,y){x=Math.floor(x);y=Math.floor(y);return x<0||y<0||x>=M||y>=M||SOLID[T[y*M+x]]===1}
function hitBox(T,x,y,r){return solidAt(T,x-r,y-r)||solidAt(T,x+r,y-r)||solidAt(T,x-r,y+r)||solidAt(T,x+r,y+r)}
const gd=t=>t===0||t===1||t===6||t===9||t===10;
function gAt(T,x,y){for(const [a,b] of [[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[1,-1],[-1,1],[1,1]]){const X=x+a,Y=y+b;if(X>=0&&Y>=0&&X<M&&Y<M&&gd(T[Y*M+X]))return T[Y*M+X]}return 0}
function gatesOf(T){const seen=new Uint8Array(M*M),g=[];for(let i=0;i<M*M;i++){if(T[i]!==13||seen[i])continue;let x0=M,y0=M,x1=0,y1=0;const st=[i];seen[i]=1;while(st.length){const k=st.pop(),x=k%M,y=(k/M)|0;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;for(const n of [k-1,k+1,k-M,k+M]){if(n<0||n>=M*M||T[n]!==13||seen[n])continue;if((n===k-1&&x===0)||(n===k+1&&x===M-1))continue;seen[n]=1;st.push(n)}}g.push({x:x0,y:y0,w:x1-x0+1,h:y1-y0+1})}return g}
function placeLoot(T,nc,ng,clr,rnd){const ri=(a,b)=>a+Math.floor(rnd()*(b-a+1));
 if(clr)for(let i=0;i<M*M;i++)if(T[i]===12||T[i]===13)T[i]=gAt(T,i%M,(i/M)|0);
 const gt=gatesOf(T).map(g=>[g.x,g.y]),ch=[];for(let i=0;i<M*M;i++)if(T[i]===12)ch.push([i%M,(i/M)|0]);
 const ok=(x,y,w,h,p)=>{for(let j=y-p;j<y+h+p;j++)for(let i=x-p;i<x+w+p;i++)if(i<0||j<0||i>=M||j>=M||!gd(T[j*M+i]))return 0;return 1},far=(a,x,y,d)=>a.every(([p,q])=>Math.hypot(p-x,q-y)>=d);
 let d=60,f=0;while(gt.length<ng&&f<40000){f++;if(f%400===0)d*=.85;const x=ri(2,M-9),y=ri(2,M-12);if(ok(x,y,7,10,1)&&far(gt,x,y,d)){for(let j=0;j<10;j++)for(let i=0;i<7;i++)T[(y+j)*M+x+i]=13;gt.push([x,y])}}
 d=8;f=0;while(ch.length<nc&&f<150000){f++;if(f%1500===0)d*=.8;const x=ri(1,M-2),y=ri(1,M-2);if(ok(x,y,1,1,0)&&(gd(T[y*M+x+1])||gd(T[y*M+x-1])||gd(T[(y+1)*M+x])||gd(T[(y-1)*M+x]))&&far(ch,x,y,d)){T[y*M+x]=12;ch.push([x,y])}}
 return [ch.length,gt.length]}
function genMap(seed,depth){depth=depth||0;
 let s=seed%2147483646+1;const rnd=()=>(s=s*16807%2147483647)/2147483647,ri=(a,b)=>a+Math.floor(rnd()*(b-a+1)),rf=(a,b)=>a+rnd()*(b-a);
 const T=new Uint8Array(M*M);
 const h2=(x,y)=>{const n=Math.sin(x*127.1+y*311.7+seed*.37)*43758.5453;return n-Math.floor(n)};
 const vn=(x,y)=>{const i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j,u=a*a*(3-2*a),v=b*b*(3-2*b);return h2(i,j)*(1-u)*(1-v)+h2(i+1,j)*u*(1-v)+h2(i,j+1)*(1-u)*v+h2(i+1,j+1)*u*v};
 const fb=(x,y,f)=>vn(x*f,y*f)*.65+vn(x*f*2.1+9,y*f*2.1+4)*.35;
 const seaW=rnd()<.2?rf(2,7):rnd()<.5?rf(9,26):rf(26,60),seaA=rf(4,28),ks=[0,1,2,3].map(()=>rf(.25,1.8));
 const rv=Array.from({length:ri(0,4)},()=>{const a=rf(0,3.14);return{x:rf(40,310),y:rf(40,310),c:Math.cos(a),s:Math.sin(a),am:rf(4,34),wl:rf(28,90),ph:rf(0,6.3),w:rf(2,7),len:rf(60,320)}});
 const lk=Array.from({length:ri(0,9)},()=>[rf(40,310),rf(40,310),rf(5,30)]);
 const ga=rf(0,6.28),gm=rf(0,.5),thr=rf(.32,.95),df=rf(.006,.02),leaf=rf(.55,.8),tt=rf(.45,.8),ts=rf(.002,.014),cp=rf(.004,.03),des=new Uint8Array(M*M);
 for(let y=0;y<M;y++)for(let x=0;x<M;x++){const i=y*M+x,d=Math.min(x/ks[0],(M-1-x)/ks[1],y/ks[2],(M-1-y)/ks[3]);let w=d<seaW+(fb(x,y,.05)-.5)*seaA;
  if(!w)for(const r of rv){const u=(x-r.x)*r.c+(y-r.y)*r.s,v=-(x-r.x)*r.s+(y-r.y)*r.c,f=1-Math.pow(Math.min(1,Math.abs(u)/r.len),2.5);if(f>.05&&Math.abs(v-(r.am*Math.sin(u/r.wl+r.ph)+(fb(x,y,.03)-.5)*14))<r.w*f*(.7+.6*vn(u/20,7))){w=1;break}}
  if(!w)w=lk.some(([a,b,r])=>Math.hypot(x-a,y-b)<r*(.8+fb(x,y,.1)*.5));
  if(w)T[i]=2;else{const ds=fb(x,y,df)+((x-M/2)*Math.cos(ga)+(y-M/2)*Math.sin(ga))/M*gm>thr;des[i]=ds?1:0;T[i]=ds?1:(fb(x,y,.07)>leaf?6:0)}}
 for(let y=1;y<M-1;y++)for(let x=1;x<M-1;x++){const i=y*M+x;if(T[i]!==2&&T[i]!==1&&(T[i-1]===2||T[i+1]===2||T[i-M]===2||T[i+M]===2))T[i]=9}
 for(let i=0;i<M*M;i++)if(T[i]===9)T[i]=1;
 for(let y=0;y<M;y++)for(let x=0;x<M;x++){const i=y*M+x;if(T[i]===2)continue;if(T[i]===1&&!des[i])continue;
  if(des[i]){if(rnd()<cp&&fb(x,y,.15)>.35)T[i]=7;else if(rnd()<.003)T[i]=5}
  else if(fb(x+50,y+70,.1)>tt&&rnd()<.8||rnd()<ts)T[i]=3;else if(rnd()<.003)T[i]=5}
 const free=(x,y)=>x>=0&&y>=0&&x<M&&y<M&&T[y*M+x]!==2&&T[y*M+x]<11,put=(x,y,v)=>{if(free(x,y))T[y*M+x]=v};
 const area=(x,y,w,h)=>{for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)if(!free(i,j))return 0;return 1},rect=(x,y,w,h,v)=>{for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)put(i,j,v)};
 for(let n=ri(3,18);n>0;n--){const w=ri(5,11),h=ri(4,8),x=ri(15,M-w-15),y=ri(15,M-h-15);if(!area(x,y,w,h))continue;const fl=rnd()<.5?9:10,wp=rf(.5,.95);rect(x,y,w,h,fl);
  for(let i=0;i<w;i++)for(let j=0;j<h;j++)if((i===0||j===0||i===w-1||j===h-1)&&rnd()<wp)T[(y+j)*M+x+i]=4;
  T[(y+h-1)*M+x+(w>>1)]=fl;if(rnd()<.75)T[(y+1+ri(0,h-3))*M+x+1+ri(0,w-3)]=12}
 for(let n=ri(3,14);n>0;n--){const cx=ri(25,M-26),cy=ri(25,M-26);if(!free(cx,cy))continue;const R=ri(9,20);
  if(rnd()<.6){const pw=ri(4,10);rect(cx-(pw>>1),cy-(pw>>1),pw,pw,rnd()<.5?10:9)}
  for(let k=ri(2,8);k>0;k--)for(let t=0;t<12;t++){const w=ri(2,5),h=ri(2,4),x=cx+ri(-R,R),y=cy+ri(-R,R);if(Math.hypot(x-cx,y-cy)<4)continue;if(area(x-1,y-1,w+2,h+2)){if(rnd()<.5)rect(x-1,y+h,w+2,2,rnd()<.5?9:10);rect(x,y,w,h,11);break}}}
 for(let n=ri(20,140);n>0;n--){const x=ri(25,M-26),y=ri(25,M-26),k=ri(0,4),L=ri(4,9);if(!free(x,y))continue;
  if(k===0)for(let i=0;i<L;i++)put(x+i,y,4);
  else if(k===1)for(let i=0;i<L;i++)put(x,y+i,4);
  else if(k===2){for(let i=0;i<L;i++)put(x+i,y,4);for(let i=0;i<L-1;i++)put(x,y+i,4)}
  else if(k===3){const w=ri(3,5);for(let i=0;i<w;i++){put(x+i,y,4);put(x+i,y+w-1,4);put(x,y+i,4);put(x+w-1,y+i,4)}if(free(x+(w>>1),y+w-1))T[(y+w-1)*M+x+(w>>1)]=des[(y+w-1)*M+x+(w>>1)]?1:0}
  else{const w=ri(4,6);for(let i=0;i<w;i++)put(x+i,y,4);put(x,y+1,4);put(x,y+2,4);put(x+w-1,y+1,4);put(x+w-1,y+2,4)}}
 for(let n=ri(20,120);n>0;n--){let x=ri(20,M-21),y=ri(20,M-21);for(let k=ri(2,5);k>0;k--){put(x,y,5);x+=ri(-1,1);y+=ri(-1,1)}}
 for(let n=ri(5,45);n>0;n--){const cx=ri(30,M-31),cy=ri(30,M-31),rx=ri(3,7),ry=ri(3,6);for(let y=-ry;y<=ry;y++)for(let x=-rx;x<=rx;x++){const X=cx+x,Y=cy+y;if(X>=0&&Y>=0&&X<M&&Y<M&&(x*x)/(rx*rx)+(y*y)/(ry*ry)<.6+rnd()*.4&&(T[Y*M+X]===0||T[Y*M+X]===1||T[Y*M+X]===6))T[Y*M+X]=8}}
 const lr=placeLoot(T,ri(100,300),ri(20,40),0,rnd);
 if((lr[0]<100||lr[1]<20)&&depth<40)return genMap(seed+7,depth+1);
 return T}
function stats(T){const c=new Array(14).fill(0);for(let i=0;i<M*M;i++)c[T[i]]++;return c}
const api={M,TILE,SOLID,ITEMS,ITEM,BYGR,CHARS,rollItem,rollRarity,rleEnc,rleDec,solidAt,hitBox,gAt,gatesOf,placeLoot,genMap,stats,ORIGINAL_SEED:1006};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.Shared=api;
})(typeof window!=='undefined'?window:globalThis);
