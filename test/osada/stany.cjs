'use strict';
/* Żywe osady (motion/settlement.js). node test/osada/stany.cjs http://127.0.0.1:4173/   (zmienne jak w test/README.md)
   1. czysta maszyna stanów (nextState): każde przejście SPOKÓJ…OPUSZCZONA, ten sam wynik przy kroku 0,25 s i 2 s
   2. prawdziwe Dominium w grze: alarm → ewakuacja → zniszczona → opuszczona → (odbicie) odbudowa → spokój, dalekie osady liczone rzadziej
   3. mieszkańcy: plan dnia, noszenie, noc w domach, straż, panika po silnym ataku, ewakuacja i powrót, naprawa, reputacja
   4. zapis: pełny zapis gry i ponowne wczytanie strony; stary zapis v4 bez pola osady; śmieci w polu */
const {open}=require('../flota/lib.cjs');let fail=0;
const ok=(c,m,x)=>{console.log((c?'PASS ':'FAIL ')+m+(x!==undefined?'  '+JSON.stringify(x):''));if(!c)fail++};
const setup=()=>{const T=G.THREE,H=G.H;let now=performance.now();
 window.fr=(n=1)=>{for(let i=0;i<n;i++){G.S.hp=100;H.inv=1e9;now+=1000/30;__M.frame(now)}};
 window.B=F.life.worlds.find(w=>w.n==='NEMEA');window.S0=B.sites[0];
 window.go=(x,z)=>{const so=S0.east.clone().cross(S0.axis),n=S0.axis.clone().addScaledVector(S0.east,x/B.R).addScaledVector(so,z/B.R).normalize();F.landed=B;F.gy=undefined;F.lb=1;H.pos.copy(B.ctr).addScaledVector(n,F.heightAt(B,n)+1);H.gv.setScalar(0);H.spd=0;F.ja=F.jv=0;F.jcOn=false;F.swim=0;F.hd=so.clone().negate().projectOnPlane(n).normalize()};
 // h: godzina, s: sekundy; drapieżniki usunięte (inaczej wchodzą na plac i same wywołują alarm)
 window.run=(h,s,each)=>{for(let i=0;i<s*30;i++){if(i%30===0){F.life.hour(h);for(const o of F.life.zone?.people||[])if(o.hostile&&!o.raid)o.hp=0}fr(1);each?.(i)}};
 window.folk=()=>F.life.zone.people.filter(o=>o.person&&o.id>0);
 window.acts=()=>{const o={};for(const q of folk())o[q.activity]=(o[q.activity]||0)+1;return o}};
(async()=>{
 let s=await open(process.argv[2]),p=s.p;const errs=[];
 try{
  // 1.
  const M=await p.evaluate(async()=>{const m=await import(new URL('motion/settlement.js',location.href).href),{nextState:N,STATES}=m,out={};
   const trip=dt=>{const r=m.fresh(),log=[],n=(i,sec)=>{for(let t=0;t<sec-1e-9;t+=dt){const a=r.st;N(r,i,dt);if(r.st!==a)log.push(STATES[r.st])}};
    n({},10);n({target:true,left:100},10);n({target:true,left:40},20);n({occupied:true},30);n({occupied:true},440);n({},700);
    n({threat:true},4);n({},20);n({raid:true,breach:0},10);n({raid:true,breach:6},10);n({},400);return {log,r:{...r}}};
   out.fine=trip(.25);out.coarse=trip(2);out.names=STATES;return out});
  const want=['ALARM','EWAKUACJA','ZNISZCZONA','OPUSZCZONA','ODBUDOWA','SPOKÓJ','ALARM','SPOKÓJ','ATAK','EWAKUACJA','ODBUDOWA','SPOKÓJ'];
  ok(JSON.stringify(M.fine.log)===JSON.stringify(want),'maszyna stanów: pełny cykl przejść',M.fine.log);
  ok(JSON.stringify(M.coarse.log)===JSON.stringify(want),'krok daleki (2 s) daje te same przejścia co bliski (0,25 s)');
  ok(new Set(want).size===7&&M.names.length===7,'odwiedzone wszystkie 7 stanów');
  // 2. dalekie osady przez prawdziwe Dominium (bohater poza osadami)
  await p.evaluate(setup);
  const D=await p.evaluate(()=>{const log=[],st=()=>F.osady.state(S0),mark=()=>{if(log.at(-1)!==st())log.push(st())};
   const sim=(sec)=>{for(let t=0;t<sec;t+=.25){F.dominion.update(.25);for(let k=0;k<20;k++)F.osady.update(.25/20);mark()}};mark();
   F.dominion.load({v:1,target:'NEMEA/0',left:90,sites:{}});sim(30);const a=st(),dom=JSON.stringify(F.dominion.save().sites['NEMEA/0']);sim(30);const b=st(),pop=F.osady.of(S0).pop;sim(60);const c=st(),occ=S0.occupied;sim(430);const d=st();
   F.dominion.begin(S0);sim(5);const e=st();const res=F.res;F.dominion.finish(S0,true);const gain=F.res-res;sim(10);const f=st();const dmg=F.osady.of(S0).dmg;sim(420);const g=st();
   return {log,a,b,pop,c,occ,d,e,gain,f,dmg,g,safe:S0.safe,stats:{...F.osady.stats}}});
  ok(D.a==='ALARM'&&D.b==='EWAKUACJA'&&D.pop<10,'Dominium wyznacza osadę: alarm, a na 45 s przed zajęciem ewakuacja (ludność spada)',{po30:D.a,po60:D.b,ludnosc:+D.pop.toFixed(1)});
  ok(D.occ&&D.c==='ZNISZCZONA'&&D.d==='OPUSZCZONA','po upływie czasu zajęta i zniszczona, bez odsieczy opuszczona',{po120:D.c,po550:D.d});
  ok(D.e==='ATAK'&&D.safe&&D.gain===90&&D.f==='ODBUDOWA'&&D.dmg>.5&&D.g==='SPOKÓJ','odbicie: atak, odbudowa ze szkód, spokój; nagroda Dominium bez zmian (+90)',{szkody:+D.dmg.toFixed(2),koniec:D.g});
  // koszt: 18 osad, w 100 s po 2000 wywołaniach update co najwyżej jeden krok na osadę na 2 s
  const C=await p.evaluate(()=>{const a={...F.osady.stats};let t=performance.now();for(let i=0;i<6000;i++)F.osady.update(1/60);t=performance.now()-t;const b=F.osady.stats;return {far:b.far-a.far,near:b.near-a.near,us:+(t*1000/6000).toFixed(2)}});
  ok(C.far>=17*45&&C.far<=18*51,'dalekie osady: rzadki krok (w 100 s '+C.far+' kroków na 18 osad zamiast 108000), '+C.us+' µs na klatkę',C);
  // 3. mieszkańcy
  const L=await p.evaluate(()=>{F.dominion.load(null);for(const q of F.osady.rows)q.s.safe=q.s.occupied=false;// część 2 oddała sąsiednie osady: reputacja z pamięci świata liczy się osobno niżej
   window.REP=F.memory.reputation;F.memory.reputation=()=>0;F.osady.load(null);go(0,60);run(10,4);const out={};
   const seen={},trips=()=>folk().reduce((a,o)=>a+(o.trips||0),0),t0=trips();run(10,120,()=>{for(const o of folk())seen[o.activity]=1});out.work=acts();out.seen=Object.keys(seen);out.trips=trips()-t0;out.carried=folk().filter(o=>o.carry).length;
   let talk=0;run(12.4,45,()=>{if(folk().some(o=>o.pose==='talk')&&folk().some(o=>o.pose==='listen'))talk++});out.meal=acts();out.talk=talk;
   let sit=0;run(19,40,i=>{sit=Math.max(sit,folk().filter(o=>/^sit/.test(o.pose||'')).length)});out.sit=sit;out.eve=acts();
   run(23.2,45);out.night=acts();out.inside=folk().filter(o=>o.inside).length;out.torch=folk().filter(o=>o.torch).length;out.phase=F.life.zone.vill.phase;
   run(9.5,20);out.morning=acts();out.outside=folk().filter(o=>!o.inside).length;return out});
  ok(['carry','trade','work','patrol'].every(k=>L.seen.includes(k)),'dzień: noszenie, handel, praca i obchód straży',L.work);
  ok(L.trips>=4,'towar dochodzi do celu ('+L.trips+' dostaw w 120 s)');
  ok(L.talk>100&&L.meal.square>=5,'posiłek: rozmowy parami na placu (mówi i słucha przez '+L.talk+' klatek)',L.meal);
  ok(L.sit>=5&&L.eve.feast>=5,'wieczór: '+L.sit+' osób siedzi przy ognisku',L.eve);
  ok(L.phase==='noc'&&L.inside>=7&&L.torch===2,'noc: '+L.inside+' osób śpi w domach, 2 strażników z pochodnią',L.night);
  ok(L.outside===10,'rano wszyscy wychodzą',L.morning);
  const P=await p.evaluate(()=>{go(0,60);run(10,3);const d0=new Map(),c=F.life.zone.people.find(o=>o.id===4).world.clone(),loc=o=>o.world.distanceTo(c);const z0=F.osady.stats.changes;F.smash(c,40,50);fr(2);const weak=folk().filter(o=>o.fear>0).length;
   for(const o of folk())d0.set(o.id,loc(o));F.smash(c,60,120);fr(2);const fear=folk().filter(o=>o.fear>0),n=fear.length,near=fear.filter(o=>!o.inside&&d0.get(o.id)<60).map(o=>o.id);run(10,2.5);const fled=folk().filter(o=>near.includes(o.id)&&loc(o)>d0.get(o.id)+8).length,st=F.osady.state(S0);
   let shelter=0,back='';run(10,9,()=>{shelter=Math.max(shelter,folk().filter(o=>o.activity==='shelter').length)});run(10,30);back=F.osady.state(S0);return {weak,n,near:near.length,fled,st,shelter,back,acts:acts()}});
  ok(P.weak===0&&P.n>=3,'słaby cios nie płoszy osady, silny atak (uderzenie o dużym zasięgu) tak ('+P.n+' osób)');
  ok(P.near>0&&P.fled>=Math.ceil(P.near*.7),'panika: '+P.fled+' z '+P.near+' osób blisko wybuchu odbiega o ponad 8 j. w 2,5 s');
  ok(P.st==='ALARM'&&P.shelter>=5&&P.back==='SPOKÓJ','alarm, schronienie w domach ('+P.shelter+' osób) i powrót do spokoju',P.acts);
  const V=await p.evaluate(()=>{F.osady.load(null);F.dominion.load({v:1,target:'NEMEA/0',left:44,sites:{}});go(0,60);let sacks=0;run(14,22,()=>{F.dominion.load({v:1,target:'NEMEA/0',left:40,sites:{}});sacks=Math.max(sacks,folk().filter(o=>o.activity==='evacuate'&&o.carry==='sack').length)});const away=folk().filter(o=>o.away).length,guards=folk().filter(o=>o.activity==='guard').length,st=F.osady.state(S0),chief=F.life.zone.people[0].away;
   F.dominion.load(null);const r=F.osady.of(S0);r.dmg=.42;const d0=r.dmg;let ret=0,rep=0,plank=0;run(10,75,()=>{ret=Math.max(ret,folk().filter(o=>o.activity==='return').length);rep=Math.max(rep,folk().filter(o=>o.activity==='repair').length);plank=Math.max(plank,folk().filter(o=>o.carry==='plank').length)});
   const mid={st:F.osady.state(S0),fallen:F.life.zone.vill.fallen,scaf:F.life.zone.groups.scaffold.count,dmg:r.dmg};r.dmg=.01;run(10,60);return {sacks,away,guards,st,chief,ret,rep,plank,d0,mid,end:F.osady.state(S0),fallen:F.life.zone.vill.fallen,awayEnd:folk().filter(o=>o.away).length}});
  ok(V.st==='EWAKUACJA'&&V.sacks>=5&&V.away>=5&&V.guards===2&&!V.chief,'ewakuacja: '+V.sacks+' osób z tobołkami, '+V.away+' poza osadą po 22 s, straż i strażnik osady zostają');
  ok(V.ret>=4&&V.awayEnd===0,'powrót: '+V.ret+' osób w drodze, na koniec nikogo poza osadą');
  ok(V.mid.st==='ODBUDOWA'&&V.mid.fallen>0&&V.mid.scaf===V.mid.fallen&&V.rep>=1&&V.plank>=1&&V.mid.dmg<V.d0,'naprawa: rusztowania przy '+V.mid.fallen+' chatach, belki, szkody maleją',V.mid);
  ok(V.end==='SPOKÓJ'&&V.fallen===0,'po odbudowie wszystkie domy stoją');
  const R=await p.evaluate(()=>{F.osady.load(null);const real=REP,rep=v=>{F.memory.reputation=()=>v};const L=()=>folk().filter(o=>!o.guard&&!o.inside).length;const out={};go(0,8);
   rep(0);run(12.3,20);out.neutral=acts();rep(-60);run(12.3,25);out.hostile=acts();rep(-20);run(12.3,20);out.wary=0;run(12.3,10,()=>{out.wary=Math.max(out.wary,folk().filter(o=>o.activity==='wary').length)});
   rep(40);out.wave=0;run(12.3,25,()=>{out.wave=Math.max(out.wave,folk().filter(o=>o.pose==='wave').length)});F.memory.reputation=real;return out});
  ok(!R.neutral.greet&&!R.neutral.wary&&!R.neutral.shelter,'reputacja obojętna: zwykły plan dnia',R.neutral);
  ok((R.hostile.shelter||0)>=5,'wrogość: mieszkańcy chowają się przed graczem',R.hostile);
  ok(R.wary>=1&&R.wave>=2,'nieufność: cofają się ('+R.wary+'); wdzięczność: podchodzą i machają ('+R.wave+')');
  // 4. zapis
  await p.evaluate(()=>{F.osady.load(null);F.dominion.load({v:1,sites:{'SARGA/2':{occupied:true}}});F.osady.load({v:1,s:{'NEMEA/0':[5,31,.4,7.5],'SARGA/2':[6,900,.7,0]}});F.save()});
  const raw=await p.evaluate(()=>JSON.parse(localStorage.getItem('mer_save_v1')));errs.push(...s.errors);
  ok(raw.v===4&&raw.osady?.v===1&&raw.osady.s['NEMEA/0'][0]===5&&raw.osady.s['SARGA/2'][0]===6,'zapis v4 zawiera stan osad',raw.osady);
  await s.close();
  const read=async o=>{s=await open(process.argv[2],{seed:{mer_save_v1:typeof o==='string'?o:JSON.stringify(o)}});const r=await s.p.evaluate(()=>{for(let i=0;i<3;i++)__M.update(1/30);const f=k=>{const q=F.osady.rows.find(q=>q.key===k);return [F.osady.state(q.s),+q.r.dmg.toFixed(2),+q.r.pop.toFixed(1)]};return {a:f('NEMEA/0'),b:f('SARGA/2'),c:f('VELIN/1'),v:F.SAVE_VERSION,res:F.res,mig:F.migrated}});errs.push(...s.errors);await s.close();return r};
  const W=await read(raw);ok(W.a[0]==='ODBUDOWA'&&Math.abs(W.a[1]-.4)<.03&&W.b[0]==='OPUSZCZONA'&&W.c[0]==='SPOKÓJ','ponowne wczytanie strony: te same stany',W);
  const old={...raw};delete old.osady;const O=await read(old);ok(O.a[0]==='SPOKÓJ'&&O.b[0]==='ZNISZCZONA'&&O.res===raw.res&&!O.mig&&O.v===4,'stary zapis v4 bez pola osady: stan z Dominium, nic nie ginie',O);
  const X=await read({...raw,osady:{v:1,s:{'NEMEA/0':[99,'x',null],'VELIN/1':[3,'a',9,-5],'BRAK/7':[1,1,1,1]}}});ok(X.a[0]==='SPOKÓJ'&&X.c[1]<=1&&X.c[2]>=0,'uszkodzone wpisy odrzucone lub przycięte',X);
  ok(!errs.length,'bez błędów strony '+errs.slice(0,2).join(' | '))
 }finally{await s.close().catch(e=>{if(!/closed/i.test(String(e)))throw e})}
 console.log(fail?'FAIL '+fail:'PASS');process.exit(fail?1:0)
})().catch(e=>{console.error(e);process.exit(1)});
