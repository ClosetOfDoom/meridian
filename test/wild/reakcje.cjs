'use strict';
/* Reakcje otoczenia na bohatera (motion/ground-react.js): każda reakcja zostawia zmierzony ślad w uniformach albo pulach,
   gaśnie do zera, nie zostawia wycieków i trwa tyle samo przy 30, 60 i 120 Hz. node test/wild/reakcje.cjs http://127.0.0.1:4173/ */
const {open}=require('../kinetic/lib.cjs');
const out=[],ok=(n,c,x)=>{out.push(!!c);console.log((c?'PASS ':'FAIL ')+n+(x!==undefined?'  '+JSON.stringify(x):''))};
(async()=>{
 const s=await open(process.argv[2]),{p,errors}=s;
 try{
  await p.evaluate(async()=>{
   const M=await import('/motion/ground-react.js'),X=await import('/motion/gfx.js'),{H,S,THREE:T}=G,V=(...a)=>new T.Vector3(...a);
   const Q=window.Q={M,gfx:X.gfx,R:F.react,V};
   // suchy, oświetlony i płaski skrawek planety (bez drzew w promieniu kroku) albo woda o zadanej głębokości
   const verd=await import('/motion/verdure.js');
   Q.spot=(name,wet)=>{const b=K.planet(name),sun=b.sun||G.sunDir,d=V(),t=V(),q=V();let best=null,bs=1e9;
    for(let i=0;i<50000;i++){const u=1-2*((i+.5)/50000),a=i*2.39996,r=Math.sqrt(1-u*u);d.set(r*Math.cos(a),u,r*Math.sin(a));if(d.dot(sun)<.4||Math.abs(d.y)>.9)continue;
     const raw=F.tH(b,d,true),dep=b.sea===undefined?-1:(b.sea-raw)*b.R;let e=0;
     if(wet){if(dep<wet[0]||dep>wet[1])continue}else if(b.sea!==undefined&&(raw<b.sea+.0045||(raw-b.sea)*b.R<20))continue;
     t.set(0,1,0).projectOnPlane(d).normalize();
     if(wet)for(let j=0;j<6;j++){q.copy(d).addScaledVector(t,j*9/b.R).normalize();const w=(b.sea-F.tH(b,q,true))*b.R;e+=w<wet[0]||w>wet[1]?5:0}
     else{if(name==='ZIELONA'&&verd.clearing(b,d)<.97)continue;q.copy(d).addScaledVector(t,40/b.R).normalize();e=Math.abs(F.heightAt(b,q)-F.heightAt(b,d))}
     if(e<bs){bs=e;best=d.toArray()}}return best};
   Q.calm=()=>{const z=F.life.zone;if(!z)return;z.people.splice(0);for(const o of z.sky?.actors||[])o.hostile=false};
   Q.at=(name,d,wet)=>{K.land(name,d,Q.hd&&!wet&&name==='ZIELONA'&&d.join()===Q.hdD?Q.hd:[0,1,0],wet);Q.calm();K.clearKeys();S.hp=100;S.over=false;Q.R.reset();F.bladeSweep=undefined};
   Q.live=()=>({slots:Q.R.active,rips:Q.R.ripples,n:M.PLANT.grN.value,w:M.WATER.uRipN.value,cells:Q.R.cells,gust:Q.R.gust});
   Q.bend=()=>{let m=0;for(let i=0;i<M.PLANT.grN.value;i++){const v=M.PLANT.grD.value[i];m=Math.max(m,Math.hypot(v.x,v.y),Math.abs(v.w))}return +m.toFixed(3)};
   Q.kinds=()=>{const o={};for(const x of Q.R.slots)if(x.on)o[x.kind]=(o[x.kind]||0)+1;return o};
   Q.walk=(sprint,sec,hz)=>{const st=Q.R.st,a={...st};G.keys.KeyW=true;G.keys.ShiftLeft=sprint;let bend=0,p0=H.pos.clone();for(let i=0;i<Math.round(sec*hz);i++){K.step(1,hz);bend=Math.max(bend,Q.bend())}K.clearKeys();const r={bend,way:Math.round(H.pos.distanceTo(p0)),kinds:Q.kinds()};for(const k of ['trail','steps','dust','puffs','splash','rips'])r[k]=st[k]-a[k];return r};
   Q.fall=(h,v,hz=60)=>{const b=F.landed,n=H.pos.clone().sub(b.ctr).normalize(),a={...Q.R.st};F.landed=null;F.depart=null;H.pos.addScaledVector(n,h);let i=0;while(!F.landed&&i++<400){H.gv.copy(n).multiplyScalar(-v);H.spd=0;H.boost=v>60?1:0;H.inv=1e6;F.noSoar=true;K.step(1,hz)}F.noSoar=false;/* zadana prędkość uderzenia: bez noszenia, które hamuje opadanie przy nosie w poziomie */K.step(2,hz);const st=Q.R.st;return {vin:Math.round(F.impact),k:st.landK,kind:st.landKind,land:(st.land||0)-(a.land||0),dust:st.dust-a.dust,puffs:st.puffs-a.puffs,bend:Q.bend(),wave:Q.R.slots.filter(o=>o.on&&o.speed>0).length,rips:st.rips-a.rips}};
   Q.fly=(alt,v,sec,hz=60)=>{const b=F.landed||F.near;let d=H.pos.clone().sub(b.ctr).normalize();const f=F.hd.clone().projectOnPlane(d).normalize(),a={...Q.R.st};let bend=0;F.landed=null;F.depart=null;S.hover=true;
    for(let i=0;i<Math.round(sec*hz);i++){H.pos.addScaledVector(f,v/hz);d.copy(H.pos).sub(b.ctr).normalize();f.projectOnPlane(d).normalize();H.pos.copy(b.ctr).addScaledVector(d,F.heightAt(b,d)+alt);H.gv.set(0,0,0);H.spd=0;H.q.setFromRotationMatrix(new T.Matrix4().makeBasis(V().crossVectors(d,f),d,f));K.step(1,hz);F.landed=null;bend=Math.max(bend,Q.bend())}
    const st=Q.R.st;return {bend,kinds:Q.kinds(),gust:Q.R.gust,dust:st.dust-a.dust,rips:st.rips-a.rips,trail:st.trail-a.trail}};
   // podstawiony interfejs integratora: klinga tuż nad ziemią zatacza łuk przed bohaterem
   Q.sweep=(hz,h=1.2,sec=.25)=>{const b=F.landed,n=H.pos.clone().sub(b.ctr).normalize(),f=F.hd.clone().projectOnPlane(n).normalize(),r=V().crossVectors(f,n),a0={...Q.R.st},o=F.bladeSweep={active:true,a:V(),b:V(),pa:V(),pb:V()},put=(t,A,B)=>{const w=-1.1+2.2*t,c=Math.cos(w),q=Math.sin(w);A.copy(H.pos).addScaledVector(n,h-1.1).addScaledVector(f,3*c).addScaledVector(r,3*q);B.copy(H.pos).addScaledVector(n,h-1.1).addScaledVector(f,12*c).addScaledVector(r,12*q)};
    const N=Math.round(sec*hz);put(0,o.a,o.b);for(let i=1;i<=N;i++){o.pa.copy(o.a);o.pb.copy(o.b);put(i/N,o.a,o.b);K.step(1,hz)}o.active=false;const st=Q.R.st;return {slash:(st.slash||0)-(a0.slash||0),plants:st.plants-a0.plants,cells:Q.R.cells,dust:st.dust-a0.dust,bend:Q.bend()}};
   Q.px=()=>{const d=M.PLANT.grCut.value.image.data;let n=0,m=0;for(const v of d){if(v)n++;m=Math.max(m,v)}return [n,m]};
  });
  const ev=(f,a)=>p.evaluate(f,a),D=await ev(()=>Q.spot('ZIELONA'));
  await ev(d=>{Q.at('ZIELONA',d);K.step(60)},D);// strefa roślin buduje się w tle: czekaj, aż trawa stoi przy bohaterze, a nie w poprzednim miejscu
  await p.waitForFunction(()=>{K.step(1);const z=F.life.zone;if(!z)return false;const c=G.H.pos.clone().applyMatrix4(z.root.matrixWorld.clone().invert());if(z.las)return z.las.near(c,14)>0;/* las na kaflach: runo z planu kafli */const g=z.groups?.grass0;if(!g?.count)return false;const a=g.instanceMatrix.array;for(let i=0;i<g.count*16;i+=16)if(Math.hypot(a[i+12]-c.x,a[i+14]-c.z)<14)return true;return false},null,{polling:60});

  // droga do prób: kierunek bez drzew, kłód i głazów na 110 j. (pomiar śladów wymaga pełnej drogi, a nie postoju przy głazie)
  const droga=await ev(d=>{const b=F.landed,p=G.H.pos.clone(),n=p.clone().sub(b.ctr).normalize(),e=Q.V(0,1,0).projectOnPlane(n).normalize(),s=Q.V().crossVectors(n,e),wolne=h=>{let m=110;for(let i=0;i<b.col.length;i+=5){const q=Q.V(b.col[i],b.col[i+1],b.col[i+2]).sub(p).projectOnPlane(n),a=q.dot(h);if(a>0&&q.addScaledVector(h,-a).length()<b.col[i+3]+2.5)m=Math.min(m,a)}return m};
   let naj=-1;for(let i=0;i<24;i++){const k=(i&1?1:-1)*Math.ceil(i/2)*Math.PI/12,h=e.clone().multiplyScalar(Math.cos(k)).addScaledVector(s,Math.sin(k)),w=wolne(h);if(w>naj+1){naj=w;Q.hd=h.toArray()}}Q.hdD=d.join();return naj},D);
  ok('polana do prób: wolna droga co najmniej 80 j.',droga>=80,droga);

  // 1. trawa: chód i sprint, tempo klatek
  const g={};for(const hz of [30,60,120])for(const run of [false,true])g[(run?'s':'c')+hz]=await ev(([d,h,r])=>{Q.at('ZIELONA',d);K.step(20,h);return Q.walk(r,1.5,h)},[D,hz,run]);
  ok('chód: ślad ugiętych roślin przy każdym tempie klatek',[30,60,120].every(h=>g['c'+h].trail>=4&&g['c'+h].bend>.2),g.c60);
  ok('sprint: silniejsze ugięcie niż w chodzie',[30,60,120].every(h=>g['s'+h].bend>g['c'+h].bend*1.25),[g.c60.bend,g.s60.bend]);
  ok('sprint: kurz spod stóp w chwili kontaktu',[30,60,120].every(h=>g['s'+h].steps>=2&&g['s'+h].dust>=g['s'+h].steps*4),[30,60,120].map(h=>[g['s'+h].steps,g['s'+h].dust]));
  const near=(a,b,t)=>Math.abs(a-b)<=Math.max(2,t*Math.max(a,b));
  ok('30/60/120 Hz: ta sama liczba śladów i zbliżona siła',near(g.s30.trail,g.s120.trail,.25)&&near(g.c30.trail,g.c120.trail,.25)&&Math.abs(g.s30.bend-g.s120.bend)<.25,{ch:[30,60,120].map(h=>g['c'+h].trail),sp:[30,60,120].map(h=>g['s'+h].trail),b:[30,60,120].map(h=>g['s'+h].bend)});
  const z=await ev(()=>{K.step(180);return Q.live()});ok('po 3 s postoju rośliny stoją, uniformy puste',z.slots===0&&z.n===0&&z.rips===0,z);

  // 2. lądowanie: siła rośnie z prędkością, pierścień biegnie na zewnątrz i gaśnie
  const L1=await ev(d=>{Q.at('ZIELONA',d);return Q.fall(20,30)},D),L2=await ev(d=>{Q.at('ZIELONA',d);const r=Q.fall(70,190),o=Q.R.slots.find(x=>x.on&&x.speed>0),f0=o.front;K.step(12);r.front=[f0,o.front];return r},D);
  ok('ciężkie lądowanie: fala roślin i odłamki silniejsze niż przy lekkim',L1.land===1&&L2.land===1&&L2.k>L1.k*2&&L2.dust>L1.dust&&L2.bend>.4,[L1,L2]);
  ok('fala ugięcia biegnie na zewnątrz',L2.front[1]>L2.front[0]+4,L2.front);
  const z2=await ev(()=>{K.step(180);return Q.live()});ok('fala lądowania gaśnie do zera',z2.slots===0&&z2.n===0,z2);
  const LH=await ev(d=>[30,60,120].map(h=>{Q.at('ZIELONA',d);return Q.fall(70,190,h).k}),D);ok('lądowanie: ta sama siła przy 30/60/120 Hz',Math.max(...LH)-Math.min(...LH)<.15,LH);

  // 3. grunt: rodzaj z planety
  const kinds={};for(const n of ['PIASKOWA','LODOWA'])kinds[n]=await ev(n=>{Q.at(n,Q.spot(n));K.step(30);const w=Q.walk(true,1,60),l=Q.fall(70,190);return {walk:w.puffs,kind:l.kind,puffs:l.puffs}},n);
  ok('grunt rozpoznany: piasek, śnieg, rośliny',kinds.PIASKOWA.kind==='sand'&&kinds.LODOWA.kind==='snow'&&L2.kind==='foliage',kinds);
  ok('sypki grunt pyli mocniej niż trawa',kinds.PIASKOWA.puffs>L2.puffs*1.3&&kinds.LODOWA.puffs>L2.puffs*1.3&&kinds.PIASKOWA.walk>0&&kinds.LODOWA.walk>0,[kinds.PIASKOWA.puffs,kinds.LODOWA.puffs,L2.puffs]);

  // 4. woda: bieg po płyciźnie, przelot nad taflą
  const W=await ev(()=>Q.spot('ZIELONA',[1.6,3]));const w1=await ev(d=>{Q.at('ZIELONA',d,true);K.step(20);const r=Q.walk(true,2,60);r.live=Q.live();return r},W);
  ok('płycizna: rozbryzg pod stopą i kręgi w uniformie morza',w1.splash>=2&&w1.rips>=w1.splash&&w1.live.w>0,w1);
  const w2=await ev(d=>{Q.at('ZIELONA',d,true);const r=Q.fly(12,2,1.5);r.live=Q.live();const kids=Q.kinds();K.clearKeys();G.H.pos.addScaledVector(G.H.pos.clone().sub(F.near.ctr).normalize(),400);K.step(180);r.end=Q.live();r.kids=kids;return r},await ev(()=>Q.spot('ZIELONA',[25,200])));
  ok('zawis nad wodą marszczy taflę, bez wpływu na rośliny',w2.rips>=2&&w2.live.w>0&&!w2.kinds.flow,{rips:w2.rips,w:w2.live.w});
  ok('po odlocie woda i podmuch wygasają',w2.end.w===0&&w2.end.rips===0&&w2.end.gust===0,w2.end);

  // 5. niski lot nad trawą
  const f1=await ev(d=>{Q.at('ZIELONA',d);return Q.fly(14,150,.8)},D),f2=await ev(d=>{Q.at('ZIELONA',d);const r=Q.fly(90,150,.6);r.live=Q.live();return r},D),f3=await ev(()=>{K.step(420);return Q.live()});
  ok('niski lot kładzie trawę, drżenie i pył rosną',f1.kinds.flow===1&&f1.trail>=4&&f1.bend>.4&&f1.gust>.5&&f1.dust>5,f1);
  ok('lot 90 j. nad gruntem nie rusza roślin',!f2.kinds.flow&&f2.bend<.02,f2);
  ok('po niskim locie nic nie zostaje',f3.slots===0&&f3.n===0&&f3.gust===0,f3);

  // 6. cięcie: podstawione F.bladeSweep
  const c={};for(const hz of [30,60,120])c[hz]=await ev(([d,h])=>{Q.at('ZIELONA',d);K.step(10,h);const r=Q.sweep(h);r.px=Q.px();return r},[D,hz]);
  ok('zamach nisko nad ziemią ścina kępy i sypie źdźbłami',[30,60,120].every(h=>c[h].slash>=1&&c[h].cells>30&&c[h].plants>0&&c[h].dust>0&&c[h].px[1]===255),c);
  ok('pole ścięcia nie zależy od tempa klatek',near(c[30].cells,c[120].cells,.15)&&near(c[60].cells,c[120].cells,.15),[c[30].cells,c[60].cells,c[120].cells]);
  const high=await ev(d=>{Q.at('ZIELONA',d);K.step(10);return Q.sweep(60,14)},D);ok('zamach 14 j. nad ziemią niczego nie ścina',high.cells===0&&high.plants===0,high);
  const idle=await ev(d=>{Q.at('ZIELONA',d);K.step(10);const b=Q.V();F.bladeSweep={active:false,a:b,b:b.clone(),pa:b.clone(),pb:b.clone()};K.step(20);return Q.live()},D);ok('nieaktywna klinga nie działa',idle.cells===0&&idle.slots===0,idle);
  const gr=await ev(d=>{Q.at('ZIELONA',d);K.step(10);Q.sweep(60);const R=Q.R,o=[Q.px()];K.step(60*(R.HOLD-2));o.push(Q.px());K.step(60*(2+Math.round(R.GROW/2)));o.push(Q.px());K.step(60*(R.GROW));o.push(Q.px(),Q.live(),Q.M.PLANT.grC.value.z);return o},D);
  ok('ścięte kępy stoją niskie, potem odrastają do końca',gr[1][0]===gr[0][0]&&gr[1][1]===255&&gr[2][1]>0&&gr[2][1]<255&&gr[3][0]===0&&gr[4].cells===0&&gr[5]===0,gr);
  const away=await ev(d=>{Q.at('ZIELONA',d);K.step(10);Q.sweep(60);const n0=Q.R.cells;G.H.pos.copy(F.landed.ctr).addScaledVector(Q.V(...d).addScaledVector(Q.V(0,1,0).cross(Q.V(...d)).normalize(),420/F.landed.R).normalize(),F.landed.R*1.02);K.land('ZIELONA',G.H.pos.clone().sub(F.landed.ctr).normalize().toArray());K.step(30);return [n0,Q.R.cells,Q.px()]},D);
  ok('pola poza oknem wokół bohatera są zwalniane',away[0]>0&&away[1]===0&&away[2][0]===0,away);

  // 7. promień: materiał śladu
  const heat=await ev(({D,W})=>{const o={};const put=(n,d,wet)=>{Q.at(n,d,wet);K.step(5);const q=G.H.pos.clone().addScaledVector(F.hd,14),h=F.combat.heat;let i=-2;for(let j=0;j<4;j++){K.step(4);i=h.onPlanet(F.landed,q,6,{power:1})}const a=h.mesh.geometry.attributes,at=Object.values(a).find(x=>x.isInstancedBufferAttribute);return {i,mat:i<0?-1:Math.floor(at.array[i*4+2]),cells:Q.R.cells}};
   o.green=put('ZIELONA',D);o.sand=put('PIASKOWA',Q.spot('PIASKOWA'));o.ice=put('LODOWA',Q.spot('LODOWA'));o.water=put('ZIELONA',W,true);return o},{D,W:await ev(()=>Q.spot('ZIELONA',[25,200]))});
  ok('ślad promienia zależy od gruntu: zwęglenie, szkło, stopiony lód',heat.green.mat===3&&heat.sand.mat===1&&heat.ice.mat===2,heat);
  ok('promień w wodę: para, bez śladu na tafli',heat.water.i===-1);ok('promień wypala trawę',heat.green.cells>0&&heat.sand.cells===0,[heat.green.cells,heat.sand.cells]);

  // 8. tarcza: istniejąca fala na membranie (aureola-fx.js) biegnie po trafieniu i gaśnie
  const sh=await ev(d=>{Q.at('ZIELONA',d);dispatchEvent(new KeyboardEvent('keydown',{code:'KeyF'}));G.keys.KeyF=true;K.step(70);Q.calm();const H=G.H,n=H.pos.clone().sub(F.landed.ctr).normalize(),f=F.hd.clone(),a=F.aureola.fx.live(),hp=G.S.hp;H.inv=0;G.hurt(20,H.pos.clone().addScaledVector(f,30),{kind:'body',id:1,point:F.aureola.fx.veil.getWorldPosition(Q.V()).addScaledVector(n,2)});K.step(4);H.inv=1e6;const m=F.aureola.fx.live();K.step(240);const e=F.aureola.fx.live();G.keys.KeyF=false;dispatchEvent(new KeyboardEvent('keyup',{code:'KeyF'}));K.step(30);return {a,m,e,dhp:hp-G.S.hp}},D);
  ok('trafienie w tarczę: fala na membranie, potem spokój',sh.a===0&&sh.m>=1&&sh.e===0&&sh.dhp===0,sh);

  // 9. ustawienia grafiki: tańszy wariant i suwak ruchu
  const q=await ev(d=>{const {gfx,R,M}=Q,o={};const t=()=>{Q.at('ZIELONA',d);K.step(10);const r=Q.walk(true,1.5,60);return {bend:r.bend,slots:Object.values(r.kinds).reduce((a,b)=>a+b,0)}};
   gfx.setPreset('high',false);o.high=t();gfx.setPreset('low',false);o.low=t();Q.fly(14,150,.6);o.flutter=M.PLANT.grF.value;gfx.setPreset('high',false);gfx.motion=0;o.still=t();Q.fly(14,150,.6);o.f0=M.PLANT.grF.value;gfx.setPreset('high',false);Q.fly(14,150,.6);o.f1=M.PLANT.grF.value;return o},D);
  ok('niska jakość: najwyżej 6 zaburzeń, bez drżenia',q.low.slots<=6&&q.high.slots>6&&q.flutter===0,q);
  ok('„Efekty ruchu” 0 łagodzi ugięcie i wyłącza drżenie',q.still.bend<q.high.bend*.6&&q.still.bend>0&&q.f0===0&&q.f1>.5,[q.still.bend,q.high.bend,q.f0,q.f1]);
  const off=await ev(d=>{const L=Q.M.LAB,k={...L};for(const x in L)L[x]=0;Q.at('ZIELONA',d);K.step(10);const w=Q.walk(true,1,60),s=Q.sweep(60);const l=Q.live();Object.assign(L,k);return {bend:w.bend,dust:w.dust,cells:s.cells,l}},D);
  ok('wyzerowana siła grup wyłącza reakcje',off.bend===0&&off.dust===0&&off.cells===0,off);

  // 10. brak wycieków i brak wpływu na losowanie gry, koszt CPU
  // gra dokłada w tym czasie własne obiekty (statki, wiązki), więc liczony jest przyrost sceny wyłącznie wewnątrz kroku reakcji
  const lk=await ev(d=>{const R=Q.R,u=R.update,o={klatki:0,obiekty:0,pule:[]};const cnt=()=>{let n=0;G.scene.traverse(()=>n++);return n};
   R.update=dt=>{const a=o.klatki%7?0:cnt();u(dt);if(a)o.obiekty+=Math.abs(cnt()-a);o.klatki++};
   try{for(let i=0;i<6;i++){Q.at('ZIELONA',d);Q.walk(true,1,60);Q.sweep(60);Q.fall(70,190);K.step(200);o.pule.push([R.slots.length,R.rips.length,R.active,R.ripples])}}finally{R.update=u}return o},D);
  ok('sześć cykli reakcji: zero nowych obiektów sceny, pule stałe i puste',lk.klatki>1500&&lk.obiekty===0&&lk.pule.every(x=>x.join()==='12,8,0,0'),lk);
  const rn=await ev(d=>{Q.at('ZIELONA',d);G.keys.KeyW=G.keys.ShiftLeft=true;K.step(20);const f=Math.random;let n=0;Math.random=()=>{n++;return f()};for(let i=0;i<60;i++)Q.R.update(1/60);Math.random=f;K.clearKeys();return n},D);ok('reakcje nie zużywają Math.random',rn===0,rn);
  // sr bez 1% najdłuższych: odśmiecanie pamięci całej gry potrafi wypaść w tym oknie
  const cpu=await ev(d=>{const R=Q.R,u=R.update;const play=f=>{const L=[];R.update=dt=>{const a=performance.now();u(dt);L.push(performance.now()-a)};try{f()}finally{R.update=u}L.sort((a,b)=>a-b);const n=L.length,m=Math.floor(n*.99),av=k=>+(L.slice(0,k).reduce((a,b)=>a+b,0)/k).toFixed(4);return {sr:av(m),zPauzami:av(n),max:+L[n-1].toFixed(2),n}};const t=(prep,N)=>{prep();const a=performance.now();for(let i=0;i<N;i++)Q.R.update(1/600);return +((performance.now()-a)/N).toFixed(4)},o={};
   o.postoj=t(()=>{Q.at('ZIELONA',d);K.step(60)},3000);o.sprint=t(()=>{Q.at('ZIELONA',d);K.step(10);Q.walk(true,1.2,60)},3000);o.pelne=t(()=>{Q.at('ZIELONA',d);K.step(10);Q.sweep(60);Q.fall(70,190);for(const s of Q.R.slots){s.on=true;s.life=1e3;s.t=0;s.s=.5;s.r=6}},3000);const g={};g.bieg=play(()=>{Q.at('ZIELONA',d);Q.walk(true,4,60)});g.ciecia=play(()=>{Q.at('ZIELONA',d);for(let i=0;i<6;i++){Q.sweep(60);K.step(10)}});g.lot=play(()=>{Q.at('ZIELONA',d);Q.fly(14,150,3)});return {o,g}},D);
  ok('CPU: średnio poniżej 0,15 ms na klatkę w grze i przy pełnej puli',Math.max(...Object.values(cpu.o),...Object.values(cpu.g).map(x=>x.sr))<.15,cpu);
  ok('bez błędów strony i shaderów',errors.length===0,errors.slice(0,3));
 }catch(e){ok('przebieg testu',false,String(e.stack||e).slice(0,600))}finally{await s.close()}
 const bad=out.filter(x=>!x).length;console.log(`WYNIK ${out.length-bad}/${out.length} ${bad?'FAIL':'PASS'}`);process.exit(bad?1:0)
})();
