'use strict';
/* Akt I zagrany od początku do końca prawdziwą ścieżką: lot myszą i klawiszami, rozmowy przez T i 1–3, walka przyciskami myszy.
   Bez teleportów, bez wstrzykiwania zdarzeń fabuły. Jedyne ułatwienie: bohater jest nietykalny (test/chronicle/gracz.cjs).
   Użycie: node test/chronicle/granie.cjs [url] [give|split|take]; kod 1 przy porażce. Trwa kilka minut. */
const {open}=require('./gracz.cjs');
(async()=>{const s=await open(process.argv[2]),p=s.p,CH=process.argv[3]||'give';let bad=0;
 const run=async(n,f,a)=>{const t0=Date.now(),r=await p.evaluate(f,a);console.log('  ['+n+' '+((Date.now()-t0)/1000).toFixed(0)+' s] '+JSON.stringify(r));return r};
 const ok=(n,v,d)=>{console.log((v?'PASS ':'FAIL ')+n+(v?'':' '+JSON.stringify(d)));if(!v)bad++;return v};
 try{
  const A=await run('do Oriona',()=>{const o=F.beings.find(b=>b.d.id==='orion');const r=B.fly(()=>o.g.position.clone().add(new G.THREE.Vector3(0,o.d.h*.5,0)),230,120);const near=F.nearB?.d.id;B.key('KeyT');B.step(2);const d=B.dlg();
   if(d)B.talk(['sygnał','Nigdy','Idę']);return {r,near,d,st:F.story.state,goal:B.goal()}});
  ok('lot do Oriona kończy się zawisem przy nim, T otwiera rozmowę o sygnale',A.r.ok&&A.near==='orion'&&A.d?.who==='orion'&&A.st==='echo'&&A.goal.includes('Odzyskaj Echo'),A);
  const E=await run('Echo',()=>{const g=G.scene.getObjectByName('Echoes'),cur=()=>g.children.filter(c=>c.visible)[0]?.position||G.H.pos,r=B.fly(cur,900,90);B.key('Digit1');let n=0;
   for(;n<14&&F.echoes.active;n++){if(G.H.pos.distanceTo(cur())>1100)B.fly(cur,800,15);B.shoot(cur,1.2)}B.step(20);const d=B.dlg();const o={r,n,st:F.story.state,who:d?.who,tx:d?.tx};if(d)B.talk(['słuchaj','Port','zamknij']);B.step(20);return o});
  ok('rdzenie Echa rozbite Błyskiem w czasie próby, nagranie Halszki odtworzone',E.st==='transmission'&&E.who==='chronicle_echo'&&/Halszka/.test(E.tx),E);
  const C=await run('konwój',()=>{const sr=F.storyRaid;if(!sr)return {brak:1,goal:B.goal()};let hits=false;const {cv,r}=sr,d0=Math.round(G.H.pos.distanceTo(cv.pos)),goal=B.goal(),k0=F.kills,f=B.fly(()=>cv.pos,3200,200,true),live=()=>r.units.filter(u=>u.m.visible&&!(u.dead>0)).length,onArrival=live(),st0=F.story.state;if(!F.talk)B.key('Digit1');
   for(let k=0;k<200&&F.story.state==='convoy'&&!F.talk;k++){const u=r.units.filter(u=>u.m.visible&&!(u.dead>0)&&!(u.dying>0)).sort((a,b)=>a.m.position.distanceTo(G.H.pos)-b.m.position.distanceTo(G.H.pos))[0];if(!u){B.step(30);continue}
    /* pościg jak u człowieka: konwój i piraci lecą 600-1400 j./s, więc lot na punkt przechwycenia, ogień tylko z bliska i z gazem (bez stawania w miejscu) */
    const lead=(sp,max)=>{const p=u.m.position.clone().sub(G.H.pos),v=u.vl;let t=p.length()/sp;for(let i=0;i<5;i++)t=Math.min(max,p.clone().addScaledVector(v,t).length()/sp);return u.m.position.clone().addScaledVector(v,t)},dist=()=>G.H.pos.distanceTo(u.m.position),alive=()=>u.m.visible&&!(u.dead>0)&&!(u.dying>0);
    if(dist()>1100){B.fly(()=>lead(Math.max(1500,G.H.spd+G.H.gv.length()),4),900,12,true);if(F.talk)break;if(dist()>1800)continue}
    if(G.S.hover)B.hover(false);B.down('KeyW');for(let i=0;i<8&&alive()&&!F.talk&&dist()<1800;i++)B.shoot(()=>lead(560,3),.6);B.up('KeyW');if(r.units.some(u=>(u.pDmg||0)>0))hits=true}
   return {d0,f,goal,onArrival,st0,st:F.story.state,oc:F.story.outcome,kills:F.kills-k0,hits,who:B.dlg()?.who,t:Math.round(B.t)}});
  ok('piraci czekają na gracza: po dolocie rajd trwa ('+C.d0+' j. drogi)',C.st0==='convoy'&&C.onArrival>=2&&C.f?.ok,C);
  ok('gracz sam rozstrzyga rajd i odzywa się Wesna',C.st==='decision'&&C.who==='chronicle_captain'&&['saved','lost'].includes(C.oc)&&(C.kills>0||C.hits),C);
  const D=await run('decyzja',ch=>{const d=B.dlg();B.talk(['Halszka','nagrania','wieziecie']);if(ch==='give')B.pick('Zawieź');else{B.pick('Bo był');B.pick(ch==='split'?'pół':'cały');B.step(10);B.pick(0)}B.step(10);return {tx:d.tx,st:F.story.state,ch:F.story.choice,goal:B.goal()}},CH);
  ok('wybór w sprawie żaru: '+CH,D.ch===CH&&D.st===(CH==='take'?'reward':'consequence'),D);
  if(CH!=='take'){const W=await run('Sarga',()=>{const r=B.travel('SARGA',0),w=F.landed?B.walk(B.chief,12,60):null;B.step(20);const d=B.dlg();if(d)B.talk(['Co u was','wieżę']);return {r,w,who:d?.who,st:F.story.state,em:F.story.ember,goal:B.goal()}});
   ok('dojście pieszo do Jaremy na Sardze, żar na wieży',W.who==='chronicle_warden'&&W.st==='reward'&&W.em==='tower',W)}
  const O=await run('Orion 2',()=>{const o=F.beings.find(b=>b.d.id==='orion'),r=B.fly(()=>o.g.position.clone().add(new G.THREE.Vector3(0,o.d.h*.5,0)),230,400);B.key('KeyT');B.step(2);const d=B.dlg();if(d)B.talk([0,0,0,0]);return {r,d:d?.tx,st:F.story.state,goal:B.goal()}});
  ok('powrót do Oriona i trop Lewiatana',O.r.ok&&O.st==='leviathan',O);
  const L=await run('Lewiatan',()=>{B.step(20);const h=F.bhs.slice().sort((a,b)=>a.ctr.distanceTo(G.H.pos)-b.ctr.distanceTo(G.H.pos))[0],r=B.fly(()=>h.ctr,h.Rs*11+900,300);B.key('Digit2');for(let k=0;k<4&&!F.boss;k++){B.shoot(()=>h.ctr,3.2);B.step(150)}
   const boss=!!F.boss,goal=B.goal();B.key('Digit1');let n=0;for(;n<300&&F.boss;n++){const e=F.boss.encounter;if(!e?.open){B.step(30);continue}B.key('KeyY');B.shoot(()=>F.boss?F.boss.pos:G.H.pos,1.2);if(F.boss&&G.H.pos.distanceTo(F.boss.pos)>1500)B.fly(()=>F.boss?.pos||G.H.pos,900,8)}
   B.step(90);return {r,boss,goal,n,st:F.story.state,done:F.story.done,collar:F.memory.has('secret_found',{id:'act1:collar'}),t:Math.round(B.t)}});
  ok('strzał w czarną dziurę budzi Lewiatana, walka zamyka akt I',L.boss&&L.done&&L.collar,L);
  const log=await p.evaluate(()=>B.log);
  ok('wszystkie okna rozmów mieszczą się na ekranie 640x360 ('+log.length+' kwestii)',log.length>8&&log.every(d=>d.fit),log.filter(d=>!d.fit).map(d=>[d.who,d.h]));
  if(process.env.DIALOGI)for(const d of log)console.log('  '+d.t+'s '+d.nm+': '+d.tx+'\n      > '+d.pick);
 }catch(e){console.error(e);bad++}
 ok('0 błędów strony',!s.errors.length,s.errors);
 console.log(bad?'FAIL: '+bad:'ALL PASS');await s.close();process.exit(bad?1:0)})();
