// MERIDIAN SUNBLADE. Walka na rzeczywistych obiektach: kazdy rodzaj celu dostaje prawdziwy cios Dawn przez F.duel (LPM),
// bez wywolywania meleeHit recznie. Sprawdza: czy cel przyjmuje obrazenia, dokladnie raz na cios (nie podwojnie),
// anulowany cios przed chwila trafienia nie rani, po trafieniu zostaje dokladnie jedno trafienie, nagroda za zabicie tylko raz.
// node test/sunblade/objects.cjs http://127.0.0.1:4173/
'use strict';
const {open}=require('../flota/lib.cjs');
const rows=[],fails=[];const ok=(n,c,d)=>{rows.push([n,!!c]);console.log(c?'ok  ':'FAIL',n,c?'':JSON.stringify(d));if(!c)fails.push(n)};
(async()=>{
const {p,errors,close}=await open(process.argv[2]);
try{
 await p.evaluate(()=>{
  const {S,H,keys,THREE:T}=G;
  window.look=d=>{H.q.setFromRotationMatrix(new T.Matrix4().lookAt(new T.Vector3(),d.clone().negate(),new T.Vector3(0,1,0)))};
  // adaptery: dla kazdego rodzaju celu: wez, ustaw na linii ciosu, odczytaj hp, odczytaj "zywy"
  window.targets=()=>{
   const out=[];
   const ships=F.fleet.all();
   for(const ty of ['fighter','cutter','transport','miner','freighter','mother','wreck']){
    const e=ships.find(x=>x.type===ty&&x.m&&!(ty==='wreck'&&x.external));/* wrak dryfujący; olbrzym i Arka (saga) mają własne zasady obrażeń, test chronicle/saga */if(!e)continue;
    out.push({id:'statek:'+ty,get:()=>e,/* GODLIKE §2: kadłub + pancerz + tarcza w punktach siły */hp:()=>F.damage.left(e),max:()=>F.damage.left(e),alive:()=>e.m.visible&&!(e.dead>0)&&!(e.hp<=0),
     place:c=>{e.m.position.copy(c);e.free=false;e.nom?.copy(c);e.off?.set(0,0,0);e.ov?.set(0,0,0)},reset:()=>{F.damage.reset(e);e.dead=0;e.m.visible=true;e.hp=undefined;e.rew=false;e.dying=0;if(e.ai){e.ai.s='idle';e.ai.t=0}e.task=null},
     rad:()=>F.fleet.rad(e)});
   }
   for(const o of F.solids.objects){const en=F.cosmos.ents.find(x=>x.solid===o);
    out.push({id:'konstrukcja:'+o.name,anchor:()=>{o.m.updateMatrixWorld(true);F.solids.reset();return o.parts[Math.floor(o.parts.length/2)].local.clone().applyMatrix4(o.m.matrixWorld)},hp:()=>o.hp,max:()=>o.max,alive:()=>o.dead<=0&&o.m.visible,
     place:c=>{const pt=o.parts[Math.floor(o.parts.length/2)].c,off=c.clone().sub(pt);o.m.position.add(off);o.m.updateMatrixWorld(true);F.solids.reset()},
     reset:()=>{o.dead=0;o.m.visible=true;o.hp=o.max;F.solids.reset()},rad:()=>60});}
   return out};
  window.strikeOnce=(t,hz,mode)=>{
   const W=F.W,hits0=W.hits||0;let rew0=F.res,kills0=F.kills||0;const gone=()=>F.fleet.all().filter(e=>e.dead>0||e.dying>0||e.hp<=0).length+F.solids.objects.filter(o=>o.dead>0).length,g0=gone();
   const dirA=()=>{const d=new T.Vector3();G.camera.getWorldDirection(d);return S.aim||F.landed?d:G.fwd.clone()};
   F.duel.cancel();W.cd=0;W.wpn=0;S.aim=false;
   const hp0=t.hp();
   // Hero i cel sa unieruchomione: bohater w punkcie P, cel 34 j. przed nim. Po kazdej aktualizacji AI/ekosystemu pozycja celu jest przywracana,
   // wiec chwila trafienia jest deterministyczna (AI nie ucieka z linii ciosu), a tor ciosu przechodzi przez zwykla sciezke gry (F.duel -> slashHit -> meleeHit).
   const dirv=()=>{const d=new T.Vector3();G.camera.getWorldDirection(d);return (S.aim||F.landed?d:G.fwd.clone()).normalize()};
   const P=t.anchor?t.anchor().addScaledVector(dirv(),-34):H.pos.clone();
   // kule kadłuba stacji mają do 60 j., więc 34 j. od środka części to jeszcze wnętrze bryły: kolizja wypychała bohatera w dowolną stronę. Cofnięcie do 12 j. przed poszycie
   if(t.anchor){const o=F.solids.objects.find(s=>'konstrukcja:'+s.name===t.id);for(let i=0;i<400&&o.parts.some(a=>a.c.distanceTo(P)<a.radius+12);i++)P.addScaledVector(dirv(),-1)}
   let lastHits=W.hits||0;let dbg=null;const calls=[];const oh=F.fleet.hit;F.fleet.hit=(e,...a)=>{const r=oh(e,...a);calls.push([e.type,a[0],a[2],r,e.hp]);return r};
   const moving=!!t.get,at=()=>{H.pos.copy(P);H.gv.set(0,0,0);H.spd=0;if(moving)t.place(P.clone().addScaledVector(dirv(),34))};
   const wrapped=[];for(const [o,n] of [[F.fleet,'update'],[F.cosmos,'update'],[F.armada,'update'],[F.eco,'update']]){if(!o||!o[n])continue;const f=o[n];o[n]=function(...a){const r=f.apply(this,a);if(moving)t.place(P.clone().addScaledVector(dirv(),34));return r};wrapped.push([o,n,f])}
   const frame=()=>{S.hp=100;H.inv=9;at();__M.update(1/hz);if((W.hits||0)!==lastHits){lastHits=W.hits;const e=t.get?.();if(e)dbg={d:+e.m.position.distanceTo(P.clone().addScaledVector(dirv(),34)).toFixed(1),type:e.type,rad:F.fleet.rad(e),st:e.ai?.s}}at()};
   // pierwsze klatki, zeby pozycja celu byla ustalona
   for(let i=0;i<3;i++)frame();
   S.lmbDown=S.lmb=true;S.lmbUp=false;F.duel.down();S.lmb=false;F.duel.up();
   const n=Math.round(.9*hz);
   for(let i=0;i<n;i++){
    frame();
    if(mode==='cancelEarly'&&i===Math.round(.1*hz))F.duel.cancel();
    if(mode==='cancelLate'&&i===Math.round(.36*hz))F.duel.cancel();
   }
   const hpA=t.hp();for(let i=0;i<Math.round(2*hz);i++)frame();
   F.fleet.hit=oh;for(const [o,n,f] of wrapped)o[n]=f;return {calls,hits:(W.hits||0)-hits0,d1:hp0-hpA,dLater:hpA-t.hp(),hp0,hpA,alive:t.alive(),dres:F.res-rew0,dk:(F.kills||0)-kills0,dgone:gone()-g0,dbg,kto:F.contact.log.slice(-1).map(l=>[l.kind,l.how,l.o?.type||l.o?.name,l.d])[0],lock:F.aim?.lock?.o?.type||null};
  };
 });
 const ids=(await p.evaluate(()=>targets().map(t=>t.id))).filter(i=>!process.env.ONLY||i.includes(process.env.ONLY));
 console.log('cele:',ids.join(', '));
 for(const hz of (process.env.HZ||'30,60,120').split(',').map(Number))for(const id of ids){
  const R=await p.evaluate(([id,hz])=>{
   const t=targets().find(x=>x.id===id);
   // hero w locie, daleko od planet
   const {H,S}=G;F.landed=null;S.hover=true;H.pos.set(-18000,26000,-63000);t.reset();
   for(let i=0;i<10;i++)__M.update(1/hz);
   const full=strikeOnce(t,hz,'full');t.reset();
   const early=strikeOnce(t,hz,'cancelEarly');t.reset();
   const late=strikeOnce(t,hz,'cancelLate');t.reset();
   // dwa kolejne ciosy: obrazenia sumuja sie 2x, nie wiecej
   const first=strikeOnce(t,hz,'full');const second=strikeOnce(t,hz,'full');
   // zabicie: hp -> 1, jeden cios, nagroda raz, drugi cios w martwy cel bez nagrody
   t.reset();const o=t;let kill;{const e=t.get?.();if(e){/* najpierw przebita osłona, potem ostatni punkt kadłuba */F.damage.apply(e,{amount:F.damage.state(e).armor+F.damage.state(e).shield});e.hp=.5*F.damage.scale('ship',e)}else{const so=F.solids.objects.find(s=>'konstrukcja:'+s.name===id);so.hp=0.5}
    kill=strikeOnce(t,hz,'full');const again=strikeOnce(t,hz,'full');kill.again={dres:again.dres,dk:again.dk,hits:again.hits,alive:again.alive,hp0:again.hp0,hpA:again.hpA,dgone:again.dgone}}
   t.reset();
   return {full,early,late,first,second,kill,max:t.max()}},[id,hz]);
  const f=R.full;
  ok(`${hz}Hz ${id}: cios zadaje obrazenia (${f.d1.toFixed?f.d1.toFixed(2):f.d1})`,f.d1>0&&f.hits===1,R.full);
  ok(`${hz}Hz ${id}: brak obrazen po zakonczeniu ciosu`,Math.abs(f.dLater)<1e-9,R.full);
  ok(`${hz}Hz ${id}: anulowanie przed trafieniem nie rani`,R.early.d1===0&&R.early.hits===0,R.early);
  ok(`${hz}Hz ${id}: anulowanie po trafieniu zostawia jedno trafienie`,R.late.hits===1&&Math.abs(R.late.d1-f.d1)<1e-6&&Math.abs(R.late.dLater)<1e-9,{late:R.late,full:f});
  ok(`${hz}Hz ${id}: dwa ciosy = dwukrotne obrazenia`,Math.abs((R.first.d1+R.second.d1)-2*f.d1)<1e-6||!R.second.alive,{a:R.first,b:R.second,f});
  ok(`${hz}Hz ${id}: nagroda za zabicie raz (kazde zabite 1 raz, drugi cios w martwy cel bez nagrody)`,(R.kill.again.dres===0||id.startsWith('statek'))&&R.kill.again.dk===0&&R.kill.dk===1,R.kill);
 }
  /* asteroidy, moby (bestie), boss, planeta: cel prowadzony po linii ciosu, obrazenia liczone raz */
 for(const hz of (process.env.HZ||'30,60,120').split(',').map(Number)){
  if(process.env.ONLY)break;
  const R=await p.evaluate(hz=>{
   const {H,S}=G,T=G.THREE,W=F.W,res={};
   const dirv=()=>{const d=new T.Vector3();G.camera.getWorldDirection(d);return (S.aim||F.landed?d:G.fwd.clone()).normalize()};
   const prep=()=>{F.landed=null;S.hover=true;S.aim=false;F.duel.cancel();W.cd=0;W.wpn=0;S.hp=100;H.inv=9};
   const strike=(pin,frames,cancelAt)=>{F.duel.down();F.duel.up();const h0=W.hits||0;for(let i=0;i<frames;i++){S.hp=100;H.inv=9;H.gv.set(0,0,0);H.spd=0;pin();__M.update(1/hz);pin();if(cancelAt&&i===cancelAt)F.duel.cancel()}return (W.hits||0)-h0};
   /* asteroida */
   {H.pos.set(-18000,26000,-63000);prep();for(let i=0;i<8;i++)__M.update(1/hz);
    const idx=G.A.findIndex(a=>a.alive&&a.s<150&&a.s>5),a=G.A[idx];let breaks=[];const ob=G.astBreak;G.astBreak=(i,...r)=>{breaks.push(i);return ob(i,...r)};
    const pin=()=>{H.pos.copy(a.p).addScaledVector(dirv(),-34)};
    a.p.copy(H.pos).addScaledVector(dirv(),34);pin();const hits=strike(pin,Math.round(.9*hz));G.astBreak=ob;
    res.asteroida={size:a.s,hits,alive:a.alive,breaks:breaks.filter(i=>i===idx).length}}
   /* mob (bestia): ranna po 1 ciosie dokladnie o dmg, anulowanie przed trafieniem nie rani */
   const beastCase=(be,label)=>{
    H.pos.set(-18000,26000,-63000);prep();const P=H.pos.clone();
    be.state=be.state==='hidden'?'idle':be.state;be.sc=1;be.angry=true;be.dead=0;be.g.visible=true;be.hp=be.max;be.pos.copy(P).addScaledVector(dirv(),34);be.g.position.copy(be.pos);
    const pin=()=>{H.pos.copy(be.pos).addScaledVector(dirv(),-34)};
    const hp0=be.hp;pin();const early=strike(pin,Math.round(.9*hz),Math.round(.1*hz));const hpE=be.hp;
    be.hp=be.max;prep();const full=strike(pin,Math.round(.9*hz));const hpF=be.hp;
    const later=(()=>{for(let i=0;i<Math.round(2*hz);i++){pin();__M.update(1/hz)}return be.hp})();
    res[label]={hp0,early:{hits:early,dmg:hp0-hpE},full:{hits:full,dmg:be.max-hpF},later:hpF-later,state:be.state,boss:!!be.boss}};
   const be=F.beasts.find(b=>!b.boss)||F.beasts[0];beastCase(be,'mob');
   /* boss */
   {F.boss=null;F.beasts.filter(b=>b.boss).forEach(b=>{b.dead=1});F.summonBoss(new T.Vector3(-18000,26000,-63000).addScaledVector(new T.Vector3(0,0,-1),34),150);
    const b=F.boss;if(b){b.state='idle';beastCase(b,'boss')}else res.boss={missing:true}}
   /* planeta: fala Nova */
   {const b=F.planets.find(x=>x.n===['ZIELONA','LODOWA','PIASKOWA'][[30,60,120].indexOf(hz)]);const nova0=W.sunNova||0;b.cutT=0;let cl=0;const oc=F.cleave;F.cleave=(...a)=>{cl++;return oc(...a)};
    const n=new T.Vector3(0,1,0);H.pos.copy(b.ctr).addScaledVector(n,b.R*(1+Math.max(.02,F.tH(b,n)))+250);H.gv.set(0,0,0);H.spd=0;S.hover=true;F.landed=null; // nad rzezba terenu, zeby bohater nie ladowal (wtedy fala nie tnie planety)
    
    H.q.setFromRotationMatrix(new T.Matrix4().lookAt(new T.Vector3(),n.clone(),new T.Vector3(0,0,1)));
    prep();const P=H.pos.clone();for(let i=0;i<Math.round(1.5*hz);i++){S.hp=100;H.inv=9;H.pos.copy(P);H.gv.set(0,0,0);H.spd=0;__M.update(1/hz)} // kamera podaza za bohaterem: kierunek fali = kierunek kamery
    F.duel.start('Nova');
    for(let i=0;i<Math.round(6*hz);i++){S.hp=100;H.inv=9;H.pos.copy(P);H.gv.set(0,0,0);H.spd=0;__M.update(1/hz)}
    F.cleave=oc;res.planeta={planet:b.n,cleaves:cl,cutT:+(b.cutT||0).toFixed(2),nova:(W.sunNova||0)-nova0};}
   return res},hz);
  console.log(hz,JSON.stringify(R));
  const A=R.asteroida;ok(`${hz}Hz asteroida: cios niszczy raz`,A.hits===1&&!A.alive,A);
  for(const k of ['mob','boss']){const m=R[k];if(m.missing){ok(`${hz}Hz ${k}: dostepny w ttescie`,false,m);continue}
   ok(`${hz}Hz ${k}: cios rani dokladnie raz (2 punkty siły)`,m.full.hits===1&&Math.abs(m.full.dmg-(m.boss?2:2*m.hp0/18))<1e-6&&m.later===0,m);
   ok(`${hz}Hz ${k}: anulowanie przed trafieniem nie rani`,m.early.hits===0&&m.early.dmg===0,m)}
  ok(`${hz}Hz planeta: fala Nova rozcina raz`,R.planeta.cleaves>=1&&R.planeta.cutT>0&&R.planeta.nova===1,R.planeta);
 }
 if(errors.length)fails.push('bledy strony '+errors.slice(0,3).join(' | '));
 console.log('testy',rows.length,'niepowodzenia',fails.length);if(fails.length){console.log(fails.join('\n'));process.exitCode=1}else console.log('PASS');
}finally{await close()}})();
