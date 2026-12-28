'use strict';
/* Wygładzanie krawędzi (MSAA na buforze sceny), relief i połysk modeli, światło otoczenia z nieba planety, przeświecanie liści i śniegu.
   Prawdziwy render przy zamrożonym świecie. node test/gfx/material.cjs http://127.0.0.1:4173/ */
const {open}=require('../kinetic/lib.cjs'),base=process.argv[2]||'http://127.0.0.1:4173/';
const out=[],ok=(n,c,x)=>{out.push(!!c);console.log((c?'PASS ':'FAIL ')+n+(x!==undefined?'  '+JSON.stringify(x):''))};
(async()=>{const u=new URL(base);u.searchParams.set('gfxlab','1');const s=await open(u.href,{render:true}),p=s.p;await p.waitForFunction(()=>window.__LAB&&F.cast?.ready&&F.props);
 await p.evaluate(()=>{let now=performance.now()+100;window.L=__LAB;L.toggle('weather',false);/* pogoda (test gfx/pogoda) zakrywa grunt śniegiem i chmurami: tu mierzone są same materiały i światło */window.STUDIO=G.scene.environment;window.fr=(n=1,ms=16)=>{for(let i=0;i<n;i++){now+=ms;__M.frame(now)}};
  const gl=G.renderer.getContext(),w=gl.drawingBufferWidth,h=gl.drawingBufferHeight;
  window.px=()=>{L.shot('image/jpeg',.1);const a=new Uint8Array(w*h*4);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,a);return a};
  window.dif=(a,b)=>{let s=0;for(let i=0;i<a.length;i+=4)for(let k=0;k<3;k++)s+=Math.abs(a[i+k]-b[i+k]);return +(s/a.length*4/3).toFixed(4)};
  window.czern=a=>{let n=0;for(let i=0;i<a.length;i+=4)if(a[i]+a[i+1]+a[i+2]<4)n++;return +(n/w/h*100).toFixed(2)};
  // udział ostrych schodków: sąsiednie piksele w poziomie różne o ponad 90
  window.ostre=a=>{let n=0;for(let i=0;i<a.length-4;i+=4)if(Math.abs(a[i]-a[i+4])+Math.abs(a[i+1]-a[i+5])+Math.abs(a[i+2]-a[i+6])>270)n++;return +(n/w/h*100).toFixed(3)};
  window.stop=()=>{L.freezeWorld(true);L.toggle('mblur',false)};window.dalej=()=>{L.toggle('mblur',true);L.freezeWorld(false)}});
 /* — MSAA — */
 const M=await p.evaluate(()=>{const g=G.gfx,C=g.light.color,r={pr:{}};for(const n of ['low','medium','high','ultra']){g.setPreset(n,false);r.pr[n]=C.samples}g.setPreset('high',false);
  const T=G.THREE,zly=new T.Mesh(new T.PlaneGeometry(.004,.004),new T.ShaderMaterial({uniforms:{z:{value:0}},vertexShader:'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform float z;void main(){gl_FragColor=vec4(vec3(z/z),1.);}'}));
  const proba=n=>{stop();const o={},s=[];for(const m of [0,2,4]){L.set('msaa',m);const a=px();s.push(a);o['ostre'+m]=ostre(a);o['czern'+m]=czern(a);o['probki'+m]=C.samples}
   o.roznica=dif(s[0],s[2]);L.set('msaa',4);o.wraca=dif(px(),s[2]);
   zly.position.set(0,0,-1).applyQuaternion(G.camera.quaternion).add(G.camera.position);zly.quaternion.copy(G.camera.quaternion);G.scene.add(zly);o.nan=czern(px());zly.removeFromParent();o.dzien=g.light.day;o.gl=G.renderer.getContext().getError();dalej();return o};
  fr(30);r.kosmos=proba();K.land('NEMEA',K.planet('NEMEA').sites[0].axis.clone().add(new G.THREE.Vector3(.0011,.0004,0)).toArray());fr(300);F.life.hour(11);fr(5);r.nemea=proba();return r});
 ok('MSAA zależne od presetu: Niska 0, Średnia 2, Wysoka i Ultra 4 próbki',JSON.stringify(M.pr)==='{"low":0,"medium":2,"high":4,"ultra":4}',M.pr);
 for(const n of ['kosmos','nemea']){const m=M[n];ok('MSAA, '+n+': krawędzie gładsze, obraz cały, przełącznik wraca co do piksela',m.probki0===0&&m.probki4===4&&m.roznica>.01&&m.ostre4<m.ostre0&&Math.abs(m.czern4-m.czern0)<.5&&m.wraca===0&&!m.gl&&m.dzien===(n==='nemea'),m);
  ok('MSAA, '+n+': piksel NaN nie gasi obrazu (poświata nie rozlewa czerni)',m.nan-m.czern4<.1,[m.czern4,m.nan])}
 /* — relief, IBL, przeświecanie — */
 const R=await p.evaluate(async()=>{const {RL}=await import('/motion/relief.js'),{SKY}=await import('/motion/skylight.js'),g=G.gfx,r={pr:{}},room=STUDIO;
  for(const n of ['low','medium','high','ultra']){g.setPreset(n,false);r.pr[n]=[RL.k.value,+SKY.on]}g.setPreset('high',false);
  const para=(id,n=1)=>{L.toggle(id,true);const a=px();L.toggle(id,false);const b=px();L.toggle(id,true);const c=px();return {d:dif(a,b),wraca:dif(a,c)}};
  // kadr na najbliższy statek
  F.respawn();fr(60);stop();{const m=F.ships.concat().sort((a,b)=>a.m.position.distanceTo(G.H.pos)-b.m.position.distanceTo(G.H.pos))[0].m,T=G.THREE,q=m.position.clone().add(new T.Vector3(1,.4,.7).multiplyScalar(m.scale.x*.8)),x=new T.Matrix4().lookAt(q,m.position,new T.Vector3(0,1,0));L.cam={p:q,q:new T.Quaternion().setFromRotationMatrix(x),fov:55}}
  r.statek=para('relief');px();r.kosmos=[G.scene.environment===room,SKY.w];dalej();L.freezeCam(false);
  // spójność: każdy model z mapą barwy ma relief albo własną mapę normalnych
  r.bez=[];const seen=new Set();G.scene.traverse(o=>{if(!o.isMesh)return;for(const m of [].concat(o.material)){if(!m||seen.has(m)||!(m.isMeshToonMaterial||m.isMeshStandardMaterial)||!m.map)continue;seen.add(m);if(!m.normalMap&&!m.userData.rl)r.bez.push([o.name,o.parent?.name])}});r.modeli=seen.size;
  for(const [n,ids] of [['NEMEA',['relief','sky','leaf']],['LODOWA',['relief','sky','leaf']]]){if(n==='NEMEA'){K.land(n,K.planet(n).sites[0].axis.clone().add(new G.THREE.Vector3(.0011,.0004,0)).toArray());fr(300);F.life.hour(10)}else K.land(n,(()=>{const b=K.planet(n),q=new G.THREE.Vector3();for(let i=1;i<20000;i++){const z=1-2*((i*.754877)%1),a=i*2.399963,s=Math.sqrt(1-z*z);q.set(s*Math.cos(a),z,s*Math.sin(a));if(Math.abs(q.dot(G.sunDir)-.5)<.04&&F.tH(b,q,true)>b.sea+.0025)return q.toArray()}})());
   fr(150);stop();px();r[n]={env:G.scene.environment!==room&&!!G.scene.environment};for(const id of ids)r[n][id]=para(id);
   // LODOWA: las i ściółka mają własne mapy normalnych, więc relief mierzy zbliżenie na najbliższy dzienny głaz albo kryształ (jak statek wyżej)
   if(n==='LODOWA'){dalej();const b=K.planet(n),T=G.THREE,m4=new T.Matrix4(),w=new T.Vector3(),u=new T.Vector3(),sc=new T.Vector3();let naj=null;
    for(let i=0;i<b.ci.length;i+=3){if(b.ci[i+2]!=='boulder'&&b.ci[i+2]!=='crystal')continue;const im=b.ci[i];im.updateWorldMatrix(true,false);im.getMatrixAt(b.ci[i+1],m4);m4.premultiply(im.matrixWorld);w.setFromMatrixPosition(m4);sc.setFromMatrixScale(m4);if(sc.y<1)continue;u.copy(w).sub(b.ctr).normalize();const s=Math.abs(u.dot(G.sunDir)-.6);if(!naj||s<naj.s)naj={s,h:sc.y,kind:b.ci[i+2],w:w.clone(),u:u.clone()}}
    const e=new T.Vector3().crossVectors(naj.u,G.sunDir).normalize();K.land(n,naj.u.clone().addScaledVector(e,60/b.R).normalize().toArray());fr(200);stop();r[n].model=[naj.kind,Math.round(naj.h)];
    const c=naj.w.clone().addScaledVector(naj.u,naj.h*.45),q=c.clone().addScaledVector(e,naj.h*1.1).addScaledVector(naj.u,naj.h*.25);L.cam={p:q,q:new T.Quaternion().setFromRotationMatrix(new T.Matrix4().lookAt(q,c,naj.u)),fov:55};px();r[n].relief=para('relief');window.SHOT2=L.shot('image/jpeg',.9);L.freezeCam(false)}
   L.toggle('env',false);r[n].bezEnv=G.scene.environment===null;L.toggle('env',true);dalej()}
  // zmiana pory dnia przelicza niebo bez nowych programów i bez zacięcia
  K.land('NEMEA',K.planet('NEMEA').sites[0].axis.clone().add(new G.THREE.Vector3(.0011,.0004,0)).toArray());fr(200);const P=G.renderer.info.programs,p0=P.map(x=>x.id).join(),n0=SKY.n;SKY.max=0;for(const h of [8,12,17,19,23]){F.life.hour(h);fr(25)}r.nowe=SKY.n-n0;r.max=+SKY.max.toFixed(1);r.programy=P.filter(x=>!p0.split(',').includes(''+x.id)).map(x=>x.name);
  F.respawn();fr(40);px();r.powrot=G.scene.environment===room;return r});
 ok('presety: Niska bez reliefu, Średnia relief, Wysoka i Ultra relief i niebo',JSON.stringify(R.pr)==='{"low":[0,0],"medium":[1,0],"high":[1,1],"ultra":[1,1]}',R.pr);
 ok('relief na każdym modelu z mapą barwy (bohater i głowy smoków: własne mapy normalnych)',R.modeli>25&&!R.bez.length,[R.modeli,R.bez.slice(0,8)]);
 ok('relief widoczny na statku, wraca co do piksela',R.statek.d>.05&&R.statek.wraca===0,R.statek);
 for(const n of ['NEMEA','LODOWA']){const m=R[n];ok(n+': relief, niebo i przeświecanie widoczne, wracają co do piksela',m.env&&m.bezEnv&&m.relief.d>.05&&m.sky.d>.02&&m.leaf.d>.05&&['relief','sky','leaf'].every(i=>m[i].wraca===0),m)}
 ok('w kosmosie dawne studio, także po powrocie z planety',R.kosmos[0]&&R.kosmos[1]===0&&R.powrot,[R.kosmos,R.powrot]);
 ok('niebo przeliczane przy zmianie pory, poniżej 50 ms, bez nowych programów PMREM',R.nowe>=3&&R.max<50&&!R.programy.some(x=>/Cubemap|Blur|Spherical/i.test(x)),[R.nowe,R.max,R.programy]);
 /* — mikrorzeźba gruntu i cząstki — */
 const Z=await p.evaluate(()=>{const r={},T=G.THREE;for(const n of ['LODOWA','PIASKOWA','SARGA','ZIELONA']){const b=K.planet(n),q=new T.Vector3(),up=new T.Vector3();let d=null;
   if(b.eco)d=b.sites[0].axis.clone().add(new T.Vector3(.0022,.0008,0)).normalize();
   else for(let i=1;i<20000&&!d;i++){const z=1-2*((i*.754877)%1),a=i*2.399963,s=Math.sqrt(1-z*z);q.set(s*Math.cos(a),z,s*Math.sin(a));if(Math.abs(q.dot(G.sunDir)-.5)>.05||b.sea!==undefined&&F.tH(b,q,true)<b.sea+.0025)continue;up.copy(q).add(new T.Vector3(.002,.001,-.0015)).normalize();if(Math.abs(F.tH(b,up,true)-F.tH(b,q,true))<.0007)d=q.clone()}
   K.land(n,d.toArray());if(b.eco)F.life.hour(10);fr(150);stop();const po=px(),o=r[n]={wys:F.heightAt(b,d)};
   for(const id of ['grunt','air']){L.toggle(id,false);const x=px();o[id]=dif(po,x);if(id==='grunt')o.wys0=F.heightAt(b,d);L.toggle(id,true)}o.wraca=dif(px(),po);dalej()}return r});
 for(const n in Z){const z=Z[n],bajka=/LODOWA|PIASKOWA/.test(n);ok(n+': mikrorzeźba widoczna, wysokość terenu ta sama'+(bajka?', śnieg albo pył w powietrzu':''),z.grunt>.05&&z.wys===z.wys0&&z.wraca===0&&(bajka?z.air>.01:z.air===0),z)}
 /* — koniec — */
 const er=await p.evaluate(()=>L.errors);ok('0 błędów',!s.errors.length&&!er.length,[...s.errors,...er].slice(0,4));
 await s.close();const bad=out.filter(x=>!x).length;console.log(bad?'FAILED '+bad:'ALL PASS '+out.length);process.exit(bad?1:0)})().catch(e=>{console.error(e);process.exit(1)});
