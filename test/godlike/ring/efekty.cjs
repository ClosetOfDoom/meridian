'use strict';
/* RING: fala uderzeniowa impulsu (F+LPM), zanikanie statków zasłaniających rozmowę, przyciski dotykowe RZUT i KOPUŁA.
   node test/godlike/ring/efekty.cjs http://127.0.0.1:4173/ */
const {open}=require('../../chronicle/gracz.cjs');
(async()=>{
 const {p,errors,close}=await open(process.argv[2],{w:844,h:390});let bad=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)bad++};
 const W=await p.evaluate(()=>{const {H,S,THREE:T}=G,V=(...a)=>new T.Vector3(...a),A=F.aureola,o={};
  const setup=hz=>{B.hz=hz;B.up('KeyF');B.btn(0,false);F.landed=null;F.hover.reset();A.reset();F.style.reset();F.W.wpn=0;const b=F.planets[0];H.pos.copy(b.ctr).add(V(b.R*.4,b.R*1.9,b.R*1.4));H.q.identity();H.gv.set(0,0,0);H.spd=0;S.hover=true;B.step(hz);B.down('KeyF');B.step(hz)};
  const fire=store=>{A.st.store=store;A.st.energy=100;S.lmbDown=true;B.step(1);S.lmbDown=false};
  const run=(store,hz)=>{setup(hz);fire(store);const r={on:0,rad:0,t:0,mono:true,dir:0,reach:A.st.lastPulse.reach,amp:0};let lr=0,mw=null;const f=G.fwd.clone();for(let i=0;i<2*hz;i++){const L=A.fx.waves.filter(w=>w.on);r.on=Math.max(r.on,L.length);mw??=L.sort((a,b)=>b.r1-a.r1)[0];if(!L.length)break;const w=mw;r.t+=1/hz;if(w.m.visible){const s=w.m.scale.x;if(s<lr)r.mono=false;lr=s;r.rad=Math.max(r.rad,s);r.amp=w.amp;r.dir=V(0,0,1).applyQuaternion(w.m.quaternion).dot(f)}B.step(1)}r.end=A.fx.waves.filter(w=>w.on||w.m.visible).length;B.up('KeyF');return r};
  o.s0=run(0,60);o.s50=run(50,60);o.s100=run(100,60);o.hz=[30,120].map(h=>run(100,h));
  // pula: 25 impulsów nie dokłada obiektów, geometrii ani materiałów
  setup(60);fire(100);const cnt=()=>{let n=0;G.scene.traverse(x=>{if(x.name==='AureolaWave')n++});return n},n0=cnt(),g0=new Set(A.fx.waves.map(w=>w.m.geometry.uuid)).size;for(let i=0;i<25;i++){B.step(36);fire(100)}o.pool=[n0,cnt(),g0];
  A.reset();o.off=A.fx.waves.filter(w=>w.m.visible).length;B.up('KeyF');B.step(30);return o});
 ok(W.s0.on===1&&W.s100.on===2&&W.s0.end===0&&W.s100.end===0,'impuls puszcza falę, przy dużym magazynie dwie, po czasie gasną '+JSON.stringify([W.s0.on,W.s50.on,W.s100.on]));
 ok(W.s0.rad<W.s50.rad&&W.s50.rad<W.s100.rad&&W.s0.amp<W.s50.amp&&W.s50.amp<W.s100.amp&&W.s0.t<W.s100.t,`fala rośnie z energią: promień ${[W.s0,W.s50,W.s100].map(x=>x.rad.toFixed(0))}, siła ${[W.s0,W.s50,W.s100].map(x=>x.amp.toFixed(2))}`);
 ok([W.s0,W.s50,W.s100].every(x=>Math.abs(x.rad/x.reach-1)<.05&&x.mono&&x.dir>.99),`zasięg fali = zasięg rażenia (${[W.s0,W.s50,W.s100].map(x=>x.reach.toFixed(0))}), biegnie do przodu bez cofania`);
 ok(W.hz.every(x=>Math.abs(x.t-W.s100.t)<.08),'czas fali zgodny w 30/60/120 Hz '+[W.hz[0].t,W.s100.t,W.hz[1].t].map(x=>x.toFixed(2)));
 ok(W.pool[0]===4&&W.pool[1]===4&&W.pool[2]===1&&W.off===0,'pula: po 25 impulsach nadal 4 siatki i 1 geometria '+JSON.stringify(W.pool));
 // statki omijają sanktuaria (godlike/orion/kolizje); tu sprawdzamy samo zanikanie, więc na czas przelotu wypychanie z obrysu jest wyłączone
 const S1=await p.evaluate(()=>{const {H,S,THREE:T}=G,V=(...a)=>new T.Vector3(...a),o={},be=F.beings.find(b=>b.d.id==='leo');const ex=F.sanct.expel;F.sanct.expel=()=>false;B.hz=60;
  const pos=be.g.position.clone().add(V(40,be.d.h*.35,be.d.h*1.25).applyQuaternion(be.g.quaternion));F.landed=null;F.hover.reset();H.pos.copy(pos);H.gv.set(0,0,0);H.spd=0;S.hover=true;H.q.setFromUnitVectors(V(0,0,1),be.g.position.clone().sub(pos).normalize());F.nearB=null;B.step(3);if(!F.talk)B.key('KeyT');B.step(200);
  const m=F.mkShip(60),e=F.fleet.register(m,500,{type:'freighter',hpExplicit:true,rad:60,root:true,home:false,respawn:1e12}),mats=()=>{const l=[];m.traverse(x=>{if(x.isMesh)l.push(x.material)});return l},orig=mats(),op=()=>{let k=0;m.traverse(x=>{if(x.isMesh&&x.layers.mask)k=Math.max(k,x.material.opacity)});return k};
  const cam=G.camera.position,c=F.stage.face.clone(),ax=c.clone().sub(cam).normalize(),side=V().crossVectors(ax,G.up).normalize(),mid=cam.clone().addScaledVector(ax,c.distanceTo(cam)*.6),at=x=>mid.clone().addScaledVector(side,x);
  o.talk=!!F.talk;m.position.copy(at(900));B.step(20);o.far=[op(),mats().every((x,i)=>x===orig[i])];
  // przelot 420 j./s w poprzek kadru: ile jest widoczny, gdy naprawdę zasłania
  o.pass=0;const h0=H.pos.clone();let err=0;for(let x=900;x>-900;x-=7){const w=at(x);m.position.copy(w);B.step(1);err=Math.max(err,m.position.distanceTo(w));if(Math.abs(x)<60+be.d.h*.2)o.pass=Math.max(o.pass,op())}o.err=err;o.vis=m.visible;o.hero=H.pos.distanceTo(h0);B.step(90);o.back=[op(),mats().every((x,i)=>x===orig[i]),F.stage.veil.live.has(e)];
  m.position.copy(at(0));B.step(40);o.mid=op();o.hits=F.targetsNear().includes(e);for(let i=0;i<5&&F.talk;i++)B.key('Escape');B.step(90);o.end=[op(),mats().every((x,i)=>x===orig[i])];m.position.addScaledVector(side,9000);e.dead=1e9;m.visible=false;B.step(5);F.sanct.expel=ex;return o});
 ok(S1.talk&&S1.far[0]===1&&S1.far[1],'statek z boku kadru zostaje bez zmian');ok(S1.pass<.12,`statek przelatujący 420 j./s przed rozmówcą jest niewidoczny, gdy zasłania (krycie ≤ ${S1.pass.toFixed(3)})`);
 ok(S1.err<1&&S1.vis&&S1.hero<.5&&S1.hits,'zanikanie nie zmienia ruchu, widoczności w grze ani pozycji bohatera '+JSON.stringify([S1.err,S1.vis,S1.hero,S1.hits]));
 ok(S1.back[0]===1&&S1.back[1]&&!S1.back[2]&&S1.mid<.05&&S1.end[0]===1&&S1.end[1],'po przelocie i po rozmowie wracają oryginalne materiały '+JSON.stringify([S1.back,S1.mid,S1.end]));
 // dotyk: prawdziwy touch.js, zdarzenia wskaźnika na przyciskach
 await p.evaluate(()=>import('./touch.js'));
 const D=await p.evaluate(async()=>{const {H,S,THREE:T}=G,A=F.aureola,o={},b0=[...document.querySelectorAll('#tc .b')],by=t=>b0.find(x=>x.textContent===t),sh=by('TARCZA'),rz=by('RZUT'),ko=by('KOPUŁA');document.body.classList.add('playing');document.getElementById('tc').classList.remove('off');
  const ev=(el,type,id,x,y)=>{const r=el.getBoundingClientRect();el.dispatchEvent(new PointerEvent(type,{pointerId:id,bubbles:true,cancelable:true,clientX:x??r.left+r.width/2,clientY:y??r.top+r.height/2}))},vis=e=>getComputedStyle(e).display!=='none',wait=ms=>new Promise(r=>setTimeout(r,ms));
  const setup=()=>{F.landed=null;F.hover.reset();A.reset();const b=F.planets[0];H.pos.copy(b.ctr).add(new T.Vector3(b.R*.4,b.R*1.9,b.R*1.4));H.gv.set(0,0,0);H.spd=0;S.hover=true;B.step(60)};
  setup();o.before=[vis(rz),vis(ko)];ev(sh,'pointerdown',1);B.step(60);o.held=[vis(rz),vis(ko),A.state];
  const all=[...document.querySelectorAll('#tc .b')].filter(vis).map(e=>[e.textContent,e.getBoundingClientRect()]);o.over=[];for(let i=0;i<all.length;i++){const [n,a]=all[i];if(a.left<0||a.top<0||a.right>innerWidth||a.bottom>innerHeight)o.over.push(n+' poza ekranem');for(let j=i+1;j<all.length;j++){const [k,c]=all[j],d=Math.hypot((a.left+a.right-c.left-c.right)/2,(a.top+a.bottom-c.top-c.bottom)/2);if(d<(a.width+c.width)/2)o.over.push(n+'/'+k)}}o.size=[rz,ko].map(e=>e.getBoundingClientRect().width);
  ev(rz,'pointerdown',2);B.step(2);o.blade=A.state;ev(rz,'pointerup',2);B.step(150);o.back=A.state;
  ev(ko,'pointerdown',3);await wait(90);B.step(40);o.dome=A.state;ev(ko,'pointerup',3);ev(ko,'pointerdown',3);await wait(90);ev(ko,'pointerup',3);B.step(60);o.dome2=A.state;
  // zsunięcie kciuka z TARCZY na RZUT
  A.st.cd=0;A.st.energy=100;const r=rz.getBoundingClientRect();ev(sh,'pointermove',1,r.left+r.width/2,r.top+r.height/2);B.step(2);o.slide=A.state;ev(sh,'pointermove',1);B.step(150);
  ev(sh,'pointerup',1);B.step(90);o.after=[vis(rz),vis(ko),A.state,S.aim];return o});
 ok(!D.before[0]&&!D.before[1]&&D.held[0]&&D.held[1]&&/SHIELD/.test(D.held[2])&&!D.after[0]&&!D.after[1]&&D.after[2]==='HOVER'&&!D.after[3],'dotyk: RZUT i KOPUŁA widać tylko przy trzymanej TARCZY '+JSON.stringify([D.before,D.held,D.after]));
 ok(!D.over.length&&D.size.every(x=>x>=44),'dotyk 844×390: przyciski na ekranie, bez nakładania, co najmniej 44 px '+JSON.stringify([D.over,D.size]));
 ok(D.blade==='ORBITAL_BLADE'&&D.back==='SHIELD'&&D.dome==='SOLAR_DOME'&&D.dome2==='SHIELD'&&D.slide==='ORBITAL_BLADE','dotyk: rzut, kopuła włącz/wyłącz, zsunięcie kciuka '+JSON.stringify([D.blade,D.back,D.dome,D.dome2,D.slide]));
 ok(!errors.length,'bez błędów strony '+errors.slice(0,2));await close();console.log(bad?'FAIL efekty: '+bad:'PASS efekty');process.exit(bad?1:0)
})().catch(e=>{console.error('FAIL',e);process.exit(1)});
