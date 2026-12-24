'use strict';
/* Sterowanie kontekstowe: T = jeden klawisz interakcji (rozmowa, zadanie i obrona u strażnika, cumowanie, odlot), B = wariant broni,
   podpowiedź pokazuje to, co klawisz zrobi, mapa ma cele podróży, a dawne klawisze (E, 6, 7, C, V, J) działają dalej.
   node test/sterowanie/kontekst.cjs http://127.0.0.1:4173/ */
const {open}=require('../flota/lib.cjs');
const out=[],ok=(n,c,x)=>{out.push(!!c);console.log((c?'PASS ':'FAIL ')+n+(x!==undefined?'  '+JSON.stringify(x):''))};
(async()=>{const s=await open(process.argv[2],{w:1280,h:720}),p=s.p;
 await p.evaluate(()=>{window.kd=(code,o={})=>dispatchEvent(new KeyboardEvent('keydown',{code,...o}));
  window.pick=re=>{const d=document.querySelector('#dlg');if(!F.talk)return 'brak rozmowy';dispatchEvent(new KeyboardEvent('keydown',{code:'Space'}));const o=[...d.querySelectorAll('.op div')],i=o.findIndex(x=>re.test(x.textContent));if(i<0)return 'brak: '+o.map(x=>x.textContent).join('|');kd('Digit'+(i+1));return 'ok'};
  window.goNemea=()=>{F.life.travel(F.life.worlds.findIndex(w=>w.n==='NEMEA'),0);step(460)};
  window.toChief=()=>{const c=F.life.zone.people[0];G.H.pos.copy(c.world);G.H.gv.setScalar(0);step(6)}});
 // cumowanie: T i E
 const D=await p.evaluate(()=>{const T=G.THREE,near=()=>{for(const q of F.ships.filter(x=>x.m.visible&&!x.dead)){F.restorePos({layout:F.LAYOUT,abs:q.m.position.clone().add(new T.Vector3(0,60,0)).toArray()});G.S.hover=true;G.H.spd=0;step(1);if(F.canDock)return true}return false};
  const a={near:near()};step(1);a.hint=F.hint.interact()?.[1];a.txt=F.hint.text(0).replace(/<[^>]+>/g,'');kd('KeyT');a.docked=!!F.dock;a.hint2=F.hint.interact()?.[1];step(3);kd('KeyT');a.undocked=!F.dock;
  near();kd('KeyE');a.e=!!F.dock;step(3);kd('KeyE');a.e2=!F.dock;return a});
 ok('statek: podpowiedź i T cumuje, T odlatuje',D.near&&D.hint==='dock'&&/zacumuj/.test(D.txt)&&D.docked&&D.hint2==='undock'&&D.undocked,D);ok('E cumuje i odlatuje jak dotąd',D.e&&D.e2,[D.e,D.e2]);
 // Pierwotny
 const N=await p.evaluate(()=>{const o=F.beings.find(b=>b.d.id==='lyra')||F.beings[0];F.nearB=o;const h=F.hint.interact();kd('KeyT');const t=F.talk?.d.id;kd('KeyT');return {h,t,id:o.d.id,closed:!F.talk}});
 ok('postać: T otwiera i zamyka rozmowę',N.h[1]==='talk'&&N.t===N.id&&N.closed,N);
 // strażnik osady: zadanie i obrona w rozmowie
 const W=await p.evaluate(()=>{F.nearB=null;goNemea();const a={landed:F.landed?.n,eHint:/start z planety/.test(F.hint.text(0))};toChief();F.nearB=null;const z=F.life.zone,st=z.site;a.h=F.hint.interact()?.[1];st.quest=0;st.taken=0;
  if(F.talk)kd('Escape');kd('KeyT');a.r=pick(/nasiona/);step(2);a.quest=st.quest;a.closed=!F.talk;
  toChief();kd('KeyT');a.noSeeds=pick(/nasiona/).startsWith('brak:');kd('Escape');
  st.taken=7;toChief();const r0=F.res;kd('KeyT');a.r2=pick(/trzy nasiona/);step(2);a.done=st.quest;a.res=F.res-r0;
  toChief();kd('KeyT');a.r3=pick(/obrony|Odbij/);step(2);a.raid=!!z.raid;toChief();kd('KeyT');a.noRaid=pick(/obrony/).startsWith('brak:');kd('Escape');return a});
 ok('strażnik: zadanie z nasionami przez T i wybór',W.landed==='NEMEA'&&W.h==='warden'&&W.r==='ok'&&W.quest===1&&W.closed&&W.noSeeds&&W.r2==='ok'&&W.done===2&&W.res===55,W);
 ok('strażnik: obrona osady przez T, bez powtórki w trakcie',W.r3==='ok'&&W.raid&&W.noRaid,[W.r3,W.raid,W.noRaid]);
 // dawne 6 i 7
 const O=await p.evaluate(()=>{const w=F.life.worlds.findIndex(w=>w.n==='SARGA');F.life.travel(w,1);step(460);toChief();if(F.talk)kd('Escape');const z=F.life.zone,st=z.site;st.quest=0;kd('Digit6');step(2);const q=st.quest;toChief();kd('Digit7');step(2);return {l:F.landed?.n,q,raid:!!z.raid}});
 ok('dawne klawisze 6 i 7 działają',O.q===1&&O.raid,O);
 // B, C, V
 const V=await p.evaluate(()=>{F.unl=['ZIELONA','LODOWA'];F.W.wpn=3;F.W.ch=false;const k=F.kind,pt=F.pt;kd('KeyB');const a=F.kind-k;kd('KeyC');const b=F.kind-k;kd('KeyB',{shiftKey:true});const c=F.pt!==pt;const k2=F.kind-k;kd('KeyV');const d=F.pt===pt;F.W.wpn=2;const t=F.W.tier;F.kills=9;kd('KeyB');return {a,b,c,k2,d,tier:F.W.tier-t}});
 ok('B: rekwizyt, Shift+B: planeta (Stwórca), B: moc (miecz); C i V jak dotąd',V.a===1&&V.b===2&&V.k2===2&&V.c&&V.d&&V.tier===1,V);
 // podpowiedzi znikają, gdy nie mają zastosowania
 const H=await p.evaluate(()=>{const b=F.planets[0],T=G.THREE;F.restorePos({layout:F.LAYOUT,abs:b.ctr.clone().add(new T.Vector3(0,b.R*6,0)).toArray()});F.nearB=null;F.helpOn=false;F.helpT=60;F.sl=100;F.spWant=false;G.S.hp=100;G.S.hover=true;step(3);const a={txt:F.hint.text(0),bar:F.hint.stellar(),help:document.getElementById('help').style.opacity,panel:F.life.panel.textContent};F.sl=60;a.bar2=F.hint.stellar();kd('KeyH');step(1);a.help2=document.getElementById('help').style.opacity;a.full=/zejście Heliosa/.test(document.getElementById('help').textContent);return a});
 ok('pusty kosmos: bez podpowiedzi i pasków; pasek Q wraca, gdy zużyty; H pokazuje pełną listę',H.txt===''&&!H.bar&&H.help==='0'&&!/podróż na|mapa i cele/.test(H.panel)&&H.bar2&&+H.help2>.5&&H.full,H);
 // mapa: cele podróży
 const M=await p.evaluate(()=>{kd('KeyM');const b=[...document.querySelectorAll('#atlas [data-trip]')],n=b.map(x=>x.textContent);b.find(x=>x.textContent==='VELIN').click();const t=F.life.trip?.b?.n,closed=document.getElementById('atlas').hidden;step(460);return {n,t,closed,l:F.landed?.n}});
 ok('mapa M: cele podróży, klik zaczyna zejście',M.n.length>=5&&M.t==='VELIN'&&M.closed&&M.l==='VELIN',M);
 ok('0 błędów strony',!s.errors.length,s.errors.slice(0,3));await s.close();
 const bad=out.filter(x=>!x).length;console.log(bad?'FAILED '+bad:'ALL PASS');process.exit(bad?1:0)})().catch(e=>{console.error(e);process.exit(1)});
