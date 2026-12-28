'use strict';
/* Akustyka miejsca (motion/acoustics.js), mierzona na wyjściu AudioContext: woda i próżnia tłumią wysokie, muzyka i interfejs omijają ten tor,
   pogłos rośnie z kątem horyzontu, wodospad słychać z jego strony i bliżej głośniej, zwierzęta odzywają się ze swojego miejsca, losowania gry bez zmian.
   node test/dzwiek/akustyka.cjs http://127.0.0.1:4173/ */
const {launch,errors,chromium}=require('../sunblade/lib.cjs');let bad=0;const ok=(n,c,x)=>{if(!c)bad++;console.log((c?'PASS ':'FAIL ')+n+'  '+JSON.stringify(x))};
(async()=>{const br=await chromium.launch({executablePath:process.env.MERIDIAN_CHROME,headless:true,args:['--no-proxy-server','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']});
try{const p=await launch(br);await p.waitForFunction(()=>F.life&&F.cast?.ready&&F.planets.length>5,null,{timeout:90000});
 await p.evaluate(async()=>{G.AU.init();await G.AU.ctx.resume();const A=G.AU,c=A.ctx;window.sen=ms=>new Promise(r=>setTimeout(r,ms));window.krok=(n=1)=>{for(let i=0;i<n;i++){G.S.hp=100;G.H.inv=1e9;meridianProbe.step(1,60)}};
  const an=c.createAnalyser();an.fftSize=4096;an.smoothingTimeConstant=0;A.m.connect(an);const f=new Float32Array(an.frequencyBinCount),hz=c.sampleRate/4096,pw=(a,b)=>{let s=0;for(let i=a/hz|0;i<b/hz;i++)s+=10**(f[i]/10);return s};
  // widmo szumu puszczonego danym torem; reszta gry ucięta na czas pomiaru
  window.widmo=async bus=>{const s=c.createBufferSource();s.buffer=A.nb;s.loop=true;const g=c.createGain();g.gain.value=.3;s.connect(g).connect(bus);s.start();await sen(500);let hi=0,lo=0;for(let i=0;i<8;i++){await sen(60);an.getFloatFrequencyData(f);hi+=pw(5000,14000);lo+=pw(100,450)}s.stop();g.disconnect();return hi/lo};
  for(const k of ['engG','shG','wind'])A[k].disconnect();window.P=n=>F.planets.find(b=>b.n===n&&!b.made);window.V=(x=0,y=0,z=0)=>new G.THREE.Vector3(x,y,z);
  window.stan=(b,d)=>{F.restorePos({layout:F.LAYOUT,pl:b.n,rel:d.clone().multiplyScalar(F.heightAt(b,d)/b.R).toArray(),landed:true,h:1});G.S.hover=false}});
 const I=await p.evaluate(async()=>{const m=await import(new URL('motion/acoustics.js',document.baseURI).href),a=m.impulse(8000,1,.05,3,3),b=m.impulse(8000,1,.05,3,3),e=x=>x.reduce((s,v)=>s+v*v,0),ogon=x=>e(x.slice(6400))/e(x.slice(400,1200));return {rowne:a[0].every((v,i)=>v===b[0][i]),energia:e(a[0]),strony:a[0].some((v,i)=>v!==a[1][i]),cisza:e(a[0].slice(0,300)),ogon:ogon(a[0])}});
 ok('odpowiedź pomieszczenia: ta sama z ziarna, energia 1, cisza przed pierwszym odbiciem, gasnący ogon',I.rowne&&I.strony&&Math.abs(I.energia-1)<1e-3&&I.cisza===0&&I.ogon<.02,I);
 // ląd
 const L=await p.evaluate(async()=>{const b=P('ZIELONA');stan(b,(b.sun?.lengthSq()>.5?b.sun:G.sunDir).clone().applyAxisAngle(V(0,1,0),.75).normalize());for(let i=0;i<60;i++){krok(6);await sen(15)}await sen(900);krok(2);const s={...G.AU.room.st},fx=await widmo(G.AU.fx),mus=await widmo(G.AU.music),ui=await widmo(G.AU.ui);return {s,f:G.AU.medium.frequency.value,fx,mus,ui}});
 ok('na lądzie ośrodek przepuszcza całe pasmo',L.f>15000&&L.s.air>.9&&!L.s.under,{f:L.f,air:L.s.air});
 // woda: gra liczy zanurzenie sama z położenia kamery i stanu pływania
 const W=await p.evaluate(async()=>{const b=F.landed,n=G.H.pos.clone().sub(b.ctr).normalize(),R=b.R*(1+b.sea);const st=G.AU.room;const cam=G.camera.position.clone(),sw=F.swim;const hold=async(ms)=>{const e=performance.now()+ms;while(performance.now()<e){F.swim=1;G.camera.position.copy(b.ctr).addScaledVector(n,R-6);st.update(.1);await sen(40)}};
  await hold(700);const f=G.AU.medium.frequency.value,under=st.st.under;const q=hold(1500);const fx=await widmo(G.AU.fx);await q;const q2=hold(3000);const mus=await widmo(G.AU.music),ui=await widmo(G.AU.ui);await q2;F.swim=sw;G.camera.position.copy(cam);for(let i=0;i<20;i++){krok(3);await sen(60)}return {f,under,fx,mus,ui,po:G.AU.medium.frequency.value}});
 ok('pod wodą wysokie tony efektów giną, muzyka i interfejs bez zmian',W.under===1&&W.f<700&&W.fx<L.fx*.03&&W.mus>L.mus*.5&&W.ui>L.ui*.5,{przed:[L.fx,L.mus,L.ui],pod:[W.fx,W.mus,W.ui]});
 ok('po wynurzeniu pasmo wraca',W.po>15000,W.po);
 // pogłos: horyzont liczony z rzeźby; to samo miejsce na równinie i na dnie sztucznego kanionu
 const E=await p.evaluate(async()=>{const b=F.landed,h=F.heightAt,n=G.H.pos.clone().sub(b.ctr).normalize(),R=h(b,n),o=[];for(const w of [0,30,60,120]){F.heightAt=(x,d)=>x===b?R+w*Math.min(1,d.distanceTo(n)*b.R/80):h(x,d);const c=G.camera.position.clone();G.camera.position.copy(b.ctr).addScaledVector(n,R+8);o.push(+G.AU.room.enclosure(b).toFixed(3));G.camera.position.copy(c)}F.heightAt=h;return o});
 ok('im wyższe ściany, tym więcej pogłosu; równina bez niego',E[0]<.02&&E[1]>E[0]&&E[2]>E[1]&&E[3]>E[2]&&E[3]>.8,E);
 // wodospad
 const Fa=await p.evaluate(async()=>{const b=P('ZIELONA'),z=F.life.zone,s=G.H.pos.clone().sub(b.ctr).normalize();let f=null;for(let i=0;i<60&&!f;i++){const n=s.clone().add(V(Math.cos(i)*.06*i**.5,Math.sin(i*1.7)*.06*i**.5,Math.sin(i)*.06*i**.5)).normalize();f=z.lm.near(n,1500).find(c=>c.kind==='fall')||null}if(!f)return {brak:1};
  const n=f.n.clone().normalize(),t=V(.3,.8,.5).cross(n).normalize(),o=[];for(const D of [70,420]){stan(b,n.clone().addScaledVector(t,D/b.R).normalize());for(let i=0;i<30;i++){krok(4);await sen(12)}
   const pt=n.clone().multiplyScalar(F.heightAt(b,n)).add(b.ctr),r=V(1,0,0),st=G.AU.room;const zmierz=async s=>{const cam=G.camera,q=cam.quaternion.clone();const e=performance.now()+1500;let v;while(performance.now()<e){const c=G.H.pos.clone().addScaledVector(n,8);cam.position.copy(c);cam.up.copy(n);const d=pt.clone().sub(c).projectOnPlane(n).normalize(),look=d.clone().cross(n).multiplyScalar(s);cam.lookAt(c.clone().add(look));cam.updateMatrixWorld();v=st.update(.1);await sen(40)}cam.quaternion.copy(q)};
   const A=G.AU,c=A.ctx,sp=c.createChannelSplitter(2),an=[0,1].map(i=>{const a=c.createAnalyser();a.fftSize=8192;sp.connect(a,i);return a}),b0=new Float32Array(8192),lr=async()=>{const s=[0,0];for(let k=0;k<6;k++){an.forEach((a,i)=>{a.getFloatTimeDomainData(b0);for(const v of b0)s[i]+=v*v});await sen(50)}return s.map(v=>Math.sqrt(v/8192/6))};A.amb.connect(sp);
   await zmierz(1);const x=await lr();await zmierz(-1);const y=await lr();A.amb.disconnect(sp);o.push({D,n:st.st.falls,x,y})}return o});
 ok('wodospad słychać z jego strony i głośniej z bliska',!Fa.brak&&Fa[0].n>0&&(Fa[0].x[0]-Fa[0].x[1])*(Fa[0].y[0]-Fa[0].y[1])<0&&Fa[0].x[0]+Fa[0].x[1]>1.4*(Fa[1].x[0]+Fa[1].x[1]),Fa);
 // zwierzęta
 const Z=await p.evaluate(async()=>{const z=F.life.zone,st=G.AU.room,b=F.landed;const l=(z.people||[]).filter(o=>!o.person&&!o.raid&&o.world);if(!l.length){F.life.travel(F.life.worlds.findIndex(w=>w.n==='ZIELONA'),0);for(let i=0;i<150;i++){krok(4);await sen(4)}}
  const o=(F.life.zone.people||[]).find(o=>!o.person&&!o.raid&&!o.hostile&&o.world);if(!o)return {brak:(F.life.zone.people||[]).length};const at=G.AU.at;const gdzie=[];G.AU.at=(p,f,r)=>{gdzie.push(p.distanceTo(o.world)<400);return at(p,f,r)};const n0=st.st.calls;let los=0;const mr=Math.random;Math.random=()=>{los++;return mr()};const t=performance.now();let ms=0,k=0;
  for(let i=0;i<90;i++){const h=G.H.pos.clone();G.H.pos.copy(o.world).add(V(3,3,3));const a=performance.now();st.update(.1);ms+=performance.now()-a;k++;G.H.pos.copy(h);await sen(105)}Math.random=mr;G.AU.at=at;
  let nan=0;for(const kind of ['predator_nemea','predator_lodowa','predator_piaskowa','herd_zielona','herd_lodowa','herd'])try{st.cry(kind,o)}catch(e){nan++}return {glosy:st.st.calls-n0,gdzie,los,ms:+(ms/k).toFixed(3),bledy:nan,ostatni:st.st.last}});
 ok('zwierzęta odzywają się ze swojego miejsca, bez losowań rozgrywki',!Z.brak&&Z.glosy>=7&&Z.gdzie.length&&Z.gdzie.every(Boolean)&&Z.los===0&&!Z.bledy,Z);
 ok('koszt aktualizacji poniżej 1,5 ms co 0,1 s',Z.ms<1.5,Z.ms);
 // próżnia
 const K=await p.evaluate(async()=>{const b=P('ZIELONA');F.landed=null;const a=b.ctr.clone().addScaledVector(V(.3,.9,.2).normalize(),b.R*3);for(let i=0;i<25;i++){F.restorePos({layout:F.LAYOUT,abs:a.toArray()});G.S.hover=true;krok(2);await sen(60)}return {s:{...G.AU.room.st},f:G.AU.medium.frequency.value}});
 ok('w próżni zostaje to, co niesie kombinezon',K.f<4200&&K.f>3000&&K.s.air<.01&&K.s.walls===0,K);
 ok('0 błędów strony',!errors.length,errors.slice(0,3));
}catch(e){ok('wyjątek '+String(e.message).slice(0,500),false,errors.slice(0,3))}await br.close();console.log('WYNIK akustyka '+(bad?'FAIL '+bad:'PASS'));process.exit(bad?1:0)})();
