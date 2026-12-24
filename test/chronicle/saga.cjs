'use strict';
/* SAGA w prawdziwej grze: spotkania poboczne i skutki trwałe (motion/saga.js), każde zakończenie sprawdzane w świecie, nie w komunikacie.
   Rozmowy: prawdziwe klawisze (T, 1–3). Broń: prawdziwe przyciski myszy (kotwy Błyskiem, arka i olbrzym naładowanym cięciem).
   Wstrzyknięte: pozycja bohatera przy celu, wpisy pamięci (Lewiatan, zniszczona planeta, wiek stworzonego świata), porażka przez F.respawn.
   node test/chronicle/saga.cjs http://127.0.0.1:4173/ [fragment nazwy sceny] */
const {open}=require('./gracz.cjs');
const URL_=process.argv[2]||'http://127.0.0.1:4173/',only=process.argv[3]||'';
const out=[],errs=[],ok=(n,c,x)=>{out.push([n,!!c]);console.log((c?'PASS ':'FAIL ')+n+(x!==undefined?'  '+JSON.stringify(x):''))};
const helpers=()=>{const T=G.THREE;
 window.V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
 /* bohater w zawisie w punkcie pos, przodem do look */
 window.at=(pos,look,n=20)=>{F.landed=null;G.S.hover=true;const m=new T.Matrix4().lookAt(V(),pos.clone().sub(look),V(0,1,0));for(let i=0;i<n;i++){G.H.pos.copy(pos);G.H.gv.set(0,0,0);G.H.spd=0;if(i<3)G.H.q.setFromRotationMatrix(m);B.step()}};
 /* Błysk (broń 0): celowanie PPM, seria LPM */
 window.pulse=(get,sec)=>{F.W.wpn=0;B.aim(get,30);B.shoot(get,sec);B.step(60)};
 /* naładowane cięcie: bez celowania, LPM przytrzymane do pełna i puszczone */
 window.cut=get=>{F.W.wpn=0;for(let i=0;i<30;i++){B.turn(get(),.5);B.step()}B.btn(0,true);let k=0;for(let i=0;i<70;i++){B.turn(get(),.5);B.step();k=Math.max(k,F.W.cK||0)}B.btn(0,false);B.step(110);return k};
 window.saved=()=>{F.save();return JSON.parse(localStorage.getItem('mer_save_v1'))};
 window.shown=o=>{for(let q=o;q;q=q.parent)if(!q.visible)return false;return true}};
const scene=async(name,fn,opt={})=>{if(only&&!name.includes(only))return null;const s=await open(URL_,opt);await s.p.evaluate(helpers);let r=null;
 try{r=await fn(s)}catch(e){ok(name+' – wyjątek',false,String(e.message).slice(0,400))}
 errs.push(...s.errors);await s.close();return r};
const reload=async(s,f,name)=>{const st=await s.ctx.storageState(),t=await open(URL_,{storage:st});await t.p.evaluate(helpers);await f(t).catch(e=>ok(name+' – wyjątek',false,String(e.message).slice(0,300)));errs.push(...t.errors);await t.close()};
(async()=>{
 /* ————— Arka: precyzyjnie ————— */
 await scene('arka-precyzja',async s=>{
  const r=await s.p.evaluate(()=>{const a=F.saga.dbg.ark,P=a.pos;at(P.clone().add(V(-1500,500,-1300)),P,40);B.key('KeyT');const who=B.dlg()?.who;B.talk(['puka','otw','Kotwy']);const n0=a.sp.length;
   const cuts=[];for(let k=0;k<4;k++){const sp=a.sp.find(q=>!(q.e.dead>0||q.e.dying>0));if(!sp)break;const t=sp.m.position.clone(),d=t.clone().sub(P).normalize();at(t.clone().addScaledVector(d,700),t,20);let i=0;for(;i<8&&!(F.saga.state.cut&1<<sp.i);i++)pulse(()=>t,.8);cuts.push(i)}
   B.step(90);const d=B.dlg(),res0=F.res;if(d)B.pick('Studniach');const dres=F.res-res0/* sama nagroda; odłamki kotew podniesione w locie liczą się osobno */,p0=a.o.g.position.clone();B.step(150);return {who,n0,cuts,ask:d?.who,arka:F.saga.state.arka,to:F.saga.state.arkaTo,dres,moved:Math.round(p0.distanceTo(a.o.g.position)),hull:a.e.dead>0||a.e.dying>0,mem:F.memory.last('dialogue_choice',{id:'saga.arka'})?.x}});
  ok('Arka, Błysk po jednej kotwie: kadłub cały, 312 osób, arka fizycznie odlatuje na SARGĘ, +60 materii',r.who==='saga_ksawer'&&r.n0===4&&r.ask==='saga_bolko'&&r.arka==='saved'&&r.to==='SARGA'&&r.dres===60&&r.moved>40&&!r.hull&&r.mem.souls===312,r);
  const c=await s.p.evaluate(()=>{const tr=B.travel('SARGA',0);B.step(30);return {tr,key:F.saga.dbg.local?.key,people:F.life.zone.people.filter(p=>p.saga).length,sv:saved().saga}});
  ok('Arka: obóz z sekcji kadłuba stoi w osadzie SARGA 1, mieszkańcy arki i koza chodzą po niej; zapis',c.key?.includes('ark:7')&&c.people===6&&c.sv.arka==='saved',c);
  await reload(s,async t=>{const q=await t.p.evaluate(()=>{B.step(30);const a=F.saga.dbg.ark;at(a.pos.clone().add(V(-1500,500,-1300)),a.pos,40);const gone=!a.o||a.e.dead>0;const tr=B.travel('SARGA',0);B.step(30);return {gone,st:F.saga.state.arka,key:F.saga.dbg.local?.key,talk:F.saga.talk()}});
   ok('Arka po wczytaniu: miejsce puste, obóz dalej w osadzie, spotkanie się nie powtarza',q.gone&&q.st==='saved'&&q.key?.includes('ark:7')&&!q.talk,q)},'arka-wczytanie')});
 /* ————— Arka: maksymalna siła ————— */
 await scene('arka-sila',async s=>{
  const r=await s.p.evaluate(()=>{const a=F.saga.dbg.ark,P=a.pos;at(P.clone().add(V(-900,300,-800)),P,40);const rep0=F.memory.reputation('velin');let i=0,k=0;for(;i<6&&F.saga.state.arka!=='lost';i++)k=cut(()=>P);B.step(200);const d=B.dlg();
   const o={i,k,arka:F.saga.state.arka,pods:!!a.pods&&shown(a.pods.g),hull:shown(a.o.g),ropes:a.sp.length,souls:F.memory.last('dialogue_choice',{id:'saga.arka'})?.x?.souls,rep:F.memory.reputation('velin')-rep0,who:d?.who};const res=F.res;if(d)B.pick('weź');o.dres=F.res-res;return o});
  ok('Arka, naładowane cięcie w kadłub: 312 osób stracone, w miejscu statku pole zgaszonych kapsuł, reputacja Portu Mgieł spada',r.k===1&&r.arka==='lost'&&r.pods&&!r.hull&&r.souls===312&&r.rep<0&&r.who==='saga_ksawer'&&r.dres===40,r);
  await s.p.evaluate(()=>F.save());
  await reload(s,async t=>{const q=await t.p.evaluate(()=>{const a=F.saga.dbg.ark;at(a.pos.clone().add(V(-1500,500,-1300)),a.pos,60);return {st:F.saga.state.arka,pods:!!a.pods&&shown(a.pods.g),o:!!a.o,talk:F.saga.talk()}});ok('Strata jest trwała: po wczytaniu kapsuły dryfują, statku i rozmowy nie ma',q.st==='lost'&&q.pods&&!q.o&&!q.talk,q)},'arka-strata')});
 /* ————— Arka: holownik ————— */
 await scene('arka-hol',async s=>{
  const r=await s.p.evaluate(()=>{const a=F.saga.dbg.ark,P=a.pos;at(P.clone().add(V(-1500,500,-1300)),P,40);F.res=30;B.key('KeyT');B.talk(['puka','otw','holownik']);const poor=B.dlg();const st0=F.saga.state.arka,res0=F.res;B.pick(0);F.res=100;B.key('KeyT');B.talk(['holownik']);const d=B.dlg();B.pick(0);
   return {poor:poor?.tx.slice(0,30),st0,res0,res:F.res,st:F.saga.state.arka,to:F.saga.state.arkaTo,d:d?.who}});
  ok('Arka, holownik Gildii: bez 80 materii odmowa i nic nie pobrane; z materią −80 i połowa ludzi (VELIN)',r.poor?.includes('osiemdziesiąt')&&r.st0===null&&r.res0===30&&r.res===20&&r.st==='tow'&&r.to==='VELIN'&&r.d==='saga_bolko',r)});
 /* ————— Olbrzym ————— */
 for(const [k,pick] of [['announce','Ogłoś'],['hide','Zgaś']])await scene('olbrzym-'+k,async s=>{
  const r=await s.p.evaluate(([pick])=>{const g=F.saga.dbg.giant;at(g.pos.clone().add(V(-300,1500,-2600)),g.pos,20);const d=g.face.clone().sub(g.pos).setY(0).normalize();at(g.face.clone().addScaledVector(d,700),g.face,30);
    B.key('KeyT');const w=B.dlg()?.who;B.talk(['Od','przyłóż','Nie pam',pick]);B.step(30);const vis={pil:0,tool:0};g.o.g.traverse(o=>{if(o.isPoints)vis.pil+=o.visible});vis.lamps=g.o.g.children.filter(o=>o.isGroup&&o.visible).length;B.key('KeyT');const again=B.dlg()?.nm||null;return {w,st:F.saga.state.posag,vis,again,sec:F.memory.has('secret_found',{id:'saga:cykle'}),sv:saved().saga.posag}},[pick]);
  ok('Olbrzym – '+(k==='announce'?'ogłoszony: krążą pielgrzymi, Odda dalej rozmawia':'ukryty: lampy zgaszone, Odda odleciała')+'; odkrycie wcześniejszych cykli w pamięci',r.w==='saga_odda'&&r.st===k&&r.sv===k&&r.sec&&(k==='announce'?r.vis.pil===1&&r.again==='Odda':r.vis.pil===0&&r.vis.lamps===1&&r.again===null),r)});
 await scene('olbrzym-ciecie',async s=>{
  const r=await s.p.evaluate(()=>{const g=F.saga.dbg.giant,c=g.pos.clone().add(V(0,900,0));at(g.pos.clone().add(V(-300,1500,-2600)),g.pos,20);at(c.clone().add(V(-500,100,-1300)),c,30);let i=0;for(;i<8&&F.saga.state.posag!=='broken';i++)cut(()=>c);B.step(120);return {i,st:F.saga.state.posag,shards:!!g.shards&&shown(g.shards.g),body:shown(g.o.g),talk:F.saga.talk(),sec:F.memory.has('secret_found',{id:'saga:cykle'})}});
  ok('Olbrzym przecięty: zostają odłamki, rozmowy i odkrycia już nie będzie',r.st==='broken'&&r.shards&&!r.body&&!r.talk&&!r.sec,r)});
 /* ————— Dominium ————— */
 for(const [k,picks] of [['truce',['Czego','Zgoda']],['terms',['Zajmujecie','Jaką','Najpierw']],['refused',['Czego','Nie.']]])await scene('pakt-'+k,async s=>{
  const r=await s.p.evaluate(([k,picks])=>{const occ=()=>F.life.worlds.reduce((a,b)=>a+b.sites.filter(s=>s.occupied).length,0);const w=F.life.worlds[1].sites[3];w.occupied=true;const o0=occ();at(V(0,30000,60000),V(0,30000,0),10);F.memory.record('boss_defeated',{id:'leviathan'});
    let t=0;for(;t<200&&!F.talk;t++){at(V(0,30000,60000),V(0,30000,0),30)}const who=B.dlg()?.who;B.talk(picks);B.pick(0);const b=F.bhs.find(x=>x.n==='WRATA')||F.bhs[0];
    for(let i=0;i<20;i++)at(V(0,30000,60000),V(0,30000,0),30);const o1=occ();for(let i=0;i<(k==='refused'?260:14);i++)F.memory.tick(1);
    at(b.ctr.clone().add(V(-1200,500,-4600)),b.ctr,150);const D=F.saga.dbg.dom,sh=D.ships.map(q=>Math.round(q.o.g.position.distanceTo(b.ctr)/b.Rs));
    const o={t,who,st:F.saga.state.pakt,o0,o1,ships:sh,hulks:D.hulks.length,env:!!D.env};
    if(k==='truce'){for(let i=0;i<60;i++)B.step(30);o.po60s=F.saga.state.pakt;const q=D.ships[0];o.n=D.ships.length;F.fleet.hit(q.e,3,q.o.g.position,'energy');B.step(3);o.zerw=F.saga.state.pakt;o.rep=F.memory.last('dialogue_choice',{id:'saga.pakt.broken'})?.x?.out}
    return o},[k,picks]);
  if(k==='truce')ok('Dominium, umowa: poselstwo samo podlatuje po Lewiatanie, 4 okręty patrolują Wratę (17 Rs) i patrol trwa; trafienie patrolu zrywa umowę',r.who==='saga_korwin'&&r.st==='truce'&&r.ships.length===4&&r.ships.every(x=>x>=15&&x<=19)&&r.po60s==='truce'&&r.n===4&&r.zerw==='broken'&&r.rep==='broken',r);
  else if(k==='terms')ok('Dominium, warunek: okupowana osada naprawdę zwolniona, patrol rusza',r.st==='terms'&&r.o0>=1&&r.o1===r.o0-1&&r.ships.length===4,r);
  else ok('Dominium, odmowa: po czasie przy Wracie zostają cztery wypalone wraki, patrolu nie ma',r.st==='refused'&&r.hulks===4&&r.ships.length===0,r)});
 /* ————— strażnik odwrócony plecami i powrót ————— */
 await scene('straznik',async s=>{
  const r=await s.p.evaluate(()=>{const o=F.beings.find(b=>b.d.id==='leo');
    const face=()=>{const f=V(0,0,1).applyQuaternion(o.m.getWorldQuaternion(new G.THREE.Quaternion())),d=G.H.pos.clone().sub(o.g.position).normalize();return +f.dot(d).toFixed(2)};
    at(o.g.position.clone().add(V(40,60,140)),o.g.position,120);const f0=face();const dl=F.memory.record('planet_destroyed',{planet:'SARGA',inhabited:true});at(o.g.position.clone().add(V(40,60,140)),o.g.position,160);const f1=face();B.key('KeyT');const d=B.dlg();const tree=JSON.stringify(F.talk?.d?.tree||{});if(F.talk)B.talk(['Rozumiem']);
    const others=F.beings.filter(b=>b.snub).map(b=>b.d.id);F.memory.tick(1);F.memory.record('convoy_saved',{id:'proba',x:{refugees:1,from:'SARGA',to:'NEMEA'}});at(o.g.position.clone().add(V(40,60,140)),o.g.position,160);const f2=face();B.key('KeyT');const d2=B.dlg();B.pick(0);B.step(10);B.key('KeyT');const d3=B.dlg();return {f0,f1,f2,nm:d?.nm,who:d?.who,sub:d?.tx.slice(0,40),ally:o.ally,others,d2:d2?.tx.slice(0,40),d3:d3?.who}});
  ok('Regulus po zniszczeniu Studni Ochry odwraca się plecami i odmawia; tylko on; po odprowadzeniu ocalałych wraca do rozmowy',r.f0>.5&&r.f1<-.5&&r.who==='saga_leo'&&r.others.length===1&&r.others[0]==='leo'&&!r.ally&&r.f2>.5&&r.d2?.startsWith('Widziałem')&&r.d3==='leo',r)});
 /* ————— stworzony świat ————— */
 await scene('swiat',async s=>{
  const r=await s.p.evaluate(()=>{const b=F.mk(V(-3000,16000,9000),'ZIELONA');b.memId='M99_0';F.memory.record('planet_created',{id:b.memId,planet:b.memId,t:-1600,x:{pos:[-3000,16000,9000],type:'ZIELONA'}});b.legacyApplied=0;at(V(-3000,16000,30000),b.ctr,900);const v=F.saga.dbg.villages.get(b),c=v?.o.center;if(!c)return {birth:b.birth,st:b.legacyApplied};
    const dry=b.sea===undefined||F.tH(b,v.dir)>b.sea;at(c.clone().addScaledVector(v.o.up,200),c.clone().addScaledVector(v.o.up,-10).add(V(1,0,0)),60);B.key('KeyT');const d=B.dlg();const n=d?.op[0]?.replace('.','');B.pick(0);B.step(10);B.key('KeyT');const d2=B.dlg();if(F.talk)B.pick(1);
    /* drzewa habitatu nie rosną w domach */
    let inHouse=0;const m=new G.THREE.Matrix4(),q=V();const z=F.life.zone;G.scene.traverse(o=>{if(o.isInstancedMesh&&/^tree/.test(o.name)&&shown(o))for(let i=0;i<o.count;i++){o.getMatrixAt(i,m);q.setFromMatrixPosition(m).applyMatrix4(o.matrixWorld);for(let k=0;k<v.o.col.length;k+=5)if(q.distanceTo(V(v.o.col[k],v.o.col[k+1],v.o.col[k+2]))<v.o.col[k+3]+4)inHouse++}});
    return {dry,who:d?.who,ops:d?.op,n,name:F.saga.nameOf('M99_0'),d2:d2?.tx.slice(0,20),inHouse,zone:!!z,sv:saved().saga.names}});
  ok('Stworzony świat: osada na suchym lądzie bez drzew w domach, Jaga prosi o nazwę, nazwa zostaje w zapisie i w rozmowie',r.dry&&r.who==='saga_jaga'&&new Set(r.ops).size===3&&r.name===r.n&&r.d2?.startsWith(r.n)&&r.inHouse===0&&r.sv.M99_0===r.n,r);
  await reload(s,async t=>{const q=await t.p.evaluate(()=>{const b=F.planets.find(x=>x.memId==='M99_0');at(V(-3000,16000,30000),b.ctr,900);return {n:F.saga.nameOf('M99_0'),v:F.saga.dbg.villages.size,st:b.legacyApplied}});ok('Po wczytaniu świat, osada i nazwa są na miejscu',!!q.n&&q.v===1&&q.st===3,q)},'swiat')});
 /* ————— schronienie, ocaleni, wahanie ————— */
 await scene('osada',async s=>{
  const r=await s.p.evaluate(()=>{const b=F.life.worlds[0],a=b.sites[2];a.safe=false;for(const s of b.sites)s.safe=false;const P=()=>b.ctr.clone().addScaledVector(b.sites[2].axis,b.R*1.2);at(P(),b.ctr,5);F.respawn();const no=!!F.life.trip;for(let i=0;i<30;i++)B.step();
    a.safe=true;at(P(),b.ctr,5);F.respawn();const yes=!!F.life.trip;let i=0;for(;i<600&&(F.life.trip||!F.landed);i++)B.step();B.step(30);const o={no,yes,site:F.life.zone?.site?.id,w:F.landed?.n,key:F.saga.dbg.local?.key};
    at(V(0,40000,90000),V(),5);F.respawn();o.space=!!F.life.trip;return o});
  ok('Porażka przy świecie z ocaloną osadą: budzisz się w niej (ława przy strażniku); bez ocalonej osady i w pustce jak dotąd',!r.no&&r.yes&&r.site===2&&r.w==='NEMEA'&&r.key?.includes('shelter')&&!r.space,r)});
 await scene('ocaleni',async s=>{
  const r=await s.p.evaluate(()=>{at(V(0,40000,90000),V(),5);F.memory.record('planet_destroyed',{planet:'SARGA',inhabited:true});let i=0;for(;i<120&&!F.refugee;i++){F.memory.tick(1);B.step(6)}if(!F.refugee)return {i};if(F.talk)B.key('Escape');const cv=F.refugee.cv;
    const spread=()=>{const c=V();for(const u of cv.units)c.add(u.m.position);c.divideScalar(cv.units.length);return Math.round(cv.units.reduce((a,u)=>a+u.m.position.distanceTo(c),0)/cv.units.length)};
    const lamps=()=>{let m=0,n=0;for(const u of cv.units)u.m.traverse(o=>{if(o.isSprite&&o.scale.x===.34){m+=o.material.opacity;n++}});return n?+(m/n).toFixed(2):null};
    const near=d=>{for(let k=0;k<150;k++){const c=V();for(const u of cv.units)c.add(u.m.position);c.divideScalar(cv.units.length);G.H.pos.copy(c).add(V(0,d,0));G.H.gv.set(0,0,0);G.H.spd=0;G.S.hover=true;B.step()}};
    near(9000);const far={s:spread(),l:lamps()};near(700);const close={s:spread(),l:lamps()};return {i,far,close,units:cv.units.length,hailed:F.refugee.hailed}});
  ok('Konwój ocalałych na widok niszczyciela rozstępuje się i gasi światła',r.close&&r.close.s>r.far.s*1.3&&r.far.l>.6&&r.close.l<.2&&r.hailed,r);
  const c=await s.p.evaluate(()=>{const to=F.refugee.r.to,n0=F.saga.state.camps.length;F.saga.arrived(F.refugee,true);const tr=B.travel(to,0);B.step(30);return {to,n0,n:F.saga.state.camps.length,key:F.saga.dbg.local?.key,p:F.life.zone.people.filter(x=>x.saga).length,sv:saved().saga.camps}});
  ok('Po dotarciu obóz ocalałych stoi w osadzie docelowej na stałe (zapis)',c.n===c.n0+1&&c.key?.includes('camp:')&&c.p>=3&&c.sv.length===c.n,c)});
 await scene('wahanie',async s=>{
  const r=await s.p.evaluate(()=>{const b=F.life.worlds[0],P=b.ctr.clone().add(V(0,20000,-150000));at(P,b.ctr,40);F.W.wpn=0;const lit=()=>G.scene.children.filter(o=>o.isSprite&&o.userData.a&&o.visible&&o.material.opacity>.9).length;let mx=0,mn=99,msg=false;const charge=n=>{B.btn(0,true);for(let i=0;i<n;i++){G.H.pos.copy(P);G.H.gv.set(0,0,0);B.step();if(document.getElementById('msg').textContent.includes('NEMEA NADAJE'))msg=true;if(F.saga.dbg.plea){mx=Math.max(mx,lit());mn=Math.min(mn,lit())}}};
    charge(240);const plea=!!F.saga.dbg.plea;const alive0=F.memory.count('planet_destroyed');
    F.saga.gone(b,true);b.absT=1;b.absPh=2;b.absWait=300;B.step(20);const d=F.saga.dbg.dead.length;b.absT=0;b.absPh=0;b.absWait=0;for(let i=0;i<20;i++)B.step(30);return {plea,msg,mx,mn,d,after:F.saga.dbg.dead.length,alive0}});
  ok('Zamieszkana planeta nadaje S-O-S światłami, gdy ładujesz cięcie; po zniszczeniu dryfują latarnie, a po odrodzeniu znikają',r.plea&&r.msg&&r.mx>=3&&r.mn===0&&r.d===1&&r.after===0,r)});
 /* ————— stare zapisy ————— */
 const base={layout:3,t:1,res:222,unl:['ZIELONA'],vol:{m:.8,v:.9,s:.8},b:{},pos:null};
 for(const [n,sv,chk] of [
  ['v3 bez pamięci',{...base,v:3},r=>r.v===4&&r.bak3&&r.res===222&&r.camps===0],
  ['v4 bez pola saga (przed sprintem II)',{...base,v:4,memory:null,story:{v:1,st:'done',ch:'give',cv:2,out:'saved',t:900,tries:1,kills:0}},r=>r.v===4&&!r.bak4&&r.res===222&&r.ch==='give'&&r.em==='well'&&r.key?.includes('ember:well')],
  ['v4 z uszkodzonym polem saga',{...base,v:4,saga:{v:1,posag:'xx',camps:'nie',names:[1],cut:'a',arka:'saved'}},r=>r.v===4&&r.res===222&&r.saga.posag===null&&r.saga.arka==='saved']
 ])await scene('zapis '+n,async s=>{const r=await s.p.evaluate(()=>{B.step(10);const tr=B.travel('SARGA',0);B.step(30);const o=saved();return {v:o.v,res:o.res,bak3:!!localStorage.getItem('mer_save_v1_v3'),bak4:!!localStorage.getItem('mer_save_v1_bad'),camps:o.saga.camps.length,saga:o.saga,ch:F.story.choice,em:F.story.ember,key:F.saga.dbg.local?.key,locked:!!F.saveLocked}});
   ok('Zapis '+n+': wczytany bez strat, gra działa, następny zapis v4 z sagą',chk(r)&&!r.locked,r)},{seed:{mer_save_v1:JSON.stringify(sv)}});
 /* ————— koszt i sprzątanie ————— */
 await scene('koszt',async s=>{
  const r=await s.p.evaluate(()=>{const g=F.saga.dbg.giant.pos;at(g.clone().add(V(-300,1500,-3800)),g,60);const t0=performance.now();for(let i=0;i<2000;i++)F.saga.update(1/60);const ms=(performance.now()-t0)/2000;
    B.travel('SARGA',0);B.step(20);F.saga.state.camps=[{to:'SARGA',from:'VELIN',people:'velin',esc:1}];F.saga.state.arka='saved';F.saga.state.arkaTo='SARGA';B.step(5);const n=()=>{let c=0;G.scene.traverse(()=>c++);return c};const n0=n();for(let k=0;k<12;k++){F.saga.state.camps[0].esc^=1;B.step(2)}const n1=n();const t1=performance.now();for(let i=0;i<2000;i++)F.saga.update(1/60);return {ms:+ms.toFixed(3),osada:+((performance.now()-t1)/2000).toFixed(3),n0,n1}});
  ok('Koszt CPU saga.update poniżej 0,5 ms/klatkę; 12 przebudów obozu nie zostawia obiektów w scenie',r.ms<.5&&r.osada<.5&&Math.abs(r.n1-r.n0)<=2,r)});
 /* ————— świat bez czarnych dziur (oba Lewiatany pokonane, dziury zgaszone na stałe) ————— */
 await scene('bez-dziur',async s=>{
  const f=()=>{F.bhs.length=0;F.saga.state.pakt='truce';F.saga.state.paktT=-1e3;const w=[2800,300,4200],P=V(...w).add(V(-4000,500,0));at(P,V(...w),10);let bad=0;for(let i=0;i<120;i++){B.step();for(const o of F.saga.dbg.dom.ships)if(!Number.isFinite(o.o.g.position.x))bad++}
   return {holes:F.bhs.length,ships:F.saga.dbg.dom.ships.length,bad,far:Math.round(Math.max(...F.saga.dbg.dom.ships.map(o=>o.o.g.position.distanceTo(V(...w)))))}};
  const r=await s.p.evaluate(f);ok('Świat bez czarnych dziur: gra liczy klatki, patrol Dominium dalej krąży wokół miejsca po WRACIE',r.holes===0&&r.ships===4&&r.bad===0&&r.far<6000,r)});
 ok('0 błędów strony',errs.length===0,errs.slice(0,5));
 const bad=out.filter(o=>!o[1]);console.log(bad.length?'FAIL '+bad.length+'/'+out.length:'ALL PASS ('+out.length+')');process.exit(bad.length?1:0)})();
