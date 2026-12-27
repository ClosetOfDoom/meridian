'use strict';
/* Decyzje wrogów (motion/foe-mind.js, płaszczki, bestie, statki) mierzone w prawdziwej pętli gry.
   node test/walka/wrogowie.cjs http://127.0.0.1:4173/ [pary ziarno@hz] [części: walka,tempo,niebo]
   Bez argumentów trzy pary: 1@30, 2@60, 3@120. Pełna macierz: „pelna” zamiast listy par (ok. 3 razy dłużej).
   Drapieżnik: podejście nisko, krążenie, skok z dystansu, odwrót po ranie. Zbir: dystans, krok w bok i zasłona z opóźnieniem, wykorzystanie chybienia.
   Ciężki: długi zamach, odporność na lekkie trafienie, czas odsłonięcia. Czwórka: najwyżej dwie zapowiedzi naraz, nikt nie stoi, nikt nie wchodzi w bohatera.
   Wzrok: kąt, budynek, ostatnie znane miejsce, powrót. Tempo obrażeń stojącego bohatera jak przed zmianą (149 HP/min). */
const {open}=require('../flota/lib.cjs');
const ARG=process.argv[3]||'1@30,2@60,3@120',PAIRS=(ARG==='pelna'?[1,2,3].flatMap(a=>[30,60,120].map(b=>a+'@'+b)):ARG.split(',')).map(x=>x.split('@').map(Number)),SEEDS=[...new Set(PAIRS.map(x=>x[0]))],PART=(process.argv[4]||'walka,tempo,niebo').split(',');
let fail=0;const ok=(c,m,x)=>{console.log((c?'PASS ':'FAIL ')+m+(x!==undefined&&!c?'  '+JSON.stringify(x):''));if(!c)fail++};
(async()=>{const s=await open(process.argv[2]),p=s.p;
 try{
  await p.waitForFunction(()=>F.cast?.ready,null,{timeout:120000});
  await p.evaluate(()=>{const {S,H,THREE:T}=G,V=(...a)=>new T.Vector3(...a),W=F.W;const Z=window.Z=()=>F.life.zone;
   const lp=()=>H.pos.clone().applyMatrix4(Z().frame.clone().invert());
   const put=(x,z)=>{const b=F.landed,q=V(x,0,z).applyMatrix4(Z().frame).sub(b.ctr).normalize();H.pos.copy(b.ctr).addScaledVector(q,F.heightAt(b,q)+1);H.gv.setScalar(0);H.spd=0;F.gy=undefined;F.ja=F.jv=0};
   const face=(x,z)=>{const l=lp(),d=V(x-l.x,0,z-l.z).transformDirection(Z().frame);F.hd.copy(d)};
   window.land=i=>{F.life.travel(i);step(225,30);F.life.hour(12);step(10,60);if(F.landed!==F.life.worlds[i])throw Error('lądowanie')};
   const quiet=()=>{for(const o of Z().sky.actors)o.hostile=false};
   // n wrogów danego rodzaju przed bohaterem w punkcie x,z; pozostali poza grą
   const wild=(n,x,z,at)=>{const z0=Z();quiet();if(z0.raid)z0.raid.time=0;step(2,60);for(const o of z0.people)if(!o.person)o.hp=0;put(x,z);step(1,60);
    const r=z0.people.filter(o=>o.hostile&&!o.raid).slice(0,n);r.forEach((o,i)=>{const q=at(i);Object.assign(o,{hp:3,x:q[0],z:q[1],yaw:Math.atan2(x-q[0],z-q[1]),home:{x:q[0],z:q[1]},cool:0,warn:0,stun:0,scare:0,fear:0,poise:0,dth:null,mode:'rest',mt:1e9,down:0});o.mind=undefined});return r};
   const raid=(n,x,z,at,pick)=>{const z0=Z();quiet();if(z0.raid)z0.raid.time=0;for(const o of z0.people)if(!o.person)o.hp=0;put(0,24);S.hp=100;step(4,60);z0.site.safe=false;z0.site.occupied=true;put(0,24);step(1,60);
    dispatchEvent(new KeyboardEvent('keydown',{code:'Digit7'}));step(1,60);let r=Z().people.filter(o=>o.raid&&o.hp>0);if(r.length!==4)throw Error('najazd '+r.length);if(pick)r=r.filter(pick);for(const o of Z().people)if(o.raid&&!r.slice(0,n).includes(o))o.hp=0;r=r.slice(0,n);put(x,z);
    r.forEach((o,i)=>{const q=at(i);o.x=q[0];o.z=q[1];o.yaw=Math.atan2(x-q[0],z-q[1]);o.mind=undefined});return r};
   // klatka: najazd trwa, bohater żyje; zwraca utracone HP. hold: bohater stoi w punkcie
   const tick=(hz,hold)=>{const r=Z().raid;if(r){r.time=45;r.breach=0}if(hold)put(hold[0],hold[1]);S.hp=100;step(1,hz);return 100-S.hp};
   const d=(o,l=lp())=>Math.hypot(o.x-l.x,o.z-l.z),V0=o=>Z().foes.view(o)||{};
   const hitBy=(o,amount)=>F.damage.apply(o,{amount,type:'blade',dir:o.world.clone().sub(H.pos).normalize()});
   const seed=n=>Z().foes.seed(n);
   window.E={
    drapieznik(sd,hz){const o=wild(1,0,170,()=>[-14,204])[0];seed(sd);const R={warnMin:9,low:0,turn:0,hits:0,strike:[],from:[],near:99,leap:0};let a0=null,w=0,run=0,t0=0;
     for(let i=0;i<20*hz;i++){const l0=d(o),h=tick(hz,[0,170]),l=lp(),L=d(o,l);if(!o.mind)continue;const a=Math.atan2(o.x-l.x,o.z-l.z);if(a0!==null&&!o.warn&&L>13&&L<34)R.turn+=Math.abs(Math.atan2(Math.sin(a-a0),Math.cos(a-a0)));a0=a;if(o.low>.4&&L>15&&!o.warn)R.low+=1/hz;R.near=Math.min(R.near,L);
      if(o.warn>0){if(!w)R.from.push(+l0.toFixed(1));w+=1/hz;R.leap=Math.max(R.leap,(l0-L)*hz)}else if(w){R.warnMin=Math.min(R.warnMin,w);R.strike.push(+L.toFixed(1));w=0}if(h>5)R.hits++}
     // rana: odskok, potem powrót do walki
     o.cool=2;const b=d(o);hitBy(o,2.4);let far=0;for(let i=0;i<1.8*hz;i++){tick(hz,[0,170]);far=Math.max(far,d(o))}R.back=+(far-b).toFixed(1);let again=0;for(let i=0;i<10*hz&&!again;i++){tick(hz,[0,170]);if(o.warn>0)again=i/hz}R.again=again;return R},
    zbir(sd,hz){const o=raid(1,0,70,()=>[0,96],q=>!q.heavy&&(q.id===101||q.id===102))[0];seed(sd);const R={role:0,near:99,strike:[],evade:0,block:0,none:0,delay:9,swings:0,moved:0};let w=0;
     for(let i=0;i<9*hz;i++){tick(hz,[0,70]);R.role=V0(o).role;R.near=Math.min(R.near,d(o));if(o.warn>0)w=1;else if(w){w=0;R.strike.push(+d(o).toFixed(1))}}
     // 14 widocznych zamachów w stronę zbira w zasięgu: reakcja po chwili i nie zawsze
     for(let k=0;k<14;k++){let g=0;while((o.warn>0||V0(o).act||d(o)>19||o.mind.evCd>0)&&g++<8*hz){o.cool=Math.max(o.cool,1);tick(hz,[0,70])}const l=lp();face(o.x,o.z);W.swing=.48;R.swings++;let got='',x0=o.x,z0=o.z;
      for(let i=0;i<.6*hz;i++){W.swing=Math.max(1e-3,.48-i/hz);o.cool=Math.max(o.cool,.6);face(o.x,o.z);tick(hz,[0,70]);const a=V0(o).act;if(!got&&(a==='evade'||a==='block')){got=a;R.delay=Math.min(R.delay,(i+1)/hz)}}
      W.swing=0;if(got==='evade')R.moved=Math.max(R.moved,Math.hypot(o.x-x0,o.z-z0));R[got||'none']++;for(let i=0;i<1.2*hz;i++){o.cool=Math.max(o.cool,.6);tick(hz,[0,70])}}
     // chybiony cios poza zasięgiem: część zbirów natychmiast wchodzi
     R.punish=0;for(let k=0;k<8;k++){for(let i=0;i<3*hz&&(o.warn>0||V0(o).act||o.cool>1.2||d(o)>22);i++)tick(hz,[0,70]);const c=Z().foes.stats.punish;o.cool=1;W.swing=.1;tick(hz,[0,70]);W.swing=0;tick(hz,[0,70]);for(let i=0;i<.5*hz;i++)tick(hz,[0,70]);R.punish+=Z().foes.stats.punish-c}
     return R},
    ciezki(sd,hz){const o=raid(1,0,70,()=>[0,96],q=>q.id===100)[0];seed(sd);const R={role:0,warn:0,still:0,strike:[],spd:0};let w=0,st=0,ps=null;
     for(let i=0;i<12*hz;i++){const x=o.x,z=o.z;tick(hz,[0,70]);R.role=V0(o).role;const v=Math.hypot(o.x-x,o.z-z)*hz;R.spd=Math.max(R.spd,v);if(o.warn>0)w+=1/hz;else if(w){R.warn=w;w=0;R.strike.push(+d(o).toFixed(1))}if(V0(o).act==='recover'){st+=1/hz;R.still=Math.max(R.still,st)}else st=0}
     // lekkie trafienie nie przerywa zamachu, ciężkie i drugie z serii przerywa
     const wind=()=>{for(let i=0;i<9*hz&&!(o.warn>.4&&o.warn<.9);i++)tick(hz,[0,70]);return o.warn>0};
     if(wind()){hitBy(o,2);tick(hz,[0,70]);R.light=o.warn>0;o.hp=4;o.mind.hp=4}for(let i=0;i<4*hz&&o.warn>0;i++)tick(hz,[0,70]);for(let i=0;i<2*hz;i++)tick(hz,[0,70]);
     if(wind()){o.stagT=-9;hitBy(o,3);hitBy(o,3);tick(hz,[0,70]);R.heavy=!(o.warn>0)}return R},
    grupa(sd,hz){const f=raid(4,0,70,i=>[(i-1.5)*9,100]);seed(sd);const R={warnMax:0,idle:0,near:99,over:0,att:[0,0,0,0],hp:0,gap:0,wmin:9};const idle=[0,0,0,0],w=[0,0,0,0],ref=f.map(o=>[o.x,o.z]);let ang=0,n=0;const T0=3,T1=33;
     for(let i=0;i<T1*hz;i++){const h=tick(hz,[0,70]);if(i<T0*hz){f.forEach((o,k)=>{w[k]=o.warn>0?w[k]+1/hz:0});continue} /* zapowiedź w toku na początku pomiaru liczy się od swojego startu */if(h>.5)R.hp+=h;let c=0;f.forEach((o,k)=>{const L=d(o);R.near=Math.min(R.near,L);if(L<8.6)R.over+=1/hz;if(o.warn>0){c++;w[k]+=1/hz}else{if(w[k]){R.att[k]++;R.wmin=Math.min(R.wmin,w[k])}w[k]=0}
       const busy=o.warn>0||V0(o).act==='recover'||o.stun>0;if(busy||Math.hypot(o.x-ref[k][0],o.z-ref[k][1])>.8){idle[k]=0;ref[k]=[o.x,o.z]}else{idle[k]+=1/hz;R.idle=Math.max(R.idle,idle[k])}});R.warnMax=Math.max(R.warnMax,c);
      const A=f.map(o=>Math.atan2(o.x,o.z-70)).sort((a,b)=>a-b);let g=0;for(let k=0;k<4;k++)g=Math.max(g,k<3?A[k+1]-A[k]:A[0]+2*Math.PI-A[3]);ang+=g;n++}
     R.gap=+(ang/n*57.3).toFixed(0);R.hp=Math.round(R.hp*60/(T1-T0));return R},
    wzrok(sd,hz){const z=Z(),R={};
     // za plecami 60 j. dalej nie widzi, z przodu widzi; trafiony sojusznik nie jest potrzebny
     let o=wild(1,0,170,()=>[0,230])[0];o.home={x:0,z:230};o.yaw=0;for(let i=0;i<1.2*hz;i++){o.yaw=0;tick(hz,[0,170])}R.behind=V0(o).st;for(let i=0;i<.8*hz;i++){o.yaw=Math.PI;tick(hz,[0,170])}R.front=V0(o).st;
     // dom: bohater za ścianą, wróg po drugiej stronie; najpierw się widzą
     const h=z.vill.homes.map(q=>({x:q.x,z:q.z,r:11.86*q.sc})).filter(q=>Math.hypot(q.x,q.z)<105).sort((a,b)=>b.r-a.r)[0],l=Math.hypot(h.x,h.z),ux=h.x/l,uz=h.z/l,A=[h.x-ux*(h.r+9),h.z-uz*(h.r+9)],B=[h.x+ux*(h.r+9),h.z+uz*(h.r+9)],C=[A[0]+uz*24,A[1]-ux*24];
     o=wild(1,C[0],C[1],()=>[A[0]-ux*10,A[1]-uz*10])[0];o.cool=99;for(let i=0;i<1.2*hz;i++){o.cool=99;tick(hz,C)}R.sees=V0(o).st;
     // bohater znika za domem; wróg trzymany na miejscu, dopóki nie zgubi wzroku, potem działa sam
     o.mind.seeT=0;for(let i=0;i<1.1*hz;i++){o.x=A[0];o.z=A[1];o.cool=99;tick(hz,B)}R.lost=V0(o).st;const m=o.mind,d0=Math.hypot(o.x-m.lx,o.z-m.lz);let best=d0,back='',seen=false;R.lkp=Math.hypot(m.lx-C[0],m.lz-C[1])<8;
     for(let i=0;i<9*hz;i++){tick(hz,B);if(o.mind.see)seen=true;if(V0(o).st==='szuka')best=Math.min(best,Math.hypot(o.x-m.lx,o.z-m.lz));if(V0(o).st==='spokój')back='spokój'}R.d0=+d0.toFixed(1);R.best=+best.toFixed(1);R.end=back||(seen?'znalazł':V0(o).st);
     // wieść: tylko pierwszy widzi, drugi dowiaduje się od niego
     const q=wild(2,0,170,i=>i?[26,226]:[0,206]);q[1].yaw=0;let tell=0;for(let i=0;i<2.5*hz;i++){tick(hz,[0,170]);if(!tell&&/walka|szuka/.test(V0(q[1]).st))tell=i/hz}R.tell=+tell.toFixed(2);return R},
    ladowanie(sd,hz){const f=raid(4,0,70,i=>[(i-1.5)*5,92]);seed(sd);let react=0,all=0,first=9;for(let k=0;k<6;k++){for(let i=0;i<4*hz;i++){f.forEach(o=>o.cool=Math.max(o.cool,.8));tick(hz,[0,70])}const c=f.map(o=>o.mind.keep>0||V0(o).act==='block');f.forEach(o=>{o.mind.evCd=0});
      const got=new Set();for(let i=0;i<.9*hz;i++){const o=f[k%4];face(o.x,o.z);W.cK=.1+i/hz;f.forEach(o=>o.cool=Math.max(o.cool,.8));tick(hz,[0,70]);f.forEach((o,j)=>{if(!c[j]&&!got.has(j)&&(o.mind.keep>0||V0(o).act==='block')){got.add(j);first=Math.min(first,(i+1)/hz)}})}W.cK=0;all+=f.length;react+=got.size}return {react,all,first:+first.toFixed(2)}},
    stoi(sd,hz,kind,n,sec=30){const f=kind==='raid'?raid(n,0,70,i=>[(i-1.5)*8,98]):wild(n,0,170,i=>[(i-.5)*20,203]);seed(sd);let hp=0;for(let i=0;i<(sec+2)*hz;i++){const h=tick(hz,[0,kind==='raid'?70:170]);if(i>=2*hz&&h>.5)hp+=h}return Math.round(hp*60/sec)},
    koszt(){const f=raid(4,0,70,i=>[(i-1.5)*9,100]);const g=Z().people.filter(o=>o.hostile&&!o.raid).slice(0,4);g.forEach((o,i)=>{Object.assign(o,{hp:3,x:-20+i*12,z:44,yaw:0,cool:0,warn:0,stun:0,fear:0,dth:null,down:0});o.mind=undefined});const m=Z().foes,b=m.begin,st=m.step,out=[];let t=0,n=0;
     m.begin=(...a)=>{const q=performance.now();b(...a);t+=performance.now()-q};m.step=(...a)=>{const q=performance.now(),r=st(...a);t+=performance.now()-q;if(r)n++;return r};let c=0,k=0;
     for(let i=0;i<900;i++){t=n=0;tick(60,[0,70]);if(i>300){out.push(t);c+=n;k++}}m.begin=b;m.step=st;out.sort((a,b)=>a-b);return {foes:+(c/k).toFixed(1),avg:+(out.reduce((a,b)=>a+b,0)/out.length).toFixed(4),p95:+out[Math.floor(out.length*.95)].toFixed(3)}},
    // płaszczki PIASKOWEJ: nalot pojedynczo, ranna odlatuje
    manty(){const a=Z().sky.actors.filter(o=>o.i<3);a.forEach(o=>{o.hostile=true;o.tame=false;o.cool=0;o.mode='circle'});for(const o of Z().people)if(o.hostile)o.hp=0;let most=0,runs=0;const was=new Map();for(let i=0;i<30*25;i++){tick(30,[0,20]);const n=a.filter(o=>o.mode!=='circle').length;most=Math.max(most,n);for(const o of a){if(o.mode==='dive'&&was.get(o)!=='dive')runs++;was.set(o,o.mode)}}
     let o=null;for(let i=0;i<30*20&&!o;i++){tick(30,[0,20]);o=a.find(q=>q.mode==='warn')}const d0=o?.world.distanceTo(H.pos);if(o){Z().sky.harm(o,1);for(let i=0;i<60;i++)tick(30,[0,20])}return {n:a.length,most,runs,mode:o?.mode,d0:Math.round(d0),d1:Math.round(o?.world.distanceTo(H.pos))}}
   }});
  await p.evaluate(()=>land(0));
  if(PART.includes('walka'))for(const [sd,hz] of PAIRS){const tag=`[ziarno ${sd}, ${hz} Hz] `,run=(n,...a)=>p.evaluate(([n,a])=>E[n](...a),[n,[sd,hz,...a]]);let r=await run('drapieznik');
   ok(r.low>.6&&r.turn>.5,tag+`drapieżnik skrada się nisko i okrąża (${r.low.toFixed(1)} s, ${(r.turn*57.3).toFixed(0)}°)`,r);
   ok(r.from.length>=3&&Math.min(...r.from)>12&&Math.max(...r.from)<=22.5&&r.leap>25,tag+`skok z ${Math.min(...r.from)}–${Math.max(...r.from)} j., do ${r.leap.toFixed(0)} j./s`,r);
   ok(r.warnMin>=.88&&r.hits>=3&&r.strike.filter(x=>x<=13).length>=r.strike.length*.6&&r.near>8.9,tag+'zapowiedź ≥ 0,9 s, ląduje w zasięgu ostrza, nie w bohaterze',r);
   ok(r.back>8&&r.again>0,tag+`ranny odskakuje o ${r.back} j. i wraca po ${r.again.toFixed(1)} s`,r);
   r=await run('zbir');ok(r.role==='raider'&&r.near>8.9&&r.strike.length>=2&&r.strike.every(x=>x<=13),tag+'zbir: cios z obwodu zwarcia (≤ 13 j.), nie w bohaterze',r);
   ok(r.evade+r.block>=3&&r.none>=2&&r.delay>=.1&&(r.evade===0||r.moved>4),tag+`zbir na 14 zamachów: ${r.evade} uników, ${r.block} zasłon, ${r.none} bez reakcji, najszybciej po ${r.delay.toFixed(2)} s`,r);ok(r.punish>=1&&r.punish<8,tag+`chybienie wykorzystane ${r.punish}/8 razy`,r);
   r=await run('ciezki');ok(r.role==='heavy'&&r.warn>=.95&&r.still>=1&&r.spd<=17.5&&r.strike.every(x=>x<=13),tag+`ciężki: zamach ${r.warn.toFixed(2)} s, odsłonięty ${r.still.toFixed(2)} s, najwyżej ${r.spd.toFixed(0)} j./s`,r);
   ok(r.light===true&&r.heavy===true,tag+'ciężki: lekkie trafienie nie przerywa zamachu, seria ciężkich przerywa',r);
   r=await run('grupa');ok(r.warnMax<=2&&r.wmin>=.7,tag+`czwórka: najwyżej ${r.warnMax} zapowiedzi naraz, każda ≥ 0,7 s`,r);ok(r.idle<=1.5,tag+`czwórka: nikt nie stoi dłużej niż ${r.idle.toFixed(2)} s`,r);
   ok(r.over<.1&&r.near>8.6,tag+`czwórka: nikt w bohaterze (najbliżej ${r.near.toFixed(1)} j.)`,r);ok(r.att.every(x=>x>=1)&&r.gap<230,tag+`czwórka: atakuje każdy (${r.att}), otaczają bohatera (największa luka średnio ${r.gap}°)`,r);ok(r.hp>=90&&r.hp<=200,tag+`czwórka: ${r.hp} HP/min stojącego (przed zmianą 149)`,r);
   r=await run('wzrok');ok(r.behind==='spokój'&&r.front!=='spokój',tag+'wzrok: z tyłu z 60 j. nie zauważa, z przodu zauważa',r);ok(r.sees==='walka'&&r.lost==='szuka'&&r.lkp,tag+'budynek zasłania: wróg traci bohatera z oczu i pamięta ostatnie miejsce',r);ok(r.best<Math.max(8,r.d0*.6)&&r.end!=='szuka'&&r.end!=='walka',tag+`idzie sprawdzić (z ${r.d0} na ${r.best} j.), koniec: ${r.end}`,r);ok(r.tell>=.3&&r.tell<2,tag+`sojusznik dowiaduje się po ${r.tell} s`,r);
   r=await run('ladowanie');ok(r.react>=2&&r.react<r.all*.8&&r.first>=.33,tag+`widoczne ładowanie: reaguje ${r.react} z ${r.all} wrogów, najszybciej po ${r.first} s`,r)}
  if(PART.includes('tempo')){for(const [k,n] of [['raid',1],['raid',2],['wild',1],['wild',2]]){const q=[];for(const sd of SEEDS)q.push(await p.evaluate(a=>E.stoi(...a),[sd,60,k,n]));const a=q.reduce((x,y)=>x+y,0)/q.length;ok(a>=95&&a<=200,`tempo obrażeń stojącego, ${k==='raid'?'najeźdźcy':'drapieżniki'} ×${n}: ${Math.round(a)} HP/min (${q}; przed zmianą 140–149)`,q)}
  await p.evaluate(()=>land(1));const c=await p.evaluate(()=>E.koszt());ok(c.foes>=7&&c.avg<=.15,`koszt decyzji ${c.avg} ms na klatkę przy ${c.foes} wrogach (95%: ${c.p95} ms)`,c)}
  if(PART.includes('niebo')){
  await p.evaluate(()=>land(1));const m=await p.evaluate(()=>E.manty());ok(m.n===3&&m.most===1&&m.runs>=3,`trzy płaszczki: nalot zawsze pojedynczo, ${m.runs} nalotów w 25 s`,m);ok(m.mode==='circle'&&m.d1>m.d0,`ranna płaszczka przerywa nalot i odlatuje (${m.d0} → ${m.d1} j.)`,m);
  // przestrzeń: statki i bestia
  const f=await p.evaluate(()=>{const T=G.THREE,FL=F.fleet,H=G.H,O=new T.Vector3(-90000,60000,90000);F.landed=null;G.S.hover=true;const mk=(type,x,y=0,z=0,r=type==='freighter'?300:90)=>{const m=F.mkShip(r),P=O.clone().add(new T.Vector3(x,y,z));m.position.copy(P);const e=FL.register(m,undefined,{type,home:false,sim:true,respawn:1e9,ctl:()=>m.position.copy(P)});m.visible=true;e.pp.copy(P);e.nom.copy(P);return e},hero=(x,y=0,z=0)=>{H.pos.copy(O).add(new T.Vector3(x,y,z));H.spd=0;H.gv.setScalar(0)},drop=e=>{const i=F.ships.indexOf(e);if(i>=0)F.ships.splice(i,1);e.m.removeFromParent()},R={};
   hero(2500);const e=mk('fighter',0);step(6,60);FL.hit(e,1,e.m.position,'arrow','player');for(let i=0;i<60*16&&!(e.ai.s==='chase'&&i>60*12);i++){hero(2500);step(1,60)}R.state=e.ai.s;R.hold=Math.round(e.m.position.distanceTo(H.pos));
   // bohater podchodzi na 250 j. i trzyma się blisko
   e.ai.t=20;let g=0;const at=e.m.position.clone().add(new T.Vector3(250,0,0));for(let i=0;i<60*4;i++){H.pos.copy(at);H.spd=0;H.gv.setScalar(0);step(1,60);g=Math.max(g,e.m.position.distanceTo(H.pos))}R.away=Math.round(g);
   // inny statek na linii ognia: bez strzału
   // obie próby w pościgu (otarcie o przeszkodę nie kończy pościgu ucieczką); przeszkoda o promieniu 160 j.: za mała, by zepchnąć bohatera (300 j. go wypychało i linia strzału była inna niż zakładana)
   const salwy=n=>{let k=0;for(let i=0;i<n;i++){const q=FL.stats.tracers||0;e.ai.n=Math.min(e.ai.n,.05);e.ai.t=20;e.hp=99;e.ai.s='chase';H.pos.copy(at);H.spd=0;H.gv.setScalar(0);if(wall){wall.m.position.copy(e.pp).lerp(at,.5);wall.off.setScalar(0);wall.ov.setScalar(0);wall.pp.copy(wall.m.position);const P=wall.m.position.clone();wall.ctl=()=>wall.m.position.copy(P)}step(1,60);k+=(FL.stats.tracers||0)-q;R.push=Math.max(R.push||0,H.pos.distanceTo(at))}return k};
   let wall=mk('transport',0,0,0,160);R.shots=salwy(360);R.push=Math.round(R.push);drop(wall);wall=null;R.clear=salwy(180);drop(e);
   // frachtowiec: błysk ładowania, dopiero potem salwa
   hero(2500);const q=mk('freighter',0);step(6,60);FL.hit(q,1,q.m.position,'arrow','player');let wind=0,first=0;for(let i=0;i<60*8&&!first;i++){hero(2500);const n=FL.stats.tracers||0;const w=q.ai.wind>0;step(1,60);if(w)wind+=1/60;if((FL.stats.tracers||0)>n&&!first)first=(FL.stats.tracers||0)-n}R.wind=+wind.toFixed(2);R.salvo=first;drop(q);return R});
  ok(f.state==='chase'&&f.hold>350&&f.hold<1600&&f.away>600,`myśliwiec trzyma dystans (${f.hold} j.), a gdy bohater podchodzi na 250 j., odsuwa się na ${f.away} j.`,f);ok(f.push<40&&f.shots===0&&f.clear>=1,`myśliwiec nie strzela przez inny statek (${f.shots} strzałów w 6 s), po odsłonięciu strzela (${f.clear} w 3 s)`,f);ok(f.wind>=.8&&f.salvo>=3,`frachtowiec ładuje działa ${f.wind} s, potem salwa ${f.salvo}`,f);
  const be=await p.evaluate(()=>{const T=G.THREE,H=G.H,be=F.beasts.find(x=>!x.encounter),b=be.bh,Rs=b.Rs,R={bad:0,tele:0,wait:0};F.landed=null;const P=b.ctr.clone().addScaledVector(b.u,Rs*5);const keep=()=>{H.pos.copy(P);H.spd=0;H.gv.setScalar(0);H.inv=9;G.S.hp=100;be.trust=0};keep();be.state='circle';be.sc=1;be.t=0;be.rest=99;be.stun=0;be.a=Math.PI-.4;be.g.visible=true;for(let i=0;i<20;i++){keep();step(1,60)}be.t=9;be.rest=0; // bestia za dziurą, gotowa do szarży
   
    const cut=(a,c)=>{const v=c.clone().sub(a),s=Math.max(0,Math.min(1,b.ctr.clone().sub(a).dot(v)/v.lengthSq()));return a.clone().addScaledVector(v,s).distanceTo(b.ctr)};let was='circle';for(let i=0;i<60*25;i++){keep();step(1,60);if(be.state==='tele'&&was!=='tele'){R.tele++;if(!R.wait)R.wait=+(i/60).toFixed(1);{const c=cut(be.pos,P)/Rs;R.min=Math.min(R.min??99,+c.toFixed(2));if(c<1.2)R.bad++}}was=be.state}return R});
  ok(be.tele>=1&&be.bad===0&&be.wait>.5,`bestia szarżuje tylko z czystej linii (${be.tele} szarż, pierwsza po okrążeniu dziury ${be.wait} s)`,be)}
  ok(!s.errors.length,'bez błędów strony '+s.errors.slice(0,2).join(' | '))
 }finally{await s.close()}
 console.log(fail?'FAIL '+fail:'PASS');process.exit(fail?1:0)
})().catch(e=>{console.error('FAIL',e);process.exit(1)});
