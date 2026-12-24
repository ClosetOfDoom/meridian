'use strict';
/* ŁAMACZ ŚWIATÓW, poziom V (motion/celestial-grip.js): node test/godlike/grawitacja/zderzenie.cjs <url>
   Dwie planety klawiszami V, PPM, PPM; siedem skutków z masy, prędkości, kąta i składu; skutek raz; istniejący rozpad i powrót planety;
   ochrona planety z graczem i z zadaniem; wyrzut w planetę i w czarną dziurę; przerwanie; 30/60/120 Hz; brak NaN i wycieków. */
const {start,report}=require('./lib.cjs'),T=report('zderzenie'),{ok}=T;
(async()=>{const s=await start(process.argv[2]||'http://127.0.0.1:4173/'),{p}=s;
 // ————— sam wzór —————
 const w=await p.evaluate(async()=>{window.H=G.H;window.S=G.S;const m=await import('./motion/celestial-grip.js'),f=(v,sin=0,x={})=>m.outcomeOf({m1:1,m2:1.6,r1:16800,r2:19200,v,sin,k:.85,...x});
  return {line:[3000,6500,9000,12500,16000].map(v=>f(v).kind),graze:f(9000,.85).kind,merge:f(5000,0,{m1:.02,r1:4600,small:true}).kind,ice:f(8200,0,{k:.7}).x>f(8200,0,{k:1}).x,ratio:f(9000,0,{m2:27,r2:50400}).x<f(9000).x,mono:[1,2,3,4,5,6,7,8].map(i=>f(i*2000).x)}});
 ok(w.line.join()==='surface,surface,partial,major,catastrophic'||new Set(w.line).size>=4,'rosnąca prędkość: od ran do zagłady',w.line);
 ok(w.graze==='graze'&&w.merge==='merge'&&w.ice&&w.ratio&&w.mono.every((x,i,a)=>!i||x>a[i-1]),'kąt, stosunek mas, skład i połączenie małej z dużą');
 await p.waitForFunction(()=>F.cosmos.protos._ready&&F.planets[0].pcol&&F.planets[2].pcol,null,{timeout:60000});
 await p.evaluate(()=>{const V=Q.V,K=F.grav.sky;Q.P=n=>F.planets.find(b=>b.n===n&&!b.made);
  Q.wait=(sec=14)=>{let n=0;while(K.busy&&n++<sec*B.hz)B.step(1);return +(n/B.hz).toFixed(1)};
  Q.clean=()=>{B.up('KeyV');K.halt();for(const b of F.planets)if(b.absT>0){b.absWait=0;b.absK=0}for(let i=0;i<20;i++)B.step(1);K.load(null);K.st.cd=0;K.apart.clear();F.quest=null;S.hp=100;F.aureola.st.energy=100};
  // bohater przed środkiem pary, obie planety w kadrze
  Q.pair=(x,y,k=1.2)=>{const m=x.ctr.clone().add(y.ctr).multiplyScalar(.5),ax=y.ctr.clone().sub(x.ctr).normalize(),n=V().crossVectors(ax,V(0,1,0)).normalize();n.y+=.25;n.normalize();if(n.dot(m)>0)n.negate();H.pos.copy(m).addScaledVector(n,x.ctr.distanceTo(y.ctr)*k);H.gv.set(0,0,0);H.spd=0;S.hover=true;F.landed=null;H.q.setFromUnitVectors(V(0,0,1),m.clone().sub(H.pos).normalize());B.step(B.hz)};
  // sterowanie: V na pierwszej, PPM na drugiej, PPM = zderzenie
  Q.both=(x,y)=>{Q.aim(()=>x.ctr,1.6);B.down('KeyV');Q.run(1.3);Q.aim(()=>y.ctr,2);Q.click(2);Q.run(1.3)};
  Q.set=(b,x,v)=>{K.moving.set(b,{b,v,mode:'smash',t:0,m:K.massOf(b),s:null});}});
 // ————— prawdziwe sterowanie: ZIELONA i LODOWA —————
 const a=await p.evaluate(()=>{const g=F.grav,K=g.sky,o={},x=Q.P('LODOWA'),y=Q.P('ZIELONA');Q.setup(60,60);Q.pair(x,y);Q.both(x,y);o.iv=[!!g.slots[0],!!g.slots[1],g.st.note];B.up('KeyV');Q.wait();Q.clean();
  Q.setup(60,95);o.lv=g.level;Q.pair(x,y);let cl=0,gone=0;const c0=F.cleave;F.cleave=function(...z){cl++;return c0.apply(this,z)};const rec=F.memory.record.bind(F.memory);F.memory.record=(k,d)=>{if(k==='planet_destroyed')gone++;return rec(k,d)};
  Q.both(x,y);o.two=[g.slots[0]?.b.o.n,g.slots[1]?.b.o.n,Math.round(F.aureola.st.energy)];Q.run(1.5);const gp=()=>x.ctr.distanceTo(y.ctr)/(x.R+y.R),pr=()=>K.pred(g.slots[0].b,g.slots[1].b).x,g0=gp(),x0=pr();for(let i=0;i<4;i++)Q.wheel(-1);Q.run(4.5);o.span=[+g0.toFixed(2),+gp().toFixed(2),+x0.toFixed(2),+pr().toFixed(2)];const e0=F.aureola.st.energy;Q.click(2);o.smash=[g.slots[0]?.mode,Math.round(e0-F.aureola.st.energy)];let n=0,bad=0;while(!K.st.last?.kind&&n++<900){B.step(1);if(!Number.isFinite(x.ctr.x+y.ctr.x))bad++}o.t=+(n/60).toFixed(1);o.last=K.st.last;o.hits=K.st.count.hit;o.fx=K.fx.active;
  B.up('KeyV');Q.run(8);o.cl=cl;o.cut=[x.absPh,y.absPh,x.absT>0,y.absT>0];o.hit2=K.st.count.hit;o.gone=gone;Q.run(4);o.gone2=gone;o.bad=bad;o.slots=[!!g.slots[0],!!g.slots[1]];o.cd=K.st.cd>150;F.cleave=c0;F.memory.record=rec;o.note=K.canSmash({o:x},{o:y});
  // powrót: planety wracają w wolne miejsca, całe
  for(const b of [x,y])if(b.absT>0)b.absWait=.5;Q.run(12);o.back=[x,y].map(b=>[b.absT>0,b.cutT>0,b.mesh.visible,+b.mesh.position.distanceTo(b.ctr).toFixed(3),+b.grp.position.distanceTo(b.off||Q.V()).toFixed(3),K.legal(b,b.ctr.clone())]);o.fin=Q.finite();o.pos=[S.hp,F.landed];Q.clean();return o});
 ok(a.iv[0]&&!a.iv[1]&&/poziom V/.test(a.iv[2]),'poziom IV: druga planeta niedostępna',a.iv);
 ok(a.lv===5&&a.two[0]==='LODOWA'&&a.two[1]==='ZIELONA'&&a.smash[0]==='smash'&&a.smash[1]>=25&&a.two[2]>25,'poziom V: V, PPM, PPM, koszt finału',{two:a.two,s:a.smash});
 ok(a.span[0]>1.2&&a.span[1]>a.span[0]+.2&&a.span[3]>a.span[2]*1.2,'para stoi po bokach, kółko rozstawia i zwiększa siłę zderzenia',a.span);
 ok(a.last&&a.hits===1&&a.hit2===1&&!a.bad&&a.t<10,'jedno zderzenie, jeden skutek',{...a.last,t:a.t});
 ok(a.cl===(a.last.kind==='catastrophic'?2:a.last.kind==='major'?1:0)&&a.gone===a.cl&&a.gone2===a.cl,'rozpad istniejącą animacją, wpis do pamięci świata raz na planetę',{cl:a.cl,cut:a.cut,gone:a.gone});
 ok(!a.slots[0]&&!a.slots[1]&&a.cd&&/NIEBO/.test(a.note)&&a.fx>=3,'ręce wolne, długi odpoczynek przed następnym',{cd:a.cd,n:a.note});
 ok(a.back.every(b=>!b[0]&&!b[1]&&b[2]&&b[3]<.01&&b[4]<.01&&b[5])&&a.fin,'planety wróciły całe, w wolnych miejscach',a.back);
 // ————— każdy skutek z zadanej prędkości i kąta —————
 const kinds=[['surface',5200,0],['partial',8300,0],['major',10800,0],['catastrophic',15500,0],['graze',7000,.9]];const R={};
 for(const [k,v,sin] of kinds)R[k]=await p.evaluate(([v,sin])=>{const K=F.grav.sky,o={},x=Q.P('LODOWA'),y=Q.P('ZIELONA');Q.setup(60,95);Q.pair(x,y);const rec=F.memory.record.bind(F.memory);o.gone=0;F.memory.record=(k,d)=>{if(k==='planet_destroyed')o.gone++;return rec(k,d)};
   const ax=Q.V(1,0,.2).normalize(),r=x.R+y.R;K.shift(x,y.ctr.clone().addScaledVector(ax,r*1.001).sub(x.ctr));const tg=Q.V().crossVectors(ax,Q.V(0,1,0)).normalize(),u=ax.clone().multiplyScalar(-Math.sqrt(1-sin*sin)).addScaledVector(tg,sin).multiplyScalar(v);
   K.moving.set(x,{b:x,v:u.clone().multiplyScalar(.6),mode:'thrown',t:0,m:K.massOf(x),s:null});K.moving.set(y,{b:y,v:u.clone().multiplyScalar(-.4),mode:'coast',t:0,m:K.massOf(y),s:null});const c=K.st.count.cleave;o.kind=K.impact(x,y);o.x=+K.st.last.x.toFixed(2);o.cl=K.st.count.cleave-c;let far=0,j=0,px=x.ctr.clone(),py=y.ctr.clone();for(let i=0;i<480;i++){B.step(1);j=Math.max(j,x.ctr.distanceTo(px),y.ctr.distanceTo(py));px.copy(x.ctr);py.copy(y.ctr)}o.jump=Math.round(j);o.busy=K.busy;o.wounds=K.fx.wounds.filter(w=>w.b).length;o.rocks=K.fx.rocks.visible;F.memory.record=rec;
   for(const b of [x,y])if(b.absT>0)b.absWait=.5;Q.run(12);o.legal=[x,y].every(b=>K.legal(b,b.ctr.clone())&&!(b.absT>0)&&!(b.cutT>0));o.fin=Q.finite();Q.clean();return o},[v,sin]);
 for(const [k] of kinds){const r=R[k];ok(r.kind===k&&r.cl===({major:1,catastrophic:2}[k]||0)&&r.gone===r.cl&&r.legal&&r.fin&&r.jump<320,'skutek: '+k,r)}
 ok(R.surface.wounds===2&&R.surface.rocks&&!R.graze.rocks&&R.major.wounds>=1,'rany na ocalałych, odłamki poza otarciem');
 // ————— połączenie stworzonej planety, czarna dziura, ochrona —————
 const c=await p.evaluate(()=>{const g=F.grav,K=g.sky,o={},y=Q.P('PIASKOWA'),x=Q.P('LODOWA');Q.setup(60,95);
  const m=F.mk(y.ctr.clone().add(Q.V(0,y.R*1.9,0)),'LODOWA');m.memId='Mtest';for(let i=0;i<2400&&m.birth<1;i++)B.step(1);o.born=m.birth;K.shift(m,y.ctr.clone().add(Q.V(0,y.R+m.R+5,0)).sub(m.ctr));H.pos.copy(y.ctr).add(Q.V(0,y.R*.6,y.R*2.4));B.step(5);K.moving.set(m,{b:m,v:Q.V(0,-4200,0),mode:'coast',t:0,m:K.massOf(m),s:null});const n=F.planets.length;o.merge=K.impact(m,y);Q.run(4);o.left=[n,F.planets.length,F.planets.includes(m),y.absT>0,y.cutT>0];Q.clean();
  // zadanie i gracz: planeta nietykalna, uderzenie tylko odpycha
  Q.setup(60,95);Q.pair(x,y);F.quest={type:'ice',done:false,b:F.beings[0],n:0,need:3,got:[]};o.shield=[K.shield(x),K.lock(x)];o.refuse=K.canSmash({o:x},{o:y});const cl=K.st.count.cleave;K.shift(x,y.ctr.clone().add(Q.V(x.R+y.R+5,0,0)).sub(x.ctr));K.moving.set(x,{b:x,v:Q.V(-16000,0,0),mode:'coast',t:0,m:K.massOf(x),s:null});o.safe=K.impact(x,y);Q.run(8);o.safe2=[K.st.count.cleave-cl,x.cutT>0,y.cutT>0,x.absT>0,!!K.st.last.safe];F.quest=null;Q.clean();
  Q.setup(60,95);const d=Q.V(.2,.9,.3).normalize();H.pos.copy(y.ctr).addScaledVector(d,F.heightAt(y,d)+20);H.gv.set(0,0,0);S.hover=false;B.step(120);o.stand=[F.landed===y,K.shield(y)];K.shift(x,y.ctr.clone().add(Q.V(x.R+y.R+5,0,0)).sub(x.ctr));K.moving.set(x,{b:x,v:Q.V(-16000,0,0),mode:'coast',t:0,m:K.massOf(x),s:null});const yp=y.ctr.clone();o.standHit=K.impact(x,y);Q.run(6);o.stand2=[y.cutT>0,y.ctr.distanceTo(yp),F.landed===y,S.hp];F.landed=null;Q.clean();return o});
 ok(c.born>=1&&c.merge==='merge'&&c.left[1]===c.left[0]-1&&!c.left[2]&&!c.left[3]&&!c.left[4],'stworzona planeta łączy się z dużą i znika z listy',c);
 ok(c.shield[0]&&c.shield[1]===''&&c.refuse&&c.safe==='graze'&&!c.safe2[0]&&!c.safe2[1]&&!c.safe2[3]&&c.safe2[4],'planeta z zadaniem: zderzenia nie ma, uderzenie tylko odpycha',[c.shield,c.refuse,c.safe2]);
 ok(c.stand[0]&&c.stand[1]&&c.standHit==='graze'&&!c.stand2[0]&&c.stand2[1]===0&&c.stand2[2]&&c.stand2[3]>0,'planeta pod stopami gracza: nietknięta i nieruchoma',[c.stand,c.stand2]);
 // ————— wyrzut —————
 const f=await p.evaluate(()=>{const g=F.grav,K=g.sky,o={},x=Q.P('LODOWA'),y=Q.P('ZIELONA'),pi=Q.P('PIASKOWA');
  Q.setup(60,60);Q.pair(x,y);Q.aim(()=>x.ctr,1.6);B.down('KeyV');Q.run(1.3);Q.aim(()=>y.ctr,2);const h=K.st.count.hit;Q.click(0);B.up('KeyV');let sep=9;for(let i=0;i<900&&K.busy;i++){B.step(1);sep=Math.min(sep,x.ctr.distanceTo(y.ctr)/(x.R+y.R))}o.iv=[K.st.count.thrown,K.st.count.hit-h,+sep.toFixed(3),K.busy];Q.clean();
  Q.setup(60,95);Q.pair(x,y);Q.aim(()=>x.ctr,1.6);B.down('KeyV');Q.run(1.3);Q.aim(()=>y.ctr,2);const h2=K.st.count.hit;Q.click(0);B.up('KeyV');for(let i=0;i<900&&K.st.count.hit===h2;i++)B.step(1);o.v=[K.st.count.hit-h2,K.st.last?.kind];Q.run(8);for(const b of [x,y])if(b.absT>0)b.absWait=.5;Q.run(12);Q.clean();
  // czarna dziura: istniejące pochłonięcie i powrót na orbitę fabularną
  Q.setup(60,95);const wr=F.bhs[0],p0=x.ctr.clone(),bh=wr.ctr;o.keep=[K.holeLock(y),K.holeLock(x)];K.shift(x,Q.V(-6000,3000,-4000));H.pos.copy(x.ctr).add(Q.V(0,x.R*2,0));B.step(5);const v=bh.clone().sub(x.ctr).normalize().multiplyScalar(9000);K.fit(x,x.ctr.clone());const at=bh.clone().addScaledVector(v.clone().normalize(),-(x.R*1.02+wr.Rs*9+2500));K.shift(x,at.sub(x.ctr));K.moving.set(x,{b:x,v,mode:'thrown',t:0,m:K.massOf(x),s:null,skip:wr});let n=0;while(!(x.absT>0)&&n++<300)B.step(1);Q.run(3);o.hole=[x.absT>0?x.absPh:-1,K.st.count.hole,F.grav.save().pl||null];x.absWait=1.2;Q.run(9);o.home=[x.absT>0,x.mesh.visible,+x.ctr.distanceTo(p0).toFixed(1),K.legal(x,x.ctr.clone())];Q.clean();
  // przerwanie w trakcie zderzenia
  Q.setup(60,95);Q.pair(x,y);Q.both(x,y);Q.click(2);Q.run(.35);const h3=K.st.count.hit;B.key('KeyZ');B.up('KeyV');o.stop=[Q.wait(20),K.st.count.hit-h3,[x,y].every(b=>K.legal(b,b.ctr.clone())),Q.idle()];Q.clean();return o});
 ok(f.iv[0]>=1&&f.iv[1]===0&&f.iv[2]>1.05&&!f.iv[3],'poziom IV: wyrzucona planeta omija inną',f.iv);
 ok(f.v[0]===1&&!!f.v[1],'poziom V: wyrzut w planetę kończy się zderzeniem',f.v);
 ok(f.keep[0]&&!f.keep[1]&&f.hole[0]===2&&f.hole[1]===1&&!f.home[0]&&f.home[1]&&f.home[2]<1&&f.home[3],'czarna dziura: pochłonięcie i powrót na orbitę; ZIELONEJ pilnuje strażnik',{k:f.keep,h:f.hole,o:f.home});
 ok(f.stop[1]===0&&f.stop[2]&&f.stop[3],'Z w trakcie: planety rozchodzą się bez skutku',f.stop);
 // ————— 30 / 60 / 120 Hz —————
 const z=[];for(const r of [30,60,120])z.push(await p.evaluate(r=>{const K=F.grav.sky,x=Q.P('LODOWA'),y=Q.P('ZIELONA');Q.clean();Q.setup(r,95);Q.pair(x,y);K.st.last=null;for(const b of [x,y]){const s={b:K.body(b),dist:0,k:1,paid:true,mode:'hold'};K.begin(s);s.paid=true}K.smash({o:x},{o:y});let n=0;while(!K.st.last&&n++<20*r)B.step(1);const l={...K.st.last,t:n/r};Q.run(8);for(const b of [x,y])if(b.absT>0)b.absWait=.5;Q.run(12);Q.clean();return l},r));
 ok(z.every(q=>q.kind===z[1].kind)&&Math.max(...z.map(q=>q.v))/Math.min(...z.map(q=>q.v))<1.03&&Math.max(...z.map(q=>q.t))-Math.min(...z.map(q=>q.t))<.08,'30, 60 i 120 Hz: ten sam skutek i prędkość',z.map(q=>[q.kind,Math.round(q.v),+q.t.toFixed(2)]));
 // ————— wycieki i koszt —————
 const m=await p.evaluate(()=>{const K=F.grav.sky,x=Q.P('LODOWA'),y=Q.P('ZIELONA'),one=()=>{Q.setup(60,95);K.shift(x,y.ctr.clone().add(Q.V(x.R+y.R+5,0,0)).sub(x.ctr));K.moving.set(x,{b:x,v:Q.V(-7800,0,0),mode:'coast',t:0,m:K.massOf(x),s:null});K.impact(x,y);Q.run(3);Q.clean()};one();one();const i=G.renderer.info,g=i.memory.geometries,n=K.fx.root.children.length;for(let j=0;j<12;j++)one();const ms=[];one();K.fx.st.woundMs;for(let j=0;j<240;j++){const t=performance.now();K.step(0);ms.push(performance.now()-t)}return {g:i.memory.geometries-g,n:K.fx.root.children.length-n,wound:+K.fx.st.woundMs.toFixed(1),step:+(ms.reduce((a,b)=>a+b)/ms.length).toFixed(3),q:G.scene.children.length}});
 ok(m.n===0&&m.g<=2,'12 zderzeń: pula bez przyrostu',m);
 await T.end(s)})().catch(e=>{console.log('FAIL wyjątek '+e.stack);process.exit(1)});
