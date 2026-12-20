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
    const e=ships.find(x=>x.type===ty&&x.m);if(!e)continue;
    out.push({id:'statek:'+ty,get:()=>e,hp:()=>e.hp===undefined?e.tp.hp:e.hp,max:()=>e.max||e.tp.hp,alive:()=>e.m.visible&&!(e.dead>0)&&!(e.hp<=0),
     place:c=>{e.m.position.copy(c);e.free=false;e.nom?.copy(c);e.off?.set(0,0,0);e.ov?.set(0,0,0)},reset:()=>{e.dead=0;e.m.visible=true;e.hp=undefined;e.rew=false;e.dying=0},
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
   const P=t.anchor?t.anchor().addScaledVector(dirv(),-34):H.pos.clone();let lastHits=W.hits||0;let dbg=null;const calls=[];const oh=F.fleet.hit;F.fleet.hit=(e,...a)=>{const r=oh(e,...a);calls.push([e.type,a[0],a[2],r,e.hp]);return r};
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
   F.fleet.hit=oh;for(const [o,n,f] of wrapped)o[n]=f;return {calls,hits:(W.hits||0)-hits0,d1:hp0-hpA,dLater:hpA-t.hp(),hp0,hpA,alive:t.alive(),dres:F.res-rew0,dk:(F.kills||0)-kills0,dgone:gone()-g0,dbg};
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
   t.reset();const o=t;let kill;{const e=t.get?.();if(e){e.hp=0.5}else{const so=F.solids.objects.find(s=>'konstrukcja:'+s.name===id);so.hp=0.5}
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
 if(errors.length)fails.push('bledy strony '+errors.slice(0,3).join(' | '));
 console.log('testy',rows.length,'niepowodzenia',fails.length);if(fails.length){console.log(fails.join('\n'));process.exitCode=1}else console.log('PASS');
}finally{await close()}})();
