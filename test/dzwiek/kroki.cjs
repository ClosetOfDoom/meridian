'use strict';
/* Kroki (motion/step-audio.js): dźwięk w chwili rzeczywistego kontaktu podeszwy (pomiar niezależny: wierzchołki buta nad narysowanym gruntem,
   motion/sole.js), lewa i prawa stopa osobno, materiał pod stopą, brak powtórzeń, limit głosów, tłumienie z odległością, suwaki, brak wycieku.
   node test/dzwiek/kroki.cjs http://127.0.0.1:4173/   (część czasu rzeczywistego trwa ok. 75 s) */
const {open}=require('../kinetic/lib.cjs');
const out=[],ok=(n,c,x)=>{out.push(!!c);console.log((c?'PASS ':'FAIL ')+n+(x!==undefined?'  '+JSON.stringify(x):''))};
(async()=>{const s=await open(process.argv[2]),{p}=s,ev=(f,a)=>p.evaluate(f,a);
 try{
 await p.mouse.click(5,5);await p.waitForFunction(()=>G.AU.ctx?.state==='running');await ev(()=>{__M.update(1/60)});
 await p.waitForFunction(()=>G.AU.body.ready===G.AU.body.total);ok('wszystkie próbki policzone w Workerze',true,await ev(()=>G.AU.body.ready));
 // ——— 1. chwila kontaktu ———
 const T=await ev(async()=>{const m=await import('./motion/sole.js'),P=m.soleProbe(G,F),B=G.AU.body,o={};
  // kierunek bez pni, kłód i głazów: otarcie o przeszkodę zatrzymuje bohatera w pół kroku i nie mówi nic o dźwięku
  const wolna=()=>{const b=F.landed,{THREE:T}=G,p=G.H.pos.clone(),n=p.clone().sub(b.ctr).normalize(),e=F.hd.clone().projectOnPlane(n).normalize();let naj=-1,h0=e;
   for(let i=0;i<48;i++){const h=e.clone().applyAxisAngle(n,(i&1?1:-1)*Math.ceil(i/2)*Math.PI/24);let m=260;for(let j=0;j<(b.col?.length||0);j+=5){const q=new T.Vector3(b.col[j],b.col[j+1],b.col[j+2]).sub(p).projectOnPlane(n),a=q.dot(h);if(a>0&&q.addScaledVector(h,-a).length()<b.col[j+3]+3)m=Math.min(m,a)}if(m>naj+1){naj=m;h0=h}}
   F.hd.copy(h0);return Math.round(naj)};
  const run=async(planet,keys,hz,sec,turn=0,start=[0,1,.3])=>{K.land(planet,start,[1,0,0]);if(planet==='ZIELONA')o.droga=wolna();P.reset?.();for(const k of keys)G.keys[k]=true;K.step(hz,hz);const vb=F.stepInfo.v;
   const low=[[],[]],slip=[[],[]],e=[[],[]];for(let i=0;i<sec*hz;i++){if(i%60===0)await new Promise(r=>setTimeout(r));if(turn)G.S.fdx=turn*60/hz;B.trace=[];__M.update(1/hz);const q=P.measure(1/hz);low[0].push(q.L.low);low[1].push(q.R.low);slip[0].push(q.L.slip);slip[1].push(q.R.slip);for(const x of B.trace)if(x.foot)e[x.foot==='R'?1:0].push(i)}
   K.clearKeys();B.trace=null;const r={n:0,late:[],brak:0,nadmiar:0};
   // kontakt = pierwsza klatka, od której podeszwa zostaje najwyżej .03 j. (0,65 cm) nad gruntem przez co najmniej 50 ms, po uniesieniu ponad .08 j.,
   // o ile w czasie tego styku zatrzymuje się na gruncie: poślizg podeszwy spada poniżej 5% prędkości bohatera (palce muskające grunt w zamachu jadą dalej, to nie krok)
   for(const f of [0,1]){const L=low[f],c=[];let up=false;for(let i=0;i<L.length;i++){if(L[i]>.08)up=true;if(up&&L[i]<=.03&&L.slice(i,i+Math.ceil(.05*hz)).every(x=>x<=.03)&&i+.05*hz<L.length){let j=i;while(j<L.length&&L[j]<=.03)j++;if(Math.min(...slip[f].slice(i,j))<.05*vb)c.push(i);up=false}}
    r.n+=c.length;const used=new Set();for(const i of c){let b=-1;for(const j of e[f])if(!used.has(j)&&Math.abs(j-i)<=.12*hz&&(b<0||Math.abs(j-i)<Math.abs(b-i)))b=j;if(b<0)r.brak++;else{used.add(b);r.late.push((b-i)/hz*60)}}
    r.nadmiar+=e[f].filter(j=>!used.has(j)&&j>.12*hz&&j<L.length-.12*hz).length}
   r.max=Math.max(...r.late.map(Math.abs));r.sr=+(r.late.reduce((a,x)=>a+x,0)/r.late.length).toFixed(2);r.late=r.late.length;return r};
  o['chód 60 Hz']=await run('PIASKOWA',['KeyW','ControlLeft'],60,6);o['bieg 60 Hz']=await run('PIASKOWA',['KeyW'],60,6);o['sprint 60 Hz']=await run('PIASKOWA',['KeyW','ShiftLeft'],60,6);
  o['bieg 120 Hz']=await run('PIASKOWA',['KeyW'],120,5);o['sprint 120 Hz']=await run('PIASKOWA',['KeyW','ShiftLeft'],120,5);
  o['bieg w bok 60 Hz']=await run('PIASKOWA',['KeyD'],60,5);o['bieg tyłem 60 Hz']=await run('PIASKOWA',['KeyS'],60,5);o['bieg po łuku 60 Hz']=await run('PIASKOWA',['KeyW'],60,5,6);
  o['bieg LODOWA 60 Hz']=await run('LODOWA',['KeyW'],60,5);o['bieg ZIELONA 60 Hz']=await run('ZIELONA',['KeyW'],60,5,0,[-.83,.54,-.15]);return o});
 ok('ZIELONA: wolna droga na cały bieg (ok. 226 j.)',T.droga>=230,T.droga);delete T.droga;
 for(const k in T){const r=T[k];ok(`${k}: dźwięk najwyżej 1 klatkę (1/60 s) od kontaktu, żadnego kroku nie brakuje i żaden nie jest zbędny`,r.n>=6&&r.late===r.n&&r.max<=1.001&&!r.brak&&!r.nadmiar,r)}
 const L=await ev(()=>{const B=G.AU.body;K.land('PIASKOWA',[0,1,.3],[1,0,0]);K.step(90);B.trace=[];K.step(180);const stoi=B.trace.filter(e=>e.foot).length;B.trace=[];G.keys.KeyW=true;K.step(240);K.clearKeys();const f=B.trace.filter(e=>e.foot).map(e=>e.foot).join('');B.trace=null;return {stoi,f}});
 ok('bohater stoi: cisza; w biegu lewa i prawa na przemian',L.stoi===0&&L.f.length>=10&&!/LL|RR/.test(L.f),L);
 // ——— 2. materiał pod stopą ———
 const M=await ev(async()=>{const B=G.AU.body,o={},{THREE:T}=G,V=(...a)=>new T.Vector3(...a),{clearing}=await import('./motion/verdure.js');
  const count=()=>{const c={};for(const e of B.trace)if(e.foot)c[e.mat]=(c[e.mat]||0)+1;B.trace=null;return c};
  const walk=async(n=70)=>{await new Promise(r=>setTimeout(r));B.trace=[];G.keys.KeyW=G.keys.ControlLeft=true;K.step(n);K.clearKeys();return count()};
  const find=(b,f)=>{const d=V();for(let i=0;i<60000;i++){d.set(Math.sin(i*1.7)*Math.cos(i*.31),Math.cos(i*1.3),Math.sin(i*.77)).normalize();if(f(d))return d.toArray()}throw Error('brak miejsca '+b.n)};
  const flat=(b,d)=>{const h=F.tH(b,d,true);for(let k=0;k<8;k++){const e=d.clone().add(V(Math.cos(k)*.004,Math.sin(k*2)*.004,Math.sin(k)*.004)).normalize();if(Math.abs(F.tH(b,e,true)-h)*b.R>e.distanceTo(d)*b.R*.15)return false}return true};
  K.land('PIASKOWA',[0,1,.3],[1,0,0]);o.piaskowa=await walk();K.land('LODOWA',[0,1,.3],[1,0,0]);o.lodowa=await walk();
  const I=K.planet('LODOWA'),ai=d=>(F.tH(I,d,true)-I.sea)*I.R;K.land('LODOWA',find(I,d=>ai(d)>2&&ai(d)<4&&[0,1,2,3,4,5,6,7].every(k=>{const h=ai(d.clone().add(V(Math.cos(k)*.0012,Math.sin(k*2)*.0012,Math.sin(k)*.0012)).normalize());return h>.8&&h<4.8})),null,true);o.brzeg=await walk(40);
  const Z=K.planet('ZIELONA'),alt=d=>(F.tH(Z,d,true)-Z.sea)*Z.R;
  K.land('ZIELONA',find(Z,d=>alt(d)>40&&flat(Z,d)&&clearing(Z,d)>.98));o.polana=await walk();
  K.land('ZIELONA',find(Z,d=>alt(d)>40&&flat(Z,d)&&clearing(Z,d)<.02));o.las=await walk();
  K.land('ZIELONA',find(Z,d=>alt(d)>3&&alt(d)<6&&flat(Z,d)),null,true);o.plaza=await walk(40);
  K.land('ZIELONA',find(Z,d=>alt(d)<-1&&alt(d)>-2.2&&flat(Z,d)),null,true);o.plycizna=await walk(50);o.plywa=F.swim;
  return o});
 const only=(c,m)=>c[m]>0&&Object.keys(c).length===1,most=(c,m)=>c[m]>=.7*Object.values(c).reduce((a,x)=>a+x,0);
 ok('PIASKOWA: piasek',only(M.piaskowa,'sand'),M.piaskowa);ok('LODOWA, równina: śnieg',only(M.lodowa,'snow'),M.lodowa);ok('LODOWA, brzeg zamarzniętej wody: lód',only(M.brzeg,'ice'),M.brzeg);ok('ZIELONA, środek polany: roślinność',only(M.polana,'foliage'),M.polana);
 ok('ZIELONA, gęsty las: gleba (roślinność tam, gdzie stopa trafia w kępę)',M.las.soil>0&&!Object.keys(M.las).some(k=>!/soil|foliage/.test(k)),M.las);
 ok('ZIELONA, 3-6 j. nad morzem: piasek',most(M.plaza,'sand'),M.plaza);ok('płycizna: woda, bez pływania',most(M.plycizna,'water')&&!M.plywa,M.plycizna);
 // osada: na kostce kamień, obok nie
 const N=await ev(async()=>{const {THREE:T}=G,B=G.AU.body,V=(...a)=>new T.Vector3(...a);F.life.travel(F.life.worlds.findIndex(w=>w.n==='NEMEA'),0);for(let i=0;i<900&&!(F.landed?.n==='NEMEA'&&F.life.zone?.groups?.paver?.count>4);i++){K.step(1);if(i%60===0)await new Promise(r=>setTimeout(r))}
  const z=F.life.zone,b=K.planet('NEMEA'),P=z.groups.paver,m=new T.Matrix4(),q=V(),o={kostek:P.count,na:0,razem:0,poza:{}};z.root.updateMatrixWorld(true);
  for(let i=0;i<P.count;i+=3){P.getMatrixAt(i,m);q.setFromMatrixPosition(m).applyMatrix4(z.root.matrixWorld);o.razem++;if(B.material(b,q)==='stone')o.na++}
  for(const [x,y] of [[60,60],[-60,70],[80,-40]]){q.set(x,0,y).applyMatrix4(z.root.matrixWorld);const k=B.material(b,q);o.poza[k]=(o.poza[k]||0)+1}return o});
 ok('posadzka osady: środek każdej kostki to kamień',N.razem>=3&&N.na===N.razem,N);ok('poza kostką NEMEA to gleba lub roślinność',Object.keys(N.poza).every(k=>/soil|foliage/.test(k)),N.poza);
 // sanktuaria: podłoga o podanym id, krok prawdziwego chodu
 const Q=await ev(async()=>{const {H,S,THREE:T}=G,B=G.AU.body,o={},want=[['orion','dais'],['leo','top'],['leo','arena'],['leo','blade'],['ursa','deck'],['polaris','top'],['cygnus','isle'],['cygnus','landing'],['rider','hoof1'],['rider','oats'],['cassio','sea'],['lyra','plaza'],['crux','plaza']];
  for(const [id,fl] of want){const be=F.beings.find(b=>b.sanct?.id===id)||F.beings.find(b=>b.sanct&&b.sanct.D.id===id);if(!be){o[id+':'+fl]='brak';continue}const s=be.sanct,W=s.W,f=s.P.floors.find(f=>f.id===fl);
   await new Promise(r=>setTimeout(r));// wolny punkt tej podłogi: najwyższa podłoga i z dala od brył
   let pt=null;const cx=f.x??(f.a[0]+f.b[0])/2,cz=f.z??(f.a[1]+f.b[1])/2,r0=f.r||(f.R?Math.min(...f.R)*.9:20);for(let i=300;i<4000&&!pt;i++){const a=i*2.4,r=r0*Math.sqrt(i/4000),x=cx+Math.cos(a)*r,z=cz+Math.sin(a)*r,y=s.P.level(f,x,z,true);if(y===undefined||s.P.floor(x,z,true)>y+.01)continue;if(s.P.solids.some(q=>q.y1>y+.5&&q.y0<y+9&&s.P.side(q,x,z,{x:0,z:0})<7))continue;pt=[x,y,z]}
   if(!pt){o[id+':'+fl]='bez miejsca';continue}
   K.clearKeys();const w=s.world(new T.Vector3(...pt));H.inv=1e6;F.dock=null;S.hover=false;F.depart=null;F.landed=W;F.gy=undefined;F.lb=1;F.ja=F.jv=0;F.swim=0;H.gv.setScalar(0);H.spd=0;H.boost=0;H.pos.copy(w).addScaledVector(s.up,1.1);F.hd=new T.Vector3(1,0,0).applyQuaternion(s.Q).projectOnPlane(s.up).normalize();K.step(20);
   B.trace=[];G.keys.KeyW=G.keys.ControlLeft=true;K.step(26);K.clearKeys();K.step(14);const c={};for(const e of B.trace)if(e.foot)c[e.mat]=(c[e.mat]||0)+1;B.trace=null;o[id+':'+fl]=c;F.landed=null}return o});
 const WANT={'orion:dais':'stone','leo:top':'stone','leo:arena':'sand','leo:blade':'metal','ursa:deck':'wood','polaris:top':'ice','cygnus:isle':'foliage','cygnus:landing':'sand','rider:hoof1':'metal','rider:oats':'foliage','cassio:sea':'water','lyra:plaza':'wood','crux:plaza':'stone'};
 for(const k in WANT)ok(`sanktuarium ${k}: ${WANT[k]}`,typeof Q[k]==='object'&&only(Q[k],WANT[k]),Q[k]);
 // ——— 3. brak powtórzeń, zakres zmian ———
 const R=await ev(async()=>{const B=G.AU.body;K.land('PIASKOWA',[0,1,.3],[1,0,0]);B.trace=[];G.keys.KeyW=true;for(let i=0;i<45;i++){K.step(60);await new Promise(r=>setTimeout(r))}K.clearKeys();const e=B.trace.filter(x=>x.foot);B.trace=null;let same=0,rate=0,cut=0,vol=0;
   for(let i=1;i<e.length;i++){if(e[i].v===e[i-1].v)same++;if(Math.abs(e[i].rate-e[i-1].rate)<.004)rate++;if(e[i].cut===e[i-1].cut)cut++;if(e[i].vol===e[i-1].vol)vol++}
   const rg=k=>{const a=e.slice(4).map(x=>x[k]);return +(Math.max(...a)/Math.min(...a)).toFixed(3)};return {n:e.length,same,rate,cut,vol,zakres:{rate:rg('rate'),cut:rg('cut'),vol:rg('vol')}}});
 ok('kolejne kroki: zawsze inna próbka i inna wysokość',R.n>100&&!R.same&&!R.rate&&R.vol<=1,R);
 ok('zmienność pod kontrolą: wysokość do ±6%, głośność do ±2,5 dB',R.zakres.rate>1.04&&R.zakres.rate<1.13&&R.zakres.vol<1.78,R.zakres);
 // ——— 4. limit głosów, tłumienie, suwaki (czas rzeczywisty, poziom z AnalyserNode) ———
 const D=await ev(async()=>{const {AU,THREE:T,camera:c}=G,B=AU.body,an=AU.ctx.createAnalyser();an.fftSize=2048;AU.m.connect(an);const buf=new Float32Array(2048),wait=t=>new Promise(r=>setTimeout(r,t)),o={};
  const peak=async ms=>{let m=0;const t0=performance.now();while(performance.now()-t0<ms){an.getFloatTimeDomainData(buf);for(const v of buf)m=Math.max(m,Math.abs(v));await wait(8)}return +m.toFixed(5)};
  for(const k of ['engG','shG','wind','padG'])AU[k]?.disconnect();F.life.sound?.stop?.();AU.room.st.wild=false;K.land('PIASKOWA',[0,1,.3],[1,0,0]);const c0=AU.ctx.currentTime;for(let i=0;i<90;i++){__M.update(1/60);await wait(16)}F.life.sound?.stop?.();/* podkład planety rusza po lądowaniu */await wait(900);o.zegar=+(AU.ctx.currentTime-c0).toFixed(2);window.__PAUSE=true;o.tlo=await peak(400);
  const d0=B.stats.dropped;for(let i=0;i<60;i++)B.play('step','step:stone',.5);o.naraz=B.live.step;o.odrzucone=B.stats.dropped-d0;await wait(900);o.potem=B.live.step;
  const f=new T.Vector3(0,0,-1).applyQuaternion(c.quaternion),at=k=>c.position.clone().addScaledVector(f,k),go=async L=>{let m=0;for(let i=0;i<4;i++){B.play('step','step:stone',.7,{p:at(L),ref:120});m=Math.max(m,await peak(330))}return m};
  o.d20=await go(20);o.d120=await go(120);o.d400=await go(400);await wait(1200);/* pogłos po ostatnim kroku z 400 j. (odbicia do 0,75 s) */o.d6000=await go(6000);
  const rt=new T.Vector3(1,0,0).applyQuaternion(c.quaternion);B.trace=[];B.play('step','step:stone',.1,{p:c.position.clone().addScaledVector(rt,100),ref:120});B.play('step','step:stone',.1,{p:c.position.clone().addScaledVector(rt,-100),ref:120});o.pan=B.trace.map(e=>e.pan);B.trace=null;await wait(400);
  F.vol.s=.4;AU.refresh();await wait(300);o.pol=await go(20);F.vol.s=0;AU.refresh();await wait(300);o.zero=await go(20);F.vol.s=.8;AU.refresh();await wait(300);AU.toggle();await wait(400);const p0=B.stats.played;o.f8=await go(20);o.f8grane=B.stats.played-p0;AU.toggle();await wait(400);o.wraca=await go(20);window.__PAUSE=false;AU.room.st.wild=true;return o});
 ok('60 kroków w jednej chwili: gra najwyżej 6, reszta przepada, potem 0 głosów',D.naraz===6&&D.odrzucone===54&&D.potem===0,D);
 ok('tłumienie z odległością: 20 > 120 > 400 j., 6000 j. to cisza',D.d20>D.d120*1.5&&D.d120>D.d400*2.5&&D.d400>D.tlo*2&&D.d6000<=D.tlo*1.5+1e-4,D);
 ok('panorama: po prawej w prawo, po lewej w lewo',D.pan[0]>.5&&D.pan[1]<-.5,D.pan);
 ok('suwak „Efekty": 40% ciszej niż 80%, 0 to cisza',D.pol<D.d20*.75&&D.pol>D.d20*.1&&D.zero<=1e-4,D);ok('F8: cisza i żaden głos nie startuje, drugie F8 przywraca',D.f8<=1e-4&&D.f8grane===0&&D.wraca>D.d20*.5,D);
 // ——— 5. 60 s biegu w czasie rzeczywistym: węzły wracają do stanu sprzed biegu ———
 const Lk=await ev(async()=>{const {AU}=G,B=AU.body,live=new Set(),AN=AudioNode.prototype,c0=AN.connect,d0=AN.disconnect,wait=t=>new Promise(r=>setTimeout(r,t));
  AN.connect=function(...a){live.add(this);return c0.apply(this,a)};AN.disconnect=function(...a){live.delete(this);return d0.apply(this,a)};
  const spokoj=async()=>{K.clearKeys();for(let i=0;i<180;i++){__M.update(1/60);await wait(16)}};
  // stan spoczynku = najmniej węzłów w ciągu 6 s: osada co chwilę gra pojedynczą nutę (soundscape.js), która sama gaśnie; wyciek podniósłby też minimum
  const spoczynek=async()=>{await spokoj();let m=live.size,v=AU.voices.live;for(let i=0;i<360;i++){__M.update(1/60);await wait(16);m=Math.min(m,live.size);v=Math.min(v,AU.voices.live)}return [m,v]};
  // stałe węzły gry (szum osady, pełna pula torów) zliczone w spoczynku po rozbiegu
  for(const [g,n] of [['step','step:sand'],['hit','hit:metal'],['misc','thud'],['clink','clink']])for(let i=0;i<9;i++)B.play(g,n,.02);
  K.land('PIASKOWA',[0,1,.3],[1,0,0]);G.keys.KeyW=true;for(let i=0;i<120;i++){__M.update(1/60);await wait(16)}const [baza,v0]=await spoczynek();
  const p0=B.stats.played,s0=B.steps;let mx=0,t0=performance.now(),last=t0;const probki=[];
  while(performance.now()-t0<60000){const n=performance.now(),dt=Math.min(.05,(n-last)/1000);last=n;const k=Math.floor((n-t0)/1000);G.keys.KeyW=k%8<6;G.keys.ShiftLeft=k%16>8;G.keys.Space=(n-t0)%5000>4950;
   if(dt>0)__M.update(dt);mx=Math.max(mx,live.size);if(probki.length<k/10)probki.push(live.size);await wait(Math.max(0,16-(performance.now()-n)))}
  const [zostalo,v1]=await spoczynek();
  AN.connect=c0;AN.disconnect=d0;return {grane:B.stats.played-p0,kroki:B.steps-s0,max:mx,probki,baza,zostalo,glosy:{...B.live},przed:v0,po:v1,wolania:AU.room.st.calls}});
 ok('60 s biegu, skoków i sprintu: liczba podłączonych węzłów wraca do stanu spoczynku, 0 głosów',Lk.kroki>60&&Lk.grane>150&&Lk.zostalo<=Lk.baza&&Object.values(Lk.glosy).every(x=>!x)&&Lk.po<=Lk.przed&&Lk.max<130,Lk);
 ok('0 błędów strony',!s.errors.length,s.errors.slice(0,3));
 }finally{await s.close()}
 const bad=out.filter(x=>!x).length;console.log(bad?'FAILED '+bad:'ALL PASS '+out.length);process.exit(bad?1:0)})().catch(e=>{console.error(e);process.exit(1)});
