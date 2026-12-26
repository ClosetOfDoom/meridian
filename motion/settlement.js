/* ZIELONA2 – ŻYWE OSADY: stany osad Pogranicza i zachowanie mieszkańców (planety z b.sites: NEMEA, SARGA, VELIN).

   1. nextState / settlements(G,F) – czysta maszyna stanów każdej z 18 osad (F.osady):
      SPOKÓJ → ALARM (Dominium wyznaczyło osadę, drapieżnik na placu, silny atak w pobliżu) → ATAK (najazd trwa)
      → EWAKUACJA (45 s przed zajęciem albo przerwana linia) → ZNISZCZONA (zajęta) → OPUSZCZONA (po 420 s bez odsieczy)
      → ODBUDOWA (po odbiciu albo gdy zostały szkody) → SPOKÓJ.
      Źródłem prawdy o zajęciu i sojuszu zostaje motion/dominion.js: ten moduł niczego tam nie zmienia (nagrody, czasy i siła najazdu bez zmian).
      Osada, w której stoi bohater, liczona co 0,25 s; pozostałe co 2 s jednym krokiem (te same reguły, bez mieszkańców na scenie).
      Zapis: opcjonalne pole o.osady {v:1,s:{'NEMEA/0':[stan,czas,szkody,ludność]}} w zapisie v4; brak pola (stary zapis) = stan
      wyprowadzony z Dominium (zajęta → ZNISZCZONA, reszta → SPOKÓJ).
   2. village(ctx) – plan dnia mieszkańców w strefie (habitat.js): praca, noszenie towaru, posiłek i rozmowy na placu, wieczór przy
      ognisku, noc w domach, straż z pochodnią, panika, ewakuacja, powrót, naprawa domów, reakcja na reputację gracza
      (F.memory.reputation ludu planety), oraz wygląd osady (zgliszcza, dym, rusztowania, okna, chwasty). */
import * as T from 'three';
import {model,tau} from './grove.js';
import {factionOfPlanet} from './memory.js';
export const STATES=['SPOKÓJ','ALARM','ATAK','EWAKUACJA','ZNISZCZONA','ODBUDOWA','OPUSZCZONA'];
export const [CALM,ALARM,ATTACK,EVAC,RUINED,REBUILD,ABANDONED]=STATES.keys();
export const POP=10,EVAC_LEFT=45,ABANDON_AFTER=420,REPAIR_TIME=240,HOLD=12;
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
/* r: {st,t,dmg,pop}; i: {occupied, target, left, raid, breach, threat}; dt w sekundach (dowolny krok). Zwraca r (zmienione w miejscu). */
export function nextState(r,i,dt){
 const go=s=>{if(r.st!==s){r.st=s;r.t=0}};
 r.t+=dt;
 // szkody: przerwana linia obrony niszczy domy, zajęcie zostawia zgliszcza
 if(i.raid&&i.breach>0)r.dmg=Math.max(r.dmg,Math.min(.45,i.breach*.045));
 if(i.occupied){
  if(i.raid)go(ATTACK);
  else if(r.st===ABANDONED||(r.st===RUINED&&r.t>=ABANDON_AFTER))go(ABANDONED);
  else if(r.st===EVAC&&r.t<18&&r.pop>0){/* ostatni mieszkańcy jeszcze wychodzą */}
  else if(r.st===RUINED||r.pop<=0)go(RUINED);
  else go(EVAC);
  if(r.st===RUINED||r.st===ABANDONED){r.dmg=Math.max(r.dmg,.7);r.pop=0}
 }else if(i.raid)go(i.breach>=5?EVAC:ATTACK);
 else if(i.target&&i.left<=EVAC_LEFT)go(EVAC);
 else if(i.target||i.threat)go(ALARM);
 else switch(r.st){
  case RUINED:case ABANDONED:go(REBUILD);break;
  case ALARM:case ATTACK:case EVAC:if(r.t>=HOLD||r.st===ATTACK)go(r.dmg>.02||r.pop<POP*.5?REBUILD:CALM);break;
  case REBUILD:
   // naprawiają ci, którzy już wrócili
   r.dmg=Math.max(0,r.dmg-dt/REPAIR_TIME*clamp(r.pop/POP,.1,1));
   if(r.dmg<=0&&r.pop>=POP)go(CALM);
 }
 if(r.st===EVAC)r.pop=Math.max(0,r.pop-dt*.8);
 else if(r.st!==RUINED&&r.st!==ABANDONED&&!i.raid)r.pop=Math.min(POP,r.pop+dt/9);
 return r
}
export const fresh=()=>({st:CALM,t:0,dmg:0,pop:POP});
export function settlements(G,F){
 const rows=F.life.worlds.flatMap(b=>b.sites.map(s=>({b,s,key:b.n+'/'+s.id,r:fresh()}))),bySite=new Map(rows.map(q=>[q.s,q]));
 const threats=new Map(),stats={near:0,far:0,changes:0};let nearT=0,farT=0,at=0,seen=0;const inp={};
 const gone=q=>q.b.absT>0||q.b.cutT>0;
 function input(q){
  const D=F.dominion,z=F.life.zone,here=z?.site===q.s;
  inp.occupied=!!q.s.occupied;inp.raid=D.fighting===q.s;inp.breach=inp.raid&&here?z.breach||0:0;
  inp.target=!inp.raid&&D.target===q.s;inp.left=inp.target?D.left:Infinity;inp.threat=(threats.get(q.s)||0)>0;return inp
 }
 function step(q,dt){const s=q.r.st;nextState(q.r,input(q),dt);if(q.r.st!==s){stats.changes++;if(!at&&(q.r.st===RUINED||q.r.st===REBUILD||s===REBUILD))F.save?.()}}
 function update(dt){
  if(!F.loaded||window.__PAUSE)return;
  for(const [s,t] of threats)if(t-dt<=0)threats.delete(s);else threats.set(s,t-dt);
  const cur=F.life.zone?.site;nearT+=dt;farT+=dt;
  if(nearT>=.25){const q=bySite.get(cur);if(q&&!gone(q)){step(q,nearT);stats.near++}nearT=0}
  // dalekie osady: po jednej na klatkę, każda co ok. 2 s całym zaległym krokiem
  if(farT>=2){at=rows.length;seen=farT;farT=0}
  if(at>0){const q=rows[--at];if(q.s!==cur&&!gone(q)){const s=at;at=0;step(q,seen);at=s;stats.far++}}
 }
 const api={rows,update,stats,of:s=>bySite.get(s)?.r||null,state:s=>STATES[bySite.get(s)?.r.st??0],
  // silny atak albo drapieżnik na placu: alarm przez t sekund
  threat(s,t=HOLD){if(s)threats.set(s,Math.max(t,threats.get(s)||0))},
  save:()=>({v:1,s:Object.fromEntries(rows.filter(q=>q.r.st||q.r.dmg>0||q.r.pop<POP).map(q=>[q.key,[q.r.st,Math.round(q.r.t),+q.r.dmg.toFixed(3),+q.r.pop.toFixed(1)]]))}),
  load(o){threats.clear();
   for(const q of rows){Object.assign(q.r,fresh());const a=o?.v===1&&o.s?.[q.key];
    if(Array.isArray(a)&&Number.isInteger(a[0])&&a[0]>=0&&a[0]<STATES.length)Object.assign(q.r,{st:a[0],t:clamp(+a[1]||0,0,1e6),dmg:clamp(+a[2]||0,0,1),pop:clamp(Number.isFinite(a[3])?a[3]:POP,0,POP)});
    // Dominium jest źródłem prawdy: zapis bez pola (starszy) albo niezgodny dostaje stan wynikający z zajęcia
    if(q.s.occupied&&q.r.st!==ABANDONED&&q.r.st!==RUINED)Object.assign(q.r,{st:RUINED,t:0,dmg:.7,pop:0})}}};
 return api
}
/* nastawienie ludu do gracza (progi jak w motion/consequences.js gratitude) */
export function moodOf(F,b){const f=factionOfPlanet(b.n),r=f&&F.memory?F.memory.reputation(f):0;return r<=-40?-2:r<-10?-1:r>=10?1:0}
/* ——— modele: ładunki, zgliszcza, rusztowanie, ognisko, dym ——— */
export const SCAP={crate:16,sack:24,plank:40,wreck:12,scaffold:12,campfire:1,stool:8,smoke:72,torch:8,blaze:24,chimney:12};
export function stage(bank,b){
 const wood=0x7a4a2c,pale=0xc79a62,char=0x231c1a,stone=b.eco===2?0xb87a52:0x7d7a70,wall=[0,0xb59a72,0xa8714d,0x9a968c][b.eco]||0xb59a72;
 bank.crate=model(p=>{p('box',pale,0,.62,0,.8,.62,.62);for(const s of [-1,1]){p('box',wood,s*.7,.62,0,.12,.68,.68);p('box',wood,0,.62,s*.6,.82,.1,.08)}p('box',0x5b8f3a,0,1.28,0,.6,.1,.44);for(let i=0;i<4;i++)p('bud',i%2?0xe07a3a:0xe8c04a,-.4+i*.27,1.42,(i%2-.5)*.3,.2,.18,.2)});
 bank.sack=model(p=>{p('bud',0xcdb084,0,.72,0,.72,.8,.6);p('.5,1,1,7',0xb99a6c,0,1.5,0,.3,.36,.3);p('1,1,1,7',wood,0,1.36,0,.27,.1,.27)});
 bank.plank=model(p=>{for(let i=0;i<3;i++)p('box',i%2?pale:0xb98a55,0,.16+i*.24,(i-1)*.12,2.7,.1,.34)});
 // zgliszcza chaty: podmurówka, nadpalone słupy, połamane krokwie, gruz (promień jak chata ~11,8)
 bank.wreck=model(p=>{
  for(let i=0;i<14;i++){const a=i*tau/14,h=[2.6,1.4,3.8,.9,2.1,5.2,1.2,3,.8,4.4,1.7,2.4,1,3.4][i],x=9.6*Math.sin(a),z=9.6*Math.cos(a);if(i!==0)p('box',i%3?wall:0x5a4a3e,x,h/2,z,2.1,h/2,.55,0,a,.03*(i%3-1));p('box',char,x,h+.12,z,2.06,.2,.6,0,a)}
  for(const [x,z,h,l] of [[-7,-6,11,.08],[7,-6.5,8.6,-.12],[-7.4,6,6.2,.16],[7,6.4,12.4,-.05]])p('.8,1,1,6',char,x,h/2,z,.62,h,.62,l,0,l*1.4);
  // szkielet dachu: krokwie schodzące się przy złamanym słupie
  p('.8,1,1,6',char,0,7.4,0,.7,14.8,.7,.05,0,.04);for(let i=0;i<9;i++){if(i===2||i===6)continue;const a=i*tau/9+.2,L=[1,.72,1,.9,.5,1,1,.82,.64][i];p('box',i%2?char:0x35261f,4.7*Math.sin(a)+(1-L)*2.6*Math.sin(a),10.7-(1-L)*2.8,4.7*Math.cos(a)+(1-L)*2.6*Math.cos(a),.3,.3,6.1*L,.62,a)}
  for(let i=0;i<7;i++)p('box',i%2?char:0x3b2a22,-5+i*1.7,1.2+i%3*.9,(i%4-1.5)*2.6,.34,.34,6.4,.22+.12*(i%3),i*.7,.1);
  p('box',0x3a2f2c,2.4,1.7,-3.2,5.4,.3,3.8,.42,.5,.2);
  for(let i=0;i<22;i++){const a=i*2.4,d=2+1.75*Math.sqrt(i);p('rock',i%4?stone:0x3a3230,d*Math.sin(a),.3,d*Math.cos(a),.9+i%3*.3,.55,.8,i,i*2,i)}});
 bank.scaffold=model(p=>{for(let i=0;i<8;i++){const a=(i+.5)*tau/8,x=12.4*Math.sin(a),z=12.4*Math.cos(a);if(i===0||i===7)continue;p('1,1,1,5',wood,x,6.2,z,.2,12.4,.2);const c=(i+1)*tau/8;if(i<6)for(const y of [4,8.4]){p('box',pale,12*Math.sin(c),y,12*Math.cos(c),4.7,.14,.75,0,c);p('box',wood,12.4*Math.sin(c),y+1.7,12.4*Math.cos(c),4.7,.09,.09,0,c)}}
  p('box',wood,12.2*Math.sin(2.6),4.2,12.2*Math.cos(2.6)-.9,.14,4.6,.14,.2,.3);p('box',wood,12.2*Math.sin(2.6)+1.2,4.2,12.2*Math.cos(2.6)-.9,.14,4.6,.14,.2,.3)});
 bank.campfire=model(p=>{for(let i=0;i<9;i++){const a=i*tau/9;p('rock',0x6d675e,1.9*Math.sin(a),.2,1.9*Math.cos(a),.5,.4,.5,i,i,i)}for(let i=0;i<5;i++){const a=i*tau/5;p('.7,1,1,6',i%2?0x4a2f20:0x2b1d17,.55*Math.sin(a),.75,.55*Math.cos(a),.24,2.1,.24,.75,a)}});
 bank.stool=model(p=>{p('.95,1,1,9',0x6b4a2e,0,.72,0,.72,3.4,.72,0,0,Math.PI/2);for(const s of [-1,1])p('.9,.9,1,9',pale,s*1.72,.72,0,.62,.06,.62,0,0,Math.PI/2)});
 bank.smoke=model(p=>{p('rock',0x4d4a48,0,0,0,1,.86,1);p('rock',0x5b5755,.55,.3,.2,.7,.62,.7,1,2)});
 bank.torch=model(p=>{p('.7,1,1,5',wood,0,0,0,.11,2.4,.11)});
 bank.blaze=model(p=>{for(let i=0;i<5;i++){const a=i*tau/5;p('0,1,1,5',i%2?0xff8a2a:0xffc24a,.34*Math.sin(a),.62+.2*(i%2),.34*Math.cos(a),.34,1.5+.5*(i%3),.3,.12*Math.cos(a),0,-.12*Math.sin(a))}p('0,1,1,5',0xfff0a0,0,.62,0,.26,1.4,.26)});
 bank.chimney??=model(p=>p('box',0x7a7466,0,0,0,.01,.01,.01))
}
/* ——— mieszkańcy ——— */
const ROLE=['','patrol','porter','trade','work','porter','trade','work','patrol','water','porter'];
// noc: sen; świt: wyjście na plac; praca; posiłek; praca; wieczór przy ognisku
export const phaseOf=h=>h<5.6||h>=21.6?'noc':h<7.4?'świt':h<12?'praca':h<13.2?'posiłek':h<18.2?'praca':'wieczór';
const FIRE=[20,-17];
export function village({G,F,b,add,groups,height,frame,toLocal}){
 const fireAt=[0,0,0];let lit=false;const own=['house','villa1','villa2','roof0','roof1','roof2','lights','chimney','wreck','scaffold','shadow0'].filter(k=>groups[k]);
 let site=null,homes=[],key='',chimneys=null,allChim=[],mood=0,moodT=0,phase='praca',st=CALM,rec=null,fallen=0;const fear={t:0,x:0,z:0},puffs=[];
 const wrecked=j=>rec&&((j*7+3)%10+.5)/10<rec.dmg;           // które chaty są zniszczone przy danych szkodach (stała kolejność)
 const door=h=>[h.x-Math.sin(h.a)*15.6*h.sc,h.z-Math.cos(h.a)*15.6*h.sc];
 function lay(force){
  const lit=st===ABANDONED||st===RUINED?0:st===EVAC?1:2,k=homes.map((h,j)=>+wrecked(j)).join('')+st+lit;if(k===key&&!force)return;key=k;
  for(const n of own)groups[n].count=0;fallen=0;
  if(chimneys)chimneys.length=0;
  for(const [j,h] of homes.entries()){
   const y=height(h.x,h.z)-.35,yaw=h.a+Math.PI;
   if(wrecked(j)){fallen++;add('wreck',h.x,y+.1,h.z,h.sc,yaw+j);if(st===REBUILD)add('scaffold',h.x,y,h.z,h.sc,yaw);continue}
   add('roof'+h.k,h.x,y,h.z,h.sc,yaw);add(h.k?'villa'+h.k:'house',h.x,y,h.z,h.sc,yaw);if(lit)add('lights',h.x,y,h.z,h.sc,yaw);
   if(h.chim)add('chimney',...h.chim);if(chimneys&&lit&&allChim[j])chimneys.push(allChim[j])
  }
  for(const n of own)groups[n].instanceMatrix.needsUpdate=true
 }
 function settle(s,hs,ch){site=s;homes=hs;rec=s?F.osady?.of(s):null;st=rec?.st??CALM;key='';moodT=0;puffs.length=0;fear.t=0;
  if(hs.length>3){const x=hs[2].x/Math.hypot(hs[2].x,hs[2].z)+hs[3].x/Math.hypot(hs[3].x,hs[3].z),z=hs[2].z/Math.hypot(hs[2].x,hs[2].z)+hs[3].z/Math.hypot(hs[3].x,hs[3].z),l=Math.hypot(x,z);gap=[x/l,z/l]}
  chimneys=ch||null;allChim=homes.map(h=>h.top||null);if(s)lay(true)}
 // silny atak: strach w promieniu r (j.), mieszkańcy i stada uciekają od punktu
 function scare(p,r,people,strong){
  if(!people)return;const q=toLocal(p);let hit=false;
  for(const o of people)if((o.person||o.hp>0)&&!o.raid&&(!o.hostile||strong)&&Math.hypot(o.x-q.x,o.z-q.z)<r){o.fear=4.5+(o.phase%1.7);o.fx=q.x;o.fz=q.z;hit=hit||o.person}
  if(site&&hit)F.osady?.threat(site)
 }
 function tick(dt,hour,people,local,landed){
  if(!site)return;rec=F.osady?.of(site)||rec;st=rec?.st??CALM;phase=phaseOf(hour);
  if((moodT-=dt)<=0){moodT=2;mood=moodOf(F,b)}
  lay()
 }
 // plan jednego mieszkańca: ustawia o.activity/o.pose/o.carry i zwraca cel [x,z,prędkość]
 const out=[0,0,0],to=(x,z,v)=>{out[0]=x;out[1]=z;out[2]=v;return out};
 // przejście między chatami 3 i 4 (tył osady, z dala od traktu, którym idzie najazd): droga ewakuacji i powrotu
 let gap=[.8,-.6];const gate=r=>[gap[0]*r,gap[1]*r];
 function doorOf(o){const h=homes[o.id%homes.length];return o.door??=door(h)}
 function indoors(o,v){const [x,z]=doorOf(o);if(Math.hypot(o.x-x,o.z-z)<3.4)o.inside=true;return to(x,z,v)}
 function think(o,t,dt,people,local,L,day){
  o.pose=null;const j=o.id,role=ROLE[j]||'work',rank=(j*7+3)%10; // kolejność wyjścia przy ewakuacji i powrotu
  const guard=role==='patrol',present=rank<Math.ceil((rec?.pop??POP)-1e-6);
  if(o.fear>0){ // panika po silnym ataku: ucieczka od miejsca, potem do domu
   o.fear-=dt;o.inside=false;o.activity='shelter';o.pose='panic';o.carry=null;let dx=o.x-o.fx,dz=o.z-o.fz;if(Math.hypot(dx,dz)<1.5){dx=Math.sin(o.id*2.4)*2;dz=Math.cos(o.id*2.4)*2} // wybuch dokładnie pod nogami: kierunek własny, inaczej stałby w miejscu
   const d=Math.max(1,Math.hypot(dx,dz));
   return to(o.x+dx/d*30,o.z+dz/d*30,13)}
  if(st===RUINED||st===ABANDONED){o.away=true;o.activity='home';return to(o.x,o.z,0)}
  if(o.away){ // powrót: od strony wieży, z tobołkiem
   if(!present){o.activity='home';return to(o.x,o.z,0)}
   if(!o.back){o.back=1;o.inside=false;[o.x,o.z]=gate(146+3*j)}
   if(o.back===1){const [x,z]=gate(44);if(Math.hypot(o.x-x,o.z-z)<6)o.back=2;o.carry='sack';o.pose='carry';o.activity='return';return to(x,z,6.4)}
   const [x,z]=doorOf(o);o.carry='sack';o.pose='carry';o.activity='return';if(Math.hypot(o.x-x,o.z-z)<4){o.away=false;o.back=0;o.carry=null}
   return to(x,z,6.4)}
  if(st===EVAC&&!guard){
   o.inside=false;o.activity='evacuate';o.carry='sack';o.pose='carry';const r=Math.hypot(o.x,o.z),[gx,gz]=gate(1),along=o.x*gx+o.z*gz,off=Math.abs(o.x*gz-o.z*gx);
   if(along>142){o.away=true;o.back=0;return to(o.x,o.z,0)}
   if(r<66&&off>5)return to(44*gx+2*(j%3-1)*gz,44*gz-2*(j%3-1)*gx,12.5);
   return to(150*gx,150*gz,12.5)}
  if(st===ALARM||st===ATTACK||st===EVAC){
   if(guard){o.inside=false;o.activity='guard';o.carry=null;const x=j<5?-7:7,z=st===ALARM?58:34;if(Math.hypot(o.x-x,o.z-z)<2){o.face=0;o.pose='guard'}return to(x,z,11)}
   o.activity='shelter';o.carry=null;return o.inside?to(o.x,o.z,0):indoors(o,12)}
  if(mood===-2&&!guard&&L<(o.activity==='shelter'?115:46)){o.activity='shelter';o.carry=null;return o.inside?to(o.x,o.z,0):indoors(o,12)} // wrogość: chowają się przed graczem i nie wychodzą, póki nie odejdzie na 115 j.
  if(mood===-1&&L<17&&!o.inside){const dx=o.x-local.x,dz=o.z-local.z,d=Math.max(.5,L);o.activity='wary';return to(o.x+dx/d*12,o.z+dz/d*12,5.4)} // nieufność: cofają się
  if(guard&&phase!=='posiłek'){ // obchód po pierścieniu placu (bez strony rzeki); nocą z pochodnią
   o.inside=false;o.activity='patrol';o.carry=null;const n=7,w=o.way??=j%n,a=-.42+w*(Math.PI*1.16)/(n-1)*1.0,x=46*Math.sin(a+.25),z=46*Math.cos(a+.25),sx=Math.max(-29,x);
   if(day<.4)o.torch=true;
   if(Math.hypot(o.x-sx,o.z-z)<3){o.dir??=j<5?1:-1;if(w+o.dir<0||w+o.dir>=n)o.dir=-o.dir;o.way=w+o.dir}
   return to(sx,z,4.6)}
  if(phase==='noc'){o.activity='home';o.carry=null;return o.inside?to(o.x,o.z,0):indoors(o,5)}
  if(o.inside){o.inside=false;[o.x,o.z]=doorOf(o)}
  if(mood===1&&L<30&&L>5&&F.landed===b&&j%3!==0&&phase!=='praca'){ // wdzięczność: podchodzą i machają
   o.activity='greet';if(L<9+j%3*2.2){o.pose='wave';o.look=true;return to(o.x,o.z,0)}return to(local.x,local.z,5.6)}
  if(phase==='wieczór'){ // ognisko: siadają na kłodach, rozmawiają
   const a=j*tau/11+.3,x=FIRE[0]+6.6*Math.sin(a),z=FIRE[1]+6.6*Math.cos(a);o.activity='feast';o.carry=null;
   if(Math.hypot(o.x-x,o.z-z)<1.1){o.face=Math.atan2(FIRE[0]-o.x,FIRE[1]-o.z);o.pose=(Math.floor(t/7)+j)%4===0?'sittalk':'sit'}
   return to(x,z,5)}
  if(phase==='świt'||phase==='posiłek'){ // rozmowy parami na placu, co 26 s zmiana rozmówcy
   const k=Math.floor(t/26)%10,m=(k-j+20)%10||10,pair=Math.min(j,m===j?j:m),a=pair*tau/10*1.7+k,cx=15*Math.sin(a),cz=14*Math.cos(a),s=j===pair?-1:1,x=cx+(m===j?0:s*2*Math.cos(a)),z=cz-(m===j?0:s*2*Math.sin(a));
   o.activity='square';o.carry=null;
   if(Math.hypot(o.x-x,o.z-z)<1.2){if(m!==j){const q=people.find(p=>p.person&&p.id===m);if(q){o.face=Math.atan2(q.x-o.x,q.z-o.z);if(Math.hypot(q.x-o.x,q.z-o.z)<7)o.pose=((Math.floor(t/3.2)+(j<m?1:0))%2)?'talk':'listen'}}}
   return to(x,z,5)}
  // praca
  if(st===REBUILD&&role!=='trade'){ // odbudowa: nosiciele z belkami, reszta przy zniszczonych chatach
   let n=0,h=null;const want=j%Math.max(1,fallen);for(let q=0;q<homes.length;q++)if(wrecked(q)&&n++===want){h=homes[q];break}
   if(h){const a=h.a+Math.PI+(j%5-2)*.5,R=15.4*h.sc,x=h.x+R*Math.sin(a),z=h.z+R*Math.cos(a);
    if(role==='porter')return haul(o,t,dt,'plank',30,64,x,z);
    o.activity='repair';if(Math.hypot(o.x-x,o.z-z)<1.6){o.face=Math.atan2(h.x-o.x,h.z-o.z);o.pose='work'}return to(x,z,5.6)}}
  if(role==='trade'){const s=j===3?1:-1,x=s*(17+1.2*Math.sin(t*.09+j)),z=(j===3?46:70)+3*Math.sin(t*.13+j*2);o.activity='trade';
   if(Math.hypot(o.x-x,o.z-z)<2.4){o.face=-s*Math.PI/2;if(Math.sin(t*.4+j)>.1)o.pose='talk'}return to(x,z,4)}
  if(role==='porter'){const h=homes[(j+Math.floor(t/90))%homes.length],toStall=j===5,[dx,dz]=door(h);
   return haul(o,t,dt,j===10?'sack':'crate',b.eco===2?28:-24,b.eco===2?70:80,toStall?18:dx,toStall?74:dz)}
  if(role==='water')return haul(o,t,dt,'sack',b.eco===2?6:-33,b.eco===2?8:18,30,98);
  // rolnik i cieśla: stałe miejsce pracy przy ogrodzie / chacie, co jakiś czas zmiana stanowiska
  {const n=Math.floor(t/23+j)%4,x=j===4?23.4:26+n*2.2,z=j===4?98+n*7:22+n*3;o.activity='work';if(Math.hypot(o.x-x,o.z-z)<1.5){o.face=j===4?Math.PI/2:-1.2;o.pose='work'}return to(x,z,4.6)}
 }
 // noszenie: po ładunek do (ax,az), z ładunkiem do (bx,bz), przerwa 2,4 s przy każdym końcu
 function haul(o,t,dt,what,ax,az,bx,bz){
  o.activity='carry';if(o.wait>0){o.wait-=dt;o.pose=o.carry?'carry':'work';return to(o.x,o.z,0)}
  const full=!!o.carry,x=full?bx:ax,z=full?bz:az;if(full)o.pose='carry';
  if(Math.hypot(o.x-x,o.z-z)<3.2){o.wait=2.4;o.carry=full?null:what;o.trips=(o.trips||0)+(full?1:0)}
  return to(x,z,full?4.4:5.6)}
 // rzeczy rysowane co klatkę: ładunki w rękach, pochodnie, ognisko, dym zgliszcz
 function props(o,y,day,t){
  const c=Math.cos(o.yaw),s=Math.sin(o.yaw),k=o.sc;
  if(o.carry)add(o.carry,o.x+1.5*k*s,y+(o.carry==='plank'?3.7:3.25)*k,o.z+1.5*k*c,.98*k,o.yaw);
  if(o.torch&&day<.4){const x=o.x-1.35*k*c+1.1*k*s,z=o.z+1.35*k*s+1.1*k*c;add('torch',x,y+4.4*k,z,k);add('blaze',x,y+5.5*k,z,.62*k,t*2+o.phase)}
 }
 function scene(t,dt,day,hour){
  for(const k of ['crate','sack','plank','torch','blaze','smoke','campfire','stool'])groups[k].count=0;
  if(!site)return;
  lit=false;const dead=st===RUINED||st===ABANDONED,y=height(FIRE[0],FIRE[1]);
  add('campfire',FIRE[0],y,FIRE[1],1.15);for(let i=0;i<6;i++){const a=i*tau/6+.4;add('stool',FIRE[0]+7*Math.sin(a),height(FIRE[0]+7*Math.sin(a),FIRE[1]+7*Math.cos(a))-.1,FIRE[1]+7*Math.cos(a),1,a)}
  if(!dead&&st!==EVAC&&(phase==='wieczór'||phase==='noc'&&hour>20||day<.35&&hour<3)&&(fireAt[0]=FIRE[0],fireAt[1]=y,fireAt[2]=FIRE[1],lit=true))for(let i=0;i<3;i++)add('blaze',FIRE[0]+.7*Math.sin(i*2.1),y+.5,FIRE[1]+.7*Math.cos(i*2.1),1.5+.28*Math.sin(t*9+i*2),t*1.7+i);
  // zgliszcza: przy świeżym zniszczeniu i w czasie najazdu ogień i słupy dymu, później sam rzadki dym
  if(fallen&&(st===RUINED||st===ATTACK||st===EVAC||st===REBUILD&&rec.dmg>.35)){
   const hot=st===ATTACK||st===EVAC||st===RUINED&&rec.t<150;let q=0;
   for(const [j,h] of homes.entries())if(wrecked(j)&&q++<5){const gy=height(h.x,h.z);
    if(hot)for(let i=0;i<3;i++)add('blaze',h.x+5*Math.sin(i*2.1+j),gy+.6,h.z+5*Math.cos(i*2.1+j),3.6+.8*Math.sin(t*8+i*3+j),t+i+j);
    const m=hot?11:6;for(let i=0;i<m;i++){const u=(t*.085+i/m+j*.37)%1,g=1-u;add('smoke',h.x+3*Math.sin(j*2+i)+u*u*26,gy+3+u*46,h.z+3*Math.cos(j+i*2)+u*u*12,(2.6+u*8.4)*Math.min(1,g*4)*Math.min(1,u*9),i*2.4+t*.2)}}
  }
  for(const k of ['crate','sack','plank','torch','blaze','smoke','campfire','stool'])groups[k].instanceMatrix.needsUpdate=true
 }
 // jasność okien wg godziny: wieczorem wszystkie, głęboką nocą przygasają, w dzień słabe odbicie
 const windows=(h,day)=>h>=17&&h<22.5||h>=5&&h<7.5?1.25+1.5*(1-day):day>.6?.62:.5;
 return {dynamic:[...own,'crate','sack','plank','torch','blaze','smoke','campfire','stool'],settle,tick,think,props,scene,scare,windows,lay,wrecked,get mood(){return mood},get state(){return STATES[st]},get st(){return st},get phase(){return phase},get fallen(){return fallen},get rec(){return rec},get homes(){return homes},FIRE,get fire(){return lit?fireAt:null},get dark(){return st===RUINED||st===ABANDONED}}
}
