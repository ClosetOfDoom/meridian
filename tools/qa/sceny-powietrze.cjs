'use strict';
/* Walka w powietrzu (SCENY=./sceny-powietrze.cjs node tools/qa/nagraj.cjs <url> <scena> plik.mp4). Jedno ciągłe ujęcie, prawdziwa flota, zwykłe obrażenia;
   bot gra klawiszami i myszą. Ustawiony jest tylko punkt startu: przed największą grupą myśliwców piratów. */
const przygotuj=async()=>{
 const {H}=G,l=F.fleet.all().filter(e=>F.fleet.available(e)&&e.type!=='wreck');let best=null,bn=-1;
 for(const e of l){const n=l.filter(x=>x.m.position.distanceTo(e.m.position)<2600).reduce((s,x)=>s+(x.type==='fighter'?2:1)+(x.faction==='pirate'?1:0),0);if(n>bn){bn=n;best=e}}
 const c=best.m.position.clone(),pl=F.planets.filter(b=>!b.made).sort((a,b)=>a.ctr.distanceTo(c)-b.ctr.distanceTo(c))[0],away=c.clone().sub(pl.ctr).normalize();
 R.place(c.clone().addScaledVector(away,1500).add(R.V(0,500,0)),c,false);B.key('Digit1');R.near0={n:bn,pl:pl.n};await R.sec(1.5)};
const wspolne=()=>{const {H,S}=G;
 // najbliższy żywy statek; znacznik celu miecza liczy gra
 window.CEL=(max=9e9)=>{const k=F.fleet.all().filter(e=>F.fleet.available(e)&&e.type!=='wreck'&&R.dist(e.m.position)<max);k.sort((a,b)=>R.dist(a.m.position)*(a.type==='fighter'?.6:1)-R.dist(b.m.position)*(b.type==='fighter'?.6:1));return k[0]};
 window.NA=(e,k=.14)=>q=>{if(e&&F.fleet.available(e))R.aim(()=>e.m.position,k*q,.07*q)};
 window.DOLEC=async(e,do_=600,t=9)=>{const ok=await R.until(()=>!F.fleet.available(e)||R.dist(e.m.position)<do_,t,q=>{NA(e)(q);R.hold('KeyW',...(R.dist(e.m.position)>1300?['ShiftLeft']:[]))});R.hold();return ok&&F.fleet.available(e)};
 window.CIOS=async(k,e,after=.36)=>{if(k)B.down(k);await R.sec(.04,NA(e));await R.click(0,40);await R.sec(.12,NA(e));if(k)B.up(k);await R.sec(after,NA(e))}};
module.exports={
 pogon:{opis:'pościg, mrugnięcie do celu, cięcia kierunkowe, okrążanie, beczka, szarże na kolejne statki',ulatwienia:['start 1500 j. od największej grupy statków (ustawiony przed nagraniem)'],przygotuj,
  graj:`async()=>{(${wspolne})();const {H,S}=G,c=F.aerial.st.count,say=(m,d)=>R.say(m,{pred:Math.round(F.velo?.length?.()||H.spd),...d});say('start',R.near0);
   const plan=['KeyA','KeyD','Space','KeyC',''],z0=S.kills||0;let i=0;const T0=performance.now();
   for(let n=0;n<7&&performance.now()-T0<62000&&!S.over;n++){const e=CEL();if(!e)break;say('cel '+e.type,{d:Math.round(R.dist(e.m.position))});
    if(n%3===2){if(!await DOLEC(e,2200,8))continue;say('szarża');B.key('KeyZ');await R.sec(1.6,NA(CEL()));continue}
    if(!await DOLEC(e,850,9))continue;
    if(n%3===0){say('mrugnięcie');B.down('KeyW');B.key('KeyX');await R.sec(.22,NA(e));B.up('KeyW')}else{if(!await DOLEC(e,380,5))continue;say('doskok');B.down('KeyW')}
    for(let k=0;k<6&&F.fleet.available(e)&&!S.over;k++){const q=plan[i++%plan.length];R.kadr('cios-'+i);await CIOS(q,e,k%3===2?.6:.3)}
    B.up('KeyW');if(n%3===1){say('beczka');B.down('KeyD');B.key('KeyX');await R.sec(.1);B.up('KeyD');await R.sec(.5)}}
   R.hold('KeyW');await R.sec(2);return {licznik:{...c},zycie:Math.round(S.hp)}}`},
 ziemia:{opis:'szarża z nieba w grunt: krater, fala, od razu bieg',ulatwienia:['start 1800 j. nad PIASKOWĄ (ustawiony przed nagraniem)'],
  przygotuj:async()=>{const b=R.P('PIASKOWA'),s=F.sunDir?.clone?.()||R.V(0,1,0),n=(b.n&&F.life.worlds.find(w=>w.n===b.n)?.dir||s).clone().normalize();R.place(b.ctr.clone().addScaledVector(n,b.R+1800),b.ctr.clone().addScaledVector(n,b.R).add(R.V(900,0,500)),true);B.key('Digit1');await R.sec(2)},
  graj:async()=>{const {H}=G;R.say('szarża w ziemię',{alt:Math.round(F.alt)});await R.sec(.6);B.key('KeyZ');await R.sec(.35);R.kadr('szarza');await R.until(()=>F.landed,5);R.kadr('uderzenie');await R.sec(.15);R.kadr('fala');await R.sec(1.2);R.kadr('krater');R.hold('KeyW');await R.sec(2.5);R.hold();return {landed:F.landed?.n}}}};
