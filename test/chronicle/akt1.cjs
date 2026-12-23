'use strict';
/* AKT I „Ostatnia transmisja" i trzy konsekwencje w prawdziwej grze (?test=1, pętla __M.update).
   Dialogi przez prawdziwe klawisze (T, spacja, 1–3) i drzewa DLG; Echo przez F.echoes.hit (to samo wywołanie co Błysk);
   rajd prawdziwy (F.eco.forceRaid) rozstrzyga symulacja ekosystemu; zapis/wczytanie w środku aktu.
   Wstrzyknięte (opisane w wyniku): zniszczenie zamieszkanej planety dla UCHODŹCÓW (wpis pamięci, nie rozcięcie NEMEI) i walka z Lewiatanem (zdarzenia bossa).
   node test/chronicle/akt1.cjs http://127.0.0.1:4173/ */
const {open}=require('../flota/lib.cjs');
const out=[],ok=(n,c,x)=>{out.push([n,!!c]);console.log((c?'PASS ':'FAIL ')+n+(x!==undefined?'  '+JSON.stringify(x):''))};
const URL_=process.argv[2]||'http://127.0.0.1:4173/';
const helpers=()=>{
 window.kd=c=>dispatchEvent(new KeyboardEvent('keydown',{code:c}));
 window.dlg=()=>{kd('Space');const el=document.getElementById('dlg');return {on:el.classList.contains('on'),nm:el.querySelector('.nm').textContent,ti:el.querySelector('.ti').textContent,tx:el.querySelector('.tx').textContent,who:F.talk?.d?.id||null}};
 window.goal=()=>{const g=[...document.body.children].find(d=>d.tagName==='DIV'&&d.style.top.startsWith('clamp(4px')&&d.style.zIndex==='20');return g?g.textContent:''};
 // idzie po drzewie bieżącej rozmowy prawdziwymi klawiszami do opcji o następniku target
 window.goTo=target=>{const path=[];for(let g=0;g<12;g++){kd('Space');const b=F.talk;if(!b)return {r:'closed',path};const tree=F.DLG[b.d.id].tree,tx=document.querySelector('#dlg .tx').textContent;
   const key=Object.keys(tree).find(k=>tree[k].t===tx);if(!key)return {r:'nokey',tx,path};
   const prev={[key]:null},Q=[key];let hit=null;
   while(Q.length&&!hit){const k=Q.shift();tree[k].o.forEach((o,i)=>{if(hit)return;if(o[1]===target)hit={k,i};else if(o[1]&&tree[o[1]]&&!(o[1] in prev)){prev[o[1]]={k,i};Q.push(o[1])}})}
   if(!hit)return {r:'nopath',key,path};
   let st=hit,cur=hit.k;while(cur!==key){st=prev[cur];cur=st.k}
   path.push(key+'#'+(st.i+1));kd('Digit'+(st.i+1));if(st===hit)return {r:'ok',path}}
  return {r:'loop',path}};
 window.toBeing=id=>{const {H,THREE:T}=G,b=F.beings.find(x=>x.d.id===id);H.pos.copy(b.g.position).add(new T.Vector3(0,b.d.h*.6,b.d.h*1.6).applyQuaternion(b.g.quaternion));H.gv.setScalar(0);H.spd=0;G.S.hover=true;step(4,30);const real=F.nearB?.d?.id||null;F.nearB=b;return real||'ustawiony'};
 window.memTick=s=>{for(let i=0;i<s;i++)F.memory.tick(1)};
};
const dump=s=>({st:F.story.state,obj:F.storyObj?.text||null});
(async()=>{
 let s=await open(URL_);let p=s.p;const errs=[];const keep=()=>errs.push(...s.errors);
 await p.evaluate(helpers);
 /* 1. Orion: T, droga do „Znajdę go." */
 const A=await p.evaluate(()=>{G.S.hp=100;G.H.inv=1e9;const near=toBeing('orion');kd('KeyT');const d0=dlg();const r=goTo('__story:accept');step(3,30);
   return {near,d0:{nm:d0.nm,who:d0.who,tx:d0.tx.slice(0,30)},r,st:F.story.state,echo:F.echoes.active?.i??null,obj:F.storyObj?.id,goal:goal(),talk:!!F.talk}});
 ok('Orion przez T otwiera wątek aktu I; wybór „Znajdę go." startuje Echo 4 i cel na HUD',A.d0.who==='orion'&&A.r.r==='ok'&&A.st==='echo'&&A.echo===4&&A.obj==='act1.echo'&&A.goal.startsWith('★ Odzyskaj Echo')&&!A.talk,A);
 /* 2. Echo: rdzenie rozbite tym samym wywołaniem co Błysk */
 const B=await p.evaluate(()=>{const {H,THREE:T}=G;let ep=null;const orig=G.echoRoute;G.echoRoute=o=>{if(o&&o.echo)ep=o.p.clone();return orig?.(o)};
   const wasLanded=F.landed?.n||null;F.echoes.stop();F.echoes.start(4);const moved=F.restorePos({layout:3,abs:ep.clone().add(new T.Vector3(0,600,0)).toArray()});step(4,30);
   const live=F.echoes.active?.live;let hits=0;for(let i=0;i<10&&F.echoes.active;i++){if(F.echoes.hit(ep,ep,10))hits++;step(1,30)}
   G.echoRoute=orig;step(20,30);const d=dlg();
   return {wasLanded,moved,landed:F.landed?.n||null,live,hits,rec:F.echoes.save()[4],st:F.story.state,dlg:d.who,nm:d.nm,mem:F.memory.has('secret_found',{id:'echo:4'})}});
 ok('Echo 4 odzyskane → pamięć secret_found echo:4 → dialog transmisji',B.live&&B.hits>=3&&B.rec>0&&B.st==='transmission'&&B.dlg==='chronicle_echo'&&B.mem,B);
 /* 3. transmisja → rajd na konwój */
 const C=await p.evaluate(()=>{const r=goTo('__story:transmission_done');step(3,30);const sr=F.storyRaid;
   return {r:r.r,st:F.story.state,raid:!!sr,cv:sr?.cv.i,hunted:!!sr?.cv.hunted,obj:F.storyObj?.id,goal:goal(),mem:F.memory.has('secret_found',{id:'act1:transmission'})}});
 ok('koniec transmisji uruchamia prawdziwy rajd piratów na konwój, cel „Obroń konwój"',C.r==='ok'&&C.st==='convoy'&&C.raid&&C.hunted&&C.obj==='act1.convoy'&&C.goal.includes('Obroń konwój')&&C.mem,C);
 /* 4. rajd rozstrzyga symulacja ekosystemu (gracz daleko) → decyzja Wesny */
 const D=await p.evaluate(()=>{let t=0;for(;t<600&&F.story.state==='convoy';t+=1){step(30,30)}const d=dlg();return {t,st:F.story.state,out:F.story.outcome,dlg:d.who,nm:d.nm,lost:F.eco.stats.lost}});
 ok('rajd rozstrzygnięty w grze → dialog decyzji kapitan Wesny',D.st==='decision'&&['saved','lost','missed'].includes(D.out)&&D.dlg==='chronicle_captain',D);
 /* 5. zapis w środku aktu i wczytanie */
 await p.evaluate(()=>{F.save()});const storage=await s.ctx.storageState();keep();await s.close();
 s=await open(URL_,{storage});p=s.p;await p.evaluate(helpers);
 const E=await p.evaluate(()=>{step(3,30);const d=dlg();return {st:F.story.state,dlg:d.who,on:d.on,out:F.story.outcome,mig:F.migrated}});
 ok('wczytanie w stanie decyzji przywraca dialog Wesny',E.st==='decision'&&E.dlg==='chronicle_captain'&&E.on&&E.out===D.out&&E.mig===0,E);
 /* 6a. wybór „weź żar": okruch pamięci, Duch Słońca, nagroda Oriona */
 const F1=await p.evaluate(()=>{G.S.hp=100;G.H.inv=1e9;F.sl=10;const r=goTo('__story:take');step(2,30);const d=dlg();const a={r:r.r,st:F.story.state,ch:F.story.choice,dlg:d.who,sl:Math.round(F.sl),light:Math.round(G.S.buffs.light||0)};
   const r2=goTo('__story:memory_done');step(2,30);a.r2=r2.r;a.st2=F.story.state;a.obj2=F.storyObj?.id;
   const o=F.beings.find(x=>x.d.id==='orion');const rep0=o.rep,res0=F.res;a.near=toBeing('orion');kd('KeyT');a.dlg3=dlg().who;const r3=goTo('__story:hint_done');step(2,30);
   a.r3=r3.r;a.st3=F.story.state;a.dres=Math.round(F.res-res0);a.drep=o.rep-rep0;a.obj3=F.storyObj?.id;a.ember=F.memory.last('dialogue_choice',{id:'act1.ember'})?.x?.choice;
   a.sargaRep=F.memory.reputation('sarga');return a});
 ok('„weź żar": okruch pamięci + Duch Słońca (F.sl 100, światło 60 s), potem Orion: +80 materii, zażyłość, cel Lewiatan',F1.r==='ok'&&F1.ch==='take'&&F1.dlg==='chronicle_memory'&&F1.sl>=99&&F1.light>=59&&F1.r2==='ok'&&F1.st2==='reward'&&F1.obj2==='act1.orion'&&F1.dlg3==='orion'&&F1.r3==='ok'&&F1.st3==='leviathan'&&F1.dres>=80&&F1.drep>=2&&F1.obj3==='act1.leviathan'&&F1.ember==='take'&&F1.sargaRep<0,F1);
 /* 6b. Lewiatan (zdarzenia bossa wstrzyknięte: walka poza zakresem tego testu) */
 const F2=await p.evaluate(()=>{F.chron(F.story.onEvent('boss_spawned',{id:'leviathan'}));const a=F.storyObj?.text;F.memory.record('boss_defeated',{id:'leviathan'});F.chron(F.story.onEvent('boss_defeated',{id:'leviathan'}));step(2,30);return {fight:a,st:F.story.state,done:F.story.done,obj:F.storyObj}});
 ok('Lewiatan: cel walki, po wygranej koniec aktu I [zdarzenia wstrzyknięte]',F2.fight==='Pokonaj Lewiatana'&&F2.st==='done'&&F2.done&&F2.obj===null,F2);
 keep();await s.close();
 /* 7. ten sam zapis, wybór „oddaj żar": wizyta w Studniach Ochry i WDZIĘCZNOŚĆ strażnika */
 s=await open(URL_,{storage});p=s.p;await p.evaluate(helpers);
 const H1=await p.evaluate(()=>{step(3,30);const r=goTo('__story:give');step(2,30);const a={r:r.r,st:F.story.state,obj:F.storyObj?.id,goal:goal()};
   const wi=F.life.worlds.findIndex(w=>w.n==='SARGA');F.life.travel(wi,0);step(240,30);a.landed=F.landed?.n;a.site=F.life.zone?.site?.id;
   const ch=F.life.zone?.people?.[0];G.H.pos.copy(ch.world);G.H.gv.setScalar(0);step(20,30);const d=dlg();a.dlg=d.who;a.nm=d.nm;
   const r2=goTo('__story:visit_done');step(2,30);a.r2=r2.r;a.st2=F.story.state;a.obj2=F.storyObj?.id;return a});
 ok('„oddaj żar": cel Sarga, lądowanie, strażnik Studni Ochry rozmawia sam (wizyta), potem cel „Wróć do Oriona"',H1.r==='ok'&&H1.st==='consequence'&&H1.obj==='act1.visit'&&H1.goal.includes('Sardze')&&H1.landed==='SARGA'&&H1.dlg==='chronicle_warden'&&H1.r2==='ok'&&H1.st2==='reward'&&H1.obj2==='act1.orion',H1);
 const H2=await p.evaluate(()=>{const ch=F.life.zone.people[0];G.H.pos.copy(ch.world);G.H.gv.setScalar(0);step(2,30);G.S.hp=40;F.res=1000;
   kd('KeyT');const d=dlg(),g=F.gratNow;const cost=g.services.find(x=>x.id==='repair')?.cost;const r=goTo('__cons:buy:repair');step(1,30);const d2=dlg();
   const a={who:d.who,ti:d.ti,tx:d.tx,mood:g.mood,cost,r:r.r,hp:G.S.hp,spent:1000-Math.round(F.res),after:d2.tx};kd('Escape');return a});
 ok('WDZIĘCZNOŚĆ: strażnik pamięta oddany żar (tekst), cena naprawy obniżona, naprawa działa jak u Jeźdźca',H2.who.startsWith('chronicle_warden_SARGA')&&H2.tx.includes('Żar od Wesny')&&['friendly','grateful'].includes(H2.mood)&&H2.cost<60&&H2.r==='ok'&&H2.hp===100&&H2.spent===H2.cost&&H2.after.startsWith('Zrobione'),H2);
 keep();await s.close();
 /* 8. DZIEDZICTWO: planeta Stwórcy rozwija życie, przeżywa wczytanie */
 s=await open(URL_);p=s.p;await p.evaluate(helpers);await p.waitForFunction(()=>!!F.mkProp,null,{timeout:120000});
 const L1=await p.evaluate(()=>{const {H,S,THREE:T}=G,far=F.planets.reduce((a,b)=>a.ctr.length()>b.ctr.length()?a:b);
   H.pos.copy(far.ctr).add(new T.Vector3(0,far.R+60000,0));H.gv.setScalar(0);H.spd=0;H.q.setFromUnitVectors(new T.Vector3(0,0,1),new T.Vector3(1,0,0));S.hover=true;
   F.res=99999;F.W.wpn=3;F.W.cd=0;const n0=F.planets.length;S.lmbDown=true;step(2,30);
   const b=F.planets.at(-1);const a={made:F.planets.length>n0&&b.made,memId:b.memId||null,mem:F.memory.has('planet_created',{id:b.memId})};
   for(let i=0;i<40&&!(b.birth>=1);i++)step(15,30);a.birth=b.birth;const n1=b.built.length;
   memTick(245);step(20,30);a.added=b.built.length-n1;a.stage=b.legacyApplied;F.W.wpn=2;F.save();return a});
 ok('DZIEDZICTWO: planeta Stwórcy w pamięci; po 245 s pierwsze życie (rekwizyty na planecie)',L1.made&&L1.memId&&L1.mem&&L1.birth>=1&&L1.added>=5&&L1.stage===1,L1);
 const st2=await s.ctx.storageState();keep();await s.close();
 s=await open(URL_,{storage:st2});p=s.p;await p.evaluate(helpers);await p.waitForFunction(()=>!!F.mkProp,null,{timeout:120000});
 const L2=await p.evaluate(id=>{step(3,30);const b=F.planets.find(x=>x.memId===id);const a={restored:!!b};if(!b)return a;for(let i=0;i<40&&!(b.birth>=1);i++)step(15,30);step(20,30);a.stage=b.legacyApplied;a.built=b.built.length;
   memTick(480);step(20,30);a.stage2=b.legacyApplied;a.built2=b.built.length;return a},L1.memId);
 ok('DZIEDZICTWO po wczytaniu: planeta odtworzona z pamięci, etap życia wrócił, po 720 s osadnicy',L2.restored&&L2.stage===1&&L2.built>=5&&L2.stage2===2&&L2.built2>L2.built,L2);
 /* 9. UCHODŹCY (zniszczenie zamieszkanej planety wstrzyknięte do pamięci) */
 const R1=await p.evaluate(()=>{F.memory.record('planet_destroyed',{planet:'NEMEA',inhabited:true,x:{how:'cleave'}});const n0=F.eco.convoys.length;memTick(25);step(20,30);
   const rf=F.refugee;const a={spawned:!!rf,n:F.eco.convoys.length-n0,units:rf?.cv.units.length,to:rf?.r.to,tag:rf?.cv.refugees};if(!rf)return a;
   const u=rf.cv.units[0];G.H.pos.copy(rf.cv.pos).add(new G.THREE.Vector3(0,300,0));G.H.gv.setScalar(0);step(2,30);
   kd('KeyT');const d=dlg();a.dlg=d.who;a.nm=d.nm;a.tx=d.tx;const r=goTo('__cons:refugee_escort');step(2,30);a.r=r.r;a.obj=F.consObj?.id;a.goal=goal();
   rf.cv.u=.998;step(60,30);a.done=rf.done;a.saved=F.memory.has('convoy_saved',{id:rf.r.key});a.obj2=F.consObj;return a});
 ok('UCHODŹCY: konwój ocalałych z NEMEI wylatuje, ocalały rozmawia (T), eskorta → dotarcie zapisane w pamięci',R1.spawned&&R1.n===1&&R1.units===3&&R1.dlg==='chronicle_refugee'&&R1.tx.length>10&&R1.r==='ok'&&R1.obj==='cons.escort'&&R1.goal.includes('Odprowadź')&&R1.done&&R1.saved&&R1.obj2===null,R1);
 keep();await s.close();
 ok('0 pageerror',errs.length===0,errs.slice(0,5));
 const bad=out.filter(x=>!x[1]).length;console.log(bad?'FAILED '+bad:'ALL PASS');process.exit(bad?1:0)})().catch(e=>{console.error(e);process.exit(1)});
