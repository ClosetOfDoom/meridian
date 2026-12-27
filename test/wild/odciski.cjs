'use strict';
/* Odciski stóp, fala uderzeniowa, start i wejście do wody oraz cząstki powietrza biomów (motion/ground-react.js, ground-tracks.js, biome-air.js):
   wartości uniformów i pul, zanik do zera, jedno wywołanie rysowania, przełączniki laboratorium. node test/wild/odciski.cjs http://127.0.0.1:4173/ */
const {open}=require('../kinetic/lib.cjs');
const out=[],ok=(n,c,x)=>{out.push(!!c);console.log((c?'PASS ':'FAIL ')+n+(x!==undefined?'  '+JSON.stringify(x):''))};
(async()=>{
 const s=await open(process.argv[2]),{p,errors}=s,ev=(f,a)=>p.evaluate(f,a);
 try{
  await ev(async()=>{
   const M=await import('/motion/ground-react.js'),X=await import('/motion/gfx.js'),{H,S,THREE:T}=G,V=(...a)=>new T.Vector3(...a),Q=window.Q={M,gfx:X.gfx,R:F.react,V};
   Q.spot=(name,lo=20,hi=1e9)=>{const b=K.planet(name),sun=b.sun||G.sunDir,d=V(),t=V(),q=V();let best=null,bs=1e9;for(let i=0;i<50000;i++){const u=1-2*((i+.5)/50000),a=i*2.39996,r=Math.sqrt(1-u*u);d.set(r*Math.cos(a),u,r*Math.sin(a));if(d.dot(sun)<.4||Math.abs(d.y)>.9)continue;
     if(b.sea!==undefined){const h=(F.tH(b,d,true)-b.sea)*b.R;if(h<lo||h>hi)continue}t.set(0,1,0).projectOnPlane(d).normalize();q.copy(d).addScaledVector(t,40/b.R).normalize();const e=Math.abs(F.heightAt(b,q)-F.heightAt(b,d));if(e<bs){bs=e;best=d.toArray()}}return best};
   Q.at=(n,d,wet)=>{K.land(n,d,[0,1,0],wet);const z=F.life.zone;if(z){z.people.splice(0);for(const o of z.sky?.actors||[])o.hostile=false}K.clearKeys();S.hp=100;S.over=false;Q.R.reset();for(const k in M.LAB)M.LAB[k]=1};
   Q.walk=(run,sec,hz=60)=>{const a=Q.R.tracks.made,n=Q.R.st.steps;G.keys.KeyW=true;G.keys.ShiftLeft=run;K.step(Math.round(sec*hz),hz);K.clearKeys();return {odciski:Q.R.tracks.made-a,kroki:Q.R.st.steps-n}};
   Q.slots=k=>Q.R.slots.filter(o=>o.on&&o.kind===k).length});
  const Z=await ev(()=>Q.spot('ZIELONA',25)),L=await ev(()=>Q.spot('LODOWA',25)),P=await ev(()=>Q.spot('PIASKOWA'));

  // 1. odciski: każdy kontakt stopy na sypkim gruncie, na trawie żadnego
  const w={};for(const hz of [30,60,120])w[hz]=await ev(([d,h])=>{Q.at('LODOWA',d);K.step(20,h);return Q.walk(false,2.5,h)},[L,hz]);
  ok('śnieg: odcisk przy każdym kontakcie stopy, 30/60/120 Hz',[30,60,120].every(h=>w[h].kroki>=3&&w[h].odciski===w[h].kroki)&&Math.abs(w[30].kroki-w[120].kroki)<=1,w);
  const geo=await ev(d=>{Q.at('PIASKOWA',d);K.step(20);const r=Q.walk(true,1.5),m=Q.R.tracks.mesh,b=F.landed,M4=new G.THREE.Matrix4(),X=Q.V(),Y=Q.V(),N=Q.V(),C=Q.V(),up=Q.V(),I=m.geometry.attributes.info;let far=0,tilt=1,sides=new Set(),n=0;
   for(let i=0;i<m.count;i++){if(I.getX(i)<0)continue;n++;m.getMatrixAt(i,M4);C.setFromMatrixPosition(M4).sub(b.ctr);const h=C.length();up.copy(C).divideScalar(h);far=Math.max(far,Math.abs(h-F.floorAt(b,up)));N.setFromMatrixColumn(M4,2).normalize();tilt=Math.min(tilt,N.dot(up));sides.add(I.getW(i));Y.setFromMatrixColumn(M4,1).normalize()}
   return {...r,n,far:+far.toFixed(3),tilt:+tilt.toFixed(3),sides:[...sides].sort(),przod:+Y.dot(F.hd).toFixed(2)}},P);
  ok('odcisk leży na gruncie, zgodnie z normalną i kierunkiem stopy, lewa i prawa',geo.n>=2&&geo.far<.35&&geo.tilt>.8&&geo.sides.join()==='-1,1'&&geo.przod>.9,geo);
  const gr=await ev(d=>{Q.at('ZIELONA',d);K.step(20);return Q.walk(true,1.5)},Z);ok('na trawie nie ma odcisków',gr.kroki>=2&&gr.odciski===0,gr);
  const ld=await ev(d=>{Q.at('LODOWA',d);const b=F.landed,n=G.H.pos.clone().sub(b.ctr).normalize(),a=Q.R.tracks.made;F.landed=null;F.depart=null;G.H.pos.addScaledVector(n,70);let i=0;while(!F.landed&&i++<300){G.H.gv.copy(n).multiplyScalar(-190);G.H.spd=0;G.H.boost=1;G.H.inv=1e6;K.step(1)}K.step(2);const I=Q.R.tracks.mesh.geometry.attributes.info;return {n:Q.R.tracks.made-a,rozrzut:[...Array(I.count).keys()].filter(i=>I.getX(i)>=0&&I.getW(i)===2).length}},L);
  ok('ciężkie lądowanie rozrzuca śnieg',ld.rozrzut>=1,ld);
  const fade=await ev(d=>{Q.at('LODOWA',d);K.step(20);for(let i=0;i<12;i++)Q.walk(true,3);const m=Q.R.tracks,o={made:m.made,akt:m.active,limit:m.mesh.count,widac:m.mesh.visible};K.step(36*30,30);o.po=m.active;o.znika=!m.mesh.visible;return o},L);
  ok('pula odcisków jest stała i zanika do zera',fade.akt<=fade.limit&&fade.akt>10&&fade.widac&&fade.po===0&&fade.znika,fade);

  // 2. fala uderzeniowa: rośliny, woda, zasięg
  const sh=await ev(d=>{Q.at('ZIELONA',d);K.step(10);const R=Q.R,b=F.landed,n=G.H.pos.clone().sub(b.ctr).normalize(),p=G.H.pos.clone().addScaledVector(F.hd,25),o={};o.blisko=R.shock(p,90,.8,F.hd);K.step(4);const x=R.slots.find(q=>q.on&&q.kind==='shock'),f=x.front;K.step(12);o.front=[+f.toFixed(1),+x.front.toFixed(1)];o.n=Q.M.PLANT.grN.value;K.step(120);o.po=[R.active,Q.M.PLANT.grN.value];o.wysoko=R.shock(p.clone().addScaledVector(n,200),90,.8);Q.M.LAB.shock=0;o.wyl=R.shock(p,90,.8);Q.M.LAB.shock=1;return o},Z);
  ok('fala biegnie po roślinach, gaśnie, wysoko nad ziemią i po wyłączeniu nie działa',sh.blisko&&sh.front[1]>sh.front[0]+15&&sh.n>0&&sh.po[0]===0&&sh.po[1]===0&&!sh.wysoko&&!sh.wyl,sh);
  const im=await ev(d=>{Q.at('ZIELONA',d);const o={};dispatchEvent(new KeyboardEvent('keydown',{code:'KeyF'}));G.keys.KeyF=true;K.step(60);const a=Q.R.st.blasts;G.S.lmbDown=G.S.lmb=true;K.step(3);o.impuls=Q.R.st.blasts-a;G.keys.KeyF=false;G.S.lmbDown=G.S.lmb=false;dispatchEvent(new KeyboardEvent('keyup',{code:'KeyF'}));K.step(60);return o},Z);
  ok('impuls tarczy kładzie trawę',im.impuls===1,im);
  const tk=await ev(d=>{Q.at('ZIELONA',d);K.step(20);const a=Q.R.st.blasts,du=Q.R.st.puffs;F.windup=.05;let i=0;while(F.landed&&i++<60)K.step(1);K.step(2);const o={start:!F.landed,fala:Q.R.st.blasts-a,pyl:Q.R.st.puffs-du,slot:Q.slots('shock')};K.step(240);return o},Z);
  ok('mocny start: fala w trawie i pył z gruntu',tk.start&&tk.fala===1&&tk.pyl>3&&tk.slot===1,tk);
  const jp=await ev(d=>{Q.at('ZIELONA',d);K.step(20);const a=Q.R.st.land;F.jv=58;let i=0;while(!(F.ja>0)&&i++<20)K.step(1);const u=Q.R.st.land-a;let j=0;while(F.ja>0&&j++<400)K.step(1);K.step(2);return {odbicie:u,ladowanie:Q.R.st.land-a-u}},Z);
  ok('zwykły skok: lekkie odbicie i lądowanie',jp.odbicie===1&&jp.ladowanie===1,jp);

  // 3. wejście do wody piechotą
  const wt=await ev(()=>{const b=K.planet('ZIELONA'),d=Q.V(),t=Q.V(),q=Q.V(),dep=v=>(b.sea-F.tH(b,v,true))*b.R;let hit=null;for(let i=0;i<120000&&!hit;i++){const u=1-2*((i+.5)/120000),a=i*2.39996,r=Math.sqrt(1-u*u);d.set(r*Math.cos(a),u,r*Math.sin(a));const e=dep(d);if(Math.abs(d.y)>.9||e<.5||e>2.4)continue;t.set(0,1,0).projectOnPlane(d).normalize();let g=true;for(let j=3;j<8;j++)if(dep(q.copy(d).addScaledVector(t,j*10/b.R).normalize())<5)g=false;if(g)hit=d.toArray()}
   if(!hit)return null;Q.at('ZIELONA',hit,true);K.step(5);const st=Q.R.st,a=[st.splash,st.rips];G.keys.KeyW=G.keys.ShiftLeft=true;let i=0;while(!F.swim&&i++<240)K.step(1);const c=[st.splash,st.rips];K.step(2);const o={plynie:F.swim>0,wejscie:[st.splash-c[0],st.rips-c[1]],przed:[c[0]-a[0]]};K.step(60);o.dalej=st.splash-c[0];K.clearKeys();return o});
  ok('wejście do głębokiej wody: jeden duży rozbryzg i kręgi',wt&&wt.plynie&&wt.wejscie[0]+wt.przed[0]>=1&&wt.dalej<=1,wt);

  // 4. powietrze biomów
  const air=await ev(({Z,P,L})=>{const o={},A=Q.R.air,u=A.uniforms,go=(k,n,d,fn)=>{Q.at(n,d);G.camera.position.copy(G.H.pos).addScaledVector(G.H.pos.clone().sub(F.landed.ctr).normalize(),5);K.step(240);o[k]={mode:A.mode,fade:u.uFade.value,vis:A.mesh.visible,n:A.mesh.geometry.instanceCount,grunt:+u.uGround.value.toFixed(1)}};
   go('las','ZIELONA',Z);go('piasek','PIASKOWA',P);let w=0,i=0;while(i++<2400&&w<.95){K.step(1,30);w=u.uVort.value.w}o.wir=+w.toFixed(2);go('snieg','LODOWA',L);
   const b=F.landed;F.landed=null;F.depart=null;G.S.hover=false;G.H.pos.copy(b.ctr).add(Q.V(b.R*3,b.R,0));G.H.gv.set(0,0,0);for(let i=0;i<240;i++){G.H.spd=300;K.step(1)}o.kosmos={mode:A.mode,fade:u.uFade.value,vis:A.mesh.visible,v:Math.round(u.uVel.value.length())};return o},{Z,P,L});
  ok('biom wybiera cząstki: las 1, piasek 2, śnieg 3, kosmos 0',air.las.mode===1&&air.piasek.mode===2&&air.snieg.mode===3&&air.kosmos.mode===0&&[air.las,air.piasek,air.snieg,air.kosmos].every(x=>x.vis&&x.fade>.9),air);
  ok('na pustyni pojawia się wir pyłu, w kosmosie prędkość trafia do shadera',air.wir>=.95&&air.kosmos.v>50,[air.wir,air.kosmos.v]);
  const cont=await ev(d=>{Q.at('ZIELONA',d);K.step(60);const u=Q.R.air.uniforms,m=Q.R.air.mesh,q=m.quaternion.clone();let mx=0,o=u.uOff.value.clone(),c=G.camera.position.clone();G.keys.KeyW=G.keys.ShiftLeft=true;for(let i=0;i<420;i++){const p0=m.position.clone();K.step(1);const st=u.uOff.value.distanceTo(o),mv=m.position.distanceTo(p0);mx=Math.max(mx,Math.abs(st-mv));o.copy(u.uOff.value)}K.clearKeys();return {roznica:+mx.toFixed(4),obrot:+m.quaternion.angleTo(q).toFixed(4)}},Z);
  ok('układ cząstek jedzie z kamerą bez skoków (także przy przebudowie strefy)',cont.roznica<.02&&cont.obrot<.1,cont);

  // 5. jakość, przełączniki, koszt
  const lab=await ev(({Z,L})=>{const C=Q.R.controls,o={n:C.length,ids:new Set(C.map(c=>c.id)).size,pola:C.every(c=>typeof c.id==='string'&&typeof c.l==='string'&&c.min===0&&c.max>=1&&c.get()===1)};for(const c of C){c.set(9);if(c.get()!==c.max)o.pola=false;c.set(0);if(c.get()!==0)o.pola=false;c.set(1)}
   const by=k=>C.find(c=>c.id==='react.'+k);Q.at('LODOWA',L);K.step(120);by('tracks').set(0);const a=Q.walk(true,1.5);by('tracks').set(1);by('airSnow').set(0);K.step(120);o.air=Q.R.air.mesh.visible;by('airSnow').set(1);K.step(120);o.air2=Q.R.air.mesh.visible;o.tr=a;
   Q.gfx.setPreset('low',false);K.step(5);o.low=Q.R.air.mesh.geometry.instanceCount;Q.gfx.setPreset('high',false);K.step(5);o.high=Q.R.air.mesh.geometry.instanceCount;return o},{Z,L});
  ok('labControls: komplet pól, zakres, zero wyłącza grupę',lab.n===13&&lab.ids===13&&lab.pola&&lab.tr.odciski===0&&lab.tr.kroki>1&&!lab.air&&lab.air2,lab);
  ok('niska jakość: mniej cząstek powietrza',lab.low<lab.high*.5&&lab.low>50,[lab.low,lab.high]);
  const one=await ev(()=>{let t=0,a=0;G.scene.traverse(o=>{if(o.name==='GroundTracks')t++;if(o.name==='BiomeAir')a++});return [t,a]});ok('po całym teście: jedna partia odcisków i jedna pula powietrza',one.join()==='1,1',one);
  const cpu=await ev(({L,P})=>{const R=Q.R,u=R.update,run=(n,d)=>{Q.at(n,d);const l=[];R.update=dt=>{const a=performance.now();u(dt);l.push(performance.now()-a)};try{Q.walk(true,5);K.step(60)}finally{R.update=u}l.sort((a,b)=>a-b);const m=Math.floor(l.length*.99);return +(l.slice(0,m).reduce((a,b)=>a+b,0)/m).toFixed(4)};return [run('LODOWA',L),run('PIASKOWA',P)]},{L,P});
  ok('CPU całego modułu z odciskami i powietrzem: średnio poniżej 0,15 ms na klatkę',Math.max(...cpu)<.15,cpu);
  const rn=await ev(d=>{Q.at('LODOWA',d);G.keys.KeyW=G.keys.ShiftLeft=true;K.step(20);const f=Math.random;let n=0;Math.random=()=>{n++;return f()};for(let i=0;i<90;i++)Q.R.update(1/60);Q.R.shock(G.H.pos,60,.8);Math.random=f;K.clearKeys();return n},L);ok('bez zużycia Math.random',rn===0,rn);
  ok('bez błędów strony i shaderów',errors.length===0,errors.slice(0,3));
 }catch(e){ok('przebieg testu',false,String(e.stack||e).slice(0,700))}finally{await s.close()}
 const bad=out.filter(x=>!x).length;console.log(`WYNIK ${out.length-bad}/${out.length} ${bad?'FAIL':'PASS'}`);process.exit(bad?1:0)
})();
