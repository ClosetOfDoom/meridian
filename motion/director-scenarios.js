/* Scenariusze QA trybu reżyserskiego (?dev=1&test=1). Każdy scenariusz ustawia prawdziwy stan gry i steruje wejściem gracza
   (G.keys, S.lmb*, S.aim) – bez podmieniania wyników gry. run(name) zwraca kontroler {title,dur,views,note} i ustawia window.__QA:
     __QA.advance(n) – n klatek po 1/60 s (scenariusz.tick + __M.frame z renderem), __QA.t – czas scenariusza
   Widoki: 'game' (kamera gry), 'side', 'front' (kamera reżysera wokół bohatera). Runner: tools/qa/run.cjs. */
const LIST={};
const def=(id,title,o)=>{LIST[id]={id,title,...o}};
export const SCENARIOS=()=>Object.values(LIST).map(s=>({id:s.id,title:s.title,dur:s.dur,views:s.views||['game'],pending:s.pending||null}));

function ctx(G,api){
 const {THREE:T,H,S}=G,F=window.F,V=(...a)=>new T.Vector3(...a),keys=G.keys;
 const planet=n=>F.planets.find(b=>b.n===n&&!b.made);
 const clearKeys=()=>{for(const k in keys)keys[k]=false;S.lmb=false};
 // lądowanie na powierzchni w kierunku d (jak test/glade/walk360)
 // ląd: pierwszy kierunek (spirala wokół d) wyraźnie nad poziomem morza
 const dry=(b,d)=>{const sea=b.sea!==undefined?b.sea:-1e9,R=b.R;const ok=x=>F.tH(b,x,true)>sea+40/R;d=d.clone().normalize();if(ok(d))return d;
  const u=Math.abs(d.y)<.9?V(0,1,0):V(1,0,0),a=V().crossVectors(d,u).normalize(),bb=V().crossVectors(d,a);
  for(let i=1;i<400;i++){const r=i*.004,th=i*2.39996,x=d.clone().addScaledVector(a,r*Math.cos(th)).addScaledVector(bb,r*Math.sin(th)).normalize();if(ok(x))return x}return d};
 const land=(b,d,wet=false)=>{d=wet?d.clone().normalize():dry(b,d);F.restorePos({pl:b.n,rel:d.clone().multiplyScalar(1.02).toArray(),landed:true,h:1});
  // kilka jednostek nad gruntem: grawitacja wywołuje prawdziwe lądowanie gry (land(), kierunek F.hd)
  H.pos.copy(b.ctr).addScaledVector(d,b.R*(1+F.tH(b,d,true))+4);H.gv.setScalar(0);H.spd=0;S.hover=false;
  for(let i=0;i<120&&F.landed!==b;i++)window.__M.update(1/60);for(let i=0;i<30;i++)window.__M.update(1/60)};
 // kierunek lotu sprawdzany na faktycznym wektorze G.fwd po jednej klatce (konwencja osi bohatera)
 const space=(p,dir,hover=false)=>{F.restorePos({layout:F.LAYOUT,abs:p.toArray()});S.hover=hover;if(!dir)return;const d=dir.clone().normalize();
  for(let k=0;k<3;k++){window.__M.update(1/60);H.q.premultiply(new T.Quaternion().setFromUnitVectors(G.fwd.clone().normalize(),d))}window.__M.update(1/60);F.restorePos({layout:F.LAYOUT,abs:p.toArray()});H.spd=0};
 const frontier=(name,site=0)=>{const i=F.life.worlds.findIndex(w=>w.n===name);F.life.travel(i,site);return i};
 return {T,H,S,F,V,keys,planet,clearKeys,land,space,frontier,api};
}

/* ——— lokomocja ——— */
def('01-forward','Chód i bieg do przodu po ZIELONEJ',{dur:6,views:['game','side','front'],setup(c){c.land(c.planet('ZIELONA'),c.V(.3,1,.2));c.api.hour(10)},
 tick(c,t){c.keys.KeyW=t>.5;c.keys.ShiftLeft=t>3.2}});
def('02-strafe-pivot','Strafe, cofanie, zwroty 90° i 180°',{dur:8,views:['game','side'],setup(c){c.land(c.planet('ZIELONA'),c.V(-.4,1,.1));c.api.hour(11)},
 tick(c,t){const k=c.keys;k.KeyW=t<1.5||t>5.5&&t<6.5;k.KeyA=t>1.5&&t<3;k.KeyD=t>3&&t<4.2;k.KeyS=t>4.2&&t<5.5;if(t>6.5&&t<8)k.KeyD=k.KeyW=true}});
def('03-sprint-brake','Start sprintu, sprint i hamowanie',{dur:6,views:['side','game'],setup(c){c.land(c.planet('ZIELONA'),c.V(.1,1,-.5));c.api.hour(9)},
 tick(c,t){c.keys.KeyW=t>.4&&t<4;c.keys.ShiftLeft=t>.4&&t<4}});
def('04-weapon-align','Miecz: dłoń, nadgarstek, postawa po ataku',{dur:5,views:['front','side'],setup(c){c.land(c.planet('ZIELONA'),c.V(.25,1,.35));c.api.hour(12);c.F.W.wpn=2;c.F.W.mode=0},
 tick(c,t){c.S.lmb=(t>.8&&t<.9)||(t>1.6&&t<1.7)||(t>2.4&&t<2.5);if(c.S.lmb&&!c._d){c.S.lmbDown=true}c._d=c.S.lmb;if(!c.S.lmb&&c._u!==c.S.lmb)c.S.lmbUp=true;c._u=c.S.lmb}});
/* ——— lot ——— */
def('05-flight-steer','Lot: skręty w lewo i w prawo (przechył)',{dur:7,views:['game','front'],setup(c){const b=c.planet('ZIELONA');c.space(b.ctr.clone().add(c.V(0,b.R*3,0)),c.V(1,0,0))},
 tick(c,t){const k=c.keys;k.KeyW=true;k.KeyA=t>1.5&&t<3.5;k.KeyD=t>4.5&&t<6.5}});
def('06-ultra','Boost i ultraprędkość, hamowanie',{dur:8,views:['game','side'],setup(c){const b=c.planet('LODOWA');c.space(b.ctr.clone().add(c.V(0,b.R*4,0)),c.V(0,0,1))},
 tick(c,t){c.keys.KeyW=t<6;c.keys.ShiftLeft=t>1&&t<6}});
def('22-atmo-entry','Podróż J na NEMEĘ: przelot, wejście w atmosferę, zejście',{dur:8,views:['game'],setup(c){const b=c.planet('ZIELONA');c.space(b.ctr.clone().add(c.V(0,b.R*2.2,0)));c.frontier('NEMEA',0)},
 tick(){}});
/* ——— walka ——— */
const hold=(c,t,a,b)=>{const on=t>a&&t<b;if(on&&!c._h){c.S.lmbDown=true}if(!on&&c._h){c.S.lmbUp=true}c.S.lmb=on;c._h=on};
def('07-charged','Naładowany atak mieczem (ładowanie, wyzwolenie)',{dur:5,views:['game','side'],setup(c){c.land(c.planet('ZIELONA'),c.V(-.2,1,-.3));c.api.hour(17);c.F.W.wpn=2;c.F.W.mode=0},
 tick(c,t){c.H.inv=1e9;hold(c,t,.5,2.8)}});
def('08-planet-cut','Naładowane cięcie planety',{dur:9,views:['game'],setup(c){const b=c.planet('LODOWA'),d=c.V(1,0,0);c.space(b.ctr.clone().addScaledVector(d,-(b.R+2600)),d);c.F.W.wpn=2;c.F.W.mode=0},
 tick(c,t){hold(c,t,.5,2.8)}});
def('09-bow','Łuk gwiezdny: celowanie, naciąg, strzał',{dur:5,views:['game','side'],setup(c){c.land(c.planet('ZIELONA'),c.V(.5,1,0));c.api.hour(13);c.F.W.wpn=1},
 tick(c,t){c.S.aim=t>.5&&t<4.5;hold(c,t,1,2.6)}});
def('10-beam','Promień słoneczny: ładowanie i wystrzał',{dur:5,views:['game','side'],setup(c){c.land(c.planet('ZIELONA'),c.V(.5,1,.3));c.api.hour(19);c.F.W.wpn=2},
 tick(c,t){c.H.inv=1e9;c.S.aim=t>.5&&t<4.6;hold(c,t,1,3.6)}});
/* ——— środowisko ——— */
def('11-jungle','Przejście przez dżunglę ZIELONEJ',{dur:8,views:['game'],setup(c){c.land(c.planet('ZIELONA'),c.V(-.3,1,.6));c.api.hour(8)},
 tick(c,t){c.keys.KeyW=true;c.keys.KeyA=t>3&&t<4}});
def('12-occlusion','Kamera wśród drzew: czy bohater pozostaje widoczny',{dur:6,views:['game'],setup(c){c.land(c.planet('ZIELONA'),c.V(.6,1,-.2));c.api.hour(14)},
 tick(c,t){c.keys.KeyW=true;c.keys.KeyD=t>2&&t<3.4}});
def('14-wildlife','Zwierzęta na NEMEI',{dur:8,views:['game'],setup(c){c.frontier('NEMEA',0);for(let i=0;i<220;i++)window.__M.update(1/30);c.api.hour(10)},
 tick(c,t){c.keys.KeyW=t>2&&t<5}});
def('21-creation','Tworzenie planety (Stwórca)',{dur:7,views:['game'],setup(c){const far=c.F.planets.reduce((a,b)=>a.ctr.length()>b.ctr.length()?a:b);c.space(far.ctr.clone().add(c.V(0,far.R+60000,0)),c.V(1,0,0));c.F.res=99999;c.F.W.wpn=3;c.F.W.cd=0},
 tick(c,t){if(t>.3&&!c._made){c._made=1;c.S.lmbDown=true}}});
def('24-water','Woda: wejście, pływanie, wyjście (VELIN, wybrzeże)',{dur:10,views:['game'],setup(c){c.frontier('VELIN',0);for(let i=0;i<220;i++)window.__M.update(1/30);c.api.hour(12);const b=c.F.landed,R=b.R,n=c.H.pos.clone().sub(b.ctr).normalize(),dep=d=>(b.sea-c.F.tH(b,d,true))*R,u=Math.abs(n.y)<.9?c.V(0,1,0):c.V(1,0,0),a=c.V().crossVectors(n,u).normalize(),q=c.V().crossVectors(n,a);let w=null;for(let r=8;r<R*.6&&!w;r+=Math.max(4,r*.02))for(let k=0;k<48;k++){const th=k/48*Math.PI*2,t=a.clone().multiplyScalar(Math.cos(th)).addScaledVector(q,Math.sin(th));if(dep(n.clone().addScaledVector(t,r/R).normalize())>6){w={r,t};break}}if(!w)throw Error('brak morza na VELIN');let lo=0,hi=w.r;for(let k=0;k<30;k++){const m=(lo+hi)/2;if(dep(n.clone().addScaledVector(w.t,m/R).normalize())>0)hi=m;else lo=m}let s=hi;while(s>0&&dep(n.clone().addScaledVector(w.t,s/R).normalize())>-8)s-=1;c.land(b,n.clone().addScaledVector(w.t,s/R).normalize(),true);const nn=c.H.pos.clone().sub(b.ctr).normalize(),tg=b.ctr.clone().addScaledVector(n.clone().addScaledVector(w.t,(hi+40)/R).normalize(),R).sub(c.H.pos);tg.addScaledVector(nn,-tg.dot(nn)).normalize();c.F.hd.copy(tg)},
 tick(c,t){c.H.inv=1e9;c.keys.KeyW=t>.3;c.keys.ShiftLeft=t>.3;if(t>6&&!c._back){c._back=1;c.F.hd.negate()}}});
/* ——— NPC, fabuła, osady ——— */
def('13-npc','Rozmowa z Orionem',{dur:4,views:['game','front'],setup(c){const o=c.F.beings.find(b=>b.d.id==='orion'),{T}=c;o.g.updateMatrixWorld(true);const op=o.g.getWorldPosition(new T.Vector3()),p=op.clone().add(new T.Vector3(0,o.d.h*.35,o.d.h*1.5).applyQuaternion(o.g.quaternion));c.space(p,op.clone().add(new T.Vector3(0,o.d.h*.35,0)).sub(p),true)},
 tick(c,t){if(t>.5&&!c._t){c._t=1;c.F.nearB=c.F.beings.find(b=>b.d.id==='orion');dispatchEvent(new KeyboardEvent('keydown',{code:'KeyT'}))}}});
def('13b-npc-village','Rozmowa fabularna przy wodzu NEMEI (kamera dialogowa)',{dur:5,views:['game'],setup(c){c.frontier('NEMEA',0);for(let i=0;i<210;i++)window.__M.update(1/30);c.api.hour(11);const z=c.F.life.zone,b=c.F.landed||c.planet('NEMEA'),w=z.people[0].world,d=w.clone().sub(b.ctr).normalize(),t=c.V().crossVectors(d,c.V(0,1,0)).normalize();c.land(b,d.clone().multiplyScalar(b.R).addScaledVector(t,6).normalize())},
 tick(c,t){if(t>.6&&!c._t){c._t=1;c.F.storyDialog({who:'qa_kamera',name:'Wódz',title:'Osada NEMEA',node:'start',tree:{start:{t:'Kamera dialogowa – próba.',o:[['Dobrze','']]}}})}if(t>4.2&&c._t===1){c._t=2;dispatchEvent(new KeyboardEvent('keydown',{code:'Escape'}))}}});
def('17-defense','Obrona osady (Dominium)',{dur:8,views:['game'],setup(c){c.frontier('NEMEA',0);for(let i=0;i<210;i++)window.__M.update(1/30);const z=c.F.life.zone,b=c.F.landed||c.planet('NEMEA'),w=z.people[0].world,d=w.clone().sub(b.ctr).normalize(),t=c.V().crossVectors(d,c.V(0,1,0)).normalize();c.land(b,d.clone().multiplyScalar(b.R).addScaledVector(t,9).normalize())},
 tick(c,t){if(t>.3&&!c._d){c._d=1;dispatchEvent(new KeyboardEvent('keydown',{code:'Digit7'}))}c.keys.KeyW=t>2&&t<4}});
def('19-consequence','Konsekwencja: konwój uchodźców',{dur:5,views:['game'],setup(c){c.F.memory.record('planet_destroyed',{planet:'NEMEA',inhabited:true,x:{how:'qa'}});for(let i=0;i<25;i++)c.F.memory.tick(1);for(let i=0;i<20;i++)window.__M.update(1/30);const rf=c.F.refugee;if(rf){const fw=rf.cv.fw.clone().normalize(),p=rf.cv.pos.clone().addScaledVector(fw,2600).add(c.V(0,350,0));const sd=c.V().crossVectors(fw,c.V(0,1,0)).normalize();c.space(p,rf.cv.pos.clone().addScaledVector(sd,-900).sub(p),true)}},
 tick(){}});
/* ——— wymagające prac agentów ——— */
def('15-leviathan-spawn','Pojawienie się Lewiatana: zapaść dziury, rozdarcie, wynurzenie',{dur:10,views:['game'],setup(c){c.H.inv=1e9;c.S.hp=100;if(!c.F.leviathan.qaSpawn())throw Error('qaSpawn: boss istnieje albo szablon nie wczytany')},tick(c){c.H.inv=1e9}});
def('16-leviathan-fight','Walka z Lewiatanem: faza II (salwa, wir, pancerz)',{dur:12,views:['game'],setup(c){c.H.inv=1e9;c.S.hp=100;if(!c.F.leviathan.qaFight(2))throw Error('qaFight: brak spotkania')},tick(c){c.H.inv=1e9}});
// posterunek Dominium przy zajętej osadzie NEMEA 1 (motion/structure.js): dwa cięcia w lewą przednią nogę, zwrot, dwa w prawą –
// przednia połowa traci podparcie i zawala się, tylna (nogi, ściana) stoi; odłamki gasną do ~10 s
const swing=(c,t,at)=>{const on=at.some(a=>t>a&&t<a+.1);if(on&&!c._sw)c.S.lmbDown=true;if(!on&&c._sw)c.S.lmbUp=true;c.S.lmb=on;c._sw=on};
const face=(c,p)=>{const n=c.H.pos.clone().sub(c.F.landed.ctr).normalize(),d=p.clone().sub(c.H.pos);d.addScaledVector(n,-d.dot(n));c.F.hd.copy(d.normalize())};
const legAt=(c,id)=>{const s=c.F.structure.outpost,e=s.els.find(e=>e.id===id);return e.c.clone().applyQuaternion(s.q).add(s.origin)};
def('23-structural','Zniszczenie strukturalne: posterunek Dominium (cięcia w nogi, zawalenie przodu)',{dur:10,views:['game'],setup(c){
  const w=c.F.life.worlds.find(w=>w.n==='NEMEA');w.sites[0].occupied=true;c.frontier('NEMEA',0);for(let i=0;i<220;i++)window.__M.update(1/30);c.api.hour(10);
  const s=c.F.structure.outpost;if(!s)throw Error('brak posterunku Dominium przy zajętej osadzie');c.H.inv=1e9;c.S.hp=100;
  const b=c.F.landed,fw=c.V(0,0,1).applyQuaternion(s.q),rt=c.V(1,0,0).applyQuaternion(s.q),L=legAt(c,'legFL');
  c.land(b,s.origin.clone().addScaledVector(fw,34).sub(b.ctr).normalize());c.F.W.wpn=2;c.F.W.mode=0;face(c,L);for(let i=0;i<40;i++)window.__M.update(1/60)},
 tick(c,t){c.H.inv=1e9;const s=c.F.structure.outpost;if(t<2.4&&s)face(c,legAt(c,'legFL'));else if(t<4.4&&s)face(c,legAt(c,'legFR'));swing(c,t,[.5,1.25,2.9,3.65])}});
def('18-save','Zapis i wczytanie (patrz test/flota/zapis.cjs, test/chronicle/akt1.cjs)',{dur:1,pending:'pokryte testami zapisu – bez nagrania'});
def('20-long','Długa sesja (patrz test/audit/soak)',{dur:1,pending:'pokryte test/audit/soak i benchmarkiem BENCH'});
def('25-chapter','Akt I (patrz test/chronicle/akt1.cjs)',{dur:1,pending:'pokryte testem przeglądarkowym akt1; nagranie ciągłe w raporcie końcowym'});

export function run(name,G,api){
 const s=LIST[name];if(!s)throw Error('brak scenariusza '+name);
 if(s.pending)return {id:s.id,title:s.title,pending:s.pending};
 const c=ctx(G,api);c.clearKeys();api.fixed(1/60);api.pause(false);api.speed(1);
 s.setup(c);
 let t=0,now=performance.now();
 const qa={id:s.id,title:s.title,dur:s.dur,views:s.views||['game'],get t(){return t},
  advance(n=1){for(let i=0;i<n;i++){s.tick?.(c,t);now+=1000/60;window.__M.frame(now);t+=api.state().speed/60}return t},
  // dodatkowy widok tej samej klatki: kamera wokół bohatera (bok/przód), render bez kroku symulacji; kamera gry wraca w następnej klatce
  view(v,dist){const {camera,composer,heroRoot}=G,T=G.THREE;if(v==='game')return;const q=heroRoot.getWorldQuaternion(new T.Quaternion()),p=heroRoot.getWorldPosition(new T.Vector3());
   const box=new T.Box3().setFromObject(G.heroModel),hh=Math.max(1,box.getSize(new T.Vector3()).length()*.6);
   const up=new T.Vector3(0,1,0).applyQuaternion(q),fw=new T.Vector3(0,0,1).applyQuaternion(q),rt=new T.Vector3(1,0,0).applyQuaternion(q),dd=dist||hh*2.1;
   const u0=camera.up.clone(),dir=v==='side'?rt:fw;const tgt=box.getCenter(new T.Vector3());camera.position.copy(tgt).addScaledVector(dir,dd).addScaledVector(up,hh*.12);camera.up.copy(up);camera.lookAt(tgt);camera.updateMatrixWorld();composer.render();camera.up.copy(u0)},
  done(){c.clearKeys();api.cam(false)}};
 window.__QA=qa;
 return {id:qa.id,title:qa.title,dur:qa.dur,views:qa.views};
}
