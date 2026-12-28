'use strict';
/* Ustawienia grafiki nie zmieniają rozgrywki: ten sam przebieg (to samo ziarno, te same klawisze) w presetach Niska i Ultra.
   Porównanie: tor ruchu, zderzacze, HP bohatera, bestii i statków, odłamki i surowce, zapis gry.
   Liczba wywołań Math.random między dwoma uruchomieniami różni się o kilka sztuk także w Niska/Niska (kolejność wczytania modeli),
   dlatego strumień losowy sprawdzamy osobno, w jednej sesji: te same efekty i ten sam rozpad statku w obu presetach.
   Najpierw Niska z Niską: bez powtarzalności samego przebiegu porównanie presetów nic by nie znaczyło.
   node test/gfx/rownosc.cjs http://127.0.0.1:4173/ [ziarna, domyślnie 7,21] */
process.env.MERIDIAN_RNG=process.env.MERIDIAN_RNG||'7';
const {open}=require('../flota/lib.cjs');
const base=process.argv[2]||'http://127.0.0.1:4173/',seeds=(process.argv[3]||'7,21').split(',').map(Number);
const out=[],ok=(n,c,x)=>{out.push(!!c);console.log((c?'PASS ':'FAIL ')+n+(x!==undefined?'  '+JSON.stringify(x):''))};
async function play(preset,seed){
 const u=new URL(base);u.searchParams.set('gfx',preset);const s=await open(u.href),p=s.p;
 // zapas postaci sklonowany do końca: klonowanie zużywa losowania (identyfikatory siatek), a ile z niego wypadłoby na przebieg, zależy od obciążenia maszyny
 await p.waitForFunction(()=>F.mkProp&&(!F.cast||F.cast.stocked),null,{timeout:120000});
 const r=await p.evaluate(seed=>{
  // zegar i losowość z kroku symulacji: przebieg nie zależy od szybkości maszyny
  const o0=G.gfx.preset;let clock=1e6,calls=0,a=seed;performance.now=()=>clock;Date.now=()=>1.8e12+clock;
  // identyfikatory obiektów three.js (generateUUID) biorą Math.random w chwili wczytania modelu, a ta zależy od obciążenia maszyny:
  // dostają osobny strumień, żeby nie przesuwały losowań symulacji (nasion decyzji wrogów)
  let u0=1;Error.stackTraceLimit=4;Math.random=()=>{if(/generateUUID/.test(new Error().stack)){u0=Math.imul(u0,48271)>>>0||1;return u0/4294967296}calls++;a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
  const {H,S}=G,T=G.THREE,R=x=>+x.toFixed(4),run=n=>{for(let i=0;i<n;i++){clock+=1000/60;__M.update(1/60)}},key=(c,v)=>{G.keys[c]=v};
  const L={path:[],col:[],hp:[],foes:[],ships:[],calls:[]};
  const log=()=>{L.path.push(H.pos.toArray().map(R));const c=F.landed?.col;let h=0;if(c)for(let i=0;i<c.length;i++)h=(h*31+Math.round(c[i]*100))|0;L.col.push([c?.length||0,h]);L.hp.push(R(S.hp));
   L.foes.push((F.life.zone?.people||[]).filter(o=>o.hostile).map(o=>[o.id,R(o.hp),o.world?R(o.world.x):0]));L.calls.push(calls)};
  const cut=()=>{S.lmbDown=true;S.lmb=true;run(3);S.lmb=false;S.lmbUp=true;run(22)};
  F.life.travel(F.life.worlds.findIndex(w=>w.n==='NEMEA'),0);run(440);log();
  F.W.wpn=2;F.W.mode=0;
  key('KeyW',true);for(let i=0;i<6;i++){run(30);log()}key('KeyA',true);run(40);key('KeyA',false);key('ShiftLeft',true);for(let i=0;i<8;i++){run(30);log()}key('ShiftLeft',false);key('KeyW',false);
  // walka: podejście do najbliższej bestii i seria cięć
  const foe=()=>{const z=F.life.zone;return (z?.people||[]).filter(o=>o.hostile&&o.hp>0&&o.world).sort((x,y)=>x.world.distanceToSquared(H.pos)-y.world.distanceToSquared(H.pos))[0]};
  for(let k=0;k<14;k++){const f=foe();if(f&&F.landed){const n=H.pos.clone().sub(F.landed.ctr).normalize(),d=f.world.clone().sub(H.pos);d.addScaledVector(n,-d.dot(n));const far=d.length();F.hd.copy(d.normalize());key('KeyW',far>9);if(far>9)run(45);key('KeyW',false)}cut();log()}
  // przyjmowane obrażenia: bohater stoi obok żywej bestii
  {const f=foe();if(f){H.inv=0;H.pos.copy(f.world);for(let i=0;i<10;i++){run(30);L.hp.push(R(S.hp))}}}
  const killed=[...(F.life.zone?.people||[])].filter(o=>o.hostile&&o.hp<=0).length,hits=L.foes.at(-1);
  // przestrzeń: trafienia statków i rozpad kadłubów obok bohatera
  const e=F.ships.filter(x=>x.m&&!x.dead&&x.type!=='mother').slice(0,3),b=F.planets[0];
  F.restorePos({layout:F.LAYOUT,abs:b.ctr.clone().add(new T.Vector3(0,b.R*4,0)).toArray()});run(5);
  for(const x of e){x.m.position.copy(H.pos).add(new T.Vector3(900,0,900));if(x.home)x.home.copy(x.m.position);run(2);for(let i=0;i<40&&!x.dead;i++){F.fleet.hit(x,1,x.m.position.clone());run(4)}L.ships.push([x.type,R(x.hp??-1),x.dead?1:0])}
  run(240);log();const st=F.fleet?.stats||{};L.fleet=JSON.parse(JSON.stringify(st));L.res=R(F.res);
  F.save();const o=JSON.parse(localStorage.getItem('mer_save_v1'));delete o.t;L.save=JSON.stringify(o);
  // strumień losowy: efekty i rozpad w Niskiej i Ultra przy tym samym ziarnie
  const other=F.ships.filter(x=>x.m&&!x.dead&&x.type==='cutter').slice(0,2);
  L.rng=['low','ultra'].map((q,k)=>{G.gfx.setPreset(q,false);calls=0;a=99;const p=H.pos.clone();G.burst(p,40,90,.7,4,0xffffff);
   for(let i=0;i<80;i++)G.emit(p.x,p.y,p.z,1,2,3,1,2,0xffffff);
   const x=other[k],n0=calls;F.fleet.ensure(x);x.vl.set(0,0,0);F.fleet.debris.length=0;x.m.position.copy(p).add(new T.Vector3(900,0,900));x.hp=1;calls=0;a=5;F.fleet.hit(x,99,x.m.position.clone());F.fleet.breakup(x);return [n0,calls,Math.random()]});G.gfx.setPreset(o0,false);
  return {...L,killed,hits,preset:G.gfx.preset,api:Object.keys(F.fleet||{})}},seed);
 r.errors=s.errors;await s.close();return r}
const diff=(a,b)=>{const d=[];for(const k of ['path','col','hp','foes','ships','fleet','res','save'])if(JSON.stringify(a[k])!==JSON.stringify(b[k])){let at='';if(Array.isArray(a[k])){const i=a[k].findIndex((v,i)=>JSON.stringify(v)!==JSON.stringify(b[k][i]));at=' @'+i+' '+JSON.stringify(a[k][i])?.slice(0,90)+' / '+JSON.stringify(b[k][i])?.slice(0,90)}d.push(k+at)}return d};
(async()=>{for(const seed of seeds){
 const A=await play('low',seed),A2=await play('low',seed),B=await play('ultra',seed);
 const len=A.path.reduce((s,p,i)=>i&&i<15?s+Math.hypot(...p.map((v,j)=>v-A.path[i-1][j])):s,0);
 ok('ziarno '+seed+': przebieg coś sprawdza (ruch, zderzacze, trafione cele, otrzymane ciosy, zniszczone statki)',len>50&&A.col[0][0]>10&&A.foes.some((f,i)=>i&&JSON.stringify(f.map(x=>x[1]))!==JSON.stringify(A.foes[0].map(x=>x[1])))&&A.ships.some(s=>s[2])&&Math.min(...A.hp)<100,{droga:Math.round(len),zderzacze:A.col[0][0]/5,zabite:A.killed,hp:[A.hp[0],Math.min(...A.hp)],statki:A.ships,losowania:A.calls.at(-1),api:A.ships.length?undefined:A.api});
 const d0=diff(A,A2);ok('ziarno '+seed+': Niska = Niska (przebieg powtarzalny)',!d0.length,d0);
 const d=diff(A,B);ok('ziarno '+seed+': Niska = Ultra (ruch, kolizje, obrażenia, zapis, losowania)',A.preset==='low'&&B.preset==='ultra'&&!d.length,d);
 ok('ziarno '+seed+': efekty i rozpad statku zużywają tyle samo losowań w Niskiej i Ultra',[A,B].every(r=>r.rng[0][0]>0&&r.rng[0][1]>50&&JSON.stringify(r.rng[0])===JSON.stringify(r.rng[1])),A.rng);
 ok('ziarno '+seed+': 0 błędów strony',!A.errors.length&&!B.errors.length,[...A.errors,...B.errors].slice(0,3))}
 const bad=out.filter(x=>!x).length;console.log(bad?'FAILED '+bad:'ALL PASS');process.exit(bad?1:0)})().catch(e=>{console.error(e);process.exit(1)});
