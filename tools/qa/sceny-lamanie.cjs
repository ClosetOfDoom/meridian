'use strict';
/* Łamanie świata (SCENY=./sceny-lamanie.cjs node tools/qa/nagraj.cjs <url> <scena> plik.mp4). Egzemplarz szukany w bazie rekwizytów planety,
   bohater staje przed nim (ustawione przed nagraniem), reszta to zwykłe klawisze i mysz. */
const pomoc=()=>{
 // najbliższy bohaterowi egzemplarz rodzaju n: {p podstawa, r promień, h wysokość}
 window.REKW=(b,n,min=0)=>{const c=b.pcol,l=[];for(let i=0;i<c.length/5;i++){if(b.ci[i*3+2]!==n||!(c[i*5+3]>0))continue;const p=R.V(c[i*5],c[i*5+1],c[i*5+2]),d=R.dist(p);if(d>min)l.push({p,r:c[i*5+3],h:c[i*5+4],d})}l.sort((a,b)=>a.d-b.d);return l};
 window.STAN=(b,q,odl)=>{const {H}=G,n=q.p.clone().sub(b.ctr).normalize(),sd=F.sunDir||G.sunDir,t=R.V().crossVectors(n,sd).normalize();if(t.lengthSq()<.5)t.set(1,0,0).projectOnPlane(n).normalize();const d=n.clone().multiplyScalar(b.R).addScaledVector(t,q.r+odl).normalize();
  const h=F.heightAt(b,d);H.pos.copy(b.ctr).addScaledVector(d,h+3);H.gv.set(0,0,0);H.spd=0;G.S.hover=false;const f=q.p.clone().sub(H.pos);f.addScaledVector(d,-f.dot(d)).normalize();H.q.setFromUnitVectors(R.V(0,0,1),f);F.hd?.copy(f)};
 window.LAD=async(b,n,odl,dzien=true)=>{const s=G.sunDir,l=[];const c=b.pcol;for(let i=0;i<c.length/5;i++)if(b.ci[i*3+2]===n&&c[i*5+3]>0){const p=R.V(c[i*5],c[i*5+1],c[i*5+2]),u=p.clone().sub(b.ctr).normalize();const k=u.dot(b.sun||s);if(k>.35&&k<.8)l.push({p,r:c[i*5+3],h:c[i*5+4]})}
  l.sort((a,b)=>Math.abs(a.h-60)-Math.abs(b.h-60));const q=l[0];STAN(b,q,odl);await R.sec(1.2);STAN(b,q,odl);await R.until(()=>F.landed,6);await R.sec(1.2,()=>B.turn(q.p,.2));return q}};
const scena=(swiat,rodzaj,odl,opis)=>({opis,ulatwienia:['bohater ustawiony przy egzemplarzu przed nagraniem'],
 przygotuj:`async()=>{(${pomoc})();const b=R.P('${swiat}');await R.until(()=>b.propSrc?.${rodzaj},60);await F.breakage.load();window.Q=await LAD(b,'${rodzaj}',${odl});B.key('Digit1');await R.sec(1.5)}`,
 graj:`async()=>{const s=F.breakage.st,q=window.Q;R.say('przed',{d:Math.round(R.dist(q.p)),h:Math.round(q.h),fizyka:F.breakage.physics});R.kadr('${rodzaj}-0-przed');await R.sec(.4,()=>B.turn(q.p,.2));
  await R.click(0,50);for(const [i,t] of [.45,.5,.6,.7,.8,1.2,2].entries()){await R.sec(t);R.kadr('${rodzaj}-'+(i+1))}
  R.say('po',{...s,zywe:F.breakage.live.map(x=>x.kind+(x.body?'*':'')).join(' ')});return {...s}}`});
module.exports={
 drzewo:scena('ZIELONA','tree',9,'jedno cięcie: drzewo pęka na wysokości klingi i pada w kierunku ciosu'),
 glaz:scena('ZIELONA','boulder',9,'głaz rozpada się na bryły'),
 filar:scena('PIASKOWA','pillar',9,'filar pęka i się wali'),
 krysztal:scena('LODOWA','crystal',9,'kryształ lodu rozpada się na odłamki'),
 grzyb:scena('ZIELONA','mushroom',9,'grzyb pęka')};
