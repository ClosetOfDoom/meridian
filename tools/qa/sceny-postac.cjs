'use strict';
/* Sceny postaci (SCENY=./sceny-postac.cjs node tools/qa/nagraj.cjs "<url>/?dev=1" <scena> plik.mp4): sam Meridian, bez HUD, bloomu i cząstek,
   kamera inspekcyjna z motion/director.js. Czas rzeczywisty; tempo 25% tylko tam, gdzie scena to ogłasza. */
const start=async()=>{const b=R.P('SARGA'),sun=b.sun||G.sunDir,V=R.V;let best=null,bs=1e9;
 // równa polana: najmniejsze przewyższenie i bez kolizji na 260 j. kursu
 for(let i=0;i<700;i++){const n=sun.clone().add(V(Math.cos(i*2.4)*.03*i**.5,Math.sin(i*1.7)*.03*i**.5,Math.sin(i*2.4)*.03*i**.5)).normalize(),a=V().crossVectors(n,V(0,1,0)).normalize(),q=V().crossVectors(n,a);
  for(let j=0;j<6;j++){const t=a.clone().multiplyScalar(Math.cos(j*1.047)).addScaledVector(q,Math.sin(j*1.047));let up=0,p=null,lo=1e9;for(let r=-20;r<=520;r+=12){const h=F.heightAt(b,n.clone().addScaledVector(t,r/b.R).normalize());lo=Math.min(lo,h);if(p!=null)up+=Math.abs(h-p);p=h}
   if(lo-b.R<14)continue;let hit=0;const c=b.col||[],P=n.clone().multiplyScalar(b.R).add(b.ctr);for(let k=0;k<c.length;k+=5){const x=V(c[k],c[k+1],c[k+2]).sub(P),f=x.dot(t);if(f<-60||f>560)continue;x.addScaledVector(t,-f);x.addScaledVector(n,-x.dot(n));if(x.length()<c[k+3]+48)hit++}
   const s=up+hit*25;if(s<bs){bs=s;best={n,to:n.clone().addScaledVector(t,900/b.R).normalize().multiplyScalar(b.R).add(b.ctr),up,hit}}}}
 window.TOR=best;R.say('tor',{suma:Math.round(best.up),przeszkody:best.hit});F.restorePos({pl:b.n,rel:best.n.clone().multiplyScalar(1.02).toArray(),landed:true,h:1});G.S.hover=false;await R.until(()=>F.landed===b,30);__DIR.hour(10);await R.sec(6,k=>B.turn(best.to,.08*k));
 window.CISZA=()=>{if(!(window.PORA>G.S.t)){__DIR.hour(10);window.PORA=G.S.t+2}/* pora dnia stoi: postać ma być widać do końca */const z=F.life.zone;for(const o of [...(z?.people||[]),...(z?.sky?.actors||[])])if(o.hostile)o.hostile=false};
 window.KURS=k=>{CISZA();B.turn(TOR.to,.06*k)};setInterval(CISZA,500);
 /* wersja gry sprzed sprintu nie ma tych narzędzi: ta sama kamera i to samo ukrywanie efektów ustawione ze sceny (porównania przed/po) */
 if(!__DIR.view){const K={bok:[1,0,.28,17],przod:[0,1,.2,17],tyl:[0,-1,.2,17],skos:[.72,.72,.3,18],stopy:[1,0,.05,8]};let w=null;const f=V(),r=V(),u=V(),t=V();
  __DIR.view=n=>{w=K[n]||null;R.cam=w?c=>{u.copy(G.H.pos).sub(b.ctr).normalize();f.set(0,0,1).applyQuaternion(G.heroModel.getWorldQuaternion(new G.THREE.Quaternion()));f.addScaledVector(u,-f.dot(u)).normalize();r.crossVectors(u,f);t.copy(G.H.pos).addScaledVector(u,w[3]<10?0:3.6);c.position.copy(t).addScaledVector(r,w[0]*w[3]).addScaledVector(f,w[1]*w[3]).addScaledVector(u,w[2]*w[3]);c.up.copy(u);c.lookAt(t);c.fov=50}:null};
  __DIR.fx=on=>{if(on)return;const sky=new Set(window.__skyAll||[]);setInterval(()=>{for(const p of G.composer.passes)if(p.strength!==undefined&&p.threshold!==undefined)p.enabled=false;G.scene.traverse(o=>{if((o.isPoints||o.isSprite)&&!sky.has(o))o.visible=false})},120)};__DIR.sole=async()=>{}}
 __DIR.hud(false);__DIR.fx(false)};
const kosmos=async()=>{F.landed=null;const b=R.P('NEMEA'),n=(b.sun||G.sunDir).clone().add(R.V(.3,.5,.1)).normalize(),p=R.at(b,n,1.9);R.place(p,p.clone().add(R.V().crossVectors(n,R.V(0,1,0)).normalize().multiplyScalar(900)),true);await R.sec(3);window.KURS=()=>{};__DIR.hud(false)};
const L=['start na równej polanie dziennej strony SARGI','drapieżniki nie atakują','HUD, bloom i cząstki wyłączone, kamera inspekcyjna (tryb ?dev=1)'];
module.exports={
 minuta:{opis:'minuta samego Meridiana: postój, chód, bieg, sprint, hamowanie, zwroty, dobycie miecza, kombinacje cięć, schowanie',ulatwienia:L,przygotuj:start,graj:async()=>{const go=(t,...k)=>{R.hold(...k);return R.sec(t,KURS)},cut=async(n,g=.34)=>{for(let i=0;i<n;i++){await R.click(0,50);await R.sec(g,KURS)}};
  __DIR.view('bok');R.say('postój');await go(4);R.say('chód');await go(6,'KeyW','ControlLeft');R.say('bieg');await go(6,'KeyW');R.say('sprint');await go(4,'KeyW','ShiftLeft');R.say('hamowanie');await go(2);
  __DIR.view('skos');R.say('chód');await go(4,'KeyW','ControlLeft');R.say('zawrót w biegu');await go(2,'KeyW');await go(2.4,'KeyS');await go(1.6);
  R.say('miecz: dobycie');B.key('Digit1');await R.sec(1.4,KURS);R.say('kombinacja 1');await cut(4);await go(1.6);__DIR.view('przod');R.say('kombinacja 2');await cut(5,.3);await go(1.8);
  __DIR.view('bok');R.say('cięcie z biegu');await go(1.6,'KeyW');await cut(3,.3);await go(1.4,'KeyW');await go(2.4);R.say('postawa');await go(3);return {pl:F.landed?.n}}},
 krok25:{opis:'chód, bieg i sprint z boku w tempie 25%, z pomiarem podeszew',ulatwienia:[...L,'tempo 25%'],przygotuj:start,graj:async()=>{__DIR.view('stopy');await __DIR.sole(true);document.getElementById('stopy').style.visibility='visible';const go=(t,...k)=>{R.hold(...k);return R.sec(t,KURS)};
  for(const [n,k] of [['chód',['KeyW','ControlLeft']],['bieg',['KeyW']],['sprint',['KeyW','ShiftLeft']]]){R.say(n);await go(1.5,...k);R.speed=.25;await go(7,...k);R.speed=1}R.say('postój');await go(3);return {}}},
 kierunki:{opis:'chód i bieg w ośmiu kierunkach przy celowaniu: barki na cel, nogi w stronę ruchu',ulatwienia:L,przygotuj:start,graj:async()=>{B.key('Digit1');__DIR.view('skos');B.btn(2,true);await R.sec(1);
  for(const [n,...k] of [['przód','KeyW'],['przód-prawo','KeyW','KeyD'],['prawo','KeyD'],['tył-prawo','KeyS','KeyD'],['tył','KeyS'],['tył-lewo','KeyS','KeyA'],['lewo','KeyA'],['przód-lewo','KeyW','KeyA']]){R.say(n);R.hold(...k);await R.sec(2,CISZA)}R.hold();B.btn(2,false);await R.sec(1.5);return {}}},
 zwroty:{opis:'sprint, hamowanie, zawroty 180°, ruszanie; drugi przebieg w tempie 25%',ulatwienia:[...L,'druga połowa w tempie 25%'],przygotuj:start,graj:async()=>{__DIR.view('bok');const go=(t,...k)=>{R.hold(...k);return R.sec(t,CISZA)};
  for(const v of [1,.25]){const T=v===1?1:2.2;R.say(v===1?'tempo 1x':'tempo 0,25x');R.speed=1;await go(1.8,'KeyW','ShiftLeft');R.speed=v;await go(1.3*T);await go(.9*T,'KeyW');await go(.9*T,'KeyS');await go(.9*T,'KeyW');await go(1.2*T)}R.speed=1;return {}}},
 skoki:{opis:'skok z miejsca, z biegu, naładowany; lądowania w tempie 1x i 25%',ulatwienia:[...L,'ostatnie lądowanie w tempie 25%'],przygotuj:start,graj:async()=>{__DIR.view('bok');const jump=async(ms=80)=>{B.down('Space');await R.sec(ms/1000);B.up('Space')},down=()=>R.until(()=>F.landed&&(F.ja||0)<.05,9);
  R.say('z miejsca');await jump();await R.sec(.3);await down();await R.sec(1);R.say('z biegu');R.hold('KeyW');await R.sec(1.5,KURS);await jump();await R.sec(.3);await down();await R.sec(1.2,KURS);R.hold();await R.sec(1);
  R.say('tempo 25%');await jump();R.speed=.25;await R.sec(1.5);await down();await R.sec(3);R.speed=1;return {ja:F.ja}}},
 miecz:{opis:'miecz: lekkie combo, ciężkie, naładowane; potem combo w tempie 25%',ulatwienia:['bez HUD, efekty włączone',L[0],L[1],'ostatnie combo w tempie 25%'],przygotuj:start,graj:async()=>{__DIR.fx(true);__DIR.view('skos');B.key('Digit1');await R.sec(1.6,CISZA);
  R.say('combo');for(let i=0;i<4;i++){await R.click(0,50);await R.sec(.34)}await R.sec(1.6);R.say('naładowane');B.btn(0,true);await R.sec(1.5);B.btn(0,false);await R.sec(2.4);
  __DIR.view('przod');R.say('combo 25%');R.speed=.25;for(let i=0;i<3;i++){await R.click(0,200);await R.sec(1.4)}await R.sec(4);R.speed=1;return {}}},
 luk:{opis:'łuk: naciąg, celowanie, strzał, powrót; także w ruchu; ostatni strzał w tempie 25%',ulatwienia:['bez HUD, efekty włączone',L[0],L[1],'ostatni strzał w tempie 25%'],przygotuj:start,graj:async()=>{__DIR.fx(true);B.key('Digit2');await R.sec(1.4,CISZA);
  const shot=async(v,t=1)=>{__DIR.view(v);B.btn(2,true);await R.sec(.5*t);B.btn(0,true);await R.sec(1.1*t);B.btn(0,false);await R.sec(.9*t);B.btn(2,false);await R.sec(.7*t)};
  R.say('bok');await shot('bok');R.say('skos');await shot('skos');R.say('w ruchu');R.hold('KeyA');await shot('przod');R.hold();R.say('tempo 25%');R.speed=.25;await shot('bok',3);R.speed=1;return {}}},
 promien:{opis:'promień słoneczny z dłoni: ładowanie, strzał, odrzut, koniec; drugi raz w tempie 25%',ulatwienia:['bez HUD, efekty włączone',L[0],L[1],'drugi strzał w tempie 25%'],przygotuj:start,graj:async()=>{__DIR.fx(true);B.key('Digit3');await R.sec(1.2,CISZA);
  const shot=async(v,t)=>{__DIR.view(v);B.btn(2,true);await R.sec(.4*t);B.btn(0,true);await R.until(()=>F.W.lz||F.W.lzK>=1,6*t);await R.sec(.25*t);B.btn(0,false);const ok=await R.until(()=>F.W.lz,2*t);R.say('strzał',{ok});await R.until(()=>!F.W.lz,4*t);await R.sec(.5*t);B.btn(2,false);await R.sec(.8*t)};
  R.say('skos');await shot('skos',1);R.say('tempo 25%');R.speed=.25;await shot('bok',3);R.speed=1;return {}}},
 lot:{opis:'zawis, przelot, przechyły, dopalacz, hamowanie, unik',ulatwienia:['start ustawiony na orbicie NEMEI','bez HUD'],przygotuj:kosmos,graj:async()=>{const m=(t,x,y,...k)=>{R.hold(...k);return R.sec(t,h=>B.mouse(x*h,y*h))};__DIR.view('skos');
  R.say('zawis');await m(2.5,0,0);R.say('przelot');await m(2.5,0,0,'KeyW');__DIR.view('tyl');R.say('przechył w lewo');await m(2,-9,0,'KeyW');R.say('przechył w prawo');await m(2.4,9,0,'KeyW');__DIR.view('bok');R.say('dopalacz');await m(3,0,0,'KeyW','ShiftLeft');R.say('hamowanie');await m(2.4,0,0,'KeyS');
  __DIR.view(null);R.say('kamera gry');await m(3,4,0,'KeyW');await m(3,-5,1,'KeyW','ShiftLeft');await m(2,0,0);return {}}},
 pierscien:{opis:'pierścień lotu zmienia się w tarczę i wraca, w locie i na ziemi; potem w tempie 25%',ulatwienia:['start ustawiony na orbicie NEMEI','bez HUD','ostatnia przemiana w tempie 25%'],przygotuj:kosmos,graj:async()=>{const t=async(v,k)=>{__DIR.view(v);await R.sec(.7*k);B.down('KeyF');await R.sec(1.8*k);B.up('KeyF');await R.sec(1.6*k)};
  R.say('przód');await t('przod',1);R.say('skos');await t('skos',1);R.say('tempo 25%');R.speed=.25;await t('przod',3);R.speed=1;return {}}},
};
