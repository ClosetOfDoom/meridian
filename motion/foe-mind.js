/* GAME FEEL §5 – decyzje wrogów walczących wręcz (habitat.js): drapieżniki, najeźdźcy (zbir) i ciężcy (brutal).
   Liczby gry bez zmian: 7 HP za trafienie, zasięg 16 j., HP, liczebność, nagrody. Tu są tylko decyzje i ruch:
     postrzeganie   wzrok (dystans, kąt, przeszkody i teren), słuch zależny od ruchu bohatera, wieść od sojusznika, ostatnie znane miejsce -> szukanie -> powrót
     grupa          najwyżej dwa żetony ataku naraz, odstęp między atakami; kto czeka, krąży, zmienia stronę i markuje natarcie
     reakcje        na widoczny zamach (W.swing), chybienie i widoczne ładowanie (W.cK, łuk, promień) z opóźnieniem i szansą; klawiszy nie czytamy
   Stan żyje w o.mind; w pętli klatki brak alokacji. Wynik kroku to wspólny obiekt out (ważny do następnego step). */
import * as T from 'three';
export const NEAR=9.5,HIT=16,MAX_ATTACK=2; // NEAR: odległość środków ciał w zwarciu (w zasięgu ostrza); HIT: zasięg ciosu wroga, jak dotąd
const CALM=0,NOTICE=1,FIGHT=2,SEARCH=3,TAU=Math.PI*2;
// wind: zapowiedź (błysk); cool: przerwa po ciosie; rec: dochodzenie do siebie; ring: odległość oczekujących; solo: odległość między ciosami, gdy walczy sam
const ROLE={
 raider:{wind:.74,cool:2.1,rec:.32,run:23,walk:7.5,ring:18,solo:13.5,evade:.34,block:.26,charge:.55},
 heavy:{wind:1,cool:2.35,rec:1.1,run:16,walk:5.6,ring:17,solo:12.5,evade:0,block:.34,charge:.35},
 predator:{wind:.95,cool:1.95,rec:.12,run:15,walk:9,ring:23,solo:19,evade:.34,block:0,charge:.6}};
const len=(x,z)=>Math.sqrt(x*x+z*z); // Math.hypot jest w V8 kilka razy wolniejszy
const SPACE=18; // drapieżniki terytorialne: odstęp czekających od siebie nawzajem (bez wpływu na żeton, zasięg i obrażenia)
const LEAP=.27,POUNCE=22; // skok drapieżnika: ostatnie 0,27 s zapowiedzi, start z najwyżej 22 j.
// kto ma sylwetkę brutala: w najeździe pierwszy i czwarty, na dziko nieparzyste legowiska (jak dotąd)
export const brute=o=>o.raid?(o.id-100)%3===0:o.id%2===1;
// budynek (walec o promieniu od 3,2 j.) na odcinku from -> from+d; cienkie pnie i latarnie nie zasłaniają. C: [x,y,z,promień,wysokość]*
export function walled(C,from,d,up){
 const y=d.dot(up),fx=d.x-up.x*y,fy=d.y-up.y*y,fz=d.z-up.z*y,l2=Math.max(1e-6,fx*fx+fy*fy+fz*fz);
 for(let k=0;k<C.length;k+=5){const r=C[k+3];if(r<3.2)continue;
  let x=C[k]-from.x,q=C[k+1]-from.y,z=C[k+2]-from.z;const h=x*up.x+q*up.y+z*up.z;x-=up.x*h;q-=up.y*h;z-=up.z*h;const s=(x*fx+q*fy+z*fz)/l2;if(s<=0||s>=1)continue;
  x-=fx*s;q-=fy*s;z-=fz*s;if(x*x+q*q+z*z<r*r*.85&&y*s<h+C[k+4])return true}
 return false}
// kula (planeta, czarna dziura) na odcinku a -> b
export function eclipsed(a,b,c,r){const x=b.x-a.x,y=b.y-a.y,z=b.z-a.z,u=c.x-a.x,v=c.y-a.y,w=c.z-a.z,l=x*x+y*y+z*z,s=Math.max(0,Math.min(1,(u*x+v*y+w*z)/Math.max(l,1e-6)));return (u-x*s)**2+(v-y*s)**2+(w-z*s)**2<r*r}
export function foeMind(G,F,{b,frame,inv,height,cols,obstacle}){
 const {S,H}=G,W=F.W,list=[],hd=new T.Vector3(),me=new T.Vector3(),dir=new T.Vector3(),up=new T.Vector3(),hero=new T.Vector3();
 const out={x:0,z:0,v:0,yaw:0,steer:true},g={n:0,tok:0,gap:0,swing:0,hit:false,miss:0,charge:0,chargeT:0,hx:0,hz:1,noise:26};
 const st={attacks:0,leaps:0,evades:0,blocks:0,feints:0,retreats:0,punish:0,backoffs:0,searches:0,alerts:0,maxWarn:0};
 let base=(Math.random()*4294967296)>>>0;
 function rnd(m){m.rs=m.rs+0x6D2B79F5|0;let t=Math.imul(m.rs^m.rs>>>15,1|m.rs);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}
 function init(o){
  const heavy=brute(o),role=o.raid?(heavy?'heavy':'raider'):'predator';o.heavy=heavy;o.block=0;o.low=0;o.hop=0;o.thr=0;o.wind=.74;o.back=false;
  const m=o.mind={role,k:ROLE[role],slow:role==='predator'&&heavy?.86:1,st:CALM,t:0,see:false,seeT:(o.id%5)*.04,lost:0,lx:0,lz:0,
   act:'',at:0,ax:0,az:0,tok:0,wait:0,eager:false,orb:o.id&1?1:-1,orbT:0,R:0,RT:0,fT:0,vx:0,vz:0,hp:o.hp,runs:0,rT:0,rK:'',evCd:0,keep:0,wall:false,rs:Math.imul(base^(o.id+1),2654435761)|0};
  m.R=m.k.ring;m.fT=1.4+2*rnd(m);return m}
 function free(o,m){m.tok=0;m.eager=false;if(m.act==='wind')m.act='';o.block=o.low=o.hop=o.thr=0}
 function calm(o,m){free(o,m);m.act='';m.st=CALM;m.see=false;m.vx=m.vz=0;o.back=false;o.warn=0}
 // przeszkoda między wrogiem a bohaterem: walce budynków (cienkie pnie i latarnie nie zasłaniają) i garb terenu
 function clear(o){
  if(!o.world)return true;me.copy(o.world);dir.copy(H.pos).addScaledVector(up,3).sub(me);if(walled(cols(),me,dir,up))return false;
  if(dir.lengthSq()>400){const a=(o.gy??hero.y)+5,d=hero.y+4-a;for(let i=1;i<4;i++){const s=i/4;if(height(o.x+(hero.x-o.x)*s,o.z+(hero.z-o.z)*s)>a+d*s+2.5)return false}}
  return true}
 function perceive(o,m,L){
  if(L<13)return true;const smell=m.role==='predator'?42:0,near=L<Math.max(g.noise,smell)||m.st===FIGHT;
  if(!near){const c=((hero.x-o.x)*Math.sin(o.yaw)+(hero.z-o.z)*Math.cos(o.yaw))/L;if(c<-.2)return false} // poza kątem widzenia (ok. 100° w każdą stronę)
  return clear(o)}
 // wspólny przebieg klatki: co widać po bohaterze i kto dostaje żeton ataku
 function begin(dt,people,local){
  hero.copy(local);up.set(0,1,0).transformDirection(frame);if(F.hd){hd.copy(F.hd).transformDirection(inv);const l=len(hd.x,hd.z);if(l>1e-4){g.hx=hd.x/l;g.hz=hd.z/l}}
  const v=F.stepInfo?.v||0;g.noise=W.swing>0||v>24?46:v>4?28:18;
  g.n=g.tok=0;let warn=0;for(let i=0;i<people.length;i++){const o=people[i],m=o.mind;if(!m)continue;if(!(o.hp>0)){if(m.st)calm(o,m);continue}if(m.st!==FIGHT)continue;list[g.n++]=o;if(m.tok>0)g.tok++;if(o.warn>0)warn++}
  if(warn>st.maxWarn)st.maxWarn=warn;g.gap-=dt;
  const sw=W.swing||0,start=sw>g.swing+1e-6,end=!(sw>0)&&g.swing>0;g.swing=sw;
  if(start){g.hit=false;for(let i=0;i<g.n;i++)react(list[i],'swing')}
  if(end&&!g.hit)for(let i=0;i<g.n;i++)react(list[i],'miss');
  const ch=Math.max(W.cK||0,W.ch?Math.max(W.bhK||0,W.lzK||0):0);
  if(ch>.05&&!(g.charge>.05))for(let i=0;i<g.n;i++)react(list[i],'charge');g.charge=ch;
  if(S.over||F.landed!==b||F.ja>9||g.gap>0||g.tok>=MAX_ATTACK||!g.n)return;
  let best=null,bs=-1e9;for(let i=0;i<g.n;i++){const o=list[i],m=o.mind;if(m.tok>0||m.act==='flee'||m.act==='evade'||o.cool>0||o.stun>0||!m.see||m.keep>0)continue;
   const x=o.x-hero.x,z=o.z-hero.z,d=len(x,z);if(d>48)continue;
   // najpierw ten, kto najdłużej czeka, jest blisko, w polu widzenia bohatera; okno po chybieniu ma pierwszeństwo
   const s=m.wait*.9-d*.05+((x*g.hx+z*g.hz)/Math.max(d,1)>.2?.7:0)+(m.eager?4:0);if(s>bs){bs=s;best=o}}
  if(best){const m=best.mind;m.tok=m.k===ROLE.predator?3.2:2.6;m.wait=0;if(m.act==='feint'||m.act==='back'||m.act==='block')act(best,m,'',0);g.gap=g.n<2?0:rnd(m)<.3?1:3.3}
 }
 const facing=(o,d)=>((o.x-hero.x)*g.hx+(o.z-hero.z)*g.hz)/Math.max(d,1);
 function react(o,ev){
  const m=o.mind,d=len(o.x-hero.x,o.z-hero.z);if(!m.see||o.warn>0||o.stun>0||m.rT>0||m.act==='flee'||m.act==='evade')return;
  if(ev==='miss'){if(m.role!=='predator'&&d<24&&o.cool<1.3&&!m.tok&&rnd(m)<(o.heavy?.3:.6)){m.rK='punish';m.rT=.12+.16*rnd(m)}return}
  if(facing(o,d)<.5||m.evCd>0)return;
  if(ev==='swing'){if(d>21||m.act==='recover')return;const r=rnd(m);if(r<m.k.evade){m.rK='evade';m.rT=.16+.14*rnd(m)}else if(r<m.k.evade+m.k.block){m.rK='block';m.rT=.12+.14*rnd(m)}else m.evCd=.8;return}
  if(d<50&&rnd(m)<m.k.charge){m.rK=o.heavy?'block':'keep';m.rT=.35+.25*rnd(m)}}
 function respond(o,m){
  const k=m.rK;m.rK='';if(o.warn>0||o.stun>0)return;
  if(k==='punish'){o.cool=0;m.eager=true;g.gap=Math.min(g.gap,.05);st.punish++;return}
  m.tok=0;
  if(k==='evade'){act(o,m,'evade',.3);m.evCd=3+1.5*rnd(m);st.evades++;
   // krok w bok od ostrza, w stronę wolnego miejsca, z lekkim cofnięciem
   const x=o.x-hero.x,z=o.z-hero.z,d=Math.max(1,len(x,z)),s=m.orb;let ex=x/d*.45+z/d*s,ez=z/d*.45-x/d*s;const l=len(ex,ez);m.ax=ex/l;m.az=ez/l}
  else if(k==='block'){act(o,m,'block',.8);m.evCd=2.6+1.4*rnd(m);st.blocks++}
  else if(k==='keep'){m.keep=1.2+.7*rnd(m);m.evCd=2.5;st.backoffs++}}
 function act(o,m,a,t){m.act=a;m.at=t;o.block=o.thr=o.hop=0;o.low=0}
 function alert(o){for(let i=0;i<peopleRef.length;i++){const q=peopleRef[i];if(q===o||!q.hostile||!(q.hp>0)||!!q.raid!==!!o.raid)continue;const m=q.mind||init(q);if(m.st!==CALM||len(q.x-o.x,q.z-o.z)>70)continue;m.st=NOTICE;m.t=.3+.5*rnd(m);m.lx=hero.x;m.lz=hero.z;m.told=true;st.alerts++}}
 let peopleRef=[];
 // drapieżnik ma swój teren: z daleka tylko obserwuje, a gdy pogoń wyprowadzi go od legowiska i nikt go nie rani, odpuszcza i wraca
 const LEASH=125,BORED=12,WATCH=46,SHUN=20;
 function wants(o,m,sd,L,hurt){
  if(hurt){m.shun=0;m.away=0;return true}
  const far=o.home?len(o.x-o.home.x,o.z-o.home.z):0;
  if(m.shun>0){m.shun-=sd;if(L<16&&far<LEASH)m.shun=0;return false}
  if(m.st===CALM)return L<WATCH||o.scare>0||!(o.spy>0)&&!(o.home&&len(hero.x-o.home.x,hero.z-o.home.z)>LEASH);
  if(m.act==='wind'||o.warn>0)return true;
  if(far<LEASH){m.away=Math.max(0,(m.away||0)-sd);return true}
  if((m.away=(m.away||0)+sd)<BORED)return true;
  m.away=0;m.shun=SHUN;o.mode='rest';o.mt=10;st.gaveUp=(st.gaveUp||0)+1;return false}
 // krok jednego wroga; null = nie zajmuje się bohaterem (stado, marsz najazdu)
 function step(o,sd,L,close){
  const m=o.mind||init(o);o.cool=Math.max(0,o.cool-sd);
  const hurt=o.hp<m.hp;if(hurt)g.hit=true;
  const range=o.raid?L<(m.st===FIGHT?42:33)&&F.landed===b:close||m.st>NOTICE&&L<96&&F.landed===b;
  if(!range&&!(o.scare>0&&(!o.raid||L<33))||o.fear>0&&!o.raid){m.hp=o.hp;if(m.st||o.warn)calm(o,m);return null}
  if(m.role==='predator'&&!wants(o,m,sd,L,hurt)){m.hp=o.hp;if(m.st||o.warn)calm(o,m);return null}
  if((m.seeT-=sd)<=0){m.seeT=.2;m.see=perceive(o,m,L)}
  if(hurt&&!m.see){m.lost=0;m.lx=hero.x;m.lz=hero.z;if(m.st===CALM||m.st===NOTICE){m.st=SEARCH;m.t=5}} // trafiony z ukrycia: wie, skąd przyszło
  if(m.see){m.lost=0;m.lx=hero.x;m.lz=hero.z}else m.lost+=sd;
  if(m.st===CALM){if(!m.see){m.hp=o.hp;return null}m.st=NOTICE;m.t=.2+.25*rnd(m);m.told=false;alert(o)}
  if(m.st===NOTICE){if((m.t-=sd)>0){if(o.raid)return null;return give(o,m,sd,0,0,9,hero.x,hero.z)}m.st=m.see?FIGHT:SEARCH;m.t=5;m.wait=1;m.R=m.k.ring;m.RT=0}
  if(m.st===FIGHT&&m.lost>.7&&!(o.warn>0)){m.st=SEARCH;m.t=o.raid?3.5:5.5;m.arr=false;free(o,m);m.act='';st.searches++}
  if(m.st===SEARCH){
   if(m.see){m.st=FIGHT;m.wait=.6}
   else{m.hp=o.hp;o.warn=0;if((m.t-=sd)<=0){calm(o,m);return null}
    // ostatnie znane miejsce: dojście, potem rozglądanie się wokół
    let x=m.lx-o.x,z=m.lz-o.z,d=len(x,z);if(d<7)m.arr=true;o.low=m.role==='predator'?.5:0;
    if(!m.arr){const v=Math.min(o.raid?14:12,d*3);return give(o,m,sd,x/d*v,z/d*v,6,m.lx,m.lz)}
    const a=o.id*2.4+Math.floor(m.t/1.1)*2.1,wx=m.lx+9*Math.sin(a),wz=m.lz+9*Math.cos(a);x=wx-o.x;z=wz-o.z;d=Math.max(.01,len(x,z));const v=Math.min(6,d*2);return give(o,m,sd,x/d*v,z/d*v,5,wx,wz)}}
  return fight(o,m,sd,L,hurt)}
 function fight(o,m,sd,L,hurt){
  const k=m.k,cl=len(o.x-hero.x,o.z-hero.z),ux=cl>.01?(o.x-hero.x)/cl:Math.sin(o.id),uz=cl>.01?(o.z-hero.z)/cl:Math.cos(o.id),pred=m.role==='predator';
  m.wait+=sd;m.at-=sd;m.orbT-=sd;m.RT-=sd;m.fT-=sd;m.evCd-=sd;m.keep-=sd;if(m.tok>0&&!(o.warn>0)&&(m.tok-=sd)<=0){m.tok=0;m.eager=false}
  if(hurt){const was=m.hp;m.hp=o.hp;
   // ranny drapieżnik odskakuje: po pierwszej ranie krótko, bliski śmierci na dłużej (po razie na każdy próg)
   if(pred&&o.hp>0&&(m.runs<1||o.hp<=1.05&&m.runs<2)){const low=o.hp<=1.05;m.runs=low?2:1;o.warn=0;m.tok=0;act(o,m,'flee',low?3.2:1.7);m.ax=rnd(m)<.5?.5:-.5;st.retreats++}
   else if(!pred&&!o.heavy&&!(o.warn>0)&&was-o.hp>.5&&m.act!=='evade'&&rnd(m)<.4)act(o,m,'back',.4)}
  if(m.rT>0&&(m.rT-=sd)<=0)respond(o,m);
  // bohater wszedł we wroga (albo odwrotnie): zawsze na obwód zwarcia
  if(cl<NEAR-.5&&m.act!=='leap'){const q=Math.min(NEAR-cl,46*sd);o.x+=ux*q;o.z+=uz*q}
  // ——— zapowiedź i cios ———
  if(o.warn>0){
   m.act='wind';o.warn=Math.max(0,o.warn-sd);o.low=0;
   if(!o.warn){
    const hit=L<HIT&&F.ja<7&&!S.over;m.tok=0;m.eager=false;st.attacks++;o.cool=k.cool+.3*rnd(m);o.hop=0;act(o,m,'recover',k.rec+(o.heavy&&!hit&&!pred?.25:0));m.vx=m.vz=0;
    if(hit)G.hurt(7,o.world,{kind:'body',id:o});return give(o,m,sd,0,0,30,hero.x,hero.z)}
   if(pred){
    if(o.warn>LEAP){o.low=1;m.ax=NaN;const v=cl>POUNCE-2?-9:0;return give(o,m,sd,ux*v,uz*v,10,hero.x,hero.z)}
    if(m.ax!==m.ax){ // odbicie: miejsce lądowania ustalone teraz, więc krok w bok po odbiciu daje unik
     m.lx0=o.x;m.ax=hero.x+ux*NEAR;m.az=hero.z+uz*NEAR;let x=m.ax-o.x,z=m.az-o.z;const d=len(x,z),q=Math.min(d,52*LEAP)/Math.max(d,.01)/o.warn;m.vx=x*q;m.vz=z*q;m.lt=o.warn;m.far=d>8;m.arc=Math.min(1,d/7);st.leaps++} // arc: krótki wypad idzie nisko; droga, czas i zasięg bez zmian
    const u=1-o.warn/m.lt;o.hop=(o.heavy?1.7:2.6)*(pred?m.arc:1)*4*u*(1-u);return give(o,m,sd,m.vx,m.vz,1e3,hero.x,hero.z)}
   const v=cl>NEAR+.3?(o.heavy?-4.5:-5):0;return give(o,m,sd,ux*v,uz*v,9,hero.x,hero.z) // dostawia krok w zamachu
  }
  if(m.act==='wind'){free(o,m);act(o,m,'back',.35)} // cios przerwany wytrąceniem
  // ——— krótkie czynności ———
  if(m.act&&m.at<=0){const a=m.act;act(o,m,'',0);if(a==='recover'&&!(o.heavy&&!pred))act(o,m,'back',pred?.5:.3);else if(a==='feint')act(o,m,'back',.4);else if(a==='flee')o.cool=Math.max(o.cool,.5)}
  switch(m.act){
   case 'flee':if(cl<50){const c=ux+uz*m.ax,s=uz-ux*m.ax,l=len(c,s),v=27*m.slow;return give(o,m,sd,c/l*v,s/l*v,9,o.x+c*9,o.z+s*9)}m.at=0;break;
   case 'evade':{const u=Math.max(0,m.at/.3);o.hop=.9*4*u*(1-u);return give(o,m,sd,m.ax*25,m.az*25,24,hero.x,hero.z)}
   case 'recover':o.low=o.heavy?.55:0;return give(o,m,sd,0,0,12,hero.x,hero.z); // odsłonięty po własnym ciosie
   case 'back':{const v=cl<(pred?26:k.ring+2)?(pred?22:13):0;if(!v)m.at=0;return give(o,m,sd,(ux+uz*m.orb*.35)*v,(uz-ux*m.orb*.35)*v,9,hero.x,hero.z)}
   case 'block':o.block=1;{const v=cl<14?3.5:o.heavy&&cl>18?-5:0,q=2.6*m.orb;return give(o,m,sd,ux*v+uz*q,uz*v-ux*q,9,hero.x,hero.z)}
   case 'feint':{o.thr=Math.min(1,o.thr+sd*4);const v=cl>NEAR+3?-13:0;return give(o,m,sd,ux*v+uz*m.orb*2.5,uz*v-ux*m.orb*2.5,9,hero.x,hero.z)}}
  // ——— natarcie z żetonem ———
  if(m.tok>0&&!S.over){
   if(!o.cool&&!(o.stun>0)&&(pred?cl<POUNCE&&lane(o,ux,uz,cl):L<14)){o.wind=o.warn=k.wind;m.close=cl<NEAR+4.5;m.far=false;m.tok=k.wind+.5;m.ax=NaN;return give(o,m,sd,0,0,12,hero.x,hero.z)}
   o.low=pred?.7:0;const v=-Math.min(k.run*m.slow,Math.max(6,(cl-NEAR)*6)),q=spread(o,m,ux,uz)*(cl>16?4:9);return give(o,m,sd,ux*v+uz*q,uz*v-ux*q,8,hero.x,hero.z)}
  // ——— czekanie: krążenie, zmiana strony, markowanie ———
  const alone=g.n<2;
  if(m.RT<=0){m.RT=1.2+1.6*rnd(m);m.R=(alone?k.solo:k.ring)+(rnd(m)-.4)*(pred?6:4);if(m.orbT<=0&&rnd(m)<.4)m.orb=-m.orb}
  if(m.wall){m.wall=false;m.orb=-m.orb;m.orbT=1.1}
  const push=spread(o,m,ux,uz);if(push&&m.orbT<=0){m.orb=push;m.orbT=.5}
  if(m.fT<=0){m.fT=2.4+2.4*rnd(m);if(!alone&&o.cool<1.4&&cl<30&&m.keep<=0&&!(o.stun>0)){act(o,m,'feint',.5);st.feints++}}
  let R=m.R,cx=hero.x,cz=hero.z;if(m.keep>0)R=Math.max(R,28);
  // najazd przy samym strażniku: kto nie atakuje bohatera, okrąża i naciska strażnika (ten jest celem najazdu)
  if(o.raid&&g.n>1&&m.keep<=0&&len(hero.x,hero.z-21)<20){cx=0;cz=21;R=10+(o.id&1)}
  let x=o.x-cx,z=o.z-cz,r=Math.max(.01,len(x,z));x/=r;z/=r;const e=R-r,w=k.walk*m.slow,far=e<-12,vm=far?k.run*m.slow:w*1.5,vr=Math.max(-vm,Math.min(vm,e*2.2)),vt=(far?.35:1)*w*m.orb;
  o.low=pred?.75:0;return give(o,m,sd,x*vr+z*vt,z*vr-x*vt,6,hero.x,hero.z)}
 // wolny tor skoku: budynek lub głaz na drodze -> drapieżnik szuka innego miejsca, zamiast skakać w ścianę
 function lane(o,ux,uz,cl){const d=cl-NEAR;if(d<3||!(obstacle(o.x-ux*d*.5,o.z-uz*d*.5)>0||obstacle(o.x-ux*d,o.z-uz*d)>0))return true;o.mind.tok=0;o.mind.wall=true;o.cool=.35;return false}
 // strona wolnego miejsca na obwodzie: -1, 0, 1 (kierunek odsunięcia od sąsiada)
 function spread(o,m,ux,uz){let s=0;const sep=Math.min(1.5,Math.max(.75,TAU/Math.max(2,g.n)*.62));
  for(let i=0;i<g.n;i++){const q=list[i];if(q===o)continue;const x=q.x-hero.x,z=q.z-hero.z,d=len(x,z);if(d<.01)continue;const c=(ux*x+uz*z)/d,a=Math.acos(Math.max(-1,Math.min(1,c)));if(a<sep){const side=ux*z-uz*x;s+=(sep-a)*((side||(o.id>q.id?1:-1))>0?1:-1)}}
  return Math.abs(s)<.12?0:s>0?1:-1}
 // prędkość docelowa -> łagodne przyspieszenie, odstęp między wrogami, kurs ciała
 function give(o,m,sd,vx,vz,rate,fx,fz){
  const q=1-Math.exp(-rate*sd);m.vx+=(vx-m.vx)*q;m.vz+=(vz-m.vz)*q;let x=m.vx,z=m.vz;
  if(rate<100)for(let i=0;i<g.n;i++){const p=list[i];if(p===o)continue;const ex=o.x-p.x,ez=o.z-p.z,d=len(ex,ez),wide=m.role==='predator'&&p.mind.role==='predator'&&!(m.tok>0)&&d<SPACE;
   if(wide&&d>.01){const f=(SPACE-d)*.8/d;x+=ex*f;z+=ez*f}
   if(d<8&&d>.01){const f=(8-d)*2.2/d;x+=ex*f;z+=ez*f}}
  // nie wchodzi w bohatera: składowa do środka gaśnie na obwodzie zwarcia
  const hx=hero.x-o.x,hz=hero.z-o.z,hl=Math.max(.01,len(hx,hz)),inw=(x*hx+z*hz)/hl,room=Math.max(0,hl-NEAR)/Math.max(sd,1e-4);if(inw>room){x-=hx/hl*(inw-room);z-=hz/hl*(inw-room)}
  const v=out.v=len(x,z);out.x=o.x+x;out.z=o.z+z;const face=Math.atan2(fx-o.x,fz-o.z);
  // powoli: ciało przodem do bohatera, skręcone częściowo w stronę kroku; biegiem: przodem w kierunku ruchu (poza unikiem i skokiem)
  let yaw=face;if(v>1){const mv=Math.atan2(x,z),df=Math.atan2(Math.sin(mv-face),Math.cos(mv-face)),run=v>14&&m.act!=='evade'&&m.act!=='back'&&m.act!=='wind';yaw=run?mv:face+Math.max(-1,Math.min(1,Math.abs(df)>1.9?0:df))*.5;o.back=!run&&Math.abs(df)>1.9}else o.back=false;
  out.yaw=yaw;out.steer=rate<20;return out}
 return {begin(dt,people,local){peopleRef=people;begin(dt,people,local)},step,stats:st,group:g,ROLE,seed(n){base=n>>>0;for(const o of peopleRef)if(o.mind)o.mind.rs=Math.imul(base^(o.id+1),2654435761)|0},
  // zaokrąglony stan do testów i podglądu
  view:o=>o.mind?{st:['spokój','zauważa','walka','szuka'][o.mind.st],act:o.mind.act,tok:o.mind.tok>0,see:o.mind.see,role:o.mind.role}:null}
}
