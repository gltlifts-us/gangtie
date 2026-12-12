// 城堡保卫战 · 游戏核心（纯逻辑，房主运行；node 里也能跑测试）
(function(R){
'use strict';
const W=1600,H=900;
function rng(seed){let s=(seed*2654435761)>>>0||1;return()=>{s^=s<<13;s>>>=0;s^=s>>17;s^=s<<5;s>>>=0;return s/4294967296}}
function chaikin(p,it){for(let k=0;k<it;k++){const o=[p[0]];for(let i=0;i<p.length-1;i++){const a=p[i],b=p[i+1];o.push([a[0]*.75+b[0]*.25,a[1]*.75+b[1]*.25],[a[0]*.25+b[0]*.75,a[1]*.25+b[1]*.75])}o.push(p[p.length-1]);p=o}return p}
function mkPath(raw){const p=chaikin(raw,3),seg=[];let L=0;for(let i=0;i<p.length-1;i++){const dx=p[i+1][0]-p[i][0],dy=p[i+1][1]-p[i][1],l=Math.hypot(dx,dy);if(l<.01)continue;seg.push({x:p[i][0],y:p[i][1],dx:dx/l,dy:dy/l,l,s:L});L+=l}return{pts:p,seg,len:L}}
function at(P,d){const S=P.seg;if(d<=0){const s=S[0];return{x:s.x+s.dx*d,y:s.y+s.dy*d,dx:s.dx,dy:s.dy}}
 let lo=0,hi=S.length-1;while(lo<hi){const m=(lo+hi+1)>>1;if(S[m].s<=d)lo=m;else hi=m-1}
 const s=S[lo],t=d-s.s;return{x:s.x+s.dx*t,y:s.y+s.dy*t,dx:s.dx,dy:s.dy}}
function near(P,px,py){let best=1e9,bd=0;for(const s of P.seg){let t=(px-s.x)*s.dx+(py-s.y)*s.dy;t=t<0?0:t>s.l?s.l:t;const d=Math.hypot(px-s.x-s.dx*t,py-s.y-s.dy*t);if(d<best){best=d;bd=s.s+t}}return{d:best,at:bd}}
const hyp=(a,b,c,d)=>Math.hypot(a-c,b-d);
const rr=(a)=>a[0]+Math.random()*(a[1]-a[0]);

// ---------------- 地图 ----------------
const A2=[[-60,150],[280,150],[420,210],[520,330],[640,450],[820,470],[960,560],[1060,700],[1240,720],[1380,600],[1420,420],[1520,330],[1660,330]];
const A3=[[-60,450],[200,450],[300,380],[420,300],[560,300],[660,400],[700,520],[820,620],[980,620],[1100,500],[1180,360],[1300,280],[1460,300],[1540,440],[1660,450]];
const MAPS=[
 {name:'青草谷',theme:'grass',waves:15,desc:'一条路，适合新手',raw:[[[-60,210],[260,210],[360,250],[400,380],[390,560],[450,680],[620,710],[800,690],[880,600],[890,380],[950,250],[1100,220],[1260,240],[1330,330],[1340,560],[1400,660],[1660,670]]]},
 {name:'双河口',theme:'river',waves:20,desc:'两路进攻，中间汇合',raw:[A2,[[-60,780],[240,780],[420,720],[560,590]].concat(A2.slice(4))]},
 {name:'火山要塞',theme:'lava',waves:25,desc:'三路夹击，龙王压阵',raw:[A3,[[620,-60],[610,130]].concat(A3.slice(4)),[[1060,960],[1040,790]].concat(A3.slice(8))]}
];
const mapCache={};
function getMap(i){if(mapCache[i])return mapCache[i];const M=MAPS[i],paths=M.raw.map(mkPath);const slots=genSlots(paths,i);const deco=genDeco(paths,slots,i,M.theme);return mapCache[i]={M,paths,slots,deco}}
function genSlots(paths,seed){const out=[],r=rng(seed*31+7);
 for(let pi=0;pi<paths.length;pi++){const P=paths[pi];for(let d=50;d<P.len-30;d+=60){const a=at(P,d),nx=-a.dy,ny=a.dx;for(const sd of(((d/60)|0)%2?[1,-1]:[-1,1])){const off=82+r()*12,x=a.x+nx*off*sd,y=a.y+ny*off*sd;
  if(x<70||x>W-70||y<115||y>H-55)continue;if(x<270&&y>740)continue;if(x>1300&&y>760)continue;
  let ok=true;for(const Q of paths)if(near(Q,x,y).d<66){ok=false;break}if(!ok)continue;
  for(const s of out)if(hyp(s.x,s.y,x,y)<132){ok=false;break}if(!ok)continue;
  out.push({x:Math.round(x),y:Math.round(y)})}}}
 return out}
function genDeco(paths,slots,seed,theme){const r=rng(seed*97+3),o=[];let tries=0;
 while(o.length<95&&tries++<3000){const x=-380+r()*(W+760),y=-180+r()*(H+360);let ok=true;for(const P of paths)if(near(P,x,y).d<52){ok=false;break}if(!ok)continue;
  for(const s of slots)if(hyp(s.x,s.y,x,y)<58){ok=false;break}if(!ok)continue;for(const d of o)if(hyp(d.x,d.y,x,y)<34){ok=false;break}if(!ok)continue;
  const k=r();o.push({x,y,t:theme=='lava'?(k<.45?'rock':k<.75?'dead':'crack'):(k<.55?'tree':k<.75?'bush':k<.9?'rock':'flower'),s:.7+r()*.6,v:r()})}
 o.sort((a,b)=>a.y-b.y);return o}

// ---------------- 敌人 ----------------
const EN={
 grunt:{n:'哥布林',hp:40,spd:50,arm:0,mr:0,gold:6,dmg:4,life:1,r:11,w:1,gap:.9,tip:'最普通的小怪'},
 wolf:{n:'恶狼',hp:30,spd:88,arm:0,mr:0,gold:6,dmg:3,life:1,r:11,w:1.5,gap:.55,tip:'跑得特别快，用冰塔减速'},
 orc:{n:'盾兵',hp:125,spd:40,arm:.55,mr:0,gold:13,dmg:8,life:1,r:14,w:2.6,gap:1.4,tip:'护甲很厚，弓箭和炮弹打不疼——用法师塔！'},
 bat:{n:'蝙蝠',hp:55,spd:68,arm:0,mr:0,gold:8,dmg:0,life:1,r:11,fly:1,w:1.6,gap:.8,tip:'会飞！炮塔和兵营管不了，用箭塔、法师塔'},
 shaman:{n:'巫医',hp:80,spd:46,arm:0,mr:.6,gold:13,dmg:5,life:1,r:12,heal:1,w:2.2,gap:1.6,tip:'会给周围怪物加血，不怕魔法——用箭塔和炮塔先打它'},
 slime:{n:'史莱姆',hp:150,spd:38,arm:0,mr:.25,gold:9,dmg:6,life:1,r:15,split:1,w:2.8,gap:1.6,tip:'打死会分裂成两个小的，炮塔对付它最好'},
 mini:{n:'小史莱姆',hp:45,spd:58,arm:0,mr:.25,gold:2,dmg:3,life:1,r:9,w:0,gap:.5},
 troll:{n:'巨魔',hp:520,spd:31,arm:.3,mr:.1,gold:38,dmg:22,life:2,r:20,regen:.012,w:7,gap:3.5,tip:'血超多还会回血，集中火力！漏一个扣 2 条命'},
 dragon:{n:'飞龙',hp:330,spd:52,arm:.1,mr:.35,gold:30,dmg:0,life:2,r:18,fly:1,w:6,gap:3,tip:'会飞的大家伙，多造箭塔'},
 boss:{n:'魔王',hp:2200,spd:24,arm:.25,mr:.25,gold:300,dmg:70,life:10,r:30,summon:1,boss:1,w:0,gap:1,tip:'魔王来了！会召唤小兵，扣 10 条命，用火雨砸它！'},
 dking:{n:'龙王',hp:1700,spd:26,arm:.2,mr:.25,gold:500,dmg:0,life:15,r:34,fly:1,boss:1,w:0,gap:1,tip:'龙王从天上来！扣 15 条命，所有能打天上的塔全力开火'}
};
const UNLOCK=[['grunt',1],['wolf',3],['orc',4],['bat',5],['shaman',7],['slime',9],['troll',11],['dragon',14]];

// ---------------- 塔 ----------------
const TW={
 archer:{n:'箭塔',ic:'🏹',air:1,dt:'p',tip:'射得快，能打天上',L:[
  {c:70,d:[5,8],rt:.65,rg:150},{c:110,d:[9,14],rt:.58,rg:165},{c:160,d:[15,22],rt:.5,rg:180},{c:240,d:[24,34],rt:.38,rg:200,sp:'穿甲连射：无视护甲，常常暴击'}]},
 cannon:{n:'炮塔',ic:'💣',air:0,dt:'p',tip:'炸一大片，打不到天上',L:[
  {c:110,d:[10,18],rt:1.7,rg:140,ar:55},{c:150,d:[20,34],rt:1.65,rg:150,ar:60},{c:210,d:[36,58],rt:1.6,rg:160,ar:65},{c:320,d:[40,62],rt:1.5,rg:170,ar:70,sp:'集束炸弹：一次打三发'}]},
 mage:{n:'法师塔',ic:'🔮',air:1,dt:'m',tip:'魔法伤害高，专打盾兵',L:[
  {c:100,d:[12,20],rt:1.4,rg:140},{c:150,d:[24,38],rt:1.35,rg:150},{c:210,d:[42,66],rt:1.3,rg:160},{c:300,d:[58,88],rt:1.2,rg:170,sp:'闪电链：电到旁边 3 个'}]},
 frost:{n:'冰塔',ic:'❄️',air:1,dt:'m',tip:'减速一片敌人',L:[
  {c:90,d:[3,5],rt:1,rg:135,slow:.35,ar:40},{c:130,d:[6,9],rt:.95,rg:145,slow:.45,ar:45},{c:180,d:[10,15],rt:.9,rg:155,slow:.55,ar:50},{c:260,d:[16,22],rt:.85,rg:165,slow:.6,ar:55,sp:'冰封：有机会把敌人冻住'}]},
 barracks:{n:'兵营',ic:'🛡️',air:0,dt:'p',tip:'派 3 个士兵堵路',L:[
  {c:80,hp:70,d:[3,5],arm:0,rg:170},{c:120,hp:110,d:[6,9],arm:.2,rg:175},{c:170,hp:170,d:[10,14],arm:.35,rg:180},{c:260,hp:280,d:[18,26],arm:.5,rg:190,sp:'骑士：又硬又能打'}]}
};
const TK=['archer','cannon','mage','frost','barracks'];
const DIFF=[{n:'简单',hp:.7,spd:1,gold:1.15,dm:.8},{n:'普通',hp:1,spd:1,gold:1,dm:1},{n:'困难',hp:1.25,spd:1.04,gold:.95,dm:1.2},{n:'地狱',hp:1.55,spd:1.1,gold:.9,dm:1.4}];
const PM={1:{hp:.92,sh:1,g0:330},2:{hp:1.55,sh:.8,g0:270},3:{hp:2.05,sh:.68,g0:240}};
const PCOL=['#3b82f6','#ef4444','#22c55e'];
const SK={fire:{n:'火雨',ic:'🔥',cd:45},rein:{n:'援军',ic:'⚔️',cd:20}};
const WAIT=22,LIVES=20;
const hpScale=w=>1+.085*(w-1)+.0035*(w-1)*(w-1);

function waveDef(w,N,mapId,npaths){const r=rng(mapId*1009+w*131+17),groups=[];
 const av=UNLOCK.filter(u=>u[1]<=w).map(u=>u[0]);const fresh=UNLOCK.find(u=>u[1]==w);
 let budget=(8+w*2.6+w*w*.05)*[1,.88,.8][npaths-1];const isBoss=w==N||(w%10==0&&w<N);
 if(isBoss){groups.push({k:(mapId==2&&w==N)?'dking':'boss',n:w==N&&N>=20?1:1,p:0,st:6});budget*=.6}
 const ng=2+(w>6?1:0)+(w>14?1:0);
 for(let g=0;g<ng;g++){let k;if(g==0&&fresh)k=fresh[0];else{const i=Math.floor(Math.pow(r(),.7)*av.length);k=av[av.length-1-i]}
  const n=Math.max(2,Math.round(budget/ng/EN[k].w));groups.push({k,n,p:(g+w)%npaths,st:g*4.5})}
 return groups}
function waveIcons(w,N,mapId,np){const g=waveDef(w,N,mapId,np),m={};for(const x of g)m[x.k]=(m[x.k]||0)+x.n;return m}

// ---------------- 游戏 ----------------
function newGame(o){const mp=getMap(o.map),np=Math.max(1,Math.min(3,o.np||1));
 const G={W,H,map:o.map,M:mp.M,paths:mp.paths,slots:mp.slots.map(s=>({x:s.x,y:s.y,t:null})),endless:!!o.endless,
  nW:o.endless?9999:mp.M.waves,diff:o.diff|0,dm:DIFF[o.diff|0],np,pm:PM[np],en:[],so:[],pr:[],del:[],fx:[],
  pl:[],lives:LIVES,lb:0,wave:0,st:'ready',q:[],waitT:0,time:0,nid:1,hpS:1,seen:{},speed:1,paused:false,stats:{leak:0}};
 for(let i=0;i<np;i++)G.pl.push({i,name:(o.names&&o.names[i])||('玩家'+(i+1)),col:PCOL[i],gold:(G.pm.g0+o.map*60)*(G.dm.gold>1?1.1:1),cd:{fire:0,rein:0},kills:0,spent:0,gift:0});
 return G}
function fx(G,f){G.fx.push(f)}
function tell(G,pi,txt){fx(G,{k:'msg',to:pi,txt})}

function startWave(G){if(G.wave>=G.nW)return;G.wave++;const w=G.wave;G.hpS=hpScale(w)*G.dm.hp*G.pm.hp;
 const groups=waveDef(w,G.endless?9999:G.nW,G.map,G.paths.length);
 if(G.endless&&w>=25){for(const g of groups)g.n=Math.round(g.n*(1+(w-25)*.06))}
 for(const g of groups){const D=EN[g.k];for(let i=0;i<g.n;i++)G.q.push({t:G.time+g.st+i*D.gap,k:g.k,p:g.p%G.paths.length})}
 G.q.sort((a,b)=>a.t-b.t);G.st='spawn';const wb=Math.floor((15+w*3)*G.pm.sh);if(w>1)for(const p of G.pl)p.gold+=wb;fx(G,{k:'wave',w,g:w>1?wb:0});
 for(const g of groups)if(!G.seen[g.k]){G.seen[g.k]=1;if(EN[g.k].tip)fx(G,{k:'new',e:g.k})}}

function spawn(G,k,p,d0){const D=EN[k],P=G.paths[p];const e={id:G.nid++,k,p,d:d0||0,ox:(Math.random()*2-1)*(D.fly?22:11),hp:D.hp*G.hpS,mhp:D.hp*G.hpS,
  spd:D.spd*G.dm.spd*(.95+Math.random()*.1),sT:0,sF:0,frz:0,blk:0,acd:0,hcd:3,scd:6,x:0,y:0,dir:1};
 if(D.boss){e.hp=e.mhp=D.hp*G.dm.hp*G.pm.hp*hpScale(G.wave)/hpScale(10)}
 pos(G,e);G.en.push(e);return e}
function pos(G,e){const a=at(G.paths[e.p],e.d);e.x=a.x-a.dy*e.ox;e.y=a.y+a.dx*e.ox;if(Math.abs(a.dx)>.2)e.dir=a.dx>0?1:-1}
const left=(G,e)=>G.paths[e.p].len-e.d;

function hurt(G,e,dmg,t,by){if(e.dead)return;const D=EN[e.k];const m=t=='p'?1-D.arm:t=='m'?1-D.mr:1;e.hp-=dmg*m;if(e.hp<=0)kill(G,e,by)}
function kill(G,e,by){if(e.dead)return;e.dead=1;const D=EN[e.k];const g=D.gold*1.4*G.dm.gold*G.pm.sh;for(const p of G.pl)p.gold+=g;
 if(by>=0&&G.pl[by])G.pl[by].kills++;fx(G,{k:'die',x:e.x|0,y:e.y|0,e:e.k,g:Math.round(g)});
 if(D.split){for(const s of[-12,12]){const m=spawn(G,'mini',e.p,Math.max(0,e.d+s));m.hp=m.mhp=EN.mini.hp*G.hpS}}}

function stepEnemies(G,dt){const dmS=(1+.05*(G.wave-1))*G.dm.dm;
 for(const e of G.en){if(e.dead)continue;const D=EN[e.k];
  if(D.regen)e.hp=Math.min(e.mhp,e.hp+e.mhp*D.regen*dt);
  if(D.heal){e.hcd-=dt;if(e.hcd<=0){e.hcd=4;let any=0;for(const o of G.en)if(!o.dead&&o!==e&&hyp(o.x,o.y,e.x,e.y)<100&&o.hp<o.mhp){o.hp=Math.min(o.mhp,o.hp+Math.min(o.mhp*.12,35*G.hpS));any=1}if(any)fx(G,{k:'heal',x:e.x|0,y:e.y|0})}}
  if(e.frz>0){e.frz-=dt;continue}
  if(D.summon){e.scd-=dt;if(e.scd<=0){e.scd=8;for(let i=0;i<3;i++)spawn(G,'grunt',e.p,Math.max(0,e.d-25-i*16));fx(G,{k:'summon',x:e.x|0,y:e.y|0})}}
  if(e.sT>0){e.sT-=dt;if(e.sT<=0)e.sF=0}
  if(e.blk){const s=G.so.find(x=>x.id==e.blk);if(!s||s.dead||hyp(s.x,s.y,e.x,e.y)>34)e.blk=0;
   else{e.acd-=dt;if(e.acd<=0){e.acd=1.1;s.hp-=D.dmg*dmS*(1-s.arm);if(s.hp<=0)solDie(G,s)}continue}}
  e.d+=e.spd*(1-e.sF)*dt;pos(G,e);
  if(e.d>=G.paths[e.p].len){e.dead=1;G.lives-=D.life;G.stats.leak+=D.life;fx(G,{k:'leak',x:e.x|0,y:e.y|0,n:D.life,e:e.k,p:e.p})}}
 G.en=G.en.filter(e=>!e.dead)}

// ---- 塔 ----
function tc(s){return{x:s.x,y:s.y-10}}
function findTgt(G,s,T,L,pref){const c=tc(s),rg=L.rg;let best=null,bl=1e9,alt=null,al=1e9;
 for(const e of G.en){if(e.dead||(EN[e.k].fly&&!T.air))continue;if(hyp(c.x,c.y,e.x,e.y)>rg+EN[e.k].r*.5)continue;const l=left(G,e);
  if(pref&&e.sT>.35){if(l<al){al=l;alt=e}continue}if(l<bl){bl=l;best=e}}
 return best||alt}
function effL(t){const L0=TW[t.type].L[t.lvl-1];if(!t.st)return L0;const M=Math.pow(1.2,t.st);const L=Object.assign({},L0,{d:[L0.d[0]*M,L0.d[1]*M],rg:L0.rg+Math.min(60,4*t.st)});if(L0.hp)L.hp=Math.round(L0.hp*M);if(t.type=='frost'){const n=t.st;L.slow=Math.min(.85,L0.slow+.03*n);L.ar=L0.ar+Math.min(45,5*n);L.fz=Math.min(.45,.12+.03*n);L.fzT=Math.min(2.6,1.3+.12*n);L.sT=Math.min(3,1.6+.12*n)}return L}
function starCost(t){return Math.round(TW[t.type].L[3].c*.8*Math.pow(1.35,t.st||0))}
function stepTowers(G,dt){for(let si=0;si<G.slots.length;si++){const s=G.slots[si],t=s.t;if(!t)continue;const T=TW[t.type],L=effL(t);
  if(t.type=='barracks'){barracks(G,si,s,t,L,dt);continue}
  t.cd-=dt;if(t.cd>0)continue;const e=findTgt(G,s,T,L,t.type=='frost');if(!e){t.cd=.1;continue}
  t.cd=L.rt;const c=tc(s);t.ang=Math.atan2(e.y-c.y,e.x-c.x);const base={id:G.nid++,own:t.own,x:c.x,y:c.y-14,tid:e.id,tx:e.x,ty:e.y,lvl:t.lvl};
  if(t.type=='archer'){let d=rr(L.d),dt2='p';if(t.lvl==4){dt2='t';if(Math.random()<.18){d*=2.5;base.crit=1}}G.pr.push(Object.assign(base,{k:'arrow',v:640,dmg:d,dt:dt2}));fx(G,{k:'snd',s:'shoot'})}
  else if(t.type=='mage'){G.pr.push(Object.assign(base,{k:'bolt',v:470,dmg:rr(L.d),dt:'m',chain:t.lvl==4?3:0}));fx(G,{k:'snd',s:'zap'})}
  else if(t.type=='frost'){G.pr.push(Object.assign(base,{k:'ice',v:500,dmg:rr(L.d),dt:'m',ar:L.ar,slow:L.slow,frz:t.lvl==4,fz:L.fz||.12,fzT:L.fzT||1.3,sT:L.sT||1.6}));fx(G,{k:'snd',s:'ice'})}
  else if(t.type=='cannon'){const n=t.lvl==4?3:1;for(let i=0;i<n;i++){const tt=.75+i*.12,a=at(G.paths[e.p],e.d+e.spd*(1-e.sF)*(e.blk||e.frz>0?0:1)*tt);
    let tx=a.x-a.dy*e.ox,ty=a.y+a.dx*e.ox;if(i){tx+=(Math.random()*2-1)*34;ty+=(Math.random()*2-1)*34}
    G.pr.push({id:G.nid++,k:'shell',own:t.own,sx:c.x,sy:c.y-18,x:c.x,y:c.y-18,tx,ty,T:tt,t:0,dmg:rr(L.d),dt:'p',ar:L.ar})}fx(G,{k:'snd',s:'cannon'})}}}

function solDie(G,s){s.dead=1;s.rt=10;const e=G.en.find(x=>x.blk==s.id);if(e)e.blk=0;fx(G,{k:'sdie',x:s.x|0,y:s.y|0})}
function barracks(G,si,s,t,L,dt){if(!t.rally){const r=defRally(G,s);t.rally=r}
 let mine=G.so.filter(x=>x.tw===si);
 while(mine.length<3){const o={id:G.nid++,tw:si,own:t.own,x:s.x,y:s.y,hp:L.hp,mhp:L.hp,d:L.d,arm:L.arm,lvl:t.lvl,cd:0,tgt:0,slot:mine.length};G.so.push(o);mine.push(o)}
 for(const o of mine)if(o.lvl!=t.lvl||(o.st|0)!=(t.st|0)){const f=o.hp/o.mhp;o.lvl=t.lvl;o.st=t.st|0;o.mhp=L.hp;o.hp=o.dead?L.hp:Math.max(f*L.hp,L.hp*.6);o.d=L.d;o.arm=L.arm}}
function defRally(G,s){let b=null;for(const P of G.paths){const n=near(P,s.x,s.y);if(!b||n.d<b.d)b={d:n.d,P,at:n.at}}const a=at(b.P,b.at);return{x:Math.round(a.x),y:Math.round(a.y)}}
const OFF=[[0,-14],[-15,10],[15,10]];
function stepSoldiers(G,dt){for(const o of G.so){
  if(o.tw<0){o.life-=dt;if(o.life<=0){o.gone=1;const e=G.en.find(x=>x.blk==o.id);if(e)e.blk=0;continue}}
  if(o.dead){if(o.tw<0){o.gone=1;continue}o.rt-=dt;if(o.rt<=0){const s=G.slots[o.tw];o.dead=0;o.hp=o.mhp;o.x=s.x;o.y=s.y;o.tgt=0}continue}
  let anc;if(o.tw>=0){const s=G.slots[o.tw];if(!s.t){o.gone=1;continue}anc=s.t.rally}else anc=o.anc;
  const hx=anc.x+OFF[o.slot%3][0],hy=anc.y+OFF[o.slot%3][1];
  let e=o.tgt?G.en.find(x=>x.id==o.tgt):null;
  if(e&&(e.dead||hyp(e.x,e.y,anc.x,anc.y)>95)){if(e.blk==o.id)e.blk=0;e=null;o.tgt=0}
  if(!e){let best=null,bd=1e9,b2=null,d2=1e9;for(const x of G.en){if(x.dead||EN[x.k].fly)continue;const d=hyp(x.x,x.y,anc.x,anc.y);if(d>72)continue;if(!x.blk){if(d<bd){bd=d;best=x}}else if(d<d2){d2=d;b2=x}}
   e=best||b2;o.tgt=e?e.id:0}
  if(e){const gx=e.x-12*e.dir,gy=e.y,d=hyp(o.x,o.y,gx,gy);
   if(d>16){const v=95*dt/d;o.x+=(gx-o.x)*Math.min(1,v);o.y+=(gy-o.y)*Math.min(1,v);o.f=gx>o.x?1:-1}
   else{if(!e.blk)e.blk=o.id;o.f=e.x>o.x?1:-1;o.cd-=dt;if(o.cd<=0){o.cd=1;o.hit=1;hurt(G,e,rr(o.d),'p',o.own)}}}
  else{const d=hyp(o.x,o.y,hx,hy);if(d>3){const v=95*dt/d;o.x+=(hx-o.x)*Math.min(1,v);o.y+=(hy-o.y)*Math.min(1,v);o.f=hx>o.x?1:-1}else if(o.hp<o.mhp)o.hp=Math.min(o.mhp,o.hp+o.mhp*.08*dt)}}
 G.so=G.so.filter(o=>!o.gone)}

function stepProj(G,dt){for(const p of G.pr){if(p.done)continue;
  if(p.k=='shell'){p.t+=dt;const f=Math.min(1,p.t/p.T);p.x=p.sx+(p.tx-p.sx)*f;p.y=p.sy+(p.ty-p.sy)*f;p.z=4*70*f*(1-f);
   if(f>=1){p.done=1;fx(G,{k:'boom',x:p.tx|0,y:p.ty|0,r:p.ar});for(const e of G.en)if(!e.dead&&!EN[e.k].fly&&hyp(e.x,e.y,p.tx,p.ty)<p.ar+EN[e.k].r*.5)hurt(G,e,p.dmg,'p',p.own)}continue}
  const e=G.en.find(x=>x.id==p.tid&&!x.dead);if(e){p.tx=e.x;p.ty=e.y-(EN[e.k].fly?26:6)}
  const d=hyp(p.x,p.y,p.tx,p.ty),s=p.v*dt;p.a=Math.atan2(p.ty-p.y,p.tx-p.x);
  if(d<=s+4){p.done=1;hit(G,p,e)}else{p.x+=(p.tx-p.x)/d*s;p.y+=(p.ty-p.y)/d*s}}
 G.pr=G.pr.filter(p=>!p.done)}
function hit(G,p,e){
 if(p.k=='ice'){fx(G,{k:'frost',x:p.tx|0,y:p.ty|0,r:p.ar});for(const o of G.en){if(o.dead)continue;if(hyp(o.x,o.y,p.tx,p.ty)>p.ar+EN[o.k].r*.5)continue;
   o.sF=Math.max(o.sF,p.slow*(EN[o.k].boss?.6:1));o.sT=Math.max(o.sT,p.sT||1.6);if(p.frz&&!EN[o.k].boss&&Math.random()<(p.fz||.12)){o.frz=p.fzT||1.3;fx(G,{k:'frz',x:o.x|0,y:o.y|0})}hurt(G,o,p.dmg,'m',p.own)}return}
 if(!e)return;
 if(p.k=='arrow'){hurt(G,e,p.dmg,p.dt,p.own);if(p.crit)fx(G,{k:'crit',x:e.x|0,y:e.y|0,n:Math.round(p.dmg)});return}
 if(p.k=='bolt'){hurt(G,e,p.dmg,'m',p.own);fx(G,{k:'zap',x:e.x|0,y:e.y|0});
  if(p.chain){let cur=e,dmg=p.dmg;const hitS=new Set([e.id]),pts=[[e.x|0,e.y|0]];for(let i=0;i<p.chain;i++){let nb=null,nd=135;for(const o of G.en){if(o.dead||hitS.has(o.id))continue;const d=hyp(o.x,o.y,cur.x,cur.y);if(d<nd){nd=d;nb=o}}
    if(!nb)break;dmg*=.75;hitS.add(nb.id);pts.push([nb.x|0,nb.y|0]);hurt(G,nb,dmg,'m',p.own);cur=nb}if(pts.length>1)fx(G,{k:'chain',p:pts})}}}

function stepDelayed(G){for(const d of G.del){if(d.t>G.time)continue;d.done=1;
  if(d.k=='met'){fx(G,{k:'boom',x:d.x|0,y:d.y|0,r:62,big:1});for(const e of G.en)if(!e.dead&&hyp(e.x,e.y,d.x,d.y)<62+EN[e.k].r*.5)hurt(G,e,d.dmg,'t',d.own)}}
 G.del=G.del.filter(d=>!d.done)}

function step(G,dt){if(G.paused||G.st=='win'||G.st=='lose')return;G.time+=dt;
 for(const p of G.pl){p.cd.fire=Math.max(0,p.cd.fire-dt);p.cd.rein=Math.max(0,p.cd.rein-dt)}
 if(G.st=='spawn'){while(G.q.length&&G.q[0].t<=G.time){const s=G.q.shift();spawn(G,s.k,s.p)}
  if(!G.q.length){if(G.wave>=G.nW)G.st='last';else{G.st='wait';G.waitT=WAIT}}}
 else if(G.st=='wait'){G.waitT-=dt;if(G.waitT<=0)startWave(G)}
 stepDelayed(G);stepEnemies(G,dt);stepTowers(G,dt);stepSoldiers(G,dt);stepProj(G,dt);
 if(G.lives<=0){G.lives=0;G.st='lose';fx(G,{k:'end',win:0})}
 else if(G.st=='last'&&!G.en.length&&!G.q.length){G.st='win';fx(G,{k:'end',win:1,stars:G.lives>=18?3:G.lives>=10?2:1})}}

// ---- 玩家指令（房主统一执行，客人发来的也走这里）----
function cmd(G,pi,c){const P=G.pl[pi];if(!P||!c)return;const s=G.slots[c.s];
 if(G.st=='win'||G.st=='lose')return;
 switch(c.t){
 case 'build':{if(!s||s.t||!TW[c.k])return;const cost=TW[c.k].L[0].c;if(P.gold<cost)return tell(G,pi,'金币不够');P.gold-=cost;P.spent+=cost;
  s.t={type:c.k,lvl:1,own:pi,spent:cost,cd:.3,ang:0,bt:G.time};fx(G,{k:'build',x:s.x,y:s.y,pi});break}
 case 'up':{if(!s||!s.t||s.t.lvl>=4)return;const cost=TW[s.t.type].L[s.t.lvl].c;if(P.gold<cost)return tell(G,pi,'金币不够');P.gold-=cost;P.spent+=cost;s.t.spent+=cost;s.t.lvl++;
  if(s.t.own!==pi)fx(G,{k:'msg',to:s.t.own,txt:P.name+' 帮你升级了'+TW[s.t.type].n});s.t.bt=G.time;fx(G,{k:'up',x:s.x,y:s.y,pi,l:s.t.lvl});break}
 case 'star':{if(!s||!s.t||s.t.lvl<4)return;const cost=starCost(s.t);if(P.gold<cost)return tell(G,pi,'金币不够（强化要 '+cost+'）');P.gold-=cost;P.spent+=cost;s.t.spent+=cost;s.t.st=(s.t.st||0)+1;
  if(s.t.own!==pi)fx(G,{k:'msg',to:s.t.own,txt:P.name+' 帮你强化了'+TW[s.t.type].n});fx(G,{k:'star',x:s.x,y:s.y,pi,n:s.t.st});break}
 case 'life':{const cost=lifeCost(G);if(G.lives>=40)return tell(G,pi,'命已经 40 条，满了');if(P.gold<cost)return tell(G,pi,'金币不够（买命要 '+cost+'）');P.gold-=cost;P.spent+=cost;G.lives++;G.lb++;fx(G,{k:'life',pi});break}
 case 'sell':{if(!s||!s.t)return;if(s.t.own!==pi&&G.pl[s.t.own])return tell(G,pi,'这是 '+G.pl[s.t.own].name+' 的塔，只能他自己卖');
  const back=Math.round(s.t.spent*(G.time-s.t.bt<8?1:.6));P.gold+=back;if(s.t.type=='barracks')for(const o of G.so)if(o.tw===c.s){o.gone=1;const e=G.en.find(x=>x.blk==o.id);if(e)e.blk=0}
  G.so=G.so.filter(o=>!o.gone);s.t=null;fx(G,{k:'sell',x:s.x,y:s.y,g:back});break}
 case 'rally':{if(!s||!s.t||s.t.type!='barracks')return;const L=TW.barracks.L[s.t.lvl-1];if(hyp(c.x,c.y,s.x,s.y)>L.rg+10)return tell(G,pi,'太远了，集合点要在兵营的圈里');
  let b=null;for(const Pp of G.paths){const n=near(Pp,c.x,c.y);if(!b||n.d<b.d)b={d:n.d,P:Pp,at:n.at}}if(b.d>60)return tell(G,pi,'集合点要放在路上');
  const a=at(b.P,b.at);s.t.rally={x:Math.round(a.x),y:Math.round(a.y)};for(const o of G.so)if(o.tw===c.s){o.tgt=0;const e=G.en.find(x=>x.blk==o.id);if(e)e.blk=0}fx(G,{k:'rally',x:s.t.rally.x,y:s.t.rally.y,pi});break}
 case 'fire':{if(P.cd.fire>0||G.st=='ready')return;P.cd.fire=SK.fire.cd;const dmg=(28+9*G.wave)*Math.sqrt(G.pm.hp)*(.8+.2*G.dm.hp);
  for(let i=0;i<5;i++){const a=Math.random()*6.283,r=i?20+Math.random()*55:0;const x=c.x+Math.cos(a)*r,y=c.y+Math.sin(a)*r;G.del.push({t:G.time+.55+i*.2,k:'met',x,y,dmg,own:pi});fx(G,{k:'metf',x:x|0,y:y|0,d:.55+i*.2})}
  fx(G,{k:'snd',s:'fire'});break}
 case 'rein':{if(P.cd.rein>0||G.st=='ready')return;let b=null;for(const Pp of G.paths){const n=near(Pp,c.x,c.y);if(!b||n.d<b.d)b={d:n.d,P:Pp,at:n.at}}
  if(b.d>90)return tell(G,pi,'援军要放在路边');const a=at(b.P,b.at);P.cd.rein=SK.rein.cd;const w=G.wave,hp=(80+14*w)*Math.sqrt(G.dm.hp);
  for(let i=0;i<2;i++)G.so.push({id:G.nid++,tw:-1,own:pi,anc:{x:a.x,y:a.y},x:a.x+(i?14:-14),y:a.y-30,hp,mhp:hp,d:[5+w,9+w*1.5],arm:.3,lvl:5,cd:0,tgt:0,slot:i+1,life:18});
  fx(G,{k:'rein',x:a.x|0,y:a.y|0,pi});break}
 case 'wave':{if(G.st=='ready'){startWave(G);break}if(G.st=='wait'){const b=Math.floor(G.waitT*1.3*G.pm.sh);for(const p of G.pl)p.gold+=b;fx(G,{k:'early',g:b,pi});startWave(G)}break}
 case 'gift':{const to=G.pl[c.to];const n=Math.min(Math.floor(P.gold),c.n|0||50);if(!to||to===P||n<=0)return;P.gold-=n;to.gold+=n;P.gift+=n;fx(G,{k:'gift',from:pi,to:c.to,n});break}
 case 'ping':fx(G,{k:'ping',x:c.x|0,y:c.y|0,pi});break;
 case 'chat':fx(G,{k:'chat',pi,e:String(c.e||'').slice(0,12)});break;
 }}

// ---- 发给客人的画面快照 ----
const ROUND=v=>Math.round(v);
function lifeCost(G){return 200+60*G.lb}
function snap(G){return{
 t:+G.time.toFixed(2),w:G.wave,nW:G.nW,st:G.st,wt:Math.ceil(G.waitT),lv:G.lives,lc:lifeCost(G),ps:G.paused?1:0,sp:G.speed,
 g:G.pl.map(p=>[Math.floor(p.gold),Math.ceil(p.cd.fire),Math.ceil(p.cd.rein),p.kills]),
 e:G.en.map(e=>[e.id,e.k,ROUND(e.x),ROUND(e.y),Math.max(1,ROUND(e.hp/e.mhp*100)),(e.sT>0?1:0)|(e.frz>0?2:0)|(e.blk?4:0),e.dir]),
 s:G.so.map(o=>[o.id,ROUND(o.x),ROUND(o.y),o.dead?0:Math.max(1,ROUND(o.hp/o.mhp*100)),o.lvl,o.own,o.f||1,o.tgt&&!o.dead?1:0]),
 tw:G.slots.map(s=>s.t?[TK.indexOf(s.t.type),s.t.lvl,s.t.own,ROUND((s.t.ang||0)*10),s.t.rally?s.t.rally.x:0,s.t.rally?s.t.rally.y:0,s.t.spent,ROUND((G.time-s.t.bt)*10),s.t.st||0,s.t.lvl>=4?starCost(s.t):0]:0),
 p:G.pr.map(p=>[p.id,p.k,ROUND(p.x),ROUND(p.y-(p.z||0)),ROUND((p.a||0)*10)])}}

const api={effL,starCost,W,H,MAPS,EN,TW,TK,SK,DIFF,PCOL,LIVES,WAIT,getMap,newGame,step,cmd,snap,startWave,waveDef,waveIcons,at,near,hpScale};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else R.TD=api;
})(this);
