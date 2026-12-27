'use strict';
/* Arkusz stanów lotu: node tools/qa/arkusz-lotu.cjs URL katalog [stan,stan] [--hz 60] [--klatki n --krok s]
   Każdy stan z test/wild/lot-wspolne.cjs (zwykłe klawisze i mysz) w chwili „kadr”: kamera gry, bok i trzy czwarte z przodu, obok siebie.
   --klatki: zamiast jednej chwili n kolejnych ujęć co --krok sekund, kończących się w „kadr” (przejścia klatka po klatce). */
const {open}=require('../../test/chronicle/gracz.cjs'),W=require('../../test/wild/lot-wspolne.cjs'),fs=require('node:fs'),path=require('node:path');
const [url,out,only]=process.argv.slice(2),arg=(k,d)=>{const i=process.argv.indexOf(k);return i<0?d:+process.argv[i+1]},hz=arg('--hz',60),n=arg('--klatki',1),krok=arg('--krok',.05),planeta=process.env.PLANETA||'LODOWA';
(async()=>{fs.mkdirSync(out,{recursive:true});const s=await open(url,{render:true,w:960,h:720});await s.p.evaluate('('+W.STRONA+')()');
 await s.p.evaluate(()=>{for(const e of document.body.children)if(e.tagName!=='CANVAS')e.style.visibility='hidden';
  L.shot=(name,info)=>{const {camera,H,THREE:T}=G,c=G.composer.renderer.domElement,w=560,h=420,o=document.createElement('canvas');o.width=w*3;o.height=h;const x=o.getContext('2d');
   const p=camera.position.clone(),q=camera.quaternion.clone(),f=camera.fov;
   for(let i=0;i<3;i++){if(i){const v=i===1?new T.Vector3(24,6,1):new T.Vector3(13,5,21);camera.position.copy(v).applyQuaternion(H.q).add(H.pos);const t=new T.Vector3(0,4.6,0).applyQuaternion(H.q).add(H.pos);camera.up.set(0,1,0).applyQuaternion(H.q);camera.lookAt(t);camera.fov=38;camera.updateProjectionMatrix()}
    camera.updateMatrixWorld(true);G.composer.render();x.drawImage(c,0,0,c.width,c.height,i*w,0,w,h)}
   camera.up.set(0,1,0);camera.position.copy(p);camera.quaternion.copy(q);camera.fov=f;camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
   x.font='bold 20px sans-serif';x.fillStyle='#fff';x.strokeStyle='#000';x.lineWidth=4;for(const [y,l] of info.entries()){x.strokeText(l,10,26+y*24);x.fillText(l,10,26+y*24)}return o.toDataURL('image/jpeg',.88)}});
 const ALL={...W.PRZEPISY,...W.EFEKTY};for(const k in ALL){if(only&&only[0]!=='-'?!only.split(',').includes(k):k in W.EFEKTY)continue;
  const r=ALL[k],shots=await s.p.evaluate(([k,r,hz,n,krok,planeta])=>{L.setup(r,planeta,hz);const at=[];for(let i=n-1;i>=0;i--)at.push(Math.max(1,Math.round((r.kadr-i*krok)*hz)));const o=[];
   L.play(r.ev,r.kadr+.001,hz,(t,i)=>{G.composer.render();if(at.includes(i+1)){const f=window.F.flightState,w=__MS.flight.weights;o.push(L.shot(k,[k+'  '+t.toFixed(2)+' s'+(f?'  '+f.state+'  '+f.g.toFixed(1)+' g  pow. '+f.air.toFixed(2):''),Math.round(__MS.flight.sig.speed)+' j./s  '+Object.entries(w).filter(x=>x[1]>.12).map(x=>x[0]+' '+x[1].toFixed(2)).join(' ')]))}});return o},[k,r,hz,n,krok,planeta]);
  shots.forEach((u,i)=>fs.writeFileSync(path.join(out,k+(n>1?'-'+String(i).padStart(2,'0'):'')+'.jpg'),Buffer.from(u.split(',')[1],'base64')));console.log(k,shots.length)}
 console.log('błędy strony:',s.errors.length);await s.browser.close()})().catch(e=>{console.error(e);process.exit(1)});
