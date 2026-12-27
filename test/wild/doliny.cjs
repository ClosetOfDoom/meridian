'use strict';
/* DOLINY (motion/valleys.js): kanion słońca na PIASKOWEJ i dolina lodowca na LODOWEJ.
   Położenie i kształt są stałe i nie zależą od presetu grafiki; całą długość da się przejść i przelecieć; ściany zatrzymują bieg i lot z każdej strony,
   pod łukiem droga jest wolna, na łuku da się stanąć; kamera nie wchodzi w skałę; żadna bryła nie wisi nad gruntem; po odlocie zasoby są zwolnione.
   node test/wild/doliny.cjs <url> [planeta] [numery części, np. 2,3] */
const {open}=require('../kinetic/lib.cjs');
const PL=['PIASKOWA','LODOWA'].filter(n=>!process.argv[3]||process.argv[3]===n),CZ=(process.argv[4]||'').split(',').filter(Boolean).map(Number),cz=k=>!CZ.length||CZ.includes(k),t0=Date.now();let fail=0;const ok=(c,m)=>{if(!c)fail++;console.log((c?'PASS ':'FAIL ')+m+'  ['+Math.round((Date.now()-t0)/1000)+' s]')};
const pomoc=()=>{const {H,S,THREE:T,keys}=G,V=(...a)=>new T.Vector3(...a);H.inv=1e6;
 window.D={V,set(n){this.b=K.planet(n);this.P=F.vales.plan(this.b);this.X=F.vales.props(this.b);this.L=this.P.D.L/2;return this},
  dir(u,z){return this.P.dir(this.P.c(z)+u/this.P.cs(z),z,V())},
  // położenie bohatera (albo punktu) w dolinie: u od osi, z wzdłuż, y nad poziomem odniesienia
  at(p=H.pos){const q=p.clone().sub(this.b.ctr),r=q.length(),l=this.P.local(q.divideScalar(r),V()),u=this.P.seat(l.x,l.z);return {x:l.x,u,z:l.z,y:r-this.P.B(l.z),s:u>0?1:0,i:this.P.row[0],f:this.P.row[1]}},
  // wolne miejsce do ściany na wysokości y (ujemne = w skale)
  gap(y0=2.4,p=H.pos){const a=this.at(p);return this.P.wall(a.s,a.i,a.f,a.y+y0)-Math.abs(a.u)},
  ground(u,z){return F.heightAt(this.b,this.dir(u,z))},
  // kierunek w poziomie: kąt od osi doliny w stronę +u
  head(n,z,a){const e=1,p=this.dir(0,z-e),q=this.dir(0,z+e),t=q.sub(p).projectOnPlane(n).normalize(),r=n.clone().cross(t).multiplyScalar(1);/* +u */const s=this.dir(20,z).sub(this.dir(0,z)).dot(r)<0?-1:1;return t.multiplyScalar(Math.cos(a)).addScaledVector(r,s*Math.sin(a)).normalize()},
  stand(u,z,a){K.clearKeys();const n=this.dir(u,z);F.dock=F.depart=null;F.lift=F.windup=F.megaT=0;F.megaFly=false;S.over=false;S.hp=100;S.hover=false;F.landed=this.b;F.gy=undefined;F.lb=1;F.ja=F.jv=0;F.jcOn=false;F.jc=0;F.swim=0;F.glide=null;H.gv.setScalar(0);H.spd=H.boost=0;G.ring.visible=false;
   H.pos.copy(this.b.ctr).addScaledVector(n,F.heightAt(this.b,n)+1.1);F.hd=this.head(n,z,a);K.step(4,60)},
  fly(u,z,y,a,boost=true,pitch=0){K.clearKeys();const n=this.dir(u,z);F.landed=F.dock=F.depart=null;F.lift=F.windup=F.megaT=0;F.megaFly=false;S.over=false;S.hp=100;S.hover=false;H.gv.setScalar(0);
   H.pos.copy(this.b.ctr).addScaledVector(n,this.ground(u,z)+y);this.aim(a,pitch);F.stellar.reset();F.sling.reset();F.sweepOk=false;H.spd=boost?540:180;H.boost=+boost;keys.KeyW=true;keys.ShiftLeft=boost},
  aim(a,pitch=0,world){const n=H.pos.clone().sub(this.b.ctr).normalize(),f=(world?world.clone().projectOnPlane(n).normalize():this.head(n,this.at().z,a)).multiplyScalar(Math.cos(pitch)).addScaledVector(n,Math.sin(pitch)),x=n.clone().cross(f).normalize(),y=f.clone().cross(x);H.q.setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,f));G.fwd.copy(f);G.up.copy(y);G.right.copy(x);return f},
  hash(){let h=2166136261;const P=this.P,a=[...P.TT,...P.YY,...P.B&&[P.R0]];for(const l of [this.X.posts,this.X.balls,...Object.values(this.X.inst)])for(const e of l)a.push(...e);for(const v of a){h^=Math.round(v*1000);h=Math.imul(h,16777619)}return h>>>0}}};
(async()=>{
 const g=await open(process.argv[2]),p=g.p;const one={};
 try{
  await p.waitForFunction(()=>F.props,null,{timeout:180000});await p.evaluate(pomoc);
  for(const n of PL){
   if(cz(1)){/* 1. położenie */
   const st=await p.evaluate(async n=>{D.set(n);const h=D.hash(),{valleyPlan}=await import('/motion/valley-plan.js'),{furnish}=await import('/motion/valley-props.js');const v=F.vales;F.vales=null;const P=valleyPlan(D.b,F.heightAt),X=furnish(P,F.heightAt);F.vales=v;const P0=D.P,X0=D.X;D.P=P;D.X=X;const h2=D.hash();D.P=P0;D.X=X0;
    const w=[],r=[];for(let z=-D.L+260;z<=D.L-260;z+=20){P0.seat(P0.c(z),z);const i=P0.row[0],f=P0.row[1];w.push(P0.pick(P0.TM,0,i,f)+P0.pick(P0.TM,1,i,f));r.push(P0.pick(P0.RH,0,i,f),P0.pick(P0.RH,1,i,f))}
    let start=1e9;const c=D.b.ctr.clone().addScaledVector(P0.n,P0.R0);for(const o of F.beings||[])start=Math.min(start,o.g.position.distanceTo(c));
    return {h,h2,sun:+P0.n.dot(G.sunDir).toFixed(2),L:P0.D.L,w:[Math.min(...w),Math.max(...w)].map(Math.round),r:[Math.min(...r),Math.max(...r)].map(Math.round),luki:X0.arches.length,nadMorzem:D.b.sea===undefined?null:Math.round(P0.R0-D.b.R*(1+D.b.sea)),sanktuarium:Math.round(start),posts:X0.posts.length}},n);one[n]=st.h;
   ok(st.h===st.h2,n+': druga budowa daje ten sam kształt '+JSON.stringify(st));
   ok(st.L>=1200&&st.L<=1600&&st.w[0]>=150&&st.w[1]<=300&&st.r[0]>=85&&st.r[1]<=215&&st.luki>=2&&st.sun>.35&&st.sanktuarium>2500&&(st.nadMorzem===null||st.nadMorzem>15),n+': skala, strona dzienna, odstęp od sanktuariów i morza');}
   if(cz(2)){/* 2. bieg przez całą długość */
   const run=await p.evaluate(n=>{D.set(n);const o=[];for(const [hz,u0] of [[30,0],[60,0],[120,0],[30,38],[30,-38]]){D.stand(u0,-D.L-40,0);let best=-1e9,still=0,worst=0,low=0,jump=0,t=0,py=null;const lim=70*hz;for(;t<lim;t++){const a=D.at(),n0=D.dir(a.u,a.z);if(a.z>D.L+40)break;const to=D.dir(u0*(Math.abs(a.z)<D.L?1:1),a.z+26).multiplyScalar(D.b.R).sub(n0.clone().multiplyScalar(D.b.R));F.hd.copy(to.projectOnPlane(n0).normalize());G.keys.KeyW=true;G.keys.ShiftLeft=true;K.step(1,hz);
      const e=D.at();if(e.z>best+.02){best=e.z;still=0}else still++;worst=Math.max(worst,still/hz);const h=G.H.pos.distanceTo(D.b.ctr)-F.heightAt(D.b,D.dir(e.u,e.z))-1.1;low=Math.min(low,h);if(py!==null)jump=Math.max(jump,Math.abs(e.y-py));py=e.y}
     o.push({hz,u0,t:+(t/hz).toFixed(1),z:Math.round(D.at().z),postoj:+worst.toFixed(2),podGruntem:+low.toFixed(2),skok:+jump.toFixed(2),stoi:!!F.landed})}return o},n);
   ok(run.every(r=>r.t<69&&r.postoj<1&&r.stoi),n+': bieg od wylotu do wylotu bez utknięcia '+JSON.stringify(run));
   ok(run.every(r=>r.podGruntem>-1.6&&r.skok<2.2),n+': stopy nie zapadają się i nie podskakują');
   ok(Math.max(...run.slice(0,3).map(r=>r.t))-Math.min(...run.slice(0,3).map(r=>r.t))<2,n+': ten sam czas w 30/60/120 Hz');}
   if(cz(3)){/* 3. bieg w ścianę */
   const walls=await p.evaluate(n=>{D.set(n);const o=[];let i=0;for(const z of [-520,-90,310])for(const deg of [35,70,110,145,-35,-70,-110,-145]){const hz=[30,60,120][i++%3];D.stand(0,z,deg*Math.PI/180);const hd=F.hd.clone();let min=1e9,up=0;const g0=D.at().y;
      for(let t=0;t<4.5*hz;t++){const a=D.at(),nn=D.dir(a.u,a.z);F.hd.copy(hd).projectOnPlane(nn).normalize();G.keys.KeyW=true;G.keys.ShiftLeft=true;K.step(1,hz);const e=D.at();if(Math.abs(e.z)<D.L-150){min=Math.min(min,D.gap(1.4));up=Math.max(up,e.y-g0)}}
      o.push({z,deg,hz,min:+min.toFixed(2),up:+up.toFixed(1)})}return o},n);
   const zle=walls.filter(w=>w.min<1.2||w.up>30);ok(!zle.length,n+': '+walls.length+' prób wbiegnięcia w ścianę, najmniejszy odstęp '+Math.min(...walls.map(w=>w.min))+' j., najwyżej '+Math.max(...walls.map(w=>w.up))+' j. nad startem '+JSON.stringify(zle.slice(0,4)));}
   if(cz(4)){/* 4. lot w ścianę */
   const air=await p.evaluate(n=>{D.set(n);const o=[];let i=0;for(const y of [16,45])for(const z of [-430,160])for(const deg of [40,75,105,140,-40,-75,-105,-140]){const hz=[30,60,120][i++%3];D.fly(0,z,y,deg*Math.PI/180);const w=D.aim(deg*Math.PI/180);let min=1e9,hit=0,v=0,top=-1e9;
      for(let t=0;t<1.2*hz;t++){D.aim(0,0,w);K.step(1,hz);const a=D.at();if(Math.abs(a.z)>D.L-170||F.landed)break;const g=D.gap(0);min=Math.min(min,g);if(g<9)hit=1;top=Math.max(top,a.y-D.P.pick(D.P.RH,a.s,a.i,a.f))}
      o.push({y,z,deg,hz,min:+min.toFixed(1),hit,v:Math.round(G.H.spd),top:Math.round(top)})}return o},n);
   const zla=air.filter(w=>w.min<3||w.top>-4);ok(!zla.length,n+': '+air.length+' wlotów w ścianę na dopalaczu, dotknęło '+air.filter(w=>w.hit).length+', najmniejszy odstęp środka '+Math.min(...air.map(w=>w.min))+' j. '+JSON.stringify(zla.slice(0,4)));
   ok(air.filter(w=>w.hit).length>air.length*.6,n+': próby naprawdę dochodzą do ściany');}
   if(cz(5)){/* 5. przelot całej długości nisko, pod łukami, oraz stanie na łuku */
   const thr=await p.evaluate(n=>{D.set(n);const o=[];for(const hz of [30,60,120])for(const y of [14,26]){D.fly(0,-D.L+10,y,0);let t=0,stop=0,hi=-1e9,vmin=1e9,passed=0;for(;t<8*hz;t++){const a=D.at();if(a.z>D.L)break;const q=D.dir(0,a.z+90).multiplyScalar(D.b.R).sub(D.dir(a.u,a.z).multiplyScalar(D.b.R));D.aim(0,0,q);K.step(1,hz);if(F.landed){stop=1;break}const e=D.at();for(const c of D.X.arches)if(a.z<c.z&&e.z>=c.z&&e.y<c.low)passed++;hi=Math.max(hi,e.y);if(t>hz*.4)vmin=Math.min(vmin,G.H.spd)}
      o.push({hz,y,t:+(t/hz).toFixed(2),z:Math.round(D.at().z),stop,hi:Math.round(hi),vmin:Math.round(vmin),luki:passed})}
    const arch=D.X.arches.map(c=>{const s=c.surf(.5,Math.PI/2,D.V()),dir=D.P.dir(s.x,s.z,D.V());G.keys.KeyW=G.keys.ShiftLeft=false;D.fly(0,c.z,20,0,false);K.clearKeys();G.H.pos.copy(D.b.ctr).addScaledVector(dir,D.P.B(s.z)+s.y+40);D.aim(0,-1.5);G.H.spd=20;let t=0;for(;t<360&&!F.landed;t++)K.step(1);K.step(20);const a=D.at();return {na:!!F.landed,dy:+(a.y-1.1-s.y).toFixed(2),nad:Math.round(a.y-(D.ground(a.u,a.z)-D.P.B(a.z)))}});return {o,arch}},n);
   ok(thr.o.every(r=>!r.stop&&r.z>=700-0&&r.luki===(n==='PIASKOWA'?3:2)&&r.vmin>380&&r.hi<90),n+': przelot na dopalaczu nisko nad dnem i pod wszystkimi łukami '+JSON.stringify(thr.o));
   ok(thr.arch.every(a=>a.na&&Math.abs(a.dy)<2.5&&a.nad>25),n+': na łuku da się stanąć '+JSON.stringify(thr.arch));}
   if(cz(6)){/* 6. kamera */
   const cam=await p.evaluate(n=>{D.set(n);let bad=0,all=0,worst=0,fbad=0,fall=0;for(const z of [-480,-60,250,510])for(const s of [-1,1]){D.P.seat(D.P.c(z),z);const m=D.P.pick(D.P.TM,s>0?1:0,D.P.row[0],D.P.row[1]);D.stand(s*(m-5),z,0);for(let t=0;t<200;t++){F.hd.applyAxisAngle(D.dir(s*(m-5),z),Math.PI*2/200);G.keys.KeyW=t%70>45;K.step(1);all++;const k=F.vales.contact(G.camera.position,.2);if(k>.05){bad++;worst=Math.max(worst,k)}}}
    for(const deg of [30,60,-30,-60]){D.fly(0,-300,40,deg*Math.PI/180);const w=D.aim(deg*Math.PI/180);for(let t=0;t<150;t++){D.aim(0,0,w);K.step(1);fall++;if(Math.abs(D.at().z)<D.L-150&&F.vales.contact(G.camera.position,.2)>.05)fbad++}}return {all,bad,worst:+worst.toFixed(2),fall,fbad}},n);
   ok(cam.bad===0&&cam.fbad===0,n+': kamera nie wchodzi w skałę (pieszo i w locie) '+JSON.stringify(cam));}
   if(cz(7)){/* 7. miecz: klinga i celownik widzą ścianę */
   const miecz=await p.evaluate(n=>{D.set(n);let k=0,all=0;for(const z of [-500,-200,60,320,520])for(const s of [-1,1]){D.P.seat(D.P.c(z),z);const m=D.P.pick(D.P.TM,s>0?1:0,D.P.row[0],D.P.row[1]);D.stand(s*(m-16),z,s*Math.PI/2);const nn=D.dir(s*(m-16),z),o=G.H.pos.clone().addScaledVector(nn,5),h=F.aim.cast(o,F.hd.clone(),60,0,null,false);all++;if(h&&(h.kind==='wall'))k++}
    D.stand(0,60,0);const c0=F.contact.stats?.clangs||0;const z=60,s=1;D.P.seat(D.P.c(z),z);D.stand(D.P.pick(D.P.TM,1,D.P.row[0],D.P.row[1])-1,z,Math.PI/2);F.W.wpn=0;for(let q=0;q<4;q++){G.S.lmbDown=G.S.lmb=true;K.step(3);G.S.lmb=false;G.S.lmbUp=true;G.S.lmbDown=false;K.step(50)}return {k,all,brzek:(F.contact.stats?.clangs||0)-c0}},n);
   ok(miecz.k===miecz.all,n+': celownik i klinga trafiają w ścianę '+JSON.stringify(miecz));ok(miecz.brzek>0,n+': cięcie o ścianę daje brzęk i iskry');}
   if(cz(8)){/* 8. nic nie wisi */
   const lev=await p.evaluate(n=>{D.set(n);const out=[];let all=0;for(const [k,list] of Object.entries(D.X.inst)){if(k==='icicle')continue;const r0=k.startsWith('spire')?.12:k.startsWith('rock')?.5:.12;for(const [x,y,z,s] of list){all++;let h=1e9;for(let i=0;i<8;i++){const a=i*Math.PI/4,d=D.P.dir(x+Math.cos(a)*s*r0,z+Math.sin(a)*s*r0,D.V());h=Math.min(h,F.heightAt(D.b,d)-D.P.B(z))}if(y>h+.25+s*.02)out.push([k,Math.round(x),Math.round(z),+(y-h).toFixed(2),+s.toFixed(1)])}}
    let sople=0;for(const [x,y,z,l] of D.X.inst.icicle||[]){const u=D.P.seat(x,z),s=u>0?1:0,i=D.P.row[0],f=D.P.row[1],a=Math.abs(u);const w=D.P.wall(s,i,f,y-.1),arch=D.X.balls.some(b=>Math.hypot(b[0]-x,b[1]-y,b[2]-z)<b[3]*1.6);if(!arch&&a<w-2.2)sople++}return {all,zle:out.length,p:out.slice(0,6),sople}},n);
   ok(lev.zle===0&&lev.sople===0,n+': podstawy brył w gruncie, sople przy skale '+JSON.stringify(lev));}
   if(cz(9)){/* 9. nazwa i znacznik */
   const nm=await p.evaluate(n=>{D.set(n);const m=G.msg,got=[];G.msg=(a,b)=>{got.push(a);return m(a,b)};const v=D.b.dolina;D.fly(0,-D.L-2600,300,0,false);K.step(5);const mk0=v.mark&&!v.mark.o.consumed;D.fly(0,-100,20,0,false);K.step(30);D.fly(0,200,20,0,false);K.step(30);const mk1=v.mark&&!v.mark.o.consumed;G.msg=m;return {n:got.filter(x=>x===D.P.D.name).length,mk0,mk1}},n);
   ok(nm.n===1&&nm.mk0&&!nm.mk1,n+': nazwa raz przy wejściu, znacznik tylko z daleka '+JSON.stringify(nm));}
  }
  ok(!g.errors.length,'0 błędów strony '+g.errors.slice(0,2));
 }finally{await g.close()}
 if(!cz(10)){console.log(fail?fail+' FAIL':'ALL PASS');process.exit(fail?1:0)}
 /* 10. inny preset: ten sam kształt; rysowanie i zwalnianie zasobów */
 const u=new URL(process.argv[2]||'http://127.0.0.1:4173/');u.searchParams.set('gfx','low');
 const h=await open(u.href,{render:true,w:480,h:270});
 try{
  await h.p.waitForFunction(()=>F.props&&F.cast?.ready,null,{timeout:180000});await h.p.evaluate(pomoc);
  const hs=await h.p.evaluate(PL=>PL.map(n=>D.set(n).hash()),PL);ok(hs.every((x,i)=>x===(one[PL[i]]??x)),'kształt i kolizje takie same w presecie Niska: '+hs);
  // wyciek = geometria wysłana na kartę w czasie pobytu, zdjęta ze sceny, niezwolniona i powtarzająca się w kolejnych cyklach. Sam licznik sceny rośnie też wtedy,
  // gdy statek albo zwierzę spoza doliny jest rysowane pierwszy raz.
  await h.p.evaluate(()=>{window.__gl=[];window.__cykl=0;const P=G.THREE.BufferGeometry.prototype,a=P.addEventListener,d=P.dispose;P.addEventListener=function(t,f){if(t==='dispose')__gl.push([this,__cykl]);return a.call(this,t,f)};P.dispose=function(){this.__disp=true;return d.call(this)}});
  const res=await h.p.evaluate(async PL=>{let now=performance.now()+100;const fr=n=>{for(let i=0;i<n;i++){now+=16.7;__M.frame(now)}},mem=()=>({g:G.renderer.info.memory.geometries,t:G.renderer.info.memory.textures}),o=[];
   for(const n of PL){D.set(n);const b=D.b,away=()=>{K.clearKeys();F.landed=null;G.S.hover=true;G.H.gv.setScalar(0);G.H.spd=0;G.H.pos.copy(b.ctr).addScaledVector(D.P.n,-(b.R+900));fr(60)},r=[];__gl.length=0;
    for(let c=0;c<4;c++){__cykl=c;away();await new Promise(r=>setTimeout(r,60));fr(20);r.push({...mem(),v:!!b.dolina.view});D.stand(0,0,0);for(let i=0;i<400&&!F.vales.state(b).ready;i++)fr(1);fr(30);const w=b.dolina.view,all=[w.lut,...w.mats,...w.grp.children.map(m=>m.geometry)],q={...mem(),v:F.vales.state(b).ready,siatki:w.grp.children.length,zas:new Set(all).size,zwol:0};for(const a of new Set(all))a.addEventListener('dispose',()=>q.zwol++);r.push(q)}
    away();await new Promise(r=>setTimeout(r,60));fr(20);r.push({...mem(),v:!!b.dolina.view,kids:G.scene.children.filter(x=>x.name==='dolina').length});const zn={},wScenie=new Set();G.scene.traverse(m=>m.geometry&&wScenie.add(m.geometry));for(const [g,c] of __gl)if(!g.__disp&&!wScenie.has(g))(zn[g.type+':'+(g.attributes.position?.count??0)+':'+(g.index?.count??0)]??=new Set()).add(c);o.push({n,r,wyciek:Object.entries(zn).filter(([,c])=>c.size>1).map(([k,c])=>k+' ×'+c.size)})}return o},PL);
  for(const {n,r,wyciek} of res){const a=r[0],b=r[2],d=r.at(-1);ok(!a.v&&!b.v&&!d.v&&d.kids===0&&r[1].v&&r[3].v&&r[5].v,n+': siatki są przy dolinie i znikają po odlocie');ok(!wyciek.length&&[r[1],r[3],r[5],r[7]].every(x=>x.zas>50&&x.zwol===x.zas),n+': po odlocie zwolniona każda geometria, tekstura i materiał doliny; niezwolnione i powtarzające się w cyklach: '+(wyciek.join(', ')||0)+' '+JSON.stringify(r))}
  ok(!h.errors.length,'0 błędów strony przy rysowaniu '+h.errors.slice(0,2));
 }finally{await h.close()}
 console.log(fail?fail+' FAIL':'ALL PASS');process.exit(fail?1:0)})().catch(e=>{console.error(e);process.exit(1)});
