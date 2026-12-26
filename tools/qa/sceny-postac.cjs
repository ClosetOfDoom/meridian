'use strict';
/* Sceny postaci (SCENY=./sceny-postac.cjs node tools/qa/nagraj.cjs "<url>/?dev=1" <scena> plik.mp4): sam Meridian, bez HUD, bloomu i cząstek,
   kamera inspekcyjna z motion/director.js. Czas rzeczywisty; tempo 25% tylko tam, gdzie scena to ogłasza. */
const start=async()=>{const b=R.P('SARGA'),sun=b.sun||G.sunDir,V=R.V;let best=null,bs=1e9;
 // równa polana: najmniejsze przewyższenie i bez kolizji na 260 j. kursu
 for(let i=0;i<700;i++){const n=sun.clone().add(V(Math.cos(i*2.4)*.03*i**.5,Math.sin(i*1.7)*.03*i**.5,Math.sin(i*2.4)*.03*i**.5)).normalize(),a=V().crossVectors(n,V(0,1,0)).normalize(),q=V().crossVectors(n,a);
  for(let j=0;j<6;j++){const t=a.clone().multiplyScalar(Math.cos(j*1.047)).addScaledVector(q,Math.sin(j*1.047));let up=0,p=null,lo=1e9;for(let r=-20;r<=520;r+=12){const h=F.heightAt(b,n.clone().addScaledVector(t,r/b.R).normalize());lo=Math.min(lo,h);if(p!=null)up+=Math.abs(h-p);p=h}
   if(lo-b.R<14)continue;let hit=0;const c=b.col||[],P=n.clone().multiplyScalar(b.R).add(b.ctr);for(let k=0;k<c.length;k+=5){const x=V(c[k],c[k+1],c[k+2]).sub(P),f=x.dot(t);if(f<-60||f>560)continue;x.addScaledVector(t,-f);x.addScaledVector(n,-x.dot(n));if(x.length()<c[k+3]+48)hit++}
   const s=up+hit*25;if(s<bs){bs=s;best={n,to:n.clone().addScaledVector(t,900/b.R).normalize().multiplyScalar(b.R).add(b.ctr),up,hit}}}}
 window.TOR=best;R.say('tor',{suma:Math.round(best.up),przeszkody:best.hit});F.restorePos({pl:b.n,rel:best.n.clone().multiplyScalar(1.02).toArray(),landed:true,h:1});G.S.hover=false;await R.until(()=>F.landed===b,30);await R.sec(6,k=>B.turn(best.to,.08*k));
 window.CISZA=()=>{const z=F.life.zone;for(const o of [...(z?.people||[]),...(z?.sky?.actors||[])])if(o.hostile)o.hostile=false};
 window.KURS=k=>{CISZA();if(!(window.PORA>G.S.t)){__DIR.hour(10);window.PORA=G.S.t+2}/* pora dnia stoi: postać ma być widać do końca */B.turn(TOR.to,.06*k)};
 __DIR.hud(false);__DIR.fx(false)};
const L=['start na równej polanie dziennej strony SARGI','drapieżniki nie atakują','HUD, bloom i cząstki wyłączone, kamera inspekcyjna (tryb ?dev=1)'];
module.exports={
 minuta:{opis:'minuta samego Meridiana: postój, chód, bieg, sprint, hamowanie, zwroty, dobycie miecza, kombinacje cięć, schowanie',ulatwienia:L,przygotuj:start,graj:async()=>{const go=(t,...k)=>{R.hold(...k);return R.sec(t,KURS)},cut=async(n,g=.34)=>{for(let i=0;i<n;i++){await R.click(0,50);await R.sec(g,KURS)}};
  __DIR.view('bok');R.say('postój');await go(4);R.say('chód');await go(6,'KeyW','ControlLeft');R.say('bieg');await go(6,'KeyW');R.say('sprint');await go(4,'KeyW','ShiftLeft');R.say('hamowanie');await go(2);
  __DIR.view('skos');R.say('chód');await go(4,'KeyW','ControlLeft');R.say('zawrót w biegu');await go(2,'KeyW');await go(2.4,'KeyS');await go(1.6);
  R.say('miecz: dobycie');B.key('Digit1');await R.sec(1.4,KURS);R.say('kombinacja 1');await cut(4);await go(1.6);__DIR.view('przod');R.say('kombinacja 2');await cut(5,.3);await go(1.8);
  __DIR.view('bok');R.say('cięcie z biegu');await go(1.6,'KeyW');await cut(3,.3);await go(1.4,'KeyW');await go(2.4);R.say('postawa');await go(3);return {pl:F.landed?.n}}},
 krok25:{opis:'chód, bieg i sprint z boku w tempie 25%, z pomiarem podeszew',ulatwienia:[...L,'tempo 25%'],przygotuj:start,graj:async()=>{__DIR.view('stopy');await __DIR.sole(true);document.getElementById('stopy').style.visibility='visible';const go=(t,...k)=>{R.hold(...k);return R.sec(t,KURS)};
  for(const [n,k] of [['chód',['KeyW','ControlLeft']],['bieg',['KeyW']],['sprint',['KeyW','ShiftLeft']]]){R.say(n);await go(1.5,...k);R.speed=.25;await go(7,...k);R.speed=1}R.say('postój');await go(3);return {}}},
};
