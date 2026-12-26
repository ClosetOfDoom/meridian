'use strict';
/* Klinga z bliska, w dłoni bohatera, bez bloomu: node tools/qa/klinga.cjs URL plik.jpg [godzina] [--bloom]
   Kąty liczone wokół osi klingi: 0 = płaz, 90 = krawędź na wprost (cienka z definicji), do tego skos od czubka i kamera gry. */
const L=require('../../test/kinetic/lib.cjs');const [url,out,h='10']=process.argv.slice(2),bloom=process.argv.includes('--bloom');
(async()=>{const g=await L.open(url,{w:420,h:420,render:true});try{
 const fr=await g.p.evaluate(async([h,bloom])=>{await F.solReady;const {THREE:T,H,S,camera:c,composer}=G,b0=G.sunDir.clone();K.land('SARGA',(K.planet('SARGA').sun||b0).toArray(),[1,0,0]);
  if(!bloom)for(const p of composer.passes)if(p.strength!==undefined&&p.threshold!==undefined)p.enabled=false;
  for(const id of ['hud'])document.getElementById(id).style.display='none';F.duel.down();F.duel.up();K.step(75);F.W.guard=3;K.step(30);F.W.guard=3;
  const bl=F.blade();bl.updateWorldMatrix(true,true);const m=bl.children.find(o=>o.name==='SolInvictus')||bl,q=m.getWorldQuaternion(new T.Quaternion()),ax=(x,y,z)=>new T.Vector3(x,y,z).applyQuaternion(q).normalize(),Y=ax(0,1,0),X=ax(1,0,0),Z=ax(0,0,1),len=9.4*(G.hscale||4.6)*.109,o0=m.getWorldPosition(new T.Vector3()),R=[];
  const wl=new T.Box3().setFromObject(m).getSize(new T.Vector3()).length();
  const cam=c.clone();const shot=(n,pos,at,up,fov)=>{c.position.copy(pos);c.up.copy(up);c.lookAt(at);c.fov=fov;c.near=.05;c.updateProjectionMatrix();c.updateMatrixWorld(true);composer.render();R.push({t:n,src:G.renderer.domElement.toDataURL('image/jpeg',.92)})};
  const mid=o0.clone().addScaledVector(Y,wl*.5);
  for(const a of [0,30,60,80,90,150,210,270]){const r=a*Math.PI/180;shot('płaz+'+a,mid.clone().addScaledVector(X,Math.sin(r)*wl*1.5).addScaledVector(Z,Math.cos(r)*wl*1.5),mid,Y,40)}
  shot('od czubka',mid.clone().addScaledVector(Y,wl*1.1).addScaledVector(Z,wl*.7).addScaledVector(X,wl*.3),mid,G.up,36);
  const jl=o0.clone().addScaledVector(Y,wl*.16);shot('jelec',jl.clone().addScaledVector(Z,wl*.55).addScaledVector(X,wl*.2),jl,Y,36);
  const n=G.up.clone(),f=G.fwd.clone();shot('kamera gry',H.pos.clone().addScaledVector(f,-22).addScaledVector(n,8),H.pos.clone().addScaledVector(n,4),n,50);
  shot('przód',H.pos.clone().addScaledVector(f,14).addScaledVector(n,6),H.pos.clone().addScaledVector(n,4),n,50);return R},[+h,bloom]);
 L.save(out,await L.sheet(g.p,fr,4,(bloom?'z bloomem':'bez bloomu')+' '+url));if(g.errors.length)throw Error(g.errors.join('\n'))}finally{await g.close()}})().catch(e=>{console.error(e);process.exitCode=1});
