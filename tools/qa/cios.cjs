'use strict';
/* IMPACT: jeden cios w jednego wroga na stałym stanowisku. Zawsze ten sam teren, wróg, ziarno, światło, kamera i chwila ciosu, krok 1/60 s,
   więc arkusze i filmy z różnych wersji gry można kłaść obok siebie klatka w klatkę.
   node tools/qa/cios.cjs URL KATALOG [--move Crown] [--foe zbir|brutal|drapieznik|brak] [--view bok,gra,q34] [--od -.1 --do .8 --co 2] [--cols 8] [--px 480x400]
        [--tag nazwa] [--film 1 (mp4 z każdej klatki, pierwszy widok)] [--hz 60] [--odl 8.5] [--przed "kod JS przed ciosem"] [--serie 1]
   --dzwiek 1: ten sam cios jeszcze raz w czasie rzeczywistym bez obrazu; próbki prosto z wyjścia gry (AU.m) idą do <nazwa>.wav i na ścieżkę filmu
   Czas na arkuszu liczony od chwili trafienia z tabeli ruchów. Obok arkusza <nazwa>.json: co klatkę czas klipu, czubek klingi, wróg, zatrzymanie, kamera. */
const L=require('../../test/kinetic/lib.cjs'),fs=require('node:fs'),path=require('node:path'),{spawnSync}=require('node:child_process');
const a=process.argv.slice(2),opt=(k,d)=>a.includes('--'+k)?a[a.indexOf('--'+k)+1]:d,out=a[1];if(!out)throw Error('Podaj katalog');fs.mkdirSync(out,{recursive:true});
const moves=opt('move','Crown').split(','),foe=opt('foe','zbir'),views=opt('view','bok,gra').split(','),od=+opt('od',-.1),DO=+opt('do',.8),co=+opt('co',2),cols=+opt('cols',8),tag=opt('tag',''),film=opt('film',''),hz=+opt('hz',60),odl=+opt('odl',8.5),przed=opt('przed',''),dzwiek=!!opt('dzwiek','');
const [W,H]=opt('px',film?'1280x720':'480x400').split('x').map(Number);
(async()=>{
 const g=await L.open(a[0],{w:W,h:H,render:true});const p=g.p;
 try{
  await p.waitForFunction(()=>F.cast?.ready,null,{timeout:120000});
  if(dzwiek){await p.mouse.click(5,5);await p.waitForFunction(()=>G.AU.ctx?.state==='running');await p.waitForFunction(()=>G.AU.body.ready===G.AU.body.total)}
  await p.evaluate(async()=>{const T=G.THREE,V=(...a)=>new T.Vector3(...a),{H,S,camera:c}=G;
   F.life.travel(F.life.worlds.findIndex(w=>w.n==='NEMEA'));for(let i=0;i<260;i++)__M.update(1/30);F.life.hour(10.5);F.weather?.set('clear',true);
   const C=window.C={};C.seed=n=>{let s=n>>>0;Math.random=()=>{s=s+0x6D2B79F5>>>0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}};
   const Z=()=>F.life.zone;C.at=(x,z)=>V(x,0,z).applyMatrix4(Z().frame).sub(F.landed.ctr).normalize();
   C.put=(x,z,tx,tz)=>{const b=F.landed,q=C.at(x,z);H.pos.copy(b.ctr).addScaledVector(q,F.heightAt(b,q)+1.1);H.gv.setScalar(0);H.spd=0;F.gy=undefined;F.ja=F.jv=0;F.hd.copy(C.at(tx,tz)).sub(q).projectOnPlane(q).normalize()};
   C.shot=view=>{const up=H.pos.clone().sub(F.landed.ctr).normalize(),fw=C.fw,rt=V().crossVectors(fw,up).normalize(),m=C.mid;
    const save=[c.position.clone(),c.quaternion.clone(),c.fov,c.up.clone()],P={bok:[23,1.5,2.2,30],bokL:[-23,1.5,2.2,30],q34:[15,-13,5,32],q34L:[-15,-13,5,32],przod:[7,20,3,32],blisko:[12,1,1,30]}[view];
    if(P){c.position.copy(m).addScaledVector(rt,P[0]).addScaledVector(fw,P[1]).addScaledVector(up,P[2]);c.up.copy(up);c.lookAt(m);c.fov=P[3];c.updateProjectionMatrix();c.updateMatrixWorld(true)}
    F.sky?.();G.composer.render();const r=G.renderer.domElement.toDataURL('image/jpeg',.9);c.position.copy(save[0]);c.quaternion.copy(save[1]);c.fov=save[2];c.up.copy(save[3]);c.updateProjectionMatrix();c.updateMatrixWorld(true);return r}});
  for(const mv of moves){
   const scena=async([mv,foe,views,od,DO,co,hz,odl,przed,film,real])=>{const T=G.THREE,V=(...a)=>new T.Vector3(...a),{H,S}=G,Z=F.life.zone,x0=0,z0=100;
    C.seed(11);K.each=null;K.clearKeys();F.style.reset();F.duel.cancel();S.clip=null;S.hp=100;H.inv=1e6;F.W.wpn=0;F.W.cd=0;
    for(const m of Z.sky.actors)m.hostile=false;for(const o of Z.people)if(!o.person&&o.hostile&&!o.raid)o.hp=0;for(let k=Z.people.length-1;k>=0;k--)if(Z.people[k].raid)Z.people.splice(k,1);
    let q=null;if(foe!=='brak'){const pred=foe==='drapieznik';q={x:x0,z:z0+odl,id:foe==='brutal'?100:101,home:{x:x0,z:z0+odl},hostile:true,phase:.3,yaw:Math.PI,sc:pred?1.7:1.55,walk:0,hp:foe==='brutal'?8:4,cool:9,warn:0};if(!pred)q.raid=true;else{q.pred=true;q.den={...q.home}}Z.people.push(q)}(Z.foes||Z.mind)?.seed?.(7);
    const pin=()=>{if(!q)return;q.x=x0;q.z=z0+odl;q.yaw=Math.PI;q.cool=9;q.warn=0;q.kx=q.kz=0;if(q.mind){q.mind.act='';q.mind.keep=9}};
    C.put(x0,z0,x0,z0+odl);for(let i=0;i<150;i++){pin();C.put(x0,z0,x0,z0+odl);K.step(1)}F.W.guard=3;for(let i=0;i<40;i++){pin();K.step(1)}
    C.fw=F.hd.clone();const up=H.pos.clone().sub(F.landed.ctr).normalize();C.mid=H.pos.clone().addScaledVector(C.fw,odl*.5).addScaledVector(up,3.6);
    C.ev=null;if(!C.sub&&F.impacts){C.sub=1;F.impacts.on(e=>{if(C.ev||!e.o)return;const up=H.pos.clone().sub(F.landed.ctr).normalize(),fw=C.fw,rt=V().crossVectors(fw,up),R=v=>[v.dot(rt),v.dot(up),v.dot(fw)].map(x=>+x.toFixed(2)),bone=n=>{const b=e.o.rig?.obj?.getObjectByName(n);return b?R(b.getWorldPosition(V()).sub(H.pos)):null};
     C.ev={p:R(e.p.clone().sub(H.pos)),dir:R(e.dir),normal:R(e.normal),speed:+e.speed.toFixed(1),stop:+e.stop.toFixed(4),mat:e.material,how:e.weapon,biodra:bone('Hips'),glowa:bone('Head'),klinga:[R(F.bladeSweep.a.clone().sub(H.pos)),R(F.bladeSweep.b.clone().sub(H.pos))]}})}
    // ta sama decyzja wroga w każdej wersji: zamiar i poza startowa od zera, z ustalonego ziarna
    if(q){q.mind=null;q.block=q.low=q.hop=q.thr=0;q.rx=null;q.rxN=0;(Z.foes||Z.mind)?.seed?.(7);for(let i=0;i<30;i++){pin();K.step(1);if(q.mind){q.mind.act='';q.mind.keep=9}}}
    C.seed(23);if(przed)new Function('F','G','q',przed)(F,G,q);
    const hit=(await import(new URL('motion/duel.js',location.href).href)).moves[mv][1];if(mv==='Crown'||mv==='Fall'||mv==='East'||mv==='West'){F.duel.start('Dawn');F.W.pq=[];S.clip=null;F.duel.cancel()}
    let au=null;if(real){const c=G.AU.ctx,n=c.createScriptProcessor(1024,2,2);au={n,b:[],t0:0,sr:c.sampleRate};n.onaudioprocess=e=>au.b.push([e.playbackTime,e.inputBuffer.getChannelData(0).slice(),e.inputBuffer.getChannelData(1).slice()]);G.AU.m.connect(n);n.connect(c.destination);await new Promise(r=>setTimeout(r,250));au.t0=c.currentTime}const w0=performance.now();
    F.duel.start(mv);let t=0,k=0,was=false;const fr=[],log=[],n0=F.contact.stats.hits,hp0=q?.hp;
    while(t<hit+DO+1e-6){if(real)while(performance.now()<w0+t*1000)await new Promise(r=>setTimeout(r,1));const past=F.contact.stats.hits>n0;if(!past)pin();
     if(!real&&t>=hit+od-1e-6&&k++%co===0){const im=views.map(v=>C.shot(v));fr.push({im,t:(t-hit>=0?'+':'')+(t-hit).toFixed(3)})}
     K.step(1,hz);t+=1/hz;const bl=F.bladeSweep;log.push({t:+(t-hit).toFixed(4),clip:S.clip&&+S.clip.t.toFixed(4),tip:bl?.b.clone().sub(H.pos).toArray().map(x=>+x.toFixed(2)),stop:+(F.nova.hitstop||0).toFixed(4),foe:q&&{glowa:(b=>b?b.getWorldPosition(V()).sub(H.pos).toArray().map(x=>+x.toFixed(1)):0)(q.rig?.obj?.getObjectByName('Head')),hp:q.hp,st:q.rig?.st,x:+q.x.toFixed(2),z:+q.z.toFixed(2)},cam:+(F.combat.kickOffset||0).toFixed(3)})}
    if(q){const i=Z.people.indexOf(q);if(i>=0)Z.people.splice(i,1);F.cast.debris?.(true)}
    if(real){await new Promise(r=>setTimeout(r,120));au.n.disconnect();G.AU.m.disconnect(au.n);const s0=Math.max(0,hit+od),from=au.t0+s0,n=Math.round((hit+DO-s0+1/hz)*au.sr),out=new Int16Array(n*2);for(const [pt,l,r] of au.b){const o=Math.round((pt-1024/au.sr-from)*au.sr);for(let i=0;i<l.length;i++){const j=o+i;if(j>=0&&j<n){out[j*2]=Math.max(-1,Math.min(1,l[i]))*32767;out[j*2+1]=Math.max(-1,Math.min(1,r[i]))*32767}}}let s='';const u=new Uint8Array(out.buffer);for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));return {pcm:btoa(s),sr:au.sr}}
    return {fr,log,trafienia:F.contact.stats.hits-n0,hp:[hp0,q?.hp],zdarzenie:C.ev||null,kontakt:F.contact.log?.at?.(-1)&&{how:F.contact.log.at(-1).how,rel:F.contact.log.at(-1).rel,d:F.contact.log.at(-1).d}}},arg=[mv,foe,views,od,DO,co,hz,odl,przed,film];const r=await p.evaluate(scena,[...arg,false]),snd=dzwiek?await p.evaluate(scena,[...arg,true]):null;
   const name=mv+'-'+foe+(tag?'-'+tag:''),f=path.join(out,name);
   if(snd){const b=Buffer.from(snd.pcm,'base64'),h=Buffer.alloc(44);h.write('RIFF',0);h.writeUInt32LE(36+b.length,4);h.write('WAVEfmt ',8);h.writeUInt32LE(16,16);h.writeUInt16LE(1,20);h.writeUInt16LE(2,22);h.writeUInt32LE(snd.sr,24);h.writeUInt32LE(snd.sr*4,28);h.writeUInt16LE(4,32);h.writeUInt16LE(16,34);h.write('data',36);h.writeUInt32LE(b.length,40);fs.writeFileSync(f+'.wav',Buffer.concat([h,b]))}
   if(film){const d=fs.mkdtempSync(path.join(out,'kl-'));r.fr.forEach((x,i)=>L.save(path.join(d,String(i).padStart(4,'0')+'.jpg'),x.im[0]));
    const ff=(rate,o)=>spawnSync('ffmpeg',['-y','-loglevel','error','-framerate',String(rate),'-i',path.join(d,'%04d.jpg'),...(snd&&rate===hz/co?['-i',f+'.wav','-c:a','aac','-b:a','192k']:[]),'-r','60','-c:v','libx264','-crf','17','-pix_fmt','yuv420p','-movflags','+faststart',o],{stdio:'inherit'});ff(hz/co,f+'.mp4');ff(hz/co/4,f+'-025x.mp4');fs.rmSync(d,{recursive:true})}
   else{const list=[];for(let s=0;s<r.fr.length;s+=cols)views.forEach((v,vi)=>{for(let i=s;i<s+cols;i++){const x=r.fr[Math.min(i,r.fr.length-1)];list.push({src:x.im[vi],t:vi?'':x.t})}});L.save(f+'.jpg',await L.sheet(p,list,cols,name+'  '+views.join(' / ')+'  trafienia '+r.trafienia+'  hp '+r.hp.join('->')))}
   delete r.fr;fs.writeFileSync(f+'.json',JSON.stringify(r));console.log(f,JSON.stringify({trafienia:r.trafienia,hp:r.hp,kontakt:r.kontakt,zdarzenie:r.zdarzenie,stopMax:Math.max(...r.log.map(x=>x.stop))}))}
  if(g.errors.length)throw Error(g.errors.slice(0,3).join('\n'))
 }finally{await g.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
