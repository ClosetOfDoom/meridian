/* GODLIKE/COMBAT: wspólne wejście obrażeń zadawanych przez gracza (F.damage).
   Broń podaje siłę w PUNKTACH, a moduł przelicza je na HP celu przez wytrzymałość klasy (TOUGH = ile punktów wytrzymuje pełny kadłub).
   HP w motion/ships.js, habitat, aerie, solid i bestii zostają bez zmian: walka statek–statek (FS.hit) i kampania floty liczą jak dotąd.
   Moce specjalne i naładowane (dawne wywołania hitShip/hitBeast/sky.harm/life.hit w HP, hp:true) omijają pancerz i tarczę: dalej miażdżą słabszych.

   F.damage.apply(cel,{amount,type,source,dir,point,id, dps,dt, hp})  -> wynik (wspólny obiekt, ważny do następnego wywołania) albo null
     type   blade | bolt | arrow | spirit | beam | wave | blast | light | style   (odporności typu: RESIST w motion/ships.js)
     id     numer ataku z newId(): ten sam atak trafia dany cel najwyżej raz (fala, wielka osobliwość, salwa)
     dps+dt obrażenia ciągłe podane wprost (amount = dps*dt), bez efektu trafienia przy każdej klatce
     hp     amount jest już w HP celu
   Tarcza (okręt-matka) wraca po REGEN s bez trafień, pancerz (frachtowiec) nie. Słaby punkt: rufa statku i głowa bestii dla pocisków. */
export const TOUGH={fighter:9,cutter:9,wreck:9,transport:16.6,miner:16.6,freighter:20,mother:33.8,beast:18,manta:6,raid:9,hostile:6,passive:3,solid:29.8};
export const ARMOR={freighter:9.8},SHIELD={mother:14};
export const POWER={blade:2,heavy:3,bolt:1.2,arrow:2,arrowK:8,spirit:3,boss:24};
// mnożnik słabego punktu wg pocisku: trzy strzały w dysze (3 × 2,8) nie mogą zabić myśliwca (9), minimum to cztery
const REGEN=8,WEAK={bolt:1.5,arrow:1.4},IDS=8,DISTANT={bolt:1,arrow:1},SHOT={bolt:1,arrow:1,beam:1};
const VIA={blade:'blade',style:'blade',wave:'blade',bolt:'beam',beam:'beam',arrow:'arrow',spirit:'arrow',blast:'blast'};
export function damageSystem(G,F,X){
 const {S}=G,recs=new WeakMap(),V=()=>new G.THREE.Vector3(),fw=V(),v1=V(),v2=V(),v3=V();let seq=1;
 const res={o:null,kind:'',ok:false,dealt:0,armor:0,shield:0,crit:false,resist:0,killed:false,type:''};
 const kindOf=o=>o.parts&&o.m?'solid':o.wings?'manta':o.g&&o.L?'beast':o.home&&o.id!==undefined&&o.m===undefined?'mob':'ship';
 const mobClass=o=>o.raid?'raid':o.hostile?'hostile':'passive';
 const maxOf=(k,o)=>k==='ship'?X.FS.maxHp(X.FS.ensure(o)):k==='mob'?(o.raid?4:3):k==='manta'?4:o.max;
 const toughOf=(k,o)=>k==='ship'?TOUGH[o.type]||TOUGH.transport:k==='beast'?(o.boss||o.encounter?o.max:TOUGH.beast):k==='mob'?TOUGH[mobClass(o)]:k==='manta'?TOUGH.manta:TOUGH.solid;
 const hpOf=(k,o)=>o.hp===undefined?maxOf(k,o):Math.max(0,o.hp);
 // HP celu na jeden punkt siły
 const scale=(k,o)=>maxOf(k,o)/toughOf(k,o);
 function rec(k,o){let r=recs.get(o);
  if(!r){r={arMax:k==='ship'?ARMOR[o.type]||0:0,shMax:k==='ship'?SHIELD[o.type]||0:0,ar:0,sh:0,t:-1e9,last:-1e9,ids:new Float64Array(IDS),n:0};r.ar=r.arMax;r.sh=r.shMax;recs.set(o,r)}
  // odrodzony albo naprawiony cel (gra zeruje hp) wraca z pełnym pancerzem
  if(o.hp===undefined&&r.t>-1e8){r.ar=r.arMax;r.sh=r.shMax;r.t=-1e9}
  if(r.sh<r.shMax&&S.t-r.t>REGEN){r.sh=Math.min(r.shMax,r.sh+(S.t-Math.max(r.last,r.t+REGEN))*r.shMax/6)}r.last=S.t;
  return r}
 const newId=()=>seq++;
 function seen(r,id){for(let i=0;i<IDS;i++)if(r.ids[i]===id)return true;r.ids[r.n++%IDS]=id;return false}
 const alive=(k,o)=>k==='ship'?X.FS.available(o):k==='beast'?X.beastOK(o):k==='solid'?!o.dead&&o.m.visible:k==='manta'?o.hostile&&o.hp>0:!o.person&&o.hp>0;
 // słaby punkt: tylko dla celnego pocisku; statek od rufy (dysze), bestia w głowę
 function weakAt(k,o,p){
  if(k==='ship'){if(o.type==='wreck')return false;fw.set(0,0,1).applyQuaternion(o.m.quaternion);v1.subVectors(p,o.m.position);const l=v1.length();return l>1e-3&&v1.dot(fw)/l<-.78}
  if(k==='beast'&&!o.encounter&&o.fwdv){v1.copy(o.fwdv).multiplyScalar(o.L*.32).add(o.pos);return v1.distanceTo(p)<o.L*.2}
  return false}
 function apply(o,{amount=0,type='blade',source='player',dir=null,point=null,id=0,dps=0,dt=0,hp=false,part=null}={}){
  if(!o)return null;const k=kindOf(o);if(!alive(k,o))return null;
  const r=rec(k,o);if(id&&seen(r,id))return null;
  const cont=dps>0,f=scale(k,o);if(cont)amount=dps*dt;if(!(amount>0))return null;
  let pts=hp?amount/f:amount+1e-12; /* zaokrąglenia nie zostawiają celu z 1e-16 HP */
  res.o=o;res.kind=k;res.ok=true;res.dealt=res.armor=res.shield=res.resist=0;res.crit=res.killed=false;res.type='hit';
  if(o.invuln){res.type='immune';if(!cont)F.combat?.hit(k==='mob'||k==='manta'?'mob':k,o,pts,0,point||posOf(k,o),VIA[type]||type,{type:'immune'});return res}
  if(!hp&&point&&DISTANT[type]&&weakAt(k,o,point)){pts*=WEAK[type];res.crit=true;res.type='weak'}
  r.t=S.t;
  // iskry, błysk i liczba pokazują się na kadłubie albo ciele, nie na kuli trafień; obrażenia i słaby punkt policzone z prawdziwego punktu
  let at=point;if(point&&SHOT[type]&&F.combat?.surface&&(k==='ship'||k==='beast'&&!o.encounter))at=F.combat.surface(k,o,point,dir&&dir.lengthSq()>0?dir:v2.subVectors(point,G.H.pos),v3);
  if(k==='ship'){
   if(!hp&&r.sh>0){res.shield=Math.min(r.sh,pts);r.sh-=res.shield;pts-=res.shield;res.type='shield'}
   if(!hp&&pts>0&&r.ar>0){res.armor=Math.min(r.ar,pts);r.ar-=res.armor;pts-=res.armor;res.type=r.ar>0?'armor':'break'}
   const h0=hpOf(k,o),raw=pts*f;if(X.FS.hit(o,raw,at,type,source)===false)return null;
   res.killed=!(o.hp>0)||o.dying>0||o.dead>0;const got=res.killed?Math.min(h0,raw):h0-o.hp;res.dealt=got/f;
   if(pts>0&&!res.killed&&got<raw*.999)res.resist=1-got/raw;
   if(source==='player'&&!cont)F.combat?.hit('ship',o,pts,res.dealt+res.armor+res.shield,at||o.m.position,VIA[type]||type,{type:res.killed?'hit':res.type==='hit'&&res.resist?'resist':res.type,pct:res.resist,killed:res.killed});
  }else if(k==='beast'){
   let raw=pts*f;if(o.boss&&!o.encounter)raw=Math.min(raw,POWER.boss);const h0=o.hp;
   if(cont){o.hp-=raw;if(o.hp<=0)X.beastDie(o)}else X.beastRaw(o,raw,at||o.pos,res.crit,f,VIA[type]||type);
   res.dealt=Math.max(0,h0-Math.max(0,o.hp))/f;res.killed=o.hp<=0||o.state==='dead'
  }else if(k==='solid'){const h0=o.hp;F.solids.hit(o,pts*f,point||o.parts[0].c);res.dealt=Math.min(h0,pts*f)/f;res.killed=o.hp<=0}
  else if(k==='manta'){const h0=o.hp;F.life.zone.sky.harm(o,pts*f,dir);res.dealt=Math.min(h0,pts*f)/f;res.killed=o.hp<=0}
  else{const h0=o.hp;F.life.zone.strike(o,pts*f,dir);res.dealt=Math.min(h0,pts*f)/f;res.killed=o.hp<=0}
  if(res.killed)r.ids.fill(0);
  return res}
 const posOf=(k,o)=>k==='ship'?o.m.position:k==='beast'?o.pos:k==='solid'?o.parts[0].c:o.world;
 // stan do paska życia i testów: w punktach siły
 const view={hp:0,hpMax:0,armor:0,armorMax:0,shield:0,shieldMax:0};
 function state(o){const k=kindOf(o),r=rec(k,o),f=scale(k,o);view.hp=hpOf(k,o)/f;view.hpMax=toughOf(k,o);view.armor=r.ar;view.armorMax=r.arMax;view.shield=r.sh;view.shieldMax=r.shMax;return view}
 const left=o=>{const s=state(o);return s.hp+s.armor+s.shield};
 return {apply,newId,state,left,kindOf,posOf,alive:o=>alive(kindOf(o),o),scale:(k,o)=>scale(k,o),reset:o=>recs.delete(o),TOUGH,ARMOR,SHIELD,POWER}}
