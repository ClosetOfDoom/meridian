'use strict';
/* CIAŁA NIEBIESKIE, poziom IV (motion/celestial-grip.js): node test/godlike/grawitacja/planeta.cjs <url>
   Chwyt, przesuwanie i odłożenie planety klawiszem V; wszystko, co do niej należy, jedzie razem; zapis, stare i uszkodzone zapisy;
   miejsca zabronione (inna planeta, czarna dziura, strażnik, start); ochrona; 30/60/120 Hz; 60 s bez dryfu; brak NaN i wycieków. */
const {start,report}=require('./lib.cjs'),T=report('planeta'),{ok}=T;
(async()=>{const s=await start(process.argv[2]||'http://127.0.0.1:4173/'),{p}=s;
 await p.evaluate(()=>{const V=Q.V;window.H=G.H;window.S=G.S;
  Q.P=n=>F.planets.find(b=>b.n===n&&!b.made);
  // bohater w wolnej przestrzeni przed planetą b, w odległości k promieni od środka, celownik na środek
  Q.face=(b,k=2.4,dir=V(.25,.35,1))=>{H.pos.copy(b.ctr).addScaledVector(dir.clone().normalize(),b.R*k);H.gv.set(0,0,0);H.spd=0;S.hover=true;F.landed=null;H.q.setFromUnitVectors(V(0,0,1),b.ctr.clone().sub(H.pos).normalize());B.step(B.hz);Q.aim(()=>b.ctr,1.2);F.aureola.st.energy=100};
  Q.grab=b=>{B.down('KeyV');Q.run(1.25)};
  Q.wait=(sec=12)=>{let n=0;while(F.grav.sky.busy&&n++<sec*B.hz)B.step(1);return n/B.hz};
  // co należy do planety, względem środka
  Q.parts=b=>{const c=b.ctr,r=v=>v.clone().sub(c).toArray(),i=b.pcol?5*Math.floor(b.pcol.length/10):0,im=b.grp.children[0],m=new G.THREE.Matrix4(),o={mesh:r(b.mesh.position)};b.grp.updateMatrixWorld(true);b.mesh.updateMatrixWorld(true);
   if(b.pcol?.length)o.col=[b.pcol[i]-c.x,b.pcol[i+1]-c.y,b.pcol[i+2]-c.z];if(im?.isInstancedMesh){im.getMatrixAt(0,m);m.premultiply(im.matrixWorld);o.prop=r(V().setFromMatrixPosition(m))}
   const q=V();b.atmM.getWorldPosition(q);o.atm=r(q);if(b.cl){b.cl.getWorldPosition(q);o.cloud=r(q);const h=b.cl.material.uniforms.uHole.value;if(h.w)o.hole=[h.x-c.x,h.y-c.y,h.z-c.z]}
   for(const be of F.beings)if(be.lifted?.from===b.n){o['be_'+be.d.id]=r(be.g.position);if(be.sanct){o.sanctO=r(be.sanct.O);o.sanctW=r(be.sanct.W.ctr);if(be.sanct.marker)o.sanctMark=r(be.sanct.marker.pos)}}
   const pk=F.pks.filter(x=>x.hub===b);o.npk=pk.length;if(pk[0])o.pk=r(pk[0].pos);const st=F.cosmos.ents.find(e=>e.hub===b);if(st){o.station=r(st.pos);if(st.solid&&Q.solid)o.solid=[st.solid.parts[0].c.distanceTo(st.pos),0,0]/* stacja się obraca */}
   const j=F.orbits.junk.find(x=>x.hub===b);if(j)o.junk=r(j.p);return o};
  Q.far=(x,y)=>{let w=0,k='';for(const n in x)if(Array.isArray(x[n])){if(!y[n])return [1e9,n];const d=Math.hypot(...x[n].map((v,i)=>v-y[n][i]));if(d>w){w=d;k=n}}return [+w.toFixed(6),k]}});
 const ready=async()=>p.waitForFunction(()=>F.cosmos.protos._ready&&F.planets[0].pcol&&F.planets[2].pcol,null,{timeout:60000});await ready();
 // ————— wejście, poziomy —————
 const a=await p.evaluate(()=>{const g=F.grav,o={};Q.setup(60,40);const b=Q.P('LODOWA');Q.face(b);B.down('KeyV');Q.run(1.4);o.lv3=[g.level,!!g.slots[0],g.sky.busy];B.up('KeyV');Q.run(.5);
  Q.setup(60,60);Q.face(b);g.sky.adopt();const p0=b.ctr.clone(),e0=F.aureola.st.energy;o.lv=g.level;B.down('KeyV');Q.run(.5);o.cast=[g.slots[0]?.b.kind,b.ctr.distanceTo(p0),F.aureola.st.energy===e0];B.up('KeyV');Q.run(.6);o.cancel=[b.ctr.distanceTo(p0),g.sky.busy,F.aureola.st.energy];
  F.aureola.st.energy=100;const q0=Q.parts(b),h0=F.heightAt(b,Q.V(.3,.8,.52).normalize());Q.grab(b);o.paid=F.aureola.st.energy;o.cost=g.sky.costOf(g.sky.massOf(b)).grab;Q.wheel(-1);Q.wheel(-1);for(let i=0;i<150;i++){B.mouse(9,2);B.step(1)}o.held=[!!g.slots[0],+(b.ctr.distanceTo(p0)/b.R).toFixed(2)];B.up('KeyV');o.rest=Q.wait();
  const q1=Q.parts(b);o.parts=[Object.keys(q0),Q.far(q0,q1),q0.npk,q1.npk];o.moved=b.ctr.distanceTo(p0);o.off=b.off.distanceTo(b.ctr.clone().sub(p0));o.h=F.heightAt(b,Q.V(.3,.8,.52).normalize())-h0;o.idle=Q.idle();o.finite=Q.finite();
  o.fresh=F.fleet.all().filter(e=>!Number.isFinite(e.m.position.x)).length;return o});
 ok(a.lv3[0]===3&&!a.lv3[1]&&!a.lv3[2],'poziom III nie rusza planety',a.lv3);
 ok(a.lv===4&&a.cast[0]==='planet'&&a.cast[1]===0&&a.cast[2],'oplatanie nie rusza planety i nic nie kosztuje',a.cast);
 ok(a.cancel[0]===0&&!a.cancel[1]&&a.cancel[2]>99,'puszczenie w trakcie oplatania: bezpieczne anulowanie',a.cancel);
 ok(a.held[0]&&a.held[1]>.15&&a.cost>15&&a.paid<=100-a.cost&&a.paid>99-a.cost,'chwyt niesie planetę za celownikiem',{...a.held,paid:a.paid});
 ok(a.moved>2000&&a.off<1e-6&&a.rest<11&&a.idle,'odłożona planeta staje w nowym miejscu',{moved:Math.round(a.moved),rest:a.rest});
 ok(a.parts[1][0]<.02&&a.parts[0].length>=8&&a.parts[2]===a.parts[3],'siatka, rekwizyty, kolizje, chmury, znajdźki, stacja jadą razem',a.parts);
 ok(a.h===0&&a.finite&&!a.fresh,'teren bez zmian, brak NaN');
 // ————— ZIELONA: sanktuarium, strażnik, statki, lądujący gracz, strefa po zatrzymaniu —————
 const z=await p.evaluate(()=>{const g=F.grav,K=g.sky,o={},b=Q.P('ZIELONA');Q.setup(60,60);Q.face(b,2.2,Q.V(-.9,.2,.6));K.adopt();Q.solid=1;const q0=Q.parts(b),p0=b.ctr.clone(),W=F.beings.find(x=>x.sanct?.id==='orion').sanct,n0=Q.V(0,1,0),f0=W.W.floor(n0);
  Q.grab(b);for(let i=0;i<120;i++){B.mouse(-7,0);B.step(1)}
  // gracz podchodzi do lądowania, gdy planeta jeszcze dobiega
  B.up('KeyV');B.step(2);const v=K.moving.get(b)?.v.length();H.pos.copy(b.ctr).addScaledVector(Q.V(-.8,.5,.4).normalize(),b.R*1.35);B.step(1);const r0=H.pos.clone().sub(b.ctr),c0=b.ctr.clone();let zoneBad=0;for(let i=0;i<90&&K.moving.has(b);i++){B.step(1);if(F.life.zone&&K.moving.has(b))zoneBad++}
  o.ride=[Math.round(v||0),+b.ctr.distanceTo(c0).toFixed(1),+H.pos.clone().sub(b.ctr).distanceTo(r0).toFixed(1),zoneBad,K.moving.has(b)];Q.run(.1);const q1=Q.parts(b);o.moved=Math.round(b.ctr.distanceTo(p0));o.parts=[Object.keys(q0),Q.far(q0,q1)];o.floor=W.W.floor(n0)-f0;
  // zejście na powierzchnię w nowym miejscu: strefa, grunt pod stopami, ciążenie do nowego środka
  const d=Q.V(-.8,.5,.4).normalize();H.pos.copy(b.ctr).addScaledVector(d,F.heightAt(b,d)+30);H.gv.set(0,0,0);S.hover=false;B.step(120);o.land=[F.landed===b,+(H.pos.distanceTo(b.ctr)-F.heightAt(b,H.pos.clone().sub(b.ctr).normalize())).toFixed(2),!!F.life.zone];
  B.down('KeyW');B.step(60);B.up('KeyW');o.walk=[F.landed===b,Q.finite()];o.lock=K.lock(b);
  const s=F.life.zone,fr=s&&s.root?1:0;o.sat=F.cosmos.ents.filter(e=>e.kind==='sat').slice(0,1).map(e=>+(e.m.position.distanceTo(b.ctr)/b.R).toFixed(2));
  // sanktuarium w nowym miejscu nadal nosi bohatera
  F.landed=null;H.pos.copy(b.ctr).add(Q.V(0,b.R*2.5,0));B.step(5);F.restorePos({layout:F.LAYOUT,pl:'ZIELONA',rel:[0,2,0],q:[0,0,0,1],s:{id:W.id,p:[W.pad.x,W.pad.y+1.1,W.pad.z]}});B.step(60);o.sanct=[F.landed===W.W,+W.local(H.pos).y.toFixed(1),K.lock(b)];F.landed=null;return o});
 ok(z.moved>1500&&z.parts[1][0]<.05&&z.parts[0].includes('sanctW')&&z.parts[0].includes('hole'),'sanktuarium, strażnik, otwór w chmurach, stacja i jej kolizje jadą z ZIELONĄ',{m:z.moved,p:z.parts});
 ok(z.ride[0]>60&&z.ride[1]>5&&z.ride[2]<60&&z.ride[3]===0&&!z.ride[4],'gracz przy planecie jedzie z nią, planeta szybko staje, strefa nie powstaje w ruchu',z.ride);
 ok(z.land[0]&&Math.abs(z.land[1]-1.1)<.4&&z.land[2]&&z.walk[0]&&z.walk[1],'lądowanie i chód na przesuniętej planecie',[z.land,z.walk]);
 ok(z.lock!==''&&z.sat[0]>1.1&&z.sat[0]<1.75,'planety pod stopami nie da się ruszyć; satelita nadal na orbicie',[z.lock,z.sat]);
 ok(z.sanct[0]&&z.sanct[2]!==''&&Math.abs(z.floor)<1e-6,'taras Oriona nosi bohatera w nowym miejscu i blokuje chwyt',z.sanct);
 // ————— osada: ekoplaneta przesunięta silnikiem (poziom V) i zwykła podróż J —————
 const e=await p.evaluate(()=>{const K=F.grav.sky,o={},b=F.life.worlds.find(w=>w.n==='NEMEA');Q.setup(60,95);const go=()=>{F.life.travel(0,0);let n=0;while(F.life.trip&&n++<900)B.step(1);B.step(90);const z=F.life.zone,c=z?.people?.[0];return {land:F.landed===b,n:z?.people?.length||0,chief:c?.world?+c.world.distanceTo(H.pos).toFixed(1):-1,gap:c?.world?+(c.world.distanceTo(b.ctr)-F.heightAt(b,c.world.clone().sub(b.ctr).normalize())).toFixed(1):-1}};
  o.before=go();F.landed=null;H.pos.copy(b.ctr).add(Q.V(0,b.R*3,0));H.gv.set(0,0,0);S.hover=true;B.step(30);o.zone0=!!F.life.zone;const d=Q.V(9000,-7000,4000);K.shift(b,d);o.after=go();o.save=K.save();K.shift(b,d.negate());F.landed=null;return o});
 ok(e.before.land&&e.after.land&&e.after.n===e.before.n&&Math.abs(e.after.chief-e.before.chief)<3&&Math.abs(e.after.gap-e.before.gap)<1,'osada z ludźmi stoi na przesuniętej NEMEI',e);
 // ————— zapis —————
 const sv=await p.evaluate(()=>{const K=F.grav.sky,o={},b=Q.P('LODOWA');Q.setup(60,60);H.pos.copy(b.ctr).add(Q.V(0,b.R*1.7,0));B.step(20);F.save();const key=Object.keys(localStorage).find(k=>/"graw"/.test(localStorage[k])),j=JSON.parse(localStorage[key]);o.pl=j.graw.pl;o.pos=j.pos;o.off=b.off.toArray();o.rel=H.pos.clone().sub(b.ctr).toArray();o.v=j.v;o.key=key;return o});
 ok(sv.v===4&&sv.pl.LODOWA&&sv.pl.ZIELONA&&!sv.pl.PIASKOWA&&sv.pos.pl==='LODOWA','zapis niesie tylko przesunięcia, wersja bez zmian',sv.pl);
 const reload=async(edit)=>{await p.evaluate(([k,src])=>{const j=JSON.parse(localStorage[k]);(new Function('j',src))(j);window.__keep=JSON.stringify(j);F.saveLocked=true;localStorage[k]=window.__keep},[sv.key,edit]);
  return p.evaluate(()=>{F.saveLocked=false;F.load();const o={};for(const b of F.planets)if(!b.made)o[b.n]=b.off?b.off.toArray():[0,0,0];const L=Q.P('LODOWA');o.rel=H.pos.clone().sub(L.ctr).toArray();o.legal=F.planets.every(b=>b.made||F.grav.sky.legal(b,b.ctr.clone()));o.fin=Q.finite();o.hero=F.planets.every(b=>H.pos.distanceTo(b.ctr)>b.R*.99);return o})};
 const r0=await reload('');ok(Math.hypot(...r0.LODOWA.map((v,i)=>v-sv.off[i]))<.2&&Math.hypot(...r0.rel.map((v,i)=>v-sv.rel[i]))<80&&r0.legal,'wczytanie: planety i bohater w tych samych miejscach',{L:r0.LODOWA});
 const r1=await reload('delete j.graw.pl');ok(['ZIELONA','LODOWA','PIASKOWA','NEMEA','SARGA','VELIN'].every(n=>Math.hypot(...r1[n])<1e-6)&&r1.legal&&r1.hero,'stary zapis bez pola: układ fabularny');
 const r2=await reload("j.graw.pl={LODOWA:[NaN,1,2],ZIELONA:'x',PIASKOWA:[1e9,0,0],NEMEA:[1,2],OBCA:[5,5,5]}");ok(['ZIELONA','LODOWA','PIASKOWA','NEMEA'].every(n=>Math.hypot(...r2[n])<1e-6)&&r2.fin,'uszkodzone przesunięcia są pomijane');
 const r3=await reload("j.graw.pl={LODOWA:[-44000,-8400,12000],PIASKOWA:[54800,1900,24200]}");ok(r3.legal&&r3.fin&&r3.hero&&Math.hypot(...r3.LODOWA)>1000,'zapis z planetą w planecie i w czarnej dziurze: najbliższe wolne miejsce',{L:r3.LODOWA.map(Math.round),P:r3.PIASKOWA.map(Math.round)});
 await reload('delete j.graw');
 // ————— miejsca zabronione: planeta niesiona prosto w przeszkodę —————
 const f=await p.evaluate(()=>{const K=F.grav.sky,o={};Q.setup(60,60);const b=Q.P('LODOWA'),T=[['planeta',Q.P('ZIELONA').ctr],['dziura',F.bhs[0].ctr],['strażnik',F.beings.map(x=>x.g.position).sort((x,y)=>x.distanceTo(b.ctr)-y.distanceTo(b.ctr))[0]],['start',Q.V()]];
  for(const [n,c] of T){const at=b.ctr.clone(),to=c.clone(),v=Q.V();let bad=0,jump=0;for(let i=0;i<900;i++){const x=b.ctr.clone(),w=to.clone().sub(b.ctr);if(w.length()>120)w.setLength(120);K.fit;const p=b.ctr.clone().add(w);const q=p.clone();K.fit(b,q);if(!K.legal(b,b.ctr.clone()))bad++;K.shift(b,q.sub(b.ctr));jump=Math.max(jump,b.ctr.distanceTo(x))}
   o[n]=[bad,Math.round(jump),+(b.ctr.distanceTo(c)/b.R).toFixed(2),Math.round(b.ctr.distanceTo(at))];K.shift(b,at.sub(b.ctr))}
  return o});
 for(const n in f)ok(f[n][0]===0&&f[n][2]>1.05,'zabronione miejsce: '+n,f[n]);
 // ————— 30 / 60 / 120 Hz —————
 const hz=[];for(const r of [30,60,120])hz.push(await p.evaluate(r=>{const b=Q.P('PIASKOWA');F.grav.sky.load(null);Q.setup(r,60);Q.face(b,2.3,Q.V(1,.2,.3));const p0=b.ctr.clone(),q0=G.camera.quaternion.clone();Q.grab(b);const s=F.grav.slots[0];s.rel.applyAxisAngle(Q.V(0,1,0),.22);Q.run(2.5);const mid=b.ctr.clone().sub(p0);B.up('KeyV');Q.wait();return {mid:mid.toArray(),end:b.ctr.clone().sub(p0).toArray(),e:F.aureola.st.energy}},r));
 const df=(x,y)=>Math.hypot(...x.map((v,i)=>v-y[i])),L0=Math.hypot(...hz[1].end);ok(L0>4000&&df(hz[0].end,hz[1].end)<L0*.04&&df(hz[2].end,hz[1].end)<L0*.04,'ten sam ruch przy 30, 60 i 120 Hz',{L:Math.round(L0),d30:Math.round(df(hz[0].end,hz[1].end)),d120:Math.round(df(hz[2].end,hz[1].end))});
 // ————— 60 s trzymania i 60 s spoczynku —————
 const l=await p.evaluate(()=>{const b=Q.P('PIASKOWA');F.grav.sky.load(null);Q.setup(60,60);Q.face(b,2.3,Q.V(1,.2,.3));F.grav.sky.adopt();const q0=Q.parts(b);Q.grab(b);Q.run(4);const g=G.renderer.info.memory.geometries,t=G.renderer.info.memory.textures,ch=G.scene.children.length;let w=0,c=b.ctr.clone(),bad=0;window.__g=[g,t,ch];for(let i=0;i<1500;i++){F.aureola.st.energy=100;B.step(1);w=Math.max(w,b.ctr.distanceTo(c));if(!Number.isFinite(b.ctr.x))bad++}return {q0,w,bad,held:!!F.grav.slots[0]}});
 const l2=await p.evaluate(q0=>{const b=Q.P('PIASKOWA');let w=0,c=b.ctr.clone(),bad=0;for(let i=0;i<2100;i++){F.aureola.st.energy=100;B.step(1);w=Math.max(w,b.ctr.distanceTo(c));if(!Number.isFinite(b.ctr.x))bad++}B.up('KeyV');Q.wait();return {w,bad,held:!!F.grav.sky.st,parts:Q.far(q0,Q.parts(b)),ch:G.scene.children.length-window.__g[2]}},l.q0);
 ok(l.held&&l.w<400&&l2.w<250&&!l.bad&&!l2.bad&&l2.parts[0]<.05,'60 s w chwycie: bez dryfu, części nadal na miejscu',{w:[Math.round(l.w),Math.round(l2.w)],p:l2.parts,sceny:l2.ch});
 const l3=await p.evaluate(()=>{const c=F.planets.map(b=>b.ctr.clone());for(let i=0;i<1800;i++)B.step(2);return Math.max(...F.planets.map((b,i)=>b.ctr.distanceTo(c[i])))});
 ok(l3===0,'60 s spoczynku: planety ani drgną');
 // ————— ochrona i koszt —————
 const g=await p.evaluate(()=>{const K=F.grav.sky,o={};Q.setup(60,60);const b=Q.P('LODOWA');Q.face(b);const q=F.quest;F.quest={type:'nav',done:false,b:F.beings[0],n:0,got:[]};o.nav=K.lock(b);F.quest=q;o.ok=K.lock(b);H.pos.copy(b.ctr).add(Q.V(0,b.R*1.3,0));o.near=K.lock(b);Q.face(b);const v=F.life.worlds[2];o.heavy=(()=>{Q.face(v,2.2);B.down('KeyV');Q.run(.2);const n=F.grav.st.note;B.up('KeyV');Q.run(.3);return [n,!!F.grav.slots[0]]})();
  Q.face(b);F.aureola.st.energy=30;B.down('KeyV');Q.run(1.3);const c=b.ctr.clone();F.aureola.st.energy=2;Q.run(2);o.poor=[!!F.grav.slots[0]];B.up('KeyV');Q.wait();
  const d=Q.V(3,2,1),t0=performance.now();for(let i=0;i<200;i++)K.shift(Q.P('ZIELONA'),i%2?d:d.clone().negate());o.ms=+((performance.now()-t0)/200).toFixed(3);o.idle=Q.idle();return o});
 ok(g.nav&&!g.ok&&g.near&&/V/.test(g.heavy[0])&&!g.heavy[1]&&!g.poor[0]&&g.idle,'ochrona: zadanie, bliskość, masa, brak energii',g);
 ok(g.ms<1.2,'koszt przesunięcia ZIELONEJ ze wszystkim [ms]',g.ms);
 await T.end(s)})().catch(e=>{console.log('FAIL wyjątek '+e.stack);process.exit(1)});
